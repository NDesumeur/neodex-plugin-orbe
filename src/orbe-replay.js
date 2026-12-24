// Les replays : enregistrer le curseur et les frappes, les garder dans un fichier, les rejouer, et l'analyse d'après partie. Sorti de legacy.js.
import { OB, obClamp } from './carte.js';
import { RH_SONG_AT } from './engine/songs.js';

export function makeReplay(depuis) {
  const {etat, folder, obB64, toast, obModsShow, rhSelect, $, rhBegin, obPress, H, rhNow, px, pxFont, obWin, el, obOsrSave, obSecStop, obSecStart, games, obModsLoad, GMX} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obClk

// ---- 1.4.0 : replays, analyse d'après partie, exercices, boucle sur un passage, amis, paliers de pp, navigateur de maps ----
// les replays : chaque partie enregistre le curseur (en pixels d'osu!) et les frappes (à la milliseconde) ; gardés dans les fichiers du plugin
// (jamais synchronisés), les 50 derniers
const OB_RP_MAX = 50, obRpName = d => 'rp-' + d + '.ndr';
etat.obRpIn = false; etat.obRpMods = null; etat.obRpKeep = false;
const obRpMask = keys => { let m = 0; for (const k of keys) m |= k === 'm0' ? 1 : k === 'm2' ? 2 : k === OB.KEYS[0] || k === OB.KEYS[2] ? 5 : k === OB.KEYS[1] || k === OB.KEYS[3] ? 10 : 0; return m; };
function obRecFrame(now) {  // à chaque image : une ligne si le curseur a bougé ou si les boutons ont changé (au plus une toutes les 8 ms), sinon une toutes les 100 ms
  const R = etat.rh.rec; if (!R) return;
  const t = Math.round(now * 1000), x = Math.round((etat.rh.cx - OB.X0) * 2), y = Math.round((etat.rh.cy - OB.Y0) * 2), k = obRpMask(etat.rh.keys), L = R.f.at(-1);
  if (L && (t - L[0] < 8 || (t - L[0] < 100 && L[1] === x && L[2] === y && L[3] === k))) return;
  R.f.push([t, x, y, k]);
}
// le fichier : les nombres en écarts (petits), en JSON, compressé
async function obGz(txt, back) {
  const s = new Blob([txt]).stream().pipeThrough(back ? new DecompressionStream('gzip') : new CompressionStream('gzip'));
  return back ? new TextDecoder().decode(await new Response(s).arrayBuffer()) : new Uint8Array(await new Response(s).arrayBuffer());
}
const obDelta = (rows, back) => { const p = [0, 0, 0, 0]; return rows.map(r => r.map((v, j) => typeof v !== 'number' ? v : back ? (p[j] += v) : (v - p[j] + (p[j] = v, 0)))); };
console.assert(JSON.stringify(obDelta(obDelta([[5, 10, 20, 1], [9, 12, 18, 0]]), true)) === '[[5,10,20,1],[9,12,18,0]]', 'obDelta');
async function obRpSave(meta) {
  const R = etat.rh.rec; if (!R || R.f.length + R.e.length < (meta.gm ? 6 : 20)) return null;
  const body = {v: 1, ...meta, f: obDelta(R.f), e: obDelta(R.e.map(([t, s, d]) => [t, s, d]))};
  try {
    await folder.writeFile(obRpName(meta.d), await obB64(await obGz(JSON.stringify(body))));
    const all = (await folder.listFiles()).filter(n => /^rp-\d+\.ndr$/.test(n)).sort();
    for (const n of all.slice(0, Math.max(0, all.length - OB_RP_MAX))) await folder.removeFile(n);
    return meta.d;
  } catch { return null; }
}
async function obRpLoad(d) {
  const b = await folder.readFile(obRpName(d)); if (b == null) throw new Error('ce replay n\'est plus sur ce PC');
  const R = JSON.parse(await obGz(Uint8Array.from(atob(b), c => c.charCodeAt(0)), true)); R.f = obDelta(R.f, true); R.e = obDelta(R.e, true); return R;
}
const obRpHave = async () => new Set((await folder.listFiles().catch(() => [])).map(n => /^rp-(\d+)\.ndr$/.exec(n)?.[1]).filter(Boolean).map(Number));
// revoir : les mods de la partie, le même niveau, puis le curseur et les frappes rejoués à leur instant (×0,5 : au ralenti, hauteur gardée)
async function obRpWatch(d, speed = 1) {
  let R; try { R = await obRpLoad(d); } catch (e) { return toast(e.message, true); }
  return obRpPlay(R, speed);
}
async function obRpPlay(R, speed) {
  const gm = R.gm || 'orbe'; if (gm !== etat.obGM) { etat.obGM = gm; games.orbeMode = gm; obModsLoad(); GMX.hide(); }  // le replay s'ouvre dans son mode
  etat.obRpMods ??= new Set(etat.obModSet); etat.obModSet = new Set(R.mods || []); etat.obRpKeep = true; obModsShow();
  if (typeof R.song === 'number' && (R.song = RH_SONG_AT(R.song)) < 0) return toast('Le morceau de ce replay a été retiré du jeu', true);  // les replays gardent le numéro d'avant du morceau
  await rhSelect(R.song, R.diff);
  if (!etat.rh || etat.rh.song !== R.song) return;
  etat.rh.replay = {R, fi: 0, ei: 0, speed}; if (R.gm) GMX.hooks(R.gm).reset();  // la partie refaite avec les touches et les réglages d'alors
  etat.rh.noSave = true; etat.rh.rec = null; etat.rh.rate *= speed;
  $('obAna').hidden = true; rhBegin();
}
function obRpRestore() { if (etat.obRpKeep) { etat.obRpKeep = false; return; } if (etat.obRpMods) { etat.obModSet = etat.obRpMods; etat.obRpMods = null; obModsShow(); } }
function obRpStep(now) {  // le curseur à l'instant (entre deux lignes enregistrées), puis les frappes arrivées
  const P = etat.rh.replay, F = P.R.f, ms = now * 1000; while (P.fi + 1 < F.length && F[P.fi + 1][0] <= ms) P.fi++;
  const a = F[P.fi], b = F[P.fi + 1], k = b && b[0] > a[0] ? obClamp((ms - a[0]) / (b[0] - a[0]), 0, 1) : 0;
  if (a) { etat.rh.cx = OB.X0 + (a[1] + ((b?.[1] ?? a[1]) - a[1]) * k) / 2; etat.rh.cy = OB.Y0 + (a[2] + ((b?.[2] ?? a[2]) - a[2]) * k) / 2; }
  const E = P.R.e; etat.obRpIn = true;
  try { while (P.ei < E.length && E[P.ei][0] <= ms) { const [t, s, dn] = E[P.ei++]; obPress(s, !!dn, (ms - t) / 1000 / etat.rh.rate); } } finally { etat.obRpIn = false; }
}
function obRpHud() {  // pendant un replay : le bandeau, la ligne du temps avec les ratés de la partie en rouge, et où on en est
  const P = etat.rh.replay; if (!P) return;
  const y = H - 7, x0 = 8, w = etat.W - 16, len = etat.rh.c.len || 1, now = etat.rh.mode === 'play' ? rhNow() : 0;
  px(etat.g, 'rgba(7,3,20,.8)', 0, y - 9, etat.W, 16); pxFont(etat.g, 'REPLAY' + (P.speed !== 1 ? ' ×' + String(P.speed).replace('.', ',') : '') + ' · ' + (P.R.n || ''), x0, y - 2, '#ffd84a', 5);
  px(etat.g, '#2a2050', x0, y + 3, w, 2); px(etat.g, '#3fe0ff', x0, y + 3, Math.round(obClamp(now / len, 0, 1) * w), 2);
  for (const t of P.R.ms || []) px(etat.g, '#ff4a5a', x0 + Math.round(obClamp(t / len, 0, 1) * (w - 1)), y + 1, 1, 6);
}
// l'analyse d'après partie (sous le jeu) : chaque frappe dans le temps (en avance en bas, en retard en haut), les ratés marqués sur la ligne
// du temps, les passages les plus ratés à travailler en boucle, et les boutons du replay
function obAnaShow() {
  const box = $('obAna'); if (!box) return;
  const he = etat.rh.he || [], len = etat.rh.c.len || 1; if (etat.rh.replay || he.length < 3) { box.hidden = true; return; } box.hidden = false;
  const c = $('obAnaC'), q = c.getContext('2d'), Wc = c.width, Hc = c.height, lim = obWin().at(-1)[0] / etat.rh.pk * 1000, mid = 44, hh = 34, x0 = 6, w = Wc - 12;
  q.fillStyle = '#07021a'; q.fillRect(0, 0, Wc, Hc);
  pxFont(q, 'CARTE DES ERREURS (EN HAUT : EN RETARD)', x0, 9, '#a8a0c8', 5);
  for (const f of obWin().map(v => v[0] / etat.rh.pk * 1000)) for (const s of [1, -1]) for (let x = x0; x < x0 + w; x += 3) px(q, '#1c1238', x, Math.round(mid - s * f / lim * hh), 1, 1);
  px(q, '#2b2468', x0, mid, w, 1);
  const T = t => x0 + Math.round(obClamp((t - (etat.rh.section?.a || 0)) / ((etat.rh.section ? etat.rh.section.b - etat.rh.section.a : len) || 1), 0, 1) * (w - 1));
  for (const [t, e] of he) {
    if (e == null) { px(q, '#ff4a5a', T(t), mid - hh - 2, 1, hh * 2 + 4); continue; }
    const a = Math.abs(e), col = a <= obWin()[0][0] / etat.rh.pk * 1000 ? '#3fe0ff' : a <= obWin()[1][0] / etat.rh.pk * 1000 ? '#7ee07a' : '#ffb04a';
    px(q, col, T(t), Math.round(mid - obClamp(e / lim, -1, 1) * hh), 2, 2);
  }
  const ok = he.filter(h => h[1] != null).map(h => h[1]), mu = ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : 0, ur = ok.length ? Math.sqrt(ok.reduce((a, b) => a + (b - mu) ** 2, 0) / ok.length) * 10 : 0;
  pxFont(q, 'moyenne ' + (mu >= 0 ? '+' : '') + mu.toFixed(1) + ' ms · UR ' + Math.round(ur) + ' · ratés ' + he.filter(h => h[1] == null).length, x0, Hc - 4, '#e8e0ff', 5);
  const btn = (t, f, main) => { const b = el('button', 'btn' + (main ? ' main' : ''), t); b.onclick = () => { b.blur(); f(); }; return b; }, row = $('obAnaBtns'), secs = $('obAnaSec');
  const d = etat.rh.rpD, osu = /^o\w+$/.test(String(etat.rh.song));
  row.replaceChildren(...(d ? [btn('REVOIR LE REPLAY', () => obRpWatch(d), true), btn('AU RALENTI ×0,5', () => obRpWatch(d, .5)), ...(osu ? [btn('EXPORTER EN .OSR', () => obOsrSave(d))] : [])] : [el('span', 'hint', etat.rh.section ? 'Boucle : pas de replay' : 'Pas de replay pour cette partie')]));
  if (etat.rh.section) return secs.replaceChildren(el('span', 'hint', 'Boucle ' + depuis.obClk(etat.rh.section.a) + '–' + depuis.obClk(etat.rh.section.b) + ' à ×' + etat.rh.section.rate.toFixed(2)), btn('ARRÊTER LA BOUCLE', obSecStop));
  const seg = 4, S = new Map();
  for (const [t, e] of he) { const k = Math.floor(t / seg), v = S.get(k) || {k, n: 0, bad: 0}; v.n++; if (e == null || Math.abs(e) > obWin()[0][0] / etat.rh.pk * 1000) v.bad += e == null ? 2 : 1; S.set(k, v); }
  const bad = [...S.values()].filter(v => v.n >= 3 && v.bad).sort((a, b) => b.bad / b.n - a.bad / a.n).slice(0, 3);
  secs.replaceChildren(...(bad.length ? bad.map(v => btn('S\'ENTRAÎNER ' + depuis.obClk(v.k * seg) + '–' + depuis.obClk(v.k * seg + seg), () => obSecStart(v.k * seg - 1, v.k * seg + seg + 1))) : [el('span', 'hint', 'Aucun passage vraiment raté : bravo !')]));
}

  return {obRecFrame, obRpSave, obRpLoad, obRpHave, obRpWatch, obRpPlay, obRpRestore, obRpStep, obRpHud, obAnaShow};
}
