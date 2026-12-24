// Les images de Rain (téléchargées, auteurs : README.md), dessinées par src/modes.js et par le moteur natif.
import * as IM from './img-touches.js';
import { lire, effets } from './images.js';
export default function () { const A = lire(IM); effets(A, ['hit_sparks']); return A; }
