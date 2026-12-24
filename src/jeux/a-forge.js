// Les images d'Anvil : la salle, le four, l'enclume, l'épée et les outils (téléchargés, auteurs : README.md) ; ici, les lueurs et les repères.
import { make, frames, F, glow } from './art-outils.js';
import * as IM from './img-forge.js';
import { lire, effets } from './images.js';

export default function () {
  const A = lire(IM);
  A.fireLight = [glow(110, '#ff7a2a', .1)]; A.bladeGlow = [(() => { const c = glow(80, '#ff5a1a', .15); return c; })()]; A.hot = [glow(16, '#ffe08a', .3)];
  A.target = frames(3, l => make(9, 9, g => { const c = ['#ffd27a', '#7ad7ff', '#ff9a6a'][l]; F(g, 4, 0, 1, 3, c); F(g, 4, 6, 1, 3, c); F(g, 0, 4, 3, 1, c); F(g, 6, 4, 3, 1, c); F(g, 4, 4, 1, 1, '#ffffff'); }));
  effets(A, ['hit_metal', 'hit_sparks', 'steam_vent', 'level_up', 'fire_ground']);
  return A;
}
