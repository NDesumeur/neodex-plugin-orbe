// Les petits réseaux des niveaux, appris sur de vraies maps classées (ressources-orbe/niveaux) : seulement leurs poids sont ici (poids.js), aucune map.
// Chaque réseau : des couches pleines avec ReLU ; les poids tiennent sur un octet, une échelle par neurone.
import { POIDS } from './poids.js';
const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const lus = new Map();
export function reseau(nom) {
  if (lus.has(nom)) return lus.get(nom); if (!POIDS[nom]) return null;
  const C = POIDS[nom].map(([a, b, w, e, c]) => {  // rangés par entrée : une entrée nulle ne coûte rien
    const q = new Int8Array(b64(w).buffer), s = new Float32Array(b64(e).buffer), W = new Float32Array(a * b); for (let i = 0; i < b; i++) for (let j = 0; j < a; j++) W[j * b + i] = q[i * a + j] * s[i];
    return {a, b, W, c: new Float32Array(b64(c).buffer), o: new Float32Array(b)};
  });
  // fixe : ce que les m premières entrées donnent à la première couche, déjà calculé (elles ne changent pas d'un passage à l'autre)
  // les entrées non nulles sont ajoutées quatre par quatre : deux à trois fois moins d'allers-retours en mémoire
  const nz = new Int32Array(Math.max(...C.map(c => c.a)));
  const ajoute = (x, m, {a, b, W, o}) => { let n = 0, q = 0; for (let j = m; j < a; j++) if (x[j]) nz[n++] = j;
    for (; q + 3 < n; q += 4) { const A = nz[q], B = nz[q + 1], D = nz[q + 2], E = nz[q + 3], va = x[A], vb = x[B], vd = x[D], ve = x[E]; for (let i = 0, ka = A * b, kb = B * b, kd = D * b, ke = E * b; i < b; i++) o[i] += va * W[ka + i] + vb * W[kb + i] + vd * W[kd + i] + ve * W[ke + i]; }
    for (; q < n; q++) { const A = nz[q], v = x[A]; for (let i = 0, k = A * b; i < b; i++, k++) o[i] += v * W[k]; } };
  const f = (X, m = 0, fixe = null) => { let x = X; for (let l = 0; l < C.length; l++) { const {b, c, o} = C[l]; o.set(!l && fixe ? fixe : c); ajoute(x, l || !fixe ? 0 : m, C[l]); if (l < C.length - 1) for (let i = 0; i < b; i++) if (o[i] < 0) o[i] = 0; x = o; } return x; };
  f.fixe = (X, m) => { const {b, W, c} = C[0], o = Float32Array.from(c); for (let j = 0; j < m; j++) { const v = X[j]; if (v) for (let i = 0, k = j * b; i < b; i++, k++) o[i] += v * W[k]; } return o; };
  f.n = C[0].a; f.k = C.at(-1).b; lus.set(nom, f); return f;
}
// un tirage selon les scores : T, la température ; min : les choix trop improbables sont écartés ; ok(i) : ceux permis
export function tire(o, u, T = 1, min = .03, ok = null, K = o.length) {
  let m = -1e9; for (let i = 0; i < K; i++) if ((!ok || ok(i)) && o[i] > m) m = o[i]; if (m < -1e8) return -1;
  let s = 0; const p = []; for (let i = 0; i < K; i++) { const v = !ok || ok(i) ? Math.exp((o[i] - m) / T) : 0; p.push(v < min ? 0 : v); s += p[i]; }
  u *= s; for (let i = 0; i < K; i++) if (p[i] && (u -= p[i]) <= 0) return i; return p.indexOf(Math.max(...p));
}
