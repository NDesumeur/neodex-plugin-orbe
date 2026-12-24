// Rythme (façon osu!mania) et Tambour (façon osu!taiko) : deux modes d'Orbe qui jouent les mêmes maps que le mode Orbe.
// Une map osu! de ce mode se joue telle quelle ; une map standard ou un morceau d'Orbe est converti, comme lazer le fait.
// Le reste (le morceau, l'horloge, la pause, la fin de partie, l'écran des résultats) est celui d'Orbe : E le donne.
import { pxTxt, pxHud, pxPause, pxPerdu } from './pixel-hud.js';
import { DON, KAT } from './sons-tambour.js';
import { MODE_MODS, MODE_MULT, MIRROR, maniaMods, taikoMods } from './mods-modes.js';
import { VOIES, VOIE_IDS, VOIE_JUDGES, VOIE_MODS, voieChart, voieStars, VOIE_ECH, voiePP, voieWin, voieSet, valsePath, ricochetPts, MODE_SETS, bindKeys, TAIKO_BASE } from './voies.js';
import { VART, vArt, pxApi, LH } from './voies-art.js';
import { makeGame, JK } from './jeux/noyau.js';
import { MODES } from './jeux/modes-liste.js';
import { artOf, artTable } from './jeux/art.js';
const tr = s => (typeof window !== 'undefined' && window.neoTr?.(s)) || s;  // les mots dessinés dans la toile, traduits comme le reste d'Orbe
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (d, a, m, b) => d > 5 ? m + (b - m) * (d - 5) / 5 : d < 5 ? m + (m - a) * (d - 5) / 5 : m;  // DifficultyRange d'osu!
const hash = (x) => { let h = Math.imul(Math.round(x * 1000) | 0, 2654435761) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };

// ---------- les jugements de chaque mode : clé dans rh.counts, nom affiché, couleur, valeur ----------
export const JUDGES = {
  orbe: [['PARFAIT', '300', '#66ccff'], ['BIEN', '100', '#b3d944'], ['OK', '50', '#ffcc22'], ['RATÉ', 'Raté', '#ed1121']],
  touches: [['MAX', 'Parfait', '#f3e9ff', 305], ['PARFAIT', 'Super', '#66ccff', 300], ['BIEN', 'Bien', '#b3d944', 200], ['OK', 'Ok', '#ffcc22', 100], ['BOF', 'Bof', '#ff9a3c', 50], ['RATÉ', 'Raté', '#ed1121', 0]],
  tambour: [['PARFAIT', 'Super', '#66ccff', 300], ['BIEN', 'Bien', '#b3d944', 150], ['RATÉ', 'Raté', '#ed1121', 0]],
  ...Object.fromEntries(VOIE_IDS.map(id => [id, VOIE_JUDGES])),
};
// les mods qui ont un sens dans chaque mode (les autres ne sont pas proposés)
export const MODS_OF = {
  touches: ['EZ', 'NF', 'HT', 'DC', 'HR', 'SD', 'PF', 'DT', 'NC', 'HD', 'FL', 'MR', 'RD', 'AT', 'CN', ...MODE_MODS.touches.map(m => m[0])],
  tambour: ['EZ', 'NF', 'HT', 'DC', 'HR', 'SD', 'PF', 'DT', 'NC', 'HD', 'FL', 'RD', 'AT', 'CN', 'RX', ...MODE_MODS.tambour.map(m => m[0])],
  ...Object.fromEntries(VOIE_IDS.map(id => [id, [...VOIE_MODS, ...(MIRROR.includes(id) ? ['MR'] : []), ...MODE_MODS[id].map(m => m[0])]])),
};
// les touches de chaque nombre de colonnes (codes physiques : les mêmes places sur un clavier AZERTY ou QWERTY), comme les réglages de base de lazer
export const MANIA_KEYS = {1: ['Space'], 2: ['KeyF', 'KeyJ'], 3: ['KeyF', 'Space', 'KeyJ'], 4: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], 5: ['KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK'],
  6: ['KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL'], 7: ['KeyS', 'KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK', 'KeyL'], 8: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
  9: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], 10: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyV', 'KeyN', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon']};

// ---------- les conversions ----------
// le nombre de colonnes d'une map standard convertie, comme ManiaBeatmapConverter de lazer
export function maniaKeys(notes, cs, od) {
  const n = Math.max(1, notes.length), long = notes.filter(x => x.kind === 'slide' || x.kind === 'spin').length / n, c = Math.round(cs), o = Math.round(od);
  return long < .2 ? 7 : long < .3 || c >= 5 ? (o > 5 ? 7 : 6) : long > .6 ? (o > 4 ? 5 : 4) : Math.max(4, Math.min(o + 1, 7));
}
// -> {K, notes: [{t, end, lane, hold, wh, fin, cl, ss, as, ci, x}]}
export function toMania(notes, o) {
  if (notes[0]?.kind === 'mania') { const K = cl(Math.round(o.cs), 1, 10); return {K, notes: notes.map(n => ({...n, lane: cl(n.lane, 0, K - 1), end: n.t + (n.len || 0), hold: (n.len || 0) > 0})).sort((a, b) => a.t - b.t || a.lane - b.lane)}; }
  const K = o.keys || maniaKeys(notes, o.cs, o.od), free = new Array(K).fill(-9), out = []; let prev = [], prevT = -9;
  const pickLane = (want, t, avoid) => {  // la colonne voulue, sinon la plus proche qui est libre (pas de note tenue dessus) et pas jouée juste avant
    for (let d = 0; d < K; d++) for (const s of [1, -1]) { const l = want + d * s; if (l < 0 || l >= K || free[l] > t - .02 || avoid.includes(l)) continue; return l; }
    for (let l = 0; l < K; l++) if (free[l] <= t - .02) return l; return -1;
  };
  for (const n of notes) {
    const t = n.t, len = n.kind === 'slide' || n.kind === 'spin' ? n.len : 0, quick = t - prevT < .135;  // une note serrée ne retombe pas sur la colonne d'avant (pas de « jack » imprévu)
    const want = n.kind === 'spin' ? Math.floor(hash(t) * K) : Math.floor(cl((n.x ?? 128) / 256, 0, .999) * K), avoid = quick ? prev : [];
    const lanes = [pickLane(want, t, avoid)]; if (lanes[0] < 0) continue;
    const chord = !len && ((n.hs & 4) || ((n.hs & 8) && K >= 6)) ? 1 : 0;  // un accord sur un son fort (finish, ou clap en 6 colonnes et plus)
    for (let k = 0; k < chord; k++) { const l = pickLane((lanes[0] + Math.ceil(K / 2)) % K, t, [...lanes, ...avoid]); if (l >= 0) lanes.push(l); }
    for (const l of lanes) { out.push({t, end: t + len, lane: l, hold: len > .03, wh: n.hs & 2, fin: n.hs & 4, cl: n.hs & 8, ss: n.ss, as: n.as, ci: n.ci, x: (l + .5) / K * 256}); free[l] = t + len; }
    prev = lanes; prevT = t;
  }
  return {K, notes: out.sort((a, b) => a.t - b.t || a.lane - b.lane)};
}
// -> [{t, kind: 'hit'|'roll'|'swell', kat, big, len, need, sv, bl}]
export function toTaiko(notes, o) {
  const native = o.native, beat = 60 / (o.bpm || 120), out = []; let prevKat = false, prevT = -9;
  const kind = (n) => {
    if (native || n.hs != null && notes.some(m => m.hs)) return {kat: !!(n.hs & 10), big: !!(n.hs & 4)};  // la map donne ses sons : clap ou whistle = rebord, finish = grosse note
    const b = o.toB ? o.toB(n.t) : n.t / beat, fr = b - Math.floor(b), on = fr < .12 || fr > .88, bi = Math.round(b);
    const kat = on ? bi % 2 === 1 : n.t - prevT < beat * .3 ? !prevKat : true;  // sur le temps : don, kat, don, kat ; entre les temps : kat, ou l'autre couleur dans un stream
    return {kat, big: on && bi % 8 === 0 && n.t - prevT >= beat * .9};
  };
  for (const n of notes) {
    const base = {t: n.t, sv: n.sv || 1, bl: n.bl || beat, kiai: !!n.kiai};
    if (n.kind === 'spin') out.push({...base, kind: 'swell', len: n.len, need: Math.max(1, Math.floor(n.len * range(o.od, 3, 5, 7.5) * 1.65))});
    else if (n.kind === 'slide' && (native || n.len >= beat * 2 - 1e-3)) out.push({...base, kind: 'roll', len: n.len, big: !!(n.hs & 4)});
    else if (n.kind === 'slide') {  // comme lazer : une glissière de moins de deux temps devient des frappes, une par temps
      const step = Math.min(beat, n.len / (n.reps || 1)), nb = Math.floor(n.len / step + .125); for (let r = 0; r <= nb; r++) { const k = kind({...n, t: n.t + r * step}); out.push({...base, t: n.t + r * step, kind: 'hit', ...k}); prevKat = k.kat; prevT = n.t + r * step; } continue; }
    else { const k = kind(n); out.push({...base, kind: 'hit', ...k}); prevKat = k.kat; }
    prevT = n.t;
  }
  return out.sort((a, b) => a.t - b.t);
}

// ---------- les étoiles et les pp (formules de lazer, simplifiées là où c'est dit) ----------
// shortcut: l'ancienne difficulté de lazer pour mania (Strain : effort par colonne + effort de tout le clavier, pics de 400 ms), sans le calcul des notes tenues de 2022 ; à reprendre si les étoiles s'écartent trop de celles du site
export function maniaStars(M, rate = 1) {
  const ind = new Array(M.K).fill(0), ends = new Array(M.K).fill(0); let ov = 1, last = null, peaks = [], peak = 0, secEnd = .4, cur = 0;
  for (const n of M.notes) {
    const t = n.t / rate, e = n.end / rate;
    if (last != null) {
      const dt = Math.max(0, t - last); while (t > secEnd) { peaks.push(peak); peak = cur * Math.pow(.125, (secEnd - last) / 1); secEnd += .4; }
      let hf = 1, ha = 0; for (let l = 0; l < M.K; l++) { if (ends[l] > t && ends[l] < e) ha = 1; if (ends[l] > e) hf = 1.25; }
      for (let l = 0; l < M.K; l++) ind[l] *= Math.pow(.125, dt);
      ind[n.lane] += 2 * hf; ov = ov * Math.pow(.3, dt) + (1 + ha) * hf;
    }
    if (last == null) secEnd = (Math.floor(t / .4) + 1) * .4;  // les sections de 400 ms partent de la première note
    ends[n.lane] = e; last = t; cur = ind[n.lane] + ov; peak = Math.max(peak, cur);
  }
  peaks.push(peak); peaks.sort((a, b) => b - a); let s = 0, w = 1; for (const p of peaks) { s += p * w; w *= .9; }
  return s * .018;
}
// shortcut: Tambour : l'effort (stamina), les changements de couleur et de rythme, pics de 400 ms ; pas les trois calculs séparés de lazer, étalonné à la main sur des streams
export function taikoStars(T, rate = 1) {
  const H = T.filter(n => n.kind === 'hit'); let s = 0, last = null, lastKat = null, run = 0, lastDt = 0, peaks = [], peak = 0, secEnd = .4;
  for (const n of H) {
    const t = n.t / rate;
    if (last != null) {
      const dt = Math.max(.01, t - last); while (t > secEnd) { peaks.push(peak); peak = s * Math.pow(.4, secEnd - last); secEnd += .4; }
      const col = n.kat !== lastKat ? (run >= 2 ? .75 : .35) : 0, rhy = lastDt && Math.abs(Math.log(dt / lastDt)) > .25 ? .4 : 0;
      run = n.kat === lastKat ? run + 1 : 0; s = s * Math.pow(.4, dt) + (1 + col + rhy) * Math.min(1.6, .09 / dt + .35); lastDt = dt;
    }
    if (last == null) secEnd = (Math.floor(t / .4) + 1) * .4;
    last = t; lastKat = n.kat; peak = Math.max(peak, s);
  }
  peaks.push(peak); peaks.sort((a, b) => b - a); let v = 0, w = 1; for (const p of peaks) { v += p * w; w *= .9; }
  return v * .0215;
}
export function maniaPP(sr, c, n, mods) {
  const tot = Math.max(1, n), acc = (320 * (c.MAX || 0) + 300 * (c.PARFAIT || 0) + 200 * (c.BIEN || 0) + 100 * (c.OK || 0) + 50 * (c.BOF || 0)) / (320 * tot);
  let pp = 8 * Math.pow(Math.max(sr - .15, .05), 2.2) * Math.max(0, 5 * acc - 4) * (1 + .1 * Math.min(1, tot / 1500));
  if (mods.includes('NF')) pp *= .75; if (mods.includes('EZ')) pp *= .5; return pp;
}
export function taikoPP(sr, c, n, mods, great) {
  const tot = Math.max(1, n), miss = c['RATÉ'] || 0, acc = ((c.PARFAIT || 0) + .5 * (c.BIEN || 0)) / tot, len = 1 + .1 * Math.min(1, tot / 1500);
  let d = Math.pow(5 * Math.max(1, sr / .115) - 4, 2.25) / 1150 * len * Math.pow(.986, miss) * acc * acc;
  if (mods.includes('HD')) d *= 1.025; if (mods.includes('FL')) d *= 1.05 * len;
  const a = Math.pow(60 / Math.max(5, great), 1.1) * Math.pow(acc, 8) * Math.pow(sr, .4) * 27 * Math.min(1.15, Math.pow(tot / 1500, .3));
  let pp = Math.pow(Math.pow(d, 1.1) + Math.pow(a, 1.1), 1 / 1.1) * 1.13; if (mods.includes('NF')) pp *= .9; if (mods.includes('EZ')) pp *= .975; return pp;
}

// ---------- le jeu ----------
// le socle des modes dessine dans une toile : ses rectangles, ses images et ses lumières (la partie jouée dans Orbe, et l'aperçu de la fiche)
const cssC = new Map(); const glowC = new Map();
const glowOf = (c) => { let v = glowC.get(c); if (!v) { v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32), h = css(c); gr.addColorStop(0, h + 'ff'); gr.addColorStop(.25, h + '99'); gr.addColorStop(1, h + '00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowC.set(c, v); } return v; };
const css = (c) => { let v = cssC.get(c); if (!v) { v = '#' + (c | 0).toString(16).padStart(6, '0'); cssC.set(c, v); } return v; };
export function toileSink(g, L, w, h) {
return {
    rect(x, y, ww, hh, c, a) { g.globalAlpha = a; g.fillStyle = css(c); g.fillRect(x, y, ww, hh); },
    img(id, f, cx, cy, ww, hh, rot, a, add, tint) {
      g.globalAlpha = a; if (add) g.globalCompositeOperation = 'lighter';
      if (id === -2) { const gl = glowOf(tint); g.drawImage(gl, cx - ww / 2, cy - hh / 2, ww, hh); }  // une lumière douce
      else if (id < 0) { g.fillStyle = css(tint); if (rot) { g.translate(cx, cy); g.rotate(rot); g.fillRect(-ww / 2, -hh / 2, ww, hh); g.setTransform(1, 0, 0, 1, 0, 0); } else g.fillRect(cx - ww / 2, cy - hh / 2, ww, hh); }
      else { const im = L[id]?.[f]; if (im) { g.imageSmoothingEnabled = !!im.smooth; if (rot || ww < 0 || hh < 0) { g.translate(cx, cy); if (rot) g.rotate(rot); g.scale(ww < 0 ? -1 : 1, hh < 0 ? -1 : 1); g.drawImage(im, -Math.abs(ww) / 2, -Math.abs(hh) / 2, Math.abs(ww), Math.abs(hh)); g.setTransform(1, 0, 0, 1, 0, 0); } else g.drawImage(im, cx - ww / 2, cy - hh / 2, ww, hh); } }
      if (add) g.globalCompositeOperation = 'source-over';
    },
    // les effets du moteur : ici (sans carte graphique), seulement l'éclair
    fx(kind, a, b) { if (kind === 2) { g.globalAlpha = b; g.fillStyle = css(a); g.fillRect(0, 0, w, h); } },
  };
}

export function makeModes(E) {
  const msets = gm => Object.fromEntries(MODE_SETS[gm].sets.map(x => [x[0], voieSet(gm, x[0], E.val)]));  // les réglages de Rythme ou de Tambour
  let G = null;  // la partie en cours : {gm, ...}
  const rh = () => E.rh();
  const mod = (m) => E.mods().has(m) || (m === 'AT' && E.mods().has('CN')) || (m === 'DT' && E.mods().has('NC')) || (m === 'HT' && E.mods().has('DC'));
  const odOf = (od) => mod('HR') ? Math.min(10, od * 1.4) : mod('EZ') ? od / 2 : od;
  // la toile du mode : nette, à la taille de l'écran, posée sur celle d'Orbe pendant la partie
  let C = null, K = null;
  const canvas = () => {
    const box = E.box(); if (!C) { C = document.createElement('canvas'); C.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3'; box.append(C); if (getComputedStyle(box).position === 'static') box.style.position = 'relative'; }
    const d = devicePixelRatio || 1, w = Math.max(320, Math.round(box.clientWidth * d)), h = Math.max(240, Math.round(box.clientHeight * d));
    if (C.width !== w || C.height !== h) { C.width = w; C.height = h; } C.hidden = false; K = C.getContext('2d', {alpha: false}); return K;
  };
  const hide = () => { if (C) C.hidden = true; };

  // ---------- les sons des tambours : deux vrais tambours enregistrés (le centre, le rebord) ----------
  let drums = null;
  const drumSounds = () => {
    const ctx = E.ctx(); if (!ctx || drums) return drums;
    const mk = t => { const p = Int16Array.from({length: t.length / 2}, (_, i) => t.charCodeAt(i * 2) | t.charCodeAt(i * 2 + 1) << 8), b = ctx.createBuffer(1, p.length, 44100); b.getChannelData(0).set(Float32Array.from(p, v => v / 32768)); return b; };
    drums = {don: mk(atob(DON)), kat: mk(atob(KAT))};
    return drums;
  };

  // ---------- commun ----------
  const W3 = () => G.gm === 'touches' ? [G.win[1], G.win[3], G.win[4]] : [G.win[0], G.win[1], G.win[2]];
  function judge(key, offMs, t, x) {  // un jugement : compte, combo, score, vie, et les mods qui font perdre
    const R = rh(), J = JUDGES[G.gm], j = J.find(q => q[0] === key), max = J[0][3], miss = key === 'RATÉ';
    R.counts[key] = (R.counts[key] || 0) + 1; G.judged++; (R.hl ??= []).push(x | 0);  // la voie de chaque jugement, dans l'ordre de R.hist (écran des résultats)
    if (miss) { if (R.combo >= 20) E.comboBreak(); R.combo = 0; (R.he ??= []).push([t, null]); (R.hist ??= []).push([t, 0, 0]); }
    else { R.combo++; R.maxCombo = Math.max(R.maxCombo, R.combo); G.base += j[3]; G.comboSum += j[3] / max * Math.sqrt(R.combo); if (offMs != null) { R.he.push([t, Math.round(offMs * 10) / 10]); R.dts.push(offMs / 1000); R.errs.push([performance.now(), offMs / 1000, 0]); } (R.hist ??= []).push([t, key === J[0][0] ? 3 : key === 'RATÉ' ? 0 : 2]); }
    R.score += Math.round(j[3] + j[3] * Math.max(0, R.combo - 1) / 25 * E.modMult());  // le score classique (le combo d'avant fait monter chaque note)
    G.pops = [{key, t0: performance.now(), x}];
    const hpK = G.gm === 'tambour' ? G.hpGain : 1;
    if (G.gm === 'tambour') R.hp = cl(R.hp + (miss ? -G.hpMiss : key === 'BIEN' ? hpK * .5 : hpK), 0, 1);
    else R.hp = cl(R.hp + ({MAX: .012, PARFAIT: .01, BIEN: .004, OK: -.012, BOF: -.035, 'RATÉ': -.075}[key] || 0) * (key === 'MAX' || key === 'PARFAIT' || key === 'BIEN' ? 1 : .55 + G.hpD / 10 * .9), 0, 1);
    if (R.mode !== 'play') return;
    if ((mod('SD') && miss) || (mod('PF') && key !== J[0][0])) E.fail();
    else if ((G.gm === 'touches' || G.voie) && R.hp <= 0 && !mod('NF') && !mod('AT')) E.fail();
  }
  const acc = () => { const R = rh(), J = JUDGES[G.gm], n = J.reduce((s, j) => s + (R.counts[j[0]] || 0), 0); if (!n) return 1;
    return G.gm === 'tambour' || G.voie ? ((R.counts.PARFAIT || 0) + .5 * (R.counts.BIEN || 0)) / n : J.reduce((s, j) => s + (R.counts[j[0]] || 0) * j[3], 0) / (305 * n); };
  const std = () => {  // le score standardisé de lazer pour ce mode (la part du combo et celle de la précision ne pèsent pas pareil)
    if (!G) return 0; const N = Math.max(1, G.total), m = G.maxCombo || (G.maxCombo = Array.from({length: N}, (_, k) => Math.sqrt(k + 1)).reduce((a, b) => a + b, 0)), a = acc(), cp = Math.min(1, G.comboSum / m), jp = G.judged / N;
    const v = G.gm === 'touches' ? 150000 * cp + 850000 * Math.pow(a, 2 + 2 * a) * jp : 250000 * cp + 750000 * Math.pow(a, 3.6) * jp;
    return Math.round((v + G.bonus) * E.modMult());
  };

  // les images en pixels de Rain et de Thunder (src/jeux/a-touches.js, a-tambour.js) ; le moteur natif fait les mêmes dessins (orbe-moteur, game/modes.rs)
  const pix = (g, im, x, y, w, h = w * im.height / im.width, a = 1, add) => { g.imageSmoothingEnabled = false; const a0 = g.globalAlpha; g.globalAlpha = a0 * a; if (add) g.globalCompositeOperation = 'lighter'; g.drawImage(im, x - w / 2, y - h / 2, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a0; };
  // un cadre de la taille voulue : ses coins (c pixels) gardent leur forme, le reste s'étire ; z : la taille d'un pixel
  const neuf = (g, im, x, y, w, h, c, z) => { const W = im.width, H = im.height, k = Math.min(c * z, w / 2, h / 2), X = [0, k, w - k, w], Y = [0, k, h - k, h], U = [0, c, W - c, W], V = [0, c, H - c, H]; g.imageSmoothingEnabled = false;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (X[i + 1] > X[i] && Y[j + 1] > Y[j]) g.drawImage(im, U[i], V[j], U[i + 1] - U[i], V[j + 1] - V[j], x + X[i], y + Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]); };
  const lueur = (g, x, y, r, c, a) => { g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.drawImage(glowOf(c), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };

  // ---------- Rythme (mania) ----------
  function maniaStart(R) {
    const o = R.info?.osu || E.stats(R.diff, R.c.len), od = odOf(o.od ?? 8), M = R.mania;
    const lanes = mod('MR') ? M.notes.map(n => M.K - 1 - n.lane) : mod('RD') ? (() => { const p = [...Array(M.K).keys()].sort((a, b) => hash(a + M.notes.length) - hash(b + M.notes.length)); return M.notes.map(n => p[n.lane]); })() : M.notes.map(n => n.lane);
    const notes = M.notes.map((n, i) => ({...n, lane: lanes[i], h: 0, tl: 0, hold0: false}));  // h : tête jugée, tl : bout jugé
    const win = [range(od, 22.4, 19.4, 13.9), 64 - 3 * od, 97 - 3 * od, 127 - 3 * od, 151 - 3 * od, 188 - 3 * od].map(v => (Math.floor(v) + .5) / 1000);  // MAX, 300, 200, 100, 50, raté (secondes du morceau)
    G = {gm: 'touches', K: M.K, notes, win, keys: R.replay?.R.tch || (E.binds?.()['touches' + M.K]?.length === M.K ? E.binds()['touches' + M.K] : MANIA_KEYS[M.K] || MANIA_KEYS[4]).map((c, i) => c || (MANIA_KEYS[M.K] || MANIA_KEYS[4])[i]), down: new Array(M.K).fill(false), downAt: new Array(M.K).fill(-9), hitAt: new Array(M.K).fill(-9), hold: new Array(M.K).fill(null), next: new Array(M.K).fill(0),
      total: notes.length + notes.filter(n => n.hold).length, i0: 0, judged: 0, base: 0, comboSum: 0, bonus: 0, pops: [], hpD: o.hp ?? 5, speed: +E.val('obManiaSpeed') || 20, hpT: -9, ms: msets('touches')};
    Object.assign(R, {hp: 1, counts: {MAX: 0, PARFAIT: 0, BIEN: 0, OK: 0, BOF: 0, 'RATÉ': 0}, he: [], hl: [], hist: [], dts: [], errs: [], hpHist: [], fc: G.total, kc: {K1: 0, K2: 0, M1: 0, M2: 0}});
  }
  const maniaJ = (off, tail) => { const a = Math.abs(off) / (tail ? 1.5 : 1), w = G.win; return a <= w[0] ? 'MAX' : a <= w[1] ? 'PARFAIT' : a <= w[2] ? 'BIEN' : a <= w[3] ? 'OK' : a <= w[4] ? 'BOF' : 'RATÉ'; };
  function maniaPress(l, now) {
    G.down[l] = true; G.downAt[l] = performance.now(); rh().kc[['K1', 'K2', 'M1', 'M2'][l % 4]]++;
    const L = G.notes; let i = G.next[l]; while (i < L.length && (L[i].lane !== l || L[i].h)) i++; G.next[l] = i;
    const n = L[i]; if (!n || n.t - now > G.win[5]) { E.hs({x: (l + .5) / G.K * 256}); return; }  // rien à jouer : juste le son de la touche
    const off = now - n.t, k = maniaJ(off); n.h = 1; E.hs(n); judge(k, off * 1000, n.t, l); if (k !== 'RATÉ') G.hitAt[l] = performance.now();
    if (n.hold) { if (k === 'RATÉ') { n.tl = 1; judge('RATÉ', null, n.end, l); } else { G.hold[l] = n; n.hold0 = true; } }
  }
  function maniaRelease(l, now) {
    G.down[l] = false; const n = G.hold[l]; if (!n) return; G.hold[l] = null; n.hold0 = false; if (n.tl) return;
    const off = now - n.end; n.tl = 1; n.broke = off < -G.win[4] * 1.5; judge(n.broke ? 'RATÉ' : maniaJ(off, true), n.broke ? null : off * 1000, n.end, l);  // lâchée trop tôt : le bout est raté
  }
  function maniaLogic(now) {
    const L = G.notes, auto = mod('AT');
    while (G.i0 < L.length && L[G.i0].h && (!L[G.i0].hold || L[G.i0].tl)) G.i0++;
    for (let i = G.i0; i < L.length; i++) { const n = L[i];
      if (n.t - now > .1) break; if (n.h && (!n.hold || n.tl)) continue;
      if (auto && !n.h && now >= n.t) { G.down[n.lane] = true; G.downAt[n.lane] = G.hitAt[n.lane] = performance.now(); n.h = 1; E.hs(n); judge('MAX', 0, n.t, n.lane); if (n.hold) { G.hold[n.lane] = n; n.hold0 = true; } else setTimeout(() => { if (G?.down) G.down[n.lane] = false; }, 60); continue; }
      if (!n.h && now - n.t > G.win[5]) { n.h = 1; judge('RATÉ', null, n.t, n.lane); if (n.hold) { n.tl = 1; judge('RATÉ', null, n.end, n.lane); } continue; }
      if (n.hold && n.h && !n.tl && n.hold0 && now >= n.end) { n.tl = 1; n.hold0 = false; if (G.hold[n.lane] === n) G.hold[n.lane] = null; if (auto) G.down[n.lane] = false; judge('MAX', 0, n.end, n.lane); }  // tenue jusqu'au bout : parfait
    }
  }
  // le dessin : la rue sous la pluie, la scène au milieu, les notes qui tombent vers la ligne de frappe
  const MCOL = ['#ff4ab8', '#30d8ff', '#a88aff'];  // les colonnes : rose sur les bords, cyan, lilas pour la colonne du centre (nombre impair)
  const mcol = (l, K) => K % 2 && l === (K - 1) / 2 ? 2 : Math.min(l, K - 1 - l) % 2, maniaColor = (l, K) => MCOL[mcol(l, K)];
  const NEONS = [[268, 138, 44, '#ffb040', 1.3], [30, 128, 22, '#ff5a4a', .7], [70, 80, 26, '#ff8a3a', .9], [290, 70, 26, '#ff9a3a', 1.1], [328, 60, 22, '#ffb040', .6]];
  // la pluie : une tuile de 152 x 136 répétée sur tout l'écran
  const averse = (g, P, w, h, zp, s, a) => { const p = P[Math.floor(s * 16) % P.length]; for (let y = 68 * zp; y < h + 68 * zp; y += 136 * zp) for (let x = 76 * zp; x < w + 76 * zp; x += 152 * zp) pix(g, p, x, y, 152 * zp, undefined, a); };
  function maniaDraw(g, w, h, now) {
    const S = G.ms, A = artOf('touches'), K = G.K, cw = Math.min(h * .085, w * .7 / K) * S.cw / 100, sw = cw * K, x0 = (w - sw) / 2, hitY = h * S.hit / 100, range = 11.485 / Math.max(1, G.speed) * (rh().rate || 1), u = h / 900, z = Math.max(1, Math.round(h / 400)), pn = performance.now(), s = pn / 1000;
    if (S.decor) { const k = Math.max(w / 352, h / 192), X = (x) => w / 2 + (x - 176) * k, Y = (y) => h / 2 + (y - 96) * k, e = s % 16 / 7; pix(g, A.decor[0], w / 2, h / 2, 352 * k);
      if (e < 1) pix(g, A.voiture[0], X(-60 + 480 * e), Y(34 + 3 * Math.sin(s * 2)), 54 * k);  // une voiture volante, derrière les immeubles
      pix(g, A.avant[0], w / 2, h / 2, 352 * k);
      for (const [x, y, r, c, f] of NEONS) lueur(g, X(x), Y(y), r * k, c, (Math.sin(s * f) > -.97 ? .3 : .08) + .03 * Math.sin(s * f * 3));  // les enseignes, qui clignotent parfois
      averse(g, A.pluie, w, h, z + 1, s, .8); }
    g.save(); if (S.up) { g.translate(0, h); g.scale(1, -1); }  // les notes qui montent : la scène retournée (les chiffres restent à l'endroit, dessinés après)
    g.fillStyle = 'rgba(6,8,18,' + S.bg / 100 + ')'; g.fillRect(x0, 0, sw, h);
    for (let l = 0; l < K; l++) {
      if (S.tint) { const gr = g.createLinearGradient(0, 0, 0, hitY); gr.addColorStop(0, maniaColor(l, K) + '00'); gr.addColorStop(1, maniaColor(l, K) + '16'); g.fillStyle = gr; g.fillRect(x0 + l * cw, 0, cw, hitY); }
      const a = !S.glow ? 0 : G.down[l] ? 1 : cl(1 - (pn - G.downAt[l]) / 180, 0, 1); if (a <= 0) continue;  // la lumière d'une colonne tenue, qui monte de la ligne et s'efface
      const gr = g.createLinearGradient(0, hitY, 0, hitY - h * .5); gr.addColorStop(0, maniaColor(l, K) + '66'); gr.addColorStop(.4, maniaColor(l, K) + '22'); gr.addColorStop(1, maniaColor(l, K) + '00'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x0 + l * cw, hitY - h * .5, cw, h * .5); g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(200,220,255,.07)'; for (let l = 1; l < K; l++) g.fillRect(x0 + l * cw - 1, 0, 2, hitY);
    const yOf = (t) => hitY - nh / 2 - (t - now) / range * hitY, nw = cw - 2 * z, nh = Math.max(16 * z, cw * .4), hd = mod('HD'), fl = mod('FL');
    for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i];
      if (n.t - now > range) break; if (n.tl && n.hold || (!n.hold && n.h)) continue; if (n.hold && n.end < now - .2 && n.tl) continue;
      const im = A.note[mcol(n.lane, K)], x = x0 + n.lane * cw + z, yh = n.hold0 ? hitY : yOf(n.t), yt = n.hold ? yOf(n.end) : yh;
      const fade = (hd ? cl((yh / hitY - .45) / -.2 + 1, 0, 1) : mod('FI') ? cl((yh / hitY - .45) / .12, 0, 1) : 1) * (n.broke ? .35 : 1); if (fade <= 0) continue;
      if (n.hold) { g.globalAlpha = fade * (n.hold0 ? .85 : .5); if (yh - yt > 1) neuf(g, im, x + nw * .12, yt - nh / 2, nw * .76, yh - yt + nh / 2, 7, z); }  // le corps d'une note tenue : la même plaque étirée, plus vive quand elle est tenue
      if (!n.hold0) { g.globalAlpha = fade; neuf(g, im, x, yh - nh / 2, nw, nh, 6, z); }
      g.globalAlpha = 1;
    }
    if (fl) { const band = h * .28 * (rh().combo >= 200 ? .8 : rh().combo >= 100 ? .9 : 1); g.fillStyle = '#000'; g.fillRect(x0, 0, sw, hitY - band); const gr = g.createLinearGradient(0, hitY - band, 0, hitY - band * .55); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x0, hitY - band, sw, band * .45); }
    // la ligne de frappe, puis les touches : des plaques sombres qui s'allument et s'enfoncent
    g.fillStyle = 'rgba(4,5,12,.96)'; g.fillRect(x0, hitY + 2 * u, sw, h - hitY);
    for (let l = 0; l < K; l++) { const on = G.down[l], ky = hitY + 4 * z + (on ? z : 0); g.fillStyle = maniaColor(l, K); g.fillRect(x0 + l * cw + z, hitY - z, cw - 2 * z, 2 * z); for (const im of on ? [A.touche, A.note] : [A.touche]) { g.globalAlpha = im === A.note ? .6 : 1; neuf(g, im[mcol(l, K)], x0 + l * cw + z, ky, nw, Math.max(13 * z, h - ky - 6 * z), 6, z); } g.globalAlpha = 1; }
    neuf(g, A.cadre[0], x0 - 5 * z, -4 * z, sw + 10 * z, h + 4 * z, 16, z);
    for (let l = 0; l < K; l++) {  // une note frappée : une goutte qui tombe dans l'eau (les ronds se répètent tant qu'une note est tenue)
      const held = G.hold[l], N = A.onde.length / 3, k = held ? s * 2.4 % 1 : (pn - G.hitAt[l]) / 420; if (k >= 1 || k < 0) continue;
      const cx = x0 + (l + .5) * cw, q = held ? .7 : 1 - k; pix(g, A.onde[mcol(l, K) * N + Math.floor(k * N)], cx, hitY, 48 * (z + 1), undefined, held ? .9 : 1);
      lueur(g, cx, hitY, cw * .9, maniaColor(l, K), .7 * q); if (!held) pix(g, A.hit_sparks[Math.min(A.hit_sparks.length - 1, Math.floor(k * 1.3 * A.hit_sparks.length))], cx, hitY - 8 * z, 48 * z, undefined, k < .77 ? .9 : 0, true);
    }
    g.restore();
    // le combo et le dernier jugement, au milieu de la scène
    const R = rh(), cy = S.up ? h - h * .33 : h * .33; if (R.combo >= 2) pxTxt(g, String(R.combo), w / 2, cy, 40 * u, '#ffffff', 'center');
    popDraw(g, w / 2, S.up ? h * .55 : h * .45, u);
  }

  // ---------- Tambour (taiko) ----------
  function taikoStart(R) {
    const o = R.info?.osu || E.stats(R.diff, R.c.len), od = odOf(o.od ?? 5);
    let notes = R.taiko.map(n => ({...n, j: 0, ticks: 0, hits: 0, last: -1}));
    if (mod('RD')) notes = notes.map(n => n.kind === 'hit' ? {...n, kat: hash(n.t * 7) < .5} : n);
    const win = [range(od, 50, 35, 20), range(od, 120, 80, 50), range(od, 135, 95, 70)].map(v => (Math.floor(v) - .5) / 1000);
    const total = notes.filter(n => n.kind === 'hit').length, hpD = o.hp ?? 5;
    G = {gm: 'tambour', notes, win, total, i0: 0, judged: 0, base: 0, comboSum: 0, bonus: 0, pops: [], next: 0, flash: [0, 0, 0, 0], hand: 0, strong: null, hpGain: 1 / (Math.max(1, total) * range(hpD, .5, .75, .98)), hpMiss: 0, explo: [], ms: msets('tambour')};
    G.hpMiss = G.hpGain * range(hpD, 1.2, 2.2, 3.4);
    Object.assign(R, {hp: 0, counts: {PARFAIT: 0, BIEN: 0, 'RATÉ': 0}, he: [], hl: [], hist: [], dts: [], errs: [], hpHist: [], fc: total, kc: {K1: 0, K2: 0, M1: 0, M2: 0}});
  }
  function taikoPress(rim, hand, now) {
    const d = drumSounds(); if (d) E.buf(rim ? d.kat : d.don, .55, hand ? .25 : -.25);
    G.flash[rim * 2 + hand] = performance.now(); rh().kc[['K1', 'K2', 'M1', 'M2'][rim * 2 + hand]]++;
    const L = G.notes;
    for (let i = G.i0; i < L.length; i++) { const n = L[i];  // un roulement ou un tourbillon en cours prend la frappe
      if (n.t > now) break;
      if (n.kind === 'roll' && now <= n.t + n.len) { const max = Math.ceil(n.len / (n.bl / 4)) + 1; if (n.ticks < max) { n.ticks++; G.bonus += 10; rh().score += 300; } return; }
      if (n.kind === 'swell' && now <= n.t + n.len && n.hits < n.need) { if (n.last !== rim) { n.hits++; n.last = rim; G.bonus += n.hits >= n.need ? 50 : 0; rh().score += n.hits >= n.need ? 1000 : 300; } return; }
    }
    if (G.strong && performance.now() - G.strong.at < 30 && G.strong.rim === rim && G.strong.hand !== hand) { G.bonus += 30; rh().score += 300; G.strong = null; return; }  // l'autre main sur une grosse note : le bonus
    let i = G.next; while (i < L.length && (L[i].kind !== 'hit' || L[i].j)) i++;
    const n = L[i]; if (!n || n.t - now > G.win[2]) return;
    const off = now - n.t, a = Math.abs(off), ok = mod('RX') || n.kat === !!rim;
    n.j = 1; const k = !ok ? 'RATÉ' : a <= G.win[0] ? 'PARFAIT' : a <= G.win[1] ? 'BIEN' : 'RATÉ';
    judge(k, k === 'RATÉ' ? null : off * 1000, n.t); if (k !== 'RATÉ') { G.explo.push({t0: performance.now(), k, big: n.big, kat: n.kat}); if (n.big) G.strong = {at: performance.now(), rim, hand}; }
  }
  function taikoLogic(now) {
    const L = G.notes, auto = mod('AT'), done = n => n.kind === 'hit' ? n.j : n.t + n.len < now - .5;
    while (G.next < L.length && (L[G.next].kind !== 'hit' || L[G.next].j)) G.next++;
    while (G.i0 < L.length && done(L[G.i0])) G.i0++; G.kiai = !!L[Math.max(0, G.next - 1)]?.kiai;
    for (let i = G.i0; i < L.length; i++) { const n = L[i];
      if (n.t > now + .05) break;
      if (n.kind === 'hit' && !n.j) {
        if (auto && now >= n.t) { G.hand ^= 1; taikoPress(n.kat ? 1 : 0, G.hand, n.t); continue; }
        if (now - n.t > G.win[2]) { n.j = 1; judge('RATÉ', null, n.t); }
      } else if (auto && n.kind === 'roll' && now >= n.t && now <= n.t + n.len && now - (n.autoAt || -9) >= n.bl / 4) { n.autoAt = now; G.hand ^= 1; taikoPress(0, G.hand, now); }
      else if (auto && n.kind === 'swell' && now >= n.t && now <= n.t + n.len && n.hits < n.need && now - (n.autoAt || -9) >= Math.min(.06, n.len / (n.need + 1))) { n.autoAt = now; G.hand ^= 1; taikoPress(n.last === 0 ? 1 : 0, G.hand, now); }
    }
  }
  // la montagne sous l'orage ; des sphères animées : 0 centre (le feu), 1 rebord (l'eau), 2 roulement (la lumière), 3 tourbillon (le son)
  const NUAGES = [[5, .1, 1.1], [8, .2, .8], [6, .04, 1.4], [11, .3, .6], [7, .15, 1]];  // vitesse, hauteur, taille
  function taikoDraw(g, w, h, now) {
    const S = G.ms, A = artOf('tambour'), u = h / 900, z = Math.max(1, Math.round(h / 400)), bh = h * .2 * S.size / 100, cy = Math.max(bh / 2 + 40 * u, h * S.pos / 100), top = cy - bh / 2, padW = bh * 1.25, tx = padW + bh * .62, r = bh * .26, R = rh(), pn = performance.now(), s = pn / 1000;
    G.explo = G.explo.filter(e => pn - e.t0 < 420);
    if (S.decor) { const k = Math.max(w / 576, h / 324), y = h - 162 * k, W = 576 * k, zp = z + 1; pix(g, A.mont[0], w / 2, y, W);
      const foudre = (f, q, a) => { if (f > 7) return; const x = w * (.3 + .62 * q); pix(g, A.eclair[f], x, h * .5 - 20 * k, 44 * k * 1.3, undefined, a); lueur(g, x, h * .42, h * .5, '#a090ff', .5 * a * (1 - f / 8)); g.fillStyle = 'rgba(190,190,255,' + .12 * a * (1 - f / 8) + ')'; g.fillRect(0, 0, w, h); }, e = s % 7;
      foudre(Math.floor(e * 12), hash(Math.floor(s / 7)), 1); for (const q of G.explo) if (q.big) foudre(Math.floor((pn - q.t0) / 420 * 8), hash(q.t0), 1);  // la foudre : de temps en temps, et à chaque grosse note
      for (const [v, yn, q] of NUAGES) { const L = 128 * k * q * 2, T = w + L * 2, x = (v * s * k + yn * 7919) % T - L; pix(g, A.nuages[0], x, h * yn, L, undefined, .9); }
      averse(g, A.pluie, w, h, zp, s, .6); }
    // la piste : une bande sombre dans un cadre doré, lueur pendant les passages forts (kiai)
    g.fillStyle = 'rgba(14,10,28,.88)'; g.fillRect(padW - 10 * z, top - 5 * z, w - padW + 10 * z, bh + 11 * z); g.fillStyle = 'rgba(70,60,120,.22)'; g.fillRect(0, top + bh * .25, w, bh * .5);
    if (G.kiai && S.kiai) { const gr = g.createLinearGradient(0, top, 0, top + bh), a = .16 + .1 * Math.max(0, 1 - ((now / (G.notes[0]?.bl || .5)) % 1 + 1) % 1); gr.addColorStop(0, 'rgba(240,181,74,' + a + ')'); gr.addColorStop(.5, 'rgba(240,181,74,0)'); gr.addColorStop(1, 'rgba(240,181,74,' + a + ')'); g.fillStyle = gr; g.fillRect(0, top, w, bh); }
    // les barres de mesure
    const vel = (n) => (w - tx) / (4 * n.bl / Math.max(.1, n.sv)), xOf = (n, t) => tx + (t - now) * vel(n);
    if (E.bars && S.bars) { g.fillStyle = 'rgba(255,220,160,.2)'; for (const b of E.bars(now - 1, now + 6)) { const x = tx + (b - now) * (w - tx) / (4 * (G.notes[0]?.bl || .5)); if (x > tx - r && x < w) g.fillRect(x, top, z, bh); } }
    neuf(g, A.cadre[0], padW - 12 * z, top - 9 * z, w - padW + 40 * z, bh + 18 * z, 16, z);
    // la cible : où frapper ; une frappe réussie y fait un éclat électrique
    const im = Math.floor(s * 12) % 12, note = (x, i, m, a = 1, y = cy) => pix(g, A.note[i * 12 + im], x, y, r * 3.6 * m, undefined, a);
    pix(g, A.tambour[im], tx, cy, r * 2.7, undefined, .45); g.strokeStyle = 'rgba(255,240,210,.6)'; g.lineWidth = z; g.beginPath(); g.arc(tx, cy, r * 1.3, 0, 7); g.stroke();
    for (const e of G.explo) { const k = (pn - e.t0) / 420, m = e.big ? 1.6 : 1, f = L => L[Math.min(L.length - 1, Math.floor(k * L.length))]; lueur(g, tx, cy, r * 2.4 * m, e.kat ? '#4aa8ff' : '#ff7a4a', .8 * (1 - k)); pix(g, f(A.lightning_burst), tx, cy, 48 * (z + 1) * m, undefined, e.k === 'PARFAIT' ? 1 : .55); pix(g, f(A.hit_sparks), tx, cy, 48 * (z + 1) * m, undefined, .9, true); }
    // les notes, de la plus lointaine à la plus proche
    const hd = mod('HD'), vis = [];
    for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i], x = xOf(n, n.t); if (x - r * 2 > w) break; if (n.kind === 'hit' && n.j) continue; const xe = n.len ? xOf(n, n.t + n.len) : x; if (xe < -r * 2) continue; vis.push([n, x, xe]); }
    for (let i = vis.length - 1; i >= 0; i--) {
      const [n, x, xe] = vis[i], big = n.big ? 1.5 : 1, a = hd ? cl((x - tx) / (w * .35), 0, 1) : 1; if (!a) continue;
      if (n.kind === 'roll') { const x1 = Math.max(x, tx), q = r * .82 * big; g.globalAlpha = a; if (xe > x1) neuf(g, A.rouleau[0], x1, cy - q, xe - x1 + q * .4, q * 2, 6, z); g.globalAlpha = 1; if (x >= tx) note(x, 2, big, a); }
      else if (n.kind === 'swell') { if (now < n.t) note(x, 3, 1.35, a); }
      else note(x, n.kat ? 1 : 0, big, a);
    }
    // les notes frappées s'envolent en arc vers le haut et s'effacent
    if (S.fly) for (const e of G.explo) { const k = (pn - e.t0) / 420; note(tx + k * w * .22, e.kat ? 1 : 0, (e.big ? 1.5 : 1) * (1 - k * .3), 1 - k * k, cy - Math.sin(k * Math.PI * .8) * bh * 1.3 - k * bh * .3); }
    // le tourbillon en cours : une grande sphère au milieu qui se resserre, avec les frappes qui restent
    const sw = G.notes.find(n => n.kind === 'swell' && now >= n.t && now <= n.t + n.len && n.hits < n.need);
    if (sw) { const k = (now - sw.t) / sw.len, rr = h * .2, y = h * .64; lueur(g, w / 2, y, rr * 1.6, '#a583ea', .5); pix(g, A.note[36 + im], w / 2, y, rr * 3.2, undefined, .45); pix(g, A.note[36 + im], w / 2, y, rr * 3.2 * (1 - k * .7));
      pxTxt(g, String(sw.need - sw.hits), w / 2, y + 22 * u, 54 * u, '#ffffff', 'center'); }
    // la grande sphère à gauche : chaque moitié s'allume (feu : centre, eau : rebord), elle s'enfonce un peu ; le combo au-dessus
    g.fillStyle = 'rgba(18,12,30,.96)'; g.fillRect(0, top - 5 * z, padW + 8 * z, bh + 11 * z); neuf(g, A.cadre[0], -28 * z, top - 9 * z, padW + 40 * z, bh + 18 * z, 16, z);
    const dx = padW / 2 - 2 * z, dr = bh * .42, F = [0, 1, 2, 3].map(i => cl(1 - (pn - G.flash[i]) / 140, 0, 1)), dd = dr * 2 * (1 - .05 * Math.max(...F));
    pix(g, A.tambour[im], dx, cy, dd * 1.25); for (let i = 0; i < 4; i++) if (F[i]) pix(g, A.frappe[i], dx, cy, dd * 1.25, undefined, F[i]);
    if (R.combo >= 2) pxTxt(g, String(R.combo), dx, top - 20 * u, 27 * u, '#ffffff', 'center');
    popDraw(g, tx, top - 24 * u, u * .9);
  }

  // ---------- les dix modes à voies : le socle commun (jeux/noyau.js) joue et dessine, Orbe compte ----------
  function voieStart(R) {
    const gm = R.gm, sp0 = VOIES[gm], o = R.info?.osu || E.stats(R.diff, R.c.len), od = odOf(o.od ?? 7), set = {...Object.fromEntries(sp0.sets.map(x => [x[0], voieSet(gm, x[0], E.val)])), ...R.replay?.R.set};
    const km = R.replay?.R.tch || bindKeys(MODES[gm]?.keys || sp0.keys, E.binds?.()[gm]), sp = {...sp0, keys: km};
    set.hd = mod('HD'); const beat = 60 / (R.info?.bpm || 120), rate = E.rate() || 1;
    const ar = mod('HR') ? Math.min(10, (o.ar ?? 8) * 1.4) : mod('EZ') ? (o.ar ?? 8) / 2 : (o.ar ?? 8);
    const st = (R.stars || 3) / (R.ech || 1);  // les étoiles sans la mise à l'échelle de l'affichage : elle ne doit changer ni l'avance des notes, ni la vitesse du train
    const A = cl(1.95 - ar * .08 - st * .035, .62, 1.9) * rate;  // l'avance des notes : l'AR de la map et ses étoiles (pas un réglage : c'est la difficulté)
    const data = {gm, notes: R.voie.map(n => ({...n})), set, win: voieWin(od, gm), A, beat, od, ar, mods: [...E.mods()], len: R.c?.len || 0, stars: st, keys: km,
      tr: Object.fromEntries(['ACTE I · LA LAME', 'ACTE II · LA GARDE', 'ACTE III · LE POMMEAU'].map(x => [x, globalThis.neoTr?.(x) ?? x]))};
    if (MODES[gm]) {
      let table; const core = makeGame(data); G = {gm, voie: true, core, sp, K: sp.K, notes: core.notes, win: data.win, set, data, total: core.api.total(), hpD: o.hp ?? 5, hpT: -9, i0: 0, judged: 0, base: 0, comboSum: 0, bonus: 0, pops: [], get art() { return table ??= artTable(gm); }};
    } else {  // un mode pas encore refait sur le socle : l'ancien dessin
      const notes = R.voie.map(n => ({...n, done: false, tdone: !n.hold, held: false})), a = notes[0]?.t ?? 0, b = notes.at(-1)?.t ?? 1;
      G = {gm, voie: true, old: true, sp, K: sp.K, notes, win: data.win, set, A, posK: {pulsar: 8, neotha: 9, sillage: 4}[gm] || 0, pos: gm === 'neotha' ? 4 : gm === 'sillage' ? 1 : 0, posF: 1, down: new Array(sp.K + 1).fill(false), hold: {}, i0: 0, judged: 0, base: 0, comboSum: 0, bonus: 0, pops: [], sparks: [],
        total: notes.length + notes.filter(n => n.hold).length, hpD: o.hp ?? 5, hpT: -9, lastAt: -9, airAt: -9, beat, forged: 0, t1: a + (b - a) / 3, t2: a + (b - a) * 2 / 3,
        path: gm === 'valse' ? valsePath(notes, beat) : null, pts: gm === 'ricochet' ? ricochetPts(notes) : null, cam: [0, 0], lastF: performance.now(), data};
    }
    Object.assign(R, {hp: 1, counts: {PARFAIT: 0, BIEN: 0, 'RATÉ': 0}, he: [], hl: [], hist: [], dts: [], errs: [], hpHist: [], fc: G.total, kc: {K1: 0, K2: 0, M1: 0, M2: 0}});
  }
  // les événements du socle : les jugements (comptés comme les autres modes) et les sons de frappe
  const vEvents = () => { for (const e of G.core.api.take()) { if (e[0] === 'j') { G.judged; judge(JK[e[1]], e[2], e[3], e[4]); } else if (e[0] === 'hs') E.hs(G.notes[e[1]]?.kind === 'moon' ? HS_MOON : {x: 128}); } };
  const HS_MOON = {x: 128, wh: 1, fin: 1};  // le lancer de la lune (Gravity) : sifflet et cymbale, pas le son des autres notes
  function voieAction(code, down, now) { if (G.old) return oldAction(code, down, now); const used = G.core.api.press(code, down, now); if (used && down) rh().kc[['K1', 'K2', 'M1', 'M2'][(G.sp.keys[code] | 0) % 4]]++; vEvents(); return used; }
  function voieLogic(now) { if (G.old) return oldLogic(now); G.core.api.tick(now, mod('AT'), performance.now() / 1000); vEvents(); }
  // le dessin : le socle donne des rectangles et des images en pixels d'écran
  function voieDraw(g, w, h, now) {
    if (G.old) return oldDraw(g, w, h, now);
    const sm = g.imageSmoothingEnabled, sink = toileSink(g, G.art.list, w, h);
    G.core.api.draw(sink, G.art.table, w, h, now, performance.now() / 1000); g.globalAlpha = 1; g.imageSmoothingEnabled = sm;
    const R = rh(), u = h / 900;
    comboDraw(g, h, u);
    popDraw(g, w / 2, h * .2, u);
  }
  // ---------- les frappes : les mêmes, en direct ou dans un replay ----------
  // les touches et la souris de la partie sont gardées (R.rec) ; un replay les redonne au jeu, avec les touches et les réglages d'alors
  function jouer(code, down, t) {
    if (G.gm === 'touches') { const l = G.keys.indexOf(code); if (l < 0) return false; if (down) maniaPress(l, t); else maniaRelease(l, t); return true; }
    if (G.voie) { if (code === 'm2') code = 'm1'; if (code !== 'm0' && code !== 'm1') return voieAction(code, down, t); const ok = G.core.api.press(code, down, t); vEvents(); return ok; }
    const z = [[1, 0], [0, 0], [0, 1], [1, 1]][taikoMap()[code]]; if (!z) return false; if (down) taikoPress(z[0], z[1], t); return true;
  }
  function agir(code, down, t) { t = Math.round(t * 1000) / 1000; souris(t); const ok = jouer(code, down, t); if (ok) rh().rec?.e.push([Math.round(t * 1000), code, down ? 1 : 0]); return ok; }  // jugée à la milliseconde gardée : le replay donne la même note
  // la souris, depuis le milieu de l'écran et en 2160e de sa hauteur : le même geste sur tout écran ; une ligne seulement quand elle bouge
  function souris(t) {
    const p = G.voie && G.vise; if (!p || !C) return; const R = rh(), h = 2160 / C.height, x = Math.round((p[0] - C.width / 2) * h), y = Math.round(p[1] * h), ms = Math.round(t * 1000), L = G.vu;
    if (L && (ms - L[0] < 4 || (L[1] === x && L[2] === y))) return; G.vu = [ms, x, y, 0]; if (G.core.M.mouse) R.rec?.f.push(G.vu); G.core.api.souris(x, y, ms / 1000); vEvents();
  }
  function rejouer(now) {  // les gestes arrivés, dans l'ordre
    const P = rh().replay, F = G.voie && C ? P.R.f : [], L = P.R.e, ms = now * 1000;
    for (;;) { const f = F[P.fi], e = L[P.ei], sf = f && f[0] <= ms && !(e && e[0] < f[0]); if (sf) { P.fi++; G.core.api.souris(f[1], f[2], f[0] / 1000); vEvents(); } else if (e && e[0] <= ms) { P.ei++; jouer(e[1], !!e[2], e[0] / 1000); } else break; }
  }
  // la souris : le socle reçoit sa position en pixels de la toile ; les boutons comptent comme des touches (m0, m1)
  addEventListener('mousemove', e => {
    if (!G?.voie || mod('AT') || rh()?.replay || !C) return; const r = C.getBoundingClientRect(), k = C.width / Math.max(1, r.width), x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    if (!G.old) { G.vise = [x, y]; return; }
    if (!G.sp.mouse || !G.set.mouse && G.gm !== 'neotha') return; if (G.gm === 'neotha' && !G.set.mouse) return;
    const w = C.width, h = C.height;
    if (G.sp.mouse === 'ang8') G.pos = ((Math.round(Math.atan2(y - h * 138 / 270, x - w / 2) / (Math.PI / 4)) % 8) + 8) % 8;
    else if (G.sp.mouse === 'grid9') { const Z = h * 168 / 270, c = Math.floor((x - (w - Z) / 2) / (Z / 3)), rw = Math.floor((y - (h - Z) / 2) / (Z / 3)); G.pos = cl(c, 0, 2) + 3 * cl(rw, 0, 2); }
    else G.pos = cl(Math.round((214 / 270 - y / h) / (42 / 270)), 0, 3);
  }, true);
  for (const [ev, down] of [['mousedown', true], ['mouseup', false]]) addEventListener(ev, e => { const R = rh(); if (!G?.voie || G.old || !R || R.mode !== 'play' || mod('AT') || R.replay || e.button > 1) return; agir('m' + e.button, down, down ? E.now() - E.ago(e) : E.now()); }, true);

  // ---------- l'ancien dessin (modes pas encore refaits) ----------
  const vHit = (n, key) => { if (key !== 'RATÉ') { G.lastAt = performance.now(); if (G.gm === 'cavale' && n.lane === 0) G.airAt = G.lastAt; if (G.gm === 'forge') { G.forged++; for (let k = 0; k < 8; k++) G.sparks.push({at: performance.now(), vx: Math.random() * 2 - 1, vy: -Math.random()}); G.sparks = G.sparks.slice(-40); } } };
  function oldAction(code, down, now) {
    let a = G.sp.keys[code]; if (a == null && G.sp.any && !['Escape', 'Tab', 'F1', 'F2', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'MetaLeft'].includes(code)) a = 0; if (a == null && !(G.hold[code] && !down)) return false;
    if (!down) { const H = G.hold[code]; if (!H) return true; delete G.hold[code]; G.down[H.lane] = false; const n = H.n; if (n.tdone) return true; n.held = false; n.tdone = true;
      const early = now < n.end - G.win[1] * 1.5; judge(early ? 'RATÉ' : 'PARFAIT', early ? null : 0, n.end, n.lane); return true; }
    if (a === 'U' || a === 'D') { G.pos = cl(G.pos + (a === 'U' ? 1 : -1), 0, G.posK - 1); return true; }
    if (a === 'L' || a === 'R') { G.pos = (G.pos + (a === 'R' ? 1 : 7)) % 8; return true; }
    if (typeof a === 'number' && a < G.posK) { G.pos = a; return true; }
    rh().kc[['K1', 'K2', 'M1', 'M2'][(a | 0) % 4]]++;
    const L = G.notes; let first = null; for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > G.win[2]) break; if (n.done || n.j) continue; if (!first) first = n;
      if (n.lane === a || G.sp.any || (G.sp.any0 && first.lane === 0 && n === first)) { first = n; break; } first = null; }
    if (typeof a === 'number') { G.down[a] = true; setTimeout(() => { if (G && G.hold && !Object.values(G.hold).some(H => H.lane === a)) G.down[a] = false; }, 90); }
    E.hs({x: 128}); const n = first; if (!n) return true;
    const off = now - n.t, key = voieJ(off); n.done = true; judge(key, off * 1000, n.t, n.lane); vHit(n, key);
    if (n.hold) { if (key === 'RATÉ') { n.tdone = true; judge('RATÉ', null, n.end, n.lane); } else { n.held = true; G.hold[code] = {n, lane: n.lane}; G.down[n.lane] = true; } }
    return true;
  }
  const voieJ = off => { const a = Math.abs(off); return a <= G.win[0] ? 'PARFAIT' : a <= G.win[1] ? 'BIEN' : 'RATÉ'; };
  function oldLogic(now) {
    const L = G.notes, auto = mod('AT');
    while (G.i0 < L.length && L[G.i0].done && L[G.i0].tdone) G.i0++;
    if (auto) { const nx = L.slice(G.i0, G.i0 + 16).find(n => n.j && !n.done); if (nx && nx.t - now < .18) G.pos = nx.lane; }
    for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > .2) break; if (n.done && n.tdone) continue;
      if (!n.done) {
        if (n.j) { if (G.pos === n.lane && now >= n.t - G.win[1]) { n.done = true; judge('PARFAIT', null, n.t, n.lane); vHit(n, 'PARFAIT'); E.hs({x: 128}); if (n.hold) n.held = true; } else if (now > n.t + G.win[1]) { n.done = true; judge('RATÉ', null, n.t, n.lane); if (n.hold) { n.tdone = true; judge('RATÉ', null, n.end, n.lane); } } }
        else if (auto && now >= n.t) { n.done = true; judge('PARFAIT', 0, n.t, n.lane); vHit(n, 'PARFAIT'); E.hs({x: 128}); G.down[n.lane] = true; setTimeout(() => { if (G?.down) G.down[n.lane] = false; }, 80); if (n.hold) n.held = true; }
        else if (now - n.t > G.win[2]) { n.done = true; judge('RATÉ', null, n.t, n.lane); if (n.hold) { n.tdone = true; judge('RATÉ', null, n.end, n.lane); } }
        continue;
      }
      if (n.held && !n.tdone) {
        if (n.j && G.pos !== n.lane && now < n.end - G.win[1]) { n.held = false; n.tdone = true; judge('RATÉ', null, n.end, n.lane); }  // Sillage : le ruban quitté trop tôt
        else if (now >= n.end) { n.held = false; n.tdone = true; for (const c in G.hold) if (G.hold[c].n === n) { delete G.hold[c]; G.down[n.lane] = false; } judge('PARFAIT', 0, n.end, n.lane); }
      }
    }
  }
  function oldDraw(g, w, h, now) {
    const R = rh(), u = h / 900, L = G.notes, t = performance.now(), dt = Math.min(.1, (t - G.lastF) / 1000); G.lastF = t;
    let cur = 0; { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].t <= now) lo = m + 1; else hi = m; } cur = lo; }  // les notes déjà passées
    const hd = mod('HD'), T = t / 1000;  // les instants (lastAt, airAt, étincelles) en secondes de performance.now
    const S = {now, t: T, A: G.A, i0: G.i0, notes: L, hd, set: G.set, pos: G.pos, posF: G.posF, down: G.down, combo: R.combo, lastAt: G.lastAt / 1000, airAt: G.airAt / 1000, beat: G.beat, forged: G.forged, total: G.total,
      sparks: G.sparks.map(k => ({...k, at: k.at / 1000})), act: now < G.t1 ? 0 : now < G.t2 ? 1 : 2,
      hda: p => hd ? cl((p - .25) / .3, 0, 1) : 1,
      vis(f) { const V = []; for (let i = G.i0; i < L.length; i++) { const n = L[i], p = (n.t - now) / G.A; if (p > 1.1) break; if (n.done && (!n.hold || n.tdone)) continue; V.push(i); } for (let k = V.length - 1; k >= 0; k--) f(L[V[k]], (L[V[k]].t - now) / G.A, V[k]); }};
    if (G.gm === 'valse') { const P = G.path, c = Math.min(cur, L.length); S.path = P.T; S.cur = c; const tp = c ? L[c - 1].t : (L[0]?.t ?? 0) - G.beat; S.ang = (c ? P.dirs[c - 1] + Math.PI : Math.PI) + P.w * (now - tp);
      const k = G.set.cam ? Math.min(1, dt * 6) : 1; G.cam[0] += (P.T[c][0] - G.cam[0]) * k; G.cam[1] += (P.T[c][1] - G.cam[1]) * k; S.cam = G.cam; }
    if (G.gm === 'ricochet') { const P = G.pts, c = cur; S.pts = P; S.cur = c - 1; const a = c ? P[c - 1] : [0, 0], b = P[Math.min(P.length - 1, c)] || a, ta = c ? L[c - 1].t : (L[0]?.t ?? 0) - 1, tb = L[Math.min(L.length - 1, c)]?.t ?? ta + 1, k = c >= L.length ? 0 : cl((now - ta) / Math.max(.01, tb - ta), 0, 1);
      S.spark = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; S.notes = L; S.cur = c - 1; if (S.cur < 0) { S.cur = -1; } }
    if (G.gm === 'orbites') S.orbit = cur ? L[cur - 1].to : 1;
    if (G.gm === 'sillage') { G.posF += (G.pos - G.posF) * Math.min(1, dt * 16); S.posF = G.posF; }
    // le dessin en pixels : une petite image de 270 de haut, agrandie sans lissage
    const LW = Math.round(LH * w / h); if (!G.px || G.px.width !== LW) { G.px = document.createElement('canvas'); G.px.width = LW; G.px.height = LH; G.pq = G.px.getContext('2d'); }
    G.pq.clearRect(0, 0, LW, LH); VART[G.gm].draw(pxApi(G.pq, LW, vArt(G.gm)), S);
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(G.px, 0, 0, w, h); g.imageSmoothingEnabled = sm;
    if (G.gm === 'forge' && G.set.acts) { pxTxt(g, tr(['Acte I · la lame', 'Acte II · la garde', 'Acte III · le pommeau'][S.act]), w / 2, 60 * u, 14 * u, '#ffe0d2', 'center'); }
    comboDraw(g, h, u);
    popDraw(g, w / 2, h * .2, u);
  }
  // ---------- l'interface : score, précision, vie, progression ; le dernier jugement ; la pause ----------
  function popDraw(g, x, y, u) {
    const p = G.pops.at(-1); if (!p) return; const k = (performance.now() - p.t0) / 420; if (k >= 1) { G.pops.length = 0; return; }
    const j = JUDGES[G.gm].find(q => q[0] === p.key); g.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3; pxTxt(g, tr(j[1]).toUpperCase(), x, y - 10 * u * Math.max(0, 1 - k * 4), 27 * u, j[2], 'center'); g.globalAlpha = 1;
  }
  const comboDraw = (g, h, u) => { const R = rh(); if (R.combo !== G.cVu) { G.cVu = R.combo; G.cAt = performance.now(); } if (R.combo >= 2) pxTxt(g, R.combo + 'x', 24 * u, h - 30 * u - 8 * u * Math.max(0, 1 - (performance.now() - G.cAt) / 120), 40 * u, '#ffffff'); };
  function hud(g, w, h, now) {
    const R = rh(), u = h / 900, p = Math.max(1, Math.round(h / 450)), bar = (c, x, y, bw, bh) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
    const sc = E.scoreMode() === '0' ? R.score : std(); G.dScore = (G.dScore || 0) + (sc - (G.dScore || 0)) * .25;
    pxHud(g, w, h, {score: G.dScore, acc: acc(), hp: R.hp, moitie: G.gm === 'tambour'});
    const len = R.c?.len || 1; bar('rgba(0,0,0,.45)', 0, h - 3 * p, w, 3 * p); bar('#8fdcc6', 0, h - 3 * p, w * cl(now / len, 0, 1), 3 * p);
    if (R.replay) { const P = R.replay; for (const t of P.R.ms || []) bar('#ff5a6a', w * cl(t / len, 0, 1) - p / 2, h - 6 * p, p, 6 * p); pxTxt(g, tr('REPLAY') + (P.speed !== 1 ? ' ×' + String(P.speed).replace('.', ',') : ''), w / 2, 34 * u, 16 * u, '#8fdcc6', 'center'); }
    if (R.skipTo && now < R.skipTo && R.mode === 'play') pxTxt(g, tr('Passer (Espace)'), w - 30 * u, h - 40 * u, 14 * u, '#ffffff', 'right');
    if (R.mode === 'pause') pxPause(g, w, h, R.menu || 0, [R.info?.name, E.diff?.()].filter(Boolean).join(' · '), tr);
    if (R.mode === 'fail') pxPerdu(g, w, h, (performance.now() - (R.failAt || 0)) / 1000, cl(now / len, 0, 1), tr);
  }
  // le fond : l'image de la map, assombrie
  function back(g, w, h) {
    const im = E.bg(w, h); if (im) g.drawImage(im, 0, 0, w, h); else { g.fillStyle = '#0b0a10'; g.fillRect(0, 0, w, h); }
    g.fillStyle = 'rgba(0,0,0,' + E.dim() + ')'; g.fillRect(0, 0, w, h);
  }

  // ---------- les crochets que Orbe appelle (à la place de ceux du mode Orbe) ----------
  function hooks(gm) {
    return {
      reset() { const R = rh(); if (gm === 'touches') maniaStart(R); else if (VOIES[gm]) voieStart(R); else taikoStart(R); const first = G.notes[0]?.t ?? 0;
        Object.assign(R, {rate: E.rate(), skipTo: first > 6 ? first - 2 : 0, keys: new Set(), pops: [], sparks: [], failed: false, pp: 0, retrying: false, menu: 0, rank: 0, noSave: mod('AT') || !!R.tuto, mods: E.modTxt(), aim: [], rec: mod('AT') || R.tuto ? null : {f: [], e: []}}); },
      update() { const R = rh(), now = E.now(); if (gm === 'tambour' && now > R.c.len + 1.5 && R.hp < .5 && !mod('NF') && !mod('AT')) R.failed = true; E.checkEnd(now); },  // Tambour : sous la moitié de la vie à la fin, la partie est perdue
      draw() {
        const R = rh(), live = ['play', 'pause', 'resume', 'fail'].includes(R.mode); if (!live || !G) return hide();
        if (R.mode === 'resume') { R.mode = 'play'; E.ctx()?.resume(); }  // pas de rond à retrouver comme en mode Orbe : la partie reprend
        const now = R.mode === 'fail' ? R.failNow : E.now(); if (R.mode === 'play') { if (R.replay) rejouer(now); else souris(now); if (R.mode === 'play') (gm === 'touches' ? maniaLogic : VOIES[gm] ? voieLogic : taikoLogic)(now); if (now - (G.hpT ?? -9) > .5) { G.hpT = now; R.hpHist.push([now, R.hp]); } }
        if (R.mode === 'fail' && performance.now() - (R.failAt || 0) > 1600) { E.checkEnd(1e9); return hide(); }  // la fin de partie arrive après l'écran « perdu »
        const g = canvas(), w = C.width, h = C.height; back(g, w, h); (gm === 'touches' ? maniaDraw : VOIES[gm] ? voieDraw : taikoDraw)(g, w, h, now); hud(g, w, h, now);
      },
      acc: () => acc(),
      grade: (a) => { const R = rh(); if (R.failed) return 'F'; return a >= 1 ? 'SS' : a >= .95 ? 'S' : a >= .9 ? 'A' : a >= .8 ? 'B' : a >= .7 ? 'C' : 'D'; },  // les modes Rythme et Tambour : la note suit la précision, comme lazer
      score: () => 0, hit() {}, miss() {}, hsOn: () => true, screens: () => false,
      done() {
        const R = rh(); hide(); if (R.noSave) return; const mods = (R.mods || '').match(/../g) || [];
        R.pp = R.failed ? 0 : gm === 'touches' ? maniaPP(R.stars, R.counts, G.total, mods) : VOIES[gm] ? voiePP(R.stars, R.counts, G.total, mods) : taikoPP(R.stars, R.counts, G.total, mods, G.win[0] * 1000 / (R.rate || 1));
        for (const m of mods) R.pp *= MODE_MULT[m] ?? 1;  // les mods propres au mode : plus facile, moins de pp ; plus dur, un peu plus
        const e0 = R.he.filter(x => x[1] != null).map(x => x[1]), mu = e0.length ? e0.reduce((a, b) => a + b, 0) / e0.length : 0; R.ur = e0.length ? Math.sqrt(e0.reduce((a, b) => a + (b - mu) ** 2, 0) / e0.length) * 10 : 0;
        const d = Date.now(); E.saveHist({d, mo: gm, pp: R.pp, ur: Math.round(R.ur), miss: R.counts['RATÉ'] || 0});
        E.saveRp({d, gm, tch: gm === 'touches' ? G.keys : G.voie ? G.sp.keys : taikoMap(), ...(G.voie ? {set: G.set} : {}), ms: R.he.filter(x => x[1] == null).map(x => Math.round(x[0] * 10) / 10)});
      },
    };
  }

  // ---------- le clavier pendant la partie : les colonnes (Rythme) ou les quatre zones du tambour ----------
  const onKey = (e, down) => {
    const R = rh(); if (!G || !R || R.gm !== G.gm || e.isComposing) return;
    if (R.mode === 'pause' && down) {  // le menu de la pause, au clavier
      const k = e.key; if (k === 'ArrowUp' || k === 'ArrowDown') { R.menu = ((R.menu || 0) + (k === 'ArrowUp' ? 2 : 1)) % 3; } else if (k === 'Enter' || k === ' ') { if (!R.menu) { R.mode = 'play'; E.ctx()?.resume(); } else E.menu(R.menu); } else if ((k === 'Escape' || k === 'p') && performance.now() - (R.pausedAt || 0) > 300) { R.mode = 'play'; E.ctx()?.resume(); } else return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (R.mode !== 'play' || mod('AT') || R.replay) return;
    if (G.gm === 'touches') { const l = G.keys.indexOf(e.code); if (l < 0) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; agir(e.code, down, down ? E.now() - E.ago(e) : E.now()); return; }
    if (G.voie) { if (e.repeat && down) { if (G.sp.keys[e.code] != null || G.sp.any) { e.preventDefault(); e.stopImmediatePropagation(); } return; } if (agir(e.code, down, down ? E.now() - E.ago(e) : E.now())) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (taikoMap()[e.code] == null) return; e.preventDefault(); e.stopImmediatePropagation(); if (down && !e.repeat) agir(e.code, true, E.now() - E.ago(e));
  };
  addEventListener('keydown', e => onKey(e, true), true); addEventListener('keyup', e => onKey(e, false), true);

  // Tambour : tes touches (0 rebord gauche, 1 centre gauche, 2 centre droit, 3 rebord droit) ; pour le moteur, rangées action par action (sa place modulo 4)
  const taikoMap = () => (rh()?.gm === 'tambour' && rh().replay?.R.tch) || bindKeys(TAIKO_BASE, E.binds?.().tambour);
  const taikoKeys = () => { const by = [[], [], [], []]; for (const [c, a] of Object.entries(taikoMap())) by[a].push(c); const out = []; for (let q = 0; q < Math.max(...by.map(x => x.length)); q++) for (let a = 0; a < 4; a++) out.push(by[a][q] || ''); return out; };
  function prep(gm, notes, o) {
    const on = (m) => !o.tuto && E.mods().has(m); o = {...o, on};
    const S = (v) => o.st != null ? Math.round(o.st * 100) / 100 : v;
    if (VOIES[gm]) { let voie = voieChart(gm, notes, o);
      if (gm === 'orbites' && o.st == null) voie = voieChart(gm, notes, {...o, st: voieStars(voie, o.rate || 1)});  // Gravity choisit ses mécaniques selon la difficulté : mesurée sur un premier jet
      const ech = o.fait ? VOIE_ECH[gm] || 1 : 1; return {voie, ech, stars: S(voieStars(voie, o.rate || 1) * ech)}; }
    if (gm === 'touches') { const mania = toMania(notes, o); mania.notes = maniaMods(mania.notes, on); return {mania, stars: S(maniaStars(mania, o.rate || 1))}; }
    const taiko = taikoMods(toTaiko(notes, o), on); return {taiko, stars: S(taikoStars(taiko, o.rate || 1))};
  }
  return {hooks, prep, taikoKeys, std, acc: () => (G ? acc() : 1), win: () => (G ? W3().map(v => v * 1000) : null), hide, keysOf: (gm, K) => gm === 'touches' ? MANIA_KEYS[K] || MANIA_KEYS[4] : VOIES[gm] ? Object.keys(VOIES[gm].keys) : Object.keys(taikoMap()), get G() { return G; }};
}


// contrôles : une map standard convertie garde chaque note dans une colonne libre, sans deux notes au même endroit ; Tambour garde les sons de la map
{
  const std = Array.from({length: 40}, (_, i) => ({t: i * .1, x: (i * 37) % 256, kind: i % 9 === 4 ? 'slide' : 'circle', len: i % 9 === 4 ? .25 : 0, hs: i % 7 === 0 ? 4 : 0}));
  const M = toMania(std, {cs: 4, od: 8}), busy = M.notes.some((a, i) => M.notes.some((b, k) => k !== i && a.lane === b.lane && b.t >= a.t && b.t < a.end + .01 && b !== a));
  console.assert(M.K >= 4 && M.K <= 7 && M.notes.length >= 40 && !busy && M.notes.every(n => n.lane >= 0 && n.lane < M.K), 'toMania', M);
  const T = toTaiko([{t: 0, kind: 'circle', hs: 0}, {t: .5, kind: 'circle', hs: 8}, {t: 1, kind: 'circle', hs: 4}, {t: 1.5, kind: 'slide', len: 1, hs: 0}, {t: 3, kind: 'spin', len: 1}], {od: 5, bpm: 120, native: true});
  console.assert(T.length === 5 && !T[0].kat && T[1].kat && T[2].big && T[3].kind === 'roll' && T[4].kind === 'swell' && T[4].need >= 5, 'toTaiko', T);
  console.assert(toTaiko([{t: 0, kind: 'slide', len: .9}, {t: 2, kind: 'slide', len: 1}], {od: 5, bpm: 120}).map(n => n.kind + n.t).join() === 'hit0,hit0.5,roll2', 'toTaiko : glissières courtes');
  const s4 = maniaStars({K: 4, notes: Array.from({length: 400}, (_, i) => ({t: i * .125, end: i * .125, lane: i % 4}))}), s1 = maniaStars({K: 4, notes: Array.from({length: 100}, (_, i) => ({t: i * .5, end: i * .5, lane: i % 4}))});
  const late = maniaStars({K: 4, notes: Array.from({length: 100}, (_, i) => ({t: 30 + i * .5, end: 30 + i * .5, lane: i % 4}))});
  console.assert(s4 > s1 && s1 > .3 && s4 < 12 && Math.abs(late - s1) < .05, 'maniaStars', s1, s4, late);
  console.assert(Math.abs(maniaPP(4, {MAX: 1000}, 1000, []) - maniaPP(4, {MAX: 1000}, 1000, [])) < 1e-9 && maniaPP(4, {MAX: 1000}, 1000, []) > maniaPP(4, {PARFAIT: 900, BIEN: 100}, 1000, []), 'maniaPP');
}
