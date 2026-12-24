// Orbe : le côté système du plugin. Il lance le moteur natif (moteur/orbe-moteur.exe, Windows) pour une partie :
// la fenêtre plein écran dessinée par la carte graphique, le son au plus près de la carte son. Orbe garde ses menus.
// Une partie : un dossier temporaire neuf avec session.json, la musique et les sons en nombres bruts (float32), l'image de fond ;
// le moteur y écrit result.json en se fermant. Rien d'autre n'est lu ni écrit sur le PC, à part les scores des anciens jeux de rythme, lus une fois (« anciens:lire »).
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');

const EXE = path.join(__dirname, 'moteur', 'orbe-moteur.exe');
const SAFE = /^[\w.-]{1,40}$/;
let running = null;
// le moteur lancé d'avance (orbe-moteur.exe <dossier> --attente) : fenêtre cachée, carte graphique prête ; il attend session.json dans son dossier
let warm = null;  // {proc, dir, done (promesse du code de sortie), err}
function spawnEngine(dir, wait) {
  const proc = spawn(EXE, wait ? [dir, '--attente'] : [dir], { windowsHide: false, stdio: ['ignore', 'ignore', 'pipe'] }), w = {proc, dir, err: ''};
  proc.stderr.on('data', d => { w.err = (w.err + d).slice(-600); });  // un arrêt du moteur (panic) écrit sa raison ici
  w.done = new Promise(ok => { proc.on('exit', c => ok(c)); proc.on('error', e => { w.err += String(e.message); ok(-1); }); });
  return w;
}
// la musique de la dernière partie, gardée pour la suivante (Recommencer, la même map) : un seul morceau à la fois
const MDIR = path.join(os.tmpdir(), 'orbe-musique');
const mfile = k => path.join(MDIR, crypto.createHash('sha1').update(String(k)).digest('hex').slice(0, 16) + '.f32');
const ADIR = path.join(os.tmpdir(), 'orbe-analyses');
let stopAsked = false;
const rmDir = d => fs.rm(d, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }, () => {});  // sans attendre ni lever d'erreur : un fichier encore ouvert ne doit pas faire perdre le résultat de la partie
const newDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'orbe-' + crypto.randomBytes(3).toString('hex') + '-'));
function prewarm() {
  if (warm || running || process.platform !== 'win32' || !fs.existsSync(EXE)) return;
  const w = warm = spawnEngine(newDir(), true);
  w.done.then(() => { if (warm === w) { warm = null; rmDir(w.dir); } });  // abandonné (20 minutes sans partie) : rien ne reste
}

module.exports = api => {
  const note = m => { try { fs.mkdirSync(api.dataDir, { recursive: true }); fs.appendFileSync(path.join(api.dataDir, 'moteur-journal.txt'), new Date().toISOString() + ' ' + m + '\n'); } catch {} };  // le journal du moteur, dans les données d'Orbe
  note('volet système chargé, moteur ' + (fs.existsSync(EXE) ? 'présent' : 'absent : ' + EXE));
  // les 12 anciens jeux de rythme de l'auteur, réunis dans Orbe : leurs données gardées, seulement lues (src/orbe-anciens.js)
  api.ipcMain.handle('anciens:lire', () => Object.fromEntries(['rythme', 'tambour', 'aiguillage', 'pulsar', 'neotha', 'valse', 'cavale', 'constellation', 'forge', 'prisme', 'ricochet', 'sillage'].map(n => { try { return [n, JSON.parse(fs.readFileSync(path.join(api.dataDir, '..', 'neodex.' + n, 'games.json'), 'utf8'))]; } catch { return [n, null]; } })));  // absent : jamais joué
  api.ipcMain.handle('moteur:dispo', () => process.platform === 'win32' && fs.existsSync(EXE));
  api.ipcMain.handle('moteur:prechauffe', () => { prewarm(); return !!warm; });
  api.ipcMain.handle('moteur:note', (_, m) => { if (typeof m === 'string') note(m.slice(0, 800)); });  // ce que montre Orbe après la partie (pour les cas qu'on ne voit pas en essai)
  api.ipcMain.handle('moteur:musique', (_, k) => typeof k === 'string' && fs.existsSync(mfile(k)));
  // l'analyse d'une musique importée (tempo, attaques), gardée sur ce PC : une seconde et demie de moins à chaque ouverture ; sans texte : la relire
  api.ipcMain.handle('moteur:analyse', async (_, k, txt) => {
    if (typeof k !== 'string') return null; const f = path.join(ADIR, crypto.createHash('sha1').update(k).digest('hex').slice(0, 16) + '.json');
    if (typeof txt !== 'string') return fs.promises.readFile(f, 'utf8').catch(() => null);
    if (txt.length > 8e6) return null; await fs.promises.mkdir(ADIR, { recursive: true }); await fs.promises.writeFile(f + '.tmp', txt); await fs.promises.rename(f + '.tmp', f); return true;
  });
  // les morceaux du jeu déjà téléchargés, à côté des données d'Orbe mais hors de « files » : ils ne partent ni dans la synchro ni dans les sauvegardes ; sans données : relire
  api.ipcMain.handle('moteur:morceau', async (_, nom, data) => {
    if (typeof nom !== 'string' || !/^[\w-]{1,40}$/.test(nom)) return null; const d = path.join(api.dataDir, 'morceaux'), f = path.join(d, nom + '.ogg');
    if (data == null) return fs.promises.readFile(f).catch(() => fs.promises.readFile(path.join(__dirname, 'musiques', nom + '.ogg'))).catch(() => null);  // le dossier musiques/ : seulement chez un développeur, il n'est pas dans le zip
    if (!(data instanceof Uint8Array) || data.length > 8e6) return null; await fs.promises.mkdir(d, { recursive: true }); await fs.promises.writeFile(f + '.tmp', data); await fs.promises.rename(f + '.tmp', f); return true;
  });
  // Échap dans Orbe pendant une partie dans le moteur (sa fenêtre perdue derrière) : le moteur est arrêté, la partie compte comme quittée
  api.ipcMain.handle('moteur:arreter', () => { if (running) { stopAsked = true; try { running.kill(); } catch {} } return true; });
  // session : l'objet décrit dans le moteur (sess.rs) ; files : {nom: Uint8Array} (musique, sons, fond)
  // les fichiers d'une partie dans le dossier du moteur ; session.json en dernier, d'un coup (écrit à côté puis renommé) : le moteur qui attend ne le lit jamais à moitié
  const put = (dir, session, files) => {
    if (!session || typeof session !== 'object') throw new Error('session invalide');
    let total = 0;
    for (const [name, data] of Object.entries(files || {})) {
      if (!SAFE.test(name) || !(data instanceof Uint8Array)) throw new Error('fichier invalide : ' + name);
      total += data.length; if (total > 800e6) throw new Error('partie trop lourde');
      fs.writeFileSync(path.join(dir, name), data);
    }
    // la musique : celle envoyée devient la musique gardée ; sinon celle déjà gardée pour ce morceau
    session.music = 'music.f32';
    if (typeof session.music_key === 'string') {
      const mf = mfile(session.music_key);
      if (files?.['music.f32']) { fs.mkdirSync(MDIR, { recursive: true }); for (const n of fs.readdirSync(MDIR)) if (path.join(MDIR, n) !== mf) fs.rmSync(path.join(MDIR, n), { force: true }); fs.renameSync(path.join(dir, 'music.f32'), mf); }
      if (fs.existsSync(mf)) session.music = mf;
    }
    fs.writeFileSync(path.join(dir, 'session.tmp'), JSON.stringify(session)); fs.renameSync(path.join(dir, 'session.tmp'), path.join(dir, 'session.json'));
  };
  const drop = w => { try { w.proc.kill(); } catch {} w.done.then(() => rmDir(w.dir)); };
  // la map choisie dans Orbe : le moteur prêt d'avance la charge tout de suite (musique, skin, notes) et attend « go » ; Jouer n'a plus qu'à la montrer
  api.ipcMain.handle('moteur:preparer', (_, session, files) => {
    if (running || process.platform !== 'win32') return false;
    if (warm?.ready) { const w = warm; warm = null; drop(w); }  // une autre map, d'autres réglages : ce moteur-là est arrêté, un neuf la charge
    prewarm(); if (!warm) return false;
    session.hold = true; put(warm.dir, session, files); warm.ready = session; return true;
  });
  // une partie : session = {go: true} pour celle préparée (erreur « pas prête » si le moteur préparé n'est plus là), sinon la session complète
  api.ipcMain.handle('moteur:jouer', async (_, session, files) => {
    if (process.platform !== 'win32' || !fs.existsSync(EXE)) throw new Error('moteur absent');
    if (running) throw new Error('une partie est déjà lancée');
    if (!session || typeof session !== 'object') throw new Error('session invalide');
    const alive = warm && warm.proc.exitCode === null ? warm : null;
    let w = null;
    if (session.go) { if (!alive?.ready) throw new Error('pas prête'); w = alive; warm = null; session = w.ready; fs.writeFileSync(path.join(w.dir, 'go'), ''); }
    else { warm = null; if (alive?.ready) drop(alive); else w = alive; }  // le moteur prêt d'avance, s'il est encore là et n'a rien chargé d'autre
    const dir = w ? w.dir : newDir();
    try {
      if (!session.go && !w?.ready) put(dir, session, files);
      const e = w || spawnEngine(dir, false); running = e.proc; stopAsked = false; const t0 = Date.now();
      if (!session.test) note('partie lancée (moteur ' + (w?.ready ? 'préparé avec la map' : w ? 'prêt d\'avance' : 'démarré à froid') + ')');
      const code = await e.done, err = e.err;
      running = null;
      let res = null; try { res = JSON.parse(fs.readFileSync(path.join(dir, 'result.json'), 'utf8')); } catch {}
      if (!res && stopAsked) res = { quit: true, done: false, failed: false };  // arrêté depuis Orbe
      if (!res) { const m = 'le moteur s\'est arrêté sans résultat (code ' + code + ')' + (err ? ' : ' + err.trim() : ''); note(m); throw new Error(m); }
      if (err.trim()) note('le moteur signale : ' + err.trim().slice(0, 600));  // une image illisible, etc. : la partie a quand même eu lieu
      if (!session.test) note('partie finie après ' + Math.round((Date.now() - t0) / 1000) + ' s : ' + (res.retry ? 'recommencer' : res.quit && !res.done ? (stopAsked ? 'arrêtée depuis Orbe' : 'quittée') : res.failed ? 'perdue' : 'terminée'));
      return res;
    } finally {
      running = null; if (session.test) fs.writeFileSync(path.join(os.tmpdir(), 'orbe-dernier-essai.txt'), dir); else rmDir(dir);  // essai : le dossier reste pour regarder les captures
      setTimeout(prewarm, 300);  // prêt pour la partie suivante (Recommencer, une autre map)
    }
  });
  return () => { try { running?.kill(); } catch {} try { warm?.proc.kill(); } catch {} };
};
