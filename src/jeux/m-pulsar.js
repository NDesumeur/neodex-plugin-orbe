// Pulsar : une étoile qui pulse au milieu, un bouclier large qui tourne autour d'elle (la souris donne sa direction, ← → le tournent d'un huitième).
// Les comètes arrivent de 8 directions : une comète est arrêtée si le bouclier la couvre quand elle touche le cercle (pas besoin de cliquer).
// Les anneaux (les sons forts) se resserrent sur l'étoile : Espace, F ou J quand ils touchent le cercle.
import { cl, hash, judge, tap, tickBase, fxAdd, fxDraw, eff, TAU, bande } from './noyau.js';

const RS = 62;  // le rayon du cercle du bouclier
const ang = (l) => l * TAU / 8;
const dA = (a, b) => { const d = ((a - b) % TAU + TAU * 1.5) % TAU - Math.PI; return Math.abs(d); };
export default {
  px: true, LH: 270,
  keys: {ArrowLeft: 'L', ArrowRight: 'R', KeyA: 'L', KeyD: 'R', KeyQ: 'L', KeyE: 'R', Space: 8, KeyF: 8, KeyJ: 8, KeyK: 8},
  init(G) { G.sa = -Math.PI / 2; G.sgo = G.sa; G.arc = (G.mod('BE') ? 44 : G.mod('BG') ? 160 : 80) * Math.PI / 180; G.flash = -9; G.hurt = -9; G.mouseAim = G.set.mouse !== false && G.set.mouse !== 0; },
  act(G, a, down, code, now) {
    if (a === 'L' || a === 'R') { if (down) { const k = Math.round(G.sgo / (TAU / 8)) + (a === 'R' ? 1 : -1); G.sgo = k * TAU / 8; } return; }
    tap(G, a, down, code, now);
  },
  mouse(G, x, y) { if (G.mouseAim && G.LW) G.sgo = Math.atan2(y - 135, x - G.LW / 2); },  // G.LW n'existe qu'après le premier dessin : avant, l'angle serait NaN pour toute la partie
  onPos(G, n) { return dA(G.sa, ang(n.lane)) <= G.arc / 2; },
  onJudge(G, k, n) { const a = n.lane === 8 ? null : ang(n.lane);
    if (k < 2) { G.flash = G.t; if (a == null) eff(G, 'lightning_burst', 0, 0, {z: 3, life: .4}); else { eff(G, 'hex_shield_hit', 0, 0, {z: (RS * 2 + 6) / 44, rot: a + Math.PI / 4, life: .3, al: .7}); eff(G, 'hit_flash', Math.cos(a) * (RS + 4), Math.sin(a) * (RS + 4), {z: k ? 1 : 1.5, life: .28}); } (G.hfx ||= []).push([a ?? 0, a == null, G.t]); const N = n.lane === 8 ? 24 : 10; for (let q = 0; q < N; q++) { const b = a == null ? q / N * TAU : a + (hash(q + n.t) - .5) * 1.2, r = a == null ? RS : RS + 2, sp = 30 + hash(q * 7 + n.t) * 70;
      fxAdd(G, {x: Math.cos(b) * r, y: Math.sin(b) * r, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, life: .4, c: ['#ffffff', '#c9f0ff', '#b48cff'][q % 3], s: 2}); } }
    else { G.hurt = G.t; eff(G, 'explosion_large', 0, 0, {life: .5}); } },
  tick(G, now, auto) {
    if (auto) { const n = G.notes.slice(G.i0, G.i0 + 8).find(q => !q.done && q.lane < 8); if (n && n.t - now < .2) G.sgo = ang(n.lane) + Math.round((G.sa - ang(n.lane)) / TAU) * TAU; }
    // le bouclier suit sa direction vite mais sans sauter (par le plus court chemin)
    let d = ((G.sgo - G.sa) % TAU + TAU * 1.5) % TAU - Math.PI; const dt = Math.min(.05, Math.max(0, G.t - (G.lt ?? G.t))); G.lt = G.t; G.sa += d * Math.min(1, dt * 30);
    tickBase(G, now, auto, false);
  },
  draw(G, D, now, t) {
    const LW = D.LW, cx = Math.round(LW / 2), cy = 135, A = G.A, beat = G.beat || .5, ph = ((now % beat) + beat) % beat / beat;
    // le fond : l'espace, une nébuleuse, des étoiles qui scintillent
    for (const y of [240, 480]) { bande(D, 'space', 1, t * 2, y); bande(D, 'stars', .8, t * 5, y); }
    D.rect(0, 0, LW, 270, '#04030e', .42);
    D.img('planet', LW * .87, 226, 0, .8, {sx: 1.5}); D.img('planet2', LW * .13, 46, 0, .7, {sx: 1.5});
    for (let i = 0; i < 4; i++) { const w = LW + 120, x = ((hash(i * 4.1) * w - t * (5 + i * 2)) % w + w) % w - 60; D.img(i % 2 ? 'ast' : 'ast2', x, 24 + hash(i * 7.3) * 222, 0, .45, {sx: 1.5}); }
    for (let i = 0; i < 40; i++) D.img('twinkle', hash(i * 1.9) * LW, hash(i * 3.7) * 270, Math.floor(t * 3 + i * .7) % 4, .8);
    // les 8 routes des comètes : des pointillés qui partent du cercle
    for (let l = 0; l < 8; l++) { const a = ang(l), c = Math.cos(a), s = Math.sin(a); D.line(cx + c * (RS + 6), cy + s * (RS + 6), cx + c * 230, cy + s * 230, '#5a4a9a', .5, 1, 3); }
    // l'étoile : un cœur qui bat avec la musique, un éclat rouge quand une comète passe
    const pul = 1 + .08 * (1 - ph) ** 3, hurt = cl(1 - (G.t - G.hurt) / .3, 0, 1);
    D.img('halo', cx, cy, 0, .7 + .3 * (1 - ph), {sx: pul}); D.img('core', cx, cy, Math.floor(t * 8) % 4); if (hurt) D.img('coreHurt', cx, cy, 0, hurt);
    // le cercle du bouclier, et le repère de la prochaine comète
    D.ring(cx, cy, RS, '#7a6ac8', .35, 1, 2);
    const nx = G.notes.slice(G.i0, G.i0 + 12).find(n => !n.done && n.lane < 8);
    if (nx && nx.t - now < A * 1.2) { const a = ang(nx.lane); D.img('mark', cx + Math.cos(a) * (RS - 9), cy + Math.sin(a) * (RS - 9), nx.lane, .9); }
    // les anneaux : un cercle qui se resserre jusqu'au cercle du bouclier
    for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i], p = (n.t - now) / A; if (p > 1.05) break; if (n.done || n.lane !== 8) continue; const r = RS + 5 + p * 170; if (r < RS) continue;  // il touche le bord du bouclier à l'instant pile
      D.ring(cx, cy, r, '#ffd27a', cl(1.2 - p, .2, 1), 2); D.ring(cx, cy, r + 3, '#ff8a5a', cl(1 - p, 0, .6), 1, 2); }
    // les comètes : elles filent vers le cercle depuis leur direction, leur traînée derrière elles
    for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i], p = (n.t - now) / A; if (p > 1.05) break; if (n.done || n.lane === 8) continue; const a = ang(n.lane), r = RS + p * 190;
      const al = G.set.hd ? cl((p - .2) / .3, 0, 1) : cl((1.05 - p) * 6, 0, 1); D.img('comet', cx + Math.cos(a) * r, cy + Math.sin(a) * r, n.lane, al); }
    // le bouclier : un arc épais, brillant au milieu, qui s'illumine quand il arrête une comète
    const fl = cl(1 - (G.t - G.flash) / .18, 0, 1), half = G.arc / 2, n = Math.ceil(G.arc * RS / 1.5);
    for (let q = 0; q <= n; q++) { const a = G.sa - half + G.arc * q / n, e = 1 - Math.abs(q / n - .5) * 2, c = Math.cos(a), s = Math.sin(a);
      for (let w = -3; w <= 3; w++) { const r = RS + w, aw = Math.abs(w), col = aw === 0 ? (fl > .3 ? '#ffffff' : '#e4f8ff') : aw === 1 ? '#7ad7ff' : aw === 2 ? '#4a8ae8' : '#2a3a98'; D.rect(cx + c * r - 1, cy + s * r - 1, 2, 2, col, aw === 3 ? .6 : cl(.6 + e * .4 + fl * .4, 0, 1)); } }
    for (const k of [-1, 1]) { const a = G.sa + k * half; D.img('tip', cx + Math.cos(a) * RS, cy + Math.sin(a) * RS); }
    fxDraw(G, D, cx, cy);
    D.post(1, .42, .5, .0025, .022); D.grade('#8a6aff', .14, 1.1, 1.15);
    D.light(cx, cy, 40 * pul, '#b48cff', .55 + .25 * (1 - ph)); D.light(cx + Math.cos(G.sa) * RS, cy + Math.sin(G.sa) * RS, 22, '#7ad7ff', .35 + fl * .5);
    (G.hfx ||= []); G.hfx = G.hfx.filter(e => G.t - e[2] < .45);
    for (const [a, ring, t0] of G.hfx) { const q = (G.t - t0) / .45; if (ring) D.shock(cx, cy, RS + q * 150, 10 * (1 - q)); else D.shock(cx + Math.cos(a) * RS, cy + Math.sin(a) * RS, 4 + q * 60, 7 * (1 - q)); }
    if (hurt) { D.shake(5 * hurt); D.flash('#ff2a4a', .12 * hurt); }
  },
};
