/* Shiftly shim: remembers this device (passcode only if Passcode Lock is on), instant start from cache, serialised writes. */
var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyoFeK5ERSxV77M3mqPq2XH0tVbeoLl_8-FNA02MQU51XgvMh4hGQSWDUbNGYoBoPvP3g/exec'; // ends in /exec

(function () {
  function g(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function r(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function sg(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ss(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) {} }

  /* Clean up everything the old Face ID / saved-PIN version stored. */
  ['wp_pin', 'wp_fid', 'wp_cid', 'wp_fidq'].forEach(r);

  /* ---------- Passcode screen (iOS style). Shown once to connect a new device, and on open only if Passcode Lock is on. ---------- */
  var css = document.createElement('style');
  css.textContent = '.xlk{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;background:var(--xbg,#f2f2f7);color:var(--xtx,#000);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);transition:opacity .3s,transform .3s;-webkit-user-select:none;user-select:none}'
    + 'html[data-theme=dark] .xlk{background:#000;color:#fff}.xlk.out{opacity:0;transform:scale(1.06)}'
    + '.xlk svg.lki{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;margin-bottom:14px}'
    + '.xlk h2{margin:0;font-size:20px;font-weight:600;letter-spacing:.38px}.xlk p{margin:6px 32px 0;max-width:300px;text-align:center;font-size:15px;line-height:20px;color:rgba(128,128,133,1)}.xlk p.er{color:#ff3b30}'
    + '.xlk .ds{display:flex;gap:18px;height:14px;margin:26px 0 44px}.xlk .ds i{width:13px;height:13px;border-radius:50%;box-shadow:inset 0 0 0 1.5px currentColor;transition:background .1s}.xlk .ds i.f{background:currentColor}'
    + '.xlk .ds.sk{animation:xlks .45s}@keyframes xlks{20%{transform:translateX(-12px)}40%{transform:translateX(10px)}60%{transform:translateX(-7px)}80%{transform:translateX(4px)}}'
    + '.xlk .kp{display:grid;grid-template-columns:repeat(3,78px);gap:16px 26px}.xlk .kp button{width:78px;height:78px;border-radius:50%;border:0;padding:0;background:rgba(118,118,128,.14);color:inherit;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .35s}'
    + 'html[data-theme=dark] .xlk .kp button{background:rgba(118,118,128,.3)}.xlk .kp button:active{background:rgba(118,118,128,.42);transition:none}.xlk .kp b{font-size:36px;line-height:40px;font-weight:400}.xlk .kp small{font-size:10px;font-weight:600;letter-spacing:2px;height:12px}'
    + '.xlk .kp button.t{background:none!important;font-size:17px}.xlk .kp button.z{visibility:hidden}.xlk .kp button.t:active{opacity:.4}.xlk .kp button.go{color:var(--ac,#007aff);font-weight:600}.xlk .kp button.go:disabled{opacity:.3}'
    + '.xlk.chk .kp{opacity:.35;pointer-events:none}@media (max-height:680px){.xlk .kp{grid-template-columns:repeat(3,70px);gap:12px 22px}.xlk .kp button{width:70px;height:70px}.xlk .ds{margin:20px 0 30px}}';
  document.head.appendChild(css);

  var KEY = 'wp_key', LOCK = 'wp_lock';
  var loginP = null, PIN = g(KEY) || sg('wp_s'), hiddenAt = 0;
  if (PIN && !g(KEY)) s(KEY, PIN);
  var readyRes, ready = new Promise(function (res) { readyRes = res; });
  function lockOn() { return g(LOCK) === '1'; }

  function post(pin, fn, args) {
    return fetch(APPS_SCRIPT_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin: pin, fn: fn, args: args || [] }) })
      .then(function (x) { return x.json(); }, function () { throw new Error('Can\'t reach your sheet. Check your connection.'); });
  }
  var LOCKSVG = '<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
  var LET = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };
  /* mode 'connect': first time on this device, checked with your sheet. mode 'lock': Passcode Lock, checked on the phone. */
  function passcode(mode, msg) {
    return new Promise(function (resolve) {
      var o = document.createElement('div'); o.className = 'xlk'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Passcode');
      var conn = mode === 'connect', need = conn ? 0 : PIN.length;
      o.innerHTML = LOCKSVG + '<h2>' + (conn ? 'Connect Shiftly' : 'Enter Passcode') + '</h2><p aria-live="polite"></p><div class="ds" aria-hidden="true"></div><div class="kp"></div>';
      var P = o.querySelector('p'), ds = o.querySelector('.ds'), kp = o.querySelector('.kp'), v = '', busy = false, goB = null;
      function say(t, bad) { P.textContent = t; P.className = bad ? 'er' : ''; }
      say(msg || (conn ? 'Enter your Shiftly PIN. You only need to do this once on this iPhone.' : 'Enter your PIN to open Shiftly'));
      function dots() { var n = need || Math.max(4, v.length), x = ''; for (var i = 0; i < n; i++) x += '<i class="' + (i < v.length ? 'f' : '') + '"></i>'; ds.innerHTML = x; if (goB) goB.disabled = !v.length || busy; }
      function bad(t) { busy = false; v = ''; o.classList.remove('chk'); say(t, 1); ds.classList.remove('sk'); void ds.offsetWidth; ds.classList.add('sk'); if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {} dots(); }
      function done() { document.removeEventListener('keydown', key); o.classList.add('out'); setTimeout(function () { o.remove(); }, 300); resolve(PIN); }
      function submit() {
        if (!v || busy) return;
        if (!conn) { if (v === PIN) done(); else bad('Wrong PIN. Try again.'); return; }
        busy = true; o.classList.add('chk'); say('Checking…'); var pin = v;
        post(pin, 'ping').then(function (res) {
          if (res.ok) { PIN = pin; s(KEY, pin); ss('wp_s', pin); done(); }
          else bad(res.error === 'Wrong PIN' ? 'That PIN didn\'t work. Try again.' : (res.error || 'Could not connect'));
        }, function (e) { bad(e.message || 'Could not connect'); });
      }
      function add(d) { if (busy || v.length >= 12) return; v += d; if (P.className) say(conn ? 'Enter your Shiftly PIN' : 'Enter your PIN to open Shiftly'); dots(); if (need && v.length === need) setTimeout(submit, 120); }
      function del() { if (busy) return; v = v.slice(0, -1); dots(); }
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', conn ? 'ok' : '', '0', 'x'].forEach(function (k) {
        var b = document.createElement('button'); b.type = 'button';
        if (k === '') { b.className = 't z'; b.tabIndex = -1; }
        else if (k === 'ok') { b.className = 't go'; b.textContent = 'Done'; b.onclick = submit; goB = b; }
        else if (k === 'x') { b.className = 't'; b.textContent = 'Delete'; b.onclick = del; }
        else { b.innerHTML = '<b>' + k + '</b><small>' + (LET[k] || '') + '</small>'; b.setAttribute('aria-label', k); b.onclick = function () { add(k); }; }
        kp.appendChild(b);
      });
      function key(e) { if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') del(); else if (e.key === 'Enter') submit(); }
      document.addEventListener('keydown', key); dots(); document.body.appendChild(o);
    });
  }
  function login(msg) { if (loginP) return loginP; loginP = passcode('connect', msg).then(function (p) { loginP = null; return p; }); return loginP; }
  var lockP = null;
  function lockNow() { if (lockP || !PIN || !lockOn()) return lockP; lockP = passcode('lock').then(function () { lockP = null; }); return lockP; }

  function startUp() { if (!PIN) login().then(readyRes); else if (lockOn()) lockNow().then(readyRes); else readyRes(); }
  if (document.body) startUp(); else document.addEventListener('DOMContentLoaded', startUp);

  /* Passcode Lock asks again after 5 minutes away */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 300000) lockNow();
    hiddenAt = 0;
  });

  /* ---------- Network: serialised writes, instant start from cache ---------- */
  var chain = Promise.resolve(), boot = true;
  function call(fn, args) {
    return ready.then(function () { return PIN || login(); }).then(function (pin) { return post(pin, fn, args); }).then(function (res) {
      if (res.ok) return res.data;
      if (res.error === 'Wrong PIN') { PIN = ''; ss('wp_s', ''); r(KEY); return login('Your PIN has changed. Enter the new one').then(function () { return call(fn, args); }); }
      if (res.error === 'Unknown action') throw new Error('The app and your Apps Script are out of step. In Apps Script choose Deploy, Manage deployments, the pencil, New version, Deploy.');
      throw new Error(res.error);
    });
  }
  function exec(fn, args) {
    if (fn === 'getData' || fn === 'refreshData') return call(fn, args).then(function (d) { s('wp_cache', JSON.stringify(d)); return d; });
    if (fn === 'getPayslipData' || fn === 'getRates' || fn === 'getProfile') return call(fn, args);
    var p = chain.then(function () { return call(fn, args); }); chain = p.catch(function () {}); return p;
  }
  function make(ok, bad) {
    return new Proxy({}, { get: function (_, name) {
      if (name === 'withSuccessHandler') return function (f) { return make(f, bad); };
      if (name === 'withFailureHandler') return function (f) { return make(ok, f); };
      return function () {
        var args = [].slice.call(arguments);
        if (name === 'getData' && boot) { boot = false;
          ready.then(function () { var c = g('wp_cache'); if (c && ok) { try { ok(JSON.parse(c)); } catch (e) {} } });
        }
        exec(name, args).then(function (d) { if (ok) ok(d); }, function (e) { if (bad) bad(e); else console.error(e); });
      };
    } });
  }
  window.google = { script: { run: make(null, null) } };
  /* ---------- Account: used by the Profile page ---------- */
  var me = null; try { me = JSON.parse(g('wp_me') || 'null'); } catch (e) {}
  ready.then(function () { window.google.script.run.withSuccessHandler(function (d) { me = d; s('wp_me', JSON.stringify(d)); if (window.V === 'prof' || window.V === 'home') { try { window.render(); } catch (e) {} } }).withFailureHandler(function () {}).getProfile(); });
  function face(box) {
    box.textContent = me && me.name ? me.name.charAt(0).toUpperCase() : 'S';
    var src = g('wp_photo') || (me && me.photo);
    if (src) { var i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onload = function () { box.textContent = ''; box.appendChild(i); }; i.src = src; }
  }
  function photo(f, cb) { if (!f) return; var img = new Image(), url = URL.createObjectURL(f); img.onload = function () { var cv = document.createElement('canvas'), n = Math.min(img.width, img.height); cv.width = cv.height = 256; cv.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 256, 256); URL.revokeObjectURL(url); s('wp_photo', cv.toDataURL('image/jpeg', 0.85)); if (cb) cb(); }; img.src = url; }
  /* Change PIN: checked against your current PIN on the server, then this device keeps the new one */
  function changePin() {
    if (!window.form) return;
    var v = window.form('Change PIN', [{ k: 'cur', label: 'Current', type: 'password', ph: 'Required' }, { k: 'n1', label: 'New', type: 'password', ph: '4 to 12 digits' }, { k: 'n2', label: 'Verify', type: 'password', ph: 'Required' }], function (x) {
      var t = window.toast || function () {};
      if (!x.cur) { t('Enter your current PIN', 1); return false; }
      if (!/^\d{4,12}$/.test(x.n1)) { t('The new PIN must be 4 to 12 digits', 1); return false; }
      if (x.n1 !== x.n2) { t('The new PINs don\'t match', 1); return false; }
      if (x.n1 === x.cur) { t('That\'s the same as your current PIN', 1); return false; }
      t('Changing your PIN…');
      post(x.cur, 'changePin', [x.n1]).then(function (res) {
        if (res.ok) { PIN = x.n1; s(KEY, x.n1); ss('wp_s', x.n1); t('PIN changed'); }
        else t(res.error === 'Wrong PIN' ? 'Your current PIN was wrong, so nothing changed' : (res.error || 'Could not change the PIN'), 1);
      }, function (e) { t(e.message, 1); });
    }, null);
    [v.cur, v.n1, v.n2].forEach(function (i) { i.setAttribute('inputmode', 'numeric'); i.setAttribute('autocomplete', 'off'); i.maxLength = 12; });
  }
  window.SH = {
    me: function () { return me; }, face: face, photo: photo, changePin: changePin,
    lockOn: lockOn,
    setLock: function (on) { if (on) s(LOCK, '1'); else r(LOCK); if (window.toast) window.toast(on ? 'Passcode Lock is on' : 'Passcode Lock is off'); },
    signOut: function () { ss('wp_s', ''); r(KEY); r(LOCK); r('wp_me'); r('wp_cache'); location.reload(); }
  };

  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
