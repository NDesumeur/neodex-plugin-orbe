// Les maps d'autres jeux, lues pour les modes d'Orbe : Muse Dash (mdmc.moe) pour Dash, A Dance of Fire and Ice (tuforums.com) pour Orbit,
// Beat Saber (beatsaver.com) pour Aegis ; et les maps osu! (taiko, mania, catch) remises sur le terrain des modes qui s'en servent.
// Tout fichier vient d'Internet : rien n'est exécuté, chaque nombre est vérifié, une map illisible donne une erreur claire.
const num = (v, d = 0) => Number.isFinite(+v) && v !== '' && v != null ? +v : d;
const at = (a, t, o) => ({t: Math.round(t * 1e4) / 1e4, len: 0, kind: 'circle', x: Math.round(128 + Math.cos(a) * 90), y: Math.round(96 + Math.sin(a) * 90), hs: 0, ...o});

// le mode osu! dont vient le catalogue de chaque mode : 0 standard, 1 taiko, 2 catch, 3 mania
export const OSU_DE = {orbe: 0, tambour: 1, touches: 3, forge: 0, orbites: 0, liane: 0, aiguillage: 1, ricochet: 1, titan: 1, sillage: 2, prisme: 3};
// une map osu! d'un autre mode, sur le terrain du mode choisi : taiko (centre à gauche, bord à droite), mania (les colonnes deviennent les quatre côtés), catch (la place devient l'altitude)
export function osuVers(cat, m) {
  const C4 = [[38, 96], [128, 170], [128, 22], [218, 96]], K = Math.max(1, Math.round(m.cs));
  return m.notes.map(n => m.mode === 1 ? {...n, x: n.hs & 10 ? 200 : 56, y: 96} : m.mode === 2 ? {...n, y: 192 - n.x * .75}
    : m.mode === 3 ? {...n, kind: n.len > 0 ? 'slide' : 'circle', x: C4[Math.min(3, Math.floor(n.lane * 4 / K))][0], y: C4[Math.min(3, Math.floor(n.lane * 4 / K))][1]} : n);
}

// ---------- Muse Dash (.bms) : la voie 3 est en l'air, la voie 4 au sol ; 5x : les notes tenues, écrites par paires (début, fin) ----------
const BMS_NON = new Set(['0H', '18', '20', '22', '23']);  // rouages à éviter, cœurs et notes à ramasser : pas des frappes
export function bmsLire(txt) {
  const L = [...txt.matchAll(/^#(\d{3})(\w)(\w):(\S+)/gm)], bpms = {}, len = {}, ev = []; let bpm = num(/^#BPM (\S+)/m.exec(txt)?.[1]); if (!(bpm > 0)) throw new Error('pas de tempo dans la map');
  for (const m of txt.matchAll(/^#BPM(\w\w) (\S+)/gm)) bpms[m[1]] = num(m[2]);
  for (const [, ms, a, b, d] of L) { if (a + b === '02') { len[+ms] = num(d, 1) || 1; continue; } for (let i = 0; i + 1 < d.length; i += 2) { const v = d.slice(i, i + 2); if (v !== '00') ev.push({ms: +ms, p: i / d.length, a, b, v: v.toUpperCase()}); } }
  ev.sort((x, y) => x.ms - y.ms || x.p - y.p || (y.a === '0') - (x.a === '0'));
  const N = [], open = {}, bpm0 = bpm; let t = 0, ms = 0, p = 0;
  const go = (M, P) => { while (ms < M) { t += (1 - p) * (len[ms] || 1) * 240 / bpm; ms++; p = 0; } t += (P - p) * (len[ms] || 1) * 240 / bpm; p = P; };
  for (const e of ev) { go(e.ms, e.p);
    if (e.a === '0' && (e.b === '3' || e.b === '8')) { const v = e.b === '3' ? parseInt(e.v, 16) : bpms[e.v]; if (v > 0) bpm = v; continue; }
    if (!/[135D]/.test(e.a) || (e.b !== '3' && e.b !== '4') || BMS_NON.has(e.v) || !/^(0[1-9A-J]|1[1-7]|21)$/.test(e.v)) continue;
    const lane = e.b === '3' ? 0 : 1, k = e.a + lane;
    if (e.a === '5' || e.a === 'D') { if (open[k]) { open[k].len = t - open[k].t; open[k] = null; continue; } open[k] = {t, len: 0}; }
    const n = {t, len: 0, kind: 'circle', lane, nat: 1, x: 128, y: lane ? 150 : 40, hs: e.v === '0E' ? 4 : 0}; if (open[k]) { open[k] = n; n.kind = 'slide'; } N.push(n);
  }
  return {bpm: bpm0, notes: N.sort((a, b) => a.t - b.t || a.lane - b.lane)};
}

// ---------- A Dance of Fire and Ice (.adofai) : chaque dalle a une direction, l'angle à parcourir jusqu'à la suivante donne le temps ----------
const ANG = Object.fromEntries([...'RpJEToUqGQHWLxNZFVDYBCMA'].map((c, i) => [c, i * 15]));
export function adofaiLire(txt) {
  const val = k => new RegExp('"' + k + '"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*"|[-\\d.eE+]+)').exec(txt)?.[1], str = k => { try { return String(JSON.parse(val(k) || '""')); } catch { return ''; } };
  const ad = /"angleData"\s*:\s*\[([^\]]*)\]/.exec(txt), pd = str('pathData'); let A = ad ? ad[1].split(',').filter(s => s.trim()).map(Number) : [...pd].map(c => c === '!' ? 999 : ANG[c]);
  if (!A.length || A.some(a => !Number.isFinite(a))) throw new Error('le chemin de cette map n\'est pas lisible');
  const act = new Map(); for (const m of txt.matchAll(/\{[^{}]*"eventType"\s*:\s*"(SetSpeed|Twirl|Pause|Hold|MultiPlanet|FreeRoam)"[^{}]*\}/g)) { if (m[1] === 'MultiPlanet' || m[1] === 'FreeRoam') throw new Error('cette map demande trois planètes ou une zone libre : Orbit ne sait pas la jouer');
    let e; try { e = JSON.parse(m[0].replace(/,\s*}/g, '}')); } catch { continue; } if (e.active === false) continue; const f = num(e.floor, -1); if (!act.has(f)) act.set(f, []); act.get(f).push(e); }
  let bpm = num(val('bpm'), 100), cw = true, prev = 0, t = num(val('offset')) / 1000 - 60 / bpm; const bpm0 = bpm, N = []; if (!(bpm > 0)) throw new Error('pas de tempo dans la map');
  for (let i = 0; i < A.length; i++) { let tw = false, plus = 0;
    for (const e of act.get(i) || []) { if (e.eventType === 'Twirl') { cw = !cw; tw = !tw; } else if (e.eventType === 'Pause') plus += Math.max(0, num(e.duration)); else if (e.eventType === 'Hold') plus += Math.max(0, num(e.duration)) * 2;
      else { const v = e.speedType === 'Multiplier' ? bpm * num(e.bpmMultiplier, 1) : num(e.beatsPerMinute, bpm); if (v > 0) bpm = v; } }  // shortcut: un changement de vitesse au milieu d'une dalle (angleOffset) est pris à son début, à revoir si une map se décale
    if (A[i] === 999) { prev += 180; continue; }  // demi-tour sur place : aucun temps, aucune touche
    let d = (((180 - (A[i] - prev)) % 360) + 360) % 360; if (!cw && d) d = 360 - d; if (d < .01) d = 360;
    t += (d / 180 + plus) * 60 / bpm; prev = A[i];
    N.push(at(-A[i] * Math.PI / 180, t, {ang: -A[i] * Math.PI / 180, sg: cw ? 1 : -1, ...(tw ? {tw: 1} : {})}));
  }
  return {bpm: bpm0, notes: N, song: str('song').replace(/<[^>]*>/g, ''), artist: str('artist').replace(/<[^>]*>/g, ''), author: str('author').replace(/<[^>]*>/g, ''), audio: str('songFilename'), bg: str('previewImage') || str('bgImage'), preview: num(val('previewSongStart'))};
}

// ---------- Beat Saber (.dat, versions 2 à 4) : le sens de la coupe donne le côté du bouclier ; deux blocs ensemble font un anneau ----------
const COUPE = [-90, 90, 180, 0, -135, -45, 135, 45].map(v => v * Math.PI / 180);
export function saberLire(j, bpm) {
  if (!(bpm > 0)) throw new Error('pas de tempo dans la map');
  const D = j.colorNotesData, B = (j._notes ? j._notes.filter(n => n._type < 2).map(n => ({b: n._time, x: n._lineIndex, y: n._lineLayer, c: n._type, d: n._cutDirection}))
    : (j.colorNotes || []).map(n => D ? {b: n.b, ...D[n.i || 0]} : n)).map(n => ({b: num(n.b), x: num(n.x), y: num(n.y), c: num(n.c), d: num(n.d)})).sort((a, b) => a.b - b.b);
  const T = [...(j.bpmEvents || []).map(e => [num(e.b), num(e.m)]), ...(j._events || []).filter(e => e._type === 100).map(e => [num(e._time), num(e._floatValue)])].filter(e => e[1] > 0).sort((a, b) => a[0] - b[0]);
  let k = 0, tb = 0, ts = 0, cur = bpm; const sec = b => { while (k < T.length && T[k][0] <= b) { ts += (T[k][0] - tb) * 60 / cur; [tb, cur] = T[k++]; } return ts + (b - tb) * 60 / cur; };
  const N = []; let last = -Math.PI / 2; const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let i = 0; i < B.length; i++) { const n = B[i], t = sec(n.b), p = N.at(-1); if (p && t - p.t < .03) { if (p.c !== n.c) p.hs = 4; continue; }
    // une coupe suit une ligne : on prend celui de ses deux bouts qui demande de tourner le moins ; un bloc sans sens : sa place sur la grille
    let a = COUPE[n.d]; if (a == null) a = Math.atan2(1 - n.y, n.x - 1.5); else if (near(a + Math.PI, last) < near(a, last)) a += Math.PI;
    N.push(at(a, t, {c: n.c})); last = a; }
  for (const n of N) delete n.c; return N;
}

{ // contrôles : le calage des trois formats, sur de toutes petites maps
  const b = bmsLire('#BPM 120\n#BPM01 240\n#00113:0100\n#00114:0023\n#00208:01\n#00253:0F000F00\n#00214:0E\n#00213:0E\n').notes;
  console.assert(b.length === 4 && b[0].t === 2 && b[0].lane === 0 && b.filter(n => n.t === 4).length === 3 && b.some(n => n.kind === 'slide' && Math.abs(n.len - .5) < 1e-9), 'bmsLire', b);
  const a = adofaiLire('{"angleData": [0, 90, 999, 90, 0], "settings": {"bpm": 60, "offset": 1000,}, "actions": [{ "floor": 4, "eventType": "SetSpeed", "beatsPerMinute": 120 },]}').notes.map(n => n.t);
  console.assert(a.join() === '1,1.5,3.5,4.25', 'adofaiLire', a);
  const s = saberLire({colorNotes: [{b: 1, x: 0, y: 0, c: 0, d: 1}, {b: 2, x: 1, y: 0, c: 0, d: 0}, {b: 2, x: 2, y: 0, c: 1, d: 0}], bpmEvents: [{b: 1, m: 120}]}, 60);
  console.assert(s.length === 2 && s[0].t === 1 && s[1].t === 1.5 && s[1].hs === 4 && s[1].y === s[0].y, 'saberLire', s);
}
