// Le moteur natif côté Orbe : savoir s'il est là, préparer la partie d'avance pendant le choix de la map, construire la session
// (notes, sons, images, réglages), lancer la partie et reprendre son résultat. Sorti de legacy.js.
import { obToB, OB, obToT } from './carte.js';
import { JUDGES } from './modes.js';
import { artOf } from './jeux/art.js';
import { vArt } from './voies-art.js';
import MOTEUR_VOIES from 'jeux-moteur-texte';

export function makeNatif(depuis) {
  const {etat, neo, obErrFlush, $, games, saveGames, rhOver, rhBegin, rhAudio, gstore, obHs, obStretch, obBgHi, obErr, obFileBytes, obStatsM, obWin, obPlay, obLoopBuf, obNatReset, rhCheckEnd, rhSelect} = depuis;  // obModTxt, obRate, obBg, OB_THEMES, OSK_UI, obOskSfx, obModMult, obMasV, obOskCol, obDfName, GMX : lus dans C � chaque appel (d�clar�s plus bas dans legacy.js)

const OB_NAT_MODS = ['EZ', 'NF', 'HT', 'DC', 'HR', 'SD', 'PF', 'DT', 'NC', 'HD', 'FL', 'MR', 'RD', 'TP', 'DA', 'CL', 'AT', 'RX', 'SO', 'ST', 'AL', 'SG', 'SY', 'FR', 'TD', 'AP',
  'AC', 'AD', 'AS', 'BL', 'BM', 'BR', 'BU', 'CN', 'DF', 'DP', 'GR', 'MG', 'MU', 'NS', 'RP', 'SI', 'TC', 'TR', 'WD', 'WU', 'WG'];
const obNat = {ok: false, id: null};
async function obNatProbe() {  // le moteur est-il là ? (le volet système demande l'autorisation « system:main » une fois)
  const errs = [];
  for (const id of ['neodex.orbe', 'neodex.orbeessai']) { try { const ok = await neo.pluginMain(id, 'moteur:dispo'); if (!etat.obErrId) { etat.obErrId = id; obErrFlush(); } if (ok) { obNat.ok = true; obNat.id = id; return true; } errs.push(id + ' : moteur absent'); } catch (e) { errs.push(id + ' : ' + String(e?.message || e).slice(0, 120)); } }
  obNat.why = 'moteur introuvable (' + errs.join(' · ') + ')'; obNatNote(); return false;
}
// le moteur lancé d'avance, caché, carte graphique prête (près d'une demi-seconde de gagnée au lancement de la partie)
const obNatWarm = () => { if ($('obNative')?.value === '0' || !obNat.ok) return; neo.pluginMain(obNat.id, 'moteur:prechauffe').catch(() => {}); };
const obNatNote = () => { games.orbeNat = {why: obNat.why || '', at: new Date().toISOString()}; saveGames(); };  // la raison gardée dans les données d'Orbe, pour la retrouver après coup
const obNatWhyNot = () => { if (etat.rh?.gm && etat.rh.gm !== 'orbe') return $('obNative').value === '0' ? 'réglage Moteur natif sur Non' : '';  // Rythme et Tambour : tous leurs mods passent par le moteur
  const bad = [...etat.obModSet].filter(m => !OB_NAT_MODS.includes(m));  // pourquoi la partie ne passe pas par le moteur ('' : elle peut)
  return $('obNative').value === '0' ? 'réglage Moteur natif sur Non' : etat.rh?.section ? 'entraînement d\'un passage' : bad.length ? 'mod pas encore dans le moteur : ' + bad.join(' ') : ''; };
// un son d'Orbe (AudioBuffer) en nombres bruts entrelacés (float32), comme le moteur les lit
const obBeats = c => { const out = []; let b = Math.floor(obToB(c, 0)); for (let t = 0; t < c.len; t += .004) { const k = Math.floor(obToB(c, t)); if (k !== b) { b = k; out.push(t); } } return out; };  // les temps de chaque battement (le métronome de Muet)
const obPcmC = new WeakMap();  // chaque son converti une fois : la map se prépare de nouveau à chaque réglage changé
const obPcm = b => { let r = obPcmC.get(b); if (r) return r; const n = b.length, c = Math.min(2, b.numberOfChannels), out = new Float32Array(n * c), ch = Array.from({length: c}, (_, k) => b.getChannelData(k)); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) out[i * c + k] = ch[k][i]; r = new Uint8Array(out.buffer); obPcmC.set(b, r); return r; };
const RGB1 = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
const obCssRgb = col => { const q = RGB1; q.clearRect(0, 0, 1, 1); q.fillStyle = col; q.fillRect(0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; };
etat.obCap = null;  // pendant la préparation : les sons demandés sont notés au lieu d'être joués
// une erreur avant que le moteur parte ne bloque jamais l'écran : elle va dans le journal du moteur, et la partie se joue dans Orbe
async function obNatPlay(lead) {
  const R = etat.rh;
  try { await obNatPlay0(lead); } catch (e) {
    console.error('moteur natif :', e); obNat.why = 'erreur avant la partie : ' + String(e?.stack || e).slice(0, 500); obNatNote(); neo.pluginMain(obNat.id, 'moteur:note', obNat.why).catch(() => {});
    if (etat.rh === R) { R.mode = 'ready'; R.natSkip = true; R.natWhy = obNat.why; rhBegin(lead); }
  }
}
async function obNatPlay0(lead) {
  const R = etat.rh; R.mode = 'native'; rhAudio(); if ($('obExcl').value === '1') etat.rhCtx?.suspend();  // le son exclusif : la carte son doit être libre au départ
  const tPrep = performance.now();
  if (!obNat.ok) await obNatProbe();  // regardé de nouveau à chaque partie tant qu'il n'a pas répondu (NeoDex charge parfois le volet système après Orbe)
  if (etat.rh !== R) return;
  if (!obNat.ok) { R.mode = 'ready'; R.natSkip = true; R.natWhy = obNat.why; return rhBegin(lead); }
  // préparée dans le moteur dès le choix de la map, avec les mêmes réglages : il n'y a plus qu'à dire « go »
  const P = obNat.prep, ready = P && P.R === R && P.key === obNatKey(R, lead) && await P.p;
  obNat.prep = null; let res, test = !!globalThis.__obNatTest;
  if (ready) { R.natPrep = Math.round(performance.now() - tPrep); try { res = await neo.pluginMain(obNat.id, 'moteur:jouer', {go: true}); } catch (e) { res = /pas prête/.test(e?.message || '') ? undefined : null; if (res === null) { obNat.why = 'le moteur a échoué : ' + String(e?.message || e).slice(0, 300); obNatNote(); } } }
  if (res === undefined) {
    const B = await obNatBuild(R, lead); if (etat.rh !== R) return;
    R.natPrep = Math.round(performance.now() - tPrep);  // le temps de préparation (mesuré par les tests)
    try { res = await neo.pluginMain(obNat.id, 'moteur:jouer', B.session, B.files); } catch (e) { console.error('moteur natif :', e); obNat.why = 'le moteur a échoué : ' + String(e?.message || e).slice(0, 300); obNatNote(); res = null; }
  }
  R.natReady = !!ready;
  obNatAfter(R, res, lead, test);
}
// la clé des réglages d'une partie : la map préparée d'avance ne sert que si rien n'a changé depuis
const obNatKey = (R, lead) => JSON.stringify([R.song, R.diff, lead, R.gm, R.notes?.length, R.tuto?.length, R.replay && [R.replay.R.d, R.replay.speed], depuis.obModTxt(), depuis.obRate(), games.rhythmPrefs, gstore('orbeDA', {}), games.orbeSkin?.name, Object.keys(games.orbeSkin?.imgs || {}).length, etat.rhOffMs, !!globalThis.__obNatTest, !!globalThis.__obNatQuit, $('obNative').value]);
// la map choisie : le moteur la charge en avance (une demi-seconde après le dernier changement), pour que Jouer parte tout de suite
function obNatPrepare(delay = 500) {
  clearTimeout(obNat.prepT); const R = etat.rh;
  obNat.prepT = setTimeout(() => {
    if (etat.rh !== R || R.mode !== 'ready' || !obNat.ok || obNatWhyNot() || R.replay) return;
    const key = obNatKey(R, 4); if (obNat.prep?.R === R && obNat.prep.key === key) return;
    const P = obNat.prep = {R, key}; P.p = obNatBuild(R, 4).then(B => etat.rh === R && obNat.prep === P && neo.pluginMain(obNat.id, 'moteur:preparer', B.session, B.files)).catch(e => { neo.pluginMain(obNat.id, 'moteur:note', 'préparation ratée : ' + String(e?.stack || e).slice(0, 500)).catch(() => {}); return false; });
  }, delay);
}
// une image en PNG, convertie une seule fois ; toutes les 4 ms, on laisse la place à l'affichage du menu
const PNGS = new WeakMap(); let pngT = 0;
async function obPng(c) {
  let d = PNGS.get(c); if (d) return d; if (performance.now() - pngT > 4) { await new Promise(ok => requestIdleCallback(ok, {timeout: 60})); pngT = performance.now(); }
  PNGS.set(c, d = new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer())); return d;
}
async function obNatBuild(R, lead) {
  const files = {}, bufs = new Map(), sfx = [], sfxSr = [], sfxCh = [];
  const id = b => { if (!b) return null; if (!bufs.has(b)) { bufs.set(b, sfx.length); const f = 's' + sfx.length + '.f32'; files[f] = obPcm(b); sfx.push(f); sfxSr.push(b.sampleRate); sfxCh.push(Math.min(2, b.numberOfChannels)); } return bufs.get(b); };
  const cap = fn => { etat.obCap = []; try { fn(); } catch {} const L = etat.obCap; etat.obCap = null; return L.map(([b, v]) => [id(b), v]).filter(x => x[0] != null); };
  const vol = +$('obVolHs').value / 100 * .6;
  const modeOn = R.gm && R.gm !== 'orbe', notes = modeOn ? [] : R.notes.map(n => ({t: n.t, x: n.x, y: n.y, kind: n.kind || 'circle', len: n.len || 0, pts: n.pts || [], reps: n.reps || 1, parts: n.parts || [], num: n.combo || 1, col: n.col || 0, l: n.L,
    hs: n.kind === 'spin' ? {} : {head: cap(() => obHs(n, 'head')).map(([i, v]) => [i, v * vol]), rep: cap(() => obHs(n, 'rep')).map(([i, v]) => [i, v * vol]), end: cap(() => obHs(n, 'end')).map(([i, v]) => [i, v * vol])}}));
  const one = (fn, name) => { const L = cap(fn); return L[0]?.[0] ?? null; };
  R.rate ??= depuis.obRate();  // pas encore posé si Orbe s'est rouvert directement dans un mode
  const keep = R.rate !== 1 && !['NC', 'DC'].some(m => etat.obModSet.has(m)), pr = keep ? 1 : R.rate, B0 = R.c.buffer;
  // la musique en nombres bruts pèse jusqu'à 100 Mo : le volet système la garde, elle ne repart que pour un autre morceau ou une autre vitesse
  const mkey = [R.info?.key || R.song, B0.length, B0.sampleRate, B0.numberOfChannels, keep ? R.rate : 1].join('|');
  if (!(await neo.pluginMain(obNat.id, 'moteur:musique', mkey).catch(() => false))) files['music.f32'] = obPcm(keep ? obStretch(String(R.info?.key || R.song), B0, R.rate) : B0);
  let bg = null; try { const full = R.info?.bg?.full || R.info?.bg || depuis.obBg(R.theme || depuis.OB_THEMES[0]).full; if (full) { const c = obBgHi(full, 1920, 1080, 0); bg = await new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', .92)); } } catch (e) { obErr('851')(e); }
  if (bg) files['bg.jpg'] = new Uint8Array(await bg.arrayBuffer());
  const maxCol = Math.max(0, ...R.notes.map(n => n.col || 0)), code = k => /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k === ' ' ? 'Space' : k;
  // le skin osu! importé : toutes ses images de partie partent telles quelles (animations comprises : hit0-0, followpoint-3…), avec ses réglages du skin.ini
  const skin = [], SK = $('obSkin').value === 'osk' ? games.orbeSkin : null, I = SK?.ini || {};
  if (SK?.imgs) { const L = Object.entries(SK.imgs).filter(([key]) => !depuis.OSK_UI.test(key) && !/^selection-mod-/.test(key));
    const B = await Promise.all(L.map(([, [file]]) => obFileBytes(file).catch(() => null)));
    L.forEach(([key, [, x2]], k) => { if (!B[k]) return; const f = 'sk' + k + (x2 ? '_x2' : '') + '.png'; files[f] = new Uint8Array(B[k]); skin.push([key, f]); }); }
  const ini = {fps: I.fps > 0 ? I.fps : 0, overlap: SK?.overlap ?? -2, score_ov: I.scoreOverlap || 0, combo_ov: I.comboOverlap || 0, above: I.hitcircleoverlayabovenumber !== false,
    cur_rot: I.cursorrotate !== false, cur_exp: I.cursorexpand !== false, cur_centre: I.cursorcentre !== false, ball_flip: I.sliderballflip !== false, ball_tint: !!I.allowsliderballtint,
    ball: I.ball ? obCssRgb(I.ball) : null, spin_bg: I.spinBg ? obCssRgb(I.spinBg) : null, burst_rand: !!I.comboburstrandom, key_text: I.keyText ? obCssRgb(I.keyText) : null};
  const ob = R.ob || obStatsM(R.diff, R.c.len);  // un mode lancé tout de suite (Orbe rouvert dans ce mode) : les réglages d'Orbe ne sont pas encore faits
  // les cercles, la flèche et le curseur d'Orbe : les mêmes images dans le moteur (gardées : elles ne changent pas)
  const look = []; for (const k of ['hitcircle', 'hitcircleoverlay', 'approachcircle', 'reversearrow', 'cursor']) { const c = etat.obLisse?.img[k]; if (!c) continue; files['look-' + k + '.png'] = await (c.png ??= obPng(c.c)); look.push([k, 'look-' + k + '.png']); }
  const T = 0, session = {
    skin, ini, sfx_secpass: SK ? one(() => depuis.obOskSfx('sectionpass')) : null, sfx_secfail: SK ? one(() => depuis.obOskSfx('sectionfail')) : null,
    notes, r: R.r ?? ob.r, pre: R.pre ?? ob.pre, pk: R.pk ?? ob.pk, win: obWin().map(w => [w[0], w[1]]), rate: R.rate, tscale: R.rate / pr, od: ob.od, hp: ob.hp, score_k: (R.dm || 1) * depuis.obModMult() / 25,
    mods: [...etat.obModSet], breaks: R.breaks || [], first: R.first, last_end: R.lastEnd, skip_to: R.skipTo || 0, song_len: R.c.len, start_at: T - lead * R.rate, offset: etat.rhOffMs / 1000,
    keys: OB.KEYS.map(code), no_mouse: $('obNoMouse').value === '1', raw: !+$('obAbs').value, sens: +$('obSens').value || 1, cursor_size: +$('obCurSize').value || 1, trail: $('obTrail').value !== '2',
    dim: +$('obDim').value / 100, brk_dim: +$('obDim').value / 100 * ($('obBrk').value !== '0' ? .5 : 1), vol_master: depuis.obMasV(), vol_music: +$('rhVol').value / 100 * .6, vol_sfx: 1, excl: $('obExcl').value === '1', fps_cap: +$('obFpsCap').value || 0,
    colors: Array.from({length: maxCol + 1}, (_, i) => obCssRgb(depuis.obOskCol({col: i}))), music: 'music.f32', music_key: mkey, music_sr: B0.sampleRate, music_ch: Math.min(2, B0.numberOfChannels),
    sfx, sfx_sr: sfxSr, sfx_ch: sfxCh, sfx_tick: one(() => obPlay('tick')), sfx_bonus: one(() => obPlay('bonus')), sfx_clear: one(() => obPlay('clear')),
    sfx_break: one(() => depuis.obOskSfx('combobreak')), sfx_fail: one(() => depuis.obOskSfx('failsound')), sfx_slide: id(obLoopBuf('slide')), sfx_spin: id(obLoopBuf('spin')),
    bg: bg ? 'bg.jpg' : null, hd_first: $('obHdFirst').value === '1', hd_fade: $('obHdFade').value === '1', fl_size: (+$('obFlSize').value || 100) / 100,
    title: R.info?.name || '', diff: depuis.obDfName?.() || '', scale: +$('obScale').value / 100, pos_x: +$('obPosX').value / 400, pos_y: +$('obPosY').value / 400,
    std_max: Array.from({length: Math.max(1, R.notes.length)}, (_, k) => Math.sqrt(k + 1)).reduce((a, b) => a + b, 0), mod_mult: depuis.obModMult(), score_std: $('obScoreMode').value !== '0',
    no_pan: $('obPan').value === '0', no_red: $('obRed').value === '0', hide_hud: +$('obHud').value === 1 ? 0 : +$('obHud').value === 2 ? 1 : 2, no_keys: $('obKeys').value === '0', no_light: $('obLight').value === '0', fx: $('obFx').value !== '0',
    ripple: $('obRipple').value === '1', border: +$('obBorder').value || 0, sn_in: $('obSnIn').value === '1', sn_out: $('obSnOut').value === '1', cb_snd: $('obCbSnd').value === '1',
    wu: (+$('obWuRate').value || 150) / 100, wd: (+$('obWdRate').value || 75) / 100, beats: etat.obModSet.has('MU') ? obBeats(R.c) : [],
    sl_border: (R.info?.osu?.border || etat.obOsk?.border) ? obCssRgb(R.info?.osu?.border || etat.obOsk?.border) : null, sl_track: (R.info?.osu?.track || etat.obOsk?.track) ? obCssRgb(R.info?.osu?.track || etat.obOsk?.track) : null,  /* obOsk : le skin, peut-être encore en chargement */
    tag: (window.neoTr?.('MOTEUR NATIF') ?? 'MOTEUR NATIF'), tag_fps: (window.neoTr?.('ips') ?? 'ips'), ui: ['Passer (Espace)', 'Pause', 'Continuer', 'Recommencer', 'Quitter', 'Perdu'].map(t => window.neoTr?.(t) ?? t), look, err_bar: $('obErr').value !== '0' && R.gm !== 'touches',  /* Cascade : jamais de barre d'erreur en jeu (demande de Nolan) */ progress: $('obProg').value !== '0', vsync: false, test: !!globalThis.__obNatTest, shots: globalThis.__obNatTest ? [R.first + .3, R.first + 3, R.first + 6] : [],
  };
  if (globalThis.__obNatQuit) session.test_quit = (session.first || 0) + 2;  // les tests : « Quitter » depuis la pause du moteur
  if (modeOn) {  // Rythme ou Tambour : les notes du mode telles qu'Orbe les a préparées (colonnes après MR/RD, fenêtres après EZ/HR)
    delete session.test_quit;
    const GG = depuis.GMX.G, mania = R.gm === 'touches', J = JUDGES[R.gm], L = GG.notes, keys = mania ? GG.keys : GG.voie ? obVoieKeys(GG) : depuis.GMX.taikoKeys();
    const bars = []; for (let k = 0; k < 4000; k++) { const t = obToT(R.c, k * 4); if (t > R.c.len) break; bars.push(t); }
    Object.assign(session, {gm: R.gm, keys, mk: keys, mkeys: GG.K || 4, total: GG.total, mspeed: GG.speed || 20, vset: Object.fromEntries(Object.entries(GG.ms || {}).map(([k, v]) => [k, +v])), hp_d: GG.hpD ?? 5, hp_gain: GG.hpGain || 0, hp_miss: GG.hpMiss || 0, drum_vol: .55 * +$('obVolHs').value / 70,
      mn: mania ? L.map(n => ({t: n.t, end: n.end ?? n.t, lane: n.lane, hold: !!n.hold, hs: cap(() => obHs(n, 'head')).map(([i, v]) => [i, v * vol])})) : [],
      tk: mania || GG.voie ? [] : L.map(n => ({t: n.t, kind: n.kind === 'hit' ? 0 : n.kind === 'roll' ? 1 : 2, kat: !!n.kat, big: !!n.big, len: n.len || 0, need: n.need || 0, sv: n.sv || 1, bl: n.bl || .5, kiai: !!n.kiai})),
      mwin: mania ? GG.win : [], twin: mania ? [] : GG.win, win: depuis.GMX.win().map((w, i) => [w / 1000, ['300', '100', '50'][i]]), bars,
      jnames: J.map(j => window.neoTr?.(j[1]) ?? j[1]), jcols: J.map(j => obCssRgb(j[2])), first: L[0]?.t ?? 0, last_end: Math.max(0, ...L.map(n => Math.max(n.end ?? 0, n.t + (n.len || 0)))),
      skip_to: R.skipTo || 0, no_keys: true});
    // les pauses : celles des notes du mode (pas celles de la map d'origine) ; Aiguillage n'en a pas (le train roule toujours)
    { const br = []; let end = -1e9; for (const n of L) { const e = Math.max(n.end ?? n.t, n.t + (n.len || 0)); if (n.t - end >= 5) br.push({s: end + .6, e: n.t - 1.3}); end = Math.max(end, e); } session.breaks = R.gm === 'aiguillage' ? [] : br.filter(b => b.e - b.s >= 2.5 && b.s > 0); }
    const images = async (VA) => { session.vart = []; session.vsmooth = []; for (const [key, L] of Object.entries(VA)) { const names = []; for (const [i, c] of L.entries()) { const nm = 'va-' + key + '-' + i + '.png'; files[nm] = await obPng(c); names.push(nm); } session.vart.push([key, names]); if (L[0]?.smooth) session.vsmooth.push(key); } };
    if (!GG.voie) await images(artOf(R.gm));  // Rain et Thunder : leurs images, dessinées par game/modes.rs
    if (GG.voie) {  // un mode à voies : ses notes, ses touches, ses réglages, et les trajets déjà calculés (Valse, Ricochet)
      const hs0 = cap(() => obHs({x: 128}, 'head')).map(([i, v]) => [i, v * vol]), hsMoon = cap(() => obHs({x: 128, wh: 1, fin: 1}, 'head')).map(([i, v]) => [i, v * vol]), A = {U: -1, D: -2, L: -3, R: -4}, tr = x => window.neoTr?.(x) ?? x;
      Object.assign(session, {vn: L.map(n => ({t: n.t, end: n.end, lane: n.lane, j: n.j, to: n.to || 0, hs: n.kind === 'moon' ? hsMoon : hs0})), vk: keys.map(k => [k, k === 'm0' ? (R.gm === 'pulsar' ? 8 : 0) : typeof GG.sp.keys[k] === 'number' ? GG.sp.keys[k] : A[GG.sp.keys[k]] ?? 0]),
        vkeys: GG.K, vposk: GG.posK ?? 0, vany: !!GG.sp.any, vany0: !!GG.sp.any0, vmouse: GG.sp.mouse || '', ...(R.gm === 'neotha' && GG.set?.absm ? {raw: false} : {}), vset: Object.fromEntries(Object.entries(GG.set).map(([k, v]) => [k, +v])),
        va: GG.A ?? 0, vbeat: GG.beat ?? 0, vt: GG.core ? [] : [GG.t1, GG.t2], vwin: GG.win, vcol: obCssRgb(GG.sp.col), vpath: GG.path?.T || [], vdirs: GG.path?.dirs || [], vw: GG.path?.w || 0, vpts: GG.pts || [],
        vacts: ['Acte I · la lame', 'Acte II · la garde', 'Acte III · le pommeau'].map(tr), total: GG.total, vart: []});
      // les images en pixels du mode (voies-art.js) : le moteur les dessine telles quelles, sans lissage
      const VA = GG.core ? artOf(R.gm) : vArt(R.gm);
      await images(VA);
      // un mode refait sur le socle commun : le moteur joue le même code (jeux/moteur.js) avec les mêmes données
      if (GG.core) { session.vjs = GG.data; files['voies.js'] = new TextEncoder().encode(MOTEUR_VOIES); }
    }
    if (globalThis.__obNatTest) session.shots = [session.first + .3, session.first + 3, session.first + 6];
    if (globalThis.__obNatQuit) session.test_quit = session.first + 2;
  }
  // le tutoriel : chaque consigne part en image (la police d'Orbe) ; la partie dure jusqu'à la dernière
  if (R.tuto) { session.end_min = R.c.len; session.breaks = []; session.caps = [];
    for (const [i, c] of R.tuto.entries()) { const img = 'cap' + i + '.png'; files[img] = await obCapPng(window.neoTr?.(c.text) ?? c.text); session.caps.push({a: c.a, b: c.b, img}); } }
  if (R.replay) { const P = R.replay, tr = window.neoTr?.('REPLAY') ?? 'REPLAY';
    Object.assign(session, {rp_f: P.R.f, rp_e: P.R.e.map(([t, s, d]) => [t, s, d ? 1 : 0]), rp_ms: P.R.ms || [], rp_tag: tr + (P.speed !== 1 ? ' ×' + String(P.speed).replace('.', ',') : '') + (P.R.n ? ' · ' + P.R.n : '')}); }
  return {session, files};
}
// le bandeau d'une consigne, pour un écran de 1080 de haut : le même que #obTuto dans Orbe, en plus grand
async function obCapPng(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '30px ' + (getComputedStyle(document.querySelector('.ob6') || document.body).getPropertyValue('--text') || 'sans-serif');
  await document.fonts.load(font).catch(() => {}); g.font = font;
  const wrap = max => { const L = ['']; for (const w of text.split(' ')) { const t = (L.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > max && L.at(-1)) L.push(w); else L[L.length - 1] = t; } return L; };
  let max = 1100; const n = wrap(max).length; while (max > 200 && wrap(max - 20).length === n) max -= 20;  // des lignes de même longueur, pas un mot seul en bas
  const L = wrap(max), w = Math.ceil(Math.max(...L.map(t => g.measureText(t).width))) + 64, hh = L.length * 38 + 34; c.width = w + 6; c.height = hh + 6;
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(6, 6, w, hh); g.fillStyle = '#8fdcc6'; g.fillRect(0, 0, w, hh); g.fillStyle = '#0d0b12'; g.fillRect(4, 4, w - 8, hh - 8);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#efe4cf'; L.forEach((t, i) => g.fillText(t, w / 2, 17 + 38 * (i + .5)));
  return new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer());
}
// les touches qu'un mode à voies donne au moteur (Valse : toutes les touches ; Pulsar et Valse : le clic aussi)
function obVoieKeys(GG) {
  const k = Object.keys(GG.sp.keys); if (GG.sp.any) for (const c of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(x => 'Key' + x).concat([...'0123456789'].map(x => 'Digit' + x), ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'])) if (!k.includes(c)) k.push(c);
  if (GG.gm === 'pulsar' || GG.gm === 'valse' || GG.gm === 'liane') k.push('m0'); return k;
}
// la fin d'une partie jouée dans le moteur : ses chiffres reviennent dans Orbe
function obNatAfter(R, res, lead, test) {
  setTimeout(obNatPrepare, 300);  // la même map, prête de nouveau pour la partie suivante
  const modeOn = R.gm && R.gm !== 'orbe';
  if (!test) setTimeout(() => neo.pluginMain(obNat.id, 'moteur:note', 'Orbe 1 s après : ' + (etat.rh === R ? 'même partie' : 'autre partie') + ', état ' + etat.rh?.mode + ', écran ' + (globalThis.__obScreen?.() || '?')).catch(() => {}), 1000);
  if (etat.rh !== R) return;
  if (!res) { R.mode = 'ready'; R.natSkip = true; R.natWhy = obNat.why; return rhBegin(lead); }  // le moteur a échoué : la partie se joue dans Orbe
  if (res.retry) { R.mode = 'ready'; obNatReset(); return rhBegin(lead); }
  if (res.quit && !res.done && !res.failed) { obNatReset(); R.mode = 'ready'; obNat.left?.(); if (R.replay) rhSelect(R.song, R.diff); return; }  // l'écran revient tout de suite au choix des maps
  // les chiffres de la partie, comme si elle avait été jouée ici
  const [g3, g1, g5, gm] = res.counts; Object.assign(R, {score: res.score, maxCombo: res.max_combo, stdC: res.std_c, counts: {PARFAIT: g3, BIEN: g1, OK: g5, RATÉ: gm}, tk: res.tk || [0, 0, 0, 0], dts: res.dts,
    he: res.he.map(([t, e]) => [t, e]), hist: res.hist.map(([t, k]) => k ? [t, k] : [t, 0, 0]), hl: res.hl, hpHist: res.hp_hist, aim: res.aim, failed: res.failed, natFps: res.fps, natSlow: res.slow});
  if (modeOn) { const J = JUDGES[R.gm], GG = depuis.GMX.G; R.counts = Object.fromEntries(J.map((j, i) => [j[0], res.jc?.[i] || 0])); GG.judged = (res.jc || []).reduce((a, b) => a + b, 0); GG.comboSum = res.std_c; GG.bonus = res.bonus || 0; }
  R.combo = res.combo;  // le mode est encore « native » : pas de son de combo cassé
  R.kc = {K1: res.kc[0], K2: res.kc[1], M1: res.kc[2], M2: res.kc[3]};
  if (R.rec) R.rec = {f: res.rec_f, e: res.rec_e};
  for (const n of R.notes) n.judged = true;
  R.mode = 'play'; rhCheckEnd(1e9);
}

  return {obNat, obNatProbe, obNatWarm, obNatWhyNot, obNatPlay, obNatPrepare};
}
