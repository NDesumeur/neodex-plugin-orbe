// Orbe 1.6 : les écrans, disposés et menés comme ceux d'osu!lazer (menu principal, barre du haut, choix des maps, mods, résultats, réglages),
// habillés en pixel avec le style de NeoDex. Le jeu lui-même vient encore de src/legacy.js, par l'objet api (ctx.obApi).
import { artChauffe } from '../jeux/art.js';
import CSS from './style.css';
import { ICON, MODES } from './icons.js';
import { VOIES, voieSetId, MODE_SETS, KEY_ACTS, TAIKO_BASE, bindKeys, keyName } from '../voies.js';
import { MODES as JEUX } from '../jeux/modes-liste.js';
import { MANIA_KEYS } from '../modes.js';
import { makeScene, makeHome, illus, PAL } from './scene.js';
import { makeEclipse, N as LN } from './eclipse.js';
import { makeFond, makeLueur } from './fond.js';
import { sortes, consignes, densite, bilan } from './fiche.js';
import { makePage, resDe } from './profil.js';
import { MODE_MODS } from '../mods-modes.js';
import { makeDemo } from './demo.js';

// les mods rangés comme dans osu!lazer
const GROUPS = [['Réduction', '#efe4cf', ['EZ', 'NF', 'HT', 'DC']], ['Augmentation', '#8fdcc6', ['HR', 'SD', 'PF', 'DT', 'NC', 'HD', 'TC', 'FL', 'BL', 'ST', 'AC']],
  ['Conversion', '#b79cf0', ['TP', 'DA', 'CL', 'RD', 'MR', 'AL', 'SG']], ['Automatisation', '#9c92a8', ['AT', 'CN', 'RX', 'AP', 'SO']],
  ['Amusants', '#e8a0c8', ['TR', 'WG', 'SI', 'GR', 'DF', 'WU', 'WD', 'BR', 'AD', 'MU', 'NS', 'MG', 'RP', 'AS', 'FR', 'BU', 'SY', 'DP', 'BM']], ['Système', '#8fc4b0', ['TD']]];
const MOD_COL = {...Object.fromEntries(Object.values(MODE_MODS).flat().map(m => [m[0], '#e8a0c8'])), ...Object.fromEntries(GROUPS.flatMap(([, c, L]) => L.map(m => [m, c])))};
const SRC_NAME = {jeu: 'Morceaux d\'Orbe', mine: 'Tes musiques', osu: 'Maps osu!'};
// les tris et les groupes d'osu! lazer (les collections et les favoris n'existent pas dans Orbe)
// les images du skin osu! choisi, pour les menus : les icônes des mods et les notes
const MOD_IMG = {EZ: 'easy', NF: 'nofail', HT: 'halftime', HR: 'hardrock', SD: 'suddendeath', PF: 'perfect', DT: 'doubletime', NC: 'nightcore', HD: 'hidden', FL: 'flashlight', RX: 'relax', AP: 'relax2', AT: 'autoplay', SO: 'spunout', CN: 'cinema', TP: 'target', RD: 'random', MR: 'mirror', TD: 'touchdevice'};
const skinPic = (u, alt) => { const i = document.createElement('img'); i.src = u; i.alt = alt; i.className = 'skP'; return i; };
const SORTS = [['artist', 'Artiste'], ['creator', 'Auteur'], ['bpm', 'BPM'], ['added', 'Date d\'ajout'], ['rk', 'Date de classement'], ['sm', 'Date d\'envoi'], ['st', 'Difficulté'], ['played', 'Dernière partie'], ['len', 'Durée'], ['grade', 'Note obtenue'], ['source', 'Source'], ['title', 'Titre']];
const GROUPS_L = [['', 'Aucun'], ['artist', 'Artiste'], ['creator', 'Auteur'], ['bpm', 'BPM'], ['added', 'Date d\'ajout'], ['rk', 'Date de classement'], ['st', 'Difficulté'], ['played', 'Dernière partie'], ['len', 'Durée'], ['mine', 'Mes maps'], ['grade', 'Note obtenue'], ['status', 'Statut'], ['source', 'Source'], ['title', 'Titre']];
const STATUS_NAME = {jeu: 'Morceaux d\'Orbe', mine: 'Tes musiques', ranked: 'Classées', approved: 'Approuvées', qualified: 'Qualifiées', loved: 'Aimées', pending: 'En attente', wip: 'En cours', graveyard: 'Abandonnées', local: 'Pas envoyées sur osu!'};
// les dates comme osu! lazer : aujourd'hui, hier, cette semaine, ce mois-ci, il y a n mois, il y a plus d'un an
const DAY = 864e5, ago = t => { if (!t) return [99, ''];  const d = (Date.now() - t) / DAY; return d < 1 ? [0, 'Aujourd\'hui'] : d < 2 ? [1, 'Hier'] : d < 7 ? [2, 'Cette semaine'] : d < 30 ? [3, 'Ce mois-ci'] : d < 365 ? [3 + Math.floor(d / 30), 'Il y a ' + Math.floor(d / 30) + ' mois'] : [20, 'Il y a plus d\'un an']; };
const letter = t => { const c = (t || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0]?.toUpperCase() || ''; return /[A-Z]/.test(c) ? c : /[0-9]/.test(c) ? '0-9' : 'Autres'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const goldOf = st => PAL.gold[clamp(Math.round(1 + (st || 0) / 7 * 4), 1, 5)];
const hashStr = t => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const num = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function makeUi(ctx, api) {
  const view = ctx.view, host = ctx.host;
  host.addStyle(CSS);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const txt = (tag, cls, t) => { const e = h(tag, cls); e.textContent = t; return e; };
  const root = h('div', 'ob6'); view.append(root);
  // le style de NeoDex, recopié dans chaque plugin, a des règles « body:has(…) » pour sa propre fenêtre : ici elles ne servent à rien et font recalculer toute la page à chaque carte ajoutée (40 ms)
  for (const s of document.styleSheets) try { for (let i = s.cssRules.length; i--;) if (/(html|body)[^ ,>]*:has\(/.test(s.cssRules[i].selectorText || '')) s.deleteRule(i); } catch {}
  { const u = api.node('obUiScale'), z = () => { root.style.zoom = String((+u?.value || 100) / 100); }; u?.addEventListener('input', z); u?.addEventListener('change', z); setTimeout(z); }  // la taille de l'interface (lazer : « UI scaling »)
  // la profondeur : le décor seul bouge, une fois par image au plus (pas de style posé sur toute l'interface à chaque mouvement)
  let pxE = null; root.addEventListener('pointermove', e => { if (screen !== 'menu') { if (fond) api.node('obParallax')?.value !== '0' ? fond.aim((e.clientX / innerWidth - .5) * .016, (.5 - e.clientY / innerHeight) * .012) : fond.aim(0, 0); return; } if (pxE) { pxE = pxE && e; return; } pxE = e; requestAnimationFrame(() => { const sc = root.querySelector('.scene'), on = api.node('obParallax')?.value !== '0' && screen === 'menu'; if (sc) sc.style.transform = on ? 'translate(' + ((pxE.clientX / innerWidth - .5) * -12).toFixed(1) + 'px,' + ((pxE.clientY / innerHeight - .5) * -8).toFixed(1) + 'px) scale(1.02)' : ''; pxE = null; }); });
  // les bords des barres et des pochettes se défont en pixels (trame de Bayer, points de 3 px) au lieu d'un trait ou d'un dégradé lisse
  { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], tr = (n, vert) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = (vert ? 4 : n) * 3; c.height = (vert ? n : 4) * 3; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) if ((i + .5) / n > (B[(i & 3) * 4 + j] + .5) / 16) vert ? g.fillRect(j * 3, i * 3, 3, 3) : g.fillRect(i * 3, j * 3, 3, 3); return 'url(' + c.toDataURL() + ')'; };
    root.style.setProperty('--trV', tr(8, true)); root.style.setProperty('--trG', tr(60, true)); root.style.setProperty('--trH', tr(90, false)); }
  const repaint = [];  // l'ancien Orbe remet les valeurs enregistrées après la création du panneau : tout est repeint à l'ouverture
  // la vue ne défile jamais : un champ qui prend le curseur (même pendant qu'un panneau glisse) ne décale plus tout l'écran
  const unscroll = () => { if (root.scrollTop || root.scrollLeft) root.scrollTop = root.scrollLeft = 0; const d = document.scrollingElement; if (d && (d.scrollTop || d.scrollLeft)) d.scrollTop = d.scrollLeft = 0; };
  root.addEventListener('scroll', unscroll, true); addEventListener('scroll', unscroll, true);
  document.documentElement.style.overflow = 'hidden';

  // ---------- le fond, la barre du haut ----------
  const scv = h('canvas', 'scene'), bgImg = h('div', 'bgImg'); bgImg.hidden = true; const hcv = h('canvas', 'home'); root.append(scv, bgImg, hcv, h('div', 'dim')); const home = makeHome(hcv), fond = makeFond(scv);
  let scene = fond; if (!fond) { const c = h('canvas', 'scene'); scv.replaceWith(c); scene = makeScene(c, bgImg); }  // pas de WebGL2 : l'ancien fond
  const lcv = h('canvas', 'lueur'), lueur = fond && makeLueur(lcv); if (lueur) root.append(lcv); root.classList.toggle('gl', !!fond);  // l'accueil a son propre décor
  const songKey = s => s.src + ':' + s.song, bgOf = (s, d) => (d || s.diffs?.[0])?.bgf || '';
  let bgTok = 0;
  const setBg = (s, d) => { const f = bgOf(s, d), k = f || songKey(s), t = ++bgTok; if (s.src === 'osu') api.bgUrl(f).then(u => { if (t === bgTok) scene.set(u ? {key: k, url: u} : {key: k, theme: api.theme(s.len), seed: hashStr(k)}); }); else scene.set({key: k, theme: api.theme(s.len), seed: hashStr(k)}); };
  // l'image d'une carte : celle de la map osu!, sinon l'illustration de son thème (faite une fois par morceau)
  const covers = new Map();
  const coverOf = (s, d) => { const f = bgOf(s, d), k = f || songKey(s); if (!covers.has(k)) covers.set(k, s.src === 'osu' ? api.bgUrl(f).then(u => u ? {u, pix: false} : null) : Promise.resolve({u: illus(api.theme(s.len), hashStr(k)).img.toDataURL(), pix: true})); return covers.get(k); };
  const putCover = (el, s, d) => coverOf(s, d).then(c => { if (!c) return; el.style.backgroundImage = 'url("' + c.u + '")'; el.classList.toggle('pix', c.pix); });

  const tb = h('div', 'tb'); root.append(tb);
  const tbBtn = (icon, tip, fn) => { const b = h('button', 'tbB', icon + `<span class="tip">${tip}</span>`); b.setAttribute('aria-label', tip); b.onclick = fn; tb.append(b); return b; };
  tbBtn(ICON.gear, 'Réglages', () => toggleSide('set'));
  tbBtn(ICON.home, 'Menu principal', () => goMenu());
  const modesEl = h('div', 'modes'); tb.append(modesEl);
  let mode = api.mode?.() || 'orbe'; const modeName = () => MODES.find(x => x.id === mode)?.name || 'Orbe';
  // le mode a pu changer tout seul (une map de Tambour ou de Rythme choisie) : les boutons suivent
  const colOf = m => VOIES[m]?.col || {touches: '#8ab8ff', tambour: '#ffb27a'}[m] || '#b79cf0', tint = () => [modesEl, root.querySelector('.wMode')].forEach(e => e?.style.setProperty('--mc', colOf(mode)));  // la couleur du mode, seulement là où elle sert : posée sur toute la page, elle en refaisait tous les styles
  const syncMode = () => { const m = api.mode?.(); if (!m || m === mode) return; mode = m; tint(); modesEl.querySelectorAll('.modeB').forEach(x => x.classList.toggle('on', x.dataset.m === m)); showMe(); showMods(); };
  for (const M of MODES) {
    const b = h('button', 'modeB' + (M.ready ? '' : ' soon') + (M.id === mode ? ' on' : ''), M.icon + `<b>${M.name}</b><span class="tip"></span>`); b.dataset.m = M.id; b.style.setProperty('--k', colOf(M.id));
    b.setAttribute('aria-label', M.name); b.onpointerenter = () => M.ready && artChauffe(M.id);  /* ses dessins, préparés dès le survol */ b.onclick = () => { if (!M.ready || mode === M.id && !(tous && screen === 'prof')) return; tous = false; mode = M.id; tint(); modesEl.querySelectorAll('.modeB').forEach(x => x.classList.toggle('on', x === b)); api.setMode?.(mode); showMe(); showMods(); if (screen === 'sel') refilter(); if (screen === 'prof') profil(); };  // chaque mode a ses maps, son catalogue et ses mods
    modesEl.append(b);
  }
  tint(); tb.append(h('div', 'tbSp'));
  const np = h('div', 'np', ICON.note + '<span></span>'), me = h('button', 'me', '<div class="av"></div><div><b></b><small></small></div>'), clk = h('div', 'clk');
  tb.append(np, me, clk);
  // ton image de profil NeoDex (celle du bouton du haut) ; les NeoDex d'avant 3.5.2.4 ne la donnent pas : elle est lue là où NeoDex la garde
  const myPic = () => document.querySelector('#bProfil .cpPic')?.src || ctx.host?.pref?.('amiPic') || '';  // ton image de profil : celle du bouton du haut de NeoDex (ton image choisie, sinon ton icône)
  const showMe = () => { const n = api.me(), P = api.profile(mode), R = api.rank(P.pp);
    for (const b of modesEl.querySelectorAll('.modeB')) { const M = MODES.find(x => x.id === b.dataset.m); b.querySelector('.tip').textContent = M.name + ' · ' + num(api.profile(M.id).pp) + ' pp' + (M.ready ? '' : ' · bientôt dans Orbe'); } const av = me.querySelector('.av'), pic = myPic(); av.dataset.pic = pic; av.textContent = pic ? '' : (n[0] || '?').toUpperCase(); av.style.backgroundImage = pic ? 'url("' + pic.replace(/"/g, '%22') + '")' : ''; av.classList.toggle('pic', !!pic); me.querySelector('b').textContent = n; me.querySelector('small').textContent = num(P.pp) + ' pp · ' + R.name; };

  // ---------- les écrans ----------
  const scr = {}; for (const k of ['menu', 'sel', 'load', 'res', 'prof']) { scr[k] = h('div', 'scr ' + k); root.append(scr[k]); }
  let screen = 'menu';
  const show = k => { screen = k; root.dataset.ecran = k; for (const [n, e] of Object.entries(scr)) e.classList.toggle('on', n === k); tb.classList.toggle('off', false); if (k === 'sel') { mesure(); rebuild(); const d0 = sel || curDiff(); if (d0) { pick(d0); scrollCur = scrollTgt; } refreshWedge(true); } kick(); };

  // ---------- le profil : un clic sur ton nom, en haut à droite ----------
  let avant = 'menu'; const page = makePage({h, txt, api, num, colOf, pic: myPic, ICON, trouve: k => (sets.length ? sets : sets = buildSets()).flatMap(s => s.diffs).find(d => resDe(d.res) === resDe(k)), choisir: d => { search.value = ''; show('sel'); refilter(); pick(d); }, retour: () => show(avant), voir: m => { tous = m === 'tous'; if (tous || m === mode) return profil(); modesEl.querySelector('[data-m=' + m + ']').click(); }});
  let tous = false; const profil = () => page(scr.prof, tous ? 'tous' : mode, mode);  // tous : le profil global
  me.setAttribute('aria-label', 'Ton profil'); me.onclick = () => { me.blur(); if (screen === 'prof') return show(avant); if (screen === 'load' || screen === 'play') return; closeSide(); modsOpen(false); closeImp(); avant = screen === 'res' ? 'sel' : screen; show('prof'); profil(); };

  // ---------- le menu principal ----------
  const M = scr.menu, logoW = h('div', 'logoW'), logo = h('div', 'logo', `<canvas width="${LN}" height="${LN}"></canvas><span>ORBE</span>`);
  logo.setAttribute('role', 'button'); logo.setAttribute('aria-label', 'Orbe : ouvrir le menu'); logoW.append(logo);
  const logoDraw = makeEclipse(logo.firstChild.getContext('2d'));
  const mBar = h('div', 'mBar'); M.append(logoW, txt('div', 'logoHint', 'Clique sur l\'orbe ou appuie sur Entrée'), mBar);
  const LEVELS = {
    root: [['Jouer', ICON.play, '#8fdcc6', () => setLevel('play')], ['Importer', ICON.browse, '#efe4cf', () => openImp()], ['Réglages', ICON.gear, '#efe4cf', () => toggleSide('set')]],
    play: [['Solo', ICON.solo, '#8fdcc6', () => show('sel')], ['Retour', ICON.back, '#9c92a8', () => setLevel('root')]],
  };
  let level = 'root', kb = -1;
  const setLevel = L => { level = L; kb = -1; mBar.replaceChildren(...LEVELS[L].map(([t, ic, c, fn], i) => { const b = h('button', 'mB px', ic + `<span>${t}</span>`); b.style.setProperty('--k', c); b.style.transitionDelay = (i * 40) + 'ms'; b.onclick = fn; return b; })); };
  const openMenu = on => { M.classList.toggle('open', on); if (!on) setLevel('root'); };
  logo.onclick = () => { if (!M.classList.contains('open')) openMenu(true); else setLevel('play'); };
  setLevel('root');
  const goMenu = () => { closeSide(); modsOpen(false); show('menu'); };

  // ---------- le choix des maps ----------
  const S = scr.sel;
  S.innerHTML = `<div class="left"><div class="wedge px"><div><div class="wCov"><canvas class="wDemo"></canvas></div><div class="wMode"></div><div class="wStar"></div><div class="wBody"><div class="wTitle"></div><div class="wArt"></div><div class="wDens" title="Les moments chargés de la map : clique pour écouter à partir de là"><canvas width="285" height="28"></canvas><i></i></div><div class="wDiff"></div><div class="wStats"></div><div class="wBars"></div><div class="wColl"><button class="btn px wCollB" type="button"><span>Collections</span></button><div class="collPop px" hidden></div></div></div></div></div>
    <div class="lb"><div class="lbTabs"><b data-lb="all">Mes scores</b><b data-lb="mods">Avec ces mods</b></div><div class="lbList"></div></div></div>
    <div class="right"><div class="car"></div><div class="filt"><div class="srch">${ICON.browse}<input type="search" placeholder="Tape pour chercher une map…" aria-label="Chercher une map" title="Comme dans lazer : stars>4 ar>=9 cs<5 od>8 hp<6 bpm<180 length<2:30 notes>500 creator=nom artist=nom status=ranked"><span class="fCount"></span></div>
      <div class="fRow"><label>Trier <select class="dd" data-k="sort">${SORTS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label>Grouper <select class="dd" data-k="group">${GROUPS_L.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><label>Collection <select class="dd" data-k="coll"><option value="">Toutes</option></select></label></div>
      <div class="fRow fStar"><span>Étoiles</span><input type="range" class="sMin" min="0" max="12" step="0.1" aria-label="Étoiles au moins"><input type="range" class="sMax" min="0" max="12" step="0.1" aria-label="Étoiles au plus"><b class="sRng"></b></div></div></div>
    <div class="modsP px"><h3>Mods</h3><p>Ils changent la partie ; le multiplicateur s'applique aux points.</p><div class="mCols"></div></div>
    <div class="ft"><button class="btn main px backB">${ICON.back}<span>Retour</span></button><button class="btn px" data-f="mods" style="--k:#b79cf0">${ICON.mods}<span>Mods</span><kbd>F1</kbd></button>
      <button class="btn px" data-f="rand" style="--k:#8fdcc6">${ICON.dice}<span>Au hasard</span><kbd>F2</kbd></button><button class="btn px" data-f="imp" style="--k:#ffb27a">${ICON.browse}<span>Importer</span><kbd>F4</kbd></button><button class="btn px" data-f="opt" style="--k:#efe4cf">${ICON.options}<span>Réglages</span><kbd>F3</kbd></button><button class="btn px" data-f="tuto" style="--k:#ffa8d0">${ICON.train}<span>Tutoriel</span></button>
      <div class="ftMods"></div><div class="ftMul">Points <b>×1.00</b></div></div><button class="orbB" type="button" aria-label="Jouer la map"><canvas width="${LN}" height="${LN}"></canvas><b>Jouer</b></button>`;
  const q = s => S.querySelector(s), car = q('.car'), search = q('.srch input'), filt = q('.filt'), prefs = {sort: 'title', group: '', ...api.liste()};  // gardés dans les données d'Orbe (sauvegardées par NeoDex), même dans le bac à sable
  const collSel = q('.dd[data-k=coll]'), collFill = () => { const v = prefs.coll || ''; collSel.replaceChildren(new Option('Toutes', ''), ...Object.keys(api.coll()).sort().map(n => new Option(n, n))); collSel.value = api.coll()[v] ? v : ''; };
  collFill();
  // les étoiles, comme le curseur double de lazer : de … à … (12 : sans limite)
  const sMin = q('.sMin'), sMax = q('.sMax'), sRng = q('.sRng'), sPaint = () => { sRng.textContent = (+sMin.value).toFixed(1) + ' à ' + (+sMax.value >= 12 ? '∞' : (+sMax.value).toFixed(1)) + ' ★'; q('.fStar').style.setProperty('--a', +sMin.value / 12); q('.fStar').style.setProperty('--b', +sMax.value / 12); };
  sMin.value = prefs.smin ?? 0; sMax.value = prefs.smax ?? 12; sPaint();
  for (const [i, k] of [[sMin, 'smin'], [sMax, 'smax']]) { i.oninput = () => { if (+sMin.value > +sMax.value) (i === sMin ? sMax : sMin).value = i.value; sPaint(); }; i.onchange = () => { prefs.smin = +sMin.value; prefs.smax = +sMax.value; api.liste(prefs); i.blur(); refilter(); }; }
  S.querySelectorAll('.dd').forEach(d => { d.value = prefs[d.dataset.k] ?? ''; d.onchange = () => { prefs[d.dataset.k] = d.value; api.liste(prefs); d.blur(); refilter(); }; });
  // les menus déroulants dessinés par Orbe (le <select> reste caché derrière : il garde la valeur)
  S.querySelectorAll('.dd').forEach(d => mkDD(d));
  let sTimer = 0; search.addEventListener('input', () => { clearTimeout(sTimer); sTimer = setTimeout(() => { refilter(); }, 120); });
  q('.backB').onclick = () => goMenu(); q('.orbB').onclick = () => play(); const orbB = q('.orbB'); let ouvre = 0; const orbDraw = makeEclipse(q('.orbB canvas').getContext('2d')), demo = makeDemo(q('.wDemo'), api);
  q('[data-f=mods]').onclick = () => modsOpen(!q('.modsP').classList.contains('on'));
  q('[data-f=rand]').onclick = () => random();
  q('[data-f=opt]').onclick = () => toggleSide('set');
  q('[data-f=imp]').onclick = () => openImp();
  q('[data-f=tuto]').onclick = () => tutoPlay();

  // les maps, groupées par morceau comme les sets d'osu! ; leurs difficultés rangées par étoiles
  let sets = [], rows = [], sel = null, selSet = null;
  const gradeOf = d => api.scores()[d.res]?.grade || '';
  const artist = s => s.src === 'jeu' ? s.artist + ' · ' + s.sub : s.src === 'mine' ? 'Ta musique' : (s.sub || 'osu!');
  function buildSets() {
    const map = new Map();
    for (const o of api.items()) { const k = o.src + ':' + o.song; let s = map.get(k); if (!s) map.set(k, s = {k, song: o.song, name: o.name, title: o.title || o.name, src: o.src, sub: o.sub, bpm: o.bpm, len: o.len, sty: o.sty, artist: o.artist, creator: o.creator, source: o.source, tags: o.tags || '', added: o.added, rk: o.rk || 0, sm: o.sm || 0, status: o.status, diffs: []}); s.diffs.push(o); }
    const L = [...map.values()]; for (const s of L) { s.diffs.sort((a, b) => (a.st ?? 99) - (b.st ?? 99)); s.max = Math.max(0, ...s.diffs.map(d => d.st ?? 0)); s.len = Math.max(s.len || 0, ...s.diffs.map(d => d.len || 0)); s.played = Math.max(0, ...s.diffs.map(d => d.played || 0)); }
    return L;
  }
  const GR = ['SS', 'S', 'A', 'B', 'C', 'D'];
  const collB = q('.wCollB'), collPop = q('.collPop');
  function collShow() {
    if (!selSet) return; const C = api.coll(), key = selSet.src + ':' + selSet.song; collPop.replaceChildren();
    for (const n of Object.keys(C).sort()) { const b = h('button', 'collIt' + (C[n].includes(key) ? ' on' : '')); b.type = 'button'; b.textContent = n; b.onclick = e => { e.stopPropagation(); const L = C[n], i = L.indexOf(key); if (i >= 0) L.splice(i, 1); else L.push(key); api.coll(C); collShow(); if (prefs.coll === n) refilter(); }; collPop.append(b); }
    const nw = h('input', 'collNew'); nw.placeholder = 'Nouvelle collection'; nw.maxLength = 40; nw.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && nw.value.trim()) { const n = nw.value.trim(); C[n] ??= []; if (!C[n].includes(key)) C[n].push(key); api.coll(C); collFill(); collShow(); } if (e.key === 'Escape') collPop.hidden = true; };
    collPop.append(nw);
  }
  collB.onclick = e => { e.stopPropagation(); collPop.hidden = !collPop.hidden; if (!collPop.hidden) { collShow(); collPop.querySelector('input').focus(); } };
  collPop.onpointerdown = e => e.stopPropagation(); root.addEventListener('pointerdown', () => { collPop.hidden = true; });
  // la recherche de lazer : « clé opérateur valeur » (stars>4, ar>=9, length<2:30, creator=nom) ; le reste est cherché dans le texte
  const QK = {stars: 'st', star: 'st', sr: 'st', ar: 'ar', cs: 'cs', od: 'od', hp: 'hp', bpm: 'bpm', length: 'len', len: 'len', notes: 'n', objects: 'n', creator: 'creator', mapper: 'creator', artist: 'artist', title: 'title', source: 'source', tag: 'tags', tags: 'tags', status: 'status', diff: 'v', version: 'v'};
  const QTXT = new Set(['creator', 'artist', 'title', 'source', 'tags', 'status', 'v']);
  const secs = v => { const m = /^(\d+):(\d{1,2})$/.exec(v); if (m) return +m[1] * 60 + +m[2]; const n = parseFloat(v); return /m$/.test(v) ? n * 60 : /ms$/.test(v) ? n / 1000 : n; };
  function parseQ(q) {
    const words = [], conds = [];
    for (const w of q.split(/\s+/).filter(Boolean)) {
      const m = /^([a-z]+)(>=|<=|!=|==|=|:|>|<)(.+)$/.exec(w), k = m && QK[m[1]]; if (!k) { words.push(w); continue; }
      const op = m[2], raw = m[3].replace(/^"|"$/g, '');
      if (QTXT.has(k)) { const val = norm(raw); conds.push((d, s) => { const t = norm(String((k === 'v' ? d.v : s[k]) ?? '')); return op === '==' ? t === val : op === '!=' ? !t.includes(val) : t.includes(val); }); continue; }
      const val = k === 'len' ? secs(raw) : parseFloat(raw); if (Number.isNaN(val)) { words.push(w); continue; }
      const get = (d, s) => k === 'bpm' ? s.bpm : k === 'len' ? (d.len || s.len) : d[k], eps = k === 'st' ? .005 : k === 'len' ? .5 : .05;
      conds.push((d, s) => { const x = get(d, s); if (x == null || Number.isNaN(+x)) return false; return op === '>' ? x > val : op === '>=' ? x >= val - eps : op === '<' ? x < val : op === '<=' ? x <= val + eps : op === '!=' ? Math.abs(x - val) > eps : Math.abs(x - val) <= eps; });
    }
    return {words, conds};
  }
  queueMicrotask(() => { const P = parseQ('stars>4 ar>=9 length<2:30 creator=ab x'), d = {st: 5, ar: 9, len: 100}, s0 = {creator: 'Abc', bpm: 120}; console.assert(P.words.join() === 'x' && P.conds.length === 4 && P.conds.every(c => c(d, s0)) && !P.conds[0]({st: 3}, s0), 'parseQ'); });
  function rebuild() {
    const so = prefs.sort, gp = prefs.group, one = so === 'st' || gp === 'st';
    sets = buildSets(); if (one) sets = sets.flatMap(s => s.diffs.map(d => ({...s, k: s.k + '|' + d.k, diffs: [d], one: true, max: d.st ?? 0, len: d.len || s.len, played: d.played || 0})));
    const qq = norm(search.value.trim());
    const {words, conds} = parseQ(qq), smin = prefs.smin ?? 0, smax = prefs.smax ?? 12, coll = prefs.coll && api.coll()[prefs.coll], inColl = coll && new Set(coll);
    let L = sets;
    if (words.length) L = L.filter(s => words.every(w => norm(s.name + ' ' + artist(s) + ' ' + s.creator + ' ' + s.source + ' ' + s.tags + ' ' + s.diffs.map(d => d.v).join(' ') + ' ' + s.sty).includes(w)));
    if (inColl) L = L.filter(s => inColl.has(s.src + ':' + s.song));
    if (conds.length || smin > 0 || smax < 12) L = L.map(s => { const D = s.diffs.filter(d => (d.st ?? 0) >= smin && (smax >= 12 || (d.st ?? 0) <= smax) && conds.every(c => c(d, s))); return D.length === s.diffs.length ? s : D.length ? {...s, diffs: D, max: Math.max(0, ...D.map(d => d.st ?? 0))} : null; }).filter(Boolean);
    const best = s => Math.min(...s.diffs.map(d => { const g = gradeOf(d); return g ? GR.indexOf(g) : 9; })), txtCmp = k => (a, b) => (a[k] || '').localeCompare(b[k] || '', 'fr', {sensitivity: 'base'}), newest = k => (a, b) => (b[k] || 0) - (a[k] || 0);
    const by = {artist: txtCmp('artist'), creator: txtCmp('creator'), bpm: (a, b) => a.bpm - b.bpm, added: newest('added'), rk: newest('rk'), sm: newest('sm'), st: (a, b) => a.max - b.max, played: newest('played'), len: (a, b) => a.len - b.len, grade: (a, b) => best(a) - best(b), source: txtCmp('source'), title: txtCmp('title')}[so] || txtCmp('title');
    L = [...L].sort((a, b) => by(a, b) || (a.title || '').localeCompare(b.title || '') || a.max - b.max);
    // un groupe : [clé pour ranger les groupes, nom affiché]
    const gOf = s => { switch (gp) {
      case 'artist': case 'creator': case 'title': { const l = letter(s[gp]); return [l === '0-9' ? ' ' : l === 'Autres' ? '~' : l, l]; }
      case 'bpm': { const b = Math.round(s.bpm); return b < 60 ? [0, 'Moins de 60 BPM'] : b >= 300 ? [400, '300 BPM et plus'] : [Math.floor(b / 10) * 10, Math.floor(b / 10) * 10 + ' BPM']; }
      case 'added': return s.added ? ago(s.added) : [98, 'Avec Orbe'];
      case 'played': return s.played ? ago(s.played) : [99, 'Jamais jouées'];
      case 'rk': return s.rk ? [-new Date(s.rk).getFullYear(), 'Classées en ' + new Date(s.rk).getFullYear()] : [0, 'Pas classées'];
      case 'st': { const k = Math.floor(s.max); return [k, k >= 10 ? '10 étoiles et plus' : k + ' étoile' + (k > 1 ? 's' : '')]; }
      case 'len': { const m = Math.max(1, Math.ceil(s.len / 60)); return m > 10 ? [11, 'Plus de 10 minutes'] : [m, m === 1 ? '1 minute ou moins' : m + ' minutes ou moins']; }
      case 'mine': return s.src === 'mine' ? [0, 'Mes maps'] : [1, 'Les autres maps'];
      case 'grade': { const b = best(s); return [b, b < 9 ? 'Note ' + GR[b] : 'Pas encore jouées']; }
      case 'status': { const o = ['jeu', 'mine', 'ranked', 'approved', 'qualified', 'loved', 'pending', 'wip', 'graveyard', 'local'].indexOf(s.status); return [o, STATUS_NAME[s.status] || s.status]; }
      case 'source': return s.source ? [s.source.toLowerCase(), s.source] : ['~', 'Sans source'];
      default: return ['', ''];
    } };
    const gKey = s => gOf(s)[0], cmpK = (x, y) => typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
    if (gp) L.sort((a, b) => cmpK(gKey(a), gKey(b)));  // tri stable : l'ordre choisi reste dans chaque groupe
    rows = []; let y = 0, g = null;
    const add = (kind, key, hh, gap, o) => { rows.push({kind, key, y, h: hh, ...o}); y += hh + gap; };
    for (const s of L) {
      if (gp && gKey(s) !== g) { g = gKey(s); add('grp', 'g:' + g, 40, 6, {name: gOf(s)[1], n: L.filter(x => gKey(x) === g).length}); }
      if (s.one) { add('diff', 'd:' + s.diffs[0].k, 66, 8, {s, d: s.diffs[0], one: true}); continue; }
      add('set', 's:' + s.k, selSet?.k === s.k ? 116 : 84, 8, {s});
      if (selSet && s.k === selSet.k) for (const d of s.diffs) add('diff', 'd:' + d.k, 58, 6, {s, d});
    }
    q('.fCount').textContent = one ? L.length + ' map' + (L.length > 1 ? 's' : '') : L.length + ' morceau' + (L.length > 1 ? 'x' : '') + ' · ' + L.reduce((n, s) => n + s.diffs.length, 0) + ' maps';
    car.querySelector('.empty')?.remove(); if (!L.length) car.append(txt('div', 'empty', 'Aucune map ne correspond à ta recherche.'));
    for (const [k, e] of pool) if (!rows.some(r => r.key === k)) { e.remove(); pool.delete(k); }
    listed = L; kick();
  }
  let listed = [], lbTab = 'all';  // lbTab : l'onglet des scores (all : tous, mods : avec les mods choisis)

  // comme dans osu! : si la recherche cache la map choisie, la première trouvée la remplace
  // au lancement : la dernière map jouée (le jeu l'a déjà chargée), pas la première de la liste
  function curDiff() { const r = api.st(), st = r?.info && r.mode !== 'load' ? r : api.last?.(); return st && listed.flatMap(s => s.diffs).find(d => d.song === st.song && d.diff === st.diff); }
  function refilter() { rebuild(); if (!listed.length) return; if (!sel || !listed.some(s => s.diffs.some(y => y.k === sel.k))) pick((!sel && curDiff()) || listed[0].diffs[0]); else if (!listed.some(s => s.k === selSet?.k)) pick(sel); else centerOn(); }
  // la liste qui défile : seules les lignes visibles existent ; elle glisse vers la map choisie et s'incurve comme dans osu!
  const pool = new Map(); let scrollCur = 0, scrollTgt = 0, freeScroll = false;
  let carH = 0, topH = 0, barH = 0; const carTop = () => topH, mesure = () => { carH = car.clientHeight; topH = filt.offsetHeight + 8; barH = bar.clientHeight - 40; kick(); }, mesureur = new ResizeObserver(mesure); mesureur.observe(car); mesureur.observe(filt);  // les tailles de la liste, gardées : les relire à chaque image refaisait toute la mise en page
  function centerOn() { const r = rows.find(r => r.kind === 'diff' && sel && r.d.k === sel.k) || rows.find(r => r.kind === 'set' && selSet && r.s.k === selSet.k); if (!r) return; freeScroll = false; scrollTgt = r.y + r.h / 2 - (carH - carTop()) / 2; kick(); }
  function rowEl(r) {
    let e = pool.get(r.key); if (e) return e;
    e = h('div', 'it');
    if (r.kind === 'grp') e.innerHTML = `<div class="grp"><span></span><small></small><i></i></div>`, (m => m && e.querySelector('.grp').prepend(txt('div', 'gr gr' + m[1], m[1])))(/^Note (\w+)$/.exec(r.name)), e.querySelector('span').textContent = r.name, e.querySelector('small').textContent = r.n;
    else if (r.kind === 'set') {
      const p = h('div', 'set px'), cov = h('div', 'cov'); putCover(cov, r.s); p.append(cov); const inn = h('div', 'in'); inn.append(txt('b', '', r.s.name), txt('small', '', artist(r.s) + ' · ' + Math.round(r.s.bpm) + ' BPM · ' + mmss(r.s.len)));
      const dots = h('div', 'dots'); for (const d of r.s.diffs) { const i = h('i'); i.style.background = goldOf(d.st); i.style.height = Math.round(2 + Math.min(8, d.st || 0) * .75) * 3 + 'px'; dots.append(i); } const lo = r.s.diffs[0]?.st ?? 0, hi = r.s.max; dots.append(txt('em', '', lo.toFixed(1) + (hi - lo > .05 ? ' à ' + hi.toFixed(1) : '') + ' ★')); inn.append(dots); p.append(inn); e.append(p);
      p.onclick = () => { if (selSet?.k === r.s.k) return; pick(r.s.diffs.find(d => d.k === lastDiff.get(r.s.k)) || r.s.diffs[Math.min(1, r.s.diffs.length - 1)]); };
      p.oncontextmenu = e => ctxMenu(e, r.s, null);
    } else {
      const p = h('div', 'diff px'), c = goldOf(r.d.st), cov = h('div', 'cov'); p.style.setProperty('--k', c); p.append(cov); putCover(cov, r.s, r.d);
      const st = h('span', 'st', ICON.star + '<span></span>'); st.style.background = c; if ((r.d.st ?? 0) < 2.6) st.style.color = '#fff'; st.querySelector('span').textContent = (r.d.st ?? 0).toFixed(2);
      const dn = h('div', 'dn'); if (r.one) { p.classList.add('one'); dn.append(txt('b', '', r.s.name), txt('small', '', r.d.v + ' · ' + artist(r.s) + ' · ' + r.d.sty)); } else dn.append(txt('b', '', r.d.v), txt('small', '', r.d.sty + (r.d.est ? ' · étoiles estimées' : '')));
      const g = gradeOf(r.d), gr = txt('span', 'gr gr' + g, g); const pip = h('i', 'pips'); pip.style.setProperty('--n', Math.min(10, r.d.st || 0)); p.append(st, dn, pip, gr); e.append(p);
      p.onclick = () => { if (sel?.k === r.d.k) play(); else pick(r.d); };
      p.oncontextmenu = e => ctxMenu(e, r.s, r.d);
    }
    car.append(e); pool.set(r.key, e); return e;
  }
  // ---------- le menu d'une map (clic droit, comme lazer) : jouer, collections, lien osu!, effacer tes scores, retirer la map ----------
  let ctxEl = null;
  const ctxClose = () => { ctxEl?.remove(); ctxEl = null; removeEventListener('pointerdown', ctxOut, true); removeEventListener('keydown', ctxKey, true); };
  const ctxOut = e => { if (ctxEl && !ctxEl.contains(e.target)) ctxClose(); }, ctxKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ctxClose(); } };
  function ctxMenu(e, s, d) {
    e.preventDefault(); if (ctxMoved) return; ctxClose();
    const m = ctxEl = h('div', 'ctxM px'), key = s.src + ':' + s.song;
    const item = (label, fn) => { const b = txt('button', 'ctxI', label); b.type = 'button'; b.onclick = ev => { ev.stopPropagation(); fn(b); }; m.append(b); return b; };
    const sure = (label, ask, fn) => item(label, b => { if (b.dataset.ok) { fn(b); return; } b.dataset.ok = '1'; b.textContent = ask; b.classList.add('warn'); });  // en deux clics : ça ne se défait pas
    m.append(txt('div', 'ctxH', s.name + (d ? ' · ' + d.v : '')));
    const dd = d || s.diffs.find(x => x.k === lastDiff.get(s.k)) || s.diffs[0];
    item('Jouer', () => { ctxClose(); if (sel?.k === dd.k) play(); else pick(dd, true)?.then(() => play()); });
    const C = api.coll(), names = Object.keys(C).sort();
    m.append(txt('div', 'ctxS', 'Collections'));
    for (const n of names) item((C[n].includes(key) ? 'Retirer de « ' : 'Ajouter à « ') + n + ' »', () => { const L = C[n], i = L.indexOf(key); if (i >= 0) L.splice(i, 1); else L.push(key); api.coll(C); collFill(); ctxClose(); if (prefs.coll) refilter(); });
    const nw = h('input', 'collNew'); nw.placeholder = 'Nouvelle collection'; nw.maxLength = 40;
    nw.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Escape') return ctxClose(); if (ev.key !== 'Enter' || !nw.value.trim()) return; const n = nw.value.trim(); C[n] ??= []; if (!C[n].includes(key)) C[n].push(key); api.coll(C); collFill(); ctxClose(); };
    m.append(nw);
    const setId = s.src === 'osu' ? api.osuSetOf?.(s.song) : null;
    if (setId) item('Copier le lien osu!', b => navigator.clipboard.writeText('https://osu.ppy.sh/beatmapsets/' + setId).then(() => { b.textContent = 'Lien copié'; }, () => { b.textContent = 'Copie impossible'; }));
    if (d && api.scores()[d.res]) sure('Effacer tes scores', 'Clique encore : effacer les scores de « ' + d.v + ' »', async () => { ctxClose(); if (sel?.k !== d.k) await pick(d, true); api.clearScores(d.res); pool.clear(); car.replaceChildren(); layout(); refreshWedge(true); });
    if (s.src === 'osu') sure('Retirer cette map', 'Clique encore : retirer « ' + s.name + ' » et ses difficultés', async () => { ctxClose(); await api.dropOsu(s.song); rebuild(); refilter(); });
    root.append(m);
    const rb = root.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    m.style.left = clamp(e.clientX - rb.left, 4, rb.width - mw - 4) + 'px'; m.style.top = clamp(e.clientY - rb.top, 4, rb.height - mh - 4) + 'px';
    addEventListener('pointerdown', ctxOut, true); addEventListener('keydown', ctxKey, true);
  }
  function layout() {
    const H = carH, top = carTop(), mid = top + (H - top) / 2;
    for (const r of rows) {
      const y = r.y - scrollCur + top, vis = y + r.h > -60 && y < H + 60, e = pool.get(r.key);
      if (!vis) { if (e) { e.remove(); pool.delete(r.key); } continue; }
      const el = rowEl(r), d = (y + r.h / 2 - mid) / Math.max(1, H), x = d * d * 150 + (r.kind === 'set' && selSet?.k === r.s.k ? -18 : 0) + (r.kind === 'diff' && sel?.k === r.d.k ? -14 : 0);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; el.style.opacity = (1 - Math.min(.5, Math.max(0, Math.abs(d) - .12))).toFixed(2);  // les cartes loin du milieu s'effacent un peu
      if (r.kind === 'set') el.firstChild.classList.toggle('on', selSet?.k === r.s.k);
      if (r.kind === 'diff') el.firstChild.classList.toggle('on', sel?.k === r.d.k);
    }
  }
  // aller à un endroit précis de la liste : clic gauche sur la barre de droite, ou clic droit n'importe où (comme dans osu!), en glissant pour ajuster
  const bar = h('div', 'cBar'), thumb = h('i'); bar.append(thumb); car.after(bar);
  const maxScroll = () => Math.max(0, (rows.at(-1)?.y || 0) + (rows.at(-1)?.h || 0) - (carH - carTop()) + 40);
  const jumpTo = y => { const R = bar.getBoundingClientRect(), k = clamp((y - R.top - 20) / Math.max(1, R.height - 40), 0, 1); freeScroll = true; scrollTgt = k * maxScroll(); kick(); };
  const drag = e => { e.preventDefault(); jumpTo(e.clientY); const mv = m => jumpTo(m.clientY), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); bar.classList.remove('on'); }; bar.classList.add('on'); addEventListener('pointermove', mv); addEventListener('pointerup', up); };
  bar.addEventListener('pointerdown', e => { if (e.button === 0 || e.button === 2) drag(e); });
  // clic droit : tenu et glissé, la liste saute à cet endroit (comme osu!) ; sans bouger, le menu de la map
  let ctxMoved = false;
  car.addEventListener('pointerdown', e => { if (e.button !== 2) return; const y0 = e.clientY; ctxMoved = false;
    const mv = m => { if (!ctxMoved && Math.abs(m.clientY - y0) > 6) { ctxMoved = true; bar.classList.add('on'); } if (ctxMoved) jumpTo(m.clientY); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); bar.classList.remove('on'); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  car.addEventListener('contextmenu', e => e.preventDefault()); bar.addEventListener('contextmenu', e => e.preventDefault());
  const barDraw = () => { const m = maxScroll(), H = barH, th = m ? Math.max(30, H * (carH / (m + carH))) : H; thumb.style.height = th.toFixed(0) + 'px'; thumb.style.transform = `translateY(${(20 + (m ? clamp(scrollCur / m, 0, 1) : 0) * (H - th)).toFixed(1)}px)`; };
  car.addEventListener('wheel', e => { e.preventDefault(); freeScroll = true; scrollTgt += e.deltaY * (e.deltaMode ? 40 : 1); kick(); }, {passive: false});

  // choisir une map : la liste se replie sur son morceau, la fiche se remplit, le niveau se prépare (et son refrain tourne)
  const lastDiff = new Map(); let selTimer = 0, prepTok = 0;
  // la lumière par-dessus l'écran : la carte choisie et sa difficulté, la carte sous la souris, la fiche ; au chargement la carte de la map ; aux résultats l'anneau
  let burst = false, hov = null, hovAt = 0; const MENTHE = [.56, .86, .78], LILAS = [.72, .61, .94];
  car.addEventListener('pointerover', e => { const el = e.target.closest?.('.set, .diff'); if (el !== hov) { hov = el; hovAt = performance.now(); } }); car.addEventListener('pointerleave', () => { hov = null; });
  function glow(t, W, H, R, beat, fft) {
    const L = [], ac = fond.accent(), add = (el, kind, col, k, v, at) => { if (!el?.isConnected) return; const r = el.getBoundingClientRect(); if (r.width) L.push({x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height, kind, col, k, v, at}); };
    let y0 = 0;
    if (screen === 'sel' && !impOn) {
      y0 = filt.getBoundingClientRect().bottom - R.top; const D = sel && pool.get('d:' + sel.k)?.firstChild;
      add(selSet && pool.get('s:' + selSet.k)?.firstChild, 1, ac, .8, 1); add(D, 1, MENTHE, 1, 0, true); if (hov && !hov.classList.contains('on')) add(hov, 2, LILAS, .8, Math.min(1, (performance.now() - hovAt) / 650)); add(q('.wedge'), 3, ac, .45);
      if (burst && D) { burst = false; const r = D.getBoundingClientRect(); lueur.burst(0, 0, r.width / 2, r.height / 2, ac); }
    } else if (screen === 'load') add(scr.load.querySelector('.lCov'), 1, ac, 1, 0);
    else if (screen === 'res') { add(scr.res.querySelector('.rRing'), 4, resCol, 1); const s = L[0]; if (s) { const m = s.w * .04; s.x += m; s.y += m; s.w -= m * 2; s.h -= m * 2; } }
    lueur.draw(t, W, H, L, y0, beat, fft);
  }
  let resCol = LILAS;
  function pick(d, now) {
    if (!d) return; const s = sets.find(x => x.diffs.some(y => y.k === d.k)); if (!s) return; d = s.diffs.find(y => y.k === d.k);
    const opened = selSet?.k !== s.k; if (sel && sel.k !== d.k) burst = true; sel = d; selSet = s; lastDiff.set(s.k, d.k);
    if (opened) rebuild(); centerOn(); refreshWedge(true); setBg(s, d);
    clearTimeout(selTimer); const go = () => { const st = api.st(); if (st?.info && st.song === d.song && st.diff === d.diff && st.mode !== 'over' && !st.tuto && !st.replay) return Promise.resolve(); const t = ++prepTok; return api.select(d).then(() => { if (t === prepTok) refreshWedge(true); }); };
    if (now) return go(); selTimer = setTimeout(go, 160); return null;
  }
  const flat = () => rows.filter(r => r.kind === 'diff').map(r => r.d);
  function step(dd) { if (!sel) return pick(listed[0]?.diffs[0], false); const D = selSet.diffs, i = D.indexOf(sel); if (i + dd >= 0 && i + dd < D.length) return pick(D[i + dd]); stepSet(dd, dd < 0 ? 'last' : 'first'); }
  function stepSet(dd, which) { if (!listed.length) return; const i = listed.findIndex(s => s.k === selSet?.k), s = listed[(i + dd + listed.length) % listed.length]; pick(which === 'last' ? s.diffs.at(-1) : which === 'first' ? s.diffs[0] : s.diffs.find(d => d.k === lastDiff.get(s.k)) || s.diffs[Math.min(1, s.diffs.length - 1)]); }
  const seen = new Set();
  function random() {
    if (!listed.length) return; let pool = listed;
    if (api.node('obRand')?.value !== '0') { pool = listed.filter(x => !seen.has(x.k)); if (!pool.length) { seen.clear(); pool = listed.filter(x => x.k !== selSet?.k); if (!pool.length) pool = listed; } }
    const s = pool[Math.random() * pool.length | 0]; seen.add(s.k); pick(s.diffs[Math.random() * s.diffs.length | 0]);
  }

  // la fiche de la map, à gauche, et ses scores
  // la courbe des moments chargés : des barres de 2 cases, du violet au menthe sur les passages les plus durs ; ce qui est déjà passé dans l'extrait est plus clair
  const DENS = ['#4a3d72', '#6b5aa6', '#8f78d0', '#b79cf0', '#8fdcc6'], DH = 28; let dens = [], pvX = -1;
  const densN = () => Math.max(48, Math.round((q('.wDens').clientWidth || 570) / 6));  // une barre et son écart : 6 points d'écran
  function drawDens() {
    const cv = q('.wDens canvas'), g = cv.getContext('2d'), w = dens.length * 3; if (cv.width !== w) cv.width = w; g.clearRect(0, 0, w, DH);
    dens.forEach((v, i) => { const x = i * 3, n = v ? Math.max(3, Math.round(v ** 1.5 * (DH - 2))) : 0; g.globalAlpha = i <= pvX ? 1 : .62;
      if (!n) { g.fillStyle = DENS[1]; g.fillRect(x, DH - 1, 1, 1); return; }  // une pause : un simple pointillé
      for (let y = 0; y < n; y++) { const c = y / DH * DENS.length, k = Math.min(DENS.length - 1, Math.floor(c + ((y & 1) ? .3 : -.1))); g.fillStyle = DENS[Math.max(0, k)]; g.fillRect(x, DH - 1 - y, 2, 1); }
      g.fillStyle = v > .82 ? '#e2fff6' : '#dccbff'; g.fillRect(x, DH - n, 2, 1); });
    g.globalAlpha = 1;
  }
  const pvBar = () => { const p = api.pvPos(), x = p == null ? -1 : Math.floor(p * dens.length); if (x === pvX) return; pvX = x; const i = q('.wDens i'); i.hidden = x < 0; i.style.left = x / dens.length * 100 + '%'; np.style.setProperty('--pv', Math.max(0, x) / Math.max(1, dens.length)); drawDens(); };  // le trait qui suit l'extrait
  { const b = q('.wDens'), at = e => { const r = b.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, .999) * (sel?.len || selSet?.len || 0); };  // la souris : l'instant ; un clic : l'extrait repart de là
    b.onpointermove = e => { b.dataset.t = mmss(at(e)); b.style.setProperty('--x', clamp((e.clientX - b.getBoundingClientRect().left) / b.clientWidth * 100, 4, 96) + '%'); }; b.onpointerleave = () => { delete b.dataset.t; }; b.onclick = e => api.preview(at(e)); }
  // les auteurs des images de chaque mode (README.md)
  const howTo = () => { const b = h('div', 'how'); b.append(txt('h4', '', 'Comment jouer à ' + modeName())); for (const [t, c] of consignes(mode)) { const l = h('div', 'howL', '<i></i>'); l.firstChild.style.background = c; l.append(txt('span', '', t)); b.append(l); } return b; };
  let wedgeKey = '';
  function refreshWedge(force) { syncMode();
    const st = api.st(), ready = st?.info && sel && st.song === sel.song && st.diff === sel.diff, key = (sel?.k || '') + '|' + (ready ? st.mode + st.info.key + [...api.modSet()].join('') : '');
    if (!force && key === wedgeKey) return; wedgeKey = key; if (!sel) return;
    const W = q('.wedge'), c = goldOf(sel.st);
    const cov = W.querySelector('.wCov'); putCover(cov, selSet, sel); if (cov.dataset.k !== sel.k) { cov.dataset.k = sel.k; cov.classList.remove('neuf'); void cov.offsetWidth; cov.classList.add('neuf'); }  // la nouvelle image s'ouvre par bandes
    const wm = W.querySelector('.wMode'); if (wm.dataset.m !== mode) { wm.dataset.m = mode; wm.style.setProperty('--mc', colOf(mode)); wm.innerHTML = MODES.find(x => x.id === mode).icon + '<span></span>'; wm.lastChild.textContent = modeName(); }
    const ws = W.querySelector('.wStar'); ws.innerHTML = ICON.star + '<span></span>'; ws.querySelector('span').textContent = (sel.st ?? 0).toFixed(2); ws.style.background = c; ws.style.color = (sel.st ?? 0) < 2.6 ? '#fff' : '';  // les étoiles basses ont un violet sombre
    { const T = W.querySelector('.wTitle'); T.textContent = selSet.name; T.classList.toggle('long', selSet.name.length > 24); } W.querySelector('.wArt').textContent = artist(selSet);
    const wd = W.querySelector('.wDiff'); wd.replaceChildren(txt('b', '', sel.v), ' · ' + sel.sty);
    const N = ready ? api.notes() : [], ms = api.modSet(), rate = ms.has('DT') || ms.has('NC') ? +api.node('obDtRate').value / 100 : ms.has('HT') || ms.has('DC') ? +api.node('obHtRate').value / 100 : 1;
    W.querySelector('.wStats').innerHTML = [[ICON.len, mmss((sel.len || selSet.len) / rate)], [ICON.bpm, Math.round(selSet.bpm * rate) + ' BPM'], ...(api.keys() && ready ? [['', api.keys() + ' colonnes']] : [])]
      .map(([i, v]) => `<span>${i}${v}</span>`).join('') + (ready ? sortes(mode, N).map(([n, c, v]) => `<span class="wK"><i style="background:${c}"></i><b>${v}</b> ${n}</span>`).join('') : '<span>…</span>');
    const D = densite(N, sel.len || selSet.len, densN()); dens = D.d; pvX = -2; pvBar();
    const sm = ready ? api.stats() : null, nps = ready ? D.nps * rate : null, bars = [...(mode === 'orbe' ? [['Taille', sm?.cs]] : []), ['Vie', sm?.hp], ['Précision', sm?.od], ...(mode === 'touches' || mode === 'tambour' ? [] : [[mode === 'orbe' ? 'Approche' : 'Vitesse', sm?.ar]]), ['Notes/s', nps]];
    W.querySelector('.wBars').innerHTML = bars.map(([n, v]) => `<div><span>${n}</span><em>${v == null ? '…' : (+v).toFixed(1)}</em><i><b style="width:${v == null ? 0 : clamp(v * 10, 0, 100)}%"></b></i></div>`).join('');
    // les onglets comme lazer : tous tes scores sur la map, ou seulement ceux faits avec les mods choisis
    const mk = m => (String(m || '').match(/../g) || []).filter(x => x !== 'AT').sort().join(''), cur = mk([...api.modSet()].join(''));
    q('.lbTabs').querySelectorAll('b').forEach(b => { b.classList.toggle('on', b.dataset.lb === lbTab); b.onclick = () => { lbTab = b.dataset.lb; refreshWedge(true); }; });
    const L = ready ? api.top().filter(e => lbTab !== 'mods' || mk(e.m) === cur) : [], box = q('.lbList'), name = api.me();
    box.replaceChildren(...(L.length ? L.slice(0, 50).map((e, i) => { const r = h('div', 'sc px'); r.style.animationDelay = (i * 35) + 'ms';
      const nm = h('div', 'nm'); nm.append(txt('b', '', name), txt('small', '', (e.d ? new Date(e.d).toLocaleDateString() : 'Ancien jeu') + (e.m ? ' · ' + e.m : '')));
      const pts = h('div', 'pts'); pts.append(txt('b', '', num(e.s)), txt('small', '', e.a.toFixed(2) + ' % · ' + e.c + 'x' + (e.pp ? ' · ' + Math.round(e.pp) + ' pp' : '')));
      r.append(txt('span', 'n', '#' + (i + 1)), txt('span', 'gr gr' + e.g, e.g), nm, pts); r.dataset.d = e.d; r.onclick = () => watchRp(e.d); return r; })
      : [...(ready && lbTab === 'all' ? [howTo()] : []), txt('div', 'lbNone', !ready ? 'Préparation de la map…' : lbTab === 'mods' && api.top().length ? 'Pas encore de score avec ces mods.' : 'Pas encore de score sur cette map. À toi de jouer !')]));
    // les scores dont le replay est encore sur ce PC : le revoir, ou au ralenti
    if (L.length) api.rpHave().then(H => { for (const r of box.querySelectorAll('.sc')) if (H.has(+r.dataset.d) && !r.querySelector('.rp')) { const p = h('div', 'rp'); for (const [t, tip, v] of [[ICON.play + '<span>Revoir</span>', 'Revoir la partie', 1], ['×0,5', 'Revoir au ralenti', .5]]) { const b = h('button', '', t); b.title = tip; b.onclick = e => { e.stopPropagation(); watchRp(r.dataset.d, v); }; p.append(b); } r.querySelector('.nm').append(p); } });
  }

  // les mods
  // seulement ceux du mode choisi : d'abord ceux qui n'existent que là (leur effet écrit en clair), puis les autres ; le panneau se refait quand le mode change
  const mCols = q('.mCols'); let mFor = '';
  function buildMods() {
  if (mFor === mode) return; mFor = mode; mCols.replaceChildren(); const ok = api.modsFor(mode);
  const own = (MODE_MODS[mode] || []).map(m => m[0]), G = [...(own.length ? [['Propres à ' + modeName(), '#e8a0c8', own]] : []), ...GROUPS].map(([n, c, L]) => [n, c, L.filter(m => ok.includes(m))]).filter(g => g[2].length);
  const court = G.length < 6, large = L => L.length > (court ? 5 : 12);  // une longue liste prend deux colonnes : tout tient sans défiler
  mCols.style.setProperty('--n', G.length + G.filter(g => large(g[2])).length); q('.modsP').classList.toggle('court', court);
  for (const [gname, col, L] of G) {
    const c = h('div', 'mCol' + (large(L) ? ' large' : '')); c.style.setProperty('--k', col); c.append(txt('h4', '', gname)); const list = h('div', 'mList');
    for (const m of L) { const [n, d] = api.modTip(mode, m).split(' : '), b = h('button', 'mod px'); b.dataset.m = m; b.style.setProperty('--k', col);
      const mul = api.mods.find(x => x[0] === m)?.[2], t = h('div'); t.append(txt('b', '', n)); if (mul != null && mul !== 1) t.append(txt('small', 'mMul', '×' + mul.toFixed(2))); if (mode !== 'orbe' && d) t.append(txt('small', 'mWhy', d)); b.title = n + (d ? ' : ' + d : '');  /* l'explication au survol, comme dans lazer */ const mu = api.skin()?.['selection-mod-' + MOD_IMG[m]]; b.append(mu ? skinPic(mu, m) : txt('span', 'mT', m), t); b.onclick = () => { api.toggleMod(m); showMods(); }; b.onpointerenter = b.onfocus = () => { q('.modsP p').textContent = b.title; }; list.append(b); }
    c.append(list); mCols.append(c);
  }
  }
  const daBox = h('div', 'daBox'); q('.modsP').append(daBox);
  for (const [k, n] of [['cs', 'Taille'], ['ar', 'Approche'], ['od', 'Précision'], ['hp', 'Vie']]) {
    const l = h('label'), v = h('b'), i = h('input'); i.type = 'range'; i.min = 0; i.max = 11; i.step = .1; i.dataset.k = k;
    i.oninput = () => { v.textContent = (+i.value).toFixed(1); }; i.onchange = () => { api.da(k, +i.value); i.blur(); };
    l.append(txt('span', '', n), i, v); daBox.append(l);
  }
  const rateBox = h('div', 'daBox rateBox'); q('.modsP').append(rateBox);
  // les réglages de chaque mod, comme dans lazer : visibles quand le mod est choisi
  const MOD_SETS = [['obDtRate', 'Vitesse d\'Accéléré', ['DT', 'NC'], 'x'], ['obHtRate', 'Vitesse de Ralenti', ['HT', 'DC'], 'x'], ['obWuRate', 'Vitesse finale (Wind Up)', ['WU'], 'x'], ['obWdRate', 'Vitesse finale (Wind Down)', ['WD'], 'x'], ['obFlSize', 'Taille de la lampe', ['FL'], '%'], ['obHdFade', 'Cacher seulement les cercles d\'approche', ['HD'], 'o']];
  for (const [id, n, , f] of MOD_SETS) {
    const el = api.node(id); if (!el) continue; const l = h('label'), v = h('b'), i = h('input'); i.type = 'range'; i.min = el.min; i.max = el.max; i.dataset.id = id;
    const paint = () => { v.textContent = f === 'x' ? '×' + (+i.value / 100).toFixed(2) : f === '%' ? i.value + ' %' : i.value === '1' ? 'Oui' : 'Non'; }; i.oninput = paint; i.onchange = () => { el.value = i.value; el.dispatchEvent(new Event('change', {bubbles: true})); i.blur(); wedgeKey = ''; refreshWedge(); };
    l.append(txt('span', '', n), i, v); rateBox.append(l);
  }
  const rateShow = () => { const ms = api.modSet(); let any = false;
    rateBox.querySelectorAll('input').forEach(i => { const on = MOD_SETS.find(x => x[0] === i.dataset.id)[2].some(m => ms.has(m)); any ||= on; i.parentElement.hidden = !on; i.value = api.node(i.dataset.id).value; i.oninput(); });
    rateBox.classList.toggle('on', any); presShow(); };
  // les préréglages de mods : garder les mods choisis (et leurs réglages) sous un nom, les remettre d'un clic, clic droit pour en retirer un
  const presBox = h('div', 'presBox'); q('.modsP').append(presBox);
  function presShow() {
    const P = api.presets(), ms = api.modSet(), ok = api.modsFor(mode); presBox.replaceChildren(txt('span', '', 'Préréglages'));
    P.forEach((p, k) => { if (!p.mods.every(m => ok.includes(m))) return; const b = h('button', 'btn px'); b.type = 'button'; b.textContent = p.name; b.title = p.mods.join(' ') + ' · clic droit : retirer';
      b.onclick = () => { for (const [id, v] of Object.entries(p.set || {})) { const el = api.node(id); if (el) { el.value = v; el.dispatchEvent(new Event('change', {bubbles: true})); } } api.setMods(p.mods); showMods(); wedgeKey = ''; refreshWedge(); };
      b.oncontextmenu = e => { e.preventDefault(); P.splice(k, 1); api.presets(P); presShow(); }; presBox.append(b); });
    if (!ms.size) return; const nw = h('input', 'collNew'); nw.placeholder = 'Garder ces mods sous un nom'; nw.maxLength = 30;
    nw.onkeydown = e => { e.stopPropagation(); if (e.key !== 'Enter' || !nw.value.trim()) return; const set = {}; for (const [id, , M] of MOD_SETS) if (M.some(m => ms.has(m))) set[id] = api.node(id).value; P.push({name: nw.value.trim(), mods: [...ms], set}); api.presets(P); presShow(); };
    presBox.append(nw);
  }
  const daShow = () => { rateShow(); const on = api.modSet().has('DA'); daBox.classList.toggle('on', on); if (!on) return; const D = api.da(), st = api.stats() || {};
    daBox.querySelectorAll('input').forEach(i => { i.value = D[i.dataset.k] ?? st[i.dataset.k] ?? 5; i.nextSibling.textContent = (+i.value).toFixed(1); }); };
  function showMods() {
    const on = api.modSet(); if (root.classList.contains('mods-on')) { buildMods(); S.querySelectorAll('.mod').forEach(b => b.classList.toggle('on', on.has(b.dataset.m))); }  // fermé, le panneau attend d'être ouvert
    q('.ftMods').replaceChildren(...[...on].map(m => { const mu = api.skin()?.['selection-mod-' + MOD_IMG[m]]; if (mu) { const i = skinPic(mu, m); i.classList.add('skTag'); return i; } const t = txt('span', 'mTag', m); t.style.setProperty('--k', MOD_COL[m] || '#fff'); return t; }));
    q('.ftMul b').textContent = '×' + api.modMult().toFixed(2); wedgeKey = ''; refreshWedge(); daShow();
  }
  const modsOpen = on => { q('.modsP').classList.toggle('on', on); root.classList.toggle('mods-on', on); if (on) showMods(); };

  // ---------- les panneaux qui glissent depuis la gauche : réglages, importer ----------
  function mkDD(d) {  // le <select> reste caché derrière : il garde la valeur et prévient l'ancien Orbe
    d.classList.add('dd'); const w = h('div', 'ddW'), face = h('button', 'ddF', '<span></span><i></i>'), list = h('div', 'ddL px'); d.before(w); w.append(d, face, list);
    const paint = () => { face.firstChild.textContent = d.selectedOptions[0]?.text || ''; list.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === d.value)); };
    const fill = () => { list.replaceChildren(...[...d.options].map(o => { const b = h('button', 'ddO'); b.textContent = o.text; b.dataset.v = o.value; if (o.title) b.title = o.title;
      b.onclick = e => { e.stopPropagation(); d.value = o.value; d.dispatchEvent(new Event('change', {bubbles: true})); w.classList.remove('open'); paint(); }; return b; })); paint(); };
    face.onclick = e => { e.stopPropagation(); const was = w.classList.contains('open'); root.querySelectorAll('.ddW.open').forEach(x => x.classList.remove('open')); if (!was) { fill(); w.classList.add('open'); } };
    d.addEventListener('change', paint); repaint.push(fill); fill(); return w;
  }
  root.addEventListener('pointerdown', e => { if (!e.target.closest('.ddW')) root.querySelectorAll('.ddW.open').forEach(x => x.classList.remove('open')); });
  const shade = h('div', 'shade'); root.append(shade); shade.onclick = () => closeSide();
  const sides = {};
  const mkSide = (k, title, sub, nodes) => { const p = h('div', 'side'), hd = h('div', 'sideH'), t = h('div'), x = h('button', 'tbB', ICON.close); x.setAttribute('aria-label', 'Fermer'); x.onclick = () => closeSide();
    t.append(txt('h2', '', title), txt('p', '', sub)); hd.append(t, x); const b = h('div', 'sideB'); for (const n of nodes) if (n) { n.hidden = false; n.style.display = ''; b.append(n); } p.append(hd, b); root.append(p); sides[k] = p; };
  const SETS = [
    ['Son', 'note', [['obMaster', 'Volume général'], ['rhVol', 'Musique'], ['obVolHs', 'Frappes'], ['obVolUi', 'Menus'], ['obHs', 'Sons de frappe'], ['obMapHs', 'Sons de la map'], ['obPan', 'Sons placés gauche-droite'], ['rhClick', 'Son des clics'], ['obPrev', 'Écouter avant de jouer'], ['obInact', 'Volume en arrière-plan'], ['obExcl', 'Son exclusif (moteur natif)'], ['rhOffset', 'Décalage (ms)'], ['@calib']]],
    ['Skin', 'circle', [['@skin'], ['obSkin', 'Skin'], ['obMapCol', 'Couleurs de la map'], ['obCurSize', 'Taille du curseur'], ['obTrail', 'Traînée du curseur'], ['obRipple', 'Ondes du curseur']]],
    ['Souris et touches', 'solo', [['obSens', 'Sensibilité'], ['obAbs', 'Pointage'], ['obNoMouse', 'Boutons de la souris en jeu'], ['@keys', 'Touches']]],
    ['En jeu', 'play', [['obDim', 'Fond assombri'], ['obBlur', 'Flou du fond'], ['obBrk', 'Éclaircir pendant les pauses'], ['obSb', 'Storyboard et vidéo'], ['obHud', 'Interface en jeu'], ['obKeys', 'Compteur de touches'], ['obErr', 'Barre d\'erreur'], ['obRed', 'Bords rouges quand la vie baisse'], ['obScoreMode', 'Affichage du score'], ['obProg', 'Progression du morceau'], ['obPpLive', 'pp en direct'], ['obNfHp', 'Vie visible avec Sans échec'], ['obCbSnd', 'Son du premier combo cassé'], ['obHdFirst', 'Premier orbe visible avec Caché']]],
    ['Orbes', 'slider', [['obSnIn', 'Glissières qui se déroulent'], ['obSnOut', 'Glissières qui se replient'], ['obLight', 'Éclat des frappes'], ['obBorder', 'Bord du terrain']]],
    ['Affichage', 'star', [['obFx', 'Effets visuels du moteur'], ['obScale', 'Taille du terrain'], ['obPosX', 'Position du terrain (gauche-droite)'], ['obPosY', 'Position du terrain (haut-bas)'], ['obUiScale', 'Taille de l\'interface'], ['obParallax', 'Profondeur des menus'], ['obFps', 'Images par seconde'], ['obFpsCap', 'Limite d\'images (moteur natif)'], ['obNative', 'Moteur natif (fenêtre plein écran, Windows)']]],
    ['Liste des maps', 'browse', [['obRand', 'Au hasard']]],
    // une catégorie par jeu, avec le dessin de son mode
    ...Object.entries({...MODE_SETS, ...VOIES}).map(([id, V]) => [V.name, MODES.find(m => m.id === id)?.icon || 'play', [...(KEY_ACTS[id] || id === 'touches' ? [['@bind:' + id, 'Touches']] : []), ...(id === 'touches' ? [['obManiaSpeed', 'Vitesse de défilement']] : []), ...V.sets.map(x => [voieSetId(id, x[0]), x[1]])]]),
    ['Aide', 'train', [['@help']]],
  ];
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const setP = h('div', 'side setP'), setNav = h('div', 'setNav'), setMain = h('div', 'setMain'), setHd = h('div', 'sideH'), setX = h('button', 'tbB', ICON.close), setQ = h('input', 'setQ');
  setX.setAttribute('aria-label', 'Fermer'); setX.onclick = () => closeSide(); setQ.placeholder = 'Cherche un réglage'; setQ.setAttribute('aria-label', 'Cherche un réglage');
  { const t = h('div'); t.append(txt('h2', '', 'Réglages'), txt('p', '', 'Comme dans osu! : le son, le skin, la souris, la partie.')); setHd.append(t, setX); }
  const setB = h('div', 'sideB setB'); setMain.append(setHd, h('div', 'setQW'), setB); setMain.querySelector('.setQW').append(setQ); setP.append(setNav, setMain); root.append(setP); sides.set = setP;
  let keysRow = null;
  // les touches d'un jeu : chaque action, deux touches (Rythme : une par colonne, de 4 à 7 colonnes) ; clic, puis la touche ; Échap annule, Retour arrière efface
  let catchOff = null;
  const capture = (b, done) => { catchOff?.(); b.textContent = '…'; b.classList.add('main');
    const off = () => { removeEventListener('keydown', k, true); b.classList.remove('main'); catchOff = null; };
    const k = e => { e.preventDefault(); e.stopImmediatePropagation(); off(); done(e.key === 'Escape' ? undefined : e.code === 'Backspace' || e.code === 'Delete' ? '' : e.code); };
    catchOff = () => { off(); done(undefined); }; addEventListener('keydown', k, true); };
  const keyBtn = (get, set) => { const b = h('button', 'btn px sKey'); const paint = () => { b.textContent = keyName(get()); }; paint(); repaint.push(paint);
    b.onclick = e => { e.stopPropagation(); capture(b, c => { if (c !== undefined) { set(c); api.saveBinds(); repaint.forEach(f => f()); } paint(); }); }; return b; };
  function bindRows(gm) {
    const B = api.binds(), out = [], row = (label, q) => { const r = h('div', 'sRow'), ks = h('span', 'sKeys'); r.dataset.q = norm('touches clavier ' + label + ' ' + q); r.append(txt('span', 'sL', label), ks); out.push(r); return ks; };
    if (gm === 'touches') { for (const K of [4, 5, 6, 7]) { const ks = row(K + ' colonnes', ''); for (let i = 0; i < K; i++) ks.append(keyBtn(() => B['touches' + K]?.[i] || MANIA_KEYS[K][i], c => { (B['touches' + K] ||= [...MANIA_KEYS[K]])[i] = c || MANIA_KEYS[K][i]; })); } }
    else { const base = gm === 'tambour' ? TAIKO_BASE : JEUX[gm]?.keys || VOIES[gm]?.keys || {}, mine = a => Object.entries(bindKeys(base, B[gm])).filter(([, v]) => v === a).map(([c]) => c);
      for (const [name, a] of KEY_ACTS[gm]) { const ks = row(name, ''); for (let q = 0; q < 2; q++) ks.append(keyBtn(() => mine(a)[q] || '', c => { const cur = mine(a).slice(0, 2); while (cur.length < 2) cur.push(''); cur[q] = c; (B[gm] ||= {})[a] = cur; })); } }
    const r = h('div', 'sRowB'), b = h('button', 'btn px', '<span>Touches de base</span>'); r.dataset.q = norm('touches clavier base'); b.onclick = () => { for (const k of Object.keys(B)) if (k === gm || k.startsWith(gm) && gm === 'touches') delete B[k]; api.saveBinds(); repaint.forEach(f => f()); }; r.append(b); out.push(r);
    return out;
  }
  const row = (id, label) => {
    const el = api.node(id); if (!el) return null; const r = h('div', 'sRow'), lb = txt('span', 'sL', label), tip = el.closest('label')?.title || el.title || ''; if (tip) r.title = tip; r.dataset.q = norm(label + ' ' + tip);
    if (el.tagName === 'SELECT' && el.options.length === 2 && [...el.options].every(o => /^(Oui|Non)$/.test(o.text))) {  // Oui / Non : un interrupteur
      const yes = [...el.options].find(o => o.text === 'Oui').value, no = [...el.options].find(o => o.text === 'Non').value, tg = h('button', 'tg', '<i></i>');
      const paint = () => tg.setAttribute('aria-pressed', String(el.value === yes)); tg.setAttribute('aria-label', label);
      tg.onclick = () => { el.value = el.value === yes ? no : yes; el.dispatchEvent(new Event('change', {bubbles: true})); paint(); }; el.addEventListener('change', paint); repaint.push(paint); paint();
      r.classList.add('sTg'); r.onclick = e => { if (e.target === r || e.target === lb) tg.click(); }; r.append(lb, tg); el.hidden = true; r.append(el); return r;
    }
    if (el.tagName === 'SELECT') { r.append(lb, mkDD(el)); return r; }
    if (el.type === 'range') { const v = txt('b', 'sV', ''), paint = () => { v.textContent = api.node(id + 'V')?.textContent || el.value; }; el.addEventListener('input', paint); el.addEventListener('change', paint); repaint.push(paint); paint();
      r.classList.add('sRg'); const top = h('div', 'sTop'); top.append(lb, v); r.append(top, el); return r; }
    r.append(lb, el); return r;
  };
  for (const [title, ic, rows] of SETS) {
    const sec = h('section', 'sSec'), nb = h('button', 'sNav', ICON[ic] || ic); nb.title = title; nb.setAttribute('aria-label', title); nb.onclick = () => { setB.scrollTo({top: sec.offsetTop - setB.offsetTop - 8, behavior: 'smooth'}); };
    sec.append(txt('h3', '', title)); setNav.append(nb); sec._nav = nb;
    for (const [id, label] of rows) {
      if (id === '@skin') { const r = api.node('obOskBtn')?.parentElement; if (r) { r.classList.add('sRowB'); r.dataset.q = norm('skin osu importer retirer'); sec.append(r); } continue; }
      if (id === '@calib') {  // un battement toutes les 0,5 s : tape en rythme, le décalage moyen devient le réglage
        const r = h('div', 'sRow sCal'), go = h('button', 'btn px', '<span>Régler le décalage</span>'), msg = txt('span', 'sL', 'Tape Espace (ou clique) sur chaque battement.'); r.dataset.q = norm('decalage offset assistant regler calibrer');
        let ac = null, t0 = 0, taps = [], tm = 0;
        const stop = save => { clearTimeout(tm); removeEventListener('keydown', key, true); ac?.close(); ac = null; go.querySelector('span').textContent = 'Régler le décalage';
          const d = taps.slice(4).sort((a, b) => a - b); if (save && d.length >= 8) { const ms = Math.round(d[d.length >> 1] / 5) * 5, el = api.node('rhOffset'); el.value = Math.max(-300, Math.min(300, ms)); el.dispatchEvent(new Event('change', {bubbles: true})); msg.textContent = 'Décalage réglé à ' + el.value + ' ms.'; } else if (save) msg.textContent = 'Pas assez de frappes : recommence.'; };
        const tap = () => { if (!ac) return; const t = ac.currentTime - t0, b = Math.round(t / .5); if (b >= 1) taps.push((t - b * .5) * 1000); msg.textContent = taps.length + ' frappes'; };
        const key = e => { if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tap(); } else if (e.key === 'Escape') { e.stopImmediatePropagation(); stop(false); } };
        go.onclick = e => { e.stopPropagation(); if (ac) return tap(); ac = new AudioContext(); taps = []; t0 = ac.currentTime + .3; go.querySelector('span').textContent = 'Taper ici';
          for (let i = 0; i < 28; i++) { const o = ac.createOscillator(), gn = ac.createGain(), t = t0 + i * .5; o.frequency.value = i % 4 ? 880 : 1320; gn.gain.setValueAtTime(.25, t); gn.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + .07); }
          addEventListener('keydown', key, true); tm = setTimeout(() => stop(true), 300 + 28 * 500 + 400); msg.textContent = 'Écoute, puis tape sur chaque battement.'; };
        r.append(msg, go); sec.append(r); continue;
      }
      if (id === '@help') { const r = api.node('obHelp'); if (r) { r.hidden = false; r.style.display = ''; r.dataset.q = norm(r.textContent); sec.append(r); } continue; }
      if (id.startsWith('@bind:')) { for (const r of bindRows(id.slice(6))) sec.append(r); continue; }
      if (id === '@keys') { keysRow = h('div', 'sRow'); keysRow.dataset.q = norm('touches clavier ' + label); keysRow.append(txt('span', 'sL', label), h('span', 'sKeys')); sec.append(keysRow); continue; }
      const r = row(id, label); if (r) sec.append(r);
    }
    setB.append(sec);
  }
  const setSpy = () => { let cur = null; for (const sec of setB.children) if (sec.offsetTop - setB.offsetTop - 30 <= setB.scrollTop) cur = sec; setB.querySelectorAll(':scope > section').forEach(sec => sec._nav.classList.toggle('on', sec === (cur || setB.firstChild))); { const n = (cur || setB.firstChild)._nav; setNav.scrollTop = Math.max(Math.min(setNav.scrollTop, n.offsetTop - setNav.offsetTop), n.offsetTop - setNav.offsetTop + n.offsetHeight - setNav.clientHeight); } };
  setB.addEventListener('scroll', setSpy, {passive: true});
  setQ.addEventListener('input', () => { const t = norm(setQ.value.trim()); for (const sec of setB.children) { let any = false; for (const r of sec.querySelectorAll('[data-q]')) { const ok = !t || r.dataset.q.includes(t); r.hidden = !ok; any ||= ok; } sec.hidden = !any; } setSpy(); });
  const setOpen = () => { const k = document.querySelector('.rhKeys'); if (keysRow && k && !keysRow.contains(k)) keysRow.querySelector('.sKeys').append(k); repaint.forEach(f => f()); setSpy(); };
  let sideOn = null;
  function toggleSide(k) { if (sideOn === k) return closeSide(); closeSide(); sideOn = k; if (k === 'set') setOpen(); sides[k].classList.add('on'); shade.classList.add('on'); }
  function closeSide() { if (!sideOn) return; sides[sideOn].classList.remove('on'); shade.classList.remove('on'); sideOn = null; showMe(); }

  // ---------- l'écran d'import, comme le navigateur de maps d'osu!lazer : NeoMusic, le catalogue osu!, tes fichiers ----------
  // une map sans pochette : un des paysages d'Orbe, toujours le même pour la même map
  const decors = new Map(), decor = k => { const n = hashStr(k) % 60; if (!decors.has(n)) decors.set(n, illus(api.themes[n % api.themes.length], n * 7 + 3).img.toDataURL()); return decors.get(n); };
  // le bouton d'écoute d'un extrait : un seul à la fois
  const playB = (id, url) => { const p = h('button', 'pl', ICON.play); p.setAttribute('aria-label', 'Écouter l\'extrait');
    p.onclick = () => { const was = playing === id; stopAudio(); if (was) return; api.previewStop(); audio = new Audio(url); audio.volume = .5; audio.play().catch(() => {}); audio.onended = stopAudio; playing = id; p.classList.add('on'); p.innerHTML = ICON.close; }; return p; };
  // chaque mode a son catalogue : celui du jeu qui lui ressemble le plus ; ses maps arrivent dans ce mode, et on ouvre celui du mode en cours
  const CAT = {...Object.fromEntries(MODES.map(m => [m.id, 'osu:' + m.id])), neotha: 'rhy', cavale: 'mdm', valse: 'tuf', pulsar: 'bs'}, WEBS = {rhy: ['Rhythia', 'neotha'], mdm: ['Muse Dash', 'cavale'], tuf: ['A Dance of Fire and Ice', 'valse'], bs: ['Beat Saber', 'pulsar']};
  const D_OU = gm => { const w = Object.values(WEBS).find(x => x[1] === gm), d = h('div', 'impSrc'); d.append(txt('span', '', 'Maps de'), ' ' + (w ? w[0] : ['osu!', 'osu!taiko', 'osu!catch', 'osu!mania'][api.osuDe[gm] ?? 0]) + ' ', txt('span', '', w || ['orbe', 'touches', 'tambour'].includes(gm) ? 'jouées telles quelles' : 'adaptées à ce mode')); return d; };
  const I = h('div', 'imp'), stash = h('div'); stash.hidden = true; root.append(I, stash);
  I.innerHTML = `<div class="impH"><h2>Importer</h2><button class="tabB on" data-t="mu">NeoMusic</button><button class="tabB" data-t="files">Fichiers</button><span class="sp"></span>
    <button class="tbB" aria-label="Fermer">${ICON.close}</button></div><div class="impH impCats"><span>Catalogues</span>${Object.keys(CAT).map(m => `<button class="tabB" data-t="${CAT[m]}">${MODES.find(x => x.id === m).name}</button>`).join('')}</div><div class="impBar"></div><div class="impMsg" aria-live="polite"></div><div class="impList"></div>`;
  const iBar = I.querySelector('.impBar'), iMsg = I.querySelector('.impMsg'), iList = I.querySelector('.impList');
  I.querySelector('.impH .tbB').onclick = () => closeImp();
  I.querySelectorAll('.tabB').forEach(b => b.onclick = () => impTab(b.dataset.t));
  let legacyMsg = api.msg(), impOn = false, tab = '', muAll = null, audio = null, playing = null, msgUntil = 0;
  const say = (m, keep) => { iMsg.textContent = m; msgUntil = keep ? Infinity : performance.now() + 6000; };
  const stopAudio = () => { if (audio) { audio.pause(); audio = null; } I.querySelectorAll('.pl.on').forEach(b => { b.classList.remove('on'); b.innerHTML = ICON.play; }); playing = null; };
  function openImp() { closeSide(); modsOpen(false); impOn = true; I.classList.add('on'); root.classList.add('imp-on'); impTab(tab && tab !== 'mu' && CAT[mode] ? CAT[mode] : tab || 'mu'); }
  // comme dans osu! lazer : une map téléchargée, et on est dessus dans la liste
  function goTo(song, gm) { if (gm && gm !== mode) modesEl.querySelector('.modeB[data-m="' + gm + '"]')?.click();  // la map arrive dans le mode de son catalogue
    closeImp(); if (screen !== 'sel') show('sel'); rebuild(); const D = sets.filter(x => x.song === song).flatMap(x => x.diffs).sort((a, b) => (a.st ?? 0) - (b.st ?? 0)); if (!D.length) return; pick(D.findLast(d => (d.st ?? 0) < 6) || D[0], true); }
  function closeImp() { if (!impOn) return; impOn = false; I.classList.remove('on'); root.classList.remove('imp-on'); stopAudio(); if (screen === 'sel') refilter(); }
  const srchBox = (ph, on) => { const b = h('div', 'srch', ICON.browse + '<input type="search">'), i = b.lastChild; i.placeholder = ph; i.setAttribute('aria-label', ph); let t = 0; i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(on, 250); }); return [b, i]; };
  const sel_ = (opts, on) => { const s = h('select', 'dd'); for (const [v, t] of opts) { const o = txt('option', '', t); o.value = v; s.append(o); } s.onchange = () => { s.blur(); on(); }; return s; };
  // l'ancien bloc d'import reste toujours dans la page (l'ancien Orbe y écrit ses messages) : rangé à part quand l'onglet Fichiers se ferme
  function impTab(t) {
    if (t !== tab) stopAudio(); tab = t; const n0 = api.node('rhImport'); if (n0 && iList.contains(n0)) stash.append(n0); I.querySelectorAll('.tabB').forEach(b => b.classList.toggle('on', b.dataset.t === t)); iBar.replaceChildren(); iList.replaceChildren(); iList.scrollTop = 0;
    if (t === 'mu') muTab(); else if (t.startsWith('osu:')) osuTab(t.slice(4)); else if (WEBS[t]) webTab(t); else filesTab();
    iBar.querySelectorAll('select').forEach(s => { mkDD(s); repaint.pop(); });  // les listes au style d'Orbe (repaint : seulement celles des réglages, qui restent)
  }
  // NeoMusic : toutes ses musiques, celles déjà dans Orbe en vert ; recherche, playlist, « seulement celles dans Orbe »
  async function muTab() {
    const [sb, si] = srchBox('Chercher un titre, un artiste…', () => draw()), pl = sel_([['', 'Toutes les playlists']], () => draw()), chk = h('label', 'chk', '<input type="checkbox"> Seulement celles de ce mode');
    chk.firstChild.onchange = () => draw(); iBar.append(sb, pl, chk); setTimeout(() => si.focus({preventScroll: true}), 50);
    if (!muAll) { iList.append(txt('div', 'lbNone', 'Lecture de NeoMusic…')); muAll = await api.muSongs(); }
    for (const n of api.muPlaylists()) { const o = txt('option', '', n); o.value = n; pl.append(o); }
    const draw = () => {
      if (tab !== 'mu') return;
      const imps = api.imports(), inOrbe = new Set(imps.map(x => x.id)), byId = new Map(muAll.map(x => [x.id, x])), qq = norm(si.value.trim());
      let L = chk.firstChild.checked ? imps.map(x => byId.get(x.id) || {id: x.id, name: x.name, author: '', dur: 0, img: '', pl: 'Fichier importé'}) : muAll;
      if (pl.value) L = L.filter(x => x.pl === pl.value);
      if (qq) L = L.filter(x => norm(x.name + ' ' + x.author).includes(qq));
      const N = L.length; L = L.slice(0, 300);
      iList.replaceChildren(...(N ? [txt('div', 'lbNone', N + ' musique' + (N > 1 ? 's' : '') + ' · ' + inOrbe.size + ' dans ' + modeName() + (N > 300 ? ' · les 300 premières : précise ta recherche' : ''))] : [txt('div', 'lbNone', muAll.length ? 'Aucune musique ne correspond.' : 'Aucune musique dans NeoMusic : ajoutes-en dans NeoMusic, ou importe un fichier dans l\'onglet Fichiers.')]),
        ...L.map(x => {
          const on = inOrbe.has(x.id), r = h('div', 'tr px' + (on ? ' in' : '')), th = h('div', 'th', x.img ? '' : ICON.note); if (x.img) th.style.backgroundImage = `url("${x.img.replace(/"/g, '%22')}")`;
          const mid = h('div'); mid.append(txt('b', '', x.name), txt('small', '', [x.author, x.dur ? mmss(x.dur) : '', x.pl].filter(Boolean).join(' · ')));
          const right = h('div'); if (on) right.append(txt('span', 'inTag', ('Dans ' + modeName()).toUpperCase()));
          const b = txt('button', on ? 'btn del px' : 'btn main px', on ? 'Retirer' : 'Ajouter');
          b.onclick = async () => {
            if (on) { api.dropImport(x.id); say('« ' + x.name + ' » retiré de ' + modeName() + '.'); return draw(); }
            if (!x.t) return; b.disabled = true; b.textContent = '…'; say('Analyse de « ' + x.name + ' » : Orbe cherche son tempo et ses temps forts…', true);
            try { await api.addMu(x); say(api.msg() || '« ' + x.name + ' » ajouté.'); } catch (e) { say('Impossible : ' + e.message); }
            draw();
          };
          right.append(b); r.append(th, mid, right); return r;
        }));
    };
    draw();
  }
  // le catalogue osu! (miroir osu.direct) : recherche, statut, écoute de l'extrait, téléchargement
  // un catalogue qui ne répond pas : dire pourquoi, en clair, avec un bouton pour réessayer
  const netFail = (e, retry) => { const box = h('div', 'lbNone'), m = String(e?.message || e), off = !navigator.onLine || /fetch|network|réseau|Failed/i.test(m);
    const say = off ? 'Pas de connexion à ce catalogue : vérifie ta connexion Internet.' : 'Le site de ce catalogue ne répond pas pour le moment.';
    const d = txt('div', '', say); d.title = m; const r = txt('button', 'btn px', 'Réessayer'); r.style.marginTop = '12px'; r.onclick = retry; box.append(d, r); return box; };
  function osuTab(gm) {
    const [sb, si] = srchBox('Chercher une map osu! (titre, artiste, mappeur) ou coller son lien', () => run()), st = sel_([['1', 'Classées'], ['4', 'Aimées'], ['', 'Toutes']], () => run());
    // Rain : le nombre de touches (seules les difficultés à ce nombre restent)
    const kk = gm === 'touches' ? sel_([['', 'Toutes les touches'], ['4', '4K'], ['5', '5K'], ['6', '6K'], ['7', '7K']], () => run()) : null, cat = ['orbe', 'touches', 'tambour'].includes(gm) ? '' : gm;
    iBar.append(sb, st); if (kk) iBar.append(kk); setTimeout(() => si.focus({preventScroll: true}), 50);
    let tok = 0;
    async function run() {
      const t = ++tok, qv = si.value.trim();
      if (/osu\.ppy\.sh|^\d{3,}$/.test(qv)) { si.value = ''; return get(qv, null); }  // un lien collé : téléchargé tout de suite
      iList.replaceChildren(txt('div', 'lbNone', 'Recherche…'));
      let L; try { L = await api.osuSearch(qv, st.value, gm, gm === 'prisme' ? 4 : +(kk?.value || 0)); } catch (e) { if (t === tok) iList.replaceChildren(netFail(e, () => run())); return; }
      if (t !== tok || tab !== 'osu:' + gm) return;
      const mine = new Set(api.osuMine().filter(x => (x.cat || '') === cat).map(x => x.set)), grid = h('div', 'impGrid');
      for (const s of L) {
        const have = mine.has(s.id), c = h('div', 'bm px' + (have ? ' in' : '')), cv = h('div', 'cv'); cv.style.backgroundImage = `url("${String(s.covers?.card || '').replace(/"/g, '%22')}")`;
        cv.append(txt('span', 'stt', ({ranked: 'CLASSÉE', loved: 'AIMÉE', approved: 'APPROUVÉE', qualified: 'QUALIFIÉE'})[s.status] || 'EN COURS'));
        if (s.preview_url) cv.append(playB(s.id, s.preview_url.replace(/^\/\//, 'https://')));
        const bm = s.beatmaps, lo = bm[0].difficulty_rating, hi = bm.at(-1).difficulty_rating, len = Math.max(...bm.map(b => b.total_length)), bd = h('div', 'bd');
        bd.append(txt('b', '', s.title), txt('small', '', s.artist + ' · map de ' + s.creator), txt('small', '', Math.round(s.bpm) + ' BPM · ' + mmss(len) + ' · ' + bm.length + ' difficulté' + (bm.length > 1 ? 's' : '') + ' · ' + lo.toFixed(1) + (bm.length > 1 ? ' à ' + hi.toFixed(1) : '') + ' étoiles'));
        const row = h('div', 'row'), dots = h('div', 'dots'); for (const b of bm.slice(0, 14)) { const i = h('i'); i.style.background = goldOf(b.difficulty_rating); i.title = b.version + ' · ' + b.difficulty_rating.toFixed(2) + ' étoiles'; dots.append(i); }
        const b = txt('button', have ? 'btn px' : 'btn main px', have ? 'Déjà là' : 'Télécharger'); b.disabled = have; b.onclick = () => get(String(s.id), b, s);
        row.append(dots, b); bd.append(row); c.append(cv, bd); grid.append(c);
      }
      iList.replaceChildren(D_OU(gm), L.length ? grid : txt('div', 'lbNone', 'Aucune map trouvée.'));
    }
    async function get(id, b, bs) {
      if (b) { b.disabled = true; b.textContent = '…'; } say('Téléchargement de la map…', true);
      const tm = setInterval(() => { const m = api.msg(); if (m) iMsg.textContent = m; }, 300);
      try { await api.osuGet(id, cat); const sid = (bs && api.osuMeta(bs.id, {status: bs.status, rk: Date.parse(bs.ranked_date) || 0, sm: Date.parse(bs.submitted_date) || 0}, cat)) || api.osuMine().find(x => (x.cat || '') === cat && String(x.set) === String(id).match(/\d+/g)?.at(-1))?.id; if (b) { b.textContent = 'Déjà là'; b.className = 'btn px'; b.closest('.bm')?.classList.add('in'); } if (sid) goTo(sid, gm); else say('Map ajoutée : elle est dans la liste, avec ses difficultés.'); }
      catch (e) { say('Import impossible : ' + e.message); if (b) { b.disabled = false; b.textContent = 'Télécharger'; } }
      clearInterval(tm);
    }
    run();
  }
  // les catalogues des autres jeux (Rhythia pour Focus, Muse Dash pour Dash, A Dance of Fire and Ice pour Orbit, Beat Saber pour Aegis) : page par page ; une map téléchargée est jouée telle quelle
  function webTab(k) {
    const [site, gm] = WEBS[k], [sb, si] = srchBox('Chercher un titre, un artiste…', () => run(1)), st = sel_(k === 'rhy' ? [['1', 'Classées'], ['', 'Toutes']] : k === 'tuf' ? [['1', 'Faciles à moyennes (P1 à P9)'], ['2', 'Les plus aimées'], ['', 'Les plus récentes']] : [['1', 'Les plus aimées'], ['', 'Les plus récentes']], () => run(1));
    iBar.append(sb, st); setTimeout(() => si.focus({preventScroll: true}), 50);
    let tok = 0, grid = null;
    async function run(pg) {
      const t = ++tok; if (pg === 1) iList.replaceChildren(txt('div', 'lbNone', 'Recherche…'));
      let R; try { R = await api.webList(k, si.value, pg, st.value); } catch (e) { if (t === tok) { if (pg === 1) iList.replaceChildren(netFail(e, () => run(1))); else { iList.querySelector('.rhyMore')?.remove(); const m = txt('button', 'btn px rhyMore', 'Plus de maps (réessayer)'); m.onclick = () => { m.disabled = true; run(pg); }; iList.append(m); } } return; }
      if (t !== tok || tab !== k) return;
      const mine = api.webMine(k);
      if (pg === 1) { grid = h('div', 'impGrid'); iList.replaceChildren(D_OU(gm), R.maps.length ? grid : txt('div', 'lbNone', 'Aucune map trouvée.')); }
      iList.querySelector('.rhyMore')?.remove();
      for (const b of R.maps) {
        const have = mine.has(String(b.id)), c = h('div', 'bm px' + (have ? ' in' : '')), cv = h('div', 'cv');
        if (b.img) cv.style.backgroundImage = `url("${b.img.replace(/"/g, '%22')}")`; else { cv.style.backgroundImage = `url("${decor(k + b.id)}")`; cv.classList.add('pix'); } if (b.stt) cv.append(txt('span', 'stt', b.stt)); if (b.son) cv.append(playB(k + b.id, b.son));
        const bd = h('div', 'bd'), l3 = h('small'); bd.append(txt('b', '', b.title || 'Sans titre'), txt('small', '', (b.artist ? b.artist + ' · ' : '') + 'map de ' + (b.creator || '?')));
        l3.append((b.bpm ? Math.round(b.bpm) + ' BPM · ' : '') + mmss(b.sec)); if (b.st) l3.append(' · ' + b.st.toFixed(2), txt('span', '', ' étoiles sur Rhythia')); if (b.niv) l3.append(' · ', txt('span', '', 'niveaux'), ' ' + b.niv); bd.append(l3);
        const row = h('div', 'row'), dots = h('div', 'dots'); if (b.st) { const i = h('i'); i.style.background = goldOf(b.st); dots.append(i); }
        const bt = txt('button', have ? 'btn px' : 'btn main px', have ? 'Déjà là' : 'Télécharger'); bt.disabled = have; bt.onclick = () => get(b, bt);
        row.append(dots, bt); bd.append(row); c.append(cv, bd); grid.append(c);
      }
      if (R.more) { const m = txt('button', 'btn px rhyMore', 'Plus de maps'); m.onclick = () => { m.disabled = true; run(pg + 1); }; iList.append(m); }
    }
    async function get(b, bt) {
      bt.disabled = true; bt.textContent = '…'; say('Téléchargement de la map…', true);
      try { const sid = await api.webGet(k, b); bt.textContent = 'Déjà là'; bt.className = 'btn px'; bt.closest('.bm')?.classList.add('in'); goTo(sid, gm); }
      catch (e) { say('Import impossible : ' + e.message); bt.disabled = false; bt.textContent = 'Télécharger'; }
    }
    run(1);
  }
  // tes fichiers : un son de ton PC, une map .osz, un lien de map (les outils de l'ancien Orbe, en pixels)
  function filesTab() {
    const box = h('div', 'impFiles'), row = (...k) => { const r = h('div', 'fRow2'); r.append(...k); return r; };
    const osz = txt('button', 'btn main px', 'Importer une map osu! (.osz) ou Rhythia (.sspm)'), aud = txt('button', 'btn px', 'Importer un fichier audio'), [lb, li] = srchBox('Lien d\'une map osu! (osu.ppy.sh/beatmapsets/…)', () => {}), go = txt('button', 'btn px', 'Télécharger');
    osz.onclick = () => api.node('obOsz')?.click(); aud.onclick = () => api.node('rhFile')?.click();
    go.onclick = async () => { const v = li.value.trim(); if (!v) return li.focus({preventScroll: true}); say('Téléchargement de la map…', true); try { await api.osuGet(v); li.value = ''; say('Map ajoutée : elle est dans la liste, avec ses difficultés.'); impTab('files'); } catch (e) { say('Import impossible : ' + e.message); } };
    box.append(txt('h3', '', 'Un fichier de ton PC'), row(osz, aud), txt('small', 'hintI', 'Un son : Orbe trouve son tempo et ses temps forts et en fait quatre difficultés. Les mods se choisissent au moment de jouer.'), txt('h3', '', 'Un lien de map osu!'), row(lb, go));
    const mine = api.osuMine(); box.append(txt('h3', '', 'Tes maps osu! (' + mine.length + ')'));
    for (const s of mine) { const r = h('div', 'tr px in'), mid = h('div'); mid.append(txt('b', '', s.name), txt('small', '', (s.diffs?.length || 0) + ' difficultés' + (s.creator ? ' · map de ' + s.creator : '')));
      const b = txt('button', 'btn del px', 'Retirer'); b.onclick = async () => { await api.dropOsu(s.id); say('« ' + s.name + ' » retirée.'); impTab('files'); }; r.append(h('div', 'th', ICON.circle), mid, b); box.append(r); }
    iList.append(box);
  }

  // ---------- la partie, puis les résultats ----------
  let started = false, watch = 0, bypass = false, idle = 0;
  // le tutoriel du mode : un morceau du jeu, son niveau le plus facile, joué lentement avec une consigne par geste (src/tuto.js)
  async function tutoPlay() {
    const L = sets.filter(s => s.src === 'jeu').flatMap(s => s.diffs); if (!L.length) return;
    const d = L.reduce((a, b) => (b.st ?? 9) < (a.st ?? 9) ? b : a); modsOpen(false); closeSide(); api.full(true);  // le plein écran pendant l'appui, avant toute attente
    clearTimeout(selTimer);  // un choix de map encore en attente remplacerait le tutoriel par la map normale
    sel = {...d, tuto: true}; await api.select(sel); return play();
  }
  let attend = false;
  async function play() {
    if (!sel || attend) return;
    const st = api.st(), ready = st?.info && st.song === sel.song && st.diff === sel.diff && st.mode === 'ready' && !!st.tuto === !!sel.tuto && !st.replay;
    modsOpen(false); closeSide(); api.full(true);  // tout de suite, pendant l'appui : le navigateur refuse le plein écran après une attente
    if (!ready) {
      attend = true; const t0 = performance.now(), d = sel;
      try { await (sel.tuto ? api.select(sel) : pick(sel, true)); while (sel?.k === d.k && api.st()?.mode === 'load' && performance.now() - t0 < 15000) await new Promise(ok => setTimeout(ok, 40)); }  // un mod vient de changer : la map se prépare encore
      finally { attend = false; }
      if (sel?.k !== d.k || api.st()?.mode !== 'ready') return api.full(false); }  // par sa clé : un tri ou un score refait la liste, la même map devient un autre objet
    if (!(await loader())) { show('sel'); return api.full(false); }  // Échap pendant le chargement : retour au choix des maps
    enPartie(); api.press(); cache();
  }
  // revoir un score du classement (comme lazer) : son replay, en plein écran, puis retour aux résultats
  async function watchRp(d, v = 1) {
    if (!(await api.rpHave()).has(+d)) return;
    modsOpen(false); closeSide(); api.full(true); pageCharge(); show('load'); enPartie(); await api.rpWatch(+d, v); cache();
  }
  // la page de chargement reste devant jusqu'à la première image du jeu, et tant que le moteur natif joue dans sa fenêtre : l'ancienne page d'Orbe ne se voit jamais
  function enPartie() { started = false; idle = 0; screen = 'play'; scr.load.classList.add('parti'); clearInterval(watch); watch = setInterval(watchPlay, 100); }
  function cache() { const m = api.st()?.mode; if (screen === 'play' && ['play', 'pause', 'resume', 'fail'].includes(m)) { view.classList.add('obPlay'); root.classList.add('hidden'); } if (screen === 'play' && m === 'native') scr.load.classList.add('natif'); }
  function watchPlay() {
    cache(); const m = api.st()?.mode; if (['play', 'pause', 'resume', 'native'].includes(m)) { started = true; idle = 0; }
    if (!started) return;
    // « Recommencer » repasse un instant par « load » puis « ready » : ne quitter la partie que si elle reste prête (sinon elle continuait sans la mise en page plein écran)
    if (m === 'over') { leavePlay(); results(); } else if (m === 'ready' && ++idle >= 6) { leavePlay(); show('sel'); }
  }
  globalThis.__obScreen = () => screen + (root.classList.contains('hidden') ? ' (caché)' : '');
  api.onLeft?.(() => { if (screen === 'play') { leavePlay(); show('sel'); } });  // « Quitter » dans le moteur natif
  // ---------- le chargement avant la partie, comme le PlayerLoader de lazer : la carte de la map, quelques réglages à droite ;
  // la partie part après 1,5 s si la souris n'est pas sur les réglages (Entrée : tout de suite, Échap : retour). Le moteur natif la prépare pendant ce temps.
  let ldInfo = () => null;
  // la page : l'image de la map en grand, son titre, ce qu'elle contient, les gestes du mode ; en bas la barre et ce qui se passe
  function pageCharge() {
    const L = scr.load, gauche = h('div', 'lG'), cov = h('div', 'lCov'), wm = h('div', 'wMode', MODES.find(x => x.id === mode).icon + '<span></span>'), ws = h('div', 'wStar', ICON.star + '<span></span>'), T = txt('div', 'lT', selSet.title || selSet.name);
    L.className = 'scr load' + (screen === 'load' ? ' on' : ''); wm.lastChild.textContent = modeName(); wm.style.setProperty('--mc', colOf(mode)); ws.lastChild.textContent = (sel.st ?? 0).toFixed(2); ws.style.background = goldOf(sel.st); if ((sel.st ?? 0) < 2.6) ws.style.color = '#fff';
    putCover(cov, selSet, sel); T.classList.toggle('long', T.textContent.length > 22); cov.append(wm, ws, T);
    const faits = h('div', 'lFaits'), N = api.notes(), fait = (v, k, c) => { const d = h('div'); d.append(txt('b', '', v), txt('small', '', k)); if (c) d.style.setProperty('--k', c); faits.append(d); };
    fait(sel.v, artist(selSet)); fait(mmss(sel.len || selSet.len), 'Durée'); fait(String(Math.round(selSet.bpm)), 'BPM'); for (const [n, c, v] of sortes(mode, N).slice(0, 4)) fait(String(v), n, c);
    const g = howTo(); if (selSet.creator && selSet.creator !== 'Orbe') g.append(txt('div', 'lM', 'Map de ' + selSet.creator)); const ms = [...api.modSet()]; if (ms.length) g.prepend(txt('div', 'lMods', ms.join(' ')));
    const bas = h('div', 'lBas', '<div class="lEt"><span class="l1">Préparation de la map</span><span class="l2">La partie se lance</span><span class="l3">La partie se joue dans sa fenêtre</span></div><div class="lKey"><kbd>Échap</kbd><span>Retour</span></div><div class="lBar"><i></i></div>');
    gauche.append(cov, faits, g); L.replaceChildren(gauche, bas); return {L, bar: bas.querySelector('.lBar')};
  }
  function loader() {
    return new Promise(done => {
      const {L, bar} = pageCharge();
      const pan = h('div', 'lPan');
      for (const [title, rows] of [['Affichage', [['obDim', 'Fond assombri'], ['obBlur', 'Flou du fond']]], ['Son', [['rhOffset', 'Décalage audio']]]]) {
        const sec = h('section'); sec.append(txt('h3', '', title));
        for (const [id, label] of rows) {
          const el = api.node(id); if (!el) continue;
          const r = h('label', 'lRow'), top = h('div', 'sTop'), v = txt('b', 'sV', ''), rg = h('input'); rg.type = 'range';
          for (const a of ['min', 'max', 'step']) if (el[a] !== '') rg[a] = el[a]; rg.value = el.value;
          const paint = () => { v.textContent = api.node(id + 'V')?.textContent || el.value; }; paint();
          rg.oninput = () => { el.value = rg.value; for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, {bubbles: true})); paint(); api.natPrepare?.(400); };
          top.append(txt('span', 'sL', label), v); r.append(top, rg); sec.append(r);
        }
        pan.append(sec);
      }
      L.append(pan); show('load'); api.natPrepare?.(0);
      let hover = false, end = false; pan.onpointermove = e => { if (e.movementX || e.movementY) hover = true; };  /* une souris qui bouge sur les réglages, pas une souris immobile sous le panneau qui apparaît */ pan.onpointerleave = () => { hover = false; };
      const t0 = performance.now(), fill = bar.firstChild;
      const fin = ok => { if (end) return; end = true; clearInterval(tm); removeEventListener('keydown', key, true); done(ok); };
      const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'INPUT') { e.preventDefault(); e.stopPropagation(); fin(true); } };
      addEventListener('keydown', key, true);
      ldInfo = () => ({p: Math.round((performance.now() - t0) / 15) / 100, hover, end});
      const tm = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / 1500); fill.style.width = (hover ? Math.min(p, .95) : p) * 100 + '%'; if (p >= 1 && !hover) fin(true); }, 50);
    });
  }
  // la sortie du plein écran : il ne montre que la zone de jeu, le menu resterait caché derrière l'ancienne page d'Orbe (Quitter, retour de partie)
  function leavePlay() { api.full(false); clearInterval(watch); view.classList.remove('obPlay'); root.classList.remove('hidden'); }
  function results() {
    const st = api.st(), g = st.failed ? 'F' : st.grade || 'D', acc = st.acc || 0, c = st.counts || {}, std = api.scoreMode() !== '0';
    const R = scr.res; R.replaceChildren();
    // l'anneau de lazer : les jugements en couleurs tout autour, la précision en fin trait blanc, la note au milieu
    const JC = api.judges ? api.judges().map(j => [j[0], j[1], j[2]]) : [['PARFAIT', '300', '#66ccff'], ['BIEN', '100', '#b3d944'], ['OK', '50', '#ffcc22'], ['RATÉ', 'Raté', '#ed1121']], tot = Math.max(1, JC.reduce((a, j) => a + (c[j[0]] || 0), 0));
    const ring = h('div', 'rRing', '<canvas width="160" height="160"></canvas>'), rg = ring.firstChild.getContext('2d', {willReadFrequently: true}); rg.scale(1 / 3, 1 / 3);
    const arc = k => { rg.clearRect(0, 0, 480, 480); rg.lineCap = 'butt'; const cx = 240, a0 = -Math.PI / 2;
      rg.lineWidth = 26; rg.strokeStyle = '#1d1828'; rg.beginPath(); rg.arc(cx, cx, 190, 0, 7); rg.stroke();
      let a = a0; for (const [key, , col] of JC) { const f = (c[key] || 0) / tot * 2 * Math.PI * k; if (f > 0) { rg.strokeStyle = col; rg.beginPath(); rg.arc(cx, cx, 190, a, a + f); rg.stroke(); } a += f; }
      rg.lineWidth = 8; rg.strokeStyle = '#2e2838'; rg.beginPath(); rg.arc(cx, cx, 222, 0, 7); rg.stroke();
      rg.strokeStyle = '#ffffff'; rg.lineCap = 'butt'; rg.beginPath(); rg.arc(cx, cx, 222, a0, a0 + 2 * Math.PI * acc * k); rg.stroke();
      const im = rg.getImageData(0, 0, 160, 160), px = im.data; for (let i = 3; i < px.length; i += 4) px[i] = px[i] > 120 ? 255 : 0; rg.putImageData(im, 0, 0); };  // des bords nets, en pixels
    const col = {SS: '#a9f2e2', S: '#ffc65c', A: '#7fdd72', B: '#6bb4fa', C: '#cb87f5', D: '#fa7468', F: '#8d869c'}[g]; resCol = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16) / 255);
    // la note dessinée, comme lazer : les grandes images ranking-X des skins sont faites pour l'écran de résultats de l'ancien osu!, pas pour l'anneau
    const gr = txt('div', 'gr rGr gr' + g, g); ring.append(gr);
    // la map en bandeau : son image, son mode, ses étoiles, son titre
    const cov = h('div', 'lCov rCov'), wm = h('div', 'wMode', MODES.find(x => x.id === mode).icon + '<span></span>'), ws = h('div', 'wStar', ICON.star + '<span></span>'), T = txt('div', 'lT', selSet?.title || st.info?.name || ''), nst = (st.gm && st.gm !== 'orbe' ? st.stars : sel?.st) ?? 0;
    wm.lastChild.textContent = modeName(); wm.style.setProperty('--mc', colOf(mode)); ws.lastChild.textContent = nst.toFixed(2); ws.style.background = goldOf(nst); if (nst < 2.6) ws.style.color = '#fff'; if (selSet) putCover(cov, selSet, sel); cov.append(wm, ws, T);
    const info = h('div', 'rInfo'); info.append(txt('div', 'rD', (sel?.v || '') + (st.mods ? ' · ' + st.mods.match(/../g).join(' ') : '') + ' · ' + api.me() + ' · ' + new Date().toLocaleDateString()));
    info.append(txt('div', 'rEng', st.natFps ? 'Joué avec le moteur natif · ' + Math.round(st.natFps) + ' ips' : 'Joué dans Orbe' + (st.natWhy ? ' : ' + st.natWhy : '')));
    if (st.adj) { const el = api.node('rhOffset'), d = txt('div', 'rEng rAdj', 'Tu tapes en moyenne ' + Math.abs(st.adj) + ' ms trop ' + (st.adj > 0 ? 'tard' : 'tôt')), b = h('button', 'btn px', '<span>Corriger le décalage</span>'); info.append(d); d.append(b);  // proposé, jamais fait tout seul (comme lazer)
      b.onclick = e => { e.stopPropagation(); el.value = Math.max(-300, Math.min(300, (+el.value || 0) + st.adj)); el.dispatchEvent(new Event('change', {bubbles: true})); d.textContent = 'Décalage réglé à ' + el.value + ' ms.'; }; }
    const goal = std ? api.std() : st.score || 0, sc = txt('div', 'rScore', '0'); info.append(sc);
    const grid = h('div', 'rGrid'), cell = (k, v, cl) => { const d = h('div', 'px'); d.style.animationDelay = (300 + grid.children.length * 60) + 'ms'; const b = txt('b', '', String(v)); if (cl) b.style.color = cl; d.append(txt('small', '', k), b); grid.append(d); };
    cell('Précision', (acc * 100).toFixed(2) + ' %'); cell('Combo max', (st.maxCombo || 0) + 'x'); cell('pp', st.pp ? Math.round(st.pp) : '—');
    const g1 = grid.cloneNode(false); g1.append(...grid.children); for (const [key, lab, cl] of JC) cell(lab, c[key] ?? 0, cl); grid.style.gridTemplateColumns = `repeat(${JC.length}, 1fr)`;
    info.append(g1, grid);
    // les statistiques de lazer : où tombent tes frappes, et ta vie au fil du morceau
    const he = (st.he || []).map(x => x[1]).filter(v => v != null), W3 = api.win(), lim = W3.at(-1) || 100, stats = h('div', 'rStats');
    const tcv = h('canvas', 'rTime'), hcv = h('canvas', 'rHp'); tcv.width = 640; tcv.height = 160; hcv.width = 640; hcv.height = 160;
    // un mode où l'on est jugé à sa place (pas au moment d'appuyer) n'a pas de timing : on montre à la place les notes réussies et ratées au fil du morceau
    if (!he.length && st.hist?.length) { const q = tcv.getContext('2d'), B = 40, t1 = st.hist.at(-1)[0] + .01, ok = new Array(B).fill(0), no = new Array(B).fill(0); for (const [t, v] of st.hist) (v ? ok : no)[Math.max(0, Math.floor(t / t1 * B))]++;
      const m = Math.max(...ok.map((v, i) => v + no[i])); for (let i = 0; i < B; i++) { const a = ok[i] / m * 140, b = no[i] / m * 140; q.fillStyle = '#66ccff'; q.fillRect(i * 16 + 1, 150 - a, 14, Math.max(1, a)); q.fillStyle = '#ed1121'; q.fillRect(i * 16 + 1, 150 - a - b, 14, b); } }
    else { const q = tcv.getContext('2d'), B = 51, bins = new Array(B).fill(0); for (const v of he) bins[Math.max(0, Math.min(B - 1, Math.round((v / lim + 1) / 2 * (B - 1))))]++;
      const m = Math.max(1, ...bins), bw = 640 / B; bins.forEach((n, i) => { const off = Math.abs((i / (B - 1)) * 2 - 1) * lim; q.fillStyle = off <= W3[0] ? '#66ccff' : off <= W3[1] ? '#b3d944' : '#ffcc22'; const hh = n / m * 130; q.fillRect(i * bw + 1, 145 - hh, bw - 2, Math.max(n ? 3 : 1, hh)); });
      q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(319, 0, 2, 150); }
    { const q = hcv.getContext('2d'), P = st.hpHist || [], t0 = P[0]?.[0] ?? 0, t1 = P.at(-1)?.[0] ?? 1; q.lineWidth = 4; q.lineJoin = 'round';
      if (P.length > 1) { q.beginPath(); P.forEach(([t, v], i) => { const x = (t - t0) / Math.max(.01, t1 - t0) * 636 + 2, y = 150 - v * 140; i ? q.lineTo(x, y) : q.moveTo(x, y); });
        const gd = q.createLinearGradient(0, 10, 0, 150); gd.addColorStop(0, '#8fe388'); gd.addColorStop(.6, '#ffcc22'); gd.addColorStop(1, '#ed1121'); q.strokeStyle = gd; q.stroke(); } }
    const mean = he.length ? he.reduce((a, b) => a + b, 0) / he.length : 0, ur = he.length ? Math.sqrt(he.reduce((a, b) => a + (b - mean) ** 2, 0) / he.length) * 10 : 0;
    const p1 = h('div', 'rPan px'), p2 = h('div', 'rPan px');
    p1.append(txt('small', '', he.length ? 'Répartition du timing' : 'Au fil du morceau'), tcv, txt('em', '', he.length ? 'Écart moyen ' + (mean >= 0 ? '+' : '') + mean.toFixed(1) + ' ms (' + (Math.abs(mean) < .5 ? 'juste' : mean > 0 ? 'en retard' : 'en avance') + ') · UR ' + ur.toFixed(1) : st.hist?.length ? 'En bleu : réussies, en rouge : ratées' : 'Pas de frappe'));
    p2.append(txt('small', '', 'Vie'), hcv, txt('em', '', st.failed ? 'Partie perdue' : 'Partie finie'));
    // ce que ce mode a de particulier : chaque sorte de note, et la précision place par place
    const gm = st.gm || 'orbe', Bl = bilan(gm, api.played(), st.hist, st.hl, api.keys()), p3 = h('div', 'rPan rMode px'), k1 = h('div', 'rSortes'), k2 = h('div', 'rPlaces');
    for (const s of Bl.sortes) { const r = h('div', 'rS', '<span></span><i><b></b><u></u></i><em></em>'); r.style.setProperty('--k', s.col); r.firstChild.textContent = s.nom; r.querySelector('u').style.width = s.reussis / s.total * 100 + '%'; r.querySelector('b').style.width = s.parfaits / s.total * 100 + '%'; r.lastChild.textContent = s.reussis + ' / ' + s.total; r.title = s.parfaits + ' parfaits, ' + (s.reussis - s.parfaits) + ' réussis, ' + (s.total - s.reussis) + ' ratés'; k1.append(r); }
    for (const [n, x, y, w, hh, v] of Bl.places) { const c = h('div', 'rP'); c.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${hh}%;--q:${v == null ? 0 : clamp((v - .5) * 2, 0, 1)}`; c.classList.toggle('vide', v == null); if (n) c.append(txt('small', '', n)); c.append(txt('b', '', v == null ? '—' : Math.round(v * 100) + ' %')); k2.append(c); }
    const worst = Bl.sortes.filter(s => s.reussis < s.total).sort((x, y) => x.reussis / x.total - y.reussis / y.total)[0], pb = h('div', 'rDuo'); pb.append(k1, k2);
    p3.append(txt('small', '', Bl.titre), pb, txt('em', '', !Bl.sortes.length ? 'Aucune note jouée' : worst ? 'À travailler : ' + worst.nom + ', ' + (worst.total - worst.reussis) + ' raté' + (worst.total - worst.reussis > 1 ? 's' : '') + ' sur ' + worst.total : 'Rien ne t\'a échappé'));
    stats.append(p3, p1, p2);
    // tes meilleurs scores sur cette map, avec celui que tu viens de faire
    const cl = h('div', 'rCl'), best = api.top().slice(0, 6); cl.append(txt('h3', '', 'Tes scores sur la map'));
    best.forEach((e, i) => { const l = h('div', 'rCl1' + (Date.now() - e.d < 20000 ? ' neuf' : '')), n = h('div'); n.append(txt('b', '', num(e.s)), txt('small', '', e.a.toFixed(2) + ' % · ' + e.c + 'x' + (e.m ? ' · ' + e.m : ''))); l.append(txt('i', '', String(i + 1)), txt('span', 'gr gr' + e.g, e.g), n); cl.append(l); });
    if (!best.length) cl.append(txt('div', 'lbNone', 'Pas encore de score sur cette map.'));
    const top = h('div', 'rTop'); top.append(ring, info, cl); R.append(cov, top, stats);
    const ft = h('div', 'ft'), back = h('button', 'btn main px', ICON.back + '<span>Retour</span>'), again = h('button', 'btn px', ICON.replay + '<span>Rejouer</span><kbd>Entrée</kbd>');
    back.onclick = () => backToSel(); again.onclick = () => { show('sel'); play(); };  // pas backToSel : son chargement en double relançait la partie sans le plein écran
    ft.append(back, again); R.append(ft);
    // le replay de la partie : prêt dès qu'il est écrit sur le PC
    const voir = h('button', 'btn px', ICON.play + '<span>Revoir</span>'); voir.hidden = true; ft.append(voir); voir.onclick = () => watchRp(st.replay?.R.d || st.rpD);
    (function guette(n) { if (st.replay || st.rpD) { voir.hidden = false; showMe(); } else if (n && voir.isConnected) setTimeout(guette, 300, n - 1); })(20);
    show('res'); showMe();  // tes pp en haut : à jour dès les résultats
    const t0 = performance.now(); (function count() { const k = clamp((performance.now() - t0) / 1100, 0, 1); const e3 = 1 - (1 - k) ** 3; sc.textContent = num(goal * e3); arc(e3); if (k < 1 && screen === 'res') requestAnimationFrame(count); })();
  }
  function backToSel() { show('sel'); if (sel) { wedgeKey = ''; pick(sel, true); } }

  // ---------- le clavier, comme dans osu! ----------
  addEventListener('keydown', e => {
    if (bypass || screen === 'play' || screen === 'load' || document.hidden || e.ctrlKey || e.altKey || e.metaKey) return;  // le chargement a ses touches (Entrée, Échap)
    const k = e.key, inSide = sideOn && e.target.closest?.('.side'), stop = (pd = true) => { if (pd) e.preventDefault(); e.stopImmediatePropagation(); };
    if (ctxEl && k === 'Escape') { stop(); ctxClose(); return; }  // le menu d'une map ouvert : Échap le ferme, rien d'autre
    if (impOn) { if (k === 'Escape') { stop(); closeImp(); } else stop(!/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) && /^( |Enter|Arrow)/.test(k)); return; }  // l'import garde ses champs ; l'ancien Orbe ne voit rien
    if (k === 'Escape') { stop(); if (sideOn) closeSide(); else if (screen === 'sel' && q('.modsP').classList.contains('on')) modsOpen(false); else if (screen === 'sel' && search.value) { search.value = ''; refilter(); } else if (screen === 'sel' || screen === 'res') screen === 'res' ? backToSel() : goMenu(); else if (level !== 'root') setLevel('root'); else openMenu(false); return; }
    if (sideOn) { if (inSide && (k === ' ' || k === 'Enter')) stop(false); else if (!inSide && /^( |Enter|p|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(k)) stop(); return; }  // les réglages (touches au choix…) gardent leurs autres touches
    if (screen === 'menu') {
      const B = [...mBar.children];
      if (k === 'Enter' || k === ' ') { stop(); if (!M.classList.contains('open')) openMenu(true); else (B[kb] || B[0])?.click(); }
      else if (k === 'ArrowRight' || k === 'ArrowLeft') { stop(); if (!M.classList.contains('open')) openMenu(true); kb = clamp(kb + (k === 'ArrowRight' ? 1 : -1), 0, B.length - 1); B.forEach((b, i) => b.classList.toggle('kb', i === kb)); }
      else if (/^(PageUp|PageDown|Home|End|F[0-9]+)$/.test(k)) stop();
      return;
    }
    if (screen === 'prof') { stop(k === 'Escape'); if (k === 'Escape') show(avant); return; }
    if (screen === 'res') { stop(k === 'Enter' || k === ' '); if (k === 'Enter') { show('sel'); play(); } return; }
    // le choix des maps
    const typing = e.target === search;
    if (k === 'ArrowDown' || k === 'ArrowUp') { stop(); step(k === 'ArrowDown' ? 1 : -1); return; }
    if ((k === 'ArrowRight' || k === 'ArrowLeft') && !typing) { stop(); stepSet(k === 'ArrowRight' ? 1 : -1); return; }
    if (k === 'Enter') { stop(); play(); return; }
    if (k === 'F1') { stop(); modsOpen(!q('.modsP').classList.contains('on')); return; }
    if (k === 'F2') { stop(); random(); return; }
    if (k === 'F3') { stop(); toggleSide('set'); return; }
    if (k === 'F4') { stop(); openImp(); return; }
    if (!typing && k.length === 1 && k !== ' ') { search.focus({preventScroll: true}); stop(false); return; }  // taper cherche, comme dans osu!
    stop(k === ' ' && !typing);
  }, true);

  // ---------- l'animation : seulement quand l'onglet est visible (rien quand il est caché) ----------
  let raf = 0, last = 0, lit = false, heureAt = 0, logoAt = 0; const heure = new Intl.DateTimeFormat([], {hour: '2-digit', minute: '2-digit'}), montreHeure = () => { const h = heure.format(new Date()); if (clk.textContent !== h) clk.textContent = h; };  // un seul format, gardé : le refaire coûte 35 ms
  function frame(t) {
    raf = 0; if (document.hidden || screen === 'play') { last = 0; return; }
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    const st = api.st(); if (screen === 'menu') { const R = root.getBoundingClientRect(), L = logoW.getBoundingClientRect(); const k = Math.max(R.width / 320, R.height / 180);  /* le décor est rogné comme object-fit: cover */ home.draw(t / 1000, (L.left + L.width / 2 - R.left - (R.width - 320 * k) / 2) / k / 320, (L.top + L.height / 2 - R.top - (R.height - 180 * k) / 2) / k / 180, (1 - api.beat()) ** 4); } else if (!fond) scene.draw(t / 1000);
    if (fond && (screen !== 'menu' || lit)) { const R = root.getBoundingClientRect(), bt = (1 - api.beat()) ** 4, F = api.fft(); lit = screen !== 'menu';  // une image de plus au retour à l'accueil, pour effacer la lumière
      const [r, g, b] = resCol; if (lit) fond.draw(t / 1000, R.width, R.height, impOn ? {z: 1.06, l: 3, d: .4} : screen === 'load' ? {z: 1.2, l: 1.1, d: .95} : screen === 'res' ? {z: 1.12, l: 2.8, d: .95, r, g, b} : {z: 1.06, l: 1.9, d: 1.1}, bt, F);
      if (screen !== 'sel' && lueur) glow(t / 1000, R.width, R.height, R, bt, F); }
    if (impOn) { const m = api.msg(); if (m && m !== legacyMsg) { legacyMsg = m; iMsg.textContent = m; msgUntil = performance.now() + 8000; } }  // les messages de l'ancien Orbe (import d'un fichier, d'un .osz)
    if (screen === 'sel') { pvBar(); if (!impOn && !sideOn) demo.draw(t, mode, wedgeKey); }
    if (screen === 'menu' || screen === 'sel') {
      const ph = api.beat(), p = (1 - ph) ** 4, open = M.classList.contains('open');
      logo.style.transform = `scale(${(1 + .03 * Math.round(p * 4) / 4 * (open ? .6 : 1)).toFixed(3)})`;
      if (t - logoAt > 15) { logoAt = t;  // 60 fois par seconde suffisent : à 330, l'éclipse prenait 20 % d'un cœur
        screen === 'sel' ? orbDraw(p, t / 1000, api.fft(), colOf(mode), ouvre += ((orbB.matches(':hover, :focus-visible') ? 1 : 0) - ouvre) * .2) : logoDraw(p, t / 1000, api.fft(), '#b9a6f5'); }
    }
    if (screen === 'sel') {
      const far = carH * 1.2; if (Math.abs(scrollTgt - scrollCur) > far) scrollCur = scrollTgt - Math.sign(scrollTgt - scrollCur) * far;  // un grand saut : la liste arrive presque d'un coup
      if (!freeScroll) scrollCur += (scrollTgt - scrollCur) * (1 - Math.exp(-dt * 11)); else { scrollTgt = clamp(scrollTgt, -200, maxScroll()); scrollCur += (scrollTgt - scrollCur) * (1 - Math.exp(-dt * 14)); }
      layout(); barDraw(); refreshWedge();
      if (lueur) { const R = root.getBoundingClientRect(); glow(t / 1000, R.width, R.height, R, (1 - api.beat()) ** 4, api.fft()); }  // après la liste : la lumière colle à la carte qui glisse
    }
    const nm = st?.info?.name || ''; if (np.lastChild.textContent !== nm) np.lastChild.textContent = nm;
    if (t > heureAt) { heureAt = t + 1000; montreHeure(); if (me.querySelector('.av').dataset.pic !== myPic()) showMe(); }  // l'image de profil suit celle de NeoDex
    if (screen === 'sel' && !st?.info && sets.length === 0) rebuild();
    kick();
  }
  function kick() { if (!raf && !document.hidden && screen !== 'play') raf = requestAnimationFrame(frame); }
  ctx.onOpen(() => { showMe(); kick(); });
  montreHeure();
  showMe(); show('menu');
  // la map choisie au départ : celle que l'ancien Orbe a préparée (le dernier morceau joué)
  // (l'ancien Orbe n'a souvent pas fini de la préparer à cet instant : sinon, la dernière map lancée qu'il a gardée)
  const st0 = api.st()?.info ? api.st() : api.last?.(); sets = buildSets();
  const d0 = st0 && sets.flatMap(s => s.diffs).find(d => d.song === st0.song && d.diff === st0.diff);
  if (d0) { sel = d0; selSet = sets.find(s => s.diffs.includes(d0)); setBg(selSet, sel); } else if (sets[0]) { selSet = sets[0]; sel = sets[0].diffs[0]; setBg(selSet); }
  showMods();
  return {root, show, openImp, impTab: t => impTab(t), closeImp, pick: d => pick(d, true), play, off: () => { bypass = true; screen = 'play'; root.classList.add('hidden'); }, state: () => ({ld: ldInfo(), imp: impOn && tab, hid: document.hidden, raf, sc: Math.round(scrollCur), tg: Math.round(scrollTgt), pool: pool.size, kids: car.children.length, H: carH, screen, sel: sel?.k, set: selSet?.k, rows: rows.length, sides: sideOn, level, open: M.classList.contains('open')})};
}
