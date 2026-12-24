// Les réglages de l'ancien panneau : volumes, valeurs gardées, touches du clavier. Sorti de legacy.js.
import { MODE_SETS, VOIES, voieSetId } from './voies.js';
import { OB } from './carte.js';

export function makeReglages(depuis) {
  const {$, rhFull, etat, rhAudio, rhClick, gstore, saveGames, view, rhPause, rhSelect, obProfShow, games, showStats} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obUi

$('rhOffset').addEventListener('change', () => { etat.rhOffMs = +$('rhOffset').value; });
$('rhClick').onchange = () => { rhAudio(); etat.rhCtx.resume(); rhClick(); };  // le son choisi, pour l'entendre
$('rhVol').oninput = () => { if (etat.rhOut) etat.rhOut.gain.value = +$('rhVol').value / 100 * .6; };
const obMasV = () => +$('obMaster').value / 100 * (document.hasFocus() ? 1 : +$('obInact').value / 100);  // le volume en arrière-plan, comme lazer
$('obMaster').oninput = () => { if (etat.rhMas) etat.rhMas.gain.value = obMasV(); };
for (const e of ['focus', 'blur']) addEventListener(e, () => { if (etat.rhMas) etat.rhMas.gain.setTargetAtTime(obMasV(), etat.rhMas.context.currentTime, .05); });
$('obInact').addEventListener('input', () => { if (etat.rhMas) etat.rhMas.gain.value = obMasV(); });
$('obScale').addEventListener('input', () => { etat.obFitK = ''; }); $('obPosX').addEventListener('input', () => { etat.obFitK = ''; }); $('obPosY').addEventListener('input', () => { etat.obFitK = ''; });
$('obVolHs').oninput = () => { if (etat.rhHs) etat.rhHs.gain.value = +$('obVolHs').value / 100 * .6; };
$('obVolUi').addEventListener('change', () => depuis.obUi('tick'));  // pour l'entendre
// les réglages des modes à voies : des champs cachés comme les autres (curseur, ou Oui / Non), gardés d'une fois sur l'autre
const OB_VSETS = []; for (const [id, V] of Object.entries({...MODE_SETS, ...VOIES})) for (const [k, , d] of V.sets) {
  const e = Array.isArray(d) ? Object.assign(document.createElement('input'), {type: 'range', min: d[0], max: d[1], value: d[2]}) : document.createElement('select');
  if (!Array.isArray(d)) { e.innerHTML = '<option value="1">Oui</option><option value="0">Non</option>'; e.value = d ? '1' : '0'; }
  e.id = voieSetId(id, k); e.hidden = true; $('obOpts').append(e); OB_VSETS.push(e.id);
}
for (const id of ['rhVol', 'rhClick', 'rhOffset', 'obSens', 'obSkin', 'obHs', 'obDim', 'obBlur', 'obCurSize', 'obTrail', 'obAbs', 'obPrev', 'obVolHs', 'obVolUi', 'obSb', 'obFSrc', 'obFStyle', 'obFStars', 'obFBpm', 'obFLen', 'obSort', 'obMaster', 'obMapHs', 'obMapCol', 'obPan', 'obBrk', 'obRed', 'obHud', 'obKeys', 'obErr', 'obSnIn', 'obSnOut', 'obLight', 'obFx', 'obRipple', 'obBorder', 'obNoMouse', 'obFps', 'obScoreMode', 'obNfHp', 'obCbSnd', 'obHdFirst', 'obProg', 'obPpLive', 'obScale', 'obPosX', 'obPosY', 'obUiScale', 'obParallax', 'obInact', 'obRand', 'obDtRate', 'obHtRate', 'obFlSize', 'obWuRate', 'obWdRate', 'obHdFade', 'obNative', 'obExcl', 'obFpsCap', 'obManiaSpeed', ...OB_VSETS]) $(id).addEventListener('change', () => { gstore('rhythmPrefs', {})[id] = $(id).value; saveGames(); });
setInterval(() => { if (etat.rhCtx?.state === 'running' && (!view.classList.contains('on') || (etat.rh?.mode !== 'play' && etat.rh?.mode !== 'fail' && !(etat.rh?.mode === 'ready' && etat.rh.pv)))) etat.rhCtx.suspend(); }, 200);  // l'aperçu du départ tourne aussi  // la musique s'arrête avec la partie
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) rhPause(); });  // Échap sort du plein écran : on met en pause
$('gNew').onclick = () => { if (etat.rh) rhSelect(etat.rh.song, etat.rh.diff); $('gNew').blur(); };
function rhInfo() { obProfShow(); const res = games.rhythm || {}, all = Object.values(res); showStats([['Morceaux joués', all.length], ['Notes S ou SS', all.filter(r => /^S/.test(r.grade || '')).length], ['Meilleur combo', all.reduce((m, r) => Math.max(m, r.combo || 0), 0)]]); }
// les touches, réglables dans les options : clic sur une case, puis appui sur la nouvelle touche (Échap annule) ; une touche déjà prise échange sa place
const KEY_NAME = k => k.length === 1 ? k.toUpperCase() : ({ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓'})[k] || k;
const KEYS_BAN = [' ', 'p', 'Escape', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];  // jouer, pause, et les flèches qui restent toujours actives
function keysSet(ks) { ks.forEach((k, i) => { OB.KEYS[i] = k; }); document.querySelectorAll('.rhKeys button').forEach((b, i) => { b.textContent = KEY_NAME(OB.KEYS[i]); }); }
function keysUi() {  // construit au premier rhOpen : les réglages du jeu sont alors définis
  if (document.querySelector('.rhKeys')) return;
  const box = document.createElement('label'); box.className = 'rhKeys'; box.append('Touches ');
  OB.KEYS.forEach((_, i) => {
    const b = document.createElement('button'); b.className = 'btn px'; b.style.cssText = 'width:auto;min-width:30px;margin:0 2px;padding:2px 6px'; b.textContent = KEY_NAME(OB.KEYS[i]); b.dataset.key = i;
    b.onclick = e => {
      e.preventDefault(); b.textContent = '?';
      const on = ev => {
        ev.preventDefault(); ev.stopPropagation(); removeEventListener('keydown', on, true);
        const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, ks = [...OB.KEYS];
        if (ev.key !== 'Escape' && !KEYS_BAN.includes(k) && k.length === 1) { const j = ks.indexOf(k); if (j >= 0) ks[j] = ks[i]; ks[i] = k; gstore('rhythmPrefs', {}).keys = ks; saveGames(); }
        keysSet(ks); b.blur();
      };
      addEventListener('keydown', on, true);
    };
    box.append(b);
  });
  $('obOpts').append(box);  // le panneau Réglages d'app.js la reprend
}

  return {obMasV, OB_VSETS, rhInfo, keysSet, keysUi};
}
