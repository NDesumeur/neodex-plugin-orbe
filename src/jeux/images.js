// Les images téléchargées d'un mode (img-<mode>.js, faites par tools/images.py) : {nom: [toile, ...]}.
import { cv, hex, smooth } from './art-outils.js';
import * as FX from './img-fx.js';
import * as DX from './img-doux.js';
// les effets partagés (img-fx.js) dont ce mode se sert, ajoutés à ses images
export function effets(A, noms) { Object.assign(A, lire(noms[0].startsWith('p_') ? DX : FX, noms)); if (noms[0].startsWith('p_')) for (const n of noms) smooth(A[n][0]); }
const PRETS = new WeakMap();  // les images déjà décodées d'avance, par petits morceaux (chauffer)
export function lire(IM, noms) { const p = !noms && PRETS.get(IM); if (p) { PRETS.delete(IM); return p; } return toutDeSuite(pas(IM, noms)); }
// dérouler un travail découpé (yield) : d'un coup, ou sans bloquer plus de 3 ms d'affilée
export function toutDeSuite(g) { let r; do r = g.next(); while (!r.done); return r.value; }
export async function doucement(g) { for (let r; ;) { const t = performance.now(); do r = g.next(); while (!r.done && performance.now() - t < 3); if (r.done) return r.value; await new Promise(ok => setTimeout(ok)); } }
export const chauffer = async IM => { PRETS.set(IM, await doucement(pas(IM))); };
function* pas({PAL, DIMS, DATA}, noms) {
  const A = {}, C = [[0, 0, 0], ...PAL.map(hex)], bin = atob(DATA); let o = 0;
  for (const [name, [w, h, n]] of Object.entries(DIMS)) if (noms && !noms.includes(name)) for (let p = 0; p < w * h * n; o += 2) p += bin.charCodeAt(o + 1); else for (A[name] = []; A[name].length < n;) {
    const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let p = 0; p < w * h;) { const k = bin.charCodeAt(o++), run = bin.charCodeAt(o++); if (k) { const [r, v, b] = C[k]; for (let q = p * 4, e = q + run * 4; q < e; q += 4) { d[q] = r; d[q + 1] = v; d[q + 2] = b; d[q + 3] = 255; } } p += run; }
    g.putImageData(im, 0, 0); A[name].push(c); yield; }
  return A;
}
