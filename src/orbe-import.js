// Importer une map osu! (.osz), la garder dans les fichiers du plugin, la relire et la lister. Sorti de legacy.js.
import { obUnzip, obOsuParse, obInflate, obOsuStyle } from './osu-lecture.js';
import { obStarsX, OB } from './carte.js';
import { OSU_DE, osuVers } from './catalogues.js';

export function makeImport(depuis) {
  const {folder, $, obErr, obOsuSets, obOsuCache, obClearFilters, saveGames, etat, toast, rhSelect, cnv, H, rhAudio, games, el, rhStarTxt, clock} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obSbImport, GMX, rhList, obSbLoad

const obB64 = u => new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] || ''); fr.onerror = () => ko(fr.error); fr.readAsDataURL(new Blob([u])); });
const obHash = s => [...s].reduce((h, c) => (Math.imul(h, 33) + c.charCodeAt(0)) >>> 0, 5381).toString(36);
async function obFileBytes(n) { const b = await folder.readFile(n); if (b == null) throw new Error('les fichiers de cette map ne sont pas sur ce PC'); const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; }
async function obOszImport(f, cat = '') {  // cat : le mode dont le catalogue a donné la map (Rails, Glide…) ; vide pour Orbe, Rain et Thunder, qui jouent les maps osu! telles quelles
  const msg = t => { $('rhImpMsg').textContent = t; };
  msg('Lecture de « ' + f.name + ' »…');
  const z = obUnzip(await f.arrayBuffer()), get = n => [...z.keys()].find(k => k.toLowerCase() === String(n).toLowerCase()), maps = [];
  for (const n of z.keys()) if (/\.osu$/i.test(n)) { try { const m = obOsuParse(new TextDecoder().decode(await obInflate(z.get(n)))); if (m && (cat ? m.mode === OSU_DE[cat] : m.mode !== 2)) maps.push(m); } catch (e) { obErr('1985')(e); } }
  if (!maps.length) throw new Error('aucune difficulté osu! jouable dans ce fichier (standard, taiko ou mania)');
  const m0 = maps[0], id = 'o' + (m0.set || obHash(m0.artist + '|' + m0.title + '|' + m0.creator)) + cat, an = get(m0.audio);
  if (!an) throw new Error('la musique de la map manque dans le fichier');
  const audio = await obInflate(z.get(an)); if (audio.length > 15e6) throw new Error('la musique fait plus de 15 Mo');
  const ext = (/\.(mp3|ogg|wav|m4a|flac)$/i.exec(an)?.[1] || 'mp3').toLowerCase();
  await obOsuDrop(id, true);
  msg('Copie de la musique…'); await folder.writeFile(id + '-audio.' + ext, await obB64(audio));
  const bgs = new Map();  // le fond, réduit, une fois par image : nom dans la map -> fichier écrit (ou null)
  const saveBg = async (name, file) => { const bn = name && get(name); if (!bn) return null; if (bgs.has(bn)) return bgs.get(bn); let out = null;
    try { const im = await createImageBitmap(new Blob([await obInflate(z.get(bn))])), c = document.createElement('canvas'), k = Math.max(1280 / im.width, 720 / im.height); c.width = 1280; c.height = 720;
      c.getContext('2d').drawImage(im, (1280 - im.width * k) / 2, (720 - im.height * k) / 2, im.width * k, im.height * k);
      await folder.writeFile(file, c.toDataURL('image/jpeg', .85).split(',')[1]); out = file; } catch (e) { obErr('1997')(e); }
    bgs.set(bn, out); return out; };
  const bg = !!await saveBg(m0.bg, id + '-bg.jpg');
  msg('Copie du storyboard et de la vidéo…'); const sbv = await depuis.obSbImport(z, get, id, m0);
  const hs = {}; for (const k of z.keys()) { const b = /^(normal|soft|drum)-(hitnormal|hitwhistle|hitfinish|hitclap)(\d*)\.(wav|ogg|mp3)$/i.exec(k); if (!b) continue;  // les sons de la map, à la racine du .osz
    const by = await obInflate(z.get(k)), nm = (b[1] + '-' + b[2] + (b[3] === '1' ? '' : b[3])).toLowerCase(); if (by.length <= 100) { hs[nm] = ''; continue; }  // un son vide : la map veut le silence
    const file = id + '-hs-' + nm + '.' + b[4].toLowerCase(); await folder.writeFile(file, await obB64(by)); hs[nm] = file; }
  const diffs = [];
  for (const m of maps) {
    const k = diffs.length, gm = m.mode === 3 ? 'touches' : m.mode === 1 ? 'tambour' : '', to = cat || gm, st = gm ? depuis.GMX.prep(gm, m.notes, {cs: m.cs, od: m.od, bpm: m.bpm, native: true}).stars : obStarsX(m.notes, m.od, 1, {cs: m.cs, ar: m.ar}).stars;
    await folder.writeFile(id + '-' + k + '.osu', await obB64(new TextEncoder().encode(m.src)));
    const dbg = await saveBg(m.bg, id + '-bg' + k + '.jpg');
    diffs.push({v: m.version, f: id + '-' + k + '.osu', ...(dbg && dbg !== id + '-bg.jpg' ? {bg: dbg} : {}), ...(to ? {gm: to, ...(to === 'touches' ? {k: Math.round(m.cs)} : {})} : {}), st: Math.round(st * 100) / 100, sy: gm ? 'Mixte' : obOsuStyle(m), cs: m.cs, ar: m.ar, od: m.od, hp: m.hp, n: m.notes.length, len: Math.round(m.notes.at(-1).t + (m.notes.at(-1).len || 0))});
  }
  diffs.sort((a, b) => a.st - b.st);
  const L = obOsuSets(), was = L.find(x => x.id === id), e = {id, name: (m0.artist ? m0.artist + ' - ' : '') + m0.title, artist: m0.artist, title: m0.title, source: m0.source, tags: m0.tags, creator: m0.creator, set: m0.set, ...(cat ? {cat} : {}), ...(was?.status ? {status: was.status, rk: was.rk, sm: was.sm} : {}), audio: id + '-audio.' + ext, bg, ...(sbv.sb ? {sb: 1} : {}), ...(sbv.vid ? {vid: sbv.vid} : {}), bpm: m0.bpm, preview: m0.preview, diffs, d: Date.now()};
  if (Object.keys(hs).length) e.hs = hs;
  const old = L.findIndex(x => x.id === id); if (old >= 0) L[old] = e; else L.push(e);
  obOsuCache.delete(id); obClearFilters(); saveGames(); etat.rhTab = 'songs'; depuis.rhList();  // la map importée se voit toujours dans la liste
  msg('« ' + e.name + ' » : ' + diffs.length + ' difficulté' + (diffs.length > 1 ? 's' : '') + ' importée' + (diffs.length > 1 ? 's' : '') + '.');
  toast($('rhImpMsg').textContent);
  await rhSelect(id, 'O' + Math.max(0, diffs.findLastIndex(d => d.st < 6)));
}
async function obOsuDrop(id, keepEntry) {  // les fichiers d'une map (et sa ligne dans la liste, sauf keepEntry)
  const L = obOsuSets(), s = L.find(x => x.id === id); obOsuCache.delete(id);
  try { for (const n of await folder.listFiles()) if (n.startsWith(id + '-')) await folder.removeFile(n); } catch (e) { obErr('2022')(e); }
  if (s && !keepEntry) { L.splice(L.indexOf(s), 1); saveGames(); }
}
async function obBgLoad(file) {  // une image de fond, à la taille du terrain
  try { const im = await createImageBitmap(new Blob([await obFileBytes(file)])), c = cnv(etat.W, H, () => {}), k = Math.max(etat.W / im.width, H / im.height), b = c.getContext('2d');
    b.imageSmoothingEnabled = true; b.drawImage(im, (etat.W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); c.full = im; return c; } catch { return null; }  // full : l'image entière, pour le fond net
}
async function obOsuLoad(id, diff) {  // -> {c, info, notes} pour rhPrepare
  const s = obOsuSets().find(x => x.id === id), d = s && (s.diffs[+String(diff).slice(1)] || s.diffs[0]); if (!d) return null;
  let C = obOsuCache.get(id);
  if (!C) {
    rhAudio(); toast('Chargement de la map…'); C = {buffer: await etat.rhCtx.decodeAudioData(await obFileBytes(s.audio)), bg: null};
    if (s.bg) C.bg = await obBgLoad(id + '-bg.jpg');
    await depuis.obSbLoad(s, C);
    C.hs = {}; for (const [k, f] of Object.entries(s.hs || {})) C.hs[k] = f ? await obFileBytes(f).then(b => etat.rhCtx.decodeAudioData(b)).catch(() => null) : null;
    obOsuCache.set(id, C);
  }
  // une map d'un autre jeu (Rhythia, Muse Dash, A Dance of Fire and Ice, Beat Saber) : ses notes telles quelles
  if (/\.json$/.test(d.f)) { const notes = JSON.parse(new TextDecoder().decode(await obFileBytes(d.f))), end = notes.at(-1)?.t || 1;
    return {notes, c: {events: [], lead: [], len: Math.min(C.buffer.duration, end + 1.5), step: s.bpm ? 15 / s.bpm : .5, beat0: 0, buffer: C.buffer},
      info: {hs: C.hs, name: s.name + ' [' + d.v + ']', ver: d.v, bpm: s.bpm || 0, gm: d.gm, key: 'osu' + id + '|' + d.v, preview: s.preview, bg: C.bg, osu: {mode: 0, cs: 4, ar: 9, od: 8, hp: 5, sl: 1, sy: d.sy || 'Rhythia', cols: [], border: null, track: null}}}; }
  const m = obOsuParse(new TextDecoder().decode(await obFileBytes(d.f))), r = Math.round(27.2 - 2.24 * m.cs), end = Math.max(...m.notes.map(n => n.t + (n.len || 0)));
  if (s.cat) m.notes = osuVers(s.cat, m);
  const nc = m.cols.length || OB.COLS.length; for (const n of m.notes) { n.r = r; n.col = (n.col % nc + nc) % nc; }  // les couleurs de la map si elle en a
  return {notes: m.notes, c: {events: [], lead: [], len: Math.min(C.buffer.duration, end + 1), step: m.step, beat0: m.beat0, buffer: C.buffer},
    info: {hs: C.hs, name: s.name + ' [' + d.v + ']', ver: d.v, bpm: m.bpm, ...(s.cat ? {gm: s.cat, st: d.st} : {}), key: 'osu' + id + '|' + d.v, preview: s.preview, bg: d.bg ? (C[d.bg] ??= await obBgLoad(d.bg)) || C.bg : C.bg, sb: C.sb, video: C.video, osu: {mode: s.cat ? 0 : m.mode, cs: m.cs, ar: m.ar, od: m.od, hp: m.hp, sl: m.sl, sy: d.sy || obOsuStyle(m), cols: m.cols, border: m.border, track: m.track}}};
}
function obOsuCards() {  // les maps osu! dans MES MUSIQUES : une carte par map, un bouton par difficulté (avec ses étoiles)
  const res = games.rhythm || {};
  return obOsuSets().map(s => {
    const c = el('div', 'sysCard rhSong' + (etat.rh?.song === s.id ? ' on' : '')), x = el('button', 'rhDel', '×'), row = el('div', 'row');
    x.title = 'Retirer cette map osu! (ses fichiers sont effacés)';
    x.onclick = async () => { await obOsuDrop(s.id); depuis.rhList(); };
    s.diffs.forEach((d, k) => {
      const r = res['osu' + s.id + '|' + d.v], b = el('button', 'btn obDiff' + (etat.rh?.song === s.id && etat.rh.diff === 'O' + k ? ' main' : ''), d.v + ' ' + rhStarTxt(d.st) + (r ? ' · ' + r.grade : ''));
      b.style.cssText = 'width:auto;margin:2px'; b.onclick = () => { b.blur(); rhSelect(s.id, 'O' + k).catch(e => { $('rhImpMsg').textContent = 'Impossible : ' + e.message; }); };
      row.append(b);
    });
    c.append(x, el('b', '', s.name), el('span', 'hint', 'osu! · ' + (s.creator ? 'map de ' + s.creator + ' · ' : '') + s.bpm + ' BPM · ' + clock(Math.max(...s.diffs.map(d => d.len || 0)))), row);
    return c;
  });
}

  return {obB64, obHash, obFileBytes, obOszImport, obOsuDrop, obOsuLoad, obOsuCards};
}
