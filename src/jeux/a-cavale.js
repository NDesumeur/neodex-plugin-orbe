// Les images de Dash : la coureuse, ses ennemis et trois villes la nuit (téléchargées, auteurs : README.md, outil : tools/images.py), et ce qui sert au jeu :
// les deux cibles, les notes à ramasser, le ruban des notes tenues, l'éclat d'un coup.
import { make, F, pdisc, pell, outline, TAU } from './art-outils.js';
import * as IM from './img-cavale.js';
import { lire, effets } from './images.js';
const INK = '#1a0f24';
// des bords nets : chaque pixel est plein ou vide
function crisp(c) { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0; g.putImageData(im, 0, 0); return c; }
// la lumière d'en haut à gauche : un reflet sur les bords du haut, une ombre sur ceux du bas et de droite
function shade(c, hi = .28, lo = .32) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; if (!src[p + 3]) continue;
    const k = !on(x, y - 1) || !on(x - 1, y) ? hi : !on(x, y + 1) || !on(x + 1, y) || !on(x + 1, y + 1) ? -lo : 0;
    if (k > 0) for (let q = 0; q < 3; q++) d[p + q] = src[p + q] + (255 - src[p + q]) * k; else if (k < 0) for (let q = 0; q < 3; q++) d[p + q] = src[p + q] * (1 + k); }
  g.putImageData(im, 0, 0); return c;
}
const sprite = (w, h, f, o = {}) => { const c = make(w, h, g => { g.lineCap = 'round'; g.lineJoin = 'round'; f(g); }); crisp(c); if (o.shade !== false) shade(c); return o.ink === false ? c : outline(c, o.ink || INK); };
const P = (g, x, y, c) => F(g, x, y, 1, 1, c);
function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
const ovl = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };

export default function* () {  // yield : une pause possible, pour ne pas bloquer le menu (art.js)
  const A = lire(IM);
  // un trait clair autour de chacun : on les voit devant toutes les villes (rose au sol, bleu en l'air)
  for (const [k, c] of [['hero', '#fff0f8'], ['goblin', '#ff9ac0'], ['mush', '#ff9ac0'], ['hound', '#ff9ac0'], ['eye', '#8ad0ff'], ['eye2', '#8ad0ff'], ['drone', '#8ad0ff'], ['drone2', '#8ad0ff']]) { yield; A[k] = A[k].map(i => outline(i, c)); }
  yield; A.shadow = [make(30, 7, g => pell(g, 15, 3, 13, 3, 'rgba(20,8,30,.45)'))];
  // les cibles : où frapper en l'air (bleu ciel) et au sol (rose) ; la 2e image : sur le temps
  const target = (c, c2) => [0, 1].map(b => make(36, 36, g => { for (let a = 0; a < 48; a++) { const an = a / 48 * TAU, r = 14 + b; if (a % 6 < 4) F(g, 18 + Math.cos(an) * r - .5, 18 + Math.sin(an) * r - .5, 2, 2, a % 6 === 0 ? c2 : c); }
    for (const an of [0, 1, 2, 3]) { const q = an * Math.PI / 2 + Math.PI / 4; F(g, 18 + Math.cos(q) * 10 - 1, 18 + Math.sin(q) * 10 - 1, 2, 2, c2); } F(g, 17, 17, 2, 2, b ? '#ffffff' : c); }));
  yield; A.targetA = target('#5ac8ff', '#e0f4ff'); A.targetG = target('#ff7aa8', '#ffe0ec');
  // les notes de musique à ramasser : une croche dorée qui tourne
  yield; A.bit = [0, 1, 2, 3].map(i => sprite(14, 16, g => { const w = [1, .6, .2, .6][i]; ovl(g, 5, 12, 3.5 * w + .6, 2.6, '#ffd23a'); F(g, 5 + 3 * w, 2, 1.4, 10, '#ffd23a'); F(g, 5 + 3 * w, 2, 4 * w + 1, 2, '#ffd23a'); }, {ink: '#5a3a10'}));
  // le ruban à tenir et son bout
  yield; A.ribbon = [0, 1, 2].map(i => make(16, 10, g => { for (let x = 0; x < 16; x++) { const y = Math.round(5 + Math.sin((x + i * 5) / 16 * TAU) * 1.5); F(g, x, y - 3, 1, 6, '#ff7ac8'); P(g, x, y - 3, '#ffd0ec'); P(g, x, y + 2, '#b83a8a'); if ((x + i * 5) % 8 === 0) P(g, x, y, '#ffffff'); } }));
  yield; A.ribbonEnd = [sprite(16, 16, g => poly(g, Array.from({length: 10}, (_, q) => { const a = -Math.PI / 2 + q * Math.PI / 5, r = q % 2 ? 3 : 7.5; return [8 + Math.cos(a) * r, 8 + Math.sin(a) * r]; }), '#ffd23a'), {ink: '#7a3a10'})];
  // l'éclat sur l'ennemi battu
  yield; A.burst = [0, 1, 2, 3].map(i => make(48, 48, g => { const k = (i + 1) / 4; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + i * .2, r0 = 4 + k * 12, r1 = r0 + 10 - k * 6; for (let r = r0; r < r1; r++) F(g, 24 + Math.cos(a) * r, 24 + Math.sin(a) * r, q % 2 ? 1 : 2, q % 2 ? 1 : 2, i < 2 ? '#ffffff' : '#ffe08a'); } if (i < 1) pdisc(g, 24, 24, 3, '#ffffff'); }));
  yield; effets(A, ['explosion_cartoon', 'hit_flash', 'hit_sparks', 'confetti_burst', 'hit_blunt']);
  return A;
}
