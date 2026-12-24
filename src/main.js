// Orbe : le point d'entrée que NeoDex charge (assemblé dans index.js par tools/build.js).
// L'ancien Orbe (legacy.js) fait encore tourner le jeu ; les écrans façon osu!lazer (ui/) se posent par-dessus.
import { GRANDES, PETITES } from './img-notes.js';
import legacy from './legacy.js';
import { makeUi } from './ui/app.js';

// le temps du chargement : un écran d'attente par-dessus, l'ancien Orbe ne se voit pas une seconde
const LOAD_CSS = `.obLoading { background: #0b0a10 !important; }
.obLoading > * { visibility: hidden !important; }
.obLoading::before { content: 'ORBE'; position: fixed; inset: 0; display: grid; place-items: center; font: 700 40px "Segoe UI", sans-serif; letter-spacing: 12px; color: #efe4cf; z-index: 99; }
.obLoading::after { content: ''; position: fixed; left: calc(50% - 60px); top: calc(50% + 36px); width: 120px; height: 3px; background: linear-gradient(90deg, transparent, #8fdcc6, transparent) 0 0 / 60px 100% no-repeat, #2a2533; animation: obLd 1s linear infinite; z-index: 99; }
@keyframes obLd { from { background-position: -60px 0, 0 0; } to { background-position: 120px 0, 0 0; } }`;

export default async function (ctx) {
  // le démarrage mesuré : les images de plus de 40 ms pendant 12 s, et la durée des grosses étapes (lu par test-neodex.js)
  const B = globalThis.__obBoot = {t0: performance.now(), m: [], long: []}; globalThis.__obMark = s => B.m.push([Math.round(performance.now() - B.t0), s]);
  { let last = 0; const f = t => { if (last && t - last > 40) B.long.push([Math.round(t - B.t0), Math.round(t - last)]); last = t; if (t - B.t0 < 12000) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  const api = ctx.obApi = {}, v = ctx.view, css = document.createElement('style');
  css.textContent = LOAD_CSS; document.head.append(css); v.classList.add('obLoading');
  try {
    await legacy(ctx); __obMark('ancien Orbe prêt');
    const nCss = v.appendChild(document.createElement('style')); nCss.textContent = Object.keys(PETITES).map(g => `.ob6 .gr${g},.obG${g}{background:url(${PETITES[g]}) center/contain no-repeat}.ob6 .rGr.gr${g}{background-image:url(${GRANDES[g]})}`).join('');  // les notes SS à D, dans tous les menus
    const ui = makeUi(ctx, api); __obMark('menu construit');
    ctx.view.querySelector('canvas').__ui = ui; ctx.view.querySelector('canvas').__api = api;  // pour test-neodex.js
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));  // le menu dessiné avant de s'afficher
  } finally { v.classList.remove('obLoading'); css.remove(); }
}
