// Les règles d'une partie : mods en jeu, vie, combo, jugements, glissières, toupies, sons des notes, pause et reprise, pilote automatique. Sorti de legacy.js.
import { OB, obClamp, obToB, obStarsX, obBall, obEnd, obVarStyle } from './carte.js';
import { seeded } from './engine/songs.js';

export function makePartie(depuis) {
  const {etat, obMod, rhNow, rhTime, rhLatency, obTarget, obRandom, obStack, obPpPlan, obOskSfx, rhPlayKit, obWin, $, obRpStep, rhMissed, obRecFrame, obOskOn, obOskHas, rhHit, rhKitMake, OSK_HS, obSrc, rhSelect, rhBegin, rhFull} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obLock

// les mods qui bougent ou transforment les objets : un décalage n.dx/n.dy (qui compte aussi pour viser), une taille et une rotation pour le dessin ;
// tout revient à zéro au bon moment, sauf Aimanté et Repoussé qui déplacent vraiment l'orbe
const OB_MOVE = ['TR', 'WG', 'MG', 'RP', 'SI', 'GR', 'DF', 'DP'];
function obModFx(now, dt) {
  if (!OB_MOVE.some(m => etat.obModSet.has(m))) return;
  const cx = OB.PW / 2, cy = OB.PH / 2, mx = etat.rh.cx - OB.X0, my = etat.rh.cy - OB.Y0;
  for (const n of etat.rh.notes) {
    if (n.t - now > etat.rh.pre) break; if (n.kind === 'spin' || n.judged) continue;
    const u = obClamp((n.t - now) / etat.rh.pre, 0, 1), bx = n.x, by = n.y; let dx = 0, dy = 0, sc = 1, rot = 0;
    if (obMod('TR')) { const a = u * Math.PI, ox = bx - cx, oy = by - cy; dx = ox * Math.cos(a) - oy * Math.sin(a) - ox; dy = ox * Math.sin(a) + oy * Math.cos(a) - oy; }
    if (obMod('WG')) { const k = Math.min(1, u * 3) * 7; dx += Math.sin(now * 9 + n.t * 13) * k; dy += Math.cos(now * 7 + n.t * 17) * k; }
    if (obMod('DP')) { dx += (cx - bx) * .7 * u; dy += (cy - by) * .7 * u; sc = 1 - .75 * u; }
    if (obMod('SI')) { sc = 1 - u; rot = u * 3 * Math.PI; }
    if (obMod('GR')) sc = .5 + .5 * (1 - u);
    if (obMod('DF')) sc = 1 + u;
    if ((obMod('MG') || obMod('RP')) && now < n.t) { n.mx ??= 0; n.my ??= 0; const ex = mx - (bx + n.mx), ey = my - (by + n.my), d = Math.hypot(ex, ey) || 1;
      if (obMod('MG')) { const k = Math.min(1, dt * 1.5); n.mx += ex * k; n.my += ey * k; }
      else if (d < etat.rh.r * 4) { const k = (etat.rh.r * 4 - d) * dt * 4 / d; n.mx = obClamp(bx + n.mx - ex * k, etat.rh.r, OB.PW - etat.rh.r) - bx; n.my = obClamp(by + n.my - ey * k, etat.rh.r, OB.PH - etat.rh.r) - by; } }
    if (n.mx) { dx += n.mx; dy += n.my; }
    n.dx = dx; n.dy = dy; n.sc = sc; n.rot = rot;
  }
}
const obNoteTf = (T, n) => { const dx = n.dx || 0, dy = n.dy || 0, sc = n.sc ?? 1, rot = n.rot || 0; if (!dx && !dy && sc === 1 && !rot) return false;
  const x = OB.X0 + n.x, y = OB.Y0 + n.y; T.save(); T.translate(x + dx, y + dy); if (rot) T.rotate(rot); if (sc !== 1) T.scale(sc, sc); T.translate(-x, -y); return true; };
// Tonneau : le terrain tourne d'un tour par minute ; pour viser, le curseur est ramené dans le terrain non tourné le temps du calcul
const obBrA = () => etat.obModSet.has('BR') && etat.rh?.mode !== 'ready' ? rhNow() * Math.PI / 30 : 0;
function obFieldCur(fn) {
  const a = obBrA(); if (!a) return fn();
  const cx = OB.X0 + OB.PW / 2, cy = OB.Y0 + OB.PH / 2, rot = (x, y, b) => [cx + (x - cx) * Math.cos(b) - (y - cy) * Math.sin(b), cy + (x - cx) * Math.sin(b) + (y - cy) * Math.cos(b)];
  const rx = etat.rh.cx, ry = etat.rh.cy, [sx, sy] = rot(rx, ry, -a); etat.rh.cx = sx; etat.rh.cy = sy;
  try { return fn(); } finally { if (etat.rh.cx === sx && etat.rh.cy === sy) { etat.rh.cx = rx; etat.rh.cy = ry; } else [etat.rh.cx, etat.rh.cy] = rot(etat.rh.cx, etat.rh.cy, a); }  // Auto a bougé le curseur : remis dans l'écran tourné
}
const obApK = u => { u = obClamp(u, 0, 1); return obMod('AD') ? 1 + 7 * u * u : 1 + 3 * u; };  // la taille du cercle d'approche (Approche différente : de bien plus loin, plus vite à la fin)
function obAccChk(w) {  // la précision en direct (Défi de précision) ; la vitesse adaptée suit tes frappes
  etat.rh.acN++; etat.rh.acS += {PARFAIT: 1, BIEN: 1 / 3, OK: 1 / 6}[w?.[1]] || 0;
  if (obMod('AS')) etat.rh.asR = obClamp(etat.rh.asR * (w?.[1] === 'PARFAIT' ? 1.01 : w ? .995 : .95), .5, 2);
  if (obMod('AC') && etat.rh.acN >= 10 && etat.rh.acS / etat.rh.acN < .9 && etat.rh.mode === 'play') obFail();
}
function obSetRate(r) {  // Accélération, Ralentissement, Vitesse adaptée : la vitesse change en pleine partie sans saut dans le temps
  const T = rhNow(); etat.rh.rate = r; etat.rh.pr = r; etat.rh.t0 = rhTime() - rhLatency() - T / r; try { etat.rh.src.playbackRate.setValueAtTime(r, etat.rhCtx.currentTime); } catch {}
}
function obPrep() {
  const ns = etat.rh.notes, r = etat.rh.r, beat = (etat.rh.c.step || .125) * 4, b0 = etat.rh.c.beat0 || 0;
  if (obMod('HR')) for (const n of ns) { n.y = OB.PH - n.y; if (n.pts) n.pts = n.pts.map(([x, y, l]) => [x, OB.PH - y, l]); }
  if (obMod('MR')) for (const n of ns) { n.x = OB.PW - n.x; if (n.pts) n.pts = n.pts.map(([x, y, l]) => [OB.PW - x, y, l]); }
  if (obMod('TP')) obTarget(ns); else if (obMod('RD')) obRandom(ns);
  if (obMod('SY')) for (const n of ns) { const f = ((obToB(etat.rh.c, n.t) % 1) + 1) % 1, at = d => Math.min(...Array.from({length: d + 1}, (_, k) => Math.abs(f - k / d))) < .03; n.col = [1, 2, 4, 8, 3, 6].findIndex(at); if (n.col < 0) n.col = 6; }
  etat.rh.maxL = etat.rh.pre; if (obMod('FR')) { let st = null; for (const n of ns) { if (n.combo === 1 || !st) st = n; n.L = n.t - st.t + etat.rh.pre; etat.rh.maxL = Math.max(etat.rh.maxL, n.L); } }
  // l'empilement d'osu! (les maps v6 et plus) : un orbe posé sur un autre encore à l'écran monte d'un cran vers le haut et la gauche
  for (const n of ns) { n.ox = n.x; n.oy = n.y; }
  obStack(ns, etat.rh.pre, etat.rh.info?.osu?.sl ?? .7);
  for (const n of ns) if (n.stack) { const d = n.stack * r * .1; n.x -= d; n.y -= d; if (n.pts) n.pts = n.pts.map(([x, y, l]) => [x - d, y - d, l]); }
  for (const n of ns) {
    const bi = obToB(etat.rh.c, n.t), k = Math.round(bi);
    // clap sur la caisse claire (sinon sur les temps 2 et 4), cymbale sur un accent du refrain ou d'un début de mesure, sifflet sur les glissières
    n.cl = n.snd ? n.snd === 'snare' : Math.abs(bi - k) < .08 && k % 2 === 1; n.fin = (n.acc || 0) > .85 && (n.kiai || Math.abs(bi / 4 - Math.round(bi / 4)) < .02); n.wh = n.kind === 'slide' && !n.cl;
    if (n.hs != null) { n.cl = !!(n.hs & 8); n.fin = !!(n.hs & 4); n.wh = !!(n.hs & 2); }
    if (n.kind !== 'slide') continue;
    const parts = [], per = n.len / n.reps;  // les retours et le bout, puis un tic par temps
    for (let j = 1; j <= n.reps; j++) parts.push({t: n.t + per * j, kind: j < n.reps ? 'rep' : 'end'});
    for (let t = n.t + beat; t < n.t + n.len - .01; t += beat) if (!parts.some(p => Math.abs(p.t - t) < .01)) parts.push({t, kind: 'tick'});
    n.parts = parts.sort((a, b) => a.t - b.t); n.pi = 0;
  }
  etat.rh.breaks = []; let end = -1e9;  // les pauses du morceau : 5 secondes ou plus sans rien à frapper
  ns.forEach((n, i) => { if (i && n.t - end >= 5) etat.rh.breaks.push({s: end + .6, e: n.t - etat.rh.pre - .3}); end = Math.max(end, n.t + (n.len || 0)); });
  etat.rh.breaks = etat.rh.breaks.filter(b => b.e - b.s >= 2.5);
  etat.rh.first = ns[0]?.t ?? 0; etat.rh.lastEnd = end; etat.rh.skipTo = etat.rh.first > 6 ? etat.rh.first - Math.max(2, etat.rh.pre + 1) : 0;
  const drain = Math.max(1, etat.rh.lastEnd - etat.rh.first - etat.rh.breaks.reduce((a, b) => a + b.e - b.s, 0));
  etat.rh.dm = Math.max(1, Math.round((etat.rh.ob.hp + etat.rh.ob.cs + etat.rh.ob.od + obClamp(ns.length / drain * 8, 0, 16)) / 38 * 5));
  etat.rh.sx = obStarsX(ns.map(n => ({...n, r})), etat.rh.ob.od, etat.rh.rate, {cs: etat.rh.info?.osu ? etat.rh.ob.cs : undefined, ar: etat.rh.ob.ar, beat: beat * 1000, mods: etat.rh.mods.match(/../g) || []}); etat.rh.stars = etat.rh.sx.stars;  // les étoiles avec les mods (taille, OD, vitesse)
  etat.rh.fc = ns.reduce((a, n) => a + 1 + (n.parts?.length || 0), 0);  // le combo d'une partie parfaite
  obPpPlan(ns, r, beat);
}
const obBreak = now => etat.rh.breaks?.find(b => now >= b.s && now <= b.e);
// la vie : elle baisse toute seule pendant qu'on joue, remonte à chaque frappe, chute à chaque raté ; vide, la partie est perdue (sauf NF)
const obGain = () => .055 * (1 - etat.rh.ob.hp / 14) + .02;
function obHp(d) { etat.rh.hp = obClamp(etat.rh.hp + d, 0, 1); if (etat.rh.hp <= 0 && !obMod('NF') && etat.rh.mode === 'play') obFail(); }
function obFail() {
  etat.rh.failed = true; etat.rh.failNow = rhNow(); etat.rh.mode = 'fail'; etat.rh.failAt = performance.now(); obLoop('slide', false); obLoop('spin', false); if (!obOskSfx('failsound', .6)) rhPlayKit(10, .5);
  try { const t = etat.rhCtx.currentTime; etat.rh.src.playbackRate.setValueAtTime(etat.rh.pr, t); etat.rh.src.playbackRate.linearRampToValueAtTime(etat.rh.pr * .25, t + 1.2); } catch {}  // la musique ralentit et descend
}
const obCombo = () => { etat.rh.combo++; etat.rh.maxCombo = Math.max(etat.rh.maxCombo, etat.rh.combo); };
// le jeu, à chaque image de l'écran (144 images par seconde sur un écran à 144 Hz) : ratés, glissières, toupies, vie
function obLogic(now) {
  const dt = obClamp(now - (etat.rh.lastNow ?? now), 0, .1), late = obWin().at(-1)[0] / etat.rh.pk; etat.rh.lastNow = now; etat.rh.sliding = false; etat.rh.spinning = 0;
  if (obMod('AT') || obMod('AP')) obAutoPos(now);  // le curseur bouge tout seul
  obModFx(now, dt);
  if (obMod('WU') || obMod('WD') || obMod('AS')) { const p = obClamp((now - etat.rh.first) / Math.max(1, etat.rh.lastEnd - etat.rh.first), 0, 1), r = obMod('WU') ? 1 + ((+$('obWuRate').value || 150) / 100 - 1) * p : obMod('WD') ? 1 - (1 - (+$('obWdRate').value || 75) / 100) * p : etat.rh.asR; if (Math.abs(r - etat.rh.rate) > .004) obSetRate(r); }
  if (obMod('MU')) { if (etat.rh.muG) etat.rh.muG.gain.value = Math.min(1, etat.rh.combo / 100); const b = Math.floor(obToB(etat.rh.c, now)); if (b !== etat.rh.muB && now > etat.rh.first - 1 && now < etat.rh.lastEnd) { etat.rh.muB = b; obPlay('tick'); } }
  if (etat.rh.replay) obRpStep(now);  // un replay : le curseur et les frappes enregistrés
  if (obMod('AT') || obMod('RX')) {  // Auto frappe pile au bon moment ; Relax frappe dès que le curseur est sur l'orbe à son moment ; les deux tiennent glissières et toupies
    const n = etat.rh.notes.find(n => !n.judged && n.kind !== 'spin');
    if (n && now >= n.t && (obMod('AT') || Math.hypot(etat.rh.cx - OB.X0 - n.x - (n.dx || 0), etat.rh.cy - OB.Y0 - n.y - (n.dy || 0)) <= etat.rh.r * 1.15)) {
      if (obMod('AT')) { etat.rh.cx = OB.X0 + n.x + (n.dx || 0); etat.rh.cy = OB.Y0 + n.y + (n.dy || 0); etat.rh.kc.K1++; }
      obClick(obMod('AT') ? (now - n.t) / etat.rh.rate : 0);
    }
    if (etat.rh.notes.some(m => m.kind !== 'circle' && now >= m.t && now < m.t + m.len)) etat.rh.keys.add('auto'); else etat.rh.keys.delete('auto');
  }
  if (!obBreak(now) && now > etat.rh.first - 1 && now < etat.rh.lastEnd) obHp(-(.006 + etat.rh.ob.hp * .0035) * dt);
  if (now - etat.rh.hpT >= .5) { etat.rh.hpT = now; etat.rh.hpHist.push([now, etat.rh.hp]); }
  for (const n of etat.rh.notes) {
    if (n.t > now + 1 || etat.rh.mode !== 'play') break;
    if (n.kind === 'spin') { obSpin(n, now, dt); continue; }
    if (!n.judged && now - n.t > late) { rhMissed(n); obJudge(n, null); }
    if (n.kind === 'slide' && !n.done && now >= n.t) obSlider(n, now);
  }
  if (etat.rh.rec) obRecFrame(now);
  const on = etat.rh.mode === 'play'; obLoop('slide', on && etat.rh.sliding); obLoop('spin', on && etat.rh.spinning > 0, .6 + Math.min(etat.rh.spinning, 480) / 400);
}
// une glissière : bouton enfoncé et curseur sur la boule ; le cercle de suivi, une fois pris, est 2,4 fois plus grand (on peut s'écarter un peu).
// Chaque tic et chaque retour suivis gardent le combo (raté : il casse) ; le bout se juge un peu avant la fin, comme dans osu!
const obTk = i => { (etat.rh.tk ??= [0, 0, 0, 0])[i]++; };  // [tics suivis, tics jugés, bouts suivis, bouts jugés] : la précision de lazer
function obSlider(n, now) {
  const [bx, by] = obBall(n, Math.min(now, n.t + n.len)), d = Math.hypot(etat.rh.cx - OB.X0 - bx - (n.dx || 0), etat.rh.cy - OB.Y0 - by - (n.dy || 0)), trk = etat.rh.keys.size > 0 && d <= etat.rh.r * (n.trk ? 2.4 : 1.05);
  if (trk !== !!n.trk) { n.trk = trk; n.trkAt = performance.now(); }
  if (obMod('ST') && !trk && n.wasTrk && now > n.t && !n.done) {  // Suivi strict : lâchée en route, la glissière est ratée
    for (const p of n.parts.slice(n.pi)) obTk(p.kind === 'end' ? 3 : 1);  // le reste de la glissière : raté dans la précision
    n.done = true; n.pi = n.parts.length; etat.rh.combo = 0; obPop(bx, by, 'X', '#ff4a5a', 8, true, obOskOn() && obOskHas('hit0') ? 'hit0' : null); obHp(-(.04 + etat.rh.ob.hp * .015)); if ((obMod('SD') || obMod('PF')) && etat.rh.mode === 'play') obFail(); return;
  }
  if (trk) n.wasTrk = true;
  if (trk) etat.rh.sliding = true;
  while (n.pi < n.parts.length && now >= n.parts[n.pi].t - (n.parts[n.pi].kind === 'end' ? .036 : 0)) {
    const p = n.parts[n.pi++], [x, y] = obBall(n, p.t), k = p.kind === 'end' ? 2 : 0; obTk(k + 1); if (n.trk) obTk(k);
    if (p.kind === 'end') { if (n.trk) { etat.rh.score += 30; obCombo(); obHp(obGain() * .4); obHs(n, 'end'); obBurst(x, y, OB.COLS[n.col], 8); } n.done = true; n.trk = false; continue; }
    if (n.trk) { etat.rh.score += p.kind === 'tick' ? 10 : 30; obCombo(); obHp(obGain() * (p.kind === 'tick' ? .2 : .4)); if (p.kind === 'tick') obPlay('tick'); else obHs(n, 'rep'); }
    else if (obMod('CL')) obHp(-.01);  // Classique : un tic raté ne casse pas le combo
    else { etat.rh.combo = 0; obPop(x, y, 'X', '#ff4a5a', 8, true, obOskOn() && obOskHas('hit0') ? 'hit0' : null); obHp(-(.02 + etat.rh.ob.hp * .006)); if ((obMod('SD') || obMod('PF')) && etat.rh.mode === 'play') obFail(); }
  }
}
function obBurst() {}  // plus d'étincelles en pixels : le jeu garde le style d'osu!
function obPop(x, y, text, col, size = 6, fall = false, hit) { const T = hit && etat.obOsk && etat.obOsk === etat.obLisse ? 48 : 28; etat.rh.pops.push({x: OB.X0 + x, y: OB.Y0 + y, text, col, t: T, t0: T, size, fall, hit, rot: (Math.random() - .5) * 1.2}); }
// le jugement affiché comme dans osu! : rien pour un 300 (juste l'éclat), « 100 », « 50 », et un X rouge qui tombe pour un raté
function obJudge(n, w) {
  const [x, y] = n.kind === 'spin' ? [OB.PW / 2, OB.PH / 2 + 30] : [n.x, n.y], lab = w ? {PARFAIT: '', BIEN: '100', OK: '50'}[w[1]] : 'X';
  // la fin d'un combo (osu!) : tout en 300, « geki » ; sans 50 ni raté, « katu »
  const C = etat.rh.cmb ??= {g: true, k: true}; if (n.combo === 1) { C.g = true; C.k = true; } if (!w || w[1] !== 'PARFAIT') C.g = false; if (!w || w[1] === 'OK') C.k = false;
  const nx = etat.rh.notes[etat.rh.notes.indexOf(n) + 1], last = !nx || nx.combo === 1;
  const hit = !w ? 'hit0' : w[1] === 'OK' ? 'hit50' : w[1] === 'BIEN' ? (last && C.k ? 'hit100k' : 'hit100') : last && C.g ? 'hit300g' : last && C.k ? 'hit300k' : 'hit300';
  const skinHit = obOskOn() && (obOskHas(hit) || obOskHas(hit.replace(/[gk]$/, ''))) ? (obOskHas(hit) ? hit : hit.replace(/[gk]$/, '')) : null;
  if (lab || skinHit) obPop(x, y, lab || '', !w ? '#ff4a5a' : w[1] === 'BIEN' ? '#7ee07a' : '#ffb04a', w ? 8 : 16, !w, skinHit);
  if (w) obBurst(x, y, OB.COLS[n.col], w[1] === 'PARFAIT' ? 12 : 7);
}
// un clic (souris ou touche) : sur le premier orbe pas encore touché qui se trouve sous le curseur.
// ago : il y a combien de temps le clic a eu lieu (l'heure de l'évènement, pas celle où le code le reçoit)
function obClick(ago = 0) {
  const now = rhNow() - ago * (etat.rh.rate || 1), L = etat.rh.notes.filter(n => !n.judged && n.kind !== 'spin' && n.t - now <= etat.rh.pre);
  const i = L.findIndex(n => Math.hypot(etat.rh.cx - OB.X0 - n.x - (n.dx || 0), etat.rh.cy - OB.Y0 - n.y - (n.dy || 0)) <= etat.rh.r * 1.15), n = L[i]; if (!n) return;  // pas encore là, ou clic à côté : rien
  // l'ordre de lazer : un orbe se touche dès que l'heure du précédent est passée (les précédents oubliés sont alors ratés), sinon il tremble
  if (i && now < L[i - 1].t) { n.shake = 10; return; }
  if (n.t - now > .4) { etat.rh.shake = 10; n.shake = 10; return; }  // beaucoup trop tôt (plus de 400 ms, comme lazer) : l'orbe tremble ; plus près, hors des fenêtres : raté
  for (const q of L.slice(0, i)) { rhMissed(q); obJudge(q, null); }
  const w = rhHit(n, (now - n.t) * etat.rh.pk); obJudge(n, w); if (w) { n.hitAt = now; obAimRec(n); }
}
function obAimRec(n) {  // le mouvement : du bout de l'objet d'avant vers celui-ci (rien pour un orbe empilé ou après une toupie)
  const i = etat.rh.notes.indexOf(n), p = etat.rh.notes[i - 1]; if (!p || p.kind === 'spin') return;
  const [fx, fy] = obEnd(p), dx = n.x - fx, dy = n.y - fy, L = Math.hypot(dx, dy); if (L < etat.rh.r * 1.5) return;
  const ex = etat.rh.cx - OB.X0 - n.x, ey = etat.rh.cy - OB.Y0 - n.y; (etat.rh.aim ??= []).push([(ex * dx + ey * dy) / L / etat.rh.r, (ey * dx - ex * dy) / L / etat.rh.r]);
}
function obPress(src, down, ago = 0) {
  if (etat.rh?.gm && etat.rh.gm !== 'orbe') return;  // Rythme et Tambour : leurs propres touches (src/modes.js)
  if (etat.rh?.replay && !etat.obRpIn) return;  // pendant un replay, tes clics ne comptent pas
  if (etat.rh?.rec && etat.rh.mode === 'play') etat.rh.rec.e.push([Math.round((rhNow() - ago * (etat.rh.rate || 1)) * 1000), src, down ? 1 : 0]);
  if (!down) return void etat.rh?.keys?.delete(src);
  if (etat.rhCtx?.state === 'suspended') etat.rhCtx.resume();  // le son se réveille au premier appui (dans le bac à sable de NeoDex aussi)
  if (etat.rh?.mode === 'play' && $('obNoMouse').value === '1' && (src === 'm0' || src === 'm2')) return;  // boutons de la souris désactivés
  if (etat.rh?.mode === 'play' && $('obRipple').value === '1') (etat.rh.rip ??= []).push([etat.rh.cx, etat.rh.cy, performance.now()]);  // lâchée même hors partie (pendant la pause) : sinon elle resterait enfoncée
  if (etat.rh?.mode !== 'play' || etat.rh.keys.has(src) || obMod('AT')) return;
  const brk = obBreak(rhNow()); if (obMod('AL') && src === etat.rh.alLast && !brk) return; if (obMod('SG')) { if (etat.rh.sgSrc && src !== etat.rh.sgSrc && !brk) return; etat.rh.sgSrc = src; }  // Alterné, Une touche
  etat.rh.alLast = src; etat.rh.keys.add(src);
  const kn = src === 'm0' ? 'M1' : src === 'm2' ? 'M2' : src === OB.KEYS[0] || src === OB.KEYS[2] ? 'K1' : src === OB.KEYS[1] || src === OB.KEYS[3] ? 'K2' : null;
  if (kn) etat.rh.kc[kn]++; obFieldCur(() => obClick(ago));
}
// une toupie : bouton enfoncé, on tourne autour du centre (8 tours par seconde au plus) ; il faut environ 1,2 tour par seconde de toupie,
// chaque tour en plus rapporte 1000 points ; le compte-tours (RPM) s'affiche
function obSpin(n, now, dt) {
  if (n.judged || now < n.t) return;
  const ax = etat.rh.cx - OB.X0 - OB.PW / 2, ay = etat.rh.cy - OB.Y0 - OB.PH / 2, ang = Math.atan2(ay, ax); let add = 0;
  if (obMod('SO')) { add = 9.5 * Math.PI * dt / etat.rh.rate; n.spun = (n.spun || 0) + add; } else if (etat.rh.keys.size && n.la != null && Math.hypot(ax, ay) > 5) { const d = ((ang - n.la) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; add = Math.min(Math.abs(d), 16 * Math.PI * dt / etat.rh.rate + .02); n.spun = (n.spun || 0) + add; }
  n.la = ang;
  (n.rs ??= []).push([now, add]); while (n.rs.length && now - n.rs[0][0] > .5 * etat.rh.rate) n.rs.shift();
  n.rpm = n.rs.reduce((a, x) => a + x[1], 0) / (2 * Math.PI) * 120; if (n.rpm > 20 && now < n.t + n.len) etat.rh.spinning = n.rpm;
  const need = obNeed(n), extra = Math.floor(((n.spun || 0) - need) / (2 * Math.PI));
  if (!n.clear && (n.spun || 0) >= need) { n.clear = true; obPlay('clear'); }
  if (extra > (n.bonus || 0)) { n.bonus = extra; etat.rh.score += 1000; obPlay('bonus'); obPop(OB.PW / 2, OB.PH / 2 + 8, '+1000', '#ffd84a', 16); obHp(.02); }
  if (now < n.t + n.len) return;
  const f = need > 0 ? (n.spun || 0) / need : 1, w = f >= 1 ? obWin()[0] : f > .9 ? obWin()[1] : f > .75 ? obWin()[2] : null;
  if (w) { rhHit(n, w[0]); etat.rh.dts.pop(); } else rhMissed(n);  // pas d'écart de temps pour une toupie : rien pour le décalage auto
  obJudge(n, w);
}
const obDR = (v, a, b, c) => v > 5 ? b + (c - b) * (v - 5) / 5 : v < 5 ? b - (b - a) * (5 - v) / 5 : b;
const obNeed = n => Math.floor(n.len * .6 * obDR(etat.rh?.ob?.od ?? 5, 3, 5, 7.5)) * 2 * Math.PI;
// les sons : les hitsounds du jeu de sons choisi, joués au moment de la frappe ; les sons en boucle de la glissière suivie et de la toupie qui tourne
const obKits = [];
etat.obExtra = null;
const obSet = s => s === 5 ? obSet(0) : s === 4 ? etat.obOskU?.kit || null : s >= 0 && s <= 3 && etat.rhCtx ? (obKits[s] ??= (etat.rhKit ??= rhKitMake()).hs(s)) : null;
const obPlayBuf = (b, v, pan) => { if (etat.obCap) { if (b) etat.obCap.push([b, v]); return; } if (!etat.rhCtx || !etat.rhHs || !b) return; const s = etat.rhCtx.createBufferSource(), gn = etat.rhCtx.createGain(); s.buffer = b; gn.gain.value = v; s.connect(gn);
  if (pan && $('obPan').value !== '0') { const p = etat.rhCtx.createStereoPanner(); p.pan.value = obClamp(pan, -1, 1); gn.connect(p).connect(etat.rhHs); } else gn.connect(etat.rhHs); s.start(); };  // pan : -1 à gauche, 1 à droite
function obHs(n, part) {
  const v = +$('obHs').value, k = etat.rh.info && (obSet(v) || (v === 4 ? obSet(0) : null)); if (!k) return;  // sans niveau (la vérification au chargement) : en silence ; les sons du skin pas encore prêts : ceux d'Orbe
  const ks = v === 4 && etat.obOskU?.kits, a = v === 5 && n.as ? obSet(n.as - 1) : ks && n.as ? ks[n.as - 1] || k : k, s0 = v === 5 && n.ss ? obSet(n.ss - 1) : ks && n.ss ? ks[n.ss - 1] || k : k;
  // les sons de la map (son numéro de jeu, comme soft-hitclap2.wav) passent avant ; un son absent prend celui du skin, un son vide reste muet
  const M = n.ci && $('obMapHs').value !== '0' ? etat.rh.info.hs : null, pan = ((n.x ?? OB.PW / 2) / OB.PW - .5) * .8;
  const play = (set, i, b, vol) => { const m = M?.[['normal', 'soft', 'drum'][(set || 1) - 1] + '-' + OSK_HS[i] + (n.ci > 1 ? n.ci : '')]; if (m !== undefined) { if (m) obPlayBuf(m, vol, pan); } else obPlayBuf(b, vol, pan); };
  play(n.ss, 0, s0?.[0], .5); if (n.wh) play(n.as, 1, a?.[1], .25); if (part === 'head' && n.fin) play(n.as, 2, a?.[2], .3); if (part === 'head' && n.cl) play(n.as, 3, a?.[3], .35);
}
function obPlay(k) { if (!etat.rhCtx || !etat.rh.info) return; if (obOskSfx({tick: 'normal-slidertick', bonus: 'spinnerbonus'}[k] || '', k === 'tick' ? .3 : .45)) return; etat.obExtra ??= (etat.rhKit ??= rhKitMake()).extra(); obPlayBuf(etat.obExtra[{tick: 0, bonus: 1, clear: 2}[k]], k === 'tick' ? .3 : .45); }
const obLoopBufs = {};
function obLoopBuf(name) {  // le son du skin (null : il le veut muet) ; sans lui, rien pour la glissière et un bourdonnement pour la toupie. Le moteur natif prend le même
  const S = $('obHs').value === '4' && etat.obOskU?.buf, k = name === 'slide' ? 'normal-sliderslide' : 'spinnerspin'; if (S && k in S) return S[k];
  if (name === 'slide') return null;
  if (obLoopBufs[name]) return obLoopBufs[name];
  const sr = etat.rhCtx.sampleRate, n = Math.round(sr * .2), b = etat.rhCtx.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (2 * ((i * 300 / sr) % 1) - 1) * (.6 + .4 * Math.sin(2 * Math.PI * 5 * i / sr)) * .5;
  return obLoopBufs[name] = b;
}
function obLoop(name, on, rate = 1) {
  const L = etat.rh.loops ??= {};
  if (!on || !etat.rhCtx || !etat.rhHs) { if (L[name]) { try { L[name].stop(); } catch {} L[name] = null; } return; }
  const buf = L[name] ? null : obLoopBuf(name); if (!L[name] && !buf) return;
  if (!L[name]) { const s = etat.rhCtx.createBufferSource(), gn = etat.rhCtx.createGain(); s.buffer = buf; s.loop = true; gn.gain.value = name === 'slide' ? .16 : .12; s.connect(gn).connect(etat.rhHs); s.start(); L[name] = s; }
  L[name].playbackRate.value = rate;
}
// passer l'intro, recommencer, la pause
function obSkip() {
  const T = etat.rh.skipTo, at = etat.rhCtx.currentTime + .03; etat.rh.skipTo = 0;
  try { etat.rh.src.stop(); } catch {} etat.rh.src = obSrc(at, T); etat.rh.t0 = at - T / etat.rh.rate;
}
async function obRetry() {
  if (!etat.rh || etat.rh.retrying) return; etat.rh.retrying = true; obLoop('slide', false); obLoop('spin', false);
  await rhSelect(etat.rh.song, etat.rh.diff); if (etat.rh?.mode === 'ready') { rhBegin(1.5); depuis.obLock(); }
}
const OB_MENU = ['CONTINUER', 'RECOMMENCER', 'QUITTER'];
const obMenuAt = (x, y) => { for (let i = 0; i < 3; i++) if (Math.abs(x - etat.W / 2) <= 70 && y >= 92 + i * 30 && y <= 114 + i * 30) return i; return null; };
function obMenuDo(i) {
  if (i === 0) { rhFull(true); etat.rh.mode = 'resume'; }  // reprendre : d'abord cliquer sur le rond, là où était la souris
  else if (i === 1) obRetry();
  else { rhFull(false); rhSelect(etat.rh.song, etat.rh.diff); }
}
function obResumeTry() {
  if (Math.hypot(etat.rh.cx - etat.rh.pcx, etat.rh.cy - etat.rh.pcy) > etat.rh.r * 1.4) return;
  etat.rh.cx = etat.rh.pcx; etat.rh.cy = etat.rh.pcy; etat.rh.mode = 'play'; etat.rhCtx.resume(); depuis.obLock();
}
// la clé du niveau joué : une autre variante de la map a son propre classement
const obKey = () => etat.rh.info.key + (etat.rh.var ? '~' + etat.rh.var + (obVarStyle(etat.rh.info.key) ? '-' + obVarStyle(etat.rh.info.key) : '') : '');
// Auto et Pilote : le curseur va tout seul d'un orbe au suivant (en douceur), suit la boule des glissières, tourne sur les toupies (7 tours par seconde)
function obAutoPos(now) {
  const ns = etat.rh.notes; let i = etat.rh.ai || 0; while (i < ns.length - 1 && ns[i].t + (ns[i].len || 0) < now) i++; etat.rh.ai = i;
  const n = ns[i]; if (!n) return; let x, y;
  if (n.t <= now && n.kind === 'slide') [x, y] = obBall(n, now);
  else if (n.t <= now && n.kind === 'spin') { const a = (now - n.t) / etat.rh.rate * 2 * Math.PI * 7; x = OB.PW / 2 + Math.cos(a) * 30; y = OB.PH / 2 + Math.sin(a) * 30; }
  else if (n.t <= now) [x, y] = [n.x, n.y];
  else {
    const p = ns[i - 1], [fx, fy] = !p ? [OB.PW / 2, OB.PH / 2] : p.kind === 'spin' ? [OB.PW / 2 + 30, OB.PH / 2] : obEnd(p), t0 = p ? p.t + (p.len || 0) : n.t - 1;
    const f = obClamp((now - t0) / Math.max(.01, n.t - t0), 0, 1), e = f * f * (3 - 2 * f); x = fx + (n.x - fx) * e; y = fy + (n.y - fy) * e;
  }
  etat.rh.cx = OB.X0 + x; etat.rh.cy = OB.Y0 + y;
}

  return {obNoteTf, obBrA, obFieldCur, obApK, obAccChk, obPrep, obBreak, obGain, obHp, obFail, obLogic, obPress, obNeed, obSet, obPlayBuf, obHs, obPlay, obLoopBuf, obSkip, obRetry, OB_MENU, obMenuAt, obMenuDo, obResumeTry, obKey};
}
