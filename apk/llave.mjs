/* Saca la llave que firma la APK a partir de una frase secreta (APK_CLAVE). La misma frase da siempre la misma llave,
   así que no hay ningún archivo que guardar: basta con no perder la frase. Android solo deja actualizar una app si viene firmada con la misma llave. */
import { createHash, createPrivateKey, scryptSync, X509Certificate } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { p256 } from '@noble/curves/nist.js';

/** Letras escritas de una sola manera, sin espacios de más: así la frase da lo mismo aunque se copie desde otro teclado. */
const frase = String(process.env.APK_CLAVE || '').normalize('NFC').trim().replace(/\s+/g, ' '), fin = t => { console.error('\n' + t + '\n'); process.exit(1); };
if (!frase) fin('Falta la frase secreta. En GitHub: Settings, Secrets and variables, Actions, New repository secret, con el nombre APK_CLAVE.');
if (frase.length < 28 || new Set(frase.toLowerCase().split(' ')).size < 5) fin('La frase es muy fácil de adivinar. Usa al menos seis palabras que no tengan que ver entre sí.');

const lento = (sal, n) => scryptSync(frase, sal, n, { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 }), N = p256.Point.CURVE().n, k = (BigInt('0x' + lento('LightW, llave de la APK, 1', 48).toString('hex')) % (N - 1n)) + 1n, priv = Buffer.from(k.toString(16).padStart(64, '0'), 'hex'), pub = Buffer.from(p256.getPublicKey(priv, false)), clave = lento('LightW, archivo de la llave, 1', 18).toString('hex');
// certificado propio, siempre idéntico: mismas fechas, mismo número y firma sin azar
const largo = n => (n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255]), t = (tag, ...c) => { const b = Buffer.concat(c.map(x => (Buffer.isBuffer(x) ? x : Buffer.from(x)))); return Buffer.concat([Buffer.from([tag, ...largo(b.length)]), b]); }, sec = (...c) => t(0x30, ...c);
const ECDSA = sec([0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02]), nombre = sec(t(0x31, sec([0x06, 0x03, 0x55, 0x04, 0x03], t(0x0c, Buffer.from('LightW'))))), P256 = sec([0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01], [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07]);
const tbs = sec(t(0xa0, [0x02, 0x01, 0x02]), [0x02, 0x01, 0x01], ECDSA, nombre, sec(t(0x17, Buffer.from('260101000000Z')), t(0x18, Buffer.from('20760101000000Z'))), nombre, sec(P256, t(0x03, [0x00], pub))), firma = Buffer.from(p256.sign(tbs, priv, { format: 'der' })), der = sec(tbs, ECDSA, t(0x03, [0x00], firma)), cert = new X509Certificate(der);
const b64 = b => b.toString('base64url'), key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: b64(priv), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) }, format: 'jwk' }); if (!cert.verify(cert.publicKey)) fin('La llave no quedó bien. No sigas: avísale a Claude.');
const dir = mkdtempSync(join(tmpdir(), 'llave-')); try { writeFileSync(join(dir, 'k.pem'), key.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 }); writeFileSync(join(dir, 'c.pem'), cert.toString()); execFileSync('openssl', ['pkcs12', '-export', '-name', 'lightw', '-inkey', join(dir, 'k.pem'), '-in', join(dir, 'c.pem'), '-out', 'llave.p12', '-passout', 'env:P12'], { env: { ...process.env, P12: clave }, stdio: ['ignore', 'ignore', 'inherit'] }); writeFileSync('llave.properties', `clave=${clave}\n`, { mode: 0o600 }); } finally { rmSync(dir, { recursive: true, force: true }); }
console.log('Llave lista. Huella: ' + createHash('sha256').update(der).digest('hex').match(/.{4}/g).slice(0, 8).join(' '));
