// Les images d'Aiguillage : une campagne vue du ciel en fin d'après-midi (lumière en haut à gauche, ombres vers le bas à droite).
import { rng, cv, make, frames, F, pdisc, pell, sphere, outline, silhouette, rot, dirs, noise, each, dith, B4, TAU, mix } from './art-outils.js';
import { effets } from './images.js';

const GR = ['#284d2a', '#2f5a2e', '#376833', '#417539', '#4c823f', '#5b9046'];
const half = (src) => frames(16, i => rot(src, i * TAU / 32 + Math.PI / 2));  // 16 directions d'un sprite symétrique (demi-tour)
export default function* () {  // yield : une pause possible, pour ne pas bloquer le menu (art.js)
  const A = {}, r = rng(23);
  // l'herbe : trois tuiles qui se raccordent (bruit de période 96), touffes et petites fleurs
  const NG = noise(31); A.grass = frames(3, v => make(96, 96, (g) => { const N = NG, R = rng(40 + v);
    each(g, 96, 96, (x, y) => dith(GR, .15 + N(x, y, 96) * .75, x, y));
    for (let i = 0; i < 110; i++) { const x = R() * 96 | 0, y = R() * 96 | 0; F(g, x, y, 1, 2, '#22441f'); F(g, x, y, 1, 1, '#6aa050'); }
    for (let i = 0; i < 14 + v * 6; i++) { const x = R() * 95 | 0, y = R() * 95 | 0, c = ['#f0e6a0', '#e8a0b8', '#ffffff', '#b8a0e8'][i % 4]; F(g, x, y, 1, 1, c); F(g, x + 1, y + 1, 1, 1, '#2a4a26'); } }));
  // un arbre vu du ciel : une boule de feuillage ombrée, quatre sortes (chêne, deux tons, fleuri, roux)
  const leaf = [['#173a1f', '#1f4d26', '#2b6430', '#3e7d3a', '#5a9a48', '#86bd62'], ['#1a3d2a', '#22513a', '#2d6a48', '#3f8458', '#5ea070', '#8cc490'],
    ['#4a2a3a', '#6a3a52', '#9a5a78', '#c482a0', '#e8aac4', '#fbd8e8'], ['#4a2a12', '#6e3e18', '#9a5a22', '#c47e30', '#e2a648', '#f6d080']];
  yield; A.tree = leaf.map((pal, v) => { const rr = 8 + v % 2, c = cv(28, 28), g = c.getContext('2d'); pdisc(g, 15, 16, rr + 1, '#16301a');  // l'ombre portée
    for (const [dx, dy, s] of [[-3, -2, .7], [3, -3, .65], [0, 3, .7], [0, 0, 1]]) g.drawImage(sphere(Math.round(rr * s), pal, false), 12 + dx - rr * s, 12 + dy - rr * s);
    F(g, 9, 7, 2, 1, pal[5]); F(g, 7, 9, 1, 1, pal[5]); return outline(c, '#0e1e10'); });
  yield; A.pine = frames(2, v => { const c = cv(24, 24), g = c.getContext('2d'); pdisc(g, 14, 14, 9, '#16301a');
    for (let k = 0; k < 3; k++) { const rr = 9 - k * 3, col = ['#163824', '#1e4a2e', '#2a6038'][k]; for (let a = 0; a < 8; a++) { const ang = a / 8 * TAU + v * .3 + k * .2; for (let q = 0; q < rr; q++) F(g, 12 + Math.cos(ang) * q, 12 + Math.sin(ang) * q, 2, 2, col); } pdisc(g, 12, 12, rr * .5, col); }
    F(g, 11, 11, 2, 2, '#4a8050'); return outline(c, '#0c1a10'); });
  yield; A.bush = frames(3, v => { const c = cv(14, 14), g = c.getContext('2d'); pdisc(g, 8, 8, 5, '#1a3a1e'); g.drawImage(sphere(5, leaf[v % 2], false), 1, 1);
    if (v === 2) for (const [x, y] of [[4, 5], [7, 3], [8, 7], [5, 8]]) F(g, x, y, 1, 1, '#e04a5a'); return outline(c, '#0e1e10'); });
  yield; A.rock = frames(2, v => { const c = cv(14, 12), g = c.getContext('2d'); pell(g, 8, 7, 5, 4, '#203020'); const s = sphere(5, ['#3a3a44', '#5a5a66', '#7a7a88', '#a0a0b0', '#c8c8d4'], false); g.drawImage(s, 1, 0, 12, 10); return outline(c, '#161a1a'); });
  // les champs : blé, légumes en rangs, terre labourée ; une haie autour
  yield; A.field = frames(3, v => make(46, 46, (g) => { const R = rng(70 + v); const pal = [['#a87a2a', '#c8983a', '#e0b850', '#f0d478'], ['#2e5a24', '#3f7a2c', '#5a9a3a', '#7aba4a'], ['#4a3020', '#5e3e28', '#704a30', '#86583a']][v];
    for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const row = v === 0 ? (x + (y >> 3)) % 4 : y % 4; F(g, x, y, 1, 1, pal[row === 0 ? 0 : row === 1 ? 2 : (B4[y & 3][x & 3] > 8 ? 1 : 3)]); }
    if (v === 1) for (let y = 2; y < 46; y += 4) for (let x = 2; x < 44; x += 4) { pdisc(g, x, y, 1, '#8acc5a'); F(g, x, y, 1, 1, '#c4f08a'); }
    for (let i = 0; i < 46; i++) for (const [x, y] of [[i, 0], [i, 45], [0, i], [45, i]]) F(g, x, y, 1, 1, R() < .5 ? '#1e3e1e' : '#2a522a'); }));
  // un étang : l'eau plus sombre au milieu, les rives de sable, des nénuphars ; trois reflets qui scintillent
  yield; A.pond = frames(3, f => make(44, 34, (g) => { const R = rng(90);
    for (let y = 0; y < 34; y++) for (let x = 0; x < 44; x++) { const dx = (x - 22) / 20, dy = (y - 17) / 15, q = dx * dx + dy * dy + Math.sin(x * .7 + y * .3) * .04; if (q > 1) continue;
      F(g, x, y, 1, 1, q > .84 ? (q > .93 ? '#6a6440' : '#a89a6a') : dith(['#1e3e5e', '#26507a', '#2e6290', '#3a78a8'], 1 - q, x, y)); }
    for (let i = 0; i < 6; i++) { const x = 10 + R() * 24 | 0, y = 9 + R() * 16 | 0; pdisc(g, x, y, 1.5, '#3e7a36'); F(g, x, y, 1, 1, '#6aaa50'); if (i === 2) F(g, x + 1, y - 1, 1, 1, '#f4b0c8'); }
    for (let i = 0; i < 5; i++) { const x = 8 + ((i * 7 + f * 5) % 26), y = 8 + ((i * 5 + f * 3) % 16); F(g, x, y, 3, 1, '#a8d4f0'); } }));
  // les fermes : un toit à deux pans vu du ciel, une cheminée, l'ombre portée
  yield; A.house = [['#7a3a2e', '#9a4a3a', '#c06048'], ['#4a4a5a', '#5e5e72', '#7a7a92'], ['#6a5030', '#8a6a40', '#aa8a58']].map(([d, m, l]) => { const c = cv(24, 20), g = c.getContext('2d');
    F(g, 4, 5, 18, 14, '#14261a'); F(g, 2, 2, 18, 14, m); F(g, 2, 2, 18, 7, l); F(g, 2, 8, 18, 1, d); for (let x = 3; x < 20; x += 3) { F(g, x, 3, 1, 5, mix(l, '#ffffff', .15)); F(g, x, 10, 1, 5, d); }
    F(g, 14, 3, 3, 3, '#3a2a2a'); F(g, 14, 3, 3, 1, '#6a5050'); return outline(c, '#120c0a'); });
  yield; A.mill = [outline(make(16, 16, g => { pdisc(g, 9, 9, 6, '#16301a'); pdisc(g, 8, 8, 6, '#8a7a6a'); pdisc(g, 7, 7, 4, '#b0a088'); pdisc(g, 8, 8, 2, '#5a4a3a'); }), '#1a1410')];
  yield; A.blades = frames(4, f => { const s = make(26, 26, g => { for (let k = 0; k < 4; k++) { const a = k * TAU / 4; for (let q = 3; q < 12; q++) { const x = 13 + Math.cos(a) * q, y = 13 + Math.sin(a) * q; F(g, x, y, 2, 2, '#e8e0d0'); F(g, x + Math.cos(a + 1.57) * 2, y + Math.sin(a + 1.57) * 2, 2, 2, '#a09080'); } } }); return rot(s, f * TAU / 16); });
  yield; A.flowers = frames(3, v => make(16, 14, g => { const R = rng(120 + v), cs = [['#f0e070', '#ffffff'], ['#e870a0', '#f8c0d8'], ['#9a80e8', '#d8c8ff']][v]; for (let i = 0; i < 16; i++) { const x = 2 + R() * 12 | 0, y = 2 + R() * 10 | 0; F(g, x, y + 1, 1, 1, '#1e3a1c'); F(g, x, y, 1, 1, cs[i % 2]); } }));
  yield; A.hay = [outline(make(10, 10, g => { pdisc(g, 6, 6, 4, '#1a3018'); g.drawImage(sphere(4, ['#7a5a20', '#a07a30', '#c8a048', '#e8c870', '#f8e8a8'], false), 0, 0); F(g, 2, 5, 7, 1, '#7a5a20'); }), '#2a1e0a')];
  // la voie : le gravier (deux sortes, posées en chapelet), les traverses en bois, le butoir rouge et blanc
  yield; A.ballast = frames(2, v => make(15, 15, g => { const R = rng(150 + v); for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { const q = ((x - 7) ** 2 + (y - 7) ** 2) / 49; if (q > 1) continue; F(g, x, y, 1, 1, q > .8 ? '#4a4638' : ['#6a6458', '#7c7668', '#8e8878', '#5a5448'][(R() * 4) | 0]); } }));
  yield; A.sleeper = half(make(16, 3, g => { F(g, 0, 0, 16, 3, '#4a3424'); F(g, 0, 0, 16, 1, '#6e5038'); F(g, 1, 2, 14, 1, '#2e2018'); F(g, 3, 1, 1, 1, '#2a2a2a'); F(g, 12, 1, 1, 1, '#2a2a2a'); }));
  yield; A.tie = half(make(18, 7, g => { const R = rng(151); for (let y = 0; y < 7; y++) for (let x = 0; x < 18; x++) F(g, x, y, 1, 1, x === 0 || x === 17 ? '#4a4638' : ['#6a6458', '#7c7668', '#8e8878', '#5a5448'][(R() * 4) | 0]); g.translate(1, 0); F(g, 0, 2, 16, 3, '#4a3424'); F(g, 0, 2, 16, 1, '#6e5038'); F(g, 1, 4, 14, 1, '#2e2018'); for (const x of [3, 11]) { F(g, x + 1, 0, 1, 8, '#2a2622'); F(g, x, 0, 1, 8, '#c8c4d8'); F(g, x, 3, 1, 1, '#ffffff'); } }));
  yield; A.buffer = dirs(outline(make(16, 6, g => { for (let x = 0; x < 16; x += 4) F(g, x, 0, 4, 6, (x / 4) % 2 ? '#f0ecf4' : '#d0404a'); F(g, 0, 0, 16, 1, '#ffffff'); F(g, 0, 5, 16, 1, '#6a1a20'); }), '#1a0a10'), 32);
  // le levier de l'aiguillage (à gauche, au milieu, à droite) et sa lampe (éteinte, verte, rouge, orange dans un tunnel)
  yield; A.lever = frames(3, v => outline(make(9, 9, g => { F(g, 0, 3, 9, 6, '#3a3a46'); F(g, 0, 3, 9, 1, '#6a6a7a'); F(g, 1, 4, 7, 4, '#2a2a34'); const x = [1, 4, 7][v]; F(g, 4, 6, 1, 1, '#8a8a9a'); for (let q = 0; q < 5; q++) F(g, 4 + (x - 4) * q / 4, 6 - q, 1, 1, '#c8c8d8'); F(g, x - 1, 0, 2, 2, '#e04040'); }), '#0e0e14'));
  yield; A.lamp = ['#4a4a52', '#6af07a', '#ff5048', '#ffb048'].map(c => outline(make(3, 3, g => { F(g, 0, 0, 3, 3, c); F(g, 0, 0, 1, 1, mix(c, '#ffffff', .6)); }), '#101014'));
  const arrow = (right, col) => outline(make(9, 9, g => { for (let i = 0; i < 5; i++) { const x = right ? 8 - i : i; F(g, x, 4 - i, 1, i * 2 + 1, col); } F(g, right ? 0 : 5, 3, 4, 3, col); }), '#14181a');
  yield; A.arrowL = [arrow(false, '#ffffff'), arrow(false, '#ffb050')]; A.arrowR = [arrow(true, '#ffffff'), arrow(true, '#ffb050')];
  // la locomotive vue du ciel : la chaudière verte et laiton, la cheminée, la cabine ; et six wagons tous différents
  const loco = outline(make(14, 30, g => {
    F(g, 1, 4, 12, 26, '#1c3a30'); F(g, 2, 4, 10, 18, '#2a5a46'); F(g, 3, 4, 3, 18, '#4a8a6a'); F(g, 4, 4, 1, 18, '#7ab894');  // la chaudière, éclairée à gauche
    for (const y of [8, 13, 18]) { F(g, 1, y, 12, 1, '#c8a050'); F(g, 2, y, 3, 1, '#f0d088'); }
    pdisc(g, 7, 6, 2, '#16161a'); F(g, 6, 5, 2, 1, '#4a4a50');  // la cheminée
    F(g, 0, 21, 14, 9, '#3a2430'); F(g, 1, 22, 12, 7, '#5a3446'); F(g, 1, 22, 5, 3, '#7a4a60'); F(g, 2, 26, 10, 1, '#2a1822');  // la cabine
    F(g, 5, 0, 4, 3, '#2a2a30'); F(g, 6, 0, 2, 1, '#fff0b0');  // le phare
    for (const y of [6, 12, 18, 24]) { F(g, 0, y, 1, 3, '#101014'); F(g, 13, y, 1, 3, '#101014'); }  // les roues qui dépassent
  }), '#080a0c');
  yield; A.loco = dirs(loco, 32); A.shadowL = half(silhouette(loco, '#0c1a0e'));
  const wag = (f) => outline(make(14, 20, g => { F(g, 0, 0, 14, 20, '#2a1e18'); F(g, 1, 1, 12, 18, '#4a3428'); F(g, 1, 1, 12, 1, '#6a4c38'); f(g); for (const y of [3, 15]) { F(g, 0, y, 1, 3, '#101014'); F(g, 13, y, 1, 3, '#101014'); } }), '#080a0c');
  const W = [
    wag(g => { for (let y = 2; y < 18; y += 3) { F(g, 2, y, 10, 2, '#8a5a34'); F(g, 2, y, 10, 1, '#b07a4a'); F(g, 2, y, 2, 2, '#d8a878'); F(g, 3, y, 1, 1, '#8a5a34'); } }),
    wag(g => { for (const [x, y] of [[2, 2], [7, 2], [2, 10], [7, 10]]) { F(g, x, y, 5, 7, '#a8804a'); F(g, x, y, 5, 1, '#e0b878'); F(g, x + 2, y, 1, 7, '#6a4a2a'); } }),
    wag(g => { F(g, 2, 2, 10, 16, '#18181e'); for (let i = 0; i < 26; i++) F(g, 2 + (i * 7) % 10, 2 + (i * 5) % 16, 2, 1, i % 3 ? '#3a3a48' : '#5a5a6a'); }),
    wag(g => { F(g, 1, 2, 12, 16, '#3a5a7a'); F(g, 2, 2, 4, 16, '#6a90b4'); F(g, 3, 2, 1, 16, '#a8c8e4'); F(g, 1, 9, 12, 2, '#2a3a4a'); pdisc(g, 7, 10, 1, '#c8d0d8'); }),
    wag(g => { F(g, 0, 0, 14, 20, '#4a3a6a'); F(g, 1, 1, 12, 18, '#6a5694'); F(g, 1, 1, 5, 18, '#8a76b4'); F(g, 6, 1, 2, 18, '#3a2e54'); }),
    wag(g => { const cs = ['#d04a5a', '#8ac84a', '#e8a040', '#f0e060']; for (let i = 0; i < 24; i++) { const x = 3 + (i * 5) % 9, y = 3 + (i * 7) % 14; pdisc(g, x, y, 1, cs[i % 4]); F(g, x - 1, y - 1, 1, 1, '#ffffff'); } }),
  ];
  for (const [i, w] of W.entries()) { yield; A['wagon' + i] = dirs(w, 32); } A.shadowW = half(silhouette(W[0], '#0c1a0e'));
  yield; A.puff = frames(5, i => make(12, 12, g => { pdisc(g, 6, 6, 2 + i, ['#e8e8f0', '#d0d0dc', '#b8b8c8', '#a0a0b0', '#8a8a9a'][i]); pdisc(g, 5, 5, 1 + i * .6, '#ffffff'); }));
  // le tunnel : le toit de pierre et d'herbe qui couvre la voie, les entrées en arc, le panneau des commandes inversées
  yield; A.tunfloor = half(make(30, 3, g => { for (let x = 0; x < 30; x++) F(g, x, 0, 1, 3, x < 2 || x > 27 ? '#2a2a2e' : '#1a1a1e'); }));
  yield; A.walls = half(make(34, 3, g => { for (const x0 of [0, 30]) { F(g, x0, 0, 4, 3, '#6a6a74'); F(g, x0 + (x0 ? 0 : 3), 0, 1, 3, '#9a9aa6'); F(g, x0 + (x0 ? 3 : 0), 0, 1, 3, '#3a3a42'); } }));
  yield; A.arch = half(make(34, 4, g => { F(g, 0, 0, 34, 4, '#4a4a54'); F(g, 0, 0, 34, 1, '#7a7a86'); F(g, 0, 3, 34, 1, '#26262c'); for (let x = 3; x < 32; x += 6) F(g, x, 1, 1, 2, '#3a3a42'); }));
  yield; A.roof = half(make(40, 6, g => { const R = rng(170); for (let y = 0; y < 6; y++) for (let x = 0; x < 40; x++) { const e = Math.min(x, 39 - x); F(g, x, y, 1, 1, e < 3 ? '#2e4a2a' : e < 7 ? (R() < .5 ? '#5a5a52' : '#4a4a44') : (R() < .3 ? '#3e6a34' : '#346030')); } }));
  yield; A.portal = half(outline(make(40, 8, g => { F(g, 0, 0, 40, 8, '#6a6a72'); F(g, 0, 0, 40, 2, '#9a9aa4'); for (let x = 0; x < 40; x += 5) F(g, x, 2, 1, 6, '#4a4a52'); F(g, 11, 3, 18, 5, '#0a0a0e'); F(g, 12, 2, 16, 1, '#1a1a20'); }), '#1a1a1e'));
  yield; A.signInv = [outline(make(15, 18, g => { F(g, 7, 10, 1, 8, '#5a4a3a'); for (let i = 0; i < 6; i++) F(g, 7 - i, i, i * 2 + 1, 1, '#ffb040'), F(g, 7 - i, 11 - i, i * 2 + 1, 1, '#ffb040'); F(g, 1, 6, 13, 0, '#ffb040'); F(g, 4, 4, 7, 1, '#1a1008'); F(g, 4, 3, 1, 3, '#1a1008'); F(g, 4, 7, 7, 1, '#1a1008'); F(g, 10, 6, 1, 3, '#1a1008'); }), '#1a1008')];
  void r;
  yield; effets(A, ['coin_collect', 'hit_blunt']);
  return A;
}
