// L'ancien panneau de droite : la liste des morceaux, les imports, l'ouverture d'Orbe et ses réglages gardés. Sorti de legacy.js.
import { RH_DIFFS, RH_SONG_AT } from './engine/songs.js';
import { makeTelecharger } from './orbe-telecharger.js';
import { makeReglages } from './orbe-reglages.js';
import { OB } from './carte.js';

export function makePanneau(depuis) {
  const {games, el, etat, rhStarCache, rhStarTxt, $, rhSongStars, gstore, saveGames, rhImports, obTrainCards, obPpCard, obFriendCard, obRpCard, obOrder, obItems, obCarousel, obOsuCards, rhAnalysed, clock, rhSelect, muLoad, obErr, muId, obOszImport, host, obOsuDrop, folder, toast, view, neo, rhAddImport, rhFull, rhAudio, rhClick, rhPause, obProfShow, showStats, obWide, obOsuRestar, obModsLoad, obModsUi, gameLoop, rhDrawAll} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obStarCol, obOsuSets, obProfile, obStatsPage, obHash, obB64, GMX, obOsuCache, obOskImport, obOskLoad, obUi, obDimShow, obSensShow, RHG

// la liste des morceaux, les imports, les réglages (le panneau de droite)
function rhDiffRow(key, sel, play, imp, songI) {
  const res = games?.rhythm || {}, row = el('div', 'row');
  if (imp?.stars) { const d = 'S' + imp.stars, r = res[key + d], b = el('button', 'btn' + (sel && etat.rh?.diff === d ? ' main' : ''), 'JOUER · ' + imp.stars + '★' + (r ? ' · ' + r.grade : '')); if (r) b.title = r.score + ' points · ' + r.acc + ' %'; b.onclick = () => { b.blur(); play(d); }; row.append(b); return row; }
  for (const [d, label] of Object.entries(RH_DIFFS)) {
    const r = res[key + d], st = songI != null ? rhStarCache.get(songI + ':' + d) : null, b = el('button', 'btn obDiff' + (sel && etat.rh?.diff === d ? ' main' : ''), label + (st ? ' ' + rhStarTxt(st) : '') + (r ? ' · ' + r.grade : ''));
    if (st) b.style.setProperty('--dc', depuis.obStarCol(st));
    b.dataset.star = songI != null ? songI + ':' + d : ''; b.dataset.label = label + '|' + (r ? ' · ' + r.grade : '');
    b.title = (r ? r.score + ' points · ' + r.acc + ' % · ' : '') + 'difficulté calculée sur les notes'; b.onclick = () => { b.blur(); play(d); }; row.append(b);
  }
  return row;
}
etat.rhStarJob = 0;
function rhFillStars() {  // les étoiles se calculent petit à petit, sans figer l'écran
  const job = ++etat.rhStarJob, btns = [...$('rhSongs').querySelectorAll('button[data-star]')].filter(b => b.dataset.star && !rhStarCache.has(b.dataset.star));
  const step = () => { if (job !== etat.rhStarJob) return; const t = performance.now(); while (btns.length && performance.now() - t < 12) { const b = btns.shift(), [i, d] = b.dataset.star.split(':'), [lab, rest] = b.dataset.label.split('|'); const v = rhSongStars(+i, d); b.textContent = lab + ' ' + rhStarTxt(v) + rest; b.style.setProperty('--dc', depuis.obStarCol(v)); } if (btns.length) setTimeout(step, 30); };
  setTimeout(step, 60);
}
etat.rhPage = null;
function rhPager(order) {  // 1200 chansons : 50 par page (sinon la liste est trop lourde), on ouvre sur la page de la chanson choisie
  const n = Math.ceil(order.length / 50);
  etat.rhPage = Math.min(n - 1, Math.max(0, etat.rhPage ?? Math.floor(Math.max(0, order.indexOf(etat.rh?.song)) / 50)));
  return () => {
    const r = el('div', 'rhPager'), a = el('button', 'btn', '◀'), b = el('button', 'btn', '▶');
    a.disabled = etat.rhPage === 0; b.disabled = etat.rhPage === n - 1;
    a.onclick = () => { etat.rhPage--; rhList(); $('rhSongs').scrollTop = 0; }; b.onclick = () => { etat.rhPage++; rhList(); $('rhSongs').scrollTop = 0; };
    r.append(a, el('span', 'hint', (etat.rhPage * 50 + 1) + '–' + Math.min(order.length, etat.rhPage * 50 + 50) + ' / ' + order.length), b); return r;
  };
}
// remet la recherche et les filtres de la liste à zéro (gardé dans les réglages du jeu)
function obClearFilters() {
  $('obSearch').value = ''; const P = gstore('rhythmPrefs', {});
  for (const id of ['obFSrc', 'obFStyle', 'obFStars', 'obFBpm', 'obFLen']) { $(id).value = ''; P[id] = ''; }
  saveGames();
}
function rhList() {
  $('rhTabSongs').classList.toggle('main', etat.rhTab === 'songs'); $('rhTabMine').classList.toggle('main', etat.rhTab === 'mine'); $('rhTabStats')?.classList.toggle('main', etat.rhTab === 'stats'); $('rhTabTrain')?.classList.toggle('main', etat.rhTab === 'train'); if ($('obBrowse')) $('obBrowse').style.display = etat.rhTab === 'mine' ? '' : 'none';
  $('rhTabMine').textContent = 'IMPORTER · ' + (rhImports().length + depuis.obOsuSets().length); $('rhImport').style.display = etat.rhTab === 'mine' ? '' : 'none';
  $('obFilter').hidden = etat.rhTab !== 'songs'; $('rhSongs').classList.toggle('obCar', etat.rhTab === 'songs'); if (etat.rhTab !== 'songs') $('obScanMsg').hidden = true;
  if (etat.rhTab === 'train') return void $('rhSongs').replaceChildren(...obTrainCards());
  if (etat.rhTab === 'stats') { const box = $('rhSongs'), {pp} = depuis.obProfile(); box.replaceChildren(...depuis.obStatsPage(), obPpCard(pp), obFriendCard()); obRpCard().then(c => { if (etat.rhTab === 'stats') box.insertBefore(c, box.children[1] || null); }); return; }
  if (etat.rhTab === 'mine' && !$('rhMuList').options.length) rhFillNeoMusic();
  if (etat.rhTab === 'songs') {
    if (document.querySelector('.ob6')) return;  // la nouvelle liste (src/ui) est devant : l'ancienne, cachée, coûtait 50 ms à chaque changement
    const res = games?.rhythm || {}, {L, rows} = obOrder(), all = obItems();
    $('rhTabSongs').textContent = 'MAPS · ' + all.filter(o => res[o.res]).length + ' / ' + all.length;
    // 1.4.3 : les filtres sont gardés d'une fois sur l'autre ; une map cachée par eux semblait disparue (une map de 4 min avec « Moins de 2 min »)
    const msg = $('obScanMsg'), hid = all.length - L.length;
    msg.hidden = !hid; msg.replaceChildren(!L.length ? 'Aucune map ne correspond à ces filtres.' : hid > 1 ? hid + ' ' + 'maps cachées par tes filtres.' : 'Une map cachée par tes filtres.', ' ');
    if (hid) { const b = el('button', 'f', 'TOUT AFFICHER'); b.onclick = () => { obClearFilters(); rhList(); }; msg.append(b); }
    return obCarousel(rows);
  }
  const list = rhImports(), osu = obOsuCards();
  $('rhSongs').replaceChildren(...osu, ...(list.length || osu.length ? list.map(imp => {
    const c = el('div', 'sysCard rhSong' + (etat.rh?.song === imp.id ? ' on' : '')), x = el('button', 'rhDel', '×');
    x.title = 'Retirer ce niveau (la musique reste dans NeoMusic)';
    x.onclick = () => { games.rhythmImports = list.filter(o => o !== imp); rhAnalysed.delete(imp.id); saveGames(); rhList(); };
    c.append(x, el('b', '', imp.name), el('span', 'hint', (imp.bpm ? imp.bpm + ' BPM · ' + clock(imp.len || 0) : 'pas encore analysée') + (imp.url ? ' · YouTube' : ' · fichier')),
      rhDiffRow('rhx' + imp.id, etat.rh?.song === imp.id, d => { $('rhImpMsg').textContent = 'Préparation du niveau…'; rhSelect(imp.id, d).then(() => $('rhImpMsg').textContent = '', e => $('rhImpMsg').textContent = 'Impossible : ' + e.message); }, imp));
    return c;
  }) : [el('span', 'hint', 'Importe un fichier audio, ou choisis une musique de NeoMusic : le jeu trouve son tempo et ses temps forts et en fait un niveau.')]));
}
async function rhFillNeoMusic() {
  try { await muLoad(); } catch (e) { obErr('1098')(e); }
  const seen = new Set(), songs = (typeof etat.mu === 'object' && etat.mu ? etat.mu.playlists.flatMap(p => p.tracks) : []).filter(t => (t.file || t.url) && !seen.has(muId(t)) && seen.add(muId(t)));
  $('rhMuList').replaceChildren(...(songs.length ? songs.map(t => { const o = el('option', '', (t.display_title || t.file).slice(0, 70)); o.value = muId(t); return o; }) : [el('option', '', 'Aucune musique dans NeoMusic')]));
  $('rhMuList')._songs = songs; $('rhMuBtn').disabled = !songs.length;
}
$('rhTabSongs').onclick = () => { etat.rhTab = 'songs'; rhList(); };
$('rhTabMine').onclick = () => { etat.rhTab = 'mine'; rhList(); rhFillNeoMusic(); };
$('rhFileBtn').onclick = () => $('rhFile').click();
const {obOsuLink, webList, webGet} = makeTelecharger({obOszImport, $, host, obOsuDrop, folder, obErr, obClearFilters, saveGames, etat, toast, view, games, get obHash() { return depuis.obHash; }, get obB64() { return depuis.obB64; }, get GMX() { return depuis.GMX; }, get obOsuSets() { return depuis.obOsuSets; }, get obOsuCache() { return depuis.obOsuCache; }, get rhList() { return rhList; }, get obOskImport() { return depuis.obOskImport; }, get obOskLoad() { return depuis.obOskLoad; }});  // orbe-telecharger.js
$('rhFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const file = await neo.musicAddFile(await neo.pathOf(f)); rhAddImport({id: 'f:' + file, name: f.name.replace(/\.[^.]+$/, ''), file, stars: 0}); }
  catch (err) { $('rhImpMsg').textContent = 'Import impossible : ' + err.message; }
};
$('rhMuBtn').onclick = () => { const t = $('rhMuList')._songs?.find(x => muId(x) === $('rhMuList').value); if (t) rhAddImport({id: muId(t), name: t.display_title || t.file, file: t.file || '', url: t.url || '', stars: +$('rhStars').value}); };
const MReglages = makeReglages({$, rhFull, etat, rhAudio, rhClick, gstore, saveGames, view, rhPause, rhSelect, obProfShow, games, showStats, get obUi() { return depuis.obUi; }});  // orbe-reglages.js
const {obMasV, OB_VSETS, keysSet, keysUi} = MReglages;
function rhInfo(...a) { return MReglages.rhInfo(...a); }

function rhOpen() {
  obWide(true);
  const p = games.rhythmPrefs || {}; for (const id of ['rhVol', 'rhClick', 'rhOffset', 'obSens', 'obSkin', 'obHs', 'obDim', 'obBlur', 'obCurSize', 'obTrail', 'obAbs', 'obPrev', 'obVolHs', 'obVolUi', 'obSb', 'obFSrc', 'obFStyle', 'obFStars', 'obFBpm', 'obFLen', 'obSort', 'obMaster', 'obMapHs', 'obMapCol', 'obPan', 'obBrk', 'obRed', 'obHud', 'obKeys', 'obErr', 'obSnIn', 'obSnOut', 'obLight', 'obFx', 'obRipple', 'obBorder', 'obNoMouse', 'obFps', 'obScoreMode', 'obNfHp', 'obCbSnd', 'obHdFirst', 'obProg', 'obPpLive', 'obScale', 'obPosX', 'obPosY', 'obUiScale', 'obParallax', 'obInact', 'obRand', 'obDtRate', 'obHtRate', 'obFlSize', 'obWuRate', 'obWdRate', 'obHdFade', 'obNative', 'obExcl', 'obFpsCap', 'obManiaSpeed', ...OB_VSETS]) if (p[id] != null) $(id).value = p[id];
  for (const id of ['obFSrc', 'obFStars', 'obSort']) if ($(id).selectedIndex < 0) $(id).value = '';
  if (!p.lisse) { $('obSkin').value = 'L'; Object.assign(gstore('rhythmPrefs', {}), {lisse: 1, obSkin: 'L'}); }  // une fois : le skin lisse, le style d'osu!, d'office
  obOsuRestar();
  if (games.orbeVar || games.orbeVarSt) { delete games.orbeVar; delete games.orbeVarSt; saveGames(); }  // les variantes de map sont retirées depuis la 1.3.7  // un choix d'une ancienne version (« 3 à 5 ★ ») : toutes
  keysUi(); obModsLoad(); obModsUi(); depuis.obDimShow();
  if (Array.isArray(p.keys) && p.keys.length === OB.KEYS.length) keysSet(p.keys);
  etat.rhOffMs = +$('rhOffset').value; depuis.obSensShow(); rhInfo();
  if (etat.rh) { rhList(); if (etat.rh.mode === 'ready' && etat.rh.pv) etat.rhCtx?.resume(); return gameLoop(etat.rh, depuis.RHG.key, depuis.RHG.update, rhDrawAll); }
  const last = games.rhythmLast || {song: 0, diff: 'normal'}; rhSelect(typeof last.song === 'number' ? Math.max(0, RH_SONG_AT(last.song)) : last.song, last.diff).catch(() => rhSelect(0, 'normal')).catch(e => toast(e.message, true));
}

  return {obClearFilters, rhList, obOsuLink, webList, webGet, obMasV, rhInfo, rhOpen};
}
