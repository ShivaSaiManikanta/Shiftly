/** Shiftly - web app bound to your Work Hours workbook. */
var JOBS = 'Portal Jobs', EXP = 'Expenses Log', PS = 'Portal Payslips', PF = 'Work Portfolio Payslips';
var CORE = { 'Co-op Log': 'Dashboard!$G$5', 'Papa Johns Log': 'Dashboard!$G$6' };
var CATS = ['Rent', 'Groceries', 'Bills', 'Credit cards', 'Car', 'Petrol', 'Mileage', 'Eating out', 'Splitwise', 'TapTap'];
var SAV = 'Savings Log', SAL = 'Portal Salaries', NOTES = 'Portal Notes', REC = 'Portal Recurring', ROTA = 'Portal Rota';

function doGet(e) {
  if (e && e.parameter && e.parameter.cal) return calFeed_(e.parameter.cal);   // calendar subscription for iPhone / Google Calendar
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Shiftly')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function ds_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function hm_(s) {
  var m = /(\d+):(\d+)(?::\d+)?\s*(AM|PM)?/i.exec(String(s)); if (!m) return '';
  var h = +m[1]; if (m[3]) { h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0); }
  return ('0' + h).slice(-2) + ':' + m[2];
}
function jobsSheet_() {
  var s = ss_(), sh = s.getSheetByName(JOBS);
  if (!sh) {
    var d = s.getSheetByName('Dashboard');
    sh = s.insertSheet(JOBS);
    sh.appendRow(['Job', 'Sheet', 'Rate (£/hr)', 'Weekly target (hrs)', 'Logo']);
    sh.appendRow(['Co-op', 'Co-op Log', '=Dashboard!G5', d.getRange('I38').getValue()]);
    sh.appendRow(['Papa Johns', 'Papa Johns Log', '=Dashboard!G6', d.getRange('I39').getValue()]);
    sh.getRange(1, 1, 1, 5).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  return sh;
}
/** Logos are small images (resized to 96px by the app) kept as text in the sheet. '' removes one. */
function logo_(v) {
  v = String(v == null ? '' : v);
  if (!v) return '';
  if (v.length > 45000 || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(v)) throw new Error('The logo must be a small PNG or JPEG image');
  return v;
}
function head_(sh, col, name) { var c = sh.getRange(1, col); if (c.getValue() === '') c.setValue(name).setFontWeight('bold'); }
/** Stops text that starts with = + - @ from being read as a formula. */
function txt_(v) { return String(v == null ? '' : v).trim().replace(/^[=+\-@]+/, ''); }
/** Finds the Expenses Log tab, or creates it (same layout as the job tabs) with your categories. */
function expSheet_() {
  var s = ss_(), sh = s.getSheetByName(EXP);
  if (!sh) {
    sh = s.insertSheet(EXP);
    sh.getRange('B1').setValue('Expenses').setFontWeight('bold').setFontSize(14);
    sh.getRange(3, 1, 1, 4).setValues([['Date', 'Category', 'Description', 'Amount']]).setFontWeight('bold');
    sh.getRange('A5').setValue('Totals:').setFontWeight('bold');
    sh.getRange('D5').setFormula('=SUM(D4:D4)');
    sh.getRange('D4:D5').setNumberFormat('£#,##0.00');
    sh.getRange('A4:A4').setNumberFormat('dd/mm/yyyy');
    sh.setColumnWidths(1, 4, 150);
  }
  // Re-applies the category dropdown in the sheet itself, but only when your category list changes.
  var P = PropertiesService.getScriptProperties(), CL = cats_(), key = CL.join('|');
  if (P.getProperty('CATV') !== key) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(CL, true).setAllowInvalid(true).build();
    sh.getRange('B4:B1000').setDataValidation(rule);
    P.setProperty('CATV', key);
  }
  return sh;
}
function tot_(sh) {
  var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 4), 1).getValues();
  for (var i = 3; i < v.length; i++) if (String(v[i][0]).trim() === 'Totals:') return i + 1;
  return Math.max(sh.getLastRow(), 3) + 1;
}
function mins_(t) { var p = String(t).split(':'); return +p[0] * 60 + +p[1]; }
function readJob_(sh, rate) {
  var t = tot_(sh), out = []; if (t <= 4) return out;
  var n = t - 4, v = sh.getRange(4, 1, n, 6).getValues(), d = sh.getRange(4, 1, n, 3).getDisplayValues();
  v.forEach(function (r, i) {
    if (!(r[0] instanceof Date)) return;
    var st = hm_(d[i][1]), en = hm_(d[i][2]);
    var hrs = (st && en) ? Math.round(((mins_(en) - mins_(st) + 1440) % 1440) / 60 * 100) / 100 : 0;
    var earn = typeof r[5] === 'number' ? r[5] : Math.round(hrs * rate * 100) / 100;
    out.push({ row: i + 4, date: ds_(r[0]), start: st, end: en, hours: typeof r[3] === 'number' ? r[3] : hrs, earn: earn });
  });
  return out;
}
function getDataLive_() {
  try { runRec_(); } catch (e) {}   // add any recurring payments that have come due
  var s = ss_(), js = jobsSheet_(), jobs = [], n = js.getLastRow() - 1;
  var rows = n > 0 ? js.getRange(2, 1, n, 9).getValues() : [];
  autoLogos_(js, rows);
  rows.forEach(function (r, i) {
    var sh = s.getSheetByName(r[1]); if (!sh) return;
    jobs.push({ name: r[0], sheet: r[1], rate: +r[2] || 0, target: +r[3] || 0, core: !!CORE[r[1]], logo: String(r[4] || ''), site: String(r[5] || ''), active: !/^inactive$/i.test(String(r[6] || '').trim()), pb: pb_(r[7]), ws: (r[8] === '' || r[8] == null || isNaN(+r[8])) ? null : (+r[8]) % 7, entries: readJob_(sh, +r[2] || 0) });
  });
  var es = expSheet_(), ex = [], cr = [], cats = cats_();
  var t = tot_(es);
  if (t > 4) es.getRange(4, 1, t - 4, 5).getValues().forEach(function (r, i) {
    if (r[0] instanceof Date) {
      var c = String(r[1]);
      if (c && cats.indexOf(c) < 0) cats.push(c);
      if ((r[3] === '' || r[3] === null) && +r[4] > 0) cr.push({ row: i + 4, date: ds_(r[0]), category: c, desc: String(r[2]), amount: +r[4], credit: true });   // money received
      else ex.push({ row: i + 4, date: ds_(r[0]), category: c, desc: String(r[2]), amount: +r[3] || 0 });
    }
  });
  var RO = readRota_();
  return { jobs: jobs, expenses: ex, credits: cr, cats: cats, payslips: readPay_(), savings: readSav_(), salaries: readSal_(), notes: readNotes_(), recurring: readRec_(), rota: RO.filter(function (p) { return !p.off; }), rotaOff: RO.filter(function (p) { return p.off; }) };
}
function slot_(sh, sumCols) {
  var t = tot_(sh);
  if (t > 4) {
    var a = sh.getRange(4, 1, t - 4, 1).getValues();
    for (var i = 0; i < a.length; i++) if (a[i][0] === '') return i + 4;
  }
  sh.insertRowBefore(t); t++;
  sumCols.forEach(function (c) {
    var L = String.fromCharCode(64 + c);
    sh.getRange(t, c).setFormula('=SUM(' + L + '4:' + L + (t - 1) + ')');
  });
  return t - 1;
}
function day_(s) { var p = String(s).split('-'); if (p.length < 3) throw new Error('Enter a valid date'); return new Date(+p[0], p[1] - 1, +p[2]); }
function check_(sh, r) {
  if (r < 4 || String(sh.getRange(r, 1).getValue()).trim() === 'Totals:') throw new Error('That row no longer exists. Refresh and try again.');
}
function saveJobEntry(sheetName, row, o) {
  var sh = ss_().getSheetByName(sheetName); if (!sh) throw new Error('Job sheet not found');
  if (!o.start || !o.end) throw new Error('Enter start and end times');
  var jr = jobsSheet_().getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheetName; }) + 1;
  var ref = CORE[sheetName] || "'" + JOBS + "'!$C$" + jr;
  var r = row ? (check_(sh, row), row) : slot_(sh, [4, 6]);
  sh.getRange(r, 1).setNumberFormat('dd/mm/yyyy').setValue(day_(o.date));
  sh.getRange(r, 2, 1, 2).setNumberFormat('hh:mm').setValues([[o.start, o.end]]);
  setHours_(sh, r);
  var old = rateOn_(sheetName, String(o.date));   // a back-dated shift uses the rate that applied then
  sh.getRange(r, 6).setFormula('=ROUND(D' + r + '*' + (old != null ? old : ref) + ',2)');
  if (!CORE[sheetName]) {
    var n = tot_(sh) - 3;
    sh.getRange(4, 4, n, 1).setNumberFormat('0.00');
    sh.getRange(4, 6, n, 1).setNumberFormat('£#,##0.00');
  }
  return getData();
}
/* Money you receive (e.g. weekly mileage) goes in column E "Received (£)", with its own total, so column D stays spending only. */
function recvCol_(sh) {
  if (String(sh.getRange(3, 5).getValue()).trim() !== 'Received (£)') sh.getRange(3, 5).setValue('Received (£)').setFontWeight('bold');
  var t = tot_(sh);
  sh.getRange(t, 5).setFormula('=SUM(E4:E' + Math.max(4, t - 1) + ')');
  sh.getRange(4, 5, Math.max(1, t - 3), 1).setNumberFormat('£#,##0.00');
}
function hasRecv_(sh) { return String(sh.getRange(3, 5).getValue()).trim() === 'Received (£)'; }
function addExp_(o, row) {
  var sh = expSheet_(), amt = parseFloat(o.amount), credit = o.type === 'credit';
  if (isNaN(amt)) throw new Error('Enter an amount');
  if (credit && amt <= 0) throw new Error('Enter the amount you received');
  if (!o.category) throw new Error('Choose a category');
  if (credit && !hasRecv_(sh)) recvCol_(sh);
  var r = row ? (check_(sh, row), row) : slot_(sh, hasRecv_(sh) ? [4, 5] : [4]);
  sh.getRange(r, 1).setNumberFormat('dd/mm/yyyy').setValue(day_(o.date));
  sh.getRange(r, 2, 1, 3).setValues([[o.category, o.desc || '', credit ? '' : amt]]);
  sh.getRange(r, 4).setNumberFormat('£#,##0.00');
  if (credit || hasRecv_(sh)) sh.getRange(r, 5).setValue(credit ? amt : '').setNumberFormat('£#,##0.00');
  return r;
}
function saveExpense(row, o) { addExp_(o, row); return getData(); }
function delEntry(sheetName, row) {
  var sh = ss_().getSheetByName(sheetName); check_(sh, row);
  if (tot_(sh) <= 5) sh.getRange(row, 1, 1, sheetName === SAV ? 4 : sheetName === EXP ? 5 : 6).clearContent();
  else sh.deleteRow(row);
  return getData();
}
function setHours_(sh, r) {
  var hm = function (c) { return '=INT(ROUND(' + c + '*60)/60)&"h "&MOD(ROUND(' + c + '*60),60)&"m"'; };
  sh.getRange(r, 4).setFormula('=ROUND(MOD(C' + r + '-B' + r + ',1)*1440,0)/60').setNumberFormat('0.00');
  sh.getRange(r, 5).setFormula(hm('D' + r));
  var t = tot_(sh), e = sh.getRange(t, 5);
  if (e.getFormula()) e.setFormula(hm('D' + t));
}
function fixHours() {
  jobsSheet_().getRange('B2:B').getValues().forEach(function (x) {
    var sh = x[0] && ss_().getSheetByName(x[0]); if (!sh) return;
    for (var r = 4; r < tot_(sh); r++)
      if (sh.getRange(r, 4).getFormula().indexOf('=ROUND(MOD(') === 0) setHours_(sh, r);
  });
  cacheClear_();
}
function saveJob(sheetName, o) {
  var s = ss_(), js = jobsSheet_(), name = String(o.name || '').trim().slice(0, 40);
  if (!name) throw new Error('Enter a job name');
  var rate = parseFloat(o.rate), target = parseFloat(o.target) || 0;
  if (isNaN(rate)) throw new Error('Enter an hourly rate');
  var lg = o.logo === undefined ? null : logo_(o.logo), site = o.site === undefined ? null : site_(o.site);
  if (!sheetName) {
    var sn = name + ' Log';
    if (s.getSheetByName(sn)) throw new Error('A sheet called "' + sn + '" already exists');
    var sh = s.insertSheet(sn);
    sh.getRange('C1').setValue(name + ' Time sheet').setFontWeight('bold').setFontSize(14);
    sh.getRange(3, 1, 1, 6).setValues([['Start date', 'Start', 'End', 'Length', 'Length (hours & minutes)', 'Earnings']]).setFontWeight('bold');
    sh.getRange('A5').setValue('Totals:').setFontWeight('bold');
    sh.getRange('D5').setFormula('=SUM(D4:D4)'); sh.getRange('F5').setFormula('=SUM(F4:F4)');
    sh.getRange('D4:D5').setNumberFormat('0.00'); sh.getRange('F4:F5').setNumberFormat('£#,##0.00');
    sh.getRange('E5').setFormula('=INT(D5)&"h "&ROUND(MOD(D5,1)*60,0)&"m"');
    sh.setColumnWidths(1, 6, 130);
    js.appendRow([name, sn, rate, target]);
    var nr = js.getLastRow();
    if (site) { head_(js, 6, 'Website'); js.getRange(nr, 6).setValue(site); }
    var looked = true;
    if (!lg) { try { lg = findLogo_(name, site); } catch (e) { lg = ''; looked = false; } }
    if (lg) { head_(js, 5, 'Logo'); js.getRange(nr, 5).setValue(lg); }
    if (looked) tried_(sn);
  } else {
    var i = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheetName; }) + 1;
    if (i < 2) throw new Error('Job not found');
    js.getRange(i, 4).setValue(target);
    if (o.ws !== undefined) { head_(js, 9, 'Week starts'); js.getRange(i, 9).setValue(o.ws === '' || o.ws == null ? '' : Math.max(0, Math.min(6, parseInt(o.ws, 10) || 0))); }
    if (o.pbMin !== undefined) { var pm = Math.max(0, Math.min(120, parseInt(o.pbMin, 10) || 0)), po = Math.max(0, Math.min(24, parseFloat(o.pbOver) || 0)); head_(js, 8, 'Paid break'); js.getRange(i, 8).setValue(pm ? pm + '|' + po : ''); }
    var oldSite = String(js.getRange(i, 6).getValue() || '');
    if (site !== null && site !== oldSite) {
      head_(js, 6, 'Website'); js.getRange(i, 6).setValue(site);
      if (lg === null && site) { var f = ''; try { f = findLogo_(name, site); } catch (e) {} if (f) lg = f; }   // new website: look up its logo
    }
    if (lg !== null) { head_(js, 5, 'Logo'); js.getRange(i, 5).setValue(lg); tried_(sheetName); }
    var was = CORE[sheetName] ? (+coreCell_(sheetName).getValue() || +js.getRange(i, 3).getValue() || 0) : (+js.getRange(i, 3).getValue() || 0);
    var from = /^\d{4}-\d{2}-\d{2}$/.test(String(o.rateFrom || '')) ? String(o.rateFrom) : '';
    if (Math.abs(was - rate) > 1e-9 && from && was > 0) {   // a pay rise from a date: older shifts keep the old rate
      freezeOld_(s.getSheetByName(sheetName), from, was);
      var H = getRateHist(); (H[sheetName] = H[sheetName] || []).push({ from: from, rate: rate, prev: was }); setRateHist_(H);
    }
    if (CORE[sheetName]) { if (Math.abs(was - rate) > 1e-9) coreCell_(sheetName).setValue(rate); }
    else js.getRange(i, 3).setValue(rate);   // the name is changed with renameJob, which keeps every link
  }
  return getData();
}
function pb_(v) { var m = String(v || '').match(/^(\d{1,3})\|(\d+(?:\.\d+)?)$/); return m && +m[1] > 0 ? { m: +m[1], over: +m[2] } : null; }
/** Marks a job as one you're working at (active) or not (inactive). Inactive jobs keep all their history but are left out of this week, this month and the add-shift lists. */
function setJobActive(sheetName, on) {
  var js = jobsSheet_(), i = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheetName; }) + 1;
  if (i < 2) throw new Error('Job not found');
  head_(js, 7, 'Status'); js.getRange(i, 7).setValue(on ? '' : 'Inactive');
  return getData();
}
/** Renames a job. Its log tab keeps its name, so the rota, salaries, paydays, pay rises and payslips all stay linked;
    the name shown in the app (and stored beside planned shifts, salaries and payslips) changes everywhere. */
function renameJob(sheetName, name) {
  name = txt_(name).replace(/\s+/g, ' ').slice(0, 40);
  if (!name) throw new Error('Enter a job name');
  var js = jobsSheet_(), v = js.getRange(1, 1, js.getLastRow(), 2).getValues(), i = v.findIndex(function (r) { return r[1] === sheetName; }) + 1;
  if (i < 2) throw new Error('Job not found');
  var old = String(v[i - 1][0]);
  if (v.some(function (r, k) { return k + 1 != i && k > 0 && String(r[0]).toLowerCase() == name.toLowerCase(); })) throw new Error('You already have a job called ' + name);
  js.getRange(i, 1).setValue(name);
  function fix(tab, keyCol, keyVal, nameCol) {   // rows where keyCol == keyVal get the new name in nameCol
    var sh = ss_().getSheetByName(tab); if (!sh || sh.getLastRow() < 2) return;
    var n = sh.getLastRow() - 1, k = sh.getRange(2, keyCol, n, 1).getValues(), c = sh.getRange(2, nameCol, n, 1), cv = c.getValues(), ch = 0;
    k.forEach(function (r, x) { if (String(r[0]) === keyVal && String(cv[x][0]) !== name) { cv[x][0] = name; ch = 1; } });
    if (ch) c.setValues(cv);
  }
  fix(ROTA, 2, sheetName, 3);    // planned shifts: Sheet, Job
  fix(SAL, 2, sheetName, 1);     // salaries: Job, Sheet
  fix(PS, 2, old, 2);            // payslips are filed by job name
  return getData();
}
/** The Dashboard cell that holds a core job's rate, e.g. Dashboard!$G$6. Clear error if it can't be found. */
function coreCell_(sheetName) {
  var ref = String(CORE[sheetName]), k = ref.lastIndexOf('!');
  var tab = ref.slice(0, k).replace(/^'|'$/g, ''), cell = ref.slice(k + 1).replace(/\$/g, '');
  var sh = ss_().getSheetByName(tab);
  if (!sh) throw new Error('Saved the logo and target, but could not find the "' + tab + '" tab to update the rate. Check the CORE line at the top of Code.gs.');
  try { return sh.getRange(cell); }
  catch (e) { throw new Error('Saved the logo and target, but the rate cell "' + ref + '" is not valid. Check the CORE line at the top of Code.gs.'); }
}
/* ---------- Automatic company logos ----------
   If a job has no logo, Shiftly looks one up once from the company's website icon (via Google's public
   favicon service). Uses the website you gave, or guesses name.co.uk / name.com. Removing a logo by hand
   stops it being looked up again. */
function site_(v) { return String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[\/?#].*$/, '').slice(0, 80); }
function triedList_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('LOGO_TRIED') || '[]'); } catch (e) { return []; } }
function tried_(sheetName) { var t = triedList_(); if (t.indexOf(sheetName) < 0) { t.push(sheetName); PropertiesService.getScriptProperties().setProperty('LOGO_TRIED', JSON.stringify(t)); } }
function findLogo_(name, site) {
  var slug = String(name || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  var doms = site ? [site] : (slug ? [slug + '.co.uk', slug + '.com', slug + '.uk'] : []);
  for (var i = 0; i < doms.length; i++) {
    try {
      var r = UrlFetchApp.fetch('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(doms[i]) + '&sz=128', { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() !== 200) continue;                       // 404 = Google has no icon for that site
      var b = r.getBlob(), ct = String(b.getContentType() || '').toLowerCase(), bytes = b.getBytes();
      if (!/png|jpe?g/.test(ct) || bytes.length < 300) continue;       // skip tiny or odd files
      var d = 'data:image/' + (/png/.test(ct) ? 'png' : 'jpeg') + ';base64,' + Utilities.base64Encode(bytes);
      if (d.length <= 45000) return d;
    } catch (e) { if (/permission|authoriz/i.test(String(e && e.message))) throw e; }
  }
  return '';
}
/** Fills in missing logos, at most 2 jobs per load so the app stays quick. Each job is only tried once. */
function autoLogos_(js, rows) {
  var t = triedList_(), done = 0;
  rows.forEach(function (r, i) {
    if (done >= 2 || r[4] || !r[1] || t.indexOf(r[1]) >= 0) return;
    var lg; try { lg = findLogo_(r[0], site_(r[5])); } catch (e) { done = 99; return; }   // not approved yet: try again later
    if (lg) { head_(js, 5, 'Logo'); js.getRange(i + 2, 5).setValue(lg); r[4] = lg; }
    tried_(r[1]); t.push(r[1]); done++;
  });
}
function delJob(sheetName) {
  var s = ss_(), js = jobsSheet_(), i = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheetName; }) + 1;
  var sh = s.getSheetByName(sheetName); if (sh) s.deleteSheet(sh);
  if (i > 1) js.deleteRow(i);
  return getData();
}

function folder_() {
  var it = DriveApp.getFoldersByName(PF);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PF);
}
function readPay_() {
  var sh = ss_().getSheetByName(PS), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r, i) {
    if (!r[4]) return;
    var d = r[2] instanceof Date ? ds_(r[2]) : String(r[2]), ck = null;
    try { ck = r[7] ? JSON.parse(String(r[7])) : null; } catch (e) {}
    out.push({ row: i + 2, title: String(r[0]), job: String(r[1]), date: d, year: d.slice(0, 4), id: String(r[4]), logo: String(r[6] || ''), check: ck,
      url: 'https://drive.google.com/file/d/' + r[4] + '/view' });
  });
  return out;
}
/** Returns a payslip PDF as base64 so the app can show it inside itself. Only files listed in the Portal Payslips tab. */
function getPayslipData(id) {
  var sh = ss_().getSheetByName(PS);
  if (!sh || sh.getLastRow() < 2) throw new Error('Payslip not found');
  var ids = sh.getRange(2, 5, sh.getLastRow() - 1, 1).getValues();
  if (!ids.some(function (r) { return String(r[0]) === String(id); })) throw new Error('Payslip not found');
  return Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes());
}
/** A payslip also fills in that month's salary. o.sal = {amount, hours, expenses, type, row?}; the month is the pay date's month.
    Checked before anything is saved, so a mistake never leaves a payslip without its salary. Returns the job's sheet, or '' for "Other". */
function slipSalCheck_(o) {
  if (!o.sal) return '';
  var js = jobsSheet_(), n = js.getLastRow() - 1, rows = n > 0 ? js.getRange(2, 1, n, 2).getValues() : [];
  var r = rows.filter(function (x) { return String(x[0]) === String(o.job); })[0];
  if (!r || !r[1]) return '';
  var bad = function (v) { return v !== undefined && v !== null && String(v).trim() !== '' && (isNaN(parseFloat(v)) || parseFloat(v) < 0); };
  if (o.sal.amount === undefined || String(o.sal.amount).trim() === '' || bad(o.sal.amount)) throw new Error('Enter the pay shown on the payslip');
  if (bad(o.sal.hours)) throw new Error('Enter valid hours or leave it blank');
  if (bad(o.sal.expenses)) throw new Error('Enter valid expenses or leave it blank');
  return String(r[1]);
}
function slipSal_(o, sheet, d) {
  if (!sheet) return;
  var row = parseInt(o.sal.row, 10) || null, sh = ss_().getSheetByName(SAL);
  if (row && (!sh || row > sh.getLastRow() || !sh.getRange(row, 2).getValue())) row = null;   // that salary was deleted: add a new one
  saveSalary(row, { sheet: sheet, month: ds_(d).slice(0, 7), amount: o.sal.amount, hours: o.sal.hours, expenses: o.sal.expenses, type: o.sal.type });
}
function addPayslip(o) {
  if (!o || !o.data) throw new Error('No file received');
  var salSheet = slipSalCheck_(o);
  var name = String(o.name || 'payslip.pdf').replace(/[^\w .()\-]/g, '_').slice(0, 120), lg = logo_(o.logo);
  var d = day_(o.date);
  var f = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(o.data), 'application/pdf', name));
  var s = ss_(), sh = s.getSheetByName(PS);
  if (!sh) {
    sh = s.insertSheet(PS);
    sh.appendRow(['Title', 'Job', 'Pay date', 'Year', 'File ID', 'Uploaded', 'Logo']);
    sh.getRange(1, 1, 1, 7).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  head_(sh, 7, 'Logo');
  sh.appendRow([txt_(name.replace(/\.pdf$/i, '')), txt_(o.job), d, d.getFullYear(), f.getId(), new Date(), lg, chk_(o.check)]);
  head_(sh, 8, 'Check');
  sh.getRange(sh.getLastRow(), 3).setNumberFormat('dd/mm/yyyy');
  slipSal_(o, salSheet, d);
  return getData();
}
/** Edits a payslip's name, job, pay date and logo. The PDF itself is renamed to match. */
function savePayslipInfo(row, id, o) {
  var sh = ss_().getSheetByName(PS);
  if (!sh || row < 2 || String(sh.getRange(row, 5).getValue()) !== String(id)) throw new Error('Payslip not found. Refresh and try again.');
  var title = txt_(o.title).slice(0, 120); if (!title) throw new Error('Enter a name for this payslip');
  var d = day_(o.date), salSheet = slipSalCheck_(o);
  sh.getRange(row, 1, 1, 4).setValues([[title, txt_(o.job), d, d.getFullYear()]]);
  sh.getRange(row, 3).setNumberFormat('dd/mm/yyyy');
  if (o.logo !== undefined) { head_(sh, 7, 'Logo'); sh.getRange(row, 7).setValue(logo_(o.logo)); }
  try { DriveApp.getFileById(id).setName(title.replace(/[^\w .()\-]/g, '_') + '.pdf'); } catch (e) {}
  slipSal_(o, salSheet, d);
  return getData();
}
/** What the app read from the payslip PDF (pay, hours, rate, pay period, pay lines), kept so the check can be shown any time. */
function chk_(v) { if (!v) return ''; var t = typeof v === 'string' ? v : JSON.stringify(v); return t.length > 40000 ? '' : t; }
function savePayslipCheck(row, id, check) {
  var sh = ss_().getSheetByName(PS);
  if (!sh || row < 2 || String(sh.getRange(row, 5).getValue()) !== String(id)) throw new Error('Payslip not found. Refresh and try again.');
  head_(sh, 8, 'Check'); sh.getRange(row, 8).setValue(chk_(check));
  return getData();
}
/** Finds payslip PDFs in your Drive folder whose text contains the search words (Drive reads the text inside PDFs). */
function searchPayslips(q) {
  q = String(q || '').replace(/["'\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (q.length < 3) return [];
  var out = [], it = folder_().searchFiles('fullText contains "' + q + '" and trashed = false');
  while (it.hasNext() && out.length < 40) out.push(it.next().getId());
  return out;
}
function delPayslip(row, id) {
  var sh = ss_().getSheetByName(PS);
  if (!sh || row < 2 || String(sh.getRange(row, 5).getValue()) !== String(id)) throw new Error('Payslip not found. Refresh and try again.');
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
  sh.deleteRow(row);
  return getData();
}

/** Savings: a tab with Date and Amount, same layout as your other logs. Created the first time you save. */
function savSheet_() {
  var s = ss_(), sh = s.getSheetByName(SAV);
  if (!sh) {
    sh = s.insertSheet(SAV);
    sh.getRange('A1').setValue('Savings').setFontWeight('bold').setFontSize(14);
    sh.getRange(3, 1, 1, 4).setValues([['Date', 'Amount (GBP)', 'Amount (INR)', 'GBP to INR rate']]).setFontWeight('bold');
    sh.getRange('A5').setValue('Totals:').setFontWeight('bold');
    sh.getRange('B5').setFormula('=SUM(B4:B4)'); sh.getRange('C5').setFormula('=SUM(C4:C4)');
    sh.getRange('B4:B5').setNumberFormat('£#,##0.00'); sh.getRange('C4:C5').setNumberFormat('₹#,##0.00');
    sh.getRange('A4').setNumberFormat('dd/mm/yyyy');
    sh.setColumnWidths(1, 4, 150);
  }
  if (sh.getRange(3, 3).getValue() === '') sh.getRange(3, 3, 1, 2).setValues([['Amount (INR)', 'GBP to INR rate']]).setFontWeight('bold');   // older tabs get the new columns
  return sh;
}
function readSav_() {
  var sh = ss_().getSheetByName(SAV), out = [];
  if (!sh) return out;
  var t = tot_(sh); if (t <= 4) return out;
  sh.getRange(4, 1, t - 4, 4).getValues().forEach(function (r, i) {
    if (r[0] instanceof Date) out.push({ row: i + 4, date: ds_(r[0]), amount: +r[1] || 0, inr: r[2] === '' ? null : +r[2] || 0, rate: r[3] === '' ? null : +r[3] || 0 });
  });
  return out;
}
/** Savings: Date, Amount (GBP), Amount (INR) and the GBP to INR rate, which is required. INR is worked out from the rate if left blank. */
function saveSaving(row, o) {
  var sh = savSheet_(), amt = parseFloat(o.amount), rate = parseFloat(o.rate), inr = parseFloat(o.inr);
  if (isNaN(amt) || amt < 0) throw new Error('Enter the amount you saved in GBP');
  if (isNaN(rate) || rate <= 0) throw new Error('Enter the GBP to INR rate');
  if (isNaN(inr) || inr < 0) inr = amt * rate;
  var r = row ? (check_(sh, row), row) : slot_(sh, [2, 3]);
  sh.getRange(r, 1).setNumberFormat('dd/mm/yyyy').setValue(day_(o.date));
  sh.getRange(r, 2, 1, 3).setValues([[Math.round(amt * 100) / 100, Math.round(inr * 100) / 100, Math.round(rate * 10000) / 10000]]);
  sh.getRange(r, 2).setNumberFormat('£#,##0.00'); sh.getRange(r, 3).setNumberFormat('₹#,##0.00'); sh.getRange(r, 4).setNumberFormat('0.0000');
  var t = tot_(sh); sh.getRange(t, 3).setFormula('=SUM(C4:C' + (t - 1) + ')').setNumberFormat('₹#,##0.00');
  return getData();
}


/** Exchange rates straight from Google Finance, read through a hidden tab in your sheet (GOOGLEFINANCE is Google's own data). */
var FXC = ['INR','USD','EUR','AED','AUD','CAD','SGD','CHF','JPY','NZD','ZAR','SAR','QAR','CNY','HKD','MYR','PKR','BDT','LKR','NPR','NGN','KES','PLN','TRY','SEK','NOK','DKK'];
function fxSheet_() {
  var s = ss_(), sh = s.getSheetByName('Portal FX');
  if (!sh) {
    sh = s.insertSheet('Portal FX');
    sh.getRange(1, 1, 1, 2).setValues([['Currency', '1 GBP in this currency (Google Finance)']]).setFontWeight('bold');
    sh.getRange(2, 1, FXC.length, 2).setValues(FXC.map(function (cc, i) { return [cc, '=GOOGLEFINANCE("CURRENCY:GBP"&A' + (i + 2) + ')']; }));
    SpreadsheetApp.flush(); Utilities.sleep(3000);
    try { sh.hideSheet(); } catch (e) {}
  }
  return sh;
}
function readFx_(sh) {
  var v = sh.getRange(2, 1, FXC.length, 2).getValues(), r = { GBP: 1 }, n = 0;
  v.forEach(function (x) { if (typeof x[1] === 'number' && x[1] > 0) { r[x[0]] = x[1]; n++; } });
  return n ? r : null;
}
function getRates() {
  var c = CacheService.getScriptCache(), hit = c.get('fx');
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var sh = fxSheet_(), r = readFx_(sh);
  if (!r) { SpreadsheetApp.flush(); Utilities.sleep(3000); r = readFx_(sh); }
  if (!r) throw new Error('Google has not returned rates yet. Try Refresh in a few seconds.');
  var out = { t: Date.now(), r: r };
  c.put('fx', JSON.stringify(out), 300);
  return out;
}

/** Run this ONCE from the Apps Script editor to approve Drive + Sheets access. */
function authorize() {
  SpreadsheetApp.getActiveSpreadsheet().getName();
  var f = folder_();
  expSheet_();
  fxSheet_();
  UrlFetchApp.fetch('https://www.google.com/s2/favicons?domain=google.com&sz=32', { muteHttpExceptions: true });   // approves logo look-ups
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'recurringDaily'; }))
    ScriptApp.newTrigger('recurringDaily').timeBased().everyDays(1).atHour(6).create();   // adds due recurring payments every morning
  if (!bakAuto_() && PropertiesService.getScriptProperties().getProperty('BAKAUTO') !== 'off') setAutoBackup(true);   // weekly backup to Drive
  Logger.log('Authorized. Payslip folder ready: ' + f.getUrl());
}

/* ---------- Salaries: the actual pay you received for a job in a month ----------
   Kept in a "Portal Salaries" tab (Job, Sheet, Month, Pay). One entry per job per month.
   On the Home page a month's salary replaces the shift-based estimate for that job. */
function salSheet_() {
  var s = ss_(), sh = s.getSheetByName(SAL);
  if (!sh) {
    sh = s.insertSheet(SAL);
    sh.appendRow(['Job', 'Sheet', 'Month', 'Pay (£)', 'Hours', 'Expenses (£)', 'Type']);
    sh.getRange(1, 1, 1, 7).setFontWeight('bold'); sh.setFrozenRows(1);
    sh.getRange('C:C').setNumberFormat('@'); sh.getRange('D:D').setNumberFormat('£#,##0.00');
    sh.setColumnWidths(1, 6, 130);
  }
  head_(sh, 5, 'Hours'); head_(sh, 6, 'Expenses (£)'); head_(sh, 7, 'Type');
  return sh;
}
function ym_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM');
  var m = /^(\d{4})-(\d{1,2})/.exec(String(v).trim()); return m ? m[1] + '-' + ('0' + m[2]).slice(-2) : '';
}
function readSal_() {
  var sh = ss_().getSheetByName(SAL), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(function (r, i) {
    var mo = ym_(r[2]); if (!r[1] || !mo) return;
    out.push({ row: i + 2, job: String(r[0]), sheet: String(r[1]), month: mo, amount: +r[3] || 0,
      hours: r[4] === '' ? null : +r[4] || 0, expenses: r[5] === '' ? null : +r[5] || 0,
      type: /^holiday/i.test(String(r[6])) ? 'holiday' : 'regular' });
  });
  return out;
}
function saveSalary(row, o) {
  var js = jobsSheet_(), sheet = String(o.sheet || ''), mo = ym_(o.month), amt = parseFloat(o.amount);
  var jr = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheet; }) + 1;
  if (jr < 2) throw new Error('Choose a job');
  if (!mo) throw new Error('Choose a month');
  if (isNaN(amt) || amt < 0) throw new Error('Enter the pay you received');
  var opt = function (v, what) { if (v === undefined || v === null || String(v).trim() === '') return ''; var x = parseFloat(v); if (isNaN(x) || x < 0) throw new Error('Enter a valid ' + what + ' or leave it blank'); return Math.round(x * 100) / 100; };
  var hrs = opt(o.hours, 'number of hours'), exps = opt(o.expenses, 'expenses amount');
  var type = o.type === 'holiday' ? 'holiday' : 'regular';
  var name = String(js.getRange(jr, 1).getValue()), sh = salSheet_(), n = sh.getLastRow() - 1;
  var all = n > 0 ? sh.getRange(2, 1, n, 7).getValues() : [];
  if (row) {
    if (row < 2 || row > sh.getLastRow() || !all[row - 2][1]) throw new Error('That salary no longer exists. Refresh and try again.');
  } else {
    var same = all.findIndex(function (r) { return r[1] === sheet && ym_(r[2]) === mo && (/^holiday/i.test(String(r[6])) ? 'holiday' : 'regular') === type; });   // one regular + one holiday entry per job per month
    row = same >= 0 ? same + 2 : sh.getLastRow() + 1;
  }
  sh.getRange(row, 3).setNumberFormat('@');
  sh.getRange(row, 1, 1, 7).setValues([[name, sheet, mo, Math.round(amt * 100) / 100, hrs, exps, type === 'holiday' ? 'Holiday' : 'Regular']]);
  sh.getRange(row, 4).setNumberFormat('£#,##0.00'); sh.getRange(row, 5).setNumberFormat('0.00'); sh.getRange(row, 6).setNumberFormat('£#,##0.00');
  return getData();
}
function delSalary(row, sheet, month) {
  var sh = ss_().getSheetByName(SAL);
  if (!sh || row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 2).getValue()) !== String(sheet) || ym_(sh.getRange(row, 3).getValue()) !== String(month))
    throw new Error('That salary no longer exists. Refresh and try again.');
  sh.deleteRow(row);
  return getData();
}

/* ---------- Notes: a notepad for anything about your shifts ----------
   Kept in a "Portal Notes" tab: ID, Job, Sheet, Date, Note, Updated, Pinned. Job is optional (blank = general note). */
function notesSheet_() {
  var s = ss_(), sh = s.getSheetByName(NOTES);
  if (!sh) {
    sh = s.insertSheet(NOTES);
    sh.appendRow(['ID', 'Job', 'Sheet', 'Date', 'Note', 'Updated', 'Pinned']);
    sh.getRange(1, 1, 1, 7).setFontWeight('bold'); sh.setFrozenRows(1);
    sh.setColumnWidth(5, 420); sh.getRange('E:E').setWrap(true);
  }
  head_(sh, 7, 'Pinned'); head_(sh, 8, 'Deleted');
  return sh;
}
/* Deleted notes go to Recently Deleted (column H holds when) and are removed for good after 30 days, like iPhone Notes */
function readNotes_(again) {
  var sh = ss_().getSheetByName(NOTES), out = [], old = [], cut = Date.now() - 30 * 864e5;
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r, i) {
    if (!r[0]) return;
    var del = r[7] instanceof Date ? r[7] : (r[7] ? new Date(r[7]) : null);
    if (!again && del && !isNaN(del) && del.getTime() < cut) { old.push(i + 2); return; }
    out.push({ row: i + 2, id: String(r[0]), job: String(r[1]), sheet: String(r[2]), pinned: r[6] === true || /^(true|yes|1)$/i.test(String(r[6])),
      date: r[3] instanceof Date ? ds_(r[3]) : String(r[3]).slice(0, 10), text: String(r[4]),
      updated: r[5] instanceof Date ? r[5].toISOString() : String(r[5]), deleted: del && !isNaN(del) ? del.toISOString() : '' });
  });
  if (old.length) {   // past 30 days: remove them, bottom first so the row numbers stay right
    old.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
    return readNotes_(true);
  }
  return out;
}
/** Text that starts with = + - @ is stored as plain text, never as a formula. */
function plain_(t) { t = String(t == null ? '' : t); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function saveNote(row, id, o) {
  var text = String(o.text || '').replace(/\r\n/g, '\n').slice(0, 45000);
  if (!text.trim()) throw new Error('Write something in the note first');
  var sheet = String(o.sheet || ''), job = '';
  if (sheet) {
    var js = jobsSheet_(), jr = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheet; }) + 1;
    if (jr < 2) throw new Error('That job no longer exists');
    job = String(js.getRange(jr, 1).getValue());
  }
  var d = day_(o.date || ds_(new Date())), sh = notesSheet_(), when = new Date();
  if (row) {
    if (row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 1).getValue()) !== String(id)) throw new Error('That note no longer exists. Refresh and try again.');
    var old = sh.getRange(row, 1, 1, 6).getValues()[0];
    if (String(old[4]).replace(/^'/, '') === text && String(old[2]) === sheet && old[5] instanceof Date) when = old[5];   // pinning keeps the last-edited time, like iPhone Notes
  } else { row = sh.getLastRow() + 1; id = Utilities.getUuid(); }
  sh.getRange(row, 1, 1, 7).setValues([[id, job, sheet, d, plain_(text), when, o.pinned ? true : '']]);
  sh.getRange(row, 4).setNumberFormat('dd/mm/yyyy'); sh.getRange(row, 6).setNumberFormat('dd/mm/yyyy hh:mm');
  return getData();
}
function noteRow_(row, id) {
  var sh = ss_().getSheetByName(NOTES);
  if (!sh || row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 1).getValue()) !== String(id)) throw new Error('That note no longer exists. Refresh and try again.');
  return sh;
}
/** Moves a note to Recently Deleted. A note already there, or hard = true (an empty note), is deleted for good. */
function delNote(row, id, hard) {
  var sh = noteRow_(row, id); head_(sh, 8, 'Deleted');
  if (hard || sh.getRange(row, 8).getValue()) sh.deleteRow(row);
  else sh.getRange(row, 8).setValue(new Date()).setNumberFormat('dd/mm/yyyy hh:mm');
  return getData();
}
function restoreNote(row, id) { var sh = noteRow_(row, id); sh.getRange(row, 8).clearContent(); return getData(); }
function emptyDeleted() {
  var sh = ss_().getSheetByName(NOTES); if (!sh || sh.getLastRow() < 2) return getData();
  var v = sh.getRange(2, 8, sh.getLastRow() - 1, 1).getValues(), rows = [];
  v.forEach(function (x, i) { if (x[0]) rows.push(i + 2); });
  rows.reverse().forEach(function (r) { sh.deleteRow(r); });
  return getData();
}



/* ---------- Recurring payments: rent, phone, subscriptions ----------
   Kept in a "Portal Recurring" tab. Each one is added to your Expenses Log on its due date, then moves to the next date.
   Runs every morning (set up by authorize()) and whenever the app loads, and catches up on any it missed. */
var EVERY_ = { weekly: 1, fortnightly: 1, '4weekly': 1, monthly: 1, quarterly: 1, yearly: 1 };
function uid_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function recSheet_() {
  var s = ss_(), sh = s.getSheetByName(REC);
  if (!sh) {
    sh = s.insertSheet(REC);
    sh.appendRow(['ID', 'Category', 'Description', 'Amount (£)', 'Repeats', 'Next date', 'Day', 'Active', 'Last added']);
    sh.getRange(1, 1, 1, 9).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  return sh;
}
function off_(v) { return v === false || /^(false|no|0|paused)$/i.test(String(v)); }
function dval_(v) { return v instanceof Date ? ds_(v) : String(v || '').slice(0, 10); }
function readRec_() {
  var sh = ss_().getSheetByName(REC), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().forEach(function (r, i) {
    if (!r[0]) return;
    out.push({ row: i + 2, id: String(r[0]), category: String(r[1]), desc: String(r[2]), amount: +r[3] || 0, every: EVERY_[r[4]] ? String(r[4]) : 'monthly',
      next: dval_(r[5]), day: +r[6] || 0, active: !off_(r[7]), last: dval_(r[8]) });
  });
  return out;
}
function nextDue_(d, every, day) {
  var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (every === 'weekly') x.setDate(x.getDate() + 7);
  else if (every === 'fortnightly') x.setDate(x.getDate() + 14);
  else if (every === '4weekly') x.setDate(x.getDate() + 28);
  else {
    var m = x.getMonth() + (every === 'yearly' ? 12 : every === 'quarterly' ? 3 : 1), y = x.getFullYear() + Math.floor(m / 12); m = m % 12;
    x = new Date(y, m, Math.min(day || x.getDate(), new Date(y, m + 1, 0).getDate()));   // the 31st becomes the 30th/28th in shorter months
  }
  return x;
}
function recRow_(sh, row, id) {
  if (!sh || row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 1).getValue()) !== String(id)) throw new Error('That recurring payment no longer exists. Refresh and try again.');
}
function saveRecurring(row, id, o) {
  var amt = parseFloat(o.amount);
  if (isNaN(amt) || amt <= 0) throw new Error('Enter the amount');
  if (!o.category) throw new Error('Choose a category');
  var every = EVERY_[o.every] ? o.every : 'monthly', d = day_(o.next), sh = recSheet_();
  if (row) recRow_(sh, row, id); else { row = sh.getLastRow() + 1; id = uid_(); }
  sh.getRange(row, 1, 1, 8).setValues([[id, o.category, txt_(o.desc || ''), Math.round(amt * 100) / 100, every, d, d.getDate(), !off_(o.active)]]);
  sh.getRange(row, 6).setNumberFormat('dd/mm/yyyy'); sh.getRange(row, 4).setNumberFormat('£#,##0.00');
  runRec_();
  return getData();
}
function delRecurring(row, id) { var sh = ss_().getSheetByName(REC); recRow_(sh, row, id); sh.deleteRow(row); return getData(); }
function runRec_() {
  var sh = ss_().getSheetByName(REC); if (!sh || sh.getLastRow() < 2) return 0;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return 0;
  var added = 0;
  try {
    var today = day_(ds_(new Date())), v = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
    v.forEach(function (r, i) {
      if (!r[0] || off_(r[7]) || !r[5]) return;
      var nx = day_(dval_(r[5])), every = EVERY_[r[4]] ? String(r[4]) : 'monthly', n = 0, last = null;
      while (nx <= today && n < 60) {
        addExp_({ date: ds_(nx), category: String(r[1]), desc: (String(r[2]) || String(r[1])) + ' (recurring)', amount: +r[3] });
        last = nx; nx = nextDue_(nx, every, +r[6]); n++; added++;
      }
      if (n) { sh.getRange(i + 2, 6).setValue(nx).setNumberFormat('dd/mm/yyyy'); sh.getRange(i + 2, 9).setValue(last).setNumberFormat('dd/mm/yyyy'); }
    });
  } finally { lock.releaseLock(); }
  return added;
}
function runRecurring() { runRec_(); return getData(); }
function recurringDaily() { if (runRec_()) { try { cacheClear_(); } catch (e) {} } }

/* ---------- Rota: shifts you're planning to work ----------
   Kept in a "Portal Rota" tab: ID, Sheet, Job, Date, Start, End, Note. "Log it" turns a planned shift into a real one. */
function rotaSheet_() {
  var s = ss_(), sh = s.getSheetByName(ROTA);
  if (!sh) {
    sh = s.insertSheet(ROTA);
    sh.appendRow(['ID', 'Sheet', 'Job', 'Date', 'Start', 'End', 'Note']);
    sh.getRange(1, 1, 1, 7).setFontWeight('bold'); sh.setFrozenRows(1); sh.getRange('E:F').setNumberFormat('@');
  }
  return sh;
}
function readRota_() {
  var sh = ss_().getSheetByName(ROTA), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues(), dv = sh.getRange(2, 5, sh.getLastRow() - 1, 2).getDisplayValues();
  v.forEach(function (r, i) {
    if (!r[0]) return;
    var o = { row: i + 2, id: String(r[0]), sheet: String(r[1]), job: String(r[2]), date: dval_(r[3]), start: hm_(dv[i][0]) || hm_(r[4]), end: hm_(dv[i][1]) || hm_(r[5]), note: String(r[6] || '') };
    if (/^not worked$/i.test(String(r[7] || '').trim())) o.off = true;
    out.push(o);
  });
  return out;
}
function rotaRow_(sh, row, id) {
  if (!sh || row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 1).getValue()) !== String(id)) throw new Error('That planned shift no longer exists. Refresh and try again.');
}
function saveRota(row, id, o) {
  var sheet = String(o.sheet || ''), js = jobsSheet_(), jr = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheet; }) + 1;
  if (jr < 2) throw new Error('Choose a job');
  var st = hm_(o.start), en = hm_(o.end); if (!st || !en) throw new Error('Enter start and end times');
  var d = day_(o.date), sh = rotaSheet_(), name = String(js.getRange(jr, 1).getValue()), note = txt_(o.note || '').slice(0, 300);
  var reps = row ? 1 : Math.min(12, Math.max(1, parseInt(o.repeat, 10) || 1));   // "every week for N weeks" when planning a new shift
  if (row) rotaRow_(sh, row, id);
  for (var k = 0; k < reps; k++) {
    var r = row || sh.getLastRow() + 1, dk = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * k);
    sh.getRange(r, 5, 1, 2).setNumberFormat('@');
    sh.getRange(r, 1, 1, 7).setValues([[row ? id : uid_(), sheet, name, dk, st, en, note]]);
    sh.getRange(r, 4).setNumberFormat('dd/mm/yyyy');
  }
  return getData();
}
/** Marks a planned shift as not worked (it stays on the rota, faded, and stops counting), or clears that */
function markRota(row, id, off) {
  var sh = ss_().getSheetByName(ROTA); rotaRow_(sh, row, id); head_(sh, 8, 'Status');
  sh.getRange(row, 8).setValue(off ? 'Not worked' : '');
  return getData();
}
function delRota(row, id) { var sh = ss_().getSheetByName(ROTA); rotaRow_(sh, row, id); sh.deleteRow(row); return getData(); }
function logRota(row, id) {
  var sh = ss_().getSheetByName(ROTA); rotaRow_(sh, row, id);
  var r = sh.getRange(row, 1, 1, 7).getValues()[0], dv = sh.getRange(row, 5, 1, 2).getDisplayValues()[0];
  var o = { date: dval_(r[3]), start: hm_(dv[0]) || hm_(r[4]), end: hm_(dv[1]) || hm_(r[5]) };
  if (!ss_().getSheetByName(String(r[1]))) throw new Error('That job no longer exists');
  if (!o.start || !o.end) throw new Error('This planned shift has no times');
  sh.deleteRow(row);
  return saveJobEntry(String(r[1]), null, o);
}


/* ---------- PIN ---------- */
/** Changes the app PIN. The request itself was sent with the current PIN, so only someone who knows it can change it. */
function changePin(np) {
  np = String(np || '');
  if (!/^\d{4,12}$/.test(np)) throw new Error('The new PIN must be 4 to 12 digits');
  PropertiesService.getScriptProperties().setProperty('PIN', np);
  return true;
}

/* ---------- Calendar subscription ----------
   A private link (with a secret code) that iPhone Calendar or Google Calendar can subscribe to. It lists your planned shifts and
   your logged shifts from the last 90 days, and the calendar app refreshes it by itself. */
function calLink() {
  var P = PropertiesService.getScriptProperties(), t = P.getProperty('CALTOKEN');
  if (!t) { t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); P.setProperty('CALTOKEN', t); }
  return t;
}
function calReset() { PropertiesService.getScriptProperties().deleteProperty('CALTOKEN'); return calLink(); }
function icsEsc_(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function calFeed_(t) {
  var tok = PropertiesService.getScriptProperties().getProperty('CALTOKEN');
  if (!tok || String(t) !== tok) return ContentService.createTextOutput('Not found');
  var d = getData(), since = new Date(); since.setDate(since.getDate() - 90); since = ds_(since);
  var f = function (dd, tt) { return dd.replace(/-/g, '') + 'T' + tt.replace(':', '') + '00'; };
  var nextDay = function (dd) { var x = day_(dd); x.setDate(x.getDate() + 1); return ds_(x); };
  var stamp = Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shiftly//Shifts//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Shiftly', 'X-WR-TIMEZONE:' + Session.getScriptTimeZone(),
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  function ev(uid, dd, st, en, title, desc, alarm) {
    if (!st || !en) return;
    L.push('BEGIN:VEVENT', 'UID:' + uid + '@shiftly', 'DTSTAMP:' + stamp, 'DTSTART:' + f(dd, st), 'DTEND:' + f(en <= st ? nextDay(dd) : dd, en), 'SUMMARY:' + icsEsc_(title));
    if (desc) L.push('DESCRIPTION:' + icsEsc_(desc));
    if (alarm) L.push('BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc_(title + ' in 1 hour'), 'END:VALARM');
    L.push('END:VEVENT');
  }
  (d.rota || []).forEach(function (p) { ev('p' + p.id, p.date, p.start, p.end, p.job + ' shift', 'Planned' + (p.note ? ' - ' + p.note : ''), true); });
  (d.jobs || []).forEach(function (j) { j.entries.forEach(function (e) { if (e.date >= since) ev('l' + j.sheet.replace(/\W/g, '') + e.date.replace(/-/g, '') + String(e.start).replace(':', ''), e.date, e.start, e.end, j.name + ' shift', 'Worked ' + e.hours + ' h', false); }); });
  L.push('END:VCALENDAR');
  return ContentService.createTextOutput(L.join('\r\n') + '\r\n').setMimeType(ContentService.MimeType.ICAL);
}


/* ---------- Expense categories you can edit ----------
   Your list is kept in the script's settings (it starts as the built-in list above). Renaming or deleting a category also
   updates the expenses and recurring payments that use it. */
function cats_() {
  var v = PropertiesService.getScriptProperties().getProperty('CATLIST');
  if (v) { try { var a = JSON.parse(v); if (a && a.length) return a; } catch (e) {} }
  return CATS.slice();
}
function catsSave_(a) { PropertiesService.getScriptProperties().setProperty('CATLIST', JSON.stringify(a)); }
function catName_(n) { n = txt_(n).replace(/\s+/g, ' ').trim().slice(0, 40); if (!n) throw new Error('Enter a category name'); return n; }
/* every expense / recurring payment row in a category moves to another */
function catMove_(from, to) {
  var n = 0, sh = ss_().getSheetByName(EXP);
  if (sh) { var t = tot_(sh); if (t > 4) { var r = sh.getRange(4, 2, t - 4, 1), v = r.getValues(); v.forEach(function (x) { if (String(x[0]) === from) { x[0] = to; n++; } }); r.setValues(v); } }
  var rs = ss_().getSheetByName(REC);
  if (rs && rs.getLastRow() > 1) { var r2 = rs.getRange(2, 2, rs.getLastRow() - 1, 1), v2 = r2.getValues(); v2.forEach(function (x) { if (String(x[0]) === from) { x[0] = to; n++; } }); r2.setValues(v2); }
  return n;
}
function addCategory(name) {
  name = catName_(name); var a = cats_();
  if (a.some(function (x) { return x.toLowerCase() === name.toLowerCase(); })) throw new Error('"' + name + '" is already a category');
  a.push(name); catsSave_(a); return getData();
}
function renameCategory(from, to) {
  from = String(from || ''); to = catName_(to); if (from === to) return getData();
  var a = cats_(), i = a.indexOf(from), j = a.findIndex(function (x) { return x.toLowerCase() === to.toLowerCase() && x !== from; });
  if (j >= 0) { to = a[j]; if (i >= 0) a.splice(i, 1); }   // renaming onto an existing category merges the two
  else if (i >= 0) a[i] = to; else a.push(to);
  catMove_(from, to); catsSave_(a); return getData();
}
function deleteCategory(name, moveTo) {
  name = String(name || ''); var a = cats_().filter(function (x) { return x !== name; });
  if (!a.length) throw new Error('Keep at least one category');
  if (moveTo) { if (a.indexOf(moveTo) < 0) throw new Error('Choose a category to move them to'); catMove_(name, moveTo); }
  catsSave_(a); return getData();
}
/* Pull to refresh: skips the cache and reads the sheet fresh */
function refreshData() { try { cacheClear_(); } catch (e) {} return getData(); }

/* ---------- Monthly report ----------
   The app builds the report page; this turns it into a PDF and sends it back so you can save or share it. */
function reportPdf(html, name) {
  if (typeof html !== 'string' || html.length > 2e6) throw new Error('That report is too large.');
  name = String(name || 'Shiftly report').replace(/[^\w \-]/g, '').slice(0, 80) || 'Shiftly report';
  var pdf = Utilities.newBlob(html, 'text/html', name + '.html').getAs('application/pdf');
  return Utilities.base64Encode(pdf.getBytes());
}

/* ---------- Gemini assistant ----------
   Your free key from aistudio.google.com is kept in this script's properties (never in the app or the sheet).
   Each question is sent to Gemini together with a plain-text summary of your Shiftly data. */
var AI_MODELS_ = ['gemini-3.6-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];   // tried in order; a busy one is skipped
function aiStatus() { return { ready: !!PropertiesService.getScriptProperties().getProperty('GEMINI_KEY') }; }
function setAiKey(k) {
  k = String(k || '').replace(/[\s"'`]+/g, '');   // spaces, line breaks or quotes picked up when copying
  var P = PropertiesService.getScriptProperties();
  if (!k) { P.deleteProperty('GEMINI_KEY'); return { ready: false }; }
  if (k.length < 20 || k.length > 300) throw new Error('That key looks too ' + (k.length < 20 ? 'short' : 'long') + '. Copy the whole key from Google AI Studio and try again.');
  // Google changes its key format from time to time, so the real test is asking Gemini below
  gemini_(k, null, [{ role: 'user', parts: [{ text: 'Reply with the single word OK.' }] }]);   // throws if the key doesn't work
  P.setProperty('GEMINI_KEY', k);
  return { ready: true };
}
function gemini_(key, sys, contents, opts) {
  opts = opts || {};
  var P = PropertiesService.getScriptProperties(), models = [P.getProperty('GEMINI_MODEL')].concat(AI_MODELS_).filter(function (m, i, a) { return m && a.indexOf(m) == i; }),
    last = '', missing = 0, busy = 0, t0 = Date.now(), noThink = {};
  for (var i = 0; i < models.length; i++) {
    var body = { contents: contents, generationConfig: { maxOutputTokens: opts.max || 1500 } };
    /* quick answers: ask Gemini to think only a little (thinking is slow and uses up the answer's length) */
    if (opts.fast && !noThink[models[i]]) body.generationConfig.thinkingConfig = /^gemini-2\.5/.test(models[i]) ? { thinkingBudget: /pro/.test(models[i]) ? 128 : 0 } : { thinkingLevel: 'low' };
    if (opts.temp != null) body.generationConfig.temperature = opts.temp;
    if (opts.json) body.generationConfig.responseMimeType = 'application/json';
    if (sys) body.systemInstruction = { parts: [{ text: sys }] };
    if (opts.tools) body.tools = opts.tools;
    /* Google answers 503 ("experiencing high demand") or 500 when it's overloaded: wait a moment and try again,
       up to 3 times, then move on to the next model. */
    for (var tryN = 0; tryN < 3; tryN++) {
      var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[i] + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
      var code = r.getResponseCode(), j = {};
      try { j = JSON.parse(r.getContentText()); } catch (e) {}
      var msg = j.error && j.error.message ? j.error.message : '';
      if (code == 503 || code == 500 || code == 504 || code == 529) {
        busy++; last = 'busy';
        if (tryN < (opts.fast ? 1 : 2) && Date.now() - t0 < (opts.fast ? 20000 : 60000)) { Utilities.sleep(opts.fast ? 800 : 1500 * (tryN + 1)); continue; }
        break;   // still busy: next model
      }
      if (code == 404) { missing++; last = 'model ' + models[i] + ' not found'; break; }
      if ((code == 400 && /api.?key/i.test(msg)) || code == 401 || code == 403) throw new Error('Gemini didn\'t accept the key' + (msg ? ': ' + msg : '.'));
      if (code == 400 && body.generationConfig.thinkingConfig && /think/i.test(msg)) { noThink[models[i]] = 1; delete body.generationConfig.thinkingConfig; tryN--; continue; }   // this model can't take that setting: ask again without it
      if (code == 400) throw new Error('Gemini couldn\'t read that' + (msg ? ': ' + msg : '.'));
      if (code == 429) throw new Error('Gemini\'s free limit is used up for now. Try again in a minute.');
      if (code >= 300) throw new Error('Gemini error ' + code + (msg ? ': ' + msg : ''));
      if (missing && i == missing) P.setProperty('GEMINI_MODEL', models[i]);   // remember a working name only when the earlier ones no longer exist
      var c = j.candidates && j.candidates[0], parts = c && c.content && c.content.parts || [];
      var txt = parts.map(function (p) { return p.text || ''; }).join('').trim();
      if (!txt && c && c.finishReason == 'MAX_TOKENS' && !opts.retried) { opts.retried = 1; body.generationConfig.maxOutputTokens = (opts.max || 1500) * 2; tryN--; continue; }   // ran out of room while thinking: once more with more room
      if (!txt) throw new Error(c && c.finishReason == 'SAFETY' ? 'Gemini wouldn\'t answer that one.' : 'Gemini sent an empty answer. Try asking again.');
      if (opts.raw) return { text: txt, meta: c.groundingMetadata || {} };
      return txt;
    }
  }
  if (busy) throw new Error('BUSY: Gemini is very busy right now. Try again in a few minutes.');
  throw new Error('No Gemini model was available (' + last + ').');
}

/* A compact text copy of your data for Gemini to read: last 18 months of shifts, expenses and salaries, plus savings, rota, notes and payslip list */
function aiContext_() {
  var D = getData(), tz = Session.getScriptTimeZone(), now = new Date(), L = [];
  var cut = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth() - 3, 1), tz, 'yyyy-MM-dd'),     // full rows from here
      old = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth() - 23, 1), tz, 'yyyy-MM-dd');    // monthly totals back to here
  function csv(a) { return a.map(function (v) { return String(v == null ? '' : v).replace(/[\n,]+/g, ' '); }).join(','); }
  function r2(n) { return Math.round((+n || 0) * 100) / 100; }
  L.push('Today: ' + Utilities.formatDate(now, tz, 'EEEE d MMMM yyyy') + '. Currency GBP (£).');
  L.push('\n# Jobs (name, hourly rate £, weekly target hours)');
  (D.jobs || []).forEach(function (j) { L.push(csv([j.name, j.rate, j.target || ''])); });
  var sm = {};
  L.push('\n# Shifts logged since ' + cut + ' (date, job, start, end, hours, pay £)');
  (D.jobs || []).forEach(function (j) { (j.entries || []).forEach(function (e) {
    if (e.date >= cut) L.push(csv([e.date, j.name, e.start, e.end, e.hours, e.earn]));
    else if (e.date >= old) { var k = e.date.slice(0, 7) + '|' + j.name, m = sm[k] || (sm[k] = { n: 0, h: 0, e: 0 }); m.n++; m.h += +e.hours || 0; m.e += +e.earn || 0; }
  }); });
  if (Object.keys(sm).length) { L.push('\n# Older shifts, monthly totals (month, job, shifts, hours, pay £)'); Object.keys(sm).sort().forEach(function (k) { var m = sm[k], p = k.split('|'); L.push(csv([p[0], p[1], m.n, r2(m.h), r2(m.e)])); }); }
  L.push('\n# Salaries (month, job, amount £, hours, type, expenses £)');
  (D.salaries || []).forEach(function (s) { if (s.month >= old.slice(0, 7)) L.push(csv([s.month, s.job, s.amount, s.hours || '', s.type || 'regular', s.expenses || ''])); });
  var em = {};
  L.push('\n# Expenses since ' + cut + ', money spent (date, category, description, amount £)');
  (D.expenses || []).forEach(function (e) {
    if (e.date >= cut) L.push(csv([e.date, e.category, e.desc, e.amount]));
    else if (e.date >= old) { var k = e.date.slice(0, 7) + '|' + e.category, m = em[k] || (em[k] = { n: 0, a: 0 }); m.n++; m.a += +e.amount || 0; }
  });
  if (Object.keys(em).length) { L.push('\n# Older expenses, monthly totals (month, category, count, amount £)'); Object.keys(em).sort().forEach(function (k) { var m = em[k], p = k.split('|'); L.push(csv([p[0], p[1], m.n, r2(m.a)])); }); }
  L.push('\n# Money received, e.g. mileage (date, category, description, amount £)');
  (D.credits || []).forEach(function (e) { if (e.date >= old) L.push(csv([e.date, e.category, e.desc, e.amount])); });
  L.push('\n# Savings added (date, amount £, amount INR, rate)');
  (D.savings || []).forEach(function (s) { L.push(csv([s.date, s.amount, s.inr || '', s.rate || ''])); });
  L.push('\n# Rota, planned shifts (date, job, start, end, note)');
  (D.rota || []).forEach(function (p) { if (p.date >= cut) L.push(csv([p.date, p.job, p.start, p.end, p.note || ''])); });
  L.push('\n# Recurring payments (name, amount £, how often, next date)');
  (D.recurring || []).forEach(function (r) { L.push(csv([r.desc || r.name, r.amount, r.freq || r.every || '', r.next || ''])); });
  L.push('\n# Payslips uploaded (date, job, title)');
  (D.payslips || []).forEach(function (p) { L.push(csv([p.date, p.job, p.title])); });
  L.push('\n# Notes, newest first (folder, last updated, text)');
  (D.notes || []).filter(function (n) { return !n.deleted; }).sort(function (a, b) { return String(b.updated) < String(a.updated) ? -1 : 1; }).slice(0, 40)
    .forEach(function (n) { L.push(csv([n.job || 'General', String(n.updated).slice(0, 10), String(n.text).slice(0, 300)])); });
  return L.join('\n').slice(0, 120000);
}
function askAI(q, hist) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) throw new Error('Add your Gemini key first.');
  q = String(q || '').trim().slice(0, 2000);
  if (!q) throw new Error('Type a question first.');
  var sys = 'You are the assistant inside Shiftly, a personal app that tracks the user\'s work shifts, pay, payslips, expenses, savings and notes. ' +
    'Stay inside the app: answer about the user\'s own Shiftly data (jobs, shifts, pay, payslips, rota, expenses, savings, notes) using ONLY the data below. ' +
    'Only if the user clearly asks a general question that is not about their data (for example a tax rule or how something works) may you answer it from general knowledge, briefly, and say it is general information. ' +
    'Start with the direct answer in the first line, with the exact figure, then at most two short supporting lines. ' +
    'Recent months have one row per shift or expense; older months are monthly totals. Work totals out carefully from the rows, and say which rows or dates you used when it helps. ' +
    'If the data doesn\'t hold the answer, say so plainly instead of guessing. Keep answers short and friendly, use £ and UK date style, ' +
    'and use short bullet lists only when listing several things. You can read the data but cannot change it; if asked to add or edit something, tell them where in the app to do it.\n\n' + aiContext_();
  var contents = (Array.isArray(hist) ? hist : []).slice(-12).filter(function (m) { return m && m.t; }).map(function (m) {
    return { role: m.r == 'a' ? 'model' : 'user', parts: [{ text: String(m.t).slice(0, 4000) }] };
  });
  contents.push({ role: 'user', parts: [{ text: q }] });
  return gemini_(key, sys, contents, { fast: 1, max: 2500 });
}

/* ---------- Backup and restore ----------
   A full copy of this workbook goes into a "Shiftly backups" folder in your Drive every Sunday morning (and whenever you tap Back up now).
   The newest 10 copies are kept. Restoring first saves a "Before restore" copy of how things are now, then copies the backup's data back in. */
var BAK_KEEP_ = 10;
function bakFolder_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('BAKFOLDER');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var f2 = DriveApp.createFolder('Shiftly backups');
  P.setProperty('BAKFOLDER', f2.getId());
  return f2;
}
function bakAuto_() { return ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'backupWeekly'; }); }
function setAutoBackup(on) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'backupWeekly') ScriptApp.deleteTrigger(t); });
  if (on) ScriptApp.newTrigger('backupWeekly').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  PropertiesService.getScriptProperties().setProperty('BAKAUTO', on ? 'on' : 'off');
  return listBackups();
}
function backupWeekly() { try { makeBackup_('weekly'); } catch (e) { console.error('Weekly backup failed: ' + e); } }
function makeBackup_(kind) {
  var ss = ss_(), tz = Session.getScriptTimeZone(), f = bakFolder_();
  var label = kind == 'restore' ? ' (before restore)' : kind == 'manual' ? '' : ' (weekly)';
  var copy = DriveApp.getFileById(ss.getId()).makeCopy('Shiftly backup ' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm') + label, f);
  copy.setDescription(JSON.stringify({ shiftly: 1, kind: kind, cats: PropertiesService.getScriptProperties().getProperty('CATLIST') || '' }));
  var all = bakFiles_();
  all.slice(BAK_KEEP_).forEach(function (x) { try { DriveApp.getFileById(x.id).setTrashed(true); } catch (e) {} });   // keep the newest 10
  return copy;
}
function bakFiles_() {
  var it = bakFolder_().getFilesByType(MimeType.GOOGLE_SHEETS), out = [];
  while (it.hasNext()) {
    var f = it.next(), d = {};
    try { d = JSON.parse(f.getDescription() || '{}'); } catch (e) {}
    if (!d.shiftly) continue;
    out.push({ id: f.getId(), name: f.getName(), date: f.getDateCreated().toISOString(), kind: d.kind || 'manual', url: f.getUrl() });
  }
  return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}
function listBackups() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('BAKAUTO')) { setAutoBackup(true); }   // weekly backups are on unless you turn them off
  return { auto: bakAuto_(), folder: bakFolder_().getUrl(), list: bakFiles_() };
}
function backupNow() { makeBackup_('manual'); return listBackups(); }
function restoreBackup(id) {
  var ok = bakFiles_().filter(function (x) { return x.id === id; })[0];
  if (!ok) throw new Error('That backup isn\'t in your Shiftly backups folder any more.');
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    makeBackup_('restore');
    var src = SpreadsheetApp.openById(id), dst = ss_();
    src.getSheets().forEach(function (s) {
      var t = dst.getSheetByName(s.getName()) || dst.insertSheet(s.getName()), r = s.getLastRow(), c = s.getLastColumn();
      t.clearContents();
      if (!r || !c) return;
      if (t.getMaxRows() < r) t.insertRowsAfter(t.getMaxRows(), r - t.getMaxRows());
      if (t.getMaxColumns() < c) t.insertColumnsAfter(t.getMaxColumns(), c - t.getMaxColumns());
      var rg = s.getRange(1, 1, r, c), fm = rg.getFormulas(), v = rg.getValues(), tr = t.getRange(1, 1, r, c);
      tr.setNumberFormats(rg.getNumberFormats());
      tr.setValues(v.map(function (row, i) { return row.map(function (x, j) { return fm[i][j] || x; }); }));   // formulas stay formulas
    });
    var d = {}; try { d = JSON.parse(DriveApp.getFileById(id).getDescription() || '{}'); } catch (e) {}
    if (d.cats) PropertiesService.getScriptProperties().setProperty('CATLIST', d.cats);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  cacheClear_();
  return getData();
}

/* ---------- Paydays ----------
   Each job's pay schedule: how often, one payday to count from, and whether a weekend payday moves to the Friday before. */
function getPaydays() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PAYDAYS') || '{}'); } catch (e) { return {}; } }
function setPayday(sheet, cfg) {
  var all = getPaydays(), F = ['weekly', 'fortnightly', '4weekly', 'monthly-date', 'monthly-lastfri', 'monthly-lastwork', 'list'];
  sheet = String(sheet || '');
  if (!sheet) throw new Error('Pick a job first.');
  if (!cfg) delete all[sheet];
  else {
    if (F.indexOf(cfg.f) < 0) throw new Error('Pick how often you\'re paid.');
    if (cfg.f == 'list') {
      var ds = (Array.isArray(cfg.dates) ? cfg.dates : []).map(String).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
      ds = ds.filter(function (d, i) { return ds.indexOf(d) == i; }).sort().slice(-80);
      if (!ds.length) throw new Error('Add at least one payday date.');
      var fr = Math.round(+cfg.from); if (!(fr >= 1 && fr <= 31)) fr = 28;
      var bk = cfg.back == null || cfg.back === '' ? null : Math.round(+cfg.back); if (!(bk >= 0 && bk <= 3)) bk = null;
      var td = cfg.till == null || cfg.till === '' ? null : Math.round(+cfg.till), tb = cfg.tillBack == null || cfg.tillBack === '' ? null : Math.round(+cfg.tillBack);
      if (!(td >= 1 && td <= 31) || !(tb >= -1 && tb <= 3)) { td = null; tb = null; }   // no till date = count up to the payday
      all[sheet] = { f: 'list', dates: ds, from: fr, back: bk, till: td, tillBack: tb };   // count from day 'from', 'back' months before the payday's month, for one month
    } else {
      if ((cfg.f.indexOf('monthly-last') < 0) && !/^\d{4}-\d{2}-\d{2}$/.test(String(cfg.a || ''))) throw new Error('Enter one of your paydays.');
      all[sheet] = { f: cfg.f, a: String(cfg.a || ''), wk: !!cfg.wk };
    }
  }
  PropertiesService.getScriptProperties().setProperty('PAYDAYS', JSON.stringify(all));
  return all;
}


/* ---------- Payroll calendar ----------
   Reads an uploaded payroll calendar (PDF or photo) with Gemini and returns the pay dates in it, grouped if the
   calendar covers several pay groups (e.g. weekly and monthly). Period start/end and cut-off dates are left out. */
function readPayCalendar(b64, mime) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) throw new Error('NOKEY');
  mime = String(mime || 'application/pdf');
  if (!/^(application\/pdf|image\/(png|jpe?g|webp|heic|heif))$/.test(mime)) throw new Error('Upload the calendar as a PDF or a photo.');
  if (!b64 || b64.length > 14e6) throw new Error('That file is too big. Try a smaller PDF or photo.');
  var q = 'This is an employer\'s payroll calendar (pay date calendar). Find every PAY DATE: the day employees are paid. ' +
    'Do NOT include pay period start dates, period end dates, cut-off/deadline dates or timesheet dates. ' +
    'If the calendar has several pay groups (for example weekly, 4-weekly and monthly), keep them apart. ' +
    'Reply with JSON only, no other text, in this shape: {"groups":[{"name":"Monthly","dates":["2027-01-22","2027-02-19"]}],"year":"2026/27"}. ' +
    'Dates must be YYYY-MM-DD and must be printed in the calendar; never work any out. If there are no pay dates, reply {"groups":[]}.';
  var txt = gemini_(key, null, [{ role: 'user', parts: [{ inline_data: { mime_type: mime, data: b64 } }, { text: q }] }], { max: 6000 });
  var j = {};
  try { j = JSON.parse(txt.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()); } catch (e) {
    var m = txt.match(/\{[\s\S]*\}/); try { j = JSON.parse(m ? m[0] : '{}'); } catch (e2) { j = {}; }
  }
  var groups = (j.groups || []).map(function (g) {
    var ds = (g.dates || []).map(String).filter(function (d) { return /^20\d{2}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d)); });
    ds = ds.filter(function (d, i) { return ds.indexOf(d) == i; }).sort();
    return { name: String(g.name || 'Pay dates').slice(0, 40), dates: ds };
  }).filter(function (g) { return g.dates.length; });
  return { groups: groups, year: String(j.year || '').slice(0, 20) };
}


/* ---------- Rota import ----------
   Reads a rota (screenshot, PDF, or an Excel/CSV file sent as text) with Gemini, TWICE, independently, and compares
   the two reads. Shifts both reads agree on are marked sure; anything they disagree on is sent back for you to check.
   Returns everyone on the rota so you can pick yourself once; the app remembers your name. */
function rotaPrompt_(order) {
  var y = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return 'This is a work rota (staff schedule) from a shop, possibly for a whole team. Today is ' + y + '. ' +
    (order ? 'Go through it ONE DAY AT A TIME: for each day, read every person\'s cell for that day. ' : 'Go through it ONE PERSON AT A TIME: for each person, read their cell for every day. ') +
    'For every person, list every WORKING shift with its date, start and end time. Leave out days off, rest days, holidays, sickness, training without times, and blank cells. ' +
    'If a cell has two shifts (a split shift), list both. Ignore break lengths and total hours. ' +
    'Copy each cell\'s text exactly into "raw" and the printed weekday into "day" (Mon, Tue...). Times are 24-hour HH:MM. ' +
    'Dates are YYYY-MM-DD. Use the dates printed on the rota; if it only prints weekdays, use the week commencing date printed on it; if a year is missing, use the year that puts the date nearest today. Never guess a time that is not printed. ' +
    'Reply with JSON only: {"people":[{"name":"Name as printed","shifts":[{"date":"2027-01-04","day":"Mon","start":"09:00","end":"17:00","raw":"09:00 - 17:00"}]}],"from":"first date on the rota","to":"last date on the rota"}';
}
function rotaParse_(txt) {
  var j = {};
  try { j = JSON.parse(String(txt).replace(/^```(?:json)?\s*|\s*```$/g, '').trim()); } catch (e) {
    var m = String(txt).match(/\{[\s\S]*\}/); try { j = JSON.parse(m ? m[0] : '{}'); } catch (e2) { j = {}; } }
  var hm = function (t) { var m = String(t || '').match(/^(\d{1,2})[:.](\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; };
  var people = (j.people || []).map(function (p) {
    var sh = (p.shifts || []).map(function (x) { return { date: String(x.date || ''), day: String(x.day || '').slice(0, 3), start: hm(x.start), end: hm(x.end), raw: String(x.raw || '').slice(0, 60) }; })
      .filter(function (x) { return /^20\d\d-\d\d-\d\d$/.test(x.date) && !isNaN(new Date(x.date)) && x.start && x.end; });
    return { name: String(p.name || '').trim().slice(0, 60), shifts: sh };
  }).filter(function (p) { return p.name; });
  return { people: people, from: String(j.from || ''), to: String(j.to || '') };
}
function rotaKey_(n) { return String(n).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Compare two reads: per person, per date. Same times in both = sure. */
function rotaMerge_(A, B) {
  var mB = {}; B.people.forEach(function (p) { mB[rotaKey_(p.name)] = p; });
  var out = [];
  A.people.forEach(function (p) {
    var q = mB[rotaKey_(p.name)], used = {};
    var sh = p.shifts.map(function (x) {
      if (!q) return Object.assign({ sure: false, why: 'read once' }, x);
      var k = q.shifts.findIndex(function (y, i) { return !used[i] && y.date == x.date && y.start == x.start && y.end == x.end; });
      if (k >= 0) { used[k] = 1; return Object.assign({ sure: true }, x); }
      var o = q.shifts.findIndex(function (y, i) { return !used[i] && y.date == x.date; });
      if (o >= 0) { used[o] = 1; return Object.assign({ sure: false, why: 'times differ', alt: { start: q.shifts[o].start, end: q.shifts[o].end } }, x); }
      return Object.assign({ sure: false, why: 'second read missed it' }, x);
    });
    if (q) q.shifts.forEach(function (y, i) { if (!used[i]) sh.push(Object.assign({ sure: false, why: 'first read missed it' }, y)); });
    if (q) q.done = 1;
    out.push({ name: p.name, shifts: sh.sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; }) });
  });
  B.people.forEach(function (q) { if (!q.done) out.push({ name: q.name, shifts: q.shifts.map(function (y) { return Object.assign({ sure: false, why: 'read once' }, y); }) }); });
  return out;
}
function readRota(b64, mime, text) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) throw new Error('NOKEY');
  mime = String(mime || '');
  var part;
  if (text) part = { text: 'The rota, as rows of cells separated by " | ":\n' + String(text).slice(0, 60000) };
  else {
    if (!/^(application\/pdf|image\/(png|jpe?g|webp|heic|heif))$/.test(mime)) throw new Error('Upload the rota as a screenshot, PDF or Excel file.');
    if (!b64 || b64.length > 14e6) throw new Error('That file is too big. Try a smaller screenshot or PDF.');
    part = { inline_data: { mime_type: mime, data: b64 } };
  }
  var reads = [0, 1].map(function (o) {
    return rotaParse_(gemini_(key, null, [{ role: 'user', parts: [part, { text: rotaPrompt_(o) }] }], { max: 16000, temp: 0, json: true }));
  });
  return { people: rotaMerge_(reads[0], reads[1]), from: reads[0].from || reads[1].from, to: reads[0].to || reads[1].to };
}
/* One call applies a reviewed import: changed times, removals and new shifts on one job's rota */
function importRota(sheet, add, upd, rem) {
  sheet = String(sheet || '');
  var js = jobsSheet_(), jr = js.getRange('B:B').getValues().findIndex(function (x) { return x[0] === sheet; }) + 1;
  if (jr < 2) throw new Error('Choose a job');
  var name = String(js.getRange(jr, 1).getValue()), sh = rotaSheet_();
  (upd || []).forEach(function (u) {
    rotaRow_(sh, u.row, u.id); var st = hm_(u.start), en = hm_(u.end); if (!st || !en) return;
    sh.getRange(u.row, 5, 1, 2).setNumberFormat('@').setValues([[st, en]]);
  });
  (rem || []).slice().sort(function (a, b) { return b.row - a.row; }).forEach(function (u) { rotaRow_(sh, u.row, u.id); sh.deleteRow(u.row); });
  var rows = (add || []).slice(0, 200).map(function (x) { var st = hm_(x.start), en = hm_(x.end); return st && en ? [uid_(), sheet, name, day_(x.date), st, en, txt_(x.note || '').slice(0, 300)] : null; }).filter(Boolean);
  if (rows.length) {
    var r = sh.getLastRow() + 1;
    sh.getRange(r, 5, rows.length, 2).setNumberFormat('@');
    sh.getRange(r, 1, rows.length, 7).setValues(rows);
    sh.getRange(r, 4, rows.length, 1).setNumberFormat('dd/mm/yyyy');
  }
  return getData();
}

/* ---------- Pay rise history ----------
   Each change of a job's hourly rate is kept as { from: date, rate: new rate, prev: old rate }.
   Shifts dated before a change keep the old rate (their pay formula uses that number); shifts from the change on use the job's current rate. */
function getRateHist() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('RATEHIST') || '{}'); } catch (e) { return {}; } }
function setRateHist_(h) { PropertiesService.getScriptProperties().setProperty('RATEHIST', JSON.stringify(h)); }
/* The rate in force on a date, or null when it's the job's current rate */
function rateOn_(sheetName, date) {
  var L = (getRateHist()[sheetName] || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; });
  if (!L.length || date >= L[L.length - 1].from) return null;
  var r = L[0].prev;
  L.forEach(function (c) { if (date >= c.from) r = c.rate; });
  return r;
}
/* Keep shifts dated before 'from' on the old rate */
function freezeOld_(sh, from, oldRate) {
  var t = tot_(sh); if (t <= 4) return 0;
  var n = t - 4, v = sh.getRange(4, 1, n, 1).getValues(), f = sh.getRange(4, 6, n, 1).getFormulas(), c = 0;
  v.forEach(function (r, i) {
    if (!(r[0] instanceof Date) || ds_(r[0]) >= from) return;
    var fm = f[i][0];
    if (fm && /\$C\$\d+|Dashboard!\$G\$\d+/.test(fm)) { sh.getRange(i + 4, 6).setFormula('=ROUND(D' + (i + 4) + '*' + oldRate + ',2)'); c++; }
  });
  return c;
}
