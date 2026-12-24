// Les images préparées d'avance : skins d'Orbe, disques, anneaux, glissières, thèmes et fonds, et la taille du canevas. Sorti de legacy.js.
import { OB, obClamp, obAt } from './carte.js';
import { seeded } from './engine/songs.js';

export function makeDecor(depuis) {
  const {$, etat, px, cnv, obOskPick, H, cv} = depuis;

function obTrail(col, k, dots) {  // la traînée : un trait continu (ou des points espacés) qui s'efface
  const md = +$('obTrail').value; if (md === 2) return; if (md === 1) dots = false;
  const t = etat.rh.trail.map(([x, y]) => [etat.obCX + (x - etat.obCX) / etat.obCurS, etat.obCY + (y - etat.obCY) / etat.obCurS]);  // le curseur agrandi : la traînée reste à sa vraie place
  for (let i = 1; i < t.length; i++) { const [ax, ay] = t[i - 1], [bx, by] = t[i], n = dots ? 1 : Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5)); etat.g.globalAlpha = i / t.length * k;
    for (let j = 0; j < n; j++) px(etat.g, col, ax + (bx - ax) * j / n - 1, ay + (by - ay) * j / n - 1, dots ? 3 : 2, dots ? 3 : 2); }
  etat.g.globalAlpha = 1;
}
const OB_SKINS = [
  {name: 'Classique', trail: 8, pix: (col, d, r, x, y, c) => d > r - .7 ? '#05010b' : d > r - 2.6 ? '#ffffff' : d > r - 3.6 ? '#05010b' : (x - c) + (y - c) < -r * .4 ? prShade(col, 1.35) : (x + y) % 2 && d > r * .55 ? prShade(col, .8) : col,
    cur(x, y, down) { obTrail('#ffd84a', .5, true); const cr = down ? 4 : 5; etat.g.drawImage(obRing('#ffd84a', cr), Math.round(x - cr - 1), Math.round(y - cr - 1)); px(etat.g, '#ffffff', x - 1, y - 1, 2, 2); }},
  {name: 'Épuré', trail: 16, pix: (col, d, r) => d > r - 1.6 ? '#ffffff' : prShade(col, .55), num: '#ffffff', ap: '#ffffff',  // à plat, fin bord blanc, longue traînée nette
    cur(x, y, down) { obTrail('#ffffff', .45); const cr = down ? 2 : 3; etat.g.drawImage(obRing('#ffffff', cr), Math.round(x - cr - 1), Math.round(y - cr - 1)); px(etat.g, '#ffffff', x - 1, y - 1, 3, 3); }},
  {name: 'Néon', trail: 10, pix: (col, d, r) => d > r - .7 ? '#000000' : d > r - 2.4 ? col : d > r - 4.2 ? prShade(col, .45) : '#0a0614',  // anneau lumineux sur un centre noir
    cur(x, y, down) { obTrail('#3fe0ff', .7); const cr = down ? 5 : 7; etat.g.drawImage(obRing('#3fe0ff', cr), Math.round(x - cr - 1), Math.round(y - cr - 1)); etat.g.drawImage(obRing('#ffffff', 2), Math.round(x - 3), Math.round(y - 3)); }},
  {name: 'Contraste', trail: 0, pix: (col, d, r) => d > r - .7 ? '#000000' : d > r - 3.2 ? '#ffffff' : d > r - 4.4 ? col : '#101014', num: '#ffffff', ap: '#ffffff',  // très lisible : bord blanc épais, une fine bague de couleur ; viseur en croix
    cur(x, y, down) { const L = down ? 4 : 6; px(etat.g, '#000000', x - L - 1, y - 2, 2 * L + 3, 4); px(etat.g, '#000000', x - 2, y - L - 1, 4, 2 * L + 3); px(etat.g, '#ffffff', x - L, y - 1, 2 * L + 1, 2); px(etat.g, '#ffffff', x - 1, y - L, 2, 2 * L + 1); px(etat.g, '#ff3a4a', x - 1, y - 1, 2, 2); }},
  {name: 'Aube', trail: 12, pix: (col, d, r) => d > r - .7 ? '#2a1020' : d > r - 2.2 ? '#ffe8d0' : d < r * .5 ? prShade(col, 1.3) : col, num: '#2a1020',  // doux et chaud, centre clair
    cur(x, y, down) { obTrail('#ffb070', .6, true); const cr = down ? 3 : 4; etat.g.drawImage(obDisc('#ff9a4a', cr), Math.round(x - cr - 1), Math.round(y - cr - 1)); }},
];
const obSk = () => OB_SKINS[+$('obSkin').value] || OB_SKINS[0];
const obDiscs = new Map();
function obDisc(col, r) {
  const sk = obSk(), key = sk.name + col + r; if (obDiscs.has(key)) return obDiscs.get(key);
  const d0 = cnv(2 * r + 3, 2 * r + 3, b => { const c = r + 1;
    for (let y = 0; y < 2 * r + 3; y++) for (let x = 0; x < 2 * r + 3; x++) { const d = Math.hypot(x - c, y - c); if (d <= r + .5) px(b, sk.pix(col, d, r, x, y, c), x, y); } });
  obDiscs.set(key, d0); return d0;
}
$('obSkin').addEventListener('change', () => { obOskPick(); if (etat.rh?.r) { etat.rh.disc = OB.COLS.map(c => obDisc(c, etat.rh.r)); etat.rh.ghost = obDisc('#3a3058', etat.rh.r); } });  // changée hors partie : prise tout de suite
const obRings = new Map();
function obRing(col, r) {  // un anneau d'épaisseur 1 (le cercle d'approche, le cercle de suivi, la toupie)
  r = Math.max(2, Math.round(r)); const k = col + r; if (obRings.has(k)) return obRings.get(k);
  const s = cnv(2 * r + 3, 2 * r + 3, b => { const c = r + 1; for (let y = 0; y < 2 * r + 3; y++) for (let x = 0; x < 2 * r + 3; x++) { const d = Math.hypot(x - c, y - c); if (Math.abs(d - r) < .75) px(b, col, x, y); else if (Math.abs(d - r - 1) < .5) px(b, '#05010b', x, y); } });
  obRings.set(k, s); return s;
}
const prShade = (c, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
// le corps d'une glissière : un tube sombre bordé de blanc. Il se déroule de la tête vers le bout pendant que la glissière apparaît (comme dans osu!),
// puis il est gardé tout prêt
const obStamps = new Map();
function obStamp(col, r) {
  const k = col + r; if (obStamps.has(k)) return obStamps.get(k);
  const s = cnv(2 * r + 1, 2 * r + 1, b => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * .8) px(b, col, r + i, r + j); });
  obStamps.set(k, s); return s;
}
etat.obScr = null;
function obScratch(w, h) {  // une toile de travail réutilisée (pas une nouvelle à chaque image)
  if (!etat.obScr || etat.obScr.width < w || etat.obScr.height < h) etat.obScr = cnv(Math.max(w, etat.obScr?.width || 0), Math.max(h, etat.obScr?.height || 0), () => {});
  etat.obScr.getContext('2d').clearRect(0, 0, etat.obScr.width, etat.obScr.height); return etat.obScr;
}
function obTube(n, grow, alpha) {
  const r = etat.rh.r, pad = r + 2;
  if (!n.box) { const xs = n.pts.map(p => p[0]), ys = n.pts.map(p => p[1]), x0 = Math.floor(Math.min(...xs) - pad), y0 = Math.floor(Math.min(...ys) - pad); n.box = {x0, y0, w: Math.ceil(Math.max(...xs) - x0 + pad), h: Math.ceil(Math.max(...ys) - y0 + pad)}; }
  const {x0, y0, w, h} = n.box, full = grow >= 1;
  if (!(full && n.body)) {
    const c = full ? cnv(w, h, () => {}) : obScratch(w, h), b = c.getContext('2d'), L = n.pts.at(-1)[2] * obClamp(grow, 0, 1), pts = n.pts.filter(p => p[2] <= L);
    pts.push(obAt(n.pts, grow));
    for (const [col, rr] of [['#05010b', r], ['#e8e0ff', r - 1], [prShade(OB.COLS[n.col], .3), r - 3]]) { const s = obStamp(col, rr); for (const [x, y] of pts) b.drawImage(s, Math.round(x - x0 - rr), Math.round(y - y0 - rr)); }
    if (!full) { etat.g.globalAlpha = alpha; etat.g.drawImage(c, 0, 0, w, h, OB.X0 + x0, OB.Y0 + y0, w, h); etat.g.globalAlpha = 1; return; }
    n.body = c;
  }
  etat.g.globalAlpha = alpha; etat.g.drawImage(n.body, OB.X0 + x0, OB.Y0 + y0); etat.g.globalAlpha = 1;
}
// les thèmes du terrain, tirés du morceau (le même à toutes ses difficultés) : couleurs des orbes, fond tramé, étoiles, cadre
const OB_THEMES = [
  {name: 'Nuit', bg: '#05030d', dot: '#0b0820', stars: ['#5a4a8a', '#221a44'], frame: '#1a1438', cols: ['#ff4fa8', '#3fe0ff', '#ffd84a', '#7ee07a']},
  {name: 'Océan', bg: '#020a14', dot: '#06182a', stars: ['#3a8ab0', '#0e2a40'], frame: '#0e3050', cols: ['#3fe0ff', '#5affc8', '#ffffff', '#4a8aff']},
  {name: 'Braise', bg: '#120404', dot: '#220a06', stars: ['#c8641a', '#3a140a'], frame: '#3a140a', cols: ['#ff8a3a', '#ffd84a', '#ff4a5a', '#fff4a0']},
  {name: 'Forêt', bg: '#030d06', dot: '#08200e', stars: ['#5aff9a', '#14361e'], frame: '#14361e', cols: ['#7ee07a', '#d8ff6a', '#3fe0c8', '#ffd84a']},
  {name: 'Bonbon', bg: '#12040e', dot: '#24081c', stars: ['#ff8ad8', '#3a1030'], frame: '#3a1030', cols: ['#ff4fa8', '#ffb0d8', '#b46aee', '#ffffff']},
  {name: 'Glace', bg: '#0a0e18', dot: '#141c2c', stars: ['#c8d8ff', '#283450'], frame: '#283450', cols: ['#c8f8ff', '#9db4ff', '#ffffff', '#7fe0ee']},
  {name: 'Neige', bg: '#0c1020', dot: '#1a2238', stars: ['#ffffff', '#5a6a90'], frame: '#2a3450', cols: ['#ffffff', '#9de0ff', '#ffb0d8', '#c8ffda']},
  {name: 'Néon', bg: '#0a0218', dot: '#2a0a48', stars: ['#ff4fd8', '#3a1060'], frame: '#4a1478', cols: ['#ff4fd8', '#3fe0ff', '#b46aee', '#ffd84a']},
  {name: 'Dunes', bg: '#140c04', dot: '#2a1a08', stars: ['#ffd08a', '#3a2610'], frame: '#4a3014', cols: ['#ffb04a', '#ffe08a', '#ff7a4a', '#7fe0ee']},
  {name: 'Aurore', bg: '#030a10', dot: '#0a2a24', stars: ['#9affc8', '#1a3040'], frame: '#14404a', cols: ['#5affc8', '#b46aee', '#7ee07a', '#3fe0ff']},
];
const obTheme = len => OB_THEMES[seeded(Math.round(len * 1000) ^ 0x7a31)() * OB_THEMES.length | 0];
const obBgs = new Map();
// le fond d'Orbe : volontairement calme. Un ciel tramé très sombre, quelques étoiles en haut, l'horizon d'une planète éclairé en bas ; rien au milieu, là où l'on vise.
// .full : la même image en 480 × 270, pour le moteur et le plein écran (4 points de l'écran par pixel en 1080p)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const obCiel = T => cnv(480, 270, b => {
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, c, k) => a.map((v, i) => v + (c[i] - v) * k), nuit = rgb(T.bg), fond = rgb(T.dot), lueur = rgb(T.frame), bord = mix(rgb(T.stars[0]), lueur, .35);
  const tons = [nuit, mix(nuit, fond, .5), fond, mix(fond, lueur, .55), lueur, mix(lueur, bord, .4)], im = b.createImageData(480, 270), R = 620, cy = 222 + R;
  for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
    const d = Math.hypot(x - 240, y - cy) - R, cote = 1 - Math.min(1, Math.abs(x - 300) / 300), i = (y * 480 + x) * 4;  // d : la distance au bord de la planète ; la lumière vient d'un peu à droite
    let c; if (d < 0) c = d > -1.5 ? mix(lueur, bord, .25 + .75 * cote) : tons[Math.min(1, Math.floor(Math.max(0, 1 + d / 26) * cote * 1.4 + BAYER[(y & 3) * 4 + (x & 3)]))];
    else { const v = .4 + 1.5 * (y / 270) ** 2 + 2.6 * cote * Math.exp(-d / 20); c = tons[Math.min(5, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)]))]; }
    im.data.set([...c.map(Math.round), 255], i); }
  b.putImageData(im, 0, 0);
  const r = seeded(31); for (let i = 0; i < 70; i++) px(b, r() < .2 ? T.stars[0] : T.stars[1], Math.floor(r() * 480), Math.floor(r() ** 1.5 * 190));
});
const obBg = T => { if (!obBgs.has(T)) { const full = obCiel(T), c = cnv(etat.W, H, b => { b.imageSmoothingEnabled = false; const k = Math.max(etat.W / 480, H / 270); b.drawImage(full, (etat.W - 480 * k) / 2, (H - 270 * k) / 2, 480 * k, 270 * k); }); c.full = full; obBgs.set(T, c); } return obBgs.get(T); };
// la lampe (FL) : tout est noir sauf un rond autour du curseur, au bord tramé ; il rapetisse à 100 puis 200 de combo
const obFlash = new Map();
function obFlashCnv(R) {
  if (obFlash.has(R)) return obFlash.get(R);
  const B = [[0, 2], [3, 1]], c = cnv(2 * etat.W, 2 * H, b => {
    const im = b.createImageData(2 * etat.W, 2 * H), d = im.data;
    for (let y = 0; y < 2 * H; y++) for (let x = 0; x < 2 * etat.W; x++) { const q = (Math.hypot(x - etat.W, y - H) - R) / 8; d[(y * 2 * etat.W + x) * 4 + 3] = q >= 1 || q > 0 && q > (B[y & 1][x & 1] + .5) / 4 ? 255 : 0; }
    b.putImageData(im, 0, 0);
  });
  obFlash.set(R, c); return c;
}
function obLine(x0, y0, x1, y1, col, w = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) px(etat.g, col, x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n - (w >> 1), w, w); }
function obArrow(x, y, ang, s, col) { for (const k of [-.7, .7]) obLine(x, y, x - Math.cos(ang + k) * 5 * s, y - Math.sin(ang + k) * 5 * s, col, 2); }  // une flèche (chevron) qui pointe vers ang
const obMark = (ok, x, y) => ok ? (obLine(x - 9, y, x - 3, y + 7, '#7ee07a', 3), obLine(x - 3, y + 7, x + 10, y - 8, '#7ee07a', 3)) : (obLine(x - 8, y - 8, x + 8, y + 8, '#ff4a5a', 3), obLine(x + 8, y - 8, x - 8, y + 8, '#ff4a5a', 3));
// le fond de la map (ou du thème), flouté au réglage « Flou du fond » ; gardé tant que l'image et le réglage ne changent pas
etat.obBgC = null;
// la toile élargie (400 × 240) pour toutes les maps : le terrain reste au milieu et le compteur de touches s'en éloigne
function obWide(on, w0) {
  const w = on && w0 ? w0 : on ? Math.max(320, Math.min(480, Math.round(H * (screen.width || 16) / (screen.height || 9) / 2) * 2)) : 320; if (etat.W === w) return;  // en large : la forme de l'écran, pour remplir le plein écran sans bandes noires
  etat.W = w; cv.width = etat.W * etat.rhK; cv.height = H * etat.rhK; etat.g.imageSmoothingEnabled = false; etat.g.setTransform(etat.rhK, 0, 0, etat.rhK, 0, 0); cv.style.aspectRatio = etat.W + '/' + H; cv.classList.toggle('wide', on); OB.X0 = (etat.W - OB.PW) / 2;
  try { obBgs.clear(); etat.obBgC = null; } catch {}  // au démarrage, ces caches ne sont peut-être pas encore déclarés
}
etat.obFitK = ''; const obProf = [];
function obFit() {  // en partie : la largeur suit la forme de la vue, la toile est posée entière au milieu
  const p = cv.parentElement; if (!p || !cv.closest('.obPlay')) { if (cv.style.translate) cv.style.translate = ''; return; } const bw = p.clientWidth, bh = p.clientHeight; if (!bw || !bh || etat.obFitK === bw + 'x' + bh + 'x' + etat.W) return;
  const w = Math.max(320, Math.min(480, Math.round(H * bw / bh / 2) * 2)); if (w !== etat.W) obWide(true, w);
  const sc = (+$('obScale').value || 100) / 100, k = Math.min(bw / etat.W, bh / H) * sc; cv.style.setProperty('--obw', Math.floor(etat.W * k) + 'px'); cv.style.setProperty('--obh', Math.floor(H * k) + 'px');
  cv.style.translate = sc < 1 ? Math.round(+$('obPosX').value / 100 * (bw - etat.W * k) / 2) + 'px ' + Math.round(+$('obPosY').value / 100 * (bh - H * k) / 2) + 'px' : ''; etat.obFitK = bw + 'x' + bh + 'x' + etat.W;
}
function obBgPic() {
  const b = etat.rh.info?.bg || obBg(etat.rh.theme || OB_THEMES[0]), v = +$('obBlur').value; if (!v) return b;
  if (etat.obBgC?.b !== b || etat.obBgC.v !== v) etat.obBgC = {b, v, c: cnv(etat.W, H, q => { q.filter = 'blur(' + v + 'px)'; q.drawImage(b, -2 * v, -2 * v, etat.W + 4 * v, H + 4 * v); })};
  return etat.obBgC.c;
}

  return {OB_SKINS, obSk, obDisc, obRing, obTube, OB_THEMES, obTheme, obBg, obFlashCnv, obLine, obArrow, obMark, obWide, obProf, obFit, obBgPic};
}
