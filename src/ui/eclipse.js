// la lune du logo et du bouton « Jouer » cache un soleil : une couronne de lumière souffle derrière elle, en longs filaments qui dérivent ; les graves l'allongent
import { LUNE, BRUME } from './scene.js';
export const N = 144; const M = N / 2, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const lin = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), u32 = ([r, g, b]) => (0xff000000 | b << 16 | g << 8 | r) >>> 0;
const pal = {}, palette = col => pal[col] ||= (c => [mix(c, [255, 255, 255], .75), mix(c, [255, 255, 255], .3), c, mix(c, [20, 14, 44], .38), mix(c, [20, 14, 44], .62), mix(c, [20, 14, 44], .8)].map(u32))(lin(col));
// chaque pixel connaît d'avance son angle (0 à 255), sa distance au centre et son grain
const POL = Array.from({length: N * N}, (_, i) => { const x = i % N - M + .5, y = (i / N | 0) - M + .5, r = Math.hypot(x, y); return r < 26 || r > M - 1 ? null : [i, ((Math.atan2(y, x) / Math.PI * 128 | 0) + 256) % 256, r, BAY[(i % N & 3) + ((i / N | 0) & 3) * 4]]; }).filter(Boolean);
const souffle = (a, t) => .5 + .22 * Math.sin(a * 3 + t * .21) + .16 * Math.sin(a * 7 - t * .33 + 1) + .1 * Math.sin(a * 13 + t * .5 + 2) + .07 * Math.sin(a * 23 - t * .8);
export function makeEclipse(g) {
  const im = g.createImageData(N, N), px = new Uint32Array(im.data.buffer), L = new Float32Array(256); let grave = 0;
  // p : le temps (1 puis redescend), F : le spectre du morceau (octets) ou rien, ouvre : le nuage descend quand on survole « Jouer »
  return (p, t, F, col, ouvre = 0) => {
    const b = F ? (F[2] + F[3] + F[4] + F[5]) / 1020 : .12, P = palette(col), f = x => F ? Math.max(0, F[4 + (x * 90 | 0)] / 255 - .15) : .1; grave += (Math.max(0, b - .15) - grave) * .25; px.fill(0);
    for (let i = 0; i < 256; i++) { const a = i / 128 * Math.PI; L[i] = Math.min(42, 9 + souffle(a, t) ** 1.7 * (28 + grave * 26) + f(.1 + .8 * Math.abs(Math.sin(a * 1.5 + .4))) * 7 * souffle(a * 2 + 3, t)); }
    for (const [k, a, r, d] of POL) { const v = 1 - (r - 27) / L[a]; if (v <= 0) continue; const q = v ** 1.25 * 5.6 * (.85 + p * .2) + d - .75; if (q >= 1) px[k] = P[Math.max(0, 5 - (q | 0))]; }
    g.putImageData(im, 0, 0); g.drawImage(LUNE, M - 28, M - 28);
    const by = Math.round(ouvre * 14), dx = Math.round(Math.sin(t * .35) * 4); g.save(); g.beginPath(); g.arc(M, M, 25.5, 0, 7); g.clip(); g.drawImage(BRUME, M - 46 + dx, M + by); g.translate(N, 0); g.scale(-1, 1); g.drawImage(BRUME, M - 52 - dx, M + 4 + by); g.restore();
  };
}
