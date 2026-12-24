// Ce que voient les réseaux des niveaux (cerveau.js) : le morceau posé sur une grille de douzièmes de temps, et les traits de chaque case ou de chaque note.
// Le même code sert à l'apprentissage (sur de vraies maps) et au jeu : ne pas changer l'ordre des traits sans réapprendre.
export const CASES = [0, 3, 4, 6, 8, 9];  // les places d'une note dans un temps, en douzièmes : doubles-croches et triolets
export const JEUX = ['osu', 'mania', 'taiko', 'catch', 'rhythia', 'muse', 'saber', 'adofai'];
export const DUREES = [3, 6, 9, 12, 18, 24, 36, 48, 72];  // les tenues, en douzièmes de temps
export const ECARTS = [48, 96, 192, 384];  // une, deux, quatre et huit mesures plus tôt
const CALE = 256 / 11025 - .008;  // comme rhAnalyse : une attaque se lit un peu après l'instant de sa note
const lim = (v, a, b) => v < a ? a : v > b ? b : v;

// bt : l'instant de chaque temps ; ph : sa place dans la mesure (0 à 3) ; a : l'analyse du morceau. -> la grille : A (attaques) et L (forces) de 8 bandes à chaque douzième
export function grille(a, bt, ph) {
  const nb = bt.length - 1, n = nb * 12, A = new Float32Array(n * 8), S = new Float32Array(n), L = new Float32Array(n * 8), T = new Float32Array(n), F = a.fx.length / 8, G = a.lv.length / 8;
  for (let j = 0; j < n; j++) {
    const b = j / 12 | 0, t = bt[b] + (bt[b + 1] - bt[b]) * (j % 12) / 12, f = Math.round((t - CALE) * a.fps), g = (f + 4) >> 2; T[j] = t; let s = 0;
    for (let q = 0; q < 8; q++) { let m = 0; for (let k = f - 1; k <= f + 1; k++) if (k >= 0 && k < F) m = Math.max(m, a.fx[k * 8 + q]); A[j * 8 + q] = m / 255; s += m / 255; L[j * 8 + q] = g >= 0 && g < G ? (a.lv[g * 8 + q] + a.lv[Math.min(G - 1, g + 1) * 8 + q]) / 510 : 0; }
    S[j] = s / 8;
  }
  // l'énergie de chaque mesure, et la densité d'attaques de chaque temps
  const en = new Float32Array(nb), bu = new Float32Array(nb);
  for (let b = 0; b < nb; b++) { let e = 0, u = 0; for (let k = 0; k < 48; k += 3) { const j = Math.min(n - 1, b * 12 + k - 12 * ph[b]); if (j >= 0) for (let q = 0; q < 8; q++) e += L[j * 8 + q]; } for (const c of CASES) u += S[b * 12 + c]; en[b] = e / 128; bu[b] = u / 6; }
  // la ressemblance d'une fenêtre d'une mesure avec celle d'une à huit mesures plus tôt (corrélation, 0 à 1), calculée par demi-temps
  const V = [], step = 6, nw = Math.floor(n / step), sim = ECARTS.map(() => new Float32Array(nw));
  for (let w = 0; w < nw; w++) { const v = new Float32Array(17 * 8); let m = 0; for (let k = 0; k < 17; k++) { const j = w * step + (k - 8) * 3; if (j >= 0 && j < n) for (let q = 0; q < 8; q++) m += v[k * 8 + q] = A[j * 8 + q] + .5 * L[j * 8 + q]; } m /= v.length; let s = 1e-6; for (let i = 0; i < v.length; i++) { v[i] -= m; s += v[i] * v[i]; } s = Math.sqrt(s); for (let i = 0; i < v.length; i++) v[i] /= s; V.push(v); }
  ECARTS.forEach((e, i) => { const d = e / step; for (let w = d; w < nw; w++) { const p = V[w], q = V[w - d]; let s = 0; for (let k = 0; k < p.length; k++) s += p[k] * q[k]; sim[i][w] = Math.max(0, s); } });
  return {n, nb, bt, ph, A, S, L, T, en, bu, sim, V, step};
}
const POS = [0, -1, -1, 1, 2, -1, 3, -1, 4, 5];
function metre(g, j, X, p) {  // la place dans le temps, la mesure et la phrase : 16 traits
  const b = j / 12 | 0, q = POS[j % 12]; if (q >= 0) X[p + q] = 1; X[p + 6 + g.ph[b]] = 1; const m = Math.floor((b - g.ph[b]) / 4); X[p + 10 + ((m % 4) + 4) % 4] = 1; X[p + 14 + ((m >> 2) & 1)] = 1; return p + 16;
}
const dureT = d => d / 48;
// le rythme : l'état s = {N: note à chaque douzième (0, 1 = frappe, 2 = tenue), D: sa durée, last, lastEnd, run, gap, cnt: les notes comptées depuis le début}
export const etat = g => ({N: new Uint8Array(g.n), D: new Uint8Array(g.n), C: new Uint16Array(g.n + 1), last: -999, end: -999, gap: 99, run: 0, prev: 0});
export const NR = 223, NSON = 137;  // les NSON premiers traits ne parlent que du son et de la mesure
export function traitsRythme(g, s, j, jeu, st, X, son = true) {
  X.fill(0); let p = 0; const {A, L, S, n} = g, b = j / 12 | 0, bl = g.bt[b + 1] - g.bt[b];
  if (son) {
  for (let k = -4; k <= 4; k++) { const i = j + k * 3; if (i >= 0 && i < n) for (let q = 0; q < 8; q++) X[p + q] = A[i * 8 + q]; p += 8; }
  for (const d of [-8, -4, -1, 1, 4, 8]) { const i = j + d; X[p++] = i >= 0 && i < n ? S[i] : 0; }
  for (const d of [-12, 0, 6, 12]) { const i = j + d; if (i >= 0 && i < n) for (let q = 0; q < 8; q++) X[p + q] = L[i * 8 + q]; p += 8; }
  for (let k = -2; k <= 2; k++) X[p++] = g.en[lim(b + k * 4, 0, g.nb - 1)]; for (let k = -2; k <= 2; k++) X[p++] = g.bu[lim(b + k, 0, g.nb - 1)];
  p = metre(g, j, X, p);
  X[p++] = lim(Math.log2(bl / .5), -1, 1); } p = NSON;
  X[p++] = lim(st / 8, 0, 1); X[p++] = lim(st / 4, 0, 1); X[p++] = lim((st - 4) / 4, 0, 1); X[p + jeu] = 1; p += 8;
  for (let k = 1; k <= 24; k++) X[p++] = j - k >= 0 && s.N[j - k] ? 1 : 0;
  const d = j - s.last, dt = d / 12 * bl; X[p++] = lim(d / 48, 0, 1); X[p++] = Math.exp(-dt / .1); X[p++] = Math.exp(-dt / .25); X[p++] = Math.exp(-dt / .7); X[p++] = lim((j - s.end) / 24, -1, 1); X[p++] = s.prev === 2 ? 1 : 0; X[p++] = lim(s.run / 16, 0, 1); X[p++] = lim(s.gap / 24, 0, 1); X[p++] = s.gap === d ? 1 : 0;
  X[p++] = lim((s.C[j] - s.C[Math.max(0, j - 48)]) / (4 * bl) / 8, 0, 1); X[p++] = lim((s.C[j] - s.C[Math.max(0, j - 192)]) / (Math.min(192, Math.max(12, j)) / 12 * bl) / 8, 0, 1);
  const w = Math.min(g.sim[0].length - 1, j / g.step | 0);
  ECARTS.forEach((e, i) => { const o = j - e; if (o >= 0) { X[p] = 1; X[p + 1] = g.sim[i][w]; let k = 2; for (const c of [-6, -3, 0, 3, 4, 6]) { X[p + k++] = o + c >= 0 && s.N[o + c] ? 1 : 0; } X[p + 8] = s.N[o] === 2 ? 1 : 0; X[p + 9] = lim(dureT(s.D[o]), 0, 1); } p += 10; });
  return p;
}
export function note(s, j, type, dur) {  // pose le choix de la case j
  if (type) { const d = j - s.last; s.run = d === s.gap ? s.run + 1 : 0; s.gap = Math.min(255, d); s.last = j; s.N[j] = type; s.D[j] = Math.min(255, dur || 0); s.end = j + (dur || 0); s.prev = type; }
}
export function compte(s, j, k) { for (let i = j; i < k && i < s.C.length - 1; i++) s.C[i + 1] = s.C[i] + (s.N[i] ? 1 : 0); }

// le premier temps de la mesure : les attaques et la force de chaque demi-temps autour du temps b (il dit si b ouvre une mesure)
export const NM = 34 * 9;
export function traitsMesure(g, b, X) {
  X.fill(0); for (let k = -16; k < 18; k++) { const j = b * 12 + k * 6, p = (k + 16) * 9; if (j < 0 || j >= g.n) continue; for (let q = 0; q < 8; q++) X[p + q] = g.A[j * 8 + q]; let e = 0; for (let q = 0; q < 8; q++) e += g.L[j * 8 + q]; X[p + 8] = e / 8; }
}
// les motifs : la note i d'une liste [{j, d (tenue, douzièmes)}], les choix déjà faits E[i] (un vecteur de K nombres par note)
export const nbMotif = K => 21 + 31 + 2 + 16 + 4 + 2 + 8 * K + 4 * (2 + K) + K;
export function traitsMotif(g, L, i, E, K, st, X, idx) {
  X.fill(0); let p = 0; const j = L[i].j, t = g.T[j], b = j / 12 | 0, bl = g.bt[b + 1] - g.bt[b];
  const gap = (u, v) => { if (u && v) { const d = (v.j - u.j) / 12, dt = g.T[v.j] - g.T[u.j]; X[p] = lim(d / 4, 0, 1); X[p + 1] = Math.exp(-2 * d); X[p + 2] = Math.exp(-dt / .15); } else X[p] = 1; p += 3; };
  for (let k = 0; k < 4; k++) gap(L[i - k - 1], L[i - k]); for (let k = 0; k < 3; k++) gap(L[i + k], L[i + k + 1]);
  const pj = L[i - 1]?.j, ton = q => { let a = 0, m = 1e-3; for (let k = 2; k < 8; k++) { const v = g.L[q * 8 + k] + g.A[q * 8 + k]; a += v * k; m += v; } return a / m / 8; };
  for (let q = 0; q < 8; q++) { X[p + q] = g.A[j * 8 + q]; X[p + 8 + q] = g.L[j * 8 + q]; X[p + 16 + q] = pj != null ? g.L[j * 8 + q] - g.L[pj * 8 + q] : 0; } p += 24;
  const t0 = ton(j); for (let k = 1; k <= 4; k++) X[p++] = L[i - k] ? lim((t0 - ton(L[i - k].j)) * 4, -1, 1) : 0; X[p++] = L[i + 1] ? lim((t0 - ton(L[i + 1].j)) * 4, -1, 1) : 0; X[p++] = g.S[j]; X[p++] = g.en[b];
  X[p++] = L[i].d ? 1 : 0; X[p++] = lim(L[i].d / 48, 0, 1); p = metre(g, j, X, p);
  X[p++] = lim(Math.log2(bl / .5), -1, 1); X[p++] = lim(st / 8, 0, 1); X[p++] = lim(st / 4, 0, 1); X[p++] = lim((st - 4) / 4, 0, 1);
  let run = 0; while (run < 16 && i - run - 2 >= 0 && L[i - run].j - L[i - run - 1].j === L[i - run - 1].j - L[i - run - 2].j) run++; X[p++] = run / 16; X[p++] = L[i - 1]?.d ? 1 : 0;
  for (let k = 1; k <= 8; k++) { if (i - k >= 0) for (let q = 0; q < K; q++) X[p + q] = E[(i - k) * K + q]; p += K; }
  const w = Math.min(g.sim[0].length - 1, j / g.step | 0);
  ECARTS.forEach((e, k) => { const o = idx.get(j - e); if (o != null) { X[p] = 1; X[p + 1] = g.sim[k][w]; for (let q = 0; q < K; q++) X[p + 2 + q] = E[o * K + q]; } p += 2 + K; });
  for (let q = 0; q < K; q++) { let v = 0; for (let k = i - 1; k >= 0 && k > i - 24; k--) if (E[k * K + q] > .5) { v = Math.exp(-(t - g.T[L[k].j]) / .3); break; } X[p + q] = v; } p += K;
  return p;
}
// le placement d'Orbe (terrain 256 × 192). O : les notes posées jusqu'à i - 1 {j, d, x, y, ex, ey (où elle finit), a (la direction en sortie), dist, tour (le virage pris pour y venir)} ; L : le rythme, avec nc
export const DIST = [3, 8, 14, 20, 26, 33, 40, 48, 56, 65, 75, 86, 98, 111, 125, 140, 160, 190], NANG = 24, NPLI = 13, VIT = [40, 52, 66, 82, 100, 122, 148, 180, 220, 270];  // les tranches : l'écart, l'angle, la courbure, la vitesse des glissières (unités par temps)
export const tranche = (v, B) => { let i = 0; while (i < B.length && v >= B[i]) i++; return i; };
export const angle = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };  // entre -pi et pi
export const angI = a => Math.floor((angle(a) + Math.PI) / (2 * Math.PI) * NANG + .5) % NANG, angV = i => i / NANG * 2 * Math.PI - Math.PI;
export const pliI = b => lim(Math.round(b / (Math.PI / 4)) + 6, 0, NPLI - 1), pliV = i => (i - 6) * Math.PI / 4;
const bords = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), u = c > 1e-6 ? (246 - x) / c : c < -1e-6 ? (10 - x) / c : 1e9, v = s > 1e-6 ? (182 - y) / s : s < -1e-6 ? (10 - y) / s : 1e9; return lim(Math.min(u, v) / 160, 0, 1); };
const base = (g, L, i, st, X, p) => {  // le rythme autour de la note : 58 traits
  const gap = (u, v) => { if (u && v) { const e = v.j - u.j - (u.d || 0), dt = e / 12 * (g.bt[(v.j / 12 | 0) + 1] - g.bt[v.j / 12 | 0]); X[p] = lim(e / 48, 0, 1); X[p + 1] = Math.exp(-e / 6); X[p + 2] = Math.exp(-dt / .15); } else X[p] = 1; p += 3; };
  for (let k = 0; k < 4; k++) gap(L[i - k - 1], L[i - k]); for (let k = 0; k < 3; k++) gap(L[i + k], L[i + k + 1]);
  for (let k = -3; k <= 2; k++) X[p++] = L[i + k]?.d ? 1 : 0; X[p++] = lim(L[i].d / 48, 0, 1); X[p++] = lim((L[i - 1]?.d || 0) / 48, 0, 1);
  const j = L[i].j, b = j / 12 | 0, bl = g.bt[b + 1] - g.bt[b]; for (let q = 0; q < 8; q++) X[p++] = g.A[j * 8 + q]; X[p++] = g.S[j]; X[p++] = g.en[b]; p = metre(g, j, X, p);
  X[p++] = lim(Math.log2(bl / .5), -1, 1); X[p++] = lim(st / 8, 0, 1); X[p++] = lim(st / 4, 0, 1); return p;
};
export const NCO = 60, NPL = 129;
export function traitsCombo(g, L, i, st, n, X) { X.fill(0); let p = base(g, L, i, st, X, 0); X[p++] = lim(n / 8, 0, 1); X[p++] = lim(n / 16, 0, 1); return p; }
export function traitsPlace(g, L, O, i, st, r, idx, X) {
  X.fill(0); let p = base(g, L, i, st, X, 0); const j = L[i].j, o = O[i - 1], b = j / 12 | 0;
  X[p++] = lim((st - 4) / 4, 0, 1); X[p++] = r / 25; X[p++] = L[i].nc ? 1 : 0; X[p++] = L[i + 1]?.nc ? 1 : 0;
  for (let k = 1; k <= 6; k++) { const q = O[i - k]; if (q && q.dist != null) { X[p] = lim(q.dist / 120, 0, 1.2); X[p + 1] = Math.cos(q.tour); X[p + 2] = Math.sin(q.tour); X[p + 3] = q.dist < 4 ? 1 : 0; } p += 4; }
  const e = (u, v) => L[v] && L[u] ? L[v].j - L[u].j - L[u].d : -1; X[p++] = e(i - 1, i) === e(i - 2, i - 1) ? 1 : 0; X[p++] = e(i - 1, i) === e(i - 3, i - 2) ? 1 : 0;
  const x = o ? o.ex : 128, y = o ? o.ey : 96, a = o ? o.a : 0; X[p++] = x / 256; X[p++] = y / 192; X[p++] = Math.cos(a); X[p++] = Math.sin(a); for (let k = 0; k < 12; k++) X[p++] = bords(x, y, a + k * Math.PI / 6);
  for (const c of [48, 96, 192]) { const q = O[idx.get(j - c)]; if (q && q.dist != null) { X[p] = 1; X[p + 1] = lim(q.dist / 120, 0, 1.2); X[p + 2] = Math.cos(q.tour); X[p + 3] = Math.sin(q.tour); X[p + 4] = g.sim[c === 48 ? 0 : c === 96 ? 1 : 2][Math.min(g.sim[0].length - 1, j / g.step | 0)]; } p += 5; }
  for (let k = 1, v = 0; k < 24 && v < 2; k++) { const q = O[i - k]; if (q?.vit) { X[p] = lim(q.vit / 200, 0, 1.2); X[p + 1] = Math.cos(q.pli); X[p + 2] = Math.sin(q.pli); X[p + 3] = q.rep > 1 ? 1 : 0; p += 4; v++; } } p = 58 + 4 + 24 + 2 + 16 + 15 + 8;
  let run = 0; while (run < 16 && i - run - 2 >= 0 && e(i - run - 1, i - run) === e(i - run - 2, i - run - 1)) run++; X[p++] = run / 16; X[p++] = o && Math.hypot(x - o.x, y - o.y) < 4 && o.d ? 1 : 0; return p;
}
