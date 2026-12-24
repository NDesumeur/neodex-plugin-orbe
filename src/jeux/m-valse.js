// Orbit : deux astres reliés. L'un est posé sur une dalle, l'autre tourne autour de lui (un demi-tour par temps).
// Quand l'astre qui tourne passe sur la dalle suivante (celle qui brille, avec le repère), on appuie : il s'y pose et c'est l'autre qui tourne.
// Le chemin des dalles est fait par le rythme : un temps entre deux notes = tout droit, un demi-temps = un virage à angle droit, etc.
// Une map d'A Dance of Fire and Ice importée garde ses angles (n.ang).
import { cl, lerp, hash, judge, tap, tickBase, cur, fxAdd, fxDraw, eff, TAU, bande, cible } from './noyau.js';

const U = 34;  // la distance entre deux dalles (pixels du mode)
const ai = (h) => ((Math.round(h / (TAU / 32)) % 32) + 32) % 32;
export default {
  px: true, LH: 270, any: true, keys: {},
  init(G) {
    // le chemin : T[0] la dalle de départ ; la note k mène à T[k + 1] ; dirs[k] la direction de T[k] vers T[k + 1]
    // le sens de rotation peut s'inverser sur une dalle (marquée d'une spirale) : c'est ce qui évite au chemin de repasser sur lui-même
    // le virage dit le rythme : un temps ou plus, tout droit ; un demi-temps, presque un angle droit ; plus serré, un virage aigu (jamais moins de 55°,
    // pour que deux dalles ne se recouvrent pas). L'astre tourne juste assez vite pour arriver à l'heure (TR[k] : l'angle à parcourir pour la note k).
    const N = G.notes, T = [[0, 0]], dirs = [], sg = [], TR = [], DT = []; let th = 0, sgn = 1, prevT = (N[0]?.t ?? 0) - G.beat;
    const room = (x, y, k) => { let m = 9; for (let q = Math.max(0, k - 240); q < k; q++) m = Math.min(m, Math.hypot(T[q][0] - x, T[q][1] - y)); return m; };
    for (let k = 0; k < N.length; k++) {
      const dt = Math.max(.05, N[k].t - prevT), r = dt / G.beat, turn = r >= 1 ? Math.PI : cl(.96 + (Math.PI - .96) * (r - .25) / .75, .96, Math.PI);
      const base = k ? th + Math.PI : Math.PI, p = T[k];
      if (N[k].ang != null) { th = N[k].ang; sgn = N[k].sg ?? sgn; }
      else {
        // le sens qui garde de la place (trois dalles plus loin aussi) et qui s'éloigne du chemin déjà fait ; changer de sens : une spirale sur la dalle
        let cx0 = 0, cy0 = 0; const q0 = Math.max(0, k - 30); for (let q = q0; q <= k; q++) { cx0 += T[q][0]; cy0 += T[q][1]; } cx0 /= k - q0 + 1; cy0 /= k - q0 + 1;
        const look = (s) => { const a = base + s * turn, x = p[0] + Math.cos(a), y = p[1] + Math.sin(a), ox = p[0] - cx0, oy = p[1] - cy0, ol = Math.hypot(ox, oy) || 1;
          let m = room(x, y, k); for (let j = 1; j <= 3; j++) m = Math.min(m, room(x + Math.cos(a) * j * .9, y + Math.sin(a) * j * .9, k) + j * .25); return [m, (Math.cos(a) * ox + Math.sin(a) * oy) / ol]; };
        const [km, kd] = look(sgn), [fm, fd] = look(-sgn);
        if (k > 0 && G.mod('PV')) { sgn = -sgn; N[k].tw = true; }
        else if (k > 0 && ((km < .95 && fm > km + .15) || (km < 1.6 && fm >= 1.6 && fd > kd + .6))) { sgn = -sgn; N[k].tw = true; }
        th = base + sgn * turn;
      }
      sg.push(sgn); dirs.push(th); TR.push(((sgn * (th - base)) % TAU + TAU) % TAU || TAU); DT.push(dt); T.push([p[0] + Math.cos(th), p[1] + Math.sin(th)]); prevT = N[k].t;
    }
    G.pays = Math.floor(hash((N.at(-1)?.t ?? 60) * 1.7 + N.length) * 4);  // le décor de la map, parmi quatre
    G.T = T; G.dirs = dirs; G.sg = sg; G.TR = TR; G.DT = DT; G.cam = null; G.st = new Int8Array(T.length); G.pulse = new Float32Array(T.length).fill(-9);
  },
  onJudge(G, k, n) { const i = n.i + 1; G.st[i] = k < 2 ? 1 : 2; G.pulse[i] = G.t; const [x, y] = G.T[i]; eff(G, k < 2 ? 'coin_collect' : 'hit_blunt', x * U, y * U, {z: k ? 1 : 1.5, life: .4}); if (k < 2 && G.combo && G.combo % 50 === 0) eff(G, 'level_up', x * U, y * U - 30, {z: 2, life: .7});
    for (let q = 0; q < (k < 2 ? 12 : 6); q++) { const a = q / 12 * TAU; fxAdd(G, {x: x * U + Math.cos(a) * 5, y: y * U + Math.sin(a) * 5, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, life: .35, c: k < 2 ? (q % 2 ? '#fff2c8' : '#ffc46a') : '#ff5a6a', s: 2}); } },
  draw(G, D, now, t) {
    const {T, dirs} = G, L = G.notes, c = Math.min(cur(G, now), L.length), LW = D.LW;
    // l'angle de l'astre qui tourne : il part de la dalle d'avant, et tourne d'un demi-tour par temps
    const tp = c ? L[c - 1].t : (L[0]?.t ?? 0) - G.beat, ci = Math.min(c, G.sg.length - 1), sg = G.sg[ci] ?? 1, ang = (c ? dirs[c - 1] + Math.PI : Math.PI) + sg * (G.TR[ci] ?? Math.PI) / (G.DT[ci] ?? G.beat) * (now - tp);
    const piv = T[c]; const goal = [piv[0] + Math.cos(ang) * .5, piv[1] + Math.sin(ang) * .5];
    if (!G.cam) G.cam = [...goal]; const k = G.set.cam === false || G.set.cam === 0 ? 1 : Math.min(1, (t - (G.lt ?? t)) * 5 || 1); G.lt = t; G.cam[0] += (goal[0] - G.cam[0]) * k; G.cam[1] += (goal[1] - G.cam[1]) * k;
    const ox = Math.round(LW / 2 - G.cam[0] * U), oy = Math.round(135 - G.cam[1] * U), X = (x) => ox + x * U, Y = (y) => oy + y * U;
    // le fond : un pays par map, parmi quatre (la vieille ville au couchant, la vallée la nuit, l'éclipse, la mer de nuages)
    const z = G.pays, cx = G.cam[0] * U, cy = G.cam[1] * U;
    const scene = (v, a) => {
      const P = PAYS[v], dy = cl(-cy * .03, -24, 24); for (const q in P) { bande(D, 'abcd'[v] + q, a, cx * P[q][1] + t * P[q][2], P[q][0] + dy * P[q][3]); if (q !== '0') continue;
      if (v !== 3) for (let i = 0; i < 60; i++) { const x = ((hash(i * 1.3) * 900 - cx * .05) % 900 + 900) % 900 - 210, y = hash(i * 2.9) * 170; D.img('star', x, y, Math.floor(t * 2 + i) % 4, a * (v === 2 ? .45 : 1)); }
      if (v === 2) D.img('corona', LW * .7 - cx * .02, 72 - cy * .02, Math.floor(t * 5) % 2, a);
      if (v === 3) for (let i = 0; i < 5; i++) { const x = ((hash(i * 8.1) * 700 + t * (9 + i * 2)) % 700) - 100, y = 40 + hash(i * 3.7) * 60 + Math.sin(t * 2 + i) * 3; D.img('bird', x, y, Math.floor(t * 5 + i) % 2, a * .8); }
      }
    };
    scene(z, 1);
    // les dalles : le lien vers la suivante, puis la dalle (à venir, la prochaine, passée, ratée)
    const ahead = 16, from = Math.max(0, c - 10), to = Math.min(T.length - 1, c + ahead);
    const fa = (i) => i > c ? cl(1 - (i - c - 1) / ahead, .25, 1) * (G.set.hd && i > c + 2 ? 0 : 1) : .55;
    for (const [w, col, dy] of [[13, '#1a1030', 2], [13, '#2a1c48', 0], [9, null, 0], [1, '#fff6e0', -2]]) for (let i = from; i < to; i++) {
      const a = T[i], b = T[i + 1]; if (Math.min(X(a[0]), X(b[0])) > LW + 30 || Math.max(X(a[0]), X(b[0])) < -30) continue;
      const cc = col || (i === c ? '#ffd27a' : i < c ? '#6a5a8a' : G.st[i + 1] === 2 ? '#ff6a7a' : '#b8a8e8'); D.line(X(a[0]), Y(a[1]) + dy, X(b[0]), Y(b[1]) + dy, cc, (col && w === 1 ? .35 : 1) * fa(i), w); }
    for (let i = to; i >= from; i--) { const [x0, y0] = T[i], x = X(x0), y = Y(y0); if (x < -30 || x > LW + 30 || y < -30 || y > 300) continue;
      const st = G.st[i], next = i === c + 1, p = G.t - G.pulse[i], up = p < .15 ? Math.round((1 - p / .15) * 2) : 0, a = fa(i);
      D.disc(x, y + up, 5, '#1a1030', a); D.disc(x, y + up, 4, st === 2 ? '#ff5a6a' : i <= c ? '#8a7ab0' : next ? '#fff2c8' : '#e8dcff', a);
      if (i > 0 && L[i - 1].tw && i > c) D.img('twirl', x, y, Math.floor(t * 6) % 4, a);
      if (next && !G.mod('SR')) { D.img('mark', x, y - 1, Math.floor(t * 8) % 4); cible(D, x, y, L[i - 1].t - now, G.win[0], '#ffd27a', 1, 11); } }
    // le cercle que suit l'astre qui tourne
    const px = X(piv[0]), py = Y(piv[1]); if (G.set.orbit !== false && G.set.orbit !== 0 && !G.mod('SR')) D.ring(px, py, U, '#fff4e0', .28, 1, 3);
    // les deux astres : celui qui est posé et celui qui tourne (ils échangent leur rôle à chaque dalle), la traînée, le lien
    const sun = c % 2 === 0, qx = X(piv[0] + Math.cos(ang)), qy = Y(piv[1] + Math.sin(ang));
    for (let i = 6; i >= 1; i--) { const aa = ang - sg * i * .09; D.img(sun ? 'trailM' : 'trailS', X(piv[0] + Math.cos(aa)), Y(piv[1] + Math.sin(aa)), 6 - i, .65); }
    D.img(sun ? 'sun' : 'moon', px, py, Math.floor(t * 6) % 4); D.img(sun ? 'moon' : 'sun', qx, qy, Math.floor(t * 6) % 4);
    fxDraw(G, D, ox, oy);
    D.post(.7, .55, .42, .0014, .02); D.grade(['#ff9ab0', '#5ac8b8', '#c8402a', '#b8f0e8'][z], .08, 1.06, 1.1);
    if (z === 2) D.light(LW * .7 - cx * .02, 72 - cy * .02, 60, '#ff7a3a', .35); if (z === 3) D.light(LW * .85, 30, 90, '#fff0c8', .35);
    D.light(px, py, 26, sun ? '#ffb04a' : '#7ab0ff', .55); D.light(qx, qy, 22, sun ? '#7ab0ff' : '#ffb04a', .6);
    { const nx = T[c + 1]; if (nx) D.light(X(nx[0]), Y(nx[1]), 16 + 3 * Math.sin(t * 8), '#ffe08a', .35); }
    for (let i = Math.max(0, c - 3); i <= c; i++) { const q = (G.t - G.pulse[i]) / .45; if (q >= 0 && q < 1) { const [x0, y0] = T[i]; if (G.st[i] === 1) D.shock(X(x0), Y(y0), 6 + q * 60, 5 * (1 - q)); else { D.shake(4 * (1 - q)); D.flash('#ff3050', .12 * (1 - q * 2)); } } }
  },
  tick(G, now, auto) { tickBase(G, now, auto); void tap; void lerp; void ai; },
};
// le bas d'un décor (640 de large) : répété en largeur, son milieu en y
const PAYS = [[[384, .02, 0, 1], [450, .07, 0, 1.6]], [[318, .01, 0, 0], [300, .04, 4, .6], [352, .07, 0, 1], [306, .14, 0, 1.4]], [[270, .02, 2, 0], [330, .08, 0, 1]], [[456, .01, 0, 0], [420, .04, 3, 1], [300, .1, 0, 1.4]]];  // chaque plan : le bas de l'image (y), sa vitesse, son vent, sa part du mouvement en hauteur
