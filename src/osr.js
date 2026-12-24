// Exporter un replay au format d'osu! (.osr) : la compression LZMA, l'empreinte MD5 de la map, le fichier. Sorti de legacy.js tel quel.
// un .osr : les mouvements compressés en LZMA (format « alone » : 13 octets d'en-tête, puis le flux). Encodeur minimal : que des littéraux
// (aucune répétition cherchée), lisible par tout décodeur LZMA ; le texte d'un replay se compresse quand même environ de moitié
export function obLzma(bytes) {
  const out = [], P = new Uint16Array(0x300 * 8).fill(1024), M = new Uint16Array(16 * 4).fill(1024);
  let low = 0, range = 0xFFFFFFFF, cache = 0, csize = 1;
  const shift = () => {
    if (low < 0xFF000000 || low >= 0x100000000) { const carry = low >= 0x100000000 ? 1 : 0; let tmp = cache; do { out.push((tmp + carry) & 0xFF); tmp = 0xFF; } while (--csize); cache = Math.floor(low / 0x1000000) & 0xFF; }
    csize++; low = (low % 0x1000000) * 256;
  };
  const bit = (A, i, b) => {
    const bound = (range >>> 11) * A[i];
    if (!b) { range = bound; A[i] += (2048 - A[i]) >> 5; } else { low += bound; range = (range - bound) >>> 0; A[i] -= A[i] >> 5; }
    while (range < 0x1000000) { range = (range * 256) >>> 0; shift(); }
  };
  let prev = 0;
  for (let p = 0; p < bytes.length; p++) {
    const c = bytes[p]; bit(M, p & 3, 0);  // état 0 toujours (que des littéraux), posState = p & 3
    const base = 0x300 * (prev >> 5); let s = 1;
    for (let i = 7; i >= 0; i--) { const b = (c >> i) & 1; bit(P, base + s, b); s = (s << 1) | b; }
    prev = c;
  }
  for (let i = 0; i < 5; i++) shift();
  const head = new Uint8Array(13); head[0] = 0x5D; new DataView(head.buffer).setUint32(1, 1 << 16, true); new DataView(head.buffer).setUint32(5, bytes.length, true);
  const r = new Uint8Array(13 + out.length); r.set(head); r.set(out, 13); return r;
}
// le MD5 (l'empreinte de la map dans le .osr)
export function obMd5(bytes) {
  const K = Array.from({length: 64}, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const n = bytes.length, L = ((n + 8) >> 6) + 1 << 6, m = new Uint8Array(L); m.set(bytes); m[n] = 0x80; const dv = new DataView(m.buffer); dv.setUint32(L - 8, (n * 8) >>> 0, true); dv.setUint32(L - 4, Math.floor(n / 0x20000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let o = 0; o < L; o += 64) {
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      const r = i >> 4; let F, g;
      if (r === 0) { F = (B & C) | (~B & D); g = i; } else if (r === 1) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; } else if (r === 2) { F = B ^ C ^ D; g = (3 * i + 5) & 15; } else { F = C ^ (B | ~D); g = (7 * i) & 15; }
      F = (F + A + K[i] + dv.getUint32(o + g * 4, true)) >>> 0; A = D; D = C; C = B; const s = S[r * 4 + (i & 3)]; B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  return [a0, b0, c0, d0].map(v => [0, 8, 16, 24].map(s => ((v >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
}
console.assert(obMd5(new TextEncoder().encode('')) === 'd41d8cd98f00b204e9800998ecf8427e' && obMd5(new TextEncoder().encode('The quick brown fox jumps over the lazy dog')) === '9e107d9d372bb6826bd81d3542a419d6', 'obMd5');
// le fichier .osr d'osu! (mode 0) : en-tête, compteurs, puis les mouvements « écart ms|x|y|touches, » en pixels d'osu!
export function obOsr(R, beatmapMd5, player) {
  const B = [], u8 = v => B.push(v & 255), u16 = v => { u8(v); u8(v >> 8); }, u32 = v => { for (let i = 0; i < 4; i++) u8(v >>> (8 * i)); }, u64 = v => { const lo = Number(BigInt.asUintN(32, v)), hi = Number(BigInt.asUintN(32, v >> 32n)); u32(lo); u32(hi); };
  const str = s => { if (!s) return u8(0); const b = new TextEncoder().encode(s); u8(0x0b); let n = b.length; do { let x = n & 127; n >>>= 7; if (n) x |= 128; u8(x); } while (n); for (const x of b) u8(x); };
  const MODS = {NF: 1, EZ: 2, HD: 8, HR: 16, SD: 32, DT: 64, RX: 128, HT: 256, NC: 512 | 64, FL: 1024, AT: 2048, AP: 8192, PF: 16384 | 32}, mods = (R.mods || []).reduce((a, m) => a | (MODS[m] || 0), 0);
  let last = 0; const txt = R.f.map(([t, x, y, k]) => { const s = (t - last) + '|' + x + '|' + y + '|' + k + ','; last = t; return s; }).join('') + '-12345|0|0|0,';
  const data = obLzma(new TextEncoder().encode(txt)), c = R.c;
  u8(0); u32(20240101); str(beatmapMd5); str(player); str(obMd5(new TextEncoder().encode(R.d + beatmapMd5 + R.s)));
  u16(c[0]); u16(c[1]); u16(c[2]); u16(0); u16(0); u16(c[3]); u32(R.s); u16(R.cb); u8(c[3] || R.cb < R.fc ? 0 : 1); u32(mods); str('');
  u64(BigInt(R.d) * 10000n + 621355968000000000n); u32(data.length); for (const x of data) u8(x); u64(0n);
  return new Uint8Array(B);
}
