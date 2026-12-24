// Ce que chaque mode a de particulier, pour la fiche d'une map (combien de notes de chaque sorte) et pour l'écran des résultats
// (ce qui a été réussi, sorte par sorte et place par place). La sorte d'une note vient du tutoriel (tuto.js), sauf où les résultats demandent mieux.
import { TUTO } from '../tuto.js';

const M = '#8fdcc6', L = '#b79cf0', S = '#efe4cf', P = '#e8a0c8', O = '#ffb27a', B = '#6fb6ff';
const NOMS = {
  orbe: {circle: ['Cercles', L], slide: ['Sliders', M], spin: ['Spinners', S]},
  touches: {tap: ['Notes', L], hold: ['Notes longues', M]},
  tambour: {don: ['Centre', O], kat: ['Rebord', B], big: ['Grosses', S], roll: ['Roulements', M], swell: ['À remplir', L]},
  aiguillage: {L: ['À gauche', L], R: ['À droite', M], tun: ['Sous tunnel', O], loop: ['Boucles', S]},
  pulsar: {comet: ['Comètes', L], ring: ['Anneaux', S]},
  neotha: {sq: ['Carrés', L], half: ['Entre deux cases', S]},
  valse: {tile: ['Dalles', L], tw: ['Changements de sens', S]},
  cavale: {high: ['En l\'air', L], low: ['Au sol', O], hold: ['Rubans', M]},
  orbites: {out: ['Vers l\'extérieur', S], in: ['Vers le soleil', B], moon: ['Astéroïdes', L], rev: ['Étoiles rouges', '#ff8a80'], dbl: ['Étoiles doubles', M]},
  forge: {mid: ['Au milieu', S], L: ['À gauche', L], R: ['À droite', O], hold: ['Notes longues', M]},
  prisme: {gem: ['Gemmes', L], hold: ['Rayons', M]},
  ricochet: {L: ['Gong gauche', L], R: ['Gong droit', O], hold: ['Résonances', M]},
  sillage: {ring: ['Anneaux', L], gate: ['Portes', S], wind: ['Courants', M], dive: ['Piqués', B]},
  liane: {swing: ['Balancements', L], tour: ['Tours complets', M], lamp: ['Lanternes', O]},
  titan: {O: ['Pour frapper', O], A: ['Pour parer', L], N: ['Pour charger', M], act: ['Bons choix', S]},
};
const long = n => (n.end ?? n.t) > n.t + .05;
const SORTE = {
  aiguillage: n => n.kind === 'loop' ? 'loop' : n.inv || n.tun ? 'tun' : n.lane ? 'R' : 'L',
  neotha: n => n.gx % 1 || n.gy % 1 ? 'half' : 'sq',
  valse: n => n.tw ? 'tw' : 'tile',
  ricochet: n => long(n) ? 'hold' : n.lane ? 'R' : 'L',
  sillage: n => n.lane === 4 ? 'gate' : n.kind === 'dive' ? 'dive' : long(n) ? 'wind' : 'ring',
};
const sorte = gm => SORTE[gm] || TUTO[gm].cl;
// les notes de chaque sorte : [[nom, couleur, nombre]], seulement celles que la map contient
export function sortes(gm, notes) {
  const f = sorte(gm), n = {}; for (const x of notes) { const k = f(x); n[k] = (n[k] || 0) + 1; }
  return Object.entries(NOMS[gm]).filter(([k]) => n[k]).map(([k, [nom, col]]) => [nom, col, n[k]]);
}
export const consignes = gm => TUTO[gm].caps.map(([k, t]) => [t, NOMS[gm][k]?.[1] || S]);

// les places d'un mode : [nom, x, y, largeur, hauteur] en % du dessin, et la place d'une note
const ronde = (noms) => noms.map((n, i) => { const a = i / noms.length * Math.PI * 2; return [n, 50 + Math.cos(a) * 38 - 11, 50 + Math.sin(a) * 36 - 12, 22, 24]; });
const grille = (noms) => noms.map((n, i) => [n, (i % 3) * 33.4, Math.floor(i / 3) * 34, 31.5, 31]);
const cote = (g, d) => [[g, 0, 12, 48.5, 76], [d, 51.5, 12, 48.5, 76]];
const NEUF = grille(Array(9).fill(''));
const PLACES = {
  orbe: {titre: 'Ta précision sur le terrain', cases: () => NEUF, ou: n => Math.min(2, Math.max(0, Math.floor(n.x / 256 * 3))) + 3 * Math.min(2, Math.max(0, Math.floor(n.y / 192 * 3)))},
  touches: {titre: 'Ta précision, colonne par colonne', cases: K => Array.from({length: K}, (_, i) => [String(i + 1), i * 100 / K, 0, 100 / K - 1.5, 100]), ou: n => n.lane},
  tambour: {titre: 'Ta précision sur la peau', cases: () => [['Rebord', 0, 0, 100, 46], ['Centre', 18, 54, 64, 46]], ou: n => n.kind === 'hit' ? (n.kat ? 0 : 1) : null},
  aiguillage: {titre: 'Ta précision aux aiguillages', cases: () => cote('Gauche', 'Droite'), ou: n => n.lane < 2 ? n.lane : null},
  pulsar: {titre: 'Ta précision autour du bouclier', cases: () => [...ronde(Array(8).fill('')), ['Anneaux', 34, 36, 32, 28]], ou: n => n.lane},
  neotha: {titre: 'Ta précision sur la grille', cases: () => NEUF, ou: n => Math.round(n.gx) + 3 * Math.round(n.gy)},
  valse: {titre: 'Ta précision au fil de la danse', quarts: ['Début', '2e quart', '3e quart', 'Fin']},
  cavale: {titre: 'Ta précision sur les deux voies', cases: () => [['En l\'air', 0, 0, 100, 46], ['Au sol', 0, 54, 100, 46]], ou: n => n.lane},
  orbites: {titre: 'Ta précision, orbite par orbite', cases: () => [['Orbite proche', 0, 0, 100, 30], ['Orbite du milieu', 0, 35, 100, 30], ['Orbite lointaine', 0, 70, 100, 30]], ou: n => n.to},
  forge: {titre: 'Ta précision, acte par acte', quarts: ['La lame', 'La garde', 'Le pommeau']},
  prisme: {titre: 'Ta précision autour du cristal', cases: () => [['Gauche', 0, 30, 31, 40], ['Bas', 34.5, 60, 31, 40], ['Haut', 34.5, 0, 31, 40], ['Droite', 69, 30, 31, 40]], ou: n => n.lane},
  ricochet: {titre: 'Ta précision sur les deux gongs', cases: () => cote('Gauche', 'Droite'), ou: n => n.lane},
  sillage: {titre: 'Ta précision, altitude par altitude', cases: () => [0, 1, 2, 3].map(l => ['Altitude ' + (l + 1), 0, (3 - l) * 25.5, 100, 23.5]), ou: n => n.lane < 4 ? n.lane : null},
  liane: {titre: 'Ta précision au-dessus de la ville', quarts: ['Soir', 'Nuit', 'Pluie', 'Aube']},
  titan: {titre: 'Ta précision, geste par geste', cases: () => [['Parer', 0, 12, 31.5, 76], ['Frapper', 34, 12, 31.5, 76], ['Charger', 68, 12, 31.5, 76]], ou: n => ({A: 0, O: 1, N: 2})[n.it] ?? null},
};
// La partie jouée, sorte par sorte et place par place. hist = [[instant, 3 parfait · 2 ou 1 réussi · 0 raté]], hl = la voie de chaque jugement (même ordre).
export function bilan(gm, notes, hist, hl, K) {
  const f = sorte(gm), P = PLACES[gm], by = new Map(), key = (t, l) => Math.round(t * 1000) + '|' + (l | 0);
  const put = (t, l, n) => { const k = key(t, l); by.has(k) ? by.get(k).push(n) : by.set(k, [n]); };
  for (const n of notes) { put(n.t, n.lane, n); if (n.hold) put(n.end, n.lane, n); }
  const a = notes[0]?.t ?? 0, b = notes.at(-1)?.t ?? 1, q = P.quarts?.length, cases = q ? P.quarts.map((n, i) => [n, i * 100 / q, 12, 100 / q - 1.5, 76]) : P.cases(K);
  const ou = q ? n => Math.min(q - 1, Math.max(0, Math.floor((n.t - a) / Math.max(.01, b - a) * q))) : P.ou;
  const K2 = {}, C = cases.map(() => [0, 0]);  // pour chaque sorte [parfaits, réussis, total] ; pour chaque place [points, total]
  (hist || []).forEach(([t, v], i) => {
    const l = by.get(key(t, hl?.[i])), n = (l?.length > 1 ? l.shift() : l?.[0]) || (gm === 'aiguillage' ? {t, kind: 'loop', lane: 2} : gm === 'titan' ? {t, it: 'act', lane: 3} : null); if (!n) return;  // les boucles de Rails et les choix de Titan sont gardés à part des notes
    const s = K2[f(n)] ??= [0, 0, 0]; s[2]++; if (v) s[1]++; if (v === 3) s[0]++;
    const c = C[ou(n)]; if (c) { c[1]++; c[0] += v === 3 ? 1 : v ? .5 : 0; }
  });
  return {titre: P.titre, places: cases.map((c, i) => [...c, C[i][1] ? C[i][0] / C[i][1] : null]),
    sortes: Object.entries(NOMS[gm]).filter(([k]) => K2[k]).map(([k, [nom, col]]) => ({nom, col, parfaits: K2[k][0], reussis: K2[k][1], total: K2[k][2]}))};
}
// la densité de la map : combien de notes à chaque moment (de 0 à 1), et les notes par seconde
export function densite(notes, len, N) {
  // chaque note compte dans les barres voisines (moins de 1,4 s autour) : une vraie courbe, pas des marches de 0, 1 ou 2 notes. 0 : une pause de la map
  const d = new Array(N).fill(0), L = Math.max(1, len), R = 1.4; for (const n of notes) for (let i = Math.max(0, Math.floor((n.t - R) / L * N)), k; i < N && (k = (i + .5) / N * L - n.t) < R; i++) if (k > -R) d[i] += 1 - Math.abs(k) / R;
  const m = Math.max(1, ...d); return {d: d.map(v => v / m), nps: notes.length / Math.max(1, (notes.at(-1)?.t ?? 1) - (notes[0]?.t ?? 0))};
}

{ // la courbe : pleine là où les notes sont serrées, vide dans une pause
  const D = densite([1, 1.2, 1.4, 1.6, 8].map(t => ({t})), 10, 20).d; console.assert(D[2] > .9 && D[10] === 0 && D[16] > 0 && D[16] < .5, 'densite', D);
}
{ // contrôles : chaque sorte du tutoriel a un nom, et le bilan compte tout au bon endroit
  for (const gm in NOMS) console.assert(PLACES[gm] && (SORTE[gm] || TUTO[gm].caps.every(([k]) => NOMS[gm][k])), 'fiche', gm);
  const r = bilan('ricochet', [{t: 1, end: 1, lane: 0}, {t: 2, end: 2, lane: 1}, {t: 3, end: 4, lane: 1, hold: true}], [[1, 3], [2, 0, 0], [3, 2], [4, 3]], [0, 1, 1, 1]);
  console.assert(r.sortes.map(s => s.parfaits + '/' + s.reussis + '/' + s.total).join() === '1/1/1,0/0/1,1/2/2' && r.places[0][5] === 1 && r.places[1][5] === .5, 'bilan', r);
  console.assert(bilan('aiguillage', [{t: 1, end: 1, lane: 0}], [[5, 3]], [2]).sortes[0].nom === 'Boucles', 'bilan : boucles');
}
