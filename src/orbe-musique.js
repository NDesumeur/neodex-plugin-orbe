// La musique : les imports, le morceau cuit d'avance, l'horloge audio et les étoiles des morceaux. Sorti de legacy.js.
import { rhAnalyse } from './engine/analyse.js';
import { makeSon } from './orbe-son.js';
import { RH_SONGS, RH_DIFFS } from './engine/songs.js';

export function makeMusique(depuis) {
  const {gstore, neo, toast, etat, saveGames, rhList, $, rhSelect, cv} = depuis;  // lus à chaque appel, car déclarés plus bas dans legacy.js : rhBar, RHG, obOskSfx, obMasV

const rhImports = () => gstore('rhythmImports', []);
const rhAnalysed = new Map();  // id -> {a, buffer}, for this session (recomputed from the sound: same notes on every PC)
const ANA_V = 3;
const en64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, de64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));  // les bandes du son, gardées en texte
const obMainAny = async (...a) => { for (const id of ['neodex.orbe', 'neodex.orbeessai']) try { return await neo.pluginMain(id, ...a); } catch {} return null; };  // le volet système d'Orbe, sous son id (ou celui de la copie d'essai) ; null sans lui
async function rhLoadImport(imp) {
  if (rhAnalysed.has(imp.id)) return rhAnalysed.get(imp.id);
  const has = imp.file && (await neo.musicExists([imp.file]))[imp.file];
  const src = has ? 'neoplugin://neodex.music/file/' + encodeURIComponent(imp.file) : imp.url ? 'neoplugin://neodex.music/stream/?u=' + encodeURIComponent(imp.url) : '';
  if (!src) throw new Error('le fichier de cette musique n\'est pas sur ce PC');
  rhAudio(); toast('Analyse de la musique…'); depuis.rhBar(.08);
  const r = await rhDecode(imp.id, await neo.musicBuffer(src)), a = r.a;
  if (imp.bpm !== a.bpm || !imp.len) { imp.bpm = a.bpm; imp.len = Math.round(a.len); saveGames(); }
  return r;
}
async function rhDecode(id, raw, tempo) {  // le son décodé et son analyse
  depuis.rhBar(.35); globalThis.__obMark?.('musique lue');
  // l'analyse déjà faite sur ce PC pour ce même fichier (main.js, « moteur:analyse ») ; ANA_V change quand rhAnalyse donne d'autres notes
  const key = ANA_V + '|' + id + '|' + raw.byteLength, had = obMainAny('moteur:analyse', key).then(t => { const a = t && JSON.parse(t); return a?.peaks && a.fps && a.fx ? {...a, rms: Float32Array.from(a.rms), fx: de64(a.fx), lv: de64(a.lv)} : null; }).catch(() => null);
  const buffer = await etat.rhCtx.decodeAudioData(raw); depuis.rhBar(.6); globalThis.__obMark?.('musique décodée');
  let a = await had; if (!a) { a = await rhAnalyse(buffer, depuis.rhBar, tempo); obMainAny('moteur:analyse', key, JSON.stringify({...a, rms: [...a.rms], fx: en64(a.fx), lv: en64(a.lv)})); }
  const r = {a, buffer}; depuis.rhBar(.95); globalThis.__obMark?.('musique analysée');
  rhAnalysed.set(id, r); if (rhAnalysed.size > 4) rhAnalysed.delete(rhAnalysed.keys().next().value);  // un morceau décodé pèse 50 Mo : seuls les derniers restent en mémoire
  return r;
}
// un morceau du jeu : son fichier déjà gardé sur ce PC (main.js, « moteur:morceau »), sinon téléchargé du dépôt d'Orbe (une seule fois, même demandé deux fois de suite)
const rhDown = new Map(), SONS = 'https://raw.githubusercontent.com/NDesumeur/neodex-plugin-orbe/main/musiques/';
const rhFetch = async s => {
  toast('Téléchargement de la musique…'); const r = await fetch(SONS + s.f + '.ogg', {binary: true}).catch(() => null);
  const b = r?.ok ? await r.arrayBuffer() : null, u = b && new Uint8Array(b);
  if (!u || u.length < 1e5 || String.fromCharCode(...u.subarray(0, 4)) !== 'OggS') throw new Error('la musique n\'a pas pu être téléchargée, vérifie ta connexion');
  await obMainAny('moteur:morceau', s.f, u); return b;
};
async function rhLoadSong(s) {
  const id = 'rh' + s.id; if (rhAnalysed.has(id)) return rhAnalysed.get(id);
  rhAudio(); depuis.rhBar(.08); const t = await obMainAny('moteur:morceau', s.f);
  if (!t && !rhDown.has(id)) rhDown.set(id, rhFetch(s).finally(() => rhDown.delete(id)));
  return rhDecode(id, t ? new Uint8Array(t).buffer : (await rhDown.get(id)).slice(0), s.bpm);
}
const obImpHere = imp => !imp.gms || imp.gms.includes(etat.obGM);  // les musiques d'avant (sans mode) sont dans tous les modes
async function rhAddImport(imp) {
  const list = rhImports();
  const old = list.find(x => x.id === imp.id); if (old) { old.stars = imp.stars; if (old.gms && !old.gms.includes(etat.obGM)) old.gms.push(etat.obGM); } else list.push({...imp, d: Date.now(), gms: [etat.obGM]});  // une musique ajoutée va dans le mode choisi
  saveGames(); etat.rhTab = 'mine'; rhList();
  $('rhImpMsg').textContent = 'Analyse de « ' + imp.name + ' »…';
  try { const {a} = await rhLoadImport(imp); $('rhImpMsg').textContent = '« ' + imp.name + ' » : ' + a.bpm + ' BPM, niveaux prêts.'; await rhSelect(imp.id, imp.stars ? 'S' + imp.stars : 'normal'); }
  catch (e) { $('rhImpMsg').textContent = 'Impossible de lire « ' + imp.name + ' » : ' + e.message; }
  rhList();
}

const MSon = makeSon({etat, $, get RHG() { return depuis.RHG; }, get obOskSfx() { return depuis.obOskSfx; }, get obMasV() { return depuis.obMasV; }});  // orbe-son.js
const {rhKitMake, rhPlayKit, rhClick, rhHook} = MSon;
function rhAudio(...a) { return MSon.rhAudio(...a); }
// un exercice est « cuit » d'avance en un seul son (hors temps réel) : plus aucun instrument à créer pendant la partie, donc plus de saccades
const rhRendered = new Map();
async function rhRenderSong(i, c, tok) {  // synthèse faite à la main dans un tableau (le moteur audio hors temps réel mettait plus de 20 s)
  if (rhRendered.has(i)) return rhRendered.get(i);
  toast('Préparation du niveau…'); depuis.rhBar(.3); await new Promise(r => setTimeout(r, 40));
  rhAudio();
  const R = 44100, N = Math.ceil((c.len + 1.5) * R), out = new Float32Array(N), nz = etat.rhNoise.getChannelData(0), TAU = 2 * Math.PI;
  const biquad = (type, f) => { const w = TAU * f / R, al = Math.sin(w) / 2, cw = Math.cos(w), a0 = 1 + al, b = type === 'hp' ? [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2] : [al, 0, -al]; return {b0: b[0] / a0, b1: b[1] / a0, b2: b[2] / a0, a1: -2 * cw / a0, a2: (1 - al) / a0}; };
  const HP = biquad('hp', 7000), BP = biquad('bp', 1800), expo = (a, t, T) => a * Math.pow(.0001 / a, t / T);
  let t0 = performance.now(), ei = 0;
  for (const e of c.events) {
    // par morceaux de 10 ms : la page ne fige pas, la barre avance, et un autre niveau choisi entre-temps arrête celui-ci
    if (++ei % 32 === 0 && performance.now() - t0 > 10) { depuis.rhBar(.3 + .6 * ei / c.events.length); await new Promise(r => setTimeout(r, 0)); if (tok !== etat.rhTok) return null; t0 = performance.now(); }
    const s0 = Math.floor(e.t * R); if (s0 >= N) continue;
    if (e.k === 'kick') {
      let ph = 0; const L = Math.min(N - s0, Math.floor(.25 * R)), v = .9 * e.v;
      for (let n = 0; n < L; n++) { const t = n / R, f = 150 * Math.pow(40 / 150, Math.min(t, .12) / .12); ph += TAU * f / R; out[s0 + n] += Math.sin(ph) * (t < .002 ? v * t / .002 : expo(v, t - .002, .218)); }
    } else if (e.k === 'snare' || e.k === 'hat') {
      const hat = e.k === 'hat', q = hat ? HP : BP, d = hat ? .045 : .17, v = (hat ? .25 : .55) * e.v, L = Math.min(N - s0, Math.floor((d + .02) * R));
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, o = Math.floor(Math.random() * nz.length * .5);
      for (let n = 0; n < L; n++) { const t = n / R, x = nz[(o + n) % nz.length], y = q.b0 * x + q.b1 * x1 + q.b2 * x2 - q.a1 * y1 - q.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[s0 + n] += y * (t < .001 ? v * t / .001 : t < d ? expo(v, t - .001, d - .001) : 0); }
    } else {
      const lead = e.k === 'lead', w = lead ? e.w || 'square' : 'triangle', v1 = e.v * (lead ? .55 : 1), v2 = e.v * (lead ? .4 : .7), tm = Math.min(e.d, .08), T = e.d + .04, L = Math.min(N - s0, Math.floor((e.d + .06) * R)), inc = e.f / R;
      let ph = 0;
      for (let n = 0; n < L; n++) {
        const t = n / R; ph += inc; if (ph >= 1) ph -= 1;
        const s = w === 'square' ? (ph < .5 ? 1 : -1) : w === 'sawtooth' ? 2 * ph - 1 : w === 'sine' ? Math.sin(TAU * ph) : 1 - 4 * Math.abs(ph - .5);
        out[s0 + n] += s * (t < .006 ? v1 * t / .006 : t < tm ? v1 : t < T ? expo(v2, t - tm, T - tm) : 0);
      }
    }
  }
  for (let n = 0; n < N; n++) out[n] = Math.max(-1, Math.min(1, out[n] * .6));
  const buf = etat.rhCtx.createBuffer(1, N, R); buf.copyToChannel(out, 0); rhRendered.set(i, buf); return buf;
}
etat.rhOffMs = 0;
// la latence de la carte son, que Chrome réestime sans arrêt : lissée en partie (sur 2 s), sinon chaque petite variation ferait trembler les notes
etat.rhLatV = null; etat.rhLatP = 0;
const rhLatency = () => { const p = performance.now(), L = (etat.rhCtx?.outputLatency || 0) + (etat.rhCtx?.baseLatency || 0); etat.rhLatV = etat.rhLatV == null || etat.rh?.mode !== 'play' ? L : etat.rhLatV + (L - etat.rhLatV) * Math.min(1, (p - etat.rhLatP) / 2000); etat.rhLatP = p; return etat.rhLatV + etat.rhOffMs / 1000; };
// l'horloge audio n'avance que par paquets (~10 ms sous Windows) : seule, elle ferait avancer les notes par à-coups sur un écran à 144 ou 165 Hz
const rhCk = {ct: -1, pt: 0, out: 0, p: 0, ok: false};
// comme l'horloge d'osu! : elle avance au rythme précis de l'écran et rejoint l'horloge audio en douceur (l'écart comblé en un quart de seconde environ),
// au lieu de rester figée quand un paquet arrive tôt ; plus de 50 ms d'écart (départ, pause, saut) : elle se recale d'un coup
function rhTime() {
  const t = etat.rhCtx.currentTime, p = performance.now();
  if (etat.rhCtx.state !== 'running') { rhCk.ok = false; rhCk.ct = t; rhCk.pt = p; return (rhCk.out = t); }
  if (rhCk.ok && p - rhCk.p < 1) return rhCk.out;  // plusieurs lectures dans la même image : la même heure pour tout ce qui est dessiné
  if (t !== rhCk.ct) { rhCk.ct = t; rhCk.pt = p; }
  const dt = (p - rhCk.p) / 1000, a = t + Math.min(.05, (p - rhCk.pt) / 1000), pred = rhCk.out + dt; rhCk.p = p;
  if (!rhCk.ok || Math.abs(a - pred) > .05) { rhCk.ok = true; return (rhCk.out = a); }
  return (rhCk.out = Math.max(rhCk.out, pred + (a - pred) * Math.min(1, dt / .25)));
}
const rhNow = () => (rhTime() - etat.rh.t0 - rhLatency()) * (etat.rh.rate || 1);  // le temps du morceau (DT et HT le font avancer plus ou moins vite)
const rhDrawAll = () => { cv.style.cursor = etat.rh.mode === 'play' ? 'none' : ''; depuis.RHG.draw(); };  // le gros curseur gêne la lecture des notes pendant la partie
/* ---------- commun aux jeux de rythme : choix du morceau, calcul de difficulté, plein écran, départ, jugement, fin de partie ----------
   Le jeu fournit RHG = {key, factor, chart(base, c, diff), reset(), update(), draw()} avant d'appeler rhOpen(). */
// la difficulté en étoiles, calculée sur les notes elles-mêmes : densité moyenne, passages les plus chargés (fenêtres de 3 s) et déplacements entre voies
function rhStars(notes, len, factor = 1) {
  if (!notes.length) return 1;
  const ts = notes.map(n => n.t), first = ts[0], last = ts.at(-1), act = Math.max(20, Math.min(len, last - first + 2)), dens = notes.length / act;
  const wins = []; for (let i = 0, j = 0; i < ts.length; i++) { while (ts[i] - ts[j] > 3) j++; wins.push((i - j + 1) / 3); }
  wins.sort((a, b) => a - b); const peak = wins[Math.floor(wins.length * .9)] || dens;
  let moves = 0; for (let i = 1; i < notes.length; i++) if (Math.abs((notes[i].lane ?? 0) - (notes[i - 1].lane ?? 0)) >= 2) moves++;
  const jumps = notes.length > 1 ? moves / (notes.length - 1) : 0;
  return Math.max(1, Math.min(10, Math.round((.55 * dens + .45 * peak) * (1 + .35 * jumps) * 1.15 * factor * 10) / 10));
}
console.assert(rhStars([], 60) === 1 && rhStars(Array.from({length: 600}, (_, i) => ({t: i * .2, lane: i % 4})), 120) > rhStars(Array.from({length: 120}, (_, i) => ({t: i, lane: 0})), 120), 'rhStars');
const rhStarCache = new Map(RH_SONGS.flatMap((s, i) => Object.keys(RH_DIFFS).map((d, k) => [i + ':' + d, s.st[k]])));  // 'i:diff' -> étoiles, calculées d'avance
const rhSongStars = (i, diff) => rhStarCache.get(i + ':' + diff);
const rhStarTxt = s => s.toFixed(1) + '★';

  return {rhImports, rhAnalysed, rhLoadImport, rhLoadSong, obImpHere, rhAddImport, rhKitMake, rhPlayKit, rhClick, rhHook, rhAudio, rhRenderSong, rhLatency, rhTime, rhNow, rhDrawAll, rhStars, rhStarCache, rhSongStars, rhStarTxt};
}
