// Aiguillage : vu du ciel, un train file sur une voie qui serpente dans la campagne, avec de vraies boucles.
// À chaque note, la voie se sépare en deux : une branche continue, l'autre finit sur un butoir. Il faut basculer l'aiguillage
// du bon côté (gauche ou droite) au moment où la locomotive arrive dessus : l'anneau qui se resserre touche alors le cercle. Dans les tunnels, les commandes sont inversées.
// Les boucles : garder la touche Boucle (Espace ou ↑) pendant tout le tour, de l'entrée à la sortie.
// La vitesse du train suit la difficulté de la map (AR), et le réglage « Vitesse du train » la règle en plus.
import { cl, hash, judge, hsound, jOf, tickBase, cur, fxAdd, fxDraw, eff, anneau, TAU } from './noyau.js';

const NEZ = 20;  // le train est dessiné un peu en arrière : c'est le nez de la locomotive (et pas son milieu) qui entre dans le cercle à l'instant de basculer. Mesuré sur les parties de Nolan, qui basculait 158 ms trop tôt
const SW = 46;  // la longueur de l'écart de la bonne branche (unités)
const angOf = (h) => ((Math.round(h / (TAU / 32)) % 32) + 32) % 32;  // une direction parmi 32 (les sprites sont tournés d'avance)
export default {
  px: true, LH: 270,
  keys: {ArrowLeft: 0, KeyD: 0, KeyF: 0, KeyS: 0, ArrowRight: 1, KeyJ: 1, KeyK: 1, KeyL: 1, Space: 2, ArrowUp: 2},
  init(G) {
    const v = (70 + 14 * cl(G.ar, 0, 11)) * (.75 + cl(G.stars, 0, 10) * .085);  G.v = v;  // plus d'étoiles : un train plus rapide
    const L = G.notes, s0 = 340, last = (L.at(-1)?.t ?? 0) + 4, NS = Math.ceil(s0 + v * (last + 2));
    G.s0 = s0; G.NS = NS;
    // le cap de la voie à chaque unité : des méandres doux, des boucles dans les longs passages sans note, l'écart vers la bonne branche
    const hd = new Float32Array(NS + 1); const ph = hash(L.length * .37) * TAU;
    for (let s = 0; s <= NS; s++) hd[s] = -Math.PI / 2 + .5 * Math.sin(s / 140 + ph) * Math.sin(s / 61 + ph * 2);
    const add = (a, len, f) => { for (let s = Math.max(0, Math.floor(a)); s <= Math.min(NS, Math.ceil(a + len)); s++) hd[s] += f(cl((s - a) / len, 0, 1)); };
    const sm = (x) => x * x * (3 - 2 * x);
    const J = L.map(n => s0 + v * n.t); G.J = J;
    // les boucles : un tour complet (rayon 30 environ) au milieu d'un long trou ; une toutes les deux fois dans l'autre sens
    let dir = 1; const loops = [];
    const loopAt = (a, b) => { const len = 200; let room = b - a - 90; let c = a + 45; while (room >= len) { loops.push([c, len, dir]); add(c, len, x => dir * TAU * sm(x)); dir = -dir; c += len + 60; room -= len + 60; } };
    loopAt(0, J[0] ?? NS);
    for (let k = 0; k + 1 < J.length; k++) if (J[k + 1] - J[k] > 330) loopAt(J[k] + 40, J[k + 1] - 20);
    G.loops = loops;
    // l'écart : la voie part du côté de la bonne branche puis revient (la mauvaise part de l'autre côté)
    for (let k = 0; k < L.length; k++) { const side = L[k].lane ? 1 : -1, len = cl((J[k + 1] ?? J[k] + 200) - J[k], 16, 2 * SW) / 2;
      add(J[k], len, x => side * .55 * Math.sin(x * Math.PI)); }
    // les positions : le cap intégré
    const X = new Float32Array(NS + 1), Y = new Float32Array(NS + 1); for (let s = 1; s <= NS; s++) { X[s] = X[s - 1] + Math.cos(hd[s - 1]); Y[s] = Y[s - 1] + Math.sin(hd[s - 1]); }
    G.X = X; G.Y = Y; G.hd = hd;
    // les tunnels : des passages de 6 à 9 notes, un toutes les 25 secondes environ, jamais au début
    G.tun = [];
    if (L.some(n => n.tun)) { const k = L.findIndex(n => n.tun); G.tun.push([J[k] - 34, J.at(-1) + 34]); for (const n of L) n.inv = !!n.tun; }  // le tutoriel : un seul tunnel, à la fin, annoncé par sa consigne
    else { let k = L.findIndex(n => n.t > (G.mod('TN') ? 5 : 14)); while (k >= 0 && k < L.length - 4) { const m = Math.min(L.length - 1, k + 5 + Math.floor(hash(k * 1.7) * 4)); G.tun.push([J[k] - 34, J[m] + 34]); for (let q = k; q <= m; q++) L[q].inv = true; const t2 = L[m].t + cl(30 - G.stars * 3, 6, 26) / (G.mod('TN') ? 4 : 1); k = L.findIndex(n => n.t > t2); } }
    // la mauvaise branche de chaque aiguillage : un bout de voie qui part de l'autre côté et finit sur un butoir
    G.br = L.map((n, k) => { const side = n.lane ? -1 : 1, len = cl(((J[k + 1] ?? J[k] + 200) - J[k]) * .8, 18, 44); let x = X[Math.min(NS, Math.round(J[k]))], y = Y[Math.min(NS, Math.round(J[k]))], h = hd[Math.min(NS, Math.round(J[k]))]; const P = [[x, y, h]];
      for (let s = 1; s <= len; s++) { h += side * .03; x += Math.cos(h); y += Math.sin(h); P.push([x, y, h]); } return P; });
    // la campagne : les cases (24 unités) trop près de la voie restent libres
    const near = new Set(); const ck = (x, y) => Math.floor(x / 24) * 65536 + Math.floor(y / 24);
    for (let s = 0; s <= NS; s += 4) for (const [dx, dy] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20], [14, 14], [-14, 14], [14, -14], [-14, -14]]) near.add(ck(X[s] + dx, Y[s] + dy));
    for (const P of G.br) for (const [x, y] of P) for (const [dx, dy] of [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]]) near.add(ck(x + dx, y + dy));
    // les boucles à prendre (hors des tunnels, pas tout au début) : des notes tenues à part, de l'entrée à la sortie du tour ;
    // à part de G.notes parce que G.J, G.br et G.sw sont rangés comme les aiguillages
    G.lp = loops.map(([c, len]) => ({t: (c - s0) / v, end: (c + len - s0) / v, lane: 2, kind: 'loop', i: -1, s: c, len, hold: true, done: false, tdone: false, held: false}))
      .filter(n => !G.mod('SL') && n.t > 1.5 && !G.tun.some(([a0, b0]) => n.s + n.len > a0 && n.s < b0))
      .reduce((o, n) => { const p = o.at(-1); if (p && n.t - p.end < .5) { p.end = n.end; p.len = n.s + n.len - p.s; } else o.push(n); return o; }, []);  // des tours à la suite : une seule note, tenue tout du long
    G.extra = G.lp.length * 2; G.lpHeld = null;
    G.near = near; G.cam = null; G.sw = L.map(() => -1); G.wag = Math.round(G.set.nwag ?? 5); G.shake = 0; G.puff = [];
  },
  sAt: (G, now) => G.s0 + G.v * now,
  act(G, a, down, code, now) {
    if (a === 2) return loopKey(G, down, code, now);
    if (!down) return;
    // dans un tunnel, les commandes sont inversées
    const n0 = G.notes.slice(G.i0, G.i0 + 4).find(n => !n.done); const inv = !!(n0?.inv && n0.t - now < 1.2) || G.tun.some(([a0, b0]) => { const s = G.s0 + G.v * now; return s > a0 && s < b0; });
    const side = inv ? 1 - a : a; G.lastKey = side; G.lastKeyAt = G.t;
    const L = G.notes; let pick = null;
    for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > G.win[2]) break; if (n.done) continue; pick = n; break; }
    if (!pick) return; const off = now - pick.t; if (off < -G.win[2]) return;
    const k = pick.lane === side ? jOf(G, off) : 2; pick.done = true; if (k < 2) hsound(G, pick); judge(G, k, k < 2 ? off * 1000 : null, pick);
  },
  tick(G, now, auto) {
    for (const n of G.lp) { if (n.t - now > .25) break; if (n.tdone) continue;
      if (!n.done) { if (auto && now >= n.t) { n.done = n.held = true; hsound(G, n); judge(G, 0, 0, n); } else if (now - n.t > G.win[2]) { n.done = n.tdone = true; (G.lpMiss ||= new Set()).add(n); judge(G, 2, null, n); judge(G, 2, null, n, n.end); } }
      else if (n.held && now >= n.end) { n.held = false; n.tdone = true; if (G.lpHeld === n) G.lpHeld = null; judge(G, 0, 0, n, n.end); } }
    if (auto) for (let i = G.i0; i < G.notes.length; i++) { const n = G.notes[i]; if (n.t > now) break; if (!n.done) { n.done = true; hsound(G, n); judge(G, 0, 0, n); } }
    tickBase(G, now, false, false);
  },
  onJudge(G, k, n) {
    if (n.kind === 'loop') { if (k >= 2) G.shake = G.t; return; }
    G.sw[n.i] = k < 2 ? n.lane : (n.lane ? 0 : 1);
    const s = Math.round(G.J[n.i]), x = G.X[Math.min(G.NS, s)], y = G.Y[Math.min(G.NS, s)];
    (G.jfx ||= []).push([x, y, G.t, k]); eff(G, k < 2 ? 'coin_collect' : 'hit_blunt', x, y, {z: k < 1 ? 1.5 : 1, life: .4});
    if (k < 2) for (let q = 0; q < 10; q++) fxAdd(G, {x, y, vx: (hash(q + n.t) - .5) * 60, vy: (hash(q * 3 + n.t) - .5) * 60, life: .35, c: q % 2 ? '#fff4c0' : '#ffd070', s: 1, wx: 1});
    else { G.shake = G.t; for (let q = 0; q < 14; q++) fxAdd(G, {x, y, vx: (hash(q + n.t) - .5) * 90, vy: (hash(q * 7 + n.t) - .5) * 90, life: .5, c: q % 2 ? '#ff6050' : '#ffb0a0', s: 2, wx: 1}); }
  },
  draw(G, D, now, t) {
    const {X, Y, hd, NS} = G, s = cl(G.s0 + G.v * now, 0, NS), si = Math.round(s), LW = D.LW;
    // la caméra : en avance sur la locomotive (moyenne de la voie devant), pour voir venir les aiguillages
    let ax = 0, ay = 0, n = 0; for (let q = 0; q <= 150; q += 10) { const i = Math.min(NS, si + q); ax += X[i]; ay += Y[i]; n++; } ax /= n; ay /= n;
    if (!G.cam) G.cam = [ax, ay]; const kk = Math.min(1, (t - (G.lt ?? t)) * 5 || 1); G.lt = t; G.cam[0] += (ax - G.cam[0]) * kk; G.cam[1] += (ay - G.cam[1]) * kk;
    const sh = G.t - G.shake < .25 ? (1 - (G.t - G.shake) / .25) * 3 : 0, cx = Math.round(G.cam[0] - LW / 2 + Math.sin(G.t * 90) * sh), cy = Math.round(G.cam[1] - 136);
    const W = (x) => x - cx, H = (y) => y - cy;
    // le sol : des tuiles d'herbe, trois sortes mélangées
    const T = 96; for (let gy = Math.floor(cy / T); gy * T < cy + 270; gy++) for (let gx = Math.floor(cx / T); gx * T < cx + LW; gx++) D.img('grass', gx * T - cx + T / 2, gy * T - cy + T / 2, Math.floor(hash(gx * 31 + gy * 7.3) * 3));
    // la campagne : une chose par case libre (bosquets, champs, étangs, fermes, moulins…)
    const C = 24, DC = G.deco || (G.deco = new Map()); if (DC.size > 30000) DC.clear();
    for (let gy = Math.floor(cy / C) - 2; gy * C < cy + 270 + 48; gy++) for (let gx = Math.floor(cx / C) - 2; gx * C < cx + LW + 48; gx++) {
      const key = gx * 65536 + gy; let e = DC.get(key); if (e === undefined) { e = deco(G, gx, gy); DC.set(key, e); } if (!e) continue;
      const x = gx * C + 12 - cx + e[1], y = gy * C + 12 - cy + e[2];
      if (e[0] === 'mill') { D.img('mill', x, y); D.img('blades', x, y - 2, Math.floor(G.t * 8) % 4); } else if (e[0] === 'pond') D.img('pond', x, y, Math.floor(G.t * 3 + e[3]) % 3); else D.img(e[0], x, y, e[3]);
    }
    // la voie : on dessine ce qui est à l'écran (avec une marge), le ballast, puis les traverses, puis les rails
    const inView = (i) => { const x = X[i] - cx, y = Y[i] - cy; return x > -30 && x < LW + 30 && y > -30 && y < 300; };
    const runs = []; { let a = -1; for (let i = Math.max(0, si - 420); i <= Math.min(NS, si + 900); i += 2) { const on = inView(i); if (on && a < 0) a = i; if (!on && a >= 0) { runs.push([a, i]); a = -1; } } if (a >= 0) runs.push([a, Math.min(NS, si + 900)]); }
    const track = (P, from, to, step) => { for (let i = from; i <= to; i += step) P(i); };
    const tunAt = (i) => G.tun.some(([a, b]) => i > a && i < b);
    for (const [a, b] of G.tun) { if (b < si - 420 || a > si + 900) continue; for (let i = Math.max(0, Math.ceil(a / 2) * 2); i <= Math.min(NS, b); i += 2) if (inView(i)) D.img('tunfloor', W(X[i]), H(Y[i]), angOf(hd[i]) % 16); }
    // l'ombre puis le ballast (gravier) de la voie principale et des branches
    // les traverses (tournées dans le sens de la voie) et les rails
    const sleepers = (x, y, h) => D.img('tie', W(x), H(y), angOf(h) % 16);
    // la voie : des morceaux tout faits (traverse et deux rails), tournés d'avance, posés toutes les 5 unités (ils se chevauchent : les rails restent continus)
    for (const [a, b] of runs) track(i => sleepers(X[i], Y[i], hd[i]), Math.ceil(a / 5) * 5, b, 5);
    for (let k = Math.max(0, G.i0 - 3); k < G.br.length; k++) { const j = G.J[k]; if (j > si + 900) break; if (j < si - 70) continue; const P = G.br[k]; for (let q = 3; q < P.length; q += 5) sleepers(P[q][0], P[q][1], P[q][2]);
      const e = P.at(-1); D.img('buffer', W(e[0] + Math.cos(e[2]) * 2), H(e[1] + Math.sin(e[2]) * 2), angOf(e[2])); }
    // les aiguillages : le levier au bord, la lampe (verte si bien joué, rouge si raté), la flèche d'aide
    const kn = G.notes.findIndex((n, i) => i >= G.i0 && !n.done);  // le prochain aiguillage : sa flèche est dans le signal, dessiné tout à la fin
    for (let k = Math.max(0, G.i0 - 3); k < G.notes.length; k++) { const j = G.J[k]; if (j > si + 700) break; if (j < si - 70) continue; const nt = G.notes[k], ji = Math.min(NS, Math.round(j)), x = X[ji], y = Y[ji], h = hd[ji], side = nt.lane ? 1 : -1;
      const lx = x - Math.sin(h) * 14 * -side, ly = y + Math.cos(h) * 14 * -side, st = G.sw[k];
      D.img('lever', W(lx), H(ly), st < 0 ? 1 : st === 0 ? 0 : 2);
      D.img('lamp', W(lx) + 4, H(ly) - 5, st < 0 ? (nt.inv ? 3 : 0) : st === nt.lane ? 1 : 2);
      if (st < 0 && k !== kn) { const ax2 = x + Math.cos(h) * 18 + Math.sin(h) * -side * 0, ay2 = y + Math.sin(h) * 18; D.img(nt.lane ? 'arrowR' : 'arrowL', W(ax2), H(ay2), nt.inv ? 1 : 0, cl(1 - (j - s) / 600, .35, 1)); }
    }
    // les boucles : un pointillé doré le long du tour (plein quand la touche est tenue, rouge si raté), un anneau à l'entrée
    for (const n of G.lp) { if (n.s > si + 700) break; if (n.s + n.len < si - 20) continue;
      const c = n.tdone && !n.held && n.done && G.lpMiss?.has(n) ? '#ff6050' : n.held ? '#fff0a0' : '#ffc850', a = n.held ? .95 : n.tdone ? .25 : .55;
      for (let q = Math.max(n.s, si - 20); q <= n.s + n.len; q += 6) { const i = Math.min(NS, Math.round(q)); D.rect(W(X[i]) - 1, H(Y[i]) - 1, 2, 2, c, a); } }
    // le train : la locomotive et ses wagons suivent la voie, dans le bon sens à chaque courbe
    const sl = Math.max(0, s - NEZ), sli = Math.round(sl), at = (q) => { const i = cl(Math.round(q), 0, NS); return [W(X[i]), H(Y[i]), hd[i]]; };
    for (let w = G.wag; w >= 1; w--) { const [x, y, h] = at(sl - 8 - w * 20); D.img('shadowW', x + 2, y + 3, angOf(h) % 16, .5); D.img('wagon' + ((w - 1) % 6), x, y, angOf(h)); }
    { const [x, y, h] = at(sl); D.img('shadowL', x + 2, y + 3, angOf(h) % 16, .5); D.img('loco', x, y, angOf(h));
      if (G.t - (G.lpuff ?? 0) > .09) { G.lpuff = G.t; G.puff.push([X[sli] + Math.cos(hd[sli]) * 6, Y[sli] + Math.sin(hd[sli]) * 6, G.t]); if (G.puff.length > 26) G.puff.shift(); }
      for (const [px, py, t0] of G.puff) { const q = (G.t - t0) / 1.4; if (q < 1) D.img('puff', W(px) + q * 10, H(py) - q * 14, Math.floor(q * 5), 1 - q * .7); } }
    // les tunnels : un toit de pierre par-dessus la voie (le train se devine dessous), les entrées, le panneau des commandes inversées
    for (const [a, b] of G.tun) { if (b < si - 420 || a > si + 900) continue; for (let i = Math.max(0, Math.ceil(a / 2) * 2); i <= Math.min(NS, b); i += 2) { if (!inView(i)) continue; D.img('walls', W(X[i]), H(Y[i]), angOf(hd[i]) % 16); if (i % 24 === 0) D.img('arch', W(X[i]), H(Y[i]), angOf(hd[i]) % 16, .9); }
      for (const e of [a, b]) { const i = cl(Math.round(e), 0, NS); D.img('portal', W(X[i]), H(Y[i]), angOf(hd[i]) % 16); }
      const i = cl(Math.round(a - 26), 0, NS); D.img('signInv', W(X[i] - Math.sin(hd[i]) * 22), H(Y[i] + Math.cos(hd[i]) * 22)); }
    fxDraw(G, D, -cx, -cy);
    // l'heure du jour avance avec le morceau : le matin, l'or de l'après-midi, le soir, la nuit (les lampes et le phare s'allument)
    const ph = cl(now / Math.max(1, G.len), 0, 1), gold = cl((ph - .35) / .25, 0, 1) * (1 - cl((ph - .75) / .1, 0, 1)), night = cl((ph - .65) / .3, 0, 1);
    if (night > 0) D.rect(0, 0, LW, 270, '#0a1238', night * .5);
    if (gold > 0) D.rect(0, 0, LW, 270, '#ff9a3a', gold * .08);
    D.post(.5 + night * .35, .62 - night * .12, .38 + night * .2, .0012, .02); D.grade(night > .3 ? '#6a7ab8' : '#ffb070', Math.max(gold * .22, night * .3), 1.06, 1.1 - night * .2);
    for (let k = Math.max(0, G.i0 - 3); k < G.notes.length; k++) { const j = G.J[k]; if (j > si + 700) break; if (j < si - 70) continue; const nt = G.notes[k], ji = Math.min(NS, Math.round(j)), h = hd[ji], side = nt.lane ? 1 : -1, st = G.sw[k];
      const lx = X[ji] - Math.sin(h) * 14 * -side, ly = Y[ji] + Math.cos(h) * 14 * -side; D.light(W(lx) + 4, H(ly) - 5, 9 + night * 8, st < 0 ? (nt.inv ? '#ff9a3a' : '#fff0a0') : st === nt.lane ? '#5aff8a' : '#ff4a4a', .35 + night * .45); }
    { const [x, y, h] = at(sl); D.light(x + Math.cos(h) * 22, y + Math.sin(h) * 22, 18 + night * 16, '#fff2c8', .18 + night * .55); D.light(x, y, 10, '#ffb060', .12 + night * .2); }
    G.jfx = (G.jfx || []).filter(e => G.t - e[2] < .5);
    for (const [x, y, t0, k] of G.jfx) { const q = (G.t - t0) / .5; if (k < 2) { D.shock(W(x), H(y), 6 + q * 70, 4 * (1 - q)); D.light(W(x), H(y), 20 * (1 - q * .5), '#fff0a0', .3 * (1 - q)); } else { D.shake(4 * (1 - q)); D.flash('#ff2a2a', .14 * (1 - q * 2)); } }
    if (tunAt(s)) D.grade('#3a2a6a', .25, 1.1, .85);
    // quand basculer, par-dessus tout (comme dans Anvil) : un cercle fixe sur l'aiguillage avec sa flèche, et l'anneau qui se resserre dessus ; tout blanchit quand c'est le moment
    const signal = (n, x, y, c, first) => { const p = n.t - now, ok = p <= .02 && p >= -G.win[0], al = G.set.hd ? cl((p - .15) / .3, 0, 1) : cl((1 - p) * 6, 0, 1);
      if (first) { D.disc(x, y, 11, ok ? '#ffffff' : '#140a10', ok ? .95 : .78); anneau(D, x, y, 14, 4, '#140a10', .9); anneau(D, x, y, 13, 2, ok ? '#ffffff' : c, 1);
        if (n.kind === 'loop') D.text('↑', x + 1, y - 3, ok ? '#140a10' : c); else D.img(n.lane ? 'arrowR' : 'arrowL', x, y, n.inv ? 1 : 0); }
      if (p > 1) return; const r = Math.max(4, 17 + p * 75);  // son bord intérieur touche le cercle à l'instant pile, pas avant
       if (first) { anneau(D, x, y, r + 1, 5, '#140a10', al * .85); anneau(D, x, y, r, 3, ok ? '#ffffff' : c, al); } else anneau(D, x, y, r, 1, c, al * .4); };
    const pt = (q) => { const i = cl(Math.round(q), 0, NS); return [W(X[i]), H(Y[i])]; };
    if (kn >= 0) for (let k = Math.min(G.notes.length - 1, kn + 2); k >= kn; k--) { const n = G.notes[k]; if (!n.done && G.J[k] < si + 700) signal(n, ...pt(G.J[k]), n.inv ? '#ff9a3a' : '#5ad0ff', k === kn); }
    { const n = G.lp.find(q => !q.done); if (n && n.s < si + 700) signal(n, ...pt(n.s), '#ffc850', true); }
    // le cadre : un liseré sombre en haut et en bas, le panneau quand les commandes sont inversées
    D.rect(0, 0, LW, 3, '#0a0f0c', .5); D.rect(0, 267, LW, 3, '#0a0f0c', .5);
    if (tunAt(s) || G.notes.slice(G.i0, G.i0 + 3).some(nn => !nn.done && nn.inv && nn.t - now < 1.2)) { const bl = Math.floor(G.t * 3) % 2; D.rect(LW / 2 - 70, 236, 140, 15, '#1a0f08', .85); D.rect(LW / 2 - 70, 236, 140, 1, '#ffb050', .8); D.text('COMMANDES INVERSEES', LW / 2, 240, bl ? '#ffd08a' : '#ffb050', 1, 1, 0); }
    void cur;
  },
};

// un bruit doux en 2D (0..1) pour les bois et les prés
function vnoise(x, y) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, s = (t) => t * t * (3 - 2 * t), h = (a, b) => hash(a * 7.13 + b * 131.7 + .5);
  const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1); return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); }

// ce qu'il y a dans une case de la campagne : [image, décalage x, décalage y, numéro] ou null
function deco(G, gx, gy) {
  if (G.near.has(gx * 65536 + gy)) return null; const h0 = hash(gx * 12.9898 + gy * 78.233), wood = vnoise(gx / 7, gy / 7), ox = Math.round((hash(gx * 3.1 + gy * 9.7) - .5) * 12), oy = Math.round((hash(gx * 5.3 + gy * 2.9) - .5) * 12);
  const r = wood > .58 ? h0 * .28 : wood > .45 ? h0 * .7 : .2 + h0 * .8, free2 = !G.near.has((gx + 1) * 65536 + gy) && !G.near.has(gx * 65536 + gy + 1) && !G.near.has((gx + 1) * 65536 + gy + 1);
  if (r < .2) return ['tree', ox + (r * 97 % 8) - 4, oy, Math.floor(r * 50) % 4]; if (r < .26) return ['pine', ox, oy, Math.floor(r * 300) % 2];
  if (r < .3) return ['bush', ox, oy, Math.floor(r * 400) % 3]; if (r < .315) return ['rock', ox, oy, Math.floor(r * 900) % 2];
  if (r < .345 && free2) return ['field', 12, 12, Math.floor(r * 1000) % 3]; if (r < .356 && free2) return ['pond', 12, 12, Math.floor(r * 10)];
  if (r < .366) return ['house', ox, oy, Math.floor(r * 3000) % 3]; if (r < .37) return ['mill', ox, oy, 0];
  if (r < .4) return ['flowers', ox, oy, Math.floor(h0 * 5000) % 3]; if (r < .41) return ['hay', ox, oy, 0]; if (r < .43) return ['bush', ox, oy, Math.floor(h0 * 77) % 3];
  return null;
}
// la touche Boucle : appuyée à l'entrée d'un tour (comme une note), tenue jusqu'à la sortie ; lâchée trop tôt, la boucle est ratée
function loopKey(G, down, code, now) {
  if (!down) { const n = G.lpHeld; if (!n || G.lpCode !== code) return; G.lpHeld = null; if (n.tdone) return; n.held = false; n.tdone = true;
    const early = now < n.end - G.win[1] * 1.5; if (early) (G.lpMiss ||= new Set()).add(n); judge(G, early ? 2 : 0, early ? null : 0, n, n.end); return; }
  const n = G.lp.find(q => !q.done && Math.abs(now - q.t) <= G.win[2]); if (!n) return;
  const off = now - n.t, k = jOf(G, off); n.done = true; judge(G, k, k < 2 ? off * 1000 : null, n);
  if (k < 2) { hsound(G, n); n.held = true; G.lpHeld = n; G.lpCode = code; } else { n.tdone = true; (G.lpMiss ||= new Set()).add(n); judge(G, 2, null, n, n.end); }
}
