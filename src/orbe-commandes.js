// La souris et le clavier pendant la partie : la visée, la capture du curseur, les frappes à leur instant exact. Sorti de legacy.js.
import { obClamp, OB, obStats } from './carte.js';
import { rhBeatMap, rhChartImport } from './engine/analyse.js';

export function makeCommandes(depuis) {
  const {$, cv, etat, GMX, view, obMod, cvRect, H, cpos, obMenuAt, rhPause, obMenuDo, obResumeTry, obResPick, obRetry, rhPress, obPress, keyOk, neo, obNat, obNav, obNavDiff, obNavCat, rhNow, obSkip, obSecStop, rhSelect, RHG, rhAudio} = depuis;

// la souris vise partout (même hors du terrain, en plein écran) ; boutons et touches W / X / Z / C frappent
// la visée : pendant la partie, la souris est capturée et le curseur avance du déplacement brut de la souris (sans l'accélération de Windows),
// multiplié par la sensibilité (1 = la vitesse du curseur de Windows sans accélération) ; hors partie, ou si la capture est refusée, il suit la souris
const obSensShow = () => { $('obSensV').textContent = (+$('obSens').value).toFixed(2) + '×'; };
$('obSens').oninput = obSensShow;
const obLocked = () => document.pointerLockElement === cv;
const obAbsNow = () => +$('obAbs').value || (etat.rh?.gm === 'neotha' && !!GMX.G?.set?.absm);  // Focus a son propre réglage : souris absolue (comme Rhythia)
const obLock = () => { if (obLocked() || obAbsNow()) return; try { const p = cv.requestPointerLock?.({unadjustedMovement: true}); p?.catch?.(() => { try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} }); } catch { try { cv.requestPointerLock(); } catch {} } };  // tablette : jamais capturée
// l'instant exact d'un clic ou d'une touche (e.timeStamp), pas celui où le code le reçoit : la frappe est jugée au plus juste
const obAgo = e => obClamp((performance.now() - e.timeStamp) / 1000, 0, .05);
const obMove = e => {
  if (!etat.rh || !view.classList.contains('on') || etat.rh.mode === 'play' && (obMod('AT') || obMod('AP') || etat.rh.replay)) return;  // Auto, Pilote, replay : le curseur est mené par le jeu
  if (obLocked()) { const k = +$('obSens').value * etat.W / (cvRect().width || 1); etat.rh.cx = obClamp(etat.rh.cx + e.movementX * k, 0, etat.W); etat.rh.cy = obClamp(etat.rh.cy + e.movementY * k, 0, H); return; }
  const [x, y] = cpos(e); etat.rh.cx = obClamp(x, 0, etat.W); etat.rh.cy = obClamp(y, 0, H);
  if (etat.rh.mode === 'pause') { const i = obMenuAt(etat.rh.cx, etat.rh.cy); if (i != null) etat.rh.menu = i; }
};
const OB_RAW = 'onpointerrawupdate' in window;
if (OB_RAW) document.addEventListener('pointerrawupdate', obMove);
document.addEventListener('pointermove', e => { if (!OB_RAW || !e.isTrusted) obMove(e); });  // pointerrawupdate : la position dès qu'elle arrive, sans attendre l'image suivante
document.addEventListener('pointerlockchange', () => { if (!obLocked() && etat.rh?.mode === 'play') rhPause(); });  // Échap libère la souris : la partie se met en pause
cv.oncontextmenu = e => e.preventDefault();
cv.onpointerdown = e => {
  e.preventDefault(); if (!etat.rh) return; if (!obLocked()) { const [x, y] = cpos(e); etat.rh.cx = x; etat.rh.cy = y; }
  const m = etat.rh.mode;
  if (m === 'pause') { const i = obMenuAt(etat.rh.cx, etat.rh.cy); if (i != null) obMenuDo(i); return; }
  if (m === 'resume') return void obResumeTry();
  if (m === 'over') { if (obResPick(etat.rh.cx, etat.rh.cy)) return; if (etat.rh.tick - etat.rh.overAt > 40) obRetry(); return; }
  if (m === 'fail') return;
  if (m !== 'play') { rhPress(); if (etat.rh.mode === 'play') obLock(); return; }
  obPress('m' + e.button, true, obAgo(e));
};
addEventListener('pointerup', e => { if (etat.rh) obPress('m' + e.button, false); });
document.addEventListener('keydown', e => {
  if (!keyOk(e) || !etat.rh) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, m = etat.rh.mode;
  if (m === 'native') { if (e.key === 'Escape') { e.preventDefault(); neo.pluginMain(obNat.id, 'moteur:arreter').catch(() => {}); } return; }  // la fenêtre du moteur perdue derrière NeoDex : Échap l'arrête, retour au choix des maps { e.preventDefault(); if (['play', 'pause', 'resume', 'fail', 'over'].includes(m) && !rh.retryAt) rh.retryAt = performance.now(); return; }  // ² maintenu : recommencer
  if (m === 'pause') {  // le menu de la pause
    e.preventDefault(); if (e.repeat) return;
    if (k === 'ArrowUp' || k === 'ArrowDown') etat.rh.menu = (etat.rh.menu + (k === 'ArrowUp' ? 2 : 1)) % 3;
    else if (k === 'Enter' || k === ' ') obMenuDo(etat.rh.menu);
    else if ((k === 'Escape' || k === 'p') && performance.now() - (etat.rh.pausedAt || 0) > 300) obMenuDo(0);
    return;
  }
  if (m === 'resume') { if ((OB.KEYS.includes(k) || k === ' ') && !e.repeat) { e.preventDefault(); obResumeTry(); } else if (k === 'Escape') etat.rh.mode = 'pause'; return; }
  if ((m === 'ready' || m === 'load') && etat.rhTab === 'songs') {  // la liste au clavier, comme dans osu! : Haut et Bas la chanson, Gauche et Droite la difficulté, F2 au hasard
    if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); return obNav(k === 'ArrowUp' ? -1 : 1); }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && m === 'ready') { e.preventDefault(); return obNavDiff(k === 'ArrowLeft' ? -1 : 1); }
    if (k === 'PageUp' || k === 'PageDown') { e.preventDefault(); return obNavCat(k === 'PageUp' ? -1 : 1); }
    if (k === 'F2') { e.preventDefault(); return $('obRand').click(); }
    if (k === 'Enter' && etat.obNavTo != null) { e.preventDefault(); return; }  // pas encore chargée
  }
  if (OB.KEYS.includes(k)) { e.preventDefault(); if (!e.repeat) obPress(k, true, obAgo(e)); }
  if (k === ' ' || k === 'Enter') {
    e.preventDefault(); if (e.repeat) return;
    if (m === 'play') { if (etat.rh.skipTo && rhNow() < etat.rh.skipTo) obSkip(); }  // passer la longue intro
    else if (m === 'over') { if (etat.rh.tick - etat.rh.overAt > 40) obRetry(); }
    else if (m !== 'fail') { rhPress(); if (etat.rh.mode === 'play') obLock(); }
  }
  if (k === 'p' || k === 'Escape') { if (m === 'play') rhPause(); else if (m === 'over') { if (etat.rh.section) obSecStop(); else rhSelect(etat.rh.song, etat.rh.diff); } }
});
document.addEventListener('keyup', e => { if (!etat.rh) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.code === 'Backquote') etat.rh.retryAt = 0; if (OB.KEYS.includes(k)) obPress(k, false); if (e.key === ' ' && keyOk(e)) e.preventDefault(); });
{  // vérification : les orbes restent sur le terrain, dans l'ordre, avec des glissières, des streams et une toupie ; les orbes rapetissent avec le niveau ; un clic au bon moment sur l'orbe le touche, à côté non
  const A = {bpm: 160, beat: .375, beat0: 0, fps: 86, len: 90, peaks: [], rms: new Float32Array(90 * 86).map((_, i) => .1 + .4 * (Math.floor(i / 86 / 12) % 2))};  // un faux morceau : des doubles-croches, plus fortes sur les temps, couplet et refrain
  for (let j = 12; j < 940; j++) A.peaks.push({t: j * .09375, s: j % 4 ? 1 : 2, band: j % 4, f: Math.round(j * .09375 * 86)});
  const c = {events: [], lead: [], len: A.len, step: A.beat / 4, beat0: 0, peaks: A.peaks, rms: A.rms, fps: A.fps, ...rhBeatMap(A)}, x = RHG.chart(rhChartImport(A, 'expert'), c, 'expert'), ok = x.every((o, i) => o.x >= 0 && o.x <= OB.PW && o.y >= 0 && o.y <= OB.PH && (!i || o.t > x[i - 1].t) && (o.kind !== 'slide' || o.pts.every(p => p[0] >= 0 && p[0] <= OB.PW && p[1] >= 0 && p[1] <= OB.PH)));
  const lens = rhChartImport(A, 'expert').map(n => ({...n, len: 9})), sp = RHG.chart(lens, c, 'expert').filter(o => o.kind === 'spin');
  rhAudio(); const keep = etat.rh; etat.rh = {mode: 'play', t0: 0, diff: 'normal', c: {len: 60}, sparks: [], combo: 0, maxCombo: 0, score: 0, dts: [], counts: {PARFAIT: 0, BIEN: 0, OK: 0, 'RATÉ': 0}, notes: []}; RHG.reset();
  const t0 = rhNow(); etat.rh.notes = [{t: t0, kind: 'circle', x: 50, y: 50, combo: 1, col: 0, len: 0}, {t: t0 + .5, kind: 'circle', x: 150, y: 90, combo: 2, col: 0, len: 0}];
  etat.rh.cx = OB.X0 + 50; etat.rh.cy = OB.Y0 + 50; obPress('w', true); obPress('w', false); const hit = etat.rh.notes[0].judged && !etat.rh.notes[0].missed;
  etat.rh.cx = OB.X0 + 10; etat.rh.cy = OB.Y0 + 10; obPress('x', true); const miss = !etat.rh.notes[1].judged;
  // l'ordre de lazer : l'orbe suivant se touche dès que l'heure du précédent est passée (il est alors raté), pas avant
  const suite = (a, b) => { const t = rhNow(), N = etat.rh.notes = [[a, 50], [b, 150]].map(([d, x]) => ({t: t + d, kind: 'circle', x, y: 90, combo: 1, col: 0, len: 0})); etat.rh.keys.clear(); etat.rh.cx = OB.X0 + 150; etat.rh.cy = OB.Y0 + 90; obPress('w', true); return N.map(n => n.missed ? 'raté' : n.judged ? 'touché' : '-').join(); };
  const s1 = suite(-.02, .05), s2 = suite(.1, .15); console.assert(s1 === 'raté,touché' && s2 === '-,-', 'orbe : ordre des clics', s1, s2); etat.rh = keep;
  const xs = x; let run = 1, best = 1; for (let i = 1; i < xs.length; i++) { run = xs[i - 1].kind === 'circle' && xs[i].t - xs[i - 1].t < c.step * 1.5 ? run + 1 : 1; best = Math.max(best, run); }
  const small = obStats('expert', 100).r < obStats('facile', 100).r;
  console.assert(best >= 2 && best <= 33 && small && ok && x.some(o => o.kind === 'slide') && sp.length >= 1 && sp.every((s, i) => !i || s.t - sp[i - 1].t > 20) && hit && miss, 'orbe', ok, hit, miss, sp.length, best, small);
}

  return {obSensShow, obLocked, obLock, obAgo};
}
