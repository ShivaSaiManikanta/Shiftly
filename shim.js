/* Shiftly shim: PIN + Face ID lock, instant start from cache, serialised writes. */
var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyoFeK5ERSxV77M3mqPq2XH0tVbeoLl_8-FNA02MQU51XgvMh4hGQSWDUbNGYoBoPvP3g/exec'; // ends in /exec

(function () {
  function g(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function r(k) { try { localStorage.removeItem(k); } catch (e) {} }
  var dark = function () { return document.documentElement.dataset.theme === 'dark' || matchMedia('(prefers-color-scheme:dark)').matches; };
  var note = function (t) { if (window.toast) window.toast(t); };

  var css = document.createElement('style');
  css.textContent = '.wpo{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:24px;background:rgba(242,242,247,.97);-webkit-backdrop-filter:blur(30px);backdrop-filter:blur(30px);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,sans-serif;color:#000}.wpo.d{background:rgba(0,0,0,.97);color:#fff}.wpb{width:min(320px,100%);text-align:center}.wpb h2{font-size:1.7rem;font-weight:700;letter-spacing:-.03em;margin:0 0 6px}.wpb p{color:#8e8e93;margin:0 0 18px;min-height:1.4em}.wpb input{width:100%;font-size:1.4rem;text-align:center;letter-spacing:.3em;padding:14px;border-radius:16px;border:1px solid rgba(120,120,128,.3);background:rgba(120,120,128,.14);color:inherit;box-sizing:border-box;margin-top:12px}.wpb button{display:block;width:100%;margin-top:12px;font:inherit;font-size:1.05rem;font-weight:600;padding:14px;border:0;border-radius:980px;background:#007aff;color:#fff;cursor:pointer}.wpb button.g{background:rgba(120,120,128,.18);color:inherit;font-weight:500}';
  document.head.appendChild(css);
  function box(title, msg) {
    var o = document.createElement('div'); o.className = 'wpo' + (dark() ? ' d' : '');
    o.innerHTML = '<div class="wpb"><h2></h2><p></p><div class="bx"></div></div>';
    o.querySelector('h2').textContent = title; o.querySelector('p').textContent = msg || '';
    document.body.appendChild(o); return { o: o, p: o.querySelector('p'), bx: o.querySelector('.bx') };
  }
  function btn(par, txt, fn, cls) { var b = document.createElement('button'); b.textContent = txt; if (cls) b.className = cls; b.onclick = fn; par.appendChild(b); return b; }

  /* ---------- PIN ---------- */
  var pinPromise = null;
  function getPin() { return g('wp_pin'); }
  function askPin(msg) {
    if (pinPromise) return pinPromise;
    pinPromise = new Promise(function (resolve) {
      var b = box('Shiftly', msg || 'Enter your PIN to continue');
      var i = document.createElement('input'); i.type = 'password'; i.inputMode = 'numeric'; i.autocomplete = 'current-password'; i.placeholder = 'Enter PIN';
      b.bx.appendChild(i);
      function go() { var v = i.value.trim(); if (!v) return; s('wp_pin', v); b.o.remove(); pinPromise = null; resolve(v); }
      btn(b.bx, 'Unlock', go); i.onkeydown = function (e) { if (e.key === 'Enter') go(); };
      setTimeout(function () { i.focus(); }, 50);
    });
    return pinPromise;
  }

  /* ---------- Face ID (WebAuthn platform authenticator) ---------- */
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(x) { x = x.replace(/-/g, '+').replace(/_/g, '/'); x += '='.repeat((4 - x.length % 4) % 4); return Uint8Array.from(atob(x), function (c) { return c.charCodeAt(0); }); }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function enroll() {
    if (!(window.PublicKeyCredential && navigator.credentials)) return Promise.reject(new Error('Face ID is not available here'));
    return navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Shiftly' }, user: { id: rnd(16), name: 'mani', displayName: 'Mani' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000, attestation: 'none' } })
      .then(function (c) { s('wp_cid', b64(c.rawId)); s('wp_fid', '1'); });
  }
  function verify() {
    return navigator.credentials.get({ publicKey: { challenge: rnd(32), userVerification: 'required', timeout: 60000,
      allowCredentials: [{ type: 'public-key', id: unb64(g('wp_cid')), transports: ['internal'] }] } });
  }
  var enabled = function () { return g('wp_fid') === '1' && !!g('wp_cid'); };

  /* ---------- Lock screen: opens with Face ID, falls back to PIN ---------- */
  var readyRes, ready = new Promise(function (res) { readyRes = res; }), lockEl = null, hiddenAt = 0;
  if (!enabled()) readyRes();
  function showLock(auto) {
    if (lockEl) return;
    var b = box('Shiftly', 'Locked'); lockEl = b.o;
    function done() { if (lockEl) lockEl.remove(); lockEl = null; hiddenAt = 0; readyRes(); }
    var pw = document.createElement('div'); pw.style.display = 'none';
    var pi = document.createElement('input'); pi.type = 'password'; pi.inputMode = 'numeric'; pi.placeholder = 'PIN'; pw.appendChild(pi);
    function tryPin() {
      if (!getPin() || pi.value.trim() === getPin()) done();
      else { pi.value = ''; b.p.textContent = 'Wrong PIN. Try again.'; }
    }
    btn(pw, 'Unlock', tryPin); pi.onkeydown = function (e) { if (e.key === 'Enter') tryPin(); };
    function showPin(msg) { pw.style.display = 'block'; if (msg) b.p.textContent = msg; pi.focus(); }
    function face(manual) {
      verify().then(done, function () {
        if (manual) showPin('Face ID did not recognise you. Enter your PIN.');
        else b.p.textContent = 'Tap below to unlock with Face ID';
      });
    }
    btn(b.bx, 'Unlock with Face ID', function () { face(true); });
    b.bx.appendChild(pw);
    btn(b.bx, 'Use PIN instead', function () { showPin(); }, 'g');
    lockEl._done = done; lockEl._face = function () { face(false); };
    if (auto) setTimeout(function () { face(false); }, 150);
  }
  if (enabled()) showLock(true);
  document.addEventListener('visibilitychange', function () {
    if (!enabled()) return;
    if (document.hidden) { hiddenAt = Date.now(); showLock(false); }
    else if (lockEl) { if (hiddenAt && Date.now() - hiddenAt < 30000) lockEl._done(); else lockEl._face(); }
  });

  /* First launch: ask once, like other apps, to unlock with Face ID. */
  function offerFace() {
    if (lockEl || enabled() || !window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return;
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (ok) {
      if (!ok || enabled()) return;
      var b = box('Unlock with Face ID?', 'Open Shiftly with just a look. If Face ID does not recognise you, it asks for your PIN.');
      var close = function () { s('wp_fidq', '1'); b.o.remove(); };
      btn(b.bx, 'Allow Face ID', function () {
        enroll().then(function () { s('wp_fidq', '1'); b.o.remove(); note('Face ID is on'); },
          function () { b.p.textContent = 'Could not set up Face ID. Try again, or choose Not now.'; });
      });
      btn(b.bx, 'Not now', close, 'g');
    });
  }

  /* ---------- Network: PIN, serialised writes, instant start from cache ---------- */
  var chain = Promise.resolve(), boot = true, offered = false;
  function call(fn, args) {
    return ready.then(function () { return getPin() || askPin(); }).then(function (pin) {
      return fetch(APPS_SCRIPT_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin: pin, fn: fn, args: args }) })
        .then(function (x) { return x.json(); }, function () { throw new Error('Can\'t reach your sheet. Check your connection.'); });
    }).then(function (res) {
      if (res.ok) {
        if (!offered && !enabled() && !g('wp_fidq')) { offered = true; setTimeout(offerFace, 400); }
        return res.data;
      }
      if (res.error === 'Wrong PIN') { r('wp_pin'); return askPin('Wrong PIN. Try again.').then(function () { return call(fn, args); }); }
      throw new Error(res.error);
    });
  }
  function exec(fn, args) {
    if (fn === 'getData') return call(fn, args).then(function (d) { s('wp_cache', JSON.stringify(d)); return d; });
    if (fn === 'getPayslipData' || fn === 'getRates') return call(fn, args);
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
  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
