// Echo : deux grands gongs, à gauche et à droite. Une orbe de lumière fait le ping-pong de l'un à l'autre : elle touche un gong au temps
// de chaque note, et on frappe ce gong (sa touche) à ce moment. Deux notes très serrées : un petit rebond sur le même gong.
// Une longue note : l'orbe reste collée au gong qui résonne, on tient la touche jusqu'au bout. Un cercle se resserre sur le gong visé.
// En pixel art (LH 270).
import { cl, hash, tap, tickBase, fxAdd, fxDraw, eff, cur, cible } from './noyau.js';

const GX = 128, GY = 112, GR = 44, BR = ['#ffd27a', '#8cf0c0'];  // l'écart des gongs au milieu, la hauteur de leur centre, leur rayon, la lumière de chacun
export default {
  px: true, LH: 270,
  keys: {ArrowLeft: 0, KeyD: 0, KeyF: 0, ArrowRight: 1, KeyJ: 1, KeyK: 1},
  init(G) { G.ring = [[], []]; G.hurt = -9; G.hit = [-9, -9]; },
  act(G, a, down, code, now) { tap(G, a, down, code, now, G.mod('UG') ? () => true : undefined); },
  onJudge(G, k, n, tail) {
    const s = n.lane, x = s ? GX - GR + 2 : -GX + GR - 2;
    if (k < 2) { G.hit[s] = G.t; if (!tail) { G.ring[s].push(G.t); eff(G, 'coin_collect', s ? GX : -GX, 0, {z: k ? 1.5 : 2, life: .35, al: .8}); } eff(G, 'hit_sparks', x, 0, {z: k ? 1.5 : 2, life: .4});
      for (let q = 0; q < 12; q++) { const a = (s ? Math.PI : 0) + (hash(q + n.t) - .5) * 2.4, v = 50 + hash(q * 5 + n.t) * 120; fxAdd(G, {x, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, life: .45, c: s ? ['#f0fff0', '#8cf0c0', '#4ab088'][q % 3] : ['#fff4c8', '#ffd27a', '#ffb25a'][q % 3], s: 2}); } }
    else { G.hurt = G.t; eff(G, 'hit_blunt', x, 0, {life: .35}); }
  },
  tick(G, now, auto) { tickBase(G, now, auto); },
  draw(G, D, now, t) {
    const LW = D.LW, cx = Math.round(LW / 2), L = G.notes, k = cur(G, now), xs = (s) => cx + (s ? 1 : -1) * (GX - GR - 5);  // l'avant de l'orbe touche le bord du gong à l'instant pile
    // l'orbe à l'instant tt : collée à un gong pendant une note tenue, sinon en vol (un arc) entre la note d'avant et la suivante
    const at = (tt) => { const j = cur(G, tt); const pr = L[j - 1], nx = L[j];
      if (pr && pr.end > pr.t && tt < pr.end) return [xs(pr.lane) + Math.round(Math.sin(tt * 60) * 1), GY];
      if (!nx) return pr ? [xs(pr.lane), GY] : [cx, GY];
      const ta = Math.max(pr ? Math.max(pr.t, pr.end) : -9, nx.t - 1.2),  // une longue pause : l'orbe attend contre son gong, puis part
         x0 = pr ? xs(pr.lane) : cx, y0 = pr ? GY : GY - 60, x1 = xs(nx.lane), q = cl((tt - ta) / Math.max(.01, nx.t - ta), 0, 1);
      if (pr && pr.lane === nx.lane) { const d = nx.lane ? -1 : 1; return [x1 + d * Math.sin(q * Math.PI) * 26, GY - Math.sin(q * Math.PI) * 14]; }  // un petit rebond sur le même gong
      return [x0 + (x1 - x0) * q, y0 + (GY - y0) * q - Math.sin(q * Math.PI) * cl((nx.t - ta) * 50, 10, 42)]; };
    // la cour du temple, les lanternes, les deux portiques et leurs gongs
    D.img('bg', cx, 135, 0, 1, {sx: Math.max(1, LW / 640)}); D.rect(0, 0, LW, 270, '#140820', .24);
    const beat = (1 - ((now / G.beat) % 1 + 1) % 1) ** 3;
    for (const s of [0, 1]) { const gx = cx + (s ? GX : -GX), nx = L[k], wait = nx && nx.lane === s && (nx.t - now) < G.A, hq = (G.t - G.hit[s]) / .45, hold = L[k - 1] && L[k - 1].lane === s && L[k - 1].end > now && L[k - 1].held;
      if (LW > 400) { const bx = gx + (s ? 92 : -92); D.img('socle', bx, 180); D.img('flame_torch', bx, 160, Math.floor(t * 10 + s * 3) % 8, 1, {sx: 1.5}); D.img('embers_rising', bx, 138, Math.floor(t * 9 + s * 5) % 12); }
      D.img('frame', gx, GY + 5);
      // le gong pend à deux cordes ; frappé, il se balance ; tenu, il tremble dans un sceau de lumière
      const sw = hq < 1 ? Math.round(Math.sin(hq * 20) * 3 * (1 - hq)) * (s ? 1 : -1) : hold ? Math.round(Math.sin(t * 50)) : 0;
      for (const x of [-20, 20]) D.line(gx + x, GY - 50, gx + x + sw, GY - 38, '#e8c890', 1, 2);
      D.img('gong', gx + sw, GY, s * 2 + (hq < .35 || hold ? 1 : 0)); if (hold) D.img('magic_sigil_loop', gx, GY, Math.floor(t * 12) % 12, .55, {sx: 2, add: true});
      if (wait) { D.ring(gx + sw, GY, GR + 1, BR[s], .7 + beat * .3, 2); const q = 1 - (nx.t - now) / G.A; if (q > .3 && q < 1) D.img('item_shine', gx + sw, GY, Math.floor((q - .3) / .7 * 10), .5, {sx: 2.5, add: true}); } }
    // le cercle qui se resserre sur le gong visé (le temps qui reste), et sur le suivant s'il change de côté
    for (let j = k; j < Math.min(L.length, k + 2); j++) { const n = L[j], p = (n.t - now) / G.A; if (p > 1.1) break; const a = G.set.hd && p < .25 ? 0 : 1, c = n.hold ? '#ffffff' : BR[n.lane];
      if (j === k) cible(D, cx + (n.lane ? GX : -GX), GY, n.t - now, G.win[0], c, a, GR + 2); else D.ring(cx + (n.lane ? GX : -GX), GY, Math.round(GR + 6 + cl(p, 0, 1) * 60), c, a * .35, 1); if (j === k && n.hold) D.ring(cx + (n.lane ? GX : -GX), GY, GR + 5, '#ffffff', .6, 1); }
    // les échos : des anneaux qui partent du gong frappé
    for (const s of [0, 1]) { G.ring[s] = G.ring[s].filter(t0 => G.t - t0 < .7); for (const t0 of G.ring[s]) { const q = (G.t - t0) / .7; for (const dr of [0, 12]) D.ring(cx + (s ? GX : -GX), GY, Math.round(GR + 4 + dr + q * 60), BR[s], (1 - q) * .6, 1); } }
    // le trajet en pointillés jusqu'au prochain gong
    if (G.set.path !== false && G.set.path !== 0 && L[k] && !G.mod('OA')) { const t1 = L[k].t; for (let q = 1; q < 10; q++) { const [x, y] = at(now + (t1 - now) * q / 10); D.img('dot', Math.round(x), Math.round(y), 0, .5); } }
    // l'orbe et sa traînée
    const L0 = L[k - 1], L1 = L[k], fl = L0 && L1 ? cl((now - Math.max(L0.t, L0.end)) / Math.max(.01, L1.t - Math.max(L0.t, L0.end)), 0, 1) : 0, oa = G.mod('OA') && L0 && L1 ? cl(Math.abs(fl - .55) / .12 - 2, 0, 1) : 1;  // Orbe voilée : visible au départ et tout à la fin
    if (oa > 0) for (let q = 4; q >= 1; q--) { const [x, y] = at(now - q * .02); D.img('trail', Math.round(x), Math.round(y), q - 1, .8 * oa); }
    const [bx, by] = at(now); D.img('ball', Math.round(bx), Math.round(by), Math.floor(t * 12) % 4, oa);
    fxDraw(G, D, cx, GY);
    // la lumière : les lanternes, l'orbe, les gongs frappés
    D.post(.5, .6, .45, .001, .022); D.grade('#ffb27a', .06, 1.05, 1.05);
    for (const s of [0, 1]) { const f = Math.sin(t * 9 + s * 2) + Math.sin(t * 23 + s) * .5; if (LW > 400) D.light(cx + (s ? GX + 92 : -GX - 92), 158, 46 + f * 3, '#ff9a4a', .4 + f * .03); const nx = L[k]; if (nx && nx.lane === s && nx.t - now < G.A) D.light(cx + (s ? GX : -GX), GY, 58, BR[s], .28 * (1 - cl((nx.t - now) / G.A, 0, 1))); }
    D.light(bx, by, 20, '#ffd27a', .5 * oa);
    for (const s of [0, 1]) { const q = (G.t - G.hit[s]) / .35; if (q < 1) { D.light(cx + (s ? GX : -GX), GY, 66, BR[s], .6 * (1 - q)); D.shock(cx + (s ? GX : -GX), GY, 20 + q * 90, 5 * (1 - q)); } }
    if (G.t - G.hurt < .3) { const q = (G.t - G.hurt) / .3; D.shake(3 * (1 - q)); D.flash('#ff2a4a', .12 * (1 - q)); }
  },
};
