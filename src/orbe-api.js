// Ce que les écrans (src/ui) demandent à Orbe : l'objet ctx.obApi, et l'analyse de la partie. Sorti de legacy.js.
import { OSU_DE } from './catalogues.js';
import { RH_SONG_AT } from './engine/songs.js';
import { obStyle, obToB } from './carte.js';
import { VOIE_IDS } from './voies.js';
import { JUDGES } from './modes.js';
import { MODE_TIP } from './mods-modes.js';

export function makeApi(depuis) {
  const {obPage, obBadge, el, obBrowse, $, etat, rhList, ctx, obItems, obNatPrepare, obNat, games, rhSelect, rhPress, rhPause, rhFull, obRpRestore, obModsFor, obModsKeep, saveGames, obModsShow, OB_MODS, OB_EXCL, obModMult, obKey, obProfile, obRank, obMe, obOskOn, gstore, obRpHave, obRpWatch, GMX, obWin, obStd, obFileBytes, obStarCol, OB_GRADES, obStatsM, obTheme, OB_THEMES, obOsuSets, obPreview, muLoad, obErr, muId, rhImports, obImpHere, rhAddImport, neo, rhAnalysed, obOsuDrop, obOsuLink, webList, webGet, obSetMode, cv, view} = depuis;

{ // la carte du navigateur (onglet IMPORTER), l'onglet ENTRAÎNEMENT et la carte d'analyse sous le jeu
  const mk = (tag, id, cls, txt) => { const e = el(tag, cls || '', txt); if (id) e.id = id; return e; }, opt = (s, L) => { for (const [v, t] of L) { const o = el('option', '', t); o.value = v; s.append(o); } return s; };
  const br = mk('div', 'obBrowse', 'sysCard'), r1 = el('div', 'row'), r2 = el('div', 'row'), qi = mk('input', 'obBrQ', 'f'); qi.placeholder = 'Chercher une map osu! (titre, artiste, mappeur)'; qi.style.cssText = 'flex:1;min-width:0';
  qi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') obBrowse(); });
  const go = mk('button', 'obBrGo', 'btn main', 'CHERCHER'); go.onclick = () => { go.blur(); obBrowse(); };
  r1.append(qi, go);
  r2.append(opt(mk('select', 'obBrSt', 'f gSel'), [['1', 'Classées'], ['4', 'Aimées'], ['', 'Toutes']]), opt(mk('select', 'obBrStars', 'f gSel'), [['', 'Toutes les étoiles'], ['0-3', 'Moins de 3 ★'], ['3-4.5', '3 à 4,5 ★'], ['4.5-6', '4,5 à 6 ★'], ['6-99', '6 ★ et plus']]),
    opt(mk('select', 'obBrBpm', 'f gSel'), [['', 'Tous les tempos'], ['0-150', 'Moins de 150 BPM'], ['150-200', '150 à 200 BPM'], ['200-999', '200 BPM et plus']]), opt(mk('select', 'obBrLen', 'f gSel'), [['', 'Toutes les durées'], ['0-2', 'Moins de 2 min'], ['2-4', '2 à 4 min'], ['4-99', '4 min et plus']]));
  br.append(el('b', '', 'NAVIGATEUR DE MAPS'), el('span', 'hint', 'La recherche d\'osu.direct : choisis une map, elle se télécharge et s\'importe toute seule.'), r1, r2, mk('div', 'obBrList'));
  $('rhImport').after(br);
  const tab = mk('button', 'rhTabTrain', 'btn', 'ENTRAÎNEMENT'); $('rhTabStats').before(tab); tab.onclick = () => { etat.rhTab = 'train'; rhList(); tab.blur(); };
  const ana = mk('div', 'obAna', 'sysCard'); ana.hidden = true; const ac = mk('canvas', 'obAnaC'); ac.width = 400; ac.height = 96; ac.style.cssText = 'width:100%;image-rendering:pixelated';
  ana.append(el('b', '', 'ANALYSE DE LA PARTIE'), ac, mk('div', 'obAnaBtns', 'row'), mk('div', 'obAnaSec', 'row')); $('obModBar').after(ana);
}
// 1.6 : ce que les nouveaux écrans (src/ui) demandent à cet Orbe, le temps de tout y passer
if (ctx.obApi) Object.assign(ctx.obApi, {
  items: obItems, st: () => etat.rh, natPrepare: d => obNatPrepare(d), onLeft: f => { obNat.left = f; }, last: () => { const l = games.rhythmLast; return l && {song: typeof l.song === 'number' ? Math.max(0, RH_SONG_AT(l.song)) : l.song, diff: l.diff}; }, select: o => { etat.obTuto = !!o.tuto; return rhSelect(o.song, o.diff); }, press: () => rhPress(), pause: () => rhPause(), full: on => rhFull(on),
  setMods: L => { etat.obRpKeep = false; obRpRestore(); etat.obModSet = new Set(L.filter(m => obModsFor(etat.obGM).includes(m))); obModsKeep(); saveGames(); obModsShow(); if (etat.rh && (etat.rh.mode === 'ready' || etat.rh.mode === 'over')) rhSelect(etat.rh.song, etat.rh.diff); },
  presets: v => { if (v) { games.orbePresets = v; saveGames(); } return games.orbePresets ||= []; },
  mods: OB_MODS, excl: OB_EXCL, modSet: () => etat.obModSet, modMult: () => obModMult(), toggleMod: m => document.querySelector('.obMod[data-m="' + m + '"]')?.click(),
  scores: () => games.rhythm || {}, top: () => etat.rh?.info ? (games.orbeTop || {})[obKey()] || [] : [], profile: m => obProfile(m), profil: m => obPage(m), badge: (c, n) => obBadge(c, n),
  // ton rang mondial dans ce mode : un nombre, 0 (pas encore classé), ou une phrase qui dit pourquoi il n'y en a pas
  monde: async m => { if (!ctx.games?.rangs) return 'Rang mondial : mets NeoDex à jour'; try { const r = await ctx.games.rangs(); return r ? r[m === 'orbe' ? 'pp' : m === 'tous' ? 'pp-total' : 'pp-' + m] || 0 : 'Rang mondial : montre tes records dans Trophées'; } catch { return 'Rang mondial : pas de réponse du serveur'; } }, rank: pp => obRank(pp), me: () => obMe(),
  skin: () => obOskOn() ? etat.obOsk.url : null,
  coll: v => { if (v) { games.orbeColl = v; saveGames(); } return games.orbeColl ||= {}; },
  liste: v => { const L = gstore('orbeListe', {}); if (v) { Object.assign(L, v); saveGames(); } return L; },  // le tri et le groupe choisis dans la liste
  rpHave: () => obRpHave(), rpWatch: (d, v) => obRpWatch(d, v),
  win: () => (etat.rh?.gm && etat.rh.gm !== 'orbe' && GMX.win()) || obWin().map(w => w[0] / (etat.rh?.pk || 1) * 1000), std: () => etat.rh?.gm && etat.rh.gm !== 'orbe' ? GMX.std() : etat.rh?.notes ? obStd() : 0, scoreMode: () => $('obScoreMode').value,
  da: (k, v) => { const D = gstore('orbeDA', {}); if (k) { if (v == null) delete D[k]; else D[k] = v; saveGames(); if (etat.rh && (etat.rh.mode === 'ready' || etat.rh.mode === 'over')) rhSelect(etat.rh.song, etat.rh.diff); } return D; },  // Réglage libre : tes valeurs
  fft: () => { if (!etat.rhAn) return null; etat.rhFft ??= new Uint8Array(etat.rhAn.frequencyBinCount); etat.rhAn.getByteFrequencyData(etat.rhFft); return etat.rhFft; },  // la musique, bande par bande (0 à 255)
  bgUrl: async file => { if (!file) return null; if (!etat.obBgUrls.has(file)) etat.obBgUrls.set(file, obFileBytes(file).then(b => URL.createObjectURL(new Blob([b], {type: 'image/jpeg'}))).catch(() => null)); return etat.obBgUrls.get(file); },  // l'image d'une map osu!
  starCol: v => obStarCol(v), grades: OB_GRADES, stats: () => etat.rh?.info ? obStatsM(etat.rh.diff, etat.rh.c?.len || 0) : null, theme: len => obTheme(len), themes: OB_THEMES, style: len => obStyle(len),
  osuSets: () => obOsuSets(), counts: () => { const k = {circle: 0, slide: 0, spin: 0}; for (const n of etat.rh?.notes || []) k[n.kind] = (k[n.kind] || 0) + 1; return k; },
  beat: () => { if (!etat.rh?.info) return 0; let ph = (performance.now() / 1000 * (etat.rh.info.bpm || 120) / 60) % 1; if (etat.rh.pv && etat.rhCtx && etat.rh.c) { const t = etat.rh.pv.off + (((etat.rhCtx.currentTime - etat.rh.pv.at) % etat.rh.pv.L) + etat.rh.pv.L) % etat.rh.pv.L; ph = ((obToB(etat.rh.c, t) % 1) + 1) % 1; } return ph; },
  previewStop: () => { if (etat.rh?.mode === 'ready') { try { etat.rh.src?.stop(); } catch {} etat.rh.pv = null; } }, preview: t => obPreview(t), resume: () => etat.rhCtx?.resume(),
  // les menus d'import : NeoMusic (toutes ses musiques, celles déjà dans Orbe), le catalogue osu! (miroir osu.direct), les retraits
  muSongs: async () => { try { await muLoad(); } catch (e) { obErr('4140')(e); } const seen = new Set(), pls = typeof etat.mu === 'object' && etat.mu ? etat.mu.playlists || [] : [];
    return pls.flatMap(p => (p.tracks || []).map(t => ({t, pl: p.name}))).filter(({t}) => (t.file || t.url) && !seen.has(muId(t)) && seen.add(muId(t))).map(({t, pl}) => ({id: muId(t), name: t.display_title || t.file, author: t.author || '', dur: +t.duration || 0, img: t.thumbnail_url || '', pl, t})); },
  muPlaylists: () => (typeof etat.mu === 'object' && etat.mu ? etat.mu.playlists || [] : []).map(p => p.name),
  imports: () => rhImports().filter(obImpHere), osuMine: () => obOsuSets(), osuDe: OSU_DE,
  addMu: x => rhAddImport({id: x.id, name: x.name, author: x.author || '', file: x.t.file || '', url: x.t.url || '', stars: 0}),
  addFile: async f => { const file = await neo.musicAddFile(await neo.pathOf(f)); return rhAddImport({id: 'f:' + file, name: f.name.replace(/\.[^.]+$/, ''), file, stars: 0}); },
  dropImport: id => { const o = rhImports().find(x => x.id === id); if (o?.gms?.length > 1) { o.gms = o.gms.filter(m => m !== etat.obGM); return saveGames(); } if (o && !o.gms) { o.gms = VOIE_IDS.concat(['orbe', 'touches', 'tambour']).filter(m => m !== etat.obGM); return saveGames(); } games.rhythmImports = rhImports().filter(o => o.id !== id); rhAnalysed.delete(id); saveGames(); },
  dropOsu: id => obOsuDrop(id), osuSetOf: id => obOsuSets().find(x => x.id === id)?.set || null,
  clearScores: res => { delete (games.rhythm || {})[res]; if (etat.rh?.info) delete (games.orbeTop || {})[obKey()]; saveGames(); },  /* le menu d'une map choisit la map avant : obKey() est la sienne */ osuMeta: (set, m, cat = '') => { const e = obOsuSets().find(x => x.set === +set && (x.cat || '') === cat); if (e) { Object.assign(e, m); saveGames(); } return e?.id; }, osuGet: (t, cat) => obOsuLink(String(t), cat), webList, webGet, webMine: k => new Set(obOsuSets().filter(x => x.rhy && (x.src || 'rhy') === k).map(x => String(x.rhy))), msg: () => $('rhImpMsg')?.textContent || '',
  // keys : seulement les difficultés mania à ce nombre de touches (4K, 7K…)
  osuSearch: async (q, st, gm = etat.obGM, keys = 0) => { const mi = OSU_DE[gm] ?? 0, mn = ['osu', 'taiko', 'fruits', 'mania'][mi];  // le catalogue du mode : maps standard, taiko, catch ou mania
    const r = await fetch('https://osu.direct/api/v2/search?mode=' + mi + '&amount=60&query=' + encodeURIComponent(q) + (st ? '&status=' + st : '')); if (!r.ok) throw new Error('le site a répondu ' + r.status);
    return (await r.json()).filter(x => x && Array.isArray(x.beatmaps)).map(x => ({...x, beatmaps: x.beatmaps.filter(b => (b.mode_int === mi || b.mode === mn) && (!keys || Math.round(b.cs) === keys)).sort((a, b) => a.difficulty_rating - b.difficulty_rating)})).filter(x => x.beatmaps.length); },
  mode: () => etat.obGM, setMode: m => obSetMode(m), judges: () => JUDGES[etat.rh?.gm || etat.obGM] || JUDGES.orbe, modsFor: m => obModsFor(m), modTip: (m, c) => (m !== 'orbe' && MODE_TIP[c]) || OB_MODS.find(x => x[0] === c)?.[1] || c,
  // les notes de la map choisie dans son mode, celles de la partie jouée, et où en est l'extrait (de 0 à 1)
  notes: () => etat.rh?.voie || etat.rh?.mania?.notes || etat.rh?.taiko || etat.rh?.notes || [], keys: () => etat.rh?.mania?.K || 0, played: () => (etat.rh?.gm && etat.rh.gm !== 'orbe' && GMX.G?.notes) || etat.rh?.notes || [],
  pvT: () => { const R = etat.rh; return R?.pv && etat.rhCtx && R.c ? R.pv.off + (((etat.rhCtx.currentTime - R.pv.at) % R.pv.L) + R.pv.L) % R.pv.L : null; },  // l'instant de l'extrait, en secondes
  pvPos() { const t = this.pvT(); return t == null ? null : t / etat.rh.c.len; },
  node: id => $(id), binds: () => gstore('orbeKeysG', {}), saveBinds: () => saveGames(), box: cv.parentElement, legacy: view.querySelector('.appWrap'),
});

  return {};
}
