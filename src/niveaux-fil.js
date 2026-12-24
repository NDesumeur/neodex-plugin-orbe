// Le calcul des niveaux, dans son propre fil (un worker assemblé par tools/build.js) : le menu ne s'arrête jamais pendant ce temps.
import { niveau } from './niveaux.js';
onmessage = ({data: {id, gm, a, diff, mods, graine}}) => {
  try { postMessage({id, notes: niveau(gm, a, diff, {on: m => mods.includes(m), graine})}); } catch (e) { postMessage({id, err: String(e?.stack || e)}); }
};
