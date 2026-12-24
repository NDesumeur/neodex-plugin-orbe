// Les rangs (selon les pp), les badges et les médailles d'Orbe (calculés sur l'historique des parties), et les succès de chaque mode.
// Sorti de legacy.js.
import { OB_STYLES } from './carte.js';

export function makeMedailles(depuis) {
  const {etat, el, px, obHistStyle, $, beep} = depuis;  // obNum : lus dans C � chaque appel (d�clar�s plus bas dans legacy.js)

const OB_RANKS = [[0, 'Débutant', '#a8a0c8'], [50, 'Bronze', '#c8823a'], [200, 'Argent', '#c8d0e0'], [500, 'Or', '#ffd84a'], [1000, 'Platine', '#5affc8'], [2000, 'Diamant', '#3fe0ff'], [4000, 'Maître', '#ff4fa8'], [7000, 'Légende', '#ffffff']];
function obRank(pp) { let i = 0; while (i + 1 < OB_RANKS.length && pp >= OB_RANKS[i + 1][0]) i++; return {i, name: OB_RANKS[i][1], col: OB_RANKS[i][2], lo: OB_RANKS[i][0], next: OB_RANKS[i + 1]}; }
console.assert(obRank(0).name === 'Débutant' && obRank(600).name === 'Or' && obRank(1e6).name === 'Légende' && obRank(499.9).next[1] === 'Or', 'obRank');
function obBadge(col, marks, on = true) {  // 16 × 16 : un losange à contour sombre, un reflet, et les marques du rang en dessous
  const c = el('canvas'); c.width = c.height = 16; const q = c.getContext('2d');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 6.5); if (d < 7.5) px(q, d > 6.4 ? '#0a0814' : !on ? '#3a3058' : d < 2.5 && x < 8 && y < 7 ? '#ffffff' : col, x, y); }
  for (let k = 0; k < marks; k++) px(q, on ? col : '#3a3058', 8 - marks + k * 2, 14, 1, 2);
  return c;
}
// les médailles, par paliers comme dans osu! : bronze, argent puis or (une seule pour « Premier pas ») ; chacune mesure une valeur sur ton historique
const OB_TIER = [['Bronze', '#c8823a'], ['Argent', '#c8d0e0'], ['Or', '#ffd84a']];
const obFin = H => H.filter(h => !h.f), obModOf = (h, m) => !!(h.m || '').match(/../g)?.some(x => x === m || (m === 'DT' && x === 'NC') || (m === 'HT' && x === 'DC'));
const obMax = (L, f) => L.reduce((m, h) => Math.max(m, f(h) || 0), 0);
const OB_MEDALS = [
  ['first', 'Premier pas', [1], () => 'Finir un niveau', H => obFin(H).length],
  ['grade', 'Belles notes', [1, 2, 3], v => ['Une note A', 'Une note S', 'Une note SS'][v - 1], H => obMax(obFin(H), h => ({A: 1, S: 2, SS: 3})[h.g])],
  ['fc', 'Full combo', [1, 10, 50], v => v + ' niveau' + (v > 1 ? 'x' : '') + ' sans casser le combo', H => new Set(H.filter(h => h.F).map(h => h.k)).size],
  ['stars', 'Étoiles', [3, 5, 7], v => 'Finir un niveau de ' + v + '★', H => obMax(obFin(H), h => h.st)],
  ['acc', 'Précision', [95, 98, 99.5], v => v + ' % sur un niveau', H => obMax(obFin(H), h => h.a)],
  ['combo', 'Combo', [500, 1000, 2000], v => 'Un combo de ' + v, H => obMax(H, h => h.c)],
  ['pp', 'Performance', [50, 100, 200], v => v + ' pp en une partie', H => obMax(H, h => h.pp)],
  ['hd', 'Caché', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en HD', H => obMax(obFin(H).filter(h => obModOf(h, 'HD')), h => h.st)],
  ['hr', 'Dur', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en HR', H => obMax(obFin(H).filter(h => obModOf(h, 'HR')), h => h.st)],
  ['dt', 'Accéléré', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en DT', H => obMax(obFin(H).filter(h => obModOf(h, 'DT')), h => h.st)],
  ['fl', 'Lampe', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en FL', H => obMax(obFin(H).filter(h => obModOf(h, 'FL')), h => h.st)],
  ['levels', 'Voyageur', [10, 50, 200], v => v + ' niveaux différents finis', H => new Set(obFin(H).map(h => h.k)).size],
  ['games', 'Habitué', [50, 200, 1000], v => v + ' parties', H => H.length],
  ['time', 'Endurance', [1, 5, 20], v => v + ' h de jeu', H => H.reduce((s0, x) => s0 + (x.t || 0), 0) / 3600],
  // depuis la 1.3.6
  ['ss', 'Perfection', [1, 10, 50], v => v + ' note' + (v > 1 ? 's' : '') + ' SS', H => obFin(H).filter(h => h.g === 'SS').length],
  ['sgr', 'Série de S', [5, 25, 100], v => v + ' notes S ou mieux', H => obFin(H).filter(h => h.g === 'S' || h.g === 'SS').length],
  ['fcst', 'Combo étoilé', [3, 5, 7], v => 'Un full combo sur un niveau de ' + v + '★', H => obMax(H.filter(h => h.F), h => h.st)],
  ['ssst', 'SS étoilé', [2, 4, 6], v => 'Un SS sur un niveau de ' + v + '★', H => obMax(obFin(H).filter(h => h.g === 'SS'), h => h.st)],
  ['accst', 'Tireur d\'élite', [3, 5, 7], v => '98 % sur un niveau de ' + v + '★', H => obMax(obFin(H).filter(h => h.a >= 98), h => h.st)],
  ['legend', 'Légende', [8, 9, 10], v => 'Finir un niveau de ' + v + '★', H => obMax(obFin(H), h => h.st)],
  ['ur', 'Métronome', [-150, -100, -80], v => 'Un UR sous ' + -v + ' sur un niveau fini', H => -Math.min(999, ...obFin(H).filter(h => h.ur > 0).map(h => h.ur))],
  ['ez', 'Facile', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en EZ', H => obMax(obFin(H).filter(h => obModOf(h, 'EZ')), h => h.st)],
  ['ht', 'Ralenti', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en HT', H => obMax(obFin(H).filter(h => obModOf(h, 'HT')), h => h.st)],
  ['sd', 'Mort subite', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en SD', H => obMax(obFin(H).filter(h => obModOf(h, 'SD')), h => h.st)],
  ['pf', 'Sans faute', [2, 4, 6], v => 'Finir un niveau de ' + v + '★ en PF', H => obMax(obFin(H).filter(h => obModOf(h, 'PF')), h => h.st)],
  ['mods', 'Cocktail', [2, 3, 4], v => 'Finir un niveau avec ' + v + ' mods parmi HD, HR, DT et FL', H => obMax(obFin(H), h => ['HD', 'HR', 'DT', 'FL'].filter(m => obModOf(h, m)).length)],
  ['osu', 'Importateur', [1, 10, 50], v => v + ' map' + (v > 1 ? 's' : '') + ' osu! finie' + (v > 1 ? 's' : ''), H => new Set(obFin(H).filter(h => /^osu/.test(h.k)).map(h => h.k)).size],
  ['mine', 'Ta musique', [1, 5, 20], v => v + ' niveau' + (v > 1 ? 'x' : '') + ' de tes musiques fini' + (v > 1 ? 's' : ''), H => new Set(obFin(H).filter(h => /^rhx/.test(h.k)).map(h => h.k)).size],
  ['styles', 'Polyvalent', [3, 5, 6], v => 'Finir des niveaux de ' + v + ' styles différents', H => new Set(obFin(H).map(obHistStyle).filter(x => OB_STYLES.some(y => y.name === x))).size],
  ['streams', 'Streamer', [3, 5, 7], v => 'Finir un niveau Streams de ' + v + '★', H => obMax(obFin(H).filter(h => obHistStyle(h) === 'Streams'), h => h.st)],
  ['jumps', 'Sauteur', [3, 5, 7], v => 'Finir un niveau Sauts de ' + v + '★', H => obMax(obFin(H).filter(h => obHistStyle(h) === 'Sauts'), h => h.st)],
  ['tech', 'Technicien', [3, 5, 7], v => 'Finir un niveau Technique de ' + v + '★', H => obMax(obFin(H).filter(h => obHistStyle(h) === 'Technique'), h => h.st)],
  ['slide', 'Glisseur', [3, 5, 7], v => 'Finir un niveau Glissières de ' + v + '★', H => obMax(obFin(H).filter(h => obHistStyle(h) === 'Glissières'), h => h.st)],
  ['prec', 'Orfèvre', [3, 5, 7], v => 'Finir un niveau Précision de ' + v + '★', H => obMax(obFin(H).filter(h => obHistStyle(h) === 'Précision'), h => h.st)],
  ['expert', 'Expert', [10, 50, 200], v => v + ' niveaux Expert finis', H => obFin(H).filter(h => /expert/.test(h.k)).length],
  ['all4', 'Collectionneur', [1, 10, 50], v => v + ' chanson' + (v > 1 ? 's' : '') + ' finie' + (v > 1 ? 's' : '') + ' dans ses 4 difficultés', H => { const m = new Map(); for (const h of obFin(H)) { const x = /^rh(\d+)(facile|normal|difficile|expert)$/.exec(h.k); if (x) m.set(x[1], (m.get(x[1]) || new Set()).add(x[2])); } return [...m.values()].filter(v => v.size === 4).length; }],
  ['songs', 'Discothèque', [25, 100, 400], v => v + ' chansons différentes finies', H => new Set(obFin(H).map(h => h.n)).size],
  ['retry', 'Persévérant', [10, 25, 50], v => 'Jouer ' + v + ' fois le même niveau', H => { const m = new Map(); for (const h of H) m.set(h.k, (m.get(h.k) || 0) + 1); return Math.max(0, ...m.values()); }],
  ['fails', 'Tenace', [10, 50, 200], v => 'Perdre ' + v + ' parties (et revenir)', H => H.filter(h => h.f).length],
  ['long', 'Marathon', [180, 300, 480], v => 'Finir une partie de ' + v / 60 + ' min', H => obMax(obFin(H), h => h.t)],
  ['score', 'Score total', [1e7, 1e8, 1e9], v => depuis.obNum(v) + ' points en tout', H => obFin(H).reduce((x, h) => x + (h.s || 0), 0)],
  ['clicks', 'Cliqueur', [1e4, 1e5, 1e6], v => depuis.obNum(v) + ' clics', H => H.reduce((x, h) => x + (h.cl || 0), 0)],
  ['days', 'Assidu', [7, 30, 100], v => 'Jouer ' + v + ' jours différents', H => new Set(H.map(h => new Date(h.d).toDateString())).size],
  ['streak', 'Semaine de feu', [3, 7, 30], v => 'Jouer ' + v + ' jours de suite', H => { const D = [...new Set(H.map(h => Math.floor((h.d - new Date(h.d).getTimezoneOffset() * 6e4) / 864e5)))].sort((a, b) => a - b); let b = 0, c = 0; D.forEach((d, i) => { c = i && d === D[i - 1] + 1 ? c + 1 : 1; b = Math.max(b, c); }); return b; }],
  ['night', 'Oiseau de nuit', [1], () => 'Finir un niveau entre minuit et 5 h', H => obFin(H).filter(h => new Date(h.d).getHours() < 5).length],
  ['dawn', 'Lève-tôt', [1], () => 'Finir un niveau entre 5 h et 8 h', H => obFin(H).filter(h => (x => x >= 5 && x < 8)(new Date(h.d).getHours())).length],
  // les succès de chaque mode : des niveaux finis, et un full combo de plus en plus étoilé
  ...[['aiguillage', 'Rails', 'Chef de gare', 'Aucun déraillement'], ['pulsar', 'Aegis', 'Gardien', 'Bouclier parfait'], ['neotha', 'Focus', 'Regard fixe', 'Pleine concentration'], ['valse', 'Orbit', 'Satellite', 'Trajectoire pure'], ['cavale', 'Dash', 'Coursière', 'Livraison sans accroc'], ['orbites', 'Gravity', 'Attraction', 'Gravité parfaite'], ['forge', 'Anvil', 'Forgeron', 'Acier sans défaut'], ['prisme', 'Kaleido', 'Tailleur de cristal', 'Cristal pur'], ['ricochet', 'Echo', 'Sonneur', 'Écho parfait'], ['sillage', 'Glide', 'Planeur', 'Vol sans heurt'], ['liane', 'Swing', 'Acrobate', 'Vol parfait'], ['titan', 'Titan', 'Cœur de glace', 'Colosse invaincu'], ['touches', 'Rain', 'Averse', 'Pluie parfaite'], ['tambour', 'Thunder', 'Tambour battant', 'Coup de tonnerre']].flatMap(([gm, N, a, b]) => [
    ['m' + gm, a, [1, 10, 50], v => v === 1 ? 'Finir un niveau en ' + N : 'Finir ' + v + ' niveaux en ' + N, H => obFin(H).filter(h => h.mo === gm).length],
    ['mfc' + gm, b, [2, 4, 6], v => 'Full combo sur un niveau de ' + v + '★ en ' + N, H => obMax(H.filter(h => h.mo === gm && h.F), h => h.st)]])];
const obMedals = H => OB_MEDALS.map(([id, name, tiers, desc, val]) => { const v = val(H), tier = tiers.filter(t => v >= t).length;
  return {id, name, tiers, desc, v, tier, on: tier > 0, col: !tier ? '#3a3058' : OB_TIER[tiers.length > 1 ? tier - 1 : 2][1], next: tiers[tier]}; });
{ const M = Object.fromEntries(obMedals([{f: 0, g: 'S', st: 5.2, a: 99.1, c: 600, pp: 1, m: 'HDDT', k: 'x', t: 4000}]).map(m => [m.id, m.tier]));
  console.assert(M.first === 1 && M.grade === 2 && M.stars === 2 && M.acc === 2 && M.combo === 1 && M.hd === 2 && M.dt === 2 && M.hr === 0 && M.time === 1 && M.fc === 0, 'obMedals', JSON.stringify(M)); }
{ const d0 = new Date(2026, 0, 10, 12).getTime(), h = (k, x) => ({f: 0, g: 'S', st: 3, a: 97, c: 10, pp: 1, k, n: 'x', d: d0 + x * 864e5, t: 60, ur: 90, s: 1, cl: 5}), H = [h('rh1facile', 0), h('rh1normal', 1), h('rh1difficile', 2), h('rh1expert', 4), {...h('rh2normal', 2), f: 1}];
  const M = Object.fromEntries(obMedals(H).map(m => [m.id, m.v]));
  console.assert(M.all4 === 1 && M.streak === 3 && M.days === 4 && M.ur === -90 && M.expert === 1 && M.fails === 1 && M.retry === 1 && M.sgr === 4, 'obMedals 1.3.6', JSON.stringify(M)); }
// les sons du menu (avec leur volume) : changer de chanson, de difficulté, la note qui tombe, une médaille
function obUi(k) {
  const v = +$('obVolUi').value / 100; if (!v) return; const b = (f, d, t, sl, at = 0) => setTimeout(() => beep(f, d, t, sl, .07 * v), at);
  ({tick: () => b(880, .03, 'square'), diff: () => b(660, .05, 'triangle', 990), rand: () => b(300, .18, 'triangle', 1200), play: () => b(520, .12, 'square', 1040),
    grade: () => { b(523, .1, 'square'); b(659, .1, 'square', 0, 90); b(784, .22, 'square', 0, 180); }, low: () => { b(392, .12, 'triangle'); b(330, .2, 'triangle', 0, 120); },
    fail: () => b(330, .5, 'sawtooth', 110), medal: () => { b(988, .08, 'square'); b(1319, .25, 'square', 0, 90); }}[k] || (() => {}))();
}

  return {obRank, obBadge, OB_TIER, obFin, obMax, obMedals, obUi};
}
