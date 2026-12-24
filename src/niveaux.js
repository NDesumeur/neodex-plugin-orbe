// La création des niveaux : chaque jeu a ses propres notes, tirées du son par des réseaux qui ont appris comment les mappeurs de son jeu d'origine
// posent les leurs (osu!, osu!mania, osu!taiko, osu!catch, Rhythia, Muse Dash, Beat Saber, A Dance of Fire and Ice).
// 1. la grille : les temps du morceau et le premier temps de chaque mesure ; 2. le rythme, case par case, en se souvenant des mesures qui se ressemblent ;
// 3. les motifs (colonnes, couleurs, directions) ou le placement, note par note ; 4. les règles de jouabilité de chaque mode.
// Le même morceau et le même niveau donnent toujours les mêmes notes.
import { rhBeatMap } from './engine/analyse.js';
import * as T from './engine/traits.js';
import { reseau, tire } from './engine/cerveau.js';
import { VOC } from './engine/motifs.js';
import { obShape, obStats, obEnergy } from './carte.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const h01 = (...v) => { let h = 2166136261; for (const x of v) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
// le jeu dont vient chaque mode, et la difficulté visée par niveau (facile, normal, difficile, expert), dans les étoiles de ce mode
const DE = {orbe: ['osu', [1.9, 2.9, 4.2, 5.4]], touches: ['mania', [1.3, 2, 2.9, 4.1]], tambour: ['taiko', [1.5, 2.3, 3.4, 4.7]], sillage: ['catch', [1.7, 2.5, 3.4, 4.4]], neotha: ['rhythia', [2.2, 3.4, 4.8, 6.4]],
  cavale: ['muse', [2.3, 3.4, 4.5, 5.7]], pulsar: ['saber', [1.7, 2.4, 3.3, 4.6]], valse: ['adofai', [2.2, 3.3, 4.6, 6.2]], aiguillage: ['taiko', [1.2, 1.7, 2.4, 3.3]], ricochet: ['osu', [1.7, 2.6, 3.8, 5]],
  prisme: ['mania', [1, 1.4, 2, 2.8]], forge: ['muse', [2, 3, 4, 5.2]], orbites: ['osu', [1.6, 2.4, 3.4, 4.6]], liane: ['osu', [1.8, 2.7, 3.7, 4.8]], titan: ['taiko', [1.3, 1.9, 2.7, 3.7]]};
// les notes par seconde de chaque niveau (hors des silences) : celles des vraies maps de cette difficulté, ou ce que la main suit dans les modes d'Orbe
const NPS = {orbe: [1.3, 2.2, 3.3, 4.4], touches: [2.5, 3.9, 5.7, 7.4], tambour: [2.4, 3.8, 5.2, 6.5], neotha: [1.6, 2.7, 4, 5.6], cavale: [1.5, 2.4, 3.6, 4.9], pulsar: [1.3, 2, 3, 4.2], valse: [1.7, 2.6, 3.7, 5], sillage: [1.3, 2, 2.8, 3.6],
  aiguillage: [1, 1.5, 2.1, 2.9], ricochet: [1.1, 1.9, 2.8, 3.8], prisme: [.9, 1.4, 2, 2.8], forge: [1.3, 2.2, 3.2, 4.3], orbites: [1, 1.6, 2.4, 3.3], liane: [1.6, 2.2, 2.8, 3.5], titan: [1.4, 2.1, 2.9, 3.8]};
const NIV = {facile: 0, normal: 1, difficile: 2, expert: 3};
// l'écart le plus court permis entre deux notes (s), par niveau de 0 à 3, dans les modes où la main fait un geste à chaque note
const SERRE = {aiguillage: [.5, .34, .24, .17], orbites: [.45, .3, .2, .14], forge: [.3, .2, .14, .1], prisme: [.55, .36, .25, .18], ricochet: [.38, .24, .16, .1], liane: [.3, .22, .18, .15], titan: [.36, .24, .17, .125], sillage: [.4, .26, .17, .1], cavale: [.35, .22, .14, .09], pulsar: [.4, .26, .17, .11], neotha: [.35, .22, .13, .07], valse: [.3, .2, .12, .08], orbe: [.4, .22, .12, .07], touches: [.35, .22, .12, .06], tambour: [.32, .2, .11, .07]};

// ---------- 1. la grille ----------
const GR = new WeakMap();
export function grilleDe(a) {
  if (GR.has(a)) return GR.get(a);
  const B = rhBeatMap(a), b0 = Math.ceil(B.toB(.3)), b1 = Math.floor(B.toB(a.len - .3)), bt = [], ph = []; for (let b = b0; b <= b1; b++) { bt.push(B.toT(b)); ph.push(((b % 4) + 4) % 4); }
  let g = T.grille(a, bt, ph); const f = reseau('M'), X = new Float32Array(T.NM), s = [0, 0, 0, 0];
  if (f) for (let b = 4; b < g.nb - 4; b++) { T.traitsMesure(g, b, X); const o = f(X); s[ph[b]] += o[1] - o[0]; }
  const d = s.indexOf(Math.max(...s)); if (d) g = T.grille(a, bt, ph.map(p => (p - d + 4) % 4));
  // les mesures qui se ressemblent portent le même numéro : elles tirent les mêmes hasards, donc les mêmes choix
  const nb = g.nb, fam = new Int32Array(nb), rep = []; let cur = 0;
  for (let b = 0; b < nb; b++) { if (b && g.ph[b]) { fam[b] = cur; continue; } const v = g.V[Math.min(g.V.length - 1, (b * 12 + 24) / g.step | 0)]; let best = .8; cur = rep.length; rep.forEach((r, i) => { let c = 0; for (let k = 0; k < v.length; k++) c += v[k] * r[k]; if (c > best) { best = c; cur = i; } }); if (cur === rep.length) rep.push(v); fam[b] = cur; }
  g.fam = fam; g.toB = B.toB; g.muet = Float32Array.from({length: g.n}, (_, j) => { let e = 0; for (let q = 0; q < 8; q++) e += g.L[j * 8 + q]; return e / 8; }); g.debut = g.T[Math.max(0, g.muet.findIndex(v => v > .06))]; GR.set(a, g); return g;
}
const u = (g, j, sel, graine) => { const b = j / 12 | 0; return h01(g.fam[b], g.ph[b] * 12 + j % 12, sel, graine); };

// ---------- 2. le rythme ----------
export function rythme(g, jeu, st, graine, o = {}) {
  const f = reseau('R'), X = new Float32Array(T.NR), s = T.etat(g), L = [], J = T.JEUX.indexOf(jeu), O = new Float32Array(12), G3 = new Float32Array(3); let c0 = 0; const min = o.min || .05, chev = jeu === 'mania', tc = {muse: .12, mania: .1}[jeu] || 0; let nt = 0;
  for (let b = 0; b < g.nb; b++) for (const c of T.CASES) {
    const j = b * 12 + c; T.compte(s, c0, j); c0 = j; if (j < s.end && !chev || g.muet[j] < .02 || g.T[j] < .8) continue;
    const lt = L.length ? g.T[L.at(-1).j] : -9, le = L.length ? g.T[Math.min(g.n - 1, L.at(-1).j + (chev ? 0 : L.at(-1).d))] : -9; if (g.T[j] - lt < min - .004 || g.T[j] - le < Math.min(min, .09) - .004) continue;
    const F = g.fixe ||= []; T.traitsRythme(g, s, j, J, st, X, !F[j]); F[j] ||= f.fixe(X, T.NSON); O.set(f(X, T.NSON, F[j])); O[0] -= (o.biais || 0) + (g.muet[j] > .06 ? Math.max(0, g.T[j] - (L.length ? le : g.debut + 3) - (o.lim || 1.6)) * 4 : 0);  // pas de long trou tant que la musique joue, ni de début vide
    if (o.sansTenue) for (let k = 2; k < 12; k++) O[k] = -1e9; if (o.sansToupie !== false) O[11] = -1e9;
    // d'abord rien, une frappe ou une tenue (toutes ses longueurs ensemble), puis laquelle
    let m = O[2]; for (let k = 3; k < 12; k++) m = Math.max(m, O[k]); let q = 0; for (let k = 2; k < 12; k++) q += Math.exp(O[k] - m); G3[0] = O[0]; G3[1] = O[1]; G3[2] = m + Math.log(q) + (tc && nt < tc * L.length ? 1 : 0);  // les tenues, rares dans ces jeux, se perdraient au tirage
    let y = tire(G3, u(g, j, 1, graine), .85, .03); if (y < 1) continue; if (y === 2) y = tire(O, u(g, j, 3, graine), .8, .05, k => k > 1);
    if (y > 1) nt++; let d = y < 2 ? 0 : y === 11 ? 48 : T.DUREES[y - 2]; if (d && j + d >= g.n - 1) d = 0; T.note(s, j, d ? 2 : 1, d); L.push({j, d, k: y === 11 ? 'spin' : ''});
  }
  return L;
}
// ---------- 3. les motifs appris ----------
export function motifs(g, L, jeu, st, graine, ok, apres = () => {}, temp = 1) {  // ok(y, i) : ce choix est-il jouable ici ? ; apres(y, i) : il est fait
  const vo = VOC[jeu], f = reseau('P' + jeu), K = vo.K, E = new Float32Array(L.length * K), X = new Float32Array(T.nbMotif(K)), idx = new Map(), Y = [];
  L.forEach((n, i) => { T.traitsMotif(g, L, i, E, K, st, X, idx); const o = f(X); let y = tire(o, u(g, n.j, 2, graine), temp, .012, ok && (v => ok(v, i))); if (y < 0) y = tire(o, .5, temp); Y.push(y); apres(y, i); vo.enc(y, E, i * K); idx.set(n.j, i); }); return Y;
}
// des figures tenues pour les modes qui n'ont pas de maps à apprendre : une par demi-mesure, la même quand la musique revient (en miroir une fois sur deux)
const figures = (g, L, graine, f) => { let k = -1, i0 = 0, vu = new Map(); L.forEach((n, i) => { const b = n.j / 12 | 0, m = (b - g.ph[b]) * 2 + (g.ph[b] >> 1); if (m !== k) { k = m; i0 = i; } const F = g.fam[b] * 2 + (g.ph[b] >> 1); if (i === i0) vu.set(F, (vu.get(F) ?? -1) + 1); f(n, i, i - i0, h01(F, 7, graine), vu.get(F) & 1); }); };

// ---------- Orbe : le placement ----------
function orbe(g, L, st, S, graine, en) {
  const r = S.r, M = r + 2, fN = reseau('N'), fD = reseau('D'), fA = reseau('A'), fB = reseau('B'), fC = reseau('C'), fV = reseau('V'), fQ = reseau('Q'), XC = new Float32Array(T.NCO), X = new Float32Array(T.NPL), Y = new Float32Array(T.NPL + 19), idx = new Map(), O = [], out = [];
  L = L.filter(n => n.k !== 'spin'); let k = 0; L.forEach((n, i) => { if (i) { T.traitsCombo(g, L, i, st, k + 1, XC); const o = fN(XC); n.nc = k >= 11 || (k >= 1 && 1 / (1 + Math.exp(o[0] - o[1])) > .5) ? 1 : 0; } else n.nc = 1; k = n.nc ? 0 : k + 1; });
  const dans = (x, y) => x >= M && x <= 256 - M && y >= M && y <= 192 - M, pre = S.pre, dt = (a, b) => g.T[b] - g.T[a];
  const lp = (o, i) => { let m = -1e9, s = 0; for (const v of o) m = Math.max(m, v); for (const v of o) s += Math.exp(v - m); return o[i] - m - Math.log(s); };
  const gene = (n, x, y, i) => {  // un orbe sur un orbe encore à l'écran, sans être une vraie pile
    let p = 0; for (let q = i - 1; q >= 0 && dt(O[q].j, n.j) < pre * .8; q--) { const o = O[q], d = Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.ex - x, o.ey - y)); if (q < i - 1 && d > 4 && d < r * 1.7) p += 1.2; if (o.pts) for (let w = 4; w < 30; w += 4) if (Math.hypot(o.pts[w][0] - x, o.pts[w][1] - y) < r * 1.4) { p += .8; break; } } return p; };
  const pas = (i, ess, W) => {  // pose la note i : tire l'écart puis le virage, garde l'écart et le virage d'avant quand ils retombent dans la même tranche (un motif régulier est régulier)
    const n = L[i], p = O[i - 1], R = z => h01(g.fam[n.j / 12 | 0], g.ph[n.j / 12 | 0] * 12 + n.j % 12, ess, z, graine); let x = 128, y = 96, th = R(1) * TAU, tour = 0, dist = null, di = 9;
    if (p) {
      T.traitsPlace(g, L, O, i, st, r, idx, X); const D = Float32Array.from(fD(X)), e = n.j - p.j - p.d, e1 = O[i - 2] ? p.j - O[i - 2].j - O[i - 2].d : -1; di = tire(D, R(2), .8, .08); W.s += lp(D, di);
      const lo = di ? T.DIST[di - 1] : 0, hi = T.DIST[di] ?? 225; dist = di ? lo + (hi - lo) * (.3 + .4 * R(3)) : 0; const v = O[i - 1]?.dist; if (e === e1 && v != null && v >= lo - (hi - lo) * .3 && v < hi + (hi - lo) * .3) dist = v;
      Y.set(X); Y.fill(0, T.NPL); Y[T.NPL + di] = 1; const A = Float32Array.from(fA(Y)); let mieux = null;
      for (let q = 0; q < 5; q++) { const ai = tire(A, R(10 + q), q < 3 ? .7 : 1.6, q < 3 ? .06 : .001), w = T.angV(ai), t = e === e1 && Math.abs(T.angle(p.tour - w)) < .16 ? p.tour : w; for (const kk of [1, .85, .7]) { const dd = dist * kk, a = p.a + t, nx = p.ex + Math.cos(a) * dd, ny = p.ey + Math.sin(a) * dd, bad = (dans(nx, ny) ? 0 : 9) + gene(n, nx, ny, i) + (1 - kk) * 3 - lp(A, ai) * .5; if (!mieux || bad < mieux.bad) mieux = {bad, nx, ny, a, t, dd}; if (kk === 1 && bad < 2) break; } if (mieux.bad < 2.2) break; }
      W.s -= mieux.bad; x = mieux.nx; y = mieux.ny; th = mieux.a; tour = mieux.t; dist = mieux.dd;
      if (!dans(x, y)) { x = cl(x, M, 256 - M); y = cl(y, M, 192 - M); dist = Math.hypot(x - p.ex, y - p.ey); if (dist > 3) { th = Math.atan2(y - p.ey, x - p.ex); tour = T.angle(th - p.a); } }
      if (dist <= 3) { th = p.a; tour = 0; }
    }
    const o = {j: n.j, d: n.d, x, y, ex: x, ey: y, a: th, dist, tour};
    if (n.d) {
      if (!p) { T.traitsPlace(g, L, O, i, st, r, idx, X); Y.set(X); Y.fill(0, T.NPL); }
      const V = fV(Y), vi = tire(V, R(20), .6, .1), v0 = vi ? T.VIT[vi - 1] : 30, v1 = T.VIT[vi] ?? 300; let vit = (v0 + v1) / 2; const av = O.findLast(q => q.vit); if (av && av.vit >= v0 * .85 && av.vit <= v1 * 1.15) vit = av.vit;  // la vitesse des glissières ne change pas pour rien
      let rep = tire(fQ(Y), R(21), .6, .08) + 1, len = vit * n.d / 12 / rep; while (len > 150 && rep < 4) { rep++; len = vit * n.d / 12 / rep; } if (n.d / rep < 3) { rep = 1; len = vit * n.d / 12; } len = cl(len, r * 1.1, 150);
      const Bo = Float32Array.from(fB(Y)), Co = Float32Array.from(fC(Y)); let m = null;
      for (let q = 0; q < 14; q++) { const bi = tire(Bo, R(30 + q), q < 7 ? .7 : 2, q < 7 ? .06 : .001), ci = tire(Co, R(50 + q), q < 9 ? .75 : 1.5, .02), a0 = th + T.angV(bi), pli = T.pliV(ci) * (.75 + .5 * R(70)), kd = !ci || Math.abs(pli) < .2 ? (len > r * 4 && R(71) < .22 ? 'S' : 'line') : 'arc', L2 = q > 10 ? len * .7 : len;
        const pts = kd === 'arc' ? arc(x, y, a0, pli, L2) : obShape(kd, R(72) < .5 ? 1 : -1, () => .5, x, y, a0, L2); let bad = -lp(Bo, bi) * .4 - lp(Co, ci) * .3 + (len - L2) * .05; for (let w = 2; w < 33; w += 3) if (!dans(pts[w][0], pts[w][1])) bad += 1.5; for (let w = 8; w < 33; w += 8) bad += gene(n, pts[w][0], pts[w][1], i) * .6;
        if (!m || bad < m.bad) m = {bad, pts, a0, pli, kd}; if (bad < 2) break; }
      W.s -= m.bad * .6; o.pts = m.pts; o.rep = rep; o.vit = vit; o.pli = m.pli; o.shape = m.kd; const e = m.pts[32], e1 = m.pts[30]; if (rep % 2) { o.ex = e[0]; o.ey = e[1]; o.a = Math.atan2(e[1] - e1[1], e[0] - e1[0]); } else o.a = m.a0 + Math.PI;
    }
    O.push(o); idx.set(n.j, i);
  };
  const NE = 6; for (let i = 0; i < L.length;) {  // combo par combo : plusieurs essais complets, le plus proche de ce que ferait un mappeur est gardé
    let j = i + 1; while (j < L.length && !L[j].nc) j++; let best = null;
    for (let e = 0; e < NE; e++) { const W = {s: 0}; for (let q = i; q < j; q++) pas(q, e, W); const c = O.splice(i); for (const o of c) idx.delete(o.j); if (!best || W.s > best.s) best = {s: W.s, c}; if (W.s / (j - i) > -2.6) break; }
    best.c.forEach((o, q) => { O.push(o); idx.set(o.j, i + q); }); i = j;
  }
  let col = -1, combo = 0; O.forEach((o, i) => { if (L[i].nc) { col = (col + 1) % 8; combo = 0; } const t = g.T[o.j]; out.push({t, len: 0, kind: 'circle', x: o.x, y: o.y, combo: ++combo, col, r, ...son(g, o.j), kiai: en.kiai(t), ...(o.pts ? {kind: 'slide', len: g.T[Math.min(g.n - 1, o.j + o.d)] - t, pts: o.pts, reps: o.rep, shape: o.shape} : {})}); }); return out;
}
function arc(x, y, a, th, L) { const P = [[x, y, 0]]; for (let i = 1; i <= 32; i++) { const b = a + th * (i - .5) / 32; x += Math.cos(b) * L / 32; y += Math.sin(b) * L / 32; P.push([x, y, L * i / 32]); } return P; }
// le son d'une note : la grosse caisse, la caisse claire ou le charleston, selon ce qui attaque là ; acc : la force de l'accent
const son = (g, j) => { const A = q => g.A[j * 8 + q], k = (A(0) + A(1)) / 2, s = (A(3) + A(4) + A(5)) / 3, h = (A(6) + A(7)) / 2, b = j / 12 | 0; return {acc: cl(g.S[j] * 1.5, 0, 1), snd: j % 12 === 0 && g.ph[b] % 2 && s > .3 ? 'snare' : k >= s && k >= h ? 'kick' : s >= h ? 'snare' : 'hat'}; };

// ---------- 4. chaque mode ----------
const N0 = (g, n, lane, j = 0, plus) => ({t: g.T[n.j], end: n.d ? g.T[Math.min(g.n - 1, n.j + n.d)] : g.T[n.j], lane, j, hold: n.d > 0, voie: 1, ...plus});
const tiers = y => { const c = []; let v = y + 1; for (let l = 0; l < 4; l++) { c.push(v % 3); v = (v - v % 3) / 3; } return c; }, TIERS = Array.from({length: 80}, (_, y) => tiers(y));
const QT = [3, 1, 0, 2];  // Kaleido : la voie de chaque quart de tour
const MODES = {
  touches(g, L, st, gr) {
    const lib = [-9, -9, -9, -9], out = []; let prev = [0, 0, 0, 0], pj = -99;
    motifs(g, L, 'mania', st, gr, (y, i) => { const c = TIERS[y], j = L[i].j, dt = pj > -99 ? g.T[j] - g.T[pj] : 9; let n = 0;
      for (let l = 0; l < 4; l++) if (c[l]) { n++; if (lib[l] > j - 2 || (c[l] === 2 && !L[i].d) || (dt < .12 && prev[l])) return false; }
      return n <= (st < 1.7 ? 1 : st < 2.6 ? 2 : 3) && !(L[i].d && !c.includes(2)); },
    (y, i) => { const c = TIERS[y], n = L[i], q = son(g, n.j); for (let l = 0; l < 4; l++) if (c[l]) { const len = c[l] === 2 && n.d ? g.T[Math.min(g.n - 1, n.j + n.d)] - g.T[n.j] : 0; out.push({t: g.T[n.j], len, kind: 'mania', lane: l, x: l * 64 + 32, y: 96, combo: 1, col: 0, hs: q.snd === 'snare' ? 8 : 0, cl: q.snd === 'snare' ? 8 : 0}); lib[l] = n.j + (len ? n.d : 0); } prev = c; pj = n.j; });
    return out;
  },
  tambour(g, L, st, gr) {
    const H = L.filter(n => !n.d && n.k !== 'spin'), Y = new Map(); let pj = -9; motifs(g, H, 'taiko', st, gr, (y, i) => y < 2 || g.T[H[i].j] - (i ? g.T[pj] : -9) > .24 && (!H[i + 1] || g.T[H[i + 1].j] - g.T[H[i].j] > .24), (y, i) => { const n = H[i], b = n.j / 12 | 0, t = g.T[n.j]; if (y < 2 && n.j % 12 === 0 && !g.ph[b] && g.S[n.j] > .42 && t - (i ? g.T[pj] : -9) > .24 && (!H[i + 1] || g.T[H[i + 1].j] - t > .24) && u(g, n.j, 4, gr) < .7) y += 2; Y.set(n, y); pj = n.j; });
    return L.map(n => { const y = Y.get(n) ?? 0, t = g.T[n.j], len = n.d ? g.T[Math.min(g.n - 1, n.j + n.d)] - t : 0; return {t, len, kind: n.k === 'spin' ? 'spin' : n.d ? 'slide' : 'circle', x: 128, y: 96, combo: 1, col: 0, hs: (y & 1 ? 8 : 0) | (y & 2 ? 4 : 0), reps: 1, kiai: g.en[n.j / 12 | 0] > .72}; });
  },
  neotha(g, L, st, gr) { const out = []; motifs(g, L, 'rhythia', st, gr, null, (y, i) => out.push({t: g.T[L[i].j], len: 0, kind: 'circle', x: 128, y: 96, gx: y % 3, gy: y / 3 | 0})); return out; },
  cavale(g, L, st, gr) {
    const out = [], lib = [-9, -9]; motifs(g, L, 'muse', st, gr, (y, i) => { const j = L[i].j, v = y + 1; return !((v & 1 && lib[0] > j) || (v & 2 && lib[1] > j)) && !(v === 3 && (st < 2.8 || (i && g.T[j] - g.T[L[i - 1].j] < .16))); },
      (y, i) => { const n = L[i], v = y + 1; for (const l of [0, 1]) if (v & (1 << l)) { out.push(N0(g, {j: n.j, d: v === 3 ? 0 : n.d}, l)); lib[l] = n.j + n.d; } }); return out;
  },
  // Aegis : le bouclier va d'une comète à l'autre à une vitesse tenable ; l'anneau tombe sur les accents
  pulsar(g, L, st, gr) {
    const out = []; let p = 0, pt = -9, ra = -9; motifs(g, L, 'saber', st, gr, (y, i) => { const t = g.T[L[i].j]; if (y === 8) return t - ra > .9 && t - pt > .2; const d = Math.abs(((y - p) % 8 + 12) % 8 - 4); return d <= Math.max(1, Math.floor((t - pt) / .085)); },
      (y, i) => { const t = g.T[L[i].j]; out.push(N0(g, {j: L[i].j, d: 0}, y, y === 8 ? 0 : 1)); if (y === 8) ra = t; else p = y; pt = t; }); return out;
  },
  valse: (g, L) => L.map(n => N0(g, {j: n.j, d: 0}, 0)),
  // Glide : la place des fruits d'osu!catch devient l'altitude ; les longues notes, des courants qui montent ou plongent ; les accents du refrain, les portes du turbo
  sillage(g, L, st, gr) {
    const out = []; let p = 1, pt = -9, por = -9; motifs(g, L, 'catch', st, gr, (y, i) => { const n = L[i], t = g.T[n.j], a = y >> 2, b = y & 3; return Math.abs(a - p) <= Math.max(1, Math.floor((t - pt) / .11)) && (n.d ? Math.abs(b - a) <= Math.max(0, Math.floor((g.T[Math.min(g.n - 1, n.j + n.d)] - t) / .28)) : a === b); },
      (y, i) => { const n = L[i], t = g.T[n.j], a = cl(y >> 2, 0, 3), b = y & 3; if (!n.d && n.j % 48 === ((4 - g.ph[0]) % 4) * 12 && g.S[n.j] > .45 && t - por > 3 && t - pt > .25) { out.push(N0(g, n, 4)); por = t; return; }
        const o = N0(g, n, a, 1); if (n.d && b !== a && o.end - o.t >= .28) { o.to = b; o.kind = 'dive'; } out.push(o); p = n.d ? b : a; pt = o.end; }); return out;
  },
  // Rails : les centres et les rebords d'osu!taiko deviennent la gauche et la droite ; la mesure la plus calme de chaque phrase de huit se vide pour une boucle
  aiguillage(g, L, st, gr) {
    const vide = new Set(); let b0 = g.ph.findIndex(p => !p); for (let b = b0 + 32; b + 32 < g.nb; b += 64) { let m = 9, k = b; for (let q = b; q <= b + 28; q += 4) if (g.en[q] < m) { m = g.en[q]; k = q; } const w = Math.ceil(2.6 / (g.bt[k + 1] - g.bt[k])); for (let q = 0; q < Math.max(4, w); q++) vide.add(k + q); }
    L = L.filter(n => !vide.has(n.j / 12 | 0)).map(n => ({j: n.j, d: 0})); let run = 0, pv = -1; const out = []; motifs(g, L, 'taiko', st + .6, gr, y => y < 2 && !(run >= 3 && y === pv), (y, i) => { run = y === pv ? run + 1 : 0; pv = y; out.push(N0(g, L[i], y & 1)); }); return out;
  },
  // Echo : l'orbe va d'un gong à l'autre ; deux coups serrés de la musique rebondissent sur le même ; une note longue résonne
  ricochet(g, L) { let s = 1, pe = -9, dbl = 0; return L.map(n => { const t = g.T[n.j]; if (t - pe < .17 && !dbl) dbl = 1; else { s = 1 - s; dbl = 0; } const o = N0(g, n, s); pe = o.end; return o; }); },
  // Kaleido : des tours, des allers-retours et des paliers ; jamais un demi-tour trop vite
  prisme(g, L, st, gr) {
    const out = []; let q = 0, pt = -9; figures(g, L, gr, (n, i, k, h, mi) => { const t = g.T[n.j], dt = t - pt, s = mi ? -1 : 1, F = h * 5 | 0; let d = F === 0 ? s : F === 1 ? (k & 1 ? -s : s) : F === 2 ? (k & 1 ? 0 : s) : F === 3 ? (k % 3 ? s : 0) : (k & 1 ? s : 2);
      if (dt < SERRE.prisme[3] * 1.05 && Math.abs(d)) d = 0; if (Math.abs(d) === 2 && dt < Math.max(.42, .8 - st * .1)) d = s; q = ((q + d) % 4 + 4) % 4; const o = N0(g, n, QT[q], 1); out.push(o); pt = o.end; }); return out;
  },
  // Anvil : l'acte I bat au milieu, tenues comprises ; les actes II et III prennent les deux mains de Muse Dash
  forge(g, L, st, gr) {
    const a = L[0] ? g.T[L[0].j] : 0, z = L.length ? g.T[L.at(-1).j] : 1, t1 = a + (z - a) / 3, t2 = a + (z - a) * 2 / 3, out = L.filter(n => g.T[n.j] < t1).map(n => N0(g, n, 0)), R = L.filter(n => g.T[n.j] >= t1).map(n => ({j: n.j, d: 0})); let pv = 0, run = 0;
    motifs(g, R, 'muse', st, gr, (y, i) => { const t = g.T[R[i].j], dt = i ? t - g.T[R[i - 1].j] : 9; return y === 2 ? t > t2 && dt > .2 : !(y === pv && (dt < .15 || run >= 3)); }, (y, i) => { run = y === pv ? run + 1 : 0; pv = y; if (y === 2) out.push(N0(g, R[i], 1), N0(g, R[i], 2)); else out.push(N0(g, R[i], y + 1)); }); return out;
  },
  // Gravity : des escaliers entre les trois orbites ; deux coups serrés de la musique : l'étoile double ; une note tenue : l'astéroïde ; le début d'une phrase : le demi-tour
  orbites(g, L, st, gr, on) {
    const out = [], calme = on('SP'), met = on('ML'), pose = (n, lane, to, kind) => out.push(N0(g, {j: n.j, d: 0}, lane, 0, {to, ...(kind ? {kind} : {})})); let p = 1, pt = -9, x = -9, saute = false;
    figures(g, L, gr, (n, i, k, h, mi) => { if (saute) { saute = false; return; } const t = g.T[n.j], nx = L[i + 1], gap = nx ? g.T[nx.j] - t : 9, b = n.j / 12 | 0; if (t - pt < .1) return; pt = t;
      if (!calme && st >= 3 && n.j % 12 === 0 && !g.ph[b] && t - x > 6 && gap > .3 && g.en[b] > .5) { pose(n, 0, p, 'rev'); pose(n, 1, p, 'rev'); x = t; return; }
      if (!calme && (met || st >= 2) && gap > .3 && t - x > (met ? .9 : 2.5) && (n.d >= 12 || met)) { pose(n, 2, p, 'moon'); x = t; return; }
      if (!calme && st >= 2.6 && p !== 1 && gap < .19 && gap > .08 && (!L[i + 2] || g.T[L[i + 2].j] - g.T[nx.j] > .22)) { const up = p === 0; pose(n, up ? 1 : 0, 1, 'dbl1'); p = up ? 2 : 0; pose(nx, up ? 1 : 0, p, 'dbl2'); pt = g.T[nx.j]; saute = true; return; }
      const F = h * 3 | 0, up = p === 0 || (p === 1 && (F === 0 ? !mi : F === 1 ? mi : (k >> 1 & 1) === 0)); p += up ? 1 : -1; pose(n, up ? 1 : 0, p); }); return out;
  },
  // Swing : on attrape sur une note et on lâche sur la suivante, de préférence d'un temps fort à l'autre ; les notes serrées ou seules sont des lanternes
  liane(g, L, st) {
    const out = [], z = cl((st - 1.8) / 3, 0, 1), GM = .36 - .2 * z, PA = .2 - .1 * z; let lib = -9; for (let i = 0; i < L.length; i++) { const n = L[i], t = g.T[n.j]; if (t < lib) continue; let o;
      if (n.d && g.T[Math.min(g.n - 1, n.j + n.d)] - t > GM) { o = N0(g, n, 0); o.end = Math.min(o.end, t + 3); }
      else { let k = i + 1; while (k < L.length && g.T[L[k].j] - t < GM) k++; const m = L[k], d = m ? g.T[m.j] - t : 9; o = N0(g, d > 1.6 || (n.j % 12 && d < GM * 2 && m.j % 12 === 0 && L[k + 1]) ? {j: n.j, d: 0} : {j: n.j, d: m.j - n.j}, 0); }
      if (o.end - o.t >= 1) o.kind = 'tour'; out.push(o); lib = o.end + PA; } return out;
  },
  // Titan : une phrase par mesure (ou deux si elles sont courtes), un silence avant la suivante ; le monstre attaque quand la musique monte, s'ouvre au refrain, se ferme au calme
  titan(g, L, st, gr) {
    const out = [], m = (g.bt[g.nb >> 1] - g.bt[(g.nb >> 1) - 4]), W = m < 1.7 ? 8 : m > 3.4 ? 2 : 4, P = new Map(); for (const n of L) { const b = n.j / 12 | 0, k = Math.floor((b - g.ph[b] + (W === 8 && (((b - g.ph[b]) / 4) & 1) ? -4 : 0)) / W) * W + (W === 2 ? (g.ph[b] >> 1) * 2 : 0); if (!P.has(k)) P.set(k, []); P.get(k).push(n); }
    const K = [...P.keys()].sort((a, b) => a - b), I = []; let ph = 0; K.forEach((k, q) => { const N = P.get(k), sx = K[q + 1] != null ? g.T[P.get(K[q + 1])[0].j] : 1e9; let end = -9, nb = 0; const b = N[0].j / 12 | 0, e = g.en[b], e0 = g.en[Math.max(0, b - W)], h = h01(g.fam[b], 5, gr); let it = e > e0 + .06 ? 'A' : e > .62 ? (h < .6 ? 'O' : 'A') : h < .5 ? 'N' : h < .8 ? 'A' : 'O'; if (it === I.at(-1) && it === I.at(-2)) it = it === 'A' ? 'O' : 'A';
      for (const n of N) { const o = N0(g, n, 0); o.end = Math.min(o.end, o.t + 2.4); if (o.t < end + .1 || o.end > sx - .42) continue; o.ph = ph; o.it = it; out.push(o); end = o.end; nb++; } if (nb) { I.push(it); ph++; } });
    for (const o of out) if (o.ph === ph - 1) o.it = 'O'; return out;
  },
};
// tous les modes sont prêts : les réseaux appris sont là
export const niveauxPrets = () => !!reseau('R');
// -> les notes d'un niveau, dans le format de son mode (Orbe : celles d'obChart ; les modes à voies : {t, end, lane, j}, marquées voie)
export function niveau(gm, a, diff, o = {}) {
  const g = grilleDe(a), [jeu, buts] = DE[gm], S5 = /^S\d+$/.test(diff) ? +diff.slice(1) : 0, k = S5 ? cl((S5 - 1.5) / 1.4, 0, 3) : NIV[diff] ?? 1, i = Math.min(2, k | 0), st = o.st ?? (S5 && gm === 'orbe' ? S5 : S5 ? buts[i] + (buts[i + 1] - buts[i]) * (k - i) + Math.max(0, S5 - 6) * .6 : buts[k]);
  const ser = SERRE[gm], min = ser[i] + (ser[i + 1] - ser[i]) * (k - i), graine = o.graine || 0, on = o.on || (() => false);
  // le rythme est refait un peu plus ou un peu moins chargé tant qu'il s'écarte de la densité voulue (un morceau calme garde moins de notes qu'un morceau vif)
  const np = NPS[gm], vif = cl(.82 + .5 * (g.bu.reduce((x, y) => x + y, 0) / g.nb - .12), .82, 1.08), but = (np[i] + (np[i + 1] - np[i]) * (k - i)) * vif * (S5 > 6 ? 1 + (S5 - 6) * .12 : 1); let L, biais = {touches: [1.6, 1.2, .3, .2], cavale: [.9, .7, .3, .5], tambour: [.4, .5, .2, .2], prisme: [-.5, -.5, -.6, -.5], aiguillage: [-.3, -.3, -.5, -.5]}[gm]?.[Math.round(k)] || 0, ec = 9;
  for (let q = 0; q < 3 || q < 6 && Math.abs(ec) > .2; q++) { const R = rythme(g, jeu, st, graine, {min, biais, lim: [1.9, 1.6, 1.3, 1.1][Math.round(k)], sansToupie: gm !== 'tambour', sansTenue: ['neotha', 'pulsar', 'valse', 'aiguillage'].includes(gm)}); let du = .1; for (let x = 1; x < R.length; x++) du += Math.min(2, g.T[R[x].j] - g.T[R[x - 1].j]);
    const e = Math.log(but / Math.max(.05, R.length / Math.max(du, a.len * .35))); if (Math.abs(e) < Math.abs(ec)) { ec = e; L = R; } if (Math.abs(e) < .15) break; biais = cl(biais + e * 1.6, -2.5, 3.5); }
  if (gm === 'orbe') return orbe(g, L, st, o.S || obStats(diff, a.len), graine, obEnergy({rms: a.rms, fps: a.fps, len: a.len, toB: g.toB}, []));
  return MODES[gm](g, L, st, graine, on).sort((x, y) => x.t - y.t || x.lane - y.lane);
}
export { DE };
