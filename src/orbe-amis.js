// Les amis (codes échangés), les paliers de pp, la liste des replays gardés et leur export en .osr, le navigateur de maps. Sorti de legacy.js.
import { obMd5, obOsr } from './osr.js';

export function makeAmis(depuis) {
  const {el, obBadge, obRank, host, gstore, obProfile, saveGames, toast, obTopShow, obRpHave, games, obRpWatch, obRpLoad, obOsuSets, obFileBytes, $, obOsuLink, obClk} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : rhList

// les paliers de pp : un insigne tous les 1000 pp (et le premier à 500)
const OB_PPM = [500, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];
function obPpCard(pp) {
  const c = el('div', 'sysCard'), g2 = el('div', 'obMedals');
  for (const v of OB_PPM) { const on = pp >= v, t = el('div', 'obMedal' + (on ? '' : ' off')); t.append(obBadge(obRank(v).col, Math.min(3, Math.floor(v / 3000) + 1), on), el('b', '', v + ' pp')); g2.append(t); }
  const nx = OB_PPM.find(v => pp < v); c.append(el('b', '', 'PALIERS DE PP'), el('span', 'hint', nx ? 'Prochain palier : ' + nx + ' pp (encore ' + Math.ceil(nx - pp) + ').' : 'Tous les paliers sont atteints !'), g2); return c;
}
// les amis : chacun échange son code (copier-coller, aucun serveur) ; le classement par pp, et leurs scores sur le niveau choisi
// ton nom : celui de ton profil NeoDex (Mon compte) ; le pseudo tapé dans Orbe ne sert que sans profil
const obProfName = () => host.pref?.('amiNom') || '';
const obMe = () => obProfName() || gstore('rhythmPrefs', {}).obName || 'Joueur';
function obMyCode() {
  const {pp, acc} = obProfile(), T = gstore('orbeTop', {}), top = Object.entries(T).map(([k, L]) => [k, L[0]]).filter(x => x[1]).sort((a, b) => (b[1].pp || 0) - (a[1].pp || 0) || b[1].s - a[1].s).slice(0, 40).map(([k, e]) => [k, e.s, e.a, e.g, Math.round(e.pp || 0), e.m || '']);
  return 'ORBE1:' + btoa(unescape(encodeURIComponent(JSON.stringify({n: obMe(), pp: Math.round(pp), a: Math.round(acc * 100) / 100, t: top, d: Date.now()}))));
}
function obReadCode(s) {
  const m = /ORBE1:([A-Za-z0-9+/=]+)/.exec(String(s)); if (!m) throw new Error('ce n\'est pas un code d\'ami d\'Orbe');
  const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (typeof o.n !== 'string' || !Array.isArray(o.t)) throw new Error('code abîmé');
  return {n: o.n.slice(0, 24), pp: +o.pp || 0, a: +o.a || 0, d: +o.d || 0, t: o.t.slice(0, 40).filter(x => Array.isArray(x) && typeof x[0] === 'string').map(x => [String(x[0]).slice(0, 120), +x[1] || 0, +x[2] || 0, String(x[3] || '').slice(0, 2), +x[4] || 0, String(x[5] || '').slice(0, 20)])};
}
{ const c = 'ORBE1:' + btoa(unescape(encodeURIComponent(JSON.stringify({n: 'Éa', pp: 1234, a: 97.5, t: [['rh1normal', 5000, 98.1, 'S', 120, 'HD']], d: 1})))), f = obReadCode('mon code : ' + c);
  console.assert(f.n === 'Éa' && f.pp === 1234 && f.t[0][3] === 'S' && f.t[0][5] === 'HD', 'obReadCode'); }
const obFriends = () => gstore('orbeFriends', []);
function obFriendCard() {
  const c = el('div', 'sysCard'), {pp, acc} = obProfile(), F = obFriends(), name = el('input', 'f'); name.value = obMe(); name.maxLength = 24; name.placeholder = 'Ton pseudo'; if (obProfName()) { name.disabled = true; name.title = 'Le nom de ton profil NeoDex (Mon compte)'; }
  name.onchange = () => { gstore('rhythmPrefs', {}).obName = name.value.trim().slice(0, 24) || 'Joueur'; saveGames(); };
  name.addEventListener('keydown', e => e.stopPropagation());
  const cp = el('button', 'btn main', 'COPIER MON CODE'); cp.onclick = () => navigator.clipboard.writeText(obMyCode()).then(() => toast('Code copié : envoie-le à tes amis'), () => toast('Copie impossible', true));
  const inp = el('input', 'f'); inp.placeholder = 'Colle ici le code d\'un ami'; inp.style.cssText = 'flex:1;min-width:0'; inp.addEventListener('keydown', e => e.stopPropagation());
  const add = el('button', 'btn', 'AJOUTER'); add.onclick = () => {
    try { const f = obReadCode(inp.value), L = obFriends(), i = L.findIndex(x => x.n === f.n); if (i >= 0) L[i] = f; else { if (L.length >= 30) L.shift(); L.push(f); } saveGames(); toast(f.n + (i >= 0 ? ' mis à jour' : ' ajouté')); depuis.rhList(); obTopShow(); }
    catch (e) { toast(e.message, true); }
  };
  const r1 = el('div', 'row'), r2 = el('div', 'row'); r1.append(name, cp); r2.append(inp, add);
  c.append(el('b', '', 'AMIS'), el('span', 'hint', 'Chacun copie son code et l\'envoie aux autres (message, mail…). Un code reprend tes pp et tes meilleurs scores ; recolle le code d\'un ami pour le mettre à jour.'), r1, r2);
  const all = [{n: obMe() + ' (toi)', pp: Math.round(pp), a: acc, me: true}, ...F].sort((a, b) => b.pp - a.pp);
  all.forEach((f, i) => { const r = el('div', 'obRow'), x = el('span', '', (i + 1) + '. ' + f.n); if (f.me) x.style.color = '#ffd84a'; r.append(x, el('b', '', f.pp + ' pp · ' + (+f.a).toFixed(2) + ' %'));
    if (!f.me) { const del = el('button', 'btn', '×'); del.title = 'Retirer ' + f.n; del.style.cssText = 'width:auto;padding:0 6px;margin-left:6px'; del.onclick = () => { obFriends().splice(obFriends().indexOf(f), 1); saveGames(); depuis.rhList(); }; r.append(del); }
    c.append(r); });
  return c;
}
// les replays gardés : revoir, au ralenti, exporter en .osr (maps osu!)
async function obRpCard() {
  const c = el('div', 'sysCard'), have = await obRpHave(), H = (games.orbeHist || []).filter(h => have.has(h.d)).slice(-12).reverse();
  c.append(el('b', '', 'REPLAYS · ' + have.size), el('span', 'hint', 'Les 50 dernières parties sont gardées sur ce PC (pas synchronisées). Au ralenti : ×0,5, la musique garde sa hauteur.'));
  for (const h of H) {
    const r = el('div', 'obRow'), b1 = el('button', 'btn', '▶'), b2 = el('button', 'btn', '×0,5'); b1.title = 'Revoir'; b2.title = 'Revoir au ralenti';
    for (const b of [b1, b2]) b.style.cssText = 'width:auto;padding:0 6px;margin-left:4px';
    b1.onclick = () => obRpWatch(h.d); b2.onclick = () => obRpWatch(h.d, .5);
    const right = el('span', ''); right.append(...(h.g ? [el('span', 'obG obG' + h.g, h.g)] : []), el('b', '', (+h.a).toFixed(2) + ' %'), b1, b2);
    if (/^osuo/.test(h.k || '')) { const b3 = el('button', 'btn', '.osr'); b3.title = 'Exporter pour osu!'; b3.style.cssText = 'width:auto;padding:0 6px;margin-left:4px'; b3.onclick = () => obOsrSave(h.d); right.append(b3); }
    r.append(el('span', '', h.n + ' [' + h.df + ']' + (h.m ? ' +' + h.m : '')), right); c.append(r);
  }
  if (!H.length) c.append(el('span', 'hint', 'Joue une partie : son replay apparaîtra ici.'));
  return c;
}
async function obOsrSave(d) {
  try {
    const R = await obRpLoad(d), s = obOsuSets().find(x => x.id === R.song), df = s?.diffs[+String(R.diff).slice(1)]; if (!df) throw new Error('la map de ce replay n\'est plus importée');
    const md5 = obMd5(new Uint8Array(await obFileBytes(df.f))), f = R.f.map(([t, x, y, k]) => [t, x, R.mods?.includes('HR') ? 384 - y : y, k]);  // osu! rejoue un replay HR en retournant le terrain lui-même
    const bytes = obOsr({...R, f}, md5, obMe()), u = URL.createObjectURL(new Blob([bytes])), a = document.createElement('a');
    a.href = u; a.download = (s.name + ' [' + df.v + ']').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) + ' ' + new Date(d).toISOString().slice(0, 10) + '.osr'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast('Replay enregistré dans Téléchargements : ouvre-le avec osu!');
  } catch (e) { toast('Export impossible : ' + e.message, true); }
}
// le navigateur de maps : la recherche d'osu.direct (classées par défaut), filtrée par étoiles, BPM et durée, et le téléchargement en un clic
async function obBrowse() {
  const q = $('obBrQ').value.trim(), st = $('obBrSt').value, [s0, s1] = $('obBrStars').value.split('-').map(Number), [b0, b1] = $('obBrBpm').value.split('-').map(Number), [l0, l1] = $('obBrLen').value.split('-').map(Number), out = $('obBrList');
  out.replaceChildren(el('span', 'hint', 'Recherche…'));
  try {
    const r = await fetch('https://osu.direct/api/v2/search?mode=0&amount=100&query=' + encodeURIComponent(q) + (st ? '&status=' + st : ''));
    if (!r.ok) throw new Error('le site a répondu ' + r.status);
    const L = (await r.json()).filter(s => s && Array.isArray(s.beatmaps)).map(s => { const bm = s.beatmaps.filter(b => b.mode_int === 0 || b.mode === 'osu'); return {s, bm}; })
      .filter(({s, bm}) => bm.length && (!b1 || (s.bpm >= b0 && s.bpm < b1)) && bm.some(b => (!s1 || (b.difficulty_rating >= s0 && b.difficulty_rating < s1)) && (!l1 || (b.total_length >= l0 * 60 && b.total_length < l1 * 60))));
    const mine = new Set(obOsuSets().map(x => x.set));
    out.replaceChildren(...(L.length ? L.slice(0, 40).map(({s, bm}) => {
      const sr = bm.map(b => b.difficulty_rating).sort((a, b) => a - b), len = Math.max(...bm.map(b => b.total_length)), row = el('div', 'obRow'), b = el('button', 'btn' + (mine.has(s.id) ? '' : ' main'), mine.has(s.id) ? 'DÉJÀ LÀ' : 'TÉLÉCHARGER');
      b.style.cssText = 'width:auto;padding:0 8px;margin-left:6px'; b.disabled = mine.has(s.id);
      b.onclick = () => { b.disabled = true; b.textContent = '…'; obOsuLink(String(s.id)).then(() => { b.textContent = 'DÉJÀ LÀ'; }, e => { b.disabled = false; b.textContent = 'TÉLÉCHARGER'; toast('Import impossible : ' + e.message, true); }); };
      const right = el('span', ''); right.append(el('b', '', sr[0].toFixed(1) + (sr.length > 1 ? '–' + sr.at(-1).toFixed(1) : '') + ' ★'), b);
      row.append(el('span', '', s.artist + ' - ' + s.title + ' · ' + Math.round(s.bpm) + ' BPM · ' + obClk(len) + ' · ' + bm.length + ' diff. · ' + (s.creator || '')), right); return row;
    }) : [el('span', 'hint', 'Aucune map trouvée avec ces filtres.')]));
  } catch (e) { out.replaceChildren(el('span', 'hint', 'Recherche impossible : ' + e.message)); }
}

  return {OB_PPM, obPpCard, obMe, obMyCode, obFriends, obFriendCard, obRpCard, obOsrSave, obBrowse};
}
