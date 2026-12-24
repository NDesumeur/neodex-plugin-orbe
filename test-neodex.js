// lancé par le test « local » de NeoDex : une partie jouée (plein écran, souris qui tourne, clics), captures du canevas, aucune erreur
module.exports = async (ctx) => { if (process.env.ORBE_USER_MAP || process.env.ORBE_BOOT) return require('./test-moteur.js')(ctx); const { pj, js, sleep, shot: cap = async () => {} } = ctx;
  { // les touches réglables : la 1re case prend Q, puis reprend sa touche d'avant
    const r = await pj(`(async () => { let b; for (let i = 0; i < 100 && !(b = document.querySelector('.rhKeys button')); i++) await new Promise(r => setTimeout(r, 200)); if (!b) return 'pas de réglage des touches'; const old = b.textContent;
      const press = k => dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true}));
      b.click(); press('q'); await new Promise(r => setTimeout(r, 50)); if (b.textContent !== 'Q') return 'touche non prise : ' + b.textContent;
      b.click(); press(old.toLowerCase()); await new Promise(r => setTimeout(r, 50)); return b.textContent === old ? '' : 'touche non rendue'; })()`);
    if (r) throw new Error(r);
  }
  const fs = require('fs'), dir = process.env.NEO_SHOTS;
  const shot = async n => { if (!dir) return; const u = await pj(`document.getElementById('gc').toDataURL('image/png')`); fs.writeFileSync(require('path').join(dir, 'orbe-' + n + '.png'), Buffer.from(u.split(',')[1], 'base64')); };
  await pj(`window.__e = []; addEventListener('error', e => __e.push(e.message)); addEventListener('unhandledrejection', e => __e.push(String(e.reason))); 0`);
  for (let i = 0; i < 30 && await pj(`!document.querySelector('.rhBar') || !document.querySelector('.rhBar').hidden`) === false; i++) await sleep(500);
  await sleep(6000);  // le morceau intégré se prépare (rendu du son)
  await sleep(Math.max(0, 12500 - +(await pj('performance.now() - __obBoot.t0'))));
  global.__orbeBoot = await pj("(B => 'démarrage : ' + B.long.length + ' images longues (' + B.long.map(x => x[1] + ' ms à ' + (x[0] / 1000).toFixed(1) + ' s').join(', ') + ') · étapes : ' + B.m.map(x => (x[0] / 1000).toFixed(2) + ' s ' + x[1]).join(', '))(__obBoot)");
  console.log('ORBE-BOOT ' + global.__orbeBoot);
  { // 1.6 : les écrans façon osu!lazer : le menu, le choix des maps (recherche, sets qui s'ouvrent), une partie lancée, les résultats et le retour
    const U = `document.getElementById('gc').__ui`, key = k => pj(`dispatchEvent(new KeyboardEvent('keydown', {key: '${k}', bubbles: true})), 0`);
    const st = async () => JSON.parse(await pj(`JSON.stringify(${U}.state())`)), fail = async m => { throw new Error(m + ' ' + JSON.stringify(await st()) + ' ' + await pj('__e.join(" / ")')); };
    const runModes = async () => {
    let modeInfo = '';
    const OWN = {touches: 'IN', tambour: 'SW', aiguillage: 'TN', pulsar: 'BE', neotha: 'PC', valse: 'PV', cavale: 'RF', orbites: 'ML', forge: 'MJ', prisme: 'TF', ricochet: 'OA', sillage: 'VT', liane: 'VO', titan: 'EN', ...JSON.parse(process.env.ORBE_OWN || '{}')}, own = gm => OWN[gm] ? ", '" + OWN[gm] + "'" : '';  // chaque mode est joué avec un de ses mods
    for (const gm of (process.env.ORBE_MODES ?? 'touches,tambour,aiguillage,pulsar,neotha,valse,cavale,orbites,forge,prisme,ricochet,sillage,liane,titan').split(',').filter(Boolean)) {
      let m = '';
      if (process.env.ORBE_BINDS) await pj('Object.assign(document.getElementById("gc").__api.binds(), ' + process.env.ORBE_BINDS + '), 0');  // les touches changées d\'un joueur
      if (process.env.ORBE_NAT_ONLY) await pj("document.querySelector('.ob6 .modeB[data-m=\"" + gm + "\"]').click(), document.getElementById('gc').__api.setMods(['AT']), 0");  // comme un joueur : le mode lancé tout de suite dans le moteur, sans partie dans Orbe avant
      else {
      await pj("document.getElementById('obNative').value = '0', document.querySelector('.ob6 .modeB[data-m=\"" + gm + "\"]').click(), document.getElementById('gc').__api.setMods(['AT'" + own(gm) + "]), document.getElementById('gc').__ui.show('sel'), 0"); await sleep(1500); await cap('ui-fiche-' + gm); await key('F1'); await sleep(600); await cap('ui-mods-' + gm); await key('Escape');  // d'abord dans Orbe ; le bouton du mode, comme à la souris
      m = ''; for (let i = 0; i < 40 && m !== 'ready'; i++) { await sleep(500); m = await pj("document.getElementById('gc').__rh.st().mode"); }
      await pj("document.getElementById('gc').__ui.play(), 0"); for (let i = 0; i < 30; i++) { await sleep(500); if (await pj("document.getElementById('gc').__rh.st().mode") === "play" && +(await pj("document.getElementById('gc').__rh.now()")) > (+(await pj("(r => (r.mania?.notes || r.taiko?.filter(n => n.kind === 'hit') || r.voie || r.notes)?.[0]?.t ?? 0)(document.getElementById('gc').__rh.st())")) + 3)) break; } await cap('ui-' + gm);
      const pinfo = await pj("(r => [r.gm, r.mode, JSON.stringify(r.counts), r.combo, r.stars?.toFixed(2), (r.mania?.K || '') + (r.taiko ? r.taiko.length + ' notes' : '') + ' · ' + (L => { if (!L) return ''; let z = 0; for (let i = 1; i < L.length; i++) if (L[i].t === L[i - 1].t) z++; return L.length + ' notes, ' + z + ' au même instant, de ' + L[0].t.toFixed(2) + ' à ' + L.at(-1).t.toFixed(2) + ' · maintenant ' + document.getElementById('gc').__rh.now().toFixed(2); })(r.mania?.notes || r.voie || r.taiko)].join(' | '))(document.getElementById('gc').__rh.st())");
      if (!new RegExp('^' + (gm === 'orbe' ? '(orbe)?' : gm) + ' \\| play \\| .*"(MAX|PARFAIT)":[1-9]').test(pinfo)) await fail('mode ' + gm + ' (mode | état | jugements | combo | étoiles | colonnes) : ' + pinfo);
      if (process.env.ORBE_HUD) { await pj("document.getElementById('gc').__api.pause(), 0"); await sleep(700); await cap('ui-pause-' + gm); }
      await pj("document.getElementById('gc').__rh.fail(), 0"); if (process.env.ORBE_HUD) { await sleep(900); await cap('ui-perdu-' + gm); await pj("document.getElementById('gc').__api.top = () => [['SS', 1004210, 100], ['S', 951200, 98.4], ['A', 803411, 94.12], ['B', 640020, 88.7], ['C', 510333, 81.2], ['D', 300120, 65.3], ['D', 120000, 52.1]].map(([g, s, a], i) => ({g, s, a, c: 410 - i * 50, d: Date.now() - i * 1e8, m: i % 2 ? 'HDDT' : '', pp: 90 - i * 9})), 0"); } await sleep(4500); await cap('ui-res-' + gm);
      const rinfo = await pj("[...document.querySelectorAll('.ob6 .rGrid small')].map(e => e.textContent).join(',')");
      const cat = !['touches', 'tambour'].includes(gm) ? 'aucun (morceaux d\'Orbe)' : await pj("document.getElementById('gc').__api.osuSearch('', '').then(L => L.length + ' séries, modes ' + [...new Set(L.flatMap(x => x.beatmaps.map(b => b.mode)))].join('/'), e => 'erreur ' + e.message)");
      if (['touches', 'tambour'].includes(gm) && !/^[1-9]\d* séries, modes (taiko|mania)$/.test(cat)) await fail('catalogue du mode ' + gm + ' : ' + cat);
      modeInfo += gm + ' : ' + pinfo + ' · catalogue ' + cat + ' · résultats ' + rinfo + ' · ';
      }
      // puis dans le moteur natif : la partie va jusqu'au bout (8 s en essai), ses captures sont gardées
      await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.getElementById('gc').__ui.show('sel'), 0");
      m = ''; for (let i = 0; i < 40 && m !== 'ready'; i++) { await sleep(500); m = await pj("document.getElementById('gc').__rh.st().mode"); }
      await pj("document.getElementById('gc').__ui.play(), 0"); const seen = [];
      for (let i = 0; i < 60; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); if (seen.at(-1) !== m) seen.push(m); if (m === 'over') break; }
      const ninfo = await pj("(r => [r.mode, r.score, JSON.stringify(r.counts), r.maxCombo, Math.round(r.natFps || 0) + ' ips', r.natSlow + ' lentes', 'pourquoi : ' + (r.natWhy || '-')].join(' | '))(document.getElementById('gc').__rh.st())");
      await sleep(2500); await cap('ui-nres-' + gm);
      try { const d = fs.readFileSync(require('path').join(require('os').tmpdir(), 'orbe-dernier-essai.txt'), 'utf8').trim(); for (const f of fs.readdirSync(d)) if (f.startsWith('shot-')) fs.copyFileSync(require('path').join(d, f), require('path').join(require('os').tmpdir(), 'orbe-mode-' + gm + '-' + f)); } catch {}
      if (!/^over \| .*"(MAX|PARFAIT)":[1-9]/.test(ninfo) || / 0 ips/.test(ninfo)) await fail('mode ' + gm + ' dans le moteur (' + seen.join('>') + ') : ' + ninfo);
      modeInfo += 'moteur : ' + ninfo + ' · ';
      await pj("document.getElementById('gc').__api.setMods([]), 0");
    }
    if (process.env.ORBE_NOTES) {  // les notes SS à D dessinées : dans la liste et les scores (posées à la main), puis en grand sur l'écran de fin ; l'image doit être là
      const N = "['SS','S','A','B','C','D','F']"; await pj(`document.querySelector('.ob6 .modeB[data-m="orbe"]').click(), document.getElementById('gc').__ui.show('sel'), 0`); await sleep(2500);
      const n = await pj(`(() => { const L = ${N}; [...document.querySelectorAll('.ob6 .diff .gr')].forEach((e, i) => { e.className = 'gr gr' + L[i % 7]; e.textContent = L[i % 7]; });
        const B = document.querySelector('.ob6 .lbList'); B.replaceChildren(...L.slice(0, 6).map((g, i) => { const r = document.createElement('div'); r.className = 'sc px'; r.innerHTML = '<span class="n">#' + (i + 1) + '</span><span class="gr gr' + g + '">' + g + '</span><div class="nm"><b>Joueur</b><small>23/12/2026</small></div><div class="pts"><b>812 400</b><small>97.20 %</small></div>'; return r; }));
        return [...document.querySelectorAll('.ob6 .gr')].filter(e => getComputedStyle(e).backgroundImage.startsWith('url')).length; })()`);
      await sleep(900); await cap('ui-notes'); if (n < 7) await fail('notes : ' + n + ' images'); modeInfo += 'notes : ' + n + ' · '; }
    if (process.env.ORBE_ADJ) {  // 30 frappes en retard de 30 ms : le décalage n'a pas bougé tout seul, le bouton de l'écran de fin le règle
      const G = "document.getElementById('gc')", off = () => pj("+document.getElementById('rhOffset').value");
      await pj(`document.getElementById('obNative').value = '0', document.querySelector('.ob6 .modeB[data-m="orbe"]').click(), ${G}.__api.setMods(['NF']), ${G}.__ui.show('sel'), 0`); await sleep(1500); for (let i = 0; i < 40 && await pj(G + '.__rh.st().mode') !== 'ready'; i++) await sleep(500);
      const o0 = await off(); await pj(G + '.__ui.play(), 0'); for (let i = 0; i < 40 && await pj(G + '.__rh.st().mode') !== 'play'; i++) await sleep(300); await sleep(1500);
      await pj(`(r => { r.dts = Array(30).fill(.03 * (r.pk || 1)); r.c.len = -9; })(${G}.__rh.st()), 0`); await sleep(4500); await cap('ui-decalage');
      const o1 = await off(), t = await pj("document.querySelector('.rAdj')?.textContent || ''"); await pj("document.querySelector('.rAdj button')?.click(), 0"); await sleep(300); const o2 = await off(), t2 = await pj("document.querySelector('.rAdj')?.textContent || ''");
      if (o1 !== o0 || o2 !== o0 + 30 || !/30 ms/.test(t)) await fail('décalage : ' + [o0, o1, o2, t, t2].join(' | ')); modeInfo += 'décalage : ' + [o0, o1, o2, t, t2].join(' | ') + ' · '; }
    // le tutoriel d'un mode (ORBE_TUTO=aiguillage,…) : le bouton du bas, le bandeau des consignes, la partie jusqu'au bout (Auto), rien d'enregistré
    // « mode:moteur » : le même tutoriel dans le moteur natif, ses consignes prises en captures
    const last = () => { try { const d = fs.readFileSync(require('path').join(require('os').tmpdir(), 'orbe-dernier-essai.txt'), 'utf8').trim(); return d; } catch { return ''; } };
    const natShots = nom => { const d = last(); if (d && dir) for (const f of fs.readdirSync(d)) if (f.startsWith('shot-')) fs.copyFileSync(require('path').join(d, f), require('path').join(dir, nom + '-' + f)); };
    for (const it of (process.env.ORBE_TUTO || '').split(',').filter(Boolean)) { const [gm, nat] = it.split(':');
      if (nat) {
        await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.querySelector('.ob6 .modeB[data-m=\"" + gm + "\"]').click(), document.getElementById('gc').__api.setMods(['AT']), document.getElementById('gc').__ui.show('sel'), 0"); await sleep(2500);
        await pj("document.querySelector('.ob6 .ft [data-f=tuto]').click(), 0"); let m = ''; for (let i = 0; i < 150 && m !== 'over'; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); if (i === 15 && m !== 'native') break; }
        const info = await pj("(r => [r.mode, JSON.stringify(r.counts), Math.round(r.natFps || 0) + ' ips', r.tuto?.length + ' consignes', r.noSave ? 'non enregistré' : 'ENREGISTRÉ', r.natWhy || '-'].join(' | '))(document.getElementById('gc').__rh.st())");
        natShots('tuto-' + gm); modeInfo += 'tutoriel ' + gm + ' dans le moteur : ' + info + ' · '; await sleep(1500); await cap('ui-tutores-' + gm);
        if (!/^over \| .*"(MAX|PARFAIT)":[1-9].*\| [1-9]\d* ips \| [1-9].*\| non enregistré/.test(info) || /"RATÉ":[1-9]/.test(info)) await fail('tutoriel ' + gm + ' dans le moteur : ' + info);
        await pj("document.getElementById('gc').__api.setMods([]), 0"); continue;
      }
      await pj("document.getElementById('obNative').value = '0', document.querySelector('.ob6 .modeB[data-m=\"" + gm + "\"]').click(), document.getElementById('gc').__api.setMods(['AT']), document.getElementById('gc').__ui.show('sel'), 0"); await sleep(1500);
      await pj("document.querySelector('.ob6 .ft [data-f=tuto]').click(), 0");
      // vraiment à l'écran : dans la vue, en haut, et rien par-dessus (offsetParent seul ne le dit pas) ; texte et place lus d'un seul coup, tout ce qui est vu est noté
      let ban = '', seen = '{}'; const vus = [];
      for (let i = 0; i < 75; i++) { await sleep(200);
        seen = await pj("(b => { if (!b) return '{}'; const r = b.getBoundingClientRect(), R = document.getElementById('gc').__rh; b.style.pointerEvents = 'auto'; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); b.style.pointerEvents = ''; return JSON.stringify({ok: !b.hidden && r.width > 100 && r.top >= 0 && r.bottom < innerHeight / 2 && b.contains(t), cache: b.hidden, txt: b.textContent, x: r.x, y: r.y, w: r.width, h: r.height, vue: innerWidth + 'x' + innerHeight, mode: R.st().mode, now: +R.now().toFixed(2)}); })(document.getElementById('obTuto'))");
        const v = JSON.parse(seen); if (vus.at(-1)?.txt !== v.txt || vus.at(-1)?.cache !== v.cache) vus.push(v); if (v.ok) { ban = v.txt; break; } }
      if (!ban) await fail('tutoriel ' + gm + ' : bandeau jamais visible ' + JSON.stringify(vus));
      await sleep(700); await cap('ui-tuto-' + gm); if (!ban) await fail('tutoriel ' + gm + ' : pas de bandeau de consignes · ' + await pj("(r => JSON.stringify({tuto: r.tuto && r.tuto.length, key: r.info && r.info.key, mode: r.mode, gm: r.gm, why: r.natWhy, box: !!document.getElementById('obTuto'), boxIn: !!document.getElementById('obTuto')?.isConnected, hid: document.getElementById('obTuto')?.hidden}))(document.getElementById('gc').__rh.st())"));
      let m = ''; for (let i = 0; i < 120 && m !== 'over'; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); }
      const info = await pj("(r => [r.mode, JSON.stringify(r.counts), r.noSave ? 'non enregistré' : 'ENREGISTRÉ'].join(' | '))(document.getElementById('gc').__rh.st())");
      modeInfo += 'tutoriel ' + gm + ' : « ' + ban.slice(0, 60) + ' » · ' + info + ' · ';
      if (m !== 'over' || /ENREGISTRÉ/.test(info)) await fail('tutoriel ' + gm + ' : ' + info);
      await pj("document.getElementById('gc').__api.setMods([]), 0");
    }
    // un replay dans le moteur (ORBE_REPLAY=1) : les 8 premières secondes frappées pile, puis plus rien : exactement ces notes sont touchées
    if (process.env.ORBE_REPLAY) for (const speed of [1, .5]) {
      await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.querySelector('.ob6 .modeB[data-m=\"orbe\"]').click(), document.getElementById('gc').__api.setMods([]), document.getElementById('gc').__ui.show('sel'), 0"); await sleep(3000);
      const want = await pj("(T => { const r = T.st(), t1 = r.notes[0].t + 8, f = [[-3000, 256, 192, 0]], e = []; let i = 0, n = 0; for (const o of r.notes) { if (o.t > t1 || o.kind !== 'circle') break; n++; const k = i++ % 2 ? 'm2' : 'm0', x = Math.round(o.x * 2), y = Math.round(o.y * 2); f.push([Math.round(o.t * 1000) - 5, x, y, 0], [Math.round(o.t * 1000) + 5, x, y, 1]); e.push([Math.round(o.t * 1000), k, 1], [Math.round(o.t * 1000) + 40, k, 0]); } T.essai = T.rpPlay({v: 1, d: 1, song: +/^rh(\\d+)/.exec(r.info.key)[1], diff: r.diff, mods: [], n: 'Essai', ms: [r.notes[0].t + 4, r.notes[0].t + 6], f, e}, " + speed + "); return n; })(document.getElementById('gc').__rh)");
      let m = ''; for (let i = 0; i < 100 && m !== 'over'; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); if (i === 15 && m !== 'native') break; }
      const info = await pj("(r => [r.mode, r.counts.PARFAIT + ' touchées', Math.round(r.natFps || 0) + ' ips', r.noSave ? 'non enregistré' : 'ENREGISTRÉ', r.natWhy || '-'].join(' | '))(document.getElementById('gc').__rh.st())");
      natShots('replay-' + speed); modeInfo += 'replay ×' + speed + ' dans le moteur : ' + want + ' notes · ' + info + ' · ';
      if (!(want >= 2) || !info.startsWith('over | ' + want + ' touchées | ') || / 0 ips|ENREGISTRÉ/.test(info)) await fail('replay ×' + speed + ' dans le moteur, ' + want + ' notes : ' + info);
      await pj("document.getElementById('gc').__ui.show('sel'), 0"); await sleep(1500);
      const after = await pj("(r => r.mode + ' ' + !!r.replay)(document.getElementById('gc').__rh.st())"); if (after !== 'ready false') await fail('après le replay, la map normale : ' + after);
    }
    return modeInfo; };
    if ((await st()).screen !== 'menu') await fail('écrans : pas de menu au départ');
    await cap('ui-menu'); await key('Enter'); await sleep(700); await cap('ui-menu-ouvert');
    if (!(await st()).open) await fail('menu : Entrée n\'ouvre pas les boutons');
    await key('Enter'); await sleep(300); await key('Enter'); await sleep(1200);
    if ((await st()).screen !== 'sel') await fail('menu : Jouer puis Solo ne mènent pas au choix des maps');
    await cap('ui-choix');
    if (process.env.ORBE_PAGE) {  // la page de profil (un historique inventé) puis la page de chargement, jusque pendant la partie du moteur
      await pj("(async () => { const c = document.getElementById('gc'), G = c.__rh.games(), S = c.__api.items(), g = ['SS', 'S', 'S', 'A', 'A', 'B', 'C']; G.orbeHist = Array.from({length: 260}, (_, i) => { const m = S[(i * 37) % S.length], mo = i % 5 ? 'orbe' : 'cavale'; return {mo, d: Date.now() - (260 - i) * 3e6 * 3, k: i % 50 === 49 ? 'rhdisparue' + i : m.res + (mo === 'orbe' ? '' : '#cavale'), n: m.name, df: m.v, s: 200000 + i * 3100, a: 91 + (i * 7 % 90) / 10, ur: 110, pp: Math.round(20 + (i * 53 % 160)), g: g[i % 7], m: ['', 'HD', 'HDDT', ''][i % 4], f: i % 11 === 10 ? 1 : 0, t: 150, c: 100 + i, st: m.st || 3, F: 0, sy: 'Mixte'}; }); c.__ui.show('sel'); })()"); await sleep(1500);
      await pj("document.querySelector('.ob6 .me').click(), 0"); await sleep(1500); await cap('page-profil'); const P = "(r => [r.children.length, r.querySelectorAll('button.pL').length, document.querySelector('.ob6 .pGros small').textContent, document.querySelector('.ob6 .pGros div:last-child b').textContent].join(' | '))(document.querySelector('.ob6 .pLignes'))", o1 = await pj(P);
      await pj("document.querySelector('.ob6 .modeB[data-m=cavale]').click(), 0"); await sleep(1500); await cap('page-profil-dash'); const o2 = await pj(P);
      await pj("document.querySelector('.ob6 .pCarte .lbTabs button:last-child').click(), 0"); await sleep(900); await cap('page-profil-tous'); const o4 = await pj("(c => { const a = c.__api, n = ['orbe', 'cavale'].reduce((s, m) => s + a.profil(m).pp, 0), t = a.profil('tous').pp; return document.querySelectorAll('.ob6 .pJ').length + ' jeux ' + (Math.abs(n - t) < .01) + ' ' + Math.round(t); })(document.getElementById('gc'))"); await pj("document.querySelectorAll('.ob6 .pJ')[1].click(), 0"); await sleep(600); if (!/^15 jeux true/.test(o4) || await pj("document.querySelectorAll('.ob6 .pJ').length || !document.querySelector('.ob6 button.pL')")) await fail('profil global : ' + o4); await pj("document.querySelector('.ob6 button.pL').click(), 0"); await sleep(2500); const o3 = await pj("(s => s.screen + ' ' + s.sel)(document.getElementById('gc').__ui.state())"); await cap('page-profil-map');
      if (!/^sel /.test(o3) || !/^100 \| \d+ \|/.test(o1)) await fail('profil : ' + [o1, o2, o3].join(' ·· '));
      await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.getElementById('gc').__api.setMods(['AT', 'HD']), 0"); await sleep(6000); await pj("document.getElementById('gc').__ui.play(), 0"); await sleep(900); await cap('page-charge');
      const vus = []; for (let i = 0; i < 60; i++) { await sleep(250); const v = await pj("(c => { const f = document.querySelector('.ob6 .scr.load'); return c.__rh.st().mode + ' ' + (document.querySelector('.ob6').classList.contains('hidden') ? 'jeu' : f.classList.contains('on') ? f.className : c.__ui.state().screen); })(document.getElementById('gc'))"); if (vus.at(-1) !== v) { vus.push(v); if (/natif/.test(v)) await cap('page-natif'); } if (/^over/.test(v)) break; }
      await pj("document.getElementById('obNative').value = '0', document.getElementById('gc').__ui.show('sel'), 0"); await sleep(2500); await pj("document.getElementById('gc').__ui.play(), 0"); for (let i = 0; i < 60; i++) { await sleep(100); const v = await pj("(c => c.__rh.st().mode + ' ' + (document.querySelector('.ob6').classList.contains('hidden') ? 'jeu' : 'page'))(document.getElementById('gc'))"); if (vus.at(-1) !== v) vus.push(v); if (/jeu/.test(v)) break; } await sleep(300); await cap('page-orbe');
      const e = await pj('__e.slice()'); if (e.length) throw new Error('pages : ' + e[0]); return 'pages : ' + [o1, o2, o4, o3].join(' ·· ') + ' ·· ' + vus.join(' > '); }
    if (process.env.ORBE_CATS) {  // les catalogues (ORBE_CATS=mdm,osu:prisme,…) : une map téléchargée depuis chacun, son mode ouvert, une partie en Auto
      let out = ''; await key('F4'); await sleep(1200);
      for (const t of process.env.ORBE_CATS.split(',')) {
        if (!(await st()).imp) { await key('F4'); await sleep(800); } await pj(`${U}.impTab('${t}'), 0`); let n = 0; for (let i = 0; i < 40 && !n; i++) { await sleep(500); n = await pj("document.querySelectorAll('.ob6 .bm').length"); } await sleep(2500); const nm = t.replace(':', '-'); out += await pj(`(async () => { const U = [...document.querySelectorAll('.ob6 .bm .cv')].slice(0, 6).map(c => c.style.backgroundImage.slice(5, -2)); const r = await Promise.all(U.map(u => new Promise(ok => { const i = new Image(); i.onload = () => ok(1); i.onerror = () => ok(0); i.src = u; }))); return 'pochettes ' + r.join('') + (r.includes(0) ? ' ' + U[r.indexOf(0)] : '') + ' '; })()`); await cap('cat-' + nm); if (!n) await fail('catalogue ' + t + ' vide : ' + await pj("document.querySelector('.ob6 .impList').textContent.slice(0, 200)"));
        // la première qui se télécharge parmi les cinq premières
        let msg = '', ok = false; for (let k = 0; k < 5 && !ok; k++) { await pj(`document.querySelectorAll('.ob6 .bm .row .btn')[${k}].click(), 0`); for (let i = 0; i < 90; i++) { await sleep(500); if (!(await st()).imp) { ok = true; break; } msg = await pj("document.querySelector('.ob6 .impMsg').textContent"); if (/impossible/.test(msg)) break; if (i % 10 === 9) console.log('CAT ' + t + ' ' + i / 2 + ' s : ' + msg); } if (!ok) out += '[' + msg + '] '; }
        if (!ok) await fail('catalogue ' + t + ' : rien de téléchargé, ' + msg);
        await pj("document.getElementById('obNative').value = '0', document.getElementById('gc').__api.setMods(['AT']), 0"); let m = ''; for (let i = 0; i < 40 && m !== 'ready'; i++) { await sleep(500); m = await pj("document.getElementById('gc').__rh.st().mode"); } await sleep(1200); await cap('cat-' + nm + '-choix');
        await pj("document.getElementById('gc').__ui.play(), 0"); for (let i = 0; i < 60; i++) { await sleep(500); if (await pj("(r => r.mode === 'play' && document.getElementById('gc').__rh.now() > (r.voie || r.mania?.notes || r.notes)[0].t + 6)(document.getElementById('gc').__rh.st())")) break; } await cap('cat-' + nm + '-jeu');
        const i1 = await pj("(r => [r.gm, r.info.name, r.info.bpm + ' BPM', r.stars?.toFixed(2) + ' étoiles', (r.voie || r.mania?.notes || r.notes).length + ' notes', r.mode, JSON.stringify(r.counts)].join(' | '))(document.getElementById('gc').__rh.st())"); out += t + ' : ' + i1 + ' ·· ';
        if (!/play \| .*"(MAX|PARFAIT)":[1-9].*"RATÉ":0/.test(i1)) await fail('catalogue ' + t + ' : ' + i1);
        await pj("document.getElementById('gc').__rh.fail(), 0"); await sleep(3000); await pj("document.getElementById('gc').__ui.show('sel'), 0"); await sleep(600);
        if (process.env.ORBE_CATS_NAT) { await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', 0"); await pj("document.getElementById('gc').__ui.play(), 0"); let q = ''; for (let i = 0; i < 40 && q !== 'over'; i++) { await sleep(1000); q = await pj("document.getElementById('gc').__rh.st().mode"); }
          const n2 = await pj("(r => [r.mode, JSON.stringify(r.counts), Math.round(r.natFps || 0) + ' ips', r.natWhy || '-'].join(' | '))(document.getElementById('gc').__rh.st())"); out += 'moteur : ' + n2 + ' ·· '; if (!/^over \| .*"(MAX|PARFAIT)":[1-9].*"RATÉ":0/.test(n2)) await fail('catalogue ' + t + ' dans le moteur : ' + n2); await sleep(1500); await pj("document.getElementById('gc').__ui.show('sel'), 0"); await sleep(600); }
      }
      const e = await pj('__e.slice()'); if (e.length) throw new Error('catalogues : ' + e[0]); return 'catalogues : ' + out; }
    if (process.env.ORBE_LAG) {  // la fluidité des menus : l'écart entre les images et le temps de calcul, écran par écran, puis à chaque changement de mode
      await pj(`(() => { const R0 = window.requestAnimationFrame.bind(window); window.__cb = 0; window.requestAnimationFrame = f => R0(t => { const q = performance.now(); f(t); window.__cb += performance.now() - q; });
        window.__lag = (ms, act) => new Promise(ok => { const d = [], c = [], lf = []; let l = 0; const po = new PerformanceObserver(x => x.getEntries().forEach(e => lf.push(Math.round(e.duration) + ':' + e.scripts.map(s => (s.sourceFunctionName || s.invoker || '?').slice(0, 24) + ' ' + Math.round(s.duration)).join('+')))); try { po.observe({type: 'long-animation-frame'}); } catch {} const t0 = performance.now(); act?.(); const f = t => { if (l) { d.push(t - l); c.push(window.__cb); } window.__cb = 0; l = t; if (t - t0 < ms) R0(f); else { po.disconnect(); const s = [...d].sort((a, b) => a - b), k = [...c].sort((a, b) => a - b), q = (L, p) => L[Math.min(L.length - 1, L.length * p | 0)].toFixed(1); ok(Math.round(1000 * d.length / d.reduce((a, b) => a + b, 0)) + ' ips, 99 % ' + q(s, .99) + ', pire ' + q(s, 1) + ' ms, calcul ' + q(k, .5) + ' / ' + q(k, .99) + ' ms' + (lf.length ? ' [' + lf.slice(0, 4).join(' ; ') + ']' : '')); } }; R0(f); }); })(), 0`);
      const L = [], U = "document.getElementById('gc').__ui", m = async (n, a, ms = 2500) => { L.push(n + ' : ' + await pj(`__lag(${ms}, () => { ${a} })`)); console.log('LAG ' + L.at(-1)); };
      await pj(U + ".show('menu'), 0"); await sleep(1500); await m('accueil', ''); await m('accueil ouvert', "document.querySelector('.ob6 .logo').click()"); await m('vers le choix', U + ".show('sel')"); await sleep(800); await m('choix', '');
      if (process.env.ORBE_ESSAI_JS) { console.log('LAG ' + (await pj(fs.readFileSync(process.env.ORBE_ESSAI_JS, 'utf8'))).replace(/\n/g, ' ')); if (process.env.ORBE_LAG === '0') return 'essai'; }
      await m('défiler', "let i = 0; const h = setInterval(() => { document.querySelector('.ob6 .car').dispatchEvent(new WheelEvent('wheel', {deltaY: 160, bubbles: true, cancelable: true})); if (++i > 25) clearInterval(h); }, 80)"); await m('au hasard', "document.querySelector('.ob6 .ft [data-f=rnd]')?.click()");
      for (const gm of (process.env.ORBE_LAG === '1' ? 'touches,tambour,aiguillage,pulsar,neotha,valse,cavale,orbites,forge,prisme,ricochet,sillage,liane,titan' : process.env.ORBE_LAG).split(',')) await m(gm, `const b = document.querySelector('.ob6 .modeB[data-m="${gm}"]'); b.onpointerenter(); setTimeout(() => b.click(), 300)`, 2500);
      if (process.env.ORBE_PROFIL) { const d = require('electron').BrowserWindow.getAllWindows().find(w => w.webContents.mainFrame.framesInSubtree.some(f => f.name.includes('orbe')))?.webContents.debugger ?? require('electron').BrowserWindow.getAllWindows()[0].webContents.debugger, ss = [undefined]; d.attach('1.3'); d.on('message', (_, n, p) => { if (n === 'Target.attachedToTarget') ss.push(p.sessionId); }); await d.sendCommand('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: false, flatten: true}); await sleep(500);
        for (const [n, act] of [['mode', "document.querySelector('.ob6 .modeB[data-m=aiguillage]').click()"], ['mode2', "document.querySelector('.ob6 .modeB[data-m=prisme]').click()"], ['défiler', "for (let i = 0; i < 20; i++) setTimeout(() => document.querySelector('.ob6 .car').dispatchEvent(new WheelEvent('wheel', {deltaY: 160, bubbles: true, cancelable: true})), i * 80)"]]) {
          for (const x of ss) try { await d.sendCommand('Profiler.enable', {}, x); await d.sendCommand('Profiler.setSamplingInterval', {interval: 500}, x); await d.sendCommand('Profiler.start', {}, x); } catch {}
          await pj(act + ', 0').catch(() => pj(act)); await sleep(2500);
          for (const x of ss) try { const {profile: P} = await d.sendCommand('Profiler.stop', {}, x); fs.writeFileSync(require('path').join(dir, 'profil-' + n + '-' + (x || 'page').slice(0, 6) + '.json'), JSON.stringify(P)); } catch {} } }
      await m('réglages', "document.querySelector('.ob6 .ft [data-f=opt]').click()"); await key('Escape'); return 'fluidité : ' + L.join(' · '); }
    if (process.env.ORBE_MODES_ONLY) { await pj(`(i => { i.value = 'neon laser'; i.dispatchEvent(new Event('input')); })(document.querySelector('.ob6 .srch input')), 0`); await sleep(700); for (let i = 0; i < 40 && !await pj("!!document.querySelector('.ob6 .set')"); i++) await sleep(500); await pj("document.querySelector('.ob6 .set').click(), 0"); await sleep(260); await cap('ui-vague'); await pj("document.querySelectorAll('.ob6 .diff')[2]?.dispatchEvent(new PointerEvent('pointerover', {bubbles: true})), 0"); await sleep(350); await cap('ui-survol'); await sleep(1900); await cap('ui-choisi'); { const u = await pj("(async () => { const b = document.querySelector('.ob6 .wDens'), r = b.getBoundingClientRect(), o = {bubbles: true, clientX: r.left + r.width * .6, clientY: r.top + 20}; b.dispatchEvent(new PointerEvent('pointermove', o)); b.dispatchEvent(new MouseEvent('click', o)); await new Promise(k => setTimeout(k, 500)); return document.getElementById('gc').__api.pvPos(); })()"); await cap('ui-courbe'); if (!(u > .58 && u < .64)) await fail('clic sur la courbe : ' + u); } await pj(`(p => { const r = p.getBoundingClientRect(); p.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: r.left + 60, clientY: r.top + 20})); })(document.querySelectorAll('.ob6 .diff')[1]), 0`); await sleep(400); await cap('ui-clic-droit'); await key('Escape'); await pj("document.querySelector('.ob6 .ctxM')?.remove(), 0"); await pj(`document.querySelector('.ob6 .ft [data-f=opt]').click(), 0`); await sleep(600); const regl = await pj("(() => { document.querySelector('.ob6 .setNav [title=Swing]').click(); const p = document.querySelector('.ob6 .setP').getBoundingClientRect(), r = document.querySelector('.ob6').getBoundingClientRect(), n = document.querySelector('.ob6 .setNav').getBoundingClientRect(); return p.bottom <= r.bottom + 1 && n.bottom <= r.bottom + 1; })()") ; await sleep(2500); const swingVu = await pj("(() => { const h = [...document.querySelectorAll('.ob6 .setB h3')].find(e => e.textContent === 'Swing').getBoundingClientRect(), b = document.querySelector('.ob6 .setB').getBoundingClientRect(); return h.top >= b.top - 2 && h.bottom <= b.bottom; })()"); if (!swingVu) await fail('le bouton Swing des réglages ne descend pas jusqu\'à Swing'); await cap('ui-reglages-swing'); await key('Escape'); await sleep(400); if (!regl) await fail('les réglages dépassent du menu');  // le même morceau que la visite (ses notes commencent tôt)
      // les notes de maps d'Orbe, pour les comparer à des replays : ORBE_NOTES=titre|mode|numéro de difficulté/…
      if (process.env.ORBE_NOTES) { const out = []; for (const q of process.env.ORBE_NOTES.split('/')) { const [ti, gm, di] = q.split('|');
        await pj(`document.querySelector('.ob6 .modeB[data-m="${gm}"]').click(), (i => { i.value = ${JSON.stringify(ti)}; i.dispatchEvent(new Event('input')); })(document.querySelector('.ob6 .srch input')), 0`); await sleep(1500); await pj("document.querySelector('.ob6 .set').click(), 0"); await sleep(1500); await pj(`document.querySelectorAll('.ob6 .diff')[${di}].click(), 0`); await sleep(2500);
        for (let i = 0; i < 60 && await pj("document.getElementById('gc').__rh.st().mode") !== 'ready'; i++) await sleep(500);
        out.push(JSON.parse(await pj("(r => JSON.stringify({n: r.info?.name, df: r.diff, gm: r.gm, od: document.getElementById('gc').__api.stats?.()?.od, stars: r.stars, ech: r.ech, L: (r.voie || []).map(n => ({t: n.t, end: n.end, lane: n.lane, hold: n.hold, kind: n.kind, j: n.j}))}))(document.getElementById('gc').__rh.st())"))); }
        fs.writeFileSync(require('path').join(dir, 'notes.json'), JSON.stringify(out)); return 'notes : ' + out.map(o => [o.n, o.df, o.gm, o.od, o.stars, o.L.length].join(' ')).join(' · '); }
      // les replays : un joueur imprécis (touches ou souris) joue 6 secondes puis lâche tout et perd ; le replay, dans Orbe puis dans le moteur, doit finir pareil
      if (process.env.ORBE_REPLAY) { const G0 = "document.getElementById('gc')", rst = () => pj(`(r => [r.mode, JSON.stringify(r.counts), r.maxCombo, r.score, r.rec ? r.rec.e.length + '/' + r.rec.f.length : '-', Math.round(r.natFps || 0), r.natWhy || ''])(${G0}.__rh.st())`), att = async (q, n = 60) => { let x; for (let i = 0; i < n; i++) { await sleep(400); x = await rst(); if (x[0] === q) return x; } throw new Error('replay : ' + q + ' jamais atteint, ' + x.join(' | ')); };
        let out = ''; for (const gm of process.env.ORBE_REPLAY.split(',')) {
          await pj(`document.getElementById('obNative').value = '0', globalThis.__obNatTest = true, document.querySelector('.ob6 .modeB[data-m="${gm}"]').click(), ${G0}.__api.setMods([]), ${G0}.__ui.show('sel'), 0`); await sleep(1500); await att('ready');
          await pj(`${G0}.__ui.play(), 0`); await att('play');
          await pj(`(() => { const rh = ${G0}.__rh, r = rh.st(), gm = '${gm}', L = r.mania?.notes || r.taiko || r.voie, K = {touches: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], forge: ['Space', 'ArrowLeft', 'ArrowRight'], aiguillage: ['ArrowLeft', 'ArrowRight'], pulsar: []}[gm], ev = (t, code) => window.dispatchEvent(new KeyboardEvent(t, {code, bubbles: true})); let i = 0; const fin = L[0].t + 6;
            globalThis.__joueur = setInterval(() => { const now = rh.now(); if (now > fin) return clearInterval(__joueur); while (i < L.length && L[i].t + ((i * 37 % 9) - 4) * .012 <= now) { const n = L[i++];
              if (gm === 'neotha') { const Z = innerHeight * .62 / 3; window.dispatchEvent(new MouseEvent('mousemove', {clientX: innerWidth / 2 + ((L[i]?.gx ?? 1) - 1) * Z, clientY: innerHeight / 2 + ((L[i]?.gy ?? 1) - 1) * Z, bubbles: true})); }
              else { const c = K[n.lane]; ev('keydown', c); setTimeout(ev, Math.max(40, ((n.end || n.t) - n.t) * 1000), 'keyup', c); } } }, 4); })(), 0`);
          const hautPp = () => pj("parseInt(document.querySelector('.ob6 .me small').textContent.replace(/[^0-9]/g, ''), 10)"), pp0 = await hautPp();
          await pj(`${G0}.__rh.games(), (${G0}.__rh.games().orbeHist ||= []).push({d: 1, k: 'essai-pp-${gm}', mo: '${gm}', n: 'x', df: 'x', s: 1, a: 90, pp: 321, g: 'A', m: ''}), 0`);  // une partie à 321 pp : le haut de l'écran doit la compter dès les résultats
          const a = await att('over', 200); await sleep(2500); await cap('ui-rp-res-' + gm); const pp1 = await hautPp(); if (!(pp1 > pp0 + 300)) out += 'PP DU HAUT PAS À JOUR ' + pp0 + ' ' + pp1 + ' · ';
          const voir = "[...document.querySelectorAll('.ob6 .ft .btn')].filter(b => b.textContent.trim() === 'Revoir').at(-1)"; if (await pj(`${voir}?.hidden ?? true`)) throw new Error('replay ' + gm + ' : pas de bouton Revoir après la partie ' + a.join(' | '));
          const dd = await pj(`${G0}.__rh.st().rpD`);
          await pj(`${voir}.click(), 0`); await att('play'); await sleep(8000); await cap('ui-rp-' + gm); const b = await att('over', 200); await sleep(1500);
          await pj(`document.getElementById('obNative').value = '1', ${voir}.click(), 0`); await att('native'); const c = await att('over', 200);
          out += gm + ' : joué ' + a.slice(1, 5).join(' ') + ' · revu ' + b.slice(1, 4).join(' ') + ' · moteur ' + c.slice(1, 4).join(' ') + ' ' + c[5] + ' ips ' + c[6] + ' · ';
          for (const [n, x] of [['Orbe', b], ['moteur', c]]) if (x.slice(1, 4).join() !== a.slice(1, 4).join()) out += 'DIFFÉRENT dans ' + n + ' · ';
          if (!c[5]) out += 'PAS DE MOTEUR · ';
          // la liste des scores : les deux boutons du replay
          await pj(`globalThis.__top0 ??= ${G0}.__api.top, ${G0}.__api.top = () => [{g: 'A', s: 803411, a: 94.12, c: 210, d: ${dd}, m: '', pp: 60}, {g: 'B', s: 640020, a: 88.7, c: 120, d: 5, m: 'HD', pp: 40}], 0`); await key('Escape'); await sleep(2500); await cap('ui-rp-liste-' + gm);
          const nb = await pj("document.querySelectorAll('.ob6 .sc .rp button').length"); if (nb !== 2) out += 'BOUTONS ' + nb + ' · '; await pj(`${G0}.__api.top = __top0, 0`);
        } const e = await pj('__e.slice()'); if (e.length || /DIFFÉRENT|PAS DE|BOUTONS|PAS À JOUR/.test(out)) throw new Error('replays : ' + out + (e[0] || '')); return 'replays : ' + out; }
      const r = await runModes(), e = await pj('__e.slice()'); if (e.length) throw new Error('écrans : ' + e[0]); return 'modes : ' + r; }  // sans la visite des écrans : pour lancer plusieurs morceaux de l'essai côte à côte
    if (process.env.ORBE_JUMP_MODES) {  // avec les données d'un joueur copiées : seulement les modes, chacun lancé tout de suite dans le moteur
      let out = '';
      for (const gm of (process.env.ORBE_MODES || 'aiguillage').split(',')) {
        await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.querySelector('.ob6 .modeB[data-m=\"" + gm + "\"]').click(), document.getElementById('gc').__api.setMods(['AT']), document.getElementById('gc').__ui.show('sel'), 0");
        let m = ''; for (let i = 0; i < 40 && m !== 'ready'; i++) { await sleep(500); m = await pj("document.getElementById('gc').__rh.st().mode"); }
        await pj("document.getElementById('gc').__ui.play(), 0"); const seen = [];
        for (let i = 0; i < 60; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); if (seen.at(-1) !== m) seen.push(m); if (m === 'over') break; }
        out += gm + ' : ' + seen.join('>') + ' | ' + await pj("(r => [r.mode, r.score, JSON.stringify(r.counts), Math.round(r.natFps || 0) + ' ips', 'pourquoi : ' + (r.natWhy || '-')].join(' | '))(document.getElementById('gc').__rh.st())") + ' · ';
      }
      return 'modes seuls : ' + out + ' erreurs : ' + await pj('__e.join(" / ")');
    }
    await pj(`(i => { i.focus(); i.value = 'neon laser'; i.dispatchEvent(new Event('input')); })(document.querySelector('.ob6 .srch input')), 0`); await sleep(600);
    const n = await pj(`document.querySelectorAll('.ob6 .set').length`); if (n !== 1) await fail('recherche : ' + n + ' morceaux pour « laser cosmique »');
    await pj(`document.querySelector('.ob6 .set').click(), 0`); await sleep(2500);
    const nd = await pj(`document.querySelectorAll('.ob6 .diff').length`); if (nd < 3) await fail('le morceau ne montre pas ses difficultés : ' + nd);
    await key('ArrowDown'); await sleep(300); await key('ArrowUp'); await sleep(2500); await cap('ui-volcan');
    if (await pj("document.querySelectorAll('.ob6 .lbTabs b').length") !== 2) await fail('les onglets des scores (tous, avec ces mods) manquent');
    // le menu d'une map (clic droit sans bouger), puis Échap le ferme
    await pj(`(p => { const r = p.getBoundingClientRect(); p.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: r.left + 60, clientY: r.top + 20})); })(document.querySelectorAll('.ob6 .diff')[1]), 0`); await sleep(400);
    const ctx = await pj("[...document.querySelectorAll('.ob6 .ctxM .ctxI')].map(b => b.textContent).join(' / ')"); await cap('ui-menu-map'); await key('Escape'); await sleep(200);
    if (!/^Jouer/.test(ctx) || await pj("!!document.querySelector('.ob6 .ctxM')")) await fail('menu de la map (clic droit) : ' + (ctx || 'absent'));
    global.__orbeCtx = ctx;
    const fq = async q => { await pj(`(i => { i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', {bubbles: true})); })(document.querySelector('.ob6 .srch input')), 0`); await sleep(900); return pj("document.querySelector('.ob6 .fCount')?.textContent || ''"); };
    const q0 = await pj("document.querySelector('.ob6 .srch input').value"), qAll = await fq(''), qNone = await fq('stars>99'), qSome = await fq('stars<3'); await fq(q0); global.__orbeSearch = 'recherche : tout ' + qAll + ' · stars>99 ' + qNone + ' · stars<3 ' + qSome;
    await key('F1'); await sleep(700); await pj("window.__U = 1, document.querySelector('.ob6 .mod[data-m=HD]')?.click(), 0"); await sleep(500); await cap('ui-mods'); await pj("document.querySelector('.ob6 .mod[data-m=HD]')?.click(), 0"); await key('Escape'); await sleep(400);
    await key('Escape'); await sleep(600);  // efface la recherche
    if (await pj(`document.querySelector('.ob6 .srch input').value`)) await fail('Échap n\'efface pas la recherche');
    await pj(`document.querySelector('.ob6 .ft [data-f=opt]').click(), 0`); await sleep(700); await cap('ui-reglages');
    if ((await st()).sides !== 'set') await fail('réglages non ouverts'); await key('Escape'); await sleep(500);
    // l'import : NeoMusic, un catalogue par mode (osu! pour Orbe, Rain, Thunder ; Rhythia pour Focus), tes fichiers
    await key('F4'); await sleep(2500); await cap('ui-import-neomusic'); if ((await st()).imp !== 'mu') await fail('import non ouvert');
    const off = await pj("[document.querySelector('.ob6'), document.body, document.documentElement].reduce((n, e) => n + e.scrollTop, 0) + Math.round(document.querySelector('.ob6 .tb').getBoundingClientRect().top)"); if (off) await fail('la vue a défilé de ' + off + ' px');
    const muInfo = await pj("[document.querySelectorAll('.ob6 .imp .tr').length, document.querySelector('.ob6 .imp .impList')?.textContent.slice(0, 80)].join(' | ')");
    await pj(`${U}.impTab('osu:touches'), 0`); await sleep(6000); await cap('ui-import-rain');
    if (!await pj("[...document.querySelectorAll('.ob6 .impBar select option')].some(o => o.textContent === '7K')")) await fail('catalogue Rain : pas de choix du nombre de touches');
    await pj(`${U}.impTab('rhy'), 0`); await sleep(6000); await cap('ui-import-focus');
    await pj(`${U}.impTab('osu:orbe'), 0`); await sleep(6000); await cap('ui-import-osu');
    const osuInfo = await pj(`(async () => { const c = document.querySelector('.ob6 .bm .cv'), u = c ? getComputedStyle(c).backgroundImage.slice(5, -2) : ''; const ok = u ? await new Promise(r => { const i = new Image(); i.onload = () => r('image chargée ' + i.width); i.onerror = () => r('image refusée'); i.src = u; }) : 'pas de pochette';
      return [document.querySelector('.ob6 .tabB.on')?.textContent, document.querySelectorAll('.ob6 .impBar > *').length, document.querySelectorAll('.ob6 .bm').length, ok].join(' | '); })()`);
    await pj(`${U}.impTab('files'), 0`); await sleep(800); await cap('ui-import-fichiers'); await key('Escape'); await sleep(500);
    if ((await st()).imp) await fail('Échap ne ferme pas l\'import');
    if (!await pj("!!document.getElementById('rhImpMsg')")) await fail('le bloc d\'import de l\'ancien Orbe a quitté la page');
    // les tris d'osu! lazer : par difficulté, chaque difficulté seule ; un groupe par nombre d'étoiles, un par BPM ; puis retour au titre
    const sortInfo = await pj(`(async () => { const w = () => new Promise(r => setTimeout(r, 400)), set = (k, v) => { const d = document.querySelector('.ob6 .dd[data-k=' + k + ']'); d.value = v; d.dispatchEvent(new Event('change')); };
      set('sort', 'st'); await w(); const one = document.querySelectorAll('.ob6 .diff.one').length, cnt = document.querySelector('.ob6 .fCount').textContent;
      set('group', 'st'); await w(); const grp = [...document.querySelectorAll('.ob6 .grp span')].map(e => e.textContent).join('+') + '~' + ${U}.state().rows;
      set('group', 'bpm'); await w(); const bpm = document.querySelector('.ob6 .grp span')?.textContent || '';
      set('sort', 'title'); set('group', ''); await w(); return [one, cnt, grp, bpm, document.querySelectorAll('.ob6 .set').length].join(' | '); })()`);
    if (!/^[1-9]\d* \| 400 maps \| [^|]*~4(0[1-9]|[1-9]\d) \| [^|]*BPM \| [1-9]/.test(sortInfo)) await fail('tris : ' + sortInfo);
    // un petit skin osu! fabriqué ici (zip sans compression) : images, police du score, animation, son vide, image dans un dossier ; importé par le bouton du skin
    const skinInfo = await pj(`(async () => {
      const png = async (w, h, c) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, w, h); return new Uint8Array(await (await new Promise(r => v.toBlob(r))).arrayBuffer()); };
      const F = [['skin.ini', new TextEncoder().encode('[General]\\nName: Essai\\nCursorRotate: 0\\n[Fonts]\\nScorePrefix: sc')], ['hitcircle.png', await png(128, 128, '#ff0000')], ['sc-0.png', await png(20, 30, '#ffffff')], ['sc-1.png', await png(20, 30, '#ffffff')],
        ['hit300-0.png', await png(40, 40, '#00ff00')], ['hit300-1.png', await png(40, 40, '#00ff00')], ['spinner-top@2x.png', await png(200, 200, '#0000ff')], ['Essai/ranking-S.png', await png(60, 60, '#ffff00')], ['normal-hitclap.wav', new Uint8Array(10)]];
      const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
      for (const [n, d] of F) { const nb = enc.encode(n), h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nb.length, true);
        parts.push(new Uint8Array(h.buffer), nb, d); const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
        cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + d.length; }
      const cl = cen.reduce((n, x) => n + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, F.length, true); e.setUint16(10, F.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
      const file = new File([...parts, ...cen, new Uint8Array(e.buffer)], 'essai.osk'), dt = new DataTransfer(); dt.items.add(file);
      const inp = document.getElementById('obOsk'); inp.files = dt.files; inp.dispatchEvent(new Event('change'));
      for (let i = 0; i < 50 && !/importé|impossible/.test(document.getElementById('obOskMsg')?.textContent || ''); i++) await new Promise(r => setTimeout(r, 100));
      const msg = document.getElementById('obOskMsg')?.textContent || '', opt = !!document.querySelector('#obSkin option[value="osk"]'), sel = document.getElementById('obSkin').value;
      document.getElementById('obOskDel').click(); await new Promise(r => setTimeout(r, 500));
      return [msg, opt, sel, !document.querySelector('#obSkin option[value="osk"]')].join(' | '); })()`);
    if (!/importé : 7 images, 0 sons\. \| true \| osk \| true/.test(skinInfo)) await fail('skin osu! : ' + skinInfo);
    // une partie jouée par Auto (sans la souris) : le skin lisse net, les sons de frappe joués, la toile entière dans la vue, la fluidité
    const fps = `new Promise(r => { const ts = [], lt = []; const po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(Math.round(e.duration) + (e.attribution?.[0]?.containerSrc ? "@" + e.attribution[0].containerSrc : "")))); po.observe({type: "longtask"}); const lf = []; let po2; try { po2 = new PerformanceObserver(l => l.getEntries().forEach(e => lf.push(e))); po2.observe({type: "long-animation-frame"}); } catch {} const f = t => { ts.push(t); if (ts.length < 400) requestAnimationFrame(f); else { const d = ts.slice(1).map((t, i) => t - ts[i]); r(Math.round(1000 / (d.reduce((a, b) => a + b, 0) / d.length)) + ' ips, pire ' + Math.round(Math.max(...d)) + ' ms, ' + d.filter(x => x > 25).length + ' à-coups, tâches longues ' + lt.length + ' [' + lt.slice(0, 6).join(' ') + '], images longues ' + lf.length + ' [' + lf.slice(0, 5).map(e => Math.round(e.duration) + 'ms:js' + Math.round(e.scripts.reduce((a, x) => a + x.duration, 0)) + ',rendu' + Math.round(e.startTime + e.duration - e.renderStart) + ',mise' + Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0) + (e.scripts[0] ? ',' + (e.scripts[0].invoker || '').slice(0, 30) : '')).join(' ') + ']'); po.disconnect(); po2?.disconnect(); } }; requestAnimationFrame(f); })`;
    const selFps = await pj(fps);
    await pj(`(() => { window.__snd = 0; const s0 = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__snd++; window.__ctx = this.context; return s0.apply(this, a); }; document.getElementById('obNative').value = '0'; document.querySelector('.obMod[data-m="AT"]').click(); })(), 0`);  // la partie dans Orbe ; le moteur natif est essayé à la fin
    await key('Enter'); const suivi = []; for (let i = 0; i < 15; i++) { await sleep(1000); suivi.push(await pj("(g => [g.__rh.st().mode, g.__ui.state().screen, g.__rh.now()?.toFixed?.(1), window.__ctx?.state, window.__ctx?.currentTime.toFixed(1), document.visibilityState].join(' '))(document.getElementById('gc'))")); }
    await js("window.__hl = []; window.__hlo = new PerformanceObserver(l => l.getEntries().forEach(e => __hl.push(e))); try { __hlo.observe({type: 'long-animation-frame'}); } catch { __hlo.observe({type: 'longtask'}); } 0");
    const fpsPlay = await pj(fps);
    const hostLt = await js("(() => { __hlo.disconnect(); return __hl.length + ' [' + __hl.slice(0, 6).map(e => Math.round(e.duration) + 'ms' + (e.scripts?.[0] ? ':' + (e.scripts[0].sourceURL || '').split('/').pop() + ' ' + (e.scripts[0].sourceFunctionName || e.scripts[0].invoker || '').slice(0, 40) : '')).join(' | ') + ']'; })()");
    const clock = await pj("new Promise(r => { const R = document.getElementById('gc').__rh, A = []; const f = t => { A.push([t, R.now()]); if (A.length < 240) requestAnimationFrame(f); else { const e = A.slice(1).map((x, i) => Math.abs((x[1] - A[i][1]) * 1000 / (R.st().rate || 1) - (x[0] - A[i][0]))); r('horloge : écart max ' + Math.max(...e).toFixed(1) + ' ms, moyen ' + (e.reduce((a, b) => a + b, 0) / e.length).toFixed(2) + ' ms'); } }; requestAnimationFrame(f); })");
    const playFps = fpsPlay + ' · NeoDex autour : images longues ' + hostLt + ' · ' + clock + ' · dessin ' + await pj(`(P => { const a = P.map(p => p[0]), b = P.map(p => p[1]), m = x => (x.reduce((s, v) => s + v, 0) / x.length).toFixed(1); return 'moyen ' + m(a) + ' + ' + m(b) + ' ms, pire ' + Math.max(...a).toFixed(0) + ' + ' + Math.max(...b).toFixed(0) + ' ms, dpr ' + devicePixelRatio + ' · image : logique ' + (F => Math.max(...F.map(p => p[0])).toFixed(0) + ' ms, rhRes+dessin ' + Math.max(...F.map(p => p[1])).toFixed(0) + ' ms au pire')(document.getElementById('gc').__rh.st().fprof || [[0, 0]]); })(document.getElementById('gc').__rh.prof())`); await cap('ui-partie');
    const playInfo = await pj(`(c => [document.getElementById('gc').__rh.st().mode, window.__snd, document.getElementById('obSkin').value, c.offsetWidth + 'x' + c.offsetHeight, c.parentElement.clientWidth + 'x' + c.parentElement.clientHeight, (r => [!!r.info, r.notes?.filter(n => n.judged).length, document.getElementById('obHs').value, r.mods, document.getElementById('gc').__rh.now().toFixed(2), r.first, r.mode].join(','))(document.getElementById('gc').__rh.st())].join(' | '))(document.getElementById('gc'))`);
    if (!/^(play|count|resume) \| ([5-9]|\d\d+) \| L \|/.test(playInfo)) await fail('partie Auto (mode | sons joués | skin | toile | vue) : ' + playInfo + ' · chaque seconde : ' + suivi.join(' ; '));
    // ² maintenu : la partie recommence et garde le plein écran (avant : jeu en petit dans un coin)
    await pj("dispatchEvent(new KeyboardEvent('keydown', {code: 'Backquote', key: '²', bubbles: true}))"); await sleep(800); await pj("dispatchEvent(new KeyboardEvent('keyup', {code: 'Backquote', key: '²', bubbles: true}))"); await sleep(3500);
    const retryInfo = await pj("(c => document.getElementById('gc').__rh.st().mode + ' | ' + !!c.closest('.obPlay') + ' | ' + c.offsetWidth + 'x' + c.offsetHeight)(document.getElementById('gc'))");
    if (!/^(play|count|resume) \| true \| (1[0-9]{3}|[5-9][0-9]{2})x/.test(retryInfo)) await fail('recommencer (mode | plein écran | toile) : ' + retryInfo);
    // une défaite : l'écran de résultats d'Orbe arrive, avec ses boutons
    await pj("document.getElementById('gc').__rh.fail(), 0"); await sleep(4000); await cap('ui-fin');
    const endInfo = await pj("(R => document.getElementById('gc').__rh.st().mode + ' | ' + !!document.querySelector('.obPlay') + ' | ' + (R ? R.classList.contains('on') + ' ' + R.querySelectorAll('button').length + ' boutons ' + R.offsetWidth + 'x' + R.offsetHeight : 'pas d écran'))(document.querySelector('.ob6 .scr.res, .ob6 .res'))");
    if (!/^over \| false \| true [2-9] boutons/.test(endInfo)) await fail('fin de partie (mode | plein écran | résultats) : ' + endInfo);
    // le moteur natif : une partie lancée depuis Orbe, jouée par Auto dans la fenêtre du moteur (mode essai : petite fenêtre qui ne prend ni la souris ni le clavier), le score revient dans Orbe
    let natInfo = 'absent';
    const nat0 = await pj("JSON.stringify(document.getElementById('gc').__rh.nat())");
    if (JSON.parse(nat0).ok) {
      // un skin avec ses propres sons (de vrais .wav) : le moteur doit les recevoir (session.json) et les jouer
      const sndSkin = await pj(`(async () => {
        const wav = f => { const n = 3528, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
          s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 44100, true); b.setUint32(28, 88200, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true);
          for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i * f / 44100 * 6.2832) * 8000 * (1 - i / n), true); return new Uint8Array(b.buffer); };
        const px = document.createElement('canvas'); px.width = px.height = 128; px.getContext('2d').fillRect(0, 0, 128, 128); const cercle = new Uint8Array(await (await new Promise(r => px.toBlob(r))).arrayBuffer());
        const F = [['skin.ini', new TextEncoder().encode('[General]\\nName: Sons\\n')], ['hitcircle.png', cercle], ['normal-hitnormal.wav', wav(880)], ['combobreak.wav', wav(220)], ['failsound.wav', wav(110)]];
        const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
        for (const [n, d] of F) { const nb = enc.encode(n), h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nb.length, true);
          parts.push(new Uint8Array(h.buffer), nb, d); const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
          cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + d.length; }
        const cl = cen.reduce((n, x) => n + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, F.length, true); e.setUint16(10, F.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
        const dt = new DataTransfer(); dt.items.add(new File([...parts, ...cen, new Uint8Array(e.buffer)], 'sons.osk'));
        const inp = document.getElementById('obOsk'); document.getElementById('obOskMsg').textContent = ''; inp.files = dt.files; inp.dispatchEvent(new Event('change'));
        for (let i = 0; i < 50 && !/importé|impossible/.test(document.getElementById('obOskMsg')?.textContent || ''); i++) await new Promise(r => setTimeout(r, 100));
        return (document.getElementById('obOskMsg')?.textContent || '') + ' | sons du skin choisis : ' + (document.getElementById('obHs').value === '4'); })()`);
      if (!/3 sons\. \| sons du skin choisis : true/.test(sndSkin)) await fail('skin avec sons : ' + sndSkin);
      // la map préparée dans le moteur pendant qu'on la regarde : Jouer n'envoie que « go »
      await pj("globalThis.__obNatTest = true, document.getElementById('obNative').value = '1', document.getElementById('gc').__ui.show('sel'), 0"); await sleep(3500); await key('Enter');
      let m = ''; for (let i = 0; i < 60 && m !== 'over'; i++) { await sleep(1000); m = await pj("document.getElementById('gc').__rh.st().mode"); if (i === 3 && m !== 'native') break; }
      natInfo = await pj("(r => [r.natReady ? 'préparée à l’avance' : 'PAS préparée', r.mode, r.score, JSON.stringify(r.counts), r.maxCombo, 'précision ' + (r.acc * 100).toFixed(2) + ' % (tics ' + r.tk?.[0] + '/' + r.tk?.[1] + ', bouts ' + r.tk?.[2] + '/' + r.tk?.[3] + ')', Math.round(r.natFps) + ' ips', r.natSlow + ' lentes', (r.rec?.f?.length || 0) + ' images de replay'].join(' | '))(document.getElementById('gc').__rh.st())");
      if (!/^préparée à l’avance \| over \| [1-9]/.test(natInfo)) await fail('moteur natif : ' + natInfo + ' · ' + await pj("JSON.stringify(document.getElementById('gc').__rh.nat())"));
      await sleep(2500); await cap('ui-natif'); natInfo += ' | ' + await pj("document.querySelector('.ob6 .rEng')?.textContent || 'pas de repère'");
      // « Quitter » dans la pause du moteur (le moteur le fait seul 2 s après la première note) : retour au choix des maps, sans résultats
      await pj("globalThis.__obNatQuit = true, document.getElementById('gc').__ui.show('sel'), 0");
      m = ''; for (let i = 0; i < 40 && m !== 'ready'; i++) { await sleep(500); m = await pj("document.getElementById('gc').__rh.st().mode"); }
      await pj("document.getElementById('gc').__ui.play(), 0"); await sleep(500); await cap('ui-chargement'); const qs = [];
      const ld = await pj("(L => L.classList.contains('on') + ' ' + L.querySelectorAll('input[type=range]').length + ' réglages, ' + (!document.fullscreenElement || document.fullscreenElement.contains(L) ? 'visible' : 'caché par le plein écran'))(document.querySelector('.ob6 .scr.load'))"); if (!/^true [1-9]\d* réglages, visible/.test(ld)) await fail('écran de chargement : ' + ld);
      for (let i = 0; i < 40; i++) { await sleep(500); const q = await pj("(c => c.__rh.st().mode + ' ' + c.__ui.state().screen)(document.getElementById('gc'))"); if (qs.at(-1) !== q) qs.push(q); if (i > 4 && q === 'ready sel') break; }
      await pj("globalThis.__obNatQuit = false, 0"); await cap('ui-natif-quitter');
      natInfo += ' | quitter : ' + qs.join(' > ') + ' | préparé en ' + await pj("document.getElementById('gc').__rh.st().natPrep") + ' ms';
      const seen2 = await pj("(R => !document.fullscreenElement || document.fullscreenElement.contains(R) ? 'menu visible' : 'menu caché par le plein écran')(document.querySelector('.ob6'))"); natInfo += ' | ' + seen2;
      if (qs.at(-1) !== 'ready sel' || !qs.some(q => q.startsWith('native')) || seen2 !== 'menu visible') await fail('quitter dans le moteur : ' + qs.join(' > ') + ' · ' + seen2);
      // les sons du skin dans la session du moteur (le dossier de l'essai reste, ses fichiers .f32 aussi) ; puis le skin est retiré
      try { const d0 = fs.readFileSync(require('path').join(require('os').tmpdir(), 'orbe-dernier-essai.txt'), 'utf8').trim(), S = JSON.parse(fs.readFileSync(require('path').join(d0, 'session.json'), 'utf8'));
        const ok = S.sfx_break != null && S.sfx_fail != null && S.sfx.length >= 3 && S.sfx.every(f => fs.existsSync(require('path').join(d0, f)));
        natInfo += ' | skin : ' + sndSkin.split(' | ')[0] + ' ; dans le moteur ' + S.sfx.length + ' sons, combo cassé ' + S.sfx_break + ', échec ' + S.sfx_fail;
        if (!ok) await fail('sons du skin dans le moteur : ' + JSON.stringify({sfx: S.sfx, br: S.sfx_break, fail: S.sfx_fail}));
      } catch (e) { await fail('sons du skin dans le moteur : ' + e.message); }
      await pj("globalThis.__obNatTest = false, document.getElementById('obOskDel').click(), 0"); await sleep(1500);  // le mode essai coupé AVANT : sinon une map se prépare à moitié en essai
      await pj("globalThis.__obNatTest = false, 0");
    }
    // les modes Rythme (mania) et Tambour (taiko) : la même map convertie, jouée par Auto, captures en partie et aux résultats, puis retour au mode Orbe
    const modeInfo = await runModes();
    await pj("document.querySelector('.ob6 .modeB[data-m=\"orbe\"]').click(), 0"); await sleep(1500);
    global.__orbeModes = modeInfo;
    if (process.env.ORBE_UI_ONLY) { const e = await pj('__e.slice()'); if (e.length) throw new Error('écrans : ' + e[0]); return global.__orbeBoot + ' · ' + global.__orbeSearch + ' · menu de la map : ' + global.__orbeCtx + ' · modes : ' + global.__orbeModes + ' · moteur natif : ' + natInfo + ' · écrans seulement · NeoMusic : ' + muInfo + ' · osu : ' + osuInfo + ' · skin : ' + skinInfo + ' · tris : ' + sortInfo + ' · liste : ' + selFps + ' · partie : ' + playInfo + ' · ' + playFps + ' · recommencer : ' + retryInfo + ' · fin : ' + endInfo; }
    await key('Enter'); await sleep(3000);
    const m = await pj(`document.getElementById('gc').__rh.st().mode`); if (!['play', 'resume', 'count'].includes(m)) await fail('Entrée ne lance pas la partie : ' + m);
    await sleep(2000); await cap('ui-partie');
    await pj(`(g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), 0`); await sleep(2500);
    if ((await st()).screen !== 'res') await fail('pas d\'écran de résultats');
    await cap('ui-resultats'); await key('Escape'); await sleep(2500);
    if ((await st()).screen !== 'sel') await fail('Échap ne revient pas au choix des maps');
    const e = await pj(`__e.slice()`); if (e.length) throw new Error('écrans : ' + e[0]);
    await pj(`${U}.off(), 0`);  // la suite essaie l'ancien Orbe, encore dessous
  }
  // un niveau dur et rapide (160 BPM, Expert) : streams, triples et sauts passent à l'écran
  await pj(`[...document.querySelectorAll('.rhSong')].find(c => c.textContent.includes('Neon Laser Horizon'))?.querySelector('button')?.parentElement.querySelectorAll('button')[3]?.click(), 0`);
  for (let i = 0; i < 40 && await pj(`document.querySelector('.rhBar')?.hidden === false`); i++) await sleep(500);
  // le mod NF (sans échec) : le robot qui clique au hasard ne perd pas la partie ; le niveau se refait avec
  await pj(`document.querySelector('.obMod[data-m="NF"]').click(), 0`); await sleep(300);
  for (let i = 0; i < 40 && await pj(`document.querySelector('.rhBar')?.hidden === false`); i++) await sleep(500);
  await sleep(1000); await shot('pret');
  if (await pj(`document.getElementById('gc').__rh.st().mods`) !== 'NF') throw new Error('mod NF non pris');
  await pj(`window.__sons = 0; const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { __sons++; return st.apply(this, a); }; 0`);  // les sons joués : la musique, puis un clic par orbe touché
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(1800);
  const full = await pj(`!!document.fullscreenElement`), count = await pj(`document.querySelector('.rhCount')?.textContent || ''`); await shot('compte');
  // la souris tourne sur le terrain et clique souvent : tous les chemins du jeu passent (orbes, glissières, toupies), sans erreur
  await pj(`(() => { const c = document.getElementById('gc'); let a = 0, n = 0; window.__bot = setInterval(() => { const r = c.getBoundingClientRect(); a += .21; const x = r.left + r.width * (.5 + .3 * Math.cos(a)), y = r.top + r.height * (.5 + .3 * Math.sin(a * 1.3));
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true })); if (++n % 9 === 0) { document.dispatchEvent(new KeyboardEvent('keydown', { key: n % 18 ? 'w' : 'x', bubbles: true })); setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { key: n % 18 ? 'w' : 'x', bubbles: true })), 60); } }, 16); return 1; })()`);
  for (const k of [1, 2, 3, 4]) { await pj(`(s => { s.value = '${k}'; s.dispatchEvent(new Event('change')); })(document.getElementById('obSkin')), 0`); await sleep(5000); await shot('partie' + k + '-skin' + k); }  // chaque skin passe à l'écran
  await pj(`(s => { s.value = '0'; s.dispatchEvent(new Event('change')); })(document.getElementById('obSkin')), 0`);
  // chaque jeu de sons de frappe (Normal, Soft, Drum, 8-bit) se fabrique et joue pendant la partie, sans erreur
  for (const k of ['1', '2', '3', '0']) { await pj(`(s => { s.value = '${k}'; s.dispatchEvent(new Event('change')); })(document.getElementById('obHs')), 0`); await sleep(1200); }
  { const e = await pj(`__e.slice()`); if (e.length) throw new Error('sons de frappe : ' + e[0]); }
  const r = await pj(`new Promise(ok => { const d = []; let l = performance.now(), n = 0; const f = t => { d.push(t - l); l = t; if (++n < 240) requestAnimationFrame(f); else ok(d); }; requestAnimationFrame(f); })`);
  await pj(`clearInterval(__bot), 0`); await shot('hud');
  // la pause : le menu, puis « continuer » demande de cliquer sur le rond
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true })), 0`); await sleep(400); await shot('pause');
  const pm = await pj(`document.getElementById('gc').__rh.st().mode`); await sleep(400);
  // la vraie souris, posée sur la fenêtre, peut survoler « Recommencer » dans le menu : on choisit « Continuer » au clavier
  // (dans le même appel : la souris n'a pas le temps de revenir sur le menu entre les deux)
  const hov = await pj(`(rh => { const m = rh.menu; rh.menu = 0; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return m; })(document.getElementById('gc').__rh.st())`); await sleep(300); await shot('reprise');
  const rm = await pj(`document.getElementById('gc').__rh.st().mode`);
  if (pm !== 'pause' || rm !== 'resume') throw new Error('pause : ' + pm + ' puis ' + rm + ' (survol ' + hov + ')');
  await pj(`(() => { const rh = document.getElementById('gc').__rh.st(), c = document.getElementById('gc').getBoundingClientRect(); document.dispatchEvent(new PointerEvent('pointermove', { clientX: c.left + rh.pcx / document.getElementById('gc').__rh.W() * c.width, clientY: c.top + rh.pcy / 240 * c.height, bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true })); return 0; })()`);
  await sleep(200); const back = await pj(`document.getElementById('gc').__rh.st().mode`); if (back !== 'play') throw new Error('reprise : ' + back);

  // un pilote automatique : le curseur va sur chaque orbe et frappe au bon moment, suit les glissières, tourne les toupies
  const pilot = `(() => { const T = document.getElementById('gc').__rh, key = (t, k) => document.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })); let held = false, a = 0;
    window.__auto = setInterval(() => { const rh = T.st(); if (rh.mode !== 'play') return; const now = T.now(), W = document.getElementById('gc').__rh.W(), X = (W - 256) / 2, Y = 28;  // la toile fait 400 de large (1.3.9)
      const sl = rh.notes.find(n => n.kind !== 'circle' && now >= n.t && now < n.t + n.len);
      if (sl) { if (sl.kind === 'spin') { a += .5; rh.cx = W / 2 + 30 * Math.cos(a); rh.cy = 124 + 30 * Math.sin(a); } else { const [x, y] = T.ball(sl, now); rh.cx = X + x; rh.cy = Y + y; } if (!held) { key('keydown', 'w'); held = true; } return; }
      const n = rh.notes.find(n => !n.judged && n.kind !== 'spin'); if (held) { key('keyup', 'w'); held = false; } if (!n) return;
      rh.cx = X + n.x; rh.cy = Y + n.y; if (now >= n.t - .008) { key('keydown', 'w'); held = true; if (n.kind === 'circle') { key('keyup', 'w'); held = false; } } }, 4); return 0; })()`;
  await pj(pilot); for (const k of [1, 2, 3]) { await sleep(3000); await shot('auto' + k); }
  const auto = await pj(`(() => { clearInterval(__auto); const rh = document.getElementById('gc').__rh.st(); return [rh.counts.PARFAIT + rh.counts.BIEN + rh.counts.OK, rh.maxCombo, rh.score]; })()`);
  if (auto[0] < 5 || auto[1] < 5) throw new Error('pilote automatique : ' + auto);
  await pj(`document.exitFullscreen?.().catch(() => {}), 0`);
  const errs = await pj(`__e`), s = [...r].sort((x, y) => x - y), avg = r.reduce((x, y) => x + y, 0) / r.length;
  if (errs.length) throw new Error(errs.join(' | '));
  if (!full) throw new Error('le plein écran ne s\'ouvre pas');
  if (1000 / avg < 50) throw new Error('saccades : ' + Math.round(1000 / avg) + ' i/s');
  const sons = await pj(`__sons`);
  // l'écran de fin et sa courbe de précision (une partie inventée : juste au début, des ratés au milieu, juste à la fin), et le thème du terrain
  await pj(`(() => { const T = document.getElementById('gc').__rh, rh = T.st(), L = rh.c.len, h = []; for (let i = 0; i < 200; i++) { const t = i / 200 * L, mid = t > L * .4 && t < L * .6; h.push([t, mid ? (i % 3 ? 1 : 0) : (i % 7 ? 3 : 2)]); } T.finish(h); return 0; })()`);
  await sleep(800); await shot('fin'); await sleep(1600); await shot('fin-note');  // la note tombe à 1,3 s
  const end = await pj(`(() => { const rh = document.getElementById('gc').__rh.st(); return [rh.mode, rh.hist.length, rh.theme?.name || ''].join(','); })()`);
  if (!/^over,200,\S/.test(end)) throw new Error('écran de fin : ' + end);
  const top = await pj(`document.querySelector('#obTop .obLbRow')?.textContent || document.getElementById('obTop').textContent`); if (!/^1/.test(top)) throw new Error('classement du niveau : ' + top);
  // plus de variantes de map depuis la 1.3.7
  if (await pj(`!!document.getElementById('obVarNext')`)) throw new Error('les boutons de variante sont encore là');
  // la lampe (FL) et caché (HD) : une partie avec le pilote
  await pj(`['FL', 'HD'].forEach(m => document.querySelector('.obMod[data-m="' + m + '"]').click()), 0`); await sleep(300);
  for (let i = 0; i < 40 && await pj(`document.querySelector('.rhBar')?.hidden === false`); i++) await sleep(500);
  await sleep(500); await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(4500);
  await pj(pilot); await sleep(3000); await shot('fl-hd'); await pj(`clearInterval(__auto), document.exitFullscreen?.().catch(() => {}), 0`);
  const fl = await pj(`document.getElementById('gc').__rh.st().mods`); if (fl !== 'NFHDFL') throw new Error('mods : ' + fl);
  await pj(`(g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), 0`); await sleep(500);  // la partie finie : les mods se changent
  await pj(`['FL', 'HD', 'NF'].forEach(m => document.querySelector('.obMod[data-m="' + m + '"]').click()), 0`);  // les mods rendus
  // Auto : le jeu joue tout seul (l'intro passée), sans rater
  await pj(`document.querySelector('.obMod[data-m="AT"]').click(), 0`); await sleep(300); for (let i = 0; i < 40 && await pj(`document.querySelector('.rhBar')?.hidden === false`); i++) await sleep(500);
  await sleep(500); await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(400);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(9000); await shot('auto-mod');
  const at = await pj(`(() => { const rh = document.getElementById('gc').__rh.st(); return [rh.counts.PARFAIT + rh.counts.BIEN + rh.counts.OK, rh.counts['RATÉ'], rh.mods]; })()`);
  await pj(`document.querySelector('.obMod[data-m="AT"]').click(), document.exitFullscreen?.().catch(() => {}), 0`);
  if (at[2] !== 'AT' || at[0] < 5 || at[1] > 0) throw new Error('Auto : ' + at);
  // ta musique : un battement qui accélère un peu (120 à 122 BPM) suivi par la carte des temps, mieux que par une grille fixe ; un tempo fixe n'en fait pas
  const tm = await pj(`(async () => { const T = document.getElementById('gc').__rh, sr = 22050, len = 40, mk = acc => { const b = new OfflineAudioContext(1, sr * len, sr).createBuffer(1, sr * len, sr), d = b.getChannelData(0), beats = [];
      let t = .5, bpm = 120; while (t < len - .5) { beats.push(t); bpm += acc; t += 60 / bpm; }
      for (const bt of beats) for (let i = 0; i < sr * .05; i++) { const k = Math.floor(bt * sr) + i; d[k] += Math.sin(i / sr * 2 * Math.PI * 80) * Math.exp(-i / sr * 60) * .9 + (Math.random() * 2 - 1) * Math.exp(-i / sr * 200) * .5; }
      return [b, beats]; };
    const err = (m, beats) => beats.slice(-20).reduce((e, bt) => { const x = m.toB(bt); return e + Math.abs(x - Math.round(x)); }, 0) / 20;
    const [b1, s1] = mk(.025), a1 = await T.analyse(b1), [b2, s2] = mk(0), a2 = await T.analyse(b2);
    return [!!a1.bt, +err(T.beatMap(a1), s1).toFixed(3), +err(T.beatMap({...a1, bt: null}), s1).toFixed(3), !!a2.bt, +err(T.beatMap(a2), s2).toFixed(3)]; })()`);
  if (!tm[0] || !(tm[1] < tm[2]) || tm[1] > .06 || tm[4] > .04) throw new Error('carte des temps : ' + tm);
  // la recherche et les filtres de la liste : « neon » trouve la chanson ; puis la liste entière, la carte choisie à l'écran
  await pj(`document.getElementById('rhTabSongs').click(), (i => { i.value = 'neon'; i.dispatchEvent(new Event('input')); })(document.getElementById('obSearch')), 0`); await sleep(600);
  const found = await pj(`[...document.querySelectorAll('.obCard b')].map(b => b.textContent).join('|')`); if (!/Neon Laser Horizon/.test(found)) throw new Error('recherche : ' + found.slice(0, 200));
  // une carte par difficulté, sous le titre de sa catégorie d'étoiles
  const cats = await pj(`[...document.querySelectorAll('#rhSongs .obCatH b')].map(b => b.textContent).join('|')`); if (!/★.*★/.test(cats)) throw new Error('catégories : ' + cats);
  await pj(`(i => { i.value = ''; i.dispatchEvent(new Event('input')); })(document.getElementById('obSearch')), (s => { s.value = 'Streams'; s.dispatchEvent(new Event('change')); })(document.getElementById('obFStyle')), 0`);  // la recherche vidée : sur 100 morceaux, aucun « neon » n'est en Streams await sleep(400);
  const tags = await pj(`[...document.querySelectorAll('.obCard > .hint')].map(b => b.textContent.split(' · ')[0])`); if (!tags.length || tags.some(t => t !== 'Streams')) throw new Error('filtre de style : ' + tags);
  await pj(`(s => { s.value = ''; s.dispatchEvent(new Event('change')); })(document.getElementById('obFStyle')), (i => { i.value = ''; i.dispatchEvent(new Event('input')); })(document.getElementById('obSearch')), 0`); await sleep(600);
  // le carrousel : seules les cartes à l'écran existent ; Bas change de chanson, Droite de difficulté (hors partie)
  const nCards = await pj(`document.querySelectorAll('#rhSongs .obCard').length`); if (!(nCards > 3 && nCards < 40)) throw new Error('carrousel : ' + nCards + ' cartes');
  await pj(`(g => { if (g.__rh.st().mode !== 'over') g.__rh.finish(g.__rh.st().hist || []); })(document.getElementById('gc')), 0`); await sleep(1500);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), 0`); await sleep(2500);
  const s0 = await pj(`document.getElementById('gc').__rh.st().song`);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })), 0`); await sleep(2500);
  const s1 = await pj(`(r => r.song + '|' + r.mode)(document.getElementById('gc').__rh.st())`); if (s1.split('|')[0] == s0) throw new Error('flèche Bas : ' + s0 + ' -> ' + s1);
  // une carte par difficulté : Gauche et Droite passent à l'autre difficulté de la même chanson
  const d0 = await pj(`document.getElementById('gc').__rh.st().diff`), side = d0 === 'facile' ? 'ArrowRight' : 'ArrowLeft';
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${side}', bubbles: true })), 0`); await sleep(2500);
  const d1 = await pj(`(r => r.song + '|' + r.diff)(document.getElementById('gc').__rh.st())`); if (d1 === s1.split('|')[0] + '|' + d0 || d1.split('|')[0] !== s1.split('|')[0]) throw new Error('flèches Gauche / Droite : ' + d0 + ' -> ' + d1);
  // Page bas : la première carte de la catégorie d'étoiles d'après
  const cat = `Math.floor(parseFloat(document.querySelector('#rhSongs .obCard.nav .obChip, #rhSongs .obCard.on .obChip')?.textContent.replace(/[^0-9.]/g, '')))`, c0 = await pj(cat);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true })), 0`); await sleep(2500);
  const c1 = await pj(cat); if (!(c1 > c0)) throw new Error('Page bas : catégorie ' + c0 + ' -> ' + c1);
  // une map osu! (.osz fabriqué ici : un son de 12 s, cercles, glissières en arc et en Bézier, toupie) déposée sur le jeu : importée, jouée avec ses propres réglages
  const osz = await pj(`(async () => { const sr = 22050, n = sr * 12, pcm = new Int16Array(n); for (let b = 1; b < 24; b++) for (let i = 0; i < 800; i++) pcm[b * sr / 2 + i] = Math.sin(i / 3) * 12000 * Math.exp(-i / 200);
      const wav = new Uint8Array(44 + n * 2), dv = new DataView(wav.buffer), w4 = (o, s) => [...s].forEach((c, i) => wav[o + i] = c.charCodeAt(0));
      w4(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w4(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w4(36, 'data'); dv.setUint32(40, n * 2, true); wav.set(new Uint8Array(pcm.buffer), 44);
      const osu = ['osu file format v14', '[General]', 'AudioFilename: audio.wav', 'PreviewTime: 2000', 'Mode: 0', '[Metadata]', 'Title:Essai', 'Artist:Test', 'Creator:Orbe', 'Version:Insane', 'BeatmapSetID:-1', '[Difficulty]', 'HPDrainRate:4', 'CircleSize:4', 'OverallDifficulty:8', 'ApproachRate:9', 'SliderMultiplier:1.6', 'SliderTickRate:1',
        '[Events]', 'Sprite,Background,Centre,"SB/dot.png",320,240', ' F,0,0,10000,1', ' M,0,0,10000,100,100,500,300',
        '[TimingPoints]', '500,500,4,2,0,60,1,0', '[HitObjects]', '100,100,1000,5,0', '300,100,1500,1,8', '400,300,2000,2,2,P|300:350|200:300,1,160', '100,200,3000,6,0,B|150:150|150:150|250:200,2,140', '256,192,5000,12,0,6500', '300,250,7000,5,4', '200,250,7250,1,0', '100,250,7500,1,0'].join('\\n');
      const png = new Uint8Array(await (await new Promise(r => { const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d').fillRect(0, 0, 8, 8); c.toBlob(r); })).arrayBuffer());  // 1.4.0 : une image de storyboard
      const files = [['audio.wav', wav], ['Test - Essai (Orbe) [Insane].osu', new TextEncoder().encode(osu)], ['sb/dot.png', png]], parts = [], cen = []; let off = 0;
      for (const [name, d] of files) { const nb = new TextEncoder().encode(name), h = new Uint8Array(30), c = new Uint8Array(46), hv = new DataView(h.buffer), cv = new DataView(c.buffer);
        hv.setUint32(0, 0x04034b50, true); hv.setUint32(18, d.length, true); hv.setUint32(22, d.length, true); hv.setUint16(26, nb.length, true);
        cv.setUint32(0, 0x02014b50, true); cv.setUint32(20, d.length, true); cv.setUint32(24, d.length, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true);
        parts.push(h, nb, d); cen.push(c, nb); off += 30 + nb.length + d.length; }
      const cl = cen.reduce((a, x) => a + x.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cl, true); ev.setUint32(16, off, true);
      const dt = new DataTransfer(); dt.items.add(new File([...parts, ...cen, e], 'Test - Essai.osz'));
      document.getElementById('rhSongs').dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true}));
      for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 250)); const rh = document.getElementById('gc').__rh.st(); if (rh.info?.osu && rh.mode === 'ready') break; }
      const rh = document.getElementById('gc').__rh.st(); return rh.info?.osu ? [rh.notes.length, rh.notes.filter(x => x.kind === 'slide').length, rh.notes.filter(x => x.kind === 'spin').length, rh.ob.ar, rh.ob.cs, rh.ob.st.name, document.querySelector('#rhSongs .obCard.on')?.textContent, document.getElementById('rhImpMsg').textContent, 'sb' + (rh.info.sb?.img?.filter(Boolean).length || 0)].join('|') : 'pas importée : ' + document.getElementById('rhImpMsg').textContent; })()`);
  if (!/^8\|2\|1\|9\|4\|Mixte\|Test - Essai.*Insane/.test(osz)) throw new Error('map osu! : ' + osz);
  if (!/\|sb1$/.test(osz)) throw new Error('storyboard : ' + osz);
  // une map osu! : la toile s'élargit (le terrain au milieu, le compteur de touches loin des orbes)
  const wide = await pj(`document.getElementById('gc').__rh.W()`); if (wide !== 400) throw new Error('map osu! : toile de ' + wide + ' de large');
  // « Sans les chansons du jeu » : seulement tes musiques et les maps osu!
  await pj(`(s => { s.value = 'imp'; s.dispatchEvent(new Event('change')); })(document.getElementById('obFSrc')), 0`); await sleep(500);
  const imp = await pj(`[...document.querySelectorAll('#rhSongs .obCard > .hint')].map(h => /osu!|ta musique/.test(h.textContent) ? 1 : 0).join('')`);
  await pj(`(s => { s.value = ''; s.dispatchEvent(new Event('change')); })(document.getElementById('obFSrc')), 0`); await sleep(500);
  if (!imp || /0/.test(imp)) throw new Error('filtre sans les chansons du jeu : ' + imp);
  // 1.4.3 : un filtre gardé cache des maps : le compte s'affiche et TOUT AFFICHER remet tout
  await pj(`(s => { s.value = '0-2'; s.dispatchEvent(new Event('change')); })(document.getElementById('obFLen')), 0`); await sleep(500);
  const hidMsg = await pj(`(m => m.hidden ? 'caché' : m.textContent)(document.getElementById('obScanMsg'))`);
  await pj(`document.querySelector('#obScanMsg button').click(), 0`); await sleep(500);
  const shown = await pj(`[document.getElementById('obFLen').value, document.getElementById('obScanMsg').hidden].join()`);
  if (!/cachée?s? par tes filtres|Aucune map/.test(hidMsg) || shown !== ',true') throw new Error('maps cachées par les filtres : ' + hidMsg + ' / ' + shown);
  await sleep(500); await shot('osu-pret');
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(4500); await pj(pilot); await sleep(3500); await shot('osu-jeu');
  await pj(`clearInterval(__auto), (g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), 0`); await sleep(1500);
  // 1.4.0 : le replay de la partie sur la map osu! est gardé, l'analyse s'affiche sous le jeu, le .osr se fabrique
  for (let i = 0; i < 20 && !await pj(`document.getElementById('gc').__rh.st().rpD`); i++) await sleep(250);
  const rp = await pj(`(async () => { const T = document.getElementById('gc').__rh, rh = T.st(); if (!rh.rpD) return 'pas de replay';
    const R = await T.rpLoad(rh.rpD), a = document.getElementById('obAna'); return [R.f.length > 50, R.e.length > 2, R.song === rh.song, a.hidden ? 'cachée' : 'visible', document.querySelectorAll('#obAnaBtns button').length, T.osr(R, 'd41d8cd98f00b204e9800998ecf8427e') > 300].join(','); })()`);
  if (rp !== 'true,true,true,visible,3,true') throw new Error('replay : ' + rp);
  // revoir : le curseur et les frappes rejoués touchent des orbes, sans tes clics
  await pj(`[...document.querySelectorAll('#obAnaBtns button')].find(b => /REVOIR/.test(b.textContent)).click(), 0`); await sleep(9000);
  const rw = await pj(`(rh => [!!rh.replay, rh.mode, rh.counts.PARFAIT + rh.counts.BIEN + rh.counts.OK].join(','))(document.getElementById('gc').__rh.st())`);
  await pj(`(g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), 0`); await sleep(1200);
  if (!/^true,(play|over),[1-9]/.test(rw)) throw new Error('revoir le replay : ' + rw);
  // DT garde la hauteur (musique étirée), NC la change
  for (const [m, want] of [['DT', '1.5,1'], ['NC', '1.5,1.5']]) {
    await pj(`document.querySelector('.obMod[data-m="${m}"]').click(), 0`); for (let i = 0; i < 40 && await pj(`document.querySelector('.rhBar')?.hidden === false`); i++) await sleep(300); await sleep(800);
    await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(2500);
    const v = await pj(`(rh => rh.rate + ',' + rh.pr)(document.getElementById('gc').__rh.st())`);
    await pj(`(g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), document.querySelector('.obMod[data-m="${m}"]').click(), 0`); await sleep(1500);
    if (v !== want) throw new Error(m + ' : taux, vitesse du son = ' + v);
  }
  // la boucle sur un passage : seulement ses notes, au ralenti
  await pj(`document.getElementById('gc').__rh.sec(1, 4), 0`); await sleep(3000);
  const sc = await pj(`(rh => [!!rh.section, rh.rate, rh.notes.every(n => n.t >= 1 && n.t <= 4), rh.notes.length].join(','))(document.getElementById('gc').__rh.st())`);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), 0`); await sleep(300);
  await pj(`(g => { if (g.__rh.st().mode === 'play') g.__rh.finish(g.__rh.st().hist || []); })(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), 0`); await sleep(1000);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), 0`); await sleep(1500);
  if (!/^true,0.75,true,[1-9]/.test(sc)) throw new Error('boucle : ' + sc);
  // un exercice : des streams générés sur une batterie
  await pj(`document.getElementById('rhTabTrain').click(), 0`); await sleep(300);
  await pj(`(s => { s.value = 'stream'; s.dispatchEvent(new Event('change')); })(document.getElementById('obExK')), [...document.querySelectorAll('#rhSongs button')].find(b => /EXERCICE/.test(b.textContent)).click(), 0`);
  for (let i = 0; i < 40 && await pj(`document.getElementById('gc').__rh.st().info?.ver !== 'Exercice'`); i++) await sleep(300);
  const ex = await pj(`(rh => [rh.info.ver, rh.notes.length > 100, rh.ob.ar].join(','))(document.getElementById('gc').__rh.st())`); if (ex !== 'Exercice,true,9') throw new Error('exercice : ' + ex);
  // un ami : son code collé l'ajoute au classement
  await pj(`document.getElementById('rhTabStats').click(), 0`); await sleep(600);
  const fr = await pj(`(async () => { const code = document.getElementById('gc').__rh.code().replace(/^ORBE1:(.*)$/, (m, b) => 'ORBE1:' + btoa(unescape(encodeURIComponent(JSON.stringify({...JSON.parse(decodeURIComponent(escape(atob(b)))), n: 'Ami test'})))));
    const inp = [...document.querySelectorAll('#rhSongs input')].find(i => /code d'un ami/.test(i.placeholder)); inp.value = code; [...document.querySelectorAll('#rhSongs button')].find(b => b.textContent === 'AJOUTER').click();
    await new Promise(r => setTimeout(r, 400)); return /Ami test/.test(document.getElementById('rhSongs').textContent) + ',' + /PALIERS DE PP/.test(document.getElementById('rhSongs').textContent) + ',' + /REPLAYS/.test(document.getElementById('rhSongs').textContent); })()`);
  if (fr !== 'true,true,true') throw new Error('amis, paliers, replays : ' + fr);
  await pj(`document.getElementById('rhTabSongs').click(), 0`); await sleep(300);
  // un skin osu! (.osk fabriqué ici : cercle, contour, cercle d'approche, curseur, chiffres, deux couleurs) déposé sur le jeu : la partie se dessine nette par-dessus
  const osk = await pj(`(async () => { const png = async (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()); };
      const ring = (lw, fill) => (x, w) => { x.beginPath(); x.arc(w / 2, w / 2, w / 2 - lw, 0, 7); if (fill) { x.fillStyle = '#c0c0c0'; x.fill(); } x.lineWidth = lw; x.strokeStyle = '#ffffff'; x.stroke(); };
      const files = [['Bleu/skin.ini', new TextEncoder().encode('[General]\\nName: Essai bleu\\n[Colours]\\nCombo1: 60,140,255\\nCombo2: 255,90,160\\n')], ['Bleu/hitcircle@2x.png', await png(256, 256, ring(10, true))], ['Bleu/hitcircleoverlay@2x.png', await png(256, 256, ring(6))],
        ['Bleu/approachcircle.png', await png(128, 128, ring(4))], ['Bleu/cursor@2x.png', await png(100, 100, (x, w) => { x.fillStyle = '#ffe040'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 4, 0, 7); x.fill(); })]];
      files.push(['Bleu/inputoverlay-key.png', await png(46, 46, (x, w) => { x.fillStyle = '#ffffff'; x.fillRect(4, 4, 38, 38); x.fillStyle = '#404040'; x.fillRect(8, 8, 30, 30); })],
        ['Bleu/inputoverlay-background.png', await png(193, 46, (x) => { x.fillStyle = '#20a0ff'; x.fillRect(0, 0, 193, 46); x.fillStyle = '#0b2040'; x.fillRect(3, 3, 187, 40); })]);
      for (let d = 0; d < 10; d++) files.push(['Bleu/default-' + d + '@2x.png', await png(44, 64, (x) => { x.fillStyle = '#ffffff'; x.font = 'bold 56px sans-serif'; x.textAlign = 'center'; x.fillText(String(d), 22, 54); })]);
      const parts = [], cen = []; let off = 0;
      for (const [name, d] of files) { const nb = new TextEncoder().encode(name), h = new Uint8Array(30), c = new Uint8Array(46), hv = new DataView(h.buffer), cv = new DataView(c.buffer);
        hv.setUint32(0, 0x04034b50, true); hv.setUint32(18, d.length, true); hv.setUint32(22, d.length, true); hv.setUint16(26, nb.length, true);
        cv.setUint32(0, 0x02014b50, true); cv.setUint32(20, d.length, true); cv.setUint32(24, d.length, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true);
        parts.push(h, nb, d); cen.push(c, nb); off += 30 + nb.length + d.length; }
      const cl = cen.reduce((a, x) => a + x.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cl, true); ev.setUint32(16, off, true);
      const dt = new DataTransfer(); dt.items.add(new File([...parts, ...cen, e], 'Bleu.osk'));
      document.getElementById('rhSongs').dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true}));
      for (let i = 0; i < 40 && document.getElementById('obSkin').value !== 'osk'; i++) await new Promise(r => setTimeout(r, 250));
      return document.getElementById('obSkin').value + '|' + document.getElementById('obOskMsg').textContent; })()`);
  if (!osk.startsWith('osk|')) throw new Error('skin osu! : ' + osk);
  await pj(`document.querySelector('#rhSongs .rhSong .obDiff')?.click(), 0`); await sleep(2500);
  await pj(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 0`); await sleep(4500); await pj(pilot); await sleep(1800);
  const hi = await pj(`(c => c && !c.hidden && c.width > 320 ? c.toDataURL('image/png') : '')(document.querySelector('#gc + canvas'))`);
  if (!hi) throw new Error('skin osu! : pas de couche nette');
  if (dir) fs.writeFileSync(require('path').join(dir, 'orbe-osu-skin.png'), Buffer.from(hi.split(',')[1], 'base64'));
  await pj(`clearInterval(__auto), (g => g.__rh.finish(g.__rh.st().hist || []))(document.getElementById('gc')), document.exitFullscreen?.().catch(() => {}), 0`); await sleep(1500);
  await pj(`document.getElementById('obOskDel').click(), 0`); await sleep(800);
  if (await pj(`document.getElementById('obSkin').value`) === 'osk') throw new Error('skin osu! : pas retiré');
  // l'onglet des statistiques (laissé ouvert pour la capture de fin)
  await pj(`document.getElementById('rhTabStats').click(), 0`); await sleep(400);
  const stt = await pj(`document.getElementById('rhSongs').textContent`); await shot('stats-page'); if (!/PROFIL/.test(stt) || !/pp/.test(stt) || !/PAR STYLE ET DIFFICULTÉ/.test(stt) || !/TEMPS DE JEU ET ACTIVITÉ/.test(stt) || !/Mixte/.test(stt)) throw new Error('statistiques : ' + stt.replace(/\s+/g, ' ').slice(0, 1500));
  await pj(`[...document.querySelectorAll('#rhSongs .sysCard > b')].find(b => b.textContent === 'PAR STYLE ET DIFFICULTÉ')?.parentElement.scrollIntoView(), 0`); await sleep(300);
  const errs2 = await pj(`__e`); if (errs2.length) throw new Error(errs2.join(' | '));
  return 'replay ' + rp + ', revu ' + rw + ', boucle ' + sc + ', exercice ok, amis ok, carte des temps ' + tm.join('/') + ', plein écran ok, compte « ' + count + ' », ' + sons + ' sons joués, ' + Math.round(1000 / avg) + ' i/s, 95e centile ' + s[Math.floor(s.length * .95)].toFixed(1) + ' ms';
};
