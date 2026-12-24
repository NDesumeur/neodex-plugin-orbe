// Kaleido : un cristal au milieu, quatre socles en flèche autour (gauche, bas, haut, droite), et une seule ouverture qui tourne.
// Les gemmes partent du bord de l'écran vers leur socle ; ← → tournent le cristal d'un quart de tour : la gemme est prise si l'ouverture
// est face à elle quand elle arrive. Les longues notes : un faisceau, garder l'ouverture face à lui jusqu'à son étoile.
// En pixel art (LH 270). Le centre est petit et chaque voie va jusqu'au bord : on voit les éclats arriver de loin, et plus tôt
// sur les maps faciles (le temps d'approche est allongé, d'autant plus que la map a peu d'étoiles).
import { cl, hash, tickBase, fxAdd, fxDraw, eff, vis, calmTimes } from './noyau.js';

const COL = ['#ff5ab4', '#5ae8ff', '#7aff9a', '#ffd25a'];
const DIR = [[-1, 0], [0, 1], [0, -1], [1, 0]], R = 31, Q = [3, 1, 0, 2];  // Q : la voie de chaque quart de tour (droite, bas, gauche, haut)  // la direction de chaque voie, la distance des socles au milieu
export default {
  px: true, LH: 270,
  keys: {ArrowLeft: 'L', KeyA: 'L', KeyF: 'L', ArrowRight: 'R', KeyD: 'R', KeyJ: 'R'},
  init(G) { G.qt = 3; G.qa = 3; G.pos = Q[3]; G.turnAt = -9; G.hitAt = [-9, -9, -9, -9]; G.hurt = -9; G.spin = 0; G.spinV = .15; G.waves = []; G.lt = 0; G.two = G.mod('DO'); G.gust = G.mod('TF') ? calmTimes(G, G.beat * 8) : []; G.gi = 0; G.A *= cl(1.9 - (G.stars ?? 4) * .12, 1.15, 1.8); },
  onJudge(G, k, n, tail) {
    if (k < 2) { const l = n.lane; G.hitAt[l] = G.t; G.spinV += tail ? .6 : 1.2; G.waves.push([l, G.t, tail ? 1 : 0]);
      if (!tail) eff(G, k ? 'hit_sparks' : 'hit_flash', DIR[l][0] * (R + 10), DIR[l][1] * (R + 10), {z: 1, life: .22, al: .9});  // petit et bref : il ne cache jamais la flèche d'après
      if (!tail) for (let q = 0; q < 10; q++) { const a = Math.atan2(DIR[l][1], DIR[l][0]) + (hash(q + n.t) - .5) * 2.4, s = 60 + hash(q * 7 + n.t) * 140; fxAdd(G, {x: DIR[l][0] * R, y: DIR[l][1] * R, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .4, c: q % 3 ? COL[l] : '#ffffff', s: 2}); }
      if (G.combo && G.combo % 50 === 0) { G.waves.push([-1, G.t, 2]); eff(G, 'explosion_magic', 0, 0, {z: 4, life: .5, al: .7, add: true}); } }
    else G.hurt = G.t;
  },
  onPos(G, n) { return G.pos === n.lane || (G.two && G.pos === 3 - n.lane); },  // Double ouverture : la voie d'en face compte aussi
  // un quart de tour par appui (→ dans le sens des aiguilles d'une montre) ; la position compte tout de suite, le dessin la rattrape
  act(G, a, down) { if (!down || (a !== 'L' && a !== 'R')) return; G.qt += a === 'R' ? 1 : -1; G.pos = Q[((G.qt % 4) + 4) % 4]; G.turnAt = G.t; },
  tick(G, now, auto) { const dt = cl(G.t - G.lt, 0, .05); G.lt = G.t; G.spinV += (.15 - G.spinV) * Math.min(1, dt * 3); G.spin += G.spinV * dt;
    while (G.gi < G.gust.length && now >= G.gust[G.gi]) { if (now - G.gust[G.gi] < .5) this.act(G, G.gi % 2 ? 'L' : 'R', true); G.gi++; }  // Tournis
    tickBase(G, now, auto);
    if (auto && Q[((G.qt % 4) + 4) % 4] !== G.pos) { const d = ((Q.indexOf(G.pos) - G.qt) % 4 + 4) % 4; G.qt += d === 3 ? -1 : d; G.turnAt = G.t; }
    G.qa += (G.qt - G.qa) * Math.min(1, dt * 28); },
  draw(G, D, now, t) {
    const LW = D.LW, cx = Math.round(LW / 2), cy = 135, bt = ((now / G.beat) % 1 + 1) % 1, pul = (1 - bt) ** 3;
    const reach = (l) => (DIR[l][0] ? LW / 2 : 135) - R - 10;  // la course d'une voie : du bord de l'écran au socle
    // le fond : la grotte en miroir, immobile, plus claire avec le combo
    D.img('bg', cx, cy, 0, 1, {sx: Math.max(1, LW / 512)});
    if (G.combo > 20) D.img('bg', cx, cy, 0, cl((G.combo - 20) / 300, 0, .25), {sx: Math.max(1, LW / 512), add: true});
    // les quatre rails : des pointillés du socle au bord, qui défilent vers le milieu
    for (let l = 0; l < 4; l++) { const [dx, dy] = DIR[l], L = reach(l); for (let q = 14 - ((now / G.beat * 8) % 8); q < L; q += 8) D.rect(cx + dx * (R + q) - (dx ? 1 : 0), cy + dy * (R + q) - (dy ? 1 : 0), dx ? 3 : 1, dy ? 3 : 1, COL[l], .35); }
    // le cristal : il bat la mesure et scintille
    D.img('core', cx, cy - (pul > .7 ? 1 : 0), Math.floor(G.spin * 2) % 4);
    // les socles : éteints, sauf celui de l'ouverture ; l'ouverture elle-même, un arc de points qui tourne autour du cristal
    for (let l = 0; l < 4; l++) { const [dx, dy] = DIR[l], x = cx + dx * R, y = cy + dy * R, hq = (G.t - G.hitAt[l]) / .15;
      D.img('sock', x, y, l, l === G.pos ? 1 : .4); if (l === G.pos) D.img('sockOn', x, y, l, hq < 1 ? 1 : .75); }
    const soon = G.gust[G.gi] - now < .6 && Math.floor(t * 12) % 2;  // Tournis : l'ouverture clignote juste avant de tourner
    if (!soon) for (const h of G.two ? [0, 2] : [0]) { const a0 = (G.qa + h) * Math.PI / 2, c = COL[h ? 3 - G.pos : G.pos], kick = cl(1 - (G.t - G.turnAt) / .15, 0, 1); for (let q = -4; q <= 4; q++) { const b = a0 + q * .13; D.rect(Math.round(cx + Math.cos(b) * (R + 13 + kick * 2)) - 1, Math.round(cy + Math.sin(b) * (R + 13 + kick * 2)) - 1, 2, 2, Math.abs(q) < 2 ? '#ffffff' : c, 1 - Math.abs(q) * .1); } }
    // les éclats et les faisceaux, du plus loin au plus proche
    vis(G, (n, p) => { const l = n.lane, [dx, dy] = DIR[l], L = reach(l), a = G.set.hd ? cl((p - .25) / .3, 0, 1) : 1, d = (q) => Math.round(R + cl(q, 0, 1.2) * L);
      if (n.hold) { const d0 = n.done ? R : d(p), d1 = d((n.end - now) / G.A); if (d1 > d0) { D.img('beam', cx + dx * (d0 + d1) / 2, cy + dy * (d0 + d1) / 2, l, a * (n.held ? 1 : .6), {sx: (d1 - d0) / 8, sy: 1, rot: dy ? Math.PI / 2 : 0}); D.img('cap', cx + dx * d1, cy + dy * d1, l, a); } if (n.done) return; }
      if (G.set.trail !== false && G.set.trail !== 0) for (let q = 1; q <= 2; q++) D.img('gem', cx + dx * (d(p) + q * 9), cy + dy * (d(p) + q * 9), l, a * (.3 - q * .1));
      D.img('gem', cx + dx * d(p), cy + dy * d(p), l, a); }, 1.2, -.2);
    // les ondes : un anneau qui part du socle (ou du cristal, tous les 50 de combo)
    G.waves = G.waves.filter(w => G.t - w[1] < .4);
    for (const [l, t0, kind] of G.waves) { const q = (G.t - t0) / .4, x = l < 0 ? cx : cx + DIR[l][0] * R, y = l < 0 ? cy : cy + DIR[l][1] * R; D.ring(x, y, Math.round((l < 0 ? 14 : 8) + q * (l < 0 ? 120 : 22)), l < 0 ? '#ffffff' : COL[l], (1 - q) * (kind === 1 ? .4 : .9), 1); }
    fxDraw(G, D, cx, cy);
    // la lumière : le cristal, les socles frappés, les ondes de choc
    D.post(.55, .55, .45, .0012, .02); D.grade('#a06aff', .08, 1.06, 1.1);
    D.light(cx, cy, 40 + pul * 14, '#c9a7ff', .4 + pul * .2);
    for (let l = 0; l < 4; l++) { const q = (G.t - G.hitAt[l]) / .3; if (q < 1) D.light(cx + DIR[l][0] * R, cy + DIR[l][1] * R, 30, COL[l], .6 * (1 - q)); else if (l === G.pos) D.light(cx + DIR[l][0] * R, cy + DIR[l][1] * R, 18, COL[l], .3); }
    for (const [l, t0, kind] of G.waves) { const q = (G.t - t0) / .4; if (kind !== 1) D.shock(l < 0 ? cx : cx + DIR[l][0] * R, l < 0 ? cy : cy + DIR[l][1] * R, 10 + q * (l < 0 ? 170 : 60), (l < 0 ? 8 : 4) * (1 - q)); }
    if (G.waves.some(w => w[0] < 0 && G.t - w[1] < .2)) D.flash('#ffffff', .1);
    if (G.t - G.hurt < .3) { const q = (G.t - G.hurt) / .3; D.shake(3 * (1 - q)); D.flash('#ff2a4a', .12 * (1 - q)); }
  },
};
