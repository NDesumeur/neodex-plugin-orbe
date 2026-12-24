// Les images de Titan : le gardien de glace et ses trois adversaires, leurs pays (auteurs : README.md, outil : tools/images.py), et les petits signes.
import { cv, F, outline } from './art-outils.js';
import { issue } from './m-titan.js';
import * as IM from './img-titan.js';
import { lire, effets } from './images.js';
export default function () {
  const A = lire(IM);
  // les signes : un bouclier (il attaque), un impact (à découvert), un éclair de charge (il est fermé) ; et la rune à frapper
  const spr = (s, pal) => { const R = s.split('|'), c = cv(R[0].length, R.length), g = c.getContext('2d'); R.forEach((l, y) => [...l].forEach((ch, x) => { if (pal[ch]) F(g, x, y, 1, 1, pal[ch]); })); return c; };
  A.sign = [spr('aaaaaaaaa|abbbbbbba|abbbabbba|abbaaabba|abbbabbba|.abbabba.|.abbbbba.|..abbba..|...aba...', {a: '#b79cf0', b: '#4a3a78'}), spr('....a....|.a..a..a.|..a.b.a..|...bbb...|aabbbbbaa|...bbb...|..a.b.a..|.a..a..a.|....a....', {a: '#ffb27a', b: '#fff0e0'}), spr('.....aa..|....aa...|...aa....|..aaaaaa.|.bbbbaa..|....aa...|...aa....|..aa.....|..a......', {a: '#8fdcc6', b: '#e0fff4'})];
  A.rune = [outline(spr('...aaaa...|..abbbba..|.abbccbba.|abbccccbba|abcccccdba|abcccccdba|abbccccdba|.abbccdba.|..abdddb..|...aaaa...', {a: '#8a7a98', b: '#efe4cf', c: '#fffaf0', d: '#c8b8b8'}), '#140f20')];
  effets(A, ['hit_flash', 'explosion_cartoon', 'hit_sparks', 'slash_heavy', 'parry_flash', 'collect_inward', 'explosion_large']);
  return A;
}
{ // contrôles des règles (ici et pas dans m-titan.js : le moteur natif n'a pas de console) : le bon choix ne coûte jamais rien, une attaque sans parade touche toujours, la charge pleine brise une attaque
  const ok = (it, a, ch = 0) => issue(it, a, 1, ch).k;
  console.assert(ok('A', 0) === 0 && ok('O', 1) === 0 && ok('N', 2) === 0 && ok('A', 1) === 2 && ok('A', 2) === 2 && ok('A', 1, 2) === 0 && issue('O', 1, 1, 2).dmg === 3 && issue('N', 2, 1, 2).ch === 2 && issue('A', -1, 0, 1).hurt, 'Titan : issue');
}
