// Creates (or replaces) the site login.
//   node scripts/make-login.mjs <username> <password>
// Writes login/public-key.json and login/locked-private-key.json. Both are safe
// to commit: the private key is encrypted with a key derived from the
// username + password, and the password itself is never written anywhere.
// Changing the login = run this again, commit, push.
import { mkdirSync, writeFileSync } from 'node:fs';
import { b64, deriveLoginKey, PBKDF2_ITERATIONS, RSA } from './lockcrypto.mjs';

const [username, password] = process.argv.slice(2);
if (!username || !password) {
  console.error('Usage: node scripts/make-login.mjs <username> <password>');
  process.exit(1);
}
if (password.length < 12) {
  console.error('Use a password of at least 12 characters.');
  process.exit(1);
}
const subtle = globalThis.crypto.subtle;
const pair = await subtle.generateKey(RSA, true, ['encrypt', 'decrypt']);
const spki = await subtle.exportKey('spki', pair.publicKey);
const pkcs8 = await subtle.exportKey('pkcs8', pair.privateKey);
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const loginKey = await deriveLoginKey(username, password, salt);
const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, loginKey, pkcs8);
mkdirSync('login', { recursive: true });
writeFileSync('login/public-key.json', JSON.stringify({ v: 1, spki: b64(spki) }, null, 2) + '\n');
writeFileSync('login/locked-private-key.json', JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iterations: PBKDF2_ITERATIONS, salt: b64(salt), iv: b64(iv), ct: b64(ct) }, null, 2) + '\n');
console.log(`Login created for "${username.trim().toLowerCase()}". Commit the login/ folder and push to deploy.`);
