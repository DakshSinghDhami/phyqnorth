/* The few functions of node:crypto that the server code uses, for the browser demo. */
import { sha256 } from '@noble/hashes/sha2.js'
import { Buffer } from 'buffer/'

export const randomBytes = (n) => Buffer.from(crypto.getRandomValues(new Uint8Array(n)))
export const randomInt = (a, b) => {
  const [min, max] = b === undefined ? [0, a] : [a, b]
  return min + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * (max - min))
}
export const createHash = () => ({ update: (text) => ({ digest: () => Buffer.from(sha256(new TextEncoder().encode(text))).toString('hex') }) })
export const timingSafeEqual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
/** Browsers have no scrypt. Demo passwords never leave the browser, so the built-in PBKDF2 is enough here. */
export async function scrypt(password, salt, size) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return Buffer.from(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, size * 8))
}
export const createHmac = () => { throw new Error('The demo has no payment provider.') }
