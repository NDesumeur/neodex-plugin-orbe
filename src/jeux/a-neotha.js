// Les images de NeoTha (lisses, façon Rhythia ; le ciel en pixels, téléchargé) : les carrés arrondis lumineux de chaque couleur, le curseur, les lueurs.
import { cv, smooth, glow, hex } from './art-outils.js';
import * as IM from './img-neotha.js';
import { lire, effets } from './images.js';
import { NEOTHA_ALL } from './m-neotha.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// le cadre d'une note : un trait épais de sa couleur, une lueur autour, un reflet clair à l'intérieur
function frame(col) { const c = cv(128, 128), g = c.getContext('2d'); g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = col; g.lineWidth = 11; rr(g, 14, 14, 100, 100, 20); g.stroke(); g.shadowBlur = 0;
  const [R, G, B] = hex(col); g.strokeStyle = `rgba(${Math.min(255, R + 90)},${Math.min(255, G + 90)},${Math.min(255, B + 90)},.85)`; g.lineWidth = 3; rr(g, 16, 16, 96, 96, 18); g.stroke(); return smooth(c); }
function fill(col) { const c = cv(128, 128), g = c.getContext('2d'), [R, G, B] = hex(col), gr = g.createLinearGradient(0, 14, 0, 114); gr.addColorStop(0, `rgba(${R},${G},${B},.30)`); gr.addColorStop(1, `rgba(${R},${G},${B},.10)`); g.fillStyle = gr; rr(g, 18, 18, 92, 92, 16); g.fill(); return smooth(c); }
export default function () {
  const A = lire(IM);  // les douze ciels (téléchargés, auteurs : README.md)
  for (const col of NEOTHA_ALL) { A['note' + col.slice(1)] = [frame(col)]; A['fill' + col.slice(1)] = [fill(col)]; }
  A.miss = [frame('#ff3b4e')];
  A.halo = [(() => { const c = cv(256, 256), g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(70,50,120,.55)'); gr.addColorStop(.5, 'rgba(30,20,60,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return smooth(c); })()];
  A.dust = [glow(8, '#d8d0ff', .3)];
  A.cursor = [(() => { const c = cv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(255,255,255,1)'); gr.addColorStop(.26, 'rgba(255,150,210,.9)'); gr.addColorStop(.5, 'rgba(255,110,190,.25)'); gr.addColorStop(1, 'rgba(255,110,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return smooth(c); })()];
  effets(A, ['p_magic_03']);
  return A;
}
