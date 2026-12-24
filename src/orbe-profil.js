// Les pp d'une partie (comme osu!lazer), le profil de chaque mode et la page des statistiques (courbes, calendrier).
// Sorti de legacy.js.
import { oCl, oSm, oLogi, oErfInv, oErf, oLerp, oRL, oNorm, oCog, obClamp, OB_STYLES, obStyle } from './carte.js';
import { RH_SONG_AT } from './engine/songs.js';
import { VOIE_IDS } from './voies.js';

export const OB_JEUX = ['orbe', 'touches', 'tambour', ...VOIE_IDS];  // tous les modes, comptés dans le profil global

// l'historique garde 1000 parties : les plus vieilles partent, jamais la meilleure d'une map (le profil les compte)
export function coupeHist(H, max = 1000) {
  if (H.length <= max) return; const B = new Map(); for (const h of H) { const k = (h.mo || 'orbe') + h.k; if (!h.f && h.pp > (B.get(k)?.pp || 0)) B.set(k, h); }
  const garde = new Set([...B.values()].sort((a, b) => b.pp - a.pp).slice(0, max * .9)); let n = H.length - max;
  for (let i = 0; i < H.length && n > 0;) if (garde.has(H[i])) i++; else { H.splice(i, 1); n--; }
}
{ const H = [{k: 'a', pp: 9}, {k: 'a', pp: 1}, {k: 'b', pp: 2}, {k: 'b', pp: 3}]; coupeHist(H, 2); console.assert(H.length === 2 && H[0].pp === 9 && H[1].pp === 3, 'coupeHist', H); }
export function makeProfil(depuis) {
  const {etat, OB_UNRANKED, games, el, px, obPPSeries, obCardBox, rhStarTxt} = depuis;  // obRank, obMedals, OB_TIER, obBadge, obNum, obLen : lus dans C � chaque appel (d�clar�s plus bas dans legacy.js)

function obPP(sx, o) {
  const M = Array.isArray(o.mods) ? o.mods : String(o.mods || '').match(/../g) || [], has = m => M.includes(m), g = o.n300, ok = o.n100, meh = o.n50, cm = o.miss, tot = g + ok + meh + cm, imp = ok + meh + cm;
  if (!sx || has('AT') || has('CN') || !tot || OB_UNRANKED.some(has)) return 0;
  const MC = sx.mc, combo = oCl(Math.round(o.fc > 0 ? o.combo / o.fc * MC : MC), 0, MC), acc = (300 * g + 100 * ok + 50 * meh) / (300 * tot), rate = o.rate || 1;
  const gw = (Math.floor(80 - 6 * o.od) - .5) / rate, okw = (Math.floor(140 - 8 * o.od) - .5) / rate, mw = (Math.floor(200 - 10 * o.od) - .5) / rate, od = (79.5 - gw) / 6;
  let em = cm;  // les ratés effectifs : un combo cassé sur une glissière compte aussi
  if (sx.nS > 0) {
    const thr = MC - Math.min(4 + (.04 + .06 * Math.min(sx.aimSF, 1) ** 2) * sx.nS, sx.nS); if (combo < thr) em = thr / Math.max(1, combo);
    em = Math.min(em, imp); const mx = Math.min(sx.nS, Math.trunc((MC - combo) / 2)); if (em - cm > mx) em = cm + mx;
  }
  em = Math.max(0, Math.min(tot, Math.max(cm, em)));
  const brk = f => { const nm = ok + meh; if (!nm) return 0; const e = Math.min(nm, em * f); return e * oSm(em, 1, 2) * (nm - e + 4.5) / (nm + 4) * oLogi(1 - combo / MC, .33, 15); };
  const aSB = em > 0 ? brk(sx.aimSF) : 0, sSB = em > 0 ? brk(sx.speedSF) : 0, pen = (m, n) => .93 / (m / (4 * Math.log(Math.max(1, n))) + 1);
  let mult = 1.12; if (has('NF')) mult *= Math.max(.9, 1 - .02 * em); if (has('SO')) mult *= 1 - (sx.nSp / tot) ** .85;
  if (has('RX')) em = Math.min(em + ok * .75 * Math.max(0, od > 0 ? 1 - od / 13.33 : 1) + meh * Math.max(0, od > 0 ? 1 - (od / 13.33) ** 5 : 1), tot);
  // l'écart type des frappes sur les notes « de vitesse », estimé d'après les 300, 100 et 50
  let dev = null;
  if (g + ok + meh) {
    const sn = sx.sn + (tot - sx.sn) * .1, rm = Math.min(cm, sn), r5 = Math.min(meh, sn - rm), r1 = Math.min(ok, sn - rm - r5), r3 = Math.max(0, sn - rm - r5 - r1);
    if (r3 + r1 + r5 > 0) {
      const n = Math.max(1, r3 + r1), p = r3 / n, z = 2.32634787404, pl = Math.min(p, (n * p + z * z / 2) / (n + z * z) - z / (n + z * z) * Math.sqrt(n * p * (1 - p) + z * z / 4));
      if (pl > .01) { dev = gw / (Math.SQRT2 * oErfInv(pl)); dev *= Math.sqrt(1 - Math.sqrt(2 / Math.PI) * okw * Math.exp(-.5 * (okw / dev) ** 2) / (dev * oErf(okw / (Math.SQRT2 * dev)))); }
      else dev = okw / Math.sqrt(3);
      dev = Math.sqrt(((r3 + r1) * dev * dev + r5 * (mw * mw + okw * mw + okw * okw) / 3) / (r3 + r1 + r5));
    }
  }
  let aim = 0;
  if (!has('AP')) {
    let ad = has('TD') ? sx.aim ** .8 : sx.aim;
    if (sx.nS > 0 && sx.aimHard > 0) ad *= (1 - sx.sf) * (1 - oCl(Math.min(imp, MC - combo), 0, sx.aimHard) / sx.aimHard) ** 3 + sx.sf;
    aim = 4 * ad ** 3 * (.95 + .35 * Math.min(1, tot / 2000) + (tot > 2000 ? Math.log10(tot / 2000) * .5 : 0));
    if (em > 0) aim *= pen(Math.min(em + aSB, imp), sx.aimN);
    aim *= acc;
  }
  let speed = 0;
  if (!has('RX') && dev != null) {
    const sv = 4 * sx.speed ** 3; speed = sv; if (em > 0) speed *= pen(Math.min(em + sSB, imp), sx.speedN);
    const cut = 100 + 220 * (22 / dev) ** 6.5;
    if (sv > cut) { const adj = 50 * (Math.log((sv - cut) / 50 + 1) + cut / 50); speed *= oLerp(adj, sv, 1 - oRL(dev, 22, 27)) / sv; }
    speed *= oErf(20 * (4 / sx.speed) ** .35 / dev) ** 2;
  }
  let accV = 0;
  if (!has('RX')) { const nA = sx.nC, b = nA > 0 ? Math.max(0, ((g - Math.max(tot - nA, 0)) * 6 + ok * 2 + meh) / (nA * 6)) : 0; accV = 1.52163 ** od * b ** 24 * 2.83 * (nA / 1000) ** (nA < 1000 ? .3 : .1); }
  const read = 4 * sx.read ** 3 * (em > 0 ? pen(em + aSB, sx.readN) : 1) * acc ** 3;
  let fl = 0;
  if (has('FL')) { fl = 25 * sx.fl ** 2; if (em > 0) fl *= .97 * (1 - (em / tot) ** .775) ** (em ** .875); fl *= (MC <= 0 ? 1 : Math.min(combo ** .8 / MC ** .8, 1)) * (.5 + acc / 2); }
  return Math.round(oNorm(1.1, aim, speed, accV, oCog(read, fl)) * mult);
}
{ const sx = {aim: 2.6, speed: 1.8, read: 1.2, fl: 0, sf: .95, aimHard: 40, aimN: 300, speedN: 250, readN: 200, sn: 300, aimSF: .1, speedSF: .05, mc: 700, nC: 400, nS: 100, nSp: 0},
    P = (acc, miss, mods = []) => obPP(sx, {n300: Math.round(500 * acc) - miss, n100: 500 - Math.round(500 * acc), n50: 0, miss, combo: miss ? 200 : 700, fc: 700, od: 8, ar: 9, rate: 1, mods});
  console.assert(P(1, 0) > 100 && P(1, 0) < 400 && P(.95, 0) < P(1, 0) && P(1, 3) < P(1, 0) && P(1, 0, ['AT']) === 0 && P(1, 3, ['NF']) < P(1, 3) && P(1, 0, ['TR']) === 0 && P(1, 0, 'HDDT') > 0 && P(1, 0, ['TD']) < P(1, 0), 'obPP', P(1, 0), P(.95, 0), P(1, 3)); }
// le profil, comme dans osu! : le total de pp (ta meilleure partie de chaque niveau, la 1re comptant en entier, puis 95 %, 90 %…, plus un petit bonus
// par niveau joué) et la précision pondérée de la même façon
function obProfile(mo = 'orbe') {  // chaque mode de jeu a ses pp à lui (les parties d'avant les modes sont toutes en Orbe)
  const best = new Map(); for (const h of games.orbeHist || []) if ((h.mo || 'orbe') === mo && !h.f && h.pp > (best.get(h.k)?.pp || 0)) best.set(h.k, h);
  const L = [...best.values()].sort((a, b) => b.pp - a.pp), w = L.map((_, i) => .95 ** i), sw = w.reduce((a, b) => a + b, 0);
  return {L, pp: L.reduce((s, h, i) => s + h.pp * w[i], 0) + 416.67 * (1 - .9994 ** best.size), acc: sw ? L.reduce((s, h, i) => s + h.a * w[i], 0) / sw : 0};
}
// tout ce que montre la page de profil d'un mode ; « tous » : les pp de chaque jeu ajoutés
function obPage(mo) {
  if (mo === 'tous') {
    const J = OB_JEUX.map(id => ({id, ...obPage(id)})), som = k => J.reduce((s, p) => s + p[k], 0), notes = {}; for (const p of J) for (const g in p.notes) notes[g] = (notes[g] || 0) + p.notes[g];
    const V = J.map(p => p.jours).filter(v => v.length), pp = V.length ? V[0].map((_, i) => V.reduce((s, v) => s + v[i], 0)) : [], tot = som('pp');
    return {jeux: J.sort((a, b) => b.pp - a.pp), pp: tot, acc: tot ? J.reduce((s, p) => s + p.acc * p.pp, 0) / tot : 0, notes, parties: som('parties'), temps: som('temps'), score: som('score'), combo: Math.max(...J.map(p => p.combo)), courbe: obPpCnv(pp)};
  }
  const P = obProfile(mo), H = (games.orbeHist || []).filter(h => (h.mo || 'orbe') === mo), fin = H.filter(h => !h.f), notes = {}; for (const h of fin) notes[h.g] = (notes[h.g] || 0) + 1;
  const day0 = new Date().setHours(0, 0, 0, 0), pp = fin.length > 1 ? obTimeline(H, Array.from({length: 30}, (_, i) => day0 - (28 - i) * 864e5)).pp : [];
  return {...P, notes, parties: H.length, temps: H.reduce((s, h) => s + (h.t || 0), 0), combo: H.reduce((m, h) => Math.max(m, h.c || 0), 0), score: fin.reduce((s, h) => s + (h.s || 0), 0), jours: pp, courbe: obPpCnv(pp)};
}
const obPpCnv = pp => pp.length ? obChartCnv(pp, '#8fdcc6', Math.min(...pp) * .95, Math.max(...pp, 1)) : null;
// l'onglet STATS : le profil, la précision et l'UR au fil des parties, les parties par jour, les meilleures performances, les niveaux préférés
function obChartCnv(vals, col, lo, hi, bars) {
  const c = el('canvas', 'obChartC'), w = 300, h = 64; c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingEnabled = false;
  px(q, '#0a0814', 0, 0, w, h); for (const f of [.25, .5, .75]) for (let x = 0; x < w; x += 3) px(q, '#241c40', x, Math.round(h * f), 1, 1);
  const Y = v => Math.round(h - 4 - obClamp((v - lo) / (hi - lo || 1), 0, 1) * (h - 8)), X = i => Math.round(4 + i * (w - 8) / Math.max(1, vals.length - (bars ? 0 : 1)));
  vals.forEach((v, i) => {
    if (bars) { const bw = Math.max(2, Math.floor((w - 8) / vals.length) - 2); if (v) px(q, col, X(i), Y(v), bw, h - 4 - Y(v)); return; }
    if (i) { const x0 = X(i - 1), y0 = Y(vals[i - 1]), x1 = X(i), y1 = Y(v), n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) px(q, col, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, 2, 2); }
    else px(q, col, X(0), Y(v), 2, 2);
  });
  return c;
}
function obStatsPage() {
  const H = games.orbeHist || [], fin = H.filter(h => !h.f), {pp, L, acc} = obProfile();
  const card = (t, ...k) => { const c = el('div', 'sysCard'); c.append(el('b', '', t), ...k); return c; }, row = (a, b) => { const r = el('div', 'obRow'); r.append(el('span', '', a), el('b', '', String(b))); return r; };
  const hint = t => el('span', 'hint', t), pct = v => v.toFixed(2) + ' %';
  if (!H.length) return [card('STATISTIQUES', hint('Joue une partie : tes statistiques apparaîtront ici.'))];
  const time = H.reduce((s, h) => s + (h.t || 0), 0), urs = fin.filter(h => h.ur > 0).map(h => h.ur), nG = g => fin.filter(h => h.g === g).length, last = fin.slice(-60);
  const R = depuis.obRank(pp), pps = obPPSeries(), rk = card('RANG', el('span', '', R.name + ' · ' + Math.round(pp) + ' pp' + (R.next ? ' · prochain rang : ' + R.next[1] + ' à ' + R.next[0] + ' pp' : '')));
  if (pps.length >= 2) rk.append(hint('Tes pp au fil des parties'), obChartCnv(pps, R.col, 0, Math.max(...pps, 1)));
  const md = depuis.obMedals(H), mg = el('div', 'obMedals');
  for (const m of md) { const t = el('div', 'obMedal' + (m.on ? '' : ' off')), tn = m.on ? depuis.OB_TIER[m.tiers.length > 1 ? m.tier - 1 : 2][0] : '';
    t.append(depuis.obBadge(m.col, m.tier, m.on), el('b', '', m.name + (tn ? ' · ' + tn : '')), hint(m.next != null ? 'prochain : ' + m.desc(m.next) : m.desc(m.tiers.at(-1)))); mg.append(t); }
  const out = [card('CARTE DE JOUEUR', ...obCardBox()), rk, card('MÉDAILLES · ' + md.filter(m => m.on).length + ' / ' + md.length, mg), card('PROFIL', row('Performance', Math.round(pp) + ' pp'), row('Précision', pct(acc)), row('Parties jouées', H.length), row('Parties finies', fin.length),
    row('Meilleur UR', urs.length ? Math.min(...urs) : '–'), row('SS · S · A', nG('SS') + ' · ' + nG('S') + ' · ' + nG('A')))];
  // les meilleures performances, comme sur un profil osu! : la pondération (100 %, 95 %, 90 %…), les étoiles, les mods, la note
  if (L.length) out.push(card('MEILLEURES PERFORMANCES', hint('Ta meilleure partie de chaque niveau : la 1re compte en entier, la 2e à 95 %, la 3e à 90 %…'),
    ...L.slice(0, 15).map((h, i) => { const r = row((i + 1) + '. ' + h.n + ' [' + h.df + ']' + (h.st ? ' ' + rhStarTxt(h.st) : '') + (h.m ? ' +' + h.m : ''), h.pp + ' pp → ' + Math.round(h.pp * .95 ** i) + ' · ' + pct(h.a)); r.lastChild.append(el('span', 'obG obG' + h.g, h.g));
      r.title = new Date(h.d).toLocaleDateString('fr-FR') + (h.c ? ' · combo ' + h.c + 'x' : '') + (h.F ? ' · FC' : ''); return r; })));
  // dans le temps : le profil (pp, précision, rang) à la fin de chaque jour, sur 30 jours ; le meilleur progrès de la semaine
  const day0 = new Date(); day0.setHours(0, 0, 0, 0); const D = 864e5, ends = Array.from({length: 30}, (_, i) => +day0 - (28 - i) * D);
  const tl = obTimeline(H, ends);
  if (fin.length >= 2) {
    const wk = tl.gains.filter(x => x.h.d >= +day0 - 6 * D).sort((a, b) => b.g - a.g)[0], r0 = depuis.obRank(tl.pp[0]).name, r1 = R.name;
    out.push(card('DANS LE TEMPS', hint('Tes pp à la fin de chaque jour (30 jours)'), obChartCnv(tl.pp, R.col, Math.min(...tl.pp) * .95, Math.max(...tl.pp, 1)),
      hint('Ta précision (pondérée comme le profil)'), obChartCnv(tl.acc, '#3fe0ff', Math.min(...tl.acc.filter(v => v > 0), 100) - .5, 100),
      row('Rang', r0 === r1 ? r1 + ' depuis 30 jours' : r0 + ' il y a 30 jours → ' + r1), row('Cette semaine', (tl.pp.at(-1) - tl.pp.at(-8) >= 0 ? '+' : '') + Math.round(tl.pp.at(-1) - tl.pp.at(-8)) + ' pp'),
      row('Meilleur progrès de la semaine', wk && wk.g > .5 ? wk.h.n + ' [' + wk.h.df + '] : +' + Math.round(wk.g) + ' pp' : '–')));
  }
  if (last.length >= 2) out.push(card('AU FIL DES PARTIES', hint('Précision des 60 dernières parties finies'), obChartCnv(last.map(h => h.a), '#3fe0ff', Math.min(...last.map(h => h.a)) - 1, 100),
    hint('UR : plus il est bas, plus tu es régulier'), obChartCnv(last.map(h => h.ur), '#ffd84a', 0, Math.max(...last.map(h => h.ur), 100))));
  // par style de map et par étoiles : le nombre de parties, la précision moyenne, les pp moyens (parties finies)
  const group = f => { const m = new Map(); for (const h of fin) { const k = f(h); if (k == null) continue; const o = m.get(k) || {n: 0, a: 0, p: 0}; o.n++; o.a += h.a; o.p += h.pp || 0; m.set(k, o); } return m; };
  const line = (k, o) => row(k, o.n + ' partie' + (o.n > 1 ? 's' : '') + ' · ' + pct(o.a / o.n) + ' · ' + Math.round(o.p / o.n) + ' pp');
  const bySt = group(obHistStyle), byS = group(h => h.st ? Math.min(7, Math.floor(h.st)) : null);
  if (fin.length) out.push(card('PAR STYLE ET DIFFICULTÉ', hint('Par style de map'), ...[...bySt].sort((a, b) => b[1].n - a[1].n).map(([k, o]) => line(k, o)),
    hint('Par étoiles'), ...[...byS].sort((a, b) => a[0] - b[0]).map(([k, o]) => line(k >= 7 ? '7 ★ et plus' : k + ' à ' + (k + 1) + ' ★', o))));
  // le temps de jeu et l'activité : le calendrier des parties (13 semaines), les clics, le combo, les mods préférés
  const mods = new Map(); for (const h of H) for (const m of (h.m || '').match(/../g) || []) mods.set(m, (mods.get(m) || 0) + 1);
  const cl = H.reduce((s, h) => s + (h.cl || 0), 0), act = new Set(H.map(h => new Date(h.d).toDateString())).size;
  out.push(card('TEMPS DE JEU ET ACTIVITÉ', hint('Tes parties par jour, les 13 dernières semaines'), obCalendar(H),
    row('Temps de jeu', Math.floor(time / 3600) + ' h ' + String(Math.floor(time % 3600 / 60)).padStart(2, '0') + ' min'), row('Jours joués', act), row('Clics', cl ? depuis.obNum(cl) : '–'),
    row('Meilleur combo', H.reduce((m, h) => Math.max(m, h.c || 0), 0) + 'x'), row('Mods préférés', mods.size ? [...mods].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m, n]) => m + ' (' + n + ')').join(' · ') : 'aucun')));
  const cnt = new Map(); for (const h of H) { const k = h.n + ' · ' + h.df, o = cnt.get(k) || {n: 0, s: 0}; o.n++; o.s = Math.max(o.s, h.s); cnt.set(k, o); }
  out.push(card('NIVEAUX PRÉFÉRÉS', ...[...cnt].sort((a, b) => b[1].n - a[1].n).slice(0, 5).map(([k, o]) => row(k, o.n + ' parties · ' + depuis.obNum(o.s)))));
  return out;
}
// le profil rejoué partie après partie : les pp et la précision à chaque fin de jour (ends), et ce que chaque partie a ajouté aux pp du profil
function obTimeline(H, ends) {
  const best = new Map(), prof = () => { const L = [...best.values()].sort((a, b) => b.pp - a.pp), w = L.map((_, i) => .95 ** i), sw = w.reduce((a, b) => a + b, 0);
    return [L.reduce((s, h, i) => s + h.pp * w[i], 0) + 416.67 * (1 - .9994 ** best.size), sw ? L.reduce((s, h, i) => s + h.a * w[i], 0) / sw : 0]; };
  const pp = [], acc = [], gains = [], wk = ends.at(-1) - 7 * 864e5; let j = 0, cur = [0, 0];
  for (const h of [...H].sort((a, b) => a.d - b.d)) {
    while (j < ends.length && h.d >= ends[j]) { pp.push(cur[0]); acc.push(cur[1]); j++; }
    if (h.f || !(h.pp > (best.get(h.k)?.pp || 0))) continue;
    best.set(h.k, h); const before = cur[0]; cur = prof(); if (h.d >= wk) gains.push({h, g: cur[0] - before});
  }
  while (j < ends.length) { pp.push(cur[0]); acc.push(cur[1]); j++; }
  return {pp, acc, gains};
}
{ const h = (d, k, p, a, f = 0) => ({d, k, pp: p, a, f}), T = obTimeline([h(5, 'a', 100, 90), h(15, 'b', 50, 100), h(16, 'a', 80, 99), h(25, 'a', 120, 95, 1), h(26, 'a', 150, 96)], [10, 20, 30]);
  console.assert(T.pp.length === 3 && Math.round(T.pp[0]) === 100 && Math.round(T.pp[1]) === 148 && Math.round(T.pp[2]) === 198 && T.gains.length === 3 && Math.round(T.gains[2].g) === 50, 'obTimeline', T); }
// le style d'une partie : enregistré depuis la 1.3.5 ; avant, retrouvé depuis la chanson (ou le style choisi pour sa variante)
function obHistStyle(h) {
  if (h.sy) return h.sy; if (/^osu/.test(h.k)) return 'osu!';
  const v = /-([^-~]+)$/.exec(h.k); if (v && OB_STYLES.some(x => x.name === v[1])) return v[1];
  const m = /^rh(\d+)/.exec(h.k), i = m ? RH_SONG_AT(+m[1]) : -1; return i >= 0 ? obStyle(depuis.obLen(i)).name : 'Tes musiques';
}
function obCalendar(H) {  // un carré par jour (13 semaines, lundi en haut), plus clair les jours où tu as beaucoup joué
  const n = new Map(); for (const h of H) { const k = new Date(h.d).toDateString(); n.set(k, (n.get(k) || 0) + 1); }
  const c = el('canvas', 'obChartC'), w = 300, hh = 64, q = c.getContext('2d'); c.width = w; c.height = hh; q.imageSmoothingEnabled = false; px(q, '#0a0814', 0, 0, w, hh);
  const t = new Date(); t.setHours(0, 0, 0, 0); const wd = (t.getDay() + 6) % 7, start = new Date(t), max = Math.max(1, ...n.values()); start.setDate(t.getDate() - wd - 12 * 7);
  const C = ['#1a1430', '#1e4a5a', '#2a7a8a', '#3fb0c8', '#3fe0ff'];
  for (let k = 0; k < 13 * 7; k++) { const d = new Date(start); d.setDate(start.getDate() + k); if (d > t) break; const v = n.get(d.toDateString()) || 0;
    px(q, C[v ? 1 + Math.min(3, Math.floor(v / max * 3.99)) : 0], 6 + Math.floor(k / 7) * 22, 4 + (k % 7) * 8, 20, 7); }
  return c;
}

  return {obPP, obProfile, obPage, obStatsPage, obHistStyle};
}
