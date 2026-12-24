// Les maps d'Orbe : le terrain, les styles et les réglages d'un niveau, la fabrication des notes d'un morceau (obChart)
// et le calcul des étoiles d'osu!lazer (obStarsX). Sorti de legacy.js : rien ici ne touche à la partie en cours.
import { seeded } from './engine/songs.js';

// les données d'Orbe (games.json), données par legacy.js à son ouverture : le style et la variante choisis pour un niveau
export const ST = {games: {}};

const OB = {X0: 32, Y0: 28, PW: 256, PH: 192,  // le terrain (4:3) dans la toile de 320 × 240
  COLS: ['#ff4fa8', '#3fe0ff', '#ffd84a', '#7ee07a'], KEYS: ['w', 'x', 'z', 'c'], SPIN_R: 74};
// les réglages d'un niveau, comme dans les jeux du genre : CS (taille des orbes), AR (le temps où on les voit venir), OD (la précision demandée),
// et le style de la map, tiré du morceau (le même à toutes ses difficultés) : il change les rythmes, le placement et ces réglages
const OB_STYLES = [
  {name: 'Sauts', cs: -.6, ar: .2, od: 0, sp: 1.5, fill: .4, stream: .1, run: 3, w: 3, slide: .7, sv: 1, pat: ['zig', 'tri', 'star', 'square']},
  {name: 'Streams', cs: .3, ar: 0, od: 0, sp: .8, fill: 1.1, stream: 2, run: 33, w: 1, slide: .6, sv: 1, pat: ['flow', 'flow', 'zig']},
  {name: 'Précision', cs: 1.8, ar: -.2, od: 1.2, sp: .95, fill: .6, stream: .3, run: 5, w: 1.5, slide: .9, sv: .9, pat: ['square', 'flow', 'tri']},
  {name: 'Technique', cs: .5, ar: .1, od: .6, sp: 1.05, fill: 2, stream: .5, run: 7, w: 1, slide: 1.3, sv: 1.35, pat: ['flow', 'zig', 'tri', 'square']},
  {name: 'Glissières', cs: 0, ar: 0, od: 0, sp: 1.15, fill: .6, stream: .4, run: 5, w: 1, slide: 2.2, sv: 1.6, pat: ['flow', 'flow', 'tri']},
  {name: 'Mixte', cs: 0, ar: 0, od: .3, sp: 1.1, fill: 1, stream: .5, run: 5, w: 2, slide: 1, sv: 1.1, pat: ['flow', 'zig', 'tri', 'square', 'star']},
];
// le niveau (1 à 10) choisi : il règle tout le reste
const obLevel = d => /^S\d+$/.test(d) ? +d.slice(1) : {facile: 2, normal: 4, difficile: 6, expert: 8}[d] || 4;
const obClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const obStyle = (len, name) => { if (name) { const f = OB_STYLES.find(x => x.name === name); if (f) return f; } let v = seeded(Math.round(len * 1000) ^ 0x51ed)() * OB_STYLES.reduce((a, x) => a + x.w, 0); return OB_STYLES.find(x => (v -= x.w) < 0) || OB_STYLES[0]; };  // les Sauts plus souvent, les Streams plus rares
const obVarStyle = key => (ST.games.orbeVar || {})[key] ? (ST.games.orbeVarSt || {})[key] || null : null;  // le style choisi pour la variante d'un niveau
// l'AR selon les étoiles de la map (comme les maps classées d'osu!) : 4 à 1,5 étoile, 7,6 à 3,5, 9 à 5, puis jusqu'à 10
const OB_ARS = [[0, 3], [1.5, 4], [2.5, 5.7], [3.5, 7.6], [4.2, 8.5], [5, 9], [6, 9.3], [7, 9.6], [8, 10]];
const obArStars = v => { for (let i = 1; i < OB_ARS.length; i++) if (v <= OB_ARS[i][0]) { const [a, x] = OB_ARS[i - 1], [b, y] = OB_ARS[i]; return x + (y - x) * (v - a) / (b - a); } return 10; };
console.assert(obArStars(5) === 9 && obArStars(1.5) === 4 && obArStars(12) === 10, 'obArStars');
function obStats(diff, len, sty, stars) {  // r : le rayon des orbes ; pre : le temps où on les voit venir (s) ; pk : la sévérité (les fenêtres PARFAIT / BIEN / OK divisées par pk)
  const lv = obLevel(diff), st = obStyle(len, sty), cs = obClamp(3.2 + lv * .11 + st.cs * .3, 3, 4.6), ar = obClamp((stars != null ? obArStars(stars) : lv <= 5 ? 4 + lv : 9 + (lv - 5) * .2) + st.ar, 3, 10), od = obClamp(.8 + lv * .92 + st.od * .6, 2, 9.5);
  return {lv, st, cs, ar, od, r: Math.round(27.2 - 2.24 * cs), pre: (ar < 5 ? 1800 - 120 * ar : 1200 - 150 * (ar - 5)) / 1000, pk: .045 / ((80 - 6 * od) / 1000)};
}
// une glissière : un arc (courbe de Bézier) échantillonné, avec la longueur parcourue à chaque point pour avancer la boule à vitesse constante
function obPath(sx, sy, cx, cy, ex, ey) {
  const pts = []; let len = 0;
  for (let i = 0; i <= 32; i++) { const t = i / 32, u = 1 - t, x = u * u * sx + 2 * u * t * cx + t * t * ex, y = u * u * sy + 2 * u * t * cy + t * t * ey; if (pts.length) len += Math.hypot(x - pts.at(-1)[0], y - pts.at(-1)[1]); pts.push([x, y, len]); }
  return pts;
}
function obAt(pts, f) {  // le point à la fraction f (0..1) de la longueur
  const L = pts.at(-1)[2] * obClamp(f, 0, 1); let i = 1; while (i < pts.length - 1 && pts[i][2] < L) i++;
  const a = pts[i - 1], b = pts[i], k = b[2] > a[2] ? (L - a[2]) / (b[2] - a[2]) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
// où est la boule d'une glissière à l'instant now : elle fait l'aller, puis le retour si la glissière se répète
function obBall(n, now) { const f = obClamp((now - n.t) / n.len, 0, 1) * n.reps, pass = Math.min(n.reps - 1, Math.floor(f)), k = f - pass; return obAt(n.pts, pass % 2 ? 1 - k : k); }
const obEnd = n => n.kind === 'slide' ? obAt(n.pts, n.reps % 2 ? 1 : 0) : [n.x, n.y];
// les notes du morceau deviennent une map : même tirage sur tous les PC
// le temps compté en temps musicaux, et l'inverse : une grille fixe, ou la carte des temps d'une musique importée dont le tempo bouge
const obToB = (c, t) => c.toB ? c.toB(t) : (t - (c.beat0 || 0)) / ((c.step || .125) * 4);
const obToT = (c, b) => c.toT ? c.toT(b) : (c.beat0 || 0) + b * (c.step || .125) * 4;
// l'énergie de chaque mesure (0 à 1) : refrain chargé, couplet, passage calme ; et le « kiai » : 4 mesures de suite ou plus parmi les plus chargées
function obEnergy(c, base) {
  const nb = Math.max(1, Math.ceil(obToB(c, c.len) / 4) + 1), e = new Float32Array(nb), bar = t => obClamp(Math.floor(obToB(c, t) / 4), 0, nb - 1);
  if (c.rms) { const cnt = new Float32Array(nb); for (let i = 0; i < c.rms.length; i += 2) { const b = bar(i / c.fps); e[b] += c.rms[i]; cnt[b]++; } for (let b = 0; b < nb; b++) e[b] /= cnt[b] || 1; }
  else { const wt = {kick: 1, snare: 1.2, hat: .35, arp: .5, lead: .6, bass: .25}; for (const ev of c.events || []) e[bar(ev.t)] += wt[ev.k] || .3; for (const n of base) e[bar(n.t)] += .8 + (n.acc || 0); }
  const s = [...e].sort((a, b) => a - b), lo = s[Math.floor(nb * .1)], hi = s[Math.floor(nb * .95)] || 1, E = Array.from(e, v => obClamp((v - lo) / (hi - lo || 1), 0, 1));
  const sm = E.map((v, b) => (v * 2 + (E[b - 1] ?? v) + (E[b + 1] ?? v)) / 4), kiai = sm.map(v => v >= .7);
  for (let b = 0; b < nb;) { let j = b; while (j < nb && kiai[j]) j++; if (j - b < 4) for (let k = b; k < j; k++) kiai[k] = false; b = Math.max(j, b + 1); }
  const calm = sm.map((v, b) => hi - lo > 1e-6 && v <= .1 && e[b] > 0);
  return {E: t => sm[bar(t)], kiai: t => kiai[bar(t)], calm: t => calm[bar(t)]};
}
// les formes de glissières, comme dans osu! : droite, courbe douce, arc de cercle parfait, en S, crochet, vague, zigzag (technique), presque un tour complet.
// Dessinées à plat (départ en 0, vers la droite, longueur 1), puis tournées, mises à la bonne longueur, et ramenées à 33 points également espacés
function obBez(P, n = 24) { const out = []; for (let i = 0; i <= n; i++) { let q = P; const t = i / n; while (q.length > 1) q = q.slice(1).map((p, j) => [q[j][0] + (p[0] - q[j][0]) * t, q[j][1] + (p[1] - q[j][1]) * t]); out.push(q[0]); } return out; }
const obArc = th => Array.from({length: 33}, (_, i) => { const u = i / 32 * th; return [Math.sin(u) / th, (1 - Math.cos(u)) / th]; });  // un arc de longueur 1 qui tourne de th
const OB_SHAPES = {
  line: () => [[0, 0], [1, 0]],
  curve: (s, R) => obBez([[0, 0], [.5, (.22 + R() * .25) * s], [1, 0]]),
  arc: (s, R) => obArc((1 + R() * 1.3) * s),
  S: s => obBez([[0, 0], [.35, .42 * s], [.65, -.42 * s], [1, 0]]),
  hook: s => [...obBez([[0, 0], [.55, 0]], 6), ...obBez([[.55, 0], [.95, 0], [1, .4 * s]], 16).slice(1)],
  wave: s => Array.from({length: 33}, (_, i) => [i / 32, Math.sin(i / 32 * 2 * Math.PI) * .13 * s]),
  zig: s => [[0, 0], [.3, .2 * s], [.6, -.2 * s], [.88, .12 * s], [1, 0]],
  loop: (s, R) => obArc((4.4 + R() * .7) * s),
};
function obShape(kind, s, R, x, y, a, L) {  // -> les points [x, y, longueur parcourue] de la forme posée en (x, y), tournée de a, longue de L
  let P = OB_SHAPES[kind](s, R), len = 0; const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const k = L / len, raw = [];
  P.forEach(([u, v], i) => { const px = x + (u * ca - v * sa) * k, py = y + (u * sa + v * ca) * k; raw.push([px, py, i ? raw[i - 1][2] + Math.hypot(px - raw[i - 1][0], py - raw[i - 1][1]) : 0]); });
  const tot = raw.at(-1)[2], out = []; let j = 1;  // en un seul passage le long de la forme
  for (let i = 0; i <= 32; i++) {
    const L = tot * i / 32; while (j < raw.length - 1 && raw[j][2] < L) j++;
    const p = raw[j - 1], q = raw[j], f = q[2] > p[2] ? (L - p[2]) / (q[2] - p[2]) : 0, px = p[0] + (q[0] - p[0]) * f, py = p[1] + (q[1] - p[1]) * f;
    out.push([px, py, i ? out[i - 1][2] + Math.hypot(px - out[i - 1][0], py - out[i - 1][1]) : 0]);
  }
  return out;
}
console.assert(['line', 'curve', 'arc', 'S', 'hook', 'wave', 'zig', 'loop'].every(k => { const p = obShape(k, 1, seeded(1), 50, 50, .3, 80); return p.length === 33 && Math.abs(p.at(-1)[2] - 80) < 6 && Math.hypot(p[0][0] - 50, p[0][1] - 50) < .01; }), 'obShape');
const obPick = (w, R) => { const e = Object.entries(w).filter(x => x[1] > 0), tot = e.reduce((s, x) => s + x[1], 0); let v = R() * tot; for (const [k, q] of e) if ((v -= q) <= 0) return k; return e.at(-1)[0]; };
// les motifs, au choix pour chaque sorte de rythme : tirés au hasard (le même niveau donne toujours la même map, une autre variante en donne une autre),
// plus ou moins souvent selon le style du morceau, le niveau et le refrain, et jamais deux fois de suite le même
const OB_FMT = {
  stream: {curve: 3, S: 2, spiral: 1, zigzag: 1.2, square: .8, line: .6, spaced: 0},
  burst: {line: 2, angle: 2, back: 1, stack: 0},
  jump: {tri: 2, square: 2, star: 1.2, zig: 1.5, pent: 1, wide: 1, rot: 1, cross: .8, flowJ: 1.5, back: 1, ramp: .8},
  free: {flow: 3, arc: 1.5, snap: 1.5},
};
function obFmtW(type, st, lv, kiai) {
  const w = {...OB_FMT[type]}, nm = st.name;
  if (type === 'stream') { if (nm === 'Streams') { w.S += 1; w.zigzag += .8; w.square += .6; } w.spaced = lv >= 8 && (nm === 'Streams' || nm === 'Sauts') ? 1 : 0; if (lv < 5) w.zigzag = w.square = 0; }
  if (type === 'burst') { w.stack = lv >= 4 ? 2 : 0; if (nm === 'Technique') w.back += 1; }
  if (type === 'jump') { if (nm === 'Sauts') { w.star += 1; w.wide += 1; w.cross += 1; } if (nm === 'Précision') { w.square += 1; w.tri += 1; } if (lv < 5) w.wide = w.cross = w.ramp = 0; if (lv < 4) w.star = 0; if (lv < 5) { w.zig = w.back = .3; w.tri = 1; w.flowJ += 2; } if (lv >= 7) { w.zig += 3; w.wide += 1.5; w.back += 2; w.star += 1; w.square = 1; w.pent = w.rot = w.flowJ = .4; } if (kiai) { w.wide += .8; w.star += .5; } }
  if (type === 'free') { if (nm === 'Technique') w.snap += 1.5; if (nm === 'Glissières') w.arc += 1.5; if (lv < 4) w.snap = 0; }
  return w;
}
function obChart(base, c, diff, info) {
  const S = obStats(diff, c.len, info && obVarStyle(info.key)), {lv, r} = S, step = c.step, beat = step * 4, vr = info ? (ST.games.orbeVar || {})[info.key] || 0 : 0;
  const rnd = seeded(Math.round(c.len * 1000) + base.length * 7919 + vr * 15485863), en = obEnergy(c, base);
  const stAt = t => S.st.name !== 'Mixte' ? S.st : OB_STYLES[seeded(Math.floor(obToB(c, t) / 32) + 77 + vr * 31)() * 5 | 0];  // Mixte : un autre style toutes les 8 mesures
  const K = t => Math.round(obToB(c, t) * 4), T = k => obToT(c, k / 4);
  const Kn = t => { const v = obToB(c, t) * 4, q = Math.round(v); return Math.abs(v - q) < .17 ? q : Math.round(v * 3) / 3; };  // triolets : au tiers de case, pas recollés sur la grille
  // 1. le rythme : un accord = un orbe, sur la grille des doubles-croches
  let ns = [];
  for (const n of base) { const p = ns.at(-1), k = Kn(n.t); if (p && p.k === k) { p.len = Math.max(p.len, n.len || 0); p.acc = Math.max(p.acc, n.acc || 0); continue; } ns.push({k, t: n.t, len: n.len || 0, acc: n.acc || 0, band: n.band}); }
  // les choix du rythme (glissière, double, stream) tirés selon le contenu de la mesure : une mesure qui revient est rythmée pareil, comme le ferait un mapper
  const hash = q => { let h = 2166136261; for (let i = 0; i < q.length; i++) h = Math.imul(h ^ q.charCodeAt(i), 16777619); return h; }, barSig = new Map();
  for (const n of ns) { const b = Math.floor(n.k / 16); barSig.set(b, (barSig.get(b) || '') + (n.k % 16).toFixed(2) + (n.len ? 'l' : '') + ','); }
  const rn = (n, salt) => seeded(hash((barSig.get(Math.floor(n.k / 16)) || '') + '|' + (n.k % 16).toFixed(2) + salt + vr + stAt(n.t).name))();
  // là où la musique est chargée (batterie, mélodie, attaques entendues) : les streams n'y vont que là ; le son de chaque case (grosse caisse, caisse claire, charleston)
  const evs = [...(c.events || []).filter(e => e.k !== 'bass' && e.k !== 'arp'), ...(c.peaks || [])], hits = new Set(evs.map(e => K(e.t))), snd = new Map();
  for (const e of evs) { const k = K(e.t), v = e.k || ['kick', 'snare', 'snare', 'hat'][e.band]; if (v === 'snare' || (v === 'kick' && snd.get(k) !== 'snare') || !snd.has(k)) snd.set(k, v); }
  const busy = t => { if (!hits.size) return 1; let m = 0; for (let k = K(t) - 4; k <= K(t) + 4; k++) m += hits.has(k); return m / 9; };
  const med = ns.map(n => busy(n.t)).sort((a, b) => a - b)[ns.length >> 1] || 0;
  // les glissières : les notes tenues, et d'autres suivies d'un blanc, selon le style
  ns.forEach((a, i) => { const st = stAt(a.t), g = (ns[i + 1]?.k ?? a.k + 99) - a.k;
    a.slide = a.len >= beat * .9 / (1 + st.slide);
    if (!a.slide && g >= 4 && rn(a, 's') < (st.slide - .8) * .35 + (lv < 4 ? .15 : 0) + (en.kiai(a.t) ? .08 : 0)) { a.len = (g - 2) * step; a.slide = true; }
    if (a.slide) a.len = Math.max(1, Math.min(Math.round(a.len / step), g - (g > 4 ? 2 : 1))) * step; });  // calée sur la grille, finie au moins une double-croche avant la note suivante
  // les doubles, triples et streams : des doubles-croches ajoutées entre deux notes, si le tempo le permet à ce niveau, plus souvent dans le refrain
  const minStep = lv >= 8 ? .068 : lv >= 6 ? .085 : lv >= 4 ? .11 : 9, maxRun = lv < 6 ? 5 : lv < 8 ? 9 : 17, add = [];
  let run = 1;
  for (let i = 0; i + 1 < ns.length; i++) {
    const a = ns[i], b = ns[i + 1], g = b.k - a.k, st = stAt(a.t), ek = .6 + .8 * en.E(a.t);
    if (step < minStep || a.slide || a.k % 1 || b.k % 1) { run = 1; continue; }  // autour d'un triolet : rien d'ajouté
    if (g === 1) { run++; continue; }
    const heard = (k0, k1) => !hits.size || Array.from({length: k1 - k0}, (_, j) => hits.has(k0 + j)).every(Boolean);  // pas de note inventée : sur un son entendu
    if (g <= 8 && heard(a.k + 1, b.k) && busy(a.t) >= Math.max(.3, med) && run + g <= maxRun + 1 && rn(a, 'r') < obClamp((lv - 4.5) * .07 * st.stream * ek, 0, .7)) {
      for (let k = a.k + 1; k < b.k; k++) add.push({k, t: T(k), len: 0}); run += g - 1; continue;
    }
    if (lv >= 3.5 && g <= 8 && heard(b.k - 1, b.k) && rn(a, 'f') < obClamp((lv - 3) * .06 * st.fill * ek, 0, .55)) {
      const m = g >= 3 && lv >= 5 && heard(b.k - 2, b.k) && rn(a, 't') < .5 ? 2 : 1; for (let j = m; j >= 1; j--) add.push({k: b.k - j, t: T(b.k - j), len: 0}); run = m + 1; continue;
    }
    run = 1;
  }
  ns = ns.concat(add).sort((a, b) => a.k - b.k); run = 1;
  { let alt = false, po = null, k0 = 0;  // alt : le stream a dépassé le plafond, on ne garde plus qu'une note sur deux jusqu'à sa fin
    ns = ns.filter(n => { const cont = po && n.k - po.k <= 1.4; po = n;
      if (!cont) { run = 1; alt = false; return true; }
      run++; const st = stAt(n.t), cap = step < minStep ? 1 : Math.min(maxRun, st.run + (lv >= 8 && st.name === 'Streams' ? 16 : 0));
      if (!alt && run <= cap) return true;
      if (!alt) { alt = true; k0 = n.k - 1; }
      return Number.isInteger(n.k - k0) && (n.k - k0) % 2 === 0; }); }
  // la moitié des notes d'une map d'osu! sont des glissières : une note et la suivante, un demi-temps ou un temps plus loin, n'en font qu'une (la tête sur l'une, le bout sur l'autre)
  if (lv >= 4.5) { let r0 = 0; ns.forEach((n, i) => { if (i && n.k - ns[i - 1].k > 1) r0 = i; n.r0 = r0; ns[r0].rn = i - r0 + 1; });  // rn : la longueur de la rafale ; un vrai stream (5 notes et plus) reste entier
    for (let i = 0; i + 1 < ns.length; i++) {
      const a = ns[i], two = ns[i + 2]?.k - a.k === 2, e = two ? i + 2 : i + 1, b = ns[e], g = b.k - a.k;  // deux doubles-croches de suite : la glissière passe sur celle du milieu
      if (ns.slice(i, e + 1).some(n => n.slide || ns[n.r0].rn >= 5) || (g !== 2 && g !== 4) || ns[e + 1]?.k - b.k < 1) continue;
      if (rn(a, 'd') < obClamp((g === 2 ? .85 : lv >= 7 ? .22 : .35) * Math.sqrt(stAt(a.t).slide) * (a.k % 4 ? .7 : 1), 0, .9)) { a.slide = true; a.len = g * step; for (let q = i + 1; q <= e; q++) ns[q].gone = true; i = e; }
    } }
  ns = ns.filter(n => !n.gone);
  // les « kick sliders » : un double isolé devient parfois une glissière très courte, comme dans osu!
  if (lv >= 4.5) for (let i = 0; i + 1 < ns.length; i++) {
    const a = ns[i], b = ns[i + 1], nx = ns[i + 2];
    if (a.slide || b.slide || b.k - a.k !== 1 || (i && a.k - ns[i - 1].k <= 1) || (nx && nx.k - b.k < 3)) continue;
    if (rn(a, 'k') < ({Technique: .35, 'Glissières': .3}[stAt(a.t).name] || .12)) { a.slide = a.kick = true; a.len = step; b.gone = true; i++; }
  }
  ns = ns.filter(n => !n.gone);
  // les glissières rythmiques : un triple isolé devient une glissière très courte avec un retour (la tête, le retour et le bout sur les trois notes)
  if (lv >= 5) for (let i = 0; i + 2 < ns.length; i++) {
    const a = ns[i], b = ns[i + 1], d = ns[i + 2], nx = ns[i + 3];
    if (a.slide || b.slide || d.slide || b.k - a.k !== 1 || d.k - b.k !== 1 || (i && a.k - ns[i - 1].k <= 1) || (nx && nx.k - d.k < 2)) continue;
    if (rn(a, 'b') < ({Technique: .45, 'Glissières': .4}[stAt(a.t).name] || .15)) { a.slide = a.kick = a.rep = true; a.len = step * 2; b.gone = d.gone = true; i += 2; }
  }
  ns = ns.filter(n => !n.gone);
  // comme dans les vraies maps : presque pas de doubles isolés (complétés en triples si la musique le permet, sinon la note hors du temps s'en va) ; les longues rafales sont coupées après trois notes, sauf dans un morceau à streams
  if (lv >= 4.5) {
    const rafales = () => { const L = []; let r = null; ns.forEach((n, i) => { if (n.slide) { r = null; return; } if (r && n.k - r.at(-1).k === 1) r.push(n); else L.push(r = [n]); }); return L; };
    for (const r of rafales()) if (r.length >= 5 && r.length <= 8 && rn(r[0], 'c') > .3 * stAt(r[0].t).stream) r[3].gone = true;
    ns = ns.filter(n => !n.gone); const pris = new Set(ns.map(n => n.k)), fin = n => n.k + (n.slide ? Math.round(n.len / step) : 0), plus = [];
    for (const r of rafales()) { if (r.length !== 2) continue; const [a, b] = r, i = ns.indexOf(a), av = i ? fin(ns[i - 1]) : -9, ap = ns[i + 2]?.k ?? 1e9;
      const k = ap - b.k > 2 && hits.has(b.k + 1) ? b.k + 1 : a.k - av > 2 && hits.has(a.k - 1) ? a.k - 1 : null;
      if (k != null && !pris.has(k) && rn(a, 'x') < .7) { plus.push({k, t: T(k), len: 0}); pris.add(k); } else if (rn(a, 'y') < .85) (a.k % 2 ? a : b).gone = true; }
    ns = ns.filter(n => !n.gone).concat(plus).sort((p, q) => p.k - q.k);
  }
  // les passages calmes (4 mesures ou plus) : une vraie pause, ou une toupie au début (pas trop souvent, pas trop longue)
  { let b0 = null; const bars = new Map(); for (const n of ns) { const b = Math.floor(obToB(c, n.t) / 4); if (en.calm(n.t)) (bars.get(b) || bars.set(b, []).get(b)).push(n); }
    const runs = []; for (const b of [...bars.keys()].sort((p, q) => p - q)) { if (b0 && b === b0.at(-1) + 1) b0.push(b); else runs.push(b0 = [b]); }
    let lastS = -99;
    for (const R of runs) { if (R.length < 4) continue; const inR = R.flatMap(b => bars.get(b)), t0 = inR[0].t;
      if (t0 - lastS > 25 && rn(inR[0], 'p') < .5) { const len = Math.min(R.length * 4 - 1.5, 8) * beat; if (len >= beat * 3 && len <= 7) { lastS = t0; Object.assign(inR[0], {slide: false, kick: false, rep: false, len, spin: true}); inR.slice(1).forEach(n => { if (n.t < t0 + len + beat) n.gone = true; }); } }
      for (const n of inR) if (!n.spin && n.t >= t0 + beat * 4 && n.t < obToT(c, (R.at(-1) + 1) * 4) - beat * 2) n.gone = true; }  // le milieu du passage : vide
    ns = ns.filter(n => !n.gone); }
  // 2. les combos : toutes les deux mesures, chaque mesure dans le refrain (jamais au milieu d'un stream), une toupie à part
  const groups = []; let grp = null, last = -9, lastSpin = -99, bar = -99, prevSlide = false;
  for (const n of ns) {
    if (n.t < last + .05) continue;  // tombe pendant la glissière ou la toupie d'avant : laissée de côté
    if (n.spin || n.len >= beat * 3 && n.t - lastSpin > 20) { lastSpin = n.t; groups.push({spin: n}); grp = null; bar = -99; last = n.t + n.len; prevSlide = false; continue; }
    n.inStream = n.t - last < step * 1.5 && !prevSlide; n.snd = snd.get(n.k) || (n.band != null ? ['kick', 'snare', 'snare', 'hat'][n.band] : null); n.kiai = en.kiai(n.t);
    const bb = Math.floor(obToB(c, n.t) / (n.kiai || lv >= 5 ? 4 : 8));
    if (!grp || (!n.inStream && (bb !== bar || grp.ns.length >= 8)) || grp.ns.length >= 16) { bar = bb; groups.push(grp = {ns: [], st: stAt(n.t), E: en.E(n.t), kiai: n.kiai}); }
    grp.ns.push(n); last = n.t + (n.slide ? n.len : 0); prevSlide = n.slide;
  }
  // 3. le placement, combo par combo, comme un mapper. Le combo est coupé en morceaux selon le rythme (stream, rafale, sauts réguliers, le reste),
  // chacun avec un motif tiré au hasard ; l'écart suit toujours le temps (plus grand dans le refrain et sur les accents) ; contre un bord, la direction
  // tourne un peu plutôt que de casser l'écart ; jamais un orbe sur un orbe ou sur le tube d'une glissière encore à l'écran ; essayé dans 8 directions
  const lent = lv >= 6 ? obClamp(beat / .36, 1, 1.35) : 1;  // sur un morceau lent, un mappeur écarte plus les sauts
  const M = r + 2, inside = (x, y) => x >= M && x <= OB.PW - M && y >= M && y <= OB.PH - M, out = [], shapes = new Map(), used = {};
  const near = (n, x, y, objs, from = 0) => {
    const test = o => { if (o.t >= n.t || o.t + (o.len || 0) < n.t - S.pre) return false; if (Math.hypot(o.x - x, o.y - y) < r * 1.8) return true;
      if (o.pts) for (let q = 3; q < o.pts.length; q += 3) if (Math.hypot(o.pts[q][0] - x, o.pts[q][1] - y) < r * 1.7) return true; return false; };
    for (let i = objs.length - 1; i >= from; i--) if (test(objs[i])) return true;
    for (let i = out.length - 1, j = 0; i >= 0 && j < 20; i--, j++) if (test(out[i])) return true;
    return false;
  };
  const pickF = (type, G, R) => { const w = obFmtW(type, G.st, lv, G.kiai); if (used[type] && w[used[type]]) w[used[type]] *= .25; return used[type] = obPick(w, R); };
  const TURN = {tri: 2 * Math.PI / 3, square: Math.PI / 2, star: 4 * Math.PI / 5, pent: 2 * Math.PI / 5, wide: Math.PI, rot: Math.PI / 2 + .25};
  let lastShape = '';
  function place(G, x0, y0, a, turn, R, col, sc = 1, cap = Infinity) {  // cap : déjà pire que le meilleur essai -> abandon
    const st = G.st, ns = G.ns, objs = [], dm = (.85 + .3 * G.E) * (G.kiai ? 1.1 : 1), sv = (34 + lv * 8) * st.sp * sc, ds = obClamp(step / beat * sv * 1.2, r * .8, r * 1.4);
    const gs = ns.map((n, i) => i ? Math.round((n.t - ns[i - 1].t - (ns[i - 1].slide ? ns[i - 1].len : 0)) / step) : 99), mv = [];
    for (let i = 1; i < ns.length;) {  // les morceaux du combo : un même écart de suite (sans glissière au milieu)
      let j = i; while (j + 1 < ns.length && gs[j + 1] === gs[i] && !ns[j].slide) j++;
      const cnt = j - i + 1, type = gs[i] === 1 ? (cnt >= 3 ? 'stream' : 'burst') : cnt >= 2 && !ns[i - 1].slide ? 'jump' : 'free'; let f = pickF(type, G, R);
      for (let q = 0; q < cnt; q++) { if (type === 'jump' && q && q % 4 === 0) f = pickF(type, G, R); mv[i + q] = {type, f, q: type === 'jump' ? q % 4 : q, cnt}; }
      i = j + 1;
    }
    let bend = (.16 + R() * .16) * turn, x = x0, y = y0, bad = 0, combo = 0, flow = 0, base = a, shape = lastShape;
    for (let i = 0; i < ns.length; i++) {
      const n = ns[i]; if (bad >= cap) return {objs, x, y, a, bad: Infinity, shape};
      let d = 0; const m = mv[i];
      if (!i) { d = out.length ? obClamp((n.t - (out.at(-1).t + out.at(-1).len)) / beat * sv * dm, r * 1.5, 150) : 0; if (d && lv >= 3 && n.acc > .7) d = Math.min(150, d * (1 + (n.acc - .7) * 1.2)); }  // le saut vers le combo, plus grand sur un accent
      else if (m.type === 'stream') {
        if (!m.q) base = a;
        d = ds * (m.f === 'spaced' ? 1.7 : 1);
        if (m.f === 'curve') a += bend; else if (m.f === 'S') a += m.q < m.cnt / 2 ? bend : -bend; else if (m.f === 'spiral') a += bend * (1 + m.q * .1);
        else if (m.f === 'zigzag') a = base + (m.q % 2 ? .6 : -.6) * turn; else if (m.f === 'square') a += m.q && m.q % 4 === 0 ? turn * Math.PI / 2 : 0; else if (m.f === 'spaced') a += bend * .6;
      } else if (m.type === 'burst') {
        d = ds * 1.1;
        if (m.f === 'angle' && !m.q) a += turn * .9; else if (m.f === 'back' && m.cnt === 1) { a += Math.PI - .35 * turn; d = ds * 1.25; } else if (m.f === 'stack') d = r * .4; else a += bend * .5;
      } else {
        const gb = (n.t - ns[i - 1].t - (ns[i - 1].slide ? ns[i - 1].len : 0)) / beat;
        d = gb * sv * dm; if (gb <= 1.01 && lv >= 4.5) d = Math.max(d, (lv - 3) * (lv >= 7 ? 20 : 18) * lent * st.sp * sc * dm);  // sur un temps ou un demi-temps : de vrais sauts
        if (lv >= 4 && n.acc > .8) d *= 1 + (n.acc - .8);
        if (m.f === 'wide') d *= 1.25;
        const after = ns[i - 1].slide && lv >= 5 && gb <= 1.01; if (after) d = Math.max(d, (lv - 3) * 17 * lent * st.sp * sc * dm);  // glissière puis saut
        if (m.f === 'ramp') d *= .8 + .12 * Math.min(m.q, 4);  // l'écart grandit à chaque saut
        d = obClamp(d, r * 1.2, 170);
        if (TURN[m.f]) a += turn * TURN[m.f]; else if (m.f === 'zig') a += Math.PI - .5 * turn; else if (m.f === 'cross') a += turn * (m.q % 2 ? 2.4 : 3.9);
        else if (m.f === 'flowJ') a += turn * (.45 + R() * .3); else if (m.f === 'back') a += Math.PI + (m.q % 2 ? .3 : -.3) * turn; else if (m.f === 'ramp') a += turn * 2.3;
        else if (after && R() < .5) a += Math.PI - .4 * turn;
        else if (m.f === 'arc') a += bend * 1.6; else if (m.f === 'snap') a += turn * (2 + R() * .6) * (m.q % 2 ? 1 : -1);
        else { a += bend * 2.4; if (++flow % 4 === 0) bend = -bend; }  // une courbe qui change de sens toutes les 4 notes
      }
      let nx = x, ny = y;
      if (d) {  // contre un bord : la direction tourne un peu (l'écart reste juste) ; sinon l'orbe est posé au bord (très compté)
        let ok = false;
        for (const da of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, Math.PI]) { const b = a + da * turn; nx = x + Math.cos(b) * d; ny = y + Math.sin(b) * d; if (inside(nx, ny)) { if (da) bad += Math.abs(da) * (m?.type === 'stream' ? 3 : 1.5); a = b; ok = true; break; } }
        if (!ok) { bad += 6; nx = obClamp(nx, M, OB.PW - M); ny = obClamp(ny, M, OB.PH - M); }
        if ((!m || m.type === 'jump' || m.type === 'free') && near(n, nx, ny, objs)) bad += 2;
      }
      const o = {t: n.t, len: 0, kind: 'circle', x: nx, y: ny, combo: ++combo, col, r, acc: n.acc, snd: n.snd, kiai: n.kiai};
      if (n.slide) {  // une glissière : une forme tirée au hasard, dans le sens du mouvement ; plus rapide dans le refrain ; en aller-retour si elle est longue
        const total = 50 * (.7 + lv * .09) * st.sv * (G.kiai ? 1.3 : G.E < .3 ? .85 : 1) * n.len / beat, reps = n.rep ? 2 : n.kick ? 1 : Math.max(1, Math.ceil(total / 110)), L = n.kick ? r * (n.rep ? 1.5 : 1.7) : obClamp(total / reps, r * 1.3, 110);
        const w = {line: L < r * 3 ? 3 : 1.2, curve: 3, arc: 2 + (st.name === 'Glissières' ? 2 : 0), S: L > r * 4 ? 1.5 : 0, hook: L > r * 4 ? 1 : 0, wave: L > r * 5 && lv >= 5 ? .8 : 0,
          zig: st.name === 'Technique' && lv >= 6 && L > r * 4 ? 1.2 : 0, loop: st.name === 'Glissières' && L > r * 7 && lv >= 5 ? .5 : 0};
        if (w[shape]) w[shape] *= .4; const kind0 = n.kick ? 'line' : obPick(w, R);
        for (let k = 0; k < 10; k++) {
          const sa = a + turn * .35 + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 5 : 0), kd = k > 5 ? 'line' : kind0, pts = obShape(kd, turn, R, nx, ny, sa, L);
          if (pts.every(p => inside(p[0], p[1])) && !pts.some((p, q) => q > 8 && q % 4 === 0 && near(n, p[0], p[1], objs))) {
            Object.assign(o, {kind: 'slide', len: n.len, pts, reps, shape: kd}); shape = kd;
            const [p1, p2] = reps % 2 ? [pts[31], pts[32]] : [pts[1], pts[0]]; a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]); if (k) bad++; break;
          }
        }
        if (o.kind !== 'slide') bad += 3;
      }
      objs.push(o); [x, y] = obEnd(o);
    }
    return {objs, x, y, a, bad, shape};
  }
  // un combo repris (le même rythme revient) : sa forme d'origine, en miroir, posée au départ choisi ; refusée si elle sort du terrain
  function reuse(rel, ns, ox, oy, mi, col) {
    const fx = mi & 1 ? -1 : 1, fy = mi & 2 ? -1 : 1, P = (dx, dy) => [ox + dx * fx, oy + dy * fy], objs = [];
    for (const [i, q] of rel.entries()) {
      const n = ns[i], [x, y] = P(q.dx, q.dy), o = {t: n.t, len: 0, kind: 'circle', x, y, combo: q.combo, col, r, acc: n.acc, snd: n.snd, kiai: n.kiai};
      if (!inside(x, y) || near(n, x, y, objs) && !n.inStream) return null;
      if (q.pts) { const pts = q.pts.map(([px, py, l]) => [...P(px, py), l]); if (!pts.every(([px, py]) => inside(px, py))) return null; Object.assign(o, {kind: 'slide', len: q.len, pts, reps: q.reps, shape: q.shape}); }
      objs.push(o);
    }
    return objs;
  }
  // les refrains : 4 mesures du refrain qui reviennent (8 mesures plus loin ou plus) reprennent exactement les formes de la première fois
  const bs = new Map(); for (const n of ns) { const b = Math.floor(n.k / 16); bs.set(b, (bs.get(b) || '') + (n.k % 16).toFixed(2) + (n.slide ? 's' + Math.round(n.len / step) : '') + ','); }
  const first = new Map(), shift = new Map(), isK = b => en.kiai(obToT(c, b * 4 + .5));
  for (const b of [...bs.keys()].sort((p, q) => p - q)) {
    const key = [0, 1, 2, 3].map(j => bs.get(b + j) || '').join('/'); if ([0, 1, 2, 3].filter(j => bs.get(b + j)).length < 3 || !isK(b)) continue;
    const f = first.get(key); if (f == null) first.set(key, b); else if (b - f >= 8 && isK(f)) for (let j = 0; j < 4; j++) if (!shift.has(b + j)) shift.set(b + j, b - f);
  }
  const placed = new Map(), mirror = sh => seeded(sh * 131 + vr * 17 + 5)() < .5 ? 0 : 1;
  const relOf = objs => { const o0 = objs[0]; return {ox: o0.x, oy: o0.y, rel: objs.map(o => ({combo: o.combo, dx: o.x - o0.x, dy: o.y - o0.y, len: o.len, reps: o.reps, shape: o.shape, pts: o.pts && o.pts.map(([px, py, l]) => [px - o0.x, py - o0.y, l])}))}; };
  let x = OB.PW / 2, y = OB.PH / 2, a = rnd() * 2 * Math.PI, col = -1;
  obChart.copies = 0;
  groups.forEach((G, gi) => {
    if (G.spin) { out.push({t: G.spin.t, len: G.spin.len, kind: 'spin', x: OB.PW / 2, y: OB.PH / 2, combo: 0, col: Math.max(0, col), r}); x = OB.PW / 2; y = OB.PH / 2; return; }
    col = (col + 1) % OB.COLS.length;
    const sig = G.st.name + '|' + G.ns.map(n => (n.k - G.ns[0].k).toFixed(2) + (n.slide ? 's' + Math.round(n.len / step) : '')).join(','), was = shapes.get(sig), keepUsed = {...used};
    const sh = shift.get(Math.floor(G.ns[0].k / 16)), src = sh && placed.get(G.ns[0].k - sh * 16);
    if (src && src.sig === sig) {  // le refrain qui revient : la même forme, au même endroit (ou en miroir pour tout le passage)
      const mi = mirror(sh), ax = mi ? OB.PW - src.ox : src.ox, objs = Math.hypot(ax - x, src.oy - y) <= 170 && reuse(src.rel, G.ns, ax, src.oy, mi, col);
      if (objs) { placed.set(G.ns[0].k, {sig, ...relOf(objs)}); out.push(...objs); [x, y] = obEnd(objs.at(-1)); obChart.copies++; return; }
    }
    let best = null;
    for (const sc of [1, .85, .7]) {
      for (let k = 0; k < 8; k++) { Object.assign(used, keepUsed); const R = seeded(gi * 7919 + k * 104729 + base.length + vr * 7), p = place(G, x, y, a + k * Math.PI / 4, k & 1 ? -1 : 1, R, col, sc, best ? best.bad : Infinity); p.used = {...used}; if (!best || p.bad < best.bad) best = p; if (p.bad < 1.5) break; }
      if (best.bad < 3) break;  // une forme trop grande : plus serrée plutôt que tordue contre les bords
    }
    Object.assign(used, best.used); lastShape = best.shape;
    // le même rythme : souvent la même forme, en miroir, posée à l'endroit symétrique du terrain (là, elle tient forcément), au saut le plus proche de celui voulu
    if (was && rnd() < .6) {
      const want = Math.hypot(best.objs[0].x - x, best.objs[0].y - y), at = [0, 1, 2, 3].map(mi => [mi, mi & 1 ? OB.PW - was.ox : was.ox, mi & 2 ? OB.PH - was.oy : was.oy])
        .filter(([, ax, ay]) => { const j = Math.hypot(ax - x, ay - y); return j >= r * 1.2 && j <= 160; }).sort((p, q) => !p[0] - !q[0] || Math.abs(Math.hypot(p[1] - x, p[2] - y) - want) - Math.abs(Math.hypot(q[1] - x, q[2] - y) - want));  // au même endroit : en dernier recours
      for (const [mi, ax, ay] of at) { const objs = reuse(was.rel, G.ns, ax, ay, mi, col); if (objs) { const e = obEnd(objs.at(-1)); best = {objs, x: e[0], y: e[1], a: best.a}; break; } }
    }
    if (was) was.n++; else shapes.set(sig, {n: 0, ...relOf(best.objs)});
    placed.set(G.ns[0].k, {sig, ...relOf(best.objs)});
    out.push(...best.objs); x = best.x; y = best.y; a = best.a;
  });
  return out;
}
{ // contrôle : un rythme de deux mesures joué 6 fois, placé dans le terrain, souvent repris avec la même forme ; une note ajoutée tombe sur un son entendu ;
  // le même niveau donne toujours la même map, une autre variante une autre
  const ns = [], ev = []; for (let b = 0; b < 6; b++) for (const k of [0, 4, 6, 8, 12, 16, 20, 22, 24, 28]) ns.push({t: (b * 32 + k) * .125 + 1, len: 0, acc: k % 16 ? .3 : 1});
  for (let k = 0; k < 6 * 32; k++) if (k % 2) ev.push({t: k * .125 + 1, k: 'hat'});
  const C = {len: 40, step: .125, beat0: 1, events: ev}, o = obChart(ns, C, 'S8'), d = (p, q) => Math.round(Math.hypot(p.x - q.x, p.y - q.y) / 3);
  const combos = []; o.forEach(n => { if (n.combo === 1) combos.push([]); combos.at(-1).push(n); });
  const shape = c => c.flatMap((p, i) => c.slice(i + 1).map(q => d(p, q))).join(), cnt = {}; combos.forEach(c => { if (c.length >= 4) cnt[shape(c)] = (cnt[shape(c)] || 0) + 1; }); const same = Math.max(0, ...Object.values(cnt));
  const key = 'test', keep = ST.games.orbeVar; ST.games.orbeVar = {[key]: 3}; const v3 = obChart(ns, C, 'S8', {key}); ST.games.orbeVar = keep;
  const pos = m => m.map(n => Math.round(n.x) + ',' + Math.round(n.y)).join(' ');
  const ok = o.every(n => n.x >= n.r && n.x <= OB.PW - n.r && n.y >= n.r && n.y <= OB.PH - n.r) && same >= 2
    && o.every(n => ns.some(m => Math.abs(m.t - n.t) < 1e-6) || ev.some(e => Math.abs(e.t - n.t) < 1e-6)) && pos(o) === pos(obChart(ns, C, 'S8')) && pos(o) !== pos(v3);
  console.assert(ok, 'obChart', same);
}
{ // contrôle : des triolets gardent leurs trois notes (pas recollés sur la grille) ; un refrain qui revient est repris
  const ns = []; for (let b = 0; b < 16; b++) for (const f of [0, 1 / 3, 2 / 3, 1, 2, 3]) ns.push({t: 1 + (b * 4 + f) * .5, len: 0, acc: f % 1 ? .2 : .8});
  const o = obChart(ns, {len: 40, step: .125, beat0: 1}, 'S6'), at = t => o.some(n => Math.abs(n.t - t) < 1e-6);
  console.assert(at(1 + .5 / 3) && at(1 + 1 / 3) && obChart.copies > 0, 'obChart triolets/refrain', obChart.copies);
}
// la difficulté en étoiles, traduite du code d'osu! (osu!standard, ppy/osu, version 20260706) : chaque objet devient un « objet de difficulté »
// (positions en pixels osu!, le double de ceux d'Orbe, distances ramenées à un rayon de 50, temps en ms, curseur « paresseux » dans les glissières),
// puis cinq compétences : la visée (sauts, agilité, flow ; avec et sans glissières), la vitesse (avec la complexité du rythme), la lecture (AR, densité, HD)
// et la Lampe (FL). Les mêmes formules qu'osu!, pour avoir les mêmes étoiles et les mêmes pp.
// shortcut: sans l'empilement des notes superposées (« stacking ») d'osu!, à ajouter si des maps très empilées s'écartent des étoiles du site
// o : {cs, ar, mods, beat} -> {stars, aim, speed, read, fl, et ce qu'il faut aux pp}
const oCl = (x, a, b) => Math.min(b, Math.max(a, x)), oRL = (x, a, b) => oCl((x - a) / (b - a), 0, 1), oLerp = (a, b, t) => a + (b - a) * t, oDeg = d => d * Math.PI / 180;
const oSm = (x, a, b) => { x = oRL(x, a, b); return x * x * (3 - 2 * x); }, oSmr = (x, a, b) => { x = oRL(x, a, b); return x * x * x * (x * (6 * x - 15) + 10); };
const oLogi = (x, mid, mul, max = 1) => max / (1 + Math.exp(mul * (mid - x))), oNorm = (p, ...v) => v.reduce((s, x) => s + x ** p, 0) ** (1 / p);
const oBell = x => { x = oCl((.5 - Math.abs(x - .5)) * 2, 0, 1); return x * x * (3 - 2 * x); };
const oErf = x => { if (!x) return 0; if (!isFinite(x)) return Math.sign(x); const t = 1 / (1 + .3275911 * Math.abs(x)), e = 1 - t * (.254829592 + t * (-.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); return x >= 0 ? e : -e; };
const oErfInv = x => { if (x <= -1) return -Infinity; if (x >= 1) return Infinity; if (!x) return 0; const a = .147, s = Math.sign(x); x = Math.abs(x); const ln = Math.log(1 - x * x), t1 = 2 / (Math.PI * a) + ln / 2; return s * (Math.sqrt(Math.sqrt(t1 * t1 - ln / a) - t1) + (x >= .85 ? ((x - .85) / .293) ** 8 : 0)); };
const oRange = (d, a, m, b) => d > 5 ? m + (b - m) * (d - 5) / 5 : d < 5 ? m + (m - a) * (d - 5) / 5 : m;  // DifficultyRange d'osu! (valeurs à 0, 5 et 10)
const oRound = x => { const r = Math.round(x); return Math.abs(x % 1) === .5 && r % 2 ? r - 1 : r; };  // l'arrondi de C# (au pair)
const oWide = a => oSm(a, oDeg(40), oDeg(140)), oAcute = a => oSm(a, oDeg(140), oDeg(40));
function obOsuObjs(ns, o) {  // les objets en unités d'osu!, avec les morceaux des glissières (tête, tics, retours, bout) comme SliderEventGenerator
  const rad = o.cs != null ? 32 * (1 - .7 * (o.cs - 5) / 5) * 1.00041 : null, pre = oRange(o.ar ?? 9, 1800, 1200, 450), hd = o.mods.has('HD');
  return ns.map(n => {
    const h = {t: n.t * 1000, kind: n.kind, x: n.x * 2, y: n.y * 2, r: rad ?? (n.r || 16) * 2, pre, fadeIn: hd ? pre * .4 : 400 * Math.min(1, pre / 450), reps: 0};
    h.end = h.t + (n.kind === 'circle' ? 0 : (n.len || 0) * 1000); h.endPos = [h.x, h.y];
    if (n.kind === 'slide' && n.pts) {
      const reps = n.reps || 1, dur = n.len * 1000, span = dur / reps, L = n.pts.at(-1)[2] * 2, vel = n.vel ?? L / span, len = Math.min(1e5, L), td = oCl(n.tick ?? vel * (o.beat || 500), 0, len), minEnd = vel * 10;
      const pos = p => { const [x, y] = obAt(n.pts, p); return [x * 2, y * 2]; }, nest = [{t: h.t, p: 0}];
      for (let s = 0; s < reps; s++) {
        const st = h.t + s * span, rev = s % 2 === 1, tk = [];
        if (td) for (let d = td; d <= len; d += td) { if (d >= len - minEnd) break; const pp = d / len; tk.push({t: st + (rev ? 1 - pp : pp) * span, p: pp, tick: 1}); }
        if (rev) tk.reverse(); nest.push(...tk);
        if (s < reps - 1) nest.push({t: st + span, p: (s + 1) % 2, rep: 1});
      }
      nest.push({t: h.t + dur, p: reps % 2});
      for (const q of nest) q.pos = pos(q.p);
      Object.assign(h, {nest, reps: reps - 1, span, dur, pos, endPos: nest.at(-1).pos});
    }
    return h;
  });
}
function obDiffObjs(H, rate, great) {
  const D = [], end = d => d.lazyEnd || [d.h.x, d.h.y];
  const ang = (c, l, ll) => { const v1 = [ll[0] - l[0], ll[1] - l[1]], v2 = [c[0] - l[0], c[1] - l[1]]; return Math.abs(Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1])); };
  for (let i = 1; i < H.length; i++) {
    const c = H[i], l = H[i - 1], lD = D[i - 2], llD = D[i - 3], dt = (c.t - l.t) / rate, adt = Math.max(dt, 25);
    const d = {i: D.length, h: c, dt, adt, st: c.t / rate, et: c.end / rate, hwg: c.kind === 'spin' ? 0 : 2 * great / rate, pre: c.pre / rate, jump: 0, lazyJ: 0, minJD: 0, minJT: adt, lazyTD: 0, lazyTT: 0, travelD: 0, travelT: 0, angle: null, nva: null};
    d.odd = (79.5 - d.hwg / 2) / 6; d.lastEndDT = lD ? Math.max(d.st - lD.et, 25) : adt; d.scb = Math.max(1, 1 + (30 - c.r) / 70);
    if (c.nest) {  // le curseur paresseux : il ne suit la boule que quand elle sort d'un cercle de 1,8 rayon (1 rayon sur un retour)
      let track = Math.max(c.t + c.dur - 36, c.t + c.dur / 2), nest = c.nest; const lt = nest.findLast(q => q.tick);
      if (lt && lt.t > track) { track = lt.t; nest = nest.filter(q => q !== lt).concat([lt]); }
      d.lazyTT = track - c.t; let e = d.lazyTT / c.span; e = e % 2 >= 1 ? 1 - e % 1 : e % 1;
      let lazy = c.pos(e), cur = [c.x, c.y]; const sf = 50 / c.r;
      for (let k = 1; k < nest.length; k++) {
        const q = nest[k], last = k === nest.length - 1; let mv = [q.pos[0] - cur[0], q.pos[1] - cur[1]], need = 90;
        if (last) { const lz = [lazy[0] - cur[0], lazy[1] - cur[1]]; if (Math.hypot(...lz) < Math.hypot(...mv)) mv = lz; } else if (q.rep) need = 50;
        let ml = sf * Math.hypot(...mv);
        if (ml > need) { const f = (ml - need) / ml; cur = [cur[0] + mv[0] * f, cur[1] + mv[1] * f]; ml *= f; d.lazyTD += ml; }
        if (last) lazy = cur;
      }
      d.lazyEnd = lazy; d.travelD = d.lazyTD * Math.max(1, c.reps ** .3); d.travelT = Math.max(d.lazyTT / rate, 25);
    }
    if (c.kind !== 'spin' && l.kind !== 'spin') {
      const sf = 50 / c.r, P = [c.x, c.y]; let lc = lD ? end(lD) : [l.x, l.y];
      d.jump = Math.hypot(l.x - c.x, l.y - c.y) * sf; d.lazyJ = Math.hypot(c.x - lc[0], c.y - lc[1]) * sf; d.minJD = d.lazyJ;
      if (l.kind === 'slide' && lD) {
        d.minJT = Math.max(adt - Math.max(lD.lazyTT / rate, 25), 25);
        d.minJD = Math.max(0, Math.min(d.lazyJ - (120 - 90), Math.hypot(l.endPos[0] - c.x, l.endPos[1] - c.y) * sf - 120));
      }
      if (llD && llD.h.kind !== 'spin') {
        if (lD.h.kind === 'slide' && lD.travelD > 0) lc = [l.x, l.y];
        const llc = end(llD), a = ang(P, lc, llc), la = lD.h.kind === 'slide' && lD.travelD > 0 ? lD.h.nest.at(-2).pos : llc;
        d.nva = Math.atan2(Math.abs(c.y - lc[1]), Math.abs(c.x - lc[0])); d.angle = Math.min(a, ang(P, end(lD), la));
      }
    }
    D.push(d);
  }
  return D;
}
function oOpac(d, time, hid) {  // l'opacité de l'objet de d à cet instant (sans la vitesse du morceau, comme dans osu!)
  const h = d.h; if (time > h.t) return 0;
  const a = oCl((time - (h.t - h.pre)) / (400 * Math.min(1, h.pre / 450)), 0, 1);
  return hid ? Math.min(a, 1 - oCl((time - (h.t - h.pre + h.fadeIn)) / (h.pre * .3), 0, 1)) : a;
}
const oDTF = (d, nx) => { if (!nx) return 0; const cd = Math.max(1, d.dt), dd = Math.abs(Math.max(1, nx.dt) - cd); return 1 - (cd / Math.max(cd, dd)) ** (oRL(d.lazyJ, 100, 50) ** 2 * (1 - Math.min(1, cd / d.hwg) ** 5)); };
function oVecRep(D, d, l) {
  if (d.angle == null || l.angle == null) return 1;
  let n = 0;
  for (let k = 0; k < 6; k++) { const p = D[d.i - 1 - k]; if (!p || Math.max(d.adt, p.adt) > 1.1 * Math.min(d.adt, p.adt)) break; if (p.nva != null && d.nva != null) n += Math.cos(8 * Math.min(oDeg(11.25), Math.abs(d.nva - p.nva))); }
  const rep = Math.min(.5 / n, 1) ** 2, stack = oSmr(d.lazyJ, 0, 100), base = 1 - .15 * oAcute(l.angle) * Math.cos(2 * Math.min(oDeg(45), Math.abs(d.angle - l.angle) * stack));
  return (base + (1 - base) * rep * .5 * stack) ** 2;
}
function oSnap(D, d, sl) {
  const l = D[d.i - 1]; if (d.h.kind === 'spin' || d.i <= 1 || l.h.kind === 'spin') return 0;
  const l2 = D[d.i - 3], cD = sl ? d.lazyJ : d.jump, pD = sl ? l.lazyJ : l.jump, pV = pD / l.adt, ls = l.h.kind === 'slide' && sl;
  let cV = cD / d.adt; if (ls) cV = Math.max(cV, (l.lazyTD + d.lazyJ) / d.adt);
  let s = cV * oVecRep(D, d, l);
  if (d.angle != null && l.angle != null) {
    const ca = d.angle, la = l.angle, vi = Math.min(cV, pV); let ac = 0;
    if (Math.max(d.adt, l.adt) < 1.25 * Math.min(d.adt, l.adt)) { ac = oAcute(ca); ac *= .08 + .92 * (1 - Math.min(ac, oAcute(la) ** 3)); ac *= vi * oSmr(60000 / (d.adt * 2), 300, 400) * oSmr(cD, 0, 200); }
    let wd = oWide(ca); wd *= .25 + .75 * (1 - Math.min(wd, oWide(la) ** 3));
    let wc = cD / d.adt ** 1.45; if (ls) wc = Math.max(wc, (l.lazyTD + d.lazyJ) / d.adt ** 1.45);
    wd *= Math.min(wc, pD / l.adt ** 1.45);
    if (l2) { const dd = Math.hypot(l2.h.x - l.h.x, l2.h.y - l.h.y); if (dd < 1) wd *= 1 - .55 * (1 - dd); }
    s += Math.max(ac * 2.41, wd * 9.67);
    s += vi * oSmr(cD, 50, 100) * oRL(cD, 300, 100) ** 1.8 * oSmr(ca, oDeg(110), oDeg(60)) * oSmr(pD, 50, 100) * oRL(pD, 300, 100) ** 1.8 * oSmr(la, oDeg(110), oDeg(60)) * 1.02;
  }
  if (Math.max(pV, cV)) {
    if (sl) cV = cD / d.adt;
    const r = oSm(Math.abs(pV - cV) / Math.max(pV, cV), 0, 1) || 0, mn = Math.min(d.adt, l.adt);  // || 0 : les deux vitesses nulles (osu! donnerait NaN)
    s += Math.min(125 / mn, Math.abs(pV - cV)) * r * (mn / Math.max(d.adt, l.adt)) ** 2 * .9;
  }
  if (d.h.kind === 'slide' && sl) { const b = d.travelD / d.travelT; s += (b < 1 ? b : b ** .75) * 1.5; }
  return s * d.scb / (1 - .03 ** ((d.adt / 1000) ** .65));
}
function oAgi(D, d) {
  if (d.h.kind === 'spin') return 0;
  const dist = (D[d.i - 1]?.lazyTD || 0) + d.lazyJ;
  return Math.min(dist, 120) / 120 * 1000 / d.adt * d.scb ** 1.5 / (1 - .2 ** (d.adt / 1000));
}
const oOver = (a, b) => { const r = a.h.r; return oCl(1 - (Math.max(Math.hypot(a.h.x - b.h.x, a.h.y - b.h.y) - r, 0) / r) ** 2, 0, 1); };
function oFlow(D, d, sl) {
  const l = D[d.i - 1]; if (d.h.kind === 'spin' || d.i <= 1 || l.h.kind === 'spin') return 0;
  const ll = D[d.i - 2], cD = sl ? d.lazyJ : d.jump, pD = sl ? l.lazyJ : l.jump, pV = pD / l.adt;
  let cV = cD / d.adt; if (l.h.kind === 'slide' && sl) cV = Math.max(cV, (l.lazyTD + d.lazyJ) / d.adt);
  let f = cV * Math.sqrt(d.scb) * (1 + Math.min(.25, ((Math.max(d.adt, l.adt) - Math.min(d.adt, l.adt)) / 50) ** 4));
  if (d.angle != null && l.angle != null) f *= .8 + Math.sqrt(Math.sin(Math.abs(d.angle - l.angle) / 2) * 180 / (d.adt * .1) / 270);
  const ow = d.i > 2 ? 1 - oOver(d, l) * oOver(d, ll) * oOver(l, ll) : 1;
  if (d.angle != null) f += cV * oAcute(d.angle) * ow;
  if (Math.max(pV, cV)) { if (sl) cV = cD / d.adt; f += Math.min(125 / Math.min(d.adt, l.adt), Math.abs(pV - cV)) * (oSm(Math.abs(pV - cV) / Math.max(pV, cV), 0, 1) || 0) * ow * .52; }
  if (d.h.kind === 'slide' && sl) f += d.travelD / d.travelT;
  return f ** 1.45 * oSmr(cD, 0, 50);
}
function oAimSkill(D, sl, mods) {  // VariableLengthStrainSkill : des tranches de 400 ms au plus, recoupées à chaque nouveau pic
  let cur = 0, peak = 0, begin = 0, end = 0, total = 0; const objD = [], slS = [], peaks = [], queue = [], DW = .9, MSL = 400;
  const ins = p => { let i = peaks.findIndex(q => q.v < p.v); if (i < 0) i = peaks.length; peaks.splice(i, 0, p); };
  const save = len => { const p = {v: peak, len: oRound(len)}; ins(p); total += p.len; while (total > 11 / (1 - DW) * MSL) { total -= peaks.at(-1).len; peaks.pop(); } };
  const dec = ms => .2 ** (ms / 1000), init = (t, d) => cur * dec(t - D[d.i - 1].st);
  const val = d => {
    if (mods.has('AP')) return 0;
    const k = dec(d.adt); cur *= k;
    const snap = oSnap(D, d, sl) * 70.9, agi = oAgi(D, d) * 2.35; let flow = oFlow(D, d, sl) * 242, comb = oNorm(1.2, snap, agi);
    const r = flow / comb, pS = r === 0 ? 0 : isNaN(r) ? 1 : 1 / (1 + Math.exp(-7.27 * Math.log(r)));
    if (mods.has('RX')) { comb *= .75; flow *= .6; }
    cur += (comb * pS + flow * (1 - pS)) * 1.12 * (.985 + Math.max(0, d.odd) ** 2 / 4000) * (1 - k);
    if (d.h.kind === 'slide') slS.push(cur);
    return cur;
  };
  for (const d of D) {
    let s;
    if (d.i === 0) { begin = d.st; end = begin + MSL; peak = s = val(d); }
    else {
      while (d.st > end) {
        save(end - begin); begin = end;
        if (queue.length) { const [qs, qt] = queue.shift(); end = qt + MSL; peak = Math.max(init(begin, d), qs); } else { end = begin + MSL; peak = init(begin, d); }
      }
      s = val(d);
      if (s > peak) { queue.length = 0; save(d.st - begin); begin = d.st; end = begin + MSL; peak = s; }
      else { while (queue.length && queue.at(-1)[0] < s) queue.pop(); queue.push([s, d.st]); }
    }
    objD.push(s);
  }
  if (D.length) ins({v: peak, len: oRound(end - begin)});
  // les pics les plus forts, sur leurs 4 premières secondes, comptent moins (de 72,7 % à 100 %)
  let S = peaks.filter(p => p.v > 0), time = 0, skip = 0;
  while (S.length > skip && time < 4000) {
    const p = S[skip];
    for (let a = 0; a < p.len; a += 20) S.push({v: p.v * oLerp(.727, 1, Math.log10(oLerp(1, 10, oCl((time + a) / 4000, 0, 1)))), len: Math.min(20, p.len - a)});
    time += p.len; skip++;
  }
  S = S.slice(skip).sort((a, b) => b.v - a.v);
  let v = 0, t = 0; for (const p of S) { const e = t + p.len / MSL; v += p.v * (DW ** t - DW ** e); t = e; }
  v /= 1 - DW;
  const cts = v * (1 - DW), top = L => L.reduce((a, x) => a + oLogi(x / cts, .88, 10, 1.1), 0), mx = Math.max(0, ...slS);
  return {v, strains: !objD.length ? 0 : cts === 0 ? objD.length : top(objD), sliders: !slS.length || !cts ? 0 : top(slS), hard: mx ? slS.reduce((a, x) => a + oLogi(x / mx, .5, 12), 0) : 0};
}
function oHarm(L, scale) {  // HarmonicSkill : les difficultés triées, pondérées de façon « harmonique »
  let v = 0, ws = 0; L.filter(x => x > 0).sort((a, b) => b - a).forEach((x, i) => { const w = (1 + scale / (1 + i)) / (i ** .9 + 1 + scale / (1 + i)); ws += w; v += x * w; });
  return {v, ws};
}
function oSpeedEval(D, d) {
  if (d.h.kind === 'spin') return 0;
  let st = d.adt; const dtf = 1 - oDTF(d, D[d.i + 1]);
  st /= oCl(st / d.hwg / .93, .92, 1);
  const sb = 15000 / st > 200 ? .75 * ((75 - st) / 40) ** 2 : 0;
  return (1 + sb) * 1000 / st / (1 - .3 ** (d.adt / 1000)) * dtf;
}
function oRhythm(D, d) {  // la complexité du rythme : les « îles » de notes au même écart, et leurs changements
  if (d.h.kind === 'spin') return 0;
  const MAXI = 2147483647, eps = d.hwg * .3, Isl = dl => ({dl: Math.max(dl, 25), n: 1, occ: 1}), P = k => D[d.i - 1 - k];
  const sim = (a, b) => a.n > 1 && b.n > 1 && Math.abs(a.dl - b.dl) < eps && a.n % 2 === b.n % 2, eq = (a, b) => Math.abs(a.dl - b.dl) < eps && a.n === b.n;
  const effD = r => 1 + 26 * Math.min(.5, oBell(r - Math.trunc(r)));
  let isl = Isl(MAXI), prevIsl = Isl(MAXI), sum = 0, startD = 0, first = false, start = 0; const isls = [], hist = Math.min(d.i, 32);
  while (start < hist - 2 && d.st - P(start).st < 5000) start++;
  let prev = P(start), pp = P(start + 1);
  for (let i = start; i > 0; i--) {
    const co = P(i - 1); if (co.h.kind === 'spin') continue;
    const dec = Math.min((hist - i) / hist, (5000 - (d.st - co.st)) / 5000), cd = Math.max(co.dt, 1e-7), pd = Math.max(prev.dt, 1e-7), dd = Math.abs(pd - cd);
    if (isl.dl === MAXI) isl = Isl(Math.trunc(cd));
    const ratio = Math.max(pd, cd) / Math.min(pd, cd);
    let eff = effD(ratio) * oCl((dd - eps) / eps, 0, 1) * oCl(2 - ratio / 8, 0, 1);
    if (prev.h.kind === 'slide') { const a = co.minJT, b = co.lastEndDT; eff = Math.min(effD(Math.max(a, cd) / Math.min(a, cd)), effD(Math.max(b, cd) / Math.min(b, cd)), eff); }
    if (dd < eps) { if (isl.dl === MAXI) isl.dl = Math.max(Math.trunc(cd), 25); isl.n++; }
    if (first) {
      if (dd > eps) {
        if (co.h.kind === 'slide') eff *= .5;
        if (sim(isl, prevIsl)) eff *= .5;
        if (Math.max(pp.dt, 1e-7) > pd + eps && pd > cd + eps) eff *= .125;
        if (prevIsl.n === isl.n) eff *= .5;
        if (pd > cd + eps) eff *= .65;
        const ex = isls.find(x => eq(x, isl));
        if (ex) { if (eq(prevIsl, isl)) ex.occ++; eff *= Math.min(3 / ex.occ, (1 / ex.occ) ** oLogi(isl.dl, 58.33, .24, 2.75)); } else if (isl.n > 0) isls.push(isl);
        eff *= 1 - oDTF(prev, co) * .75;
        sum += isl.n > 1 ? Math.sqrt(eff * startD) * dec : .7 * dec;
        startD = eff; if (pd + eps < cd) first = false;
        prevIsl = isl; isl = Isl(Math.trunc(cd));
      }
    } else if (pd > cd + eps) { first = true; if (co.h.kind === 'slide') eff *= .6; if (prev.h.kind === 'slide') eff *= .6; startD = eff; isl = Isl(Math.trunc(cd)); }
    pp = prev; prev = co;
  }
  return Math.sqrt(4 + sum * oRL(isl.n, 22, 3) * .95) / 2;
}
function oSpeedSkill(D, mods) {
  let cur = 0; const objD = [], slS = [];
  for (const d of D) {
    if (mods.has('RX')) { objD.push(0); continue; }
    const k = .3 ** (d.adt / 1000); cur = cur * k + oSpeedEval(D, d) * (mods.has('AP') ? .5 : 1) * (1 - k) * 1.16;
    const s = cur * oRhythm(D, d); if (d.h.kind === 'slide') slS.push(s); objD.push(s);
  }
  const {v, ws} = oHarm(objD, 20), cto = ws ? v / ws : 0, top = L => cto ? L.reduce((a, x) => a + oLogi(x / cto, .88, 10, 1.1), 0) : 0, mx = Math.max(0, ...objD);
  return {v, strains: top(objD), sliders: top(slS), notes: mx ? objD.reduce((a, x) => a + oLogi(x / mx, .5, 12), 0) : 0};
}
function oVisDens(D, d) {  // les objets suivants déjà visibles quand il faut cliquer celui-ci
  let c = 0;
  for (let o = D[d.i + 1]; o; o = D[o.i + 1]) { if (o.st - d.st > 3000 || d.st < o.st - o.pre) break; c += oOpac(o, d.h.t, false) * oCl(2 - (o.st - d.st) / 1500, 0, 1); }
  return c;
}
function oPastInf(D, d) {
  let s = 0;
  for (let i = 0; i < d.i; i++) { const o = D[d.i - 1 - i]; if (d.st - o.st > 3000 || o.st < d.st - d.pre) break; s += oOpac(d, o.h.t, false) * oSmr(o.lazyJ, 15, 150) * oCl(2 - (d.st - o.st) / 1500, 0, 1); }
  return s;
}
function oConstAng(D, d) {  // des angles qui se répètent : plus faciles à lire
  let n = 0, k = 0, gap = 0, p0 = d, p1 = null, p2 = null;
  while (gap < 2000) {
    const o = D[d.i - 1 - k]; if (!o) break;
    if (o.angle != null && d.angle != null) {
      let alt = Math.PI;
      if (p0.angle != null && p1?.angle != null && p2?.angle != null) {
        const w = oRL(Math.min(o.angle, p0.angle) * 180 / Math.PI, 20, 5) * oRL(Math.max(o.angle, p0.angle) * 180 / Math.PI, 60, 120);
        alt = oLerp(Math.PI, .1 * (Math.abs(p1.angle - o.angle) + Math.abs(p2.angle - p0.angle)), w);
      }
      n += Math.cos(3 * Math.min(oDeg(30), Math.min(Math.abs(d.angle - o.angle), alt) * oSmr(o.lazyJ, 0, 50))) * (1 - oRL(o.adt, 200, 2000));
    }
    gap = d.st - o.st; k++; p2 = p1; p1 = p0; p0 = o;
  }
  return oCl(2 / n, .2, 1);
}
function oReadEval(D, d, hid) {
  if (d.h.kind === 'spin' || d.i === 0) return 0;
  const nx = D[d.i + 1], vel = Math.max(1, d.lazyJ / d.adt), dens = oVisDens(D, d), past = oPastInf(D, d), can = oConstAng(D, d);
  const fut = Math.sqrt(dens) * (nx ? oSmr(nx.lazyJ, 15, 150) : 1), nd = Math.max(0, (past + fut) ** 1.7 * .4 * can * vel - 2.5) ** .45 * 2.4;
  let hd = 0;
  if (hid) {
    hd = ((d.pre ** 2.2 * .01 + (dens + past) ** 3.3 * 3) * can * vel * .01) ** .4 * .28;
    const pv = D[d.i - 1]; if (d.lazyJ === 0 && oOpac(d, pv.h.t, true) === 0 && pv.st > d.st - d.pre) hd += .28 * 2500 / d.adt ** 1.5;  // les piles parfaites
  }
  const pe = ((500 - d.pre + Math.abs(d.pre - 500)) / 2) ** 2.5 / 140000 * can * vel;
  return oNorm(1.5, pe, hd, nd) / (1 - .8 ** (d.adt / 1000));
}
function oReadSkill(D, mods) {
  let cur = 0, redN = 0, redT = null; const objD = [];
  for (const d of D) {
    const k = .8 ** (d.dt / 1000);
    cur = cur * k + oReadEval(D, d, mods.has('HD')) * (mods.has('RX') ? .4 : 1) * (mods.has('AP') ? .1 : 1) * (.825 + Math.max(0, d.odd) ** 2.2 / 1125) * (1 - k) * 2.5;
    redT ??= d.st + 60000; if (d.st <= redT) redN++;
    objD.push(cur);
  }
  const L = objD.filter(x => x > 0); for (let i = 0; i < Math.min(L.length, redN); i++) L[i] *= Math.log10(oLerp(1, 10, oCl(i / redN, 0, 1)));  // la première minute est apprise par cœur
  const {v, ws} = oHarm(L, 1), cto = ws ? v / ws : 0;
  return {v, notes: cto ? objD.reduce((a, x) => a + oLogi(x / cto, 1.15, 5, 1.1), 0) : 0};
}
function oFLEval(D, d, hd) {
  if (d.h.kind === 'spin') return 0;
  const h = d.h, sf = 52 / h.r; let small = 1, cum = 0, f = 0, last = d, rep = 0;
  for (let i = 0; i < Math.min(d.i, 10); i++) {
    const o = D[d.i - 1 - i]; cum += last.adt;
    if (o.h.kind !== 'spin') {
      const jd = Math.hypot(h.x - o.h.endPos[0], h.y - o.h.endPos[1]); if (!i) small = Math.min(1, jd / 75);
      f += Math.min(1, o.lazyJ / sf / 25) * (1 + .4 * (1 - oOpac(d, o.h.t, hd))) * sf * jd / cum;
      if (o.angle != null && d.angle != null && Math.abs(o.angle - d.angle) < .02) rep += Math.max(1 - .1 * i, 0);
    }
    last = o;
  }
  f = (small * f) ** 2 * (hd ? 1.2 : 1) * (.2 + .8 / (rep + 1));
  if (h.kind === 'slide') { const pt = d.lazyTD / sf; f += Math.max(0, pt / d.travelT - .5) ** .5 * pt / (h.reps + 1) * 1.3; }
  return f;
}
function oFLSkill(D, mods, nObj) {  // StrainSkill : des tranches fixes de 400 ms, ici toutes additionnées
  let cur = 0, peak = 0, end = 0; const P = [];
  for (const d of D) {
    if (d.i === 0) end = Math.ceil(d.st / 400) * 400;
    while (d.st > end) { P.push(peak); peak = cur * .15 ** ((end - D[d.i - 1].st) / 1000); end += 400; }
    cur = cur * .15 ** (d.dt / 1000) + oFLEval(D, d, mods.has('HD')) * (mods.has('RX') ? .7 : 1) * (mods.has('AP') ? .4 : 1) * (.985 + Math.max(0, d.odd) ** 2 / 4000) * .058;
    peak = Math.max(peak, cur);
  }
  P.push(peak);
  return P.reduce((a, b) => a + b, 0) * (.7 + .1 * Math.min(1, nObj / 200) + (nObj > 200 ? .2 * Math.min(1, (nObj - 200) / 200) : 0));
}
const oCog = (r, f) => r <= 0 ? f : f <= 0 ? r : oNorm(1.1, r, f * oCl(f / r, .25, 1));
function obStarsX(ns, od = 8, rate = 1, o = {}) {
  const mods = new Set(o.mods || []), nC = ns.filter(n => n.kind !== 'slide' && n.kind !== 'spin').length, nS = ns.filter(n => n.kind === 'slide').length, nSp = ns.filter(n => n.kind === 'spin').length;
  const H = obOsuObjs(ns, {...o, mods}), D = obDiffObjs(H, rate, Math.floor(80 - 6 * od) - .5);
  const mc = H.reduce((a, h) => a + (h.nest ? h.nest.length : 1), 0);  // le combo maximal d'osu! (tête, tics, retours et bout des glissières)
  const A = oAimSkill(D, true, mods), A0 = oAimSkill(D, false, mods), S = oSpeedSkill(D, mods), R = oReadSkill(D, mods), F = mods.has('FL') ? oFLSkill(D, mods, H.length) : 0;
  const aim = A.v ** .63 * .02275, aimNS = A0.v ** .63 * .02275, speed = Math.sqrt(S.v) * .0675, read = Math.sqrt(R.v) * .0675, fl = Math.sqrt(F) * .0675;
  const base = oNorm(1.1, 4 * aim ** 3, 4 * speed ** 3, oCog(4 * read ** 3, 25 * fl ** 2)), stars = Math.cbrt(base * 1.12);
  return {stars: Math.round(stars * 100) / 100, aim, speed, read, fl, sf: A.v > 0 ? aimNS / aim : 1, aimHard: A.hard, aimN: A.strains, speedN: S.strains, readN: R.notes, sn: S.notes,
    aimSF: A0.sliders / Math.max(1, A0.strains - A0.sliders), speedSF: S.sliders / Math.max(1, S.strains - S.sliders), mc, nC, nS, nSp};
}
const obStars = ns => obStarsX(ns).stars;
{ // contrôle : des sauts au demi-temps à 180 BPM, larges de 4 diamètres, font plus d'étoiles que les mêmes sauts serrés ; un stream de doubles-croches donne de la vitesse ; FL et HD en ajoutent
  const mk = (n, gap, d) => Array.from({length: n}, (_, i) => ({t: 1 + i * gap, kind: 'circle', x: 128 + (i % 2 ? d : -d) / 2, y: 96 + (i % 4 < 2 ? 0 : 20), r: 16}));
  const wide = obStarsX(mk(200, 60 / 180 / 2, 128)), tight = obStarsX(mk(200, 60 / 180 / 2, 30)), st = obStarsX(mk(200, 60 / 180 / 4, 12)), fl = obStarsX(mk(200, 60 / 180 / 2, 128), 8, 1, {mods: ['FL', 'HD']});
  console.assert(wide.stars > tight.stars + 1 && wide.stars > 3 && wide.stars < 9 && st.speed > tight.speed && st.stars > 2 && fl.stars > wide.stars && [wide, tight, st, fl].every(x => isFinite(x.stars)), 'obStarsX', wide.stars, tight.stars, st.stars, fl.stars);
}

export { obShape, obStars, obChart, obToB, OB, obToT, obStats, obVarStyle, obClamp, obStarsX, obAt, obBall, obStyle, obEnd, oCl, oSm, oLogi, oErfInv, oErf, oLerp, oRL, oNorm, oCog, OB_STYLES, obEnergy };
