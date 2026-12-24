// Les images d'Echo, en pixel art : la terrasse d'un temple au couchant, deux grands gongs (de vrais bronzes chinois du musée de Cleveland,
// phénix dorés à gauche, bronze vert à droite) sous leur portique, des torches ; tout est téléchargé (auteurs : README.md), sauf l'orbe et son trajet.
import { make, F, pdisc, TAU } from './art-outils.js';
import * as IM from './img-ricochet.js';
import { lire, effets } from './images.js';

export default function () {
  const A = lire(IM);
  // l'orbe : un cœur blanc, un halo doré, une étincelle qui tourne (4 images) ; sa traînée : de petits points qui pâlissent
  A.ball = [0, 1, 2, 3].map(f => make(13, 13, g => { pdisc(g, 6, 6, 5.5, '#ff9a3a'); pdisc(g, 6, 6, 4, '#ffd27a'); pdisc(g, 6, 6, 2.5, '#fffaf0'); const a = f * TAU / 4; F(g, 6 + Math.round(Math.cos(a) * 4), 6 + Math.round(Math.sin(a) * 4), 1, 1, '#ffffff'); }));
  A.trail = [0, 1, 2, 3].map(i => make(5, 5, g => pdisc(g, 2, 2, 2 - i * .4, ['#ffd27a', '#ffb25a', '#e07a3a', '#a04a2a'][i])));
  A.dot = [make(2, 2, g => F(g, 0, 0, 2, 2, '#ffe0a0'))];
  effets(A, ['coin_collect', 'hit_sparks', 'hit_blunt', 'flame_torch', 'embers_rising', 'magic_sigil_loop', 'item_shine', 'explosion_cartoon']);
  return A;
}
