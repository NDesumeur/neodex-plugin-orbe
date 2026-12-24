// Les mods propres à chaque mode : leur liste, leurs exclusions, et ceux qui changent la carte (les notes).
// Ceux qui changent les règles ou le dessin sont lus par le mode lui-même (jeux/m-*.js, G.mod), pareil dans Orbe et dans le moteur natif.
// [code, 'Nom : effet', multiplicateur des points] ; un code de deux lettres n'existe qu'une fois dans tout Orbe.
export const MODE_MODS = {
  touches: [['HO', 'Sans tenue : les notes longues deviennent de simples notes', .9], ['IN', 'Rubans : chaque note se tient jusqu\'à la suivante de sa colonne', 1.1], ['FI', 'Apparition : les notes ne se montrent qu\'à mi-hauteur', 1.06]],
  tambour: [['SW', 'Échange : le centre devient le rebord, et le rebord le centre', 1], ['UP', 'Une seule peau : tout se joue au centre', .6], ['RL', 'Sans roulement : ni roulement ni tourbillon', .95]],
  aiguillage: [['TN', 'Tunnels en série : trois fois plus de tunnels, donc de commandes inversées', 1.08], ['SL', 'Sans boucle : plus rien à tenir pendant les tours', .9]],
  pulsar: [['BE', 'Bouclier étroit : il couvre deux fois moins de place', 1.12], ['BG', 'Grand bouclier : il couvre près de la moitié du cercle', .6]],
  neotha: [['PC', 'Petits carrés : il faut viser plus juste', 1.12], ['GC', 'Grands carrés : ils pardonnent presque tout', .6], ['FA', 'Fantôme : ton curseur est invisible', 1.08]],
  valse: [['PV', 'Pirouette : le sens de rotation change à chaque dalle', 1.05], ['SR', 'Sans repère : ni cercle ni flèche, seulement les dalles', 1.06]],
  cavale: [['RF', 'Renforts : un ennemi sur quatre arrive avec un jumeau sur l\'autre voie', 1.08], ['RC', 'Route calme : pas de ruban à tenir', .9]],
  orbites: [['ML', 'Météores : bien plus d\'astéroïdes à briser', 1.06], ['TE', 'Tour éclair : la planète tourne presque deux fois plus vite', 1.05], ['SP', 'Système paisible : seulement monter et descendre', .85]],
  forge: [['MJ', 'Marteaux jumeaux : un coup sur trois se frappe des deux côtés dans les actes II et III', 1.08], ['UA', 'Acte unique : toute l\'épée se forge au milieu, comme l\'acte I', .6]],
  prisme: [['TF', 'Tournis : le cristal tourne tout seul d\'un quart de tour de temps en temps, il clignote juste avant', 1.1], ['DO', 'Double ouverture : une deuxième ouverture, en face de la première', .6]],
  ricochet: [['OA', 'Orbe voilée : elle disparaît au milieu de son vol', 1.08], ['UG', 'Un seul geste : n\'importe quelle touche frappe le bon gong', .6]],
  sillage: [['VT', 'Rafales : un coup de vent te pousse d\'une altitude, une flèche l\'annonce', 1.08], ['SQ', 'Vol plané : les courants d\'air restent tout droits', .9]],
  liane: [['VO', 'Voltige : presque chaque balancement fait un tour complet', 1.05], ['IV', 'Sans tracé : le chemin en pointillés disparaît', 1.06], ['LB', 'Lâcher libre : seul l\'appui compte, tu peux lâcher quand tu veux', .7]],
  titan: [['EN', 'Enragé : le monstre ne se ferme plus jamais, il attaque', 1.06], ['SA', 'Sans annonce : ce qu\'il prépare ne se voit qu\'au dernier moment', 1.08], ['GA', 'Géant autonome : n\'importe quelle touche fait le bon geste', .6]],
};
export const MODE_MOD_LIST = Object.values(MODE_MODS).flat();
export const MODE_MULT = Object.fromEntries(MODE_MOD_LIST.map(m => [m[0], m[2]]));
export const MODE_EXCL = {HO: ['IN'], FI: ['HD'], BE: ['BG'], PC: ['GC'], ML: ['SP'], MJ: ['UA'], UP: ['SW']};
// ce que font les mods communs dans les autres modes (leur texte de base parle des orbes et du curseur du mode Orbe)
export const MODE_TIP = {EZ: 'Facile : tout arrive plus lentement, précision et vie plus douces', HR: 'Dur : tout arrive plus vite, précision et vie plus sévères', HD: 'Caché : les notes s\'effacent avant le bon moment',
  FL: 'Lampe : on ne voit que près de la frappe', PF: 'Perfection : tout ce qui n\'est pas parfait fait perdre', RX: 'Relax : le centre ou le rebord, peu importe (pas de pp)',
  RD: 'Hasard : les colonnes ou les couleurs sont mélangées', MR: 'Miroir : la gauche et la droite échangées', CN: 'Cinéma : seulement le décor et la musique, le jeu joue tout seul (rien n\'est enregistré)'};
// Miroir (MR) : gauche et droite échangées, dans les modes où la gauche et la droite existent
export const MIRROR = ['aiguillage', 'pulsar', 'neotha', 'forge', 'prisme', 'ricochet'];

const hash = (x) => { let h = Math.imul(Math.round(x * 1000) | 0, 2654435761) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const byT = (a, b) => a.t - b.t || a.lane - b.lane;

// la carte d'un mode à voies, changée par les mods choisis ; on(code) dit si un mod est mis
export function voieMods(gm, N, on) {
  if (on('RF')) {  // jamais pendant un ruban, ni quand l'ennemi suivant est tout près
    const twin = []; let end = -9;
    N.forEach((n, i) => { const gap = (N[i + 1]?.t ?? n.t + 9) - n.t, prev = n.t - (N[i - 1]?.t ?? -9); if (!n.hold && n.t > end && gap > .3 && prev > .2 && hash(n.t * 5.3) < .25) twin.push({...n, lane: 1 - n.lane}); end = Math.max(end, n.end); });
    N = [...N, ...twin].sort(byT);
  }
  if (on('RC')) N = N.map(n => n.hold ? {...n, end: n.t, hold: false} : n);
  if (on('UA')) N = N.filter((n, i) => !i || n.t > N[i - 1].t).map(n => ({...n, lane: 0}));
  if (on('MJ')) { const twin = N.filter((n, i) => n.lane && !n.hold && N[i - 1]?.t !== n.t && N[i + 1]?.t !== n.t && hash(n.t * 3.9) < .34).map(n => ({...n, lane: 3 - n.lane})); N = [...N, ...twin].sort(byT); }
  if (on('VO')) N = N.map(n => n.end - n.t >= .42 ? {...n, kind: 'tour'} : n);
  if (on('EN')) N = N.map(n => n.it === 'N' ? {...n, it: 'A'} : n);
  if (on('SQ')) N = N.map(n => n.kind === 'dive' ? {...n, kind: undefined, to: undefined} : n);
  if (on('MR') && MIRROR.includes(gm)) N = N.map(n => gm === 'neotha' ? {...n, gx: 2 - n.gx, lane: Math.round(2 - n.gx) + 3 * Math.round(n.gy)}
    : {...n, lane: gm === 'pulsar' ? (n.lane === 8 ? 8 : (12 - n.lane) % 8) : gm === 'forge' ? (n.lane ? 3 - n.lane : 0) : gm === 'prisme' ? [3, 1, 2, 0][n.lane] : 1 - n.lane}).sort(byT);
  return N;
}
// Rain : N = les notes en colonnes {t, end, lane, hold}
export function maniaMods(N, on) {
  if (on('HO')) return N.map(n => n.hold ? {...n, end: n.t, len: 0, hold: false} : n);
  if (!on('IN')) return N;
  const next = {}, out = [];  // chaque note tenue jusqu'à un peu avant la suivante de sa colonne ; trop serrées : elle reste courte
  for (let i = N.length - 1; i >= 0; i--) { const n = N[i], gap = (next[n.lane] ?? n.t + .5) - n.t, len = Math.min(gap - Math.max(.09, gap * .25), 2); next[n.lane] = n.t; out.push(len > .12 ? {...n, end: n.t + len, len, hold: true} : {...n, end: n.t, len: 0, hold: false}); }
  return out.reverse();
}
// Thunder : N = {t, kind (hit, roll, swell), kat, big…}
export function taikoMods(N, on) {
  if (on('RL')) N = N.filter(n => n.kind === 'hit');
  return on('SW') ? N.map(n => ({...n, kat: !n.kat})) : on('UP') ? N.map(n => ({...n, kat: false})) : N;
}

{ // contrôles
  const mk = (t, lane, end = t) => ({t, end, lane, hold: end > t + .05}), only = (...L) => c => L.includes(c), A = Array.from({length: 40}, (_, i) => mk(i * .5, i % 2));
  console.assert(new Set(MODE_MOD_LIST.map(m => m[0])).size === MODE_MOD_LIST.length && MODE_MOD_LIST.every(m => /^[A-Z]{2}$/.test(m[0]) && m[1].includes(' : ')), 'mods des modes : codes');
  const R = voieMods('cavale', A, only('RF')); console.assert(R.length > 42 && R.length < 60 && R.every((n, i) => !i || n.t > R[i - 1].t || n.lane !== R[i - 1].lane), 'Renforts', R.length);
  console.assert(voieMods('pulsar', [mk(0, 0), mk(1, 1), mk(2, 8), mk(3, 6)], only('MR')).map(n => n.lane).join() === '4,3,8,6', 'Miroir Aegis');
  const I = maniaMods([mk(0, 0), mk(0, 1), mk(1, 0), mk(1.1, 0)], only('IN')); console.assert(I.every(n => n.end >= n.t) && I[0].end < 1 && I[0].hold && !I[2].hold && maniaMods([mk(0, 0, 2)], only('HO'))[0].end === 0, 'Rubans', I);
  console.assert(voieMods('aiguillage', A, () => false) === A, 'sans mod : la même carte');
}
