// Les 12 anciens jeux de rythme, réunis dans Orbe : leurs musiques importées et les scores faits dessus passent dans le mode qui les remplace.
// Leurs 1200 morceaux d'origine n'existent plus, leurs scores restent dans les données de l'ancien jeu. Pas de pp : les notes de ces niveaux ont changé.
export const ANCIENS = {rythme: 'touches', tambour: 'tambour', aiguillage: 'aiguillage', pulsar: 'pulsar', neotha: 'neotha', valse: 'valse', cavale: 'cavale', constellation: 'orbites', forge: 'forge', prisme: 'prisme', ricochet: 'ricochet', sillage: 'sillage'};

export function reprendre(games, docs) {  // docs : {ancien jeu: son games.json}
  const imps = games.rhythmImports ??= [], res = games.rhythm ??= {}, top = games.orbeTop ??= {}; let n = 0;
  for (const [jeu, gm] of Object.entries(ANCIENS)) {
    const g = docs[jeu]; if (!g) continue;
    const L = [g.rhythmImports, g.neothaImports].flatMap(l => Array.isArray(l) ? l : []).filter(o => typeof o?.id === 'string' && typeof o.name === 'string'), R = {...g.rhythm, ...g.neotha};
    for (const imp of L) {
      const la = imps.find(o => o.id === imp.id);
      if (!la) imps.push({...imp, d: imp.d || Date.now(), gms: [gm]}); else { la.stars ||= imp.stars; if (la.gms && !la.gms.includes(gm)) la.gms.push(gm); }
      for (const diff of ['facile', 'normal', 'difficile', 'expert', 'S' + imp.stars]) {  // la clé exacte : un score fait à une autre vitesse ou avec un défi n'a pas d'équivalent
        const r = R['rhx' + imp.id + diff], k = 'rhx' + imp.id + diff + '#' + gm; if (!(r?.score > 0) || !(r.acc >= 0) || !r.grade) continue;
        n++; const T = top[k] ??= []; T.push({s: r.score, a: r.acc, g: r.grade, c: r.combo || 0, m: '', pp: 0, d: 0}); T.sort((p, q) => q.s - p.s); T.length = Math.min(T.length, 10);
        if (!(games.best[k] >= r.score)) { games.best[k] = r.score; res[k] = {...r}; }
      }
    }
  }
  games.anciens = 1; return n;
}
{ const r = (score, grade) => ({score, acc: 90, grade, combo: 5}), G = {best: {'rhxbnormal#touches': 900}, rhythm: {'rhxbnormal#touches': r(900, 'S')}, rhythmImports: [{id: 'a', name: 'A', stars: 0, gms: ['orbe']}, {id: 'b', name: 'B'}]},
    n = reprendre(G, {rythme: {rhythmImports: [{id: 'a', name: 'A', stars: 6}, {id: 'b', name: 'B', stars: 0}], rhythm: {rhxaS6: r(50, 'A'), 'rhxaS6@7k': r(80, 'S'), rh5normal: r(70, 'B'), rhxbnormal: r(100, 'C')}}, neotha: {neothaImports: [{id: 'c', name: 'C', stars: 8}], neotha: {rhxcfacile: r(30, 'D')}}, tambour: null});
  console.assert(n === 3 && G.best['rhxaS6#touches'] === 50 && G.rhythm['rhxbnormal#touches'].grade === 'S' && G.orbeTop['rhxbnormal#touches'].length === 1 && G.rhythm['rhxcfacile#neotha'].grade === 'D' && G.rhythmImports.length === 3 && G.rhythmImports[0].gms.join() === 'orbe,touches' && G.rhythmImports[0].stars === 6 && !G.rhythmImports[1].gms && Object.keys(G.best).length === 3, 'reprendre'); }
