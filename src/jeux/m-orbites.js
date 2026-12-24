// Orbites : une planète tourne autour d'un soleil, sur l'une de trois orbites. Chaque étoile est posée sur l'orbite voisine :
// ↑ pour sauter vers l'extérieur, ↓ vers l'intérieur, au moment où la planète passe à côté d'elle.
// Une étoile dorée avec une flèche vers l'extérieur : saut vers l'extérieur ; bleue, flèche vers le soleil : vers l'intérieur. L'arc à parcourir jusqu'à elle s'éclaire.
// Chaque étoile attrapée s'allume dans une constellation du fond (un décor, discret).
// En plus : l'étoile rouge (les deux touches ensemble : la planète repart dans l'autre sens), l'étoile double (deux appuis rapides
// de la même touche : deux orbites d'un coup), l'astéroïde (la 3e touche lance la lune qui tourne autour de la planète, et le brise).
import { cl, hash, judge, tap, tickBase, fxAdd, fxDraw, eff, TAU, bande, cible } from './noyau.js';

const RO = [46, 76, 106];  // les rayons des trois orbites
// les constellations : des étoiles du fond reliées dans l'ordre (x, y en part de l'écran), 8 étoiles chacune
// (faites au début de la partie : hash vient du socle, qui charge les modes)
let CONS = null;
const mkCons = () => Array.from({length: 6}, (_, c) => Array.from({length: 8}, (_, i) => { const a = hash(c * 13 + i * 1.7) * TAU, r = .06 + hash(c * 7 + i * 3.1) * .08, side = c % 2 ? .8 : .2, cy = .18 + (c >> 1) * .32;
  return [side + Math.cos(a) * r * .6 + (i - 3.5) * .012, cy + Math.sin(a) * r]; }));
export default {
  px: true, LH: 270,
  keys: {ArrowUp: 1, KeyJ: 1, KeyK: 1, KeyW: 1, ArrowDown: 0, KeyF: 0, KeyD: 0, KeyS: 0, Space: 2, KeyG: 2, KeyH: 2},
  init(G) {
    CONS ||= mkCons();
    G.lap = G.beat * (G.mod('TE') ? 4.5 : 8); G.o = 1; G.jt = -9; G.jf = 1; G.hurt = -9; G.lit = 0; G.cons = [];
    G.moonT = -9; G.moonTo = [0, 0]; G.flipT = -9;
    let o = 1; for (const n of G.notes) { n.from = o; n.to = n.to ?? cl(o + (n.lane ? 1 : -1), 0, 2); o = n.to; }
    // le sens de rotation : il s'inverse à chaque étoile rouge (prévu d'avance, pour que les étoiles soient à leur place)
    G.rv = [[-1e9, -Math.PI / 2 - TAU * 1e9 / G.lap, 1]]; for (const n of G.notes) if (n.kind === 'rev' && n.lane === 0) { const [, , d] = G.rv.at(-1); G.rv.push([n.t, this.th(G, n.t), -d]); }
  },
  seg(G, t) { const R = G.rv; let i = R.length - 1; while (i > 0 && R[i][0] > t) i--; return R[i]; },
  th(G, t) { const [t0, a0, d] = this.seg(G, t); return a0 + d * TAU * (t - t0) / G.lap; },
  onJudge(G, k, n) {
    const a = this.th(G, n.t), r = RO[n.to];
    if (n.kind === 'moon') { G.moonT = G.t; G.moonTo = [Math.cos(a + .6) * 16, Math.sin(a + .6) * 16]; n.broke = k < 2;
      if (k < 2) { G.lit++; eff(G, 'explosion_large', Math.cos(a) * r + G.moonTo[0], Math.sin(a) * r + G.moonTo[1], {z: 1, life: .5}); for (let q = 0; q < 14; q++) { const b = q / 14 * TAU; fxAdd(G, {x: Math.cos(a) * r + G.moonTo[0], y: Math.sin(a) * r + G.moonTo[1], vx: Math.cos(b) * 60, vy: Math.sin(b) * 60, g: 40, life: .45, c: q % 3 ? '#8a7a6a' : '#fff4c0', s: 2}); } }
      else G.hurt = G.t; return; }
    if (n.kind === 'rev') { if (k < 2) { if (n.lane === 0) G.flipT = G.t; eff(G, 'lightning_burst', Math.cos(a) * r, Math.sin(a) * r, {z: 1, life: .35}); for (let q = 0; q < 8; q++) { const b = q / 8 * TAU; fxAdd(G, {x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.cos(b) * 50, vy: Math.sin(b) * 50, life: .35, c: q % 2 ? '#ffd0c8' : '#ff4a5a', s: 2}); } } else G.hurt = G.t; return; }
    G.jf = G.o; G.o = n.to; G.jt = G.t;
    if (k < 2) { G.lit++; if (G.lit % 8 === 0) G.consT = G.t; eff(G, 'explosion_magic', Math.cos(a) * r, Math.sin(a) * r, {z: k ? 1 : 1.5, life: .42}); for (let q = 0; q < 12; q++) { const b = q / 12 * TAU; fxAdd(G, {x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.cos(b) * 55, vy: Math.sin(b) * 55, life: .4, c: q % 2 ? '#fff4c0' : '#ffd27a', s: 2}); } }
    else { G.hurt = G.t; eff(G, 'hit_blunt', Math.cos(a) * RO[n.from], Math.sin(a) * RO[n.from], {life: .35}); for (let q = 0; q < 10; q++) { const b = q / 10 * TAU; fxAdd(G, {x: Math.cos(a) * RO[n.from], y: Math.sin(a) * RO[n.from], vx: Math.cos(b) * 40, vy: Math.sin(b) * 40, g: 60, life: .5, c: q % 2 ? '#a08a7a' : '#ff7a4a', s: 2}); } } },
  tick(G, now, auto) { tickBase(G, now, auto); },
  draw(G, D, now, t) {
    const LW = D.LW, cx = Math.round(LW / 2), cy = 135, A = G.A, M = this;
    // le fond : l'espace et les constellations ; les étoiles allumées (une par étoile attrapée) sont reliées par un trait
    for (const q of [0, 1]) { bande(D, 'space', 1, t * 1.5 - q * 172, 240 * (q + 1)); bande(D, 'sky2', .8, t * 3 + q * 90, 240 * (q + 1)); }  // la bande de poussière continue d'une rangée à l'autre (172)
    D.img('loin', LW * .62, 96, 0, .8, {sx: 1.5}); D.img('ring', LW * .1, 74, 0, .9, {sx: 1.5}); D.img('big', LW * .93, 236, 0, .9, {sx: 1.5});
    for (let c = 0; c < CONS.length; c++) { const S = CONS[c], on = cl(G.lit - c * 8, 0, 8);
      for (let i = 0; i < 8; i++) { const [x, y] = S[i], X = x * LW, Y = y * 270; if (i > 0 && i < on) { const [px, py] = S[i - 1]; D.line(px * LW, py * 270, X, Y, '#8ab8ff', .22, 1, 2); }
        D.img(i < on ? 'cstarOn' : 'cstar', X, Y, i < on ? Math.floor(t * 4 + i) % 4 : 0, i < on ? .6 : .3); } }
    // le soleil : un cœur qui bat avec la musique, une couronne qui tourne
    const ph = ((now % G.beat) + G.beat) % G.beat / G.beat; D.img('corona', cx, cy, Math.floor(t * 6) % 4, .85); D.img('sun', cx, cy, 0, 1, {sx: 1 + .06 * (1 - ph) ** 3});
    // les trois orbites : pointillées, celle de la planète plus claire
    for (let i = 0; i < 3; i++) D.ring(cx, cy, RO[i], i === G.o ? '#a8c8ff' : '#4a5a9a', i === G.o ? .6 : .35, 1, 3);
    const pos = (o, a) => [cx + Math.cos(a) * RO[o], cy + Math.sin(a) * RO[o]];
    // les étoiles à attraper et les astéroïdes qui barrent l'orbite qu'on quitte (de la plus lointaine à la plus proche)
    // l'arc que la planète va parcourir jusqu'à la prochaine étoile, éclairé
    const nx0 = G.notes.slice(G.i0, G.i0 + 4).find(n => !n.done);
    if (nx0 && nx0.t - now < A) { const a0 = M.th(G, now), a1 = M.th(G, nx0.t), st = Math.max(1, Math.ceil((a1 - a0) * RO[G.o] / 4)); for (let q = 0; q <= st; q++) { const b = a0 + (a1 - a0) * q / st; D.rect(cx + Math.cos(b) * RO[G.o] - 1, cy + Math.sin(b) * RO[G.o] - 1, 2, 2, '#fff2c8', .85); } }
    let revT = -9;
    for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i], p = (n.t - now) / A; if (p > 1.1) break; if (n.done && !(n.kind === 'moon' && p > -.1 && !n.broke)) continue; const a = M.th(G, n.t), first = n === nx0, al = (G.set.hd ? cl((p - .15) / .3, 0, 1) : cl((1.1 - p) * 5, 0, 1)) * (first ? 1 : .7);
      if (n.kind === 'rev') { if (n.t === revT) continue; revT = n.t; const [sx, sy] = pos(n.from, a), tx = -Math.sin(a), ty = Math.cos(a);
        // deux flèches le long de l'orbite, l'une vers l'autre : on fait demi-tour
        for (const s1 of [1, -1]) { const hx = sx + tx * 11 * s1, hy = sy + ty * 11 * s1; for (const s2 of [1, -1]) D.line(hx, hy, hx + tx * 4 * s1 + Math.cos(a) * 3 * s2, hy + ty * 4 * s1 + Math.sin(a) * 3 * s2, '#ff5a5a', al, 2); }
        D.img('starR', sx, sy, Math.floor(t * 8 + i) % 4, al); if (first) cible(D, sx, sy, n.t - now, G.win[0], '#ff5a5a', al, 11); continue; }
      if (n.kind === 'moon') { const [px, py] = pos(n.from, a), d = 16 + p * 170, rx = px + Math.cos(a + .6) * d, ry = py + Math.sin(a + .6) * d;
        D.img('rock', rx, ry, Math.floor(t * 6) % 4, cl(al + (p < 0 ? 1 : 0), 0, 1)); if (first) cible(D, rx, ry, n.t - now, G.win[0], '#c8c8d8', al, 11); continue; }
      if (n.kind === 'dbl1') { const [mx, my] = pos(n.to, a); D.rect(mx - 1, my - 1, 3, 3, n.to > n.from ? '#ffd27a' : '#7ad7ff', al * .8); continue; }
      const out = n.to > n.from, col = out ? '#ffd27a' : '#7ad7ff', from = n.kind === 'dbl2' ? G.notes[i - 1]?.from ?? n.from : n.from, [fx, fy] = pos(from, a), [sx, sy] = pos(n.to, a);
      D.line(fx, fy, sx, sy, col, al * (first || n.kind === 'dbl2' ? .9 : .4), 1, first ? 0 : 2);
      // la flèche du saut, sur l'étoile : vers l'extérieur ou vers le soleil (deux pour l'étoile double)
      const ux = Math.cos(a) * (out ? 1 : -1), uy = Math.sin(a) * (out ? 1 : -1);
      for (const off of n.kind === 'dbl2' ? [13, 18] : [11]) { const hx = sx + ux * off, hy = sy + uy * off; for (const s2 of [1, -1]) D.line(hx, hy, hx - ux * 5 + -uy * 4 * s2, hy - uy * 5 + ux * 4 * s2, col, al, 2); }
      D.img(n.kind === 'dbl2' ? 'starD' : 'star', sx, sy, Math.floor(t * 8 + i) % 4, al); if (!out) D.rect(sx - 3, sy - 3, 6, 6, '#7ad7ff', al * .45);
      if (first || (n.kind === 'dbl2' && G.notes[i - 1] === nx0)) cible(D, sx, sy, n.t - now, G.win[0], col, al, 11); }
    // la planète : elle file sur son orbite, saute d'une orbite à l'autre en arc, laisse une traînée
    const a = M.th(G, now), k = cl((G.t - G.jt) / .12, 0, 1), r = RO[G.jf] + (RO[G.o] - RO[G.jf]) * (1 - (1 - k) ** 2);
    const dir = M.seg(G, now)[2]; if (G.set.trail !== false && G.set.trail !== 0) for (let i = 8; i >= 1; i--) { const b = a - dir * i * .045; D.img('trail', cx + Math.cos(b) * RO[G.o], cy + Math.sin(b) * RO[G.o], 8 - i, .7); }
    const hurt = G.t - G.hurt < .3 && Math.floor(G.t * 30) % 2; D.img('planet', cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.floor(t * 4) % 4, hurt ? .4 : 1);
    // la lune : elle tourne autour de la planète ; lancée, elle file vers l'astéroïde puis revient
    { const plx = cx + Math.cos(a) * r, ply = cy + Math.sin(a) * r, mq = (G.t - G.moonT) / .4;
      let mx = plx + Math.cos(t * 5) * 9, my = ply + Math.sin(t * 5) * 9;
      if (mq < 1) { const k2 = mq < .25 ? mq / .25 : 1 - (mq - .25) / .75; mx += (plx + G.moonTo[0] - mx) * k2; my += (ply + G.moonTo[1] - my) * k2; }
      D.img('moon', Math.round(mx), Math.round(my)); }
    if (G.t - G.flipT < .3) D.ring(cx, cy, RO[G.o] + Math.round((G.t - G.flipT) * 40), '#ff5a5a', .5 * (1 - (G.t - G.flipT) / .3), 1);
    fxDraw(G, D, cx, cy);
    D.post(.85, .5, .45, .0016, .02); D.grade('#ff9a8a', .1, 1.08, 1.1);
    D.light(cx, cy, 70, '#ff8a3a', .4 + .2 * (1 - ph)); D.light(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 14, '#7ad7ff', .45);
    for (let i = G.i0; i < Math.min(G.notes.length, G.i0 + 6); i++) { const n = G.notes[i], p = (n.t - now) / A; if (p > 1 || n.done) continue; const [sx, sy] = pos(n.to, M.th(G, n.t)); D.light(sx, sy, 12, '#ffd27a', .4 * (1 - p)); }
    const jq = (G.t - G.jt) / .5; if (jq < 1) { const [jx, jy] = pos(G.o, a); if (G.t - G.hurt < .5) { D.shake(4 * (1 - jq)); D.flash('#ff4a2a', .1 * (1 - jq)); } else D.shock(jx, jy, 5 + jq * 55, 6 * (1 - jq)); }
    
    void tap; void judge;
  },
};
