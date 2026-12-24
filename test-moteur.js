// essai du moteur natif sur une map osu! importée chez toi (ORBE_USER_MAP=o2436628:O6) : la map et ses fichiers sont copiés dans le profil de test,
// Orbe est rouvert, la map choisie, la partie lancée (Auto, fenêtre d'essai du moteur) ; renvoie ce qui s'est passé
const fs = require('fs'), path = require('path');
module.exports = async ({ pj, js, sleep, plugins, id , shot }) => {
  const src = path.join(process.env.APPDATA, 'NeoDex', 'plugindata', process.env.ORBE_USER_FROM || 'neodex.orbeessai'), dst = path.join(plugins.dataDir, id);
  if (process.env.ORBE_BOOT) {  // ORBE_BOOT=1 : le démarrage d'Orbe avec toutes tes données (copiées dans le profil de test, les tiennes ne bougent pas) ; les images longues des 12 premières secondes
    await js(`tabs.slice().forEach(closeTab), 0`); await sleep(1500);
    fs.mkdirSync(path.join(dst, 'files'), { recursive: true }); fs.copyFileSync(path.join(src, 'games.json'), path.join(dst, 'games.json'));
    for (const f of fs.readdirSync(path.join(src, 'files'))) fs.copyFileSync(path.join(src, 'files', f), path.join(dst, 'files', f));
    { const l = JSON.parse(fs.readFileSync(path.join(src, 'games.json'), 'utf8')).rhythmLast?.song, f = String(l).split('v=')[1] + '.mp3', a = path.join(process.env.APPDATA, 'NeoDex/neomusic/musics', f), m = path.join(path.dirname(plugins.dataDir), 'neomusic/musics'); if (fs.existsSync(a)) { fs.mkdirSync(m, { recursive: true }); fs.copyFileSync(a, path.join(m, f)); } }  // sa dernière musique, comme chez lui
    if (process.env.ORBE_LAST) { const p = path.join(dst, 'games.json'), g = JSON.parse(fs.readFileSync(p, 'utf8')), [song, diff] = process.env.ORBE_LAST.split(':'); g.rhythmLast = { song: /^\d+$/.test(song) ? +song : song, diff }; fs.writeFileSync(p, JSON.stringify(g)); }  // ORBE_LAST=o2187508:O1 : ouvrir sur cette map
    // un profil du processeur (débogueur de Chromium) : la plus longue suite d'images bloquées, et les fonctions qui y prennent le temps
    const { BrowserWindow } = require('electron'), wc = BrowserWindow.getAllWindows().map(w => w.webContents).find(w => !w.isDestroyed()), dbg = wc.debugger; let prof = '';
    try { dbg.attach('1.3'); } catch {}
    await js(`newTab('plugin:${id}'), 0`); let sid;
    for (let i = 0; i < 40 && !sid; i++) { await sleep(50); const { targetInfos: T } = await dbg.sendCommand('Target.getTargets'); const t = T.find(t => t.type === 'iframe'); if (t) sid = (await dbg.sendCommand('Target.attachToTarget', { targetId: t.targetId, flatten: true })).sessionId; }
    const C = (m, p = {}) => dbg.sendCommand(m, p, sid);  // le cadre d'Orbe a son propre processus
    await C('Profiler.enable'); await C('Profiler.setSamplingInterval', { interval: 1000 }); await C('Profiler.start'); await sleep(6000);
    try {
      const { profile: P } = await C('Profiler.stop'), N = new Map(P.nodes.map(n => [n.id, n])), par = new Map(); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
      const idle = id => /^\((idle|program|garbage collector)\)$/.test(N.get(id).callFrame.functionName);
      // les suites d'échantillons occupés de plus de 40 ms, après la première seconde (le menu est affiché)
      const at = []; let tt = 0; for (const d of P.timeDeltas) at.push(tt += d / 1000);
      const runs = []; let a = 0; for (let i = 0; i <= P.samples.length; i++) { if (i === P.samples.length || idle(P.samples[i])) { if (i > a && at[i - 1] - at[a] > 40 && at[a] > 1000) runs.push([a, i]); a = i + 1; } }
      const pick = runs.flatMap(([x, y]) => Array.from({ length: y - x }, (_, k) => x + k)), best = [0, pick.length], ms = runs.reduce((m, [x, y]) => m + at[y - 1] - at[x], 0), self = new Map(), tot = new Map(), name = n => (n.callFrame.functionName || '(anonyme)') + ':' + (n.callFrame.lineNumber + 1) + (n.callFrame.url ? '@' + n.callFrame.url.split(/[\/]/).pop().slice(0, 20) : '');
      for (const i of pick) { const n = N.get(P.samples[i]); self.set(name(n), (self.get(name(n)) || 0) + 1); const seen = new Set(); for (let id = n.id; id != null; id = par.get(id)) { const k = name(N.get(id)); if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + 1); } } }
      const top = (m, k) => [...m].sort((x, y) => y[1] - x[1]).slice(0, k).map(([n, c]) => n + ' ' + c).join(', ');
      prof = ' · profil : ' + runs.length + ' suites occupées après 1 s (' + runs.map(([x, y]) => Math.round(at[y - 1] - at[x]) + ' ms à ' + (at[x] / 1000).toFixed(1) + ' s').join(', ') + '), ' + Math.round(ms) + ' ms en tout (' + pick.length + ' échantillons) · soi : ' + top(self, 12) + ' · total : ' + top(tot, 25);
    } catch (e) { prof = ' · profil impossible : ' + e.message; }
    try { dbg.detach(); } catch {}
    await sleep(8000);
    return prof + ' · ' + await pj("(B => 'démarrage : ' + B.long.length + ' images longues (' + B.long.map(x => x[1] + ' ms à ' + (x[0] / 1000).toFixed(1) + ' s').join(', ') + ') · étapes : ' + B.m.map(x => (x[0] / 1000).toFixed(2) + ' s ' + x[1]).join(', '))(__obBoot)");
  }
  const [song, diff] = process.env.ORBE_USER_MAP.split(':');
  const ug = JSON.parse(fs.readFileSync(path.join(src, 'games.json'), 'utf8')), entry = (ug.orbeOsu || []).find(o => o.id === song);
  if (!entry) throw new Error('map ' + song + ' absente de tes données');
  await js(`tabs.slice().forEach(closeTab), 0`); await sleep(1500);
  if (process.env.ORBE_AS_DEV) {  // comme chez toi : installé par « Tester un plugin » (non signé, depuis son dossier)
    plugins.setEnabled(id, false); const pf = path.join(path.dirname(plugins.dataDir), 'plugins.json'), P = JSON.parse(fs.readFileSync(pf, 'utf8'));
    Object.assign(P.installed[id], { approved: false, dev: { dir: path.join(__dirname), at: Date.now() } }); fs.writeFileSync(pf, JSON.stringify(P)); plugins.reload(); plugins.setEnabled(id, true); await sleep(500);
  }
  fs.mkdirSync(path.join(dst, 'files'), { recursive: true });
  for (const f of fs.readdirSync(path.join(src, 'files'))) if (f.startsWith(song + '-')) fs.copyFileSync(path.join(src, 'files', f), path.join(dst, 'files', f));
  const gp = path.join(dst, 'games.json'); let g = {}; try { g = JSON.parse(fs.readFileSync(gp, 'utf8')); } catch {}
  g.orbeOsu = [...(g.orbeOsu || []).filter(o => o.id !== song), entry]; g.rhythmLast = { song, diff }; fs.writeFileSync(gp, JSON.stringify(g));
  await js(`newTab('plugin:${id}'), 0`); await sleep(9000);
  await pj(`window.__e = []; addEventListener('error', e => __e.push(e.message)); addEventListener('unhandledrejection', e => __e.push(String(e.reason))); 0`);
  const R = `document.getElementById('gc').__rh`;
  await pj(`globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', 0`);
  if (process.env.ORBE_EXCL) await pj(`['obExcl:1', 'obMaster:0'].forEach(x => { const [k, v] = x.split(':'), e = document.getElementById(k); e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, {bubbles: true})); }), 0`);  // ORBE_EXCL=1 : le son exclusif demandé depuis Orbe, volume à 0 ; ce que le moteur en dit est dans moteur-journal.txt
  await pj(`Promise.resolve(document.getElementById('gc').__api.select({song: '${song}', diff: '${diff}'})).then(() => 0)`); await sleep(1500);
  let m = ''; for (let i = 0; i < 30 && m !== 'ready'; i++) { await sleep(500); m = await pj(`${R}.st()?.mode`); }
  if (m !== 'ready') return 'map pas prête : ' + m + ' · ' + await pj('__e.join(" / ")');
  if (process.env.ORBE_MODS) await pj(`'${process.env.ORBE_MODS}'.split(',').forEach(k => document.querySelector('.obMod[data-m="' + k + '"]')?.click()), 0`);
  else await pj(`document.querySelector('.obMod[data-m="AT"]')?.click(), 0`);
  await sleep(800); for (let i = 0; i < 40; i++) { m = await pj(`${R}.st()?.mode`); if (m === 'ready') break; await sleep(500); }  // un mod change la map : elle se prépare de nouveau
  const pr = await pj(`(() => { let r; try { r = document.getElementById('gc').__api.press(); } catch (e) { return 'exception ' + e.message; } return 'press ' + r + ' mode ' + document.getElementById('gc').__rh.st().mode; })()`);
  const seen = []; for (let i = 0; i < 60; i++) { await sleep(1000); m = await pj(`${R}.st().mode`); if (seen.at(-1) !== m) seen.push(m); if (m === 'over' || (i > 4 && m === 'play')) break; }
  const info = await pj(`(r => [r.mode, r.score, JSON.stringify(r.counts), Math.round(r.natFps || 0) + ' ips', r.natSlow + ' lentes', 'pourquoi : ' + (r.natWhy || '-')].join(' | '))(${R}.st())`);
  const nat = await pj(`JSON.stringify(${R}.nat())`);
  if (shot) { await pj(`document.getElementById('gc').__ui.show('sel'), 0`); await sleep(3000); await shot('ui-map-osu'); }  // le choix des maps avec l'image de ta map en fond
  return pr + ' · modes ' + seen.join('>') + ' · ' + info + ' · ' + nat + ' · erreurs ' + await pj('__e.join(" / ")');
};
