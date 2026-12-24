// La passerelle du moteur natif : orbe-moteur charge ce fichier (assemblé en un seul script) dans QuickJS.
// Le moteur appelle vInit, vPress, vSouris, vTick, vDraw ; il lit les dessins dans B et les événements dans E.
import { makeGame } from './noyau.js';
const B = new Float32Array(1 << 19), E = new Float64Array(8192); let n = 0, G = null, ART = {};
const sink = {
  rect(x, y, w, h, c, a) { if (n > B.length - 16) return; B[n++] = 1; B[n++] = x; B[n++] = y; B[n++] = w; B[n++] = h; B[n++] = c; B[n++] = a; },
  img(id, f, cx, cy, w, h, rot, a, add, tint) { if (n > B.length - 16) return; B[n++] = 2; B[n++] = id; B[n++] = f; B[n++] = cx; B[n++] = cy; B[n++] = w; B[n++] = h; B[n++] = rot; B[n++] = a; B[n++] = add; B[n++] = tint ?? 0xffffff; },
  fx(kind, a, b, c, d, e) { if (n > B.length - 16) return; B[n++] = 3; B[n++] = kind; B[n++] = a; B[n++] = b; B[n++] = c; B[n++] = d; B[n++] = e; },
};
const flush = () => { let k = 0; for (const e of G.api.take()) { if (k > E.length - 8) break; if (e[0] === 'j') { E[k++] = 1; E[k++] = e[1]; E[k++] = e[2] == null ? NaN : e[2]; E[k++] = e[3]; E[k++] = e[4]; E[k++] = e[5]; } else if (e[0] === 'hs') { E[k++] = 2; E[k++] = e[1]; } } return k; };
Object.assign(globalThis, {B, E,
  vInit(data, art) { G = makeGame(JSON.parse(data)); ART = JSON.parse(art); return G.api.total(); },
  vPress(code, down, now) { G.api.press(code, !!down, now); return flush(); },
  vSouris(x, y, now) { G.api.souris(x, y, now); return flush(); },
  vTick(now, auto, t) { G.api.tick(now, !!auto, t); return flush(); },
  vDraw(now, t, W, H) { n = 0; G.api.draw(sink, ART, W, H, now, t); return n; },
});
