// Tes musiques : le tempo, les temps et les attaques trouvés dans le son, puis les notes posées sur la grille des temps. Sans état.
/* ---------- levels made from your own music: tempo, beat and onsets found in the sound, notes placed on the beat grid ---------- */
function rhFFT(re, im) {  // in place, length a power of 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
// -> {bpm, beat0 (s), beat (s), peaks: [{t, s, band}], rms, fps, len}. Spectral flux on ~11 kHz mono, 512-point frames every 11.6 ms
async function rhAnalyse(buf, rhBar = () => {}, tempo = 0) {  // rhBar : la barre de progression de l'interface (de 0 à 1) ; tempo : celui du morceau, quand il est connu (sinon un rythme à trois temps peut être pris pour un tempo aux deux tiers)
  let ty = performance.now(); const Y = () => performance.now() - ty < 12 ? null : new Promise(r => setTimeout(() => { ty = performance.now(); r(); }, 0));  // on rend la main à l'écran pendant l'analyse, toutes les 12 ms de calcul
  const k = Math.max(1, Math.round(buf.sampleRate / 11025)), sr = buf.sampleRate / k, chs = Array.from({length: buf.numberOfChannels}, (_, c) => buf.getChannelData(c));
  const n = Math.floor(buf.length / k), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { if (i % 400000 === 399999) { rhBar(.6 + .3 * i / n); await Y(); } let s = 0; for (const ch of chs) for (let j = 0; j < k; j++) s += ch[i * k + j]; x[i] = s / (k * chs.length); }
  const N = 512, H = 128, fps = sr / H, F = Math.max(0, Math.floor((n - N) / H)), hz = sr / N;
  const CALE = N / 2 / sr - .008;  // la note 18 ms avant l'attaque du son, comme dans les maps osu! (mesuré sur 10 maps) : le même geste partout
  const edges = [30, 150, 500, 2000, 5000].map(f => Math.max(1, Math.min(N / 2, Math.round(f / hz))));
  const win = Float32Array.from({length: N}, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1)));
  const flux = new Float32Array(F), band = [0, 1, 2, 3].map(() => new Float32Array(F)), rms = new Float32Array(F), E8 = [30, 90, 170, 330, 650, 1300, 2400, 3800, 5400].map(f => Math.max(1, Math.min(N / 2, Math.round(f / hz)))), F8 = new Float32Array(F * 8), L8 = new Float32Array(F * 8), re = new Float32Array(N), im = new Float32Array(N);
  let prev = new Float32Array(N / 2), cur = new Float32Array(N / 2);
  for (let f = 0; f < F; f++) {
    if (f % 250 === 249) await Y();
    let e = 0;
    for (let i = 0; i < N; i++) { const v = x[f * H + i]; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    rms[f] = Math.sqrt(e / N);
    rhFFT(re, im);
    for (let b = 0; b < N / 2; b++) cur[b] = Math.log1p(100 * Math.hypot(re[b], im[b]));
    for (let q = 0; q < 4; q++) { let s = 0; for (let b = edges[q]; b < edges[q + 1]; b++) { const d = cur[b] - prev[b]; if (d > 0) s += d; } band[q][f] = s / (edges[q + 1] - edges[q]); flux[f] += band[q][f]; }
    for (let q = 0; q < 8; q++) { let s = 0, l = 0; for (let b = E8[q]; b < E8[q + 1]; b++) { const d = cur[b] - prev[b]; if (d > 0) s += d; l += cur[b]; } const w = E8[q + 1] - E8[q]; F8[f * 8 + q] = s / w; L8[f * 8 + q] = l / w; }  // l'oreille des niveaux : 8 bandes, l'attaque et la force
    [prev, cur] = [cur, prev];
  }
  // onset envelope: flux above its local average (0.5 s), never negative
  const env = new Float32Array(F), half = Math.round(fps * .25);
  let acc = 0; for (let f = 0; f < Math.min(F, half); f++) acc += flux[f];
  for (let f = 0; f < F; f++) {
    if (f + half < F) acc += flux[f + half]; if (f - half - 1 >= 0) acc -= flux[f - half - 1];
    const cnt = Math.min(F, f + half + 1) - Math.max(0, f - half); env[f] = Math.max(0, flux[f] - acc / cnt);
  }
  // tempo: autocorrelation of the envelope over 70-180 BPM, nudged towards 120 (where most songs are counted)
  let bestL = 0, bestS = -1;
  const lmin = Math.floor(fps * 60 / 180), lmax = Math.ceil(fps * 60 / 70), ac = new Float32Array(lmax + 2);
  for (let L = lmin; L <= lmax + 1; L++) { let s = 0; for (let f = 0; f + L < F; f += 2) s += env[f] * env[f + L]; ac[L] = s; }
  while (tempo > 180) tempo /= 2; while (tempo && tempo < 70) tempo *= 2;
  for (let L = lmin + 1; L <= lmax; L++) { if (tempo && Math.abs(L * tempo / fps / 60 - 1) > .03) continue; const w = Math.exp(-.5 * (Math.log2(fps * 60 / L / 120) / .8) ** 2), s = ac[L] * w; if (s > bestS) { bestS = s; bestL = L; } }
  const a0 = ac[bestL - 1], a1 = ac[bestL], a2 = ac[bestL + 1], shift = a0 - 2 * a1 + a2 ? .5 * (a0 - a2) / (a0 - 2 * a1 + a2) : 0;
  // where the beats fall, and the exact tempo: the grid that lands on the most attacks over the WHOLE song (the kick and the snare count
  // more than the hi-hats, which play between the beats). A tempo off by 0.1 % drifts by a quarter of a beat over 3 minutes, so it is searched
  // finely, first roughly then around the best (the attack curve smoothed over 3 frames, read between frames)
  const lo3 = new Float32Array(F); for (let f = 1; f < F - 1; f++) { const v = q => band[0][q] * 1.5 + band[1][q] + band[2][q] * .7 + band[3][q] * .3; lo3[f] = v(f) + .5 * (v(f - 1) + v(f + 1)); }
  const at = t => { const i = Math.floor(t), k = t - i; return i >= 0 && i + 1 < F ? lo3[i] * (1 - k) + lo3[i + 1] * k : 0; };
  const comb = (p, q) => { let s = 0; for (let t = q; t < F - 1; t += p) s += at(t) + .25 * at(t + p / 2); return s; };
  let P = bestL + Math.max(-.5, Math.min(.5, shift)), ph = 0;
  for (const [span, dp, dq] of [[.01, .0002, 1], [.0004, .00002, .25]]) {
    let best = -1, bp = P, bq = ph; const q0 = span > .001 ? 0 : ph - 2, q1 = span > .001 ? P : ph + 2;
    for (let d = -span; d <= span + 1e-9; d += dp) { const p = P * (1 + d); for (let q = q0; q < q1; q += dq) { const s = comb(p, ((q % p) + p) % p); if (s > best) { best = s; bp = p; bq = ((q % p) + p) % p; } } }
    P = bp; ph = bq; await Y();
  }
  const bpm = Math.round(fps * 60 / P * 10) / 10;
  // onsets: local maxima clearly above the surroundings (1 s window)
  const peaks = [], W1 = Math.round(fps * .5);
  for (let f = 3; f < F - 3; f++) {
    const v = env[f]; if (v <= 0 || v < env[f - 1] || v < env[f + 1] || v < env[f - 2] || v < env[f + 2] || v < env[f - 3] || v < env[f + 3]) continue;
    let m = 0, m2 = 0, c = 0; for (let j = Math.max(0, f - W1); j < Math.min(F, f + W1); j += 2) { m += env[j]; m2 += env[j] * env[j]; c++; }
    m /= c; const sd = Math.sqrt(Math.max(0, m2 / c - m * m));
    if (v > m + .6 * sd) { let bb = 0; for (let q = 1; q < 4; q++) if (band[q][f] * (1 + q * .15) > band[bb][f] * (1 + bb * .15)) bb = q; peaks.push({t: f / fps + CALE, s: v, band: bb, f}); }
  }
  // le tempo qui bouge (musique jouée en vrai, qui accélère ou ralentit) : tous les 8 temps, le décalage des temps mesuré sur les 16 temps autour, gardé
  // seulement s'il colle nettement mieux aux attaques que la grille fixe ; un décalage isolé ne compte pas ; il en sort une carte des temps (le n-ième temps tombe à telle seconde)
  const nB = Math.floor((F - 2 - ph) / P), sh = [];
  for (let c0 = 0; c0 <= nB; c0 += 8) {
    const sc = d => { let s = 0; for (let b = Math.max(0, c0 - 8); b < Math.min(nB, c0 + 8); b++) { const t = ph + b * P + d; s += at(t) + .25 * at(t + P / 2); } return s; };
    const s0 = sc(0); let bd = 0, bs = s0; for (let d = -P * .3; d <= P * .3; d += .5) { const v = sc(d); if (v > bs) { bs = v; bd = d; } }
    sh.push(bs > s0 * 1.1 ? bd : 0);
  }
  const md = sh.map((v, i) => [sh[i - 1] ?? v, v, sh[i + 1] ?? v].sort((a, b) => a - b)[1]);
  let bt = null;
  if (md.some(v => Math.abs(v) >= 1)) { bt = []; for (let b = 0; b <= nB; b++) { const i = b / 8, i0 = Math.min(md.length - 1, Math.floor(i)), i1 = Math.min(md.length - 1, i0 + 1), d = md[i0] + (md[i1] - md[i0]) * (i - i0); bt.push((ph + b * P + d) / fps + CALE); } }
  return {bpm, beat: P / fps, beat0: ph / fps + CALE, bt, peaks, rms, fps, len: buf.duration, ...oreille(F8, L8, F)};  // beat: not from the rounded bpm, which drifts
}
// ce qu'entendent les niveaux (niveaux.js) : l'attaque (fx) et la force (lv) de 8 bandes, de 0 à 255, ramenées à l'échelle du morceau ; lv : une image sur 4
function oreille(F8, L8, F) {
  const fx = new Uint8Array(F * 8), G = F >> 2, lv = new Uint8Array(G * 8), pc = (A, p) => A[Math.min(A.length - 1, Math.floor(A.length * p))];
  for (let q = 0; q < 8; q++) {
    const a = new Float32Array(F), l = new Float32Array(G); for (let f = 0; f < F; f++) a[f] = F8[f * 8 + q]; for (let f = 0; f < G; f++) l[f] = (L8[f * 32 + q] + L8[f * 32 + 8 + q] + L8[f * 32 + 16 + q] + L8[f * 32 + 24 + q]) / 4;
    const sa = Float32Array.from(a).sort(), sl = Float32Array.from(l).sort(), m = pc(sa, .5), hi = Math.max(m + 1e-4, pc(sa, .985)), lo = pc(sl, .05), top = Math.max(lo + 1e-3, pc(sl, .97));
    for (let f = 0; f < F; f++) fx[f * 8 + q] = Math.max(0, Math.min(255, Math.round((a[f] - m) / (hi - m) * 200))); for (let f = 0; f < G; f++) lv[f * 8 + q] = Math.max(0, Math.min(255, Math.round((l[f] - lo) / (top - lo) * 220)));
  }
  return {fx, lv};
}
// le temps compté en temps musicaux le long de la carte des temps (ou de la grille fixe), et l'inverse
function rhBeatMap(a) {
  const B = a.bt; if (!B || B.length < 2) return {toB: t => (t - a.beat0) / a.beat, toT: b => a.beat0 + b * a.beat};
  const n = B.length - 1, toT = b => b <= 0 ? B[0] + b * a.beat : b >= n ? B[n] + (b - n) * a.beat : B[Math.floor(b)] + (B[Math.floor(b) + 1] - B[Math.floor(b)]) * (b - Math.floor(b));
  const toB = t => { if (t <= B[0]) return (t - B[0]) / a.beat; if (t >= B[n]) return n + (t - B[n]) / a.beat; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; } return lo + (t - B[lo]) / (B[lo + 1] - B[lo]); };
  return {toB, toT};
}
console.assert((() => { const m = rhBeatMap({beat: .5, beat0: 1, bt: [1, 1.5, 2.02, 2.56, 3.1]}); return [0, .5, 1.7, 3.2, 5].every(b => Math.abs(m.toB(m.toT(b)) - b) < 1e-9) && Math.abs(m.toT(2) - 2.02) < 1e-9; })(), 'rhBeatMap');
const rhTier = d => { const n = /^S\d+$/.test(d) ? +d.slice(1) : 0; return n ? (n <= 2 ? 'facile' : n <= 4 ? 'normal' : n <= 7 ? 'difficile' : 'expert') : d; };
function rhChartImport(a, diff) {  // diff : facile…expert, ou « S5 » = niveau à 5 étoiles
  // comme un mapper : 1. chaque attaque entendue se cale sur la grille (doubles-croches, ou triolets s'ils collent mieux) ; 2. sa force compte
  // plus sur le temps que entre deux ; 3. la densité suit l'énergie du morceau (refrains chargés, couplets plus légers, pauses dans les passages
  // calmes) ; 4. les rafales de doubles-croches sont réservées aux niveaux durs et bornées ; 5. un même rythme de mesure reprend le même motif
  // de pistes (en miroir une fois sur deux) ; 6. les accents forts deviennent des accords dans les niveaux durs.
  const S = /^S\d+$/.test(diff) ? +diff.slice(1) : 0, D = rhTier(diff), lv = S || {facile: 2, normal: 4, difficile: 6.5, expert: 8.5}[diff];
  const nps = S ? [1, 1.5, 2.1, 2.8, 3.5, 4.3, 5.1, 6, 7, 8][S - 1] : {facile: 1.15, normal: 2.1, difficile: 4.6, expert: 6.6}[diff];
  const gap = Math.max(.09, Math.min(.45, .75 / nps - .05)), U = a.beat / 12, K = t => Math.round((t - a.beat0) / U);  // U : 1/12 de temps (doubles-croches et triolets)
  const BM = rhBeatMap(a), step = lv <= 2.5 ? 12 : lv <= 5 ? 6 : 3, trip = lv >= 6, burst = lv < 5 ? 1 : lv < 6 ? 2 : lv < 7 ? 3 : lv < 8.5 ? 5 : lv < 9.5 ? 9 : 17;
  // l'énergie, lissée sur un temps et ramenée entre 0 et 1 (0 = le plus calme, 1 = le refrain)
  const W = Math.max(1, Math.round(a.fps * a.beat)), en = new Float32Array(a.rms.length); let s0 = 0;
  for (let i = 0; i < a.rms.length; i++) { s0 += a.rms[i]; if (i >= W) s0 -= a.rms[i - W]; en[Math.max(0, i - (W >> 1))] = s0 / Math.min(i + 1, W); }
  const srt = Float32Array.from(en).sort(), lo = srt[Math.floor(srt.length * .1)] || 0, hi = srt[Math.floor(srt.length * .95)] || 1;
  const E = t => { const v = en[Math.max(0, Math.min(en.length - 1, Math.round(t * a.fps)))]; return Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))); };
  // 1-2. les candidats sur la grille permise à ce niveau
  const cands = new Map();
  for (const p of a.peaks) {
    const fb = BM.toB(p.t), b = Math.floor(fb), ph = fb - b, q4 = Math.round(ph * 4) / 4, q3 = Math.round(ph * 3) / 3;
    let j = b * 12 + Math.round((trip && Math.abs(ph - q3) < Math.abs(ph - q4) * .6 && Math.abs(ph - q3) < .06 ? q3 : q4) * 12);
    if (j % step && !(trip && j % 4 === 0)) j = Math.round(j / step) * step;  // pas permis à ce niveau : sur la case permise la plus proche
    const t = BM.toT(j / 12); if (Math.abs(p.t - t) > a.beat * .2 || t < 1 || t > a.len - .6) continue;
    const m = j % 12 === 0 ? 1.35 : j % 6 === 0 ? 1.1 : j % 3 === 0 ? .7 : .65, s = p.s * m * (.6 + .8 * E(t)), o = cands.get(j);
    if (!o || s > o.s) cands.set(j, {j, t, s, band: p.band, f: p.f});
  }
  // 3. le nombre de notes par tranche de 2 mesures suit l'énergie (une tranche très calme : presque une pause)
  const span = a.beat * 8, nW = Math.ceil(a.len / span), wt = Array.from({length: nW}, (_, i) => { const t = (i + .5) * span, raw = en[Math.min(en.length - 1, Math.round(t * a.fps))]; return raw < hi * .12 ? .15 : .4 + 1.2 * E(t); });
  const k0 = nps * a.len / wt.reduce((x, y) => x + y, 0), byW = Array.from({length: nW}, () => []);
  for (const c of cands.values()) byW[Math.min(nW - 1, Math.floor(c.t / span))].push(c);
  let picked = [];
  byW.forEach((list, i) => {
    const want = Math.round(k0 * wt[i]), mine = [];
    for (const c of list.sort((x, y) => y.s - x.s)) { if (mine.length >= want) break; if (mine.every(o => Math.abs(o.t - c.t) >= (lv >= 6 ? U * 2.9 : gap - 1e-6))) mine.push(c); }  // les niveaux durs : jusqu'à la double-croche, les rafales bornées plus bas
    picked.push(...mine);
  });
  picked.sort((x, y) => x.t - y.t);
  // 4. une rafale (notes à moins d'un quart de temps) plus longue que permis : la plus faible saute, jusqu'à ce que ça passe
  for (let again = true; again;) { again = false; let r0 = 0;
    for (let i = 1; i <= picked.length; i++) {
      if (i < picked.length && picked[i].j - picked[i - 1].j <= 3) continue;
      if (i - r0 > burst) { let w = r0 + 1; for (let k = r0 + 1; k < i - 1; k++) if (picked[k].s < picked[w].s) w = k; picked.splice(w, 1); again = true; break; }
      r0 = i;
    } }
  // 5-6. les pistes : graves à gauche, aigus à droite, le motif d'une mesure repris quand son rythme revient ; accords sur les accents
  const ord = picked.map(c => c.s).sort((x, y) => y - x), top = ord[Math.floor(ord.length * (D === 'expert' ? .12 : D === 'difficile' ? .05 : 0))] ?? Infinity, ref = ord[Math.floor(ord.length * .05)] || 1;
  const bars = new Map(), seen = new Map(), notes = [];
  for (const c of picked) { const b = Math.floor(c.j / 48); if (!bars.has(b)) bars.set(b, []); bars.get(b).push(c); }
  let last = -1, lastT = -9;
  for (const [, cs] of bars) {
    const sig = cs.map(c => c.j % 48).join(','), was = seen.get(sig), lanes = [];
    cs.forEach((c, i) => {
      let lane = was ? (was.n % 2 ? 3 - was.lanes[i] : was.lanes[i]) : c.band;
      if (!was && i && cs[i - 1].j + 3 >= c.j) lane = (lanes[i - 1] + (cs[0].band < 2 ? 1 : 3)) % 4;  // une rafale roule dans un sens
      if (lane === last && c.t - lastT < (D === 'expert' ? .16 : .3)) lane = (lane + (i % 2 ? 1 : 3)) % 4;  // pas deux fois la même touche trop vite
      lanes.push(lane);
      const next = picked[picked.indexOf(c) + 1]?.t ?? a.len, room = next - c.t, f2 = Math.round(c.f + a.fps * a.beat), held = a.rms[f2] >= a.rms[c.f] * .4;
      const need = D === 'facile' ? 1.4 : 1.1, len = (D !== 'expert' || room >= a.beat * 2) && room >= a.beat * need && (held || room >= a.beat * 1.8) ? Math.min(room - a.beat * .3, a.beat * 3) * .9 : 0;
      const acc = Math.min(1, c.s / ref);
      notes.push({t: c.t, lane, len, acc, band: c.band, tenu: a.rms[f2] / (a.rms[c.f] || 1)});
      if ((D === 'expert' || D === 'difficile') && c.s >= top && c.j % 12 === 0 && room > .12) notes.push({t: c.t, lane: (lane + 2) % 4, len: 0, acc});
      last = lane; lastT = c.t;
    });
    seen.set(sig, {lanes: was ? was.lanes : lanes, n: was ? was.n + 1 : 0});
  }
  // les niveaux faciles ont de grands vides : sans borne, 9 notes sur 10 y seraient tenues ; seuls les sons les mieux tenus le restent
  if (lv < 6) notes.filter(n => n.len).sort((x, y) => y.tenu - x.tenu).slice(Math.round(notes.length * (D === 'facile' ? .45 : .4))).forEach(n => { n.len = 0; });
  return notes.map(({tenu, ...n}) => ({...n, judged: false, held: false}));
}
{ // contrôle : une musique faite de doubles-croches régulières, plus forte sur les temps et dans sa seconde moitié
  const fps = 86, len = 60, beat = .5, peaks = [], rms = new Float32Array(len * fps);
  for (let i = 0; i < rms.length; i++) rms[i] = i / fps > 30 ? .5 : .1;
  for (let t = 1; t < len - 1; t += beat / 4) peaks.push({t, s: Math.round((t - 1) / beat * 4) % 4 ? 1 : 2, band: Math.round(t * 4) % 4, f: Math.round(t * fps)});
  const A = {bpm: 120, beat, beat0: 0, peaks, rms, fps, len}, ez = rhChartImport(A, 'facile'), ex = rhChartImport(A, 'expert');
  const runs = ns => { ns = ns.filter((n, i) => !i || n.t !== ns[i - 1].t); let m = 1, r = 1; for (let i = 1; i < ns.length; i++) { r = ns[i].t - ns[i - 1].t < beat / 4 + .01 ? r + 1 : 1; m = Math.max(m, r); } return m; };
  console.assert(ez.every(n => Math.abs(((n.t / beat) % 1 + 1) % 1) < .01 || Math.abs(((n.t / beat) % 1) - 1) < .01) && ex.length > ez.length * 2.5 && runs(ex) <= 9 && runs(ez) === 1 && ez.length === new Set(ez.map(n => n.t)).size
    && ex.filter(n => n.t > 30).length > ex.filter(n => n.t < 30).length * 1.4, 'rhChartImport');
}

export { rhFFT, rhAnalyse, rhBeatMap, rhTier, rhChartImport };
