// Le socle des dix modes à voies : les règles (frappes, positions, notes tenues), le dessin et les événements.
// Ce fichier et les modes (m-*.js) tournent à la fois dans Orbe (le navigateur de NeoDex) et dans le moteur natif (QuickJS dans orbe-moteur) :
// le même code joue et dessine des deux côtés. Il n'utilise donc ni le DOM ni rien du navigateur.
// L'hôte fournit deux opérations en pixels d'écran : rect(x, y, w, h, rgb, a) et img(id, image, cx, cy, w, h, rot, a, add).
import { MODES } from './modes-liste.js';

export const JK = ['PARFAIT', 'BIEN', 'RATÉ'];
export const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (x) => { let h = Math.imul(Math.round(x * 1000) | 0, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export const TAU = Math.PI * 2;
const COL = new Map();
export const rgb = (c) => { if (typeof c === 'number') return c; let v = COL.get(c); if (v == null) { v = parseInt(c.slice(1, 7), 16); COL.set(c, v); } return v; };
export const mixc = (a, b, k) => { const A = rgb(a), B = rgb(b), f = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };

// ---------- le dessin : coordonnées du mode (LH unités de haut) -> pixels d'écran ; en mode pixel, tout tombe sur la grille ----------
// art : {nom: [id, w, h, n]} (taille d'une image, en pixels du mode) ; un nom inconnu ne dessine rien
export function makeD(sink, art, W, H, LH, px) {
  const k = H / LH, LW = Math.ceil(W / k), ox = (W - LW * k) / 2;
  const X = px ? (x) => Math.round(ox + Math.round(x) * k) : (x) => ox + x * k, Y = px ? (y) => Math.round(Math.round(y) * k) : (y) => y * k;
  const D = {
    LW, LH, k, px, W, H,
    rect(x, y, w, h, c, a = 1) { if (a <= 0 || w <= 0 || h <= 0) return; const x0 = X(x), y0 = Y(y), x1 = X(x + w), y1 = Y(y + h); if (x1 > x0 && y1 > y0) sink.rect(x0, y0, x1 - x0, y1 - y0, rgb(c), a); },
    // une image centrée en (x, y) ; o : {sx, sy (échelle, négative = retournée), rot (radians), add (lumière qui s'ajoute)}
    img(name, x, y, f = 0, a = 1, o) {
      const s = art[name]; if (s === undefined || a <= 0) return;
      if (o === undefined && px) { const n = s[3], fi = n === 1 ? 0 : ((Math.floor(f) % n) + n) % n, w = s[1], h = s[2]; sink.img(s[0], fi, ox + (Math.round(x - w / 2) + w / 2) * k, (Math.round(y - h / 2) + h / 2) * k, w * k, h * k, 0, a, 0); return; } const n = s[3], fi = ((Math.floor(f) || 0) % n + n) % n, sx = o?.sx ?? 1, sy = o?.sy ?? sx, w = s[1] * sx, h = s[2] * sy;
      if (px && !o?.rot) { const l = Math.round(x - Math.abs(w) / 2), t = Math.round(y - Math.abs(h) / 2); sink.img(s[0], fi, ox + (l + Math.abs(w) / 2) * k, (t + Math.abs(h) / 2) * k, w * k, h * k, 0, a, o?.add ? 1 : 0); }
      else sink.img(s[0], fi, ox + x * k, y * k, w * k, h * k, o?.rot || 0, a, o?.add ? 1 : 0);
    },
    // les effets (dans le moteur natif, par la carte graphique) : une lumière douce, une onde de choc, un éclair, une secousse,
    // le halo (bloom), l'étalonnage des couleurs, une brume de chaleur. Hors du moteur, seuls la lumière et l'éclair se voient.
    light(x, y, r, c, a = 1) { if (a > .003 && r > 0) sink.img(-2, 0, ox + x * k, y * k, r * 2 * k, r * 2 * k, 0, Math.min(1, a), 1, rgb(c)); },
    shock(x, y, r, s) { if (s > 0) sink.fx?.(1, ox + x * k, y * k, r * k, s * k, 0); },
    flash(c, a) { if (a > .003) sink.fx?.(2, rgb(c), Math.min(1, a), 0, 0, 0); },
    shake(p) { if (p > .01) sink.fx?.(3, p * k, 0, 0, 0, 0); },
    post(bloom, thr = .6, vig = .35, chroma = .0015, grain = .025) { sink.fx?.(4, bloom, thr, vig, chroma, grain); },
    grade(c, amt, contrast = 1.05, sat = 1.08) { sink.fx?.(5, rgb(c), amt, contrast, sat, 0); },
    haze(x, y, w, h, s) { if (s > 0) sink.fx?.(6, ox + x * k, y * k, w * k, h * k, s * k); },
    // des ondes d'eau dans la bande y0..y1, et un flou de mouvement (dx, dy en pixels) : dans le moteur seulement, comme la brume
    water(y0, y1, s) { if (s > 0) sink.fx?.(7, y0 * k, y1 * k, s * k, 0, 0); },
    blur(dx, dy) { if (dx * dx + dy * dy > .25) sink.fx?.(8, dx * k, dy * k, 0, 0, 0); },
    has: (name) => !!art[name], size: (name) => art[name] ? [art[name][1], art[name][2], art[name][3]] : [0, 0, 0],
    // une ligne : en pixels (Bresenham, carrés de w) ou lisse (un rectangle tourné)
    line(x0, y0, x1, y1, c, a = 1, w = 1, dot = 0) {
      if (!px) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < .01) return; sink.img(-1, 0, ox + (x0 + x1) / 2 * k, (y0 + y1) / 2 * k, L * k, w * k, Math.atan2(dy, dx), a, 0, rgb(c)); return; }
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const o = Math.floor(w / 2);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, i = 0;
      // les morceaux droits d'une ligne : un seul rectangle par suite de pixels sur la même rangée ou colonne
      let rx = x0, ry = y0, rl = 0, horiz = dx >= -dy;
      for (let n = 0; n < 2000; n++) {
        if (!dot || i % dot === 0) { if (rl && (horiz ? (y0 === ry && x0 === rx + rl * sx) : (x0 === rx && y0 === ry + rl * sy)) && !dot) rl++; else { if (rl) seg(); rx = x0; ry = y0; rl = 1; } }
        i++; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
      }
      if (rl) seg();
      function seg() { if (horiz) D.rect(Math.min(rx, rx + (rl - 1) * sx) - o, ry - o, rl + w - 1, w, c, a); else D.rect(rx - o, Math.min(ry, ry + (rl - 1) * sy) - o, w, rl + w - 1, c, a); }
    },
    // un cercle (point milieu), t : épaisseur vers l'intérieur, dot : un point sur dot
    ring(cx, cy, r, c, a = 1, t = 1, dot = 0) {
      cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
      for (let q = 0; q < t; q++) { const rr = r - q; if (rr < 1) break; let x = rr, y = 0, e = 1 - rr, i = 0;
        while (x >= y) { if (!dot || i % dot === 0) for (const [u, v] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) D.rect(cx + u, cy + v, 1, 1, c, a); y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; } i++; } }
    },
    disc(cx, cy, r, c, a = 1) { cx = Math.round(cx); cy = Math.round(cy); for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy + r * .6))); D.rect(cx - hw, cy + dy, hw * 2 + 1, 1, c, a); } },
    // un texte en pixels (police 5 × 7, majuscules et chiffres), centré si al = 0, à gauche si -1, à droite si 1
    text(s, x, y, c, a = 1, sc = 1, al = 0, sh = null) {
      s = String(s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const wd = (s.length * 6 - 1) * sc; let x0 = Math.round(al === 0 ? x - wd / 2 : al > 0 ? x - wd : x);
      if (sh != null) D.text(s, x0 + sc + (al === 0 ? wd / 2 : al > 0 ? wd : 0), y + sc, sh, a, sc, al, null);
      for (const ch of s) { const g = FONT[ch]; if (g) for (let r = 0; r < 7; r++) { const row = g[r]; let run = -1; for (let q = 0; q <= 5; q++) { const on = q < 5 && (row >> (4 - q)) & 1; if (on && run < 0) run = q; if (!on && run >= 0) { D.rect(x0 + run * sc, y + r * sc, (q - run) * sc, sc, c, a); run = -1; } } } x0 += 6 * sc; }
    },
    tw: (s, sc = 1) => (String(s).length * 6 - 1) * sc,
  };
  return D;
}
// la police : 7 rangées de 5 points par lettre
const FONT = (() => {
  const src = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110',
    E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001',
    I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
    M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
    Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
    U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
    Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
    4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
    8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
    ' ': '00000000000000000000000000000000000', '.': '00000000000000000000000000110001100', ',': '00000000000000000000001100010001000', '!': '00100001000010000100001000000000100',
    '?': '01110100010000100010001000000000100', ':': '00000011000110000000011000110000000', '-': '00000000000000011111000000000000000', '+': '00000001000010011111001000010000000',
    'x': '00000000001000101010001000101010001', '/': '00001000010001000100010001000010000', "'": '00100001000100000000000000000000000', '%': '11000110010001000100010001001100011',
    '←': '00000001000100011111010000010000000', '→': '00000001000001011111000100010000000', '↑': '00100011101010100100001000010000100', '↓': '00100001000010000100101010111000100',
    '<': '00010001000100010000010000010000010', '>': '01000001000001000001000100010001000', '·': '00000000000000000100000000000000000', '*': '00000001001010101110101010010000000',
  };
  const o = {}; for (const [k, v] of Object.entries(src)) o[k] = Array.from({length: 7}, (_, r) => parseInt(v.slice(r * 5, r * 5 + 5), 2)); o.X = o.X; o['×'] = o.x; return o;
})();

// ---------- la partie ----------
// data : {gm, notes: [{t, end, lane, j, ...}], set, win: [super, bien, raté] (s), A (s d'avance), beat (s), od, ar, len, stars}
export function makeGame(data) {
  const M = MODES[data.gm]; if (!M) throw new Error('mode inconnu : ' + data.gm);
  const notes = data.notes.map((n, i) => ({...n, i, end: Math.max(n.t, n.end ?? n.t), hold: (n.end ?? n.t) > n.t + .05, done: false, tdone: !((n.end ?? n.t) > n.t + .05), held: false}));
  const G = {
    gm: data.gm, M, notes, set: data.set || {}, win: data.win || [.035, .08, .095], A: data.A || 1.3, beat: data.beat || .5, od: data.od ?? 7, ar: data.ar ?? 8, len: data.len || (notes.at(-1)?.t ?? 0) + 2, stars: data.stars || 3,
    ev: [], i0: 0, pos: 0, posF: 0, combo: 0, now: -9, t: 0, lastHit: -9, lastMiss: -9, down: {}, held: {}, mx: -1, my: -1, mouseOn: false, W: 1600, H: 900, auto: false, fx: [], hits: 0, misses: 0, data,
    mod: (m) => !!data.mods?.includes(m),  // les mods propres au mode (mods-modes.js)
  };
  G.LH = M.LH || 270; G.px = M.px !== false;
  M.init?.(G);
  G.api = {
    // une touche (code physique du clavier, ou m0/m1 pour les boutons de la souris)
    press(code, down, now) {
      let a = (G.data.keys || M.keys)?.[code]; if (a == null && M.any && down && !NOT_ANY.has(code)) a = 0; if (a == null && !down && G.held[code]) a = G.held[code].a;
      if (a == null) return false; G.api.tick(now, G.auto, G.t);  // ce que tenait le geste d'avant est jugé jusqu'à cet instant : le résultat ne dépend pas du nombre d'images par seconde
      if (M.act) M.act(G, a, down, code, now); else tap(G, a, down, code, now); return true;
    },
    mouse(x, y) { G.mx = x; G.my = y; G.mouseOn = true; M.mouse?.(G, (x - (G.W - Math.ceil(G.W / (G.H / G.LH)) * (G.H / G.LH)) / 2) / (G.H / G.LH), y / (G.H / G.LH)); },
    // la souris à un instant, depuis le milieu de l'écran et en 2160e de sa hauteur (la partie en direct et les replays passent par ici)
    souris(x, y, now) { G.api.tick(now, G.auto, G.t); G.api.mouse(G.W / 2 + x * G.H / 2160, y * G.H / 2160); },
    tick(now, auto, t) { G.now = now; G.t = t; G.auto = auto; if (M.tick) M.tick(G, now, auto); else tickBase(G, now, auto); },
    draw(sink, art, W, H, now, t) { G.W = W; G.H = H; G.now = now; G.t = t; const D = makeD(sink, art, W, H, G.LH, G.px); G.LW = D.LW; M.draw(G, D, now, t); },
    take() { const e = G.ev; G.ev = []; return e; },
    total: () => notes.length + notes.filter(n => n.hold).length + (G.extra || 0),  // G.extra : les notes qu'un mode garde à part (les boucles de Rails)
  };
  return G;
}
const NOT_ANY = new Set(['Escape', 'Tab', 'F1', 'F2', 'F3', 'F4', 'F5', 'F11', 'F12', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'Backquote']);

// un jugement : l'hôte le compte (score, combo, vie) ; le mode le montre
export function judge(G, k, off, n, t = n.t) {
  G.ev.push(['j', k, off, t, n.lane, n.i]);
  if (k < 2) { G.combo++; G.lastHit = G.t; G.hits++; } else { G.combo = 0; G.lastMiss = G.t; G.misses++; }
  G.M.onJudge?.(G, k, n, t === n.end && n.hold && t !== n.t);
}
export const hsound = (G, n) => G.ev.push(['hs', n.i]);
export const jOf = (G, off) => { const a = Math.abs(off); return a <= G.win[0] ? 0 : a <= G.win[1] ? 1 : 2; };

// une frappe : la première note à jouer de cette voie (ou de n'importe laquelle si le mode le veut), jugée à son temps
export function tap(G, a, down, code, now, match) {
  if (!down) { const H = G.held[code]; if (!H) return; delete G.held[code]; G.down[H.lane] = false; const n = H.n; if (!n || n.tdone) return; n.held = false; n.tdone = true;
    const early = now < n.end - G.win[1] * 1.5; judge(G, early ? (G.M.souple ? 1 : 2) : 0, early ? null : 0, n, n.end); return; }
  G.down[a] = true; G.downAt = G.downAt || {}; G.downAt[a] = G.t; G.held[code] = {a, lane: a, n: null};
  const L = G.notes; let pick = null;
  for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > G.win[2]) break; if (n.done || n.j) continue; if (match ? match(n, a) : (n.lane === a || G.M.any)) { pick = n; break; } }
  if (!pick) { G.M.onEmpty?.(G, a); return; }
  const off = now - pick.t, k = jOf(G, off); pick.done = true; hsound(G, pick); judge(G, k, off * 1000, pick);
  if (pick.hold) { if (k === 2) { pick.tdone = true; judge(G, 2, null, pick, pick.end); } else { pick.held = true; G.held[code] = {a, lane: a, n: pick}; } }
}
// à chaque image : les notes ratées, les positions tenues (j = 1), le jeu automatique (AT), les notes tenues jusqu'au bout
export function tickBase(G, now, auto, wantPos) {
  const L = G.notes;
  while (G.i0 < L.length && L[G.i0].done && L[G.i0].tdone) G.i0++;
  if (auto && wantPos !== false) { const nx = L.slice(G.i0, G.i0 + 16).find(n => n.j && !n.done); if (nx && nx.t - now < .18) G.pos = nx.lane; }
  for (let i = G.i0; i < L.length; i++) { const n = L[i]; if (n.t - now > .25) break; if (n.done && n.tdone) continue;
    if (!n.done) {
      // bien placé pendant la fenêtre : acquis, mais la note n'est jugée (et entendue) qu'à son instant, pas avant qu'elle arrive
      if (n.j) { if (now >= n.t - G.win[1] && (G.M.onPos ? G.M.onPos(G, n) : G.pos === n.lane)) n.vu = true; if (n.vu && now >= n.t) { n.done = true; hsound(G, n); judge(G, 0, null, n); if (n.hold) n.held = true; }
        else if (now > n.t + G.win[1]) { n.done = true; judge(G, 2, null, n); if (n.hold) { n.tdone = true; judge(G, 2, null, n, n.end); } } }
      else if (auto && now >= n.t) { n.done = true; hsound(G, n); judge(G, 0, 0, n); G.down[n.lane] = true; G.downAt = G.downAt || {}; G.downAt[n.lane] = G.t; G.autoUp = G.autoUp || {}; G.autoUp[n.lane] = n.hold ? [1, n.end] : [0, G.t + .08]; if (n.hold) n.held = true; }
      else if (now - n.t > G.win[2]) { n.done = true; judge(G, 2, null, n); if (n.hold) { n.tdone = true; judge(G, 2, null, n, n.end); } }
      continue;
    }
    if (n.held && !n.tdone) {
      if (n.j && !(G.M.onPos ? G.M.onPos(G, n) : G.pos === n.lane) && now < n.end - G.win[1]) { n.held = false; n.tdone = true; judge(G, 2, null, n, n.end); }
      else if (now >= n.end) { n.held = false; n.tdone = true; for (const c in G.held) if (G.held[c].n === n) { delete G.held[c]; G.down[n.lane] = false; } judge(G, 0, 0, n, n.end); }
    }
  }
  if (auto && G.autoUp) for (const l in G.autoUp) if (G.autoUp[l][0] ? now >= G.autoUp[l][1] : G.t >= G.autoUp[l][1]) { G.down[l] = false; delete G.autoUp[l]; }
}
// les notes à l'écran, de la plus lointaine à la plus proche : f(n, p) avec p = (t - now) / A (1 : elle arrive, 0 : à jouer)
export function vis(G, f, far = 1.1, near = -1) {
  const L = G.notes, V = [];
  for (let i = G.i0; i < L.length; i++) { const n = L[i], p = (n.t - G.now) / G.A; if (p > far) break; if (n.done && (!n.hold || n.tdone)) continue; if ((n.hold ? (n.end - G.now) / G.A : p) < near) continue; V.push(n); }
  for (let k = V.length - 1; k >= 0; k--) f(V[k], (V[k].t - G.now) / G.A);
}
// le temps des notes passées : la dernière note dont le temps est passé (indice), par recherche
export function cur(G, now = G.now) { const L = G.notes; let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].t <= now) lo = m + 1; else hi = m; } return lo; }
// des instants calmes, un tous les « every » environ : aucune note (ni note tenue) à moins de 0,35 s avant et 0,6 s après, pour qu'un mod qui bouge le joueur reste juste
export function calmTimes(G, every) {
  const L = G.notes, out = []; let last = (L[0]?.t ?? 0), end = -9;
  for (let i = 0; i + 1 < L.length; i++) { end = Math.max(end, L[i].end); const t = end + .35; if (t - last >= every && L[i + 1].t - t >= .6) { out.push(t); last = t; } }
  return out;
}
// HD : les notes s'effacent avant d'arriver
export const hda = (G, p) => G.set.hd ? cl((p - .25) / .3, 0, 1) : 1;
// les petites particules d'un mode (étincelles, éclats) : {x, y, vx, vy, t0, life, c, g (gravité), s (taille)}
export function fxAdd(G, o) { G.fx.push({t0: G.t, life: .5, g: 0, s: 1, ...o}); if (G.fx.length > 220) G.fx.splice(0, G.fx.length - 220); }
// une image d'effet jouée une fois (img-fx.js) : son centre, puis {z : l'échelle, rot, add, life}
export function eff(G, im, x, y, o) { fxAdd(G, {im, x, y, vx: 0, vy: 0, z: 1.5, life: .4, ...o}); }
// ox, oy : où est le point (0, 0) de ces effets à l'écran
export function fxDraw(G, D, ox = 0, oy = 0) {
  G.fx = G.fx.filter(p => G.t - p.t0 < p.life);
  for (const p of G.fx) { const k = (G.t - p.t0), q = k / p.life, x = ox + p.x + p.vx * k, y = oy + p.y + p.vy * k + p.g * k * k / 2;
    if (p.im) { const n = D.size(p.im)[2], seul = n === 1; D.img(p.im, x, y, Math.max(0, Math.floor(q * n)), (p.al ?? 1) * (seul ? 1 - q : 1), {sx: p.z * (seul ? .6 + q * .8 : 1), rot: p.rot || 0, add: p.add}); }  // une image seule grandit et s'éteint
    else D.rect(x - p.s / 2, y - p.s / 2, p.s, p.s, p.c, q < .6 ? 1 : 1 - (q - .6) / .4); }
}
// un anneau plein, rangée par rangée (deux rectangles par rangée, quelle que soit l'épaisseur)
export function anneau(D, x, y, r, e, c, a) { r = Math.round(r); const ri = r - e, w = (R, d) => Math.abs(d) > R ? -1 : Math.floor(Math.sqrt(Math.max(0, R * R - d * d + R * .6)));
  for (let d = -r; d <= r; d++) { const o = w(r, d), i = w(ri, d); if (i < 0) D.rect(x - o, y + d, 2 * o + 1, 1, c, a); else { D.rect(x - o, y + d, o - i, 1, c, a); D.rect(x + i + 1, y + d, o - i, 1, c, a); } } }
// quand cliquer : un cercle fixe et un anneau qui se resserre ; p : le temps qui reste (s). Son bord intérieur touche le cercle à l'instant pile, et tout blanchit à ce moment-là, pas avant
export function cible(D, x, y, p, w0, c, al = 1, r = 10) { x = Math.round(x); y = Math.round(y); const ok = p <= .02 && p >= -w0, b = ok ? '#ffffff' : c; if (ok) D.disc(x, y, r - 1, '#ffffff', (r > 20 ? .15 : .6) * al);
  anneau(D, x, y, r + 1, 4, '#140a10', .7 * al); anneau(D, x, y, r, 2, b, al); if (p > .8) return; const R = Math.max(4, r + 4 + p * 75), q = al * cl((.8 - p) * 5, 0, 1); anneau(D, x, y, R + 1, 4, '#140a10', .6 * q); anneau(D, x, y, R, 2, b, q); }
// un plan de décor qui se répète en largeur : son bas en yb, z l'échelle de ses pixels, pas l'écart entre deux (sa largeur si rien)
export function bande(D, name, a, off, yb, z = 1.5, pas = 0) { const [w0, h] = D.size(name), w = w0 * z, p = pas || w; for (let x = -(((Math.round(off) % p) + p) % p) - (pas ? w : 0); x < D.LW; x += p) D.img(name, x + w / 2, yb - h * z / 2, 0, a, {sx: z}); }
