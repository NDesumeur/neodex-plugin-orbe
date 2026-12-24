// L'aperçu vivant de la fiche : la map choisie se joue toute seule, calée sur l'extrait de musique, dans son mode.
// Les modes du socle (src/jeux) sont dessinés avec leur vrai décor ; Orbe, Rain et Thunder avec un dessin simple par-dessus la pochette.
import { makeGame, makeD, cl } from '../jeux/noyau.js';
import { hasArt, artTable, artChauffe } from '../jeux/art.js';
import { toileSink } from '../modes.js';
import { VOIES, voieWin } from '../voies.js';

export function makeDemo(c, api) {
  const g = c.getContext('2d'); let G = null, key = '', last = 0, at = 0, W = 0, H = 0;
  const son = (gm, now) => { const st = api.st(), s = api.stats() || {}, ar = s.ar ?? 8, sp = VOIES[gm];  // les mêmes données qu'une partie (voieStart), avec les réglages de base
    G = makeGame({gm, notes: api.notes(), set: Object.fromEntries(sp.sets.map(x => [x[0], Array.isArray(x[2]) ? x[2][2] : x[2]])), win: voieWin(s.od ?? 7, gm), A: cl(1.95 - ar * .08 - (st.stars || 3) * .035, .62, 1.9), beat: 60 / (st.info?.bpm || 120), len: st.c?.len || 0, stars: st.stars || 3, mods: [...api.modSet()], tr: {}});
    for (const n of G.notes) if (n.end < now - .4) n.done = n.tdone = true; };  // l'extrait commence au milieu : ce qui est passé est déjà joué
  return {
    // t : l'instant (ms) ; renvoie vrai si l'aperçu tourne. 30 images par seconde suffisent.
    draw(t, gm, id) {
      const st = api.st(), now = st?.mode === 'ready' && (st.gm || 'orbe') === gm ? api.pvT() : null, L = now == null ? null : api.notes();  /* pendant un changement de mode, les notes sont encore celles de l'ancien */ if (!L?.length) { c.classList.remove('on'); key = ''; return false; }
      if (t - last < 31 || (hasArt(gm) && !artChauffe(gm))) return true; last = t; c.classList.add('on');
      const h = 270, w = Math.round(h * c.clientWidth / Math.max(1, c.clientHeight)); if (w < 2) return true; if (w !== W || h !== H) { W = c.width = w; H = c.height = h; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const sec = t / 1000;
      if (hasArt(gm)) {
        const T = artTable(gm); if (key !== id || now < at - .05 || now > at + 1.5) { son(gm, now); key = id; } at = now;
        g.fillStyle = '#0b0910'; g.fillRect(0, 0, w, h); G.api.tick(now, true, sec); G.api.take(); G.api.draw(toileSink(g, T.list, w, h), T.table, w, h, now, sec);
      } else {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(10,8,16,.5)'; g.fillRect(0, 0, w, h);
        const D = makeD(toileSink(g, [], w, h), {}, w, h, 270, true); (gm === 'touches' ? pluie : gm === 'tambour' ? tambour : orbe)(D, L, now, api);
      }
      g.globalAlpha = 1; return true;
    },
  };
}
const LI = '#b79cf0', ME = '#8fdcc6', CO = '#efe4cf', NU = '#140f20';
const proches = (L, now, av, f) => { for (let i = L.length - 1; i >= 0; i--) { const n = L[i], e = n.end ?? n.t + (n.len || 0); if (n.t - now < av && e > now - .25) f(n, (n.t - now) / av, e); } };
function orbe(D, L, now) {
  const k = .98, X = (x) => D.LW / 2 + (x - 128) * k, Y = (y) => 14 + y * k, av = .85;
  proches(L, now, av, (n, p, e) => { const a = now > e ? 1 - (now - e) / .25 : cl((1 - p) * 2.4, 0, 1), x = X(n.x), y = Y(n.y);
    if (n.kind === 'spin') { const r = 62; D.ring(D.LW / 2, Y(96), r, CO, a * .8, 3); for (let q = 0; q < 3; q++) { const b = now * 14 + q * 2.1; D.line(D.LW / 2, Y(96), D.LW / 2 + Math.cos(b) * r, Y(96) + Math.sin(b) * r, CO, a * .6, 2); } return; }
    let bx = x, by = y;
    if (n.pts?.length > 1) { for (const [w, c] of [[22, NU], [18, '#4d7f78'], [12, '#22303c']]) for (let q = 1; q < n.pts.length; q++) D.line(X(n.pts[q - 1][0]), Y(n.pts[q - 1][1]), X(n.pts[q][0]), Y(n.pts[q][1]), c, a, w);
      if (now >= n.t) { const tot = n.pts.at(-1)[2], f = cl((now - n.t) / Math.max(.01, n.len), 0, 1) * (n.reps || 1), i = Math.min((n.reps || 1) - 1, Math.floor(f)), d = (i % 2 ? 1 - (f - i) : f - i) * tot, m = Math.max(1, n.pts.findIndex(q => q[2] >= d)), A = n.pts[m - 1], B = n.pts[m], u = (d - A[2]) / Math.max(.001, B[2] - A[2]); bx = X(A[0] + (B[0] - A[0]) * u); by = Y(A[1] + (B[1] - A[1]) * u); D.ring(bx, by, 17, ME, a, 2); } }
    const hit = now > n.t && !(e > n.t + .05), R = 12 + (hit ? Math.round((now - n.t) * 40) : 0), c = n.kind === 'slide' ? ME : LI;
    if (!hit) { D.disc(bx, by, R + 1, NU, a); D.disc(bx, by, R, CO, a); D.disc(bx, by, R - 2, c, a); D.disc(bx - 2, by - 3, R - 7, '#ffffff', a * .35); } else D.ring(bx, by, R, c, a, 2);
    if (p > 0) D.ring(x, y, 13 + p * 34, c, a, 2); });
}
function pluie(D, L, now, api) {
  const K = api.keys() || 4, w = K > 6 ? 22 : 32, x0 = Math.round(D.LW / 2 - K * w / 2), y0 = 178, C = [LI, CO, ME, CO];
  D.rect(x0 - 3, 0, K * w + 6, 270, '#0c0914', .8); for (let q = 0; q <= K; q++) D.rect(x0 + q * w, 0, 1, 270, '#3a3050', .8); D.rect(x0, y0, K * w, 3, CO, .9);
  proches(L, now, .75, (n, p, e) => { const y = y0 - Math.max(0, p) * y0, h = (e - Math.max(now, n.t)) / .75 * y0, c = C[Math.min(n.lane, K - 1 - n.lane) % 4], x = x0 + n.lane * w + 2;
    if (now > n.t && !(e > now)) { D.rect(x, y0 - 90, w - 3, 90, c, .3 * (1 - (now - e) / .25)); return; }
    if (e > n.t + .05) D.rect(x + 3, y - h, w - 9, h, c, .55); D.rect(x, y - 8, w - 3, 9, c); D.rect(x, y - 8, w - 3, 2, '#ffffff', .6); });
}
function tambour(D, L, now) {
  const x0 = Math.round(D.LW * .24), y = 104, av = 1.5, S = D.LW - x0, C = (n) => n.kat ? '#6fb6ff' : '#ff8a6a'; D.rect(0, y - 40, D.LW, 80, '#0c0914', .8); D.rect(0, y - 40, D.LW, 2, '#5a4d78'); D.rect(0, y + 38, D.LW, 2, '#5a4d78');
  D.ring(x0, y, 26, CO, .8, 2); proches(L, now, av, (n, p, e) => { const x = x0 + p * S, r = n.big ? 24 : 16;
    if (n.kind !== 'hit') { D.rect(Math.max(x, x0 - 20), y - 14, (e - now) / av * S + x0 - Math.max(x, x0 - 20), 28, '#ffd9a0', .8); return; }
    if (p < 0) { const q = -p * av / .25; D.disc(x0 + q * 60, y - q * 90, r, C(n), 1 - q); return; }
    D.disc(x, y, r + 2, NU); D.disc(x, y, r, CO); D.disc(x, y, r - 3, C(n)); });
}
