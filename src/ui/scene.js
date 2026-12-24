// Le fond des menus d'Orbe, comme osu! lazer : celui de la map choisie.
// Une map osu! montre son image ; un morceau d'Orbe montre un paysage en pixels de son thème (téléchargé, auteurs : README.md), avec ce qui bouge dedans.
import { lire } from '../jeux/images.js';
import * as IM from '../jeux/img-menu.js';
import * as ACC from '../jeux/img-accueil.js';
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];  // trame de Bayer 4 × 4
export const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const PAL = { gold: ['#1f1833', '#3d3063', '#6b5aa6', '#9f8fdb', '#cfc4f4', '#f4f0ff'], cream: '#efe4cf' };

// l'illustration d'un thème : {img, fx} ; un des fonds de ce thème (img-menu.js), pris selon le morceau, et ce qui bouge par-dessus : fx(g, t, dt)
const vus = {};  // les fonds d'un thème, lus une seule fois
const BOUGE = {Nuit: 'etoiles', Océan: 'bulles', Braise: 'braises', Forêt: 'lucioles', Bonbon: 'petales', Neige: 'neige', Glace: 'neige', Néon: 'etoiles', Dunes: 'sable', Aurore: 'aurore'};
export function illus(T, seed, W = 320, H = 180) {
  const nom = BOUGE[T.name] ? T.name : 'Aurore', L = vus[nom] ??= lire(IM, [nom])[nom], r = rng(seed || 1), c = canvas(W, H), g = c.getContext('2d'), [c0, c1] = T.cols, lite = T.stars[0], k = BOUGE[nom];
  g.imageSmoothingEnabled = false; if ((seed >> 4) & 1 && k !== 'etoiles') { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(L[(seed >>> 0) % L.length], 0, 0, W, H);  // un morceau sur deux en miroir (pas les villes : leurs enseignes)
  // [combien, vitesse en x, vitesse en y, ondulation, couleurs, taille]
  const [n, vx, vy, on, C, z] = {etoiles: [14, 0, 0, 0, ['#ffffff', lite], 1], bulles: [26, 0, -9, 6, ['#7cd0e8', '#c8f4ff'], 2], braises: [44, 3, -14, 8, ['#ffd27a', c1, '#ff6a2a'], 1], lucioles: [24, 2, -1, 14, ['#fff6b0', '#c8ff8a'], 1], petales: [20, 9, 7, 8, ['#ffd0e0', '#ff9ac0'], 2],
    neige: [80, 3, 12, 6, ['#ffffff', '#c8dcf4'], 1], sable: [30, 26, 1, 3, ['#ffd894', '#e89a58'], 1], aurore: [18, 0, 0, 0, ['#ffffff', lite], 1]}[k];
  const P = Array.from({length: n}, () => ({x: r() * W, y: r() * H * (vx || vy ? 1 : .4), p: r() * 6.28, v: .5 + r() * .8, c: C[r() * C.length | 0]}));
  return {img: c, fx(q, t, dt) {
    if (k === 'aurore') for (let x = 0; x < W; x += 2) { const y0 = H * .1 + Math.sin(x * .02 + t * .4) * 12 + Math.sin(x * .05 - t * .7) * 5, len = 30 + Math.sin(x * .03 + t * .5) * 16;
      for (let y = 0; y < len; y += 2) { const u = y / len; if (((x >> 1) + (y >> 1)) % 2 && u > .3) continue; q.fillStyle = u < .7 ? c0 : c1; q.globalAlpha = .55 * (1 - u); q.fillRect(x, Math.round(y0 + y), 2, 2); } q.globalAlpha = 1; }
    for (const p of P) { p.x = (p.x + (vx * p.v + Math.sin(t * p.v + p.p) * on) * dt + W) % W; p.y = (p.y + vy * p.v * dt + H) % H; const b = Math.sin(t * 1.6 * p.v + p.p); if ((k === 'lucioles' || !(vx || vy)) && b < -.2) continue;
      q.fillStyle = p.c; q.fillRect(Math.round(p.x), Math.round(p.y), p.v > .9 ? z : 1, p.v > .9 ? z : 1); } }};
}

// le fond qui bouge : l'illustration (ou l'image de la map) en grand, en fondu quand la map change
export function makeScene(cv, imgBox) {
  const W = 320, H = 180; cv.width = W; cv.height = H; const g = cv.getContext('2d');
  let cur = null, prev = null, fadeAt = 0, last = 0, key = '';
  return {
    // m : {key, theme, seed} pour une illustration, {key, url} pour l'image d'une map osu!
    set(m) { if (!m || m.key === key) return; key = m.key;
      if (m.url) { cv.hidden = true; imgBox.style.backgroundImage = `url("${m.url.replace(/"/g, '%22')}")`; imgBox.hidden = false; cur = prev = null; return; }
      imgBox.hidden = true; cv.hidden = false; prev = cur; cur = illus(m.theme, m.seed, W, H); fadeAt = performance.now(); },
    draw(t) {
      if (!cur) return; const dt = Math.min(.1, last ? t - last : 0); last = t;
      g.drawImage(cur.img, 0, 0); cur.fx(g, t, dt);
      const k = (performance.now() - fadeAt) / 400; if (prev && k < 1) { g.globalAlpha = Math.round((1 - k) * 4) / 4; g.drawImage(prev.img, 0, 0); g.globalAlpha = 1; } else prev = null;  // le fondu en 4 paliers, en pixels
    },
  };
}

// l'accueil et le logo : une mer de nuit (téléchargée, auteurs : README.md), la lune est le logo d'Orbe et le bouton « Jouer »
const AC = lire(ACC);
export const LUNE = AC.lune[0], BRUME = AC.brume[0];
// le décor de l'accueil : les nuages s'écartent autour de la lune (le logo) et glissent doucement, son reflet tremble sur l'eau et brille un peu plus à chaque temps
export function makeHome(cv) {
  const W = 576, H = 324, Y0 = 235; cv.width = W; cv.height = H; const g = cv.getContext('2d'), r = rng(7);
  const stars = Array.from({length: 26}, () => [r() * W | 0, r() * 150 | 0, r() * 6.28]), glints = Array.from({length: 34}, () => [r() * W | 0, Y0 + 3 + (r() ** 1.5 * 80 | 0), r() * 6.28, 3 + r() * 9 | 0]);
  let shoot = null, nextShoot = 6;
  return {
    draw(t, fx, fy, beat = 0) {  // fx : la place du logo (0 à 1) ; beat : 1 sur le temps, puis retombe
      const cx = Math.round(fx * W); g.globalAlpha = 1; g.drawImage(AC.ciel[0], 0, 0); g.drawImage(AC.etoiles[0], 0, 0);
      for (const [x, y, p] of stars) { const k = Math.sin(t * .8 + p); if (k < .2) continue; g.fillStyle = k > .8 ? '#e0d4ff' : '#6a5a98'; g.fillRect(x, y, 1, 1); if (k > .95) { g.fillStyle = '#6a5a98'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
      if (t > nextShoot && !shoot) shoot = {x: 60 + r() * 380, y: 10 + r() * 50, t0: t};
      if (shoot) { const k = (t - shoot.t0) / .7; if (k > 1) { shoot = null; nextShoot = t + 8 + r() * 10; } else for (let i = 0; i < 16; i++) { g.fillStyle = i < 3 ? '#fbf8ff' : i < 8 ? '#9f8fdb' : '#4a3c80'; g.fillRect(Math.round(shoot.x + k * 110 - i * 1.7), Math.round(shoot.y + k * 40 - i * .6), 1, 1); } }
      const nx = Math.round((cx - 318) * .8 + Math.sin(t * .06) * 12); for (const x of [nx - W, nx, nx + W]) if (x < W && x > -W) g.drawImage(AC.nuages[0], x, Math.round(Math.sin(t * .11) * 2));
      g.drawImage(AC.ciel[0], 0, Y0, W, H - Y0, 0, Y0, W, H - Y0);  // la mer, devant le bas des nuages
      for (const [x, y, p, w] of glints) { const k = Math.sin(t * 1.1 + p); if (k > .35) { g.fillStyle = k > .85 ? '#8f7fd0' : '#4a3c80'; g.fillRect((x + Math.round(t * 2)) % W, y, w, 1); } }
      g.globalAlpha = .7 + .3 * beat; for (let y = 246; y < H; y++) g.drawImage(AC.reflet[0], 200, y, 220, 1, cx - 110 + Math.round(Math.sin(t * 1.6 + y * .55) * (1 + (y - 246) * .05)), y, 220, 1);
      g.globalAlpha = 1;
    },
  };
}
