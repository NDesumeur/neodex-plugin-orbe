// Les images d'Aegis : l'espace et ses planètes (téléchargées, auteurs : README.md), l'étoile qui pulse, les comètes (8 directions), le repère, les bouts du bouclier.
import { cv, make, frames, F, pdisc, sphere, dirs, glow, TAU } from './art-outils.js';
import * as IM from './img-pulsar.js';
import { lire, effets } from './images.js';
export default function () {
  const A = lire(IM);
  A.twinkle = frames(4, f => make(5, 5, g => { F(g, 2, 2, 1, 1, '#ffffff'); if (f === 1 || f === 2) { F(g, 1, 2, 3, 1, '#c9d8ff'); F(g, 2, 1, 1, 3, '#c9d8ff'); F(g, 2, 2, 1, 1, '#ffffff'); } if (f === 2) { F(g, 0, 2, 5, 1, '#6a7ad8'); F(g, 2, 0, 1, 5, '#6a7ad8'); F(g, 2, 2, 1, 1, '#ffffff'); } }));
  A.halo = [glow(44, '#8a6aff', .12)];
  A.core = frames(4, f => { const c = cv(30, 30), g = c.getContext('2d'); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + f * TAU / 24, l = 13 + (k % 2) * 2; for (let r = 7; r < l; r++) F(g, 15 + Math.cos(a) * r, 15 + Math.sin(a) * r, 1, 1, r < 10 ? '#ffffff' : '#c9b8ff'); }
    g.drawImage(sphere(8, ['#6a4ad8', '#9a7aff', '#c9b8ff', '#ffffff', '#ffffff'], false), 15 - 9.5, 15 - 9.5); return c; });
  A.coreHurt = [make(30, 30, g => pdisc(g, 15, 15, 9, '#ff4a6a'))];
  // une comète : une tête claire, une traînée qui s'amincit et passe du bleu au violet (dessinée tête en haut, tournée vers le centre)
  const comet = make(13, 30, g => { for (let y = 6; y < 30; y++) { const w = Math.max(1, Math.round(5 * (1 - (y - 6) / 24))), c = y < 12 ? '#c9f0ff' : y < 18 ? '#7ad7ff' : y < 24 ? '#5a7ae8' : '#6a4ab8'; F(g, 6.5 - w / 2, y, w, 1, c); if (y % 5 === 0 && y > 10) F(g, 6 + (y % 3) - 1, y + 1, 1, 1, '#ffffff'); }
    pdisc(g, 6, 5, 4, '#7ad7ff'); pdisc(g, 6, 5, 3, '#c9f0ff'); pdisc(g, 5, 4, 1.5, '#ffffff'); });
  // la direction i : vers le centre depuis l'angle i·45° (la tête en avant)
  const cd = dirs(comet, 8); A.comet = frames(8, i => cd[(i + 4) % 8]);
  const md = dirs(make(9, 7, g => { for (let y = 0; y < 5; y++) F(g, 4 - y, y + 1, y * 2 + 1, 1, y < 2 ? '#ffffff' : '#ffd27a'); }), 8); A.mark = md;
  A.tip = [make(5, 5, g => { F(g, 1, 0, 3, 5, '#ffffff'); F(g, 0, 1, 5, 3, '#ffffff'); F(g, 2, 2, 1, 1, '#7ad7ff'); })];
  effets(A, ['lightning_burst', 'hex_shield_hit', 'hit_flash', 'explosion_large']);
  return A;
}
