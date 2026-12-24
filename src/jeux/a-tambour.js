// Les images de Thunder (téléchargées, auteurs : README.md), dessinées par src/modes.js et par le moteur natif.
import * as IM from './img-tambour.js';
import { lire, effets } from './images.js';
export default function () { const A = lire(IM); effets(A, ['hit_sparks', 'lightning_burst']); return A; }
