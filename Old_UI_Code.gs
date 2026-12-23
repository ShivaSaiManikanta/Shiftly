/** Shiftly - web app bound to your Work Hours workbook. */
var JOBS = 'Portal Jobs', EXP = 'Expenses Log', PS = 'Portal Payslips', PF = 'Work Portfolio Payslips';
var CORE = { 'Co-op Log': 'Dashboard!$G$5', 'Papa Johns Log': 'Dashboard!$G$6' };
var CATS = ['Rent', 'Groceries', 'Bills', 'Credit cards', 'Car', 'Petrol', 'Eating out', 'Splitwise', 'TapTap'];
var SAV = 'Savings Log', SAL = 'Portal Salaries', NOTES = 'Portal Notes';

function doGet() {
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
  // Re-applies the category dropdown in the sheet itself, but only when CATS changes.
  var P = PropertiesService.getScriptProperties(), key = CATS.join('|');
  if (P.getProperty('CATV') !== key) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(CATS, true).setAllowInvalid(true).build();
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
  var s = ss_(), js = jobsSheet_(), jobs = [], n = js.getLastRow() - 1;
  var rows = n > 0 ? js.getRange(2, 1, n, 6).getValues() : [];
  autoLogos_(js, rows);
  rows.forEach(function (r, i) {
    var sh = s.getSheetByName(r[1]); if (!sh) return;
    jobs.push({ name: r[0], sheet: r[1], rate: +r[2] || 0, target: +r[3] || 0, core: !!CORE[r[1]], logo: String(r[4] || ''), site: String(r[5] || ''), entries: readJob_(sh, +r[2] || 0) });
  });
  var es = expSheet_(), ex = [], cats = CATS.slice();
  var t = tot_(es);
  if (t > 4) es.getRange(4, 1, t - 4, 4).getValues().forEach(function (r, i) {
    if (r[0] instanceof Date) {
      var c = String(r[1]);
      if (c && cats.indexOf(c) < 0) cats.push(c);
      ex.push({ row: i + 4, date: ds_(r[0]), category: c, desc: String(r[2]), amount: +r[3] || 0 });
    }
  });
  return { jobs: jobs, expenses: ex, cats: cats, payslips: readPay_(), savings: readSav_(), salaries: readSal_(), notes: readNotes_() };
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
  sh.getRange(r, 6).setFormula('=ROUND(D' + r + '*' + ref + ',2)');
  if (!CORE[sheetName]) {
    var n = tot_(sh) - 3;
    sh.getRange(4, 4, n, 1).setNumberFormat('0.00');
    sh.getRange(4, 6, n, 1).setNumberFormat('£#,##0.00');
  }
  return getData();
}
function saveExpense(row, o) {
  var sh = expSheet_(), amt = parseFloat(o.amount);
  if (isNaN(amt)) throw new Error('Enter an amount');
  if (!o.category) throw new Error('Choose a category');
  var r = row ? (check_(sh, row), row) : slot_(sh, [4]);
  sh.getRange(r, 1).setNumberFormat('dd/mm/yyyy').setValue(day_(o.date));
  sh.getRange(r, 2, 1, 3).setValues([[o.category, o.desc || '', amt]]);
  sh.getRange(r, 4).setNumberFormat('£#,##0.00');
  return getData();
}
function delEntry(sheetName, row) {
  var sh = ss_().getSheetByName(sheetName); check_(sh, row);
  if (tot_(sh) <= 5) sh.getRange(row, 1, 1, sheetName === SAV ? 4 : sheetName === EXP ? 4 : 6).clearContent();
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
    var oldSite = String(js.getRange(i, 6).getValue() || '');
    if (site !== null && site !== oldSite) {
      head_(js, 6, 'Website'); js.getRange(i, 6).setValue(site);
      if (lg === null && site) { var f = ''; try { f = findLogo_(name, site); } catch (e) {} if (f) lg = f; }   // new website: look up its logo
    }
    if (lg !== null) { head_(js, 5, 'Logo'); js.getRange(i, 5).setValue(lg); tried_(sheetName); }
    if (CORE[sheetName]) { if (Math.abs((+js.getRange(i, 3).getValue() || 0) - rate) > 1e-9) coreCell_(sheetName).setValue(rate); }
    else {
      var nn = name + ' Log';
      if (nn !== sheetName) { if (s.getSheetByName(nn)) throw new Error('"' + nn + '" already exists'); s.getSheetByName(sheetName).setName(nn); js.getRange(i, 2).setValue(nn); }
      js.getRange(i, 1).setValue(name); js.getRange(i, 3).setValue(rate);
    }
  }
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
  sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(function (r, i) {
    if (!r[4]) return;
    var d = r[2] instanceof Date ? ds_(r[2]) : String(r[2]);
    out.push({ row: i + 2, title: String(r[0]), job: String(r[1]), date: d, year: d.slice(0, 4), id: String(r[4]), logo: String(r[6] || ''),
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
function addPayslip(o) {
  if (!o || !o.data) throw new Error('No file received');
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
  sh.appendRow([txt_(name.replace(/\.pdf$/i, '')), txt_(o.job), d, d.getFullYear(), f.getId(), new Date(), lg]);
  sh.getRange(sh.getLastRow(), 3).setNumberFormat('dd/mm/yyyy');
  return getData();
}
/** Edits a payslip's name, job, pay date and logo. The PDF itself is renamed to match. */
function savePayslipInfo(row, id, o) {
  var sh = ss_().getSheetByName(PS);
  if (!sh || row < 2 || String(sh.getRange(row, 5).getValue()) !== String(id)) throw new Error('Payslip not found. Refresh and try again.');
  var title = txt_(o.title).slice(0, 120); if (!title) throw new Error('Enter a name for this payslip');
  var d = day_(o.date);
  sh.getRange(row, 1, 1, 4).setValues([[title, txt_(o.job), d, d.getFullYear()]]);
  sh.getRange(row, 3).setNumberFormat('dd/mm/yyyy');
  if (o.logo !== undefined) { head_(sh, 7, 'Logo'); sh.getRange(row, 7).setValue(logo_(o.logo)); }
  try { DriveApp.getFileById(id).setName(title.replace(/[^\w .()\-]/g, '_') + '.pdf'); } catch (e) {}
  return getData();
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
  head_(sh, 7, 'Pinned');
  return sh;
}
function readNotes_() {
  var sh = ss_().getSheetByName(NOTES), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(function (r, i) {
    if (!r[0]) return;
    out.push({ row: i + 2, id: String(r[0]), job: String(r[1]), sheet: String(r[2]), pinned: r[6] === true || /^(true|yes|1)$/i.test(String(r[6])),
      date: r[3] instanceof Date ? ds_(r[3]) : String(r[3]).slice(0, 10), text: String(r[4]),
      updated: r[5] instanceof Date ? r[5].toISOString() : String(r[5]) });
  });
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
function delNote(row, id) {
  var sh = ss_().getSheetByName(NOTES);
  if (!sh || row < 2 || row > sh.getLastRow() || String(sh.getRange(row, 1).getValue()) !== String(id)) throw new Error('That note no longer exists. Refresh and try again.');
  sh.deleteRow(row);
  return getData();
}
