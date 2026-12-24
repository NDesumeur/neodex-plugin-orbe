// Demander un niveau au fil de calcul (niveaux-fil.js) ; rend null quand il n'est pas là ou se trompe : l'ancien générateur (obChart) prend le relais
import filTxt from 'niveaux-texte';

let fil = null, n = 0; const att = new Map(), faits = new Map();
export async function niveauDe(cle, gm, a, diff, mods, err = () => {}) {
  if (!a.fx || fil === false) return null;
  const M = ['SP', 'ML'].filter(m => gm === 'orbites' && mods.has(m)), k = [cle, gm, diff, ...M].join('|'); if (faits.has(k)) return structuredClone(faits.get(k));
  try {
    if (!fil) { fil = new Worker(URL.createObjectURL(new Blob([filTxt], {type: 'text/javascript'}))); const rate = e => { err(e); fil = false; for (const f of att.values()) f(null); att.clear(); };
      fil.onmessage = ({data: d}) => { if (d.err) err(new Error(d.err)); att.get(d.id)?.(d.notes || null); att.delete(d.id); }; fil.onerror = e => rate(new Error('fil des niveaux : ' + (e.message || 'arrêté'))); }
    const {peaks, rms, fps, len, bpm, beat, beat0, fx, lv} = a, id = ++n;
    const notes = await new Promise(ok => { att.set(id, ok); fil.postMessage({id, gm, a: {peaks, rms, fps, len, bpm, beat, beat0, fx, lv}, diff, mods: M, graine: 0}); });
    if (notes?.length) { faits.set(k, notes); if (faits.size > 30) faits.delete(faits.keys().next().value); return structuredClone(notes); }  // une copie : les mods retournent les glissières sur place
  } catch (e) { err(e); fil = false; }
  return null;
}
