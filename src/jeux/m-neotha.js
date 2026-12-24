// NeoTha : façon Rhythia. Une grille de 3 × 3 cases vue de face ; les notes (des carrés arrondis lumineux) arrivent du fond, en perspective.
// La souris déplace librement un curseur : une note est touchée si le curseur est dans son carré quand elle atteint la grille.
// Les positions sont libres (pas seulement les 9 cases), comme les maps « quantum » de Rhythia. Dessin lisse (pas en pixels).
import { cl, lerp, hash, judge, hsound, tickBase } from './noyau.js';

const COLS = [['#ff7eb6', '#7ad7ff'], ['#ffffff', '#ffffff'], ['#ff8a5c', '#ffd25c', '#7cff9a', '#5cc8ff', '#b78cff'], ['#c9a7ff', '#8fdcc6']];
export const NEOTHA_COLS = ['Rose et bleu', 'Blanc', 'Arc-en-ciel', 'Lilas et menthe'];
export const NEOTHA_ALL = [...new Set(COLS.flat())];
const K9 = {KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyZ: 6, KeyX: 7, KeyC: 8, Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8};
export default {
  px: false, LH: 1080,
  keys: K9,
  init(G) {
    G.cur = [1, 1]; G.aim = [1, 1]; G.trail = []; G.pops = [];
    G.App = G.A * .85;  // le temps d'approche (s)
    G.sens = (G.set.sens || 100) / 100; G.hb = G.mod('PC') ? .38 : G.mod('GC') ? .85 : .57;  // la moitié du carré touché (1.14 case par défaut, comme Rhythia)
    G.palette = COLS[G.set.cols | 0] || COLS[0];
    for (const n of G.notes) { if (n.gx == null) { n.gx = n.lane % 3; n.gy = Math.floor(n.lane / 3); } }
  },
  // une touche : le curseur va au milieu de la case (pour jouer sans souris)
  act(G, a, down) { if (!down) return; G.cur = [a % 3, Math.floor(a / 3)]; G.keyAt = G.t; },
  mouse(G, x, y) {
    // la souris : le centre de l'écran est le milieu de la grille ; la sensibilité l'élargit ou la resserre
    const Z = G.LH * .62 * (G.set.zoom || 100) / 100, cell = Z / 3, LW = G.W / (G.H / G.LH), e = .5 + (G.set.edge ?? 35) / 100;
    G.cur = [cl(1 + (x - LW / 2) / cell * G.sens, -e, 2 + e), cl(1 + (y - G.LH / 2) / cell * G.sens, -e, 2 + e)];
  },
  onPos(G, n) { return Math.abs(G.cur[0] - n.gx) <= G.hb && Math.abs(G.cur[1] - n.gy) <= G.hb; },
  tick(G, now, auto) {
    if (auto) {  // le jeu automatique : le curseur glisse vers la prochaine note
      const n = G.notes.slice(G.i0, G.i0 + 8).find(q => !q.done); if (n) { const k = cl(1 - (n.t - now) / .25, 0, 1) ** 1.5, from = G.autoFrom && G.autoN === n ? G.autoFrom : (G.autoFrom = [...G.cur], G.autoN = n, G.autoFrom); G.cur = [lerp(from[0], n.gx, k), lerp(from[1], n.gy, k)]; }
    }
    // une note se joue en arrivant sur la grille (pas avant) : touchée si le curseur est dedans, ratée sinon
    const L = G.notes; while (G.i0 < L.length && L[G.i0].done && L[G.i0].tdone) G.i0++;
    for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > .05) break; if (n.done) continue;
      if (now >= n.t - .012 && G.M.onPos(G, n)) { n.done = true; n.tdone = true; hsound(G, n); judge(G, 0, null, n); G.pops.push([n.gx, n.gy, G.t, 0, n.i]); }
      else if (now > n.t + G.win[1]) { n.done = true; n.tdone = true; judge(G, 2, null, n); G.pops.push([n.gx, n.gy, G.t, 1, n.i]); } }
    void tickBase;
  },
  draw(G, D, now, t) {
    const LW = D.LW, LH = D.LH, Z = LH * .62 * (G.set.zoom || 100) / 100, cell = Z / 3, par = (G.set.par ?? 30) / 100;
    // la caméra suit un peu le curseur (parallaxe) : la grille glisse à l'opposé, le point de fuite aussi
    const px = (G.cur[0] - 1) * cell * .12 * par, py = (G.cur[1] - 1) * cell * .12 * par, gx0 = LW / 2 - Z / 2 - px, gy0 = LH / 2 - Z / 2 - py, vx = LW / 2 - px * 2.2, vy = LH / 2 - py * 2.2;
    const at = (x, y) => [gx0 + (x + .5) * cell, gy0 + (y + .5) * cell];
    // le fond : presque noir, un léger halo au centre, des poussières qui viennent vers nous
    D.rect(0, 0, LW, LH, '#05040a');
    if (G.set.sky !== false && G.set.sky !== 0) {  // l'espace, loin derrière : il glisse un peu avec le curseur, un autre ciel à chaque tiers du morceau
      const L = G.notes, t0 = L[0]?.t ?? 0, d = ((L.at(-1)?.t ?? 60) - t0) / 3, v = cl(Math.floor((now - t0) / d), 0, 2), s0 = Math.floor(hash(L.length * 1.3 + d) * 12), kz = v ? cl((now - t0 - v * d) / 2.5, 0, 1) : 1, z = Math.max(4, Math.ceil((LW + 80) / 512)), sn = (q) => Math.round(q / z) * z;
      const x = sn(LW / 2 - px * 1.4 + Math.sin(now * .05) * 20), y = sn(LH / 2 - py * 1.2); if (kz < 1) D.img('espace', x, y, (s0 + v * 5 - 5) % 12, 1, {sx: z}); D.img('espace', x, y, (s0 + v * 5) % 12, kz, {sx: z}); }
    else D.img('halo', vx, vy, 0, .55, {sx: LW / 256 * 1.2, sy: LH / 256 * 1.2});
    if (G.set.dust !== false && G.set.dust !== 0) for (let i = 0; i < 70; i++) { const ph = (t * .18 + hash(i * 1.7)) % 1, a = hash(i * 3.3) * Math.PI * 2, r = 80 + hash(i * 7.1) * LW * .55, s = 1 / (1 + 7 * (1 - ph)), x = vx + Math.cos(a) * r * s * 1.6, y = vy + Math.sin(a) * r * s * 1.6;
      D.img('dust', x, y, 0, Math.min(1, ph * 2) * .5, {sx: .15 + s * .5}); }
    // la grille : son cadre et ses lignes, discrets
    // la grille : un panneau sombre, un cadre fin qui bat la mesure, des équerres aux coins, le centre de chaque case, la case visée un peu éclairée
    const pc = G.palette[0], bp = 1 - ((now / G.beat) % 1 + 1) % 1, on = (G.set.grid ?? 1);
    D.rect(gx0 - 6, gy0 - 6, Z + 12, Z + 12, '#0b0918', .55);
    const hx = Math.round(cl(G.cur[0], 0, 2)), hy = Math.round(cl(G.cur[1], 0, 2)); if (!G.mod('FA')) D.rect(gx0 + hx * cell + 3, gy0 + hy * cell + 3, cell - 6, cell - 6, '#ffffff', .035);
    if (on) for (let k = 1; k < 3; k++) { D.line(gx0 + k * cell, gy0 + 8, gx0 + k * cell, gy0 + Z - 8, '#ffffff', .055, 2); D.line(gx0 + 8, gy0 + k * cell, gx0 + Z - 8, gy0 + k * cell, '#ffffff', .055, 2); }
    if (on) for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) D.rect(gx0 + (xx + .5) * cell - 2, gy0 + (yy + .5) * cell - 2, 4, 4, '#ffffff', .14);
    const fa = .2 + .12 * bp; for (const [x0, y0, x1, y1] of [[gx0, gy0, gx0 + Z, gy0], [gx0, gy0 + Z, gx0 + Z, gy0 + Z], [gx0, gy0, gx0, gy0 + Z], [gx0 + Z, gy0, gx0 + Z, gy0 + Z]]) D.line(x0, y0, x1, y1, '#ffffff', fa, 2);
    const bl = cell * .3; for (const [x, y, dx, dy] of [[gx0, gy0, 1, 1], [gx0 + Z, gy0, -1, 1], [gx0, gy0 + Z, 1, -1], [gx0 + Z, gy0 + Z, -1, -1]]) { D.line(x - dx * 4, y - dy * 4, x + dx * bl, y - dy * 4, pc, .85, 5); D.line(x - dx * 4, y - dy * 4, x - dx * 4, y + dy * bl, pc, .85, 5); }
    // les notes, de la plus loin à la plus proche : elles grandissent en approchant, s'allument en entrant dans la vue
    const A = G.App, L = G.notes, V = [];
    for (let i = G.i0; i < L.length; i++) { const n = L[i], p = (n.t - now) / A; if (p > 1) break; if (n.done) continue; V.push([n, p]); }
    const fade = (G.set.fadein ?? 30) / 100, size = cell * .92 * G.hb / .57;  // le carré dessiné est celui qui compte
    const seen = !G.mod('FA');
    for (let k = V.length - 1; k >= 0; k--) { const [n, p] = V[k], s = 1 / (1 + 8 * Math.max(0, p)), [x, y] = at(n.gx, n.gy), sx = vx + (x - vx) * s, sy = vy + (y - vy) * s;
      let a = fade > 0 ? cl((1 - p) / fade, 0, 1) : 1; if (G.set.hd) a *= cl((p - .15) / .25, 0, 1); const c = G.palette[n.i % G.palette.length].slice(1), z = size * s / 128;
      D.img('fill' + c, sx, sy, 0, a * .55, {sx: z}); D.img('note' + c, sx, sy, 0, a, {sx: z}); }
    // les notes jouées : touchées, elles s'ouvrent et s'éteignent ; ratées, elles passent devant nous en rouge
    G.pops = G.pops.filter(q => t - q[2] < .4);
    for (const [nx, ny, t0, miss, i] of G.pops) { const q = (t - t0) / (miss ? .4 : .22), [x, y] = at(nx, ny), c = G.palette[i % G.palette.length].slice(1);
      if (miss) { const s = 1 + q * 1.3, sx = vx + (x - vx) * s, sy = vy + (y - vy) * s; D.img('miss', sx, sy, 0, (1 - q) * .8, {sx: size * s / 128}); }
      else { D.img('note' + c, x, y, 0, (1 - q) * .9, {sx: size * (1 + q * .25) / 128, add: true}); D.img('p_magic_03', x, y, 0, (1 - q) * .35, {sx: size * (1 + q * .7) / 128, add: true}); } }
    // le curseur et sa traînée
    const [cx, cy] = at(G.cur[0], G.cur[1]); G.trail.push([cx, cy, t]); while (G.trail.length && t - G.trail[0][2] > .12) G.trail.shift();
    if (seen && (G.set.trail ?? 1)) for (let i = 0; i < G.trail.length - 1; i++) { const [x, y, tt] = G.trail[i], q = 1 - (t - tt) / .12; D.img('cursor', x, y, 0, q * .35, {sx: (.12 + q * .14) * (G.set.csize || 100) / 100}); }
    if (seen) D.img('cursor', cx, cy, 0, 1, {sx: .5 * (G.set.csize || 100) / 100}); if (seen) D.light(cx, cy, size * .45, '#ff7ac8', .18);
    D.post(.42, .66, .42, .0012, .018); D.grade('#7a5aff', .07, 1.06, 1.08);
    for (const [nx, ny, t0, miss] of G.pops) { const q = (t - t0) / .4, [x, y] = at(nx, ny);
      if (!miss) { D.shock(x, y, size * (.4 + q * 1.5), 7 * (1 - q)); D.light(x, y, size * .8, '#ffffff', .2 * (1 - q)); } else { D.shake(4 * (1 - q)); D.flash('#ff2040', .07 * (1 - q * 2)); } }
  },
};
