// Forge : un atelier de forgeron, une lame posée sur l'enclume. Des braises glissent vers chaque point à frapper et un anneau se resserre dessus :
// c'est le moment quand il recouvre le cercle fixe.
// Acte I (la lame) : n'importe quelle touche, au milieu ; tenir quand le cercle laisse une barre (le marteau bat tant qu'on tient).
// Actes II (la garde) et III (le pommeau) : ← ou D/F frappe à gauche, → ou J/K à droite, les deux à la fois sur les sons forts.
// L'épée change d'un acte à l'autre : une barre rougie, puis une lame orange avec sa garde, puis l'épée d'acier finie.
import { cl, hash, judge, tap, tickBase, fxAdd, fxDraw, eff, anneau } from './noyau.js';

const BY = 176;  // la hauteur de la lame sur l'enclume
const R0 = 13, COUL = ['#ffe08a', '#5ad0ff', '#ff9a5a'];  // le cercle fixe d'un point à frapper ; la couleur de chaque point
const ACTS = ['ACTE I · LA LAME', 'ACTE II · LA GARDE', 'ACTE III · LE POMMEAU'];
export default {
  px: true, LH: 270, any: true,
  keys: {ArrowLeft: 1, KeyD: 1, KeyF: 1, KeyS: 1, ArrowRight: 2, KeyJ: 2, KeyK: 2, KeyL: 2, Space: 0},
  init(G) { G.big = -9; G.bigN = 0; G.strike = [-9, -9, -9]; G.heat = [0, 0, 0]; G.actT = -9; G.act = -1; G.cx = 0;
    const a = G.notes[0]?.t ?? 0, b = G.notes.at(-1)?.t ?? 1; G.t1 = a + (b - a) / 3; G.t2 = a + (b - a) * 2 / 3; },  // les actes : les trois tiers du morceau, comme les notes
  souple: true,  // une barre lâchée trop tôt : « Bien », pas un raté
  // acte I : n'importe quelle touche (ou un clic) joue la note du milieu ; ensuite le clic gauche frappe à gauche, le droit à droite. Le marteau s'abat à chaque appui, même dans le vide
  act(G, a, down, code, now) { if (code === 'm0') a = 1; else if (code === 'm1') a = 2; const nx = G.notes.slice(G.i0, G.i0 + 6).find(n => !n.done); if (nx?.lane === 0) a = 0; else if (down && a === 0) return; if (down) G.strike[a] = G.t; tap(G, a, down, code, now, (n, b) => n.lane === b && !G.notes.slice(n.i + 1, n.i + 8).some(q => q.lane === b && !q.done && Math.abs(q.t - now) < now - n.t)); },  // une note oubliée ne prend pas la frappe de la suivante si celle-ci est plus proche
  px0(G, l) { return G.cx + [0, -46, 46][l]; },
  onJudge(G, k, n, tail) {
    if (k > 1) return; const x = this.px0(G, n.lane); G.strike[n.lane] = G.t; G.heat[n.lane] = 1;
    // un palier de combo (50, 100, 150…) : une gerbe trois fois plus grande, plus haute, avec des braises qui retombent lentement ; plus forte à chaque centaine
    const big = G.combo > 0 && G.combo % 50 === 0 && !tail;
    if (big) { G.big = G.t; G.bigN = G.combo; if (G.set.sparks !== false && G.set.sparks !== 0) for (let q = 0; q < (G.combo % 100 ? 48 : 80); q++) { const a = -Math.PI / 2 + (hash(q * 2.7 + n.t) - .5) * 3, sp = 140 + hash(q * 5.3 + n.t) * (G.combo % 100 ? 260 : 380);
      fxAdd(G, {x: x + (hash(q) - .5) * 10, y: BY - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, life: .7 + hash(q * 9 + n.t) * .7, c: ['#ffffff', '#fff2a0', '#ffd24a', '#ff9a2a', '#ff5a1a'][q % 5], s: q % 3 ? 2 : 3}); } }
    if (big) { eff(G, 'fire_ground', G.cx - 150, 196, {life: .6}); }
    if (G.set.sparks === false || G.set.sparks === 0) return; if (!tail) eff(G, 'hit_metal', x, BY - 8, {z: k ? 1 : 1.5, life: .16}); eff(G, 'hit_sparks', x, BY - 18, {life: .3});
    for (let q = 0; q < (tail ? 6 : 10); q++) { const a = -Math.PI / 2 + (hash(q * 3.3 + n.t) - .5) * 2.6, sp = 60 + hash(q * 7.1 + n.t) * 150;
      fxAdd(G, {x: x + (hash(q) - .5) * 6, y: BY - 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 420, life: .35 + hash(q * 5 + n.t) * .35, c: ['#ffffff', '#fff2a0', '#ffc24a', '#ff8a2a'][q % 4], s: q % 5 ? 1 : 2}); } },
  tick(G, now, auto) {
    if (auto) for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i]; if (n.t > now) break; if (n.held) { const p = Math.floor((now - n.t) / (G.beat / 2)); if (p !== n.lastP) { n.lastP = p; G.strike[0] = G.t; } } }
    for (let l = 0; l < 3; l++) G.heat[l] = Math.max(0, G.heat[l] - .9 * Math.min(.05, G.t - (G.lt ?? G.t))); G.lt = G.t;
    tickBase(G, now, auto);
  },
  draw(G, D, now, t) {
    const LW = D.LW, cx = Math.round(LW / 2), A = G.A; G.cx = cx;
    const act = now < G.t1 ? 0 : now < G.t2 ? 1 : 2; if (act !== G.act) { G.act = act; G.actT = G.t; } const ak = G.t - G.actT;
    // la salle du château, ses torches et sa fenêtre, la forge à gauche avec son feu, le bac d'eau à droite
    D.img('room', cx, 135, 0, 1, {sx: Math.max(1, LW / 640)});
    const fl = .85 + .15 * Math.sin(t * 13) * Math.sin(t * 7.3);
    const Z = {sx: 1.5}, blow = Math.floor(now / G.beat * 2);  // le soufflet pousse sur chaque temps
    D.img('coal', cx - 232, 206, 0, 1, Z); D.img('fireLight', cx - 150, 196, 0, .55 * fl, {add: true}); D.img('furnace', cx - 150, 130, Math.floor(t * 8) % 3, 1, Z);
    D.img('bellows', cx - 76, 222, blow % 2 ? 0 : 2, 1, Z); D.img('table', cx + 212, 180, 0, 1, Z); D.img('tub', cx + 122, 216, 0, 1, Z);
    if (ak < 1.2 || Math.floor(t / 1.2) % 4 === 0) for (const [dx, d] of [[-14, 0], [12, .5]]) D.img('steam_vent', cx + 122 + dx, 186, Math.floor((t * 1.6 + d) % 1 * 8), .8, Z);
    // l'enclume sur sa souche, l'ombre au sol, la lumière chaude de l'épée
    D.img('stone', cx, 218, 0, 1, Z); D.img('anvil', cx, 187, 0, 1, Z);
    const heat = act === 0 ? 1 : act === 1 ? .65 : .25; D.img('bladeGlow', cx, BY, 0, (.35 + .25 * Math.max(...G.heat)) * heat, {add: true});
    // l'épée : son dessin change à chaque acte ; les points frappés rougeoient un moment
    D.img('sword', cx + 4, BY, act, 1, Z);
    for (let l = 0; l < 3; l++) if (G.heat[l] > 0) D.img('hot', this.px0(G, l), BY, 0, G.heat[l], {add: true});
    // la prochaine note de chaque point, et la toute prochaine
    const nx = [null, null, null]; let pro = null; for (let i = G.i0; i < G.notes.length && G.notes[i].t - now < A; i++) { const n = G.notes[i]; if (n.done) continue; pro ??= n; nx[n.lane] ??= n; }
    // le marteau : il s'abat à chaque appui, puis passe au-dessus de la prochaine note et se lève à mesure qu'elle approche
    let last = 0; for (let l = 1; l < 3; l++) if (G.strike[l] > G.strike[last]) last = l;
    const k = G.t - G.strike[last], up = cl((k - .05) / .16, 0, 1), va = up * (pro ? 1 : 0), hx0 = this.px0(G, last), hx = hx0 + ((pro ? this.px0(G, pro.lane) : hx0) - hx0) * va, arme = pro ? va * cl(1 - (pro.t - now) / .45, 0, 1) : 0, an = Math.PI + 1.15 * up * (2 - up) + .75 * arme;
    D.img('hammer', hx + 34 + Math.cos(an) * 20, BY - 12 - up * 8 - arme * 6 + Math.sin(an) * 20, 0, 1, {sx: 2, rot: an + Math.PI / 4});
    if (ak < .8 && act) D.img('level_up', cx, BY - 34, Math.floor(ak / .8 * 14), 1, {sx: 2});  // l'acte change : l'épée prend sa nouvelle forme dans la lumière
    fxDraw(G, D);
    D.post(.55, .66, .5, .0014, .03); D.grade('#ff8a3a', .06, 1.08, 1.12);
    for (const [x, y, r] of TORCHES) D.light(cx + x, y, r + 2 * Math.sin(t * 9 + x), '#ff9a4a', .5); D.light(cx, 122, 40, '#a8b0ff', .25);
    D.light(cx - 150, 182, 70 * fl, '#ff7a2a', .4); D.light(cx, BY, 60, act === 2 ? '#c8d8ff' : '#ff6a1a', (.2 + .15 * Math.max(...G.heat)) * (act === 2 ? .5 : 1));
    D.haze(cx - 175, 110, 50, 70, 1.4); if (act < 2) D.haze(cx - 70, BY - 40, 140, 36, act === 0 ? 1.1 : .6);
    for (let l = 0; l < 3; l++) { const q = (G.t - G.strike[l]) / .35; if (q >= 0 && q < 1) { const x = this.px0(G, l); D.shock(x, BY, 4 + q * 70, 3 * (1 - q)); D.light(x, BY, 20 * (1 - q * .5), '#fff2c8', .2 * (1 - q)); if (q < .3) D.shake(2.5 * (1 - q / .3)); } }
    if (ak < .5) D.flash('#ffd28a', .3 * (1 - ak / .5));
    { const q = (G.t - G.big) / .6; if (q >= 0 && q < 1) { const s100 = G.bigN % 100 === 0; D.shock(cx, BY, 10 + q * (s100 ? 420 : 280), (s100 ? 16 : 11) * (1 - q)); D.light(cx, BY - 40, (s100 ? 220 : 150) * (1 - q * .4), '#ffb84a', .7 * (1 - q)); if (q < .25) D.flash('#fff0c0', (s100 ? .35 : .22) * (1 - q / .25)); if (s100) D.shake(8 * (1 - q)); } }
    // les braises qui montent de la forge
    for (let i = 0; i < 14; i++) { const ph = (t * .4 + hash(i * 2.3)) % 1; D.rect(cx - 160 + hash(i * 5.1) * 24 + Math.sin(t * 2 + i) * 4, 150 - ph * 140, 1, 1, ph < .5 ? '#ffc24a' : '#ff6a2a', 1 - ph); }
    // quand frapper, dessiné par-dessus tout : un cercle fixe sur fond sombre, et l'anneau qui se resserre dessus. Il blanchit quand c'est le moment ; en retard, il passe à l'intérieur
    // les notes à venir : des braises qui glissent vers leur cercle à vitesse constante (au milieu, une de chaque côté : elles se rejoignent). On lit le rythme d'avance ; à l'arrivée, on frappe
    const V = 170, FAR = Math.min(LW / 2 - 60, 230);
    for (const l of act ? [1, 2] : [0]) { const x = this.px0(G, l), w = FAR - Math.abs(x - cx); for (const d of l === 1 ? [-1] : l === 2 ? [1] : [-1, 1]) { D.rect(d < 0 ? x - w : x, BY - 7, w, 15, '#140a10', .55); D.rect(d < 0 ? x - w : x, BY - 7, w, 1, COUL[l], .35); D.rect(d < 0 ? x - w : x, BY + 7, w, 1, COUL[l], .35);
      for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i], q = (n.t - now) * V + (n.t > now ? R0 + 4 : 0); if (q > w) break;  // la braise touche le bord du cercle à l'instant pile
        if (n.lane !== l || (n.done && (!n.hold || n.tdone))) continue; const al = (G.set.hd ? cl((n.t - now - .15) / .3, 0, 1) : 1) * cl((w - q) / 24, 0, 1), y = BY - 5, s0 = Math.max(0, q);
        if (n.hold) { const s1 = Math.min(w, (n.end - now) * V); if (s1 > s0) D.rect(d < 0 ? x - s1 : x + s0, BY - 2, s1 - s0, 5, COUL[l], .6 * al); }
        if (n.done || q < 0) continue; const X = x + d * q; D.rect(X - 4, y - 1, 9, 13, '#140a10', al); D.rect(X - 3, y, 7, 11, COUL[l], al); D.rect(X - 1, y + 2, 3, 7, '#ffffff', al); } } }
    const T0 = Math.min(A, 1);  // une seconde de trajet au plus : assez vite pour bien voir l'instant où ils se touchent
    for (let l = 0; l < 3; l++) { if (!nx[l] && !l === !!act) continue; const x = this.px0(G, l), n = nx[l], ok = n && n.t - now <= .02 && now - n.t <= G.win[0]; D.disc(x, BY, R0 - 2, ok ? '#ffffff' : '#140a10', ok ? .95 : .78); anneau(D, x, BY, R0 + 1, 4, '#140a10', .9); anneau(D, x, BY, R0, 2, ok ? '#ffffff' : COUL[l], 1); D.img('target', x, BY, l, ok ? 0 : .9); }
    for (let i = G.notes.length > G.i0 ? Math.min(G.notes.length, G.i0 + 16) - 1 : -1; i >= G.i0; i--) { const n = G.notes[i], p = (n.t - now) / T0; if (p > 1 || (n.done && (!n.hold || n.tdone))) continue;
      const x = this.px0(G, n.lane), al = G.set.hd ? cl((p - .15) / .3, 0, 1) : cl((1 - p) * 6, 0, 1), c = COUL[n.lane];
      if (!n.done) { const r = Math.max(4, R0 + 4 + p * 75); if (n === nx[n.lane]) { anneau(D, x, BY, r + 1, 5, '#140a10', al * .85); anneau(D, x, BY, r, 3, n.t - now <= .02 ? '#ffffff' : c, al); } }
      if (n.hold && (n.done || n === nx[n.lane])) { const q = n.done ? cl((now - n.t) / (n.end - n.t), 0, 1) : 0, w = 44; D.rect(x - w / 2 - 1, BY + 19, w + 2, 7, '#140a10', al); D.rect(x - w / 2, BY + 20, w, 5, c, al * .3); D.rect(x - w / 2, BY + 20, w * q, 5, c, al); D.rect(x - w / 2, BY + 20, w * q, 1, '#ffffff', al); } }
    // le nom de l'acte, au début de chacun
    if ((G.set.acts ?? true) && ak < 3.4) { const a = cl(ak / .25, 0, 1) * cl((3.4 - ak) / .4, 0, 1); D.rect(0, 40, LW, 22, '#0a0604', .6 * a); const T = (x) => G.data.tr?.[x] ?? x; D.text(T(ACTS[act]), cx, 47, '#ffd27a', a, 1, 0, '#3a1a08'); }
    void judge;
  },
};
const TORCHES = [[-278, 132, 26], [-221, 132, 26], [-174, 136, 24], [-88, 136, 24], [88, 136, 24], [160, 132, 26], [-41, 142, 16], [24, 142, 16], [-26, 194, 26], [44, 192, 22]];  // les flammes de la salle (x depuis le milieu, y, rayon)
