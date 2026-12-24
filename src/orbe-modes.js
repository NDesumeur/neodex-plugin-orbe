// Changer de mode, garder les mods de chacun, l'empilement des orbes et les mods qui refont la map. Sorti de legacy.js.
import { coupeHist } from './orbe-profil.js';
import { JUDGES, MODS_OF } from './modes.js';
import { RH_DIFFS, seeded } from './engine/songs.js';
import { MODE_MULT } from './mods-modes.js';
import { VOIE_IDS } from './voies.js';
import { obEnd, OB, obClamp } from './carte.js';

export function makeModesOrbe(depuis) {
  const {etat, gstore, saveGames, OB_MODS, games, GMX, rhSelect, rhList, obHash} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obModsShow

// une partie de Rythme ou de Tambour dans l'historique (les pp du profil de ce mode, les statistiques) et le classement de la map dans ce mode
function obModeHist(x) {
  const c = etat.rh.counts, H = gstore('orbeHist', []), a = Math.round(etat.rh.acc * 10000) / 100, k = etat.rh.info.key, J = JUDGES[x.mo];
  H.push({mo: x.mo, d: x.d, k, n: etat.rh.info.name, df: RH_DIFFS[etat.rh.diff] || etat.rh.info.ver || 'Perso', s: etat.rh.score, a, ur: x.ur, pp: x.pp, g: etat.rh.failed ? 'F' : etat.rh.grade, m: etat.rh.mods, f: etat.rh.failed ? 1 : 0, t: Math.max(0, Math.round(etat.rh.c.len / (etat.rh.rate || 1))), c: etat.rh.maxCombo, st: Math.round(etat.rh.stars * 100) / 100, F: !etat.rh.failed && !x.miss ? 1 : 0, sy: 'Mixte', cl: Object.values(etat.rh.kc).reduce((p, q) => p + q, 0)});
  coupeHist(H);
  if (!etat.rh.failed) { const L = (gstore('orbeTop', {})[k] ??= []), e = {s: etat.rh.score, a, g: etat.rh.grade, c: etat.rh.maxCombo, x: x.miss, m: etat.rh.mods, pp: x.pp, d: x.d, j: J.map(j => c[j[0]] || 0)}; L.push(e); L.sort((p, q) => q.s - p.s); L.length = Math.min(L.length, 10); etat.rh.rank = L.indexOf(e) + 1; }
  saveGames();
}
// les mods choisis, gardés à part pour chaque mode ; un mode jamais ouvert reprend ceux d'avant (le choix commun) qui y existent
const obModsFor = gm => MODS_OF[gm] || OB_MODS.map(x => x[0]).filter(c => !(c in MODE_MULT));
function obModsKeep() { (gstore('rhythmPrefs', {}).modsM ??= {})[etat.obGM] = [...etat.obModSet]; }
function obModsLoad() { const p = gstore('rhythmPrefs', {}), ok = obModsFor(etat.obGM); etat.obRpMods = null; etat.obRpKeep = false; etat.obModSet = new Set((p.modsM?.[etat.obGM] ?? (Array.isArray(p.mods) ? p.mods : [])).filter(m => ok.includes(m))); depuis.obModsShow(); }
function obSetMode(m) {  // changer de mode (la barre du haut) : la liste et la map choisie suivent
  m = ['touches', 'tambour', ...VOIE_IDS].includes(m) ? m : 'orbe'; if (m === etat.obGM) return; etat.obGM = m; games.orbeMode = m; obModsLoad(); saveGames(); GMX.hide();
  if (etat.rh && ['ready', 'over'].includes(etat.rh.mode) && etat.rh.song != null) rhSelect(etat.rh.song, etat.rh.diff); else rhList();
}
// ce que le niveau prépare avant de jouer : le terrain retourné (HR), l'empilement, les tics des glissières, les sons de chaque note, les pauses du morceau
// la hauteur d'empilement de chaque objet, comme BeatmapProcessor.applyStacking d'osu! (distances < 3 pixels d'osu!, ici 1,5 ; seuil = AR × StackLeniency)
function obStack(ns, pre, sl) {
  const th = pre * sl, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5, pos = n => [n.ox ?? n.x, n.oy ?? n.y], endP = n => { if (n.kind !== 'slide') return pos(n); const [x, y] = obEnd(n); return [x + (n.ox ?? n.x) - n.x, y + (n.oy ?? n.y) - n.y]; }, endT = n => n.t + (n.kind === 'circle' ? 0 : n.len);
  for (const n of ns) n.stack = 0;
  for (let i = ns.length - 1; i > 0; i--) {
    let oi = ns[i], n = i; if (oi.stack || oi.kind === 'spin') continue;
    if (oi.kind === 'circle') {
      while (--n >= 0) {
        const on = ns[n]; if (on.kind === 'spin') continue;
        if (oi.t - endT(on) > th) break;
        if (on.kind === 'slide' && near(endP(on), pos(oi))) { const off = oi.stack - on.stack + 1; for (let j = n + 1; j <= i; j++) if (near(endP(on), pos(ns[j]))) ns[j].stack -= off; break; }
        if (near(pos(on), pos(oi))) { on.stack = oi.stack + 1; oi = on; }
      }
    } else if (oi.kind === 'slide') {
      while (--n >= 0) {
        const on = ns[n]; if (on.kind === 'spin') continue;
        if (oi.t - on.t > th) break;
        if (near(endP(on), pos(oi))) { on.stack = oi.stack + 1; oi = on; }
      }
    }
  }
}
{ // contrôle : trois cercles au même endroit (le 1er monte de 2), un cercle loin dans le temps (rien), un cercle posé au bout d'une glissière (descend)
  const c = (t, x, y) => ({t, x, y, kind: 'circle', len: 0}), a = [c(0, 10, 10), c(.1, 10, 10), c(.2, 10, 10), c(5, 10, 10)];
  obStack(a, 1, .7); const s = {t: 0, x: 0, y: 0, kind: 'slide', len: .2, reps: 1, pts: [[0, 0, 0], [40, 0, 40]]}, b = [s, c(.3, 40, 0), c(.4, 40, 0)]; obStack(b, 1, .7);
  console.assert(a.map(n => n.stack).join() === '2,1,0,0' && b.map(n => n.stack).join() === '0,-1,-2', 'obStack', a.map(n => n.stack), b.map(n => n.stack));
}
function obTarget(ns) {  // Tir sur cible : des orbes seuls aux moments des objets, chacun à 2,5 à 5,5 rayons du précédent, sans sortir du terrain
  const R = seeded(obHash(String(etat.rh.info?.key || etat.rh.song)) ^ 0x51), r = etat.rh.r; let px = OB.PW / 2, py = OB.PH / 2;
  for (const n of ns) { if (n.kind === 'spin') continue; Object.assign(n, {kind: 'circle', len: 0, pts: null, parts: [], reps: 0});
    let x = px, y = py; for (let k = 0; k < 20; k++) { const a = R() * 2 * Math.PI, d = r * (2.5 + R() * 3); x = px + Math.cos(a) * d; y = py + Math.sin(a) * d; if (x > r && y > r && x < OB.PW - r && y < OB.PH - r) break; }
    n.x = px = obClamp(x, r, OB.PW - r); n.y = py = obClamp(y, r, OB.PH - r); }
}
function obRandom(ns) {  // Hasard : chaque objet garde sa distance au bout du précédent, mais part dans une autre direction (il rebondit sur les bords)
  const R = seeded(obHash(String(etat.rh.info?.key || etat.rh.song)) ^ 0x2d), r = etat.rh.r; let pe = null, ne = null, ang = R() * 2 * Math.PI;
  for (const n of ns) { if (n.kind === 'spin') { pe = null; continue; }
    const oe = obEnd(n);
    if (pe) { const d = Math.hypot(n.x - pe[0], n.y - pe[1]); ang += (R() - .5) * 2.2; let x = ne[0] + Math.cos(ang) * d, y = ne[1] + Math.sin(ang) * d;
      if (x < r || x > OB.PW - r) { ang = Math.PI - ang; x = ne[0] + Math.cos(ang) * d; } if (y < r || y > OB.PH - r) { ang = -ang; y = ne[1] + Math.sin(ang) * d; }
      const dx = obClamp(x, r, OB.PW - r) - n.x, dy = obClamp(y, r, OB.PH - r) - n.y; n.x += dx; n.y += dy; if (n.pts) n.pts = n.pts.map(([a, b, l]) => [a + dx, b + dy, l]); }
    pe = oe; ne = obEnd(n); }
}

  return {obModeHist, obModsFor, obModsKeep, obModsLoad, obSetMode, obStack, obTarget, obRandom};
}
