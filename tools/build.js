// assemble src/ en un seul index.js, celui que NeoDex charge
//   node tools/build.js          (--watch pour reconstruire à chaque changement)
const esbuild = require('esbuild'), path = require('path');
const opts = { entryPoints: [path.join(__dirname, '..', 'src', 'main.js')], bundle: true, format: 'esm', target: 'chrome120',
  outfile: path.join(__dirname, '..', 'index.js'), charset: 'utf8', logLevel: 'info', loader: { '.css': 'text', '.woff2': 'dataurl' },
  banner: { js: '// Orbe : jeu de rythme pour NeoDex. Fichier assemblé par tools/build.js depuis src/ : ne pas le modifier à la main.' } };
// la passerelle du moteur natif (src/jeux/moteur.js, un seul script pour QuickJS) : Orbe l'importe comme du texte et la donne au moteur avec chaque partie
const moteurTxt = { name: 'moteur-texte', setup(b) {
  b.onResolve({ filter: /^jeux-moteur-texte$/ }, () => ({ path: 'jeux-moteur-texte', namespace: 'moteur' }));
  b.onLoad({ filter: /.*/, namespace: 'moteur' }, async () => { const r = await esbuild.build({ entryPoints: [path.join(__dirname, '..', 'src', 'jeux', 'moteur.js')], bundle: true, format: 'iife', target: 'es2020', write: false, charset: 'utf8', minify: false });
    return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: require('fs').readdirSync(path.join(__dirname, '..', 'src', 'jeux')).map(n => path.join(__dirname, '..', 'src', 'jeux', n)) }; });
} };
// le fil de calcul des niveaux (src/niveaux-fil.js, avec les réseaux appris) : du texte aussi, lancé dans un worker
const filTxt = { name: 'niveaux-texte', setup(b) {
  b.onResolve({ filter: /^niveaux-texte$/ }, () => ({ path: 'niveaux-texte', namespace: 'fil' }));
  b.onLoad({ filter: /.*/, namespace: 'fil' }, async () => { const s = n => path.join(__dirname, '..', 'src', n), r = await esbuild.build({ entryPoints: [s('niveaux-fil.js')], bundle: true, format: 'iife', target: 'chrome120', write: false, charset: 'utf8', minify: true });
    return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: ['niveaux-fil.js', 'niveaux.js', 'carte.js', 'engine/cerveau.js', 'engine/traits.js', 'engine/motifs.js', 'engine/poids.js', 'engine/analyse.js'].map(s) }; });
} };
opts.plugins = [moteurTxt, filTxt];
process.argv.includes('--watch') ? esbuild.context(opts).then(c => c.watch()) : esbuild.build(opts).catch(() => { process.exitCode = 1; });
// la copie d'essai (id neodex.orbeessai, à côté de l'Orbe installé) reçoit chaque nouvel index.js
const essai = path.join(__dirname, '..', '..', 'neodex-plugin-orbe-essai');
// le moteur natif (apps/orbe-moteur, compilé avec cargo build --release) et le volet système qui le lance
const fsx = require('fs'), exe = path.join(__dirname, '..', '..', 'orbe-moteur', 'target', 'release', 'orbe-moteur.exe'), mdir = path.join(__dirname, '..', 'moteur');
if (fsx.existsSync(exe)) { fsx.mkdirSync(mdir, { recursive: true }); fsx.copyFileSync(exe, path.join(mdir, 'orbe-moteur.exe')); }
if (!process.argv.includes('--watch')) process.on('beforeExit', () => {
  if (process.exitCode || !fsx.existsSync(essai)) return;
  fsx.copyFileSync(opts.outfile, path.join(essai, 'index.js')); fsx.copyFileSync(path.join(__dirname, '..', 'main.js'), path.join(essai, 'main.js')); fsx.copyFileSync(path.join(__dirname, '..', 'icon.png'), path.join(essai, 'icon.png')); fsx.copyFileSync(path.join(__dirname, '..', 'locales', 'en.json'), path.join(essai, 'locales', 'en.json'));
  const pj = path.join(essai, 'plugin.json'), J = JSON.parse(fsx.readFileSync(pj, 'utf8')); const O = JSON.parse(fsx.readFileSync(path.join(__dirname, '..', 'plugin.json'), 'utf8')); J.permissions = O.permissions; J.records = O.records; fsx.writeFileSync(pj, JSON.stringify(J, null, 2) + '\n');  // les sites autorisés et les records suivent, le nom et l'identifiant de la copie restent
  const mus = path.join(__dirname, '..', 'musiques'), mu2 = path.join(essai, 'musiques'); fsx.rmSync(mu2, { recursive: true, force: true }); fsx.mkdirSync(mu2); for (const f of fsx.readdirSync(mus)) fsx.linkSync(path.join(mus, f), path.join(mu2, f));  // les morceaux, sans les copier (liens durs)
  if (fsx.existsSync(path.join(mdir, 'orbe-moteur.exe'))) { fsx.mkdirSync(path.join(essai, 'moteur'), { recursive: true }); fsx.copyFileSync(path.join(mdir, 'orbe-moteur.exe'), path.join(essai, 'moteur', 'orbe-moteur.exe')); }
});
