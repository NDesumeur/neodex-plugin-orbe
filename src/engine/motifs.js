// Le vocabulaire des motifs de chaque jeu d'origine : K, ce que les notes suivantes voient d'un choix y (enc)
export const VOC = {
  mania: {K: 8, enc(y, E, p) { let v = y + 1; for (let l = 0; l < 4; l++) { const c = v % 3; v = (v - c) / 3; E[p + l] = c ? 1 : 0; E[p + 4 + l] = c === 2 ? 1 : 0; } }},  // 4 colonnes : rien, frappe ou tenue
  taiko: {K: 3, enc(y, E, p) { E[p] = y & 1; E[p + 1] = 1 - (y & 1); E[p + 2] = y >> 1; }},  // kat, don, grosse note
  catch: {K: 8, enc(y, E, p) { if (y >= 0) { E[p + (y >> 2)] = 1; E[p + 4 + (y & 3)] = 1; } }},  // la place de départ et celle d'arrivée
  rhythia: {K: 6, enc(y, E, p) { E[p + y % 3] = 1; E[p + 3 + (y / 3 | 0)] = 1; }},  // la case de la grille
  muse: {K: 4, enc(y, E, p) { const v = y + 1; E[p] = v & 1; E[p + 1] = v >> 1; E[p + 2] = v === 3 ? 1 : 0; }},  // en l'air, au sol, les deux
  saber: {K: 9, enc(y, E, p) { E[p + y] = 1; }},  // huit directions, et l'anneau
};
