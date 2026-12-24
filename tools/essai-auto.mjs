// le jeu automatique (AT) sur de vraies sessions du moteur, du début à la fin : aucune note ratée. `node auto.js dossier…` (dossiers contenant session.json)
import fs from 'node:fs'; import { makeGame } from '../src/jeux/noyau.js';
let bad = 0;
for (const d of process.argv.slice(2)) for (const dt of [1 / 60, 1 / 165]) {
  const data = JSON.parse(fs.readFileSync(d + '/session.json', 'utf8')).vjs; data.mods = ['AT']; const G = makeGame(JSON.parse(JSON.stringify(data))), c = [0, 0, 0]; let avant = 0;
  for (let t = -2, k = 0; t < data.len + 2; t += dt, k += dt) { G.api.tick(t, true, k); for (const e of G.api.take()) if (e[0] === 'j') { c[e[1]]++; if (e[1] < 2 && e[3] - t > .013) avant++; } }
  if (c[2] || avant) bad++; console.log(c[2] || avant ? 'ECHEC' : 'ok   ', data.gm, c.join('/'), avant ? avant + ' notes validées avant leur instant' : '');
}
console.log(bad ? bad + ' échecs' : 'tout est bon'); process.exit(bad ? 1 : 0);
