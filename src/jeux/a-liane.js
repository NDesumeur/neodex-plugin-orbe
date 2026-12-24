// Les images de Swing : quatre forêts (téléchargées, auteurs : README.md : l'automne, la nuit violette, les grands arbres sous la pluie, l'or du matin),
// le ninja du vent (chierit) ; ici, les fleurs qui s'ouvrent, les lanternes et les repères.
import { rng, cv, make, frames, F, pdisc, pell, outline, each, dith, TAU } from './art-outils.js';
import * as IM from './img-liane.js';
import { lire, effets } from './images.js';
export default function () {
  const A = lire(IM);
  A.bird = [0, 1].map(k => make(11, 7, g => { for (let q = 0; q < 5; q++) { F(g, 5 - q, 3 + (k ? q >> 1 : -(q >> 1)), 1, 1, '#1e1430'); F(g, 5 + q, 3 + (k ? q >> 1 : -(q >> 1)), 1, 1, '#1e1430'); } }));
  // les grandes feuilles du premier plan
  A.frond = frames(4, i => make(170, 80, g => { const r = rng(40 + i), up = i < 2, C = ['#08060f', '#100c1a', '#1a1428']; for (let q = 0; q < 7; q++) { const x0 = 70 + r() * 30, a = -Math.PI * (.12 + q * .125), len = 52 + r() * 26; for (let s = 0; s < len; s++) { const k = s / len, bend = k * k * 24, x = x0 + Math.cos(a) * s, y = 80 + Math.sin(a) * s * .95 + bend, w = Math.sin(k * Math.PI) * 6 + 1, yy = up ? y : 80 - y; F(g, x - w / 2, yy - w / 2, w, w, C[q % 3]); if (s % 3 === 0 && w > 3) F(g, x, yy, 1, 1, '#2a2240'); } } }));
  // la fleur : en bouton, qui s'ouvre, grande ouverte
  const petal = (n, R, w, c) => (g) => { for (let q = 0; q < n; q++) { const a = q / n * TAU - Math.PI / 2; for (let s = 2; s < R; s++) { const k = s / R, ww = Math.sin(Math.min(1, k * 1.15) * Math.PI) * w; pdisc(g, 13 + Math.cos(a) * s, 13 + Math.sin(a) * s, ww / 2, k > .7 ? c[2] : k > .35 ? c[1] : c[0]); } } };
  const fl = (n, R, w, c, ctr) => { const o = outline(make(27, 27, g => { petal(n, R, w, c)(g); pdisc(g, 13, 13, 3, ctr); F(g, 12, 11, 2, 2, '#fffbe8'); }), '#241230'); return o; };
  A.flower = [outline(make(27, 27, g => { pell(g, 13, 14, 4, 6, '#b84a8a'); pell(g, 12, 13, 2, 5, '#f088c0'); pell(g, 13, 19, 5, 3, '#3a7a50'); F(g, 10, 17, 2, 3, '#6ab070'); }), '#241230'), fl(5, 8, 4, ['#a83a80', '#e870b0', '#ffb0dc'], '#ffd060'), fl(6, 12, 5.5, ['#d85098', '#ff98cc', '#ffe0f0'], '#ffe890')];
  A.lamp = [0, 1].map(k => outline(make(21, 24, g => { const c = k ? ['#e8703a', '#ffb050', '#fff0a8'] : ['#a83a3a', '#e8683a', '#ffb060']; F(g, 7, 1, 7, 2, '#4a2a3a'); each(g, 21, 21, (x, y) => { const d = Math.hypot((x - 10) / 9, (y - 11) / 8.4); return d < 1 && y > 2 ? ((x + 2) % 5 === 0 ? c[0] : dith(c, 1.15 - d, x, y)) : null; }); F(g, 7, 19, 7, 2, '#4a2a3a'); F(g, 10, 21, 1, 3, '#ffb060'); }), '#241230'));
  A.leaf = [0, 1].map(k => make(5, 4, g => { F(g, k ? 0 : 1, 1, 4, 2, '#3a8a50'); F(g, k ? 1 : 2, 0, 2, 2, '#8ad878'); }));
  // les repères : une patte qui se ferme (appuyer), une flèche qui s'envole (lâcher), un rebond (appui court)
  A.mark = ['..mmm..|.mmmmm.|mmmmmmm|mmmmmmm|mmmmmmm|.mmmmm.|..mmm..', '..sssss|...ssss|...ssss|..sss.s|.sss..s|sss....|ss.....', '...o...|..ooo..|.ooooo.|ooooooo|...o...|..ooo..|...o...'].map(s => spr(s, {m: '#8fdcc6', s: '#fff2d8', o: '#ffc070'}));
  effets(A, ['heal_burst', 'coin_collect', 'dust_land', 'dust_jump', 'hit_blunt']);
  return A;
}
const cl01 = (v) => Math.max(0, Math.min(1, v));
function spr(s, pal) { const R = s.split('|'), W = Math.max(...R.map(x => x.length)), c = cv(W, R.length), g = c.getContext('2d'); R.forEach((l, y) => [...l].forEach((ch, x) => { if (pal[ch]) F(g, x, y, 1, 1, pal[ch]); })); return c; }
