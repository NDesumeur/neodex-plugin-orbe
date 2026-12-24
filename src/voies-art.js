// Le dessin en pixels des dix modes à voies : chaque mode a son décor et ses sprites, faits une fois par le code (tramés, ombrés, cernés),
// puis la partie se dessine dans une petite image de 270 pixels de haut, agrandie sans lissage.
// Le dessin de la partie n'utilise que les opérations de pxApi (sprite, rectangle, cercle et ligne en pixels, bande qui défile) :
// le moteur natif (orbe-moteur, src/game/voies.rs) a les mêmes, et reçoit les mêmes images (Orbe les lui écrit en PNG).
export const LH = 270;
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const TAU = Math.PI * 2;

// ---------- les outils de dessin des images (faites une fois) ----------
const F = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
// un dégradé tramé (Bayer 4 × 4) de haut en bas entre plusieurs couleurs
function vgrad(g, x0, y0, w, h, cols) {
  const C = cols.map(hex), im = g.getImageData(x0, y0, w, h), d = im.data;
  for (let y = 0; y < h; y++) { const v = y / Math.max(1, h - 1) * (cols.length - 1), i = Math.floor(v), f = v - i;
    for (let x = 0; x < w; x++) { const c = C[Math.min(cols.length - 1, f > B4[(y0 + y) & 3][(x0 + x) & 3] / 16 ? i + 1 : i)], p = (y * w + x) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255; } }
  g.putImageData(im, x0, y0);
}
// un disque plein, ligne par ligne
function pdisc(g, cx, cy, r, c) { for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy + r * .6))); F(g, cx - hw, cy + dy, hw * 2 + 1, 1, c); } }
// une boule ombrée (lumière en haut à gauche), tramée entre les couleurs de pal (de la plus sombre à la plus claire), cernée de la plus sombre
function sphere(r, pal, ring = true) {
  const S = r * 2 + 3, c = cv(S, S), g = c.getContext('2d'), o = S / 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5 - o) / r, dy = (y + .5 - o) / r, q = dx * dx + dy * dy; if (q > 1) continue;
    const nz = Math.sqrt(1 - q), l = Math.max(0, -dx * .55 - dy * .62 + nz * .6), v = l * (pal.length - 1) + (B4[y & 3][x & 3] / 16 - .5) * .8;
    F(g, x, y, 1, 1, ring && q > .82 ? pal[0] : pal[Math.max(0, Math.min(pal.length - 1, Math.round(v)))]);
  }
  F(g, Math.round(o - r * .45), Math.round(o - r * .5), Math.max(1, r * .3), 1, '#ffffff');  // le reflet
  return c;
}
// un liseré d'un pixel autour de ce qui est dessiné (le cerne des sprites)
function outline(src, col) {
  const w = src.width + 2, h = src.height + 2, c = cv(w, h), g = c.getContext('2d'), d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < src.width && y < src.height && d[(y * src.width + x) * 4 + 3] > 40;
  g.fillStyle = col; for (let y = -1; y <= src.height; y++) for (let x = -1; x <= src.width; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
  g.drawImage(src, 1, 1); return c;
}
// une image dessinée par une fonction
const make = (w, h, f) => { const c = cv(w, h); f(c.getContext('2d'), w, h); return c; };
const stars = (g, W, H, n, r, cols, hmax = 1) => { for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H * hmax | 0, k = r(); F(g, x, y, 1, 1, cols[k > .9 ? 2 : k > .55 ? 1 : 0]); if (k > .97) { F(g, x - 1, y, 3, 1, cols[1]); F(g, x, y - 1, 1, 3, cols[1]); F(g, x, y, 1, 1, '#ffffff'); } } };
// une nébuleuse : des volutes tramées d'une couleur, plus denses dans une bande
function nebula(g, W, H, cols, seed, k = 1) {
  const im = g.getImageData(0, 0, W, H), d = im.data, C = cols.map(hex), ph = seed * 1.7;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = Math.sin(x * .021 + ph + Math.sin(y * .043) * 2.2) * Math.cos(y * .037 - x * .011 + ph) + Math.sin((x + y) * .013 + ph) * .7, band = Math.max(0, 1 - Math.abs(y - H * .5 + (x - W * .5) * .3) / (H * .55));
    const v = Math.max(0, n) * band * k * cols.length - B4[y & 3][x & 3] / 16; if (v < .35) continue; const c = C[Math.min(C.length - 1, Math.floor(v - .35))], p = (y * W + x) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2];
  }
  g.putImageData(im, 0, 0);
}
// une suite d'images (les sprites animés)
const frames = (n, f) => Array.from({length: n}, (_, i) => f(i));

// ---------- l'API de dessin de la partie (la même dans le moteur) ----------
export function pxApi(q, LW, art) {
  const P = (x, y, c, a) => { q.globalAlpha = a; q.fillStyle = c; q.fillRect(x, y, 1, 1); };
  return {
    LW, LH,
    spr(name, x, y, f = 0, a = 1) { const L = art[name]; if (!L) return; const n = L.length, im = L[((Math.floor(f) || 0) % n + n) % n]; q.globalAlpha = a; q.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); q.globalAlpha = 1; },
    rect(x, y, w, h, c, a = 1) { q.globalAlpha = a; q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); q.globalAlpha = 1; },
    // un cercle d'un pixel (algorithme du point milieu), t : épaisseur vers l'intérieur, dot : un point sur dot
    ring(cx, cy, r, c, a = 1, t = 1, dot = 0) { cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
      for (let k = 0; k < t; k++) { const rr = r - k; if (rr < 1) break; let x = rr, y = 0, e = 1 - rr, i = 0;
        while (x >= y) { if (!dot || i % dot === 0) for (const [u, v] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) P(cx + u, cy + v, c, a); y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; } i++; } }
      q.globalAlpha = 1; },
    // une ligne de Bresenham, w : épaisseur, dot : un point sur dot
    line(x0, y0, x1, y1, c, a = 1, w = 1, dot = 0) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, i = 0; q.globalAlpha = a; q.fillStyle = c; const o = Math.floor(w / 2);
      for (let n = 0; n < 4000; n++) { if (!dot || i % dot === 0) q.fillRect(x0 - o, y0 - o, w, w); i++; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
      q.globalAlpha = 1; },
    // une bande qui se répète en largeur (décalée de off), son haut en y ; ou en hauteur (layerV), sa gauche en x
    layerH(name, off, y) { const im = art[name]?.[0]; if (!im) return; let x = -(((Math.round(off) % im.width) + im.width) % im.width); for (; x < LW; x += im.width) q.drawImage(im, x, Math.round(y)); },
    layerV(name, off, x) { const im = art[name]?.[0]; if (!im) return; let y = -(((Math.round(off) % im.height) + im.height) % im.height); for (; y < LH; y += im.height) q.drawImage(im, Math.round(x), y); },
  };
}

// ---------- les sprites communs : les notes ----------
const PAL = {
  mint: ['#123a33', '#1f6b5c', '#3fa58f', '#8fdcc6', '#d4f7ec'], lilac: ['#2a1f4a', '#4a3a80', '#7c66c4', '#b9a2f5', '#ece4ff'], sky: ['#10284a', '#1d4f86', '#3b86c4', '#7fc6f2', '#dff3ff'],
  rose: ['#4a1838', '#86306a', '#c45a9e', '#f29ac8', '#ffe2f1'], coral: ['#4a1a18', '#8a3428', '#c8604a', '#f29a7a', '#ffe0d2'], pearl: ['#2a2440', '#5a5280', '#9a92c0', '#d6d0f0', '#ffffff'],
  sun: ['#5a2a18', '#a8562a', '#e0904a', '#ffd0a0', '#fff4e4'], steel: ['#1a1a24', '#3a3a4a', '#6a6a80', '#a8a8c0', '#e8e8f4'], copper: ['#3a1a10', '#6a3420', '#a8603a', '#d8955e', '#f8d0a8'],
};

// ---------- chaque mode : make() fait ses images ; draw(D, S) dessine la partie (D : l'API, S : la partie) ----------
export const VART = {
  // --- Aiguillage : vu du ciel, la campagne de nuit défile vers le bas, le train monte ---
  aiguillage: {
    make() {
      const r = rng(11), A = {};
      A.ground = [make(640, 270, (g, W, H) => {
        vgrad(g, 0, 0, W, H, ['#14211c', '#172720', '#14211c', '#182a22', '#14211c']);  // une bande qui boucle : le haut et le bas se raccordent
        const at = (x, y, f) => { for (const dy of [0, -H, H]) f(x, y + dy); };
        for (let i = 0; i < 900; i++) { const x = r() * W | 0, y = r() * H | 0; F(g, x, y, 1, 1, ['#1d3328', '#223b2e', '#10190f'][i % 3]); }  // l'herbe
        for (let i = 0; i < 70; i++) { const x = r() * W | 0, y = r() * H | 0, c = ['#5a4a7a', '#8a6a9a', '#a8c8b0'][i % 3]; at(x, y, (a, b) => { F(g, a, b, 1, 1, c); F(g, a - 1, b + 1, 1, 1, '#2d4a36'); }); }  // des fleurs
        // une rivière qui traverse, avec ses reflets
        const ry = 70; for (let x = 0; x < W; x++) { const y0 = ry + Math.round(Math.sin(x * .03) * 6), y1 = y0 + 18 + Math.round(Math.sin(x * .05 + 1) * 2); F(g, x, y0 - 1, 1, 1, '#2d3a2a'); F(g, x, y0, 1, y1 - y0, '#16253a'); F(g, x, y0 + 2, 1, y1 - y0 - 4, '#1b2e48'); F(g, x, y1, 1, 1, '#2d3a2a'); if (r() < .06) F(g, x, y0 + 4 + (r() * 10 | 0), 3, 1, '#3a5a7a'); }
        // les champs cultivés (des sillons) et les bosquets sur les bords
        for (const [x0, y0, w, h] of [[20, 120, 120, 80], [500, 150, 120, 70], [30, 220, 100, 60]]) for (let y = 0; y < h; y += 3) at(x0, y0 + y, (a, b) => F(g, a, b, w, 1, (y / 3) % 2 ? '#1f3324' : '#2a3a22'));
        const tree = (x, y, s) => { pdisc(g, x + 2, y + 3, s, '#0b140f'); pdisc(g, x, y, s, '#1c3a2a'); pdisc(g, x - s * .3, y - s * .3, s * .6, '#2a5038'); F(g, x - s * .5, y - s * .55, 2, 1, '#3f6e4c'); };
        for (let i = 0; i < 46; i++) { const left = i % 2, x = left ? 8 + r() * 150 : 490 + r() * 145, y = r() * H; at(x, y, (a, b) => tree(a, b, 5 + (r() * 6 | 0))); }
        // un petit village : des toits vus du ciel
        for (const [x, y] of [[150, 30], [168, 44], [466, 200], [450, 186], [480, 220]]) at(x, y, (a, b) => { F(g, a + 1, b + 1, 14, 10, '#0a100c'); F(g, a, b, 14, 10, '#4a2e3a'); F(g, a, b, 14, 5, '#6a3e4a'); F(g, a + 6, b, 2, 10, '#2a1a22'); F(g, a + 2, b + 2, 2, 2, '#e0b070'); });
      })];
      A.sleeper = [make(26, 4, g => { F(g, 0, 0, 26, 4, '#3a2a22'); F(g, 0, 0, 26, 1, '#5a4434'); F(g, 2, 3, 22, 1, '#241812'); })];
      A.loco = [outline(make(22, 38, g => {
        F(g, 3, 6, 16, 30, '#1a2a2c'); F(g, 4, 6, 14, 30, '#24403e'); F(g, 6, 6, 4, 30, '#3a6058');  // la chaudière
        for (const y of [10, 18, 26]) F(g, 3, y, 16, 2, '#8a6e4a');  // les cerclages
        pdisc(g, 11, 9, 3, '#0e1414'); pdisc(g, 11, 9, 2, '#2a2a2a');  // la cheminée
        F(g, 2, 28, 18, 10, '#2d2244'); F(g, 4, 30, 14, 6, '#3d3063'); F(g, 6, 31, 4, 3, '#e0c890');  // la cabine et sa lampe
        F(g, 7, 1, 8, 4, '#3a3a3a'); F(g, 9, 0, 4, 2, '#fff4d0');  // le phare
      }), '#06080a')];
      const wag = (draw) => outline(make(20, 16, g => { F(g, 0, 0, 20, 16, '#2a1e1a'); F(g, 1, 1, 18, 14, '#4a3428'); draw(g); }), '#06080a');
      A.wagons = [
        wag(g => { for (let y = 2; y < 14; y += 3) { F(g, 2, y, 16, 2, '#8a5a3a'); F(g, 2, y, 2, 2, '#c8946a'); } }),  // des rondins
        wag(g => { for (const [x, y] of [[2, 2], [10, 2], [2, 8], [10, 8]]) { F(g, x, y, 8, 6, '#a8804a'); F(g, x, y, 8, 1, '#d8b070'); F(g, x + 3, y, 1, 6, '#6a4a2a'); } }),  // des caisses
        wag(g => { F(g, 2, 2, 16, 12, '#141418'); for (let i = 0; i < 20; i++) F(g, 3 + (i * 7) % 14, 3 + (i * 5) % 10, 2, 1, '#3a3a48'); }),  // du charbon
        wag(g => { F(g, 2, 3, 16, 10, '#3a5a7a'); F(g, 2, 4, 16, 2, '#7aa0c0'); F(g, 9, 2, 2, 12, '#2a3a4a'); }),  // une citerne
        wag(g => { F(g, 1, 1, 18, 14, '#3a2a4a'); for (const x of [3, 9, 15]) { F(g, x - 1, 3, 3, 3, '#e0c890'); F(g, x - 1, 10, 3, 3, '#e0c890'); } }),  // des voyageurs
        wag(g => { for (let i = 0; i < 18; i++) pdisc(g, 4 + (i * 5) % 13, 4 + (i * 3) % 9, 1, ['#c84a5a', '#8ac84a', '#e0a04a'][i % 3]); }),  // des fruits
      ];
      A.buffer = [outline(make(18, 7, g => { for (let x = 0; x < 18; x += 3) F(g, x, 0, 3, 7, (x / 3) % 2 ? '#e8e0f0' : '#c84a5a'); F(g, 0, 0, 18, 1, '#ffffff'); }), '#1a0a10')];
      A.arrowL = [outline(make(7, 9, g => { for (let i = 0; i < 4; i++) F(g, i, 4 - i, 1, 1 + i * 2, '#ffffff'); F(g, 4, 3, 3, 3, '#ffffff'); }), '#1a2a2c')];
      A.arrowR = [outline(make(7, 9, g => { for (let i = 0; i < 4; i++) F(g, 6 - i, 4 - i, 1, 1 + i * 2, '#ffffff'); F(g, 0, 3, 3, 3, '#ffffff'); }), '#1a2a2c')];
      A.puff = frames(4, i => make(9, 9, g => { pdisc(g, 4, 4, 4 - i, ['#9a96a8', '#7a7688', '#5a5668', '#3a3848'][i]); }));
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, hitY = 206, span = 230, off = S.now * span / S.A;
      D.layerV('ground', -off, cx - 320);
      // la voie : les traverses défilent, les deux rails
      for (let y = -((Math.round(-off) % 8) + 8) % 8; y < D.LH; y += 8) D.spr('sleeper', cx, y + 2);
      for (const s of [-6, 6]) { D.rect(cx + s - 1, 0, 2, D.LH, '#6a6a80'); D.rect(cx + s - 1, 0, 1, D.LH, '#b8b8d0'); }
      S.vis((n, p, i) => {
        const y = hitY - p * span, a = S.hda(p), side = n.lane ? 1 : -1;
        for (const s of [-1, 1]) { let px = cx + s * 6, py = y + 24; for (let k = 1; k <= 10; k++) { const t = k / 10, x = cx + s * 6 + s * 44 * t * t, yy = y + 24 - 64 * t; D.line(px, py, x, yy, '#6a6a80', a, 2); D.line(px, py, x, yy, '#b8b8d0', a, 1); px = x; py = yy; } }
        D.spr('buffer', cx - side * 50, y - 44, 0, a); D.spr('wagons', cx + side * 50, y - 48, i % 6, a);
        if (S.set.aid) D.spr(n.lane ? 'arrowR' : 'arrowL', cx + side * 14, y, 0, a);
      });
      // la locomotive, sa fumée, et les wagons pris (le combo)
      if (S.set.wag) for (let k = 0; k < Math.min(5, S.combo); k++) D.spr('wagons', cx, hitY + 28 + k * 19, k);
      for (let k = 0; k < 6; k++) { const t = (S.now * 2.2 + k / 6) % 1; D.spr('puff', cx + Math.sin(k * 2.3 + S.now) * 4 * t, hitY - 10 + t * 44, Math.floor(t * 4), .8); }
      D.spr('loco', cx, hitY + 2);
      D.line(cx - 40, hitY - 16, cx + 40, hitY - 16, '#ffffff', .18, 1, 2);
    },
  },

  // --- Pulsar : une étoile dans une nébuleuse, huit voies, un bouclier ---
  pulsar: {
    make() {
      const r = rng(23), A = {};
      A.bg = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#05040b', '#0a0716', '#110b22', '#0a0716']); nebula(g, W, H, ['#1e1238', '#2e1a4a', '#4a2462', '#6a3078'], 2, 1.2); stars(g, W, H, 220, r, ['#3a3058', '#6a5a90', '#cfc4f4']); })];
      A.core = frames(4, i => make(48, 48, g => { const o = 24;
        for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + i * .2, L = 10 + ((k + i) % 4) * 4; for (let d = 9; d < L + 9; d++) F(g, o + Math.cos(a) * d, o + Math.sin(a) * d, 1, 1, d < 13 ? '#e8dcff' : d < 17 ? '#9a7ad8' : '#4a3478'); }
        pdisc(g, o, o, 10, '#4a3478'); pdisc(g, o, o, 9, '#9a7ad8'); pdisc(g, o, o, 7, '#e8dcff'); pdisc(g, o, o, 4, '#ffffff'); }));
      A.note = [sphere(5, PAL.sky)]; A.mark = [make(5, 5, g => { F(g, 2, 0, 1, 5, '#fff'); F(g, 0, 2, 5, 1, '#fff'); F(g, 1, 1, 3, 3, '#fff'); })];
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, cy = 138, R = 46, far = 150, tau = TAU / 8;
      D.spr('bg', cx, 135);
      for (let l = 0; l < 8; l++) { const a = l * tau; D.line(cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4), cx + Math.cos(a) * (R + far), cy + Math.sin(a) * (R + far), '#4a3a78', .8, 1, 3); }
      D.ring(cx, cy, R, '#3a3060', 1, 1); D.ring(cx, cy, R + 2, '#2a2248', 1, 1, 2);
      D.spr('core', cx, cy, Math.floor(S.t * 10));
      const next = S.notes.slice(S.i0).find(n => !n.done && n.j === 1); if (next && S.set.next) { const a = next.lane * tau; D.spr('mark', cx + Math.cos(a) * (R + far - 30), cy + Math.sin(a) * (R + far - 30)); }
      S.vis((n, p) => { const q = Math.max(0, p);
        if (n.lane === 8) { D.ring(cx, cy, R + q * 90, '#f29ac8', S.hda(p) * (1 - q * .4), 2); return; }
        const a = n.lane * tau, d = R + q * far, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        for (let k = 1; k <= 3; k++) D.rect(x + Math.cos(a) * (k * 3 + 3), y + Math.sin(a) * (k * 3 + 3), 1, 1, '#7fc6f2', S.hda(p) * (.6 - k * .15));
        D.spr('note', x, y, 0, S.hda(p)); });
      // le bouclier : un arc de trois pixels, plus clair au milieu
      const a0 = S.pos * tau, ring = S.notes.slice(S.i0, S.i0 + 8).some(n => n.lane === 8 && !n.done && Math.abs(n.t - S.now) < .12);
      for (let k = -14; k <= 14; k++) { const a = a0 + k / 14 * tau * .42, c = Math.abs(k) > 11 ? '#3fa58f' : '#8fdcc6'; for (const d of [-1, 0, 1]) D.rect(cx + Math.cos(a) * (R + d), cy + Math.sin(a) * (R + d), 1, 1, d === -1 && Math.abs(k) < 9 ? '#d4f7ec' : c); }
      if (ring) D.ring(cx, cy, R, '#f29ac8', 1, 2);
    },
  },

  // --- NeoTha : un tunnel de néons, une grille de 3 × 3 ---
  neotha: {
    make() {
      const r = rng(5), A = {};
      A.bg = [make(640, 270, (g, W, H) => { const cx = W / 2, cy = 135;
        vgrad(g, 0, 0, W, H, ['#04050a', '#070a12', '#0a0e18', '#070a12', '#04050a']); nebula(g, W, H, ['#0c1a1e', '#112a2c', '#163a38'], 7, .9); stars(g, W, H, 140, r, ['#142028', '#2a4a50', '#8fdcc6']);
        // le tunnel : des cadres de pierre de plus en plus petits vers le fond, tramés
        for (let k = 9; k >= 0; k--) { const z = k / 9, s = Math.round(30 + (1 - z) * (1 - z) * 260), x0 = cx - s / 2, y0 = cy - s / 2 * .82, hh = s * .82, c = mix('#0a1216', '#24343a', 1 - z), cl = mix('#0e1a1e', '#3a5a5a', 1 - z);
          for (let i = 0; i < s; i++) { if ((i + k) % 2 || k < 3) { F(g, x0 + i, y0, 1, 1, cl); F(g, x0 + i, y0 + hh, 1, 1, c); } }
          for (let i = 0; i < hh; i++) { if ((i + k) % 2 || k < 3) { F(g, x0, y0 + i, 1, 1, c); F(g, x0 + s, y0 + i, 1, 1, c); } } }
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 150; i += 2) F(g, cx + x * (15 + i * 1.1), cy + y * (12 + i * .9), 1, 1, i % 6 ? '#142428' : '#2a4a48');
        // des colonnes brisées sur les côtés, des runes qui luisent
        for (const [x, h] of [[70, 150], [130, 110], [W - 90, 160], [W - 150, 100]]) { F(g, x, H - h, 22, h, '#0e1418'); F(g, x, H - h, 4, h, '#1a2a2c'); F(g, x + 18, H - h, 4, h, '#080c0e'); for (let y = H - h; y < H; y += 14) F(g, x, y, 22, 1, '#060a0c');
          F(g, x - 3, H - h - 6, 28, 6, '#141e22'); F(g, x - 3, H - h - 6, 28, 1, '#2a3e40'); for (let k = 0; k < 3; k++) F(g, x + 8, H - h + 20 + k * 30, 6, 2, k % 2 ? '#3fa58f' : '#7c66c4'); } })];
      // une dalle : de la pierre biseautée, des rivets aux coins
      A.pad = [make(52, 52, g => { F(g, 0, 0, 52, 52, '#05080a'); F(g, 1, 1, 50, 50, '#1a2428'); F(g, 1, 1, 50, 2, '#34464a'); F(g, 1, 1, 2, 50, '#2a3a3e'); F(g, 1, 49, 50, 2, '#0e1416'); F(g, 49, 1, 2, 50, '#121a1c');
        F(g, 6, 6, 40, 40, '#141c20'); for (let i = 0; i < 40; i += 4) for (let j = (i / 4) % 2 * 2; j < 40; j += 4) F(g, 6 + j, 6 + i, 1, 1, '#1c282c');
        for (const [x, y] of [[4, 4], [46, 4], [4, 46], [46, 46]]) { F(g, x, y, 2, 2, '#4a6064'); F(g, x, y, 1, 1, '#8aa0a0'); } })];
      A.padOn = [make(52, 52, g => { g.drawImage(A.pad[0], 0, 0); F(g, 6, 6, 40, 1, '#3fa58f'); F(g, 6, 45, 40, 1, '#1f6b5c'); F(g, 6, 6, 1, 40, '#3fa58f'); F(g, 45, 6, 1, 40, '#1f6b5c'); })];
      // les blocs de cristal en 14 tailles (la perspective sans lissage)
      A.block = frames(14, i => { const s = 6 + i * 3; return outline(make(s, s, g => { const c = PAL.lilac; F(g, 0, 0, s, s, c[2]); F(g, 0, 0, s, Math.max(1, s / 6), c[4]); F(g, 0, 0, Math.max(1, s / 7), s, c[3]);
        F(g, 0, s - Math.max(1, s / 6), s, Math.max(1, s / 6), c[1]); F(g, s - Math.max(1, s / 7), 0, Math.max(1, s / 7), s, c[1]); if (s > 14) { F(g, s * .3, s * .3, s * .4, s * .4, c[3]); F(g, s * .35, s * .35, s * .12, s * .12, '#ffffff'); } }), '#0a0612'); });
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, cy = 135, Z = 168, c = Z / 3, dk = 1 + S.set.depth * .9, sc = z => 1 / (1 + z * dk);
      D.spr('bg', cx, 135);
      for (let k = 0; k < 6; k++) { const z = ((k / 6 - S.now * .3) % 1 + 1) % 1, s = Math.round(Z * 1.12 * sc(z * 1.4)), a = (1 - z) * .45; D.line(cx - s / 2, cy - s / 2, cx + s / 2, cy - s / 2, '#3fa58f', a, 1, 2); D.line(cx - s / 2, cy + s / 2, cx + s / 2, cy + s / 2, '#3fa58f', a, 1, 2); D.line(cx - s / 2, cy - s / 2, cx - s / 2, cy + s / 2, '#3fa58f', a, 1, 2); D.line(cx + s / 2, cy - s / 2, cx + s / 2, cy + s / 2, '#3fa58f', a, 1, 2); }
      for (let i = 0; i < 9; i++) D.spr(i === S.pos ? 'padOn' : 'pad', cx + ((i % 3) - 1) * c, cy + (Math.floor(i / 3) - 1) * c);
      S.vis((n, p) => { const s = sc(Math.max(0, p)), cs = c * s * .8, a = S.hda(p) * Math.min(1, (1.1 - p) * 3);
        D.spr('block', cx + ((n.lane % 3) - 1) * c * s, cy + (Math.floor(n.lane / 3) - 1) * c * s, Math.max(0, Math.min(13, Math.round((cs - 6) / 3))), a); });
      // le curseur : quatre coins en menthe, qui respirent
      const x = cx - Z / 2 + (S.pos % 3) * c, y = cy - Z / 2 + Math.floor(S.pos / 3) * c, b = Math.round(Math.sin(S.t * 6)), L = 10;
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x + 1 - b + u * (c - 2 + b * 2), Y = y + 1 - b + v * (c - 2 + b * 2); D.rect(u ? X - L : X, v ? Y - 2 : Y, L, 2, '#8fdcc6'); D.rect(u ? X - 2 : X, v ? Y - L : Y, 2, L, '#8fdcc6'); }
    },
  },

  // --- Valse : un chemin de dalles dans le ciel de nuit, le soleil et la lune ---
  valse: {
    make() {
      const r = rng(31), A = {};
      A.bg = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#07071a', '#0e0c26', '#1a1438', '#2a1d48']); stars(g, W, H, 200, r, ['#2a2850', '#5a5490', '#d6d0f0'], .8);
        for (let k = 0; k < 7; k++) { const y = 150 + k * 16 + (r() * 8 | 0), x0 = r() * W; for (let x = 0; x < 240; x++) { const h = Math.round(Math.sin(x / 240 * Math.PI) * (5 + k)); F(g, (x0 + x) % W, y - h, 1, h * 2, k % 2 ? '#1e1a3a' : '#241e44'); if (x % 3 === 0) F(g, (x0 + x) % W, y - h, 1, 1, '#3a3260'); } }  // des nuages tramés
        for (let x = 0; x < W; x++) { const h = 14 + Math.round(Math.sin(x * .02) * 8 + Math.sin(x * .07) * 3); F(g, x, H - h, 1, h, '#0a0918'); } })];  // les collines
      const tile = (top, mid, low, rim) => outline(make(18, 18, g => { F(g, 0, 0, 18, 18, mid); F(g, 0, 0, 18, 2, top); F(g, 0, 0, 2, 18, top); F(g, 0, 16, 18, 2, low); F(g, 16, 0, 2, 18, low); F(g, 5, 6, 4, 1, low); F(g, 8, 7, 1, 3, low); if (rim) { F(g, 2, 2, 14, 1, rim); F(g, 2, 15, 14, 1, rim); F(g, 2, 2, 1, 14, rim); F(g, 15, 2, 1, 14, rim); } }), '#05050c');
      A.tile = [tile('#6a5aa0', '#4a3c78', '#2a2048')]; A.tileNext = [tile('#d4f7ec', '#3fa58f', '#1f6b5c', '#8fdcc6')]; A.tilePast = [tile('#3a3060', '#2a2248', '#1a1430')];
      A.sun = frames(4, i => make(25, 25, g => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + i * TAU / 32; for (let d = 8; d < 12; d++) F(g, 12 + Math.cos(a) * d, 12 + Math.sin(a) * d, 1, 1, d < 10 ? '#ffd0a0' : '#e0904a'); } g.drawImage(sphere(7, PAL.sun), 4, 4); }));
      A.moon = [outline(make(17, 17, g => { g.drawImage(sphere(7, PAL.lilac, false), 0, 0); pdisc(g, 11, 6, 5, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; pdisc(g, 12, 5, 5, '#000'); g.globalCompositeOperation = 'source-over'; }), '#1a1430')];
      return A;
    },
    draw(D, S) {
      const d = 24, cx = D.LW / 2, cy = 135, P = S.path, i = S.cur, sx = p => cx + (p[0] - S.cam[0]) * d, sy = p => cy + (p[1] - S.cam[1]) * d;
      D.spr('bg', cx, 135);
      const lo = Math.max(0, i - 6), hi = Math.min(P.length - 1, i + S.set.tiles);
      for (let k = lo; k < hi; k++) D.line(sx(P[k]), sy(P[k]), sx(P[k + 1]), sy(P[k + 1]), '#3a3060', 1, 3);
      for (let k = hi; k >= lo; k--) D.spr(k < i ? 'tilePast' : k === i + 1 ? 'tileNext' : 'tile', sx(P[k]), sy(P[k]), 0, S.hd && k > i + 1 ? .15 : 1);
      const piv = P[i], ox = piv[0] + Math.cos(S.ang), oy = piv[1] + Math.sin(S.ang), sun = i % 2 === 0;
      D.line(sx(piv), sy(piv), cx + (ox - S.cam[0]) * d, cy + (oy - S.cam[1]) * d, '#ffffff', .35, 1, 2);
      D.spr(sun ? 'sun' : 'moon', sx(piv), sy(piv), Math.floor(S.t * 8)); D.spr(sun ? 'moon' : 'sun', cx + (ox - S.cam[0]) * d, cy + (oy - S.cam[1]) * d, Math.floor(S.t * 8));
    },
  },

  // --- Cavale : la course au coucher du soleil, en l'air et au sol ---
  cavale: {
    make() {
      const r = rng(41), A = {};
      A.sky = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, 200, ['#140c22', '#2a1434', '#4a1c42', '#7a2c4e', '#b04a58', '#d8705e']);
        for (let y = -34; y <= 34; y++) { const hw = Math.floor(Math.sqrt(34 * 34 - y * y)); if (y > 0 && y % 4 < 2 && y > 8) continue; F(g, 400 - hw, 168 + y, hw * 2, 1, y < -12 ? '#ffd8b0' : y < 8 ? '#f8a878' : '#e8805e'); }  // le soleil rayé
        F(g, 0, 200, W, 70, '#1a0e20'); stars(g, W, 80, 50, r, ['#3a2448', '#6a4a7a', '#d8b8e0']); })];
      A.far = [make(640, 80, (g, W, H) => { for (let x = 0; x < W; x++) { const h = 34 + Math.round(Math.sin(x * .013) * 14 + Math.sin(x * .041) * 6 + Math.abs(Math.sin(x * .007)) * 18); F(g, x, H - h, 1, h, '#4a1e44'); F(g, x, H - h, 1, 1, '#7a3a5a'); if ((x + h) % 5 === 0) F(g, x, H - h + 3, 1, 1, '#5e2a50'); } })];
      A.mid = [make(640, 70, (g, W, H) => { for (let x = 0; x < W; x++) { const h = 22 + Math.round(Math.sin(x * .02 + 1) * 8 + Math.sin(x * .06) * 3); F(g, x, H - h, 1, h, '#2e1432'); }
        for (let i = 0; i < 26; i++) { const x = r() * W | 0, h = 12 + (r() * 14 | 0), y = H - 26 - Math.round(Math.sin(x * .02 + 1) * 8); F(g, x, y - h, 2, h, '#1e0c24'); pdisc(g, x + 1, y - h, 5 + (r() * 3 | 0), '#22102a'); pdisc(g, x - 1, y - h - 2, 3, '#3a1a3e'); } })];
      A.ground = [make(640, 70, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#3a2a3a', '#24182a', '#1a1020']); F(g, 0, 0, W, 2, '#6a5a6a'); F(g, 0, 2, W, 1, '#4a3a4a');
        for (let i = 0; i < 140; i++) { const x = r() * W | 0, y = 6 + r() * 60 | 0; F(g, x, y, 2 + (r() * 3 | 0), 1, ['#4a3a4a', '#2e2030', '#5a4252'][i % 3]); }
        for (let x = 0; x < W; x += 3 + (r() * 4 | 0)) { const h = 1 + (r() * 3 | 0); F(g, x, -h + 1, 1, h, '#5a6a50'); } })];  // les touffes d'herbe au bord du chemin
      const runner = (leg, arm, jump) => outline(make(14, 22, g => { const sk = '#f0d0c0', hair = '#3a1e3a', top = '#8fdcc6', pants = '#3a3060';
        F(g, 4, 0, 6, 6, sk); F(g, 3, 0, 7, 3, hair); F(g, 2, 2, 3, 4, hair); F(g, 8, 3, 1, 1, '#1a1020');  // la tête
        F(g, 4, 6, 6, 7, top); F(g, 4, 6, 6, 1, '#d4f7ec');  // le corps
        F(g, 4 + arm, 7, 2, 5, sk); F(g, 8 - arm, 7, 2, 4, '#3fa58f');  // les bras
        if (jump) { F(g, 3, 13, 4, 4, pants); F(g, 8, 13, 4, 3, pants); F(g, 2, 16, 3, 2, '#1a1020'); F(g, 10, 15, 3, 2, '#1a1020'); }
        else { F(g, 5 + leg, 13, 2, 7, pants); F(g, 8 - leg, 13, 2, 7, pants); F(g, 4 + leg, 20, 4, 2, '#1a1020'); F(g, 7 - leg, 20, 4, 2, '#1a1020'); } }), '#0c0612');
      A.run = [runner(-2, 1), runner(0, 0), runner(2, -1), runner(0, 0)]; A.jump = [runner(0, 1, true)];
      A.bat = frames(2, i => outline(make(20, 11, g => { const c = '#2a1438', l = '#4a2a5a'; pdisc(g, 10, 5, 3, c); F(g, 8, 1, 1, 2, c); F(g, 11, 1, 1, 2, c);
        if (i) { for (let k = 0; k < 7; k++) { F(g, 2 + k, 3 + (k % 3 === 0 ? 0 : 1), 1, 3, k % 2 ? l : c); F(g, 17 - k, 3 + (k % 3 === 0 ? 0 : 1), 1, 3, k % 2 ? l : c); } }
        else { for (let k = 0; k < 7; k++) { F(g, 2 + k, 7 - k / 2, 1, 2, c); F(g, 17 - k, 7 - k / 2, 1, 2, c); } }
        F(g, 9, 4, 1, 1, '#f29a7a'); F(g, 11, 4, 1, 1, '#f29a7a'); }), '#0a0410'));
      A.slime = frames(2, i => outline(make(16, 12, g => { const h = i ? 9 : 11, w = i ? 16 : 14, x0 = (16 - w) / 2; for (let y = 0; y < h; y++) { const k = y / h, ww = Math.round(w * Math.sqrt(Math.min(1, k * 1.6))); F(g, 8 - ww / 2, 12 - h + y, ww, 1, y < 3 ? '#d4f7ec' : y < 6 ? '#8fdcc6' : '#3fa58f'); } void x0;
        F(g, 5, 12 - h + 4, 1, 2, '#0e2a24'); F(g, 10, 12 - h + 4, 1, 2, '#0e2a24'); F(g, 4, 12 - h + 2, 2, 1, '#ffffff'); }), '#0a1a16'));
      A.coin = frames(4, i => outline(make(7, 7, g => { const w = [7, 5, 2, 5][i]; F(g, 3.5 - w / 2, 0, w, 7, '#f29a7a'); F(g, 3.5 - w / 2, 0, Math.max(1, w - 2), 1, '#ffe0d2'); }), '#3a1410'));
      return A;
    },
    draw(D, S) {
      const hx = 112, ys = [128, 186], gy = 200, run = S.set.run ? S.now : 0;
      D.spr('sky', D.LW / 2, 135); D.layerH('far', run * 6, 128); D.layerH('mid', run * 18, 136); D.layerH('ground', run * 80, gy);
      if (S.set.guide) for (const y of ys) D.line(hx + 12, y, D.LW, y, '#ffffff', .12, 1, 4);
      for (const [l, y] of ys.entries()) { const on = S.down[l]; D.ring(hx, y, 11, on ? '#ffffff' : '#f2c8d8', on ? 1 : .6, 2); D.ring(hx, y, 13, '#000000', .25, 1); }
      const far = D.LW - hx;
      S.vis((n, p, i) => { const y = ys[n.lane], x = hx + Math.max(0, p) * far, a = S.hda(p);
        if (n.hold) { const xe = hx + Math.max(0, (n.end - S.now) / S.A) * far; for (let X = Math.max(hx, x) + 8; X < xe; X += 10) D.spr('coin', X, y, Math.floor(S.t * 8 + X / 10), a); }
        if (n.done) return; D.spr(n.lane ? 'slime' : 'bat', x, y + (n.lane ? -4 : 0), Math.floor(S.t * (n.lane ? 4 : 10) + i), a); });
      const air = S.t - S.airAt < .22; D.spr(air ? 'jump' : 'run', hx - 34, air ? ys[0] + 6 : gy - 11, Math.floor(S.t * 12));
    },
  },

  // --- Orbites : une étoile, trois orbites, une planète qui saute ---
  orbites: {
    make() {
      const r = rng(53), A = {};
      A.bg = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#04070c', '#071019', '#0b1824', '#071019']); nebula(g, W, H, ['#0e2a2e', '#14403e', '#1e5a52'], 5, 1.1); stars(g, W, H, 240, r, ['#203040', '#4a6a80', '#d4f7ec']); })];
      A.sun = frames(4, i => make(52, 52, g => { const o = 26; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + i * TAU / 96, L = 4 + ((k * 7 + i) % 5); for (let d = 16; d < 16 + L; d++) F(g, o + Math.cos(a) * d, o + Math.sin(a) * d, 1, 1, d < 18 ? '#ffd0a0' : '#a8562a'); } g.drawImage(sphere(14, PAL.sun), o - 15, o - 15); }));
      A.planet = [sphere(6, PAL.mint)]; A.starUp = [outline(sphere(4, PAL.mint), '#04070c')]; A.starDn = [outline(sphere(4, PAL.lilac), '#04070c')];
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, cy = 138, Rs = [44, 74, 104], turn = S.set.turn * 4 * S.beat, th = t => -Math.PI / 2 + t / turn * TAU;
      D.spr('bg', cx, 135); for (const R of Rs) D.ring(cx, cy, R, '#2e4a5a', 1, 1, 2);
      D.spr('sun', cx, cy, Math.floor(S.t * 6));
      S.vis((n, p) => { if (n.done) return; const R = Rs[n.to], a = th(n.t), x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, al = S.hda(p);
        if (S.set.arrow) { const d = n.lane ? 1 : -1; D.line(cx + Math.cos(a) * (R - d * 24), cy + Math.sin(a) * (R - d * 24), x - Math.cos(a) * d * 8, y - Math.sin(a) * d * 8, '#ffffff', .45 * al, 1, 2); }
        D.spr(n.lane ? 'starUp' : 'starDn', x, y, 0, al); D.ring(x, y, 6 + Math.max(0, p) * 22, '#ffffff', al * .85, 1); });
      const a = th(S.now), R = Rs[S.orbit];
      if (S.set.trail) for (let k = 1; k <= 14; k++) D.rect(cx + Math.cos(a - k * .035) * R, cy + Math.sin(a - k * .035) * R, 1 + (k < 6), 1 + (k < 6), k < 5 ? '#8fdcc6' : '#3fa58f', 1 - k / 15);
      D.spr('planet', cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    },
  },

  // --- Forge : la forge le soir, l'enclume au milieu ---
  forge: {
    make() {
      const r = rng(61), A = {};
      A.bg = [make(640, 270, (g, W, H) => {
        vgrad(g, 0, 0, W, 216, ['#140c10', '#1e1216', '#2a1a1a']);
        for (let y = 0; y < 216; y += 9) for (let x = (y / 9) % 2 ? -8 : 0; x < W; x += 17) { const k = r(); F(g, x + 1, y + 1, 15, 7, k < .3 ? '#2e1e1e' : k < .7 ? '#261818' : '#341f1c'); F(g, x + 1, y + 1, 15, 1, '#3e2824'); }  // les pierres du mur
        for (let y = 0; y < 216; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 150, y - 180) / 260; if (B4[y & 3][x & 3] / 16 > d * 1.4 - .2 && d < .9 && (x + y) % 2) F(g, x, y, 1, 1, d < .35 ? '#5a2a1c' : '#3e1e18'); }  // la lueur du four
        vgrad(g, 0, 216, W, 54, ['#2a1c1a', '#1a1010', '#120a0a']); for (let x = 0; x < W; x += 24) F(g, x, 216, 1, 54, '#140c0a'); F(g, 0, 216, W, 1, '#4a3028');
        // le four à gauche : une arche de pierre, sa cheminée
        F(g, 100, 110, 110, 106, '#3a2a28'); for (let y = 110; y < 216; y += 8) for (let x = 100 + ((y / 8) % 2) * 6; x < 208; x += 12) F(g, x, y, 11, 7, '#4a3632'); F(g, 120, 40, 70, 70, '#2e2220'); F(g, 120, 40, 70, 2, '#4a3632');
        for (let y = 0; y < 50; y++) { const hw = Math.floor(Math.sqrt(Math.max(0, 900 - (y - 30) * (y - 30)))); if (y > 30) F(g, 155 - 30, 150 + y - 30, 60, 1, '#0a0606'); else F(g, 155 - hw, 150 + y - 30, hw * 2, 1, '#0a0606'); }
        // les outils accrochés, un tonneau, un tas de charbon
        for (const [x, l] of [[430, 40], [450, 52], [470, 36], [492, 46]]) { F(g, x, 60, 2, l, '#3a3a44'); F(g, x - 3, 60 + l, 8, 6, '#4a4a58'); F(g, x - 3, 60 + l, 8, 1, '#7a7a90'); }
        F(g, 424, 56, 80, 3, '#4a2e22'); F(g, 530, 166, 34, 50, '#3a2418'); for (const y of [172, 188, 204]) F(g, 530, y, 34, 2, '#6a6a7a'); F(g, 530, 166, 34, 2, '#5a3a28');
        for (let i = 0; i < 120; i++) { const x = 580 + r() * 60, y = 216 - Math.abs(r() - .5) * 30 * (1 - Math.abs(x - 610) / 30); F(g, x, y, 2, 2, r() < .2 ? '#3a3040' : '#14121a'); }
      })];
      A.fire = frames(3, i => make(52, 26, g => { const r2 = rng(80 + i); for (let k = 0; k < 90; k++) { const x = r2() * 52, h = (1 - Math.abs(x - 26) / 28) * (14 + r2() * 12); for (let y = 0; y < h; y++) F(g, x, 26 - y, 1, 1, y < h * .4 ? '#ffe0a0' : y < h * .75 ? '#f29a4a' : '#a8402a'); } }));
      A.anvil = [outline(make(74, 36, g => { const s = PAL.steel;
        F(g, 8, 0, 58, 8, s[2]); F(g, 8, 0, 58, 2, s[4]); F(g, 8, 7, 58, 1, s[1]); for (let k = 0; k < 10; k++) F(g, k, 1 + k * .4, 1, 6 - k * .5, k < 5 ? s[2] : s[3]);  // la table et la bigorne
        F(g, 24, 8, 26, 14, s[1]); F(g, 26, 8, 4, 14, s[2]); F(g, 14, 22, 46, 8, s[1]); F(g, 14, 22, 46, 1, s[2]); F(g, 10, 30, 54, 6, '#3a2418'); F(g, 10, 30, 54, 1, '#5a3a28'); }), '#08060a')];
      const ingot = (c) => outline(make(18, 8, g => { F(g, 0, 0, 18, 8, c[1]); F(g, 0, 0, 18, 2, c[3]); F(g, 0, 6, 18, 2, c[0]); F(g, 2, 2, 14, 3, c[2]); F(g, 3, 2, 3, 1, c[4]); }), '#14080a');
      A.ingot = [ingot(PAL.coral), ingot(PAL.lilac), ingot(PAL.mint)];
      A.hammer = frames(2, i => outline(make(26, 26, g => { g.translate(13, 20); g.rotate(i ? .2 : -.9); F(g, -2, -18, 3, 20, '#6a4a32'); F(g, -1, -18, 1, 20, '#8a6a4a'); F(g, -7, -22, 14, 7, PAL.steel[2]); F(g, -7, -22, 14, 2, PAL.steel[4]); }), '#08060a'));
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, ay = 196, hy = 182, far = 170;
      D.spr('bg', cx, 135); D.spr('fire', cx - 165, 148, Math.floor(S.t * 9));
      D.spr('anvil', cx, ay + 6);
      // l'arme qui se forge sur l'enclume : la lame grandit avec les frappes réussies
      const bl = Math.round(Math.min(1, S.forged / Math.max(1, S.total)) * 56); D.rect(cx - 30, ay - 15, 8 + bl, 3, '#a8a8c0'); D.rect(cx - 30, ay - 15, 8 + bl, 1, '#e8e8f4'); D.rect(cx - 34, ay - 16, 4, 5, '#6a3420');
      S.vis((n, p) => { const d = Math.max(0, p) * far, a = S.hda(p), x = n.lane === 0 ? cx : cx + (n.lane === 1 ? -1 : 1) * (22 + d), y = n.lane === 0 ? hy - d : hy;
        if (n.hold) { const de = Math.max(0, (n.end - S.now) / S.A) * far; D.rect(cx - 2, hy - de, 4, Math.max(0, de - d), '#e8805e', .9 * a); D.rect(cx - 1, hy - de, 1, Math.max(0, de - d), '#ffe0d2', a); }
        if (!n.done) D.spr('ingot', x, y, n.lane, a); });
      D.ring(cx, hy, 10, '#ffffff', .4, 1, 2);
      D.spr('hammer', cx + 18, hy - 16, S.t - S.lastAt < .12 ? 1 : 0);
      if (S.set.sparks) for (const s of S.sparks) { const k = (S.t - s.at) / .45; if (k < 1) D.rect(cx + s.vx * k * 50, hy + (s.vy * k + k * k * 1.3) * 40, 1 + (k < .4), 1, k < .3 ? '#ffe0a0' : '#f29a4a', 1 - k); }
    },
  },

  // --- Prisme : une grotte de cristaux, quatre socles ---
  prisme: {
    make() {
      const r = rng(71), A = {};
      const shard = (g, x, y, h, w, lean, cols) => { for (let k = 0; k < h; k++) { const ww = Math.max(1, Math.round(w * (1 - k / h))), xx = x + lean * k / h; F(g, xx - ww / 2, y - k, ww, 1, cols[1]); F(g, xx - ww / 2, y - k, Math.max(1, ww / 2), 1, cols[2]); F(g, xx - ww / 2, y - k, 1, 1, cols[3]); } };
      A.bg = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#07050d', '#0d0a18', '#120d20', '#0a0812']);
        for (let x = 0; x < W; x++) { const t = 18 + Math.round(Math.sin(x * .03) * 8 + Math.sin(x * .11) * 4), b = 22 + Math.round(Math.sin(x * .025 + 2) * 9 + Math.sin(x * .09) * 3); F(g, x, 0, 1, t, '#16102a'); F(g, x, t - 1, 1, 1, '#2a2048'); F(g, x, H - b, 1, b, '#16102a'); F(g, x, H - b, 1, 1, '#2a2048'); }
        for (let i = 0; i < 26; i++) { const x = r() * W | 0, h = 6 + (r() * 16 | 0); for (let k = 0; k < h; k++) F(g, x - Math.round((1 - k / h) * 2), 20 + k, Math.max(1, Math.round((1 - k / h) * 4)), 1, k > h - 3 ? '#3a3060' : '#1e1636'); }  // les stalactites
        const cx = W / 2, cy = 136; for (let y = -100; y <= 100; y++) for (let x = -100; x <= 100; x++) { const d = Math.hypot(x, y * 1.05); if (d > 100) continue; const e = B4[(y + 400) & 3][(x + 400) & 3] / 16; F(g, cx + x, cy + y, 1, 1, d > 97 ? '#2a2048' : d > 92 ? (e > .5 ? '#1a1430' : '#221a3c') : d < 30 ? '#130f22' : (d / 100 > e * .4 + .55 ? '#100c1c' : '#140f24')); }
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let k = 24; k < 68; k++) { const x = cx + dx * k, y = cy + dy * k; F(g, x - (dy ? 2 : 0), y - (dx ? 2 : 0), dy ? 5 : 1, dx ? 5 : 1, '#08060e'); if (k % 6 === 0) F(g, x, y, 1, 1, '#4a3a80'); }
        for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; F(g, cx + Math.cos(a) * 88, cy + Math.sin(a) * 88, 2, 2, k % 2 ? '#3a3060' : '#6a5aa6'); }
        const L = [PAL.lilac, PAL.mint, PAL.rose]; for (let i = 0; i < 34; i++) { const left = i % 2, x = left ? 20 + r() * 150 : 470 + r() * 150, y = H - 18 - (r() * 10 | 0), c = L[i % 3]; for (let k = 0; k < 3; k++) shard(g, x + k * 5 - 5, y, 10 + (r() * 24 | 0), 5 + (r() * 3 | 0), (r() - .5) * 10, c); } })];
      A.crystal = frames(4, i => outline(make(28, 44, g => { const c = PAL.lilac; for (let y = 0; y < 44; y++) { const hw = Math.round(14 * (y < 16 ? y / 16 : 1 - (y - 16) / 28)); F(g, 14 - hw, y, hw, 1, y < 16 ? c[3] : c[2]); F(g, 14, y, hw, 1, y < 16 ? c[2] : c[1]); }
        F(g, 13, 2, 1, 38, c[4]); const sy = 6 + i * 9; F(g, 8, sy, 1, 3, '#ffffff'); F(g, 7, sy + 1, 3, 1, '#ffffff'); }), '#0a0612'));
      const LC = [PAL.lilac, PAL.mint, PAL.sky, PAL.rose];
      A.socket = LC.map(c => outline(make(28, 28, g => { pdisc(g, 14, 14, 13, '#2a2436'); pdisc(g, 14, 14, 12, '#3e3650'); pdisc(g, 13, 13, 10, '#4e4664'); pdisc(g, 14, 14, 8, '#14101e'); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; F(g, 14 + Math.cos(a) * 10, 14 + Math.sin(a) * 10, 2, 2, c[3]); } }), '#06040a'));
      A.gem = LC.map(c => outline(make(11, 13, g => { for (let y = 0; y < 13; y++) { const hw = Math.round(5.5 * (y < 4 ? (y + 1) / 4 : 1 - (y - 4) / 9)); F(g, 5.5 - hw, y, hw, 1, y < 4 ? c[4] : c[3]); F(g, 5.5, y, hw, 1, y < 4 ? c[3] : c[2]); } F(g, 3, 3, 1, 1, '#ffffff'); }), c[0]));
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, cy = 136, d = 80, dirs = [[-1, 0], [0, 1], [0, -1], [1, 0]], col = ['#b9a2f5', '#8fdcc6', '#7fc6f2', '#f29ac8'];
      D.spr('bg', cx, 135); D.spr('crystal', cx, cy, S.set.spin ? Math.floor(S.t * 3) : 0);
      for (let l = 0; l < 4; l++) { const [dx, dy] = dirs[l], x = cx + dx * d, y = cy + dy * d; D.spr('socket', x, y, l);
        if (S.down[l]) D.ring(x, y, 12, col[l], 1, 2); if (S.notes.slice(S.i0, S.i0 + 12).some(n => n.lane === l && !n.done && Math.abs(n.t - S.now) < .08)) D.ring(x, y, 14, '#ffffff', 1, 1); }
      S.vis((n, p) => { const [dx, dy] = dirs[n.lane], k = 1 - Math.max(0, p), a = S.hda(p);
        if (n.hold) { const ke = 1 - Math.max(0, Math.min(1, (n.end - S.now) / S.A)); D.line(cx + dx * d * Math.min(1, k), cy + dy * d * Math.min(1, k), cx + dx * d * ke, cy + dy * d * ke, col[n.lane], .7, 3); }
        if (n.done) return; const x = cx + dx * d * k, y = cy + dy * d * k;
        if (S.set.trail) for (let j = 1; j <= 3; j++) D.rect(x - dx * j * 4, y - dy * j * 4, 1, 1, col[n.lane], a * (.7 - j * .2));
        D.spr('gem', x, y, n.lane, a); });
    },
  },

  // --- Ricochet : une cour de pierre vue du ciel, quatre braseros, des gongs ---
  ricochet: {
    make() {
      const r = rng(83), A = {};
      A.bg = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#0c0a0c', '#121014', '#0c0a0c']);
        const cx = W / 2, cy = 137, w2 = 150, h2 = 110;
        for (let y = cy - h2; y < cy + h2; y += 11) for (let x = cx - w2 + ((y / 11) % 2) * 9 - 9; x < cx + w2; x += 18 + (r() * 6 | 0)) { const c = ['#2a2426', '#302a2c', '#26201f', '#2e2626'][r() * 4 | 0]; const x0 = Math.max(cx - w2, x), x1 = Math.min(cx + w2, x + 17); if (x1 > x0) { F(g, x0, y + 1, x1 - x0, 10, c); F(g, x0, y + 1, x1 - x0, 1, '#3a3234'); } if (r() < .15) F(g, x0 + 3, y + 8, 2, 1, '#2a3a26'); }  // les dalles, un peu de mousse
        for (const [x, y, w, h] of [[cx - w2 - 10, cy - h2 - 10, w2 * 2 + 20, 10], [cx - w2 - 10, cy + h2, w2 * 2 + 20, 10], [cx - w2 - 10, cy - h2, 10, h2 * 2], [cx + w2, cy - h2, 10, h2 * 2]]) { F(g, x, y, w, h, '#3e3438'); for (let k = 0; k < Math.max(w, h); k += 8) F(g, x + (w > h ? k : 0), y + (w > h ? 0 : k), w > h ? 1 : w, w > h ? h : 1, '#2a2226'); F(g, x, y, w, 1, '#5a4c50'); } })];
      A.brazier = frames(3, i => make(22, 30, g => { const r2 = rng(90 + i); for (let k = 0; k < 40; k++) { const x = 4 + r2() * 14, h = (1 - Math.abs(x - 11) / 8) * (8 + r2() * 10); for (let y = 0; y < h; y++) F(g, x, 16 - y, 1, 1, y < h * .4 ? '#ffe0a0' : y < h * .75 ? '#f29a4a' : '#a8402a'); }
        F(g, 3, 16, 16, 5, '#4a3a3e'); F(g, 3, 16, 16, 1, '#7a6a6e'); F(g, 6, 21, 2, 8, '#3a2e30'); F(g, 14, 21, 2, 8, '#3a2e30'); }));
      A.gong = [outline(sphere(7, PAL.copper), '#140808')]; A.gongDim = [outline(sphere(5, ['#2a1810', '#3a2418', '#4a3020', '#5a3e2a', '#6a4a34']), '#140808')];
      A.spark = [make(7, 7, g => { F(g, 3, 0, 1, 7, '#ffe0c0'); F(g, 0, 3, 7, 1, '#ffe0c0'); F(g, 2, 2, 3, 3, '#ffffff'); })];
      return A;
    },
    draw(D, S) {
      const cx = D.LW / 2, cy = 137, w2 = 150, h2 = 110, P = S.pts, c0 = S.cur + 1, at = k => [cx + P[k][0] * (w2 - 2), cy + P[k][1] * (h2 - 2)];
      D.spr('bg', cx, 135);
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) D.spr('brazier', cx + x * (w2 + 5), cy + y * (h2 + 5) - 8, Math.floor(S.t * 9 + x + y * 2));
      const [sx, sy] = [cx + S.spark[0] * (w2 - 2), cy + S.spark[1] * (h2 - 2)], ahead = S.set.ahead;
      if (S.set.path) { let p0 = [sx, sy]; for (let k = c0; k < Math.min(P.length, c0 + ahead); k++) { const p1 = at(k); D.line(p0[0], p0[1], p1[0], p1[1], '#ffffff', .35, 1, 3); p0 = p1; } }
      for (let k = Math.min(P.length, c0 + ahead) - 1; k >= c0; k--) { const [x, y] = at(k); if (k === c0) { const p = (S.notes[k].t - S.now) / S.A; D.spr('gong', x, y); D.ring(x, y, 9 + Math.max(0, p) * 24, '#ffffff', .9, 1); } else D.spr('gongDim', x, y); }
      // l'étincelle et sa traînée (le chemin qu'elle vient de faire)
      const prev = c0 > 0 ? at(c0 - 1) : [cx, cy]; for (let j = 1; j <= 6; j++) { const k = j / 7; D.rect(sx + (prev[0] - sx) * k * .25, sy + (prev[1] - sy) * k * .25, 1, 1, j < 3 ? '#ffe0c0' : '#f29a4a', 1 - k); }
      D.spr('spark', sx, sy);
    },
  },

  // --- Sillage : le vol de nuit au-dessus de la ville ---
  sillage: {
    make() {
      const r = rng(97), A = {};
      A.sky = [make(640, 270, (g, W, H) => { vgrad(g, 0, 0, W, H, ['#05040c', '#0a0818', '#14102a', '#221838']); stars(g, W, H, 180, r, ['#221e3a', '#4a4470', '#d6d0f0'], .7); pdisc(g, 500, 50, 14, '#3a3460'); pdisc(g, 498, 48, 13, '#cfc4f4'); pdisc(g, 494, 45, 4, '#e8e2ff'); pdisc(g, 504, 54, 2, '#9a92c0'); })];
      const city = (h0, h1, base, lit, seed) => make(640, 150, (g, W, H) => { const r2 = rng(seed); let x = 0; while (x < W) { const w = 14 + (r2() * 26 | 0), h = h0 + (r2() * (h1 - h0) | 0); F(g, x, H - h, w, h, base); F(g, x, H - h, w, 1, mix(base, '#ffffff', .12));
        if (r2() < .3) F(g, x + (w >> 1), H - h - 6, 1, 6, base);  // une antenne
        for (let y = H - h + 4; y < H - 3; y += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (r2() < lit) F(g, xx, y, 2, 2, ['#8fdcc6', '#cfc4f4', '#f2c8a0'][r2() * 3 | 0]); x += w + (r2() * 3 | 0); } });
      A.far = [city(40, 100, '#110d22', .06, 3)]; A.mid = [city(30, 80, '#0c0918', .12, 4)]; A.near = [city(14, 40, '#07060f', .05, 5)];
      A.ship = frames(2, i => outline(make(26, 12, g => { const c = PAL.lilac; for (let x = 0; x < 20; x++) { const hh = Math.round(5 * (1 - x / 20)); F(g, 4 + x, 6 - hh, 1, hh * 2, x < 6 ? c[1] : c[2]); F(g, 4 + x, 6 - hh, 1, 1, c[4]); }
        F(g, 13, 4, 5, 2, '#8fdcc6'); F(g, 14, 4, 2, 1, '#d4f7ec'); F(g, 6, 1, 6, 2, c[1]); F(g, 6, 9, 6, 2, c[1]); F(g, 0, 5, 4 + i * 2, 2, '#8fdcc6'); F(g, 2, 5, 2, 2, '#d4f7ec'); }), '#05040c'));
      A.star = frames(2, i => make(11, 11, g => { const s = i ? 4 : 5; F(g, 5, 5 - s, 1, s * 2 + 1, '#ffffff'); F(g, 5 - s, 5, s * 2 + 1, 1, '#ffffff'); F(g, 4, 4, 3, 3, '#ffffff'); F(g, 3, 3, 5, 5, 'rgba(207,196,244,.6)'); F(g, 4, 4, 3, 3, '#ffffff'); }));
      return A;
    },
    draw(D, S) {
      const hx = 80, ys = [214, 172, 130, 88], far = D.LW - hx, run = S.now;
      D.spr('sky', D.LW / 2, 135); if (S.set.city) { D.layerH('far', run * 10, 120); D.layerH('mid', run * 25, 150); D.layerH('near', run * 60, 170); }
      for (const y of ys) D.line(0, y, D.LW, y, '#8fdcc6', .12, 1, 6);
      S.vis((n, p) => { const x = hx + Math.max(0, p) * far, a = S.hda(p);
        if (n.lane === 4) { if (n.done) return; for (const y of [ys[3] - 22, ys[0] + 14]) { D.rect(x - 3, y - 4, 7, 8, '#4a2a48', a); D.rect(x - 2, y - 3, 5, 6, '#f29ac8', a); }
          for (let y = ys[3] - 18; y < ys[0] + 10; y++) if ((y * 7 + Math.floor(S.t * 30)) % 5) D.rect(x + Math.round(Math.sin(y * .7 + S.t * 40) * 1.5), y, 1, 1, '#ffe2f1', a * .9); return; }
        const y = ys[n.lane];
        if (n.hold) { const xe = hx + Math.max(0, (n.end - S.now) / S.A) * far, x0 = Math.max(hx, x); D.rect(x0, y - 2, xe - x0, 5, '#1f6b5c', .9 * a); D.rect(x0, y - 1, xe - x0, 1, '#8fdcc6', a); D.rect(x0, y + 1, xe - x0, 1, '#3fa58f', a); }
        if (!n.done) D.spr('star', x, y, Math.floor(S.t * 6), a); });
      const y = 214 - S.posF * 42; for (let k = 1; k <= 8; k++) D.rect(hx - 14 - k * 4, y + Math.sin(S.t * 10 + k) * .8, 3, 1, k < 4 ? '#8fdcc6' : '#3fa58f', 1 - k / 9);
      D.spr('ship', hx, y, Math.floor(S.t * 14));
    },
  },
};

// toutes les images d'un mode, faites une fois
const CACHE = {};
export const vArt = gm => (CACHE[gm] ??= VART[gm].make());
