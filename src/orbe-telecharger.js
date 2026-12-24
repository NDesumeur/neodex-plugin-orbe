// Les boutons d'import et les catalogues : .osz, osu!, Rhythia, skins .osk. Sorti de legacy.js.
import { sspmParse } from './engine/sspm.js';
import { obUnzip, obInflate } from './osu-lecture.js';
import { bmsLire, adofaiLire, saberLire } from './catalogues.js';

export function makeTelecharger(depuis) {
  const {obOszImport, $, host, obOsuDrop, folder, obErr, obClearFilters, saveGames, etat, toast, view, games} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obHash, obB64, GMX, obOsuSets, obOsuCache, rhList, obOskImport, obOskLoad

const obOszTry = f => (/\.sspm$/i.test(f.name) ? f.arrayBuffer().then(b => obRhyImport(b)) : obOszImport(f)).catch(err => { $('rhImpMsg').textContent = 'Import impossible : ' + err.message; });
$('obOszBtn').onclick = () => $('obOsz').click();
$('obOsz').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) obOszTry(f); };
$('obOsuWeb').onclick = () => host.newTab('https://osu.ppy.sh/beatmapsets');  // le catalogue d'osu! : télécharge une map (.osz), puis importe-la ici
// un lien osu! collé : le numéro de la map, puis le .osz téléchargé sur un miroir public (osu.direct, sinon catboy.best)
function obOsuSetId(t) {
  t = String(t).trim(); const m = /beatmapsets\/(\d+)/.exec(t) || /osu\.ppy\.sh\/s\/(\d+)/.exec(t) || /^(\d+)$/.exec(t); if (m) return {set: +m[1]};
  const b = /osu\.ppy\.sh\/(?:b|beatmaps)\/(\d+)/.exec(t); return b ? {map: +b[1]} : null;
}
console.assert(obOsuSetId('https://osu.ppy.sh/beatmapsets/39804#osu/129891').set === 39804 && obOsuSetId('osu.ppy.sh/b/129891').map === 129891 && obOsuSetId(' 1873393 ').set === 1873393 && !obOsuSetId('bonjour'), 'obOsuSetId');
async function obOsuLink(t, cat = '') {
  const msg = x => { $('rhImpMsg').textContent = x; }, q = obOsuSetId(t); if (!q) throw new Error('ce n\'est pas un lien de map osu! (osu.ppy.sh/beatmapsets/…)');
  let set = q.set;
  if (!set) { msg('Recherche de la map…'); const r = await fetch('https://osu.direct/api/v2/b/' + q.map); set = r.ok && (await r.json()).beatmapset_id; if (!set) throw new Error('map introuvable sur le miroir'); }
  let buf = null, err = '';
  for (const u of ['https://osu.direct/api/d/' + set, 'https://catboy.best/d/' + set + 'n']) {
    msg('Téléchargement de la map ' + set + '…');
    try { const r = await fetch(u, {binary: true}); if (/^text\/plain;charset=UTF-8$/i.test(r.headers.get('content-type') || '')) throw new Error('mets NeoDex à jour (3.3.6 ou plus) pour télécharger des maps');
      if (r.ok) { buf = await r.arrayBuffer(); break; } err = 'le miroir a répondu ' + r.status; } catch (e) { err = e.message; if (/NeoDex à jour/.test(err)) break; }
  }
  if (!buf) throw new Error(err || 'téléchargement impossible');
  await obOszImport({name: set + '.osz', arrayBuffer: async () => buf}, cat);
}
// ---------- les catalogues des autres jeux : la liste publique de chaque site (sans compte), puis le fichier de la map ----------
// chacun rend des cartes pareilles : {id, title, artist, creator, img, son, note, sec, stt, url, src} et s'il y a une page de plus
const getJ = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error('le site a répondu ' + r.status); return r.json(); };
const sous = (u, ...L) => typeof u === 'string' && L.some(p => u.startsWith(p)) ? u : '', q8 = v => encodeURIComponent(String(v || '').trim()), txt = v => String(v ?? '').slice(0, 200);
const WEB = {
  rhy: {gm: 'neotha', site: 'Rhythia', async list(q, page, f) {
    const j = await getJ('https://production.rhythia.com/api/getBeatmaps', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({session: '', page, textFilter: String(q || '').trim().replace(/[\p{P}\p{S}]/gu, d => /[.\p{Pd}]/u.test(d) ? '-' : '').replace(/[\s-]+/g, '-').replace(/^-+|-+$/g, ''), ...(f === '1' ? {status: 'RANKED'} : {})})  /* la recherche du site : mots reliés par des tirets */});
    if (j.error) throw new Error(String(j.error));
    return {more: page * (j.viewPerPage || 50) < (j.total || 0), maps: (j.beatmaps || []).map(b => ({id: b.id, title: txt(b.title), artist: '', creator: txt(b.ownerUsername), tags: b.tags, img: sous(b.previewImage?.medium || b.image, 'https://static.rhythia.com/'), url: sous(b.beatmapFile, 'https://static.rhythia.com/'), sec: (b.length || 0) / 1000, st: b.starRating || 0, stt: b.status === 'RANKED' ? 'CLASSÉE' : b.qualified ? 'QUALIFIÉE' : 'NON CLASSÉE'}))}; }},
  mdm: {gm: 'cavale', site: 'Muse Dash', async list(q, page, f) {
    const j = await getJ('https://api.mdmc.moe/v3/charts?page=' + page + '&q=' + q8(q) + '&sort=' + (f === '1' ? 'likes' : 'latest') + '&order=desc');
    return {more: page < (j.totalPages || 0), maps: (j.charts || []).filter(c => /^\w+$/.test(c.id)).map(c => { const b = 'https://cdn.mdmc.moe/charts/' + c.id; return {id: c.id, title: txt(c.titleRomanized || c.title), artist: txt(c.artist), creator: txt(c.charter), tags: (c.tags || []).join(' '), img: ''  /* ce site refuse que ses pochettes s'affichent ailleurs : celle de la map arrive avec son fichier */, son: b + '/demo.ogg', url: b + '.mdm', sec: +c.length || 0, bpm: parseFloat(c.bpm) || 0, niv: (c.sheets || []).map(s => s.difficulty).join(' · '), stt: c.ranked ? 'CLASSÉE' : 'NON CLASSÉE'}; })}; }},
  tuf: {gm: 'valse', site: 'A Dance of Fire and Ice', async list(q, page, f) {
    const j = await getJ('https://api.tuforums.com/v2/database/levels?limit=40&offset=' + (page - 1) * 40 + '&query=' + q8(q) + (f ? '&sort=LIKES_DESC' : '') + (f === '1' ? '&pguRange=P1,P9' : ''));
    return {more: !!j.hasMore, maps: (j.results || []).filter(l => !l.isDeleted && !l.isHidden).map(l => ({id: l.id, title: txt(l.song), artist: txt(l.artist), creator: txt((l.levelCredits || []).filter(c => c.role === 'charter').map(c => c.creator?.name).filter(Boolean).join(', ') || l.team), img: (v => v ? 'https://i.ytimg.com/vi/' + v[1] + '/mqdefault.jpg' : '')(/(?:youtu\.be\/|[?&]v=)([\w-]{11})/.exec(l.videoLink || '')), url: sous(l.dlLink, 'https://api.tuforums.com/cdn/', 'https://cdn.tuforums.com/'), sec: (l.levelLengthInMs || 0) / 1000, bpm: +l.bpm || 0, niv: txt(l.difficulty?.name), stt: ''})).filter(l => l.url)}; }},
  bs: {gm: 'pulsar', site: 'Beat Saber', async list(q, page, f) {
    const j = await getJ('https://api.beatsaver.com/search/text/' + (page - 1) + '?q=' + q8(q) + '&sortOrder=' + (f === '1' ? 'Rating' : 'Latest'));
    return {more: page < (j.info?.pages || 0), maps: (j.docs || []).map(d => { const v = d.versions?.[0] || {}, m = d.metadata || {}; return {id: d.id, title: txt(m.songName || d.name), artist: txt(m.songAuthorName), creator: txt(m.levelAuthorName), tags: (d.tags || []).join(' '), img: sous(v.coverURL, 'https://cfcdn.beatsaver.com/', 'https://cdn.beatsaver.com/'), son: sous(v.previewURL, 'https://cfcdn.beatsaver.com/', 'https://cdn.beatsaver.com/'), url: sous(v.downloadURL, 'https://r2cdn.beatsaver.com/', 'https://cdn.beatsaver.com/'), sec: +m.duration || 0, bpm: +m.bpm || 0, niv: (v.diffs || []).filter(x => x.characteristic === 'Standard').map(x => x.difficulty.replace('Plus', '+')).join(' · '), stt: d.ranked ? 'CLASSÉE' : ''}; }).filter(m => m.url && m.niv)}; }},
};
const webList = (k, q, page, f) => WEB[k].list(q, page, f);
async function webGet(k, b) {
  const msg = x => { $('rhImpMsg').textContent = x; }; if (!b.url) throw new Error('cette map n\'a pas de fichier à télécharger'); msg('Téléchargement de « ' + b.title + ' »…');
  const r = await fetch(b.url, {binary: true}); if (!r.ok) throw new Error('le site a répondu ' + r.status);
  const buf = await r.arrayBuffer(); if (k === 'rhy') return obRhyImport(buf, b);
  const m = await autreLire(k, buf); return ranger({id: k + b.id, ref: b.id, src: k, gm: WEB[k].gm, site: WEB[k].site, ...m, artist: b.artist || m.artist || '', title: b.title || m.title || '?', creator: b.creator || m.creator || '', tags: b.tags || '', bpm: Math.round(m.bpm || b.bpm || 0)});
}
// le zip d'une map (.mdm, .adofai ou Beat Saber) -> {audio, ext, cover, bpm, preview, diffs: [{v, notes}]}
async function autreLire(k, buf) {
  const z = obUnzip(buf), nm = n => String(n).split(/[\\/]/).at(-1).toLowerCase(), get = n => { const f = n && [...z.keys()].find(x => nm(x) === nm(n)); return f ? obInflate(z.get(f)) : null; }, dec = b => new TextDecoder().decode(b).replace(/^﻿/, ''), diffs = []; let audio = '', cover = '', bpm = 0, preview = 0, o = {}, why = null;
  const essai = (v, f) => { try { const n = f(); if (n.length) diffs.push({v, notes: n}); } catch (e) { why = e; } };
  if (k === 'mdm') { const i = JSON.parse(dec(await get('info.json') || new Uint8Array([123, 125]))); audio = [...z.keys()].find(x => /^music\.(ogg|mp3|wav)$/.test(nm(x))) || ''; cover = [...z.keys()].find(x => /^cover\.(png|jpe?g)$/.test(nm(x))) || ''; o = {title: i.name, artist: i.author, creator: i.levelDesigner};
    for (const n of [1, 2, 3, 4]) { const t = await get('map' + n + '.bms'); if (t) essai(['Easy', 'Hard', 'Master', 'Hidden'][n - 1] + ' ' + (i['difficulty' + n] ?? ''), () => { const m = bmsLire(dec(t)); bpm ||= m.bpm; return m.notes; }); } }
  else if (k === 'tuf') {  /* le plus gros fichier : les autres sont des extraits */ for (const f of [...z.keys()].sort((a, b) => z.get(b).raw.length - z.get(a).raw.length)) if (/\.adofai$/i.test(f) && nm(f) !== 'backup.adofai' && !diffs.length) { const t = dec(await obInflate(z.get(f))); essai('Original', () => { const m = adofaiLire(t); if (!get(m.audio)) throw new Error('la musique manque dans la map'); audio = m.audio; cover = m.bg; bpm = m.bpm; preview = m.preview; o = {title: m.song, artist: m.artist, creator: m.author}; return m.notes; }); } }
  else { const i = JSON.parse(dec(await get('info.dat') || (() => { throw new Error('fichier de map abîmé ou incomplet'); })())), v4 = !!i.difficultyBeatmaps; bpm = +(v4 ? i.audio?.bpm : i._beatsPerMinute) || 0; audio = v4 ? i.audio?.songFilename : i._songFilename; cover = v4 ? i.coverImageFilename : i._coverImageFilename; preview = +(v4 ? i.audio?.previewStartTime : i._previewStartTime) || 0;
    const L = v4 ? i.difficultyBeatmaps.filter(d => d.characteristic === 'Standard').map(d => [d.difficulty, d.beatmapDataFilename]) : (i._difficultyBeatmapSets || []).filter(s => s._beatmapCharacteristicName === 'Standard').flatMap(s => s._difficultyBeatmaps.map(d => [d._difficulty, d._beatmapFilename]));
    // version 4 : les changements de tempo sont dans un fichier à part, en échantillons du son
    let ev = []; if (v4 && i.audio?.audioDataFilename) { const a = await get(i.audio.audioDataFilename); if (a) { const j = JSON.parse(dec(a)); ev = (j.bpmData || []).map(e => ({b: e.sb, m: (e.eb - e.sb) * 60 * (j.songFrequency || 44100) / Math.max(1, e.ei - e.si)})); } }
    for (const [v, f] of L) { const t = await get(f); if (t) essai(String(v).replace('Plus', '+'), () => { const j = JSON.parse(dec(t)); if (ev.length) j.bpmEvents = ev; return saberLire(j, bpm); }); } }
  if (!diffs.length) throw why || new Error('la map n\'a aucune note');
  const a = await get(audio); if (!a) throw new Error('la musique manque dans la map');
  return {...o, audio: a, ext: (/\.(mp3|ogg|wav|m4a|flac)$/i.exec(audio)?.[1] || 'ogg').toLowerCase(), cover: await get(cover), bpm, preview, diffs};
}
// range une map dans les fichiers du plugin et dans la liste : la musique, l'image, les notes de chaque difficulté
async function ranger(m) {
  if (m.audio.length > 15e6) throw new Error('la musique fait plus de 15 Mo'); const id = m.id, name = (m.artist ? m.artist + ' - ' : '') + m.title;
  await obOsuDrop(id, true); await folder.writeFile(id + '-audio.' + m.ext, await depuis.obB64(m.audio));
  let bg = false; if (m.cover) { try { const im = await createImageBitmap(new Blob([m.cover])), k = Math.min(1, 1280 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); await folder.writeFile(id + '-bg.jpg', c.toDataURL('image/jpeg', .85).split(',')[1]); bg = true; } catch (e) { obErr('1146')(e); } }
  const diffs = []; for (const d of m.diffs) { const f = id + '-' + diffs.length + '.json', end = d.notes.reduce((e, n) => Math.max(e, n.t + (n.len || 0)), 0); await folder.writeFile(f, await depuis.obB64(new TextEncoder().encode(JSON.stringify(d.notes))));
    diffs.push({v: d.v.trim(), f, gm: m.gm, st: Math.round(depuis.GMX.prep(m.gm, d.notes, {native: true}).stars * 100) / 100, sy: m.site, n: d.notes.length, len: Math.round(end)}); }
  diffs.sort((a, b) => a.st - b.st);
  const e = {id, rhy: m.ref, src: m.src, name, artist: m.artist, title: m.title, source: '', tags: m.tags, creator: m.creator, audio: id + '-audio.' + m.ext, bg, bpm: m.bpm, preview: m.preview, diffs, d: Date.now()};
  const L = depuis.obOsuSets(), old = L.findIndex(x => x.id === id); if (old >= 0) L[old] = e; else L.push(e);
  depuis.obOsuCache.delete(id); obClearFilters(); saveGames(); etat.rhTab = 'songs'; depuis.rhList();
  $('rhImpMsg').textContent = '« ' + name + ' » importée.'; toast($('rhImpMsg').textContent);
  return id;
}
async function obRhyImport(buf, b = {}) {
  const m = sspmParse(buf); if (!m.notes.length) throw new Error('la map n\'a aucune note'); if (!m.audio) throw new Error('la musique manque dans la map');
  const name = b.title || m.name, [artist, title] = name.includes(' - ') ? [name.split(' - ')[0], name.split(' - ').slice(1).join(' - ')] : ['', name];
  return ranger({id: 'r' + (b.id || depuis.obHash(m.id + '|' + m.name)), ref: b.id || 1, src: 'rhy', gm: 'neotha', site: 'Rhythia', audio: m.audio, ext: m.ext, cover: m.cover, artist, title, creator: b.creator || m.mappers.join(', '), tags: b.tags || '', bpm: 0, preview: m.notes.at(-1).t * .4, diffs: [{v: b.st ? 'Rhythia ' + b.st.toFixed(2) + ' ★' : 'Rhythia', notes: m.notes}]});
}
const obOsuGet = () => { const t = $('obOsuUrl').value; $('obOsuGet').blur(); $('obOsuGet').disabled = true;
  obOsuLink(t).then(() => { $('obOsuUrl').value = ''; }, e => { $('rhImpMsg').textContent = 'Import impossible : ' + e.message; }).finally(() => { $('obOsuGet').disabled = false; }); };
$('obOsuGet').onclick = obOsuGet;
$('obOsuUrl').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') obOsuGet(); });
view.addEventListener('dragover', e => { if ([...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) e.preventDefault(); });
view.addEventListener('drop', e => { const all = [...(e.dataTransfer?.files || [])], fs = all.filter(f => /\.(osz|sspm)$/i.test(f.name)), sk = all.find(f => /\.osk$/i.test(f.name)); if (!fs.length && !sk) return; e.preventDefault();
  if (sk) obOskTry(sk); if (fs.length) { etat.rhTab = 'mine'; depuis.rhList(); fs.reduce((p, f) => p.then(() => obOszTry(f)), Promise.resolve()); } });
const obOskTry = f => depuis.obOskImport(f).catch(err => { $('obOskMsg').textContent = 'Skin impossible à lire : ' + err.message; });
$('obOskBtn').onclick = () => $('obOsk').click();
$('obOsk').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) obOskTry(f); };
$('obOskDel').onclick = async () => { $('obOskDel').blur(); try { for (const n of await folder.listFiles()) if (n.startsWith('osk-')) await folder.removeFile(n); } catch (e) { obErr('1166')(e); } delete games.orbeSkin; saveGames();
  if ($('obSkin').value === 'osk') { $('obSkin').value = 'L'; $('obSkin').dispatchEvent(new Event('change')); } if ($('obHs').value === '4') { $('obHs').value = '0'; $('obHs').dispatchEvent(new Event('change')); }
  await depuis.obOskLoad(); $('obOskMsg').textContent = 'Skin retiré.'; };

  return {obOsuLink, webList, webGet};
}
