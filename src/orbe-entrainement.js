// L'entraînement : la boucle sur un passage (au ralenti, puis de plus en plus vite) et les exercices générés. Sorti de legacy.js.
import { seeded } from './engine/songs.js';
import { OB, obClamp } from './carte.js';

export function makeEntrainement(depuis) {
  const {etat, toast, rhSelect, rhBegin, gstore, el, saveGames} = depuis;

const obClk = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// la boucle sur un passage : il tourne au ralenti (×0,75) ; à 95 % ou plus il repart 5 % plus vite, jusqu'à la vitesse normale et au-delà
etat.obSecNext = null;
function obSecStart(a, b) { if (!etat.rh) return; etat.obSecNext = {a: Math.max(0, a), b, rate: .75, wins: 0, n: 0}; toast('Ce passage tourne en boucle au ralenti, et accélère de 5 % à chaque réussite (95 % ou plus). Échap : arrêter.'); obSecGo(); }
async function obSecGo() { const S = etat.obSecNext; await rhSelect(etat.rh.song, etat.rh.diff); if (etat.rh?.section === S) rhBegin(2); }
function obSecStop() { etat.obSecNext = null; if (etat.rh) rhSelect(etat.rh.song, etat.rh.diff); }
function obSecEnd() {
  const S = etat.rh.section, ok = etat.rh.acc >= .95; S.n++; if (ok) { S.wins++; S.rate = Math.min(1.5, Math.round((S.rate + .05) * 100) / 100); }
  etat.rh.secMsg = ok ? 'RÉUSSI ! ENSUITE ×' + S.rate.toFixed(2) : 'ENCORE UNE FOIS · ' + (etat.rh.acc * 100).toFixed(1) + ' %';
  setTimeout(() => { if (etat.rh?.section === S && etat.rh.mode === 'over' && etat.obSecNext === S) obSecGo(); }, 1800);
}
// les exercices : des motifs générés sur une batterie simple, au tempo choisi ; « lecture » : des orbes au hasard à AR 10 et plus
const OB_EX = {jumps: 'Sauts de plus en plus grands', flow: 'Flux (orbes en courbe)', stream: 'Streams', read: 'Lecture à AR élevé'};
function obExercise(kind, bpm, min, opt = {}) {
  const beat = 60 / bpm, R = seeded(bpm * 31 + min * 7 + kind.length), notes = [], end = min * 60, cx = OB.PW / 2, cy = OB.PH / 2, clampX = v => obClamp(v, 18, OB.PW - 18), clampY = v => obClamp(v, 18, OB.PH - 18);
  let t = 2, combo = 0, col = 0, ang = 0;
  const add = (x, y, nc) => { if (nc || combo >= 8) { combo = 0; col++; } notes.push({t, kind: 'circle', x: clampX(x), y: clampY(y), combo: ++combo, col: col % OB.COLS.length, len: 0}); };  // les couleurs tournent (au-delà, rien à dessiner)
  if (kind === 'stream') {
    const N = opt.n || 16;
    while (t < end) { const a0 = R() * 2 * Math.PI, rad = 30 + R() * 25, x0 = cx + Math.cos(a0) * 40, y0 = cy + Math.sin(a0) * 30;
      for (let i = 0; i < N && t < end; i++) { const a = a0 + i / N * 1.6 * Math.PI; add(x0 + Math.cos(a) * rad, y0 + Math.sin(a) * rad * .8, !i); t += beat / 4; }
      t += beat * 2; }
  } else if (kind === 'jumps') {
    let k = 0;
    while (t < end) { const d = 40 + (OB.PW - 70) * Math.min(1, (t - 2) / Math.max(10, end - 4)); ang += .35 + R() * .3; const s = k++ % 2 ? 1 : -1; add(cx + Math.cos(ang) * d / 2 * s, cy + Math.sin(ang) * d / 2.6 * s, k % 8 === 1); t += beat / 2; }
  } else if (kind === 'flow') {
    let x = cx, y = cy, dir = 0;
    while (t < end) { dir += (R() - .5) * .9 + .25; x += Math.cos(dir) * 46; y += Math.sin(dir) * 40; if (x < 30 || x > OB.PW - 30) { dir = Math.PI - dir; x = clampX(x); } if (y < 30 || y > OB.PH - 30) { dir = -dir; y = clampY(y); } add(x, y); t += beat / 2; }
  } else {
    while (t < end) { add(30 + R() * (OB.PW - 60), 30 + R() * (OB.PH - 60)); t += beat / 2; }
  }
  const events = []; for (let b = 0; b * beat < end + 2; b++) { events.push({t: b * beat, k: 'kick', v: b % 4 ? .7 : 1}); events.push({t: b * beat + beat / 2, k: 'hat', v: .5}); if (b % 2) events.push({t: b * beat, k: 'snare', v: .6}); }
  return {notes, events, len: end + 2, step: beat / 4};
}
{ const e = obExercise('stream', 180, 1, {n: 16}), j = obExercise('jumps', 150, 1), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  console.assert(e.notes.length > 100 && e.notes.every((n, i) => !i || n.t > e.notes[i - 1].t) && e.notes.every(n => n.x >= 0 && n.x <= OB.PW && n.y >= 0 && n.y <= OB.PH) && d(j.notes.at(-2), j.notes.at(-1)) > d(j.notes[0], j.notes[1]) * 2 && [...e.notes, ...j.notes].every(n => n.col < OB.COLS.length), 'obExercise'); }
function obTrainCards() {
  const p = gstore('rhythmPrefs', {}), sel = (id, opts, v) => { const s = el('select', 'f gSel'); s.id = id; for (const [val, t] of opts) { const o = el('option', '', t); o.value = val; s.append(o); } s.value = v; return s; };
  const k = sel('obExK', Object.entries(OB_EX), p.obExK || 'jumps'), b = sel('obExBpm', Array.from({length: 15}, (_, i) => [String(120 + i * 10), (120 + i * 10) + ' BPM']), p.obExBpm || '160');
  const n = sel('obExN', [['16', '16 notes'], ['20', '20 notes'], ['24', '24 notes'], ['32', '32 notes']], p.obExN || '16'), m = sel('obExMin', [['1', '1 min'], ['2', '2 min'], ['3', '3 min']], p.obExMin || '1');
  const ar = sel('obExAr', [['9', 'AR 9'], ['10', 'AR 10'], ['10.3', 'AR 10,3'], ['10.7', 'AR 10,7'], ['11', 'AR 11']], p.obExAr || '10');
  const go = el('button', 'btn main', 'JOUER L\'EXERCICE'), r1 = el('div', 'row'), r2 = el('div', 'row');
  go.onclick = () => { Object.assign(gstore('rhythmPrefs', {}), {obExK: k.value, obExBpm: b.value, obExN: n.value, obExMin: m.value, obExAr: ar.value}); saveGames(); go.blur(); rhSelect(['ex', k.value, b.value, m.value, n.value, ar.value].join(':'), 'X'); };
  r1.append(k, b, m); r2.append(n, ar, go);
  const c1 = el('div', 'sysCard'); c1.append(el('b', '', 'EXERCICES'), el('span', 'hint', 'Des motifs générés pour travailler la visée et la vitesse : sauts qui grandissent, flux en courbe, streams de 16 à 32 notes, lecture à AR 10 et plus. Le nombre de notes ne sert qu\'aux streams, l\'AR qu\'à la lecture.'), r1, r2);
  const c2 = el('div', 'sysCard'), S = etat.rh?.section;
  c2.append(el('b', '', 'BOUCLE SUR UN PASSAGE'), el('span', 'hint', S ? 'En cours : ' + obClk(S.a) + '–' + obClk(S.b) + ' à ×' + S.rate.toFixed(2) + ' · ' + S.wins + ' réussite' + (S.wins > 1 ? 's' : '') + '.' : 'Après une partie, l\'analyse sous le jeu propose tes passages les plus ratés : le passage tourne en boucle au ralenti et accélère de 5 % à chaque réussite.'));
  if (S) { const s = el('button', 'btn', 'ARRÊTER LA BOUCLE'); s.onclick = obSecStop; c2.append(s); }
  return [c1, c2];
}

  return {obClk, obSecStart, obSecStop, obSecEnd, OB_EX, obExercise, obTrainCards};
}
