// Les images de Kaleido, en pixel art : un kaléidoscope (une grotte de cristal en miroir sur 12 secteurs), le cristal du milieu, les quatre socles en flèche, les éclats (une couleur par direction), un faisceau tenu.
// Les flèches sont dessinées dans leur direction (gauche, bas, haut, droite) : jamais tournées à l'écran, donc toujours nettes.
import { make, F, outline, mix, TAU } from './art-outils.js';
import * as IM from './img-prisme.js';
import { lire, effets } from './images.js';

const PAL = [['#5a1640', '#a8306e', '#ff5ab4', '#ffb0dc'], ['#0e3a5a', '#1e7aa8', '#5ae8ff', '#c8f8ff'], ['#124a26', '#2a9a4a', '#7aff9a', '#d0ffd8'], ['#5a3a08', '#b07a1a', '#ffd25a', '#fff0b8']];  // gauche, bas, haut, droite
const ANG = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
const INK = '#0c0618';
// des bords nets : chaque pixel est plein ou vide
const crisp = (c) => { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0; g.putImageData(im, 0, 0); return c; };
// une image tournée d'un quart de tour exact (pixel pour pixel)
const turn = (src, a) => make(src.width, src.height, g => { g.translate(src.width / 2, src.height / 2); g.rotate(a); g.drawImage(src, -src.width / 2, -src.height / 2); });
// une flèche-gemme pointée vers la droite : la moitié du haut claire, celle du bas sombre, un reflet, un cerne
function arrow(S, pal, hollow) {
  const c = make(S, S, g => { const s = S / 2 - 1, P = [[s, 0], [s * .05, -s * .8], [s * .05, -s * .34], [-s * .9, -s * .34], [-s * .9, s * .34], [s * .05, s * .34], [s * .05, s * .8]];
    g.translate(S / 2, S / 2); g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = pal[2]; g.fill(); });
  crisp(c); const g = c.getContext('2d'), im = g.getImageData(0, 0, S, S), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3];
  const cols = pal.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), put = (x, y, k) => { const p = (y * S + x) * 4; [d[p], d[p + 1], d[p + 2]] = cols[k]; };
  const keep = Array.from({length: S}, (_, y) => Array.from({length: S}, (_, x) => !!on(x, y)));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (!keep[y][x]) continue;
    const edge = !keep[y - 1]?.[x] || !keep[y + 1]?.[x] || !keep[y][x - 1] || !keep[y][x + 1];
    if (hollow) { if (edge) put(x, y, y < S / 2 ? 3 : 2); else { const p = (y * S + x) * 4; d[p] = 18; d[p + 1] = 10; d[p + 2] = 36; } continue; }
    put(x, y, edge && y < S / 2 ? 3 : y < S / 2 - 1 ? 2 : y > S / 2 ? 1 : 2);
    if (y === Math.floor(S / 2) && x > 2 && x < S - 3) put(x, y, 3);  // l'arête claire au milieu
  }
  g.putImageData(im, 0, 0); return outline(c, INK);
}
export default function () {
  const A = {}, K = lire(IM).cave[0], src = K.getContext('2d').getImageData(0, 0, K.width, K.height).data;
  // le kaléidoscope : la grotte (téléchargée, auteurs : README.md) repliée en miroir sur 12 secteurs 
  A.bg = [make(512, 288, g => { const im = g.createImageData(512, 288), d = im.data, W = K.width, H = K.height;
    for (let y = 0; y < 144; y++) for (let x = 0; x < 256; x++) {  // un quart suffit, le reste est son miroir
      const dx = x - 255.5, dy = y - 143.5, r = Math.hypot(dx, dy); let th = ((Math.atan2(dy, dx) % (TAU / 6)) + TAU / 6) % (TAU / 6); if (th > TAU / 12) th = TAU / 6 - th;
      let u = Math.floor(r * Math.cos(th)) % (2 * W); if (u >= W) u = 2 * W - 1 - u; const v = Math.min(H - 1, Math.floor(28 + r * Math.sin(th)));
      const s = (v * W + u) * 4, lane = Math.min(Math.abs(dx), Math.abs(dy)), k = (.2 + .4 * Math.min(1, Math.max(0, (r - 60) / 150))) * (.45 + .55 * Math.min(1, Math.max(0, (lane - 14) / 16)));  // sombre au milieu et le long des quatre voies, où l'on joue
      for (const p of [y * 512 + x, y * 512 + 511 - x, (287 - y) * 512 + x, (287 - y) * 512 + 511 - x]) { for (let q = 0; q < 3; q++) d[p * 4 + q] = src[s + q] * k; d[p * 4 + 3] = 255; }
    }
    g.putImageData(im, 0, 0); })];
  // le cristal du milieu : un octogone à facettes, une étincelle qui en fait le tour
  A.core = [0, 1, 2, 3].map(f => { const S = 27, c = make(S, S, g => { g.translate(S / 2, S / 2); const P = Array.from({length: 8}, (_, q) => [Math.cos(q * TAU / 8 + TAU / 16) * 12.5, Math.sin(q * TAU / 8 + TAU / 16) * 12.5]);
      g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = '#6a3ab0'; g.fill();
      const fac = ['#c8a8ff', '#a07ae8', '#8a5ad0', '#6a3ab0', '#4a2490', '#5a2ea0', '#7a4ac0', '#b090f0'];
      for (let q = 0; q < 8; q++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...P[q]); g.lineTo(...P[(q + 1) % 8]); g.closePath(); g.fillStyle = fac[q]; g.fill(); }
      g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * TAU / 8 + TAU / 16; g.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); } g.closePath(); g.fillStyle = '#e8d8ff'; g.fill(); });
    crisp(c); const g = c.getContext('2d'), a = f * TAU / 4 - TAU / 8, sx = Math.round(S / 2 + Math.cos(a) * 8), sy = Math.round(S / 2 + Math.sin(a) * 8);
    F(g, sx, sy - 1, 1, 3, '#ffffff'); F(g, sx - 1, sy, 3, 1, '#ffffff'); F(g, 12, 9, 2, 1, '#ffffff'); return outline(c, INK); });
  // les socles (creux, cernés de la couleur), allumés (pleins), les éclats, dans la direction de leur voie
  A.sock = PAL.map((p, l) => turn(arrow(25, p, true), ANG[l]));
  A.sockOn = PAL.map((p, l) => turn(arrow(25, p.map(c => mix(c, '#ffffff', .3)), false), ANG[l]));
  A.gem = PAL.map((p, l) => turn(arrow(19, p, false), ANG[l]));
  // le faisceau tenu : un morceau de 8 pixels (couché), étiré à l'écran ; son bout : une étoile
  A.beam = PAL.map(p => make(8, 9, g => { F(g, 0, 1, 8, 7, p[1]); F(g, 0, 2, 8, 5, p[2]); F(g, 0, 4, 8, 1, p[3]); F(g, 0, 0, 8, 1, INK); F(g, 0, 8, 8, 1, INK); for (let x = 0; x < 8; x += 4) F(g, x, 3, 1, 3, p[3]); }));
  A.cap = PAL.map(p => outline(make(11, 11, g => { F(g, 5, 0, 1, 11, p[3]); F(g, 0, 5, 11, 1, p[3]); F(g, 4, 2, 3, 7, p[2]); F(g, 2, 4, 7, 3, p[2]); F(g, 4, 4, 3, 3, '#ffffff'); }), INK));
  effets(A, ['hit_flash', 'hit_sparks', 'explosion_magic']);
  return A;
}
