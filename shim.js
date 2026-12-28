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
  css.textContent = '.wpl{--bg:var(--bgc,#f2f2f7);--c:#fff;--t:#1d1d1f;--m:#6e6e73;position:fixed;inset:0;z-index:100;overflow-y:auto;overscroll-behavior:contain;background:var(--bg);color:var(--t);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",Inter,Arial,sans-serif;text-align:center}html[data-theme=dark] .wpl{--c:#161617;--t:#f5f5f7;--m:#86868b}.wpl button{font-family:inherit;cursor:pointer}.wpl header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:calc(6px + env(safe-area-inset-top)) 20px 6px;background:var(--bg)}.wpl .wm{font-family:GrandHotel,\'Snell Roundhand\',\'Apple Chancery\',cursive;font-weight:400;font-synthesis:none;font-size:4.2rem;line-height:1.1;padding:0 .35em .12em .05em;background:linear-gradient(90deg,#0a84ff,#5e5ce6,#bf5af2,#ff375f,#ff9f0a,#0a84ff) 0 0/200% 100% repeat-x;animation:flow 6s linear infinite;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}.wpl .li,.wpl .go{border:0;border-radius:980px;background:#0071e3;color:#fff}.wpl .li{padding:8px 17px;font-size:.9rem}.wpl .main{min-height:calc(100% - 70px);display:flex;flex-direction:column;justify-content:center;max-width:400px;margin:0 auto;padding:8px 22px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box}.wpl h1{font-size:clamp(2rem,9vw,2.8rem);line-height:1.08;letter-spacing:-.03em;margin:0 0 clamp(16px,4vh,34px);color:var(--t)}.wpl .cd{position:relative;text-align:left;color:#fff;border-radius:22px;padding:18px 22px 40px;margin-top:-22px;box-shadow:0 -4px 18px rgba(0,0,0,.18);background:linear-gradient(135deg,#0a84ff,#5e5ce6)}.wpl .cd:first-of-type{margin-top:0}.wpl .cd+.cd{background:#1d1d1f}.wpl .cd+.cd+.cd{background:linear-gradient(135deg,#bf5af2,#ff375f);padding-bottom:22px}.wpl .cd b{display:block;font-size:1.3rem;letter-spacing:-.02em}.wpl .cd span{font-size:.95rem;opacity:.85}.wpl .note{margin:18px 0 0;font-size:.82rem;color:var(--m)}.wpl .li{animation:up 1.4s .3s cubic-bezier(.2,.7,.2,1) both}@keyframes up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}.wpl .li,.wpl .go{background:linear-gradient(180deg,rgba(255,255,255,.32),rgba(255,255,255,0) 60%),rgba(0,113,227,.88);border:1px solid rgba(255,255,255,.45);box-shadow:inset 0 1px 1px rgba(255,255,255,.6),0 6px 18px rgba(0,113,227,.35)}.wpl .pm{position:fixed;inset:0;z-index:3;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.45)}.wpl .pm.on{display:flex}.wpl .sh{width:100%;max-width:400px;max-height:100%;overflow-y:auto;background:var(--c);border-radius:24px 24px 0 0;padding:14px 28px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box}.wpl .x{float:right;border:0;background:none;color:#0071e3;font-size:1rem}.wpl .sb{clear:both;font-weight:600;margin:6px 0;min-height:1.4em}.wpl .sb.er{color:#ff3b30}.wpl .ds{display:flex;gap:14px;justify-content:center;height:12px;margin:12px 0}.wpl .ds i{width:12px;height:12px;border-radius:50%;background:rgba(128,128,128,.3)}.wpl .ds i.f{background:#0071e3}.wpl .ds.sk{animation:lgshake .4s}@keyframes lgshake{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}.wpl .kp{display:grid;grid-template-columns:repeat(3,1fr)}.wpl .kp button{height:clamp(42px,7vh,60px);border:0;background:none;color:inherit;font-size:1.6rem}.wpl .kp button.z{visibility:hidden}.wpl .kp button:active{opacity:.4}.wpl .kp svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6}.wpl .go{width:100%;height:50px;font-size:1.05rem;margin-top:8px}.wpl .go:disabled{opacity:.4}#me{width:34px;height:34px;border-radius:50%;padding:0;overflow:hidden;background:#1a73e8;color:#fff;font-size:1rem;flex:none}#me img,.gp .av img{width:100%;height:100%;object-fit:cover}.gp{position:fixed;inset:0;z-index:50;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.35)}.gp>div{width:100%;max-width:430px;max-height:92%;overflow-y:auto;box-sizing:border-box;background:#f2f2f7;color:#000;border-radius:34px 34px 0 0;padding:16px 16px calc(24px + env(safe-area-inset-bottom));text-align:center}html[data-theme=dark] .gp>div{background:#1c1c1e;color:#fff}.gp .x{float:right;border:0;background:none;color:#007aff;font:600 1.05rem inherit;padding:4px 6px}.gp .av{clear:both;width:92px;height:92px;border-radius:50%;overflow:hidden;margin:0 auto 10px;background:#8e8e93;color:#fff;font-size:2.4rem;line-height:92px}.gp h3{margin:0;font-size:1.45rem;letter-spacing:-.02em}.gp p{margin:2px 0 20px;color:#8e8e93;font-size:.95rem}.gp .ls{background:#fff;border-radius:22px;overflow:hidden;margin-bottom:14px}html[data-theme=dark] .gp .ls{background:#2c2c2e}.gp a,.gp .r{display:flex;justify-content:space-between;width:100%;box-sizing:border-box;padding:15px 18px;border:0;background:none;color:inherit;text-decoration:none;font:inherit;text-align:left}.gp a::after{content:"\\203A";color:#8e8e93}.gp a+a{border-top:1px solid rgba(128,128,128,.22)}.gp .r{justify-content:center;color:#ff3b30}';
  css.textContent += '.wpl .pdw{position:relative;width:100%;height:auto;border-radius:0;background:none;margin:0}.wpl .ds{transition:opacity .2s}.wpl .kp{transition:opacity .25s}.wpl .pm.chk .ds{opacity:0}.wpl .pm.chk .kp{opacity:.15;pointer-events:none}'
    + '.wpl .ds.er i{background:#ff3b30!important}.wpl .lfan{position:absolute;left:50%;top:50%;width:40px;height:26px;margin:-15px 0 0 -20px;opacity:0;pointer-events:none;transition:opacity .2s}.wpl .pm.chk .lfan{opacity:1}'
    + '.wpl .lfan i{position:absolute;inset:0;border-radius:7px;transform-origin:50% 125%}.wpl .pm.chk .lfan i{animation:lgfan 1.6s ease-in-out infinite}'
    + '.wpl .lfan i:nth-child(1){background:linear-gradient(135deg,#0a84ff,#5e5ce6);--r:-16deg}.wpl .lfan i:nth-child(2){background:linear-gradient(135deg,#30d158,#00c7be);--r:0deg}.wpl .lfan i:nth-child(3){background:linear-gradient(135deg,#bf5af2,#ff375f);--r:16deg}'
    + '@keyframes lgfan{0%,100%{transform:rotate(0)}50%{transform:rotate(var(--r))}}@media (prefers-reduced-motion:reduce){.wpl .pm.chk .lfan i{animation:none;transform:rotate(var(--r))}}';
  css.textContent += '.wpl .wm{font-family:ui-rounded,"SF Pro Rounded",Nunito,"Varela Round",-apple-system,system-ui,sans-serif!important;font-weight:800!important;font-size:2.6rem!important;letter-spacing:-.035em!important;padding:.08em .12em .08em 0!important;'
    + 'background:linear-gradient(90deg,#0a84ff,#5e5ce6,#bf5af2,#ff375f,#5e5ce6,#0a84ff) 0 0/200% 100% repeat-x!important;-webkit-background-clip:text!important;background-clip:text!important}'
    + 'html[data-skin=sunset] .wpl .wm{background:linear-gradient(90deg,#ff9f0a,#ff6a3d,#ff375f,#c86bfa,#ff6a3d,#ff9f0a) 0 0/200% 100% repeat-x!important;-webkit-background-clip:text!important;background-clip:text!important}';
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
      o.innerHTML = '<header><span class="wm">Shiftly</span><button class="li">Log in</button></header><div class="main"><h1>Your shifts, pay and savings.</h1><div class="cd"><b>Hours and pay</b><span>Log a shift. See what you earned.</span></div><div class="cd"><b>Payslips</b><span>Saved to your Drive, opened in the app.</span></div><div class="cd"><b>Money left</b><span>Expenses and savings at a glance.</span></div><p class="note">Your data stays in your own Google Sheet.</p></div><div class="pm"><div class="sh"><button class="x">Close</button><p class="sb" aria-live="polite"></p><div class="ds"></div><div class="kp"></div><button class="go" disabled>Log in</button></div></div>';
      var pm = o.querySelector('.pm'); o.querySelector('.li').onclick = function () { pm.classList.add('on'); }; o.querySelector('.x').onclick = function () { pm.classList.remove('on'); }; if (msg) pm.classList.add('on');
      var sb = o.querySelector('.sb'), ds = o.querySelector('.ds'), kp = o.querySelector('.kp'), go = o.querySelector('.go'), v = '', busy = false;
      /* while the PIN is checked, the keypad fades and the three gradient cards fan where the dots were */
      var dw = document.createElement('div'), lf = document.createElement('div'); dw.className = 'pdw'; lf.className = 'lfan'; lf.setAttribute('aria-hidden', 'true'); lf.innerHTML = '<i></i><i></i><i></i>';
      ds.parentNode.insertBefore(dw, ds); dw.appendChild(ds); dw.appendChild(lf);
      function say(t, bad) { sb.textContent = t; sb.className = 'sb' + (bad ? ' er' : ''); }
      say(msg || 'Enter your PIN');
      function dots() {
        var n = Math.max(4, v.length), html = '';
        for (var i = 0; i < n; i++) html += '<i class="' + (i < v.length ? 'f' : '') + '"></i>';
        ds.innerHTML = html; go.disabled = !v.length || busy;
      }
      function add(d) { if (busy || v.length >= 12) return; if (ds.classList.contains('er')) { ds.classList.remove('er'); clearTimeout(ds.t); } v += d; if (sb.className.indexOf('er') > -1) say('Enter your PIN'); dots(); }
      function del() { if (busy) return; v = v.slice(0, -1); dots(); }
      function bad(t) {
        /* wrong PIN: the dots come back red and shake (like iPhone), then clear for another try */
        var n = Math.max(4, v.length), red = ''; for (var i = 0; i < n; i++) red += '<i class="f"></i>';
        busy = false; v = ''; pm.classList.remove('chk'); say(t, 1); go.textContent = 'Log in'; go.disabled = true;
        ds.innerHTML = red; ds.classList.add('er'); clearTimeout(ds.t); ds.t = setTimeout(function () { ds.classList.remove('er'); dots(); }, 700);
        ds.classList.remove('sk'); void ds.offsetWidth; ds.classList.add('sk');
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
      }
      function submit() {
        if (!v || busy) return; busy = true; go.disabled = true; pm.classList.add('chk'); say('Checking…');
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
  /* ---------- Account circle ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function face(box, me) {
    box.textContent = me && me.name ? me.name.charAt(0).toUpperCase() : 'S';
    var src = g('wp_photo') || (me && me.photo);
    if (src) { var i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onload = function () { box.textContent = ''; box.appendChild(i); }; i.src = src; }
  }
  function profile() {
    var th = document.getElementById('th'); if (!th) return;
    var me = null, err = ''; try { me = JSON.parse(g('wp_me') || 'null'); } catch (e) {}
    var b = el('button'); b.id = 'me'; b.type = 'button'; b.setAttribute('aria-label', 'Account'); th.after(b); face(b, me);
    ready.then(function () { window.google.script.run.withSuccessHandler(function (d) { me = d; s('wp_me', JSON.stringify(d)); face(b, me); }).withFailureHandler(function (e) { err = e.message; }).getProfile(); });
    b.onclick = function () {
      var o = el('div', 'gp'), c = el('div'), x = el('button', 'x', 'Done'), av = el('div', 'av'), ls = el('div', 'ls'); o.appendChild(c);
      o.onclick = function (e) { if (e.target === o) o.remove(); }; x.onclick = function () { o.remove(); };
      function link(text, url) { var a = el('a', '', text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; ls.appendChild(a); }
      face(av, me); var wrap = el('div'), pen = el('button', 'pen'), pick = el('input'); wrap.style.cssText = 'clear:both;position:relative;width:92px;margin:0 auto';
      pen.type = 'button'; pen.setAttribute('aria-label', 'Change photo'); pen.title = 'Change photo';
      pen.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>';
      pen.style.cssText = 'position:absolute;right:-2px;bottom:6px;width:34px;height:34px;border-radius:50%;border:3px solid var(--bgc,#f2f2f7);background:linear-gradient(135deg,#0a84ff,#5e5ce6);color:#fff;padding:0;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25);box-sizing:border-box';
      if (!document.getElementById('pencss')) { var pcs = document.createElement('style'); pcs.id = 'pencss'; pcs.textContent = '.gp .pen svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;display:block}.gp .pen:active{transform:scale(.92)}html[data-theme=dark] .gp .pen{border-color:#1c1c1e!important}'; document.head.appendChild(pcs); }
      pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true; pen.onclick = function () { pick.click(); };
      pick.onchange = function () { var f = pick.files[0]; if (!f) return; var img = new Image(), url = URL.createObjectURL(f); img.onload = function () { var cv = document.createElement('canvas'), n = Math.min(img.width, img.height); cv.width = cv.height = 256; cv.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 256, 256); URL.revokeObjectURL(url); s('wp_photo', cv.toDataURL('image/jpeg', 0.85)); face(av, me); face(b, me); }; img.src = url; };
      wrap.append(av, pen, pick); c.append(x, wrap, el('h3', '', me ? me.name : 'Your account'), el('p', '', me ? me.email : (err || 'Loading your profile…')), ls);
      if (window.themeRow) c.insertBefore(window.themeRow(), ls);   // Dark mode switch
      if (window.skinRow) c.insertBefore(window.skinRow(), ls);   // Theme picker
      if (window.meshRow) c.insertBefore(window.meshRow(), ls);   // Moving background
      if (window.widRow) c.insertBefore(window.widRow(), ls);   // Home widgets
      if (window.wsRow) c.insertBefore(window.wsRow(), ls);   // Weeks start on
      if (window.bakRow) c.insertBefore(window.bakRow(), ls);   // Backups
      if (!document.getElementById('pinbcss')) { var pc = document.createElement('style'); pc.id = 'pinbcss';
        pc.textContent = '.gp .pinb{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0 0 14px;padding:14px 16px;border:0;border-radius:16px;background:linear-gradient(135deg,#0a84ff,#5e5ce6);color:#fff;font:inherit;font-size:1.02rem;font-weight:600;cursor:pointer;box-shadow:0 6px 16px rgba(94,92,230,.3)}.gp .pinb:active{transform:scale(.98)}.gp .pinb svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}';
        document.head.appendChild(pc); }
      link('Open Shiftly sheet', (me && me.sheet) || 'https://docs.google.com/spreadsheets/');
      link('Open payslips in Drive', (me && me.folder) || 'https://drive.google.com/drive/search?q=Work%20Portfolio%20Payslips');
      var cp = el('button', 'pinb'); cp.type = 'button';
      cp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg><span>Change PIN</span>';
      cp.onclick = function () { o.remove(); changePin(); }; c.insertBefore(cp, ls);   // right under Dark mode
      var box = el('div', 'ls'), out = el('button', 'r', 'Sign out'); out.onclick = function () { ss('wp_s', ''); r('wp_me'); r('wp_cache'); location.reload(); }; box.appendChild(out); c.appendChild(box);
      document.body.appendChild(o);
    };
  }
  /* Change PIN: checked against your current PIN on the server, then this session carries on with the new one */
  function changePin() {
    if (!window.form) return;
    var v = window.form('Change PIN', [{ k: 'cur', label: 'Current PIN', type: 'password' }, { k: 'n1', label: 'New PIN (4 to 12 digits)', type: 'password' }, { k: 'n2', label: 'New PIN again', type: 'password' }], function (x) {
      var t = window.toast || function () {};
      if (!x.cur) { t('Enter your current PIN', 1); return false; }
      if (!/^\d{4,12}$/.test(x.n1)) { t('The new PIN must be 4 to 12 digits', 1); return false; }
      if (x.n1 !== x.n2) { t('The new PINs don\'t match', 1); return false; }
      if (x.n1 === x.cur) { t('That\'s the same as your current PIN', 1); return false; }
      t('Changing your PIN...');
      post(x.cur, 'changePin', [x.n1]).then(function (res) {
        if (res.ok) { PIN = x.n1; ss('wp_s', x.n1); t('PIN changed. Use the new one next time you log in.'); }
        else t(res.error === 'Wrong PIN' ? 'Your current PIN was wrong, so nothing changed' : (res.error || 'Could not change the PIN'), 1);
      }, function (e) { t(e.message, 1); });
    }, null);
    [v.cur, v.n1, v.n2].forEach(function (i) { i.setAttribute('inputmode', 'numeric'); i.setAttribute('autocomplete', 'off'); i.maxLength = 12; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', profile); else profile();

  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
