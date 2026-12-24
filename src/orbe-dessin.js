// Le dessin d'une partie jouée dans Orbe : le terrain, les glissières, l'interface en jeu, la pause, l'échec, les résultats. Sorti de legacy.js.
import { OB, obEnd, obClamp, obBall, obToB } from './carte.js';

export function makeDessin(depuis) {
  const {etat, obFit, obMod, obFieldCur, obLogic, rhNow, obBreak, obOskOn, H, obBgPic, obSbDraw, $, obHi, cv, obBrA, obOskHas, obOskImg, obOskA, px, obHdFd, obNoteTf, obOskNote, pxFont, obSk, obApK, obRing, obOskSpin, obFlashCnv, rhScreens, obRetry, obHiEnd, obProf, obTube, obArrow, RHG, obShown, obModMult, obModMultOf, obNum, obPpLive, obWin, obOskSfx, obMark, obOskPauseOn, OB_MENU, rhCheckEnd, obDfName, rhStarTxt, obUi, rhCurve, clock, obLine, obNeed, PXK} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : obLocked

// le dessin, à chaque image de l'écran ; le jeu y avance aussi (obLogic) pour juger au plus près, même à 144 images par seconde
function obDraw() {
  const pT0 = performance.now(); etat.rhFrame++; obFit();
  if (etat.rh.mode !== 'play' && depuis.obLocked()) try { document.exitPointerLock(); } catch {}  // pause, fin de partie : la souris est rendue
  const live = ['play', 'pause', 'resume', 'fail'].includes(etat.rh.mode), r = etat.rh.r, pre = etat.rh.pre, X = OB.X0, Y = OB.Y0, hd = obMod('HD');
  if (etat.rh.mode === 'play') { obFieldCur(() => obLogic(rhNow())); etat.rh.pcx = etat.rh.cx; etat.rh.pcy = etat.rh.cy; }
  const now = !live ? -2 : etat.rh.mode === 'fail' ? etat.rh.failNow : rhNow(), brk = live && obBreak(now);
  if (etat.rh.combo > etat.rh.lastCombo) etat.rh.cPop = 6; etat.rh.lastCombo = etat.rh.combo; if (etat.rh.cPop) etat.rh.cPop--;
  if (live && obOskOn() && (etat.rh.info?.bg?.full || etat.obOsk === etat.obLisse)) etat.g.clearRect(0, 0, etat.W, H); else etat.g.drawImage(obBgPic(), 0, 0); obSbDraw(now, live);  // avec un skin, le fond de la map est posé net par obHi  // la vidéo et le storyboard de la map
  if (live) { etat.rh.dimA = +$('obDim').value / 100 * (brk && $('obBrk').value !== '0' ? .5 : 1); etat.g.fillStyle = 'rgba(0,0,0,' + etat.rh.dimA + ')'; etat.g.fillRect(0, 0, etat.W, H); }  // le fond assombri (moins pendant une pause du morceau)
  const K = live && obOskOn() ? obHi() : (etat.obHiC && !etat.obHiC.hidden && (etat.obHiC.hidden = true, cv.style.opacity = ''), null); if (K) etat.g.clearRect(0, 0, etat.W, H);  // un skin osu! : ses objets sur la couche nette
  const cine = etat.obModSet.has('CN'), br = live && !cine ? obBrA() : 0, bord = $('obBorder').value;
  if (live && !cine && bord !== '0') { const T = K || etat.g, x0 = X - etat.rh.r, y0 = Y - etat.rh.r, w0 = OB.PW + 2 * etat.rh.r, h0 = OB.PH + 2 * etat.rh.r, L = 14; T.strokeStyle = 'rgba(255,255,255,.4)'; T.lineWidth = .8; T.beginPath();  // le bord du terrain (Coins ou Complet)
    if (bord === '2') T.rect(x0, y0, w0, h0); else for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x0 + w0, y0, -1, 1], [x0, y0 + h0, 1, -1], [x0 + w0, y0 + h0, -1, -1]]) { T.moveTo(cx + dx * L, cy); T.lineTo(cx, cy); T.lineTo(cx, cy + dy * L); } T.stroke(); }  // Cinéma : ni objets, ni HUD, ni curseur
  if (br) for (const T of K ? [etat.g, K] : [etat.g]) { const cx = X + OB.PW / 2, cy = Y + OB.PH / 2; T.save(); T.translate(cx, cy); T.rotate(br); T.translate(-cx, -cy); }
  if (live && !cine) {
    // les orbes visibles, du plus lointain au plus proche (le prochain à toucher passe dessus) ; Image figée : tout le combo d'un coup
    const vis = []; for (const n of etat.rh.notes) { if (n.t - now > (etat.rh.maxL || pre)) break; if (n.t - now > (n.L || pre)) continue; if (n.t + (n.len || 0) + .3 < now) continue; vis.push(n); }
    // les points de suivi : du bout d'un orbe au suivant du même combo
    const fpK = K && obOskHas('followpoint') ? K : null;
    for (let i = 1; i < vis.length; i++) { const a = vis[i - 1], b = vis[i]; if (b.combo < 2 || a.kind === 'spin') continue; const [ax, ay] = obEnd(a), d = Math.hypot(b.x - ax, b.y - ay); if (d < r * 2.4) continue;
      if (fpK) { const ang = Math.atan2(b.y - ay, b.x - ax); for (let s = r * 1.5; s < d - r; s += r * .9) { const f = s / d, t = a.t + a.len + (b.t - a.t - a.len) * f; if (t < now - .05) continue;
        fpK.globalAlpha = obClamp(1 - (b.t - now - pre * .2) / pre, 0, 1) * obClamp((t - now + .2) / .2, 0, 1); obOskImg(fpK, obOskA('followpoint', now - (t - pre)), X + ax + (b.x - ax) * f, Y + ay + (b.y - ay) * f, r, null, ang); } fpK.globalAlpha = 1; continue; }
      for (let s = r + 4; s < d - r - 2; s += 7) { const f = s / d, t = a.t + a.len + (b.t - a.t - a.len) * f; if (t < now - .05) continue; etat.g.globalAlpha = obClamp(1 - (b.t - now - pre * .2) / pre, 0, 1) * .7; px(etat.g, '#c8c0f0', X + ax + (b.x - ax) * f - 1, Y + ay + (b.y - ay) * f - 1, 2, 2); } etat.g.globalAlpha = 1; }
    let spin = null;
    for (let i = vis.length - 1; i >= 0; i--) {
      const n = vis[i], col = OB.COLS[n.col], jx = n.shake ? (n.shake-- % 2 ? 1 : -1) : 0, after = now - n.t;
      // l'apparition comme dans osu! : en 0,4 s (moins si les orbes viennent très vite) ; caché (HD) : il s'efface avant le bon moment
      const fade = obHdFd(n) ? obClamp((now - (n.t - pre)) / (pre * .4), 0, 1) * obClamp(1 - (now - (n.t - pre * .6)) / (pre * .3), 0, 1) : obClamp((now - (n.t - (n.L || pre))) / (.4 * Math.min(1, pre / .45)), 0, 1);
      if (n.kind === 'spin') { spin = n; continue; }
      const tf = obNoteTf(K || etat.g, n);
      try {
      if (K) { obOskNote(K, n, now, after, fade, jx); continue; }
      if (n.kind === 'slide') obDrawSlider(n, now, after);
      const gone = n.judged && !n.missed;
      const bu = etat.obModSet.has('BU'), hd2 = bu ? .8 : .24;  // Bulles : l'orbe touché gonfle et monte doucement
      if (gone && n.hitAt != null && now - n.hitAt < hd2) {  // touché : l'orbe grossit et s'efface
        const k = (now - n.hitAt) / hd2, rr = Math.round(r * (1 + (bu ? 1.2 : .4) * k)); etat.g.globalAlpha = (bu ? .6 : .8) * (1 - k) * (hd ? .5 : 1); etat.g.drawImage(etat.rh.disc[n.col], Math.round(X + n.x - rr - 1), Math.round(Y + n.y - rr - 1 - (bu ? 16 * k : 0)), 2 * rr + 3, 2 * rr + 3); etat.g.globalAlpha = 1;
      }
      if (gone || (n.missed && after > .3)) continue;
      // l'orbe et son numéro ; le cercle d'approche part de 4 fois sa taille et se resserre jusqu'à lui au bon moment
      etat.g.globalAlpha = n.missed ? .45 * (1 - after / .3) : fade * .92; const x = Math.round(X + n.x) + jx, y = Math.round(Y + n.y);
      if (etat.g.globalAlpha > .01 && !etat.obModSet.has('TC')) { etat.g.drawImage(n.missed ? etat.rh.ghost : etat.rh.disc[n.col], x - r - 1, y - r - 1); pxFont(etat.g, String(n.combo), x, y + 4, obSk().num || '#ffffff', 8, 'center'); }
      if (!n.missed && after < 0 && !hd) { const ar = r * obApK(-after / pre); etat.g.globalAlpha = obClamp((now - (n.t - pre)) / (pre * .5), 0, 1) * .9; etat.g.drawImage(obRing(obSk().ap || col, ar), Math.round(x - ar - 1), Math.round(y - ar - 1)); }
      etat.g.globalAlpha = 1;
      } finally { if (tf) (K || etat.g).restore(); }
    }
    if (spin && !(K && obOskSpin(K, spin, now))) obDrawSpin(spin, now);
  }
  if (br) for (const T of K ? [etat.g, K] : [etat.g]) T.restore();
  if (live && etat.obModSet.has('BL') && !brk) { const hh = Math.round(H / 2 * (.12 + .6 * (1 - (etat.rh.hpD ?? etat.rh.hp)))); etat.g.fillStyle = '#05010b'; etat.g.fillRect(0, 0, etat.W, hh); etat.g.fillRect(0, H - hh, etat.W, hh); }  // Stores
  etat.rh.nsA = etat.obModSet.has('NS') && !brk ? obClamp(1 - etat.rh.combo / 10, 0, 1) : 1; etat.rh.bm = etat.obModSet.has('BM') ? 1 + Math.min(etat.rh.combo, 100) / 100 : 1;  // Sans viseur, Éclosion
  for (const p of etat.rh.sparks) { etat.g.globalAlpha = p.life / 18; px(etat.g, p.col, p.x, p.y, 2, 2); } etat.g.globalAlpha = 1;
  for (const p of etat.rh.pops) {  // « 100 », « 50 » qui sautillent ; le X d'un raté qui tombe
    if (K && p.hit && obOskHas(p.hit) && p.t0 === 48) {  // le skin lisse : les jugements de lazer (100 et 50 qui gonflent puis s'effacent, le X qui grossit, tombe et tourne)
      const age = (48 - p.t) / 60, miss = p.hit === 'hit0', k = miss ? (age < .1 ? 1.6 - 6 * age : 1) : 1 + .2 * Math.sin(Math.min(1, age / .16) * Math.PI);
      K.globalAlpha = age > .55 ? Math.max(0, 1 - (age - .55) / .25) : Math.min(1, age * 20); obOskImg(K, p.hit, p.x, p.y + (miss ? age * age * 70 : -age * 5), etat.rh.r * k, null, miss ? p.rot * Math.min(1, age * 2) : 0); K.globalAlpha = 1; continue; }
    if (K && p.hit && obOskHas(p.hit)) { const age = (28 - p.t) / 60, k = p.hit === 'hit0' ? 1 : age < .1 ? .6 + 4 * age : 1, img = obOskA(p.hit, age, true);
      K.globalAlpha = Math.min(1, p.t / 10); obOskImg(K, img, p.x, p.y + (p.fall ? age * 20 : 0), etat.rh.r * k, null, p.fall ? age * .5 : 0); K.globalAlpha = 1; continue; }
    const k = 28 - p.t, dy = p.fall ? k * .7 : -Math.min(k, 4) + (k > 4 ? 2 : 0);
    etat.g.globalAlpha = Math.min(1, p.t / 10); pxFont(etat.g, p.text, p.x, p.y + (p.size > 11 ? 7 : 4) + dy, p.col, p.size || 6, 'center');
  } etat.g.globalAlpha = 1;
  if (live && obMod('FL') && !brk) { const R = Math.round((etat.rh.combo < 100 ? 70 : etat.rh.combo < 200 ? 58 : 46) * (+$('obFlSize').value || 100) / 100); etat.g.drawImage(obFlashCnv(R), Math.round(etat.rh.cx - etat.W), Math.round(etat.rh.cy - H)); }
  const hudV = $('obHud').value;
  if (live && !cine) { if (hudV === '1' || (hudV === '2' && (brk || etat.rh.mode !== 'play'))) obHud(now, brk); else { const g0 = etat.g; etat.g = (etat.obNullG ??= document.createElement('canvas').getContext('2d')); try { obHud(now, brk); } finally { etat.g = g0; } Object.assign(etat.rh, {skHud: null, skKeys: null, skSkip: false, skMark: null, skArrows: false, ls: null}); } }
  if (etat.rh.mode === 'play' && !cine) {  // le curseur et sa traînée
    const sk = obSk(); etat.rh.trail.push([etat.rh.cx, etat.rh.cy]); while (etat.rh.trail.length > Math.max(1, +$('obTrail').value === 1 ? 28 : sk.trail)) etat.rh.trail.shift();
    etat.obCurS = (+$('obCurSize').value || 1) * (etat.rh.bm || 1); etat.obCX = Math.round(etat.rh.cx); etat.obCY = Math.round(etat.rh.cy); etat.g.save(); etat.g.globalAlpha = etat.rh.nsA ?? 1;
    if (etat.obCurS !== 1) { etat.g.translate(etat.obCX, etat.obCY); etat.g.scale(etat.obCurS, etat.obCurS); etat.g.translate(-etat.obCX, -etat.obCY); }  // agrandi en nombre entier de pixels : reste net
    if (!K || !etat.obOsk.img.cursor) sk.cur(etat.obCX, etat.obCY, etat.rh.keys.size > 0); etat.g.restore(); etat.obCurS = 1;
  }
  rhScreens(86);
  if (etat.rh.retryAt) {  // ² maintenu : l'écran noircit, puis la partie recommence
    const k = (performance.now() - etat.rh.retryAt) / 450; etat.g.fillStyle = 'rgba(0,0,0,' + Math.min(1, k) + ')'; etat.g.fillRect(0, 0, etat.W, H);
    if (k >= 1) { etat.rh.retryAt = 0; obRetry(); }
  }
  const pT1 = performance.now(); if (K) obHiEnd(K);
  const P = obProf; P.push([pT1 - pT0, performance.now() - pT1]); if (P.length > 400) P.shift();  // le temps de chaque image (lu par le test)
}
function obDrawSlider(n, now, after) {
  const r = etat.rh.r, X = OB.X0, Y = OB.Y0, pre = etat.rh.pre, end = n.t + n.len, col = OB.COLS[n.col];
  if (now > end + .2) return;
  const grow = $('obSnIn').value === '0' ? 1 : obClamp((now - (n.t - pre)) / (pre * .45), 0, 1), out = now > end ? 1 - (now - end) / .2 : 1;  // le tube se déroule, puis s'efface à la fin
  const a = obHdFd(n) ? obClamp((now - (n.t - pre)) / (pre * .4), 0, 1) * obClamp(1 - (now - (n.t - pre * .6)) / (pre * .6 + n.len), 0, 1) : obClamp((now - (n.t - pre)) / (.4 * Math.min(1, pre / .45)), 0, 1);
  obTube(n, grow, .72 * a * out);
  if (now > end) return;
  // les tics à venir (des petits points) et la flèche du prochain retour, qui bat avec la musique
  etat.g.globalAlpha = a; const pass = after < 0 ? 0 : Math.floor(obClamp(after / n.len, 0, .999) * n.reps);
  for (const p of n.parts) if (p.kind === 'tick' && p.t > now && Math.floor((p.t - n.t) / n.len * n.reps) === pass) { const [x, y] = obBall(n, p.t); px(etat.g, '#05010b', X + x - 2, Y + y - 2, 4, 4); px(etat.g, '#ffffff', X + x - 1, Y + y - 1, 2, 2); }
  const rep = n.parts.find(p => p.kind === 'rep' && p.t > now);
  if (rep && grow >= 1) {
    const [x, y] = obBall(n, rep.t), [bx, by] = obBall(n, rep.t + n.len / n.reps * .1), beat = (etat.rh.c.step || .125) * 4, bf = (obToB(etat.rh.c, now) % 1 + 1) % 1;
    obArrow(X + x + (bx - x) * .2, Y + y + (by - y) * .2, Math.atan2(by - y, bx - x), 1 + .35 * (1 - bf), '#ffffff');
  }
  etat.g.globalAlpha = 1;
  if (after < 0) return;
  // la boule, et le cercle de suivi qui grandit quand on la tient, rapetisse quand on la lâche
  const [bx, by] = obBall(n, now), x = Math.round(X + bx), y = Math.round(Y + by), k = obClamp((performance.now() - (n.trkAt || 0)) / 150, 0, 1);
  etat.g.drawImage(etat.rh.disc[n.col], x - r - 1, y - r - 1);
  const fr = n.trk ? r * (1 + 1.4 * (1 - (1 - k) ** 2)) : r * 2.4 * (1 + .3 * k);
  if (n.trk || (n.trkAt && k < 1)) { etat.g.globalAlpha = n.trk ? 1 : 1 - k; etat.g.drawImage(obRing(etat.rh.keys.size ? '#ffffff' : col, fr), Math.round(x - fr - 1), Math.round(y - fr - 1)); etat.g.globalAlpha = 1; }
}
// le haut et le bas de l'écran : la vie, le score qui défile, la précision et le camembert du morceau, les mods, le combo qui rebondit,
// la barre d'erreur, les compteurs de touches, « passer l'intro » et les pauses du morceau
function obHud(now, brk) {
  etat.rh.hpD = (etat.rh.hpD ?? etat.rh.hp) + (etat.rh.hp - (etat.rh.hpD ?? etat.rh.hp)) * .25; const hp = etat.rh.hpD, low = hp < .25 && (performance.now() / 150 | 0) % 2;
  if (hp < .2 && etat.rh.mode === 'play' && !obMod('NF') && $('obRed').value !== '0') { etat.g.globalAlpha = (.25 + .25 * Math.sin(performance.now() / 120)) * (1 - hp / .2); for (let k = 0; k < 6; k++) { px(etat.g, '#ff2a3a', k, k, etat.W - 2 * k, 1); px(etat.g, '#ff2a3a', k, H - 1 - k, etat.W - 2 * k, 1); px(etat.g, '#ff2a3a', k, k, 1, H - 2 * k); px(etat.g, '#ff2a3a', etat.W - 1 - k, k, 1, H - 2 * k); } etat.g.globalAlpha = 1; }
  const SK = obOskOn() ? etat.obOsk : null, LS = etat.rh.ls = SK && SK === etat.obLisse ? {} : null, skHp = SK?.img['scorebar-bg'] || SK?.anim['scorebar-colour'] || SK?.img['scorebar-colour'], skS = SK?.img.s0, skC = SK?.img.c0;
  const hpOn = !(obMod('NF') && $('obNfHp').value === '0');
  etat.rh.skHud = SK ? {hp: hpOn ? hp : null, score: etat.rh.dScore, acc: RHG.acc(), combo: etat.rh.combo, pop: etat.rh.cPop > 3} : null;
  if (!skHp && !LS && hpOn) { px(etat.g, '#05010b', 3, 3, 116, 7); px(etat.g, '#1a1430', 4, 4, 114, 5); px(etat.g, low ? '#ff4a5a' : hp < .5 ? '#ffb04a' : '#e8e0ff', 4, 4, Math.round(114 * hp), 5); px(etat.g, '#ffffff', 4, 4, Math.round(114 * hp), 1); }
  if (obMod('NF') && !LS) pxFont(etat.g, 'NF', 122, 10, '#7a6aa0', 6);
  { const sh = obShown(); etat.rh.dScore += Math.ceil((sh - etat.rh.dScore) * .3); if (sh < etat.rh.dScore) etat.rh.dScore = sh; }
  if (etat.rh.mode === 'play') { while (now >= etat.rh.tlNext) { etat.rh.tl.push(etat.rh.score); etat.rh.tlNext += 2; }  // ton score toutes les 2 s du morceau
    const Q = etat.rh.run, R = Array.isArray(Q) ? Q : Q?.r, km = obModMult() / obModMultOf(Q?.m || '');  // un ancien record (sans ses mods) : compté sans mod
    if (R?.length && !etat.rh.noSave && now > 0) { const f = now / 2, a0 = R[Math.min(R.length - 1, Math.floor(f))] || 0, a1 = R[Math.min(R.length - 1, Math.ceil(f))] ?? a0, d = etat.rh.score - Math.round((a0 + (a1 - a0) * (f - Math.floor(f))) * km);  // shortcut: le multiplicateur ne touche que la part du combo, l'échelle est approchée
      if (LS) LS.diff = [(d >= 0 ? '+' : '-') + obNum(Math.abs(d)), d >= 0 ? '#7ee07a' : '#ff6a7a']; else obMono((d >= 0 ? '+' : '-') + obNum(Math.abs(d)), etat.W - 4, 52, d >= 0 ? '#7ee07a' : '#ff6a7a', 6, 'right'); } }
  const acc = RHG.acc(); if (!skS && !LS) { obMono(String(etat.rh.dScore).padStart(8, '0'), etat.W - 4, 18, '#ffffff', 16, 'right'); obMono((acc * 100).toFixed(2) + '%', etat.W - 4, 30, '#e8e0ff', 8, 'right'); }
  const pf = obClamp((now - etat.rh.first) / Math.max(1, etat.rh.lastEnd - etat.rh.first), -1, 1); if (LS) { if ($('obProg').value === '0') LS.pie = pf; else LS.bar = pf; } else obPie(etat.W - 62, 26, 5, pf);
  if (LS && $('obPpLive').value !== '0') LS.pp = obPpLive();
  if (etat.rh.mods) { if (LS) LS.mods = etat.rh.mods; else pxFont(etat.g, etat.rh.mods, etat.W - 4, 41, '#ffd84a', 6, 'right'); }
  if (etat.rh.combo > 0 && !skC && !LS) obMono(etat.rh.combo + 'x', 4, H - 6 - (etat.rh.cPop > 3 ? 2 : 0), '#ffd84a', etat.rh.cPop > 3 ? 24 : 16);
  // comboburst (osu!) : à 30, 60, puis toutes les 100 de combo, une image entre par le côté
  if (SK && obOskHas('comboburst') && etat.rh.mode === 'play' && etat.rh.combo !== etat.rh.burstC && (etat.rh.combo === 30 || etat.rh.combo === 60 || (etat.rh.combo > 0 && etat.rh.combo % 100 === 0))) {
    const L = SK.anim.comboburst || ['comboburst']; etat.rh.burstN = (etat.rh.burstN || 0) + 1; etat.rh.burst = {t: performance.now(), img: L[SK.ini.comboburstrandom ? Math.random() * L.length | 0 : (etat.rh.burstN - 1) % L.length], right: etat.rh.burstN % 2 === 0}; }
  etat.rh.burstC = etat.rh.combo;
  // la barre d'erreur : en bas au milieu, tôt à gauche, tard à droite ; chaque frappe y laisse un trait qui s'efface ; la flèche : ta moyenne
  const lw = obWin().map(w => w[0] / etat.rh.pk), sc = 48 / lw[2], cx = etat.W / 2, by = H - 7, t = performance.now();
  const rec = etat.rh.errs.filter(e => t - e[0] < 3500), errOn = $('obErr').value !== '0' && etat.rh.gm !== 'touches'; if (LS && errOn) LS.err = {lw, sc, rec, t}; else if (errOn) {
  px(etat.g, '#05010b', cx - 50, by - 1, 100, 4);
  [['#ffb04a', lw[2]], ['#7ee07a', lw[1]], ['#3fe0ff', lw[0]]].forEach(([c, w]) => px(etat.g, c, cx - Math.round(w * sc), by, Math.round(w * sc) * 2, 2));
  px(etat.g, '#ffffff', cx, by - 5, 1, 9);
  for (const [at, e, c] of rec) { etat.g.globalAlpha = 1 - (t - at) / 3500; px(etat.g, c, cx + Math.round(obClamp(e, -lw[2], lw[2]) * sc), by - 6, 1, 8); } etat.g.globalAlpha = 1;
  if (rec.length) { const m = rec.slice(-10).reduce((s, e) => s + e[1], 0) / Math.min(10, rec.length), mx = cx + Math.round(obClamp(m, -lw[2], lw[2]) * sc); px(etat.g, '#ffffff', mx - 2, by - 10, 5, 1); px(etat.g, '#ffffff', mx - 1, by - 9, 3, 1); px(etat.g, '#ffffff', mx, by - 8, 1, 1); }
  }
  // les touches : K1, K2 (tes touches), M1, M2 (les boutons de la souris), allumées quand on appuie, avec le nombre d'appuis
  const held = {K1: etat.rh.keys.has(OB.KEYS[0]) || etat.rh.keys.has(OB.KEYS[2]), K2: etat.rh.keys.has(OB.KEYS[1]) || etat.rh.keys.has(OB.KEYS[3]), M1: etat.rh.keys.has('m0'), M2: etat.rh.keys.has('m2')};
  etat.rh.skKeys = $('obKeys').value !== '0' && obOskOn() && etat.obOsk.img['inputoverlay-key'] ? held : null;  // le skin a ses touches : dessinées nettes par obHiEnd
  if (!etat.rh.skKeys && $('obKeys').value !== '0') ['K1', 'K2', 'M1', 'M2'].forEach((k, i) => { const y = 92 + i * 15, on = held[k]; px(etat.g, '#05010b', etat.W - 29, y - 1, 28, 14); px(etat.g, on ? '#ffd84a' : '#1e1834', etat.W - 28, y, 26, 12); pxFont(etat.g, etat.rh.kc[k] ? String(etat.rh.kc[k]) : k, etat.W - 15, y + 10, on ? '#1e1834' : '#e8e0ff', 6, 'center'); });
  etat.rh.skSkip = !!(SK && obOskHas('play-skip') && etat.rh.mode === 'play' && etat.rh.skipTo && now < etat.rh.skipTo);
  if (!etat.rh.skSkip && etat.rh.mode === 'play' && etat.rh.skipTo && now < etat.rh.skipTo) { if (LS) LS.skip = 1; else if ((t / 400 | 0) % 2) pxFont(etat.g, 'ESPACE : PASSER L\'INTRO', etat.W - 6, H - 16, '#ffffff', 8, 'right'); }
  etat.rh.skMark = null; etat.rh.skArrows = false;
  if (brk) {  // une pause du morceau : le temps qui reste, la vie bonne ou non au début, des flèches juste avant la reprise
    const left = brk.e - now, f = obClamp(left / (brk.e - brk.s), 0, 1);
    if (LS) LS.brk = [f, Math.ceil(left)]; else { px(etat.g, '#05010b', etat.W / 2 - 81, H / 2 + 19, 162, 5); px(etat.g, '#e8e0ff', etat.W / 2 - Math.round(80 * f), H / 2 + 20, Math.round(160 * f), 3);
    pxFont(etat.g, String(Math.ceil(left)), etat.W / 2, H / 2 + 40, '#e8e0ff', 8, 'center'); }
    const pass = etat.rh.hp >= .5, mk = pass ? 'section-pass' : 'section-fail';
    if (etat.rh.brkS !== brk.s) { etat.rh.brkS = brk.s; if (SK) obOskSfx(pass ? 'sectionpass' : 'sectionfail', .5); }  // le son de la pause du morceau, une fois
    if (now - brk.s < 1.5 && (t / 120 | 0) % 2) { if (SK?.img[mk]) etat.rh.skMark = mk; else if (!LS) obMark(pass, etat.W / 2, H / 2 - 20); }
    if (left < 1 && (t / 100 | 0) % 2) { if (SK && (SK.img['play-warningarrow'] || SK.img['arrow-warning'])) etat.rh.skArrows = true; else for (const yy of [H / 2 - 30, H / 2 + 30]) { obArrow(30, yy, 0, 2, '#ff4a5a'); obArrow(etat.W - 30, yy, Math.PI, 2, '#ff4a5a'); } }
  }
}
// un nombre qui change à chaque image (score qui défile, compte-tours…) : dessiné chiffre par chiffre, chaque chiffre déjà prêt
// (le texte entier ferait une nouvelle image à chaque fois, et les nettoyages de la mémoire font sauter des images)
function obMono(text, x, y, col, size, align = 'left') {
  const s = PXK.scale(size), adv = 6 * s, w = text.length * adv - s, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  for (let i = 0; i < text.length; i++) pxFont(etat.g, text[i], x0 + i * adv + 2.5 * s, y, col, size, 'center');
}
function obPie(cx, cy, R, f) {  // le camembert : où en est le morceau (vert avant le premier orbe)
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = x * x + y * y; if (d > R * R + R) continue;
    const a = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI), on = f < 0 ? a <= 1 + f : a <= f;
    px(etat.g, d > (R - 1) * (R - 1) + R - 1 ? '#e8e0ff' : on ? (f < 0 ? '#7ee07a' : '#a8a0c8') : '#1a1430', cx + x, cy + y);
  }
}
// la pause : un menu (continuer, recommencer, quitter) ; continuer demande de cliquer sur le rond, là où était le curseur
function obPauseDraw() {
  if (obOskPauseOn() || obOskOn() && etat.obOsk === etat.obLisse) return;  // le skin (ou Orbe) a ses boutons : dessinés nets par obHiEnd
  etat.g.fillStyle = 'rgba(5,2,14,.8)'; etat.g.fillRect(0, 0, etat.W, H);
  pxFont(etat.g, 'PAUSE', etat.W / 2, 74, '#ffffff', 16, 'center');
  OB_MENU.forEach((t, i) => { const y = 92 + i * 30, on = etat.rh.menu === i; px(etat.g, on ? '#ffffff' : '#544680', etat.W / 2 - 71, y - 1, 142, 24); px(etat.g, on ? '#3fe0ff' : '#1e1834', etat.W / 2 - 70, y, 140, 22); pxFont(etat.g, t, etat.W / 2, y + 15, on ? '#0a0814' : '#e8e0ff', 8, 'center'); });
  pxFont(etat.g, 'Haut, Bas et Entrée, ou un clic · ² maintenu : recommencer', etat.W / 2, 200, '#a8a0c8', 6, 'center');
}
function obResumeDraw() {
  etat.g.fillStyle = 'rgba(5,2,14,.45)'; etat.g.fillRect(0, 0, etat.W, H);
  const R = Math.round(etat.rh.r * (1.3 + .15 * Math.sin(performance.now() / 120)));
  etat.g.drawImage(obRing('#ff8a3a', R), Math.round(etat.rh.pcx - R - 1), Math.round(etat.rh.pcy - R - 1)); etat.g.drawImage(obRing('#ffd84a', Math.max(2, R - 3)), Math.round(etat.rh.pcx - R + 2), Math.round(etat.rh.pcy - R + 2));
  pxFont(etat.g, 'CLIQUE SUR LE ROND POUR REPRENDRE', etat.W / 2, 20, '#ffd84a', 8, 'center');
}
function obFailDraw() {  // la vie est vide : tout rougit, la musique ralentit, puis les résultats
  const k = obClamp((performance.now() - etat.rh.failAt) / 1500, 0, 1);
  if (!(obOskOn() && etat.obOsk === etat.obLisse)) { etat.g.fillStyle = 'rgba(60,0,10,' + (.6 * k) + ')'; etat.g.fillRect(0, 0, etat.W, H); }
  if (k >= 1) rhCheckEnd(1e9);
}
// l'écran des résultats, comme dans osu! : le score et les 300 / 100 / 50 / ratés qui défilent, puis la note qui tombe avec un son ;
// la répartition de tes décalages (tôt à gauche, tard à droite), la vie et la précision le long du morceau (clic sur la frise : le détail du passage)
const obEase = f => 1 - (1 - obClamp(f, 0, 1)) ** 3;
function obResults() {
  const T = (performance.now() - (etat.rh.resT ||= performance.now())) / 1000, col = {SS: '#a9f2e2', S: '#ffc65c', A: '#7fdd72', B: '#6bb4fa', C: '#cb87f5', D: '#fa7468'}[etat.rh.grade] || '#ffffff';
  etat.g.fillStyle = 'rgba(7,3,20,.94)'; etat.g.fillRect(0, 0, etat.W, H); px(etat.g, '#120a26', 0, 0, etat.W, 31); px(etat.g, RHG.color, 0, 31, etat.W, 1);
  const c = etat.rh.counts, title = etat.rh.info.name.length > 40 ? etat.rh.info.name.slice(0, 39) + '…' : etat.rh.info.name, diff = obDfName();
  pxFont(etat.g, title, 8, 14, '#ffffff', 8); pxFont(etat.g, diff + ' · ' + rhStarTxt(etat.rh.stars) + (etat.rh.mods ? ' · ' + etat.rh.mods : ''), 8, 25, '#a8a0c8', 6);
  const note = etat.rh.replay ? ['Replay de ' + (etat.rh.replay.R.n || 'la partie'), '#ffd84a'] : etat.rh.section ? [etat.rh.secMsg || 'Boucle', '#7ee07a'] : etat.rh.tuto ? ['Tutoriel : rien n\'est enregistré', '#7ee07a'] : etat.rh.noSave ? ['Auto : rien n\'est enregistré', '#a8a0c8'] : etat.rh.failed ? ['Partie perdue : non comptée', '#ff4a5a'] : etat.rh.rank === 1 ? ['N° 1 DU NIVEAU !', '#ffd84a'] : etat.rh.rank ? ['N° ' + etat.rh.rank + ' du niveau', '#e8e0ff'] : null;
  if (note && T > 1.5) pxFont(etat.g, note[0], etat.W - 8, 25, note[1], 6, 'right');
  const f = obEase((T - .1) / 1.1);
  pxFont(etat.g, obNum(Math.round(etat.rh.score * f)), 8, 52, '#ffffff', 16);
  [['300', c.PARFAIT, '#3fe0ff', 8, 66], ['100', c.BIEN, '#7ee07a', 76, 66], ['50', c.OK, '#ffb04a', 8, 78], ['X', c['RATÉ'], '#ff4a5a', 76, 78]].forEach(([l, v, cl, x, y], i) => {
    const e = obEase((T - .25 - i * .12) / .5); if (e <= 0) return; pxFont(etat.g, l, x, y, cl, 8); pxFont(etat.g, Math.round(v * e) + 'x', x + 26, y, '#ffffff', 8); });
  if (T > .8) { pxFont(etat.g, 'COMBO', 8, 92, '#a8a0c8', 6); pxFont(etat.g, Math.round(etat.rh.maxCombo * obEase((T - .8) / .4)) + 'x', 40, 92, '#ffd84a', 8);
    pxFont(etat.g, 'PRÉCISION', 8, 104, '#a8a0c8', 6); pxFont(etat.g, (etat.rh.acc * 100 * obEase((T - .8) / .4)).toFixed(2) + ' %', 60, 104, '#ffd84a', 8); }
  // la note : elle tombe de haut à 1,3 s, un éclair de cadre, et le son de fin
  if (T > 1.3) {
    const e = obEase((T - 1.3) / .25), y = 84 - (1 - e) * 50;
    if (!etat.rh.resSnd) { etat.rh.resSnd = 1; obUi(etat.rh.failed ? 'fail' : 'SAB'.includes(etat.rh.grade[0]) ? 'grade' : 'low'); }
    if (etat.rh.failed) pxFont(etat.g, 'ÉCHEC', etat.W - 46, y - 8, '#ff4a5a', 16, 'center'); else pxFont(etat.g, etat.rh.grade, etat.W - 46, y, col, 48, 'center');
    const fl = 1 - obClamp((T - 1.55) / .35, 0, 1); if (fl > 0 && T > 1.55) { etat.g.globalAlpha = fl; const k = Math.round((1 - fl) * 12); etat.g.strokeStyle = col; etat.g.lineWidth = 1; etat.g.strokeRect(etat.W - 76 - k + .5, 36 - k + .5, 60 + k * 2, 56 + k * 2); etat.g.globalAlpha = 1; }
    if (etat.rh.pp) pxFont(etat.g, Math.round(etat.rh.pp * obEase((T - 1.5) / .5)) + ' pp', etat.W - 46, 102, '#ffd84a', 8, 'center');
  }
  obErrHist(140, 36);
  obHpGraph(122); rhCurve(166); obPickDraw();
  pxFont(etat.g, 'Espace ou clic : rejouer · Échap : retour', etat.W / 2, H - 6, '#ffd84a', 6, 'center');
}
// tes décalages, comme dans osu! : combien de frappes tôt (à gauche) ou tard (à droite), dans les fenêtres du 300 (bleu), du 100 (vert) et du 50 (orange)
function obErrHist(x0, y0) {
  const w = 104, h = 34, lw = obWin().map(q => q[0] / etat.rh.pk), N = 29, bins = new Array(N).fill(0);
  for (const [, e] of etat.rh.errs) bins[obClamp(Math.floor((e + lw[2]) / (2 * lw[2]) * N), 0, N - 1)]++;
  const mx = Math.max(1, ...bins), m = etat.rh.errs.length ? etat.rh.errs.reduce((a, q) => a + q[1], 0) / etat.rh.errs.length : 0;
  const e = etat.rh.errs.map(q => q[1] * 1000), mu = e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0, ur = e.length ? Math.sqrt(e.reduce((a, b) => a + (b - mu) ** 2, 0) / e.length) * 10 : 0;
  px(etat.g, '#0a0616', x0, y0, w, h + 30); px(etat.g, '#2a2050', x0, y0, w, 1);
  pxFont(etat.g, 'DÉCALAGES', x0 + 3, y0 + 8, '#a8a0c8', 5);
  const by = y0 + 12 + h - 4, bw = 2;
  bins.forEach((v, i) => { if (!v) return; const c0 = (i + .5) / N * 2 * lw[2] - lw[2], cl = Math.abs(c0) <= lw[0] ? '#3fe0ff' : Math.abs(c0) <= lw[1] ? '#7ee07a' : '#ffb04a', bh = Math.max(1, Math.round(v / mx * (h - 6)));
    px(etat.g, cl, x0 + 3 + i * bw, by - bh, bw - 1, bh); });
  const cx = x0 + 3 + Math.round(N * bw / 2); px(etat.g, '#ffffff', cx, y0 + 12, 1, h - 4);
  if (etat.rh.errs.length) { const mx2 = x0 + 3 + Math.round(obClamp((m + lw[2]) / (2 * lw[2]), 0, 1) * N * bw); px(etat.g, '#ffd84a', mx2 - 1, by + 1, 3, 2); }
  pxFont(etat.g, 'tôt', x0 + 3, by + 9, '#5a4a8a', 5); pxFont(etat.g, 'tard', x0 + 3 + N * bw, by + 9, '#5a4a8a', 5, 'right');
  pxFont(etat.g, (mu >= 0 ? '+' : '') + mu.toFixed(1) + ' ms · UR ' + ur.toFixed(0), x0 + w / 2, by + 17, '#e8e0ff', 5, 'center');
  // la visée : chaque frappe, l'écart au centre (le mouvement va vers la droite) ; le point jaune est ta moyenne
  const A = etat.rh.aim || [], ax = x0 + w - 17, ay = y0 + 26, R = 13; etat.g.drawImage(obRing('#544680', R), ax - R - 1, ay - R - 1); px(etat.g, '#2a2050', ax - R, ay, R * 2, 1); px(etat.g, '#2a2050', ax, ay - R, 1, R * 2);
  for (const [a, b] of A.slice(-300)) px(etat.g, '#3fe0ff', ax + Math.round(obClamp(a, -1.2, 1.2) * R), ay + Math.round(obClamp(b, -1.2, 1.2) * R), 1, 1);
  if (A.length >= 8) { const ma = A.reduce((s0, q) => s0 + q[0], 0) / A.length, mb = A.reduce((s0, q) => s0 + q[1], 0) / A.length; px(etat.g, '#ffd84a', ax + Math.round(ma * R) - 1, ay + Math.round(mb * R) - 1, 3, 3);
    const p = Math.round(Math.abs(ma) * 100); pxFont(etat.g, p < 6 ? 'visée juste' : 'visée ' + p + ' % ' + (ma > 0 ? 'trop loin' : 'pas assez loin'), x0 + w / 2, by + 25, p < 6 ? '#7ee07a' : '#ffd84a', 5, 'center'); }
  pxFont(etat.g, 'VISÉE', ax, y0 + 8, '#a8a0c8', 5, 'center');
}
// la frise des résultats : un clic choisit un instant ; le détail du passage (le raté le plus proche et le combo cassé, ou la précision du passage)
const OB_PICK = {x0: 22, y0: 157, y1: 210};
function obResPick(x, y) {
  const w = etat.W - 64; if (y < OB_PICK.y0 || y > OB_PICK.y1 || x < OB_PICK.x0 - 4 || x > OB_PICK.x0 + w + 4) return false;
  etat.rh.pick = obClamp((x - OB_PICK.x0) / w, 0, 1) * (etat.rh.c.len || 1); return true;
}
function obPickDraw() {
  const w = etat.W - 64, len = etat.rh.c.len || 1, H2 = etat.rh.hist || [];
  if (etat.rh.pick == null) { if (H2.some(q => !q[1])) pxFont(etat.g, 'Clique sur la frise : le détail d\'un passage', etat.W / 2, OB_PICK.y1 + 10, '#5a4a8a', 5, 'center'); return; }
  const t = etat.rh.pick, x = OB_PICK.x0 + Math.round(t / len * w), span = len / 24;
  for (let y = 118; y < OB_PICK.y1; y += 2) px(etat.g, '#ffffff', x, y, 1, 1);
  const miss = H2.filter(q => !q[1] && Math.abs(q[0] - t) <= span).sort((p, q) => Math.abs(p[0] - t) - Math.abs(q[0] - t))[0];
  const near = H2.filter(q => Math.abs(q[0] - t) <= span / 2), acc = near.length ? near.reduce((a, q) => a + q[1], 0) / (near.length * 3) : null;
  const txt = miss ? 'Raté à ' + clock(miss[0]) + (miss[2] > 0 ? ' · combo de ' + miss[2] + ' cassé' : '') : acc != null ? clock(t) + ' · précision ' + Math.round(acc * 100) + ' % · ' + near.length + ' notes' : clock(t) + ' · pas de note';
  pxFont(etat.g, txt, etat.W / 2, OB_PICK.y1 + 10, miss ? '#ff4a5a' : '#e8e0ff', 6, 'center');
}
function obHpGraph(y) {  // la vie le long du morceau : verte au-dessus de la moitié, rouge en dessous
  const x0 = 22, w = etat.W - 64, h = 20, L = etat.rh.hpHist, t0 = etat.rh.first - 1, t1 = Math.max(t0 + 1, etat.rh.failed ? etat.rh.failNow : etat.rh.lastEnd);
  etat.g.fillStyle = 'rgba(7,3,20,.9)'; etat.g.fillRect(x0 - 8, y - 9, w + 16, h + 14); px(etat.g, RHG.color, x0 - 8, y - 9, w + 16, 1);
  pxFont(etat.g, 'VIE LE LONG DU MORCEAU', x0, y, '#a8a0c8', 6);
  for (let x = x0; x < x0 + w; x += 3) px(etat.g, '#2a2050', x, y + 3 + h / 2, 1, 1);
  const P = L.map(([t, v]) => [x0 + obClamp((t - t0) / (t1 - t0), 0, 1) * w, y + 3 + (1 - v) * h, v]);
  for (let i = 1; i < P.length; i++) obLine(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], P[i][2] >= .5 ? '#7ee07a' : '#ff4a5a');
}
function obDrawSpin(n, now) {
  const cx = OB.X0 + OB.PW / 2, cy = OB.Y0 + OB.PH / 2, R = OB.SPIN_R, left = obClamp((n.t + n.len - now) / n.len, 0, 1), f = obClamp(obNeed(n) > 0 ? (n.spun || 0) / obNeed(n) : 1, 0, 1.5);
  etat.g.globalAlpha = obClamp((now - (n.t - etat.rh.pre)) / (etat.rh.pre * .5), 0, 1) * (n.judged ? obClamp(1 - (now - n.t - n.len) / .3, 0, 1) : 1);
  etat.g.drawImage(obRing('#e8e0ff', R), cx - R - 1, cy - R - 1); if (now >= n.t) etat.g.drawImage(obRing(OB.COLS[n.col], Math.max(4, R * left)), Math.round(cx - R * left - 1), Math.round(cy - R * left - 1));  // l'anneau qui rétrécit : le temps qu'il reste
  const a0 = n.spun || 0; for (let k = 0; k < 3; k++) { const a = a0 + k * 2 * Math.PI / 3; for (let d = 8; d < 22; d += 2) px(etat.g, f >= 1 ? '#ffd84a' : '#c8c0f0', cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2); }
  pxFont(etat.g, f >= 1 ? 'BRAVO !' : 'TOURNE !', cx, cy - 28, f >= 1 ? '#ffd84a' : '#ffffff', 8, 'center'); obMono(Math.round(Math.min(f, 1) * 100) + '%', cx, cy + 40, '#e8e0ff', 7, 'center');
  if (now >= n.t) obMono(Math.round(n.rpm || 0) + ' RPM', cx, cy + 56, '#e8e0ff', 8, 'center');  // le compte-tours
  etat.g.globalAlpha = 1;
}

  return {obDraw, obPauseDraw, obResumeDraw, obFailDraw, obResults, obResPick};
}
