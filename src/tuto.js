// Les tutoriels : une map du jeu jouée lentement, où chaque geste du mode arrive seul, annoncé par une consigne
// juste avant sa première note (comme la map d'apprentissage d'osu!). Rien n'est enregistré (ni score, ni record).
// La map : les notes d'un morceau du jeu, éclaircies (au moins 1,1 s entre deux au début, 0,55 s à la fin),
// la première de chaque geste toujours gardée ; 50 secondes de jeu environ.

// les gestes de chaque mode : [geste, consigne] dans l'ordre où on les apprend ; geste(n) dit lequel est une note
const G = (cl, caps, fill, fin) => ({cl, caps, fill, fin});  // fill : complète une map à qui il manque des gestes ; fin : prépare la dernière partie, annoncée par la dernière consigne
export const TUTO = {
  orbe: G(n => n.kind === 'slide' ? 'slide' : n.kind === 'spin' ? 'spin' : 'circle', [
    ['circle', 'Un cercle : clique dessus (ou Z, X) quand l\'anneau qui se resserre le touche'],
    ['slide', 'Un slider : clique, puis garde le bouton et suis la bille jusqu\'au bout'],
    ['spin', 'Un spinner : garde le bouton et tourne vite autour du centre']]),
  touches: G(n => (n.end ?? n.t) > n.t + .05 ? 'hold' : 'tap', [
    ['tap', 'Une note : appuie sur la touche de sa colonne quand elle touche la ligne'],
    ['hold', 'Une note longue : appuie au début et garde la touche jusqu\'au bout']]),
  tambour: G(n => n.kind === 'roll' ? 'roll' : n.kind === 'swell' ? 'swell' : n.big ? 'big' : n.kat ? 'kat' : 'don', [
    ['don', 'Une note rouge : le centre du tambour, F ou J, quand elle arrive dans le cercle'],
    ['kat', 'Une note bleue : le rebord, D ou K'],
    ['big', 'Une grosse note : les deux touches de sa couleur en même temps'],
    ['roll', 'Un roulement : frappe le plus de coups possible jusqu\'à sa fin'],
    ['swell', 'Une note à remplir : frappe vite, en alternant, jusqu\'à ce qu\'elle soit pleine']], L => {
    // une map sans rebord, grosse note, roulement ou note à remplir dans sa première minute : on les fabrique avec des notes rouges
    const t0 = L[0].t, cl = TUTO.tambour.cl, has = k => L.some(n => n.t - t0 < 60 && cl(n) === k);
    for (const [k, dt] of [['kat', 8], ['big', 16], ['roll', 26], ['swell', 36]]) {
      if (has(k)) continue;
      const n = L.find(n => n.t >= t0 + dt && cl(n) === 'don'); if (!n) continue;
      if (k === 'kat' || k === 'big') { n[k] = true; continue; }
      Object.assign(n, {kind: k, len: k === 'roll' ? 1.6 : 2, big: false}); if (k === 'swell') n.need = 8;
      for (let i = L.length - 1; i >= 0; i--) if (L[i].t > n.t && L[i].t < n.t + n.len + .6) L.splice(i, 1);  // le temps de la finir
    }
    return L;
  }),
  aiguillage: G(n => n.lane ? 'R' : 'L', [
    ['L', 'Une note à gauche : ← (ou D, F) au moment où elle arrive'],
    ['R', 'Une note à droite : → (ou J, K) ; dans une boucle dorée, tiens Espace (ou ↑) jusqu\'à la sortie'],
    ['tun', 'Dans un tunnel, les commandes sont inversées : ← pour la droite, → pour la gauche']], list => list, out => { const L = out.slice(-6); for (const n of L) n.tun = true; return L; }),  // les 6 dernières notes sous un tunnel
  pulsar: G(n => n.lane === 8 ? 'ring' : 'comet', [
    ['comet', 'Une comète : tourne le bouclier vers elle, à la souris (ou ← →)'],
    ['ring', 'Un anneau : Espace (ou F, J) quand il touche le cercle']]),
  neotha: G(() => 'sq', [
    ['sq', 'Un carré arrive sur la grille : mets le curseur dedans, à la souris, avant qu\'il arrive']]),
  valse: G(() => 'tile', [
    ['tile', 'N\'importe quelle touche quand l\'astre qui tourne passe sur la dalle qui brille']]),
  cavale: G(n => (n.end ?? n.t) > n.t + .05 ? 'hold' : n.lane ? 'low' : 'high', [
    ['high', 'En l\'air : J, K ou ↑ au moment où l\'obstacle arrive'],
    ['low', 'Au sol : F, D ou ↓'],
    ['hold', 'Une note longue : garde la touche jusqu\'au bout']]),
  orbites: G(n => n.kind === 'rev' ? 'rev' : n.kind === 'moon' ? 'moon' : n.kind === 'dbl1' || n.kind === 'dbl2' ? 'dbl' : n.lane ? 'out' : 'in', [
    ['out', 'Étoile dorée : ↑ (ou J, K) quand la planète arrive dessus, pour sauter vers l\'extérieur'],
    ['in', 'Étoile bleue : ↓ (ou F, D), pour sauter vers le soleil'],
    ['moon', 'Un astéroïde : Espace pour lancer la lune'],
    ['rev', 'Étoile rouge : les deux touches ensemble, le sens s\'inverse'],
    ['dbl', 'Étoile double : deux appuis rapides']]),
  forge: G(n => (n.end ?? n.t) > n.t + .05 ? 'hold' : n.lane === 1 ? 'L' : n.lane === 2 ? 'R' : 'mid', [
    ['mid', 'Acte I : n\'importe quelle touche, quand le marteau doit frapper'],
    ['hold', 'Une note longue : garde la touche jusqu\'au bout'],
    ['L', 'Le marteau à gauche : ← (ou D, F)'],
    ['R', 'Le marteau à droite : → (ou J, K)']]),
  prisme: G(n => (n.end ?? n.t) > n.t + .05 ? 'hold' : 'gem', [
    ['gem', 'Tourne le cristal (← →) pour que son ouverture soit face à la gemme quand elle arrive'],
    ['hold', 'Une gemme longue : garde l\'ouverture face à elle jusqu\'au bout']]),
  ricochet: G(n => (n.end ?? n.t) > n.t + .05 ? 'hold' : n.lane ? 'R' : 'L', [
    ['L', 'Le gong de gauche : ← (ou D, F) quand la balle le touche'],
    ['R', 'Le gong de droite : → (ou J, K)'],
    ['hold', 'Une note longue : garde la touche jusqu\'au bout']]),
  sillage: G(n => n.lane === 4 ? 'gate' : n.kind === 'dive' ? 'dive' : (n.end ?? n.t) > n.t + .05 ? 'wind' : 'ring', [
    ['ring', 'Passe dans les anneaux : ↑ ↓, 1 à 4 ou la souris pour changer d\'altitude'],
    ['wind', 'Un courant d\'air : reste à son altitude jusqu\'au bout'],
    ['dive', 'Un courant en pente : entre à son altitude, puis appuie sur l\'altitude d\'arrivée et reste-y'],
    ['gate', 'Une porte d\'énergie : Espace pour le turbo']]),
  liane: G(n => n.kind === 'tour' ? 'tour' : (n.end ?? n.t) > n.t + .05 ? 'swing' : 'lamp', [
    ['swing', 'Une fleur : appuie sur le repère menthe, garde, puis lâche sur le repère crème'],
    ['tour', 'Une longue liane : garde pendant tout le tour, et lâche au même endroit'],
    ['lamp', 'Une lanterne : un appui court pour rebondir dessus']]),
  titan: G(n => n.it, [
    ['O', 'Le monstre est à découvert : joue toute la phrase avec → (ou J, K) pour le frapper'],
    ['A', 'Il va attaquer : joue la phrase avec ← (ou D, F) pour parer'],
    ['N', 'Il est fermé : joue la phrase avec Espace (ou G, H) pour charger ton prochain coup']]),
};
export const TUTO_END = 'Bravo, tu connais tous les gestes de ce mode';

// la map du tutoriel : list (les notes du mode, triées) → {list, caps: [{a, b, text}], end} ; null si le mode n'a pas de tutoriel
export function tutoMake(gm, list) {
  const T = TUTO[gm]; if (!T || !list?.length) return null;
  if (T.fill) list = T.fill(list.map(n => ({...n})));
  // les notes à moins de 0,2 s font un seul coup (les accords, les doubles) : gardées ou retirées ensemble
  const units = []; for (const n of list) { const u = units.at(-1); if (u && n.t - u[0].t < .2) u.push(n); else units.push([n]); }
  const order = T.caps.map(c => c[0]), present = new Set(), seen = new Set(), out = [], caps = [], t0 = units[0][0].t, span = 50; let last = -9, lastIntro = -9;
  const heads = units.map(u => [u[0].t, T.cl(u[0])]); for (const h of heads) present.add(h[1]); const next = (o, t) => heads.find(h => h[0] > t && h[1] === o)?.[0];  // la prochaine fois qu'un geste arrive
  const allSeen = (t) => order.every(o => seen.has(o) || (next(o, t) ?? 999) > t0 + 90);  // un geste qui ne revient pas à temps ne retient pas la fin
  for (const u of units) {
    const t = u[0].t, q = Math.min(1, (t - t0) / span), gap = 1.1 - q * .55, k = T.cl(u[0]), fresh = !seen.has(k), at = order.indexOf(k);
    if (t - t0 > 90 || (t - t0 > span + 4 && allSeen(t))) break;  // 50 s, ou plus tant qu'un geste du morceau n'a pas été montré
    // un nouveau geste : seulement quand ceux d'avant (dans la liste) ont été montrés, et avec le temps de lire sa consigne
    if (fresh && (at < 0 || !order.slice(0, at).every(o => seen.has(o) || !present.has(o)))) continue;
    // un geste à montrer arrive dans moins de 2,6 s : plus de notes ordinaires d'ici là, le trou laisse lire sa consigne
    const ok = (j) => order.slice(0, j).every(o => seen.has(o) || !present.has(o)), pending = order.some((o, j) => !seen.has(o) && ok(j) && (next(o, t - .01) ?? 99) - t < 2.6);
    if (!fresh && pending && t - lastIntro > 3) continue;
    if (t - last < (fresh ? 2.2 : gap)) continue;
    const e = Math.max(...u.map(n => n.end ?? n.t)); if (fresh) { seen.add(k); lastIntro = t; caps.push({a: Math.max(t0 - 2.5, t - 2.2), b: e + .6, text: T.caps[order.indexOf(k)][1]}); }
    out.push(...u); last = e;
  }
  const fin = out.length > 12 && T.fin?.(out); if (fin) caps.push({a: fin[0].t - 2.2, b: fin[0].t, text: T.caps.at(-1)[1]});
  const end = Math.max(...out.map(n => n.end ?? n.t));
  caps.push({a: end + .4, b: end + 3.5, text: TUTO_END});
  // chaque consigne reste à l'écran jusqu'à la suivante (le temps de la lire) ; la première dès le début du morceau
  caps[0].a = -99; for (let i = 0; i + 1 < caps.length; i++) caps[i].b = Math.max(caps[i].b, caps[i + 1].a);
  return {list: out, caps, end: end + 4};
}
{ // contrôle : 400 notes serrées (dont des longues) → moins de notes, des écarts lisibles, les consignes dans l'ordre, la première dès le début
  const L = Array.from({length: 400}, (_, i) => ({t: 1 + i * .25, end: i % 9 === 0 ? 1.5 + i * .25 : undefined, lane: i % 4, hold: i % 9 === 0}));
  const T = tutoMake('touches', L), gap = T && Math.min(...T.list.slice(1).map((n, i) => n.t - T.list[i].t).filter(g => g > .2));
  console.assert(T && T.list.length < 120 && gap >= .5 && T.caps[0].a < 0 && T.caps.every((c, i) => !i || c.a >= T.caps[i - 1].a) && T.caps.at(-1).text === TUTO_END, 'tutoMake', T?.list.length, gap);
}
{ // contrôle : une map taiko de notes rouges seulement → le tutoriel montre quand même les 5 gestes, dans l'ordre
  const L = Array.from({length: 300}, (_, i) => ({t: 1 + i * .3, kind: 'hit', kat: false, big: false, sv: 1, bl: .5}));
  const T = tutoMake('tambour', L), ks = T && [...new Set(T.list.map(TUTO.tambour.cl))];
  console.assert(T && ks.join() === 'don,kat,big,roll,swell' && T.caps.length === 6 && L.every(n => n.kind === 'hit'), 'tutoMake tambour', ks);
}
{ // contrôle : Rails finit par un tunnel de 6 notes, annoncé avant, et sans tunnel ailleurs
  const T = tutoMake('aiguillage', Array.from({length: 300}, (_, i) => ({t: 1 + i * .3, lane: i % 2}))), k = T?.list.findIndex(n => n.tun);
  console.assert(T && k === T.list.length - 6 && T.caps.length === 4 && T.caps[2].a < T.list[k].t && T.caps[1].b <= T.caps[2].b, 'tutoMake tunnel', k, T?.caps);
}
