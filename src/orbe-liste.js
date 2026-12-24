// La liste des maps : couleurs des étoiles, recherche, filtres, ordre, aperçu de la musique et écran de départ. Sorti de legacy.js.
import { ETOILES } from './engine/etoiles.js';
import { RH_DIFFS, RH_SONGS } from './engine/songs.js';
import { obClamp, obEnergy, obToB, OB } from './carte.js';

export function makeListe(depuis) {
  const {games, gstore, rhStarCache, etat, RHG, rhImports, obImpHere, obOsuSets, $, rhList, ctx, rhAudio, view, px, pxFont, clock, rhStarTxt, obDfName, obRing, obDisc, obKey} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obMe, obUi, obGo, obNum

// la couleur d'une difficulté selon ses étoiles, comme dans osu! : bleu, vert, jaune, orange, rouge, violet, puis presque noir
const OB_STARC = [[0, '#4290fb'], [2, '#4fc0ff'], [2.5, '#4fffd5'], [3.3, '#7cff4f'], [4.2, '#f6f05c'], [4.9, '#ff8068'], [5.8, '#ff4e6f'], [6.7, '#c645b8'], [7.7, '#6563de'], [9, '#2a28a8']];
const obStarCol = v => OB_STARC.reduce((c, [s, k]) => v >= s ? k : c, OB_STARC[0][1]);
// la meilleure note d'une chanson, toutes difficultés confondues
const OB_GRADES = ['SS', 'S', 'A', 'B', 'C', 'D'];
const obBestGrade = key => { const res = games.rhythm || {}; let b = null; for (const d of Object.keys(RH_DIFFS)) { const g0 = res[key + d]?.grade; if (g0 && (!b || OB_GRADES.indexOf(g0) < OB_GRADES.indexOf(b))) b = g0; } return b; };
const obLen = i => RH_SONGS[i].len;
const obNorm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// la liste, comme dans osu! : une carte par difficulté (les chansons du jeu, tes musiques et les maps osu! ensemble), rangées par étoiles : 1 ★ à 10 ★, puis 10+ (11 ★ et plus)
const OB_CATS = ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★', '6 ★', '7 ★', '8 ★', '9 ★', '10 ★', '10+ ★'];
const obCat = v => v == null ? 11 : v >= 11 ? 10 : obClamp(Math.floor(v) - 1, 0, 9);
console.assert(obCat(.5) === 0 && obCat(1.99) === 0 && obCat(2) === 1 && obCat(10.5) === 9 && obCat(11) === 10 && obCat(null) === 11, 'obCat');
const obImpStars = () => gstore('orbeImpStars', {});  // les étoiles de tes musiques, connues dès que le niveau a été préparé une fois
// les étoiles d'une de tes musiques avant sa première analyse : la moyenne des chansons du jeu de même difficulté et de tempo voisin
function obEst(d, bpm) {
  const S = RH_SONGS.map((s, i) => [s.bpm, rhStarCache.get(i + ':' + d)]).filter(x => x[1] != null), near = bpm ? S.filter(x => Math.abs(x[0] - bpm) <= 10) : [], P = near.length >= 5 ? near : S;
  return P.length ? Math.round(P.reduce((a, x) => a + x[1], 0) / P.length * 100) / 100 : null;
}
const obPlayed = k => gstore('rhythmPlayed', {})[k] || 0;
function obItems() {
  const etoile = o => o.src === 'jeu' ? ETOILES[etat.obGM]?.[RH_SONGS[o.song].id]?.[Object.keys(RH_DIFFS).indexOf(o.diff)] : null;  // calculées d'avance pour les morceaux d'Orbe
  const L = [], gs = gstore('orbeGmSt4', {});
  if (etat.obGM !== 'orbe') return obItems0(L).filter(o => o.src === 'osu' ? o.gm === etat.obGM : !o.gm || o.gm === 'orbe' || o.gm === etat.obGM)  /* une map osu! se joue seulement dans son mode (chacun a son catalogue) ; les morceaux d'Orbe se convertissent */.map(o => ({...o, res: o.res + '#' + etat.obGM, played: obPlayed(o.res + '#' + etat.obGM)}))  /* la note et la dernière partie : celles de ce mode */.map(o => o.gm === etat.obGM ? o : {...o, st: gs[o.k + '#' + etat.obGM] ?? etoile(o) ?? o.st, est: gs[o.k + '#' + etat.obGM] == null && etoile(o) == null, conv: 1});  // une map standard dans un autre mode : convertie (ses étoiles, une fois jouée ou choisie)
  return obItems0(L).filter(o => !o.gm || o.gm === 'orbe');
}
function obItems0(L) {
  RH_SONGS.forEach((s, i) => { const sty = RHG.tag(obLen(i)); for (const [d, v] of Object.entries(RH_DIFFS)) L.push({k: i + ':' + d, song: i, diff: d, name: s.name, v, st: rhStarCache.get(i + ':' + d), res: 'rh' + s.id + d, sty, bpm: s.bpm, len: obLen(i), src: 'jeu', sub: s.style, artist: s.artist, creator: 'Orbe', source: s.site + ' · ' + s.lic, added: 0, status: 'jeu', played: obPlayed('rh' + s.id + d)}); });
  for (const imp of rhImports().filter(obImpHere)) for (const [d, v] of [...Object.entries(RH_DIFFS), ...(imp.stars ? [['S' + imp.stars, 'Niveau ' + imp.stars + ' ★']] : [])])  // 1.6 : toutes les difficultés pour chaque musique (l'ancien niveau choisi à l'import reste, avec ses scores)
    L.push({k: imp.id + ':' + d, song: imp.id, diff: d, name: imp.name, v, st: obImpStars()[imp.id + ':' + d] ?? (d[0] === 'S' ? imp.stars : obEst(d, imp.bpm)), est: obImpStars()[imp.id + ':' + d] == null && d[0] !== 'S', res: 'rhx' + imp.id + d, sty: imp.len ? RHG.tag(imp.len) : 'Mixte', bpm: imp.bpm || 0, len: imp.len || 0, src: 'mine', artist: imp.author || '', creator: depuis.obMe(), source: imp.url ? 'YouTube' : 'NeoMusic', added: imp.d || 0, status: 'mine', played: obPlayed('rhx' + imp.id + d), sub: imp.url ? 'ta musique · YouTube' : 'ta musique', imp});
  for (const s of obOsuSets()) s.diffs.forEach((d, k) => L.push({gm: d.gm || 'orbe', keys: d.k, bgf: d.bg || (s.bg ? s.id + '-bg.jpg' : ''), k: s.id + ':O' + k, song: s.id, diff: 'O' + k, name: s.name, v: d.v, st: d.st, cs: d.cs, ar: d.ar, od: d.od, hp: d.hp, n: d.n, res: 'osu' + s.id + '|' + d.v, sty: d.sy || 'Mixte', bpm: s.bpm, len: d.len || 0, src: 'osu', artist: s.artist ?? s.name.split(' - ')[0], title: s.title, creator: s.creator || '', source: s.source || '', tags: s.tags || '', added: s.d || 0, rk: s.rk || 0, sm: s.sm || 0, status: s.status || 'local', played: obPlayed('osu' + s.id + '|' + d.v), sub: (s.rhy ? s.diffs[0]?.sy || 'Rhythia' : 'osu!') + (s.creator ? ' · map de ' + s.creator : '')}));
  return L;
}
// la liste à afficher : la recherche et les filtres (d'où vient la map, style, étoiles, tempo, durée), l'ordre choisi dans chaque catégorie d'étoiles,
// et les titres des catégories entre les cartes (rows : {cat, n} pour un titre, sinon une carte)
function obOrder() {
  const q = obNorm($('obSearch').value.trim()), sc = $('obFSrc').value, st = $('obFStyle').value, sr = $('obFStars').value, bp = $('obFBpm').value, ln = $('obFLen').value, so = $('obSort').value;
  const rg = v => v ? v.split('-').map(Number) : null, [B0, B1] = rg(bp) || [], [L0, L1] = rg(ln) || [];
  let L = obItems();
  if (q) L = L.filter(o => obNorm(o.name + ' ' + o.v).includes(q));
  if (sc) L = L.filter(o => sc === 'imp' ? o.src !== 'jeu' : o.src === sc);
  if (st) L = L.filter(o => o.sty === st);
  if (sr) L = L.filter(o => obCat(o.st) === +sr);
  if (bp) L = L.filter(o => o.bpm >= B0 && o.bpm < B1);
  if (ln) L = L.filter(o => o.len >= L0 * 60 && o.len < L1 * 60);
  const res = games.rhythm || {}, gr = o => { const g0 = res[o.res]?.grade; return g0 ? OB_GRADES.indexOf(g0) : 9; }, nm = (a, b) => a.name.localeCompare(b.name) || (a.st ?? 99) - (b.st ?? 99);
  const by = {name: nm, bpm: (a, b) => a.bpm - b.bpm || nm(a, b), len: (a, b) => a.len - b.len || nm(a, b), grade: (a, b) => gr(a) - gr(b) || nm(a, b)}[so] || ((a, b) => (a.st ?? 99) - (b.st ?? 99) || nm(a, b));
  L.sort((a, b) => obCat(a.st) - obCat(b.st) || by(a, b));
  const rows = []; let c = -1;
  for (const o of L) { if (obCat(o.st) !== c) { c = obCat(o.st); rows.push({cat: c, n: 0}); } rows.at(-1).n++; rows.push(o); }
  return {L, rows};
}
{ let tm = 0; $('obSearch').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => rhList(), 200); }); }
for (const id of ['obFSrc', 'obFStyle', 'obFStars', 'obFBpm', 'obFLen', 'obSort']) $(id).addEventListener('change', () => rhList());
$('obRand').onclick = () => { $('obRand').blur(); const {L} = obOrder(); if (!L.length) return; depuis.obUi('rand'); depuis.obGo(L[Math.random() * L.length | 0]); };
$('obOptBtn').onclick = () => { $('obOpts').hidden = !$('obOpts').hidden; $('obOptBtn').classList.toggle('main', !$('obOpts').hidden); $('obOptBtn').blur(); };
$('obHelpBtn').onclick = () => { $('obHelp').hidden = !$('obHelp').hidden; $('obHelpBtn').classList.toggle('main', !$('obHelp').hidden); $('obHelpBtn').blur(); };
$('obPrev').addEventListener('change', () => { if (+$('obPrev').value) obPreview(); else if (etat.rh?.mode === 'ready') { try { etat.rh.src?.stop(); } catch {} etat.rh.pv = null; } });
ctx.onClose?.(() => { if (etat.rh?.mode === 'ready' && etat.rh.pv) etat.rhCtx?.suspend(); });
// l'aperçu, comme dans osu! : le refrain de la chanson choisie tourne en boucle pendant l'écran de départ (il monte doucement)
function obPreview(de) {  // de : l'instant voulu, en secondes ; sinon le meilleur moment du morceau
  if (!etat.rh || etat.rh.mode !== 'ready' || !etat.rh.c?.buffer || (de == null && !+$('obPrev').value)) return;
  rhAudio(); const en = obEnergy(etat.rh.c, etat.rh.notes); let st = null; for (let t = 4; t < etat.rh.c.len - 10; t += .5) if (en.kiai(t)) { st = t; break; }
  if (etat.rh.info?.preview > 0) st = etat.rh.info.preview;
  st = Math.max(0, Math.min(de ?? st ?? etat.rh.c.len * .35, etat.rh.c.len - 12)); const L = Math.max(4, Math.min(30, etat.rh.c.len - st - .5)), at = etat.rhCtx.currentTime + .05;
  try { etat.rh.src?.stop(); } catch {}
  const src = etat.rhCtx.createBufferSource(), gn = etat.rhCtx.createGain(); src.buffer = etat.rh.c.buffer; src.loop = true; src.loopStart = st; src.loopEnd = st + L;
  gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(.8, at + 1); src.connect(gn).connect(etat.rhOut); src.start(at, st);
  etat.rh.src = src; etat.rh.pv = {at, off: st, L}; if (view.classList.contains('on')) etat.rhCtx.resume();
}
// l'écran de départ, comme le choix d'une chanson dans osu! : le titre et le détail en haut, l'orbe qui bat au rythme de l'aperçu,
// les réglages du niveau (CS, AR, OD, HP) en barres à gauche, ton record à droite
function obReadyDraw() {
  const o = etat.rh.ob, T = performance.now() / 1000, sc = obStarCol(etat.rh.stars);
  let ph = (T * (etat.rh.info.bpm || 120) / 60) % 1;
  if (etat.rh.pv && etat.rhCtx) { const t = etat.rh.pv.off + (((etat.rhCtx.currentTime - etat.rh.pv.at) % etat.rh.pv.L) + etat.rh.pv.L) % etat.rh.pv.L; ph = ((obToB(etat.rh.c, t) % 1) + 1) % 1; }
  const pulse = (1 - ph) ** 3;
  etat.g.fillStyle = 'rgba(7,3,20,.88)'; etat.g.fillRect(0, 0, etat.W, 46); px(etat.g, sc, 0, 46, etat.W, 1);
  const title = etat.rh.info.name.length > 24 ? etat.rh.info.name.slice(0, 23) + '…' : etat.rh.info.name;
  pxFont(etat.g, title, 8, 16, '#ffffff', title.length > 18 ? 8 : 10);
  pxFont(etat.g, (o?.st.name || '') + ' · ' + (etat.rh.theme?.name || '') + ' · ' + Math.round(etat.rh.info.bpm) + ' BPM · ' + clock(etat.rh.c.len), 8, 29, '#a8a0c8', 6);
  const k = {circle: 0, slide: 0, spin: 0}; for (const n of etat.rh.notes) k[n.kind] = (k[n.kind] || 0) + 1;
  pxFont(etat.g, k.circle + ' cercles · ' + k.slide + ' glissières · ' + k.spin + ' toupies', 8, 40, '#e8e0ff', 6);
  px(etat.g, '#05010b', etat.W - 57, 5, 50, 15); px(etat.g, sc, etat.W - 56, 6, 48, 13); pxFont(etat.g, rhStarTxt(etat.rh.stars), etat.W - 32, 16, etat.rh.stars >= 6.5 ? '#ffffff' : '#0a0814', 8, 'center');
  pxFont(etat.g, obDfName(), etat.W - 32, 30, '#ffffff', 6, 'center');
  if (etat.rh.mods || etat.rh.var) pxFont(etat.g, (etat.rh.mods || '') + (etat.rh.mods && etat.rh.var ? ' · ' : '') + (etat.rh.var ? 'variante ' + (etat.rh.var + 1) : ''), etat.W - 8, 41, '#ffd84a', 5, 'right');
  // l'orbe du milieu : il bat sur les temps, avec des ondes qui s'élargissent
  const cx = etat.W / 2, cy = 108, R = 26 + Math.round(pulse * 4), col = OB.COLS[0];
  for (let q = 0; q < 3; q++) { const f = (ph + q / 3) % 1; etat.g.globalAlpha = (1 - f) * .6; const rr = Math.round(30 + f * 46); etat.g.drawImage(obRing(q ? '#c8c0f0' : col, rr), cx - rr - 1, cy - rr - 1); } etat.g.globalAlpha = 1;
  const d = obDisc(col, R); etat.g.drawImage(d, cx - R - 1, cy - R - 1);
  pxFont(etat.g, 'ORBE', cx, cy + 5, '#ffffff', 10, 'center');
  pxFont(etat.g, 'ESPACE OU CLIC : JOUER', cx, 156, (T * 2 | 0) % 2 ? '#ffd84a' : '#fff4a0', 8, 'center');
  // CS, AR, OD, HP
  etat.g.fillStyle = 'rgba(7,3,20,.88)'; etat.g.fillRect(6, 172, 146, 62); px(etat.g, '#2a2050', 6, 172, 146, 1);
  if (o) [['CS', o.cs], ['AR', o.ar], ['OD', o.od], ['HP', o.hp]].forEach(([l, v], i) => { const y = 184 + i * 13;
    pxFont(etat.g, l, 12, y, '#a8a0c8', 6); px(etat.g, '#1a1430', 32, y - 6, 90, 5); px(etat.g, i === 1 ? '#ffd84a' : i === 2 ? '#7ee07a' : i === 3 ? '#ff4fa8' : '#3fe0ff', 32, y - 6, Math.round(90 * obClamp(v / 10, 0, 1)), 5); pxFont(etat.g, v.toFixed(1), 146, y, '#ffffff', 6, 'right'); });
  // ton record sur ce niveau (cette variante)
  etat.g.fillStyle = 'rgba(7,3,20,.88)'; etat.g.fillRect(168, 172, 146, 62); px(etat.g, '#2a2050', 168, 172, 146, 1);
  pxFont(etat.g, 'TON RECORD', 174, 183, '#a8a0c8', 6);
  const b = ((games.orbeTop || {})[obKey()] || [])[0];
  if (!b) pxFont(etat.g, 'Pas encore joué', 174, 202, '#5a4a8a', 6);
  else { pxFont(etat.g, b.g, 196, 222, {SS: '#ffffff', S: '#ffd84a', A: '#7ee07a', B: '#3fe0ff', C: '#b46aee', D: '#ff4a5a'}[b.g] || '#ffffff', 24, 'center');
    pxFont(etat.g, depuis.obNum(b.s), 222, 200, '#ffffff', 8); pxFont(etat.g, b.a.toFixed(2) + ' % · ' + b.c + 'x', 222, 212, '#e8e0ff', 6); if (b.pp) pxFont(etat.g, Math.round(b.pp) + ' pp', 222, 224, '#ffd84a', 6); }
}

  return {obStarCol, OB_GRADES, obLen, OB_CATS, obImpStars, obItems, obOrder, obPreview, obReadyDraw};
}
