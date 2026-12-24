// Les shaders des menus d'Orbe (WebGL2), dessinés sur une grille de pixels de 3 px, la même que les cadres :
//  - makeFond : derrière tout, la map choisie, floue puis retramée aux couleurs d'Orbe, sa lumière qui suit la musique, une vague de pixels quand elle change ;
//  - makeLueur : par-dessus la liste, la lueur de la carte choisie, son spectre, le survol, les éclats du choix, l'anneau des résultats.
// Rien n'est dessiné quand personne ne l'appelle (app.js : ni en partie, ni caché). Sans WebGL2 : null, et l'ancien fond reste (scene.js).
import { illus } from './scene.js';
const PX = 3, W = 320, H = 180;

const VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const LIB = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform float T, P, B;
float bay(ivec2 q) { int v = 0; for (int i = 0; i < 3; i++) { v |= (((q.x ^ q.y) >> i) & 1) << (5 - 2 * i); v |= ((q.y >> i) & 1) << (4 - 2 * i); } return (float(v) + .5) / 64.; }
float h1(vec2 q) { q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
`;
const FOND = LIB + `
uniform sampler2D A, Q; uniform vec2 aA, aQ, M, O; uniform float K, Z, L, D; uniform vec3 C, C0, TI;
vec3 img(sampler2D s, vec2 asp, vec2 uv) {
  float r = R.x / R.y; vec2 k = r > asp.x ? vec2(1., asp.x / r) : vec2(r / asp.x, 1.);
  uv = (uv - .5) * k / Z + .5 + M; vec2 e = vec2(.5 / asp.x, .5) * exp2(L) / asp.y; vec3 c = vec3(0.);
  for (int i = 0; i < 8; i++) { float a = float(i) * .785398 + .4; c += textureLod(s, uv + vec2(cos(a), sin(a)) * e * (i % 2 == 0 ? 1. : .55), L).rgb; }
  return c / 8.;
}
// les couleurs de la map ramenées vers l'encre, la prune et la nacre d'Orbe : le fond reste sobre, quelle que soit l'image
vec3 grade(vec3 c, vec3 ac) {
  float l = dot(c, vec3(.3, .55, .15)); l = l / (1. + l * .55);
  vec3 g = mix(vec3(.030, .026, .046), vec3(.150, .115, .215), smoothstep(0., .34, l)); g = mix(g, mix(vec3(.42, .35, .56), ac, .35), smoothstep(.28, .85, l));
  return mix(g, c * .62, .42);
}
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); vec2 uv = gl_FragCoord.xy / R, a = vec2(R.x / R.y, 1.); float b = bay(q);
  float d = length((uv - O) * a) * .62 + (b - .5) * .3 + h1(floor(gl_FragCoord.xy / 7.)) * .1, w = K * 1.75 - .2; bool nw = d < w;
  vec3 ac = nw ? C : C0, c = nw ? grade(img(A, aA, uv), C) : grade(img(Q, aQ, uv), C0);
  // deux rais de lumière qui tombent d'en haut à droite, de la couleur de la map ; les basses les ouvrent
  float s = uv.x * a.x * .8 + uv.y * .5, f = smoothstep(-.1, 1.15, uv.y) * smoothstep(.1, 1.2, uv.x + .25);
  float ry = pow(.5 + .5 * sin(s * 5.2 + T * .11), 5.) + .7 * pow(.5 + .5 * sin(s * 9.1 - T * .17 + 1.7), 7.);
  c += ac * ry * f * (.075 + .22 * B + .05 * P);
  c += ac * .06 * (1. - uv.y) * (.5 + B);  // le sol renvoie un peu de lumière
  // la poussière dans la lumière : deux plans, un seul pixel chacune
  for (int i = 0; i < 2; i++) { float n = i == 0 ? 26. : 44.; vec2 g = gl_FragCoord.xy + vec2(T * (i == 0 ? 2.2 : 1.1), -T * (i == 0 ? 3.1 : 1.6)) + M * R * (i == 0 ? 3. : 1.6); vec2 id = floor(g / n); float r1 = h1(id + float(i) * 17.), r2 = h1(id + 3.7);
    vec2 at = floor(vec2(r1, r2) * (n - 2.)); if (r1 > .45 && floor(mod(g, n)) == at) c += mix(vec3(.8, .75, .85), ac, .5) * (.16 + .5 * max(0., sin(T * (.6 + r2) + r1 * 40.))) * (.45 + f); }
  float ed = w - d; if (K < 1. && ed > 0. && ed < .075) c += C * (.75 - ed * 9.);  // le bord de la vague
  vec2 v = uv - .5; c *= 1. - dot(v, v) * .85; c = mix(c, c * TI * 1.6, .35); c *= D;
  o = vec4(floor(max(c, 0.) * 30. + b) / 30., 1.);
}`;
const LUEUR = LIB + `
uniform vec4 S[4]; uniform vec4 SC[4]; uniform vec2 SK[4]; uniform float F[24]; uniform vec4 X; uniform vec3 XC; uniform float Y0; uniform vec2 HP;
void add(inout vec4 a, vec3 c, float k) { k = clamp(k, 0., 1.); a = vec4(a.rgb * (1. - k) + c * k, a.a * (1. - k) + k); }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) * ${PX}.; float b = bay(q); vec4 a = vec4(0.);
  for (int i = 0; i < 4; i++) {
    float kd = SK[i].x; if (kd < .5 || (kd < 2.5 && p.y < Y0)) continue; vec4 r = S[i]; vec3 col = SC[i].rgb; float st = SC[i].a; vec2 h = r.zw * .5, l = p - r.xy - h;
    if (kd > 3.5) {  // l'anneau des résultats : un halo qui bat avec la musique
      float d = length(l) - h.x, e = exp(-abs(d) / 16.) * (d > 0. ? 1. : .6);
      add(a, col, floor(e * st * (.5 + .35 * P) * 5. + b) / 5. * .8); continue;
    }
    vec2 e = abs(l) - h; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    if (d > 60.) continue;
    if (d > 0.) { float g = exp(-d / (kd > 1.5 ? 7. : 13.)) * st * (.42 + .3 * P); add(a, col, floor(g * 6. + b) / 6. * .75); }
    if (d < 0.) {
      float sw = kd > 1.5 && kd < 2.5 ? SK[i].y * 1.9 : mod(T * .32 + float(i) * .37, 2.6), x = (l.x + h.x) / r.z + (l.y / r.w) * .10 , g = 1. - smoothstep(0., .07, abs(x - sw + .2));  // un reflet qui traverse
      add(a, vec3(.95, .92, 1.), floor(g * st * 4. + b) / 4. * .13);
      if (kd < 1.5 && SK[i].y > .5) {  // le spectre de la musique, en bas à droite de la carte
        float n = 24., x0 = r.z - 24. * 9. - 12., cx = l.x + h.x - x0, id = floor(cx / 9.); if (id >= 0. && id < n && mod(cx, 9.) < 6.) { float v = F[int(id)] * r.w * .62, y = h.y - l.y; if (y < floor(v / 3.) * 3. + 3.) add(a, mix(col, vec3(.85, .8, 1.), y / r.w), .22 + .5 * smoothstep(0., v + 3., y)); }
      }
    }
  }
  if (X.w < 1. && p.y > Y0) for (int i = 0; i < 28; i++) {  // les éclats au moment du choix
    float r1 = h1(vec2(float(i), X.z)), r2 = h1(vec2(X.z, float(i) + .5)), an = r1 * 6.28318, k = 1. - exp(-X.w * 4.5); vec2 c = X.xy + vec2(cos(an) * HP.x, sin(an) * HP.y) + vec2(cos(an), sin(an)) * (18. + r2 * 85.) * k + vec2(0., 40. * X.w * X.w); c = floor(c / ${PX}.) * ${PX}.;
    vec2 e = abs(p - c - 1.5); if (max(e.x, e.y) < (r2 > .6 ? 4.6 : 1.6)) add(a, i % 3 == 0 ? vec3(1.) : i % 3 == 1 ? XC : vec3(.72, .61, .94), step(b, 1.15 - X.w * 1.15)); }
  o = a;
}`;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
// un canevas, un shader, ses réglages par leur nom
function gpu(cv, frag, alpha) {
  const g = cv.getContext('webgl2', {alpha, antialias: false, depth: false, premultipliedAlpha: true}); if (!g) return null;
  let P, U;
  const init = () => {
    P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, frag]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) console.error('shader des menus :', g.getShaderInfoLog(x)); g.attachShader(P, x); }
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return false; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    U = new Map(); return true;
  };
  if (!init()) return null;
  const G = {g, lost: false, back: null, u(n, ...v) { let l = U.get(n); if (l === undefined) U.set(n, l = g.getUniformLocation(P, n)); if (v[0]?.length) g['uniform' + v[1] + 'fv'](l, v[0]); else g['uniform' + v.length + 'f'](l, ...v); },
    i(n, v) { g.uniform1i(g.getUniformLocation(P, n), v); },
    size(w, h) { const a = Math.max(1, Math.ceil(w / PX)), b = Math.max(1, Math.ceil(h / PX)); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; g.viewport(0, 0, a, b); cv.style.width = a * PX + 'px'; cv.style.height = b * PX + 'px'; } G.u('R', a, b); },
    go() { g.drawArrays(g.TRIANGLES, 0, 3); }};
  // la carte graphique redémarrée (veille, pilote) : tout est refait
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; }); cv.addEventListener('webglcontextrestored', () => { if (init()) { G.lost = false; g.viewport(0, 0, cv.width, cv.height); G.back?.(); } });
  return G;
}
// la couleur d'une image : la moyenne de ses pixels, les plus vifs comptant plus ; jamais trop sombre ni criarde
export function accent(d) {
  let r = 0, v = 0, b = 0, n = 1e-6; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]), k = ((m - Math.min(d[i], d[i + 1], d[i + 2])) / 255) ** 2 * m + .02; r += d[i] * k; v += d[i + 1] * k; b += d[i + 2] * k; n += k; }
  const m = Math.max(r, v, b) / n || 1, L = [r, v, b].map(x => x / n / m), g = (L[0] + L[1] + L[2]) / 3; return L.map(x => (g + (x - g) * .85) * .9);
}
console.assert(accent([200, 10, 10, 255, 20, 20, 20, 255]).every((v, i, a) => v > 0 && v <= 1 && (!i || a[0] > v)), 'accent');

export function makeFond(cv) {
  const G = gpu(cv, FOND, false); if (!G) return null; const g = G.g;
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const q = c2.getContext('2d', {willReadFrequently: false}), sm = document.createElement('canvas'); sm.width = 16; sm.height = 9; const sq = sm.getContext('2d', {willReadFrequently: true});
  let cur = null, prev = null, key = '', at = -9e9, last = 0, o = [.7, .5], m = [0, 0], tok = 0, bass = 0; const V = {z: 1.06, l: 2.2, d: .8, r: 1, g: 1, b: 1};
  const tex = src => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT], [g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); fill(t, src); return t; };
  const fill = (t, src) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); };
  const put = n => { sq.drawImage(n.img, 0, 0, 16, 9); n.ac = accent(sq.getImageData(0, 0, 16, 9).data); n.t = tex(n.img); if (prev) g.deleteTexture(prev.t); prev = cur; cur = n; at = prev ? performance.now() : -9e9; };
  G.back = () => { for (const n of [cur, prev]) if (n) n.t = tex(n.img); };
  return {
    // m : {key, theme, seed} pour une illustration, {key, url} pour l'image d'une map osu! ; from : d'où part la vague (0 à 1, y vers le haut)
    set(s, from) { if (!s || s.key === key) return; key = s.key; const t = ++tok; if (from) o = from;
      if (!s.url) return void put(illus(s.theme, s.seed, W, H));
      const im = new Image(); im.onload = () => { if (t !== tok) return; const k = Math.min(1, 640 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k | 0); c.height = Math.max(1, im.naturalHeight * k | 0); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); put({img: c}); }; im.onerror = () => { if (t === tok) key = ''; }; im.src = s.url; },
    accent: () => cur?.ac || [.72, .61, .94],
    aim(x, y) { m = [x, y]; },
    // v : ce que l'écran demande (z : le zoom, l : le flou, d : la lumière, r g b : la teinte) ; tout glisse vers sa valeur
    draw(t, w, h, v, beat, fft) {
      if (!cur || G.lost) return; const dt = Math.min(.1, last ? t - last : 0), stop = calm.matches; last = t;
      const e = 1 - Math.exp(-dt * 5); for (const k in V) V[k] += ((v[k] ?? 1) - V[k]) * e; this.mx = (this.mx || 0) + (m[0] - (this.mx || 0)) * e * .6; this.my = (this.my || 0) + (m[1] - (this.my || 0)) * e * .6;
      let b = 0; if (fft && !stop) for (let i = 1; i < 6; i++) b += fft[i] / 1275; b = b ** 2; bass += (b - bass) * (b > bass ? .5 : 1 - Math.exp(-dt * 6));
      const vv = cur; if (vv.fx && !stop && t - (vv.up || 0) > .033) { q.drawImage(vv.img, 0, 0); vv.fx(q, t, Math.min(.1, t - (vv.up || t))); fill(vv.t, c2); vv.up = t; }  // ce qui bouge dans le décor : 30 fois par seconde suffit à des pixels
      const k = Math.min(1, (performance.now() - at) / 700), p = prev || cur;
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, p.t); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, vv.t); G.i('A', 0); G.i('Q', 1);
      G.size(w, h); G.u('aA', vv.img.width / vv.img.height, vv.img.height); G.u('aQ', p.img.width / p.img.height, p.img.height); G.u('T', stop ? 0 : t % 3600); G.u('P', stop ? 0 : beat); G.u('B', bass); G.u('K', stop ? 1 : k ** 1.4);
      G.u('Z', V.z); G.u('L', V.l + Math.log2(vv.img.height / 180)); G.u('D', V.d); G.u('TI', V.r, V.g, V.b); G.u('O', ...o); G.u('M', this.mx + (stop ? 0 : Math.sin(t * .05) * .008), this.my); G.u('C', vv.ac, 3); G.u('C0', p.ac, 3); G.go();
    },
  };
}

export function makeLueur(cv) {
  const G = gpu(cv, LUEUR, true); if (!G) return null; const g = G.g, S = new Float32Array(16), SC = new Float32Array(16), SK = new Float32Array(8), F = new Float32Array(24); let bx = [0, 0, 0, 0], bt = -9e9, bc = [1, 1, 1], bh = [40, 30], empty = false;
  return {
    burst(x, y, hw, hh, col) { bx = [x, y, Math.random() * 90 + 1]; bh = [hw, hh]; bc = col; bt = performance.now(); },
    // L : jusqu'à 4 formes {x, y, w, h, kind, col, k, v} ; kind 1 : choisie (v : son spectre), 2 : survolée (v : l'avancée du reflet), 3 : fiche, 4 : anneau
    draw(t, w, h, L, y0, beat, fft) {
      if (G.lost) return; const age = (performance.now() - bt) / 800, stop = calm.matches, on = L.find(s => s.at); if (on) { bx[0] = on.x + on.w / 2; bx[1] = on.y + on.h / 2; }  /* les éclats suivent la carte qui glisse */ if (!L.length && age >= 1) { if (!empty) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); empty = true; } return; } empty = false;
      SK.fill(0); L.slice(0, 4).forEach((s, i) => { S.set([s.x, s.y, s.w, s.h], i * 4); SC.set([...s.col, s.k ?? 1], i * 4); SK.set([s.kind, s.v ?? 0], i * 2); });
      for (let i = 0; i < 24; i++) { const v = fft && !stop ? (fft[2 + (i * 1.7 | 0)] / 255) ** 1.7 : 0; F[i] = Math.max(v, F[i] * .88); }
      G.size(w, h); G.u('T', stop ? 0 : t % 3600); G.u('P', stop ? 0 : beat); G.u('S', S, 4); G.u('SC', SC, 4); G.u('SK', SK, 2); G.u('F', F, 1); G.u('Y0', y0); G.u('X', bx[0], bx[1], bx[2], stop ? 1 : age); G.u('HP', ...bh); G.u('XC', bc, 3);
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); G.go();
    },
  };
}
