// Les images de chaque mode, faites une fois dans Orbe : {nom: [toile, ...]} (une toile par image d'animation ou par direction).
import touches from './a-touches.js';
import tambour from './a-tambour.js';
import aiguillage from './a-aiguillage.js';
import neotha from './a-neotha.js';
import valse from './a-valse.js';
import cavale from './a-cavale.js';
import pulsar from './a-pulsar.js';
import orbites from './a-orbites.js';
import forge from './a-forge.js';
import prisme from './a-prisme.js';
import ricochet from './a-ricochet.js';
import sillage from './a-sillage.js';
import liane from './a-liane.js';
import titan from './a-titan.js';
import { chauffer, doucement, toutDeSuite } from './images.js';
import * as Itouches from './img-touches.js';
import * as Itambour from './img-tambour.js';
import * as Ineotha from './img-neotha.js';
import * as Ivalse from './img-valse.js';
import * as Icavale from './img-cavale.js';
import * as Ipulsar from './img-pulsar.js';
import * as Iorbites from './img-orbites.js';
import * as Iforge from './img-forge.js';
import * as Iprisme from './img-prisme.js';
import * as Iricochet from './img-ricochet.js';
import * as Isillage from './img-sillage.js';
import * as Iliane from './img-liane.js';
import * as Ititan from './img-titan.js';
const IMS = {touches: Itouches, tambour: Itambour, neotha: Ineotha, valse: Ivalse, cavale: Icavale, pulsar: Ipulsar, orbites: Iorbites, forge: Iforge, prisme: Iprisme, ricochet: Iricochet, sillage: Isillage, liane: Iliane, titan: Ititan}, enCours = {};
const MAKERS = {touches, tambour, aiguillage, neotha, valse, cavale, pulsar, orbites, forge, prisme, ricochet, sillage, liane, titan};
const cache = {};
export const hasArt = (gm) => !!MAKERS[gm] && gm !== 'touches' && gm !== 'tambour';  // Rain et Thunder : des images, mais pas de socle
export function artOf(gm) { if (!cache[gm]) { const r = MAKERS[gm] ? MAKERS[gm]() : {}; cache[gm] = r.next ? toutDeSuite(r) : r; } return cache[gm]; }
// préparer les images d'un mode en douceur (au survol de son bouton, puis pour l'aperçu) ; vrai quand elles sont là
export function artChauffe(gm) { if (cache[gm] || !MAKERS[gm]) return true; enCours[gm] ??= (IMS[gm] ? chauffer(IMS[gm]) : Promise.resolve()).then(async () => { if (cache[gm]) return; const r = MAKERS[gm](), A = r.next ? await doucement(r) : r; cache[gm] ??= A; }); return false; }
// la table que le socle utilise : {nom: [id, w, h, n]} et la liste des images par id
export function artTable(gm) { const A = artOf(gm), list = [], table = {}; for (const [k, L] of Object.entries(A)) { table[k] = [list.length, L[0].width, L[0].height, L.length]; list.push(L); } return {list, table}; }
