# Met les images téléchargées des modes (apps/ressources-orbe, auteurs dans CREDITS.txt) dans src/jeux/img-<mode>.js.
# Chaque image : des suites (couleur, longueur) sur la palette du mode, lues d'un coup par images.js. « python tools/images.py dash titan » : ces modes seulement.
import glob, re, base64, os, sys
sys.path.append(r'C:\Users\desum\AppData\Local\Packages\PythonSoftwareFoundation.Python.3.11_qbz5n2kfra8p0\LocalCache\local-packages\Python311\site-packages')
from PIL import Image, ImageOps
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(ICI, '..', '..', 'ressources-orbe') + '/'
num = lambda f: int(re.findall(r'(\d+)\.png$', f)[0])
def dossier(p, idx=None): L = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(R + p + '/*.png'), key=num)]; assert L, p; return [L[i] for i in idx] if idx else L
def tout(p): return [Image.open(f).convert('RGBA') for f in sorted(glob.glob(R + p), key=num)]
def coupe(L, box, miroir=False): L = [a.crop(box) for a in L]; return [ImageOps.mirror(a) for a in L] if miroir else L
def un(p): return Image.open(glob.glob(R + p)[0]).convert('RGBA')
def teinte(a, C, garde=None):  # la même image dans d'autres couleurs, du sombre au clair ; garde : les pixels à laisser
    C = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in C]; a = a.copy(); P = a.load(); V = sorted({sum(P[x, y][:3]) for y in range(a.height) for x in range(a.width) if P[x, y][3]}); hi = max(V[-1] - V[0], 1)
    for y in range(a.height):
        for x in range(a.width):
            p = P[x, y]
            if p[3] and not (garde and garde(p)): t = (sum(p[:3]) - V[0]) / hi * (len(C) - 1); i = min(int(t), len(C) - 2); P[x, y] = tuple(round(C[i][k] + (C[i + 1][k] - C[i][k]) * (t - i)) for k in range(3)) + (255,)
    return a
def titan():
    g, d, m = 'i-boss-frost-guardian/x/*/PNG files/', 'i-boss-demon-slime/x/*/individual sprites/', 'i-boss-minotaur/x/*/animations/'
    S = {}
    S['titan'] = coupe(dossier(g + 'idle') + dossier(g + 'walk') + dossier(g + '1_atk') + dossier(g + 'take_hit') + dossier(g + 'death', [2, 3, 4, 5, 6]), (0, 14, 192, 110), True)
    S['mino'] = coupe(dossier(m + 'idle') + dossier(m + 'atk_1'), (12, 22, 288, 144))
    S['demon'] = coupe(dossier(d + '01_demon_idle') + dossier(d + '03_demon_cleave') + dossier(d + '04_demon_take_hit') + dossier(d + '05_demon_death'), (16, 30, 276, 159))
    def planche(f, w, dx, dy): a = un('gothicvania/' + f); L = []; [L.append(b) for i in range(a.width // w) for b in [Image.new('RGBA', (268, 171))] if not b.paste(a.crop((i * w, 0, i * w + w, a.height)), (dx, dy))]; return L
    S['aile'] = coupe(planche('demon-idle.png', 160, 72, 44) + planche('demon-attack.png', 240, 0, 0), (4, 10, 264, 171))
    e = 'f-gothicvania-cemetery-pack/x/*/PNG/Environment/'; k = 'f-mountain-at-dusk-background/x/*/layers/parallax-mountain-'
    S['ciel0'] = [teinte(un('gothicvania/clouds.png'), ['#1c1a44', '#38306a', '#6a4c8c', '#b07c9c', '#f0c0b4'])]
    S['ville'] = [teinte(un('gothicvania/town.png'), ['#120f2c', '#1c1840', '#3a3064', '#6a5080'], lambda p: p[0] > 190)]
    S['ciel1'] = [un(e + 'background.png')]; S['pics'] = [un(e + 'mountains.png')]; S['tombes'] = [un(e + 'graveyard.png')]
    S['ciel2'] = [un(k + 'bg.png')]; S['mont'] = [un(k + 'montain-far.png')]; S['crete'] = [un(k + 'mountains.png')]; S['foret'] = [un(k + 'trees.png')]; S['pins'] = [un(k + 'foreground-trees.png')]
    t = un(e + 'tileset.png').crop((64, 48, 128, 96)); S['sol'] = [teinte(t, ['#0c0a20', '#241c48', '#4a3a74', '#8a6a9c']), t, teinte(t, ['#140810', '#341828', '#6a3048', '#c0687c'])]
    o = e + 'sliced-objects/'; S['arbre'] = [un(o + 'tree-1.png')]; S['statue'] = [un(o + 'statue.png')]; S['croix'] = [un(o + 'bush-large.png')]
    return S
def bande(f, w, box, miroir=False): a = un(f); return coupe([a.crop((i * w, 0, i * w + w, a.height)) for i in range(a.width // w)], box, miroir)
def dash():
    S = {}; P = glob.glob(R + 'dash/bladekeeper/**/02_run', recursive=True)[0][len(R):-6].replace(chr(92), '/')
    S['hero'] = coupe(sum([dossier(P + k) for k in ('02_run', '03_jump_up', '03_jump_down', '08_2_atk', 'air_atk', '12_take_hit')], []), (108, 58, 214, 128))
    m = 'dash/monstres/'
    S['eye'] = bande(m + 'Flying eye/Flight.png', 150, (54, 56, 102, 98), True) + [bande(m + 'Flying eye/Take Hit.png', 150, (54, 56, 102, 98), True)[2]]
    for n, f in (('goblin', 'Goblin'), ('mush', 'Mushroom')): B = (52, 60, 104, 101); S[n] = bande(m + f + '/Run.png', 150, B, True) + [bande(m + f + '/Take Hit.png', 150, B, True)[2]]
    S['drone'] = tout('dash/drone/*.png'); S['drone'].append(S['drone'][2]); S['hound'] = bande('dash/hell-hound-run.png', 67, (0, 0, 67, 32)); S['hound'].append(bande('dash/hell-hound-jump.png', 65, (0, 0, 67, 48))[2].crop((0, 8, 67, 40)))
    for v, L in enumerate((('back', 'buildings', 'front'), ('far-buildings', 'back-buildings', 'foreground'), ('back', 'middle', 'foreground'))):
        for k, n in enumerate(L): S['v%d%d' % (v, k)] = [un('dash/ville%d/%s.png' % (v, n))]
    S['v12'][0].paste((24, 6, 12, 255), (317, 122, 338, 135))  # une enseigne éteinte
    b = S['v12'][0].crop((0, 172, 352, 192)); r = Image.new('RGBA', (352, 32)); r.paste(b, (0, 0)); r.paste(b.crop((0, 4, 352, 16)), (0, 20)); S['road0'] = [teinte(r, ['#0c0818', '#2a1a48', '#4a2a68', '#8a4a88'])]; S['road1'] = [r];
    S['eye2'] = [teinte(a, ['#2a0a3a', '#6a2a8a', '#c86ad8', '#fff0ff']) for a in S['eye']]; S['drone2'] = [teinte(a, ['#3a0a1a', '#a82a3a', '#ff8a5a', '#fff4d8']) for a in S['drone']]
    S['road2'] = [S['v22'][0].crop((0, 240, 688, 272))]
    return S
def orbit():
    S = {'a0': [un('orbit/background.png')], 'a1': [un('orbit/middleground.png')]}; n = 'orbit/night-town-background-'
    S['b0'] = [un(n + 'sky.png')]; S['b1'] = [un(n + 'clouds.png')]; S['b2'] = [un(n + 'mountains-lights.png')]; S['b3'] = [un(n + 'forest.png')]
    S['c0'] = [teinte(un('orbit/nuages-orage.png'), ['#0a0206', '#240810', '#4a1016', '#84281c', '#d8623a'])]; S['c1'] = [teinte(un(n + 'mountains.png'), ['#080104', '#16040a', '#3a0c12'])]
    S['d0'] = [un('orbit/sky.png')]; S['d1'] = [un('orbit/clouds.png')]; S['d2'] = [un('orbit/far-grounds.png')]
    return S
def aegis(): b = 'espace/Assets/Blue Version/layered/'; return {'space': [un(b + 'blue-back.png')], 'stars': [un(b + 'blue-stars.png')], 'planet': [un(b + 'prop-planet-big.png')], 'planet2': [un(b + 'prop-planet-small.png')], 'ast': [un(b + 'asteroid-1.png')], 'ast2': [un(b + 'asteroid-2.png')]}
def satellite(): b = 'espace/Assets/Old Version/layers/parallax-space-'; return {k: [un(b + f + '.png')] for k, f in (('space', 'backgound'), ('sky2', 'stars'), ('loin', 'far-planets'), ('ring', 'ring-planet'), ('big', 'big-planet'))}
def anvil():  # la salle : 640 x 270, les morceaux de l'église posés sur le même fond
    a = un('anvil/backgrounds.png'); al = a.getchannel('A'); cols = [any(al.getpixel((x, y)) for y in range(0, a.height, 3)) for x in range(a.width)]; P = []; x = 0
    while x < a.width:
        if cols[x]:
            q = x
            while q < a.width and cols[q]: q += 1
            P.append(a.crop((x, 0, q, a.height))); x = q
        x += 1
    r = Image.new('RGBA', (640, 270), P[0].getpixel((1, 1))); fen, col, autel, statue, torche = P[:5]; tl = un('anvil/tileset.png'); tl = teinte(tl, ['#140e22', '#2a2038', '#463248', '#6e4c56'])
    for im, cx in ((fen, 320), (col, 66), (col, 446), (statue, 566), (torche, 232), (torche, 408), (torche, 146)): r.paste(im, (cx - im.width // 2, 22), im)
    r.paste((20, 14, 34, 255), (0, 226, 640, 270))
    for i in range(14): f = tl.crop(((i * 5 % 3) * 64, 168, (i * 5 % 3) * 64 + 48, 208)); r.paste(f, (i * 48 - 8, 210), f)
    for i in range(14): f = tl.crop(((i * 2 % 3) * 64, 168, (i * 2 % 3) * 64 + 48, 208)); r.paste(f, (i * 48 - 32, 242), f)
    f = P[0].getpixel((1, 1)); r.putdata([(15, 11, 24, 255) if p == f else p for p in r.getdata()])
    # l'atelier : le four, l'enclume sur sa pierre, les outils (LPC Blacksmith)
    A = un('forge/blacksmith-smelter.png'); c = lambda *b: A.crop(b); S = {'room': [r], 'furnace': [c(i * 64, 0, i * 64 + 64, 128) for i in (1, 2, 3)], 'bellows': [c(i * 64, 610, i * 64 + 44, 638) for i in (0, 1, 2)]}
    for n, b in (('anvil', (330, 418, 378, 446)), ('stone', (328, 368, 376, 396)), ('tub', (513, 416, 575, 449)), ('table', (322, 480, 383, 544)), ('coal', (395, 200, 498, 246)), ('hammer', (391, 582, 410, 602))): S[n] = [c(*b)]
    # l'épée (Scaydi), sa lame allongée : la barre rougie, la lame avec sa garde, l'épée finie
    e = un('forge/HandSwords.png').resize((64, 128), 0).crop((10, 21, 50, 36)); n = 56; w = Image.new('RGBA', (40 + n, 15)); w.paste(e.crop((0, 0, 26, 15)), (0, 0)); w.paste(e.crop((26, 0, 40, 15)), (26 + n, 0))
    for x in range(26, 26 + n): w.paste(e.crop((26, 0, 27, 15)), (x, 0))
    P = w.load(); H = range(18, w.width)
    for x in range(20, w.width - 3):  # le creux de la lame, en acier sombre
        col = [y for y in range(15) if P[x, y][3]]
        for y in range(col[0], col[-1] + 1):
            if not P[x, y][3]: P[x, y] = (86, 94, 112, 255)
    lame = teinte(w.crop((18, 0, w.width, 15)), ['#a8301a', '#f0601e', '#ff9a3a', '#ffe89a']); barre = teinte(w.crop((18, 0, w.width, 15)), ['#7a1c10', '#c03a16', '#e8581c', '#ff9a4a']); s0 = Image.new('RGBA', w.size); s0.paste(barre, (18, 0)); s0.paste((90, 42, 32, 255), (4, 7, 19, 9)); s1 = w.copy(); s1.paste(lame, (18, 0)); S['sword'] = [s0, s1, w]; return S
def kaleido(): b = un('kaleido/background.png'); m = un('kaleido/middleground.png'); r = Image.new('RGBA', m.size); r.paste(b, (0, 0)); r.paste(b, (240, 0)); r.alpha_composite(m); return {'cave': [teinte(r, ['#0a0616', '#1e0e38', '#3c1a5e', '#6a2f86', '#a45aa8', '#d89ac8'])]}
def echo():
    b = un('echo/SunsetTempleBackground.png').resize((638, 360), 0).convert('RGB').quantize(24).convert('RGBA').resize((640, 360), 0); r = Image.new('RGBA', (640, 270)); r.paste(teinte(b, ['#241636', '#3a2050', '#5c2e5c', '#8a4460', '#c06a60', '#e8a070']).crop((0, 60, 640, 330)))
    t = un('echo/TempleTIles.png'); c = un('echo/TileSetCombined.png').crop((840, 704, 1608, 1080)).resize((384, 188), 0).quantize(40).convert('RGBA')
    col = t.crop((34, 90, 64, 192)); fut = col.crop((0, 12, 30, 72)); arb = t.crop((264, 14, 376, 128)); pet = t.crop((78, 44, 148, 128)); bui = t.crop((140, 138, 248, 192)); ban = t.crop((193, 196, 254, 322))
    def pilier(x):
        for y in range(118 - 60, -61, -60): r.paste(fut, (x, y), fut)
        r.paste(col, (x, 188 - 102), col)
    for x in (52, 84, 526, 558): pilier(x)
    for im, x in ((bui, 250), (arb, 108 - 100), (arb, 640 - 116), (pet, 330)): r.paste(im, (x, 190 - im.height), im)
    r.paste(ban, (290, -10), ban)
    for x in (0, 384): r.paste(c, (x - 64, 186))
    r.paste(c.crop((320, 0, 384, 188)), (576 + 64, 186))
    # les gongs : deux miroirs de bronze chinois (musée de Cleveland, CC0) passés en pixel art ; au repos, puis frappé (plus clair)
    G = []
    for f, x, y, d, C in (('159163', 456, 448, 396, ['#2a1408', '#5a3010', '#8a5418', '#c08428', '#e8b448', '#ffe08a', '#fff8dc']), ('147576', 465, 455, 384, ['#0c1c20', '#14403c', '#24685a', '#4a9a78', '#8ccca0', '#e0f8d0', '#f8fff4'])):
        a = un('gongs/miroir-%s.jpg' % f).crop((x - d, y - d, x + d, y + d)); G += [disque(a, 88, C[:6]), disque(a, 88, C[2:])]
    # leur portique : deux colonnes et le linteau du temple, laqués de rouge sombre
    p = Image.new('RGBA', (148, 150)); L = ['#1a0a14', '#4a1622', '#8a2e2c', '#d07848', '#ffc890']; fc = t.crop((37, 96, 59, 184)); pc = Image.new('RGBA', (16, 88)); pc.paste(fc.crop((0, 0, 9, 88)), (0, 0)); pc.paste(fc.crop((15, 0, 22, 88)), (9, 0)); bas = t.crop((32, 183, 64, 192)).resize((24, 9), 0)
    for x in (8, 124): p.paste(pc, (x, 10)); p.paste(pc.crop((0, 40, 16, 88)), (x, 94)); p.alpha_composite(bas, (x - 4, 141))
    lin = t.crop((266, 128, 437, 149)); q = Image.new('RGBA', (148, 21)); q.paste(lin.crop((0, 0, 74, 21)), (0, 0)); q.paste(lin.crop((97, 0, 171, 21)), (74, 0)); p.paste(q, (0, 0), q)
    s = Image.new('RGBA', (32, 22)); s.alpha_composite(t.crop((37, 100, 59, 113)), (5, 0)); s.alpha_composite(t.crop((32, 183, 64, 192)), (0, 13)); return {'bg': [r], 'gong': G, 'frame': [teinte(p, L)], 'socle': [teinte(s, L)]}
def disque(a, D, C):
    g = ImageOps.autocontrast(a.convert('L').resize((D, D), Image.LANCZOS), cutoff=2).load(); o = Image.new('RGBA', (D + 2, D + 2)); C = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in C]; B = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
    for y in range(D + 2):
        for x in range(D + 2):
            q = ((x - D / 2 - .5) ** 2 + (y - D / 2 - .5) ** 2) ** .5 / (D / 2)
            if q <= 1: v = g[min(D - 1, max(0, x - 1)), min(D - 1, max(0, y - 1))] / 255 * .8 + max(0, 1 - (x + y) / D) * .35; o.putpixel((x, y), C[max(0, min(len(C) - 1, round(min(.999, v) * (len(C) - 1) + (B[y % 4][x % 4] / 16 - .5) * .35)))] + (255,))
            elif q <= 1.025: o.putpixel((x, y), (12, 6, 8, 255))
    return o
def swing():
    S = {}; o = 'swing/orange/parallax-forest-'; S['a0'] = [un(o + 'back-trees.png')]; S['a1'] = [un(o + 'lights.png')]; S['a2'] = [un(o + 'middle-trees.png')]; S['a3'] = [un(o + 'front-trees.png')]
    g = 'swing/grands/'; S['c0'] = [un(g + 'back.png')]; S['c1'] = [un(g + 'far.png')]; S['c2'] = [un(g + 'middle.png')]
    S['b0'] = [teinte(un('kaleido/background.png'), ['#140e38', '#2c1c60', '#6a3a94', '#c878c0', '#ffd0e0'])]; S['b1'] = [teinte(S['c1'][0], ['#0c0a26', '#1a1640', '#2c2458'])]; S['b2'] = [teinte(S['c2'][0], ['#060414', '#120e30', '#2a2060', '#5a4aa8', '#9a8ae0'])]
    S['d0'] = [un('swing/bois/background.png')]; S['d1'] = [un('swing/bois/middleground.png')]
    t = un(g + 'tileset.png').crop((16, 80, 64, 128)); S['sol'] = [teinte(t, ['#1a0c0c', '#4a2418', '#8a4a20', '#d88a3a']), teinte(t, ['#08061a', '#1c1640', '#3c2e78', '#8a6ad0']), teinte(t, ['#0a1a18', '#1c3a28', '#3c6a30', '#8ab84a']), teinte(t, ['#1c1206', '#4a3410', '#80641c', '#c8b040'])]
    # le ninja du vent (chierit) : il court, monte, redescend, roule en l'air ; pendu, le bras droit levé vers la liane
    h = 'swing/hashashin/'; B = (112, 64, 176, 128); S['run'] = coupe(dossier(h + 'run'), B); S['fly'] = coupe(dossier(h + 'j_up') + dossier(h + 'j_down'), B); S['hang'] = [a.copy() for a in S['fly'][3:]]
    for a in S['hang']:
        P = a.load()
        for y in range(28, 38):
            for x in range(38, 50):
                if P[x, y][:3] in BRAS: P[x, y] = (0, 0, 0, 0)
        for i in range(16):
            for x in range(3): P[39 + x + i // 6, 34 - i] = BRAS[0 if x == 0 else 1] + (255,)
        for x in range(4): P[40 + x, 18] = P[40 + x, 17] = BRAS[1] + (255,)
    r = dossier(h + 'roll')[1]; b = r.getbbox(); c = Image.new('RGBA', (48, 48)); c.paste(r.crop(b), (24 - (b[2] - b[0]) // 2, 24 - (b[3] - b[1]) // 2)); S['curl'] = [c]
    return S
BRAS = [(87, 43, 16), (173, 91, 64)]
# les effets, partagés par tous les modes : HoaKit (pixel) et Kenney (doux, en gris, pour Glide et Focus : à dessiner en lumière)
def effets():
    S = {}
    for f in 'coin_collect collect_inward confetti_burst dust_jump dust_land explosion_cartoon explosion_large explosion_magic fire_ground freeze_shatter frost_nova heal_burst hex_shield_hit hit_blunt hit_flash hit_metal hit_sparks level_up lightning_burst parry_flash slash_heavy steam_vent flame_torch embers_rising magic_sigil_loop magic_charge explosion_shockwave item_shine water_ripple electric_orb smoke_ring'.split(): S[f] = dossier('effets/*/' + f)
    return S
def doux():
    S = {}
    for f in [R + 'particules/%s.png' % n for n in ('magic_03', 'star_06')]:
        a = Image.open(f).convert('RGBA').resize((128, 128), Image.LANCZOS); b = Image.new('RGBA', a.size, (0, 0, 0, 255)); b.alpha_composite(a); q = b.convert('L').point(lambda v: v // 6 * 6); S['p_' + os.path.basename(f)[:-4]] = [Image.merge('RGBA', (q, q, q, q.point(lambda v: 255 if v else 0)))]
    return S
# les fonds du choix des maps : 320 x 180, un ou plusieurs par thème (scene.js en tire un selon le morceau)
def menu():
    S = {}
    def scene(nom, *C, t=None):  # C : (image, son bas, décalage) du fond vers l'avant, répétées en largeur
        r = Image.new('RGBA', (320, 180), C[0][0].getpixel((0, 0))[:3] + (255,))
        for a, bas, dx in C:
            for x in range(-dx % a.width - a.width, 320, a.width): r.alpha_composite(a.crop((max(0, -x), max(0, a.height - bas), a.width, a.height)), (max(0, x), max(0, bas - a.height)))
        r = r.convert('RGB').quantize(28, dither=0).convert('RGBA'); S.setdefault(nom, []).append(teinte(r, t) if t else r)
    D, O, W, M = dash(), orbit(), swing(), titan(); m = 'menu/'
    for v, L in ((0, (190, 190, 186)), (1, (190, 190, 186)), (2, (226, 226, 226))): scene('Nuit', *[(D['v%d%d' % (v, k)][0], L[k], 40 * k) for k in range(3)])
    scene('Nuit', (M['ciel0'][0], 178, 0), (M['ville'][0], 184, 30))
    e, a = un(m + 'background.png'), un(m + 'midground.png')
    for i, dx in enumerate((20, 130)): scene('Océan', (e, 226 - i * 40, 60 * i), (a.crop((0, 70, a.width, 250)), 180, dx))
    h, w1, w2, w3 = O['c0'][0], un(m + 'bg-1.png'), un(m + 'bg-2.png'), un(m + 'bg-3.png'); w3 = w3.crop((0, 40, w3.width, 256))
    fr = un(m + 'rocky-far-mountains.png').resize((640, 640), 0).crop((0, 130, 640, 260)); pr = un(m + 'rocky-nowater-close.png').resize((640, 640), 0).crop((0, 360, 640, 460))
    cave = kaleido()['cave'][0]
    scene('Braise', (h, 150, 0), (O['c1'][0], 200, 20), (teinte(pr, ['#0a0204', '#2a0a0a', '#5a1810', '#8a2c14']), 190, 0)); scene('Braise', (cave, 178, 0), t=['#0c0306', '#2a0a0c', '#5a1812', '#a83c18', '#f08030', '#ffd27a'])
    for i in (2, 3): a = Image.new('RGBA', (272, 180)); b = W['a%d' % i][0]; a.paste(ImageOps.flip(b.crop((0, 0, 272, 20))), (0, 0)); a.paste(b, (0, 20)); W['a%d' % i] = [a]  # le feuillage continue vers le haut
    for k in 'cad': scene('Forêt', *[(W[k + str(i)][0], y, dx) for i, y, dx in {'c': ((0, 200, 0), (1, 200, 30), (2, 206, 60)), 'a': ((0, 170, 0), (2, 176, 30), (3, 180, 0)), 'd': ((0, 210, 0), (1, 206, 0))}[k]])
    scene('Bonbon', (w1, 256, 0), (w2, 236, 0), (w3, 222, 0)); scene('Bonbon', (O['a0'][0], 220, 30), (O['a1'][0], 230, 40)); scene('Bonbon', *[(M[k][0], 180, dx) for k, dx in (('ciel2', 0), ('mont', 20), ('crete', 0), ('foret', 60), ('pins', 90))])
    N = ['#0a1230', '#182a58', '#2e4f8c', '#5a8cc8', '#a8d4f0', '#f0faff']; scene('Neige', (w1, 256, 0), (w2, 236, 0), (w3, 222, 100), t=N); scene('Neige', (w1, 256, 200), (w2, 236, 120), (w3, 222, 430), t=N[:1] + ['#22305e', '#4a5a98', '#8a92cc', '#d0c8ee', '#fff4f8'])
    scene('Glace', (cave, 178, 0), t=['#040c20', '#0c2444', '#164a78', '#2e84b4', '#7cd0e8', '#e8fcff']); scene('Glace', (teinte(w1, N), 200, 100), (teinte(fr, N), 170, 0), (teinte(pr, N[:4]), 200, 100))
    scene('Néon', *[(D['v1%d' % k][0], y, 90 * k) for k, y in enumerate((190, 190, 186))], t=['#08041c', '#2a0c50', '#7a1a8c', '#e83aa8', '#ff9ad8', '#5af0ff']); sp = aegis(); scene('Néon', (sp['space'][0], 176, 0), (sp['stars'][0], 176, 0), t=['#05030f', '#1a0a3c', '#4a1a84', '#a03ad0', '#4ae0ff', '#ffffff'])
    scene('Dunes', (teinte(O['d1'][0], ['#6a2c3a', '#b05840', '#e89a58', '#ffd894']), 150, 60), (fr, 150, 0), (pr, 190, 60)); b = echo()['bg'][0]; scene('Dunes', (b.resize((427, 180), 0), 180, 50))
    scene('Aurore', (O['b0'][0], 180, 0), (O['b2'][0], 200, 0), (O['b3'][0], 186, 0)); scene('Aurore', *[(W['b%d' % i][0], y, dx) for i, y, dx in ((0, 180, 0), (1, 200, 30), (2, 206, 60))])
    n = sum(map(len, S.values())); g = Image.new('RGB', (320, 180 * n)); i = 0  # une palette de 250 couleurs pour tous
    for L in S.values():
        for a in L: g.paste(a.convert('RGB'), (0, 180 * i)); i += 1
    g = g.quantize(250, dither=0).convert('RGBA'); i = 0
    for L in S.values():
        for j in range(len(L)): L[j] = g.crop((0, 180 * i, 320, 180 * i + 180)); i += 1
    return S
# une palette de 250 couleurs pour toutes les images d'un mode
def palette(S):
    L = [a for v in S.values() for a in v]; g = Image.new('RGB', (max(a.width for a in L), sum(a.height for a in L))); y = 0
    for a in L: g.paste(a.convert('RGB'), (0, y), a.getchannel('A').point(lambda v: 255 if v > 127 else 0)); y += a.height
    g = g.quantize(250, dither=0).convert('RGB'); y = 0
    for v in S.values():
        for i, a in enumerate(v): b = g.crop((0, y, a.width, y + a.height)).convert('RGBA'); b.putalpha(a.getchannel('A').point(lambda v: 255 if v > 127 else 0)); y += a.height; v[i] = b
    return S
def colonne(a): b = a.crop((4, 8, 44, 23)); r = Image.new('RGBA', (40, 270)); [r.paste(b, (0, y)) for y in range(0, 270, 15)]; return r  # un rayon qui traverse tout l'écran
def glide():
    S = {}; p = 'glide/'; c = lambda n: un(p + n + '.png')
    def ciel(a, x=0): return a.crop((x, 0, x + 8, a.height)).resize((8, 270), 0)
    def sur(a, b): a = a.copy(); a.alpha_composite(b); return a
    o = c('ocean-1'); m = o.crop((0, 0, 576, 324)); S['a0'] = [sur(m, c('ocean-2'))]; S['a1'] = [c('ocean-3')]
    # le couchant : le nuage et son reflet avancent ensemble, le reflet posé sur l'eau
    e, f = c('couchant-1'), c('couchant-3'); n = c('couchant-2'); w = sur(e, f); w.putalpha(f.getchannel('A').point(lambda v: 255 if v > 8 else 0)); w.alpha_composite(n); S['b0'] = [e]; S['b1'] = [w]
    for i in (1, 2, 3, 4): S['c%d' % (i - 1)] = [c('montagne-%d' % i)]
    for i in (1, 2, 3, 4): S['d%d' % (i - 1)] = [c('prairie-%d' % i)]
    k = 'nook/'; S['e0'] = [c(k + 'Desert/2.Clouds')]; S['e1'] = [c(k + 'Desert/3.Mountains')]; S['e2'] = [c(k + 'Desert/4.Dunes')]; S['e3'] = [c(k + 'Desert/5.Ground')]
    S['f0'] = [c(k + 'Mountain/2.Mountains')]; S['f1'] = [c(k + 'Mountain/3.Trees_back')]; S['f2'] = [c(k + 'Mountain/4.Groundt')]
    S['g0'] = [c(k + 'City_Clean/2.Buildings')]; S['g1'] = [c(k + 'City_Clean/3.River')]; S['g2'] = [c(k + 'City_Clean/4.Sidewalk')]
    v = 'ville-'; S['h0'] = [c(v + 'Atmosfere_04')]; S['h1'] = [c(v + 'Stars_01')]; S['h2'] = [c(v + 'Cloud_01')]; S['h3'] = [c(v + 'Back_03')]; S['h4'] = [c(v + 'Front_02')]; S['h5'] = [c(v + 'Water_01')]
    S['i0'] = [teinte(c('Cloud01'), ['#7a4a7c', '#c47a8c', '#f4b49c', '#ffe4c4'])]; S['i1'] = [teinte(c('Cloud02'), ['#3a2458', '#6a3a70', '#a85a80', '#e8948c'])]; S['i2'] = [teinte(c('BackgroundMountain_01'), ['#140e30', '#241a4a', '#3e2e6a', '#64508c'])]
    S['j0'] = [c(k + 'Jungle/2.Trees_back')]; S['j1'] = [c(k + 'Jungle/3.Trees_front')]; S['j2'] = [c(k + 'Jungle/4.Ground')]
    S['k0'] = [c('country-platform-back')]; S['k1'] = [c('country-platform-forest')]
    S['ciel'] = [ciel(c(k + 'Desert/1.Sky')), ciel(c(k + 'Mountain/1.Sky_free')), ciel(c(k + 'City_Clean/1.Sky')), ciel(teinte(c('Background02'), ['#1e1844', '#4a2c68', '#8c4a7c', '#d87c80', '#f8b48c'])), ciel(c(k + 'Jungle/1.Backround')), ciel(c('country-platform-back').crop((0, 0, 8, 8)))]
    for a in S: S[a] = [b.crop((0, b.getbbox()[1], b.width, b.height)) for b in S[a]] if a != 'ciel' else S[a]  # sans le vide du haut
    S['puff'] = [c('Clouds04').crop((0, 0, 270, 92))]  # des nuages blancs qui passent tout près
    # le biplan, réduit en pixels, un trait sombre autour ; sa carlingue rouge, bleue, verte ou jaune (l'hélice est dessinée par le jeu)
    g = c('biplan'); g = g.crop(g.getbbox()); g = g.resize((76, round(g.height * 76 / g.width)), Image.LANCZOS); al = g.getchannel('A').point(lambda v: 255 if v > 120 else 0); g = g.convert('RGB').quantize(40, dither=0).convert('RGBA'); g.putalpha(al)
    S['avion'] = []
    for k in ((235, 50, 50), (60, 130, 240), (50, 180, 90), (250, 190, 50)):
        a = Image.new('RGBA', (g.width + 2, g.height + 2)); o = Image.new('RGBA', g.size, (18, 14, 32, 255)); o.putalpha(al); [a.alpha_composite(o, d) for d in ((0, 1), (2, 1), (1, 0), (1, 2))]
        t = g.copy(); t.putdata([tuple(min(255, int(v * p[0] / 175)) for v in k) + (p[3],) if p[0] > p[1] * 2 and p[0] > 50 else p for p in g.getdata()]); a.alpha_composite(t, (1, 1)); S['avion'].append(a)
    print('avion', a.size)
    # une couleur par altitude : le cercle magique, son éclat ; la porte rose
    C = (['#0e4a24', '#2ab85a', '#7aff9a', '#f0fff4'], ['#0e3a5a', '#1e9ac8', '#5ae8ff', '#f0fcff'], ['#2e1a5a', '#7a4ad0', '#c9a7ff', '#faf4ff'], ['#5a3a08', '#c88a1a', '#ffd25a', '#fffbe8'])
    S['ring'] = [teinte(a, q) for q in C for a in dossier('effets/*/magic_sigil_loop')]; S['burst'] = [teinte(a, q) for q in C for a in dossier('effets/*/explosion_magic')]
    S['gate'] = [colonne(teinte(a, ['#7a1a5a', '#e84aa8', '#ff9ad8', '#fff4fb'])) for a in dossier('effets/*/holy_beam', [2, 3, 4, 5, 6])]
    return palette(S)
def focus():  # douze coins de l'espace, réduits en pixels, assombris (surtout au milieu, sous la grille)
    L = []
    for i in (1, 5, 8, 4, 10, 6, 2, 11, 7, 3, 9, 12):
        a = ImageOps.fit(un('focus/ciel-%d.*' % i).convert('RGB'), (512, 288), Image.LANCZOS); P = a.load()
        for y in range(288):
            for x in range(512): k = .26 + .34 * min(1, max(0, (((x - 256) / 1.3) ** 2 + (y - 144) ** 2) ** .5 / 190 - .35)); P[x, y] = tuple(round(v * k) for v in P[x, y])
        L.append(a.quantize(21, kmeans=2, dither=0).convert('RGBA'))  # ses 21 couleurs à lui : une palette commune mélangeait les teintes
    return {'espace': L}
def gouttes(C):  # la pluie seule (une tuile qui se répète), à poser devant un décor
    L = [un('rain/layer%s*.png' % n) for n in ('4_rain0', '6_rain1', '8_rain2')]; F = []
    for k in range(9, 43, 2):
        r = Image.new('RGBA', (152, 136))
        for a in L: r.alpha_composite(a.crop((k * 320 + 100, 12, k * 320 + 252, 148)))
        F.append(teinte(r, C))
    return F
def tube(C, x=438): a = un('neon/tubes.png').crop((x, 9, x + 13, 68)).rotate(90, expand=True, resample=0); a.putdata([(0, 0, 0, 0) if sum(p[:3]) == 0 else p for p in a.getdata()]); return teinte(a, C)  # un tube de néon couché
def cadre(C=None):  # le cadre néon, vidé au milieu
    a = un('neon/cadre.png'); a.paste((0, 0, 0, 0), (5, 9, 168, 168)); return teinte(a, C) if C else a
def rain():  # la rue sous la pluie : le fond, les immeubles de devant (une voiture volante passe entre les deux), la pluie, les tubes de néon
    F = Image.new('RGBA', (352, 192)); [F.alpha_composite(un('rue/%s.png' % n), (x, 0)) for n in ('far-buildings', 'back-buildings') for x in (0, 256)]
    S = {'decor': [F], 'avant': [un('rue/foreground.png')], 'voiture': [un('rue/v-police.png').resize((54, 20), Image.LANCZOS)], 'pluie': gouttes(['#3a6a86', '#8ac8dc'])}
    C = (['#a0106e', '#ff4ab8', '#fff0fa'], ['#0a5ab4', '#30d8ff', '#f0fdff'], ['#5a2ad0', '#a88aff', '#f8f4ff']); S['note'] = [tube(q) for q in C]
    b = un('neon/cadre.png').crop((127, 69, 141, 83)); S['touche'] = [teinte(b, ['#070a14', '#10182a', q[1]]) for q in C]; S['cadre'] = [cadre()]
    S['onde'] = [teinte(a, ['#0a1020'] + q) for q in C for a in dossier('effets/*/water_ripple')]
    return palette(S)
def thunder():  # la montagne sous l'orage, les sphères : feu (centre), eau (rebord), lumière (roulement), son (tourbillon)
    m = un('montagne/sprite_*.png').convert('RGB').resize((576, 427), Image.LANCZOS).crop((0, 60, 576, 384)); m = m.quantize(40, dither=0).convert('RGBA')
    S = {'mont': [teinte(m, ['#070716', '#12122c', '#262450', '#48407e', '#7a6cb0', '#b8a4d8'])], 'nuages': [teinte(un('glide/Cloud02.png'), ['#14122e', '#221f48', '#3a3468', '#5c5090'])], 'pluie': gouttes(['#5a6a98', '#8c9cc8'])}
    a = un('rain/layer2_*.png'); S['eclair'] = [teinte(a.crop((k * 320 + 170, 0, k * 320 + 214, 108)), ['#8c7aff', '#e8e0ff', '#ffffff']) for k in range(8)]
    B = lambda n, q=0: [un('spheres/%s.png' % n).crop((i * 48 + q, q, i * 48 + 48 - q, 48 - q)) for i in range(12)]
    S['note'] = B('05-fire') + B('010-water') + B('04-light') + B('06-sound'); S['tambour'] = B('011-gravity', 6); S['frappe'] = []
    for n in ('05-fire', '010-water'):
        for main in (0, 1): p = B(n, 6)[0]; p.paste((0, 0, 0, 0), (0, 0, 18, 36) if main else (18, 0, 36, 36)); S['frappe'].append(p)
    S['cadre'] = [cadre(['#0c0a1e', '#1c1838', '#4a3a86', '#8a6ae0', '#e8dcff'])]; S['rouleau'] = [tube(['#b46a0a', '#ffd24a', '#fffbe0'])]
    return palette(S)
def accueil():  # la mer de nuit, aux couleurs d'Orbe (prune et lilas) ; la lune et un bout de nuage à part, pour le logo et « Jouer »
    c = lambda n: un('accueil/%d.png' % n); S = {'ciel': [teinte(c(1), ['#0b0814', '#151026', '#221a40', '#33285e', '#4a3c80', '#8f7fd0'])]}
    e = c(2); l = e.crop((290, 64, 346, 120)); P = Image.new('RGBA', (56, 56)); P.putdata([p if ((i % 56 - 27.5) ** 2 + (i // 56 - 27.5) ** 2) ** .5 <= 28 else (0, 0, 0, 0) for i, p in enumerate(l.getdata())]); e.paste((0, 0, 0, 0), (288, 62, 348, 122))
    S['etoiles'] = [teinte(e, ['#5a4c80', '#e0d4ff'])]; S['lune'] = [teinte(P, ['#1a1430', '#5a48a0', '#9f8fdb', '#d8ccfa', '#fbf8ff'])]
    n = teinte(c(3), ['#120e24', '#1e183e', '#322864', '#4c3e92', '#7868c4', '#d4c6ff']); S['nuages'] = [n]; S['brume'] = [n.crop((183, 160, 271, 232))]
    S['reflet'] = [teinte(c(4), ['#4a3c80', '#8f7fd0', '#e8deff'])]
    return S
NOMS = {'accueil': accueil, 'touches': rain, 'tambour': thunder, 'menu': menu, 'fx': effets, 'doux': doux, 'cavale': dash, 'titan': titan, 'valse': orbit, 'pulsar': aegis, 'orbites': satellite, 'forge': anvil, 'prisme': kaleido, 'ricochet': echo, 'liane': swing, 'sillage': glide, 'neotha': focus}
def ecrire(mode, S):
    pal, out, dims = {}, bytearray(), {}
    for n, L in S.items():
        dims[n] = [L[0].width, L[0].height, len(L)]
        for a in L:
            assert a.size == L[0].size, (n, a.size); prev, run = None, 0
            for p in a.getdata():
                c = pal.setdefault(p[:3], len(pal) + 1) if p[3] > 127 else 0
                if c == prev and run < 255: run += 1
                else:
                    if run: out += bytes([prev, run])
                    prev, run = c, 1
            out += bytes([prev, run])
    assert len(pal) < 256, (mode, len(pal))
    open(os.path.join(ICI, '..', 'src', 'jeux', 'img-' + mode + '.js'), 'w', encoding='utf8', newline='').write("// Fait par tools/images.py ; les auteurs des images : README.md.\nexport const PAL = " + repr(['#%02x%02x%02x' % c for c in pal]).replace(' ', '') + ";\nexport const DIMS = " + repr(dims).replace(' ', '') + ";\nexport const DATA = '" + base64.b64encode(out).decode() + "';\n")
    print(mode, len(pal), 'couleurs', len(out) // 1024, 'Ko')
for k, f in NOMS.items():
    if len(sys.argv) < 2 or k in sys.argv[1:]: ecrire(k, f())
