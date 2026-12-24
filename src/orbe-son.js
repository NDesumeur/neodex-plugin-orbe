// Le son de l'ancien moteur de rythme : la batterie, les bus audio, les bruitages. Sorti de legacy.js.
import { seeded } from './engine/songs.js';

export function makeSon(depuis) {
  const {etat, $} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : RHG, obOskSfx, obMasV

etat.rhMas = null; etat.rhHs = null; etat.rhAn = null; etat.rhFft = null; etat.obBgUrls = new Map(); etat.rh = null; etat.rhCtx = null; etat.rhNoise = null; etat.rhOut = null; etat.rhTab = 'songs';
// les sons de frappe : un clic à chaque note touchée (le son choisi dans les réglages) et un son « combo cassé » quand on perd un combo de 10 ou plus.
// Calculés une fois à l'ouverture du son (rien à préparer au moment de frapper) : une attaque, un corps, une petite réverbération en stéréo, tous à la même force entendue
etat.rhKit = null;
function rhKitMake() {
  const sr = etat.rhCtx.sampleRate, P = 2 * Math.PI, E = Math.exp, S = Math.sin, rn = seeded(7), nz = () => rn() * 2 - 1;
  const bq = (type, f, q = .707) => {  // un filtre (passe-bas, passe-haut ou passe-bande), formules classiques des égaliseurs
    const w = P * Math.min(f, sr * .45) / sr, cw = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
    const [b0, b1, b2] = type === 'lp' ? [(1 - cw) / 2, 1 - cw, (1 - cw) / 2] : type === 'hp' ? [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2] : [al, 0, -al];
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  };
  const env = (t, a, d) => t < a ? t / a : E(-(t - a) / d);  // monte en a secondes, retombe en d
  const glide = (t, f0, f1, k) => P * (f1 * t + (f0 - f1) * (1 - E(-k * t)) / k);  // la phase d'une note qui glisse de f0 vers f1
  const tick = (f, q, d) => { const b = bq('bp', f, q); return t => b(nz()) * E(-t / d); };  // l'attaque : un souffle très court
  // une petite pièce (réverbération courte, un peu différente à gauche et à droite) : le son respire au lieu de claquer à sec
  const room = (x, wet) => {
    const out = [0, 1].map(ch => {
      const y = new Float32Array(x.length), combs = [29.7, 37.1, 41.1, 43.7].map(ms => ({b: new Float32Array(Math.round((ms + ch * 1.7) * sr / 1000)), i: 0, lp: 0}));
      const aps = [5.1, 1.7].map(ms => ({b: new Float32Array(Math.round((ms + ch * .4) * sr / 1000)), i: 0}));
      for (let n = 0; n < x.length; n++) {
        let s = 0; for (const c of combs) { const o = c.b[c.i]; c.lp += (o - c.lp) * .55; c.b[c.i] = x[n] + c.lp * .74; c.i = (c.i + 1) % c.b.length; s += o; }
        s /= 4; for (const a of aps) { const o = a.b[a.i], v = s + o * .6; a.b[a.i] = v; a.i = (a.i + 1) % a.b.length; s = o - v * .6; }
        y[n] = x[n] + s * wet;
      }
      return y;
    });
    return out;
  };
  const mk = (dur, wet, drive, f) => {
    const n = Math.ceil((dur + .3) * sr), x = new Float32Array(n), m = Math.ceil(dur * sr);
    for (let i = 0; i < m; i++) { const t = i / sr; x[i] = Math.tanh(f(t) * drive) / Math.tanh(drive) * Math.min(1, (m - i) / (sr * .004)); }  // un peu de saturation : plus chaud et plus rond
    const [L, R] = room(x, wet), b = etat.rhCtx.createBuffer(2, n, sr);
    let pk = 0, e = 0; const body = Math.min(n, Math.round(sr * .03)); for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); if (i < body) e += L[i] * L[i]; }
    const k = Math.min(.95 / (pk || 1), .24 / (Math.sqrt(e / body) || 1)), fade = Math.round(sr * .05);  // même force entendue pour tous
    for (let i = 0; i < n; i++) { const g = k * Math.min(1, (n - i) / fade); L[i] *= g; R[i] *= g; }
    b.getChannelData(0).set(L); b.getChannelData(1).set(R); return b;
  };
  const doux = tick(5200, .8, .0015), clap = bq('bp', 1250, 1.3), clapS = bq('hp', 6000), bois = tick(3200, 1, .0012), kick = tick(2600, .7, .0025);
  const hat = [bq('hp', 7200), bq('hp', 7200), bq('bp', 10000, .9)], sn = bq('bp', 3300, .8), sn2 = bq('hp', 7000), tok = tick(4200, 1.4, .0016);
  const pluck = [523.25, 783.99].map(f => { const b = new Float32Array(Math.round(sr / f)), lp = bq('lp', 3500); for (let i = 0; i < b.length; i++) b[i] = lp(nz()); return {b, i: 0}; });
  const brk = bq('lp', 1800), brkN = bq('bp', 1500, .9);
  const kit = [
    mk(.09, .14, 1.4, t => S(glide(t, 1150, 640, 70)) * env(t, .0008, .045) + .22 * S(2 * glide(t, 1150, 640, 70)) * env(t, .0005, .018) + .5 * doux(t)),  // doux
    mk(.16, .24, 1.2, t => { const s = nz(), b = clap(s); return b * ([0, .009, .018].reduce((v, a) => v + (t >= a && t < a + .02 ? E(-(t - a) / .0035) : 0), 0) + (t > .022 ? .9 * E(-(t - .022) / .065) : 0)) + .15 * clapS(s) * E(-t / .03); }),  // clap
    mk(.12, .16, 1.3, t => S(P * 1150 * t) * E(-t / .035) + .55 * S(P * 2630 * t) * E(-t / .017) + .25 * S(P * 4180 * t) * E(-t / .008) + .5 * bois(t)),  // bois
    mk(.22, .07, 2.2, t => S(glide(t, 190, 52, 32)) * env(t, .001, .12) + .45 * kick(t)),  // grosse caisse
    mk(.45, .32, 1.1, t => S(P * 1760 * t + 3.2 * E(-t / .05) * S(P * 1760 * 3.01 * t)) * env(t, .001, .28) + .35 * S(P * 2637 * t) * E(-t / .18) + .2 * S(P * 3520 * t) * E(-t / .08)),  // cristal
    mk(.08, .12, 1.3, t => S(P * (950 * t - 690 * (1 - E(-90 * t)) / 90)) * env(t, .0012, .028)),  // pop
    mk(.09, .14, 1.5, t => { let v = 0; for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) v += Math.sign(S(P * f * 1.7 * t)); return hat[2](hat[1](hat[0](v / 6))) * env(t, .0005, .038); }),  // charleston
    mk(.2, .22, 1.6, t => .8 * S(glide(t, 270, 185, 30)) * env(t, .001, .055) + sn(nz()) * env(t, .001, .1) + .4 * sn2(nz()) * E(-t / .05)),  // caisse claire
    mk(.5, .26, 1.2, t => { let v = 0; for (const [j, p] of pluck.entries()) { const o = p.b[p.i], nx = p.b[(p.i + 1) % p.b.length]; p.b[p.i] = (o + nx) * .5 * .997; p.i = (p.i + 1) % p.b.length; v += o * (j ? .45 : 1); } return v * env(t, .001, .22); }),  // pluck
    mk(.1, .15, 2, t => S(P * 1720 * t) * E(-t / .011) + .7 * S(P * 510 * t) * E(-t / .028) + .6 * tok(t)),  // tok
    mk(.7, .35, 1.3, t => (brk(.5 * S(glide(t, 520, 120, 4)) + .35 * S(glide(t, 523, 121, 4) * 1.5)) * 1.4 + .5 * brkN(nz()) * E(-t / .12)) * env(t, .006, .24)),  // combo cassé : un « whoomp » grave qui descend
  ];
  // les sons de frappe façon osu! (Normal, Soft, Drum, 8-bit) : le coup, le sifflet, la cymbale, le clap ; puis le tic des glissières, le bonus et la fin d'une toupie
  const hn = tick(3800, .9, .0018), hsl = bq('lp', 2600), cy = bq('hp', 5200), cyS = bq('hp', 3800), cyL = bq('lp', 9000);
  const clapF = (t, k = 1) => { const s = nz(), b = clap(s); return k * b * ([0, .009, .018].reduce((v, a) => v + (t >= a && t < a + .02 ? E(-(t - a) / .0035) : 0), 0) + (t > .022 ? .9 * E(-(t - .022) / .065) : 0)) + .15 * clapS(s) * E(-t / .03); };
  const crash = (t, f) => { let v = 0; for (const q of [340, 512, 731, 1043, 1517]) v += Math.sign(S(P * q * t)); return f(v / 5 * .5 + nz() * .7); };
  const sq = ph => Math.sign(Math.sin(ph)), crush = x => Math.round(x * 3) / 3;  // le 8-bit : ondes carrées et bruit sur peu de niveaux
  let nzV = 0, nzK = -1; const nzH = t => { const k = Math.floor(t * 9000); if (k !== nzK) { nzK = k; nzV = nz(); } return nzV; };  // bruit tenu par paliers (le grain des vieilles consoles)
  const snare = t => .8 * S(glide(t, 270, 185, 30)) * env(t, .001, .055) + sn(nz()) * env(t, .001, .1) + .4 * sn2(nz()) * E(-t / .05);
  kit.hs = set => [
    [() => mk(.07, .1, 1.6, t => .9 * hn(t) + S(glide(t, 1900, 900, 90)) * env(t, .0005, .012)), () => mk(.3, .2, 1, t => S(P * 1240 * t + .5 * S(P * 6 * t)) * env(t, .01, .12)),
      () => mk(.9, .3, 1.2, t => crash(t, cy) * env(t, .001, .35)), () => mk(.16, .24, 1.2, t => clapF(t))],
    [() => mk(.09, .16, 1.1, t => .8 * hsl(nz()) * env(t, .001, .02) + S(glide(t, 900, 600, 60)) * env(t, .001, .025)), () => mk(.35, .25, 1, t => S(P * 880 * t) * env(t, .02, .15)),
      () => mk(1, .35, 1, t => cyL(cyS(nz())) * env(t, .004, .45)), () => mk(.18, .3, 1, t => clapF(t, .7))],
    [() => mk(.2, .07, 2, t => S(glide(t, 160, 55, 30)) * env(t, .001, .09) + .5 * kick(t)), () => mk(.25, .12, 1.8, t => S(glide(t, 320, 190, 18)) * env(t, .001, .12)),
      () => mk(.9, .25, 1.4, t => .6 * S(glide(t, 150, 50, 30)) * env(t, .001, .1) + crash(t, cy) * env(t, .001, .4)), () => mk(.2, .22, 1.6, snare)],
    [() => mk(.08, .1, 1, t => .5 * sq(glide(t, 1400, 520, 70)) * env(t, .0005, .03)), () => mk(.24, .15, 1, t => .35 * sq(P * (t < .06 ? 1318.5 : 1760) * t) * env(t, .002, .1)),
      () => mk(.6, .2, 1, t => .45 * crush(nzH(t)) * env(t, .001, .22)), () => mk(.14, .15, 1, t => .5 * crush(nzH(t * 2)) * env(t, .001, .05))]][set].map(f => f());
  kit.extra = () => [mk(.04, .05, 1.2, t => S(P * 2900 * t) * E(-t / .006) + .3 * hn(t)),
    mk(.6, .3, 1.1, t => S(P * 1568 * t + 2 * E(-t / .04) * S(P * 1568 * 2.01 * t)) * env(t, .001, .3) + .3 * S(P * 2349 * t) * E(-t / .2)),
    mk(.4, .25, 1.2, t => S(glide(t, 380, 1300, 6)) * env(t, .01, .18))];
  return kit;
}
function rhPlayKit(i, v) { if (!etat.rhCtx || !etat.rhHs) return; etat.rhKit ??= rhKitMake(); const s = etat.rhCtx.createBufferSource(), g = etat.rhCtx.createGain(); s.buffer = etat.rhKit[i]; g.gain.value = v; s.connect(g).connect(etat.rhHs); s.start(); }
const rhClick = () => { if (depuis.RHG.hsOn?.()) return; const i = +$('rhClick').value; if (i >= 0) rhPlayKit(i, .45); };  // avec les hitsounds, le jeu joue lui-même ses sons
function rhHook(o) {  // à chaque changement du combo (en partie) : un clic s'il monte, « combo cassé » s'il retombe à 0 depuis 10 ou plus
  if (Object.getOwnPropertyDescriptor(o, 'combo')?.set) return o;
  let c = o.combo || 0;
  Object.defineProperty(o, 'combo', {get: () => c, set: v => { if (o.mode === 'play') { if (v > c) rhClick(); else if (!v && c > 0 && (c >= 20 || ($('obCbSnd')?.value === '1' && !o.cbOnce))) { o.cbOnce = true; if (!depuis.obOskSfx('combobreak')) rhPlayKit(10, .5); } } c = v; }, enumerable: true, configurable: true});
  return o;
}
function rhAudio() {
  etat.rhCtx ??= new AudioContext();
  if (!etat.rhMas) { etat.rhMas = etat.rhCtx.createGain(); etat.rhMas.connect(etat.rhCtx.destination); } etat.rhMas.gain.value = depuis.obMasV();  // le volume général, devant tout le reste
  if (!etat.rhNoise) { etat.rhNoise = etat.rhCtx.createBuffer(1, etat.rhCtx.sampleRate, etat.rhCtx.sampleRate); const d = etat.rhNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (!etat.rhOut) { etat.rhOut = etat.rhCtx.createGain(); etat.rhAn = etat.rhCtx.createAnalyser(); etat.rhAn.fftSize = 256; etat.rhAn.smoothingTimeConstant = .6; etat.rhOut.connect(etat.rhAn).connect(etat.rhMas); }  // l'analyseur : le visualiseur des menus
  etat.rhOut.gain.value = +$('rhVol').value / 100 * .6;
  if (!etat.rhHs) { etat.rhHs = etat.rhCtx.createGain(); etat.rhHs.connect(etat.rhMas); } etat.rhHs.gain.value = +$('obVolHs').value / 100 * .6;  // les sons de frappe : leur propre volume
  etat.rhKit ??= rhKitMake();
}
function rhSound(e, when, c = etat.rhCtx, out = etat.rhOut) {
  const g = c.createGain(); g.connect(out);
  const env = (a, d, v) => { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + a); g.gain.exponentialRampToValueAtTime(.0001, when + d); };
  if (e.k === 'kick') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, when); o.frequency.exponentialRampToValueAtTime(40, when + .12); env(.002, .22, .9 * e.v); o.connect(g); o.start(when); o.stop(when + .25); }
  else if (e.k === 'snare' || e.k === 'hat') {
    const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = etat.rhNoise;
    f.type = e.k === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = e.k === 'hat' ? 7000 : 1800;
    env(.001, e.k === 'hat' ? .045 : .17, (e.k === 'hat' ? .25 : .55) * e.v); n.connect(f).connect(g); n.start(when, Math.random() * .5); n.stop(when + .2);
  } else {
    const o = c.createOscillator(); o.type = e.k === 'lead' ? e.w || 'square' : 'triangle'; o.frequency.value = e.f;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(e.v * (e.k === 'lead' ? .55 : 1), when + .006); g.gain.setValueAtTime(e.v * (e.k === 'lead' ? .4 : .7), when + Math.min(e.d, .08)); g.gain.exponentialRampToValueAtTime(.0001, when + e.d + .04);
    o.connect(g); o.start(when); o.stop(when + e.d + .06);
  }
}

  return {rhKitMake, rhPlayKit, rhClick, rhHook, rhAudio};
}
