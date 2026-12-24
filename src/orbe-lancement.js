// Préparer une map et lancer la partie : chargement, consignes du tutoriel, compte à rebours, pause. Sorti de legacy.js.
import { RH_SONGS, RH_DIFFS } from './engine/songs.js';
import { rhBeatMap, rhChartImport } from './engine/analyse.js';
import { obToB, obStars } from './carte.js';
import { tutoMake } from './tuto.js';
import { niveauDe } from './orbe-niveaux.js';
import { makeNatif } from './orbe-natif.js';

// laisser une image se dessiner (pas un setTimeout : fenêtre cachée, il attendrait une seconde)
const souffle = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
export function makeLancement(depuis) {
  const {cv, etat, rhNow, obRpRestore, obWide, rhRenderSong, obExercise, obOsuLoad, rhImports, rhLoadImport, rhLoadSong, obModsLoad, obStatsM, gstore, rhHook, rhStars, $, saveGames, rhList, gameLoop, rhDrawAll, obPreview, obStretch, ctx, neo, obErrFlush, games, rhAudio, obHs, obBgHi, obErr, obFileBytes, obWin, obPlay, obLoopBuf, rhCheckEnd} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obVidStop, OB_EX, obOsuSets, RHG, GMX, obRate, RHG0, obImpStars, obModTxt, obBg, OB_THEMES, OSK_UI, obOskSfx, obModMult, obMasV, obOskCol, obDfName

// avant la partie : une barre de chargement (la musique est lue, décodée et analysée en entier d'avance, rien ne se charge pendant
// la partie), puis, une fois en plein écran, un compte à rebours : le passage en plein écran (qui fige l'écran un instant) ne tombe jamais sur des notes
const rhOver = () => {
  const box = cv.parentElement; let o = box.querySelector(':scope > .rhOver'); if (o) return o;
  o = document.createElement('div'); o.className = 'rhOver';
  o.innerHTML = '<div class="rhBar" hidden><span>Chargement du niveau…</span><i><b></b></i></div><div class="rhCount" aria-live="assertive"></div>';
  const st = document.createElement('style'); st.textContent = '.rhOver{position:absolute;inset:0;pointer-events:none;z-index:5}'
    + '.rhBar{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);width:min(60%,420px);text-align:center;font-family:inherit;font-size:13px;line-height:1.6;color:#fff;text-shadow:0 1px 3px #000}'
    + '.rhBar i{display:block;height:8px;margin-top:6px;border-radius:4px;background:rgba(0,0,0,.55);box-shadow:0 0 0 1px rgba(255,255,255,.35);overflow:hidden}'
    + '.rhBar b{display:block;height:100%;width:0;background:var(--accent,#3fe0ff);transition:width .25s}'
    + '.rhCount{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:inherit;font-weight:800;font-size:min(22vw,22vh);line-height:1;color:#fff;text-shadow:0 0 24px var(--accent,#3fe0ff),0 4px 0 rgba(0,0,0,.6)}';
  o.append(st); if (getComputedStyle(box).position === 'static') box.style.position = 'relative'; box.append(o); return o;
};
const rhBar = p => { const b = rhOver().querySelector('.rhBar'); b.hidden = p == null; if (p != null) b.querySelector('b').style.width = Math.round(p * 100) + '%'; };
function rhCount() {  // 3, 2, 1 jusqu'au départ de la musique (l'horloge audio : une pause arrête le compte)
  const c = rhOver().querySelector('.rhCount'), tick = () => {
    const left = etat.rh && etat.rhCtx && (etat.rh.mode === 'play' || etat.rh.mode === 'pause') ? (etat.rh.tStart ?? etat.rh.t0) - etat.rhCtx.currentTime : 0, n = left > 0 && left <= 3 ? String(Math.ceil(left)) : '';
    if (c.textContent !== n) c.textContent = n;
    if (left > 0) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);  // après le passage en mode « play »
}
etat.rhTok = 0;
// les consignes du tutoriel : un bandeau au-dessus du jeu, la consigne du moment ; la minuterie s'arrête dès que le tutoriel n'est plus là
etat.obTutoT = 0;
function obTutoShow() {
  let box = document.getElementById('obTuto'); if (!box) { box = document.createElement('div'); box.id = 'obTuto'; box.hidden = true; }
  if (box.parentElement !== cv.parentElement) cv.parentElement.append(box);
  clearInterval(etat.obTutoT); const caps = etat.rh.tuto;  // la partie (rh) est recréée au départ : on suit ses consignes, pas l'objet
  etat.obTutoT = setInterval(() => { const R = etat.rh;
    if (!R || R.tuto !== caps) { box.hidden = true; return clearInterval(etat.obTutoT); }
    const now = R.mode === 'play' || R.mode === 'pause' ? rhNow() : null, c = now == null ? null : R.tuto.find(x => now >= x.a && now <= x.b);
    if (!c) { box.hidden = true; return; } if (box.textContent !== c.text) box.textContent = c.text; box.hidden = false;
  }, 100);
}
async function rhSelect(i, diff) { const me = etat.rhTok + 1; rhBar(.03); try { return await rhPrepare(i, diff); } finally { if (me === etat.rhTok) rhBar(null); } }
// le morceau vu par les menus et le jeu, et son analyse : le niveau en est tiré (niveaux.js), pour le mode choisi
const sonNotes = (a, buffer) => ({c: {events: [], lead: [], len: a.len, step: a.beat / 4, buffer, beat0: a.beat0, peaks: a.peaks, rms: a.rms, fps: a.fps, ...rhBeatMap(a)}, son: a});
async function rhPrepare(i, diff) {  // i : numéro d'un morceau du jeu, ou identifiant d'une musique importée
  let info, c, son = null, ready = null; const tok = ++etat.rhTok;
  obRpRestore(); depuis.obVidStop();
  obWide(true);  // toutes les maps en large (1.3.9) : le compteur de touches loin du terrain
  if (etat.rh) { try { etat.rh.src?.stop(); } catch {} etat.rh.mode = 'load'; if (etat.rh.info) etat.rh.info = {...etat.rh.info, bg: null}; }  // le chargement ne garde pas le fond de la map d'avant
  if (typeof i === 'number') {
    const song = RH_SONGS[i] || RH_SONGS[0]; i = RH_SONGS.indexOf(song); if (!RH_DIFFS[diff]) diff = 'normal';
    const {a, buffer} = await rhLoadSong(song); if (tok !== etat.rhTok) return;
    ({c, son} = sonNotes(a, buffer)); info = {name: song.name, bpm: a.bpm, key: 'rh' + song.id + diff};
  } else if (String(i).startsWith('ex:')) {  // un exercice : ex:genre:BPM:minutes:notes:AR
    const [, k, bpm, min, nn, ar] = i.split(':'), E = obExercise(k, +bpm, +min, {n: +nn});
    const buffer = await rhRenderSong(i, {events: E.events, lead: [], len: E.len, step: E.step}, tok); if (tok !== etat.rhTok) return;
    c = {events: [], lead: [], len: E.len, step: E.step, buffer, beat0: 0}; ready = E.notes;
    info = {name: (depuis.OB_EX[k] || k) + (k === 'stream' ? ' de ' + nn : '') + ' · ' + bpm + ' BPM', ver: 'Exercice', bpm: +bpm, key: 'obex' + k + bpm + 'm' + min + (k === 'stream' ? 'n' + nn : '') + (k === 'read' ? 'a' + ar : ''), osu: {cs: 4, ar: k === 'read' ? +ar : 9, od: 8, hp: 4, sl: .7, sy: 'Exercice'}};
  } else if (depuis.obOsuSets().some(x => x.id === i)) {
    const L = await obOsuLoad(i, diff); if (!L) return rhSelect(0, 'normal'); ({c, info, notes: ready} = L);
  } else {
    const imp = rhImports().find(x => x.id === i); if (!imp) return rhSelect(0, typeof diff === 'string' && diff[0] === 'O' ? 'normal' : diff);
    const {a, buffer} = await rhLoadImport(imp);
    ({c, son} = sonNotes(a, buffer)); info = {name: imp.name, bpm: a.bpm, key: 'rhx' + imp.id + diff};
  }
  if (tok !== etat.rhTok) return;  // un autre niveau a été choisi entre-temps
  const choix = () => etat.obGM + [...etat.obModSet].join(''), avant = choix();
  // un morceau : un vrai niveau de ce mode ; le tutoriel (et un PC où le fil de calcul manque) : la map d'avant, convertie
  const fait = son && !etat.obTuto ? await niveauDe(String(i), etat.obGM, son, diff, etat.obModSet, obErr('430')) : null; if (tok !== etat.rhTok) return; if (choix() !== avant) return rhSelect(i, diff);
  let notes = (ready || fait || depuis.RHG0.chart(rhChartImport(son, diff), c, diff, info)).map(n => ({...n, judged: false}));
  await souffle(); if (tok !== etat.rhTok) return;  // la préparation en trois morceaux : le menu dessine entre deux
  // Rythme ou Tambour : la map de ce mode telle quelle, sinon convertie ; les records, le classement et les étoiles de ce mode sont à part
  const gm = etat.obGM, nat = info.gm || (info.osu?.mode === 3 ? 'touches' : info.osu?.mode === 1 ? 'tambour' : 'orbe');
  if (gm === 'orbe' && nat !== 'orbe') { etat.obGM = nat; obModsLoad(); return rhPrepare(i, diff); }  // une map de Rythme ou de Tambour choisie depuis le mode Orbe : le jeu passe dans son mode
  const so = info.osu || obStatsM(diff, c.len), conv = gm === 'orbe' ? null : depuis.GMX.prep(gm, notes, {cs: so.cs ?? 4, od: so.od ?? 7, ...(info.osu ? {} : {keys: 4}), bpm: info.bpm, native: nat === gm || !!fait, fait: !!fait, tuto: etat.obTuto, rate: depuis.obRate(), toB: t => obToB(c, t), st: etat.obTuto && gm === 'orbites' ? 5 : info.st ?? (nat === gm || fait ? null : obStars(notes))});
  await souffle(); if (tok !== etat.rhTok) return; if (choix() !== avant) return rhSelect(i, diff);  // un autre mode ou d'autres mods choisis pendant ce temps : on recommence
  // le tutoriel : la map éclaircie, un geste à la fois, avec ses consignes (tuto.js)
  let tuto = null; if (etat.obTuto) { const k = conv ? (conv.voie ? 'voie' : conv.mania ? 'mania' : 'taiko') : null; tuto = tutoMake(gm, k === 'mania' ? conv.mania.notes : k ? conv[k] : notes); if (tuto) { if (k === 'mania') conv.mania.notes = tuto.list; else if (k) conv[k] = tuto.list; else notes = tuto.list; info = {...info, key: info.key + '#tuto'}; } }  // une map convertie garde les étoiles de son original (une seule échelle) ; le mode se règle sur elles
  Object.assign(depuis.RHG, gm === 'orbe' ? depuis.RHG0 : depuis.GMX.hooks(gm)); depuis.GMX.hide();
  if (conv) { info = {...info, key: info.key + '#' + gm}; if (nat !== gm) gstore('orbeGmSt4', {})[(typeof i === 'number' ? i : i) + ':' + diff + '#' + gm] = Math.round(conv.stars * 100) / 100; }
  const sec = etat.obSecNext && etat.rh && i === etat.rh.song && diff === etat.rh.diff ? etat.obSecNext : (etat.obSecNext = null);
  if (sec) notes = notes.filter(n => n.t >= sec.a && n.t <= sec.b);
  etat.rh = rhHook(etat.rh || {raf: 0, tick: 0});
  Object.assign(etat.rh, {mode: 'ready', song: i, diff, c, info, notes, stars: (depuis.RHG.stars || rhStars)(notes, c.len, depuis.RHG.factor), src: null, t0: 0, score: 0, combo: 0, maxCombo: 0,
    counts: {PARFAIT: 0, BIEN: 0, OK: 0, RATÉ: 0}, tk: [0, 0, 0, 0], dts: [], fx: [], sparks: [], record: false, grade: '', acc: 0, adj: 0, overAt: 0, replay: null, natFps: 0, natWhy: '', natSkip: false, section: null, he: [], rpD: 0, rec: {f: [], e: []}, secMsg: '',
    gm, mania: conv?.mania, taiko: conv?.taiko, voie: conv?.voie, ech: conv?.ech, ...(conv ? {stars: conv.stars, baseStars: conv.stars} : {})});
  etat.rh.tuto = tuto?.caps || null; if (tuto) { etat.rh.noSave = true; etat.rh.rec = null; etat.rh.c = {...etat.rh.c, len: Math.min(etat.rh.c.len, tuto.end)}; obTutoShow(); }
  depuis.RHG.reset();
  if (sec) { etat.rh.section = sec; etat.rh.noSave = true; etat.rh.rec = null; etat.rh.skipTo = 0; etat.rh.rate = sec.rate * (depuis.obRate()); etat.rh.c = {...etat.rh.c, len: Math.min(etat.rh.c.len, sec.b + 1)}; }
  $('obAna').hidden = true;
  if (rhImports().some(x => x.id === i)) depuis.obImpStars()[i + ':' + diff] = Math.round(etat.rh.baseStars * 100) / 100;  // ta musique : ses étoiles pour la liste
  saveGames(); rhList();
  gameLoop(etat.rh, depuis.RHG.key, depuis.RHG.update, rhDrawAll); obPreview();
  if (obNat.ok) { obNatWarm(); obNatPrepare(); } else if ($('obNative').value !== '0' && !obNat.tried) { obNat.tried = true; obNatProbe().then(ok => ok && (obNatWarm(), obNatPrepare())); }  // une fois par lancement d'Orbe
}
const obSrc = (at, T = 0) => {  // la source du morceau : étirée à la vitesse du mod (hauteur gardée), ou accélérée telle quelle en NC et DC
  const keep = etat.rh.rate !== 1 && !['NC', 'DC', 'WU', 'WD', 'AS'].some(m => etat.obModSet.has(m)), s = etat.rhCtx.createBufferSource();
  s.buffer = keep ? obStretch(String(etat.rh.info?.key || etat.rh.song), etat.rh.c.buffer, etat.rh.rate) : etat.rh.c.buffer; etat.rh.pr = keep ? 1 : etat.rh.rate; s.playbackRate.value = etat.rh.pr;
  s.connect(etat.obModSet.has('MU') ? etat.rh.muG ??= (gn => (gn.gain.value = 0, gn.connect(etat.rhOut), gn))(etat.rhCtx.createGain()) : etat.rhOut); s.start(at, keep ? T / etat.rh.rate : T); return s;  // Muet : la musique passe par son propre volume
};
// le plein écran prend toute la vue d'Orbe (menus et jeu) : sur la seule zone de jeu, le chargement et le retour au choix des maps restaient cachés
const rhFull = on => { try { if (on && !document.fullscreenElement) (ctx.view || cv.parentElement).requestFullscreen?.().catch(() => {}); if (!on && document.fullscreenElement) document.exitFullscreen(); } catch {} };
// ---------- le moteur natif (Windows) : la partie dans sa propre fenêtre plein écran, dessinée par la carte graphique ----------
// Orbe prépare la map (mods, empilement, sons de chaque note) et garde ses menus ; le moteur (moteur/orbe-moteur.exe, lancé par main.js)
// joue la partie et rend les chiffres, puis les résultats d'Orbe s'affichent comme d'habitude. Les mods qu'il ne sait pas encore faire : partie dans Orbe.
const {obNat, obNatProbe, obNatWarm, obNatWhyNot, obNatPlay, obNatPrepare} = makeNatif({etat, neo, obErrFlush, $, games, saveGames, rhOver, rhBegin, rhAudio, gstore, obHs, obStretch, obBgHi, obErr, obFileBytes, obStatsM, obWin, obPlay, obLoopBuf, obNatReset, rhCheckEnd, rhSelect, get obModTxt() { return depuis.obModTxt; }, get obRate() { return depuis.obRate; }, get obBg() { return depuis.obBg; }, get OB_THEMES() { return depuis.OB_THEMES; }, get OSK_UI() { return depuis.OSK_UI; }, get obOskSfx() { return depuis.obOskSfx; }, get obModMult() { return depuis.obModMult; }, get obMasV() { return depuis.obMasV; }, get obOskCol() { return depuis.obOskCol; }, get obDfName() { return depuis.obDfName; }, get GMX() { return depuis.GMX; }});  // orbe-natif.js (les get : d�clar�s plus bas, lus � l'appel)
function obNatReset() { etat.rh.tk = [0, 0, 0, 0]; etat.rh.score = 0; etat.rh.maxCombo = 0; etat.rh.counts = {PARFAIT: 0, BIEN: 0, OK: 0, RATÉ: 0}; etat.rh.dts = []; etat.rh.he = []; etat.rh.hist = []; etat.rh.failed = false; }
function rhBegin(lead = 4) {  // plein écran (par-dessus la barre de NeoDex), puis le morceau part après le compte à rebours
  if (!etat.rh.section) { const i = etat.rh.song; games.rhythmLast = {song: typeof i === 'number' ? RH_SONGS[i]?.id ?? i : i, diff: etat.rh.diff}; saveGames(); }  // la map lancée : la liste la rouvre au prochain lancement
  if (etat.rh.mode !== 'native' && !etat.rh.natSkip) { const w = obNatWhyNot(); if (!w) return void obNatPlay(lead); etat.rh.natWhy = w; }
  rhFull(true); rhAudio(); etat.rhCtx.resume(); etat.rh.pv = null;
  if (etat.rh.rate !== 1 && !etat.obModSet.has('NC') && !etat.obModSet.has('DC')) obStretch(String(etat.rh.info?.key || etat.rh.song), etat.rh.c.buffer, etat.rh.rate);  // étirée avant de fixer le départ (1 à 3 s pour un long morceau)
  const T = etat.rh.section ? Math.max(0, etat.rh.section.a - 1.5) : 0; etat.rh.tStart = etat.rhCtx.currentTime + lead;
  etat.rh.t0 = etat.rh.tStart - T / etat.rh.rate; etat.rh.hist = []; rhCount(); etat.rh.mode = 'play';
  try { etat.rh.src?.stop(); } catch {} etat.rh.src = obSrc(etat.rh.tStart, T);
}
function rhPress() {  // espace ou clic hors partie : jouer, reprendre, rejouer
  if (!etat.rh) return false;
  if (etat.rh.mode === 'ready') { rhBegin(); return true; }
  if (etat.rh.mode === 'pause') { etat.rh.mode = 'play'; etat.rhCtx.resume(); return true; }
  if (etat.rh.mode === 'over') { if (etat.rh.tick - etat.rh.overAt > 40) rhSelect(etat.rh.song, etat.rh.diff); return true; }
  return false;
}
function rhPause() { if (etat.rh?.mode === 'play') { etat.rh.mode = 'pause'; etat.rh.menu = 0; etat.rh.pausedAt = performance.now(); etat.rhCtx?.suspend(); depuis.obVidStop(); } }

  return {rhBar, rhSelect, obSrc, rhFull, obNat, obNatProbe, obNatPrepare, rhBegin, rhPress, rhPause};
}
