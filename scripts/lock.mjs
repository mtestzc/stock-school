// Post-build step: locks dist/ behind the site login.
//   1. Encrypts the app's JavaScript bundle with a fresh random AES-256-GCM key.
//   2. Wraps that key with the login's RSA public key (login/public-key.json).
//   3. Replaces the bundle with dist/assets/app.locked.json and swaps the
//      <script> in index.html for the login gate (scripts/gate.js).
// Only someone with the username + password can unlock the private key in the
// browser, unwrap the AES key and run the app. No secret is needed at build time.
// Fails (non-zero exit) rather than publish an unlocked site if anything is off.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { b64, RSA } from './lockcrypto.mjs';

const fail = (m) => { console.error(`lock: ${m}`); process.exit(1); };
if (!existsSync('login/public-key.json') || !existsSync('login/locked-private-key.json')) fail('no login found. Run: node scripts/make-login.mjs <username> <password>');

const subtle = globalThis.crypto.subtle;
const pub = JSON.parse(readFileSync('login/public-key.json', 'utf8'));
const lockedPrivate = JSON.parse(readFileSync('login/locked-private-key.json', 'utf8'));
const publicKey = await subtle.importKey('spki', Buffer.from(pub.spki, 'base64'), RSA, false, ['encrypt']);

let html = readFileSync('dist/index.html', 'utf8');
const m = html.match(/<script type="module" crossorigin src="\.\/assets\/(index-[\w-]+\.js)"><\/script>/);
if (!m) fail('could not find the app <script> in dist/index.html');
const jsFile = `dist/assets/${m[1]}`;
const js = readFileSync(jsFile);
const jsFiles = readdirSync('dist/assets').filter((f) => f.endsWith('.js'));
if (jsFiles.length !== 1) fail(`expected exactly 1 JS bundle, found ${jsFiles.length}: ${jsFiles.join(', ')}`);

const aesKey = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12));
const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, js);
const wrappedKey = await subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, await subtle.exportKey('raw', aesKey));

writeFileSync('dist/assets/app.locked.json', JSON.stringify({ v: 1, privateKey: lockedPrivate, wrappedKey: b64(wrappedKey), iv: b64(iv), ct: b64(ct) }));
rmSync(jsFile);
const gate = readFileSync(new URL('./gate.js', import.meta.url), 'utf8');
const gateHtml = readFileSync(new URL('./gate.html', import.meta.url), 'utf8');
html = html.replace(m[0], '').replace('<div id="app"></div>', `${gateHtml}\n    <div id="app"></div>\n    <script>\n${gate}\n    </script>`);
if (html.includes(m[1])) fail('bundle name still referenced in index.html');
writeFileSync('dist/index.html', html);

for (const f of readdirSync('dist/assets')) if (f.endsWith('.js')) fail(`unlocked JS left in dist: ${f}`);
console.log(`lock: encrypted ${m[1]} (${(js.length / 1024).toFixed(0)} KB) -> assets/app.locked.json`);
