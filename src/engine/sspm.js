// les maps de Rhythia (.sspm, versions 1 et 2) : titre, mappeurs, musique, image et notes (temps en secondes, place x/y de 0 à 2)
export function sspmParse(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let p = 0;
  const u = n => { const v = n === 1 ? dv.getUint8(p) : n === 2 ? dv.getUint16(p, true) : n === 4 ? dv.getUint32(p, true) : Number(dv.getBigUint64(p, true)); p += n; return v; };
  const f32 = () => { const v = dv.getFloat32(p, true); p += 4; return v; }, str = n => { const s = new TextDecoder().decode(u8.subarray(p, p + n)); p += n; return s; };
  const line = () => { const e = u8.indexOf(10, p); const s = str(e - p); p++; return s; };
  if (str(4) !== 'SS+m') throw new Error('ce n\'est pas une map de Rhythia (.sspm)');
  const ver = u(2), notes = [], pos = () => u(1) ? [f32(), f32()] : [u(1), u(1)];
  let meta, audio = null, cover = null;
  if (ver === 1) {
    p += 2; const id = line(), name = line(), creator = line(); u(4); const n = u(4), diff = u(1);
    const ct = u(1); if (ct === 2) { const l = u(8); cover = u8.slice(p, p + l); p += l; }
    if (u(1) === 1) { const l = u(8); audio = u8.slice(p, p + l); p += l; }
    for (let i = 0; i < n; i++) { const t = u(4) / 1000, [x, y] = pos(); notes.push({t, gx: x, gy: y}); }
    meta = {id, name, mappers: [creator], diff};
  } else if (ver === 2) {
    p += 4 + 20; u(4); u(4); const nm = u(4), diff = u(1); u(2); const hasA = u(1), hasC = u(1); u(1);
    u(8); u(8); const ao = u(8), al = u(8), co = u(8), cl = u(8), dO = u(8); u(8); const mO = u(8); u(8);
    const id = str(u(2)), name = str(u(2)), song = str(u(2)), mappers = []; for (let i = u(2); i > 0; i--) mappers.push(str(u(2)));
    if (hasA) audio = u8.slice(ao, ao + al); if (hasC) cover = u8.slice(co, co + cl);
    p = dO; const defs = []; for (let i = u(1); i > 0; i--) { const dn = str(u(2)), ty = []; for (let k = u(1); k > 0; k--) ty.push(u(1)); u(1); defs.push({dn, ty}); }
    const skip = t => { if (t === 7) pos(); else if (t >= 1 && t <= 6) p += [0, 1, 2, 4, 8, 4, 8][t]; else if (t === 8) p += u(4); else if (t === 9) p += u(2); else throw new Error('map de Rhythia d\'un format inconnu'); };
    p = mO; for (let i = 0; i < nm; i++) { const t = u(4) / 1000, d = defs[u(1)]; if (!d) throw new Error('map de Rhythia abîmée');
      if (d.dn === 'ssp_note' && d.ty[0] === 7) { const [x, y] = pos(); notes.push({t, gx: x, gy: y}); d.ty.slice(1).forEach(skip); } else d.ty.forEach(skip); }
    meta = {id, name: song || name, mappers, diff};
  } else throw new Error('map de Rhythia version ' + ver + ' : pas encore lue');
  notes.sort((a, b) => a.t - b.t);
  for (const n of notes) { n.gx = Math.min(2, Math.max(0, n.gx)); n.gy = Math.min(2, Math.max(0, n.gy)); }
  const ext = !audio ? '' : audio[0] === 0x4f && audio[1] === 0x67 ? 'ogg' : audio[0] === 0x52 && audio[1] === 0x49 ? 'wav' : audio[0] === 0x66 && audio[1] === 0x4c ? 'flac' : 'mp3';
  return {...meta, notes, audio, ext, cover};
}
