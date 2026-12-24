// Shared crypto helpers for the login lock (Node 20+, WebCrypto).
// The browser gate (scripts/gate.js) mirrors these exact parameters.
export const PBKDF2_ITERATIONS = 310000;
const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();

export const b64 = (buf) => Buffer.from(buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf).toString('base64');
export const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));

/** Username is case-insensitive; password is exact. */
export function loginSecret(username, password) {
  return enc.encode(`${username.trim().toLowerCase()}\n${password}`);
}

export async function deriveLoginKey(username, password, salt, iterations = PBKDF2_ITERATIONS) {
  const base = await subtle.importKey('raw', loginSecret(username, password), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export const RSA = { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
