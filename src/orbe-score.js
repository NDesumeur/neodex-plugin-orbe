// Le score, les fenêtres de jugement, les frappes, la fin de partie et sa courbe de précision. Sorti de legacy.js.
import { RH } from './engine/songs.js';

export function makeScore(depuis) {
  const {etat, $, rhFull, gstore, best, saveGames, rhList, rhInfo, obSecEnd, obAnaShow, gameText, rhStarTxt, H, px, pxFont} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obModMult, RHG, obOskSfx, obDfName

// shortcut: le standardisé de lazer approché (racine du combo, précision à la puissance 5), pas sa formule exacte ; à affiner si l'écart gêne
// obStd : les jugés comptés sans parcourir les notes, rien d'alloué à chaque image
// le score de lazer : 500 000 × précision × progression du combo + 500 000 × précision⁵ × part des notes jugées, puis × les mods.
// Le combo : chaque note vaut sa base (300, 100, 50) × √(combo après la note), comparé à la même somme pour une partie parfaite.
// shortcut: une note = un jugement (lazer juge aussi les têtes, ticks et bouts de glissière), à faire si les glissières reçoivent leurs propres jugements
function obStd() {
  const N = Math.max(1, etat.rh.notes?.length || 1), c = etat.rh.counts, j = (c.PARFAIT || 0) + (c.BIEN || 0) + (c.OK || 0) + (c['RATÉ'] || 0);
  if (etat.rh.stdM?.n !== N) { let m = 0; for (let k = 1; k <= N; k++) m += Math.sqrt(k); etat.rh.stdM = {n: N, m}; }
  const acc = j ? (300 * (c.PARFAIT || 0) + 100 * (c.BIEN || 0) + 50 * (c.OK || 0)) / (300 * j) : 1;
  return Math.round(Math.round(500000 * acc * Math.min(1, (etat.rh.stdC || 0) / etat.rh.stdM.m) + 500000 * acc ** 5 * j / N) * depuis.obModMult());
}
const obShown = () => $('obScoreMode').value === '0' ? etat.rh.score : obStd();
// les fenêtres d'osu! (et de lazer) : 300 = 80 − 6×OD, 100 = 140 − 8×OD, 50 = 200 − 10×OD (en ms, arrondies comme osu!), dans l'unité des écarts d'Orbe (× pk)
function obWin() {
  const o = etat.rh?.ob?.od, pk = etat.rh?.pk; if (o == null || !pk || (etat.rh.gm && etat.rh.gm !== 'orbe')) return RH.WIN; const key = o + ':' + pk;
  if (etat.rh.winK !== key) { etat.rh.winK = key; etat.rh.winO = [[80 - 6 * o, 0], [140 - 8 * o, 1], [200 - 10 * o, 2]].map(([ms, i]) => [(Math.floor(ms) - .5) / 1000 * pk, ...RH.WIN[i].slice(1)]); }
  return etat.rh.winO;
}
const rhWin = dt => obWin().find(w => Math.abs(dt) <= w[0]);
function rhHit(n, dt) {  // -> la fenêtre atteinte (PARFAIT, BIEN, OK), ou rien si la note est ratée
  const w = rhWin(dt); n.judged = true; if (!w) { rhMissed(n); return null; }
  const cb = etat.rh.combo; (etat.rh.hist ??= []).push([n.t, {PARFAIT: 3, BIEN: 2, OK: 1}[w[1]] || 1]); etat.rh.dts.push(dt); etat.rh.combo++; etat.rh.maxCombo = Math.max(etat.rh.maxCombo, etat.rh.combo); etat.rh.counts[w[1]]++;
  etat.rh.score += depuis.RHG.score ? depuis.RHG.score(w, cb) : Math.round(w[2] * (1 + Math.min(etat.rh.combo, 100) / 100)); depuis.RHG.hit?.(n, w, dt);
  etat.rh.stdC = (etat.rh.stdC || 0) + ({PARFAIT: 300, BIEN: 100, OK: 50}[w[1]] || 0) / 300 * Math.sqrt(etat.rh.combo);  // lazer : √(combo après la note)
  return w;
}
function rhMissed(n) { (etat.rh.hist ??= []).push([n.t, 0, etat.rh.combo]); n.judged = true; n.missed = true; etat.rh.combo = 0; etat.rh.counts['RATÉ']++; depuis.RHG.miss?.(n); }
function rhCheckEnd(now) {
  if (now <= etat.rh.c.len + 1.5) return false;
  etat.rh.mode = 'over'; etat.rh.overAt = etat.rh.tick; try { etat.rh.src?.stop(); } catch {} rhFull(false);
  const n = etat.rh.notes.length, acc = depuis.RHG.acc ? depuis.RHG.acc(true) : n ? (etat.rh.counts.PARFAIT * 300 + etat.rh.counts.BIEN * 200 + etat.rh.counts.OK * 100) / (n * 300) : 0;
  etat.rh.acc = acc; etat.rh.grade = depuis.RHG.grade ? depuis.RHG.grade(acc) : acc >= .95 ? 'S' : acc >= .9 ? 'A' : acc >= .8 ? 'B' : acc >= .7 ? 'C' : 'D'; etat.rh.adj = 0; etat.rh.record = false;
  if (etat.rh.info?.key && !etat.rh.noSave) gstore('rhythmPlayed', {})[etat.rh.info.key] = Date.now();
  if (!etat.rh.failed && !etat.rh.noSave) {  // une partie perdue (vie vide) ne compte pas, ni une partie jouée par l'ordinateur (Auto), comme dans osu!
    const k = etat.rh.info.key, res = gstore('rhythm', {}); etat.rh.record = best(k, etat.rh.score);
    if (etat.rh.record || !res[k]) res[k] = {score: etat.rh.score, acc: Math.round(acc * 1000) / 10, grade: etat.rh.grade, combo: etat.rh.maxCombo};
    etat.rh.adj = rhOffsetStep(etat.rh.gm && etat.rh.gm !== 'orbe' ? etat.rh.dts : etat.rh.dts.map(d => d / (etat.rh.pk || 1)));  // les écarts d'Orbe sont comptés en unités pk (×1,4 à ×2,3 selon l'OD) : sans ça, chaque correction dépassait
  }
  saveGames(); rhList(); rhInfo(); depuis.RHG.done?.();
  if (etat.rh.section) obSecEnd(); obAnaShow();
  return true;
}
function rhOffsetStep(dts) {  // si tu tapes en moyenne en retard (ou en avance) : la correction du décalage à proposer (jamais faite toute seule : elle dérivait de partie en partie)
  if (dts.length < 20) return 0;
  const s = [...dts].sort((a, b) => a - b), med = s[s.length >> 1] * 1000;
  return Math.abs(med) < 8 ? 0 : Math.round(med);
}
console.assert(rhOffsetStep(Array(30).fill(.05)) === 50 && rhOffsetStep(Array(30).fill(.004)) === 0, 'rhOffsetStep');
// les textes communs dessinés dans le canevas : départ, chargement, pause, résultats
function rhScreens(y0 = 90) {
  if (depuis.RHG.screens?.(y0)) return;
  const title = etat.rh.info.name.length > 26 ? etat.rh.info.name.slice(0, 25) + '…' : etat.rh.info.name, diff = depuis.obDfName();
  if (etat.rh.mode === 'ready') gameText(etat.g, etat.W, [[title.toUpperCase(), depuis.RHG.color, 10], [diff + ' · ' + rhStarTxt(etat.rh.stars) + ' · ' + etat.rh.notes.length + ' notes · ' + Math.round(etat.rh.info.bpm) + ' BPM', '#e8e0ff'], ...depuis.RHG.help, ['Espace ou clic : jouer (plein écran)', '#ffd84a']], y0);
  if (etat.rh.mode === 'load') gameText(etat.g, etat.W, [['CHARGEMENT…', '#ffd84a', 10], ['La musique se prépare', '#e8e0ff']], y0 + 20);
  if (etat.rh.mode === 'pause') gameText(etat.g, etat.W, [['PAUSE', '#ffffff', 12], ['Espace : reprendre', '#e8e0ff']], y0 + 20);
  if (etat.rh.mode === 'over' && etat.rh.tick - etat.rh.overAt > 20) gameText(etat.g, etat.W, [['NOTE ' + etat.rh.grade, etat.rh.grade === 'S' ? '#ffd84a' : depuis.RHG.color, 14], [etat.rh.score + ' points · ' + (etat.rh.acc * 100).toFixed(1) + ' %', '#ffffff'], ['Combo max ' + etat.rh.maxCombo + ' · ' + rhStarTxt(etat.rh.stars), '#e8e0ff'],
    ['Parfait ' + etat.rh.counts.PARFAIT + ' · Bien ' + etat.rh.counts.BIEN + ' · OK ' + etat.rh.counts.OK + ' · Raté ' + etat.rh.counts['RATÉ'], '#a8a0c8'], [etat.rh.record ? 'NOUVEAU RECORD !' : 'Espace : rejouer', '#ffd84a']], y0 - 10);
  if (etat.rh.mode === 'over' && etat.rh.tick - etat.rh.overAt > 20) rhCurve(Math.min(H - 50, y0 - 10 + 5 * 14 + 16));
}
// la courbe de précision de l'écran de fin : la justesse le long du morceau (24 tranches ; 100 % = tout en PARFAIT), les notes ratées en rouge dessous
function rhCurveData(hist, len, N = 24) {
  const b = Array.from({length: N}, () => [0, 0]);
  for (const [t, s] of hist) { const k = Math.min(N - 1, Math.max(0, Math.floor(t / len * N))); b[k][0] += s; b[k][1]++; }
  return b.map(([s, n]) => n ? s / (n * 3) : null);
}
console.assert(rhCurveData([[0, 3], [1, 3], [9, 0], [9.5, 3]], 10, 2).join() === '1,0.5', 'rhCurveData');
function rhCurve(y) {
  const cw = etat.W, N = 24, x0 = 22, w = cw - 64, h = 30, acc = rhCurveData(etat.rh.hist || [], etat.rh.c.len || 1, N), Y = a => Math.round(y + 6 + (1 - Math.max(0, Math.min(1, (a - .5) / .5))) * h);
  etat.g.fillStyle = 'rgba(7,3,20,.9)'; etat.g.fillRect(x0 - 8, y - 9, w + 16, h + 22); px(etat.g, depuis.RHG.color, x0 - 8, y - 9, w + 16, 1);
  pxFont(etat.g, 'PRÉCISION LE LONG DU MORCEAU', x0, y, '#a8a0c8', 6);
  for (const [f, t] of [[1, '100'], [.75, '75']]) { for (let x = x0; x < x0 + w; x += 3) px(etat.g, '#2a2050', x, Y(f), 1, 1); pxFont(etat.g, t, x0 + w + 6, Y(f) + 3, '#5a4a8a', 5); }
  let prev = null;
  acc.forEach((a, k) => {
    if (a == null) { prev = null; return; }
    const xa = x0 + Math.round(k * w / N), xb = x0 + Math.round((k + 1) * w / N), yy = Y(a), col = a >= .9 ? '#7ee07a' : a >= .7 ? '#ffd84a' : '#ff4a5a';
    if (prev != null) px(etat.g, col, xa, Math.min(prev, yy), 1, Math.abs(prev - yy) + 2);
    px(etat.g, col, xa, yy, xb - xa, 2); prev = yy;
  });
  for (const [t, s] of etat.rh.hist || []) if (!s) px(etat.g, '#ff4a5a', x0 + Math.round(Math.min(1, t / (etat.rh.c.len || 1)) * (w - 1)), y + h + 9, 1, 3);
}
const rhProgress = (now, col) => { px(etat.g, '#1a1430', 0, 0, etat.W, 2); px(etat.g, col, 0, 0, Math.max(0, Math.min(1, now / etat.rh.c.len)) * etat.W, 2); };

  return {obStd, obShown, obWin, rhHit, rhMissed, rhCheckEnd, rhScreens, rhCurve};
}
