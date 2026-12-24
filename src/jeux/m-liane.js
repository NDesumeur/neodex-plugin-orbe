// Swing (« liane ») : un ninja se balance de fleur en fleur au-dessus d'une ville rendue à la jungle. Un seul bouton :
// on appuie quand il arrive sur la fleur (il attrape sa liane), on garde, et on lâche sur la note suivante (il s'envole).
// Une longue tenue fait un tour complet ; une lanterne se touche d'un appui court, il rebondit dessus.
// Le trajet est fait d'avance par les notes : le ninja est toujours au bon endroit au bon moment, la réussite change la hauteur du vol.
import { cl, hash, judge, hsound, jOf, hda, fxAdd, fxDraw, eff, TAU, bande, cible } from './noyau.js';

const V = 118, A0 = 1.05, FEET = 206, BODY = 193, DOT = .045;  // V : la vitesse (pixels par seconde) ; A0 : l'angle où il attrape et où il lâche
const ease = (u, s) => u - s * Math.sin(TAU * u) / TAU;
const herm = (a, b, ma, mb, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * mb; };
export default {
  px: true, LH: 270, any: true, keys: {},
  init(G) {
    // le trajet : une suite de morceaux {k: 'run' | 'fly' | 'swing' | 'turn', a, b (instants), …}
    const S = G.seg = [], N = G.notes, H = G.hooks = []; let last = null;  // last : d'où il part {t, x, y, vx, vy, i}
    const fly = (a, b, i) => { const d = b.t - a.t; S.push({k: 'fly', a: a.t, b: b.t, x0: a.x, y0: a.y, x1: b.x, y1: b.y, mx0: a.vx * d, my0: a.vy * d, mx1: b.vx * d, my1: b.vy * d, i}); };
    const run = (a, b, x) => S.push({k: 'run', a, b, x});
    N.forEach((n, i) => {
      const hold = n.hold, d = n.end - n.t, turn = n.kind === 'tour', h = hash(n.t * 1.7 + i), R = hold ? cl(V * d / (2 * Math.sin(A0)), 30, turn ? 62 : 82) : 0;
      const hy = hold ? (turn ? 96 + h * 14 : Math.min(56 + h * 36, 180 - R)) : 0, da = hold ? 2 * A0 + (turn ? TAU : 0) : 0, s = turn ? .15 : .35, w = hold ? da * (1 - s) / d * R : 0;
      const y = hold ? hy + R * Math.cos(A0) : 126 + h * 34, vx = hold ? w * Math.cos(A0) : V, vy = hold ? w * Math.sin(A0) : 90;
      const gap = last ? n.t - last.t : 0, x = last ? last.x + cl(V * gap, 18, 4000) : 0, inn = {t: n.t, x, y, vx, vy};
      if (!last) { run(-999, n.t - .5, x - V * .5); fly({t: n.t - .5, x: x - V * .5, y: BODY, vx: V, vy: -190}, inn, -1); }
      else if (gap > 1.5) {  // un long silence : il se pose sur les toits, court, et repart
        const p = last.x + V * .45, q = x - V * .45; fly(last, {t: last.t + .45, x: p, y: BODY, vx: V, vy: 130}, last.i); run(last.t + .45, n.t - .45, q); fly({t: n.t - .45, x: q, y: BODY, vx: V, vy: -190}, inn, -1);
      } else fly(last, inn, last.i);
      if (hold) { const hx = x + R * Math.sin(A0); S.push({k: turn ? 'turn' : 'swing', a: n.t, b: n.end, hx, hy, R, da, s, i}); H.push({x: hx, y: hy, i}); last = {t: n.end, x: hx + R * Math.sin(A0), y, vx, vy: -vy, i}; }
      else { H.push({x, y: y + 13, i, lamp: true}); last = {t: n.t, x, y, vx: V, vy: -130, i}; }
    });
    if (last) { fly(last, {t: last.t + .5, x: last.x + V * .5, y: BODY, vx: V, vy: 130}, last.i); run(last.t + .5, 1e9, last.x + V * .5); }
    G.st = new Int8Array(N.length); G.rel = new Int8Array(N.length); G.at = new Float32Array(N.length).fill(-9); G.dip = 0;  // st, rel : 1 parfait, 2 bien, 3 raté
    const t0 = N[0]?.t ?? 0, t1 = N.at(-1)?.t ?? 60; G.zone = [1, 2, 3].map(q => t0 + (t1 - t0) * q / 4); G.bois = Math.floor(hash(t1 * 1.7 + N.length) * 4);
  },
  act(G, a, down, code, now) {
    if (!down) { const H = G.held[code]; if (!H) return; delete G.held[code]; const n = H.n; if (n && !n.tdone) letGo(G, n, now); return; }
    G.held[code] = {a: 0, lane: 0, n: null}; const n = G.notes.slice(G.i0, G.i0 + 6).find(n => !n.done); if (!n || n.t - now > G.win[2]) return;
    const k = jOf(G, now - n.t); grab(G, n, k, (now - n.t) * 1000); if (n.held) G.held[code].n = n;
  },
  onJudge(G, k, n, end) {
    (end ? G.rel : G.st)[n.i] = k + 1; if (!end) G.at[n.i] = G.t; const p = at(G, G.now);
    if (k === 2) { eff(G, 'hit_blunt', p.x, p.y, {life: .35}); for (let q = 0; q < 7; q++) fxAdd(G, {x: p.x, y: p.y, vx: hash(q + G.t) * 80 - 40, vy: -20 - hash(q * 3 + G.t) * 50, g: 160, life: .5, c: q % 2 ? '#7a3a4a' : '#c85a4a', s: 2}); return; }
    { const h = G.hooks[n.i]; if (end) eff(G, 'dust_jump', p.x - 6, p.y + 14, {life: .3}); else eff(G, h.lamp ? 'coin_collect' : 'heal_burst', h.x, h.y, {z: k ? 1.5 : h.lamp ? 2.5 : 2, life: .42}); }
    const c = end ? ['#fff2d8', '#8fdcc6'] : ['#ffb0d8', '#fff2d8'];  // des pétales quand il attrape, un éclat quand il lâche
    for (let q = 0; q < (k ? 6 : 14); q++) { const a = q / (k ? 6 : 14) * TAU, h = G.hooks[n.i], x = end ? p.x : h.x, y = end ? p.y : h.y; fxAdd(G, {x, y, vx: Math.cos(a) * (34 + hash(q) * 30), vy: Math.sin(a) * (34 + hash(q * 2) * 30), g: 50, life: .45 + hash(q * 5) * .3, c: c[q % 2], s: q % 3 ? 2 : 1}); }
  },
  tick(G, now, auto) {
    const L = G.notes; while (G.i0 < L.length && L[G.i0].done && L[G.i0].tdone) G.i0++;
    for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > .3) break;
      if (!n.done) { if (auto && now >= n.t) grab(G, n, 0, 0); else if (now - n.t > G.win[2]) grab(G, n, 2, null); }
      if (n.held && !n.tdone) { if (auto && now >= n.end) letGo(G, n, n.end); else if (now - n.end > G.win[2]) letGo(G, n, now); } }
  },
  draw(G, D, now, t) {
    const LW = D.LW, L = G.notes, p = at(G, now), sg = p.s; let cam = 0; for (let q = -2; q <= 3; q++) cam += at(G, now + q * .13).x; cam = Math.round(cam / 6 - LW * .36);
    const X = (x) => x - cam, see = (x, m = 60) => x > -m && x < LW + m;
    // quatre forêts (l'automne, la nuit violette, les grands arbres sous la pluie, l'or du matin), en fondu
    const on = (k) => G.set[k] !== false && G.set[k] !== 0, z = G.set.scenes ? G.zone.filter(q => now >= q).length : G.bois, kz = G.set.scenes && z ? cl((now - G.zone[z - 1]) / 2, 0, 1) : 1;
    const scene = (v, a) => {
      for (const [name, y, k, pas] of BOIS[v]) bande(D, name, a, cam * k, y, 1.5, pas); D.rect(0, 0, LW, 210, MIST[v], .3 * a);
      if (v === 3 || v === 0) for (let i = 0; i < 5; i++) { const w = LW + 80, x = ((hash(i * 3.1) * w + t * (12 + i * 3)) % w) - 40; D.img('bird', x, 60 + hash(i * 5.7) * 60 + Math.sin(t * 1.5 + i) * 4, Math.floor(t * 6 + i) % 2, a * .8); }
    };
    if (kz < 1) scene(z - 1, 1); scene(z, kz);
    // le sol tout près, où il court pendant les silences
    for (let x = -(((cam % 72) + 72) % 72); x < LW; x += 72) D.img('sol', x + 36, FEET + 36, z, 1, {sx: 1.5});
    // le câble de guirlandes qui tient les fleurs, et leurs ampoules
    const H = G.hooks, from = Math.max(0, lower(H, cam - 260)), to = Math.min(H.length, lower(H, cam + LW + 260) + 1), BULB = ['#ffd8a0', '#ff9ad0', '#8fdcc6', '#cfc4f4']; let a = null;
    for (let i = from; i < to; i++) { const h = H[i]; if (h.lamp) continue; if (a) cable(D, X, a, h, BULB, G, t, now); a = h; }
    // le trajet à venir : menthe tant qu'on tient, crème pendant les vols
    const hd = G.set.hd; if (!G.mod('IV') && on('path')) { for (let k = Math.ceil(now / DOT); k * DOT < now + G.A * 1.15; k++) { const tt = k * DOT, q = at(G, tt), al = cl((now + G.A * 1.15 - tt) / .5, 0, 1) * hda(G, (tt - now) / G.A); if (q.s.k === 'run') continue;
      const vol = q.s.k === 'fly'; D.rect(X(q.x) - 2, q.y - 2, 4, 4, '#140c1e', al * .6); D.rect(X(q.x) - 1, q.y - 1, 2, 2, vol ? '#fff2d8' : '#8fdcc6', al); } }
    // les fleurs et les lanternes, puis les repères : appuyer (un cercle), lâcher (une flèche)
    for (let i = to - 1; i >= from; i--) { const h = H[i], x = X(h.x), n = L[i], age = G.t - G.at[i], ok = G.st[i] === 1 || G.st[i] === 2;
      if (!see(x)) continue; if (h.lamp) { const b = ok && age < .4 ? Math.round(Math.sin(age / .4 * Math.PI) * 6) : Math.round(Math.sin(t * 1.6 + i)); D.line(x, 0, x, h.y + b - 9, '#3a2a48', .8); D.img('lamp', x, h.y + b, ok ? 1 : 0); D.light(x, h.y + b, ok ? 34 : 24, '#ffb060', ok ? .55 : .35); continue; }
      const open = ok ? 2 : n.t - now < G.A ? 1 : 0; if (!(sg.i === i && sg.k !== 'fly' && ok)) D.line(x, h.y + 4, x + Math.round(Math.sin(t * 1.4 + i) * 2), h.y + 15, '#4a9a5a', 1, 2);
      D.img('flower', x, h.y, open); D.light(x, h.y, open ? 26 : 14, ok ? '#fff0c0' : '#ff9ad0', open ? .45 : .2); }
    let next = 1, sig = null;  // le premier repère montré : son signal est dessiné par-dessus le panda
   
    for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > G.A) break;
      for (const [tt, kind, done] of [[n.t, n.hold ? 0 : 2, n.done], [n.end, 1, n.tdone]]) { if (done || (kind === 1 && !n.hold) || tt - now > G.A) continue;
        const q = at(G, tt), x = X(q.x), k = cl((tt - now) / G.A, 0, 1), al = hda(G, k) * (next === 1 ? 1 : .6), c = kind === 1 ? '#fff2d8' : kind ? '#ffc070' : '#8fdcc6';
        D.disc(x, q.y, 6, '#140c1e', .6 * al); D.img('mark', x, q.y, kind, al);
        if (next === 1) { sig = [x, q.y, tt - now, c, al, kind]; D.light(x, q.y, 20, c, .3); } next--; } }
    // le ninja : sa liane tant qu'il tient, sinon il court, vole en boule ou bat des bras
    const n = sg.i >= 0 ? L[sg.i] : null, hang = sg.k === 'swing' || sg.k === 'turn', grip = hang && G.st[sg.i] !== 3 && !(n.tdone && G.rel[sg.i] === 3), lost = hang && !grip && now > sg.a + .02, up = sg.k === 'fly' && sg.i >= 0 && n.hold ? [0, 15, 4, -12][G.rel[sg.i]] : 0;
    G.dip += ((lost ? 20 : 0) - G.dip) * Math.min(1, Math.max(0, t - (G.lt ?? t)) * 9); G.lt = t; const u = cl((now - sg.a) / (sg.b - sg.a), 0, 1), hx = X(p.x), hy = Math.round(p.y + G.dip - up * Math.sin(Math.PI * u));
    if (up > 10) for (let q = 1; q < 7; q++) { const b = at(G, now - q * .035); if (b.s === sg) D.rect(X(b.x) - 1, b.y - 1 - up * Math.sin(Math.PI * cl((now - q * .035 - sg.a) / (sg.b - sg.a), 0, 1)), 3, 3, q % 2 ? '#fff2d8' : '#8fdcc6', .8 - q * .11); }
    if (hang && !lost) { const an = p.an, gx = hx - Math.sin(an) * 24, gy = hy - Math.cos(an) * 24, fx = X(sg.hx), fy = sg.hy, dx = gx - fx, dy = gy - fy, l = Math.hypot(dx, dy) || 1, bow = Math.cos(an) * -3;
      const mx = fx + dx / 2 + dy / l * bow, my = fy + dy / 2 - dx / l * bow; for (const [w, c] of [[4, '#143020'], [2, '#6ac070']]) { D.line(fx, fy, mx, my, c, 1, w); D.line(mx, my, gx, gy, c, 1, w); }
      for (let q = 12; q < l - 4; q += 11) D.img('leaf', fx + dx * q / l + (q / 11 % 2 | 0 ? 3 : -3), fy + dy * q / l, q / 11 % 2 | 0);
      const c = Math.cos(an), s = Math.sin(an); D.img('hang', gx - 15 * c + 21 * s, gy + 15 * s + 21 * c, Math.floor(now * 9) % 3, 1, {sx: 1.5, rot: -an});  // la main (image : 42, 18) reste sur la liane
      }
    else if (sg.k === 'run') { D.rect(hx - 9, FEET - 1, 18, 2, '#0a0612', .4); D.img('run', hx, FEET - 47, Math.floor(now * 14) % 8, 1, {sx: 1.5}); if (now - sg.a < .3 && sg.a > 0) D.img('dust_land', hx, FEET - 16, Math.floor((now - sg.a) / .3 * 7), 1, {sx: 1.5}); if (hash(Math.floor(now * 14)) > .6) fxAdd(G, {x: p.x - 8, y: FEET - 1, vx: -20, vy: -14, g: 40, life: .3, c: '#b8a8c8', s: 1}); }
    else if (lost) D.img('curl', hx, hy, 0, 1, {sx: 1.5, rot: t * 11});
    else { const dur = sg.b - sg.a; if (dur > .42 && up >= 0 && u > .16 && u < .84) D.img('curl', hx, hy, 0, 1, {sx: 1.5, rot: (u - .16) / .68 * TAU * Math.max(1, Math.round(dur))}); else D.img('fly', hx, hy - 6, (u < .5 ? 0 : 3) + Math.floor(now * 10) % 3, 1, {sx: 1.5}); }
    fxDraw(G, D, -cam);
    if (sig && on('rings')) { cible(D, sig[0], sig[1], sig[2], G.win[0], sig[3], hd ? cl((sig[2] / G.A - .25) * 8, 0, 1) : sig[4], 11); if (sig[2] > .02 && !hd) D.img('mark', sig[0], sig[1], sig[5], sig[4]); }
    // devant tout : de grandes feuilles sombres, et la pluie du troisième tableau
    if (on('fg')) for (let i = Math.floor(cam * 1.5 / 330) - 1; i * 330 < cam * 1.5 + LW + 200; i++) { const x = i * 330 + hash(i * 2.2) * 140 - cam * 1.5; D.img('frond', x, i % 2 ? 254 : 10, (i % 2 ? 0 : 2) + (hash(i * 9.1) * 2 | 0), .95); }
    if (z === 2) for (let i = 0; i < 46; i++) { const w = LW + 60, x = ((hash(i * 1.9) * w - cam * .6 - t * 60) % w + w) % w - 30, y = (hash(i * 3.7) * 300 + t * (330 + i * 3)) % 300 - 15; D.line(x, y, x - 2, y + 9, '#a8d8e8', .3 * kz); }
    D.post(.75, .55, .4, .0012, .02); D.grade(['#ff9a78', '#5a6ad8', '#4ab8a0', '#ffc8b0'][z], .1, 1.05, 1.1);
    D.light(hx, hy, 30, '#ffc890', .22);
    const j = Math.max(0, G.i0 - 1); for (let i = j; i < Math.min(L.length, j + 2); i++) { const q = (G.t - G.at[i]) / .4; if (q >= 0 && q < 1) { if (G.st[i] === 3) { D.shake(3 * (1 - q)); D.flash('#ff3050', .1 * (1 - q)); } else D.shock(X(H[i].x), H[i].y, 6 + q * 55, 4 * (1 - q)); } }
  },
};
const MIST = ['#3a1408', '#0a0828', '#0a2414', '#3a2c08'];  // un voile sombre : les fleurs et le ninja se détachent
// les plans de chaque forêt : l'image, son bas (y), sa vitesse, l'écart entre deux
const BOIS = [[['a0', 240, .04], ['a1', 180, .06], ['a2', 240, .14], ['a3', 236, .3]], [['b0', 264, .04], ['b1', 290, .14], ['b2', 292, .3, 520]], [['c0', 300, .04], ['c1', 290, .14], ['c2', 292, .3, 520]], [['d0', 300, .04], ['d1', 296, .18]]];
const grab = (G, n, k, off) => { n.done = true; if (k < 2) hsound(G, n); judge(G, k, off, n); if (n.hold) { if (k === 2) { n.tdone = true; judge(G, 2, null, n, n.end); } else n.held = true; } };
// lâcher : jugé comme une frappe, au temps de la fin (le mod LB : toujours bon)
function letGo(G, n, now) { const off = now - n.end, k = G.mod('LB') ? 0 : jOf(G, off); n.held = false; n.tdone = true; if (k < 2) hsound(G, n); judge(G, k, k === 2 ? null : G.mod('LB') ? 0 : off * 1000, n, n.end); }
// où il est à l'instant t : {x, y, s (le morceau), an (son angle sous la fleur)}
export function at(G, t) {
  const S = G.seg; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= t) lo = m; else hi = m - 1; }
  const s = S[lo]; if (!s) return {x: V * t, y: BODY, s: {k: 'run', a: -1, b: 1, i: -1}, an: 0};
  if (s.k === 'run') return {x: s.x + V * (t - (s.a < -900 ? s.b : s.b > 1e8 ? s.a : s.b)), y: BODY, s, an: 0};
  const u = cl((t - s.a) / (s.b - s.a), 0, 1);
  if (s.k === 'fly') return {x: herm(s.x0, s.x1, s.mx0, s.mx1, u), y: herm(s.y0, s.y1, s.my0, s.my1, u), s, an: 0};
  const an = -A0 + s.da * ease(u, s.s); return {x: s.hx + s.R * Math.sin(an), y: s.hy + s.R * Math.cos(an), s, an};
}
const lower = (H, x) => { let lo = 0, hi = H.length; while (lo < hi) { const m = (lo + hi) >> 1; if (H[m].x < x) lo = m + 1; else hi = m; } return lo; };
function cable(D, X, a, b, C, G, t, now) {
  const n = Math.max(2, Math.round((b.x - a.x) / 15)), sag = Math.min(26, (b.x - a.x) * .12); let px = X(a.x), py = a.y;
  for (let i = 1; i <= n; i++) { const u = i / n, x = X(a.x + (b.x - a.x) * u), y = Math.round(a.y + (b.y - a.y) * u + sag * 4 * u * (1 - u)); D.line(px, py, x, y, '#241832'); if (i < n) { const lit = now > G.notes[a.i].end || (i + Math.floor(t * 2)) % 3 === 0; D.rect(x - 1, y + 1, 2, 3, C[i % 4], lit ? 1 : .4); } px = x; py = y; }
}
