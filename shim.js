/* Shiftly shim: PIN login page, instant start from cache, serialised writes. */
var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyoFeK5ERSxV77M3mqPq2XH0tVbeoLl_8-FNA02MQU51XgvMh4hGQSWDUbNGYoBoPvP3g/exec'; // ends in /exec

(function () {
  function g(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function r(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function sg(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ss(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) {} }

  /* Clean up everything the old Face ID / saved-PIN version stored. */
  ['wp_pin', 'wp_fid', 'wp_cid', 'wp_fidq'].forEach(r);

  /* ---------- Login page ---------- */
  var css = document.createElement('style');
  css.textContent = '.wpl{--sh:#fff;--tx:#0b1f3a;--mu:#6e7787;--ln:#e6e9ef;position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;background:#0b1f3a;color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Arial,sans-serif;overflow-y:auto;-webkit-user-select:none;user-select:none;touch-action:manipulation}html[data-theme=dark] .wpl{--sh:#1c1c1e;--tx:#fff;--mu:#98989f;--ln:#303034}.wpl.out{opacity:0;transition:opacity .3s;pointer-events:none}.wpl .hd{flex:1 0 auto;display:flex;flex-direction:column;justify-content:center;padding:calc(20px + env(safe-area-inset-top)) 28px 20px;color:#fff;width:100%;max-width:420px;margin:0 auto;box-sizing:border-box}.wpl .br{display:flex;align-items:center;gap:12px}.wpl .ic{width:44px;height:44px;border-radius:11px}.wpl .wm{font:400 2.6rem/1.2 GrandHotel,cursive}.wpl h1{font-size:1.5rem;font-weight:600;letter-spacing:-.02em;margin:clamp(8px,3vh,28px) 0 4px;color:#fff}.wpl .tg{margin:0;color:#aebbd0;font-size:.92rem}.wpl .sh{flex:none;background:var(--sh);border-radius:28px 28px 0 0;padding:clamp(16px,2.8vh,26px) 28px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;width:100%;max-width:420px;margin:0 auto;box-sizing:border-box}.wpl .sb{margin:0;min-height:1.4em;font-size:.95rem;font-weight:600;text-align:center}.wpl .sb.er{color:#ff3b30}.wpl .ds{display:flex;gap:14px;height:12px;margin:14px 0 clamp(8px,1.8vh,18px)}.wpl .ds i{width:12px;height:12px;border-radius:50%;background:var(--ln)}.wpl .ds i.f{background:#007aff}.wpl .ds.sk{animation:lgshake .4s}.wpl .kp{display:grid;grid-template-columns:repeat(3,1fr);width:100%;border-top:1px solid var(--ln);padding-top:6px}.wpl .kp button{height:clamp(44px,7.4vh,62px);border:0;border-radius:12px;background:none;color:inherit;font:500 1.6rem/1 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Arial,sans-serif;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}.wpl .kp button:active{background:var(--ln)}.wpl .kp button.z{visibility:hidden}.wpl button:focus-visible{outline:2px solid #007aff}.wpl .kp svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.wpl .go{width:100%;height:52px;margin-top:10px;border:0;border-radius:14px;background:#007aff;color:#fff;font:600 1.05rem -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Arial,sans-serif;cursor:pointer}.wpl .go:disabled{opacity:.4}.wpl .ft{display:flex;gap:6px;align-items:center;margin:12px 0 0;color:var(--mu);font-size:.76rem}.wpl .ft svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2}@keyframes lgshake{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}';
  document.head.appendChild(css);

  var BK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m16 9-4 6m0-6 4 6"/></svg>';
  var loginP = null, PIN = sg('wp_s'), hiddenAt = 0;
  var readyRes, ready = new Promise(function (res) { readyRes = res; });

  function post(pin, fn, args) {
    return fetch(APPS_SCRIPT_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin: pin, fn: fn, args: args || [] }) })
      .then(function (x) { return x.json(); }, function () { throw new Error('Can\'t reach your sheet. Check your connection.'); });
  }

  function login(msg) {
    if (loginP) return loginP;
    loginP = new Promise(function (resolve) {
      var o = document.createElement('div'); o.className = 'wpl';
      o.innerHTML = '<div class="hd"><div class="br"><img class="ic" src="icon-192.png" alt=""><span class="wm">Shiftly</span></div><h1>Welcome back, Mani</h1><p class="tg">Your hours, pay and savings in one place.</p></div><div class="sh"><p class="sb" aria-live="polite"></p><div class="ds"></div><div class="kp"></div><button class="go" disabled>Log in</button><p class="ft"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Your data stays in your own Google Sheet</p></div>';
      var sb = o.querySelector('.sb'), ds = o.querySelector('.ds'), kp = o.querySelector('.kp'), go = o.querySelector('.go'), v = '', busy = false;
      function say(t, bad) { sb.textContent = t; sb.className = 'sb' + (bad ? ' er' : ''); }
      say(msg || 'Enter your PIN');
      function dots() {
        var n = Math.max(4, v.length), html = '';
        for (var i = 0; i < n; i++) html += '<i class="' + (i < v.length ? 'f' : '') + '"></i>';
        ds.innerHTML = html; go.disabled = !v.length || busy;
      }
      function add(d) { if (busy || v.length >= 12) return; v += d; if (sb.className.indexOf('er') > -1) say('Enter your PIN'); dots(); }
      function del() { if (busy) return; v = v.slice(0, -1); dots(); }
      function bad(t) {
        busy = false; v = ''; say(t, 1); go.textContent = 'Log in'; dots();
        ds.classList.remove('sk'); void ds.offsetWidth; ds.classList.add('sk');
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
      }
      function submit() {
        if (!v || busy) return; busy = true; go.disabled = true; go.textContent = 'Checking...';
        var pin = v;
        post(pin, 'ping').then(function (res) {
          if (res.ok) {
            PIN = pin; ss('wp_s', pin); loginP = null; document.removeEventListener('keydown', key);
            o.tc.remove(); o.classList.add('out'); setTimeout(function () { o.remove(); }, 380); resolve(pin);
          } else bad(res.error === 'Wrong PIN' ? 'Incorrect PIN. Try again.' : (res.error || 'Could not log in'));
        }, function (e) { bad(e.message || 'Could not log in'); });
      }
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'].forEach(function (k) {
        var b = document.createElement('button'); b.type = 'button';
        if (k === '') { b.className = 'z'; b.tabIndex = -1; }
        else if (k === 'x') { b.className = 'bk'; b.innerHTML = BK; b.setAttribute('aria-label', 'Delete'); b.onclick = del; }
        else { b.textContent = k; b.onclick = function () { add(k); }; }
        kp.appendChild(b);
      });
      go.onclick = submit;
      function key(e) {
        if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') del(); else if (e.key === 'Enter') submit();
      }
      document.addEventListener('keydown', key);
      var tc = document.createElement('meta'); tc.name = 'theme-color'; tc.content = '#0b1f3a'; document.head.insertBefore(tc, document.head.firstChild); o.tc = tc;
      dots(); document.body.appendChild(o);
    });
    return loginP;
  }

  if (PIN) readyRes(); else login().then(readyRes);

  /* Ask for the PIN again if the app was away for more than 5 minutes. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 300000) { PIN = ''; ss('wp_s', ''); login(); }
    hiddenAt = 0;
  });

  /* ---------- Network: serialised writes, instant start from cache ---------- */
  var chain = Promise.resolve(), boot = true;
  function call(fn, args) {
    return ready.then(function () { return PIN || login(); }).then(function (pin) { return post(pin, fn, args); }).then(function (res) {
      if (res.ok) return res.data;
      if (res.error === 'Wrong PIN') { PIN = ''; ss('wp_s', ''); return login('Enter your PIN again').then(function () { return call(fn, args); }); }
      if (res.error === 'Unknown action') throw new Error('The app and your Apps Script are out of step. In Apps Script choose Deploy, Manage deployments, the pencil, New version, Deploy.');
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

