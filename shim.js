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
  css.textContent = '.wpl{--bg:var(--bgc,#f2f2f7);--c:#fff;--t:#1d1d1f;--m:#6e6e73;position:fixed;inset:0;z-index:100;overflow-y:auto;overscroll-behavior:contain;background:var(--bg);color:var(--t);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",Inter,Arial,sans-serif;text-align:center}html[data-theme=dark] .wpl{--c:#161617;--t:#f5f5f7;--m:#86868b}.wpl button{font-family:inherit;cursor:pointer}.wpl header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:6px 20px;background:var(--bg)}.wpl .wm{font:400 2.2rem/1.2 GrandHotel,cursive}.wpl .li,.wpl .go{border:0;border-radius:980px;background:#0071e3;color:#fff}.wpl .li{padding:8px 17px;font-size:.9rem}.wpl section{background:var(--c);margin:0 0 12px;padding:56px 24px;overflow:hidden}.wpl section.k{background:#000;color:#f5f5f7}.wpl h2{font-size:clamp(2.1rem,9vw,3.5rem);line-height:1.08;letter-spacing:-.025em;margin:0 auto 12px;max-width:640px}.wpl section p{font-size:1.15rem;line-height:1.4;color:var(--m);margin:0 auto;max-width:440px}.wpl section.k p{color:#a1a1a6}.wpl .art{margin-top:30px;font-size:clamp(4rem,22vw,7.5rem);font-weight:700;letter-spacing:-.05em;line-height:1.1;background:linear-gradient(90deg,#0a84ff,#bf5af2,#ff375f,#ff9f0a);-webkit-background-clip:text;background-clip:text;color:transparent}.wpl footer{padding:20px 24px calc(30px + env(safe-area-inset-bottom));font-size:.8rem;color:var(--m)}.wpl .pm{position:fixed;inset:0;z-index:3;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.45)}.wpl .pm.on{display:flex}.wpl .sh{width:100%;max-width:400px;max-height:100%;overflow-y:auto;background:var(--c);border-radius:24px 24px 0 0;padding:14px 28px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box}.wpl .x{float:right;border:0;background:none;color:#0071e3;font-size:1rem}.wpl .sb{clear:both;font-weight:600;margin:6px 0;min-height:1.4em}.wpl .sb.er{color:#ff3b30}.wpl .ds{display:flex;gap:14px;justify-content:center;height:12px;margin:12px 0}.wpl .ds i{width:12px;height:12px;border-radius:50%;background:rgba(128,128,128,.3)}.wpl .ds i.f{background:#0071e3}.wpl .ds.sk{animation:lgshake .4s}@keyframes lgshake{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}.wpl .kp{display:grid;grid-template-columns:repeat(3,1fr)}.wpl .kp button{height:clamp(42px,7vh,60px);border:0;background:none;color:inherit;font-size:1.6rem}.wpl .kp button.z{visibility:hidden}.wpl .kp button:active{opacity:.4}.wpl .kp svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6}.wpl .go{width:100%;height:50px;font-size:1.05rem;margin-top:8px}.wpl .go:disabled{opacity:.4}#me{width:34px;height:34px;border-radius:50%;padding:0;overflow:hidden;background:#1a73e8;color:#fff;font-size:1rem;flex:none}#me img,.gp .av img{width:100%;height:100%;object-fit:cover}.gp{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.35);font-family:Roboto,-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",Inter,Arial,sans-serif;text-align:center}.gp>div{position:absolute;top:calc(8px + env(safe-area-inset-top));left:10px;right:10px;max-width:390px;max-height:92%;overflow-y:auto;margin-left:auto;background:#e9eef6;color:#1f1f1f;border-radius:28px;padding:14px}html[data-theme=dark] .gp>div{background:#1e1f20;color:#e3e3e3}.gp .x{float:right;border:0;background:none;color:inherit;font-size:1.5rem}.gp .av{width:76px;height:76px;border-radius:50%;overflow:hidden;margin:16px auto 8px;background:#1a73e8;color:#fff;font-size:2rem;line-height:76px}.gp h3{margin:0 0 12px;font-weight:400;font-size:1.35rem}.gp a,.gp .r{display:block;width:100%;box-sizing:border-box;padding:14px;margin-top:3px;background:#fff;color:inherit;text-decoration:none;border:0;border-radius:6px;font:500 .95rem Roboto,Arial,sans-serif}html[data-theme=dark] .gp a,html[data-theme=dark] .gp .r{background:#131314}.gp a.mg{display:inline-block;width:auto;border:1px solid #747775;border-radius:980px;background:none;padding:9px 18px;margin-bottom:14px}.gp small{display:block;margin-top:10px}';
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
      o.innerHTML = '<header><span class="wm">Shiftly</span><button class="li">Log in</button></header><section class=""><h2>Every shift.<br>Counted.</h2><p>Log your start and finish. Shiftly works out the hours and the pay for each job.</p><div class="art" aria-hidden="true">7.5h</div></section><section class="k"><h2>Your week,<br>on target.</h2><p>Set a rate and a weekly goal for every job, and see how close you are.</p><div class="art" aria-hidden="true">100%</div></section><section class=""><h2>Payslips,<br>in your pocket.</h2><p>Upload the PDF, name it and open it right inside the app. It’s kept in your Google Drive.</p><div class="art" aria-hidden="true">PDF</div></section><section class="k"><h2>Spend with<br>your eyes open.</h2><p>Sort rent, groceries, petrol and more, and see what’s left after expenses.</p><div class="art" aria-hidden="true">£</div></section><section class=""><h2>Savings that<br>add up.</h2><p>Record what you put away and watch the total grow.</p><div class="art" aria-hidden="true">+</div></section><section class="k"><h2>Pounds, meet<br>the world.</h2><p>Exchange rates from Google Finance for rupees, dollars, euros and more.</p><div class="art" aria-hidden="true">£⇄₹</div></section><section class=""><h2>Your sheet.<br>Your data.</h2><p>Everything lives in your own Google Sheet, behind your PIN. Light or dark, it looks right.</p><div class="art" aria-hidden="true">PIN</div></section><footer>Shiftly. Built around your work hours.</footer><div class="pm"><div class="sh"><button class="x">Close</button><p class="sb" aria-live="polite"></p><div class="ds"></div><div class="kp"></div><button class="go" disabled>Log in</button></div></div>';
      var pm = o.querySelector('.pm'); o.querySelector('.li').onclick = function () { pm.classList.add('on'); }; o.querySelector('.x').onclick = function () { pm.classList.remove('on'); }; if (msg) pm.classList.add('on');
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
        if (!pm.classList.contains('on')) return;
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
  /* ---------- Google account circle ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function face(box, me) {
    box.textContent = me && me.name ? me.name.charAt(0).toUpperCase() : 'G';
    if (me && me.photo) { var i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onload = function () { box.textContent = ''; box.appendChild(i); }; i.src = me.photo; }
  }
  function profile() {
    var th = document.getElementById('th'); if (!th) return;
    var me = null, err = ''; try { me = JSON.parse(g('wp_me') || 'null'); } catch (e) {}
    var b = el('button'); b.id = 'me'; b.type = 'button'; b.setAttribute('aria-label', 'Google Account'); th.after(b); face(b, me);
    ready.then(function () { window.google.script.run.withSuccessHandler(function (d) { me = d; s('wp_me', JSON.stringify(d)); face(b, me); }).withFailureHandler(function (e) { err = e.message; }).getProfile(); });
    b.onclick = function () {
      var o = el('div', 'gp'), c = el('div'), x = el('button', 'x', '×'), av = el('div', 'av'); o.appendChild(c);
      o.onclick = function (e) { if (e.target === o) o.remove(); }; x.onclick = function () { o.remove(); }; x.setAttribute('aria-label', 'Close');
      function link(text, url, cls) { var a = el('a', cls, text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a); }
      face(av, me); c.append(x, el('div', '', me ? me.email : 'Google Account'), av, el('h3', '', me ? 'Hi, ' + me.name.split(' ')[0] + '!' : (err || 'Loading your profile…')));
      link('Manage your Google Account', 'https://myaccount.google.com/', 'mg');
      if (me && me.sheet) link('Open my Shiftly sheet', me.sheet);
      if (me && me.storage) link(me.storage, 'https://one.google.com/storage');
      var out = el('button', 'r', 'Sign out of Shiftly'); out.onclick = function () { ss('wp_s', ''); r('wp_me'); r('wp_cache'); location.reload(); }; c.appendChild(out);
      c.appendChild(el('small', '', 'The Google account that holds your Shiftly sheet'));
      document.body.appendChild(o);
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', profile); else profile();

  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
