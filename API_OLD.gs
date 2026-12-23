/** Api.gs - replaces your existing Api.gs. (Adds savePayslipInfo, saveSalary, delSalary, saveNote, delNote.) */
var API = {
  getData: getData, getPayslipData: getPayslipData, getRates: getRates, getProfile: getProfile, saveJobEntry: saveJobEntry, saveExpense: saveExpense, saveSaving: saveSaving, delEntry: delEntry,
  saveJob: saveJob, delJob: delJob, addPayslip: addPayslip, savePayslipInfo: savePayslipInfo, delPayslip: delPayslip,
  saveSalary: saveSalary, delSalary: delSalary, saveNote: saveNote, delNote: delNote
};
var READ_ = { getData: 1, getPayslipData: 1, getRates: 1, getProfile: 1 };
var FAST_ = { saveJobEntry: 1, saveExpense: 1, saveSaving: 1, delEntry: 1 };

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var pin = PropertiesService.getScriptProperties().getProperty('PIN');
    if (!pin) throw new Error('No PIN set on the server yet');
    var cache = CacheService.getScriptCache();
    var fails = +cache.get('fails') || 0;
    if (fails >= 5) throw new Error('Too many wrong PINs. Try again in 15 minutes.');
    if (String(req.pin) !== String(pin)) {
      cache.put('fails', String(fails + 1), 900);
      throw new Error('Wrong PIN');
    }
    cache.remove('fails');
    if (req.fn === 'ping') out = { ok: true, data: true };
    else {
      if (!Object.prototype.hasOwnProperty.call(API, req.fn)) throw new Error('Unknown action');
      var write = !READ_[req.fn];
      if (write) { cacheClear_(); FASTMODE_ = !!FAST_[req.fn]; }
      var res, wasFast;
      try { res = API[req.fn].apply(null, req.args || []); }
      finally { if (write) cacheClear_(); wasFast = FASTMODE_; FASTMODE_ = false; }
      if (write && wasFast) res = true;
      out = { ok: true, data: res };
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
