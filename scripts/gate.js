// Login gate: unlocks the encrypted app bundle in the browser.
// Mirrors scripts/lockcrypto.mjs. Nothing is sent to any server.
(function () {
  var SAVED = 'stockschool.login';
  var subtle = window.crypto && window.crypto.subtle;
  var gate = document.getElementById('gate');
  var form = document.getElementById('gate-form');
  var err = document.getElementById('gate-error');
  var btn = document.getElementById('gate-btn');
  var bundle = null;
  document.documentElement.dataset.locked = '1';

  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function getBundle() {
    if (!bundle) bundle = fetch('./assets/app.locked.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); });
    return bundle;
  }
  function showGate(message) {
    gate.hidden = false;
    err.textContent = message || '';
    btn.disabled = false;
    btn.textContent = 'Sign in';
    setTimeout(function () { document.getElementById(message ? 'gate-pass' : 'gate-user').focus(); }, 0);
  }
  async function deriveKey(user, pass, pk) {
    var base = await subtle.importKey('raw', new TextEncoder().encode(user.trim().toLowerCase() + '\n' + pass), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(pk.salt), iterations: pk.iterations }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function run(loginKey) {
    var d = await getBundle();
    var pkcs8 = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.privateKey.iv) }, loginKey, unb64(d.privateKey.ct)); // throws on wrong login
    var priv = await subtle.importKey('pkcs8', pkcs8, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
    var raw = await subtle.decrypt({ name: 'RSA-OAEP' }, priv, unb64(d.wrappedKey));
    var aes = await subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
    var js = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, aes, unb64(d.ct));
    gate.remove();
    var url = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
    await import(url);
  }
  function forget() { try { localStorage.removeItem(SAVED); sessionStorage.removeItem(SAVED); } catch (e) {} }
  async function start() {
    if (!subtle) { showGate('This browser cannot open the site (it needs a secure https connection and a modern browser).'); return; }
    var saved = null;
    try { saved = localStorage.getItem(SAVED) || sessionStorage.getItem(SAVED); } catch (e) {}
    if (saved) {
      try {
        var k = await subtle.importKey('raw', unb64(saved), { name: 'AES-GCM' }, false, ['decrypt']);
        await run(k);
        return;
      } catch (e) { forget(); }
    }
    showGate('');
    getBundle().catch(function () {});
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var user = document.getElementById('gate-user').value;
    var pass = document.getElementById('gate-pass').value;
    var remember = document.getElementById('gate-remember').checked;
    btn.disabled = true; btn.textContent = 'Checking…'; err.textContent = '';
    var key;
    try {
      var d = await getBundle();
      key = await deriveKey(user, pass, d.privateKey);
      await run(key);
    } catch (ex) {
      if (!key) { showGate('Could not load the site. Check your connection and try again.'); return; }
      if (!gate.isConnected) throw ex;
      showGate('Wrong username or password.');
      return;
    }
    try {
      var raw = b64(await subtle.exportKey('raw', key));
      (remember ? localStorage : sessionStorage).setItem(SAVED, raw);
    } catch (e2) {}
  });
  start();
})();
