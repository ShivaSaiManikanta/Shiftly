/* Shiftly shim: PIN login page, instant start from cache, serialised writes. */
var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby4-DPAkPWJ-WBtYWEWaqt3KGJ_jG_-EAXeeDN77H9RZAf0stDiruhpHS8KPArpPmXhsg/exec'; // ends in /exec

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
  css.textContent =
    '.wpl{--bg:#f2f2f7;--tx:#000;--mu:#8a8a8e;--key:rgba(255,255,255,.78);--keyb:rgba(60,60,67,.08);--dot:rgba(60,60,67,.28);--k:clamp(56px,9.4vh,78px);position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:calc(18px + env(safe-area-inset-top)) 24px calc(18px + env(safe-area-inset-bottom));overflow:hidden;color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",Inter,"Helvetica Neue",Arial,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;' +
    'background:radial-gradient(120% 60% at 15% -5%,rgba(10,132,255,.20),transparent 60%),radial-gradient(90% 55% at 100% 0%,rgba(191,90,242,.16),transparent 60%),radial-gradient(100% 50% at 50% 115%,rgba(255,55,95,.10),transparent 60%),var(--bg);animation:lgin .45s cubic-bezier(.2,.8,.2,1)}' +
    'html[data-theme=dark] .wpl{--bg:#000;--tx:#fff;--mu:#8e8e93;--key:rgba(255,255,255,.10);--keyb:rgba(255,255,255,.06);--dot:rgba(255,255,255,.30);' +
    'background:radial-gradient(120% 60% at 15% -5%,rgba(10,132,255,.32),transparent 60%),radial-gradient(90% 55% at 100% 0%,rgba(191,90,242,.26),transparent 60%),radial-gradient(100% 50% at 50% 115%,rgba(255,55,95,.16),transparent 60%),var(--bg)}' +
    '.wpl.out{opacity:0;transform:scale(1.03);transition:opacity .35s ease,transform .35s ease;pointer-events:none}' +
    '.wpl .ic{width:clamp(64px,9.5vh,86px);aspect-ratio:1;border-radius:22.5%;box-shadow:0 12px 34px rgba(10,60,180,.28),0 2px 6px rgba(0,0,0,.12);display:block}' +
    '.wpl .wm{font-family:Lobster,"Snell Roundhand","Apple Chancery",cursive;font-size:clamp(2.3rem,6.4vh,3rem);line-height:1.15;margin:12px 0 2px;padding:0 .12em .1em;background:linear-gradient(90deg,#0a84ff,#5e5ce6,#bf5af2,#ff375f,#ff9f0a,#0a84ff) 0 0/200% 100% repeat-x;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:lgflow 6s linear infinite}' +
    '.wpl .sb{color:var(--mu);font-size:1rem;margin:0;min-height:1.4em;text-align:center;transition:color .2s}.wpl .sb.er{color:#ff453a}' +
    '.wpl .ds{display:flex;gap:16px;justify-content:center;align-items:center;height:18px;margin:clamp(14px,3.4vh,30px) 0 clamp(16px,3.6vh,32px)}' +
    '.wpl .ds i{width:13px;height:13px;border-radius:50%;border:1.6px solid var(--dot);transition:all .18s cubic-bezier(.3,1.6,.5,1)}' +
    '.wpl .ds i.f{border-color:transparent;background:linear-gradient(135deg,#0a84ff,#bf5af2);transform:scale(1.1)}' +
    '.wpl .ds.sh{animation:lgshake .45s}.wpl .ds.sh i.f{background:#ff453a}' +
    '.wpl .kp{display:grid;grid-template-columns:repeat(3,var(--k));gap:clamp(10px,2.1vh,18px) clamp(16px,5vw,26px);justify-content:center}' +
    '.wpl .kp button{width:var(--k);height:var(--k);border-radius:50%;border:1px solid var(--keyb);background:var(--key);color:var(--tx);font:300 clamp(1.5rem,3.9vh,2rem)/1 -apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,sans-serif;display:grid;place-items:center;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 1px 0 rgba(255,255,255,.5) inset;transition:transform .15s,background .15s}' +
    '.wpl .kp button:active{transform:scale(.92);background:color-mix(in srgb,#0a84ff 22%,var(--key))}' +
    '.wpl .kp button.z{background:none;border-color:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;visibility:hidden}.wpl .kp button.bk{background:none;border-color:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;color:var(--mu)}' +
    '.wpl .kp svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    '.wpl .go{width:min(300px,100%);margin-top:clamp(16px,3.4vh,30px);height:54px;border:0;border-radius:980px;font:600 1.08rem/1 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,sans-serif;color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 55%),#0a84ff;box-shadow:0 10px 26px rgba(10,132,255,.38),inset 0 1px 0 rgba(255,255,255,.35);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .2s,transform .15s}' +
    '.wpl .go:active{transform:scale(.97)}.wpl .go:disabled{opacity:.38;box-shadow:none}' +
    '.wpl .ft{margin:clamp(10px,2.2vh,20px) 0 0;color:var(--mu);font-size:.78rem;text-align:center}' +
    '@keyframes lgin{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes lgflow{to{background-position:200% 0}}' +
    '@keyframes lgshake{0%,100%{transform:translateX(0)}18%{transform:translateX(-11px)}36%{transform:translateX(10px)}54%{transform:translateX(-7px)}72%{transform:translateX(5px)}}';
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
      o.innerHTML = '<img class="ic" src="icon-192.png" alt=""><div class="wm">Shiftly</div><p class="sb"></p><div class="ds"></div><div class="kp"></div><button class="go" disabled>Log in</button><p class="ft">Your data stays in your own Google Sheet</p>';
      var sb = o.querySelector('.sb'), ds = o.querySelector('.ds'), kp = o.querySelector('.kp'), go = o.querySelector('.go'), v = '', busy = false;
      function say(t, bad) { sb.textContent = t; sb.className = 'sb' + (bad ? ' er' : ''); }
      say(msg || 'Enter your PIN to continue');
      function dots() {
        var n = Math.max(4, v.length), html = '';
        for (var i = 0; i < n; i++) html += '<i class="' + (i < v.length ? 'f' : '') + '"></i>';
        ds.innerHTML = html; go.disabled = !v.length || busy;
      }
      function add(d) { if (busy || v.length >= 12) return; v += d; if (sb.className.indexOf('er') > -1) say('Enter your PIN to continue'); dots(); }
      function del() { if (busy) return; v = v.slice(0, -1); dots(); }
      function bad(t) {
        busy = false; v = ''; say(t, 1); go.textContent = 'Log in'; dots();
        ds.classList.remove('sh'); void ds.offsetWidth; ds.classList.add('sh');
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
      }
      function submit() {
        if (!v || busy) return; busy = true; go.disabled = true; go.textContent = 'Checking...';
        var pin = v;
        post(pin, 'ping').then(function (res) {
          if (res.ok) {
            PIN = pin; ss('wp_s', pin); loginP = null; document.removeEventListener('keydown', key);
            o.classList.add('out'); setTimeout(function () { o.remove(); }, 380); resolve(pin);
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
