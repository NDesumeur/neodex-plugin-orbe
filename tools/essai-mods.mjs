// essai des mods propres aux modes, sans écran : `npx esbuild tools/essai-mods.mjs --bundle --platform=node --outfile=%TEMP%\t.js && node %TEMP%\t.js`
// Pour chaque mode à voies et chaque mod : la carte est faite, jouée par le jeu automatique jusqu'au bout avec le dessin, et tout doit être parfait.
import { makeGame } from '../src/jeux/noyau.js';
import { voieChart, voieStars, voieWin, VOIES, VOIE_IDS } from '../src/voies.js';
import { MODE_MODS, MIRROR } from '../src/mods-modes.js';
import { bilan } from '../src/ui/fiche.js';

let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
const base = []; for (let t = 2; t < 95;) { const long = rnd() < .16, end = t + (long ? .5 + rnd() * .9 : 0); base.push({t, x: rnd() * 256, y: rnd() * 192, kind: long ? 'slide' : 'circle', len: end - t, hs: rnd() < .15 ? 4 : 0}); t = end + [.25, .25, .5, .5, .5, 1, 1.5][Math.floor(rnd() * 7)]; }
let bad = 0;
for (const gm of VOIE_IDS) for (const m of ['', ...(MIRROR.includes(gm) ? ['MR'] : []), ...MODE_MODS[gm].map(x => x[0])]) {
  const on = c => c === m, V = voieChart(gm, base, {cs: 4, od: 7, bpm: 120, st: 5, on, toB: t => t * 2}), keys = VOIES[gm].keys;
  const G = makeGame({gm, notes: V, set: {}, win: voieWin(7, gm), A: 1.3, beat: .5, od: 7, ar: 8, mods: m ? [m] : [], len: 97, stars: 5, keys, tr: {}}), hist = [], hl = [], c = [0, 0, 0]; let n = 0;
  const sink = new Proxy({}, {get: () => () => {}}), art = new Proxy({}, {get: () => ({f: [[1, 1]], w: 16, h: 16, n: 8, W: 16, H: 16})});
  let draw = '';
  for (let t = 0; t < 99; t += 1 / 120) { G.api.tick(t, true, t); for (const e of G.api.take()) if (e[0] === 'j') { c[e[1]]++; hist.push([e[3], [3, 2, 0][e[1]]]); hl.push(e[4]); }
    if (!(n++ % 30) && !draw) try { G.api.draw(sink, art, 1600, 900, t, t); } catch (e) { draw = String(e.stack).split('\n').slice(0, 3).join(' | '); } }
  const B = bilan(gm, G.notes, hist, hl, 0), tot = c[0] + c[1] + c[2], vu = B.sortes.reduce((a, x) => a + x.total, 0), ok = !c[1] && !c[2] && tot === G.api.total() && vu === tot && !draw; if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'ECHEC') + ' ' + gm + ' ' + (m || '--') + ' notes ' + V.length + ' étoiles ' + voieStars(V) + ' jugements ' + c.join('/') + ' sur ' + G.api.total() + (vu !== tot ? ' bilan ' + vu : '') + (G.gust ? ' instants ' + G.gust.length : '') + (G.tun ? ' tunnels ' + G.tun.length + ' boucles ' + G.lp.length : '') + ' · ' + B.sortes.map(x => x.nom + ' ' + x.total).join(', ') + (draw ? '\n      dessin : ' + draw : ''));
}
console.log(bad ? bad + ' échecs' : 'tout est bon'); process.exit(bad ? 1 : 0);
