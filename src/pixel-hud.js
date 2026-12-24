// L'affichage en partie, en pixels : le texte avec son contour, la pause, « Perdu ». Le moteur natif dessine la même chose (orbe-moteur : look.rs, game.rs).
export const PX_F = '"Press Start 2P", "Pixelify Clair", Consolas, monospace';
// la police est faite sur 8 points : une taille arrondie à un multiple de 8 garde ses pixels nets. y : la ligne de base ; trait : false pour un texte sombre sur un fond clair
export function pxTxt(g, s, x, y, px, col, al = 'left', trait = true) {
  px = Math.max(1, Math.round(px / 8)) * 8; const o = px / 8; g.font = px + 'px ' + PX_F; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const w = g.measureText(s).width - o; x = Math.round(al === 'right' ? x - w : al === 'center' ? x - w / 2 : x); y = Math.round(y);
  if (trait) { g.fillStyle = 'rgba(8,5,15,.9)'; for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o]]) g.fillText(s, x + dx, y + dy); }
  g.fillStyle = col; g.fillText(s, x, y);
}
const mid = (g, s, x, y, px, col, trait) => pxTxt(g, s, x, y + Math.max(1, Math.round(px / 8)) * 3.5, px, col, 'center', trait);
// la vie en crans (hp null : pas de barre ; moitie : il faut finir au-dessus de la moitié), le score et la précision
export function pxHud(g, w, h, {score, acc, hp, moitie}) {
  const u = h / 900, p = Math.max(1, Math.round(h / 450)), bar = (c, x, y, bw, bh) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
  pxTxt(g, String(Math.round(score)).padStart(8, '0'), w - 20 * u, 46 * u, 27 * u, '#ffffff', 'right'); pxTxt(g, (acc * 100).toFixed(2) + ' %', w - 20 * u, 73 * u, 14 * u, '#8fdcc6', 'right'); if (hp == null) return;
  const n = Math.floor(w * .3 / (6 * p)), x0 = 9 * p, y0 = 9 * p, c = moitie ? (hp >= .5 ? '#8fdcc6' : '#c9a7ff') : hp >= .5 ? '#8fdcc6' : hp >= .25 ? '#efe4cf' : '#ff5a62';
  bar('rgba(8,5,15,.9)', x0 - 3 * p, y0 - 3 * p, n * 6 * p + 5 * p, 12 * p); bar('#2e2447', x0 - p, y0 - p, n * 6 * p + p, 8 * p);
  for (let i = 0; i < n; i++) { const x = x0 + i * 6 * p, on = i < Math.ceil(hp * n); bar(on ? c : '#120d1f', x, y0, 5 * p, 6 * p); if (on) { bar('rgba(255,255,255,.5)', x, y0, 5 * p, p); bar('rgba(0,0,0,.25)', x, y0 + 5 * p, 5 * p, p); } }
  if (moitie) bar('#ffffff', x0 + n * 3 * p - p, y0 - 3 * p, 2 * p, 12 * p);
}
// les boutons sont à (103 + 30 k) / 240 de la hauteur, larges de 140 / 240 : là où un clic les cherche (obMenuAt, menu_y du moteur)
export function pxPause(g, w, h, menu, titre, tr) {
  const u = h / 240, p = Math.max(1, Math.round(h / 450)), b = (c, x, y, bw, bh) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); }, bw = Math.min(w, 200 * u);
  b('rgba(8,5,15,.78)', 0, 0, w, h); b('rgba(18,14,28,.96)', w / 2 - bw / 2, 46 * u, bw, 138 * u); b('#b79cf0', w / 2 - bw / 2, 46 * u, bw, 2 * p); b('rgba(0,0,0,.5)', w / 2 - bw / 2, 184 * u, bw, 4 * p);
  mid(g, tr('Pause').toUpperCase(), w / 2, 62 * u, h * .045, '#ffffff'); mid(g, titre.length > 44 ? titre.slice(0, 43) + '…' : titre, w / 2, 78 * u, h * .0145, '#cfc4f4');
  ['Continuer', 'Recommencer', 'Quitter'].forEach((t, k) => { const on = menu === k, y = (103 + 30 * k) * u, x0 = w / 2 - 70 * u, y0 = y - 11 * u;
    b('#05040a', x0 - 2 * p, y0 - 2 * p, 140 * u + 4 * p, 22 * u + 6 * p); b(on ? '#8fdcc6' : '#2b2242', x0, y0, 140 * u, 22 * u); b(on ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.12)', x0, y0, 140 * u, 2 * p); b('rgba(0,0,0,.28)', x0, y0 + 22 * u - 2 * p, 140 * u, 2 * p);
    if (on) for (let q = 0; q < 4; q++) b('#06201a', x0 + 8 * u + q * 2 * p, y - (4 - q) * 2 * p, 2 * p, (4 - q) * 4 * p);
    mid(g, tr(t), w / 2, y, h * .0165, on ? '#06201a' : '#efe4cf', !on); });
}
// k : les secondes depuis la défaite ; part : où en était le morceau, de 0 à 1
export function pxPerdu(g, w, h, k, part, tr) {
  const p = Math.max(1, Math.round(h / 450)), a = Math.min(1, k / .25), e = 1 - (1 - Math.min(1, k / .35)) ** 3, bh = h * .24, b = (c, y, hh) => { g.fillStyle = c; g.fillRect(0, Math.round(y), w, Math.round(hh)); };
  g.globalAlpha = a; b('rgba(128,0,13,.3)', 0, h); b('rgba(13,3,9,.88)', h / 2 - bh / 2, bh); b('#ff5a6b', h / 2 - bh / 2, 2 * p); b('#ff5a6b', h / 2 + bh / 2 - 2 * p, 2 * p);
  mid(g, tr('Perdu').toUpperCase(), w / 2, h * .475 - (1 - e) * h * .1, h * .09, '#ff6b7a'); mid(g, Math.round(part * 100) + ' %', w / 2, h * .56, h * .022, '#efe4cf'); g.globalAlpha = 1;
}
