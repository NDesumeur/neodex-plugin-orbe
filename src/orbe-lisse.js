// L'affichage net de la partie (le skin lisse, le score, la vie, les pp en direct) et les règles du mode Orbe (RHG). Sorti de legacy.js.
import { PX_F, pxTxt, pxHud, pxPause, pxPerdu } from './pixel-hud.js';
import { coupeHist } from './orbe-profil.js';
import { obStarsX, obClamp, obChart, obStars, obStyle, OB } from './carte.js';
import { RH_DIFFS, RH_SONGS } from './engine/songs.js';

export function makeLisse(depuis) {
  const {etat, cv, H, $, obOskKeys, obOskHud, obOskImg, obOskPick, obOskLoad, obErr, obOsuStyleFill, obModMult, obStatsM, obMod, OB_SY, obRate, obModTxt, games, obDisc, obPrep, obFlashCnv, obOskKit, rhKitMake, obTopShow, rhCheckEnd, rhNow, obDraw, obRpHud, obGrade, obAccChk, obFail, obHp, obHs, obReadyDraw, obPauseDraw, obResumeDraw, obFailDraw, obResults, gstore, toast, obTrophies, obRpSave, obAnaShow, saveGames, rhList} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obBg, OB_THEMES, obPP, obTheme, obKey, obSet, obGain, obProfile, obMedals, OB_TIER, obUi, OB_PPM

function obHi() {  // la couche nette, posée exactement sur le terrain : on y recopie d'abord le fond en pixels
  if (!etat.obHiC) { etat.obHiC = document.createElement('canvas'); etat.obHiC.style.cssText = 'position:absolute;pointer-events:none;image-rendering:auto;max-width:none;aspect-ratio:auto'; cv.after(etat.obHiC); const p = cv.parentElement; if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; }
  const c = etat.obHiC, d = devicePixelRatio || 1, w = Math.max(etat.W, Math.round(cv.offsetWidth * d)), h = Math.max(H, Math.round(cv.offsetHeight * d)); if (c.hidden) { c.hidden = false; cv.style.opacity = '0'; }  // la toile en pixels, recouverte, n'est plus affichée (elle reçoit toujours les clics)
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const st = c.style, L = cv.offsetLeft + 'px', T = cv.offsetTop + 'px', CW = cv.offsetWidth + 'px', CH = cv.offsetHeight + 'px'; if (st.left !== L || st.top !== T || st.width !== CW || st.height !== CH) Object.assign(st, {left: L, top: T, width: CW, height: CH});
  const K = c.getContext('2d', {alpha: false}); K.setTransform(1, 0, 0, 1, 0, 0);  // opaque : moins de composition (pas « desynchronized » : flashs noirs en partie)
  const full = etat.rh.info?.bg?.full || (etat.obOsk === etat.obLisse ? etat.rh.info?.bg || depuis.obBg(etat.rh.theme || depuis.OB_THEMES[0]).full : null); if (full) { K.imageSmoothingEnabled = true; K.drawImage(obBgHi(full, w, h, full.full || full.width === 480 ? 0 : 3), 0, 0); } else K.clearRect(0, 0, w, h);
  if (full && !($('obSb').value !== '0' && (etat.rh.info?.sb || etat.rh.info?.video))) { K.fillStyle = 'rgba(0,0,0,' + (etat.rh.dimA || 0) + ')'; K.fillRect(0, 0, w, h); }  // sans storyboard : le fond assombri peint ici, une recopie de l'écran en moins
  else { K.imageSmoothingEnabled = false; K.drawImage(cv, 0, 0, w, h); } K.imageSmoothingEnabled = true; K.imageSmoothingQuality = 'high'; K.setTransform(w / etat.W, 0, 0, h / H, 0, 0);
  return K;
}
// shortcut: pp en direct = les pp de la map entière avec tes proportions de jugements, au prorata des orbes passés ; lazer recalcule la difficulté jusqu'ici
// la difficulté des débuts du morceau (1/20, 2/20…), calculée une à une quand le PC n'a rien d'autre à faire, jamais pendant la partie :
// lazer donne en direct les pp de ce qui a été joué. Une partie lancée trop tôt garde l'estimation d'après le morceau entier.
function obPpPlan(ns, r, beat) {
  const R = etat.rh, cp = R.sxCp = [], opt = {cs: R.info?.osu ? R.ob.cs : undefined, ar: R.ob.ar, beat: beat * 1000, mods: R.mods.match(/../g) || []};
  if (ns.length < 40 || typeof requestIdleCallback !== 'function') return;
  let k = 1; const step = d => {
    if (etat.rh !== R || R.mode === 'play' || k >= 20) return; if (d.timeRemaining() < 8) return void requestIdleCallback(step);
    const n = Math.round(ns.length * k / 20); try { cp.push({n, fc: ns.slice(0, n).reduce((a, x) => a + 1 + (x.parts?.length || 0), 0), sx: obStarsX(ns.slice(0, n).map(x => ({...x, r})), R.ob.od, R.rate, opt)}); } catch { return; }
    k++; requestIdleCallback(step);
  };
  requestIdleCallback(step);
}
function obPpLive() {
  const t = performance.now(); if (etat.rh.ppT && t - etat.rh.ppT < 500) return etat.rh.ppV; etat.rh.ppT = t;
  const c = etat.rh.counts, j = (c.PARFAIT || 0) + (c.BIEN || 0) + (c.OK || 0) + (c['RATÉ'] || 0), N = Math.max(1, etat.rh.notes.length); if (!j || !etat.rh.sx) return (etat.rh.ppV = 0);
  const cp = etat.rh.sxCp?.filter(x => x.n <= j).at(-1); if (cp) { const k = cp.n / j; try { etat.rh.ppV = depuis.obPP(cp.sx, {n300: Math.round((c.PARFAIT || 0) * k), n100: Math.round((c.BIEN || 0) * k), n50: Math.round((c.OK || 0) * k), miss: Math.round((c['RATÉ'] || 0) * k), combo: Math.min(etat.rh.maxCombo, cp.fc), fc: cp.fc, od: etat.rh.ob.od, ar: etat.rh.ob.ar, rate: etat.rh.rate, mods: etat.rh.mods.match(/../g) || []}); } catch { etat.rh.ppV = 0; } return etat.rh.ppV; }
  const k = N / j; try { etat.rh.ppV = depuis.obPP(etat.rh.sx, {acc: RHG.acc(), n300: Math.round((c.PARFAIT || 0) * k), n100: Math.round((c.BIEN || 0) * k), n50: Math.round((c.OK || 0) * k), miss: Math.round((c['RATÉ'] || 0) * k), combo: Math.min(etat.rh.fc, Math.round(etat.rh.maxCombo * k)), fc: etat.rh.fc, od: etat.rh.ob.od, ar: etat.rh.ob.ar, rate: etat.rh.rate, mods: etat.rh.mods.match(/../g) || []}) * j / N; } catch { etat.rh.ppV = 0; }
  return etat.rh.ppV;
}
function obProgG() {  // la densité du morceau en 60 colonnes (le graphique de la barre de progression)
  if (etat.rh.progG?.n === etat.rh.notes) return etat.rh.progG.v; const B = 60, v = new Array(B).fill(0), a = etat.rh.first, d = Math.max(1, etat.rh.lastEnd - a);
  for (const n of etat.rh.notes) v[obClamp(Math.floor((n.t - a) / d * B), 0, B - 1)]++; const m = Math.max(1, ...v); etat.rh.progG = {n: etat.rh.notes, v: v.map(x => x / m)}; return etat.rh.progG.v;
}
function obLsHud(K) {  // le reste du HUD avec le skin lisse : la progression, les mods, l'écart au record, la barre d'erreur, la pause du morceau, « passer »
  const L = etat.rh.ls, F = '"Pixelify Clair", "Pixelify Sans", Consolas, monospace', T = (t, x, y, px, col, al = 'right', wt = 600) => { K.font = wt + ' ' + px + 'px ' + F; K.textAlign = al; K.textBaseline = 'middle'; K.fillStyle = col; K.fillText(t, x, y); };
  if (L.pie != null) { const x = etat.W - 62, y = 26, r = 5, p = Math.abs(L.pie); K.fillStyle = 'rgba(0,0,0,.35)'; K.beginPath(); K.arc(x, y, r, 0, 7); K.fill();
    if (p > 0) { K.fillStyle = L.pie < 0 ? 'rgba(159,230,192,.9)' : 'rgba(255,255,255,.85)'; K.beginPath(); K.moveTo(x, y); K.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p); K.closePath(); K.fill(); }
    K.strokeStyle = '#ffffff'; K.lineWidth = .6; K.beginPath(); K.arc(x, y, r, 0, 7); K.stroke(); }
  if (L.pp != null) T(Math.round(L.pp) + ' pp', etat.W - 4, 33, 6, '#cfc6e8', 'right', 600);
  if (L.bar != null) { const v = obProgG(), p = obClamp(L.bar, 0, 1), cw = etat.W / v.length, gh = 6, by = H - 1.2;  // la barre de lazer : la difficulté du morceau, la partie jouée plus claire
    for (let i = 0; i < v.length; i++) { const hh = Math.max(.6, v[i] * gh); K.fillStyle = (i + 1) * cw <= p * etat.W ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.08)'; K.fillRect(i * cw + .15, by - 1 - hh, cw - .3, hh); }
    K.fillStyle = 'rgba(255,255,255,.18)'; K.fillRect(0, by, etat.W, 1.2); K.fillStyle = L.bar < 0 ? '#9fe6c0' : '#ffffff'; K.fillRect(0, by, etat.W * Math.abs(L.bar), 1.2); }
  if (L.mods) T(L.mods, etat.W - 4, 41, 6, '#c9a7ff');
  if (L.diff) T(L.diff[0], etat.W - 4, 51, 6, L.diff[1]);
  if (L.err) { const {lw, sc, rec, t} = L.err, cx = etat.W / 2, by = L.bar != null ? H - 18 : H - 7;
    K.fillStyle = 'rgba(0,0,0,.45)'; K.beginPath(); K.roundRect(cx - lw[2] * sc - 2, by - 1, lw[2] * sc * 2 + 4, 4, 2); K.fill();
    for (const [c, w] of [['#ffb04a', lw[2]], ['#7ee07a', lw[1]], ['#3fe0ff', lw[0]]]) { K.fillStyle = c; K.fillRect(cx - w * sc, by + .4, w * sc * 2, 1.2); }
    K.fillStyle = '#ffffff'; K.fillRect(cx - .35, by - 4, .7, 8);
    for (const [at, e, c] of rec) { K.globalAlpha = 1 - (t - at) / 3500; K.fillStyle = c; K.fillRect(cx + obClamp(e, -lw[2], lw[2]) * sc - .3, by - 4.5, .6, 7); } K.globalAlpha = 1;
    if (rec.length) { const m = rec.slice(-10).reduce((a, e) => a + e[1], 0) / Math.min(10, rec.length), mx = cx + obClamp(m, -lw[2], lw[2]) * sc; K.fillStyle = '#ffffff'; K.beginPath(); K.moveTo(mx - 2.2, by - 9); K.lineTo(mx + 2.2, by - 9); K.lineTo(mx, by - 6); K.closePath(); K.fill(); } }
  if (L.brk) { const [f, left] = L.brk; K.fillStyle = 'rgba(0,0,0,.4)'; K.beginPath(); K.roundRect(etat.W / 2 - 81, H / 2 + 19, 162, 4, 2); K.fill(); K.fillStyle = '#ffffff'; K.beginPath(); K.roundRect(etat.W / 2 - 80 * f, H / 2 + 19.8, 160 * f, 2.4, 1.2); K.fill();
    T(String(left), etat.W / 2, H / 2 + 34, 9, '#ffffff', 'center', 700);
    const ph = (performance.now() / 600) % 1; K.strokeStyle = '#ffffff'; K.lineWidth = 1.4; K.lineCap = 'round';
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const x = etat.W / 2 + sd * (118 - i * 9 - ph * 9); K.globalAlpha = (1 - Math.abs(i + ph - 1) / 1.6) * .8; K.beginPath(); K.moveTo(x + sd * 4, H / 2 + 12); K.lineTo(x, H / 2 + 21); K.lineTo(x + sd * 4, H / 2 + 30); K.stroke(); }
    K.globalAlpha = 1; }
  if (L.skip) { const x = etat.W - 6, y = H - 16; K.fillStyle = 'rgba(0,0,0,.45)'; K.beginPath(); K.roundRect(x - 64, y - 7, 64, 14, 7); K.fill(); T('Passer (Espace)', x - 32, y + .3, 6, '#ffffff', 'center', 700); }
}
function obBgHi(im, w, h, min = 0) {  // le fond de la map à la taille de l'écran (flou si demandé ; min : une illustration en pixels, toujours adoucie), gardé tant que rien ne change
  const v = Math.max(min, +$('obBlur').value); if (etat.obBgHiC?.im === im && etat.obBgHiC.w === w && etat.obBgHiC.h === h && etat.obBgHiC.v === v) return etat.obBgHiC.c;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), k = Math.max(w / im.width, h / im.height), b = v * w / etat.W;
  q.imageSmoothingEnabled = !!b || im.width !== 480;  // le fond d'Orbe (480 × 270) garde ses pixels nets
  if (b) q.filter = 'blur(' + b + 'px)'; q.drawImage(im, (w - im.width * k) / 2 - 2 * b, (h - im.height * k) / 2 - 2 * b, im.width * k + 4 * b, im.height * k + 4 * b); etat.obBgHiC = {im, w, h, v, c}; return c;
}
function obHiEnd(K) {  // le reste (le HUD, les écrans) recopié par-dessus, puis le curseur du skin tout en haut
  const c = etat.obHiC; K.setTransform(1, 0, 0, 1, 0, 0); K.imageSmoothingEnabled = false; K.drawImage(cv, 0, 0, c.width, c.height); K.imageSmoothingEnabled = true; K.setTransform(c.width / etat.W, 0, 0, c.height / H, 0, 0);
  if (etat.rh.skKeys) { obOskKeys(K, etat.rh.skKeys); etat.rh.skKeys = null; }
  if (!etat.obModSet.has('CN')) { obOskHud(K); if (etat.rh.ls) obLsHud(K); }
  if (etat.obOsk === etat.obLisse) {  // l'affichage d'Orbe : la vie, le score, le combo, la pause, « Perdu » (pixel-hud.js, aux vrais points de l'écran)
    const w = c.width, h = c.height, S = etat.rh.skHud, m = etat.rh.mode, tr = t => window.neoTr?.(t) ?? t; K.save(); K.setTransform(1, 0, 0, 1, 0, 0);
    if (S && etat.rh.ls && !etat.obModSet.has('CN') && ['play', 'pause', 'resume', 'fail'].includes(m)) { pxHud(K, w, h, S); if (S.combo > 1) pxTxt(K, S.combo + 'x', 20 * h / 900, h - (etat.rh.ls.bar != null ? 44 : 24) * h / 900 - (S.pop ? h / 110 : 0), 40 * h / 900, '#ffffff'); }
    if (m === 'pause') pxPause(K, w, h, etat.rh.menu, [etat.rh.info?.name, depuis.obDfName()].filter(Boolean).join(' · '), tr);
    if (m === 'fail') pxPerdu(K, w, h, (performance.now() - etat.rh.failAt) / 1000, obClamp((etat.rh.lastNow - etat.rh.first) / Math.max(1, etat.rh.lastEnd - etat.rh.first), 0, 1), tr);
    K.restore(); }
  const now = performance.now();
  if ($('obFps').value === '1' && etat.rh.mode === 'play') { const F = etat.rh.fps ??= []; F.push(now); while (F.length > 1 && now - F[0] > 1000) F.shift();
    K.font = '600 6px "Pixelify Clair", "Pixelify Sans", Consolas, monospace'; K.textAlign = 'right'; K.textBaseline = 'bottom'; K.fillStyle = 'rgba(255,255,255,.8)'; K.fillText(F.length + ' ips', etat.W - 3, H - 2); }
  if (etat.rh.rip?.length) { etat.rh.rip = etat.rh.rip.filter(p => now - p[2] < 350); for (const [x, y, t] of etat.rh.rip) { const k = (now - t) / 350; K.globalAlpha = .6 * (1 - k); K.strokeStyle = '#ffffff'; K.lineWidth = 1; K.beginPath(); K.arc(x, y, 4 + etat.rh.r * 1.4 * k, 0, 7); K.stroke(); } K.globalAlpha = 1; }
  if (etat.rh.mode !== 'play' || !etat.obOsk.img.cursor || etat.obModSet.has('CN')) return;
  const I = etat.obOsk.ini, sz = (+$('obCurSize').value || 1) * (etat.rh.bm || 1) * 64 * H / 768 * (I.cursorexpand !== false && etat.rh.keys.size ? 1.2 : 1);  // le curseur à sa taille d'osu! (écran de 768 de haut)
  const off = e => I.cursorcentre === false && e ? [e.bm.width * sz / 64 / (e.x2 ? 2 : 1) / 2, e.bm.height * sz / 64 / (e.x2 ? 2 : 1) / 2] : [0, 0];
  if (etat.obOsk.img.cursortrail) { const [ox, oy] = off(etat.obOsk.img.cursortrail); etat.rh.trail.forEach(([x, y], i) => { K.globalAlpha = (i + 1) / etat.rh.trail.length * .8 * (etat.rh.nsA ?? 1); obOskImg(K, 'cursortrail', x + ox, y + oy, sz); }); }
  K.globalAlpha = etat.rh.nsA ?? 1; const [ox, oy] = off(etat.obOsk.img.cursor), rot = I.cursorrotate !== false ? performance.now() / 10000 * 2 * Math.PI % (2 * Math.PI) : 0;
  obOskImg(K, 'cursor', etat.rh.cx + ox, etat.rh.cy + oy, sz, null, rot); obOskImg(K, 'cursormiddle', etat.rh.cx + ox, etat.rh.cy + oy, sz); K.globalAlpha = 1;
}
// le skin lisse, dessiné au lancement : cercles nets teintés de la couleur du combo, chiffres, curseur, vie, score, toupie, pause
async function obLisseMake() {
  await document.fonts.load('16px "Press Start 2P"').catch(() => {});  // les chiffres sont dessinés avec la police des titres
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  // une image ronde en gros pixels : n cases de côté, de z points chacune ; f(d, x, y, t) donne la couleur [r, v, b, a] d'une case (d, x, y : de -1 à 1 ; t : le seuil de la trame)
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cases = (n, z, f) => { const s = mk(n, n, q => { const im = q.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, c = f(Math.hypot(x, y), x, y, (B[(j & 3) * 4 + (i & 3)] + .5) / 16); if (c) im.data.set(c, (j * n + i) * 4); } q.putImageData(im, 0, 0); });
    return mk(n * z, n * z, q => { q.imageSmoothingEnabled = false; q.drawImage(s, 0, 0, n * z, n * z); }); };
  const gris = (v, a = 255) => [v, v, v, a], noir = [8, 5, 15, 235], anneau = (n, z, r0, r1) => cases(n, z, d => d > r0 && d < r1 ? gris(255) : null);
  const glyph = (t, px, fill) => { const m = mk(1, 1, () => {}).getContext('2d'); m.font = px + 'px ' + PX_F; const o = px / 8; return mk(Math.round(m.measureText(t).width + o), px + o, q => pxTxt(q, t, o, px, px, fill)); };
  const C = {
    // le cercle d'Orbe : une éclipse. Un cœur sombre où se lit le chiffre, un croissant de la couleur du combo, plus large du côté de la lumière (en haut à gauche)
    hitcircle: cases(64, 4, (d, x, y, t) => { if (d > .92) return null; const e = Math.hypot(x - .1, y - .1), k = (e - .5) / .14; return gris(k > t ? (d > .74 && x + y > .5 ? 165 : x + y < -.62 ? 255 : 225) : e < .3 ? 52 : 74); }),
    hitcircleoverlay: cases(64, 4, (d, x, y) => d > 1 ? null : d > .93 ? noir : d > .82 ? (x + y > .55 ? [207, 196, 244, 255] : gris(255)) : d > .78 ? [8, 5, 15, 130] : null),
    approachcircle: anneau(128, 2, .925, .985),
    sliderb: cases(64, 4, (d, x, y, t) => d > .86 ? null : d > .76 ? noir : gris(x + y < -.3 + t * .3 ? 255 : 205)),
    sliderfollowcircle: anneau(160, 4, .89, .945),
    reversearrow: cases(32, 8, (d, x, y) => { const v = Math.abs(x + .12 - (.5 - Math.abs(y)) * .9), dans = Math.abs(y) < .56; return dans && v < .17 ? gris(255) : dans && v < .27 || Math.abs(y) < .62 && v < .2 ? noir : null; }),
    sliderscorepoint: cases(10, 4, d => d > 1 ? null : d > .62 ? noir : gris(255)),
    followpoint: mk(96, 24, q => { for (let i = 0; i < 5; i++) { q.fillStyle = 'rgba(255,255,255,' + [.25, .6, .9, .6, .25][i] + ')'; q.fillRect(6 + i * 18, 8, 8, 8); } }),
    cursor: cases(50, 3, d => d < .13 ? gris(255) : d > .42 && d < .5 ? gris(255) : d >= .5 && d < .6 ? [143, 220, 198, 255] : d >= .6 && d < .66 || d > .36 && d <= .42 ? [8, 5, 15, 170] : null),
    cursortrail: cases(16, 3, d => d < .62 ? [143, 220, 198, 200] : null),
    hit0: glyph('X', 88, '#ff5a6b'), hit50: glyph('50', 64, '#ffc94a'), hit100: glyph('100', 64, '#7ee07a'),
    lighting: mk(512, 512, q => { const g = q.createRadialGradient(256, 256, 0, 256, 256, 250); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.45, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 512, 512); }),
    'inputoverlay-key': mk(96, 96, q => { q.fillStyle = 'rgba(8,5,15,.9)'; q.fillRect(4, 4, 88, 88); q.fillStyle = '#ffffff'; q.fillRect(8, 8, 80, 80); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(8, 80, 80, 8); q.clearRect(16, 16, 64, 60); q.fillStyle = 'rgba(18,14,28,.75)'; q.fillRect(16, 16, 64, 60); }),
    'spinner-circle': cases(208, 5, (d, x, y) => { if (d > .92 || d < .8) return null; const a = (Math.atan2(y, x) / Math.PI * 20 + 40.5) % 1, g = Math.round(Math.atan2(y, x) / Math.PI * 20 + 40) % 5 === 0; return d > .88 ? gris(255, 230) : Math.abs(a - .5) < (g ? .2 : .12) && d > (g ? .8 : .84) ? gris(255, g ? 220 : 110) : null; }),
    'spinner-approachcircle': anneau(208, 5, .95, .98),
  };
  for (const ch of '0123456789') C['d' + ch] = glyph(ch, 80, '#ffffff');
  const img = {}; for (const [k, c] of Object.entries(C)) img[k] = {bm: await createImageBitmap(c), x2: true, c};
  etat.obLisse = {name: 'Lisse', img, anim: {}, url: {}, snd: {}, cols: [], overlap: 20, border: '#ffffff', track: null,
    ini: {cursorrotate: false, cursorcentre: true, cursorexpand: true, hitcircleoverlayabovenumber: true, allowsliderballtint: true, sliderballflip: false, fps: 60, keyText: '#ffffff'}};
  obOskPick();
}
obLisseMake().catch(e => console.error('skin lisse', e)); obOskLoad().catch(obErr('2445')); obOsuStyleFill().catch(obErr('2561.2'));
const RHG = {key: 'orbe', factor: .9, color: '#3fe0ff',
  get help() { const o = etat.rh?.ob; return [...(o ? [[o.st.name + ' · ' + (etat.rh.theme?.name || '') + ' · CS ' + o.cs.toFixed(1) + ' · AR ' + o.ar.toFixed(1) + ' · OD ' + o.od.toFixed(1) + ' · HP ' + o.hp.toFixed(1), '#3fe0ff']] : []),
    ...(etat.rh?.mods ? [['Mods ' + etat.rh.mods + ' · points ×' + obModMult().toFixed(2), '#ffd84a']] : []), ...(etat.rh?.var ? [['Variante ' + (etat.rh.var + 1) + ' de la map', '#b0f4ff']] : []),
    ['Clique (ou une de tes touches) quand le cercle touche l\'orbe', '#e8e0ff'], ['Glissières : suis la boule · toupies : tourne', '#c8f8ff']]; },
  chart: obChart, stars: obStars, tag: len => obStyle(len).name,
  reset() {
    if (etat.rh.starsFor !== etat.rh.notes) { etat.rh.starsFor = etat.rh.notes; etat.rh.baseStars = obStars(etat.rh.notes); }  // les étoiles de la map sans mods : elles donnent l'AR
    const o = obStatsM(etat.rh.diff, etat.rh.c.len); etat.rh.theme = depuis.obTheme(etat.rh.c.len); OB.COLS = obMod('SY') ? OB_SY : etat.rh.info?.osu?.cols?.length && $('obMapCol').value !== '0' ? etat.rh.info.osu.cols : etat.rh.theme.cols; etat.rh.notes?.forEach(n => { n.col %= OB.COLS.length; });
    Object.assign(etat.rh, {keys: new Set(), cx: etat.rh.cx ?? etat.W / 2, cy: etat.rh.cy ?? H / 2, trail: [], pops: [], ob: o, pre: o.pre, r: o.r, pk: o.pk, shake: 0, rate: obRate(), mods: obModTxt(),
      hp: 1, acN: 0, acS: 0, asR: 1, hpHist: [], hpT: -9, failed: false, errs: [], kc: {K1: 0, K2: 0, M1: 0, M2: 0}, dScore: 0, cPop: 0, lastCombo: 0, lastNow: null, menu: 0, retryAt: 0, retrying: false, rank: 0, sliding: false, spinning: 0, noSave: obMod('AT') || !!etat.rh.tuto, ai: 0, pp: 0, resT: 0, resSnd: 0, pick: null, aim: [], tl: [], tlNext: 0, run: (games.orbeRun || {})[etat.rh.info ? depuis.obKey() : ''] || null, var: etat.rh.info ? (games.orbeVar || {})[etat.rh.info.key] || 0 : 0});
    etat.rh.disc = OB.COLS.map(c => obDisc(c, etat.rh.r)); etat.rh.ghost = obDisc('#3a3058', etat.rh.r);
    obPrep(); if (obMod('FL')) [70, 58, 46].forEach(R => obFlashCnv(Math.round(R * (+$('obFlSize').value || 100) / 100)));
    if (etat.rhCtx && etat.rh.info) { obOskKit(); depuis.obSet(+$('obHs').value); if ($('obHs').value === '5') for (const s of [1, 2]) depuis.obSet(s); etat.obExtra ??= (etat.rhKit ??= rhKitMake()).extra(); }  // les sons prêts avant de jouer : rien à fabriquer pendant la partie
    obTopShow();
  },
  update() {  // 60 fois par seconde : ce qui bouge à l'écran ; le jeu lui-même se joue à chaque image de l'écran (obLogic)
    for (const s of etat.rh.sparks) { s.x += s.vx; s.y += s.vy; s.vx *= .93; s.vy *= .93; s.life--; } etat.rh.sparks = etat.rh.sparks.filter(s => s.life > 0);
    for (const p of etat.rh.pops) p.t--; etat.rh.pops = etat.rh.pops.filter(p => p.t > 0);
    if (etat.rh.shake) etat.rh.shake--;
    rhCheckEnd(rhNow());
  },
  draw() { obDraw(); if (etat.rh.replay) obRpHud(); },
  // la précision de lazer : les objets, plus les tics et retours (30) et les bouts de glissière (150) ; Classique : celle d'osu! stable, objets seulement
  acc(end) { const c = etat.rh.counts, n = c.PARFAIT + c.BIEN + c.OK + c['RATÉ'], d = end ? Math.max(n, etat.rh.notes.length) : n, k = obMod('CL') ? [0, 0, 0, 0] : etat.rh.tk || [0, 0, 0, 0], max = d * 300 + k[1] * 30 + k[3] * 150;
    return max ? (c.PARFAIT * 300 + c.BIEN * 100 + c.OK * 50 + k[0] * 30 + k[2] * 150) / max : 1; },
  grade(acc) { return obGrade(etat.rh.counts, etat.rh.notes.length, acc); },
  score(w, cb) { const v = {PARFAIT: 300, BIEN: 100, OK: 50}[w[1]] || 0; return Math.round(v + v * cb * (etat.rh.dm || 1) * obModMult() / 25); },  // la formule d'osu! : le combo d'avant, la difficulté, les mods
  hit(n, w, dt) { if (n.kind !== 'spin') obAccChk(w); if (n.kind !== 'spin') (etat.rh.he ??= []).push([n.t, Math.round(dt / etat.rh.pk * 10000) / 10]); if (obMod('PF') && w[1] !== 'PARFAIT' && etat.rh.mode === 'play') obFail(); obHp(depuis.obGain() * (w[1] === 'PARFAIT' ? 1 : w[1] === 'BIEN' ? .4 : -.1)); if (n.kind !== 'spin') { etat.rh.errs.push([performance.now(), dt / etat.rh.pk, w[3]]); obHs(n, 'head'); } },
  miss(n) { if (n && n.kind !== 'spin') obAccChk(null); if (n && n.kind !== 'spin') (etat.rh.he ??= []).push([n.t, null]); if ((obMod('SD') || obMod('PF')) && etat.rh.mode === 'play') obFail(); obHp(-(.04 + etat.rh.ob.hp * .015)); },
  hsOn: () => +$('obHs').value >= 0 && etat.rh?.mode === 'play',
  screens() {
    if (etat.rh.mode === 'ready') { obReadyDraw(); return true; }
    if (etat.rh.mode === 'pause') { obPauseDraw(); return true; }
    if (etat.rh.mode === 'resume') { obResumeDraw(); return true; }
    if (etat.rh.mode === 'fail') { obFailDraw(); return true; }
    if (etat.rh.mode === 'over') { if (etat.rh.tick - etat.rh.overAt > 20) obResults(); return true; }
    return false;
  },
  done() {  // les pp de la partie, l'historique (les statistiques), et le classement du niveau : tes 10 meilleures parties, avec leurs mods
    if (etat.rh.noSave) return;
    const c = etat.rh.counts, e0 = etat.rh.errs.map(x => x[1] * 1000), mu = e0.length ? e0.reduce((a, b) => a + b, 0) / e0.length : 0;
    etat.rh.ur = e0.length ? Math.sqrt(e0.reduce((a, b) => a + (b - mu) ** 2, 0) / e0.length) * 10 : 0;
    etat.rh.pp = etat.rh.failed ? 0 : depuis.obPP(etat.rh.sx, {acc: etat.rh.acc, n300: c.PARFAIT, n100: c.BIEN, n50: c.OK, miss: c['RATÉ'], combo: etat.rh.maxCombo, fc: etat.rh.fc, od: etat.rh.ob.od, ar: etat.rh.ob.ar, rate: etat.rh.rate, mods: etat.rh.mods.match(/../g) || []});
    const pp0 = depuis.obProfile().pp, H = gstore('orbeHist', []), a = Math.round(etat.rh.acc * 10000) / 100, played = ((etat.rh.failed ? etat.rh.failNow : etat.rh.lastEnd) - etat.rh.first) / etat.rh.rate;
    const am = etat.rh.aim.length >= 8 ? Math.round(etat.rh.aim.reduce((s0, q) => s0 + q[0], 0) / etat.rh.aim.length * 100) : null;
    H.push({ai: am, d: Date.now(), k: depuis.obKey(), n: etat.rh.info.name, df: RH_DIFFS[etat.rh.diff] || etat.rh.info.ver || 'Perso', s: etat.rh.score, a, ur: Math.round(etat.rh.ur), pp: etat.rh.pp, g: etat.rh.failed ? 'F' : etat.rh.grade, m: etat.rh.mods, f: etat.rh.failed ? 1 : 0, t: Math.max(0, Math.round(played)), c: etat.rh.maxCombo, st: Math.round(etat.rh.stars * 100) / 100, F: !etat.rh.failed && !c['RATÉ'] && etat.rh.maxCombo >= etat.rh.fc ? 1 : 0, sy: etat.rh.ob.st.name, cl: Object.values(etat.rh.kc).reduce((x, y) => x + y, 0)});
    { const had = new Map(depuis.obMedals(H.slice(0, -1)).map(m => [m.id, m.tier])); for (const m of depuis.obMedals(H)) if (m.tier > (had.get(m.id) || 0)) { toast('Médaille : ' + m.name + ' · ' + depuis.OB_TIER[m.tiers.length > 1 ? m.tier - 1 : 2][0] + ' · ' + m.desc(m.tiers[m.tier - 1])); setTimeout(() => depuis.obUi('medal'), 2200); } obTrophies(H); }
    coupeHist(H);
    if (!etat.rh.failed) { const L = (gstore('orbeTop', {})[depuis.obKey()] ??= []), e = {s: etat.rh.score, a, g: etat.rh.grade, c: etat.rh.maxCombo, x: c['RATÉ'], m: etat.rh.mods, pp: etat.rh.pp, d: H.at(-1).d};
      L.push(e); L.sort((p, q) => q.s - p.s); L.length = Math.min(L.length, 10); etat.rh.rank = L.indexOf(e) + 1;
      if (etat.rh.rank === 1) gstore('orbeRun', {})[depuis.obKey()] = {m: etat.rh.mods, r: [...etat.rh.tl, etat.rh.score]}; }  // le n° 1 : son score au fil du morceau, pour la comparaison en partie
    const hd = H.at(-1).d, pp1 = depuis.obProfile().pp, ms = etat.rh.he.filter(h => h[1] == null).map(h => Math.round(h[0] * 10) / 10);
    for (const v of depuis.OB_PPM) if (pp0 < v && pp1 >= v) setTimeout(() => toast('Palier atteint : ' + v + ' pp !'), 3200);
    obRpSave({song: typeof etat.rh.song === 'number' ? RH_SONGS[etat.rh.song].id : etat.rh.song, diff: etat.rh.diff, mods: [...etat.obModSet], key: depuis.obKey(), n: etat.rh.info.name, df: H.at(-1).df, s: etat.rh.score, a, g: etat.rh.failed ? 'F' : etat.rh.grade, c: [c.PARFAIT, c.BIEN, c.OK, c['RATÉ']], cb: etat.rh.maxCombo, fc: etat.rh.fc, pp: etat.rh.pp, d: hd, ms})
      .then(d => { if (d && etat.rh?.info && depuis.obKey() === H.at(-1)?.k) { etat.rh.rpD = d; obAnaShow(); } });
    saveGames(); obTopShow(); if (etat.rhTab === 'stats') rhList();
  },
};

  return {obHi, obPpPlan, obPpLive, obBgHi, obHiEnd, RHG};
}
