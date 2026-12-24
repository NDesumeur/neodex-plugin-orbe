// Les skins osu! (.osk) : lecture du skin.ini, import et chargement des images et des sons, et le dessin des objets, du HUD et des toupies avec le skin.
// Sorti de legacy.js : le skin choisi est dans etat (etat.obOsk, etat.obOskU).
import { obUnzip, obInflate } from './osu-lecture.js';
import { OB, obClamp, obAt, obBall, obToB } from './carte.js';

export function makeSkin(depuis) {
  const {etat, $, folder, obErr, obB64, games, saveGames, obFileBytes, OB_SY, obHdFd, obHdOn, H} = depuis;  // obSet, obPlayBuf, obApK, obNeed : lus dans C � chaque appel (d�clar�s plus bas dans legacy.js)

const OSK_ANIM = ['hitcircleoverlay', 'sliderb', 'sliderfollowcircle', 'followpoint', 'hit0', 'hit50', 'hit100', 'hit100k', 'hit300', 'hit300k', 'hit300g', 'scorebar-colour', 'play-skip', 'comboburst', 'lighting'];
const OSK_IMG = ['hitcircle', 'hitcircleoverlay', 'approachcircle', 'sliderstartcircle', 'sliderstartcircleoverlay', 'sliderendcircle', 'sliderendcircleoverlay', 'sliderb', 'sliderb-nd', 'sliderb-spec',
  'sliderfollowcircle', 'reversearrow', 'sliderscorepoint', 'followpoint', 'lighting', 'hit0', 'hit50', 'hit100', 'hit100k', 'hit300', 'hit300k', 'hit300g', 'cursor', 'cursortrail', 'cursormiddle',
  'inputoverlay-background', 'inputoverlay-key', 'scorebar-bg', 'scorebar-colour', 'scorebar-marker', 'scorebar-ki', 'scorebar-kidanger', 'scorebar-kidanger2',
  'spinner-approachcircle', 'spinner-circle', 'spinner-background', 'spinner-metre', 'spinner-top', 'spinner-middle', 'spinner-middle2', 'spinner-bottom', 'spinner-glow', 'spinner-clear', 'spinner-spin', 'spinner-rpm',
  'section-pass', 'section-fail', 'play-skip', 'play-warningarrow', 'arrow-warning', 'pause-overlay', 'fail-background', 'pause-continue', 'pause-retry', 'pause-back', 'comboburst',
  'ranking-XH', 'ranking-X', 'ranking-SH', 'ranking-S', 'ranking-A', 'ranking-B', 'ranking-C', 'ranking-D', 'menu-background',
  ...['easy', 'nofail', 'halftime', 'hardrock', 'suddendeath', 'perfect', 'doubletime', 'nightcore', 'hidden', 'flashlight', 'relax', 'relax2', 'autoplay'].map(m => 'selection-mod-' + m)];
const OSK_SETS = ['normal', 'soft', 'drum'], OSK_HS = ['hitnormal', 'hitwhistle', 'hitfinish', 'hitclap'];
const OSK_SND = [...OSK_SETS.flatMap(t => [...OSK_HS, 'slidertick', 'sliderslide'].map(h => t + '-' + h)), 'combobreak', 'failsound', 'sectionpass', 'sectionfail', 'spinnerspin', 'spinnerbonus'];
const OSK_COLS = ['#ffc000', '#00ca00', '#127cff', '#f21839'];  // les couleurs de combo d'osu! quand le skin n'en donne pas
const OSK_UI = /^(ranking-|selection-mod-|menu-background)/;  // les images que les menus d'Orbe affichent aussi
etat.obOsk = null; etat.obOskU = null; etat.obLisse = null;  // obOsk : le skin affiché (celui importé, obOskU, ou le lisse) ; ses sons viennent toujours de obOskU
const obOskPick = () => { const v = $('obSkin').value; etat.obOsk = v === 'osk' ? etat.obOskU : v === 'L' ? etat.obLisse : null; };  // {name, img: {clé: {bm, x2}}, anim: {nom: [clés]}, url: {nom: adresse}, buf: {son: AudioBuffer | null}, ini…}
function obIni(t) {  // skin.ini : [General], [Colours], [Fonts]
  const o = {cols: []}; let sec = '';
  for (const l of String(t).split(/\r?\n/)) {
    const s = l.replace(/\/\/.*$/, '').trim(), h = /^\[(\w+)\]/.exec(s); if (h) { sec = h[1].toLowerCase(); continue; }
    const i = s.indexOf(':'); if (i < 0) continue; const k = s.slice(0, i).trim().toLowerCase(), v = s.slice(i + 1).trim();
    const rgb = () => { const p = v.split(',').map(Number); return p.length >= 3 && p.slice(0, 3).every(x => x >= 0 && x <= 255) ? '#' + p.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('') : null; };
    if (sec === 'general') { const on = v !== '0' && v.toLowerCase() !== 'false';
      if (k === 'name') o.name = v; if (k === 'author') o.author = v; if (k === 'animationframerate') o.fps = +v || -1;
      if (['cursorrotate', 'cursorexpand', 'cursorcentre', 'sliderballflip', 'allowsliderballtint', 'hitcircleoverlayabovenumber', 'spinnerfadeplayfield', 'comboburstrandom', 'spinnernoblink'].includes(k)) o[k] = on; }
    if (sec === 'colours') { const m = /^combo(\d)$/.exec(k); if (m) o.cols[+m[1] - 1] = rgb();
      if (k === 'sliderborder') o.border = rgb(); if (k === 'slidertrackoverride') o.track = rgb(); if (k === 'sliderball') o.ball = rgb(); if (k === 'spinnerbackground') o.spinBg = rgb(); if (k === 'inputoverlaytext') o.keyText = rgb(); }
    if (sec === 'fonts') { const p = v.replace(/\\/g, '/');
      if (k === 'hitcircleprefix') o.prefix = p; if (k === 'hitcircleoverlap') o.overlap = +v || 0;
      if (k === 'scoreprefix') o.scorePrefix = p; if (k === 'scoreoverlap') o.scoreOverlap = +v || 0; if (k === 'comboprefix') o.comboPrefix = p; if (k === 'combooverlap') o.comboOverlap = +v || 0; }
  }
  o.cols = o.cols.filter(Boolean); return o;
}
{ const o = obIni('[General]\nName: Bleu // le nom\nCursorRotate: 0\nAnimationFramerate: 30\n[Colours]\nCombo2 : 0,0,255\nCombo1: 255,128,0\nSliderBorder: 255,255,255\nSliderBall: 1,2,3\n[Fonts]\nHitCirclePrefix: score/num\nHitCircleOverlap: 3\nScorePrefix: sc\\num\nComboOverlap: -4');
  console.assert(o.name === 'Bleu' && o.cols.join() === '#ff8000,#0000ff' && o.border === '#ffffff' && o.prefix === 'score/num' && o.overlap === 3 && o.cursorrotate === false && o.fps === 30 && o.ball === '#010203' && o.scorePrefix === 'sc/num' && o.comboOverlap === -4, 'obIni', o); }
// les chiffres des polices du skin : d pour les cercles, s pour le score, c pour le combo ; leurs signes , . % x
const OSK_CH = {',': 'comma', '.': 'dot', '%': 'percent', 'x': 'x'};
async function obOskImport(f) {
  const msg = t => { const m = $('obOskMsg'); if (m) m.textContent = t; }, z = obUnzip(await f.arrayBuffer()), keys = [...z.keys()], norm = k => k.replace(/\\/g, '/').toLowerCase();
  const idx = new Map(); for (const k of keys) { const n = norm(k); idx.set(n, k); const j = n.indexOf('/'); if (j >= 0 && !idx.has(n.slice(n.lastIndexOf('/') + 1))) idx.set(n.slice(n.lastIndexOf('/') + 1), k); }  // à la racine ou dans un dossier
  const find = (base, exts) => { base = norm(base); for (const e of exts) { const h = idx.get(base + e); if (h) return [h, e.startsWith('@2x')]; } return null; };
  const iniK = find('skin', ['.ini']), ini = obIni(iniK ? new TextDecoder().decode(await obInflate(z.get(iniK[0]))) : '');
  if (!find('hitcircle', ['@2x.png', '.png'])) throw new Error('ce skin n\'a pas d\'image de cercle (hitcircle.png)');
  msg('Lecture du skin…');
  try { for (const n of await folder.listFiles()) if (n.startsWith('osk-')) await folder.removeFile(n); } catch (e) { obErr('2110')(e); }
  const want = OSK_IMG.map(k => [k, k]), font = (p, c, chars) => chars.forEach(ch => want.push([c + ch, p + '-' + (OSK_CH[ch] || ch)]));
  font(ini.prefix || 'default', 'd', [...'0123456789']); font(ini.scorePrefix || 'score', 's', [...'0123456789,.%x']); font(ini.comboPrefix || 'score', 'c', [...'0123456789x']);
  for (const a of OSK_ANIM) for (let i = 0; i < 120 && find(a === 'sliderb' ? a + i : a + '-' + i, ['@2x.png', '.png']); i++) want.push([a === 'sliderb' ? a + i : a + '-' + i, a === 'sliderb' ? a + i : a + '-' + i]);
  const imgs = {}; let n = 0;
  for (const [k, base] of want) { const h = find(base, ['@2x.png', '.png']); if (!h || imgs[k]) continue; const file = 'osk-' + (n++) + '.png'; await folder.writeFile(file, await obB64(await obInflate(z.get(h[0])))); imgs[k] = [file, h[1]]; }
  const snd = {}; for (const s of OSK_SND) { const h = find(s, ['.wav', '.ogg', '.mp3']); if (!h) continue;
    const b = await obInflate(z.get(h[0])); if (b.length <= 100) { snd[s] = ''; continue; }  // un son vide : le skin veut le silence
    const file = 'osk-s' + (n++) + h[0].slice(h[0].lastIndexOf('.')).toLowerCase(); await folder.writeFile(file, await obB64(b)); snd[s] = file; }
  games.orbeSkin = {v: 2, name: ini.name || f.name.replace(/\.osk$/i, ''), imgs, snd, ini, cols: ini.cols, border: ini.border, track: ini.track, overlap: ini.overlap ?? -2};
  saveGames(); await obOskLoad(); $('obSkin').value = 'osk'; $('obSkin').dispatchEvent(new Event('change'));
  if (Object.values(snd).some(Boolean)) { $('obHs').value = '4'; $('obHs').dispatchEvent(new Event('change')); }
  msg('Skin « ' + games.orbeSkin.name + ' » importé : ' + Object.keys(imgs).length + ' images, ' + Object.values(snd).filter(Boolean).length + ' sons.');
}
async function obOskLoad() {  // les images du skin (gardées en mémoire), ses choix dans les menus Skin et Hitsounds
  const M = games.orbeSkin; for (const u of Object.values(etat.obOskU?.url || {})) URL.revokeObjectURL(u); etat.obOskU = null; obOskPick(); etat.obTints = new WeakMap();
  for (const s of ['obSkin', 'obHs']) $(s).querySelector('option[value="' + (s === 'obSkin' ? 'osk' : '4') + '"]')?.remove();
  $('obOskDel').hidden = !M; if (!M) return;
  const snd = Array.isArray(M.snd) ? Object.fromEntries(OSK_HS.map((h, i) => ['normal-' + h, M.snd[i]]).filter(e => e[1])) : M.snd || {};  // les skins importés avant la 1.6
  const img = {}, url = {}; for (const [k, [file, x2]] of Object.entries(M.imgs)) try { const by = await obFileBytes(file), bl = new Blob([by], {type: 'image/png'}); img[k] = {bm: await createImageBitmap(bl), x2}; if (OSK_UI.test(k)) url[k] = URL.createObjectURL(bl); } catch (e) { obErr('2129')(e); }
  if (!img.hitcircle) return;
  const anim = {}; for (const a of OSK_ANIM) { const L = []; for (let i = 0; img[a === 'sliderb' ? a + i : a + '-' + i]; i++) L.push(a === 'sliderb' ? a + i : a + '-' + i); if (L.length) anim[a] = L; }
  etat.obOskU = {...M, ini: M.ini || {}, snd, img, anim, url, buf: null, kit: null, kitP: null};
  const hasSnd = Object.values(snd).some(Boolean);
  $('obSkin').append(new Option('osu! : ' + M.name.slice(0, 24), 'osk')); if (hasSnd) $('obHs').append(new Option('osu! : ' + M.name.slice(0, 24), '4'));
  const p = games.rhythmPrefs || {}; if (p.obSkin === 'osk') $('obSkin').value = 'osk'; if (p.obHs === '4' && hasSnd) $('obHs').value = '4'; obOskPick();
}
// les sons du skin, prêts avant la partie ; un son absent prend celui d'Orbe (comme osu! prend son skin par défaut), un son vide reste muet
function obOskKit() {
  const obOsk = etat.obOskU; if (!obOsk || obOsk.kitP || !etat.rhCtx) return;
  obOsk.kitP = Promise.all(Object.entries(obOsk.snd).filter(([k]) => k !== 'applause').map(async ([k, f]) => [k, f ? await obFileBytes(f).then(b => etat.rhCtx.decodeAudioData(b)).catch(() => null) : null])).then(L => {
    obOsk.buf = Object.fromEntries(L); const def = depuis.obSet(0) || [];
    obOsk.kits = OSK_SETS.map(t => OSK_HS.map((h, i) => { const b = obOsk.buf[t + '-' + h] ?? obOsk.buf['normal-' + h]; return b === undefined ? def[i] : b; }));
    obOsk.kit = obOsk.kits[0];
  });
}
// un son du skin : true s'il l'a (même muet), pour que le jeu ne joue pas le sien
function obOskSfx(name, v = .5) { const S = etat.obOskU; if (!S || $('obHs').value !== '4' || !S.buf || !(name in S.buf)) return false; depuis.obPlayBuf(S.buf[name], v); return true; }
// une image animée : la clé de l'image à montrer (t en secondes depuis le début ; once : s'arrête sur la dernière)
function obOskA(name, t, once) { const L = etat.obOsk.anim[name]; if (!L) return name; const fps = etat.obOsk.ini.fps > 0 ? etat.obOsk.ini.fps : 60, i = Math.floor(Math.max(0, t) * fps); return L[once ? Math.min(L.length - 1, i) : i % L.length]; }
const obOskHas = name => !!(etat.obOsk?.img[name] || etat.obOsk?.anim[name]);
const obOskOn = () => (obOskPick(), !!etat.obOsk);
etat.obTints = new WeakMap();
function obTint(bm, col) {  // l'image en gris teintée de la couleur du combo (comme osu!), gardée pour les images suivantes
  let m = etat.obTints.get(bm); if (!m) etat.obTints.set(bm, m = new Map()); let c = m.get(col);
  if (!c) { c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(bm, 0, 0); m.set(col, c); }
  return c;
}
const obOskCol = n => { if (etat.obModSet.has('SY')) return OB_SY[(n.col || 0) % OB_SY.length]; const C = etat.rh?.info?.osu?.cols?.length && $('obMapCol').value !== '0' ? etat.rh.info.osu.cols : etat.obOsk?.cols?.length ? etat.obOsk.cols : OSK_COLS; return C[(n.col || 0) % C.length]; };  // celles de la map d'abord, comme dans osu!
// le compteur de touches du skin : son cadre (inputoverlay-background, couché à la verticale) et ses touches, comme dans osu!
function obTrim(e) {  // -> [x, y, l, h] : la partie visible de l'image (sans ses bords transparents), calculée une fois
  if (e.trim) return e.trim;
  const c = document.createElement('canvas'), w = c.width = e.bm.width, h = c.height = e.bm.height, q = c.getContext('2d', {willReadFrequently: true}); q.drawImage(e.bm, 0, 0);
  const d = q.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return e.trim = x1 < 0 ? [0, 0, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
function obOskKeys(K, held) {
  const kb = etat.obOsk.img['inputoverlay-key'], bg = etat.obOsk.img['inputoverlay-background'], x = etat.W - 15, y0 = 92, step = 15, B = 13;  // 4 cases de 15, une touche de 13 au plus
  if (bg) { const [sx, sy, sw, sh] = obTrim(bg); K.save(); K.translate(x, y0 + 1.5 * step + 6); K.rotate(Math.PI / 2); K.drawImage(bg.bm, sx, sy, sw, sh, -(4 * step + 4) / 2, -9, 4 * step + 4, 18); K.restore(); }  // le cadre couché, à la taille de la colonne
  const [sx, sy, sw, sh] = obTrim(kb), f = B / Math.max(sw, sh);
  ['K1', 'K2', 'M1', 'M2'].forEach((k, i) => {
    const y = y0 + i * step + 6, on = held[k], z = on ? .85 : 1, w = sw * f * z, h = sh * f * z;
    K.drawImage(on ? obTint(kb.bm, k[0] === 'K' ? etat.obOsk === etat.obLisse ? '#8fdcc6' : '#ffde00' : '#f800ff') : kb.bm, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h);
    const s = etat.rh.kc[k] ? String(etat.rh.kc[k]) : k; K.font = 'bold ' + (s.length > 3 ? 4 : s.length > 2 ? 5 : 6) + (etat.obOsk === etat.obLisse ? 'px "Pixelify Clair", "Pixelify Sans", sans-serif' : 'px sans-serif');  // un grand nombre de frappes reste dans sa touche
    K.textAlign = 'center'; K.textBaseline = 'middle'; K.fillStyle = on ? '#000000' : '#ffffff'; K.fillText(s, x, y + .5);
  });
}
function obOskImg(K, k, x, y, r, tint, rot) {  // une image du skin à la taille d'osu! : 128 pixels (256 en @2x) pour un cercle de rayon r
  const e = etat.obOsk.img[k]; if (!e) return false; const s = r / 64 / (e.x2 ? 2 : 1), w = e.bm.width * s, h = e.bm.height * s, src = tint ? obTint(e.bm, tint) : e.bm;
  if (rot) { K.save(); K.translate(x, y); K.rotate(rot); K.drawImage(src, -w / 2, -h / 2, w, h); K.restore(); } else K.drawImage(src, x - w / 2, y - h / 2, w, h);
  return true;
}
function obOskCirc(K, x, y, r, col, combo, kind = 'hitcircle', t = 0) {
  const base = etat.obOsk.img[kind] ? kind : 'hitcircle', ov = base === 'hitcircle' ? obOskA('hitcircleoverlay', t) : base + 'overlay', above = etat.obOsk.ini.hitcircleoverlayabovenumber !== false;
  obOskImg(K, base, x, y, r, col); if (!above) obOskImg(K, ov, x, y, r);
  if (combo != null) obOskDigits(K, x, y, r, combo);
  if (above) obOskImg(K, ov, x, y, r);
}
function obOskDigits(K, x, y, r, combo) {
  const ds = [...String(combo)].map(c => etat.obOsk.img['d' + c]);
  if (!ds.every(Boolean)) { K.font = 'bold ' + Math.round(r * .9) + 'px sans-serif'; K.textAlign = 'center'; K.textBaseline = 'middle'; K.fillStyle = '#ffffff'; K.fillText(String(combo), x, y); return; }
  const k = r / 64 * .8, ws = ds.map(e => e.bm.width / (e.x2 ? 2 : 1) * k), ov = etat.obOsk.overlap * k, tot = ws.reduce((a, b) => a + b, 0) - ov * (ws.length - 1);
  let cx = x - tot / 2; ds.forEach((e, i) => { const h = e.bm.height / (e.x2 ? 2 : 1) * k; K.drawImage(e.bm, cx, y - h / 2, ws[i], h); cx += ws[i] - ov; });
}
const obShade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
// le corps d'une glissière comme dans osu! : tracé à part puis posé d'un coup (les morceaux qui se croisent ne s'additionnent pas), un bord opaque,
// un fond un peu transparent qui va du bord (couleur assombrie) au milieu (éclaircie) ; gardé en mémoire une fois la glissière entière
etat.obOskScr = null;  // pendant qu'elle se dessine, la glissière est tracée sur une toile réutilisée
function obOskBody(K, n, pts, col, full, alpha) {  // le corps entier tracé une fois par glissière ; en train de se dérouler ou de se replier, il est découpé (un seul trait) au lieu d'être retracé
  const r = etat.rh.r, T = K.getTransform(), sx = T.a, sy = T.d, O = etat.rh.info?.osu || {}, border = O.border || etat.obOsk.border || '#ffffff', base = O.track || etat.obOsk.track || col, key = sx + '|' + sy + '|' + border + base + '|' + r;
  let B = n.oskB?.key === key ? n.oskB : null;
  if (!B) {
    const P = n.pts, xs = P.map(p => p[0]), ys = P.map(p => p[1]), pad = r * 1.1, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) + pad - x0, h = Math.max(...ys) + pad - y0;
    const c = document.createElement('canvas'), cw = c.width = Math.max(1, Math.ceil(w * sx)), ch = c.height = Math.max(1, Math.ceil(h * sy)), q = c.getContext('2d');
    q.setTransform(sx, 0, 0, sy, -x0 * sx, -y0 * sy); q.lineCap = q.lineJoin = 'round';
    const line = (st, lw) => { q.beginPath(); P.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.strokeStyle = st; q.lineWidth = lw; q.stroke(); };
    line('rgba(0,0,0,.25)', r * 2.04); line(border, r * 1.9);
    q.globalCompositeOperation = 'destination-out'; q.globalAlpha = .3; line('#000000', r * 1.66);  // le fond à 70 %
    q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 1;
    for (let i = 0; i < 7; i++) line(obShade(base, .91 + .59 * i / 6), r * 1.66 * (1 - i / 7));
    B = n.oskB = {key, c, x0, y0, w, h, cw, ch};
  }
  let src = B.c;
  if (!full && pts.length < 2) return;  // replié jusqu'au bout : plus rien
  if (!full) {  // la partie visible : le corps entier gardé seulement sous le trait du morceau voulu
    src = etat.obOskScr ??= document.createElement('canvas'); if (src.width < B.cw || src.height < B.ch) { src.width = Math.max(src.width, B.cw); src.height = Math.max(src.height, B.ch); }
    const q = src.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, B.cw, B.ch); q.drawImage(B.c, 0, 0);
    q.globalCompositeOperation = 'destination-in'; q.setTransform(sx, 0, 0, sy, -B.x0 * sx, -B.y0 * sy); q.lineCap = q.lineJoin = 'round'; q.lineWidth = r * 2.1; q.strokeStyle = '#000';
    q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.stroke(); q.globalCompositeOperation = 'source-over';
  }
  K.globalAlpha = alpha; K.drawImage(src, 0, 0, B.cw, B.ch, OB.X0 + B.x0, OB.Y0 + B.y0, B.w, B.h); K.globalAlpha = 1;
}
function obOskSlider(K, n, now, after, col) {  // le corps tracé net (bord et fond aux couleurs du skin), les tics, la flèche de retour, la boule et le cercle de suivi
  const r = etat.rh.r, X = OB.X0, Y = OB.Y0, pre = etat.rh.pre, end = n.t + n.len; if (now > end + .2) { n.oskB = null; return; }  // finie : son image est rendue à la mémoire
  const grow = $('obSnIn').value === '0' ? 1 : obClamp((now - (n.t - pre)) / (pre * .45), 0, 1), out = now > end ? 1 - (now - end) / .2 : 1;
  const a = obHdFd(n) ? obClamp((now - (n.t - pre)) / (pre * .4), 0, 1) * obClamp(1 - (now - (n.t - pre * .6)) / (pre * .6 + n.len), 0, 1) : obClamp((now - (n.t - pre)) / (.4 * Math.min(1, pre / .45)), 0, 1);
  const L = n.pts.at(-1)[2] * grow; let pts = n.pts.filter(p => p[2] <= L), full = grow >= 1; pts.push(obAt(n.pts, grow));
  if (after > 0 && n.reps === 1 && $('obSnOut').value !== '0') { const f = obClamp(after / n.len, 0, 1), L0 = n.pts.at(-1)[2] * f; pts = [obAt(n.pts, f), ...n.pts.filter(p => p[2] > L0)]; full = false; }  // replié derrière la boule (dernier passage)
  obOskBody(K, n, pts, col, full, a * out); if (now > end) return;
  if (etat.obOsk.img.sliderendcircle && grow >= 1) { const [ex, ey] = obBall(n, n.t + n.len); K.globalAlpha = a; obOskImg(K, 'sliderendcircle', X + ex, Y + ey, r, col); obOskImg(K, 'sliderendcircleoverlay', X + ex, Y + ey, r); K.globalAlpha = 1; }
  K.globalAlpha = a; const pass = after < 0 ? 0 : Math.floor(obClamp(after / n.len, 0, .999) * n.reps);
  for (const p of n.parts) if (p.kind === 'tick' && p.t > now && Math.floor((p.t - n.t) / n.len * n.reps) === pass) { const [x, y] = obBall(n, p.t); if (!obOskImg(K, 'sliderscorepoint', X + x, Y + y, r)) { K.fillStyle = '#ffffff'; K.beginPath(); K.arc(X + x, Y + y, r * .12, 0, 7); K.fill(); } }
  const rep = n.parts.find(p => p.kind === 'rep' && p.t > now);
  if (rep && grow >= 1) { const [x, y] = obBall(n, rep.t), [bx, by] = obBall(n, rep.t + n.len / n.reps * .1), bf = (obToB(etat.rh.c, now) % 1 + 1) % 1; obOskImg(K, 'reversearrow', X + x, Y + y, r * (1 + .15 * (1 - bf)), null, Math.atan2(by - y, bx - x)); }
  K.globalAlpha = 1; if (after < 0) return;
  const [bx, by] = obBall(n, now), x = X + bx, y = Y + by, k = obClamp((performance.now() - (n.trkAt || 0)) / 150, 0, 1);
  const [nx, ny] = obBall(n, Math.min(end, now + .02)), dir = (Math.atan2(ny - by, nx - bx) || 0) + Math.PI,  /* comme lazer : l’image de la boule regarde vers la gauche */ I = etat.obOsk.ini, back = I.sliderballflip !== false && Math.floor(obClamp(after / n.len, 0, .999) * n.reps) % 2 === 1;
  const ball = etat.obOsk.anim.sliderb ? obOskA('sliderb', after * obClamp(n.pts.at(-1)[2] * n.reps / n.len / 100, .5, 3)) : etat.obOsk.img.sliderb ? 'sliderb' : null, tint = I.allowsliderballtint ? col : I.ball || null;
  if (ball) { obOskImg(K, 'sliderb-nd', x, y, r, '#000000', dir); K.save(); K.translate(x, y); if (back) K.scale(1, -1); K.translate(-x, -y); obOskImg(K, ball, x, y, r, tint, back ? -dir : dir); K.restore(); obOskImg(K, 'sliderb-spec', x, y, r); }
  else obOskImg(K, 'hitcircle', x, y, r, col);
  if (n.trk || (n.trkAt && k < 1)) { K.globalAlpha = n.trk ? 1 : 1 - k; obOskImg(K, obOskA('sliderfollowcircle', after), x, y, r * (n.trk ? .5 + .5 * (1 - (1 - k) ** 2) : 1 + .2 * k)); K.globalAlpha = 1; }
}
function obOskNote(K, n, now, after, fade, jx) {  // un objet avec le skin : comme dans le terrain en pixels, mais avec les images du skin
  const r = etat.rh.r, col = obOskCol(n), hd = obHdOn(n), x = OB.X0 + n.x + jx, y = OB.Y0 + n.y;
  if (n.kind === 'slide') obOskSlider(K, n, now, after, col);
  const gone = n.judged && !n.missed;
  const kind = n.kind === 'slide' && etat.obOsk.img.sliderstartcircle ? 'sliderstartcircle' : 'hitcircle', since = now - (n.t - etat.rh.pre);
  const bu = etat.obModSet.has('BU'), hd2 = bu ? .8 : .24;
  if (gone && n.hitAt != null && now - n.hitAt < hd2) { const k = (now - n.hitAt) / hd2; K.globalAlpha = (bu ? .6 : .8) * (1 - k) * (hd ? .5 : 1); obOskCirc(K, x, y - (bu ? 16 * k : 0), r * (1 + (bu ? 1.2 : .4) * k), col, null, kind, since); K.globalAlpha = 1; }
  if (gone && n.hitAt != null && now - n.hitAt < .6 && obOskHas('lighting') && !hd && $('obLight').value !== '0') { const k = (now - n.hitAt) / .6; K.save(); K.globalCompositeOperation = 'lighter'; K.globalAlpha = 1 - k; obOskImg(K, obOskA('lighting', now - n.hitAt, true), x, y, r * (1 + .5 * k), col); K.restore(); }
  if (gone || (n.missed && after > .3)) return;
  K.globalAlpha = n.missed ? .45 * (1 - after / .3) : fade; if (K.globalAlpha > .01 && !etat.obModSet.has('TC')) obOskCirc(K, x, y, r, n.missed ? '#505060' : col, n.combo, kind, since);
  if (!n.missed && after < 0 && !hd) { K.globalAlpha = obClamp((now - (n.t - etat.rh.pre)) / (etat.rh.pre * .5), 0, 1) * .9; obOskImg(K, 'approachcircle', x, y, r * depuis.obApK(-after / etat.rh.pre), col); }
  K.globalAlpha = 1;
}
// un nombre avec une police du skin (s : score, c : combo) ; align 'left' | 'right' | 'center' ; renvoie sa hauteur
function obOskNum(K, pre, text, x, y, k, align = 'left', ov = 0) {
  const L = [...text].map(c => etat.obOsk.img[pre + c]).filter(Boolean); if (!L.length) return 0;
  const ws = L.map(e => e.bm.width / (e.x2 ? 2 : 1) * k), w = ws.reduce((a, b) => a + b, 0) - ov * k * (L.length - 1), h = Math.max(...L.map(e => e.bm.height / (e.x2 ? 2 : 1) * k));
  let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; L.forEach((e, i) => { K.drawImage(e.bm, cx, y, ws[i], e.bm.height / (e.x2 ? 2 : 1) * k); cx += ws[i] - ov * k; });
  return h;
}
// une image du skin à l'échelle de l'écran d'osu! (768 de haut) : x, y = son coin (ax, ay : 0 coin, .5 milieu, 1 autre bord)
function obOskPut(K, key, x, y, k, ax = 0, ay = 0, tint, w0) {
  const e = etat.obOsk.img[key]; if (!e) return null; const w = (w0 ?? e.bm.width) / (e.x2 ? 2 : 1) * k, h = e.bm.height / (e.x2 ? 2 : 1) * k, sw = w0 ?? e.bm.width;
  K.drawImage(tint ? obTint(e.bm, tint) : e.bm, 0, 0, sw, e.bm.height, x - w * ax, y - h * ay, w, h); return [w, h];
}
const obOskPauseOn = () => obOskOn() && ['pause-continue', 'pause-retry', 'pause-back'].every(k => etat.obOsk.img[k]);
function obOskHud(K) {
  const S = etat.rh.skHud, k = H / 768, I = etat.obOsk.ini, t = performance.now();
  if (S && ['play', 'pause', 'resume', 'fail'].includes(etat.rh.mode)) {
    // la vie : le fond, la couleur coupée à la vie qui reste, le marqueur (nouveau style) ou ki (ancien style) au bout
    if (S.hp != null && (etat.obOsk.img['scorebar-bg'] || obOskHas('scorebar-colour'))) {
      obOskPut(K, 'scorebar-bg', 0, 0, k);
      const nw = !!etat.obOsk.img['scorebar-marker'], [fx, fy] = nw ? [12, 12.5] : [4.8, 16], key = obOskA('scorebar-colour', t / 1000), e = etat.obOsk.img[key];
      if (e) { const full = e.bm.width; obOskPut(K, key, fx * k, fy * k, k, 0, 0, null, Math.max(1, full * S.hp)); const ex = fx * k + full * S.hp / (e.x2 ? 2 : 1) * k, ey = fy * k + e.bm.height / (e.x2 ? 2 : 1) * k / 2;
        const ki = nw ? 'scorebar-marker' : S.hp < .2 && etat.obOsk.img['scorebar-kidanger2'] ? 'scorebar-kidanger2' : S.hp < .5 && etat.obOsk.img['scorebar-kidanger'] ? 'scorebar-kidanger' : 'scorebar-ki'; obOskPut(K, ki, ex, ey, k, .5, .5); }
    }
    // le score, la précision, le combo
    if (etat.obOsk.img.s0) { const h = obOskNum(K, 's', String(S.score).padStart(8, '0'), etat.W - 4, 3, k * .9, 'right', I.scoreOverlap || 0); obOskNum(K, 's', (S.acc * 100).toFixed(2) + '%', etat.W - 4, 5 + h, k * .55, 'right', I.scoreOverlap || 0); }
    if (etat.obOsk.img.c0 && S.combo > 0) { const c = String(S.combo) + 'x', e = etat.obOsk.img.c0, hh = e.bm.height / (e.x2 ? 2 : 1) * k * (S.pop ? 1.1 : 1); obOskNum(K, 'c', c, 4, H - 4 - hh, k * (S.pop ? 1.1 : 1), 'left', I.comboOverlap || 0); }
    // passer l'intro, en bas à droite
    if (etat.rh.skSkip) { const key = obOskA('play-skip', t / 1000); obOskPut(K, key, etat.W, H, k, 1, 1); }
    // les pauses du morceau : réussie ou non, puis les flèches avant la reprise
    if (etat.rh.skMark) obOskPut(K, etat.rh.skMark, etat.W / 2, H / 2, k, .5, .5);
    if (etat.rh.skArrows) { const a = etat.obOsk.img['play-warningarrow'] ? 'play-warningarrow' : 'arrow-warning';
      for (const yy of [H / 2 - 40, H / 2 + 40]) { obOskPut(K, a, 30, yy, k, .5, .5); K.save(); K.translate(etat.W - 30, yy); K.scale(-1, 1); obOskPut(K, a, 0, 0, k, .5, .5); K.restore(); } }
    // comboburst : entre par le côté en 0,3 s, reste, puis s'efface
    if (etat.rh.burst) { const T = (t - etat.rh.burst.t) / 1000; if (T > 1.3) etat.rh.burst = null; else { const e = etat.obOsk.img[etat.rh.burst.img]; if (e) { const w = e.bm.width / (e.x2 ? 2 : 1) * k, sl = obClamp(T / .3, 0, 1);
      K.globalAlpha = T > .9 ? 1 - (T - .9) / .4 : 1; K.save(); if (etat.rh.burst.right) { K.translate(etat.W, 0); K.scale(-1, 1); } obOskPut(K, etat.rh.burst.img, -w + w * (1 - (1 - sl) ** 3), H, k, 0, 1); K.restore(); K.globalAlpha = 1; } } }
  }
  // la pause : le fond du skin et ses trois boutons, à la place de ceux d'Orbe (mêmes endroits pour la souris)
  if (etat.rh.mode === 'pause' && obOskPauseOn()) {
    if (etat.obOsk.img['pause-overlay']) { const e = etat.obOsk.img['pause-overlay'], z = Math.max(etat.W / e.bm.width, H / e.bm.height); K.drawImage(e.bm, (etat.W - e.bm.width * z) / 2, (H - e.bm.height * z) / 2, e.bm.width * z, e.bm.height * z); }
    else { K.fillStyle = 'rgba(0,0,0,.75)'; K.fillRect(0, 0, etat.W, H); }
    ['pause-continue', 'pause-retry', 'pause-back'].forEach((key, i) => { const e = etat.obOsk.img[key], on = etat.rh.menu === i, z = Math.min(140 / e.bm.width, 26 / e.bm.height) * (on ? 1.08 : 1);
      K.globalAlpha = on ? 1 : .7; K.drawImage(e.bm, etat.W / 2 - e.bm.width * z / 2, 92 + i * 30 + 11 - e.bm.height * z / 2, e.bm.width * z, e.bm.height * z); }); K.globalAlpha = 1;
  }
  // pas d'écran d'échec du skin : Orbe a son propre écran de résultats
}
// la toupie du skin : nouveau style (spinner-top…) ou ancien (spinner-circle…) ; false s'il n'en a pas
function obOskSpin(K, n, now) {
  const I = etat.obOsk.img, nw = I['spinner-top']?.bm.width > 1, old = !nw && !!(I['spinner-circle'] || I['spinner-background']); if (!nw && !old) return false;
  const cx = OB.X0 + OB.PW / 2, cy = OB.Y0 + OB.PH / 2, k = H / 768, left = obClamp((n.t + n.len - now) / n.len, 0, 1), f = obClamp(depuis.obNeed(n) > 0 ? (n.spun || 0) / depuis.obNeed(n) : 1, 0, 1), a = n.spun || 0;
  K.globalAlpha = obClamp((now - (n.t - etat.rh.pre)) / (etat.rh.pre * .5), 0, 1) * (n.judged ? obClamp(1 - (now - n.t - n.len) / .3, 0, 1) : 1); const A = K.globalAlpha;
  const rot = (key, ang, tint, z = 1) => { const e = I[key]; if (!e) return; const w = e.bm.width / (e.x2 ? 2 : 1) * k * z, h = e.bm.height / (e.x2 ? 2 : 1) * k * z; K.save(); K.translate(cx, cy); K.rotate(ang); K.drawImage(tint ? obTint(e.bm, tint) : e.bm, -w / 2, -h / 2, w, h); K.restore(); };
  if (nw) {
    if (I['spinner-glow']) { K.save(); K.globalCompositeOperation = 'lighter'; K.globalAlpha = A * f; rot('spinner-glow', 0, '#0397ff'); K.restore(); K.globalAlpha = A; }
    rot('spinner-bottom', a * .2); rot('spinner-top', a * .5); rot('spinner-middle2', 0);
    const gb = Math.round(255 * left).toString(16).padStart(2, '0'); rot('spinner-middle', 0, '#ff' + gb + gb);  // de blanc à rouge à mesure que le temps passe
  } else {
    if (I['spinner-background']) { const e = I['spinner-background'], w = e.bm.width / (e.x2 ? 2 : 1) * k, h = e.bm.height / (e.x2 ? 2 : 1) * k; K.drawImage(etat.obOsk.ini.spinBg ? obTint(e.bm, etat.obOsk.ini.spinBg) : e.bm, cx - w / 2, cy - h / 2, w, h); }
    if (I['spinner-metre']) { const e = I['spinner-metre'], w = e.bm.width / (e.x2 ? 2 : 1) * k, h = e.bm.height / (e.x2 ? 2 : 1) * k, sh = e.bm.height * (1 - Math.floor(f * 10) / 10);
      K.drawImage(e.bm, 0, sh, e.bm.width, e.bm.height - sh, cx - w / 2, cy - h / 2 + h * (sh / e.bm.height), w, h - h * (sh / e.bm.height)); }
    rot('spinner-circle', a);
  }
  if (now >= n.t && I['spinner-approachcircle']) rot('spinner-approachcircle', 0, null, Math.max(.02, left));
  if (now < n.t + .6 && I['spinner-spin']) obOskPut(K, 'spinner-spin', cx, cy + 150 * k, k, .5, .5);
  if (f >= 1 && I['spinner-clear']) obOskPut(K, 'spinner-clear', cx, cy - 120 * k, k, .5, .5);
  if (now >= n.t && I['spinner-rpm']) { const sz = obOskPut(K, 'spinner-rpm', cx, H, k, .5, 1); if (sz && etat.obOsk.img.s0) obOskNum(K, 's', String(Math.round(n.rpm || 0)), cx + sz[0] / 2 - 8 * k, H - sz[1] + 4 * k, k * .7, 'right'); }
  K.globalAlpha = 1; return true;
}

  return {OSK_HS, OSK_UI, obOskPick, obOskImport, obOskLoad, obOskKit, obOskSfx, obOskA, obOskHas, obOskOn, obOskCol, obOskKeys, obOskImg, obOskNote, obOskPauseOn, obOskHud, obOskSpin};
}
