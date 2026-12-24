// Glide : un biplan vole vers la droite, au-dessus de onze paysages, sur quatre altitudes. Les cercles magiques arrivent : il faut être à leur altitude
// quand ils passent (↑ ↓, 1 à 4 ou la souris). Les longues notes : un courant d'air à suivre jusqu'au bout. Les portes roses : Espace (le turbo).
// En pixel art (LH 270).
import { cl, hash, tap, tickBase, fxAdd, fxDraw, eff, calmTimes, bande } from './noyau.js';

// les paysages : le ciel (une image de « ciel », ou rien si le premier plan de l'image le contient), puis chaque plan [image, son bas, sa vitesse, sa transparence] ;
// eau : la bande qui ondule ; puffs : des nuages qui passent tout près ; soir, nuit : la lumière
const SC = [
  {L: [['a0', 297, .01], ['a1', 297, .05]], eau: [193, 270], puffs: 1},  // la mer
  {L: [['b0', 297, .01], ['b1', 297, .035]], eau: [222, 270], soir: 1},  // le couchant
  {L: [['c0', 297, .015], ['c1', 297, .05], ['c2', 297, .13], ['c3', 284, .4]]},  // la montagne verte
  {L: [['d0', 297, .01], ['d1', 297, .035], ['d2', 297, .12], ['d3', 300, .34]]},  // la prairie
  {ciel: 0, L: [['e0', 250, .03], ['e1', 264, .09], ['e2', 270, .22], ['e3', 276, .5]]},  // le désert
  {ciel: 1, L: [['f0', 256, .05], ['f1', 262, .16], ['f2', 274, .45]], soir: 1},  // les sommets enneigés
  {ciel: 2, L: [['g0', 246, .06], ['g1', 262, .12], ['g2', 270, .42]], nuit: 1},  // la promenade, la nuit
  {haut: '#000000', L: [['h0', 270, 0], ['h1', 200, .01], ['h2', 270, .02], ['h3', 270, .06], ['h4', 270, .14], ['h5', 270, .14]], eau: [241, 270], nuit: 1},  // la grande ville
  {ciel: 3, L: [['i0', 196, .03], ['i1', 214, .06], ['i2', 276, .16]], puffs: 1, soir: 1},  // les nuages de feu
  {ciel: 4, L: [['j0', 256, .07], ['j1', 262, .2], ['j2', 278, .5]], toit: '#19332d'},  // la jungle
  {ciel: 5, L: [['k0', 270, .03], ['k1', 292, .15]], puffs: 1},  // le grand bois bleu
];
const NEZ = 34;  // les cercles et les portes arrivent sur le nez de l'avion à leur instant, pas sur son milieu
const HX = 105, Y0 = 206, DY = 42, Y = (l) => Y0 - l * DY, NSC = SC.length, COL = ['#7aff9a', '#5ae8ff', '#c9a7ff', '#ffd25a', '#ff9ad8'];  // l'avion (x), la hauteur de chaque altitude, leurs couleurs
const ss = (q) => q * q * (3 - 2 * q);  // la courbe d'un piqué ou d'une remontée
export default {
  px: true, LH: 270,
  keys: {ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Space: 4},
  init(G) {
    // les décors (un pas de 4 sur 11 : chaque morceau fait un autre tour) : un toutes les 25 s environ (3 à 8), en commençant par un décor tiré de la map  si le réglage le demande ; sinon un seul, tiré de la map
    { const L = G.notes, t0 = L[0]?.t ?? 0, t1 = L.at(-1)?.t ?? 60, n = !G.set.scenes ? 1 : cl(Math.round((t1 - t0) / 25), 3, 8), s0 = Math.floor(hash(t1 * 1.7 + L.length) * NSC);
      G.scn = Array.from({length: n}, (_, i) => (s0 + i * 4) % NSC); G.zone = Array.from({length: n - 1}, (_, i) => t0 + (t1 - t0) * (i + 1) / n); }
    G.gust = G.mod('VT') ? calmTimes(G, G.beat * 8).map((t, i) => [t, hash(t * 3.3 + i) < .5 ? 1 : -1]) : []; G.gi = 0;
    G.pos = 1; G.posF = 1; G.boost = -9; G.hurt = -9; G.dist = 0; G.lt = 0; G.trail = []; G.pass = []; G.mouseAim = G.set.mouse !== false && G.set.mouse !== 0; },
  act(G, a, down, code, now) {
    if (a === 4) return tap(G, 4, down, code, now);
    if (!down) return; G.mAt = null; G.pos = a === 'U' ? Math.min(3, G.pos + 1) : a === 'D' ? Math.max(0, G.pos - 1) : cl(a | 0, 0, 3);
  },
  // un piqué ou une remontée : au départ, être à l'altitude de l'anneau ; ensuite toute altitude sur le chemin compte, et il faut être arrivé
  // pour le dernier quart (un seul appui suffit : 1 à 4 sur l'altitude d'arrivée, ou ↑ ↓)
  onPos(G, n) { if (n.kind !== 'dive' || !n.done) return G.pos === n.lane; const q = (G.now - n.t) / (n.end - n.t), lo = Math.min(n.lane, n.to), hi = Math.max(n.lane, n.to);
    return q < .75 ? G.pos >= lo && G.pos <= hi : G.pos === n.to; },
  // la souris : l'altitude jugée est la plus proche, mais l'avion suit la souris en continu (en douceur, piqués compris)
  mouse(G, x, y) { if (!G.mouseAim) return; const a = cl((Y0 - y) / DY, 0, 3); G.pos = Math.round(a); G.mAlt = a; G.mAt = G.t; },
  onJudge(G, k, n, tail) {
    if (k < 2) { G.pass.push([n.lane, G.t]); if (n.lane === 4) G.boost = G.t; const y0 = n.lane === 4 ? Y(G.posF) : Y(n.lane);
      if (!tail) { eff(G, n.lane === 4 ? 'burst2' : 'burst' + n.lane, HX + 24, y0, {z: n.lane === 4 ? 3 : 1, life: .3}); eff(G, 'hit_sparks', HX + 26, y0, {z: k ? 1 : 1.5, life: .3});
        for (let q = 0; q < (k ? 8 : 14); q++) { const a = hash(q + n.t) * Math.PI * 2, s = 40 + hash(q * 3 + n.t) * 90; fxAdd(G, {x: HX + 10, y: y0, vx: Math.cos(a) * s - 60, vy: Math.sin(a) * s, life: .4, c: q % 3 ? COL[n.lane] : '#ffffff', s: 2}); } } }
    else { G.hurt = G.t; eff(G, 'hit_blunt', HX + 10, Y(G.posF), {life: .35}); }
  },
  tick(G, now, auto) {
    const dt = cl(G.t - G.lt, 0, .05); G.lt = G.t;
    // Rafales : le vent pousse d'une altitude (dans l'autre sens au bord), une flèche l'annonce ; le jeu automatique se replace tout seul
    while (G.gi < G.gust.length && now >= G.gust[G.gi][0]) { if (now - G.gust[G.gi][0] < .5) { G.pos += gustDir(G); G.mAt = null; } G.gi++; }
    // l'avion rejoint son altitude en moins d'un dixième de seconde ; dans un piqué ou une remontée qu'on suit, il trace la courbe du courant
    const dv = G.notes.slice(G.i0, G.i0 + 8).find(n => n.kind === 'dive' && n.held && !n.tdone && now < n.end), goal = dv && G.pos === dv.to ? dv.lane + (dv.to - dv.lane) * ss(cl((now - dv.t) / (dv.end - dv.t), 0, 1)) : G.pos;
    const byMouse = G.mAt != null && G.t - G.mAt < .6 && !auto;  // la souris vient de bouger : elle mène, les touches reprennent la main dès qu'on s'en sert
    const pf = G.posF; G.posF += ((byMouse ? G.mAlt : goal) - G.posF) * Math.min(1, dt * (byMouse ? 22 : dv ? 18 : 34)); G.vF = dt > 0 ? (G.posF - pf) / dt : 0;
    G.dist += dt * (1 + 1.5 * cl(1 - (G.t - G.boost) / .8, 0, 1)); for (G.tt = (G.tt || 0) + dt; G.tt > .017; G.tt -= .017) { G.trail.unshift(G.posF); if (G.trail.length > 30) G.trail.pop(); }
    // le jeu automatique : rester dans un courant d'air jusqu'à sa fin, sinon aller à l'altitude du prochain anneau
    if (auto) { const L = G.notes, h = L.slice(G.i0, G.i0 + 16).find(n => n.j && n.held && !n.tdone), nx = L.slice(G.i0, G.i0 + 16).find(n => n.j && !n.done);
      if (h && now < h.end) G.pos = h.kind === 'dive' && now > h.t + .05 ? h.to : h.lane; else if (nx && nx.t - now < .18) G.pos = nx.lane; }
    tickBase(G, now, auto, false);
  },
  draw(G, D, now, t) {
    const LW = D.LW, span = LW - HX + 38, xOf = (tt) => HX + NEZ + (tt - now) / G.A * span, run = G.dist * span / G.A, L = G.notes, bo = cl(1 - (G.t - G.boost) / .8, 0, 1);
    // le paysage, plan par plan ; le précédent dessous pendant le fondu
    const z = G.zone.filter(q => now >= q).length, kz = z ? cl((now - G.zone[z - 1]) / 2.5, 0, 1) : 1;
    const scene = (v, a) => { const S = SC[G.scn[v]]; if (S.haut) D.rect(0, 0, LW, 110, S.haut, a); if (S.ciel != null) D.img('ciel', LW / 2, 135, S.ciel, a, {sx: LW / 8 + 1, sy: 1});
      for (const [name, yb, k] of S.L) bande(D, name, a, run * k, yb, 1);
      if (S.toit) D.rect(0, 0, LW, 83, S.toit, a);  // le feuillage continue jusqu'en haut
      if (S.puffs) bande(D, 'puff', a * .3, run * .42, 306, 1, 330); };
    if (kz < 1) scene(z - 1, 1); scene(z, kz); const S = SC[G.scn[z]];
    // les notes : la moitié de derrière des anneaux, les courants d'air, les portes
    const vis = []; for (let i = G.i0; i < L.length; i++) { const n = L[i], x = xOf(n.t); if (x > LW + 50) break; if (n.done && (!n.hold || n.tdone)) continue; vis.push(n); }
    const al = (x) => G.set.hd ? cl((x - HX) / (span * .45) - .2, 0, 1) : 1, rf = (l) => l * 12 + Math.floor(t * 14) % 12;
    for (const n of vis) { const x = xOf(n.t);
      if (n.lane === 4) { D.img('gate', x, 135, Math.floor(t * 10) % 5, al(x) * .85); D.light(x, 130, 60, '#ff7ac8', .3 * al(x)); continue; }
      if (n.hold) { const x0 = Math.max(n.done ? HX : x, HX - 5), xe = xOf(n.end), x1 = Math.min(xe, LW + 8), dive = n.kind === 'dive', yq = (xx) => dive ? Y(n.lane + (n.to - n.lane) * ss(cl((xx - x) / Math.max(1, xe - x), 0, 1))) : Y(n.lane), c = COL[dive ? n.to : n.lane], on = n.held ? 1 : .75;
        // le courant d'air : un ruban bordé de sombre, des chevrons clairs qui filent vers l'avion
        for (let q = Math.floor(x0 / 4) * 4; q < x1; q += 4) { const y = Math.round(yq(q) + Math.sin(t * 6 + q * .05) * 1.5), a = al(q) * on, f = ((q + Math.floor(run) % 24) % 24 + 24) % 24; D.rect(q, y - 8, 4, 17, '#0a1020', .35 * a); D.rect(q, y - 7, 4, 2, c, a); D.rect(q, y + 6, 4, 2, c, a); D.rect(q, y - 5, 4, 11, c, .3 * a);
          if (f < 8) { D.rect(q, y - 4 + (f >> 1), 4, 2, '#ffffff', .8 * a); D.rect(q, y + 3 - (f >> 1), 4, 2, '#ffffff', .8 * a); } }
        if (!n.tdone && xe < LW + 20) D.img('ringB', xe, Y(dive ? n.to : n.lane), rf(dive ? n.to : n.lane), al(xe), {sx: .7}); }
      if (!n.done) { D.img('ringB', x, Y(n.lane), rf(n.lane), al(x)); D.light(x, Y(n.lane), 26, COL[n.lane], .22 * al(x)); } }
    // le biplan : il lève ou baisse le nez quand il change d'altitude, l'hélice tourne, une traînée blanche repasse là où il est passé
    const gy = Y(G.posF) + Math.sin(t * 3) * 2, hurt = G.t - G.hurt < .3, rot = cl(-(G.vF || 0) * .035, -.45, .45); G.nez = (G.nez || 0) + (rot - (G.nez || 0)) * .35;
    const T = G.trail.map((_, q) => { const L = G.trail.slice(Math.max(0, q - 4), q + 5); return Y(L.reduce((a, b) => a + b, 0) / L.length) + 1; });  // adoucie
    for (let q = 1; q < T.length; q++) D.line(HX - 40 - (q - 1) * 4, T[q - 1], HX - 40 - q * 4, T[q], bo ? '#ff9ad8' : '#ffffff', (.45 + bo * .3) * (1 - q / G.trail.length), 3);
    if (!hurt || Math.floor(t * 30) % 2) { D.img('avion', HX - 6, gy - 2, cl(G.set.avion | 0, 0, 3), 1, {rot: G.nez});
      const hx = HX - 6 + Math.cos(G.nez) * 38, hy = gy - 2 + Math.sin(G.nez) * 38, r = 5 + Math.floor(t * 24) % 3 * 4; D.line(hx + Math.sin(G.nez) * r, hy - Math.cos(G.nez) * r, hx - Math.sin(G.nez) * r, hy + Math.cos(G.nez) * r, '#e8ecff', .75, 2); }
    if (bo > 0) D.img('embers_rising', HX - 40, gy, Math.floor(t * 16) % 12, bo, {sx: 1.5, rot: -Math.PI / 2});
    // la moitié de devant des cercles (l'avion passe dedans)
    for (const n of vis) if (n.lane < 4) { const x = xOf(n.t), xe = xOf(n.end), l = n.kind === 'dive' ? n.to : n.lane; if (!n.done) D.img('ringF', x, Y(n.lane), rf(n.lane), al(x)); if (n.hold && !n.tdone && xe < LW + 20) D.img('ringF', xe, Y(l), rf(l), al(xe), {sx: .7}); }
    { const g = G.gust[G.gi]; if (g && g[0] - now < .8) { const d = gustDir(G), y = Y(G.posF) - d * (34 + Math.sin(t * 14) * 3), a = cl((g[0] - now < .8 ? .8 - (g[0] - now) : 0) * 4, 0, 1);  // la flèche du vent, au-dessus ou au-dessous du planeur
      for (const k of [0, 8]) for (const s of [-1, 1]) D.line(HX + s * 11, y + d * (k + 10), HX, y + d * k, '#ffffff', a * (k ? .5 : .95), 3); } }
    // les traits de vitesse du turbo
    if (bo > 0) for (let q = 0; q < 18; q++) { const y = 20 + hash(q * 2.3) * 230, w = 30 + hash(q * 5) * 50, x = LW - ((t * 650 + hash(q) * LW) % (LW + 90)); D.rect(x, y, w, 1, '#ffffff', bo * .7); }
    fxDraw(G, D);
    // l'eau ondule ; le flou de mouvement, en option, reste léger
    if (S.eau && kz > .5) D.water(S.eau[0], S.eau[1], .5);
    if (G.set.blur) D.blur(0, cl(-(G.vF || 0) * .1, -1, 1));
    // la lumière : douce le jour, plus chaude le soir ; les cercles traversés, le turbo
    D.post(.3 + bo * .3, .75, .3, .0008 + bo * .003, .015); D.grade(S.nuit ? '#5a7ae8' : S.soir ? '#ff9a6a' : '#ffe8c0', .06, 1.03, 1.06);
    if (S.nuit || S.soir) D.light(HX, gy, 44, '#ffd8a8', .22);
    if (G.scn[z] === 6) for (let x = 206 - ((Math.round(run * .42) % 320) + 320) % 320 - 320; x < LW + 40; x += 320) D.light(x, 169, 34, '#ffd070', .5 * kz);  // les réverbères de la promenade
    G.pass = G.pass.filter(p => G.t - p[1] < .45);
    for (const [l, t0] of G.pass) { const q = (G.t - t0) / .45, y = l === 4 ? gy : Y(l); D.light(HX + NEZ, y, 44, COL[l], .28 * (1 - q)); D.shock(HX + NEZ, y, 10 + q * (l === 4 ? 90 : 40), (l === 4 ? 2.5 : 1) * (1 - q)); }
    if (bo > .7) D.flash('#ffffff', .1 * (bo - .7) / .3);
    if (G.t - G.hurt < .3) { const q = (G.t - G.hurt) / .3; D.shake(3 * (1 - q)); D.flash('#ff2a4a', .1 * (1 - q)); }
  },
};
const gustDir = (G) => { const d = G.gust[G.gi][1]; return G.pos + d < 0 || G.pos + d > 3 ? -d : d; };
