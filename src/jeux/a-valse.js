// Les images d'Orbit : quatre pays (téléchargés, auteurs : README.md : la vieille ville au couchant, la vallée la nuit, l'éclipse, la mer de nuages), des dalles de pierre claire, deux astres (un soleil et une lune).
import { rng, cv, make, frames, F, pdisc, sphere, outline, TAU, rot, B4 } from './art-outils.js';
import * as IM from './img-valse.js';
import { lire, effets } from './images.js';
const half = (src) => frames(16, i => rot(src, i * TAU / 32 + Math.PI / 2));
export default function () {
  const A = lire(IM);
  // l'éclipse : un disque noir, sa couronne de rayons (deux images, pour qu'elle vibre)
  A.corona = [0, 1].map(f => make(150, 150, g => { const R = rng(7 + f); for (let q = 0; q < 140; q++) { const a = R() * TAU, l = 30 + R() * (R() < .2 ? 44 : 20); for (let r = 26; r < l; r++) { const k = (r - 26) / (l - 26); if (B4[r & 3][q & 3] / 16 < k) continue; F(g, 75 + Math.cos(a) * r, 75 + Math.sin(a) * r, 1, 1, k < .3 ? '#fff4e0' : k < .6 ? '#ffb05a' : '#c8401a'); } }
    pdisc(g, 75, 75, 27, '#ffe8c0'); pdisc(g, 75, 75, 25, '#050102'); }));
  // des oiseaux au loin (l'aube) : deux battements d'ailes
  A.bird = [0, 1].map(f => make(7, 4, g => { if (f) { F(g, 0, 0, 2, 1, '#4a3a5a'); F(g, 2, 1, 1, 1, '#4a3a5a'); F(g, 3, 2, 1, 1, '#4a3a5a'); F(g, 4, 1, 1, 1, '#4a3a5a'); F(g, 5, 0, 2, 1, '#4a3a5a'); } else { F(g, 0, 2, 2, 1, '#4a3a5a'); F(g, 2, 1, 3, 1, '#4a3a5a'); F(g, 5, 2, 2, 1, '#4a3a5a'); } }));
  A.star = frames(4, f => make(5, 5, g => { F(g, 2, 2, 1, 1, '#fff4e8'); if (f === 1 || f === 2) { F(g, 1, 2, 3, 1, '#c8b8ff'); F(g, 2, 1, 1, 3, '#c8b8ff'); F(g, 2, 2, 1, 1, '#ffffff'); } }));
  // le lien entre deux dalles : un pont de pierre avec ses bords
  A.link = half(make(10, 36, g => { F(g, 1, 0, 8, 36, '#3a3458'); F(g, 2, 0, 6, 36, '#8a84b0'); F(g, 2, 0, 2, 36, '#b4aed4'); F(g, 7, 0, 1, 36, '#5a547e'); for (let y = 4; y < 36; y += 6) F(g, 2, y, 6, 1, '#6a6490'); }));
  // une dalle : à venir (ardoise), la prochaine (claire, cernée d'or), passée (dorée), ratée (rouge)
  const slab = (top, mid, dark, edge) => outline(make(22, 22, g => { F(g, 1, 0, 20, 22, dark); F(g, 0, 1, 22, 20, dark); F(g, 1, 1, 20, 18, mid); F(g, 2, 1, 18, 3, top); F(g, 1, 2, 3, 15, top); F(g, 6, 7, 10, 7, mid); F(g, 7, 8, 8, 1, top); F(g, 2, 19, 18, 1, dark); }), edge, true);
  A.tile = [slab('#9a94c4', '#6a6498', '#3a3462', '#140e2a'), slab('#fffaf0', '#f0e2c8', '#b49a7a', '#ffd27a'), slab('#ffe4a0', '#e8b45a', '#a06a2a', '#3a2008'), slab('#ff9a9a', '#d04a5a', '#7a1a2a', '#2a0810')];
  A.mark = frames(4, f => make(32, 32, g => { const r = 14 - f; for (let a = 0; a < 4; a++) { const t = a * TAU / 4 + TAU / 8, x = 16 + Math.cos(t) * r, y = 16 + Math.sin(t) * r; F(g, x - 1, y - 1, 3, 3, '#ffd27a'); F(g, x, y, 1, 1, '#ffffff'); } }));
  A.twirl = frames(4, f => make(14, 14, g => { for (let q = 0; q < 22; q++) { const a = q * .45 + f * TAU / 4, r = q * .28; F(g, 7 + Math.cos(a) * r - .5, 7 + Math.sin(a) * r - .5, 1, 1, q > 16 ? '#ffffff' : '#ff8ad0'); } }));
  const orb = (pal, glowc) => frames(4, f => { const c = cv(20, 20), g = c.getContext('2d'); pdisc(g, 10, 10, 9, glowc); g.drawImage(sphere(7, pal, true), 2, 2); const a = f * TAU / 4; F(g, 10 + Math.cos(a) * 3 - 1, 10 + Math.sin(a) * 3 - 1, 2, 1, '#ffffff'); return c; });
  A.sun = orb(['#7a2a0a', '#c4541a', '#f08a2a', '#ffc45a', '#fff0b0'], '#5a2a12');
  A.moon = orb(['#2a2a6a', '#4a5aa8', '#7a9ad8', '#b4d0f4', '#f0f8ff'], '#1e2250');
  A.trailS = frames(6, i => make(8, 8, g => pdisc(g, 4, 4, 1 + i * .5, ['#7a2a0a', '#a8461a', '#c4541a', '#e07a2a', '#f08a2a', '#ffb04a'][i])));
  A.trailM = frames(6, i => make(8, 8, g => pdisc(g, 4, 4, 1 + i * .5, ['#1e2250', '#2a3a80', '#3a4a98', '#4a6ab8', '#6a8ad0', '#9ab8e8'][i])));
  effets(A, ['coin_collect', 'hit_blunt', 'level_up']);
  return A;
}
