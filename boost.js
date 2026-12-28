/* Shiftly boost: instant saves (optimistic UI), faster animations, lighter rendering.
   Load AFTER the main script in index.html. */
(function () {
  var st = document.createElement('style');
  st.textContent = 'body:before{display:none}.btn,select,input{-webkit-backdrop-filter:none;backdrop-filter:none}.pg{animation-duration:.22s!important}.pg .grid>.card,.pg .kpis>.card{animation-duration:.3s!important;animation-delay:0s!important}';
  st.textContent+='.pv{display:flex;flex-direction:column;place-items:initial;padding:0;background:var(--bgc);backdrop-filter:none;-webkit-backdrop-filter:none}.pvh{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid var(--ln)}.pvh b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pvh .btn{min-width:0;padding:7px 16px}.pvb{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 8px calc(24px + env(safe-area-inset-bottom));text-align:center}.pvc{display:block;margin:0 auto 12px;border-radius:8px;box-shadow:0 2px 18px rgba(0,0,0,.18);background:#fff;touch-action:pan-x pan-y pinch-zoom}';
  document.head.appendChild(st);

  animOne = function (e) {
    var to = +e.dataset.n, f = e.dataset.f, t0 = null;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { e.textContent = fmtN(to, f); return; }
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 550), k = 1 - Math.pow(1 - p, 3); e.textContent = fmtN(to * k, f); if (p < 1) requestAnimationFrame(step); else e.textContent = fmtN(to, f); }
    requestAnimationFrame(step);
  };

  var FAST = { saveJobEntry: 1, saveExpense: 1, saveSaving: 1, delEntry: 1 }, Q = 0, VER = 0;
  function mins(t) { var p = String(t).split(':'); return +p[0] * 60 + +p[1]; }
  function jobOf(sheet) { return D.jobs.filter(function (x) { return x.sheet == sheet; })[0]; }
  function opt(fn, a) {
    if (fn == 'saveJobEntry') {
      var j = jobOf(a[0]), o = a[2]; if (!j || !o.start || !o.end) return;
      var h = Math.round(((mins(o.end) - mins(o.start) + 1440) % 1440) / 60 * 100) / 100, n = { date: o.date, start: o.start, end: o.end, hours: h, earn: Math.round(h * j.rate * 100) / 100 };
      if (a[1]) { var e = j.entries.filter(function (x) { return x.row == a[1]; })[0]; if (e) for (var k in n) e[k] = n[k]; }
      else { n.row = 0; n.pend = 1; j.entries.push(n); }
    } else if (fn == 'saveExpense') {
      var o2 = a[1], cr = o2.type == 'credit', n2 = { date: o2.date, category: o2.category, desc: o2.desc || '', amount: parseFloat(o2.amount) || 0 };
      D.credits = D.credits || []; if (cr) n2.credit = true;
      if (a[0]) {   // an edit can move an entry between spent and received
        [D.expenses, D.credits].forEach(function (L) { var i = L.findIndex(function (x) { return x.row == a[0]; }); if (i >= 0) L.splice(i, 1); });
        n2.row = a[0]; (cr ? D.credits : D.expenses).push(n2);
      } else { n2.row = 0; n2.pend = 1; (cr ? D.credits : D.expenses).push(n2); }
    } else if (fn == 'saveSaving') {
      var o3 = a[1], n3 = { date: o3.date, amount: parseFloat(o3.amount) || 0, rate: parseFloat(o3.rate) || null, inr: o3.inr === '' || o3.inr == null ? null : parseFloat(o3.inr) || 0 };
      if (a[0]) { var e3 = D.savings.filter(function (x) { return x.row == a[0]; })[0]; if (e3) for (var k3 in n3) e3[k3] = n3[k3]; }
      else { n3.row = 0; n3.pend = 1; D.savings.push(n3); }
    } else if (fn == 'delEntry') {
      var Ls = a[0] == 'Expenses Log' ? [D.expenses, D.credits || []] : [a[0] == 'Savings Log' ? D.savings : (jobOf(a[0]) || { entries: [] }).entries];
      Ls.forEach(function (L) { var i = L.findIndex(function (x) { return x.row == a[1]; }); if (i >= 0) L.splice(i, 1); });
      Ls.forEach(function (L) { L.forEach(function (x) { if (x.row > a[1]) x.row--; }); });
    }
  }
  function sync() {
    var v = VER;
    google.script.run.withSuccessHandler(function (d) { if (Q == 0 && v == VER) { D = d; render(); } }).withFailureHandler(function () {}).getData();
  }
  api = function (fn) {
    var a = [].slice.call(arguments, 1);
    if (FAST[fn]) { opt(fn, a); VER++; render(); toast('Saved'); } else toast('Saving...');
    Q++;
    var r = google.script.run
      .withSuccessHandler(function (d) {
        Q--;
        if (d && d.jobs) { if (Q == 0) { D = d; render(); } toast('Saved to your sheet'); }
        else if (Q == 0) sync();
      })
      .withFailureHandler(function (e) { Q--; toast(e.message || 'Could not save', 1); sync(); });
    r[fn].apply(r, a);
  };
  var busy = function () { toast('Still syncing, one moment', 1); };
  var _ef = entryForm; entryForm = function (j, e) { if (e && e.pend) return busy(); _ef.apply(null, arguments); };
  var _sf = savForm; savForm = function (e) { if (e && e.pend) return busy(); _sf(e); };
  var _xf = expForm; expForm = function (e) { if (e && e.pend) return busy(); _xf.apply(null, arguments); };
  var _del = del; del = function (s, r, w) { if (!r) return busy(); _del(s, r, w); };

  /* ---------- load libraries only when needed ---------- */
  var LIB = {}, CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
  var XLSX_U = CDN + 'xlsx/0.18.5/xlsx.full.min.js', JSPDF_U = CDN + 'jspdf/2.5.1/jspdf.umd.min.js', PDFJS_U = CDN + 'pdf.js/3.11.174/pdf.min.js', PDFW_U = CDN + 'pdf.js/3.11.174/pdf.worker.min.js', JSZIP_U = CDN + 'jszip/3.10.1/jszip.min.js';
  function lib(u) {
    return LIB[u] || (LIB[u] = new Promise(function (res, rej) {
      var el = document.createElement('script'); el.src = u; el.onload = res;
      el.onerror = function () { delete LIB[u]; rej(new Error('Could not load a tool. Check your connection.')); };
      document.head.appendChild(el);
    }));
  }

  /* ---------- save a file: share sheet on phones, "Save as" picker on desktop ---------- */
  function anchor(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 4000);
  }
  function saveBlob(blob, name) {
    var file = new File([blob], name, { type: blob.type }), phone = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    if (phone && navigator.canShare && navigator.canShare({ files: [file] }))
      return navigator.share({ files: [file], title: name }).catch(function (e) { if (!e || e.name !== 'AbortError') anchor(blob, name); });
    if (window.showSaveFilePicker) {
      var ext = name.split('.').pop(), acc = {}; acc[blob.type] = ['.' + ext];
      return window.showSaveFilePicker({ suggestedName: name, types: [{ description: ext.toUpperCase() + ' file', accept: acc }] })
        .then(function (fh) { return fh.createWritable().then(function (w) { return w.write(blob).then(function () { return w.close(); }); }); })
        .catch(function (e) { if (!e || e.name !== 'AbortError') anchor(blob, name); });
    }
    anchor(blob, name); return Promise.resolve();
  }

  /* ---------- download job data (xlsx / pdf) ---------- */
  function dmy(s) { return s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function xlsxBlob(j, es, per) {
    var rows = [[j.name + ' - ' + per], [], ['Date', 'Start', 'End', 'Hours', 'Earnings (GBP)']].concat(es.map(function (e) { return [dmy(e.date), e.start, e.end, e.hours, e.earn]; }));
    rows.push([], ['Total', '', '', sum(es, 'hours'), sum(es, 'earn')]);
    var ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 13 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 15 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, j.name.replace(/[\\\/?*\[\]:]/g, '').slice(0, 31) || 'Shifts');
    return new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function pdfBlob(j, es, per) {
    var d = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), y = 60, X = [40, 140, 210, 280, 470];
    d.setFont('helvetica', 'bold'); d.setFontSize(20); d.text(j.name, 40, y); y += 22;
    d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(110); d.text(per + '   |   Rate ' + money(j.rate) + ' per hour', 40, y); y += 30; d.setTextColor(0);
    function line(c, bold) { d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(11); c.forEach(function (t, i) { if (i > 2) d.text(String(t), X[i] + 60, y, { align: 'right' }); else d.text(String(t), X[i], y); }); y += 20; }
    line(['Date', 'Start', 'End', 'Hours', 'Earnings'], 1); d.setDrawColor(190); d.line(40, y - 14, 555, y - 14);
    es.forEach(function (e) { if (y > 790) { d.addPage(); y = 60; } line([dmy(e.date), e.start, e.end, hrs(e.hours), money(e.earn)]); });
    d.line(40, y - 14, 555, y - 14); y += 4; line(['Total', '', '', hrs(sum(es, 'hours')), money(sum(es, 'earn'))], 1);
    return d.output('blob');
  }
  exportForm = function (j, es) {
    var list = es.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }), per = label();
    lib(XLSX_U).catch(function () {}); lib(JSPDF_U).catch(function () {});   // preload while you choose
    form('Download ' + j.name + ' data', [{ k: 'fmt', label: 'Format', opts: ['Excel (.xlsx)', 'PDF (.pdf)'] }], function (r) {
      var xl = /xlsx/.test(r.fmt), base = j.name.replace(/[^\w\- ]/g, '') + ' shifts', name = base + (xl ? '.xlsx' : '.pdf');
      if (!list.length) return toast('No shifts in this period to download', 1);
      lib(xl ? XLSX_U : JSPDF_U).then(function () { return saveBlob(xl ? xlsxBlob(j, list, per) : pdfBlob(j, list, per), name); })
        .then(function () { toast('Ready: ' + name); }, function (e) { toast(e.message || 'Could not create the file', 1); });
    }, h('div', { class: 'mu' }, list.length + (list.length == 1 ? ' shift' : ' shifts') + ' for ' + per + '. Change the filter on the job page first to export a different period. On iPhone, choose "Save to Files" to pick a location.'));
  };
  /* ---------- download any table (savings, expenses, salaries) as Excel or PDF ----------
     T = { name, title, sub, cols: [{ t: heading, w: width, num: true, z: Excel number format, f: PDF formatter }], rows: [[raw values]], total: [raw values] } */
  function tXlsx(T) {
    var clean = function (r) { return r.map(function (v) { return typeof v === 'number' && !isFinite(v) ? '' : v; }); };
    var head = T.cols.map(function (c) { return c.t; }), rows = [[T.title + (T.sub ? ' - ' + T.sub : '')], [], head].concat(T.rows.map(clean));
    if (T.total) rows.push([], clean(T.total));
    var ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = T.cols.map(function (c) { return { wch: c.w || 14 }; });
    rows.forEach(function (r, ri) { if (ri < 3) return; T.cols.forEach(function (c, ci) { var a = XLSX.utils.encode_cell({ r: ri, c: ci }); if (c.z && ws[a] && typeof ws[a].v === 'number') ws[a].z = c.z; }); });
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, String(T.name).replace(/[\\\/?*\[\]:]/g, '').slice(0, 31) || 'Data');
    return new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function tPdf(T) {
    var d = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), y = 60, L = 40, W = 515, tw = T.cols.reduce(function (t, c) { return t + (c.w || 14); }, 0), x = L, X = [];
    T.cols.forEach(function (c) { var w = (c.w || 14) / tw * W; X.push([x, w]); x += w; });
    d.setFont('helvetica', 'bold'); d.setFontSize(20); d.text(T.title, L, y); y += 22;
    if (T.sub) { d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(110); d.text(T.sub, L, y); d.setTextColor(0); y += 30; } else y += 10;
    function fit(t, w) { t = String(t == null ? '' : t); if (d.getTextWidth(t) <= w - 6) return t; while (t.length > 1 && d.getTextWidth(t + '…') > w - 6) t = t.slice(0, -1); return t + '…'; }
    function line(r, bold, raw, tot) { d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(10.5);
      r.forEach(function (v, i) { var c = T.cols[i], bad = typeof v === 'number' && !isFinite(v), t = raw ? v : (v === '' || v == null || bad ? '' : c.f && (!tot || typeof v === 'number') ? c.f(v) : v), p = X[i]; t = fit(t, p[1]);
        if (c.num) d.text(t, p[0] + p[1] - 4, y, { align: 'right' }); else d.text(t, p[0], y); }); y += 19; }
    line(T.cols.map(function (c) { return c.t; }), 1, 1); d.setDrawColor(190); d.line(L, y - 13, L + W, y - 13);
    T.rows.forEach(function (r) { if (y > 790) { d.addPage(); y = 60; } line(r); });
    if (T.total) { d.line(L, y - 13, L + W, y - 13); y += 4; line(T.total, 1, 0, 1); }
    return d.output('blob');
  }
  window.dlTable = function (T) {
    lib(XLSX_U).catch(function () {}); lib(JSPDF_U).catch(function () {});
    if (!T.rows.length) return toast(T.empty || 'Nothing to download', 1);
    form('Download ' + T.name, [{ k: 'fmt', label: 'Format', opts: ['Excel (.xlsx)', 'PDF (.pdf)'] }], function (r) {
      var xl = /xlsx/.test(r.fmt), name = (T.file || T.name).replace(/[^\w\- ]/g, '') + (xl ? '.xlsx' : '.pdf');
      lib(xl ? XLSX_U : JSPDF_U).then(function () { return saveBlob(xl ? tXlsx(T) : tPdf(T), name); })
        .then(function () { toast('Ready: ' + name); }, function (e) { toast(e.message || 'Could not create the file', 1); });
    }, h('div', { class: 'mu' }, T.rows.length + (T.rows.length == 1 ? ' row' : ' rows') + (T.sub ? ' for ' + T.sub : '') + '. Change the filters first to download something different. On iPhone, choose "Save to Files" to pick a location.'));
  };
  /* ---------- download payslips as one ZIP of PDFs ---------- */
  function payB64(p) {
    if (PDFC[p.id]) return Promise.resolve(PDFC[p.id]);
    return new Promise(function (res, rej) { google.script.run.withSuccessHandler(function (b) { PDFC[p.id] = b; res(b); }).withFailureHandler(rej).getPayslipData(p.id); });
  }
  window.payB64 = payB64;
  window.saveFile = function (blob, name) { saveBlob(blob, name); };
  /* Text of a PDF as lines, top to bottom: pieces of text at the same height on the page are joined left to right */
  window.loadXLSX = function () { return lib(XLSX_U); };
  window.loadJsPDF = function () { return lib(JSPDF_U); };
  window.slipLines = function (u8) {
    return lib(PDFJS_U).then(function () {
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW_U;
      return pdfjsLib.getDocument({ data: u8 }).promise;
    }).then(function (pdf) {
      var out = [], seq = Promise.resolve();
      for (var n = 1; n <= Math.min(pdf.numPages, 4); n++) (function (n) {
        seq = seq.then(function () { return pdf.getPage(n); }).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
          var rows = [];
          tc.items.forEach(function (it) {
            if (!it.str || !it.str.trim()) return; var y = it.transform[5], x = it.transform[4], r = null;
            for (var i = 0; i < rows.length; i++) if (Math.abs(rows[i].y - y) < 3) { r = rows[i]; break; }
            if (!r) { r = { y: y, it: [] }; rows.push(r); } r.it.push({ x: x, s: it.str });
          });
          rows.sort(function (a, b) { return b.y - a.y; }).forEach(function (r) { r.it.sort(function (a, b) { return a.x - b.x; }); out.push(r.it.map(function (i) { return i.s; }).join(' ')); });
        });
      })(n);
      return seq.then(function () { return out; });
    });
  };
  window.dlZip = function (ps, sub) {
    if (!ps.length) return toast('No payslips to download', 1);
    lib(JSZIP_U).catch(function () {});
    form('Download payslips', [{ k: 'n', label: 'Payslips', opts: [ps.length + (ps.length == 1 ? ' payslip' : ' payslips') + ' as one ZIP'] }], function () {
      var name = ('Payslips ' + sub).replace(/[^\w\- ]/g, '').trim() + '.zip', used = {}, i = 0;
      lib(JSZIP_U).then(function () {
        var z = new JSZip();
        function next() {
          if (i >= ps.length) { toast('Making the ZIP...'); return z.generateAsync({ type: 'blob', compression: 'STORE' }); }
          var p = ps[i++]; toast('Adding ' + i + ' of ' + ps.length + '...');
          return payB64(p).then(function (b64) {
            var base = (String(p.date).slice(0, 10) + ' ' + (p.title || 'payslip')).replace(/[\\\/:*?"<>|]/g, '_').trim(), n = base + '.pdf', k = 2;
            while (used[n]) n = base + ' (' + (k++) + ').pdf'; used[n] = 1; z.file(n, b64, { base64: true }); return next();
          });
        }
        return next();
      }).then(function (blob) { return saveBlob(blob, name); })
        .then(function () { toast('Ready: ' + name); }, function (e) { toast((e && e.message) || 'Could not make the ZIP', 1); });
    }, h('div', { class: 'mu' }, 'The payslips shown with your current Year and Job filters (' + sub + '). Each PDF is named by pay date. On iPhone, choose "Save to Files".'));
  };
  window.WPX = { xlsxBlob: xlsxBlob, pdfBlob: pdfBlob };

  /* ---------- open payslips inside the app ---------- */
  var PDFC = {};
  function b2blob(b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: 'application/pdf' }); }
  viewPay = function (p) {
    var body = h('div', { class: 'pvb' }, h('p', { class: 'empty' }, 'Opening payslip...')), o = h('div', { class: 'ov pv' });
    var sv = h('button', { class: 'btn g', onclick: function () { if (PDFC[p.id]) saveBlob(b2blob(PDFC[p.id]), (p.title || 'payslip') + '.pdf'); } }, 'Save / Share');
    o.append(h('div', { class: 'pvh' }, h('b', null, p.title), h('div', { class: 'row' }, sv, h('button', { class: 'btn', onclick: function () { o.remove(); } }, 'Done'))), body);
    document.body.append(o);
    function show(b64) {
      lib(PDFJS_U).then(function () {
        pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW_U;
        return pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }) }).promise;
      }).then(function (pdf) {
        body.textContent = '';
        var seq = Promise.resolve(), dpr = Math.min(window.devicePixelRatio || 1, 3);
        for (var n = 1; n <= pdf.numPages; n++) (function (n) {
          seq = seq.then(function () { return pdf.getPage(n); }).then(function (pg) {
            var sc = (body.clientWidth - 16) / pg.getViewport({ scale: 1 }).width, vp = pg.getViewport({ scale: sc * dpr }), cv = h('canvas', { class: 'pvc' });
            cv.width = vp.width; cv.height = vp.height; cv.style.width = vp.width / dpr + 'px'; cv.style.height = vp.height / dpr + 'px'; body.append(cv);
            return pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          });
        })(n);
        return seq;
      }).catch(function (e) { body.textContent = ''; body.append(h('p', { class: 'empty' }, 'Could not display this PDF. ' + (e.message || ''))); });
    }
    if (PDFC[p.id]) return show(PDFC[p.id]);
    google.script.run.withSuccessHandler(function (b64) { PDFC[p.id] = b64; show(b64); })
      .withFailureHandler(function (e) { body.textContent = ''; body.append(h('p', { class: 'empty' }, e.message || 'Could not open the payslip')); }).getPayslipData(p.id);
  };
})();
