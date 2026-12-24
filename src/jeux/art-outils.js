// Les outils pour faire les images des modes, une fois, dans Orbe (le moteur reçoit ces images en PNG).
// Pixel art : dégradés tramés (Bayer 4 × 4), boules ombrées, cernes d'un pixel, rotations au pixel près (pour les vues du ciel).
export const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
export const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); c.getContext('2d', {willReadFrequently: true}); return c; };  // en mémoire simple : relire une image de la carte graphique bloquait le menu
export const hex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const TAU = Math.PI * 2;
export const F = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const make = (w, h, f) => { const c = cv(w, h); const g = c.getContext('2d'); f(g, w, h); return c; };
export const frames = (n, f) => Array.from({length: n}, (_, i) => f(i));
// une image lisse (le moteur la dessinera avec lissage)
export const smooth = (c) => { c.smooth = true; return c; };

// un dégradé tramé de haut en bas entre plusieurs couleurs
export function vgrad(g, x0, y0, w, h, cols) {
  const C = cols.map(hex), im = g.getImageData(x0, y0, w, h), d = im.data;
  for (let y = 0; y < h; y++) { const v = y / Math.max(1, h - 1) * (cols.length - 1), i = Math.floor(v), f = v - i;
    for (let x = 0; x < w; x++) { const c = C[Math.min(cols.length - 1, f > B4[(y0 + y) & 3][(x0 + x) & 3] / 16 ? i + 1 : i)], p = (y * w + x) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255; } }
  g.putImageData(im, x0, y0);
}
// une valeur v (0..1) -> une couleur de la palette, tramée
export const dith = (pal, v, x, y) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * (pal.length - 1) + B4[y & 3][x & 3] / 16)))];
// remplir pixel par pixel : f(x, y) -> couleur ou null
const HX = new Map();  // les couleurs déjà lues : une par pixel coûtait cher
export function each(g, w, h, f) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (!c) continue; let q = HX.get(c); if (!q) HX.set(c, q = hex(c)); const [r, gg, b] = q, p = (y * w + x) * 4; d[p] = r; d[p + 1] = gg; d[p + 2] = b; d[p + 3] = 255; } g.putImageData(im, 0, 0); }
// un disque plein
export function pdisc(g, cx, cy, r, c) { for (let dy = -Math.round(r); dy <= Math.round(r); dy++) { const hw = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy + r * .6))); F(g, cx - hw, cy + dy, hw * 2 + 1, 1, c); } }
export function pell(g, cx, cy, rx, ry, c) { for (let dy = -Math.round(ry); dy <= Math.round(ry); dy++) { const hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + .3)))); F(g, cx - hw, cy + dy, hw * 2 + 1, 1, c); } }
// une boule ombrée (lumière en haut à gauche) tramée entre les couleurs de pal (sombre -> claire), cernée de la plus sombre
export function sphere(r, pal, ring = true, light = [-.55, -.62, .6]) {
  const S = Math.ceil(r * 2 + 3), c = cv(S, S), g = c.getContext('2d'), o = S / 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5 - o) / r, dy = (y + .5 - o) / r, q = dx * dx + dy * dy; if (q > 1) continue;
    const nz = Math.sqrt(1 - q), l = Math.max(0, dx * light[0] + dy * light[1] + nz * light[2]), v = l * (pal.length - 1) + (B4[y & 3][x & 3] / 16 - .5) * .8;
    F(g, x, y, 1, 1, ring && q > .82 ? pal[0] : pal[Math.max(0, Math.min(pal.length - 1, Math.round(v)))]);
  }
  return c;
}
// un liseré d'un pixel autour de ce qui est dessiné (le cerne des sprites)
export function outline(src, col, diag = false) {
  const w = src.width + 2, h = src.height + 2, c = cv(w, h), g = c.getContext('2d'), d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < src.width && y < src.height && d[(y * src.width + x) * 4 + 3] > 40;
  g.fillStyle = col; for (let y = -1; y <= src.height; y++) for (let x = -1; x <= src.width; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || (diag && (on(x - 1, y - 1) || on(x + 1, y + 1) || on(x - 1, y + 1) || on(x + 1, y - 1))))) g.fillRect(x + 1, y + 1, 1, 1);
  g.drawImage(src, 1, 1); return c;
}
// une ombre : la silhouette d'une image, d'une couleur
export function silhouette(src, col) { const c = cv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
// tourner une image au pixel près (pour les sprites vus du ciel) : chaque pixel va chercher le sien dans l'image de départ
const LUES = new WeakMap();  // les pixels d'une image, lus une fois pour toutes ses directions
export function rot(src, a) {
  const w = src.width, h = src.height, S = Math.ceil(Math.hypot(w, h)) + 2, out = cv(S, S), o = out.getContext('2d'), im = o.createImageData(S, S), ca = Math.cos(a), sa = Math.sin(a);
  let d = LUES.get(src); if (!d) LUES.set(src, d = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer)); const to = new Uint32Array(im.data.buffer);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x + .625 - S / 2, Y = y + .625 - S / 2, u = Math.floor(X * ca + Y * sa + w / 2), v = Math.floor(Y * ca - X * sa + h / 2); if (u < 0 || v < 0 || u >= w || v >= h) continue; const p = d[v * w + u]; if (p >>> 31) to[y * S + x] = p | 0xff000000; }
  o.putImageData(im, 0, 0); return out;
}
// n directions d'un sprite dessiné vers le haut : la direction i a l'angle i * 2π / n depuis +x (l'écran : y vers le bas)
export const dirs = (src, n) => frames(n, i => rot(src, i * TAU / n + Math.PI / 2));
// des étoiles
export function stars(g, W, H, n, r, cols, hmax = 1) { for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H * hmax | 0, k = r(); F(g, x, y, 1, 1, cols[k > .9 ? 2 : k > .55 ? 1 : 0]); if (k > .97) { F(g, x - 1, y, 3, 1, cols[1]); F(g, x, y - 1, 1, 3, cols[1]); F(g, x, y, 1, 1, '#ffffff'); } } }
// un bruit doux (valeur 0..1), répétable sur une tuile de période p
export function noise(seed) {
  const R = rng(seed), P = Array.from({length: 512}, () => R());
  const h = (x, y, p) => P[(((x % p) + p) % p * 31 + (((y % p) + p) % p) * 17) & 511];
  const f = (x, y, s, p) => { const X = x / s, Y = y / s, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, q = p / s, sm = (t) => t * t * (3 - 2 * t);
    const a = h(x0, y0, q), b = h(x0 + 1, y0, q), c = h(x0, y0 + 1, q), d = h(x0 + 1, y0 + 1, q); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };
  return (x, y, p = 1024) => f(x, y, 32, p) * .55 + f(x, y, 16, p) * .3 + f(x, y, 6, p) * .15;
}
// une lueur douce (pour les images lisses) : un disque qui s'efface vers le bord
export function glow(r, col, core = .2) { const S = Math.ceil(r * 2), c = cv(S, S), g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, r); const [R, G, B] = hex(col); gr.addColorStop(0, `rgba(${R},${G},${B},1)`); gr.addColorStop(core, `rgba(${R},${G},${B},.6)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); g.fillStyle = gr; g.fillRect(0, 0, S, S); return smooth(c); }
