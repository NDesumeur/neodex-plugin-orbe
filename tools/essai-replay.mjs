// essai des replays des 14 modes, sans écran : `npx esbuild tools/essai-replay.mjs --bundle --platform=node --outfile=%TEMP%\r.js && node %TEMP%\r.js`
// Un joueur imprécis joue une map dans chaque mode (touches et souris) ; son replay, relu à une autre cadence, au ralenti et avec d'autres touches réglées, doit donner la même partie.
import { VOIE_IDS } from '../src/voies.js';
const rien = new Proxy(function () {}, {get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : rien, apply: () => rien, construct: () => rien, set: () => true});
const H = {}; let clk = 0;
const toile = () => ({style: {}, width: 1600, height: 900, hidden: false, getContext: () => rien, getBoundingClientRect: () => ({left: 0, top: 0, width: 1600, height: 900}), append() {}});
Object.assign(globalThis, {addEventListener: (e, f) => (H[e] ??= []).push(f), document: {createElement: toile, fonts: {load: () => Promise.resolve()}}, getComputedStyle: () => ({position: 'relative', getPropertyValue: () => ''}), devicePixelRatio: 1, Image: class {}, ImageData: class {}, localStorage: {getItem: () => null, setItem() {}}});
performance.now = () => clk * 1000;
const {makeModes} = await import('../src/modes.js');
let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, ga = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
const base = []; for (let t = 2; t < 20;) { const long = rnd() < .16, end = t + (long ? .5 + rnd() * .9 : 0); base.push({t, x: rnd() * 256, y: rnd() * 192, kind: long ? 'slide' : 'circle', len: end - t, hs: rnd() < .15 ? 8 : 0}); t = end + [.25, .25, .5, .5, .5, 1][Math.floor(rnd() * 6)]; }
let R = null, garde = null, binds = {};
const box = {clientWidth: 1600, clientHeight: 900, append() {}}, E = {binds: () => binds, rh: () => R, now: () => clk, ctx: () => null, box: () => box, val: () => null, stats: () => ({od: 7, ar: 8, hp: 1, cs: 4}), rate: () => 1, mods: () => new Set(['NF']), modTxt: () => 'NF', modMult: () => 1, scoreMode: () => '1', ago: () => 0, checkEnd() {}, fail() {}, comboBreak() {}, hs() {}, buf() {}, menu() {}, dim: () => 0, diff: () => '', bg: () => null, bars: () => [], saveHist() {}, saveRp: x => { garde = {...x, f: R.rec.f, e: R.rec.e}; }};
const M = makeModes(E), ev = (n, o) => { for (const f of H[n]) f({preventDefault() {}, stopImmediatePropagation() {}, ...o}); };
const partie = (gm, dt, geste, rp) => {
  const o = {cs: 4, od: 7, bpm: 120, st: 4, keys: 4, rate: 1, toB: t => t * 2}, k = M.prep(gm, base.map(n => ({...n})), o), h = M.hooks(gm);
  R = {gm, mode: 'play', c: {len: 22}, info: {name: '', bpm: 120}, diff: 'normal', stars: 4, mania: k.mania, taiko: k.taiko, voie: k.voie, combo: 0, maxCombo: 0, score: 0, replay: rp ? {R: JSON.parse(JSON.stringify(rp)), fi: 0, ei: 0, speed: 1} : null};
  h.reset(); const G = M.G, L = geste ? geste(G) : []; let i = 0;
  for (clk = 0; clk < 22;) { const fin = clk + dt; while (i < L.length && L[i][0] <= fin) { clk = L[i][0]; ev(L[i][1], L[i][2]); i++; } clk = fin; h.draw(); }
  h.done(); return JSON.stringify([R.counts, R.score, R.maxCombo, R.combo]);
};
let bad = 0;
for (const gm of ['touches', 'tambour', ...VOIE_IDS]) {
  binds = {};
  const geste = G => { const out = [], tap = (t, code, end = t + .05) => out.push([t, 'keydown', {code}], [end, 'keyup', {code}]), km = G.voie ? G.sp.keys : null, de = a => Object.keys(km).find(k => km[k] === a);
    for (const n of G.notes) { const t = n.t + ga() * .035, end = Math.max(t + .04, (n.end ?? n.t) + ga() * .03);
      if (gm === 'touches') tap(t, G.keys[n.lane], end); else if (gm === 'tambour') tap(t, n.kat ? 'KeyD' : 'KeyF');
      else if (gm === 'neotha') { const c = n.gx != null ? [n.gx, n.gy] : [1, 1], Z = 900 * .62 / 3; out.push([Math.max(0, t - .1), 'mousemove', {clientX: 800 + (c[0] - 1) * Z, clientY: 450 + (c[1] - 1) * Z}]); }
      else { const code = de(n.lane) ?? Object.keys(km)[Math.floor(rnd() * Object.keys(km).length)]; tap(n.j ? t - .08 : t, code, end); if (rnd() < .1) out.push([t + .1, 'mousemove', {clientX: rnd() * 1600, clientY: rnd() * 900}]); if (G.sp.any) out.push([t + .15, 'mousedown', {button: 0}], [t + .18, 'mouseup', {button: 0}]); } }
    return out.sort((a, b) => a[0] - b[0]); };
  s = 77; const a = partie(gm, 1 / 144, geste), rp = garde; binds = {[gm]: {KeyP: 0}, touches4: ['KeyP', 'KeyO', 'KeyI', 'KeyU']};
  const b = partie(gm, 1 / 144, null, rp), c = partie(gm, 1 / 240, null, rp), ok = a === b, joue = rp.f.length + rp.e.length > 20;
  if (!ok || !joue) bad++; console.log((ok && joue ? 'ok   ' : 'ECHEC') + ' ' + gm + ' ' + a + (ok ? '' : '\n      relu  ' + b) + ' · 240 ips ' + (c === a ? 'pareil' : c) + ' · ' + rp.f.length + ' souris, ' + rp.e.length + ' frappes');
}
console.log(bad ? bad + ' échecs' : 'tout est bon'); process.exit(bad ? 1 : 0);
