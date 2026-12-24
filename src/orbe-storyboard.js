// Le storyboard et la vidéo des maps osu! : lecture du .osb (et des [Events] du .osu), import des images, dessin sous les orbes.
// Sorti de legacy.js : la partie en cours arrive par etat (etat.rh), le reste par C.
import { obInflate } from './osu-lecture.js';

export function makeStoryboard(depuis) {
  const {etat, folder, obErr, obB64, obFileBytes, $, H} = depuis;

const OB_SB_ORG = {TopLeft: [0, 0], Centre: [.5, .5], CentreLeft: [0, .5], TopRight: [1, 0], BottomCentre: [.5, 1], TopCentre: [.5, 0], Custom: [0, 0], CentreRight: [1, .5], BottomLeft: [0, 1], BottomRight: [1, 1]};
function obSbParse(txt) {
  const vars = [], out = []; let sec = '', sp = null;
  for (let l of txt.split(/\r?\n/)) {
    const h = /^\[(\w+)\]\s*$/.exec(l); if (h) { sec = h[1]; continue; }
    if (sec === 'Variables') { const m = /^(\$\w+)=(.*)$/.exec(l.trim()); if (m) { vars.push(m.slice(1)); vars.sort((a, b) => b[0].length - a[0].length); } continue; }
    if (sec !== 'Events' || l.startsWith('//')) continue;
    for (const [k, v] of vars) l = l.split(k).join(v);
    const d = /^[ _]*/.exec(l)[0].length, f = l.slice(d).trim().split(',');
    if (!d) {
      sp = null; if (f[0] !== 'Sprite' && f[0] !== '4') continue;
      const L = {Background: 0, Fail: 1, Pass: 2, Foreground: 3, Overlay: 4}[f[1]] ?? +f[1], o = OB_SB_ORG[f[2]] || Object.values(OB_SB_ORG)[+f[2]] || [.5, .5];
      if (L !== 1 && f[3]) out.push(sp = {o, f: f[3].replace(/"/g, '').replace(/\\/g, '/').trim(), x: +f[4] || 0, y: +f[5] || 0, c: []});  // pas le calque « échec »
      continue;
    }
    if (!sp || d > 1) continue;  // les commandes d'une boucle
    const k = f[0], t0 = +f[2], t1 = f[3] === '' || f[3] == null ? t0 : +f[3], n = {F: 1, S: 1, R: 1, MX: 1, MY: 1, M: 2, V: 2}[k];
    if (!isFinite(t0) || !isFinite(t1)) continue;
    if (k === 'P') { sp.c.push([k, t0, t1, [f[4]], [f[4]]]); continue; }
    if (!n) continue;
    const v = f.slice(4).map(Number); if (v.length < n || v.some(x => !isFinite(x))) continue;
    if (v.length < 2 * n) v.push(...v.slice(0, n));
    for (let i = 0, a = t0, b = t1; i + 2 * n <= v.length; i += n, a = b, b += t1 - t0) sp.c.push([k, a, b, v.slice(i, i + n), v.slice(i + n, i + 2 * n)]);  // des valeurs enchaînées : un morceau de plus chacune
  }
  return out.filter(s => s.c.length).map(s => { s.c.sort((a, b) => a[1] - b[1]); s.k = [...new Set(s.c.map(c => c[0]))].join(' '); s.t0 = Math.min(...s.c.map(c => c[1])); s.t1 = Math.max(...s.c.map(c => c[2])); return s; });
}
// la valeur d'une commande à l'instant t : avant la première, sa valeur de départ ; entre deux, la fin de la précédente
function obSbV(s, k, t, def) {
  let v = def, seen = false;
  for (const c of s.c) {
    if (c[0] !== k) continue;
    if (t < c[1]) return seen ? v : c[3];
    seen = true; if (t >= c[2]) { v = c[4]; continue; }
    const p = (t - c[1]) / (c[2] - c[1] || 1); return c[3].map((a, i) => a + (c[4][i] - a) * p);
  }
  return v;
}
{ const [s] = obSbParse('[Variables]\n$c=Centre\n[Events]\nSprite,Background,$c,"sb\\a.png",320,240\n_F,0,1000,2000,0,1\n M,0,0,1000,0,0,100,50\n L,0,2\n  F,0,0,10,1\nAnimation,Foreground,Centre,"x.png",0,0,2,50\n');
  console.assert(s && s.f === 'sb/a.png' && s.o[0] === .5 && s.t0 === 0 && s.t1 === 2000 && s.c.length === 2 && obSbV(s, 'F', 500, [1])[0] === 0 && obSbV(s, 'F', 1500, [1])[0] === .5 && obSbV(s, 'M', 500, [0, 0])[0] === 50 && obSbV(s, 'M', 1800, [0, 0])[1] === 50, 'obSbParse', s); }
// à l'import : le storyboard (.osb et la map) et ses images réduites de moitié, puis la vidéo de fond (mp4 ou webm, 40 Mo au plus)
async function obSbImport(z, get, id, m0) {
  const r = {sb: false, vid: null}, osb = [...z.keys()].find(k => /\.osb$/i.test(k));
  try {
    const sp = obSbParse((osb ? new TextDecoder().decode(await obInflate(z.get(osb))) + '\n' : '') + m0.src);
    const files = [...new Set(sp.map(s => s.f.toLowerCase()))].slice(0, 80), wh = [];  // shortcut: 80 images et 600 sprites au plus, assez pour la plupart des maps
    for (let i = 0; i < files.length; i++) {
      const n = get(files[i]); wh.push(null); if (!n) continue;
      try {
        const im = await createImageBitmap(new Blob([await obInflate(z.get(n))])), k = Math.min(.5, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        await folder.writeFile(id + '-sb' + i + '.png', c.toDataURL('image/png').split(',')[1]); wh[i] = [im.width, im.height];
      } catch (e) { obErr('3504')(e); }
    }
    const out = sp.map(s => ({...s, i: files.indexOf(s.f.toLowerCase())})).filter(s => s.i >= 0 && wh[s.i]).slice(0, 600).map(({f, ...s}) => s);
    if (out.length) { await folder.writeFile(id + '-sb.json', await obB64(new TextEncoder().encode(JSON.stringify({sp: out, wh})))); r.sb = true; }
  } catch (e) { obErr('3508')(e); }
  const vm = /^(?:Video|1)\s*,\s*(-?\d+)\s*,\s*"?([^"\r\n]+?\.(mp4|m4v|webm))"?\s*(?:,|$)/im.exec(m0.src), vn = vm && get(vm[2].replace(/\\/g, '/'));
  if (vn) try {
    const b = await obInflate(z.get(vn)); if (b.length > 40e6) throw 0;
    const f = id + '-video.' + (vm[3].toLowerCase() === 'webm' ? 'webm' : 'mp4'); await folder.writeFile(f, await obB64(b)); r.vid = {f, off: +vm[1]};
  } catch (e) { obErr('3513')(e); }
  return r;
}
async function obSbLoad(s, C) {  // au chargement de la map : les images du storyboard et la vidéo, gardées avec la musique
  if (s.sb) try { const S = JSON.parse(new TextDecoder().decode(await obFileBytes(s.id + '-sb.json'))); S.img = await Promise.all(S.wh.map((w, i) => w ? obFileBytes(s.id + '-sb' + i + '.png').then(b => createImageBitmap(new Blob([b]))).catch(() => null) : null)); C.sb = S; } catch (e) { obErr('3517')(e); }
  if (s.vid) try {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(new Blob([await obFileBytes(s.vid.f)], {type: s.vid.f.endsWith('webm') ? 'video/webm' : 'video/mp4'})); C.video = {el: v, off: s.vid.off / 1000};  // shortcut: l'adresse n'est jamais rendue, une par map ouverte dans la séance
  } catch (e) { obErr('3521')(e); }
}
function obVidStop() { const v = etat.rh?.info?.video?.el; if (v && !v.paused) v.pause(); }
// sous les orbes : la vidéo (calée sur la chanson et sa vitesse), puis les sprites du storyboard
function obSbDraw(now, live) {
  const I = etat.rh.info; if (!I || $('obSb').value === '0' || !live) return obVidStop();
  const V = I.video;
  if (V) {
    const v = V.el, vt = now - V.off, on = etat.rh.mode === 'play' && vt >= 0 && vt < (v.duration || 1e9);
    if (on) { if (v.playbackRate !== etat.rh.rate) v.playbackRate = etat.rh.rate; if (Math.abs(v.currentTime - vt) > .2) v.currentTime = vt; if (v.paused) v.play().catch(() => {}); } else obVidStop();
    if (vt >= 0 && v.readyState >= 2 && v.videoWidth) { const k = Math.max(etat.W / v.videoWidth, H / v.videoHeight); etat.g.drawImage(v, (etat.W - v.videoWidth * k) / 2, (H - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); }
  }
  const S = I.sb; if (!S) return;
  const ms = now * 1000, ox = (etat.W - 320) / 2;
  for (const s of S.sp) {
    if (ms < s.t0 || ms > s.t1) continue; const im = S.img[s.i]; if (!im) continue;
    const a = s.k.includes('F') ? obSbV(s, 'F', ms, [1])[0] : 1; if (a <= .01) continue;
    let [x, y] = /\bM\b/.test(s.k) ? obSbV(s, 'M', ms, [s.x, s.y]) : [s.x, s.y];
    if (s.k.includes('MX')) x = obSbV(s, 'MX', ms, [x])[0]; if (s.k.includes('MY')) y = obSbV(s, 'MY', ms, [y])[0];
    const sc = s.k.includes('S') ? obSbV(s, 'S', ms, [1])[0] : 1, [vx, vy] = s.k.includes('V') ? obSbV(s, 'V', ms, [1, 1]) : [1, 1], [w, h] = S.wh[s.i];
    let fx = 1, fy = 1, add = false;
    for (const c of s.c) if (c[0] === 'P' && (c[1] === c[2] || ms >= c[1] && ms <= c[2])) { if (c[3][0] === 'H') fx = -1; else if (c[3][0] === 'V') fy = -1; else if (c[3][0] === 'A') add = true; }
    etat.g.save(); etat.g.globalAlpha = Math.min(1, a); if (add) etat.g.globalCompositeOperation = 'lighter';
    etat.g.translate(ox + x / 2, y / 2); if (s.k.includes('R')) etat.g.rotate(obSbV(s, 'R', ms, [0])[0]);
    etat.g.scale(sc * vx * fx * w / 2 / im.width, sc * vy * fy * h / 2 / im.height); etat.g.drawImage(im, -s.o[0] * im.width, -s.o[1] * im.height); etat.g.restore();
  }
}

  return {obSbImport, obSbLoad, obVidStop, obSbDraw};
}
