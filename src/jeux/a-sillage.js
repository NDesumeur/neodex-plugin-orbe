// Les images de Glide, en pixel art, toutes téléchargées (auteurs : README.md) : onze paysages en plusieurs plans, le biplan (quatre couleurs),
// les cercles magiques (une couleur par altitude) coupés en deux pour que l'avion passe dedans, leurs éclats, la porte rose.
import { make } from './art-outils.js';
import * as IM from './img-sillage.js';
import { lire, effets } from './images.js';

export default function () {
  const A = lire(IM);
  // un cercle vu de profil (deux fois moins large que haut) : le sceau téléchargé dedans, un gros bord de la couleur de son altitude, cerné de sombre
  const el = (g, w, h, c) => { g.fillStyle = c; for (let y = 0; y < 48; y++) { const q = 1 - ((y + .5 - 24) / h) ** 2; if (q > 0) { const x = Math.round(Math.sqrt(q) * w); g.fillRect(14 - x, y, x * 2, 1); } } };
  const cercle = ['#7aff9a', '#5ae8ff', '#c9a7ff', '#ffd25a'].map(c => make(28, 48, g => { el(g, 14, 24, '#0a1020'); el(g, 13, 23, c); el(g, 12, 21.5, '#ffffff'); el(g, 11, 20.5, c); el(g, 9.5, 18.5, '#0a1020'); g.globalCompositeOperation = 'destination-out'; el(g, 8.5, 17.5, '#000'); }));
  const moitie = (c, d, l) => make(28, 48, g => { g.imageSmoothingEnabled = false; if (d) { g.globalAlpha = .75; g.drawImage(c, 5, 6, 18, 36); g.globalAlpha = 1; } g.drawImage(cercle[l], d * 14, 0, 14, 48, d * 14, 0, 14, 48); });
  A.ringB = A.ring.map((c, i) => moitie(c, 1, i / 12 | 0)); A.ringF = A.ring.map((c, i) => moitie(c, 0, i / 12 | 0)); delete A.ring;
  for (let l = 0; l < 4; l++) A['burst' + l] = A.burst.slice(l * 10, l * 10 + 10); delete A.burst;
  effets(A, ['hit_sparks', 'hit_blunt', 'embers_rising']);
  return A;
}
