// Lire les maps osu! : le zip (.osz), les chemins des glissières, un fichier .osu au format d'Orbe, le style d'une map.
// Rien ici ne dépend de la partie en cours : sorti de legacy.js tel quel (les contrôles se lancent au chargement).
const obClamp = (v, a, b) => Math.max(a, Math.min(b, v));
// les maps osu! (.osz) : un zip avec la musique, les difficultés (.osu, du texte), l'image de fond. Seulement le mode standard (les cercles).
export function obUnzip(buf) { try { return obUnzip0(buf); } catch (e) { throw e instanceof RangeError ? new Error('fichier de map abîmé ou incomplet') : e; } }
function obUnzip0(buf) {  // -> Map nom -> {m, raw} : la méthode (0 stocké, 8 deflate) et les octets, décompressés plus tard (on saute la vidéo)
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength), out = new Map(), dec = new TextDecoder();
  let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ce n\'est pas un fichier de map');
  let p = dv.getUint32(e + 16, true);
  for (let i = dv.getUint16(e + 10, true); i > 0 && dv.getUint32(p, true) === 0x02014b50; i--) {
    const m = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    const d0 = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    if (!name.endsWith('/')) out.set(name, {m, raw: u.subarray(d0, d0 + cs)});
  }
  return out;
}
export async function obInflate(f) {
  if (f.m === 0) return f.raw;
  if (f.m !== 8) throw new Error('compression inconnue');
  return new Uint8Array(await new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
// le chemin d'une glissière osu! (en pixels osu!) : ligne (L), arc de cercle (P), Bézier (B, les points doublés coupent la courbe), Catmull (C)
export function obOsuCurve(type, P) {
  const out = [], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const bez = c => { const n = Math.max(8, c.length * 12); for (let i = 0; i <= n; i++) { let q = c.slice(); while (q.length > 1) q = q.slice(1).map((b, j) => lerp(q[j], b, i / n)); out.push(q[0]); } };
  if (type === 'L') return P.slice();
  if (type === 'P' && P.length === 3) {
    const [a, b, c] = P, d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) > 1e-3) {
      const s = q => q[0] * q[0] + q[1] * q[1], ux = (s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d, uy = (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d;
      const R = Math.hypot(a[0] - ux, a[1] - uy), t0 = Math.atan2(a[1] - uy, a[0] - ux), t2 = Math.atan2(c[1] - uy, c[0] - ux), cw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      let sweep = t2 - t0; if (cw && sweep < 0) sweep += 2 * Math.PI; if (!cw && sweep > 0) sweep -= 2 * Math.PI;
      const n = Math.max(8, Math.ceil(Math.abs(sweep) * R / 4)); for (let i = 0; i <= n; i++) { const t = t0 + sweep * i / n; out.push([ux + Math.cos(t) * R, uy + Math.sin(t) * R]); }
      return out;
    }
  }
  if (type === 'C') {
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || lerp(p1, p2, 2);
      for (let k = 0; k <= 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); out.push([f(0), f(1)]); }
    }
    return out;
  }
  let seg = [P[0]];  // Bézier (et un arc à trois points alignés)
  for (let i = 1; i < P.length; i++) { seg.push(P[i]); if (i < P.length - 1 && P[i][0] === P[i + 1][0] && P[i][1] === P[i + 1][1]) { bez(seg); seg = []; } }
  if (seg.length > 1) bez(seg);
  return out;
}
// le chemin coupé (ou prolongé) à sa longueur, ramené au terrain d'Orbe (÷ 2), avec la longueur parcourue : le format des glissières d'Orbe
export function obOsuPts(raw, len) {
  const L = len / 2, pts = [[raw[0][0] / 2, raw[0][1] / 2, 0]];
  for (let i = 1; i < raw.length && pts.at(-1)[2] < L; i++) {
    const p = pts.at(-1), x = raw[i][0] / 2, y = raw[i][1] / 2, d = Math.hypot(x - p[0], y - p[1]); if (d < 1e-6) continue;
    const k = Math.min(1, (L - p[2]) / d); pts.push([p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k, p[2] + d * k]);
  }
  const p = pts.at(-1);
  if (p[2] < L - .5 && pts.length > 1) { const q = pts.at(-2), d = p[2] - q[2] || 1, k = (L - q[2]) / d; pts[pts.length - 1] = [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k, L]; }
  if (pts.length === 1) pts.push([p[0] + .01, p[1], .01]);
  const D = [pts[0]];  // un point tous les 2 pixels au plus : le corps est tamponné point par point (sinon une ligne droite n'aurait que ses deux bouts)
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], k = Math.max(1, Math.ceil((b[2] - a[2]) / 2)); for (let j = 1; j <= k; j++) D.push(a.map((v, q) => v + (b[q] - v) * j / k)); }
  return D;
}
// un fichier .osu -> {meta, cs, ar, od, hp, notes (au format d'Orbe), bg, audio, step, beat0} ; null si ce n'est pas le mode standard
export function obOsuParse(txt) {
  const S = {}; let sec = '';
  for (const l of txt.replace(/^﻿/, '').split(/\r?\n/)) { const t = l.trim(); if (!t || t.startsWith('//')) continue; const h = /^\[(\w+)\]$/.exec(t); if (h) S[sec = h[1]] = []; else S[sec]?.push(t); }
  const kv = s => Object.fromEntries((S[s] || []).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  const G = kv('General'), M = kv('Metadata'), D = kv('Difficulty'), CO = kv('Colours');
  const hx = v => { const c = String(v || '').split(',').map(Number); return c.length >= 3 && c.slice(0, 3).every(x => x >= 0 && x <= 255) ? '#' + c.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('') : null; };
  const cols = Object.keys(CO).filter(k => /^Combo\d+$/.test(k)).sort((a, b) => a.slice(5) - b.slice(5)).map(k => hx(CO[k])).filter(Boolean);  // les couleurs de combo de la map
  const mode = +G.Mode || 0; if (![0, 1, 2, 3].includes(mode)) return null;  // standard, taiko (Tambour), catch (seulement pour Glide) et mania (Rythme)
  const num = (v, d) => v == null || v === '' || isNaN(+v) ? d : +v;
  const od = num(D.OverallDifficulty, 5), cs = num(D.CircleSize, 5), ar = num(D.ApproachRate, od), hp = num(D.HPDrainRate, 5), svm = num(D.SliderMultiplier, 1.4), tr = num(D.SliderTickRate, 1);
  const tps = (S.TimingPoints || []).map(l => l.split(',').map(Number)).filter(p => p.length >= 2 && isFinite(p[0]) && isFinite(p[1]))
    .map(p => ({t: p[0], bl: p[1], red: p[6] == null || p[6] === 1, kiai: ((p[7] || 0) & 1) === 1, ss: p[3] >= 1 && p[3] <= 3 ? p[3] : 0, ci: +p[4] || 0})).sort((a, b) => a.t - b.t || b.red - a.red);
  const reds = tps.filter(p => p.red && p.bl > 0); if (!reds.length) throw new Error('pas de tempo dans la map');
  const bgm = (S.Events || []).map(l => /^0\s*,\s*0\s*,\s*"([^"]+)"/.exec(l) || /^0\s*,\s*0\s*,\s*([^,]+)/.exec(l)).find(Boolean);
  const notes = []; let tci = 0, ti = -1, bl = reds[0].bl, sv = 1, kiai = false, combo = 0, col = -1, prevSpin = true, tss = {Normal: 1, Soft: 2, Drum: 3}[G.SampleSet] || 1;
  for (const l of S.HitObjects || []) {
    const f = l.split(','), x = +f[0], y = +f[1], t = +f[2], type = +f[3], hs = +f[4] || 0; if (!isFinite(t)) continue;
    while (ti + 1 < tps.length && tps[ti + 1].t <= t + .5) { const p = tps[++ti]; if (p.red) { if (p.bl > 0) bl = p.bl; sv = 1; } else sv = p.bl < 0 ? obClamp(-100 / p.bl, .1, 10) : 1; kiai = p.kiai; if (p.ss) tss = p.ss; tci = p.ci; }
    // le jeu de sons de la note (« normal:ajouts:… » à la fin de la ligne), sinon celui du point de tempo ; les ajouts suivent le jeu principal
    if (mode === 3) {  // mania : la colonne vient de x, une note tenue (128) finit à « fin: » au début de ses sons
      const Kc = obClamp(Math.round(cs), 1, 10), hold = type & 128, h5 = String(f[5] || ''), end = hold ? +h5.split(':')[0] : t, hm = (/^(\d+):(\d+)(?::(\d+))?/.exec(hold ? h5.slice(h5.indexOf(':') + 1) : h5) || []).map(Number), ss = hm[1] || tss;
      notes.push({t: t / 1000, len: hold && end > t ? (end - t) / 1000 : 0, kind: 'mania', lane: obClamp(Math.floor(x * Kc / 512), 0, Kc - 1), x: x / 2, y: 96, combo: 1, col: 0, hs, ss, as: hm[2] || ss, ci: +hm[3] || tci, kiai, wh: hs & 2, fin: hs & 4, cl: hs & 8}); continue;
    }
    const hsm = (/^(\d+):(\d+)(?::(\d+))?/.exec(f[type & 8 ? 6 : type & 2 ? 10 : 5] || '') || []).map(Number), ss = hsm[1] || tss, as = hsm[2] || ss, ci = +hsm[3] || tci;
    if (type & 8) { notes.push({t: t / 1000, len: Math.max(.05, (+f[5] - t) / 1000), kind: 'spin', x: 128, y: 96, combo: 0, col: Math.max(0, col), hs, ss, as, ci, kiai, sv, bl: bl / 1000}); prevSpin = true; continue; }
    if (type & 4 || prevSpin) { combo = 0; col += 1 + ((type >> 4) & 7); } prevSpin = false;
    const o = {t: t / 1000, len: 0, kind: 'circle', x: x / 2, y: y / 2, combo: ++combo, col, hs, ss, as, ci, kiai, sv, bl: bl / 1000};  // sv, bl : la vitesse de défilement de Tambour
    if (type & 2) {
      const [ct, ...cp] = f[5].split('|'), reps = Math.max(1, +f[6] || 1), len = +f[7] || 0, segs = [{t: ct[0], p: [[x, y]]}];
      // les maps d'osu! lazer changent de type de courbe en route (« B|…|P|… ») : chaque morceau repart du dernier point du précédent
      for (const c of cp) { if (/^[A-Z]/.test(c)) { const e = segs.at(-1).p.at(-1); if (segs.at(-1).p.length < 2) segs.pop(); segs.push({t: c[0], p: [e]}); } else { const q = c.split(':').map(Number); if (q.length === 2 && q.every(Number.isFinite)) segs.at(-1).p.push(q); } }
      const raw = segs.flatMap(sg => sg.p.length > 1 ? obOsuCurve(sg.t, sg.p) : []), pts = obOsuPts(raw.length > 1 ? raw : [[x, y], [x + 1, y]], len || 1);
      Object.assign(o, {kind: 'slide', len: Math.max(.03, (pts.at(-1)[2] * 2) / (svm * 100 * sv) * bl * reps / 1000), pts, reps, shape: 'osu', vel: svm * 100 * sv / bl, tick: svm * 100 * sv / tr});
    }
    notes.push(o);
  }
  if (!notes.length) throw new Error('la map est vide');
  const main = reds.map((p, i) => [p, (reds[i + 1]?.t ?? notes.at(-1).t * 1000) - p.t]).sort((a, b) => b[1] - a[1])[0][0];  // le tempo qui dure le plus
  return {mode, src: txt, title: M.Title || M.TitleUnicode || '?', artist: M.Artist || '', creator: M.Creator || '', source: M.Source || '', tags: M.Tags || '', version: M.Version || '?', set: +M.BeatmapSetID > 0 ? +M.BeatmapSetID : 0,
    audio: G.AudioFilename || '', bg: bgm ? bgm[1].trim() : '', sl: num(G.StackLeniency, .7), cols, border: hx(CO.SliderBorder), track: hx(CO.SliderTrackOverride), preview: num(G.PreviewTime, -1) / 1000, cs, ar, od, hp, notes, step: main.bl / 4000, beat0: main.t / 1000, bpm: Math.round(60000 / main.bl)};
}
{ // contrôle : une petite map (cercle, glissière en arc, Bézier coupée, toupie), les combos, la durée des glissières, la longueur à ÷ 2
  const m = obOsuParse('osu file format v14\n[General]\nAudioFilename: a.mp3\nMode: 0\n[Metadata]\nTitle:T\nVersion:Hard\nBeatmapSetID:7\n[Difficulty]\nHPDrainRate:5\nCircleSize:4\nOverallDifficulty:8\nApproachRate:9\nSliderMultiplier:1.4\n'
    + '[Events]\n0,0,"bg.jpg",0,0\n[TimingPoints]\n0,500,4,2,0,50,1,0\n1000,-50,4,2,0,50,0,1\n[HitObjects]\n100,100,500,5,0\n200,200,1000,2,0,P|250:150|300:200,1,140\n'
    + '50,50,2000,6,0,B|100:50|100:50|150:100,2,100\n256,192,3000,12,0,4000\n10,10,5000,1,8,3:1:0:0:\n');
  const [a, b, c, s, e] = m.notes, L = p => p.pts.at(-1)[2];
  console.assert(m && m.notes.length === 5 && m.bg === 'bg.jpg' && m.ar === 9 && m.set === 7 && m.bpm === 120 && a.combo === 1 && b.combo === 2 && c.combo === 1 && c.col === 1 && s.kind === 'spin' && e.combo === 1 && e.col === 2
    && b.kind === 'slide' && Math.abs(L(b) - 70) < .6 && Math.abs(b.len - 140 / (1.4 * 100 * 2) * .5) < .01 && Math.abs(L(c) - 50) < .6 && c.reps === 2 && Math.abs(c.len - 100 / 280 * .5 * 2) < .01
    && b.kiai && Math.abs(s.len - 1) < 1e-9 && e.hs === 8 && a.ss === 2 && a.as === 2 && e.ss === 3 && e.as === 1, 'obOsuParse', m.notes);
  const arc = obOsuPts(obOsuCurve('P', [[0, 0], [100, 100], [200, 0]]), 300), mid = arc.find(q => q[2] >= 75);  // un demi-cercle de rayon 100 (50 dans Orbe), coupé à 150
  console.assert(Math.abs(arc.at(-1)[2] - 150) < .01 && Math.abs(Math.hypot(mid[0] - 50, mid[1]) - 50) < .5, 'arc', arc.at(-1));
  // une glissière d'osu! lazer (une ligne puis un arc) : des points finis, serrés, coupés à la longueur
  const z = obOsuParse('osu file format v14\n[General]\nMode: 0\n[Difficulty]\nSliderMultiplier:1.4\n[TimingPoints]\n0,500,4,2,0,50,1,0\n[HitObjects]\n0,0,0,2,0,B|100:0|P|150:50|200:0,1,250\n')?.notes[0];
  console.assert(z && z.pts.every(q => q.every(Number.isFinite)) && Math.abs(z.pts.at(-1)[2] - 125) < .6 && z.pts.every((q, i) => !i || q[2] - z.pts[i - 1][2] <= 2.01), 'glissière lazer', z?.pts);
}
// le style d'une map osu!, d'après ses motifs : streams (suites de notes serrées), sauts (notes éloignées), glissières, technique (rythmes variés), précision (petits cercles, OD élevé)
export function obOsuStyle(m) {
  const N = m.notes.filter(n => n.kind !== 'spin'); if (N.length < 20) return 'Mixte';
  const beat = 60 / (m.bpm || 120), r = 27.2 - 2.24 * m.cs, q = beat / 4 * 1.15;
  let stream = 0, run = 0, jump = 0, pairs = 0, odd = 0, sl = 0, dist = 0;
  for (let k = 1; k < N.length; k++) {
    const a = N[k - 1], b = N[k], gap = b.t - a.t;
    if (b.kind === 'slide') sl++;
    if (a.kind === 'circle' && gap <= q) { if (++run === 3) stream += 4; else if (run > 3) stream++; } else run = 0;
    if (a.kind === 'circle' && gap > q && gap <= beat * .6) { pairs++; const d = Math.hypot(b.x - a.x, b.y - a.y); dist += d; if (d >= r * 4.5) jump++; }
    const f = gap / beat * 12;  // en douzièmes de temps : 3 (1/4), 6 (1/2), 12 (1) sont simples ; 4 (1/3), 2 (1/6), 9 (3/4) le sont moins
    if (gap < beat * 2 && Math.abs(f - Math.round(f)) < .3 && [2, 4, 8, 9].includes(Math.round(f))) odd++;
  }
  const n = N.length, sc = {Streams: stream / n * 2.4, Sauts: jump / n * 2.2, 'Glissières': sl / n * 1.6 - .7, Technique: odd / n * 3,
    'Précision': (m.od >= 9 ? .3 : m.od >= 8 ? .15 : 0) + (m.cs >= 5 ? .25 : 0) + (pairs && dist / pairs < r * 2.5 ? .15 : 0)};
  const [best, v] = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
  return v >= .35 ? best : 'Mixte';
}
{ const ns = [...Array(40)].map((_, k) => ({t: k * .125, kind: 'circle', x: 100 + k % 2 * 4, y: 100})); console.assert(obOsuStyle({notes: ns, bpm: 120, cs: 4, od: 8}) === 'Streams' && obOsuStyle({notes: ns.slice(0, 5), bpm: 120, cs: 4, od: 8}) === 'Mixte', 'obOsuStyle'); }
