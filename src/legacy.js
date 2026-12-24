// L'Orbe 1.5.2 tel quel (interface en pixels), le temps que les nouveaux menus le remplacent. Le moteur commun vient de src/engine.
import { seeded, RH, RH_SONGS, RH_SONG_AT, RH_DIFFS } from './engine/songs.js';
import { rhFFT, rhAnalyse, rhBeatMap, rhTier, rhChartImport } from './engine/analyse.js';
import { sspmParse } from './engine/sspm.js';
import { tutoMake } from './tuto.js';
import { ST as CARTE, obStars, obChart, obToB, OB, obToT, obStats, obVarStyle, obClamp, obStarsX, obAt, obBall, obStyle, obEnd, oCl, oSm, oLogi, oErfInv, oErf, oLerp, oRL, oNorm, oCog, OB_STYLES, obEnergy } from './carte.js';
import { obUnzip, obInflate, obOsuCurve, obOsuPts, obOsuParse, obOsuStyle } from './osu-lecture.js';
import { obLzma, obMd5, obOsr } from './osr.js';
import { makeModes, JUDGES, MODS_OF } from './modes.js';
import { MODE_MULT, MODE_TIP } from './mods-modes.js';
import { VOIES, VOIE_IDS, voieSetId, MODE_SETS } from './voies.js';
import { vArt } from './voies-art.js';
import { artOf } from './jeux/art.js';
import MOTEUR_VOIES from 'jeux-moteur-texte';
import { makeStoryboard } from './orbe-storyboard.js';
import { makeMedailles } from './orbe-medailles.js';
import { reprendre } from './orbe-anciens.js';
import { makeProfil, OB_JEUX } from './orbe-profil.js';
import { makeSkin } from './orbe-skin.js';
import { makeNatif } from './orbe-natif.js';
import { makeAmis } from './orbe-amis.js';
import { makeEntrainement } from './orbe-entrainement.js';
import { makeReplay } from './orbe-replay.js';
import { makeDessin } from './orbe-dessin.js';
import { makeDecor } from './orbe-decor.js';
import { makeCartes } from './orbe-cartes.js';
import { makePartie } from './orbe-partie.js';
import { makeImport } from './orbe-import.js';
import { makeMods } from './orbe-mods.js';
import { makeReglages } from './orbe-reglages.js';
import { makeTelecharger } from './orbe-telecharger.js';
import { makeSon } from './orbe-son.js';
import { makeApi } from './orbe-api.js';
import { makeCommandes } from './orbe-commandes.js';
import { makeListe } from './orbe-liste.js';
import { makeModesOrbe } from './orbe-modes.js';
import { makeLisse } from './orbe-lisse.js';
import { makePanneau } from './orbe-panneau.js';
import { makeScore } from './orbe-score.js';
import { makeLancement } from './orbe-lancement.js';
import { makeMusique } from './orbe-musique.js';
// Orbe : Un jeu de rythme à la souris : des orbes apparaissent sur le terrain, un cercle se resserre sur chacun ; clique au moment où il le touche, suis les glissières et fais tourner les toupies. Les 1200 morceaux de Rythme, ou ta propre musique.
// Jeu NeoDex en pixel art dessiné à la main (police bitmap, cadres et boutons en pixels). Il tourne dans le bac à sable de NeoDex.
const HTML = `<div class="appWrap wide">
  <div class="agHead"><span class="label">Orbe</span><span class="hint">Souris pour viser · clic ou W / X pour frapper · garder appuyé sur les glissières · espace : jouer · P : pause</span></div>
  <div class="gMain"><div class="obLeft"><div class="gameBox"><canvas id="gc" width="320" height="240"></canvas></div>
      <div class="sysCard obModBar" id="obModBar"></div>
      <div class="obLow"><div class="sysCard obLb"><b>CLASSEMENT DU NIVEAU</b><div class="obTop" id="obTop"></div></div>
      <div class="sysCard obProf"><div class="obProfTop" id="obProf"></div><div class="gStats" id="gStats"></div></div></div></div>
    <div class="gSide">
      <div class="row obTabs"><button class="btn" id="rhTabSongs">MAPS</button><button class="btn" id="rhTabMine">IMPORTER</button><button class="btn" id="rhTabStats">STATS</button></div>
      <div class="obFilter" id="obFilter"><input class="obSearch" id="obSearch" type="search" placeholder="Chercher une map…" aria-label="Chercher une map"><button class="btn" id="obRand" title="Une chanson au hasard parmi celles affichées">AU HASARD</button>
        <select class="f gSel" id="obFStyle" aria-label="Style"><option value="">Tous les styles</option><option>Sauts</option><option>Streams</option><option>Précision</option><option>Technique</option><option>Glissières</option><option>Mixte</option></select>
        <select class="f gSel" id="obFSrc" aria-label="Origine"><option value="">Toutes les maps</option><option value="jeu">Chansons du jeu</option><option value="imp">Sans les chansons du jeu</option><option value="mine">Mes musiques</option><option value="osu">Maps osu!</option></select><select class="f gSel" id="obFStars" aria-label="Étoiles"><option value="">Toutes les étoiles</option><option value="0">1 ★</option><option value="1">2 ★</option><option value="2">3 ★</option><option value="3">4 ★</option><option value="4">5 ★</option><option value="5">6 ★</option><option value="6">7 ★</option><option value="7">8 ★</option><option value="8">9 ★</option><option value="9">10 ★</option><option value="10">10+ ★ (11 et plus)</option></select>
        <select class="f gSel" id="obFBpm" aria-label="Tempo"><option value="">Tous les tempos</option><option value="0-100">Lent (moins de 100 BPM)</option><option value="100-140">Moyen (100 à 140 BPM)</option><option value="140-999">Rapide (140 BPM et plus)</option></select>
        <select class="f gSel" id="obFLen" aria-label="Durée"><option value="">Toutes les durées</option><option value="0-2">Moins de 2 min</option><option value="2-4">2 à 4 min</option><option value="4-99">4 min et plus</option></select>
        <select class="f gSel" id="obSort" aria-label="Ordre"><option value="">Étoiles</option><option value="name">Titre</option><option value="bpm">Tempo</option><option value="len">Durée</option><option value="grade">Meilleure note</option></select></div>
      <div class="sysCard rhImport" id="rhImport" style="display:none"><div class="row"><button class="btn main" id="obOszBtn">IMPORTER UNE MAP OSU!</button><input type="file" id="obOsz" accept=".osz,.sspm" hidden><button class="btn" id="obOsuWeb">CATALOGUE OSU!</button></div><div class="row"><input class="f" id="obOsuUrl" placeholder="Lien d'une map osu! (osu.ppy.sh/beatmapsets/…)" style="flex:1;min-width:0"><button class="btn" id="obOsuGet">TÉLÉCHARGER</button></div><div class="row"><button class="btn main" id="rhFileBtn">IMPORTER UN FICHIER AUDIO</button><input type="file" id="rhFile" accept="audio/*,.mp3,.m4a,.ogg,.opus,.wav,.flac,.webm" hidden></div><div class="row"><select class="f" id="rhMuList"></select><button class="btn" id="rhMuBtn">CRÉER LE NIVEAU</button></div><div class="row"><label>Difficulté <select class="f" id="rhStars"><option value="1">1 ★</option><option value="2">2 ★</option><option value="3" selected>3 ★</option><option value="4">4 ★</option><option value="5">5 ★</option><option value="6">6 ★</option><option value="7">7 ★</option><option value="8">8 ★</option><option value="9">9 ★</option><option value="10">10 ★</option></select></label></div><span class="hint" id="rhImpMsg">Un fichier ou une musique de NeoMusic : le jeu trouve son tempo et ses temps forts et en fait un niveau.</span></div>
      <div class="hint obScan" id="obScanMsg" hidden></div>
      <div id="rhSongs" data-pxskip></div>
      <div class="obBottom"><button class="btn main" id="gNew">JOUER</button><button class="btn" id="obOptBtn">OPTIONS</button><button class="btn" id="obHelpBtn">AIDE</button></div>
      <div class="sysCard rhOpts" id="obOpts" hidden><div class="row"><button class="btn" id="obOskBtn">IMPORTER UN SKIN OSU!</button><input type="file" id="obOsk" accept=".osk" hidden><button class="btn" id="obOskDel" hidden>RETIRER LE SKIN</button><span class="hint" id="obOskMsg">Un skin osu! (.osk) : ses cercles, son curseur, ses chiffres, ses couleurs et ses sons.</span></div><label title="Le refrain de la chanson choisie, avant de jouer">Écouter avant de jouer <select class="f gSel" id="obPrev"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="La musique">Musique <input type="range" id="rhVol" min="0" max="100" value="70"></label><label title="Les sons de frappe, des glissières et des toupies">Frappes <input type="range" id="obVolHs" min="0" max="100" value="70"></label><label title="Les sons du menu : changer de chanson, de difficulté, la note de fin, les médailles">Menu <input type="range" id="obVolUi" min="0" max="100" value="60"></label><label>Son des clics <select class="f gSel" id="rhClick"><option value="0" selected>Doux</option><option value="1">Clap</option><option value="2">Bois</option><option value="3">Grosse caisse</option><option value="4">Cristal</option><option value="5">Pop</option><option value="6">Charleston</option><option value="7">Caisse claire</option><option value="8">Pluck</option><option value="9">Tok</option><option value="-1">Aucun</option></select></label><label title="La vitesse du curseur en partie (la souris est capturée, sans l'accélération de Windows)">Sensibilité <input type="range" id="obSens" min="0.3" max="3" step="0.05" value="1"> <span id="obSensV">1.00×</span></label><label title="La taille du curseur">Curseur <select class="f gSel" id="obCurSize"><option value="1" selected>1×</option><option value="2">2×</option><option value="3">3×</option></select></label><label title="La traînée du curseur">Traînée <select class="f gSel" id="obTrail"><option value="0" selected>Celle du skin</option><option value="1">Longue</option><option value="2">Aucune</option></select></label><label title="Souris : capturée, sans l'accélération de Windows. Tablette : le curseur est là où pointe le stylet.">Pointage <select class="f gSel" id="obAbs"><option value="0" selected>Souris</option><option value="1">Tablette (absolu)</option></select></label><label title="L'allure des orbes et du curseur">Skin <select class="f gSel" id="obSkin"><option value="L" selected>Lisse (osu!)</option><option value="0">Pixel</option><option value="1">Épuré</option><option value="2">Néon</option><option value="3">Contraste</option><option value="4">Aube</option></select></label><label title="Les sons joués à chaque frappe, comme dans osu!">Hitsounds <select class="f gSel" id="obHs"><option value="0" selected>Normal</option><option value="1">Soft</option><option value="2">Drum</option><option value="3">8-bit</option><option value="5" title="Le jeu de sons écrit dans la map pour chaque note (Normal, Soft ou Drum)">Selon la map</option><option value="-1">Son des clics</option></select></label><label title="Le storyboard et la vidéo de fond de la map osu!, quand elle en a">Storyboard <select class="f gSel" id="obSb"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Assombrit le fond pour mieux voir les orbes">Fond assombri <input type="range" id="obDim" min="0" max="100" step="5" value="20"> <span id="obDimV">20 %</span></label><label title="Floute l'image de fond, comme dans osu!">Flou du fond <input type="range" id="obBlur" min="0" max="8" step="1" value="0"></label><label title="Le volume de tout le jeu">Général <input type="range" id="obMaster" min="0" max="100" value="100"></label><label title="Les sons que la map osu! apporte avec elle, à la place de ceux du skin quand elle en a">Sons de la map <select class="f gSel" id="obMapHs"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Les couleurs de combo choisies par l'auteur de la map">Couleurs de la map <select class="f gSel" id="obMapCol"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Un orbe à gauche s'entend à gauche, un orbe à droite à droite">Sons placés <select class="f gSel" id="obPan"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Le fond s'éclaircit pendant les pauses du morceau">Éclaircir pendant les pauses <select class="f gSel" id="obBrk"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Les bords de l'écran rougissent quand la vie est basse">Bords rouges <select class="f gSel" id="obRed"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Le score, la vie, le combo et les compteurs pendant la partie">Interface en jeu <select class="f gSel" id="obHud"><option value="1" selected>Toujours</option><option value="2">Cachée en jouant</option><option value="0">Jamais</option></select></label><label title="Les cases K1, K2, M1, M2 sur le côté">Compteur de touches <select class="f gSel" id="obKeys"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="En bas : chaque frappe trop tôt (à gauche) ou trop tard (à droite)">Barre d'erreur <select class="f gSel" id="obErr"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Le corps d'une glissière se déroule en apparaissant">Glissières qui se déroulent <select class="f gSel" id="obSnIn"><option value="1">Oui</option><option value="0" selected>Non</option></select></label><label title="Le corps d'une glissière se replie derrière la boule">Glissières qui se replient <select class="f gSel" id="obSnOut"><option value="1">Oui</option><option value="0" selected>Non</option></select></label><label title="Moteur natif : halo lumineux, ondes de choc, brume de chaleur, grain et vignettage (la carte graphique s'en charge)">Effets visuels du moteur <select class="f gSel" id="obFx"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Une lueur de la couleur du combo à chaque orbe touché">Éclat des frappes <select class="f gSel" id="obLight"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Une onde part du curseur à chaque appui">Ondes du curseur <select class="f gSel" id="obRipple"><option value="0" selected>Non</option><option value="1">Oui</option></select></label><label title="Montre la zone où les orbes peuvent apparaître">Bord du terrain <select class="f gSel" id="obBorder"><option value="0" selected>Aucun</option><option value="1">Coins</option><option value="2">Complet</option></select></label><label title="Joue seulement au clavier : les clics ne frappent plus">Boutons de la souris en jeu <select class="f gSel" id="obNoMouse"><option value="0" selected>Actifs</option><option value="1">Désactivés</option></select></label><label title="Le nombre d'images par seconde, en bas à droite pendant la partie">Images par seconde <select class="f gSel" id="obFps"><option value="0" selected>Non</option><option value="1">Oui</option></select></label><label title="Standardisé : sur 1 000 000, comme lazer ; classique : les points d'osu! d'avant">Affichage du score <select class="f gSel" id="obScoreMode"><option value="1" selected>Standardisé</option><option value="0">Classique</option></select></label><label title="La barre de vie reste affichée même quand la partie ne peut pas être perdue">Vie visible avec Sans échec <select class="f gSel" id="obNfHp"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Le son du combo cassé part aussi la première fois, même avec un petit combo">Son du premier combo cassé <select class="f gSel" id="obCbSnd"><option value="1">Oui</option><option value="0" selected>Non</option></select></label><label title="Avec Caché ou Lampe, le premier orbe de la map garde son cercle d’approche">Premier orbe visible avec Caché <select class="f gSel" id="obHdFirst"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="La barre avec la difficulté du morceau en bas, comme lazer, ou le petit rond">Progression du morceau <select class="f gSel" id="obProg"><option value="1">Barre et graphique</option><option value="0" selected>Rond</option></select></label><label title="Les pp de la partie en cours, sous la précision">pp en direct <select class="f gSel" id="obPpLive"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="La mise à l’échelle de lazer : le terrain plus petit au milieu de l’écran">Taille du terrain <input type="range" id="obScale" min="50" max="100" value="100"></label><label title="Décale le terrain réduit vers la gauche ou la droite">Position du terrain (gauche-droite) <input type="range" id="obPosX" min="-50" max="50" value="0"></label><label title="Décale le terrain réduit vers le haut ou le bas">Position du terrain (haut-bas) <input type="range" id="obPosY" min="-50" max="50" value="0"></label><label title="La taille des menus d’Orbe">Taille de l’interface <input type="range" id="obUiScale" min="80" max="130" value="100"></label><label title="Le fond de l’accueil bouge un peu avec la souris">Profondeur des menus <select class="f gSel" id="obParallax"><option value="1" selected>Oui</option><option value="0">Non</option></select></label><label title="Le volume quand NeoDex n’est pas la fenêtre active">Volume en arrière-plan <input type="range" id="obInact" min="0" max="100" value="100"></label><label title="Sans répéter : chaque map une fois avant de revenir ; vraiment au hasard : comme un dé">Au hasard <select class="f gSel" id="obRand"><option value="1" selected>Sans répéter</option><option value="0">Vraiment au hasard</option></select></label><label title="La vitesse du morceau avec DT et NC">Vitesse d’Accéléré <input type="range" id="obDtRate" min="101" max="200" value="150"></label><label title="La vitesse du morceau avec HT et DC">Vitesse de Ralenti <input type="range" id="obHtRate" min="50" max="99" value="75"><input type="range" id="obFlSize" min="50" max="200" value="100"><input type="range" id="obWuRate" min="101" max="200" value="150"><input type="range" id="obWdRate" min="50" max="99" value="75"><input type="range" id="obHdFade" min="0" max="1" value="0"><select id="obNative"><option value="1" selected>Oui</option><option value="0">Non</option></select><select id="obExcl"><option value="0" selected>Non</option><option value="1">Oui</option></select><select id="obFpsCap"><option value="0" selected>Sans limite</option><option value="2">2 fois l’écran</option><option value="1">Celle de l’écran</option></select><input type="range" id="obManiaSpeed" min="1" max="40" value="8"></label><label>Décalage <input type="number" class="f" id="rhOffset" min="-300" max="300" step="5" value="0" style="width:80px" title="Réglé tout seul après chaque partie"> ms</label></div>
      <div class="obHelp" id="obHelp" hidden><div class="hint">Un cercle se resserre sur chaque orbe : vise-le avec la souris et clique (ou W / X) quand le cercle touche l'orbe. Touche-les dans l'ordre de leurs numéros.</div><div class="hint">Glissière : touche son orbe, puis garde le bouton enfoncé et suis la boule jusqu'au bout (et au retour). Toupie : garde appuyé et fais tourner la souris autour du centre avant que l'anneau se referme.</div><div class="hint">Comme dans osu! : une barre de vie (le mod NF empêche de perdre), des mods (EZ, NF, HT, HR, DT, HD, FL), les notes SS à D et le classement de chaque niveau. Garde ² appuyé pour recommencer tout de suite ; Espace passe une longue intro.</div><div class="hint">La difficulté de chaque niveau est calculée sur ses notes : de 1★ à 10★.</div></div>
    </div></div>
</div>`;
const CSS = `.gMain{display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap}
.gameBox{display:grid;place-items:center;padding:10px;background:#05010b;flex:2;min-width:320px;position:relative}
.gameBox canvas{width:100%;image-rendering:pixelated;cursor:var(--cp,pointer);touch-action:none}
.gSide{display:flex;flex-direction:column;gap:14px;flex:1;min-width:250px;max-width:420px}
.gSide .sysCard{display:flex;flex-direction:column}
.gStats{display:grid;grid-template-columns:1fr auto;gap:4px 14px}
.gStats b{text-align:right}
.gameBox canvas{max-width:800px;aspect-ratio:320/240}
.gameBox canvas.wide{max-width:1000px}
.gameBox:fullscreen{padding:0;background:#05010b}
.gameBox:fullscreen canvas{width:auto;height:100vh;max-width:none}
#rhSongs{display:flex;flex-direction:column;gap:10px;max-height:520px;overflow-y:auto;padding:2px 6px 2px 2px}
.rhPager{grid-column:1/-1;display:flex;flex-wrap:nowrap;align-items:center;gap:8px}.rhPager .hint{flex:1;min-width:0;width:auto;margin:0;text-align:center}.rhPager .btn{flex:none;width:auto;margin:0}
.rhSong{position:relative;gap:6px}
.rhSong.on{outline:3px solid var(--acc,#3fe0ff)}
.rhSong .btn{height:30px;font-size:13px;padding:0 8px}
.rhSong .row{flex-wrap:wrap;gap:6px}
.rhDel{all:unset;position:absolute;top:8px;right:10px;cursor:var(--cp,pointer);opacity:.7;font-size:16px}
.rhImport #rhMuList{flex:1;min-width:0}
.rhOpts{flex-direction:row!important;flex-wrap:wrap;gap:16px;align-items:center}
.rhOpts label{display:flex;align-items:center;gap:8px}
.gSide{max-width:460px}
.obTop{display:flex;flex-direction:column;gap:4px;font-size:13px}.obTop .hint{margin:0}
.obMods{display:flex;flex-wrap:wrap;align-items:center;gap:4px;width:100%}
[hidden]{display:none!important}
.gMain{align-items:flex-start}
.obLeft{display:flex;flex-direction:column;gap:12px;flex:2;min-width:320px}
.obLeft .gameBox{flex:none}
.obModBar{display:flex;flex-direction:column;gap:6px}
.obLb .obTop{gap:2px}
.obLow{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}.obLow .obLb{flex:3 1 340px}.obLow .obProf{flex:2 1 240px}
.obLbRow{display:grid;grid-template-columns:22px 34px 1fr auto;align-items:center;gap:8px;padding:2px 4px}
.obLbRow:nth-child(odd){background:rgba(255,255,255,.04)}
.obLbRow .n{color:#a8a0c8}
.obProf{gap:6px!important}
.obProfTop{display:flex;gap:14px;align-items:center}
.obProfTop canvas{flex:none;width:48px;height:48px;image-rendering:pixelated}
.obProfTxt{display:flex;flex-direction:column;gap:4px;flex:1;min-width:0;align-items:stretch;text-align:left}
.obProfTxt .hint{line-height:18px}
.obProgress{height:6px;background:#141024;box-shadow:0 0 0 2px #0a0814;position:relative}
.obProgress i{position:absolute;inset:0 auto 0 0;background:var(--rc,#3fe0ff)}
.obTabs .btn{flex:1;justify-content:center}
.obFilter{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.obFilter .pxSel{flex:1 1 140px;min-width:0}
.obSearch{flex:1 1 180px;min-width:0;height:28px;padding:0 8px;background:#0a0814;color:#e8e0ff;border:2px solid #544680;font:13px monospace;outline:none}
.obSearch:focus{border-color:#3fe0ff}
#rhSongs.obCar{display:block;height:max(460px,calc(100vh - 330px));max-height:none;overflow-y:auto;overflow-x:hidden;padding:0;position:relative;scrollbar-width:none}
#rhSongs.obCar::-webkit-scrollbar{width:0;height:0;display:none}
.obCarIn{position:relative}
.obCar .obCard{position:absolute;left:18px;right:6px;display:flex;flex-direction:column;gap:2px;padding:6px 10px 6px 14px;background:#141024;box-shadow:inset 0 0 0 2px #2a2246,inset 6px 0 0 var(--sc,#3a3058);cursor:var(--cp,pointer);transition:transform .15s ease-out,background .1s}
.obCar .obCard:hover{background:#1c1634;box-shadow:inset 0 0 0 2px #544680,inset 6px 0 0 var(--sc,#3a3058)}
.obCar .obCard.on{background:#1e1834;box-shadow:inset 0 0 0 2px #3fe0ff,inset 6px 0 0 #3fe0ff,0 0 0 2px #0a0814}
.obCar .obCard.nav{box-shadow:inset 0 0 0 2px #ffd84a,inset 6px 0 0 var(--sc,#3a3058)}
.obCar .obCard .hint{line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.obCar .obCard .obCardTop{min-height:22px}
.obDots{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.obCatH{position:absolute;left:6px;right:6px;height:30px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;color:var(--sc);box-shadow:inset 0 -2px 0 var(--sc)}
.obCatH b{zoom:1.25}
.obCardR{display:flex;gap:8px;align-items:center;flex:none}
.obChip{padding:1px 6px 2px;background:var(--dc,#3a3058);color:var(--dt,#e8e0ff);box-shadow:0 0 0 2px #0a0814;line-height:18px}
.obCar .obCardTop{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.obCar .obCardTop b{zoom:1.25;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.obCard .obCardTop b .pxT,.obCard .hint .pxT{white-space:nowrap}  /* les lettres en pixels ne reviennent pas à la ligne : le titre reste dans sa carte */  /* un long titre : coupé avec « … » (le titre entier dans l’infobulle) */
.obChip .pxI{width:10px!important;height:10px!important;margin:0 0 0 3px}
.obDiffRow>span:nth-child(2){zoom:1.25}
.obDiffs{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.obDiffRow{display:grid;grid-template-columns:12px 1fr auto auto;gap:10px;align-items:center;height:34px;padding:0 10px;background:#0f0b1e;box-shadow:inset 0 0 0 2px #2a2246;cursor:var(--cp,pointer)}
.obDiffRow:hover{background:#1a1430}
.obDiffRow.on{background:#2a2246;box-shadow:inset 0 0 0 2px var(--dc,#3fe0ff)}
.obDiffRow>i{width:10px;height:10px;background:var(--dc,#3a3058);box-shadow:0 0 0 2px #0a0814}
.obBottom{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px}
.obBottom .btn{justify-content:center}
.obLbRow:hover{background:rgba(63,224,255,.08)}
.obCardImg{width:100%;image-rendering:pixelated;display:block}
.obCardTop{display:flex;justify-content:space-between;align-items:center;gap:8px}
.obCardTop b{overflow:hidden;text-overflow:ellipsis}
.obG{flex:none;display:inline-block;vertical-align:middle;width:26px;height:17px;margin:0 5px;font-size:0;image-rendering:pixelated}.obG>*{display:none}
.obDiff::before{content:'';flex:none;width:8px;height:8px;background:var(--dc,#3a3058);box-shadow:0 0 0 2px #0a0814}
.obScan{text-align:center}
.obMedals{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.obMedal{display:grid;grid-template-columns:28px 1fr;gap:0 8px;align-items:center;padding:3px;background:rgba(255,255,255,.03)}
.obMedal canvas{grid-row:span 2;width:28px;height:28px;image-rendering:pixelated}
.obMedal.off{opacity:.45}
.obMedal span{font-size:12px;line-height:16px}
.obRow{display:flex;justify-content:space-between;gap:8px;font-size:13px}.obRow span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.obChartC{width:100%;image-rendering:pixelated;display:block;margin:4px 0 8px}`;
/* ---------- l'habillage pixel art, dessiné à la main : police bitmap (accents compris), cadres, boutons, icônes ----------
   Tout est en pixels pleins, agrandis par 2 sans lissage : aucun dégradé, aucune ombre floue. */
const PXK = (() => {
  // chaque lettre : ses lignes, de haut en bas, à partir de la ligne 2 de la case (0-1 : accents des majuscules, 9-10 : jambages)
  const S = {
    A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.', C: '.###. #...# #.... #.... #.... #...# .###.',
    D: '####. #...# #...# #...# #...# #...# ####.', E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....',
    G: '.###. #...# #.... #.### #...# #...# .####', H: '#...# #...# #...# ##### #...# #...# #...#', I: '### .#. .#. .#. .#. .#. ###',
    J: '..### ...#. ...#. ...#. #..#. #..#. .##..', K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
    M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# ##..# #.#.# #..## #...# #...# #...#', O: '.###. #...# #...# #...# #...# #...# .###.',
    P: '####. #...# #...# ####. #.... #.... #....', Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#',
    S: '.#### #.... #.... .###. ....# ....# ####.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', U: '#...# #...# #...# #...# #...# #...# .###.',
    V: '#...# #...# #...# #...# #...# .#.#. ..#..', W: '#...# #...# #...# #.#.# #.#.# ##.## #...#', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
    a: '..... ..... .###. ....# .#### #...# .####', b: '#.... #.... ####. #...# #...# #...# ####.', c: '..... ..... .###. #.... #.... #.... .###.',
    d: '....# ....# .#### #...# #...# #...# .####', e: '..... ..... .###. #...# ##### #.... .###.', f: '..## .#.. #### .#.. .#.. .#.. .#..',
    g: '..... ..... .#### #...# #...# #...# .#### ....# .###.', h: '#.... #.... ####. #...# #...# #...# #...#', i: '.#. ... ##. .#. .#. .#. ###',
    'ı': '... ... ##. .#. .#. .#. ###', j: '...# .... ..## ...# ...# ...# ...# #..# .##.', k: '#... #... #..# #.#. ##.. #.#. #..#',
    l: '##. .#. .#. .#. .#. .#. ###', m: '..... ..... ##.#. #.#.# #.#.# #.#.# #...#', n: '..... ..... ####. #...# #...# #...# #...#',
    o: '..... ..... .###. #...# #...# #...# .###.', p: '..... ..... ####. #...# #...# #...# ####. #.... #....', q: '..... ..... .#### #...# #...# #...# .#### ....# ....#',
    r: '.... .... #.## ##.. #... #... #...', s: '..... ..... .#### #.... .###. ....# ####.', t: '.#.. .#.. #### .#.. .#.. .#.. ..##',
    u: '..... ..... #...# #...# #...# #..## .##.#', v: '..... ..... #...# #...# #...# .#.#. ..#..', w: '..... ..... #...# #...# #.#.# #.#.# .#.#.',
    x: '..... ..... #...# .#.#. ..#.. .#.#. #...#', y: '..... ..... #...# #...# #...# #...# .#### ....# .###.', z: '..... ..... ##### ...#. ..#.. .#... #####',
    0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.', 2: '.###. #...# ....# ...#. ..#.. .#... #####',
    3: '####. ....# ....# .###. ....# ....# ####.', 4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.',
    6: '.###. #.... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. .#... .#... .#...', 8: '.###. #...# #...# .###. #...# #...# .###.',
    9: '.###. #...# #...# .#### ....# ....# .###.',
    '.': '. . . . . . #', ',': '.. .. .. .. .. .# .# #.', ':': '. . # . . . #', ';': '.. .. .# .. .. .# .# #.', '!': '# # # # # . #',
    '?': '.###. #...# ....# ...#. ..#.. ..... ..#..', "'": '# # . . . . .', '"': '#.# #.# ... ... ... ... ...', '-': '... ... ... ### ... ... ...',
    '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', '/': '....# ...#. ...#. ..#.. .#... .#... #....', '(': '.# #. #. #. #. #. .#', ')': '#. .# .# .# .# .# #.',
    '%': '##..# ##.#. ...#. ..#.. .#... .#.## #..##', '·': '. . . # . . .', '×': '..... ..... #...# .#.#. ..#.. .#.#. #...#',
    '<': '...# ..#. .#.. #... .#.. ..#. ...#', '>': '#... .#.. ..#. ...# ..#. .#.. #...', '=': '.... .... #### .... #### .... ....',
    '_': '..... ..... ..... ..... ..... ..... #####', '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.', '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
    '…': '..... ..... ..... ..... ..... ..... #.#.#', '«': '..... ..#.# .#.#. #.#.. .#.#. ..#.# .....', '»': '..... #.#.. .#.#. ..#.# .#.#. #.#.. .....',
    '◀': '...# ..## .### #### .### ..## ...#', '▶': '#... ##.. ###. #### ###. ##.. #...', '→': '..... ..#.. ...#. ##### ...#. ..#.. .....',
    '←': '..... ..#.. .#... ##### .#... ..#.. .....', '↑': '..#.. .###. #.#.# ..#.. ..#.. ..#.. ..#..', '↓': '..#.. ..#.. ..#.. ..#.. #.#.# .###. ..#..',
    '*': '..... #.#.# .###. ##### .###. #.#.# .....', '[': '## #. #. #. #. #. ##', ']': '## .# .# .# .# .# ##', '|': '# # # # # # #',
    '@': '.###. #...# #.### #.#.# #.### #.... .###.', '€': '..### .#... ####. .#... ####. .#... ..###', '$': '..#.. .#### #.#.. .###. ..#.# ####. ..#..',
    '°': '.#. #.# .#. ... ... ... ...', '~': '..... ..... .#..# #.##. ..... ..... .....', '♪': '..##. ..#.# ..#.. ..#.. .##.. ###.. .#...',
  };
  const ACC = { a: ['..#', '.#.'], g: ['#..', '.#.'], c: ['.#.', '#.#'], d: ['...', '#.#'], t: ['.#.#', '#.#.'], z: ['.#.', '##.'] };  // aigu, grave, circonflexe, tréma, tilde, cédille
  const COMP = { é: 'ea', è: 'eg', ê: 'ec', ë: 'ed', á: 'aa', à: 'ag', â: 'ac', ä: 'ad', í: 'ıa', ì: 'ıg', î: 'ıc', ï: 'ıd', ó: 'oa', ò: 'og', ô: 'oc', ö: 'od',
    ú: 'ua', ù: 'ug', û: 'uc', ü: 'ud', ÿ: 'yd', ñ: 'nt', ç: 'cz', É: 'Ea', È: 'Eg', Ê: 'Ec', Ë: 'Ed', Á: 'Aa', À: 'Ag', Â: 'Ac', Ä: 'Ad', Í: 'Ia', Î: 'Ic', Ï: 'Id',
    Ó: 'Oa', Ô: 'Oc', Ö: 'Od', Ú: 'Ua', Ù: 'Ug', Û: 'Uc', Ü: 'Ud', Ñ: 'Nt', Ç: 'Cz' };
  const SUB = { 'œ': 'oe', 'Œ': 'OE', '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', ' ': ' ', ' ': ' ', '•': '·', '✓': 'v', 'ᐸ': '<', 'ᐳ': '>', '＜': '<', '＞': '>', '｜': '|', '／': '/', '！': '!', '？': '?', '（': '(', '）': ')', '：': ':', '　': ' ' };  // ᐸ ᐳ : les < > des titres YouTube
  const H = 11, glyphs = new Map(); let raster;
  function glyph(ch) {
    let g = glyphs.get(ch); if (g) return g;
    const px = [], add = (rows, ox, oy) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([ox + x, oy + y]); });
    const c = COMP[ch], src = S[c ? c[0] : ch]; let w = 3;
    if (src) {
      const rows = src.split(' '); w = Math.max(...rows.map(r => r.length)); add(rows, 0, 2);
      if (c) { const a = ACC[c[1]]; add(a, Math.floor((w - a[0].length) / 2), c[1] === 'z' ? 9 : /[A-Z]/.test(c[0]) ? 0 : 1); }
    } else if (ch !== ' ') {  // japonais, emoji… : la lettre du système, réduite à des pixels nets (sans lissage) sur la même hauteur que la police
      const q = (raster ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })), RW = 16;
      q.canvas.width = RW; q.canvas.height = H; q.font = '11px "MS Gothic", "Yu Gothic UI", Meiryo, "Segoe UI Symbol", sans-serif'; q.fillStyle = '#000'; q.fillText(ch, 0, 10);
      const d = q.getImageData(0, 0, RW, H).data; let mx = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < RW; x++) if (d[(y * RW + x) * 4 + 3] > 110) { px.push([x, y]); mx = Math.max(mx, x + 1); }
      w = mx || 3;
      if (!px.length) { w = 5; add(['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#####'], 0, 2); }  // vraiment inconnue : une petite case
    }
    g = { w, px }; glyphs.set(ch, g); return g;
  }
  function layout(text) {
    let x = 0; const items = [];
    for (const ch of String(text)) for (const c of SUB[ch] ?? ch) { const g = glyph(c); items.push([g, x]); x += g.w + 1; }
    return { w: Math.max(0, x - 1), items };
  }
  function draw(g, text, x, y, color, s = 1) {  // (x, y) : coin haut gauche de la case
    const L = layout(text); g.fillStyle = color;
    for (const [gl, ox] of L.items) for (const [px, py] of gl.px) g.fillRect(x + (ox + px) * s, y + py * s, s, s);
    return L.w * s;
  }
  const bmp = new Map();
  function sprite(text, color, s = 1) {  // le texte tout prêt, gardé pour les images suivantes du jeu
    const k = text + '|' + color + '|' + s; let c = bmp.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = Math.max(1, layout(text).w * s); c.height = H * s; draw(c.getContext('2d'), text, 0, 0, color, s);
    if (bmp.size > 400) bmp.delete(bmp.keys().next().value);
    bmp.set(k, c); return c;
  }
  // comme fillText : (x, y) sur la ligne de base, aligné à gauche, au centre ou à droite
  function fill(g, text, x, y, color, s = 1, align = 'left') {
    const c = sprite(String(text), color, s), dx = align === 'center' ? -c.width / 2 : align === 'right' ? -c.width : 0;
    g.drawImage(c, Math.round(x + dx), Math.round(y - 9 * s));
  }
  const scale = size => Math.max(1, Math.round((size || 8) / 8));
  function art(rows, pal, s = 1) {  // un dessin en lignes de caractères, chaque caractère une couleur de la palette (« . » : transparent)
    const c = document.createElement('canvas'); c.width = Math.max(...rows.map(r => r.length)) * s; c.height = rows.length * s;
    const g = c.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * s, y * s, s, s); } } });
    return c;
  }
  return { H, layout, draw, sprite, fill, scale, art };
})();

// les pièces de l'interface, pixel par pixel (K : contour, les autres lettres : la palette du jeu)
const PX_PANEL = ['..KKKKKKKKKKKK..', '.KAAAAAAAAAAAAK.', 'KALAAAAAAAAAALSK', 'KAAKKKKKKKKKKSSK', 'KAAKHHHHHHHHKSSK', 'KAAKHDDDDDDDKSSK', 'KAAKHDDDDDDDKSSK', 'KAAKHDDDDDDDKSSK',
  'KAAKHDDDDDDDKSSK', 'KAAKHDDDDDDDKSSK', 'KAAKHDDDDDDDKSSK', 'KAAKHDDDDDDDKSSK', 'KAAKKKKKKKKKKSSK', 'KALSSSSSSSSSSLSK', '.KSSSSSSSSSSSSK.', '..KKKKKKKKKKKK..'];
const PX_CARD = ['.KKKKKKKKKK.', 'KFFFFFFFFFFK', 'KFHHHHHHHHFK', 'KFHDDDDDDDFK', 'KFHDDDDDDDFK', 'KFHDDDDDDDFK', 'KFHDDDDDDDFK', 'KFHDDDDDDDFK', 'KFHDDDDDDDFK', 'KFSSSSSSSSFK', 'KFFFFFFFFFFK', '.KKKKKKKKKK.'];
const PX_BTN = ['.KKKKKKKKKK.', 'KWWWWWWWWWWK', 'KWMMMMMMMMBK', 'KWMMMMMMMMBK', 'KWMMMMMMMMBK', 'KWMMMMMMMMBK', 'KWMMMMMMMMBK', 'KWMMMMMMMMBK', 'KBBBBBBBBBBK', 'KKKKKKKKKKKK', 'KDDDDDDDDDDK', '.KKKKKKKKKK.'];
const PX_BTN_DOWN = ['............', '............', '.KKKKKKKKKK.', 'KBBBBBBBBBBK', 'KBMMMMMMMMWK', 'KBMMMMMMMMWK', 'KBMMMMMMMMWK', 'KBMMMMMMMMWK', 'KBMMMMMMMMWK', 'KBMMMMMMMMWK', 'KWWWWWWWWWWK', '.KKKKKKKKKK.'];
const PX_TRACK = ['.KKKKKKKKKK.', 'KDDDDDDDDDDK', 'KDDDDDDDDDDK', 'KDDDDDDDDDDK', 'KHHHHHHHHHHK', '.KKKKKKKKKK.'];
const PX_KNOB = ['.KKKKK.', 'KWWWWWK', 'KWAAABK', 'KWAAABK', 'KKKKKKK', 'KWAAABK', 'KWAAABK', 'KBBBBBK', 'KDDDDDK', '.KKKKK.'];
const PX_RAIL = ['KDDDDDDK', 'KDDDDDDK', 'KDDDDDDK', 'KDDHHDDK'];
const PX_ICONS = {
  play: ['kk......', 'kakk....', 'kaaakk..', 'kaaaaakk', 'kaaaaaak', 'kaaaaakk', 'kaaakk..', 'kakk....', 'kk......'],
  full: ['www...www', 'w.......w', 'w.......w', '.........', '....a....', '.........', 'w.......w', 'w.......w', 'www...www'],
  note: ['...aaaaaa', '...aaaaaa', '...a....a', '...a....a', '...a....a', '.aaa..aaa', 'aaaa.aaaa', 'aaaa.aaaa', '.aa...aa.'],
  star: ['....g....', '....g....', '...ggg...', 'ggggwgggg', '.ggwwwgg.', '..ggggg..', '..oo.oo..', '.oo...oo.', '.o.....o.'],
  crown: ['g...g...g', 'gg.ggg.gg', 'ggggggggg', 'grgggggrg', 'ggggggggg', 'ooooooooo'],
  folder: ['oooo.....', 'oggoooooo', 'ggggggggg', 'ggggggggg', 'ggggggggg', 'ggggggggg', 'ooooooooo'],
  vol: ['....w....', '...ww..b.', 'wwwww.b.b', 'wwwww.b.b', 'wwwww.b.b', 'wwwww.b.b', '...ww..b.', '....w....'],
  clock: ['..wwwww..', '.w.....w.', 'w...a...w', 'w...a...w', 'w...aaa.w', 'w.......w', 'w.......w', '.w.....w.', '..wwwww..'],
  cursor: ['....a....', '..aaaaa..', '.a..a..a.', '.a.....a.', 'aaa.w.aaa', '.a.....a.', '.a..a..a.', '..aaaaa..', '....a....'],
  plus: ['...b...', '...b...', '...b...', 'bbbbbbb', '...b...', '...b...', '...b...'],
  down: ['wwwwwww', '.wwwww.', '..www..', '...w...'],
};

/* habille la page du jeu : root = son conteneur, T = sa palette, icons = [motif du texte, icône] pour les boutons et libellés */
function pxSkin(root, { T, icons = [], emblem, title }) {
  root.classList.add('pxk'); const s = 2, url = c => c.toDataURL();
  const btnPal = (M, W, B, D) => ({ K: T.k, W, M, B, D });
  const BN = btnPal(T.btn, T.btnHi, T.btnLo, T.k2), BH = btnPal(T.btnHov, T.btnHovHi, T.btnLo, T.k2);
  const BA = btnPal(T.acc, T.accL, T.accS, T.accD), BAH = btnPal(T.accL, '#ffffff', T.acc, T.accD);
  const img = { panel: PXK.art(PX_PANEL, { K: T.k, A: T.acc, S: T.accS, L: T.rivet, H: T.hl, D: T.fill }, s),
    card: PXK.art(PX_CARD, { K: T.k, F: T.line, H: T.hl, D: T.fill, S: T.k2 }, s), cardOn: PXK.art(PX_CARD, { K: T.k, F: T.acc, H: T.accS, D: T.fillOn, S: T.accD }, s),
    btn: PXK.art(PX_BTN, BN, s), btnH: PXK.art(PX_BTN, BH, s), btnD: PXK.art(PX_BTN_DOWN, BH, s),
    main: PXK.art(PX_BTN, BA, s), mainH: PXK.art(PX_BTN, BAH, s), mainD: PXK.art(PX_BTN_DOWN, BA, s),
    track: PXK.art(PX_TRACK, { K: T.k, D: T.k2, H: T.line }, s), knob: PXK.art(PX_KNOB, { K: T.k, W: T.accL, A: T.acc, B: T.accS, D: T.accD }, s),
    rail: PXK.art(PX_RAIL, { K: T.k, D: T.k2, H: T.line }, s), tile: PXK.art(T.tile, { x: T.bgDot, ':': T.bgDot2, '+': T.spark, '*': T.spark2 }, s) };
  const u = Object.fromEntries(Object.entries(img).map(([k, c]) => [k, url(c)]));
  const nine = (k, sl) => `border-style:solid;border-width:${sl * s}px;border-image:url(${u[k]}) ${sl * s} fill / ${sl * s}px stretch`;
  const IP = { k: T.k, w: T.text, a: T.acc, b: T.acc2, g: T.gold, o: T.orange, r: T.red, n: T.green, N: T.green2, m: T.muted, s: T.accS };
  const iconUrl = new Map(), icon = name => {
    let v = iconUrl.get(name); if (!v) { const c = PXK.art(PX_ICONS[name] || emblem, IP, s); v = { u: url(c), w: c.width, h: c.height }; iconUrl.set(name, v); }
    const b = document.createElement('b'); b.className = 'pxI'; b.setAttribute('aria-hidden', 'true'); b.style.cssText = `width:${v.w}px;height:${v.h}px;background-image:url(${v.u})`; return b;
  };
  const R = '.pxk.pxk';
  const css = document.createElement('style');
  css.textContent = `html,html body{background:${T.bg} url(${u.tile}) 0 0/${img.tile.width}px ${img.tile.height}px repeat!important}
::-webkit-scrollbar{width:16px;height:16px} ::-webkit-scrollbar-track{background:url(${u.rail}) 0 0/16px 8px repeat-y} ::-webkit-scrollbar-thumb{${nine('main', 4)}} ::-webkit-scrollbar-corner{background:none}
${R}{color:${T.text}}
${R} .px{box-shadow:none;background:none}
${R} .agHead{gap:18px;margin:0}
${R} .agHead .label{display:flex;align-items:center;gap:12px}
${R} .btn,${R} .tab{${nine('btn', 4)};height:auto;min-height:0;padding:0 6px 4px;margin:0;color:${T.text};font:12px/1 monospace;display:inline-flex;align-items:center;gap:6px;filter:none;text-shadow:none;letter-spacing:0;cursor:var(--cp,pointer)}
${R} .btn:hover,${R} .tab:hover{border-image-source:url(${u.btnH})}
${R} .btn:active,${R} .tab:active{border-image-source:url(${u.btnD});padding:4px 6px 0}
${R} .btn.main,${R} .tab.on{border-image-source:url(${u.main});color:${T.k}}
${R} .btn.main:hover,${R} .tab.on:hover{border-image-source:url(${u.mainH})}
${R} .btn.main:active,${R} .tab.on:active{border-image-source:url(${u.mainD})}
${R} .btn:focus-visible,${R} .tab:focus-visible{outline:2px dashed ${T.acc2};outline-offset:2px}
${R} .btn .pxV,${R} .tab .pxV{white-space:nowrap}
${R} .sysCard{${nine('card', 4)};padding:4px 6px;gap:8px;background:none}
${R} .sysCard.on{border-image-source:url(${u.cardOn})}
${R} .sysCard.on>b{color:${T.acc}}
${R} .sysCard>b{color:${T.text}}
${R} .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
${R} .gameBox,${R} .thBox{${nine('panel', 5)};box-shadow:none;background:none;padding:2px;gap:8px;grid-template-rows:auto auto}
${R} .gameBox canvas,${R} .thBox canvas{display:block;background:#05010b}
${R} .gameBox:fullscreen,${R} .thBox:fullscreen{border:0;padding:0;background:#000}
${R} .rhTabs{gap:8px;flex-wrap:wrap}
${R} .hint{color:${T.muted};line-height:24px}
${R} label{color:${T.muted};display:inline-flex;align-items:center;gap:8px}
${R} .rhDel{color:${T.red};top:6px;right:8px}
${R} input[type=range]{-webkit-appearance:none;appearance:none;background:none;height:20px;width:150px}
${R} input[type=range]::-webkit-slider-runnable-track{height:12px;${nine('track', 2)}}
${R} input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:20px;border:0;background:url(${u.knob}) 0 0/100% 100%;margin-top:-8px;cursor:var(--cp,pointer)}
${R} .pxSel{justify-content:space-between;gap:10px;max-width:100%;overflow:hidden}
${R} .rhImport .pxSel{flex:1;min-width:0}
.pxMenu{position:fixed;z-index:50;${nine('card', 4)};padding:2px;max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:2px;color:${T.text}}
.pxMenu button{all:unset;padding:3px 8px;cursor:var(--cp,pointer);white-space:nowrap}
.pxMenu button:hover,.pxMenu button:focus-visible,.pxMenu button.on{background:${T.btnHov};color:${T.text}}
.pxMenu button.on{color:${T.acc}}
.pxT{position:relative;white-space:normal;font:12px/1 monospace;letter-spacing:0;text-transform:none}
.pxT i{display:inline-block;vertical-align:middle;background:currentColor;-webkit-mask:var(--m) 0 0/100% 100% no-repeat;mask:var(--m) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.pxI{display:inline-block;vertical-align:middle;background:0 0/100% 100% no-repeat;image-rendering:pixelated;margin-right:6px}
.pxV>.pxI+.pxI{margin-left:-4px}
.pxSr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
  document.head.append(css);
  // un mot = une image (en masque : sa couleur suit celle du texte), une règle par mot pour ne pas répéter l'image
  const words = new Map(), sheet = document.head.appendChild(document.createElement('style')).sheet;
  const word = w => {
    let k = words.get(w);
    if (!k) { const c = PXK.sprite(w, '#fff', s); k = 'pw' + words.size; words.set(w, k); sheet.insertRule(`.${k}{--m:url(${c.toDataURL()});width:${c.width}px;height:${c.height}px}`, sheet.cssRules.length); }
    const i = document.createElement('i'); i.className = k; return i;
  };
  function render(vis, text, lead) {
    const parts = [], ic = lead && icons.find(([re]) => re.test(text.trim()));
    if (ic) parts.push(icon(ic[1]));
    for (const m of text.matchAll(/(★+)|(\s+)|([^\s★]+)/g)) {
      if (m[1]) for (const _ of m[1]) parts.push(icon('star'));
      else if (m[2]) parts.push(document.createTextNode(' '));
      else parts.push(word(m[3]));
    }
    vis.replaceChildren(...parts);
  }
  const lead = node => node.parentElement?.matches('button,label,.tab,.btn') && !node.previousSibling;
  function pixText(node) {  // le texte reste dans la page (lecteur d'écran, copier) ; on voit ses lettres en pixels
    const wrap = document.createElement('span'), sr = document.createElement('span'), vis = document.createElement('span');
    wrap.className = 'pxT'; sr.className = 'pxSr'; vis.className = 'pxV'; vis.setAttribute('aria-hidden', 'true');
    const first = lead(node); node.replaceWith(wrap); sr.append(node); wrap.append(sr, vis); render(vis, node.data, first);
  }
  function pxSelect(sel) {  // une liste déroulante en pixels ; la vraie reste cachée et garde sa valeur et ses événements
    sel.dataset.px = '1'; sel.style.display = 'none';
    const b = document.createElement('button'), lab = document.createElement('span'); b.type = 'button'; b.className = 'btn pxSel'; b.append(lab, icon('down')); sel.after(b);
    const sync = () => { const t = sel.selectedOptions[0]?.textContent || '—'; if (lab.dataset.t !== t) { lab.dataset.t = t; lab.textContent = t; } };
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(sel, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(); } });
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, characterData: true, attributes: true });
    sel.addEventListener('change', sync);
    b.onclick = () => {
      document.querySelector('.pxMenu')?.remove();
      const m = document.createElement('div'), r = b.getBoundingClientRect(); m.className = 'pxMenu'; m.setAttribute('role', 'listbox');
      for (const o of sel.options) {
        const it = document.createElement('button'); it.type = 'button'; it.textContent = o.textContent; it.className = o.selected ? 'on' : ''; it.setAttribute('role', 'option');
        it.onclick = () => { sel.value = o.value; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); close(); b.focus(); };
        m.append(it);
      }
      root.append(m);
      const below = innerHeight - r.bottom; m.style.minWidth = r.width + 'px'; m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 4) + 'px';
      m.style.top = (below > m.offsetHeight + 8 || below > r.top ? r.bottom + 2 : r.top - m.offsetHeight - 2) + 'px';
      const close = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); removeEventListener('blur', close); };
      const out = e => { if (!m.contains(e.target) && e.target !== b && !b.contains(e.target)) close(); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); b.focus(); } };
      addEventListener('pointerdown', out, true); addEventListener('keydown', key, true); addEventListener('blur', close);
      (m.querySelector('.on') || m.firstChild)?.focus();
    };
    sync();
  }
  const SKIP = 'select,option,textarea,script,style,canvas,.pxT,[data-pxskip]';
  let queued = false;
  function pass() {
    queued = false;
    root.querySelectorAll('select.gSel:not([data-px])').forEach(pxSelect);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), todo = [];
    for (let n; (n = w.nextNode());) if (n.data.trim() && n.parentElement && !n.parentElement.closest(SKIP)) todo.push(n);
    todo.forEach(pixText);
  }
  new MutationObserver(ms => {
    for (const m of ms) if (m.type === 'characterData') { const wrap = m.target.parentNode?.closest?.('.pxT'); if (wrap) render(wrap.lastChild, m.target.data, false); }
    if (!queued) { queued = true; queueMicrotask(pass); }
  }).observe(root, { childList: true, subtree: true, characterData: true });
  // le titre : grosses lettres à contour, trois tons, et l'emblème du jeu
  const lab = root.querySelector('.agHead .label');
  if (lab) {
    const L = PXK.layout(title), c = document.createElement('canvas'), g = c.getContext('2d'), on = [];
    c.width = L.w + 3; c.height = PXK.H + 3;
    for (const [gl, ox] of L.items) for (const [x, y] of gl.px) on.push([ox + x + 1, y + 1]);
    g.fillStyle = T.k; for (const [x, y] of on) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [2, 2], [1, 2], [2, 1]]) g.fillRect(x + dx, y + dy, 1, 1);
    for (const [x, y] of on) { g.fillStyle = y <= 5 ? T.accL : y <= 7 ? T.acc : T.accS; g.fillRect(x, y, 1, 1); }
    const big = document.createElement('canvas'), z = 4; big.width = c.width * z; big.height = c.height * z;
    const bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
    const t = document.createElement('b'); t.className = 'pxI'; t.style.cssText = `width:${big.width}px;height:${big.height}px;background-image:url(${big.toDataURL()})`;
    const e = PXK.art(emblem, IP, 3), em = document.createElement('b'); em.className = 'pxI'; em.style.cssText = `width:${e.width}px;height:${e.height}px;background-image:url(${e.toDataURL()})`;
    const sr = document.createElement('span'); sr.className = 'pxSr'; sr.textContent = lab.textContent;
    lab.dataset.pxskip = '1'; lab.replaceChildren(em, t, sr);
  }
  pass();
}

export default async function (ctx) {
  // l'état qui change pendant qu'Orbe est ouvert (la partie en cours rh, le son rhCtx, la toile g, le skin…) : un objet, pour que les
  // morceaux sortis de ce fichier (orbe-*.js) le lisent et l'écrivent comme ici ; un nouvel objet à chaque ouverture d'Orbe
  const etat = {};
  const view = ctx.view;
  if (!ctx.host) { view.textContent = "Ce plugin doit être approuvé par NeoDex pour s'ouvrir."; return; }
  const host = ctx.host, { el, toast, sfx } = host;
  const folder = ctx.folder;
  // « neo.musicXxx » va au côté système de NeoMusic (son main.js), comme dans Rythme
  const MU_ID = 'neodex.music', MU_EV = { onMusicHotkey: 'music:hotkey', onMusicProgress: 'music:progress' };
  const neo = new Proxy({}, { get: (_, k) => { const n = ctx.neo;
    if (typeof k !== 'string') return n[k];
    if (MU_EV[k]) return cb => n.onPluginMain(e => { if (e.id === MU_ID && e.name === MU_EV[k]) cb(e.data); });
    const m = /^music([A-Z]\w*)$/.exec(k);
    return m ? (...a) => n.pluginMain(MU_ID, 'music:' + m[1][0].toLowerCase() + m[1].slice(1), ...a) : n[k];
  } });
  host.addStyle(CSS);
  view.innerHTML = HTML;
  pxSkin(view.querySelector('.appWrap'), { title: "ORBE", T: {"k": "#0a0814", "k2": "#141024", "fill": "#1e1834", "fillOn": "#2a2246", "hl": "#362c58", "line": "#544680", "acc": "#3fe0ff", "accL": "#b0f4ff", "accS": "#1a9ac0", "accD": "#0a3a4a", "rivet": "#b0f4ff", "btn": "#362c58", "btnHi": "#6a5aa0", "btnLo": "#141024", "btnHov": "#463a70", "btnHovHi": "#8a7ac0", "text": "#f4f0ff", "muted": "#b8b0d8", "acc2": "#ffd84a", "gold": "#ffd84a", "orange": "#ffa030", "red": "#ff4a5a", "green": "#7ee07a", "green2": "#2f8a3a", "bg": "#0c0a18", "bgDot": "#1e1834", "bgDot2": "#141024", "spark": "#544680", "spark2": "#ffd84a", "tile": ["................", "...:............", "................", "..........+.....", "................", "................", ".....:..........", "................", "................", ".............:..", "................", "..+.............", "................", ".........:......", "................", "................"]},
  emblem: ["....kkkk....", "..kkwwwwkk..", ".kww....wwk.", ".kw.kkkk.wk.", "kw.kwaaak.wk", "kw.kaaaak.wk", "kw.kaaask.wk", "kw.kassk..wk", ".kw.kkkk.wk.", ".kww....wwk.", "..kkwwwwkk..", "....kkkk...."],
  icons: [[/^PLEIN/, "full"], [/^IMPORTER/, "folder"], [/^CRÉER/, "plus"], [/^CHANSONS/, "note"], [/^MES MUSIQUES/, "folder"], [/^NOUVELLE/, "play"], [/^RECORDS/, "crown"]] });
  const $ = id => view.querySelector('#' + id) || document.getElementById(id);
  // une erreur rattrapée n'est plus muette : une ligne dans moteur-journal.txt (dossier des données d'Orbe), une seule fois par endroit
  // (les endroits gardés silencieux sont ceux où l'échec est normal : arrêter un son déjà fini, quitter un plein écran absent…)
  const obErrQ = [], obErrSeen = new Set(); etat.obErrId = null;
  etat.obTuto = false;  // le prochain morceau choisi est-il le tutoriel du mode ? (api.select avec tuto)
  const obErrFlush = () => { if (etat.obErrId) for (const m of obErrQ.splice(0)) neo.pluginMain(etat.obErrId, 'moteur:note', m).catch(e => console.warn('journal', e)); };
  const obErr = (w) => (e) => { if (obErrSeen.has(w) || obErrSeen.size > 60) return; obErrSeen.add(w); const m = 'erreur rattrapée (legacy.js:' + w + ') : ' + String(e?.stack || e?.message || e).slice(0, 400); console.warn(m); obErrQ.push(m); obErrFlush(); };
  const doc = async n => { try { return await folder.read(n); } catch { return null; } };
  const games = { best: {}, ...(await doc('games')) };
  if (!games.anciens) for (const id of ['neodex.orbe', 'neodex.orbeessai']) try { const docs = await neo.pluginMain(id, 'anciens:lire'); if (docs) { reprendre(games, docs); await folder.write('games', games); break; } } catch (e) { obErr('anciens')(e); }  // une fois : les scores des anciens jeux de rythme
  CARTE.games = games;  // carte.js lit le style et la variante choisis
  etat.gamesTimer = null;
  const saveGames = () => { clearTimeout(etat.gamesTimer); etat.gamesTimer = setTimeout(() => { etat.gamesTimer = null; folder.write('games', games).catch(obErr('418')); }, 500); };
  const best = (k, v) => { const b = games.best[k]; if (b == null || v > b) { games.best[k] = v; saveGames(); return true; } return false; };
  const gstore = (k, init) => (games[k] ??= init);
  // la page Trophées de NeoDex (3.4.8) : chaque palier de médaille est un succès ; un NeoDex plus ancien n'a pas ctx.games
  const obTrophies = async H => {
    if (!ctx.games) return; const had = (await ctx.games.get().catch(() => null))?.succes || {};
    for (const m of obMedals(H)) for (let t = 1; t <= m.tier; t++) { const id = m.tiers.length > 1 ? m.id + '-' + t : m.id; if (!had[id]) ctx.games.unlock(id, true).catch(obErr('424')); }
    const fin = obFin(H), ppJ = OB_JEUX.map(m => obProfile(m).pp), rec = [['pp-total', Math.round(ppJ.reduce((a, b) => a + b, 0))], ...OB_JEUX.map((m, i) => [m === 'orbe' ? 'pp' : 'pp-' + m, Math.round(ppJ[i])]), ['combo', obMax(H, h => h.c)], ['precision', obMax(fin, h => h.a)]];
    for (const [k, v] of rec) if (v > 0) ctx.games.record(k, v).catch(obErr('426'));
  };
function gameLoop(st, appKey, update, draw) {
  cancelAnimationFrame(st.raf);
  const STEP = 1000 / 60; let acc = 0, last = performance.now();
  const frame = t => {
    if (!view.classList.contains('on')) { st.raf = 0; if (st.mode === 'play') st.mode = 'pause'; return; }  // leaving the tab pauses the game
    st.raf = requestAnimationFrame(frame);
    acc += Math.min(200, t - last); last = t;
    const f0 = performance.now(); while (acc >= STEP) { if (st.mode === 'play') update(); st.tick++; acc -= STEP; }
    const f1 = performance.now(); rhRes(); draw(); (st.fprof ??= []).push([f1 - f0, performance.now() - f1, t - performance.now()]); if (st.fprof.length > 400) st.fprof.shift();
  };
  st.raf = requestAnimationFrame(frame);
}
function gameText(g, w, lines, y0) {  // lignes centrées en police pixel, sur une bande sombre
  g.fillStyle = 'rgba(11,3,28,.72)'; g.fillRect(0, y0 - 14, w, lines.length * 14 + 14);
  lines.forEach(([text, color, size], i) => PXK.fill(g, text, w / 2, y0 + i * 14, color, PXK.scale(size), 'center'));
}
const px = (g, color, x, y, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };
function sprite(g, rows, x, y, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) px(g, c, x + i, y + j); } }); }
const pxFont = (g, text, x, y, color, size = 8, align = 'left') => { const s = PXK.scale(size); PXK.fill(g, text, x + s, y + s, '#05010b', s, align); PXK.fill(g, text, x, y, color, s, align); };

const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
// petits outils communs aux jeux : une toile pré-dessinée, la position du pointeur dans le canevas, un bip
const cnv = (w, h, fn) => { const c = el('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g); return c; };
const spr = (rows, pal) => cnv(Math.max(...rows.map(r => r.length)), rows.length, g => sprite(g, rows, 0, 0, pal));
etat.W = 320; const H = 240, cv = $('gc'); etat.g = cv.getContext('2d');  // let : l'interface cachée (réglage) se dessine sur une toile à part g.imageSmoothingEnabled = false;
// 1.6 : la toile est dessinée à la taille de l'écran (K fois 400 × 240), plus agrandie par le navigateur : rien de flou
etat.rhK = 1;
function rhRes() {
  const k = etat.rh && obOskOn() && ['play', 'pause', 'resume', 'fail'].includes(etat.rh.mode) ? 1 : Math.max(1, Math.min(8, Math.ceil((cv.offsetWidth || etat.W) * (devicePixelRatio || 1) / etat.W)));  // avec un skin, la toile en pixels est cachée sous la couche nette : à sa taille de base (beaucoup moins de travail pour la carte graphique)
  if (k !== etat.rhK || cv.width !== etat.W * k) { etat.rhK = k; cv.width = etat.W * k; cv.height = H * k; etat.g.imageSmoothingEnabled = false; }
  etat.g.setTransform(etat.rhK, 0, 0, etat.rhK, 0, 0);
}
etat.obRect = null; etat.obRectF = -1;  // la place de la toile, relue une fois par image (obDraw) : une souris à 1000 Hz ne recalcule plus la page à chaque mouvement
const cvRect = () => etat.obRect && etat.obRectF === etat.rhFrame ? etat.obRect : (etat.obRectF = etat.rhFrame, etat.obRect = cv.getBoundingClientRect());
etat.rhFrame = 0;
const cpos = e => { const r = cvRect(); return [(e.clientX - r.left) / r.width * etat.W, (e.clientY - r.top) / r.height * H]; };
etat.actx = null;
const beep = (f, d = .1, type = 'square', slide = 0, vol = .08) => { try { etat.actx ??= new AudioContext(); const o = etat.actx.createOscillator(), gn = etat.actx.createGain(), t = etat.actx.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(gn).connect(etat.actx.destination); o.start(t); o.stop(t + d + .02); } catch (e) { obErr('465')(e); } };
const keyOk = e => view.classList.contains('on') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
const showStats = rows => $('gStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', '', a), el('b', '', String(b))]));
const muId = t => t ? (t.url ? 'url:' + t.url : 'file:' + (t.file || '')) : '';  // la bibliothèque de NeoMusic, lue telle quelle
etat.mu = null;
const muLoad = () => neo.musicLoad().then(d => { etat.mu = d; });

const {rhImports, rhAnalysed, rhLoadImport, rhLoadSong, obImpHere, rhAddImport, rhKitMake, rhPlayKit, rhClick, rhHook, rhAudio, rhRenderSong, rhLatency, rhTime, rhNow, rhDrawAll, rhStars, rhStarCache, rhSongStars, rhStarTxt} = makeMusique({gstore, neo, toast, etat, saveGames, rhList, $, rhSelect, cv, get rhBar() { return rhBar; }, get RHG() { return RHG; }, get obOskSfx() { return obOskSfx; }, get obMasV() { return obMasV; }});  // orbe-musique.js
const MLancement = makeLancement({cv, etat, rhNow, obRpRestore, obWide, rhRenderSong, obExercise, obOsuLoad, rhImports, rhLoadImport, rhLoadSong, obModsLoad, obStatsM, gstore, rhHook, rhStars, $, saveGames, rhList, gameLoop, rhDrawAll, obPreview, obStretch, ctx, neo, obErrFlush, games, rhAudio, obHs, obBgHi, obErr, obFileBytes, obWin, obPlay, obLoopBuf, rhCheckEnd, get obVidStop() { return obVidStop; }, get OB_EX() { return OB_EX; }, get obOsuSets() { return obOsuSets; }, get RHG() { return RHG; }, get GMX() { return GMX; }, get obRate() { return obRate; }, get RHG0() { return RHG0; }, get obImpStars() { return obImpStars; }, get obModTxt() { return obModTxt; }, get obBg() { return obBg; }, get OB_THEMES() { return OB_THEMES; }, get OSK_UI() { return OSK_UI; }, get obOskSfx() { return obOskSfx; }, get obModMult() { return obModMult; }, get obMasV() { return obMasV; }, get obOskCol() { return obOskCol; }, get obDfName() { return obDfName; }});  // orbe-lancement.js
const {rhBar, obSrc, rhFull, obNat, obNatProbe, obNatPrepare, rhBegin, rhPress, rhPause} = MLancement;
function rhSelect(...a) { return MLancement.rhSelect(...a); }
const MScore = makeScore({etat, $, rhFull, gstore, best, saveGames, rhList, rhInfo, obSecEnd, obAnaShow, gameText, rhStarTxt, H, px, pxFont, get obModMult() { return obModMult; }, get RHG() { return RHG; }, get obOskSfx() { return obOskSfx; }, get obDfName() { return obDfName; }});  // orbe-score.js
const {obStd, obShown, rhHit, rhMissed, rhScreens, rhCurve} = MScore;
function obWin(...a) { return MScore.obWin(...a); }
function rhCheckEnd(...a) { return MScore.rhCheckEnd(...a); }
const MPanneau = makePanneau({games, el, etat, rhStarCache, rhStarTxt, $, rhSongStars, gstore, saveGames, rhImports, obTrainCards, obPpCard, obFriendCard, obRpCard, obOrder, obItems, obCarousel, obOsuCards, rhAnalysed, clock, rhSelect, muLoad, obErr, muId, obOszImport, host, obOsuDrop, folder, toast, view, neo, rhAddImport, rhFull, rhAudio, rhClick, rhPause, obProfShow, showStats, obWide, obOsuRestar, obModsLoad, obModsUi, gameLoop, rhDrawAll, get obStarCol() { return obStarCol; }, get obOsuSets() { return obOsuSets; }, get obProfile() { return obProfile; }, get obStatsPage() { return obStatsPage; }, get obHash() { return obHash; }, get obB64() { return obB64; }, get GMX() { return GMX; }, get obOsuCache() { return obOsuCache; }, get obOskImport() { return obOskImport; }, get obOskLoad() { return obOskLoad; }, get obUi() { return obUi; }, get obDimShow() { return obDimShow; }, get obSensShow() { return obSensShow; }, get RHG() { return RHG; }});  // orbe-panneau.js
const {obClearFilters, obOsuLink, webList, webGet, obMasV, rhOpen} = MPanneau;
function rhList(...a) { return MPanneau.rhList(...a); }
function rhInfo(...a) { return MPanneau.rhInfo(...a); }

/* ---------- Orbe : des orbes apparaissent sur le terrain, un cercle d'approche se resserre sur chacun : clique (ou W / X) au moment où il le touche,
   suis la boule des glissières bouton enfoncé, et fais tourner la souris sur les toupies. Les orbes d'un même combo sont numérotés. ---------- */
const MMods = makeMods({etat, $, gstore});  // orbe-mods.js
const {OB_MODS, OB_UNRANKED, OB_SY, OB_EXCL, obHdFd, obHdOn, obRate, obMod, obModTxt, obModMult, obModMultOf, obGrade} = MMods;
function obStretch(...a) { return MMods.obStretch(...a); }
function obStatsM(...a) { return MMods.obStatsM(...a); }
// les maps osu! importées : la liste (dans les données du jeu), les fichiers (musique, fond, difficultés) dans le dossier du plugin, synchronisés avec les autres PC
const obDfName = () => RH_DIFFS[etat.rh.diff] || (etat.rh.info?.ver ? (etat.rh.info.ver.length > 14 ? etat.rh.info.ver.slice(0, 13) + '…' : etat.rh.info.ver) : 'Perso');  // le nom du niveau (celui du mappeur pour une map osu!)
// les maps importées avant la 1.3.6 : leur style, retrouvé une fois depuis leurs fichiers
async function obOsuStyleFill() {
  let ch = false;
  for (const s of obOsuSets()) for (const d of s.diffs) if (!d.sy) try { const m = obOsuParse(new TextDecoder().decode(await obFileBytes(d.f))); if (m) { d.sy = obOsuStyle(m); ch = true; } } catch (e) { obErr('1963')(e); }
  if (ch) { saveGames(); rhList(); }
}
const obOsuSets = () => gstore('orbeOsu', []);
async function obOsuRestar() {  // les étoiles des maps importées avant la 1.3.8, recalculées comme osu! (une seule fois)
  if (games.orbeOsuSt === 2 || obOsuRestar.on) return; obOsuRestar.on = true; let ch = false;
  try {
    for (const s of obOsuSets()) {
      for (const d of s.diffs) try { const m = obOsuParse(new TextDecoder().decode(await obFileBytes(d.f))); if (m && !m.mode) { d.st = obStarsX(m.notes, m.od, 1, {cs: m.cs, ar: m.ar}).stars; ch = true; } } catch (e) { obErr('1971')(e); }
      s.diffs.sort((a, b) => a.st - b.st);
    }
    games.orbeOsuSt = 2; saveGames(); if (ch) rhList();
  } finally { obOsuRestar.on = false; }
}
const obOsuCache = new Map();  // id -> {buffer, bg}, pour cette session
const MImport = makeImport({folder, $, obErr, obOsuSets, obOsuCache, obClearFilters, saveGames, etat, toast, rhSelect, cnv, H, rhAudio, games, el, rhStarTxt, clock, get obSbImport() { return obSbImport; }, get GMX() { return GMX; }, get rhList() { return rhList; }, get obSbLoad() { return obSbLoad; }});  // orbe-import.js
const {obB64, obHash} = MImport;
function obFileBytes(...a) { return MImport.obFileBytes(...a); }
function obOszImport(...a) { return MImport.obOszImport(...a); }
function obOsuDrop(...a) { return MImport.obOsuDrop(...a); }
function obOsuLoad(...a) { return MImport.obOsuLoad(...a); }
function obOsuCards(...a) { return MImport.obOsuCards(...a); }
// les skins osu! (.osk) : tout ce qu'un skin d'osu! change en partie, comme osu! lazer : cercles (et ceux des glissières), chiffres, cercle d'approche,
// glissières (boule, cercle de suivi, flèche, tics), points de suivi, jugements (300, 100, 50, raté, et les variantes de fin de combo), éclat de frappe,
// toupie (ancien et nouveau style), barre de vie, score, précision, combo, curseur et traînée, touches, passer l'intro, pause, échec, pauses du morceau,
// comboburst, notes et icônes des mods dans les menus, fond du menu ; les animations à plusieurs images ; les sons (3 jeux de frappes, glissière, toupie,
// combo cassé, échec, applaudissements, pauses du morceau) ; les réglages du skin.ini. Dessinés nets (en HD) par-dessus le terrain en pixels.
// shortcut: un seul skin à la fois (le nouveau remplace l'ancien), sans le compte à rebours (Orbe n'en a pas) ni les sons des menus ; à revoir si on en garde plusieurs
const {OSK_HS, OSK_UI, obOskPick, obOskImport, obOskLoad, obOskKit, obOskSfx, obOskA, obOskHas, obOskOn, obOskCol, obOskKeys, obOskImg, obOskNote, obOskPauseOn, obOskHud, obOskSpin} = makeSkin({etat, $, folder, obErr, obB64, games, saveGames, obFileBytes, OB_SY, obHdFd, obHdOn, H, get obSet() { return obSet; }, get obPlayBuf() { return obPlayBuf; }, get obApK() { return obApK; }, get obNeed() { return obNeed; }});  // orbe-skin.js (les get : d�clar�s plus bas, lus � l'appel)
etat.obHiC = null; etat.obNullG = null; etat.obBgHiC = null;
const MLisse = makeLisse({etat, cv, H, $, obOskKeys, obOskHud, obOskImg, obOskPick, obOskLoad, obErr, obOsuStyleFill, obModMult, obStatsM, obMod, OB_SY, obRate, obModTxt, games, obDisc, obPrep, obFlashCnv, obOskKit, rhKitMake, obTopShow, rhCheckEnd, rhNow, obDraw, obRpHud, obGrade, obAccChk, obFail, obHp, obHs, obReadyDraw, obPauseDraw, obResumeDraw, obFailDraw, obResults, gstore, toast, obTrophies, obRpSave, obAnaShow, saveGames, rhList, get obDfName() { return obDfName; }, get obBg() { return obBg; }, get OB_THEMES() { return OB_THEMES; }, get obPP() { return obPP; }, get obTheme() { return obTheme; }, get obKey() { return obKey; }, get obSet() { return obSet; }, get obGain() { return obGain; }, get obProfile() { return obProfile; }, get obMedals() { return obMedals; }, get OB_TIER() { return OB_TIER; }, get obUi() { return obUi; }, get OB_PPM() { return OB_PPM; }});  // orbe-lisse.js
const {obHi, obPpPlan, obPpLive, obHiEnd, RHG} = MLisse;
function obBgHi(...a) { return MLisse.obBgHi(...a); }
const RHG0 = Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(RHG)).filter(([, d]) => 'value' in d && typeof d.value === 'function').map(([k, d]) => [k, d.value]));  // les crochets du mode Orbe (ses fonctions ; help reste un accesseur), remis quand on y revient
etat.obGM = ['touches', 'tambour', ...VOIE_IDS].includes(games.orbeMode) ? games.orbeMode : 'orbe';
const GMX = makeModes({binds: () => gstore('orbeKeysG', {}), rh: () => etat.rh, now: () => rhNow(), ctx: () => etat.rhCtx, box: () => cv.parentElement, val: id => $(id)?.value, stats: (d, len) => obStatsM(d, len), rate: () => obRate(),
  mods: () => etat.obModSet, modTxt: () => obModTxt(), modMult: () => obModMult(), scoreMode: () => $('obScoreMode').value, ago: e => obAgo(e), checkEnd: t => rhCheckEnd(t),
  fail: () => obFail(), comboBreak: () => { if (!obOskSfx('combobreak', .6)) rhPlayKit(10, .3); }, hs: n => obHs(n, 'head'), buf: (b, v, pan) => obPlayBuf(b, v * +$('obVolHs').value / 70, pan),
  menu: i => obMenuDo(i), dim: () => +$('obDim').value / 100,
  diff: () => obDfName(), bg: (w, h) => { const full = etat.rh?.info?.bg?.full || etat.rh?.info?.bg || obBg(etat.rh?.theme || OB_THEMES[0]).full; return full ? obBgHi(full, w, h, full.full || full.width === 480 ? 0 : 3) : null; },
  bars: (a, b) => { const out = []; if (!etat.rh?.c) return out; let m = Math.ceil(obToB(etat.rh.c, Math.max(0, a)) / 4); for (let k = 0; k < 16; k++) { const t = obToT(etat.rh.c, (m + k) * 4); if (t > b) break; out.push(t); } return out; },
  saveHist: x => { obModeHist(x); obTrophies(games.orbeHist); },
  saveRp: x => { const R = etat.rh, h = games.orbeHist.at(-1); obRpSave({song: typeof R.song === 'number' ? RH_SONGS[R.song].id : R.song, diff: R.diff, mods: [...etat.obModSet], key: h.k, n: h.n, df: h.df, s: h.s, a: h.a, g: h.g, cb: h.c, pp: h.pp, ...x}).then(d => { if (d && etat.rh === R && obKey() === h.k) R.rpD = d; }); }});
const MModesOrbe = makeModesOrbe({etat, gstore, saveGames, OB_MODS, games, GMX, rhSelect, rhList, obHash, get obModsShow() { return obModsShow; }});  // orbe-modes.js
const {obModsFor, obModsKeep, obSetMode, obStack, obTarget, obRandom} = MModesOrbe;
function obModeHist(...a) { return MModesOrbe.obModeHist(...a); }
function obModsLoad(...a) { return MModesOrbe.obModsLoad(...a); }
const MPartie = makePartie({etat, obMod, rhNow, rhTime, rhLatency, obTarget, obRandom, obStack, obPpPlan, obOskSfx, rhPlayKit, obWin, $, obRpStep, rhMissed, obRecFrame, obOskOn, obOskHas, rhHit, rhKitMake, OSK_HS, obSrc, rhSelect, rhBegin, rhFull, get obLock() { return obLock; }});  // orbe-partie.js
const {obNoteTf, obBrA, obFieldCur, obApK, obBreak, obGain, obLogic, obPress, obNeed, obSet, obPlayBuf, obSkip, obRetry, OB_MENU, obMenuAt, obResumeTry, obKey} = MPartie;
function obAccChk(...a) { return MPartie.obAccChk(...a); }
function obPrep(...a) { return MPartie.obPrep(...a); }
function obHp(...a) { return MPartie.obHp(...a); }
function obFail(...a) { return MPartie.obFail(...a); }
function obHs(...a) { return MPartie.obHs(...a); }
function obPlay(...a) { return MPartie.obPlay(...a); }
function obLoopBuf(...a) { return MPartie.obLoopBuf(...a); }
function obMenuDo(...a) { return MPartie.obMenuDo(...a); }
// les points de performance (pp), traduits du code d'osu! (ppy/osu, version 20260706) : la visée, la vitesse, la précision, la lecture et la Lampe,
// selon les étoiles de la map avec les mods. Comme pour une partie d'osu! stable (précision « classique » des glissières), les ratés « effectifs »
// sont estimés d'après le combo ; AR et OD sont pris après HR/EZ et la vitesse (DT/HT). Auto ne donne rien.
// shortcut: sans l'estimation des ratés par le score d'osu! stable (Orbe n'a pas ce score), celle par le combo est prise
// o : n300, n100, n50, miss, combo, fc (le combo maximal d'Orbe), od, ar, rate, mods
const {obPP, obProfile, obPage, obStatsPage, obHistStyle} = makeProfil({etat, OB_UNRANKED, games, el, px, obPPSeries, obCardBox, rhStarTxt, get obRank() { return obRank; }, get obMedals() { return obMedals; }, get OB_TIER() { return OB_TIER; }, get obBadge() { return obBadge; }, get obNum() { return obNum; }, get obLen() { return obLen; }});  // orbe-profil.js (les get : d�clar�s plus bas, lus � l'appel)
$('rhTabStats').onclick = () => { etat.rhTab = 'stats'; rhList(); $('rhTabStats').blur(); };
const MListe = makeListe({games, gstore, rhStarCache, etat, RHG, rhImports, obImpHere, obOsuSets, $, rhList, ctx, rhAudio, view, px, pxFont, clock, rhStarTxt, obDfName, obRing, obDisc, obKey, get obMe() { return obMe; }, get obUi() { return obUi; }, get obGo() { return obGo; }, get obNum() { return obNum; }});  // orbe-liste.js
const {obStarCol, OB_GRADES, obLen, OB_CATS, obImpStars} = MListe;
function obItems(...a) { return MListe.obItems(...a); }
function obOrder(...a) { return MListe.obOrder(...a); }
function obPreview(...a) { return MListe.obPreview(...a); }
function obReadyDraw(...a) { return MListe.obReadyDraw(...a); }
// le rang, selon ton total de pp : de Débutant à Légende ; un insigne en pixels (un losange de la couleur du rang, une marque par rang)
const {obRank, obBadge, OB_TIER, obFin, obMax, obMedals, obUi} = makeMedailles({etat, el, px, obHistStyle, $, beep, get obNum() { return obNum; }});  // orbe-medailles.js (les get : d�clar�s plus bas, lus � l'appel)
const MCartes = makeCartes({etat, $, el, obStarCol, OB_CATS, games, rhStarTxt, clock, obUi, rhPress, rhSelect, toast, obProfile, obRank, obFin, obMedals, px, obBadge, pxFont, obMax, OB_MODS, obRpRestore, OB_EXCL, gstore, obModsKeep, saveGames, obModMult, obSet, obPlayBuf, get obLock() { return obLock; }, get rhList() { return rhList; }, get obItems() { return obItems; }});  // orbe-cartes.js
const {obGo, obNavCat, obNav, obNavDiff, obModsShow, obDimShow, obNum} = MCartes;
function obCarousel(...a) { return MCartes.obCarousel(...a); }
function obCardBox(...a) { return MCartes.obCardBox(...a); }
function obProfShow(...a) { return MCartes.obProfShow(...a); }
function obPPSeries(...a) { return MCartes.obPPSeries(...a); }
function obModsUi(...a) { return MCartes.obModsUi(...a); }
function obTopShow() {
  const box = $('obTop'), vi = document.querySelector('.obVarInfo'); if (vi && etat.rh?.info) vi.textContent = etat.rh.var ? 'variante ' + (etat.rh.var + 1) + (obVarStyle(etat.rh.info.key) ? ' · ' + obVarStyle(etat.rh.info.key) : '') : 'la map de départ';
  const vs = document.querySelector('.obVarSt'); if (vs?.parentElement) vs.parentElement.hidden = !!etat.rh?.info?.osu; if (vs && etat.rh?.info) { vs.value = obVarStyle(etat.rh.info.key) || ''; vs.disabled = etat.rh.mode !== 'ready' && etat.rh.mode !== 'over'; }
  if (!box || !etat.rh?.info) return;
  const L = (games.orbeTop || {})[obKey()] || [], day = d => { const x = new Date(d); return String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0'); };
  box.replaceChildren(el('span', 'hint', etat.rh.info.name + ' · ' + (obDfName())),
    ...(L.length ? L.map((e, i) => { const r = el('div', 'obLbRow'); r.append(el('span', 'n', String(i + 1)), el('span', 'obG obG' + e.g, e.g), el('b', '', obNum(e.s)),
      el('span', 'hint', e.a.toFixed(2) + ' % · ' + e.c + 'x' + (e.m ? ' · ' + e.m : '') + (e.pp ? ' · ' + Math.round(e.pp) + ' pp' : '') + ' · ' + day(e.d))); return r; })
      : [el('span', 'hint', 'Pas encore de partie finie sur ce niveau.')]),
    ...(typeof obFriends === 'function' ? obFriends().flatMap(f => f.t.filter(x => x[0] === obKey()).map(x => { const r = el('div', 'obLbRow'); r.append(el('span', 'n', '★'), el('span', 'obG obG' + x[3], x[3]), el('b', '', obNum(x[1])), el('span', 'hint', f.n + ' · ' + (+x[2]).toFixed(2) + ' %' + (x[5] ? ' · ' + x[5] : '') + (x[4] ? ' · ' + x[4] + ' pp' : ''))); return r; })) : []));
}
// les dessins : orbes et anneaux en pixels, préparés une fois par couleur et par taille
// les skins, au choix dans les réglages : l'allure des orbes (la couleur d'un pixel selon sa distance d au centre), du cercle d'approche, des numéros, du curseur et de sa traînée
etat.obCurS = 1; etat.obCX = 0; etat.obCY = 0;
const MDecor = makeDecor({$, etat, px, cnv, obOskPick, H, cv});  // orbe-decor.js
const {OB_SKINS, obSk, obTube, OB_THEMES, obTheme, obBg, obLine, obArrow, obMark, obProf, obFit, obBgPic} = MDecor;
function obDisc(...a) { return MDecor.obDisc(...a); }
function obRing(...a) { return MDecor.obRing(...a); }
function obFlashCnv(...a) { return MDecor.obFlashCnv(...a); }
function obWide(...a) { return MDecor.obWide(...a); }
// le storyboard d'une map : les Sprite et leurs commandes F, M, MX, MY, S, V, R, P, en temps de la chanson (ms), sur une scène de 640 × 480
// shortcut: ni Animation, ni boucles L/T, ni couleur C, ni adoucissements (tout est linéaire) ; à ajouter si des maps courantes en ont besoin
const {obSbImport, obSbLoad, obVidStop, obSbDraw} = makeStoryboard({etat, folder, obErr, obB64, obFileBytes, $, H});  // orbe-storyboard.js (les get : d�clar�s plus bas, lus � l'appel)
const MDessin = makeDessin({etat, obFit, obMod, obFieldCur, obLogic, rhNow, obBreak, obOskOn, H, obBgPic, obSbDraw, $, obHi, cv, obBrA, obOskHas, obOskImg, obOskA, px, obHdFd, obNoteTf, obOskNote, pxFont, obSk, obApK, obRing, obOskSpin, obFlashCnv, rhScreens, obRetry, obHiEnd, obProf, obTube, obArrow, RHG, obShown, obModMult, obModMultOf, obNum, obPpLive, obWin, obOskSfx, obMark, obOskPauseOn, OB_MENU, rhCheckEnd, obDfName, rhStarTxt, obUi, rhCurve, clock, obLine, obNeed, PXK, get obLocked() { return obLocked; }});  // orbe-dessin.js
const {obResPick} = MDessin;
function obDraw(...a) { return MDessin.obDraw(...a); }
function obPauseDraw(...a) { return MDessin.obPauseDraw(...a); }
function obResumeDraw(...a) { return MDessin.obResumeDraw(...a); }
function obFailDraw(...a) { return MDessin.obFailDraw(...a); }
function obResults(...a) { return MDessin.obResults(...a); }
const {obSensShow, obLocked, obLock, obAgo} = makeCommandes({$, cv, etat, GMX, view, obMod, cvRect, H, cpos, obMenuAt, rhPause, obMenuDo, obResumeTry, obResPick, obRetry, rhPress, obPress, keyOk, neo, obNat, obNav, obNavDiff, obNavCat, rhNow, obSkip, obSecStop, rhSelect, RHG, rhAudio});  // orbe-commandes.js
const MReplay = makeReplay({etat, folder, obB64, toast, obModsShow, rhSelect, $, rhBegin, obPress, H, rhNow, px, pxFont, obWin, el, obOsrSave, obSecStop, obSecStart, games, obModsLoad, GMX, get obClk() { return obClk; }});  // orbe-replay.js
const {obRpLoad, obRpHave, obRpWatch, obRpPlay} = MReplay;
function obRecFrame(...a) { return MReplay.obRecFrame(...a); }
function obRpSave(...a) { return MReplay.obRpSave(...a); }
function obRpRestore(...a) { return MReplay.obRpRestore(...a); }
function obRpStep(...a) { return MReplay.obRpStep(...a); }
function obRpHud(...a) { return MReplay.obRpHud(...a); }
function obAnaShow(...a) { return MReplay.obAnaShow(...a); }
const MEntrainement = makeEntrainement({etat, toast, rhSelect, rhBegin, gstore, el, saveGames});  // orbe-entrainement.js
const {obClk, OB_EX} = MEntrainement;
function obSecStart(...a) { return MEntrainement.obSecStart(...a); }
function obSecStop(...a) { return MEntrainement.obSecStop(...a); }
function obSecEnd(...a) { return MEntrainement.obSecEnd(...a); }
function obExercise(...a) { return MEntrainement.obExercise(...a); }
function obTrainCards(...a) { return MEntrainement.obTrainCards(...a); }
const MAmis = makeAmis({el, obBadge, obRank, host, gstore, obProfile, saveGames, toast, obTopShow, obRpHave, games, obRpWatch, obRpLoad, obOsuSets, obFileBytes, $, obOsuLink, obClk, get rhList() { return rhList; }});  // orbe-amis.js
const {OB_PPM, obMe, obMyCode, obFriends, obBrowse} = MAmis;
function obPpCard(...a) { return MAmis.obPpCard(...a); }
function obFriendCard(...a) { return MAmis.obFriendCard(...a); }
function obRpCard(...a) { return MAmis.obRpCard(...a); }
function obOsrSave(...a) { return MAmis.obOsrSave(...a); }
makeApi({obPage, obBadge, el, obBrowse, $, etat, rhList, ctx, obItems, obNatPrepare, obNat, games, rhSelect, rhPress, rhPause, rhFull, obRpRestore, obModsFor, obModsKeep, saveGames, obModsShow, OB_MODS, OB_EXCL, obModMult, obKey, obProfile, obRank, obMe, obOskOn, gstore, obRpHave, obRpWatch, GMX, obWin, obStd, obFileBytes, obStarCol, OB_GRADES, obStatsM, obTheme, OB_THEMES, obOsuSets, obPreview, muLoad, obErr, muId, rhImports, obImpHere, rhAddImport, neo, rhAnalysed, obOsuDrop, obOsuLink, webList, webGet, obSetMode, cv, view});  // orbe-api.js
setTimeout(() => obNatProbe(), 1500);  // le moteur natif : regardé une fois, après le démarrage
cv.__rh = {games: () => games, natPrepare: () => obNatPrepare(), nat: () => obNat, fail: () => obFail(), prof: () => obProf, W: () => etat.W, analyse: buf => rhAnalyse(buf, rhBar), beatMap: a => rhBeatMap(a), st: () => etat.rh, now: () => rhNow(), ball: (n, t) => obBall(n, t), themes: () => OB_THEMES.map(t => t.name), skins: () => OB_SKINS.map(k => k.name), rpLoad: d => obRpLoad(d), rpPlay: (R, v) => obRpPlay(R, v), osr: (R, md5) => obOsr(R, md5, 'Test').length, sec: (a, b) => obSecStart(a, b), code: () => obMyCode(), finish: hist => { etat.rh.hist = hist; etat.rh.mode = 'play'; rhCheckEnd(1e9); }};
console.assert(new Set(RH_SONGS.slice(0, 60).map(s => obTheme(s.len).name)).size >= 4, 'orbe : thèmes variés');
ctx.onOpen(() => { rhOpen(); obTrophies(games.orbeHist || []); });

}
