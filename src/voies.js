// Les dix autres modes d'Orbe, tirés des anciens jeux de rythme de NeoDex et refaits sur une base commune :
// chaque mode transforme les notes d'un morceau d'Orbe en notes « à voies » {t, end, lane, j}, puis les dessine à sa façon.
// j = 0 : une frappe, jugée au temps de la touche (comme Tambour) ; j = 1 : une position, réussie si le joueur est sur la voie au bon moment.
// Le moteur natif (orbe-moteur, src/game/voies.rs) reprend les mêmes règles et les mêmes dessins.
const TAU = Math.PI * 2;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (x) => { let h = Math.imul(Math.round(x * 1000) | 0, 2654435761) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const range = (d, a, m, b) => d > 5 ? m + (b - m) * (d - 5) / 5 : d < 5 ? m + (m - a) * (d - 5) / 5 : m;

// les touches : un nombre = une voie (frappe) ou une place (position) ; 'U'/'D' : monter/descendre ; 'L'/'R' : tourner ; 'A' : n'importe quelle touche
const LEFT = {ArrowLeft: 1, KeyD: 1, KeyF: 1}, RIGHT = {ArrowRight: 1, KeyJ: 1, KeyK: 1};
const k2 = (a, b) => ({...Object.fromEntries(Object.keys(LEFT).map(c => [c, a])), ...Object.fromEntries(Object.keys(RIGHT).map(c => [c, b]))});
const ARROWS4 = {ArrowLeft: 0, KeyA: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, KeyF: 1, ArrowUp: 2, KeyW: 2, KeyJ: 2, ArrowRight: 3, KeyK: 3};  // Q et Z d'un clavier AZERTY sont KeyA et KeyW
const GRID9 = {KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyZ: 6, KeyX: 7, KeyC: 8, Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8};

// les réglages de chaque mode (id du réglage, nom, [min, max, défaut] pour un curseur ou null pour Oui/Non avec défaut)
export const VOIES = {
  aiguillage: {name: 'Rails', K: 3, keys: {...k2(0, 1), Space: 2, ArrowUp: 2}, help: '← ou D/F : à gauche · → ou J/K : à droite · Espace ou ↑ : tiens-la pendant toute une boucle', col: '#8fdcc6', sets: [['nwag', 'Wagons derrière la locomotive', [0, 8, 5]]]},
  pulsar: {name: 'Aegis', K: 9, mouse: 'ang8', keys: {ArrowLeft: 'L', ArrowRight: 'R', KeyA: 'L', KeyD: 'R', Space: 8, KeyF: 8, KeyJ: 8}, help: 'Souris (ou ← →) : tourne le bouclier vers les comètes · Espace, F ou J : quand un anneau touche le cercle', col: '#c9a7ff', sets: [['mouse', 'Bouclier à la souris', true]]},
  neotha: {name: 'Focus', K: 9, mouse: 'grid9', keys: GRID9, help: 'La souris déplace le curseur : sois dans le carré quand il arrive sur la grille (A Z E / Q S D / W X C : le milieu d\'une case)', col: '#8fdcc6',
    sets: [['absm', 'Souris absolue (le curseur suit la souris, sans la capturer)', false], ['sens', 'Sensibilité du curseur (%)', [40, 250, 100]], ['par', 'Parallaxe (%)', [0, 100, 30]], ['fadein', 'Apparition en fondu (%)', [0, 90, 30]], ['edge', 'Bord où le curseur peut aller (%)', [0, 100, 35]], ['csize', 'Taille du curseur (%)', [50, 200, 100]], ['cols', 'Couleurs des notes', [0, 3, 0]], ['trail', 'Traînée du curseur', true], ['grid', 'Lignes de la grille', true], ['sky', 'Ciel étoilé derrière la grille', true], ['dust', 'Poussières qui défilent', true]]},
  valse: {name: 'Orbit', K: 1, any: true, keys: {}, help: 'N\'importe quelle touche quand l\'astre qui tourne passe sur la dalle qui brille', col: '#cfc4f4', sets: [['cam', 'Caméra qui suit en douceur', true], ['orbit', 'Cercle de l\'astre qui tourne', true]]},
  cavale: {name: 'Dash', K: 2, holds: true, keys: {KeyJ: 0, KeyK: 0, ArrowUp: 0, KeyF: 1, KeyD: 1, ArrowDown: 1}, help: 'J, K ou ↑ : en l\'air · F, D ou ↓ : au sol', col: '#ff9a7a', sets: [['guide', 'Lignes des deux voies', true], ['blur', 'Flou de mouvement (moteur natif)', false], ['run', 'Le chemin défile', true]]},
  orbites: {name: 'Gravity', K: 3, keys: {ArrowUp: 1, KeyJ: 1, KeyK: 1, ArrowDown: 0, KeyF: 0, KeyD: 0, Space: 2, KeyG: 2, KeyH: 2}, help: 'Quand la planète arrive sur l\'étoile : ↑ ou J/K vers l\'extérieur (étoile dorée), ↓ ou F/D vers le soleil (étoile bleue). Étoile rouge : les deux touches ensemble. Étoile double : deux appuis rapides. Astéroïde : Espace pour lancer la lune', col: '#8fdcc6', sets: [['trail', 'Traînée de la planète', true]]},
  forge: {name: 'Anvil', K: 3, any: true, any0: true, holds: true, keys: {...k2(1, 2), Space: 0}, help: 'Acte I : n\'importe quelle touche ou un clic · actes II et III : ←, D/F ou clic gauche à gauche, →, J/K ou clic droit à droite', col: '#ff9a7a', sets: [['sparks', 'Étincelles', true], ['acts', 'Noms des actes', true]]},
  prisme: {name: 'Kaleido', K: 4, holds: true, keys: {ArrowLeft: 'L', KeyA: 'L', KeyF: 'L', ArrowRight: 'R', KeyD: 'R', KeyJ: 'R'}, help: '← ou A/F, → ou D/J : tourne le cristal d\'un quart de tour, pour que son ouverture soit face à la gemme quand elle arrive', col: '#c9a7ff', sets: [['trail', 'Traînée des notes', true]]},
  ricochet: {name: 'Echo', K: 2, holds: true, keys: k2(0, 1), help: '← ou D/F : le gong de gauche · → ou J/K : le gong de droite', col: '#ffb27a', sets: [['path', 'Trajet en pointillés', true]]},
  sillage: {name: 'Glide', K: 5, mouse: 'y4', keys: {ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Space: 4}, help: '↑ ↓, 1 à 4 ou la souris : l\'altitude · un courant en pente : va à son altitude d\'arrivée et reste-y · Espace : le turbo dans les portes', col: '#8fdcc6', sets: [['mouse', 'Altitude à la souris', true], ['avion', 'Avion : rouge, bleu, vert ou jaune', [0, 3, 0]], ['blur', 'Flou de mouvement (moteur natif)', false], ['scenes', 'Changer de décor pendant le morceau', false]]},
  liane: {name: 'Swing', K: 1, any: true, holds: true, keys: {}, help: 'Une seule touche (n\'importe laquelle, ou le clic) : appuie sur le repère menthe et garde, lâche sur le repère crème · une lanterne : un appui court', col: '#8fdcc6', sets: [['path', 'Trajet en pointillés', true], ['rings', 'Cercles qui se referment sur les repères', true], ['scenes', 'Changer de forêt pendant le morceau', false], ['fg', 'Feuilles au premier plan', true]]},
  titan: {name: 'Titan', K: 3, holds: true, keys: {...k2(0, 1), Space: 2, ArrowDown: 2, KeyG: 2, KeyH: 2}, help: 'Chaque phrase se joue avec une seule touche, au choix · ← ou D/F : parer · → ou J/K : frapper · Espace ou G/H : charger. Le signe au-dessus du monstre dit ce qu\'il prépare', col: '#ffb27a', sets: []},
};
export const VOIE_IDS = Object.keys(VOIES);
export const VOIE_JUDGES = [['PARFAIT', 'Super', '#66ccff', 300], ['BIEN', 'Bien', '#b3d944', 150], ['RATÉ', 'Raté', '#ed1121', 0]];
import { voieMods } from './mods-modes.js';
export const VOIE_MODS = ['EZ', 'NF', 'HT', 'DC', 'HR', 'SD', 'PF', 'DT', 'NC', 'HD', 'AT', 'CN'];
// les touches de chaque jeu, qu'on peut changer dans ses réglages : ses actions [nom, valeur], deux touches chacune.
// Tes touches (games.orbeKeysG[jeu] = {valeur: [code, code]}) remplacent celles de base de l'action.
export const KEY_ACTS = {
  aiguillage: [['Voie de gauche', 0], ['Voie de droite', 1], ['Boucle (tenir)', 2]],
  cavale: [['Frapper en l\'air', 0], ['Frapper au sol', 1]],
  forge: [['Marteau à gauche', 1], ['Marteau à droite', 2], ['Marteau au milieu (acte I)', 0]],
  orbites: [['Sauter vers l\'extérieur', 1], ['Sauter vers l\'intérieur', 0], ['Lancer la lune', 2]],
  pulsar: [['Bouclier vers la gauche', 'L'], ['Bouclier vers la droite', 'R'], ['Anneau', 8]],
  prisme: [['Tourner à gauche', 'L'], ['Tourner à droite', 'R']],
  titan: [['Parer', 0], ['Frapper', 1], ['Charger', 2]],
  ricochet: [['Gong de gauche', 0], ['Gong de droite', 1]],
  sillage: [['Monter', 'U'], ['Descendre', 'D'], ['Turbo', 4]],
  tambour: [['Rebord gauche', 0], ['Centre gauche', 1], ['Centre droit', 2], ['Rebord droit', 3]],
};
export const TAIKO_BASE = {KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3};
export function bindKeys(base, mine) {
  if (!mine) return base; const out = {};
  for (const [c, a] of Object.entries(base)) if (!mine[a]?.some(Boolean)) out[c] = a;
  for (const [a, cs] of Object.entries(mine)) for (const c of cs || []) if (c) { for (const k in out) if (k === c) delete out[k]; out[c] = isNaN(+a) ? a : +a; }
  return out;
}
console.assert(JSON.stringify(bindKeys({KeyD: 0, KeyF: 0, KeyJ: 1}, {0: ['KeyA', ''], 1: ['KeyD']})) === '{"KeyA":0,"KeyD":1}', 'bindKeys');
// le nom d'une touche, court (les jeux l'écrivent en pixels)
export const keyName = c => !c ? '-' : c.startsWith('Key') ? c.slice(3) : c.startsWith('Digit') ? c.slice(5) : c.startsWith('Numpad') ? 'N' + c.slice(6) : {ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'ESPACE', Semicolon: ';', Enter: 'ENTREE', ShiftLeft: 'MAJ', ShiftRight: 'MAJ'}[c] || c;
export const voieSetId = (gm, k) => 'obV' + gm[0].toUpperCase() + gm.slice(1) + k[0].toUpperCase() + k.slice(1);  // ex. obVPulsarMouse
// la valeur d'un réglage : un nombre pour un curseur, true/false pour Oui/Non
// les réglages de Rythme et de Tambour, rangés comme ceux des modes à voies (une catégorie par jeu dans les réglages)
export const MODE_SETS = {
  touches: {name: 'Rain', sets: [['decor', 'Décor en pixels (sinon, l\'image de la map)', true], ['cw', 'Largeur des colonnes (%)', [60, 160, 100]], ['hit', 'Hauteur de la ligne de frappe (%)', [60, 95, 86]], ['up', 'Notes qui montent (au lieu de tomber)', false], ['glow', 'Lumière des colonnes tenues', true], ['bg', 'Fond de la scène (%)', [0, 100, 88]], ['tint', 'Couleur des colonnes sur le fond', true]]},
  tambour: {name: 'Thunder', sets: [['decor', 'Décor en pixels (sinon, l\'image de la map)', true], ['size', 'Taille de la piste (%)', [70, 150, 100]], ['pos', 'Hauteur de la piste (%)', [15, 70, 30]], ['bars', 'Barres de mesure', true], ['kiai', 'Lueur des passages forts', true], ['fly', 'Notes frappées qui s\'envolent', true]]},
};
const specOf = (gm) => VOIES[gm] || MODE_SETS[gm];
export const voieSet = (gm, k, val) => { const s = specOf(gm).sets.find(x => x[0] === k), v = val(voieSetId(gm, k)); return Array.isArray(s[2]) ? (v == null || v === '' ? s[2][2] : +v) : (v == null ? s[2] : v === '1'); };
// les fenêtres de jugement (secondes) : Super, Bien, raté (comme Tambour : 50/35/20, 120/80/50 et 135/95/70 ms selon OD)
// Anvil : 1,6 fois plus larges (les parties de Nolan s'écartent d'environ 45 ms : le Super de Tambour, 29 à 41 ms, y était presque impossible)
export const voieWin = (od, gm) => [range(od, 50, 35, 20), range(od, 120, 80, 50), range(od, 135, 95, 70)].map(v => v / 1000 * (gm === 'forge' ? 1.6 : 1));

// ---------- les cartes : les notes du morceau, mises dans les voies de chaque mode ----------
// une note du morceau -> {t, end, x, y, fin} (x de 0 à 256, y de 0 à 192, comme les maps d'Orbe) ; les notes trop serrées sont retirées
function events(notes, minGap, holdMin = .3) {
  const out = []; let last = -9;
  for (const n of notes) {
    if (n.t - last < minGap) continue;
    const len = n.kind === 'slide' || n.kind === 'spin' ? n.len || 0 : 0, x = n.x ?? 128, y = n.y ?? 96;
    out.push({t: n.t, end: n.t + (len >= holdMin ? len : 0), x, y, fin: !!(n.hs & 4), slide: n.kind === 'slide', spin: n.kind === 'spin', gx: n.gx, gy: n.gy, ang: n.ang, sg: n.sg, tw: n.tw}); last = n.t;
  }
  return out;
}
const dir4 = (x, y) => { const dx = x - 128, dy = y - 96; return Math.abs(dx) * .75 > Math.abs(dy) ? (dx < 0 ? 0 : 3) : (dy > 0 ? 1 : 2); };  // gauche, bas, haut, droite
const step = (from, to, max, K, wrap) => { let d = to - from; if (wrap) { d = ((d % K) + K + K / 2) % K - K / 2; } d = cl(Math.round(d), -max, max); return wrap ? ((from + d) % K + K) % K : cl(from + d, 0, K - 1); };

export const voieChart = (gm, notes, o) => voieMods(gm, voieChart0(gm, notes, o), o.on || (() => false));  // la carte du mode, puis les mods qui la changent
function voieChart0(gm, notes, o) {
  const N = [], add = (t, end, lane, j = 0) => N.push({t, end: Math.max(t, end), lane, j, hold: end > t + .05});
  if (notes[0]?.voie) return notes.map(n => ({...n}));  // un niveau fait pour ce mode (niveaux.js)
  const len = notes.length ? notes.at(-1).t : 0;
  switch (gm) {
    case 'aiguillage': { let run = 0, prev = -1; for (const e of events(notes, cl(.62 - (o.st ?? 4) * .058, .17, .56)))  /* plus d'étoiles : des aiguillages plus serrés */ { let l = e.x < 128 ? 0 : 1; run = l === prev ? run + 1 : 0; if (run >= 4) { l = 1 - l; run = 0; } add(e.t, e.t, l); prev = l; } break; }  // jamais plus de 4 fois du même côté
    case 'valse': for (const e of notes[0]?.ang != null ? events(notes, .06) : events(notes, .12)) { add(e.t, e.t, 0); if (e.ang != null) Object.assign(N.at(-1), {ang: e.ang, sg: e.sg, tw: e.tw}); } break;  // une map d'A Dance of Fire and Ice garde ses angles et ses virages
    case 'cavale': if (notes[0]?.nat) { for (const n of notes) add(n.t, n.t + n.len, n.lane); break; }  /* une map de Muse Dash : ses deux voies telles quelles */ for (const e of events(notes, .12)) add(e.t, e.end, e.y < 96 ? 0 : 1); break;
    // Gravity : chaque note est un saut vers l'orbite voisine ; de temps en temps, une étoile rouge (les deux touches ensemble : la planète repart
    // dans l'autre sens), un astéroïde (la lune à lancer, 3e touche) ou une étoile double (deux appuis rapides : deux orbites d'un coup)
    // les trois mécaniques arrivent avec la difficulté : la lune dès 2,5 étoiles, le sens qui s'inverse dès 3,5, les doubles dès 4,5 (en dessous : monter et descendre seulement)
    case 'orbites': { const E = events(notes, .18), st = o.st ?? 4, calm = o.on?.('SP'), met = o.on?.('ML'), okMoon = !calm && (met || st >= 2.5), okRev = !calm && st >= 3.5, okDbl = !calm && st >= 4.5; let p = 1, lastRev = -9, lastX = -9;
      for (let i = 0; i < E.length; i++) { const e = E[i], gap = (E[i + 1]?.t ?? e.t + 9) - e.t, h = hash(e.t * 7.31), sp = e.t - lastX > 2.5;
        if (okRev && sp && e.t - lastRev > 6 && gap > .3 && h < .07) { add(e.t, e.t, 0); add(e.t, e.t, 1); N.at(-1).to = N.at(-2).to = p; N.at(-1).kind = N.at(-2).kind = 'rev'; lastRev = lastX = e.t; continue; }
        if (okMoon && (sp || (met && e.t - lastX > .9)) && gap > .3 && h > (met ? .62 : .9)) { add(e.t, e.t, 2); N.at(-1).to = p; N.at(-1).kind = 'moon'; lastX = e.t; continue; }
        if (okDbl && sp && p !== 1 && gap > .4 && hash(e.t * 3.7) < .3) { const up = p === 0; add(e.t, e.t, up ? 1 : 0); N.at(-1).to = 1; N.at(-1).kind = 'dbl1'; add(e.t + .12, e.t + .12, up ? 1 : 0); p = up ? 2 : 0; N.at(-1).to = p; N.at(-1).kind = 'dbl2'; lastX = e.t; continue; }
        const up = p === 0 || (p === 1 && (e.y < 96) !== (hash(e.t) < .2)); add(e.t, e.t, up ? 1 : 0); p += up ? 1 : -1; N.at(-1).to = p; }
      break; }
    case 'forge': { const E = events(notes, .14), a = E[0]?.t ?? 0, b = E.at(-1)?.t ?? 1, t1 = a + (b - a) / 3, t2 = a + (b - a) * 2 / 3;
      for (const e of E) { if (e.t < t1) add(e.t, e.end, 0); else if (e.t < t2) add(e.t, e.t, e.x < 128 ? 1 : 2); else if (e.fin) { add(e.t, e.t, 1); add(e.t, e.t, 2); } else add(e.t, e.t, e.x < 128 ? 1 : 2); } break; }  // la lame, la garde, le pommeau (accords sur les sons forts)
    // Kaleido : on tourne le cristal pour que son ouverture soit face à la gemme (j = 1 : jugé à la position, pas au moment d'appuyer).
    // Deux gemmes rapprochées viennent du même côté ; un peu plus loin, jamais du côté opposé (un seul quart de tour à faire)
    case 'prisme': { const Q = [3, 1, 0, 2]; let p = 2, pt = -9; for (const e of events(notes, .14)) { let l = dir4(e.x, e.y); const gap = e.t - pt, d = ((Q.indexOf(l) - Q.indexOf(p)) % 4 + 4) % 4;
      if (gap < .3) l = p; else if (gap < .6 && d === 2) l = Q[(Q.indexOf(p) + 1) % 4]; add(e.t, e.end, l, 1); p = l; pt = e.end; } break; }
    // Echo : la bille va d'un gong à l'autre (ping-pong) ; deux notes très serrées : elle rebondit deux fois sur le même ; une longue note : elle reste collée au gong qui résonne
    case 'ricochet': { let side = 1, pe = -9; for (const e of events(notes, .12, .5)) { if (!(e.t - pe < .16)) side = 1 - side; add(e.t, e.end, side); pe = e.end; } break; }
    case 'pulsar': { let p = 0, pt = -9; for (const e of events(notes, .1)) {
      if (e.fin || e.spin || (e.slide && e.end > e.t)) { add(e.t, e.t, 8); continue; }  // les anneaux : les sons forts, les glissières et les toupies
      const want = ((Math.round(Math.atan2(e.y - 96, e.x - 128) / (Math.PI / 4)) % 8) + 8) % 8; p = step(p, want, Math.max(1, Math.floor((e.t - pt) / .07)), 8, true); add(e.t, e.t, p, 1); pt = e.t; } break; }
    // Mire (façon Rhythia) : on suit le mouvement de la map d'origine, ramené à la grille. Une note posée au même endroit : une pile ;
    // serrées (flux) : une case dans le sens du mouvement ; plus espacées : un saut de deux cases ; au bord, la suite rebondit.
    // Au-delà de 5,5 étoiles, quelques notes « quantum » entre deux cases, comme les maps difficiles de Rhythia.
    case 'neotha': { let cx = 1, cy = 1, pt = -9, pe = null, sx = 1, sy = 0; const st = o.st ?? 4;
      for (const e of notes[0]?.gx != null ? notes : events(notes, cl(.13 - st * .008, .07, .12))) {  /* une map de Rhythia : toutes ses notes, même les flux serrés */
        if (e.gx != null) { add(e.t, e.t, 0, 1); Object.assign(N.at(-1), {gx: e.gx, gy: e.gy}); continue; }  // une map de Rhythia : ses places telles quelles
        const dt = e.t - pt, d0 = pe ? Math.hypot(e.x - pe.x, e.y - pe.y) : 99; let nx = cx, ny = cy;
        if (!pe || d0 >= 10) {
          if (pe) { const g = Math.round(Math.atan2(e.y - pe.y, e.x - pe.x) / (Math.PI / 4)) * Math.PI / 4; sx = Math.round(Math.cos(g)); sy = Math.round(Math.sin(g)); }
          const k = dt < .17 ? 1 : dt < .32 && d0 < 120 ? 1 : 2; nx = cx + sx * k; ny = cy + sy * k;
          if (nx < 0 || nx > 2) { sx = -sx; nx = cx + sx * k; } if (ny < 0 || ny > 2) { sy = -sy; ny = cy + sy * k; }
          nx = cl(nx, 0, 2); ny = cl(ny, 0, 2); if (nx === cx && ny === cy) { nx = cx === 1 ? (e.x < 128 ? 0 : 2) : 1; ny = cy === 1 ? (e.y < 96 ? 0 : 2) : 1; }
          if (st > 5.5 && dt > .2 && hash(e.t * 3.1) < (st - 5.5) * .08) { nx = cl(nx + (e.x < 128 ? -.5 : .5), 0, 2); ny = cl(ny + (e.y < 96 ? -.5 : .5), 0, 2); }
        }
        add(e.t, e.t, Math.round(nx) + 3 * Math.round(ny), 1); Object.assign(N.at(-1), {gx: nx, gy: ny}); cx = nx; cy = ny; pt = e.t; pe = e; } break; }
    case 'sillage': { let p = 1, pt = -9; for (const e of events(notes, .1, .4)) {
      if (e.fin && e.end <= e.t) { add(e.t, e.t, 4); continue; }  // une porte d'énergie : le turbo
      if (e.t < pt + .12) continue;  // jamais d'anneau pendant un courant d'air (on ne peut pas être à deux altitudes)
      p = step(p, 3 - Math.min(3, Math.floor(e.y / 192 * 4)), Math.max(1, Math.floor((e.t - pt) / .09)), 4, false); add(e.t, e.end > e.t ? e.end : e.t, p, 1); pt = Math.max(e.t, e.end);
      // une note longue sur deux (au moins une demi-seconde) devient un piqué ou une remontée : d'une altitude à une autre, en courbe
      if (e.end - e.t >= .5 && hash(e.t * 2.9) < .5) { const up = p < 2 ? 1 : -1, to = cl(p + up * (hash(e.t * 4.1) < .35 ? 2 : 1), 0, 3); N.at(-1).to = to; N.at(-1).kind = 'dive'; p = to; } } break; }
  // Swing : deux notes de la musique font un balancement (on appuie sur la première, on lâche sur la suivante) ; une longue note se tient jusqu'à sa fin ;
    // des notes trop serrées, ou seules, deviennent des lanternes (un appui court). Une tenue d'une seconde ou plus : un tour complet autour de la fleur.
    case 'liane': { const E = events(notes, .16, .4); let free = -9;
      for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.t < free) continue;
        if (e.end > e.t) { add(e.t, Math.min(e.end, e.t + 3)); free = N.at(-1).end + .14; }
        else { let j = i + 1; while (j < E.length && E[j].t - e.t < .24) j++; const d = j < E.length ? E[j].t - e.t : 9;
          if (d > 2.2 || E[i + 1].t - e.t < .24 || (e.fin && hash(e.t * 3.3) < .4)) { add(e.t, e.t, 0); free = e.t + .15; } else { add(e.t, E[j].t); free = E[j].t + .13; } }
        if (N.at(-1).end - N.at(-1).t >= 1) N.at(-1).kind = 'tour'; } break; }
    // Titan : la musique est coupée en phrases d'environ deux secondes, là où elle respire le plus, avec un petit silence entre deux (le temps du coup et du choix suivant).
    // Le monstre prépare une chose par phrase : A (il attaque), O (à découvert), N (fermé) ; jamais trois fois la même de suite, et il est à découvert à la fin.
    case 'titan': { const E = events(notes, .13, .4), I = []; let i = 0, ph = 0;
      while (i < E.length) { const s = E[i]; let j = i + 1, cut = E.length, top = -9;
        for (; j < E.length && E[j].t - s.t < 3.2; j++) { const gap = E[j].t - Math.max(E[j - 1].t, E[j - 1].end), v = gap - Math.abs(E[j].t - s.t - 2.1) * .12; if (gap > 1.3) { cut = j; break; } if (E[j].t - s.t > 1.3 && v > top) { top = v; cut = j; } }
        if (cut === E.length && j < E.length) cut = j; const h = hash(s.t * 6.7 + ph); let it = h < .37 ? 'A' : h < .75 ? 'O' : 'N'; if (it === I[ph - 1] && it === I[ph - 2]) it = it === 'A' ? 'O' : 'A'; I.push(it);
        let end = 0; for (; i < cut; i++) { const e = E[i]; if (e.t < end + .1) continue; add(e.t, Math.min(e.end, e.t + 2.4), 0); N.at(-1).ph = ph; N.at(-1).it = it; end = N.at(-1).end; } while (i < E.length && E[i].t < end + .42) i++; ph++; }
      for (const n of N) if (n.ph === ph - 1) n.it = 'O'; break; }
  }
  void len; return N.sort((a, b) => a.t - b.t || a.lane - b.lane);
}

// Valse : les dalles. L'astre qui tourne fait un demi-tour par temps ; il se pose sur la dalle suivante au temps de la note.
// T[0] est la dalle de départ ; la note k mène à T[k + 1]. dirs[k] : la direction de T[k] vers T[k + 1].
export function valsePath(N, beat) {
  const T = [[0, 0]], dirs = [], w = Math.PI / Math.max(.1, beat); let th = 0, prevT = (N[0]?.t ?? 0) - beat;
  for (let k = 0; k < N.length; k++) { let turn = (w * (N[k].t - prevT)) % TAU; if (turn < .45) turn = .45; if (turn > TAU - .45) turn = TAU - .45;  // jamais de retour sur la dalle d'avant
    th = (k ? th + Math.PI : Math.PI) + turn; dirs.push(th); const p = T[k]; T.push([p[0] + Math.cos(th), p[1] + Math.sin(th)]); prevT = N[k].t; }
  return {T, dirs, w};
}
// Ricochet : le point touché sur chaque mur (x, y de -1 à 1)
export const ricochetPts = N => N.map(n => { const s = hash(n.t * 1.37) * 1.4 - .7; return [[-1, s], [s, 1], [s, -1], [1, s]][n.lane]; });

// les étoiles : la densité des moments les plus chargés (notes par seconde sur 2 s), un peu plus pour les modes à position qui demandent de bouger
// les modes sans maps d'un autre jeu : leurs étoiles, mises à l'échelle de celles d'Orbe (médianes des 100 morceaux par niveau)
export const VOIE_ECH = {aiguillage: 1.9, ricochet: 1.4, prisme: 1.9, forge: 1.3, orbites: 1.7, liane: 2.4, titan: 1.5};
export function voieStars(N, rate = 1) {
  if (!N.length) return 0; const T = N.map(n => n.t / rate), dens = [];
  for (let i = 0, j = 0; i < T.length; i++) { while (T[i] - T[j] > 2) j++; dens.push((i - j + 1) / 2); }
  dens.sort((a, b) => b - a); const top = dens.slice(0, Math.max(1, Math.ceil(dens.length * .1))), moy = L => L.reduce((a, b) => a + b, 0) / L.length, d = .7 * moy(top) + .3 * 1.317 * moy(dens);  // les passages les plus chargés, et un peu toute la map : deux difficultés à la même pointe se distinguent
  return Math.round(cl(Math.pow(d, .85) * .78, 0, 12) * 100) / 100;
}
export function voiePP(st, c, n, mods) {
  const a = n ? ((c.PARFAIT || 0) + .5 * (c.BIEN || 0)) / Math.max(1, (c.PARFAIT || 0) + (c.BIEN || 0) + (c['RATÉ'] || 0)) : 0, miss = c['RATÉ'] || 0;
  let pp = Math.pow(Math.max(.01, st), 2.2) * 9 * Math.pow(a, 5) * Math.min(1.15, .9 + n / 1500) * Math.pow(.97, miss);
  if (mods.includes('HD')) pp *= 1.06; if (mods.includes('NF')) pp *= .9; if (mods.includes('EZ')) pp *= .85;
  return Math.round(pp * 100) / 100;
}
