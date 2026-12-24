// Les images de Satellite : l'espace et ses planètes (téléchargées, auteurs : README.md), le soleil et sa couronne, la planète (avec un anneau), les étoiles, les astéroïdes, les étoiles des constellations.
import { rng, cv, make, frames, F, pdisc, sphere, outline, TAU } from './art-outils.js';
import * as IM from './img-orbites.js';
import { lire, effets } from './images.js';
export default function () {
  const A = lire(IM);
  A.corona = frames(4, f => { const c = cv(64, 64), g = c.getContext('2d'), R = rng(3); for (let k = 0; k < 28; k++) { const a = k * TAU / 28 + f * TAU / 112, l = 20 + R() * 9 + ((k + f) % 3) * 2; for (let r = 16; r < l; r++) F(g, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1, 1, r < 21 ? '#ffd27a' : r < 25 ? '#ff9a4a' : '#c44a2a'); } return c; });
  A.sun = [outline(sphere(15, ['#a83a12', '#e0641a', '#ff9a3a', '#ffd27a', '#fff6d0'], false), '#5a1a08')];
  A.planet = frames(4, f => { const c = cv(22, 16), g = c.getContext('2d'); F(g, 1, 9, 20, 1, '#8ad8c8'); F(g, 3, 10, 16, 1, '#5aa8a0');
    g.drawImage(sphere(6, ['#1a4a6a', '#2a7ab0', '#4ab0e0', '#9ae0ff', '#e8fcff'], false), 4, 1); for (let x = 5; x < 17; x++) if ((x + f) % 4 < 2) F(g, x, 6 + ((x + f) % 3 === 0 ? 1 : 0), 1, 1, '#2a8a5a');
    F(g, 1, 8, 4, 1, '#c8fff0'); F(g, 17, 8, 4, 1, '#c8fff0'); return outline(c, '#0a1a2a'); });
  A.trail = frames(8, i => make(6, 6, g => pdisc(g, 3, 3, .5 + i * .3, ['#1a3a6a', '#1e4a7a', '#2a5a8a', '#3a6a9a', '#4a8ab8', '#5aa8d0', '#7ac8e8', '#9ae0ff'][i])));
  // une étoile à quatre branches qui scintille (dorée : un saut ; rouge : on change de sens ; double : deux orbites d'un coup)
  const star = (c1, c2) => frames(4, f => make(15, 15, g => { const l = [5, 6, 7, 6][f]; for (let r = 1; r <= l; r++) { const c = r < 3 ? '#ffffff' : r < 5 ? c1 : c2; F(g, 7 - r, 7, 1, 1, c); F(g, 7 + r, 7, 1, 1, c); F(g, 7, 7 - r, 1, 1, c); F(g, 7, 7 + r, 1, 1, c); }
    pdisc(g, 7, 7, 2, '#ffffff'); if (f % 2) for (const [x, y] of [[5, 5], [9, 5], [5, 9], [9, 9]]) F(g, x, y, 1, 1, c1); }));
  A.star = star('#ffe28a', '#ffb04a'); A.starR = star('#ff8a7a', '#ff3a4a');
  A.starD = A.star.map(s1 => make(21, 21, g => { g.drawImage(s1, 0, 0); g.drawImage(s1, 6, 6); }));
  // la lune de la planète : une petite boule grise qui lui tourne autour
  A.moon = [outline(sphere(2.5, ['#5a5a6a', '#8a8a9a', '#c8c8d8', '#f0f0ff'], false), '#141420')];
  A.rock = frames(4, f => { const c = cv(14, 14), g = c.getContext('2d'), R = rng(77); const pts = Array.from({length: 9}, (_, i) => 4.5 + R() * 2);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const a = Math.atan2(y - 7, x - 7) - f * TAU / 4, r = Math.hypot(x - 7, y - 7), k = ((a / TAU * 9) % 9 + 9) % 9, lim = pts[Math.floor(k)] * (1 - k % 1) + pts[(Math.floor(k) + 1) % 9] * (k % 1); if (r > lim) continue;
      const l = (-(x - 7) - (y - 7)) / 10; F(g, x, y, 1, 1, l > .25 ? '#c8b8a0' : l > -.1 ? '#8a7a6a' : l > -.4 ? '#5a4a40' : '#3a2e28'); }
    F(g, 6, 5, 2, 2, '#4a3e34'); F(g, 8, 8, 1, 1, '#4a3e34'); return outline(c, '#140c08'); });
  A.cstar = [make(3, 3, g => F(g, 1, 1, 1, 1, '#6a7ab8'))];
  A.cstarOn = frames(4, f => make(7, 7, g => { F(g, 3, 3, 1, 1, '#ffffff'); F(g, 2, 3, 3, 1, '#c8e0ff'); F(g, 3, 2, 1, 3, '#c8e0ff'); if (f === 1 || f === 2) { F(g, 1, 3, 5, 1, '#8ab8ff'); F(g, 3, 1, 1, 5, '#8ab8ff'); F(g, 3, 3, 1, 1, '#ffffff'); } }));
  effets(A, ['explosion_large', 'lightning_burst', 'explosion_magic', 'hit_blunt']);
  return A;
}
