// Les cartes et panneaux de l'ancien Orbe : carrousel, carte du joueur, profil, courbe des pp, liste des mods. Sorti de legacy.js.
import { obClamp } from './carte.js';
import { seeded } from './engine/songs.js';

export function makeCartes(depuis) {
  const {etat, $, el, obStarCol, OB_CATS, games, rhStarTxt, clock, obUi, rhPress, rhSelect, toast, obProfile, obRank, obFin, obMedals, px, obBadge, pxFont, obMax, OB_MODS, obRpRestore, OB_EXCL, gstore, obModsKeep, saveGames, obModMult, obSet, obPlayBuf} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obLock, rhList, obItems

// le carrousel, comme dans osu! : une seule longue liste qu'on fait défiler à la molette (seules les cartes à l'écran existent), les cartes s'écartent en arc
// autour du milieu ; un clic choisit la difficulté, un 2e clic sur la carte choisie lance la partie
const OB_CH = 66, OB_HH = 36;
const obCar = {rows: [], Y: [], sel: -1, els: new Map(), last: null};
etat.obNavTo = null; etat.obNavT = 0;
const obCur = () => etat.obNavTo ?? (etat.rh ? etat.rh.song + ':' + etat.rh.diff : null);
function obCarAt(y) { const Y = obCar.Y; let a = 0, b = Y.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (Y[m] <= y) a = m; else b = m - 1; } return a; }
function obCarousel(rows) {
  const box = $('rhSongs'); let inner = box.querySelector(':scope > .obCarIn');
  if (!inner) { box.replaceChildren(inner = el('div', 'obCarIn')); obCar.els.clear(); box.onscroll = () => obCarDraw();
    box.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); box.scrollTop += e.deltaY * (e.deltaMode ? 40 : 1) * 3; }, {passive: false});
    const jump = e => { const r = box.getBoundingClientRect(); box.scrollTop = obClamp((e.clientY - r.top) / r.height, 0, 1) * (box.scrollHeight - box.clientHeight); };
    box.addEventListener('contextmenu', e => e.preventDefault());
    box.addEventListener('pointerdown', e => { if (e.button !== 2) return; e.preventDefault(); box.setPointerCapture(e.pointerId); jump(e); box.onpointermove = jump; });
    box.addEventListener('pointerup', e => { if (e.button === 2) box.onpointermove = null; }); }
  obCar.rows = rows; obCar.Y = []; let y = 0; for (const r of rows) { obCar.Y.push(y); y += r.cat != null ? OB_HH : OB_CH; }
  obCar.sel = rows.findIndex(r => r.k === obCur());
  for (const e of obCar.els.values()) e.remove(); obCar.els.clear();
  inner.style.height = (y + 200) + 'px';
  const key = obCur() + '|' + rows.length; if (key !== obCar.last) { obCar.last = key; obCarFocus(false); }
  obCarDraw();
}
function obCarFocus(smooth) { const box = $('rhSongs'); if (obCar.sel >= 0) box.scrollTo({top: Math.max(0, obCar.Y[obCar.sel] + OB_CH / 2 - box.clientHeight / 2), behavior: smooth ? 'smooth' : 'auto'}); }
function obCarDraw() {
  const box = $('rhSongs'), inner = box.querySelector(':scope > .obCarIn'), R = obCar.rows; if (!inner || !box.classList.contains('obCar') || !R.length) return;
  const top = box.scrollTop, h = box.clientHeight || 600, a = Math.max(0, obCarAt(top) - 1), b = Math.min(R.length - 1, obCarAt(top + h) + 1), want = new Set();
  for (let k = a; k <= b; k++) {
    want.add(k); let c = obCar.els.get(k); const r = R[k];
    if (!c) { c = r.cat != null ? obCatEl(r) : obCardEl(r, k === obCar.sel); obCar.els.set(k, c); inner.append(c); }
    const y = obCar.Y[k]; c.style.top = y + 'px';
    if (r.cat == null) { const d = obClamp((y + OB_CH / 2 - top - h / 2) / (h / 2), -1.3, 1.3); c.style.transform = 'translateX(' + Math.round(d * d * 22 - (k === obCar.sel ? 14 : 0)) + 'px)'; }
  }
  for (const [k, e] of obCar.els) if (!want.has(k)) { e.remove(); obCar.els.delete(k); }
}
function obCatEl(r) {  // le titre d'une catégorie d'étoiles
  const c = el('div', 'obCatH'); c.style.setProperty('--sc', obStarCol(r.cat + 1.5));
  c.append(el('b', '', r.cat > 10 ? 'Étoiles pas encore calculées' : OB_CATS[r.cat]), el('span', 'hint', r.n + ' map' + (r.n > 1 ? 's' : '')));
  return c;
}
function obCardEl(o, on) {
  const r = (games.rhythm || {})[o.res], c = el('div', 'obCard' + (on ? ' on' : '') + (etat.obNavTo === o.k ? ' nav' : '')), top = el('div', 'obCardTop'), chip = el('span', 'obChip', o.st != null ? (o.est ? '≈ ' : '') + rhStarTxt(o.st) : '?');
  c.style.height = (OB_CH - 6) + 'px'; if (o.st != null) { c.style.setProperty('--sc', obStarCol(o.st)); obChipCol(chip, o.st); }
  const nm = el('b', '', o.name), right = el('span', 'obCardR'); right.append(chip, ...(r ? [el('span', 'obG obG' + r.grade, r.grade)] : []));
  top.append(nm, right);
  c.append(top, el('span', 'hint', [o.sty, o.v, o.bpm && o.bpm + ' BPM', o.len && clock(o.len), o.sub].filter(Boolean).join(' · ')));
  c.title = o.name + ' [' + o.v + ']' + (o.est ? ' · étoiles estimées, calculées à la première partie' : '') + (r ? ' · ' + r.score + ' points · ' + r.acc + ' %' : '');
  c.onclick = () => { if (etat.rh?.song === o.song && etat.rh.diff === o.diff && etat.rh.mode === 'ready') { obUi('play'); rhPress(); if (etat.rh.mode === 'play') depuis.obLock(); } else { obUi('diff'); obGo(o); } };
  return c;
}
const obChipCol = (q, v) => { q.style.setProperty('--dc', obStarCol(v)); q.style.setProperty('--dt', v >= 6.5 ? '#ffffff' : '#0a0814'); };  // texte sombre sur les couleurs claires
const obGo = o => rhSelect(o.song, o.diff).catch(e => toast('Impossible : ' + e.message, true));
// au clavier : Haut et Bas la carte d'à côté (elle s'allume tout de suite, le niveau se charge quand on s'arrête un quart de seconde), Gauche et Droite l'autre difficulté de la même chanson
// Page haut / bas : la première carte de la catégorie d'étoiles d'avant ou d'après
function obNavCat(delta) {
  const R = obCar.rows, k0 = R.findIndex(r => r.k === obCur()), H = R.map((r, k) => r.cat != null ? k : -1).filter(k => k >= 0); if (!H.length) return;
  const cur = H.filter(k => k <= Math.max(0, k0)).at(-1) ?? H[0], h = H[H.indexOf(cur) + delta]; if (h == null || !R[h + 1]) return;
  obNav(1, h);
}
function obNav(delta, from) {
  const R = obCar.rows; if (!R.length) return; let k = from ?? R.findIndex(r => r.k === obCur()); if (k < 0) k = delta > 0 ? -1 : R.length;
  do k += delta; while (k >= 0 && k < R.length && R[k].cat != null);
  if (k < 0 || k >= R.length) return; const o = R[k];
  etat.obNavTo = o.k; obUi('tick'); obCarousel(R); obCarFocus(true);
  clearTimeout(etat.obNavT); etat.obNavT = setTimeout(() => { obGo(o).finally(() => { if (etat.obNavTo === o.k) { etat.obNavTo = null; depuis.rhList(); } }); }, 260);
}
function obNavDiff(delta) {
  if (!etat.rh) return; const D = depuis.obItems().filter(o => o.song === etat.rh.song).sort((a, b) => (a.st ?? 99) - (b.st ?? 99)), k = D.findIndex(o => o.diff === etat.rh.diff), o = D[obClamp(k + delta, 0, D.length - 1)];
  if (o && o.diff !== etat.rh.diff) { obUi('diff'); obGo(o); }
}
// la carte de joueur : une image de ton profil (rang, pp, précision, meilleures performances, médailles), à enregistrer ou copier
function obPlayerCard() {
  const w = 400, h = 225, c = el('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingEnabled = false;
  const H = games.orbeHist || [], {pp, acc, L} = obProfile(), R = obRank(pp), F = obFin(H), md = obMedals(H);
  px(q, '#07031a', 0, 0, w, h); const r0 = seeded(7); for (let k = 0; k < 160; k++) px(q, r0() < .3 ? '#5a4a8a' : '#221a44', Math.floor(r0() * w), Math.floor(r0() * h));
  for (let y = 0; y < h; y += 2) for (let x = (y / 2) % 2; x < 150; x += 2) if (Math.hypot(x - 60, y - 90) < 70 && Math.floor(Math.hypot(x - 60, y - 90) / 10) % 2 === 0) px(q, '#0d0826', x, y);
  px(q, R.col, 0, 0, w, 3); px(q, R.col, 0, h - 3, w, 3);
  {
    const b = obBadge(R.col, R.i); q.drawImage(b, 28, 30, 64, 64);
    pxFont(q, 'RANG', 60, 112, '#a8a0c8', 6, 'center'); pxFont(q, R.name.toUpperCase(), 60, 126, R.col, 10, 'center');
    pxFont(q, Math.round(pp) + ' pp', 60, 148, '#ffffff', 10, 'center'); pxFont(q, acc.toFixed(2) + ' %', 60, 162, '#e8e0ff', 8, 'center');
    pxFont(q, 'ORBE · CARTE DE JOUEUR', 130, 20, '#3fe0ff', 8);
    const nG = gg => F.filter(x => x.g === gg).length, time = H.reduce((s0, x) => s0 + (x.t || 0), 0);
    [['Parties', H.length], ['Temps de jeu', Math.floor(time / 3600) + ' h ' + String(Math.floor(time % 3600 / 60)).padStart(2, '0')], ['Meilleur combo', obMax(H, x => x.c) + 'x'], ['SS · S · A', nG('SS') + ' · ' + nG('S') + ' · ' + nG('A')]]
      .forEach(([a, v], k) => { pxFont(q, a, 130, 38 + k * 12, '#a8a0c8', 6); pxFont(q, String(v), 260, 38 + k * 12, '#ffffff', 6, 'right'); });
    pxFont(q, 'MEILLEURES PERFORMANCES', 130, 98, '#ffd84a', 6);
    L.slice(0, 4).forEach((x, k) => { const y = 112 + k * 13, nm = x.n.length > 26 ? x.n.slice(0, 25) + '…' : x.n;
      pxFont(q, x.g, 136, y, {SS: '#a9f2e2', S: '#ffc65c', A: '#7fdd72', B: '#6bb4fa', C: '#cb87f5', D: '#fa7468'}[x.g] || '#ffffff', 6, 'center'); pxFont(q, nm + ' · ' + x.df, 146, y, '#e8e0ff', 6); pxFont(q, Math.round(x.pp) + ' pp', w - 12, y, '#ffd84a', 6, 'right'); });
    if (!L.length) pxFont(q, 'Pas encore de partie finie', 130, 112, '#5a4a8a', 6);
    pxFont(q, 'MÉDAILLES · ' + md.filter(m => m.on).length + ' / ' + md.length, 130, 172, '#a8a0c8', 6);
    md.filter(m => m.on).sort((a, b) => b.tier - a.tier).slice(0, 15).forEach((m, k) => q.drawImage(obBadge(m.col, m.tier, m.on), 130 + k * 17, 178, 16, 16));  // les 15 plus belles (49 ne tiennent pas)
    const d = new Date(); pxFont(q, String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(), w - 12, h - 10, '#5a4a8a', 6, 'right');
  }
  return c;
}
function obCardBox() {
  const c = obPlayerCard(), big = el('canvas'); big.width = c.width * 3; big.height = c.height * 3; const q = big.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, big.width, big.height);
  big.className = 'obCardImg'; const row = el('div', 'row'), sv = el('button', 'btn main', 'ENREGISTRER L\'IMAGE'), cp = el('button', 'btn', 'COPIER');
  sv.onclick = () => big.toBlob(b => { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'orbe-carte-de-joueur.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Image enregistrée dans Téléchargements'); sv.blur(); });
  cp.onclick = () => big.toBlob(b => navigator.clipboard.write([new ClipboardItem({'image/png': b})]).then(() => toast('Image copiée'), () => toast('Copie impossible', true)));
  row.append(sv, cp); return [big, row];
}
// le profil en haut à droite : l'insigne du rang, le total de pp et la précision, la barre jusqu'au rang suivant
function obProfShow() {
  const box = $('obProf'); if (!box) return; const {pp, acc} = obProfile(), R = obRank(pp), bar = el('div', 'obProgress'), fill = el('i');
  fill.style.width = (R.next ? obClamp((pp - R.lo) / (R.next[0] - R.lo), 0, 1) * 100 : 100) + '%'; bar.style.setProperty('--rc', R.col); bar.append(fill);
  const name = el('b', '', 'RANG ' + R.name.toUpperCase()); name.style.color = R.col;
  const txt = el('div', 'obProfTxt'); txt.append(name, el('span', '', Math.round(pp) + ' pp · ' + acc.toFixed(2) + ' %'), bar);
  if (R.next) txt.append(el('span', 'hint', 'Encore ' + Math.ceil(R.next[0] - pp) + ' pp pour ' + R.next[1]));
  box.replaceChildren(obBadge(R.col, R.i), txt);
}
// tes pp au fil des parties : le total du profil recalculé après chaque partie
function obPPSeries() {
  const best = new Map(), out = [];
  for (const h of games.orbeHist || []) { if (!h.f && h.pp > (best.get(h.k) || 0)) best.set(h.k, h.pp);
    const L = [...best.values()].sort((a, b) => b - a); out.push(L.reduce((s0, v, i) => s0 + v * .95 ** i, 0) + 416.67 * (1 - .9994 ** best.size)); }
  return out.length > 60 ? Array.from({length: 60}, (_, i) => out[Math.round(i * (out.length - 1) / 59)]) : out;
}
// les réglages du panneau : les mods, le fond assombri, le classement du niveau
function obModsUi() {
  if (document.querySelector('.obMods')) return;
  const box = document.createElement('div'); box.className = 'obMods'; box.append('Mods ');
  for (const [m, tip] of OB_MODS) {
    const b = document.createElement('button'); b.className = 'btn px obMod'; b.textContent = m; b.title = tip; b.dataset.m = m; b.style.cssText = 'width:auto;min-width:34px;margin:0;padding:2px 6px';
    b.onclick = e => {
      e.preventDefault(); etat.obRpKeep = false; obRpRestore();  // après un replay : tes mods à toi reviennent avant le changement
      if (etat.obModSet.has(m)) etat.obModSet.delete(m); else { etat.obModSet.add(m); for (const x of OB_EXCL[m] || []) etat.obModSet.delete(x); }
      obModsKeep(); saveGames(); obModsShow(); b.blur();
      if (etat.rh && (etat.rh.mode === 'ready' || etat.rh.mode === 'over')) rhSelect(etat.rh.song, etat.rh.diff);  // le niveau se refait avec les nouveaux mods
    };
    box.append(b);
  }
  const info = document.createElement('span'); info.className = 'hint obModInfo'; box.append(info);
  // une autre variante de la map : le même niveau, d'autres motifs (son propre classement) ; « la première » revient à l'originale
  /* variantes retirées en 1.3.7
  for (const [id, t, f] of [['obVarNext', 'AUTRE VARIANTE', v => v + 1], ['obVarBack', 'LA PREMIÈRE', () => 0]]) {
    const b = document.createElement('button'); b.className = 'btn px'; b.id = id; b.textContent = t; b.style.cssText = 'width:auto;margin:0;padding:2px 8px';
    b.onclick = e => { e.preventDefault(); b.blur(); if (!rh?.info || (rh.mode !== 'ready' && rh.mode !== 'over')) return;
      const V = gstore('orbeVar', {}), v = f(V[rh.info.key] || 0); if (v) V[rh.info.key] = v; else delete V[rh.info.key]; saveGames(); rhSelect(rh.song, rh.diff); };
    vb.append(b);
  }
  const ss = document.createElement('select'); ss.className = 'f gSel obVarSt'; ss.title = 'Le style de map de la variante';
  ss.append(new Option('style de la chanson', ''), ...OB_STYLES.map(x => new Option(x.name, x.name)));
  ss.onchange = () => { ss.blur(); if (!rh?.info || (rh.mode !== 'ready' && rh.mode !== 'over')) return obModsShow();
    const V = gstore('orbeVar', {}), S = gstore('orbeVarSt', {}), k = rh.info.key;
    if (ss.value) { S[k] = ss.value; V[k] ||= 1; } else delete S[k]; saveGames(); rhSelect(rh.song, rh.diff); };
  const vi = document.createElement('span'); vi.className = 'hint obVarInfo'; vb.append(ss, vi); */
  $('obModBar').append(box); obModsShow();
}
function obModsShow() {
  document.querySelectorAll('.obMod').forEach(b => b.classList.toggle('main', etat.obModSet.has(b.dataset.m)));
  const i = document.querySelector('.obModInfo'); if (i) i.textContent = etat.obModSet.size ? 'points ×' + obModMult().toFixed(2) : 'aucun mod';
}
const obDimShow = () => { $('obDimV').textContent = $('obDim').value + ' %'; };
$('obDim').oninput = obDimShow;
$('obHs').addEventListener('change', () => { const k = obSet(+$('obHs').value); if (k) { etat.rhCtx.resume(); obPlayBuf(k[0], .5); } });  // pour l'entendre
const obNum = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return {obCarousel, obGo, obNavCat, obNav, obNavDiff, obCardBox, obProfShow, obPPSeries, obModsUi, obModsShow, obDimShow, obNum};
}
