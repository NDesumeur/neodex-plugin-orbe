// Dash : elle court vers la droite ; les ennemis arrivent sur deux voies, en l'air et au sol.
// Une touche du haut : elle saute et frappe en l'air ; une touche du bas : elle frappe au sol. Deux ennemis à la fois : les deux touches.
// Les longues notes : un ruban à tenir (elle glisse dessus). Les notes de musique entre les ennemis se ramassent toutes seules.
// En pixel art (LH 270). Une ville par map, parmi trois : le couchant violet, les bars au néon, la rue du motel.
import { cl, hash, tap, tickBase, fxAdd, fxDraw, eff, bande } from './noyau.js';

const NEZ = 22;  // c'est l'avant de l'ennemi (et pas son milieu) qui atteint la cible à l'instant de frapper
const HX = 140, HERO = 80, YA = 138, YG = 226, Z = 1.5;  // la frappe (x), la coureuse (x), la voie du haut et celle du bas (y des pieds), l'échelle des images
const GROUND = [['goblin', 'mush', 'hound'], ['mush', 'hound', 'goblin'], ['hound', 'goblin', 'mush']], AIR = [['eye', 'eye', 'drone'], ['eye2', 'drone', 'eye2'], ['drone2', 'eye', 'drone2']];
const POSE = {run: [0, 8], up: [8, 3], down: [11, 3], atk: [14, 8], airatk: [22, 8], hurt: [30, 6]};  // la première image de chaque geste, et combien
const HIT = .26;  // la durée d'un coup (s)
// les trois plans de chaque ville : le bas de l'image (y) et sa vitesse
const CITY = [[[270, .03], [248, .1], [226, .3]], [[266, .04], [236, .12], [252, .34]], [[388, .03], [382, .1], [270, .34]]];
const JUMP = .38;  // la durée d'un saut (s)
export default {
  px: true, LH: 270,
  keys: {KeyJ: 0, KeyK: 0, KeyI: 0, ArrowUp: 0, KeyF: 1, KeyD: 1, KeyS: 1, ArrowDown: 1},
  init(G) {
    G.jump = -9; G.slash = [-9, -9]; G.hurt = -9; G.dead = []; G.pick = new Set(); G.picked = [];
    // les notes de musique à ramasser : entre deux ennemis espacés, sur la voie du sol
    G.bits = []; const L = G.notes;
    for (let k = 0; k + 1 < L.length; k++) { const a = L[k].end ?? L[k].t, b = L[k + 1].t, n = Math.min(3, Math.floor((b - a) / .2)); if (b - a > .45) for (let q = 1; q <= n; q++) G.bits.push({t: a + (b - a) * q / (n + 1)}); }
    // la ville de la map
    G.ville = Math.floor(hash((L.at(-1)?.t ?? 60) * 1.7 + L.length) * 3);
    for (const n of G.notes) { const z = G.ville; n.kind = (n.lane ? GROUND : AIR)[z][Math.floor(hash(n.t * (n.lane ? 3.1 : 5.7)) * 3)]; }
  },
  act(G, a, down, code, now) {
    if (down) { if (a === 0) G.jump = G.t; G.slash[a] = G.t; }
    tap(G, a, down, code, now);
  },
  onJudge(G, k, n, tail) {
    if (tail) return;
    if (k < 2) { const y = (n.lane ? YG : YA) - 28; G.dead.push({kind: n.kind, lane: n.lane, t0: G.t, sp: hash(n.t) * 2 - 1}); if (n.lane === 0) G.jump = Math.max(G.jump, G.t - .02); G.slash[n.lane] = G.t;
      eff(G, n.lane ? 'explosion_cartoon' : 'hit_flash', HX + 14, y, {z: n.lane ? 1.5 : 2.5, life: .32}); eff(G, 'hit_sparks', HX + 20, y, {life: .4}); if (G.combo && G.combo % 50 === 0) eff(G, 'confetti_burst', HX + 20, y - 30, {z: 3, life: .8});
      for (let q = 0; q < 12; q++) fxAdd(G, {x: HX + 5, y, vx: 50 + hash(q + n.t) * 150, vy: (hash(q * 3 + n.t) - .5) * 175, g: 350, life: .45, c: ['#fff6c8', '#ffd25a', '#ff8ab4'][q % 3], s: 2}); }
    else { G.hurt = G.t; eff(G, 'hit_blunt', HX, (n.lane ? YG : YA) - 28, {life: .35}); }
  },
  tick(G, now, auto) {
    if (auto) for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i]; if (n.t > now) break; if (!n.done) { if (n.lane === 0) G.jump = G.t; G.slash[n.lane] = G.t; } }
    tickBase(G, now, auto);
  },
  draw(G, D, now, t) {
    const LW = D.LW, span = LW - HX + 50, xOf = (tt) => HX + NEZ + (tt - now) / G.A * span, run = now * span / G.A, L = G.notes;
    // la ville de cette map, la même du début à la fin
    const z = G.ville;
    const scene = (v, a) => {
      CITY[v].forEach(([y, k], q) => bande(D, 'v' + v + q, a, run * k, y)); D.rect(0, 0, LW, 222, '#0a0618', [.2, .3, .34][v] * a); bande(D, 'road' + v, a, run, 270);
    };
    scene(z, 1);
    // les deux cibles : où frapper en l'air et au sol (elles battent la mesure)
    const bt = ((now / G.beat) % 1 + 1) % 1;
    D.img('targetA', HX, YA - 28, bt < .2 ? 1 : 0, .9); D.img('targetG', HX, YG - 28, bt < .2 ? 1 : 0, .9);
    // les notes de musique à ramasser : prises en passant (une étincelle les remplace)
    for (const b of G.bits) { const x = xOf(b.t); if (x > LW + 16) break; if (x < HX + NEZ) { if (!G.pick.has(b)) { G.pick.add(b); G.picked.push(G.t); fxAdd(G, {x: HX, y: YG - 30, vx: -15, vy: -65, life: .4, c: '#ffe28a', s: 2}); } continue; }
      D.img('bit', Math.round(x), YG - 30 + Math.round(Math.sin(t * 6 + b.t * 3) * 3), Math.floor(t * 6 + b.t) % 4); }
    G.picked = G.picked.filter(q => G.t - q < .3);
    // les ennemis, du plus loin au plus proche ; les longues notes : un ruban jusqu'à leur fin
    let holdA = false, holdG = false;
    for (let i = L.length - 1; i >= G.i0; i--) { const n = L[i], x = xOf(n.t); if (x > LW + 36) continue;
      if (n.hold && n.held) { if (n.lane) holdG = true; else holdA = true; }
      if (n.done && (!n.hold || n.tdone)) continue;
      const y = (n.lane ? YG : YA) - 28, a = G.set.hd ? cl((x - HX) / (span * .45) - .2, 0, 1) : 1;
      if (n.hold) { const xe = xOf(n.end), x0 = Math.max(n.done ? HX : x, HX), x1 = Math.min(xe, LW + 16);
        for (let q = x0; q < x1; q += 16) D.img('ribbon', Math.round(q + 8), y, Math.floor(q / 16 + t * 10) % 3, a); if (xe < LW + 16) D.img('ribbonEnd', Math.round(xe), y, 0, a, {rot: t * 3}); if (n.done) continue; }
      const [, h, k] = D.size(n.kind); if (n.lane) D.img('shadow', Math.round(x), YG, 0, a, {sx: 1.6});
      D.img(n.kind, Math.round(x), n.lane ? YG + 1 - h * Z / 2 : y + Math.round(Math.sin(t * 5 + i) * 3), Math.floor(t * 12 + i) % (k - 1), a, {sx: Z});
    }
    // les ennemis battus : projetés en l'air en tournant
    G.dead = G.dead.filter(d => t - d.t0 < .6);
    for (const d of G.dead) { const q = t - d.t0, y0 = (d.lane ? YG : YA) - 28; D.img(d.kind, HX + 10 + q * 325, y0 - q * 375 + q * q * 625, D.size(d.kind)[2] - 1, 1 - q / .6, {sx: Z, rot: q * 14 * (d.sp > 0 ? 1 : -1)}); }
    // la coureuse : elle court, saute et lance ses lames en l'air, frappe au sol, a mal quand un ennemi passe
    const ja = t - G.jump, inAir = holdA || ja < JUMP, hy = holdA ? YA : ja < JUMP ? YG - Math.sin(ja / JUMP * Math.PI) * (YG - YA) : YG;
    let pose = 'run', q = t * 1.6 % 1;
    if (t - G.hurt < .3) { pose = 'hurt'; q = (t - G.hurt) / .3; }
    else if (inAir && t - G.slash[0] < HIT) { pose = 'airatk'; q = (t - G.slash[0]) / HIT; }
    else if (!inAir && t - G.slash[1] < HIT) { pose = 'atk'; q = (t - G.slash[1]) / HIT; }
    else if (holdA) { pose = 'down'; q = t * 3 % 1; }
    else if (inAir) { pose = ja < JUMP / 2 ? 'up' : 'down'; q = ja / JUMP * 2 % 1; }
    D.img('shadow', HERO, YG + 1, 0, cl(1 - (YG - hy) / 100, .3, 1), {sx: cl(1 - (YG - hy) / 175, .5, 1)});
    D.img('hero', HERO + 27, Math.round(hy) - 52, POSE[pose][0] + Math.min(POSE[pose][1] - 1, Math.floor(q * POSE[pose][1])), t - G.hurt < .3 && Math.floor(t * 30) % 2 ? .5 : 1, {sx: Z});
    // un éclat sur l'ennemi battu
    for (const d of G.dead) { const q = (t - d.t0) / .25; if (q < 1) D.img('burst', HX + 3, (d.lane ? YG : YA) - 28, Math.floor(q * 4), 1, {add: true}); }
    fxDraw(G, D);
    // un ennemi battu : un coup de vitesse, l'image filée vers l'arrière un dixième de seconde
    { const q = (t - (G.dead.at(-1)?.t0 ?? -9)) / .1; if (q >= 0 && q < 1 && G.set.blur !== false && G.set.blur !== 0) D.blur(-7 * (1 - q), 0); }
    // la lumière : la coureuse et les ennemis se détachent de la nuit ; les coups, les notes ramassées, la douleur
    D.post(.7, .55, .38, .001, .02); D.grade(['#ff8ad0', '#ff9a6a', '#7ac8ff'][z], .07, 1.06, 1.1);
    D.light(HERO + 6, hy - 34, 40, '#ffe0f4', .16);
    for (let i = G.i0; i < L.length; i++) { const n = L[i], x = xOf(n.t); if (x > LW + 36) break; if (!n.done && !G.set.hd) D.light(x, (n.lane ? YG : YA) - 28, 30, n.lane ? '#ffb8d0' : '#a8d8ff', .14); }
    for (const d of G.dead) { const q = (t - d.t0) / .6; if (q < .5) { const y = (d.lane ? YG : YA) - 28; D.shock(HX + 5, y, 8 + q * 100, 5 * (1 - q * 2)); D.light(HX + 5, y, 18, '#fff2c8', .4 * (1 - q * 2)); } }
    for (const q of G.picked) D.light(HX, YG - 30, 15, '#ffe28a', .5 * (1 - (G.t - q) / .3));
    if (t - G.hurt < .3) { const q = (t - G.hurt) / .3; D.shake(4 * (1 - q)); D.flash('#ff2a4a', .14 * (1 - q)); }
  },
};
