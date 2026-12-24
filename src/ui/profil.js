// La page de profil, comme sur osu! : pour le mode choisi en haut, ton rang (dans Orbe et dans le monde), tes chiffres, tes pp des 30 derniers jours
// et tes 100 meilleures performances, chacune avec son poids. Un clic sur une ligne ouvre la map.
import { MODES } from './icons.js';

export const resDe = k => String(k).replace(/#[a-z]+$/, '').replace(/~.*$/, '');  // la clé d'une partie sans son mode ni sa variante : celle de la map
console.assert(resDe('rh12facile#cavale') === 'rh12facile' && resDe('osu5|Hard~2-Flow') === 'osu5|Hard', 'resDe');
export function makePage({h, txt, api, num, colOf, pic, trouve, choisir, retour, voir, ICON}) {
  let tour = 0;
  return (box, mode, jeu) => {  // mode « tous » : le profil global ; jeu : le mode choisi en haut
    const tout = mode === 'tous';
    const T = ++tour, P = api.profil(mode), R = api.rank(P.pp), M = tout ? {name: 'Tous les jeux', icon: ICON.stats} : MODES.find(x => x.id === mode), nom = api.me();
    const carte = h('div', 'pCarte'), tete = h('div', 'pTete'), av = h('div', 'pAv'), img = pic();
    if (img) av.style.backgroundImage = 'url("' + img.replace(/"/g, '%22') + '")'; else av.textContent = (nom[0] || '?').toUpperCase();
    const id = h('div'), rg = h('div', 'pRang'); rg.style.setProperty('--k', R.col); if (!tout) rg.append(api.badge(R.col, Math.min(3, 1 + (R.i >> 1))), txt('b', '', R.name));
    const lm = h('div', 'pMode', M.icon + '<span></span>'); lm.lastChild.textContent = M.name; lm.style.setProperty('--mc', colOf(mode)); id.append(txt('b', 'pNom', nom), lm, rg); tete.append(av, id);
    const gros = h('div', 'pGros'), monde = txt('b', '', '…'), dit = txt('small', '', 'Classement mondial'); { const a = h('div'), b = h('div'); a.append(monde, dit); b.append(txt('b', '', num(P.pp)), txt('small', '', 'pp')); gros.append(a, b); }
    // le chemin jusqu'au rang suivant
    const pas = h('div', 'pPas', '<i><b></b></i>'), f = R.next ? (P.pp - R.lo) / (R.next[0] - R.lo) : 1; pas.querySelector('b').style.width = Math.round(f * 100) + '%';
    pas.append(...(R.next ? [txt('span', '', R.next[1]), txt('em', '', num(R.next[0]) + ' pp')] : [txt('span', '', 'Rang le plus haut')]));
    const faits = h('div', 'pFaits'), fait = (k, v) => { const d = h('div'); d.append(txt('span', '', k), txt('b', '', v)); faits.append(d); }, H = Math.floor(P.temps / 3600);
    fait('Précision', P.acc.toFixed(2) + ' %'); fait('Parties', num(P.parties)); fait('Temps de jeu', H + ' h ' + String(Math.floor(P.temps % 3600 / 60)).padStart(2, '0')); fait('Meilleur combo', num(P.combo) + 'x'); fait('Score total', num(P.score));
    const notes = h('div', 'pNotes'); for (const g of ['SS', 'S', 'A', 'B', 'C']) { const d = h('div'); d.append(txt('span', 'gr gr' + g, g), txt('b', '', num(P.notes[g] || 0))); notes.append(d); }
    const ong = h('div', 'lbTabs'); for (const [m, t] of [[jeu, MODES.find(x => x.id === jeu).name], ['tous', 'Tous les jeux']]) { const b = txt('button', m === mode ? 'on' : '', t); b.onclick = () => voir(m); ong.append(b); }
    carte.append(ong, tete, gros, ...(tout ? [] : [pas]), faits, notes);  // les paliers (Bronze, Argent…) sont ceux d'un jeu
    if (P.courbe) { const c = h('div', 'pCourbe'); c.append(txt('small', '', 'Tes pp, 30 derniers jours'), P.courbe); carte.append(c); }
    const droite = h('div', 'pListe'), titre = h('div', 'pTitre'), L = tout ? [] : P.L.slice(0, 100), lignes = h('div', 'pLignes'), rangs = []; titre.append(txt('b', '', tout ? 'Tes pp, jeu par jeu' : 'Meilleures performances'), txt('span', '', tout ? num(P.pp) + ' pp' : L.length + ' / 100'));
    // le profil global : une ligne par jeu, sa part du total et ton rang mondial ; un clic ouvre son profil
    if (tout) for (const p of P.jeux) {
      const X = MODES.find(x => x.id === p.id), l = h('button', 'pL pJ'), t = h('div', 'pLt'), v = h('div', 'pLv'), s = h('small'), part = P.pp ? p.pp / P.pp : 0, r = txt('span', 'pA', '—'); l.style.setProperty('--w', Math.round(part * 100) + '%'); l.style.setProperty('--mc', colOf(p.id));
      s.append(...(p.parties ? [txt('span', '', num(p.parties) + (p.parties > 1 ? ' parties' : ' partie')), txt('span', '', p.acc.toFixed(2) + ' %')] : [txt('span', '', 'Pas encore joué')])); t.append(txt('b', '', X.name), s); v.append(txt('b', '', num(p.pp) + ' pp'), txt('small', '', Math.round(part * 100) + ' %'));
      l.append(h('i', 'pI', X.icon), t, r, v); l.onclick = () => voir(p.id); lignes.append(l); rangs.push([p.id, r]);
    }
    L.forEach((p, i) => {
      const d = trouve(p.k), l = h(d ? 'button' : 'div', 'pL'), t = h('div', 'pLt'), v = h('div', 'pLv'), poids = .95 ** i; l.style.setProperty('--w', Math.round(poids * 100) + '%');
      const n = String(p.n), s = h('small'); s.append(txt('span', 'pD', p.df), txt('span', '', (p.st || 0).toFixed(2) + ' ★'), txt('span', '', new Date(p.d).toLocaleDateString())); if (p.m) s.append(txt('span', 'pM', p.m.match(/../g).join(' ')));
      t.append(txt('b', '', n.replace(' [' + p.df + ']', '')), s); v.append(txt('b', '', num(p.pp) + ' pp'), txt('small', '', Math.round(poids * 100) + ' % · ' + num(p.pp * poids) + ' pp'));
      l.append(txt('i', 'pN', String(i + 1)), txt('span', 'gr gr' + p.g, p.g), t, txt('span', 'pA', p.a.toFixed(2) + ' %'), v);
      if (d) l.onclick = () => choisir(d); else l.title = 'Cette map n\'est plus dans Orbe'; lignes.append(l);
    });
    if (!L.length && !tout) lignes.append(txt('div', 'lbNone', 'Finis une map dans ce mode : tes meilleures performances s\'afficheront ici.'));
    droite.append(titre, lignes);
    const ft = h('div', 'ft'), b = h('button', 'btn main px', ICON.back + '<span>Retour</span>'); b.onclick = retour; ft.append(b);
    box.replaceChildren(carte, droite, ft);
    // le rang mondial arrive après : la page n'attend pas le serveur
    api.monde(mode).then(r => { if (T !== tour) return; monde.textContent = r > 0 ? '#' + num(r) : '—'; if (typeof r === 'string') dit.textContent = r; else for (const [m, e] of rangs) api.monde(m).then(q => { if (q > 0) e.textContent = '#' + num(q); }); });  // les rangs des jeux après le premier : NeoDex les a gardés, une seule requête
  };
}
