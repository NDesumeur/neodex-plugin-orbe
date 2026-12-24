// Les 100 morceaux de base d'Orbe : de vraies musiques libres, sans paroles. Le son de chacun (musiques/<f>.ogg dans le dépôt) est
// téléchargé à la première écoute puis gardé (rhLoadSong, orbe-musique.js) ; les notes sont tirées du son, comme pour tes musiques.
import { MORCEAUX } from './morceaux.js';
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const RH = {W: 240, H: 320, HIT: 284, LANES: 4, LW: 40, X0: 40, KEYS: [['d', 'ArrowLeft'], ['f', 'ArrowDown'], ['j', 'ArrowUp'], ['k', 'ArrowRight']], COLORS: ['#ff5ad9', '#7fe0ee', '#ffd07a', '#8ee8a0'],
  WIN: [[.045, 'PARFAIT', 300, '#ffd07a'], [.09, 'BIEN', 200, '#8ee8a0'], [.14, 'OK', 100, '#7fe0ee']]};
const RH_DIFFS = {facile: 'Facile', normal: 'Normal', difficile: 'Difficile', expert: 'Expert'};
// [numéro, fichier, titre, auteur, style, BPM, durée, étoiles des 4 niveaux, licence, site] ; numéros à partir de 2000 : jamais ceux d'un ancien morceau, dont les scores restent à part
const RH_SONGS = MORCEAUX.map(([id, f, name, artist, style, bpm, len, st, lic, site]) => ({id, f, name, artist, style, bpm, len, st, lic, site}));
const RH_SONG_AT = id => RH_SONGS.findIndex(s => s.id === id);  // le rang dans la liste (-1 : morceau retiré)
console.assert(RH_SONGS.length === 100 && ['id', 'f', 'name', 'len'].every(k => new Set(RH_SONGS.map(s => s[k])).size === 100) && RH_SONGS.every(s => s.id >= 2000 && /^[\w-]+$/.test(s.f) && s.st.length === 4) && new Set(RH_SONGS.map(s => s.style)).size >= 20, 'orbe : 100 morceaux variés');

export { seeded, RH, RH_SONGS, RH_SONG_AT, RH_DIFFS };
