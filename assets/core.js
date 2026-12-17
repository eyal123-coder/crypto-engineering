/* SHA-256, secp256k1 ועץ Merkle ללימוד בלבד. לא לשימוש עם כסף אמיתי. */
(function (root) {
  'use strict';
  const K = [], INIT = [];
  (function () {
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    for (let n = 2; K.length < 64; n++) {
      let prime = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (!prime) continue;
      if (INIT.length < 8) INIT.push(frac(Math.sqrt(n)));
      K.push(frac(Math.cbrt(n)));
    }
  })();
  const enc = new TextEncoder();
  const utf8 = (s) => enc.encode(s);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  function pad(m) {
    const zeros = (((55 - m.length) % 64) + 64) % 64;
    const out = new Uint8Array(m.length + 9 + zeros);
    out.set(m); out[m.length] = 0x80;
    const v = new DataView(out.buffer);
    v.setUint32(out.length - 8, Math.floor(m.length / 536870912));
    v.setUint32(out.length - 4, (m.length << 3) >>> 0);
    return out;
  }
  const W = new Int32Array(64);
  function sha256(m, trace) {
    const p = pad(m), st = Int32Array.from(INIT), dv = new DataView(p.buffer);
    for (let off = 0; off < p.length; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = W[i - 15], y = W[i - 2];
        W[i] = (W[i - 16] + (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) + W[i - 7] + (rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10))) | 0;
      }
      let a = st[0], b = st[1], c = st[2], d = st[3], e = st[4], f = st[5], g = st[6], h = st[7];
      if (trace) trace.push([a, b, c, d, e, f, g, h]);
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        if (trace) trace.push([a, b, c, d, e, f, g, h]);
      }
      st[0] += a; st[1] += b; st[2] += c; st[3] += d; st[4] += e; st[5] += f; st[6] += g; st[7] += h;
    }
    const out = new Uint8Array(32), o = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) o.setInt32(i * 4, st[i]);
    return out;
  }
  const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const cat = (...parts) => {
    const out = new Uint8Array(parts.reduce((s, x) => s + x.length, 0));
    let i = 0; for (const x of parts) { out.set(x, i); i += x.length; } return out;
  };
  const diffBits = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) { let x = a[i] ^ b[i]; while (x) { n += x & 1; x >>= 1; } } return n; };

  /* עץ Merkle לפי כללי פרק 10: 0x00 לעלה, 0x01 לצומת, 0x02 וגודל לשורש */
  const leaf = (x) => sha256(cat([0], x)), parent = (l, r) => sha256(cat([1], l, r));
  const size8 = (n) => { const b = new Uint8Array(8); b[7] = n; return b; };
  function merkle(items) {
    const levels = [items.map(leaf)];
    while (levels[levels.length - 1].length > 1) {
      const l = levels[levels.length - 1], up = [];
      for (let i = 0; i < l.length; i += 2) up.push(parent(l[i], l[i + 1]));
      levels.push(up);
    }
    return { levels, root: sha256(cat([2], size8(items.length), levels[levels.length - 1][0])) };
  }

  /* secp256k1 */
  const P = 2n ** 256n - 2n ** 32n - 977n;
  const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
  const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
  const mod = (a, m) => ((a % m) + m) % m;
  function inv(a, m) { let r0 = mod(a, m), r1 = m, s0 = 1n, s1 = 0n; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return mod(s0, m); }
  function add(p, q) {
    if (!p) return q; if (!q) return p;
    if (p[0] === q[0] && mod(p[1] + q[1], P) === 0n) return null;
    const s = p[0] === q[0] ? mod(3n * p[0] * p[0] * inv(2n * p[1], P), P) : mod((q[1] - p[1]) * inv(q[0] - p[0], P), P);
    const x = mod(s * s - p[0] - q[0], P); return [x, mod(s * (p[0] - x) - p[1], P)];
  }
  function mul(k, p) { let r = null; while (k > 0n) { if (k & 1n) r = add(r, p); p = add(p, p); k >>= 1n; } return r; }
  const toInt = (b) => BigInt('0x' + hex(b));
  const h32 = (n) => n.toString(16).padStart(64, '0');
  function sign(z, d) {
    const e = toInt(z), k = mod(toInt(sha256(utf8(h32(d) + hex(z)))), N), r = mod(mul(k, G)[0], N);
    let s = mod(inv(k, N) * (e + r * d), N); if (s > N / 2n) s = N - s;
    return { r, s };
  }
  function verify(z, sig, Q) {
    const w = inv(sig.s, N), R = add(mul(mod(toInt(z) * w, N), G), mul(mod(sig.r * w, N), Q));
    return !!R && mod(R[0], N) === sig.r;
  }
  const pub = (d) => mul(d, G);
  const api = { sha256, pad, hex, utf8, cat, diffBits, merkle, leaf, parent, sign, verify, pub, toInt, h32, N, G };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
