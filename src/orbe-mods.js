// Les mods : leur liste, leurs exclusions, leurs multiplicateurs, et la musique étirée sans changer la hauteur. Sorti de legacy.js.
import { MODE_MOD_LIST, MODE_EXCL } from './mods-modes.js';
import { obStats, obVarStyle, obClamp } from './carte.js';

export function makeMods(depuis) {
  const {etat, $, gstore} = depuis;

// les mods, comme dans osu! : [nom, effet, multiplicateur des points]
// DT et HT gardent la hauteur de la musique (étirée d'avance, comme osu!) ; NC et DC la changent avec la vitesse
function obWsola(chs, rate) {
  const N = 1024, Ho = N / 2, Hi = Ho * rate, tol = 256, L = chs[0].length, n = Math.ceil(L / rate) + N, out = chs.map(() => new Float32Array(n));
  const mono = chs.length === 1 ? chs[0] : Float32Array.from(chs[0], (v, i) => (v + chs[1][i]) / 2), w = Float32Array.from({length: N}, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  let prev = 0;
  for (let k = 0, op = 0; op + N <= n; k++, op += Ho) {
    let p = Math.round(k * Hi); if (p + N >= L) break;
    if (k) {
      const nat = prev + Ho, sc = (q, st) => { let s = 0; for (let i = 0; i < Ho; i += st) s += mono[nat + i] * mono[q + i]; return s; };
      let best = -Infinity, bp = p;
      for (let d = -tol; d <= tol; d += 8) { const q = p + d; if (q >= 0 && q + N < L) { const s = sc(q, 4); if (s > best) { best = s; bp = q; } } }
      const c = bp; best = -Infinity;
      for (let d = -7; d <= 7; d++) { const q = c + d; if (q >= 0 && q + N < L) { const s = sc(q, 2); if (s > best) { best = s; bp = q; } } }
      p = bp;
    }
    for (let c = 0; c < chs.length; c++) { const x = chs[c], y = out[c]; for (let i = 0; i < N; i++) y[op + i] += x[p + i] * w[i]; }
    prev = p;
  }
  return out;
}
{ // contrôle : un la (440 Hz) joué ×1,5 reste un la, et dure 1,5 fois moins
  const sr = 44100, x = Float32Array.from({length: sr}, (_, i) => Math.sin(2 * Math.PI * 440 * i / sr)), [y] = obWsola([x], 1.5), a = 4000, b = 24000; let z = 0;
  for (let i = a; i < b; i++) if (y[i - 1] < 0 && y[i] >= 0) z++;
  console.assert(Math.abs(z / ((b - a) / sr) - 440) < 12 && Math.abs(y.length - Math.ceil(sr / 1.5) - 1024) < 2, 'obWsola', z);
}
const obStretched = new Map();
function obStretch(key, buf, rate) {
  if (rate === 1 || !buf) return buf; const k = key + '@' + rate; if (obStretched.has(k)) return obStretched.get(k);
  const chs = Array.from({length: Math.min(2, buf.numberOfChannels)}, (_, c) => buf.getChannelData(c)), out = obWsola(chs, rate), b = etat.rhCtx.createBuffer(out.length, out[0].length, buf.sampleRate);
  out.forEach((d, c) => b.copyToChannel(d, c)); if (obStretched.size > 3) obStretched.delete(obStretched.keys().next().value); obStretched.set(k, b); return b;
}
const OB_MODS = [['EZ', 'Facile : orbes plus grands et plus lents, précision et vie plus douces', .5], ['NF', 'Sans échec : la vie vide ne fait pas perdre', .5],
  ['HT', 'Ralenti : le morceau à 75 %', .3], ['HR', 'Dur : orbes plus petits et plus rapides, précision et vie plus sévères, terrain retourné', 1.06],
  ['DT', 'Accéléré : le morceau à 150 %', 1.12], ['NC', 'Nightcore : comme DT, la musique plus aiguë', 1.12], ['DC', 'Daycore : comme HT, la musique plus grave', .3], ['HD', 'Caché : pas de cercle d\'approche, les orbes s\'effacent avant le bon moment', 1.06], ['FL', 'Lampe : on ne voit qu\'autour du curseur', 1.12],
  ['SD', 'Mort subite : un seul raté et la partie est perdue', 1], ['PF', 'Perfection : tout ce qui n\'est pas un 300 fait perdre', 1],
  ['RX', 'Relax : pas besoin de cliquer, il suffit de viser (pas de pp)', .1], ['AP', 'Pilote : le curseur bouge tout seul, tu cliques (pas de pp)', .1],
  ['AT', 'Auto : regarde le jeu jouer tout seul (rien n\'est enregistré)', 1],
  ['TC', 'Traçable : les orbes sont invisibles, seuls leurs cercles d\'approche et les glissières se voient', 1], ['BL', 'Stores : des stores se ferment sur l\'écran quand la vie baisse', 1.12],
  ['ST', 'Suivi strict : lâcher une glissière en route la rate en entier', 1], ['AC', 'Défi de précision : la partie est perdue sous 90 % de précision', 1],
  ['TP', 'Tir sur cible : la map devient des orbes seuls posés au hasard, sur son rythme', .1], ['DA', 'Réglage libre : choisis toi-même la taille, l\'approche, la précision et la vie', .5],
  ['CL', 'Classique : rater un tic de glissière ne casse plus le combo, comme dans l\'ancien osu!', .96], ['RD', 'Hasard : chaque objet garde sa distance au précédent mais part dans une autre direction', 1],
  ['MR', 'Miroir : le terrain retourné de gauche à droite', 1], ['AL', 'Alterné : jamais deux fois de suite la même touche', 1], ['SG', 'Une touche : une seule touche pour toute la map (on peut changer pendant une pause du morceau)', 1],
  ['CN', 'Cinéma : seulement la vidéo, le storyboard et la musique, le jeu joue tout seul (rien n\'est enregistré)', 1], ['SO', 'Toupies auto : les toupies tournent toutes seules', .9],
  ['TR', 'Transformation : les orbes arrivent en tournant autour du centre', 1], ['WG', 'Tremblote : les orbes gigotent jusqu\'au bon moment', 1], ['SI', 'Tourbillon : les orbes arrivent en tournant et en grandissant', 1],
  ['GR', 'Grandir : les orbes grandissent en approchant', 1], ['DF', 'Dégonfler : les orbes rétrécissent en approchant', 1], ['WU', 'Accélération : le morceau accélère peu à peu jusqu\'à 150 %', 1],
  ['WD', 'Ralentissement : le morceau ralentit peu à peu jusqu\'à 75 %', 1], ['BR', 'Tonneau : tout le terrain tourne lentement', 1], ['AD', 'Approche différente : les cercles d\'approche partent de bien plus loin', 1],
  ['MU', 'Muet : la musique monte avec le combo (pleine à 100), un métronome bat la mesure', 1], ['NS', 'Sans viseur : le curseur s\'efface quand le combo monte', 1],
  ['MG', 'Aimanté : les orbes viennent vers le curseur', .5], ['RP', 'Repoussé : les orbes fuient le curseur', 1], ['AS', 'Vitesse adaptée : le morceau accélère quand tu joues bien, ralentit quand tu rates', .5],
  ['FR', 'Image figée : tous les orbes d\'un combo apparaissent ensemble', 1], ['BU', 'Bulles : un orbe touché s\'envole comme une bulle', 1], ['SY', 'Synesthésie : la couleur des orbes suit leur place dans la mesure', .8],
  ['DP', 'Profondeur : les orbes arrivent du fond de l\'écran', 1], ['BM', 'Éclosion : le curseur grandit avec le combo', 1], ['TD', 'Écran tactile : pour jouer au doigt (les pp de visée comptent moins)', 1],
  ...MODE_MOD_LIST];  // ceux qui n'existent que dans un mode
// les mods sans pp (comme dans osu!lazer, ils ne sont pas classés)
const OB_UNRANKED = ['TP', 'DA', 'RD', 'AL', 'SG', 'CN', 'TR', 'WG', 'SI', 'GR', 'DF', 'WU', 'WD', 'BR', 'AD', 'MG', 'RP', 'AS', 'FR', 'BU', 'SY', 'DP', 'BM'];
// les couleurs de Synesthésie : la place dans la mesure (1/1, 1/2, 1/4, 1/8, 1/3, 1/6, le reste), comme l'éditeur d'osu!
const OB_SY = ['#ffffff', '#ff4a5a', '#4a8cff', '#ffd84a', '#b46cff', '#ff7ad9', '#9a9a9a'];
const OB_EXCL = {EZ: ['HR'], HR: ['EZ'], HT: ['DT', 'NC', 'DC'], DT: ['HT', 'NC', 'DC'], NC: ['DT', 'HT', 'DC'], DC: ['DT', 'HT', 'NC'], NF: ['SD', 'PF', 'AT'], SD: ['NF', 'PF', 'RX', 'AP', 'AT'], PF: ['NF', 'SD', 'RX', 'AP', 'AT'],
  RX: ['AP', 'AT', 'SD', 'PF'], AP: ['RX', 'AT', 'SD', 'PF'], AT: ['NF', 'SD', 'PF', 'RX', 'AP'],
  DA: ['EZ', 'HR'], TP: ['RD', 'SO'], AL: ['SG', 'AT', 'CN', 'RX'], CN: ['NF', 'SD', 'PF', 'RX', 'AP', 'AT', 'AL', 'SG', 'MG', 'RP'], TC: ['HD'], NS: ['BM'],
  GR: ['DF', 'SI', 'DP'], DF: ['SI', 'DP'], SI: ['DP'], DP: ['TR', 'MG', 'RP'], TR: ['WG', 'MG', 'RP'], WG: ['MG', 'RP'], MG: ['RP', 'AT', 'AP'], RP: ['AT', 'AP'],
  WU: ['WD', 'AS', 'HT', 'DT', 'NC', 'DC'], WD: ['AS', 'HT', 'DT', 'NC', 'DC'], AS: ['HT', 'DT', 'NC', 'DC'], ...MODE_EXCL};
for (const [m, L] of Object.entries(OB_EXCL)) for (const x of L) if (!(OB_EXCL[x] ??= []).includes(m)) OB_EXCL[x].push(m);  // chaque exclusion vaut dans les deux sens
console.assert(OB_EXCL.WD.includes('WU') && OB_EXCL.HD.includes('TC') && OB_MODS.length === 47 + MODE_MOD_LIST.length && new Set(OB_MODS.map(m => m[0])).size === OB_MODS.length, 'mods de lazer');
etat.obModSet = new Set();
const obHdFd = n => obHdOn(n) && $('obHdFade').value !== '1';  // le fondu de Caché ; réglé sur « cercles seulement », les notes restent visibles
const obHdOn = n => obMod('HD') && !(n && n === etat.rh?.notes?.[0] && $('obHdFirst').value === '1');
const obRate = () => obMod('DT') ? (+$('obDtRate').value || 150) / 100 : obMod('HT') ? (+$('obHtRate').value || 75) / 100 : 1;  // la vitesse réglable, comme les mods de lazer
const obMod = m => etat.obModSet.has(m) || (m === 'AT' && etat.obModSet.has('CN')) || (m === 'DT' && etat.obModSet.has('NC')) || (m === 'HT' && etat.obModSet.has('DC')), obModTxt = () => OB_MODS.map(m => m[0]).filter(m => etat.obModSet.has(m)).join(''), obModMult = () => OB_MODS.reduce((k, m) => k * (etat.obModSet.has(m[0]) ? m[2] : 1), 1), obModMultOf = s => (String(s).match(/../g) || []).reduce((k, c) => k * (OB_MODS.find(m => m[0] === c)?.[2] ?? 1), 1);
function obStatsM(diff, len) {  // les réglages du niveau avec les mods : EZ les divise par deux, HR les multiplie par 1,4 (la taille par 1,3), jamais plus de 10
  let O = etat.rh?.info?.osu, s0 = obStats(diff, len, etat.rh?.info && obVarStyle(etat.rh.info.key), etat.rh?.notes && etat.rh.diff === diff ? etat.rh.baseStars : null), s = O ? {...s0, ...O, st: {...s0.st, name: O.sy || 'osu!'}} : s0, f = obMod('HR') ? 1.4 : obMod('EZ') ? .5 : 1, cs = obClamp(s.cs * (obMod('HR') ? 1.3 : obMod('EZ') ? .5 : 1), 0, 10);
  let ar = obClamp(s.ar * f, 0, 10), od = obClamp(s.od * f, 0, 10), hp = obClamp((O ? O.hp : obClamp(2 + s.lv * .55 + s.st.od, 2, 9)) * f, 0, 10);
  if (obMod('DA')) { const D = gstore('orbeDA', {}); [cs, ar, od, hp] = [D.cs ?? cs, D.ar ?? ar, D.od ?? od, D.hp ?? hp].map(v => obClamp(v, 0, 11)); }  // Réglage libre : tes valeurs à la place de celles de la map
  return {...s, cs, ar, od, hp, r: Math.max(6, Math.round(27.2 - 2.24 * cs)), pre: (ar < 5 ? 1800 - 120 * ar : 1200 - 150 * (ar - 5)) / 1000, pk: .045 / ((80 - 6 * od) / 1000)};
}
console.assert(obStatsM('normal', 100).r === obStats('normal', 100).r, 'obStatsM');
function obGrade(c, n, acc) {  // les notes d'osu! : SS sans faute, S au-dessus de 90 % de 300 sans raté (et presque pas de 50), puis A, B, C, D
  const r3 = c.PARFAIT / Math.max(1, n), r5 = c.OK / Math.max(1, n), m = c['RATÉ'];
  return acc >= 1 ? 'SS' : r3 > .9 && r5 < .01 && !m ? 'S' : r3 > .8 && !m || r3 > .9 ? 'A' : r3 > .7 && !m || r3 > .8 ? 'B' : r3 > .6 ? 'C' : 'D';
}
console.assert(obGrade({PARFAIT: 10, BIEN: 0, OK: 0, 'RATÉ': 0}, 10, 1) === 'SS' && obGrade({PARFAIT: 95, BIEN: 5, OK: 0, 'RATÉ': 0}, 100, .96) === 'S'
  && obGrade({PARFAIT: 95, BIEN: 4, OK: 0, 'RATÉ': 1}, 100, .96) === 'A' && obGrade({PARFAIT: 50, BIEN: 50, OK: 0, 'RATÉ': 0}, 100, .67) === 'D', 'obGrade');

  return {obStretch, OB_MODS, OB_UNRANKED, OB_SY, OB_EXCL, obHdFd, obHdOn, obRate, obMod, obModTxt, obModMult, obModMultOf, obStatsM, obGrade};
}
