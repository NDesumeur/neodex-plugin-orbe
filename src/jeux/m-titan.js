// Titan : un gardien de glace face à des monstres aussi grands que lui.
// La musique est coupée en phrases. Chacune se joue avec UNE des trois touches, au choix : parer (0), frapper (1), charger (2).
// À la fin de la phrase le géant agit ; le monstre annonce ce qu'il prépare une phrase à l'avance (n.it) :
//   A : il attaque (parer, ou briser son coup avec deux charges) · O : il est à découvert (frapper) · N : il est fermé (charger).
// Chaque phrase donne un jugement de plus, celui du choix (G.extra) : bien joué, faible, ou touché.
import { cl, hash, judge, tap, tickBase, hda, fxAdd, fxDraw, eff, TAU } from './noyau.js';

const GY = 196, SY = 227, ACT = ['#b79cf0', '#ffb27a', '#8fdcc6'], IT = {A: 0, O: 1, N: 2};  // GY : le sol ; SY : la bande des notes ; ACT : la couleur de chaque geste
const Z = 1.5, PRES = ['mino', 'demon', 'aile'];  // les images téléchargées sont agrandies d'autant : un de leurs pixels en fait six sur un écran de 1080
// les animations de chaque monstre : [première image, combien, vitesse] ; N : fermé, A : il prépare son coup, O : à découvert, L : il frappe, H : touché, D : il tombe ; C : sa poitrine, W : son arme (depuis ses pieds)
const M = [{N: [0, 8, 6], A: [17, 3], O: [8, 8, 8], L: [20, 8], H: [29, 2], D: [29, 2], C: [-16, -78], W: [52, -138]},
  {N: [0, 6, 7], A: [9, 6], O: [18, 2, 2], L: [15, 6], H: [21, 5], D: [26, 20], C: [-8, -84], W: [48, -146]},
  {N: [2, 3, 5], A: [9, 3], O: [7, 2, 3], L: [12, 5], H: [7, 2], D: [7, 2], C: [-4, -84], W: [-24, -96]}];
const smooth = (k) => k * k * (3 - 2 * k), cam0 = 260;
// ce que donne un choix : {k (jugement), dmg, ch (charges ensuite), hurt} ; pw : la part de la phrase bien jouée avec cette touche
export function issue(it, act, pw, ch) {
  if (act < 0 || pw <= 0) return {k: 2, dmg: 0, ch: it === 'A' ? 0 : ch, hurt: it === 'A'};
  const ok = pw >= .5 ? 0 : 1;
  if (it === 'A') return act === 0 ? {k: ok, dmg: 0, ch} : act === 1 && ch >= 2 ? {k: ok, dmg: pw * 3, ch: 0} : {k: 2, dmg: 0, ch: 0, hurt: true};
  if (act === 1) return it === 'O' ? {k: ok, dmg: pw * (1 + ch), ch: 0} : {k: 1, dmg: pw * .25 * (1 + ch), ch: 0};
  if (act === 2) return ok || (it === 'O' && ch >= 2) ? {k: 1, dmg: 0, ch} : {k: 0, dmg: 0, ch: Math.min(2, ch + 1)};
  return {k: 1, dmg: 0, ch};
}
const best = (p) => IT[p.it];
export default {
  px: true, LH: 270, holds: true,
  keys: {ArrowLeft: 0, KeyD: 0, KeyF: 0, ArrowRight: 1, KeyJ: 1, KeyK: 1, Space: 2, ArrowDown: 2, KeyG: 2, KeyH: 2},
  init(G) {
    const P = G.ph = []; for (const n of G.notes) { let p = P.at(-1); if (!p || p.id !== n.ph) P.push(p = {id: n.ph, it: n.it || 'O', a: n.t, b: n.end, N: []}); p.N.push(n); p.b = Math.max(p.b, n.end); n.p = P.length - 1; }
    G.extra = P.length; G.ip = 0; G.cur = -1; G.ch = 0; G.mon = 0; G.monAt = -9; G.fall = null; G.res = null; G.pressAt = -9; G.beatN = 0; G.camA = G.camB = 0;
    let s = 0, c = 0; for (const p of P) { const r = issue(p.it, best(p), 1, c); s += r.dmg; c = r.ch; } G.hp0 = G.hp = Math.max(1, s / 3 * .8);  // un sans-faute abat trois monstres, le dernier au coup final
  },
  act(G, a, down, code, now) {
    if (down) { G.cur = a; G.pressAt = G.t; const p = G.ph[G.ip]; if (p && G.mod('GA')) G.cur = best(p); }
    tap(G, 0, down, code, now, () => true);
  },
  onJudge(G, k, n, end) {
    if (n.act) return; const p = G.ph[n.p]; if (G.auto) { G.cur = best(p); G.pressAt = G.t; } if (end) { if (k === 2) n.q = 2; return; }
    n.q = k; n.by = G.cur; if (k < 2) { const gx = gate(G); if (!k) eff(G, 'hit_flash', gx, SY, {z: 1.5, life: .28}); const c = ACT[G.cur] || '#efe4cf'; for (let q = 0; q < (k ? 4 : 8); q++) { const a = hash(q * 3.1 + n.t) * TAU; fxAdd(G, {x: gx, y: SY, vx: Math.cos(a) * 60, vy: Math.sin(a) * 50, g: 90, life: .3, c: q % 2 ? c : '#ffffff', s: 2}); } }
  },
  tick(G, now, auto) {
    tickBase(G, now, auto);
    while (G.ip < G.ph.length) { const p = G.ph[G.ip]; if (!p.N.every(n => n.done && n.tdone)) break; G.ip++;
      if (p.N.every(n => n.q == null)) continue;  // une phrase d'avant le départ (aperçu, entraînement) : rien à juger
      resolve(G, p); }
    if (G.fall && G.t - G.fall > .95) { G.fall = null; G.mon++; G.monAt = G.t; G.hp = G.hp0; G.camA = G.camB; G.camB += cam0; }
  },
  draw(G, D, now, t) {
    const LW = D.LW, m = G.mon % 3, kin = cl((t - G.monAt) / 1.1, 0, 1), cam = G.camA + (G.camB - G.camA) * smooth(kin), going = kin < 1 && G.mon > 0, tx = Math.round(LW * .27), mx = Math.round(LW * .73);
    const p = G.ph[Math.min(G.ip, G.ph.length - 1)], R = G.res, age = R ? t - R.t : 9, beat = 1 - ((now / G.beat) % 1 + 1) % 1;
    if (going) scene(D, (m + 2) % 3, 1, cam, t); scene(D, m, going ? smooth(kin) : 1, cam, t);
    // ---------- le monstre ----------
    const it = p?.it || 'N', lunge = R && R.it === 'A' && age < .5 && !G.fall, struck = R && R.dmg > 0 && age < .5, Q = M[m], pu = p ? cl((now - p.a) / Math.max(.3, p.b - p.a), 0, 1) : 0, hot = it === 'O' && !lunge && !struck && !G.fall;
    const at = (S, u) => S[0] + Math.min(S[1] - 1, Math.floor(u * S[1])), loop = (S) => S[0] + Math.floor(t * S[2]) % S[1]; let f = it === 'A' ? at(Q.A, pu) : loop(Q[it]), ox = 0, oy = 0, a = 1;
    if (lunge) { f = at(Q.L, age / .5); ox = -Math.sin(cl(age / .5, 0, 1) * Math.PI) * Math.max(0, LW * .46 - 150); } if (struck) { f = at(Q.H, age / .5); ox = Math.sin(cl(age / .5, 0, 1) * Math.PI) * 12 * Math.min(2, .6 + R.dmg * .5); }
    if (it === 'A' && !lunge && !struck && p) ox += Math.round(Math.sin(t * 40) * pu);  // il tremble de plus en plus en préparant son coup
    if (G.fall) { const u = cl((t - G.fall) / .95, 0, 1); f = at(Q.D, u); ox = 10 * u; oy = m === 1 ? 0 : u * u * 70; a = 1 - Math.max(0, u - .7) / .3; } else if (kin < 1) ox += (1 - smooth(kin)) * 230;
    const X = mx + ox, mh = D.size(PRES[m])[1] * Z, my = GY - mh / 2 + oy; if (!going || kin > .1) { D.haze(X - 90, GY - 150, 180, 140, .35); D.img(PRES[m], X, my, f, a, {sx: Z}); if (struck && age < .09) D.img(PRES[m], X, my, f, .8, {sx: Z, add: true}); }
    const cX = X + Q.C[0], cY = GY + Q.C[1];
    if (it === 'A' && !G.fall && !lunge) D.light(X + Q.W[0], GY + Q.W[1], 24 + pu * 14, '#ff4a5a', .35 + .45 * pu);
    // ---------- le gardien ----------
    const st = G.cur >= 0 && t - G.pressAt < .9 ? G.cur : -1, punch = R && R.act === 1 && !R.hurt && age < .5; let q = Math.floor(t * 7) % 6, x = tx, y = 0;
    if (going) q = 6 + Math.floor(kin * 20) % 10; else if (R?.hurt && age < .55) { q = 30 + Math.min(6, Math.floor(age / .55 * 7)); x -= Math.sin(cl(age / .55, 0, 1) * Math.PI) * 18; }
    else if (punch) { q = 22 + Math.min(7, Math.floor(age / .5 * 8)); x += Math.sin(cl(age / .5, 0, 1) * Math.PI) * Math.max(0, LW * .46 - 172); } else if (R && R.act === 0 && !R.hurt && age < .45) { q = 37; if (R.it === 'A') x -= Math.sin(cl(age / .45, 0, 1) * Math.PI) * 6; }
    else if (R && R.act === 2 && R.k === 0 && age < .5) q = 39 + Math.floor(t * 9) % 3; else if (st === 0) q = 37; else if (st === 1) q = 19 + Math.floor(t * 7) % 3; else if (st === 2) q = 39 + Math.floor(t * 9) % 3;
    if (st >= 0 && t - G.pressAt < .07) y += 1; D.img('titan', x, GY - D.size('titan')[1] * Z / 2 + y, q, 1, {sx: Z}); const cx = x - 4, cy = GY - 84 + y; if (st >= 0 || G.ch) D.light(cx, cy, 30 + G.ch * 12 + beat * 5, st >= 0 ? ACT[st] : ACT[2], .3 + G.ch * .12);
    for (let i = 0; i < G.ch; i++) for (let j = 0; j < 3; j++) { const an = t * (2.4 - i * .8) + j * TAU / 3 + i, rx = cx + Math.cos(an) * (52 + i * 12), ry = cy + Math.sin(an) * (13 + i * 4); D.rect(rx - 1, ry - 1, 3, 3, i ? '#ffffff' : ACT[2]); D.light(rx, ry, 8, ACT[2], .5); }
    if (q === 37) { const s = R && R.act === 0 && age < .4 ? 1 - age / .4 : .3; for (let i = 0; i < 3; i++) arc(D, x + 26, GY - 78, 40 + i * 5, ACT[0], (.35 + s * .6) * (1 - i * .28)); }
    if (q >= 39) for (let i = 0; i < 7; i++) { const u = (t * 1.5 + i / 7) % 1; D.rect(x - 50 + hash(i * 3.3) * 100, GY - u * 120, 2, 4, ACT[2], 1 - u); }
    // l'herbe devant leurs pieds : tout le monde est posé dedans
    if (going) sol(D, (m + 2) % 3, 1, cam); sol(D, m, going ? smooth(kin) : 1, cam);
    // ce que le monstre laisse voir : une cible sur sa poitrine quand il est à découvert, un mur devant lui quand il est fermé
    if (hot && kin >= 1) { const z = 11 + beat * 4; D.light(cX, cY, 30 + beat * 12, '#ffb27a', .7); D.ring(cX, cY, z, '#fff0e0', 1, 2); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) D.rect(cX + i * (z + 3) - 1, cY + j * (z + 3) - 1, 3, 3, '#ffb27a'); }
    if (it === 'N' && !struck && !lunge && !G.fall && kin >= 1) for (let i = 0; i < 3; i++) arc(D, X - 30, GY - 78, -40 - i * 5, '#c8d8f0', (.55 + beat * .3) * (1 - i * .28));
    // le choc du geste
    if (R && age < .5) { const u = age / .5, ix = (LW * .73) - 26, iy = GY - 80;
      if (punch && age > .06) { const s = Math.min(2, .5 + R.dmg * .5), z = (age - .06) / .44; D.shock(ix, iy, 10 + z * 90 * s, 6 * (1 - z) * s); D.light(ix, iy, 50 * s, '#ffd0a0', 1 - z); if (age < .42) D.img('explosion_cartoon', ix, iy, Math.floor(z * 1.38 * 9), 1, {sx: s > 1.2 ? 3 : 1.5}); D.img('hit_sparks', ix + 10, iy, Math.floor(z * 10), 1, {sx: 1.5}); D.shake(4 * s * (1 - z)); }
      if (R.hurt) { D.shake(5 * (1 - u)); D.flash('#ff3050', .16 * (1 - u)); D.shock(x + 20, GY - 80, 10 + u * 80, 6 * (1 - u)); if (age < .36) D.img('slash_heavy', x + 24, GY - 84, Math.floor(age / .36 * 9), 1, {sx: 1.5}); }
      else if (R.it === 'A' && R.act === 0) { D.shock(x + 62, GY - 82, 8 + u * 60, 5 * (1 - u)); if (age < .3) D.img('parry_flash', x + 62, GY - 82, Math.floor(age / .3 * 7), 1, {sx: 1.5}); D.shake(2 * (1 - u)); }
      else if (R.act === 2 && R.k === 0) { D.shock(cx, cy, 6 + u * 70, 4 * (1 - u)); D.light(cx, cy, 30 + u * 60, ACT[2], .8 * (1 - u)); D.img('collect_inward', cx, cy, Math.floor(u * 8), 1, {sx: 3}); } }
    if (G.fall) { const u = (t - G.fall) / .95; if (u < .7) for (const [dx, dy, d] of [[-30, 50, 0], [34, 78, .12], [0, 26, .24]]) { const q = (u - d) / .42; if (q >= 0 && q < 1) D.img('explosion_large', mx + dx, GY - dy, Math.floor(q * 12), 1, {sx: 1.5}); } D.shake(3 * (1 - u)); D.haze(mx - 80, GY - 120, 160, 120, 2 * (1 - u)); for (let i = 0; i < 10; i++) { const z = (u * 1.4 + hash(i) * .5) % 1, s = 5 + hash(i * 2.2) * 8 * (1 - z); D.rect(mx - 70 + hash(i * 5.1) * 140, GY - z * 34, s, s, i % 2 ? '#6a6078' : '#a89cb0', .7 * (1 - z)); } }
    // la vie du monstre et l'annonce de ce qu'il prépare, au-dessus de lui
    if (!G.fall && kin > .6) { const w = 84, x0 = mx - w / 2, v = cl(G.hp / G.hp0, 0, 1), y0 = 30; D.rect(x0 - 2, y0 - 2, w + 4, 8, '#0c0914', .8); D.rect(x0, y0, w, 4, '#3a3050'); D.rect(x0, y0, Math.round(w * v), 4, '#e8687a'); D.rect(x0, y0, Math.round(w * v), 1, '#ffb0b8'); for (let i = 1; i < 6; i++) D.rect(x0 + i * w / 6, y0, 1, 4, '#0c0914');
      if (p && G.ip < G.ph.length) { const b = Math.round(beat * 2), xs = x0 + w + 18, y1 = y0 + 2; D.disc(xs, y1, 14 + b, '#0c0914', .85); D.ring(xs, y1, 14 + b, ACT[IT[it]], 1, 2); D.img('sign', xs, y1, IT[it], 1, {sx: 2}); } }
    // ---------- la bande : chaque phrase est une dalle, avec le signe du monstre à son début ----------
    const gx = gate(G), V = LW * .5 / G.A, px = (s) => gx + 8 + (s - now) * V, hide = G.mod('SA'); D.rect(0, SY - 17, LW, 34, '#0c0914', .62); D.rect(0, SY - 17, LW, 1, '#5a4d78', .8); D.rect(0, SY + 16, LW, 1, '#5a4d78', .8);
    for (let i = Math.max(0, G.ip - 2); i < G.ph.length; i++) { const f = G.ph[i], x0 = Math.round(px(f.a)) - 9, x1 = Math.round(px(f.b)) + 9; if (x0 > LW + 20) break; if (x1 < -20) continue;
      const on = i === G.ip, past = i < G.ip, c = ACT[IT[f.it]], secret = hide && i > G.ip && f.a - now > G.A * .5, al = past ? .35 : 1, mine = on ? f.N.filter(n => n.by >= 0 && n.q < 2).at(-1)?.by ?? -1 : -1;
      D.rect(x0, SY - 12, x1 - x0, 24, '#2a2440', .9 * al); D.rect(x0, SY - 12, x1 - x0, 2, on && mine >= 0 ? ACT[mine] : '#6a5e88', al); D.rect(x0, SY + 10, x1 - x0, 2, on && mine >= 0 ? ACT[mine] : '#1a1428', al); if (mine >= 0) D.rect(x0, SY - 10, x1 - x0, 20, ACT[mine], .16);
      if (!past) { const bx = Math.max(x0 + 1, 12); D.disc(bx, SY - 14, 9, '#0c0914'); D.ring(bx, SY - 14, 9, secret ? '#6a5e88' : c, 1, 2); if (secret) D.text('?', bx, SY - 17, '#efe4cf'); else D.img('sign', bx, SY - 14, IT[f.it]); } }
    const L = G.notes; for (let i = Math.min(L.length, G.i0 + 60) - 1; i >= Math.max(0, G.i0 - 4); i--) { const n = L[i], x = px(n.t); if (x > LW + 12 || (n.done && (!n.held || n.tdone))) continue; const al = hda(G, (n.t - now) / G.A), hx = n.held ? gx : x, c = '#efe4cf';
      if (n.hold) { const e = px(n.end); D.rect(hx, SY - 4, e - hx, 8, '#140f20', al); D.rect(hx, SY - 3, e - hx, 6, n.held ? ACT[G.cur] || c : '#8a7ea8', al); D.rect(hx, SY - 3, e - hx, 1, '#ffffff', .4 * al); D.rect(e - 2, SY - 6, 4, 12, c, al); }
      D.img('rune', hx, SY, 0, al); }
    // la porte où l'on frappe
    const hit = cl(1 - (t - G.lastHit) / .16, 0, 1), gc = st >= 0 ? ACT[st] : '#efe4cf'; D.rect(gx - 1, SY - 16, 2, 32, gc, .7); D.ring(gx, SY, 9 + Math.round(hit * 4), gc, 1, 2); D.light(gx, SY, 18 + hit * 16, gc, .3 + hit * .5);
    fxDraw(G, D); D.post(.8, .55, .42, .0012, .02); D.grade(['#8a78d8', '#ff5a90', '#ff9a90'][m], .06, 1.06, 1.1);
  },
};
const gate = (G) => Math.round((G.LW || 480) * .2);
function resolve(G, p) {
  let act = -1; for (const n of p.N) if (n.q < 2 && n.by >= 0) act = n.by; const pw = p.N.reduce((s, n) => s + (n.by === act && n.q < 2 ? n.q ? .7 : 1 : 0), 0) / p.N.length;  // la dernière touche jouée décide ; changer en route affaiblit le geste
  const r = issue(p.it, act, pw, G.ch), was = G.ch; G.ch = r.ch; G.hp -= r.dmg; G.res = {...r, t: G.t, act, it: p.it, pw, was};
  if (p === G.ph.at(-1) && r.dmg > 0) G.hp = 0;  // le coup final
  if (G.hp <= .001 && !G.fall) { G.fall = G.t + .2; G.beatN++; }
  judge(G, r.k, null, {act: true, lane: 3, i: p.N.at(-1).i, t: p.b, end: p.b, hold: false});
  if (r.hurt) for (let q = 0; q < 14; q++) fxAdd(G, {x: G.LW * .3, y: GY - 80 + hash(q) * 40, vx: -40 - hash(q * 2.3) * 70, vy: -60 * hash(q * 4.7), g: 200, life: .7, c: q % 3 ? '#4ab0dc' : '#d8f8ff', s: 3});
  else if (r.dmg) for (let q = 0; q < 16; q++) fxAdd(G, {x: G.LW * .73 - 30, y: GY - 78, vx: hash(q) * 130 - 30, vy: -90 * hash(q * 2.7), g: 220, life: .7, c: q % 3 ? '#ffb27a' : '#fff0e0', s: 2 + q % 2});
}
const tile = (D, name, v, a, off, top) => { const [w0, h] = D.size(name), w = w0 * Z; for (let x = -(((Math.round(off) % w) + w) % w); x < D.LW; x += w) D.img(name, x + w / 2, top + h * Z / 2, v, a, {sx: Z}); };
const centre = (D, name, a, top) => { const [w0] = D.size(name); tile(D, name, 0, a, (w0 * Z - D.LW) / 2, top); };  // le ciel : sa lune au milieu, il ne défile pas
const sol = (D, v, a, cam) => { D.rect(0, GY + 20, D.LW, 90, ['#0c0a20', '#040014', '#140810'][v], a); tile(D, 'sol', v, a, cam, GY - 25); };
const pose = (D, name, x, w, cam, a) => { const [iw, h] = D.size(name), L = w + iw * Z, X = (((x - cam) % L) + L) % L - iw * Z / 2; D.img(name, X, GY - h * Z / 2, 0, a, {sx: Z}); };
function scene(D, v, a, cam, t) {
  const LW = D.LW;
  if (v === 0) { tile(D, 'ciel0', 0, a, cam * .08 + t * 3, -6); tile(D, 'ville', 0, a, cam * .3 + 60, -4); }
  else if (v === 1) { D.rect(0, 0, LW, 270, '#28001e', a); centre(D, 'ciel1', a, -22); D.light(LW / 2, 74, 90, '#ff2a90', .25 * a); tile(D, 'pics', 0, a, cam * .15, 84); tile(D, 'tombes', 0, a, cam * .35 + 120, 92); pose(D, 'arbre', LW * .5 + 20, LW * 2, cam * .8, a); pose(D, 'statue', LW * .04, LW * 2, cam * .8, a); pose(D, 'croix', LW * .97, LW * 2, cam * .8, a); }
  else { D.rect(0, 0, LW, 270, '#8a5c84', a); centre(D, 'ciel2', a, -6); D.light(LW / 2 - 1, 53, 60, '#ffd8c8', .3 * a); tile(D, 'mont', 0, a, cam * .1 + 40, -26); tile(D, 'crete', 0, a, cam * .2, -28); tile(D, 'foret', 0, a, cam * .35, -26); tile(D, 'pins', 0, a, cam * .55 + 30, -8); }
  // des braises dans le cimetière, des lucioles ailleurs
  for (let i = 0; i < 16; i++) { const w = LW + 40, x = ((hash(i * 1.7) * w + Math.sin(t * .8 + i) * 12 + t * 6 - cam * .6) % w + w) % w - 20, u = (hash(i * 3.9) + t * (.05 + hash(i) * .05)) % 1; D.rect(x, GY - u * 150, i % 3 ? 1 : 2, i % 3 ? 1 : 2, ['#ffd0b0', '#ff5a8a', '#fff0d8'][v], a * Math.sin(u * Math.PI) * .8); }
}
function arc(D, x, y, r, c, a) { for (let i = -7; i <= 7; i++) { const an = i * .11, q = Math.cos(an) * r, z = Math.sin(an) * r * 1.35; D.rect(x + q - 1, y + z - 3, 3, 6, c, a); } }
function bolt(D, x0, y0, x1, y1, s) { let x = x0, y = y0; for (let i = 1; i <= 6; i++) { const nx = x0 + (x1 - x0) * i / 6 + (hash(s * 3.3 + i) - .5) * 18, ny = y0 + (y1 - y0) * i / 6; D.line(x, y, nx, ny, '#7ab8ff', .7, 3); D.line(x, y, nx, ny, '#ffffff', 1); x = nx; y = ny; } }
