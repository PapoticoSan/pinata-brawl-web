'use strict';
/* =====================================================================
   PIÑATA BRAWL · data.js  — Datos de lucha (GDD §21: datos separados del dibujo)
   Convención de frame data (GDD §23): st = pasos de inicio ANTES del primer
   contacto (con st=4 golpea en el paso 5), ac = activos, rc = recuperación.
   hs = aturdimiento al impactar, bs = al bloquear, lvl = high/mid/low.
   ===================================================================== */

/* ---------- Normales base (se ajustan por arquetipo) ---------- */
const BASE_NORMALS = {
  // puños
  sL: { name: 'Puño ligero', st: 4, ac: 2, rc: 7, dmg: 40, rx: [20, 118], ry: [.58, .82], hs: 10, bs: 6, push: 4, lvl: 'mid', str: 'L', hitstop: 6 },
  sM: { name: 'Puño medio', st: 6, ac: 3, rc: 12, dmg: 70, rx: [20, 142], ry: [.5, .78], hs: 16, bs: 12, push: 6, lvl: 'mid', str: 'M', hitstop: 8 },
  sH: { name: 'Puño fuerte', st: 10, ac: 3, rc: 18, dmg: 100, rx: [20, 168], ry: [.42, .78], hs: 21, bs: 15, push: 9, lvl: 'mid', str: 'H', hitstop: 10 },
  cL: { name: 'Puño ligero agachado', st: 4, ac: 2, rc: 8, dmg: 35, rx: [20, 112], ry: [.25, .45], hs: 10, bs: 7, push: 4, lvl: 'mid', str: 'L', hitstop: 6, crouch: true },
  cM: { name: 'Puño medio agachado', st: 6, ac: 3, rc: 13, dmg: 60, rx: [20, 138], ry: [.22, .48], hs: 16, bs: 13, push: 6, lvl: 'mid', str: 'M', hitstop: 8, crouch: true },
  cH: { name: 'Gancho antiaéreo', st: 7, ac: 4, rc: 20, dmg: 95, rx: [10, 122], ry: [.4, 1.15], hs: 22, bs: 13, push: 6, lvl: 'mid', str: 'H', hitstop: 10, crouch: true },
  jL: { name: 'Puño ligero en el aire', st: 4, ac: 6, rc: 3, dmg: 45, rx: [0, 108], ry: [.3, .7], hs: 14, bs: 8, push: 4, lvl: 'high', str: 'L', hitstop: 6, air: true },
  jM: { name: 'Puño medio en el aire', st: 6, ac: 5, rc: 3, dmg: 70, rx: [0, 128], ry: [.15, .6], hs: 17, bs: 10, push: 5, lvl: 'high', str: 'M', hitstop: 8, air: true },
  jH: { name: 'Puño fuerte en el aire', st: 8, ac: 5, rc: 3, dmg: 95, rx: [0, 140], ry: [.05, .55], hs: 20, bs: 12, push: 6, lvl: 'high', str: 'H', hitstop: 10, air: true },
  // patadas
  sLK: { name: 'Patada ligera', st: 5, ac: 3, rc: 8, dmg: 40, rx: [20, 132], ry: [.3, .6], hs: 10, bs: 6, push: 4, lvl: 'mid', str: 'L', hitstop: 6, kick: true },
  sMK: { name: 'Patada media', st: 7, ac: 3, rc: 14, dmg: 75, rx: [20, 158], ry: [.35, .66], hs: 17, bs: 12, push: 7, lvl: 'mid', str: 'M', hitstop: 8, kick: true },
  sHK: { name: 'Patada fuerte', st: 12, ac: 4, rc: 20, dmg: 110, rx: [20, 182], ry: [.5, .92], hs: 22, bs: 15, push: 10, lvl: 'mid', str: 'H', hitstop: 10, kick: true },
  cLK: { name: 'Patada baja ligera', st: 5, ac: 2, rc: 9, dmg: 35, rx: [20, 128], ry: [0, .16], hs: 10, bs: 7, push: 4, lvl: 'low', str: 'L', hitstop: 6, crouch: true, kick: true },
  cMK: { name: 'Patada baja media', st: 7, ac: 3, rc: 15, dmg: 60, rx: [20, 160], ry: [0, .2], hs: 16, bs: 12, push: 6, lvl: 'low', str: 'M', hitstop: 8, crouch: true, kick: true },
  cHK: { name: 'Barrida', st: 9, ac: 3, rc: 22, dmg: 90, rx: [20, 176], ry: [0, .18], hs: 22, bs: 14, push: 7, lvl: 'low', str: 'H', hitstop: 10, crouch: true, kd: true, kick: true },
  jLK: { name: 'Patada ligera en el aire', st: 4, ac: 7, rc: 3, dmg: 45, rx: [-40, 118], ry: [.05, .45], hs: 14, bs: 8, push: 4, lvl: 'high', str: 'L', hitstop: 6, air: true, kick: true },
  jMK: { name: 'Patada media en el aire', st: 6, ac: 6, rc: 3, dmg: 70, rx: [-55, 138], crossup: true, ry: [0, .45], hs: 17, bs: 10, push: 5, lvl: 'high', str: 'M', hitstop: 8, air: true, kick: true },
  jHK: { name: 'Patada fuerte en el aire', st: 8, ac: 5, rc: 3, dmg: 100, rx: [0, 150], ry: [0, .42], hs: 20, bs: 12, push: 6, lvl: 'high', str: 'H', hitstop: 10, air: true, kick: true },
  grab: { name: 'Agarre (LP+LK)', st: 5, ac: 2, rc: 20, dmg: 120, range: 100, type: 'grab', str: 'M' },
};
// Cadenas permitidas al impactar o bloquear (ligeros → medios → fuertes, puño o patada)
const _MED = ['sM', 'cM', 'sMK', 'cMK', 'sH', 'cH', 'sHK', 'cHK'], _HEAVY = ['sH', 'cH', 'sHK', 'cHK'];
const CHAIN = {
  sL: ['sL', 'cL', 'sLK', 'cLK', ..._MED], cL: ['sL', 'cL', 'sLK', 'cLK', ..._MED], sLK: ['sL', 'cL', 'cLK', ..._MED], cLK: ['sL', 'cL', 'cLK', ..._MED],
  // más amable para principiantes: medios se encadenan entre sí (puño ↔ patada) y los fuertes rematan con barrida/patada fuerte
  sM: ['sMK', 'cMK', ..._HEAVY], cM: ['sMK', 'cMK', ..._HEAVY], sMK: ['sM', 'cM', ..._HEAVY], cMK: ['sM', 'cM', ..._HEAVY], sH: ['sHK', 'cHK'], cH: ['sHK', 'cHK'], sHK: [], cHK: [],
};
const SPECIAL_CANCEL = { sL: 1, cL: 1, sM: 1, cM: 1, sH: 1, cH: 1, sLK: 1, cLK: 1, sMK: 1, cMK: 1, sHK: 1, cHK: 1, t1: 1, t2: 1, t3: 1 };

/* ---------- Especiales por arquetipo ----------
   type: proj (proyectil), rising (antiaéreo), rush (embestida), cmdgrab (agarre de comando),
         jumpslam (salto que cae), spin (giro multigolpe), wave (onda baja), trap (trampa), aashot (disparo antiaéreo),
         barrage (ráfaga). Fuerza L/M/H: NORMAL según el botón; AUTO usa M. */
const SPECIALS = {
  llama: {
    s1: { name: 'SUGAR BALL', type: 'proj', st: 12, rc: 28, dmg: 80, hs: 18, bs: 10, speed: [6, 8, 10], proj: 'ball', lvl: 'mid' },
    s2: { name: 'CANDY UPPERCUT', type: 'rising', st: 3, ac: 12, rc: 24, dmg: [100, 120, 140], hs: 30, bs: 10, inv: [1, 7], vy: [-13, -15, -17], vx: 3, rx: [0, 95], ry: [.2, 1.05], kd: true, hkd: true, lvl: 'mid' },
    s3: { name: 'SUGAR RUSH', type: 'rush', st: 8, ac: 14, rc: 16, dmg: 90, hs: 20, bs: 9, vx: [9, 11, 13], rx: [10, 120], ry: [.3, .7], lvl: 'mid', kd: false },
    su: { name: 'GIGA CANDY', type: 'proj', st: 9, rc: 26, dmg: 270, hs: 26, bs: 10, speed: [11, 16, 22], proj: 'ball', w: 170, h: 170, yOff: .5, lvl: 'mid', kd: true, isSuper: true, inv: [1, 8] },   // caramelo gigante: más rápido según el botón (L / M / H)
  },
  yogetta: {
    s1: { name: 'CANDY DASH', type: 'rush', st: 6, ac: 10, rc: 10, dmg: 70, hs: 17, bs: 14, vx: [12, 14, 16], rx: [10, 115], ry: [.35, .8], lvl: 'mid' },
    s2: { name: 'SUGAR KICK', gb: true, kd: true, type: 'jumpslam', st: 10, ac: 30, rc: 12, dmg: 90, hs: 20, bs: 12, vy: [-11, -12, -13], vx: [5, 6, 7], rx: [0, 110], ry: [.0, .55], lvl: 'high' },
    s3: { name: 'LOLLIPOP SPIN', type: 'spin', st: 7, ac: 24, rc: 18, dmg: 112, hits: 4, hs: 14, bs: 8, vx: [4, 5, 6], rx: [-30, 120], ry: [.2, .8], lvl: 'mid' },
    su: { name: 'SUGAR STORM', type: 'rush', st: 4, ac: 36, rc: 24, dmg: 300, hits: 6, hs: 24, bs: 6, vx: [16, 16, 16], rx: [0, 140], ry: [.15, .85], lvl: 'mid', isSuper: true, inv: [1, 10] },
  },
  kara: {
    s1: { name: 'CANDY SHURIKEN', type: 'proj', burst: 3, st: 9, rc: 28, dmg: 30, hs: 16, bs: 10, speed: [9, 14, 20], proj: 'shuriken', w: 58, h: 58, lvl: 'mid', airOk: true },   // también en el aire: sale hacia abajo en diagonal
    s2: { name: 'KATANA RISING', type: 'rising', st: 4, ac: 12, rc: 24, dmg: [95, 115, 135], hits: 2, hs: 28, bs: 10, inv: [1, 6], vy: [-13, -14, -16], vx: 6, rx: [-10, 210], ry: [.1, 1.15], kd: true, lvl: 'mid' },
    s3: { name: 'SHADOW STEP', type: 'rush', st: 7, ac: 12, rc: 16, dmg: 95, hs: 20, bs: 12, vx: [13, 15, 17], rx: [10, 170], ry: [.3, .8], lvl: 'mid' },
    s4: { name: 'KAWARIMI', type: 'counter', st: 2, ac: 24, rc: 18, dmg: 0, lvl: 'mid' },
    su0: { name: 'KAGE BUNSHIN', type: 'clone', st: 8, ac: 2, rc: 24, dmg: 160, hits: 5, hs: 22, bs: 6, lvl: 'mid', isSuper: true, inv: [1, 10] },
  },
  kat: {   // Minty: garras berserker (estilo Wolverine, MvC1) + lucha ritual de máscara (estilo Necalli, SFV). Puño / patada dan movimientos distintos
    s1: { name: 'BERSERK SWIPES', type: 'rush', st: 6, ac: 18, rc: 22, dmg: [90, 105, 120], hits: 4, hs: 14, bs: 8, vx: [7, 8, 9], rx: [0, 135], ry: [.2, .9], lvl: 'mid' },
    s1k: { name: 'MINT FOXFIRE', type: 'proj', st: 11, rc: 26, dmg: 70, hs: 17, bs: 10, speed: [7, 9, 11], proj: 'ball', lvl: 'mid' },
    s2: { name: 'TORNADO CLAW', type: 'rising', st: 3, ac: 16, rc: 26, dmg: [110, 130, 150], hits: 4, hs: 26, bs: 10, inv: [1, 8], vy: [-15, -16, -18], vx: 2, rx: [-30, 115], ry: [.1, 1.2], kd: true, lvl: 'mid' },
    s2k: { name: 'VALIANT LEAP', type: 'rising', st: 5, ac: 12, rc: 24, dmg: [100, 115, 130], hs: 28, bs: 10, inv: [1, 5], vy: [-12, -13, -14], vx: 6, rx: [10, 130], ry: [.4, 1.25], kd: true, lvl: 'mid' },
    s3: { name: 'DRILL CLAW', gb: true, type: 'rush', st: 7, ac: 14, rc: 22, dmg: 100, hits: 2, hs: 18, bs: 10, vx: [12, 14, 16], rx: [0, 120], ry: [.25, .85], kd: true, lvl: 'mid' },
    s3k: { name: 'MOON MASK DIVE', type: 'jumpslam', st: 8, ac: 30, rc: 18, dmg: 115, hs: 22, bs: 14, vy: [-12, -13, -14], vx: [5, 6, 7], rx: [0, 125], ry: [.3, .95], lvl: 'high' },
    s4: { name: 'DISC GUIDANCE', type: 'cmdgrab', st: 9, ac: 4, rc: 30, dmg: [140, 160, 180], range: [130, 145, 160], lvl: 'grab' },
  },
  gator: {
    s1: { name: 'CLINCH & KNEES', type: 'cmdgrab', two: true, st: 8, ac: 4, rc: 30, dmg: [200, 225, 250], range: [140, 160, 180], lvl: 'grab' },   // agarra, rodillazo + cabezazo y lo lanza (↓↘→ + P)
    s1k: { name: 'CROC BITE', type: 'cmdgrab', two: true, bite: true, st: 8, ac: 4, rc: 30, dmg: [190, 215, 240], range: [140, 160, 180], lvl: 'grab' },   // agarra y le da 2 mordidas antes de lanzarlo (↓↘→ + K)
    s3k: { name: 'GATOR SNAP', type: 'rush', bite: true, st: 7, ac: 16, rc: 22, dmg: [150, 170, 190], hits: 3, hs: 14, bs: 8, vx: [8, 9, 10], rx: [0, 130], ry: [.2, .9], kd: true, lvl: 'mid' },   // embiste y muerde 3 veces (↓↙← + K)
    s2: { name: 'FLYING KNEE', type: 'rising', st: 4, ac: 10, rc: 26, dmg: [110, 130, 150], hs: 30, bs: 10, inv: [1, 6], vy: [-12, -13, -14], vx: 5, rx: [0, 100], ry: [.3, 1.05], kd: true, lvl: 'mid' },
    s3: { name: 'SUPERMAN PUNCH', gb: true, kd: true, type: 'jumpslam', st: 9, ac: 30, rc: 18, dmg: 120, hs: 24, bs: 14, vy: [-9, -10, -11], vx: [8, 9, 10], rx: [0, 130], ry: [.4, .9], lvl: 'high' },
    su: { name: 'WALL CRUSHER', type: 'cmdgrab', ram: true, st: 4, ac: 4, rc: 36, dmg: 400, range: [1800, 1800, 1800], lvl: 'grab', isSuper: true, inv: [1, 6] },   // alcance de toda la pantalla
  },
  pig: {   // Jabaru: grappler (Zangief / Hugo). → ↓ ← + P = PIÑATA DRIVER
    s0: { name: 'PIÑATA DRIVER', type: 'cmdgrab', cg: true, st: 6, ac: 3, rc: 34, dmg: [200, 230, 260], range: [150, 160, 172], lvl: 'grab' },
    s1: { name: 'BELT TACKLE', gb: true, type: 'rush', st: 10, ac: 18, rc: 24, dmg: 110, hs: 22, bs: 12, vx: [10, 12, 14], rx: [0, 140], ry: [.2, .95], kd: true, lvl: 'mid' },
    s2: { name: 'HOG SPLASH', type: 'jumpslam', st: 8, ac: 30, rc: 20, dmg: 130, hs: 24, bs: 14, vy: [-11, -12, -13], vx: [6, 7, 8], rx: [-40, 150], ry: [0, .8], lvl: 'high' },
    s3: { name: 'PORK LARIAT', type: 'rush', st: 6, ac: 30, rc: 22, dmg: 120, hits: 3, hs: 16, bs: 8, vx: [3, 4, 5], rx: [-120, 170], ry: [.4, .95], inv: [1, 6], lvl: 'mid' },
    su: { name: 'FINAL FIESTA DRIVER', type: 'cmdgrab', cg: true, st: 2, ac: 4, rc: 40, dmg: 350, range: [175, 175, 175], lvl: 'grab', isSuper: true, inv: [1, 6] },
  },
  skull: {   // Laka Laka: pistolero. Balas invisibles (solo se ve el fogonazo y el impacto), todas de frente; recuperación corta como un sonic boom
    s1: { name: 'QUICK DRAW', type: 'proj', st: 9, rc: 15, dmg: 75, hs: 14, bs: 9, speed: [300, 300, 300], proj: 'bullet', w: 90, h: 34, yOff: .72, lvl: 'mid' },
    s1k: { name: 'BACKSTEP SHOT', type: 'hopshot', st: 4, ac: 40, rc: 10, dmg: 50, hs: 14, bs: 9, speed: [300, 300, 300], proj: 'bullet', w: 90, h: 34, yOff: .72, shots: 3, lvl: 'mid' },
    s2k: { name: 'GRENADE DROP', type: 'proj', st: 10, rc: 22, dmg: 80, hs: 20, bs: 10, speed: [2.5, 3.5, 4.5], vy: -14, proj: 'grenade', w: 44, h: 44, bounces: 0, yOff: .6, lvl: 'mid', kd: true },
    s3k: { name: 'GUNSLINGER STANCE', type: 'stance', st: 5, rc: 10, dur: 70 },
    stK: { name: 'GRENADE TOSS', type: 'hopgren', st: 4, ac: 40, rc: 12, dmg: 80, hs: 20, bs: 10, speed: [7, 12, 0], vy: -10, proj: 'grenade', w: 44, h: 44, bounces: 0, yOff: .6, lvl: 'mid', kd: true },
    stP: { name: 'STANCE SHOT', type: 'proj', st: 4, rc: 12, dmg: 75, hs: 14, bs: 9, speed: [300, 300, 300], proj: 'bullet', w: 90, h: 34, yOff: .72, lvl: 'mid' },
    s4: { name: 'RELOAD', type: 'reload', st: 1, rc: 0, dmg: 0 },
    s2: { name: 'HIGH NOON', type: 'proj', st: 13, rc: 22, dmg: 100, hs: 22, bs: 10, speed: [300, 300, 300], proj: 'bullet', w: 90, h: 34, yOff: .72, lvl: 'mid', kd: true },
    s3: { name: 'SKY SHOT', type: 'proj', st: 8, rc: 16, dmg: 80, hs: 18, bs: 9, speed: [190, 155, 93], vy: [-110, -155, -200], ricochet: true, proj: 'bullet', w: 70, h: 70, yOff: .78, lvl: 'mid', kd: true },
    su: { name: 'SWEET SHOWDOWN', type: 'barrage', free: true, st: 6, rc: 30, dmg: 300, hits: 6, hs: 16, bs: 6, speed: [300, 300, 300], proj: 'bullet', w: 90, h: 34, yOff: .72, lvl: 'mid', isSuper: true, inv: [1, 10] },
  },
};

/* ---------- Luchadores (GDD §8). Nombres del juego + arquetipo del GDD ---------- */
const CHARS = {
  llama: {
    id: 'llama', name: 'LLAMATO', arche: 'Estándar', archeGdd: 'Standard', diff: 'Baja', body: 'l_body', big: 'l_big2', icon: 'l_iconM', cut: 'l_cut',
    bodyFace: -1, bigFace: -1, iconFace: 1, h: 400, speed: 4.4, back: 3.4, jumpV: -21.5, jumpX: 4.8, dash: 10, atk: 1, def: 1,
    col: '#b46bff', col2: '#ffd21a', candy: 'gum', playable: true, normals: {},
    autoSu: { fwd: 'su', back: 'su2', down: 'su3', up: 'su4' },   // AUTO: SÚPER = Shoryureppa · atrás = Tatsumaki · ↓ = nivel 2 · ↑ = nivel 4
    rating: { mov: 3, alc: 3, pres: 3, dano: 3, def: 4 },
    desc: 'Artista marcial versátil. Pelea a cualquier distancia sin dominar ninguna. Gran antiaéreo.',
    quote: '¡La victoria será para quien entrene más!',
    intro: 'Llamato entrenó todo el año en el Sugar Dojo con una sola meta: demostrar que la disciplina vence al azúcar.',
    ending: 'Llamato alza el trofeo… y lo parte en pedazos para compartirlo con todos sus rivales. "El verdadero premio es la fiesta", dice. Nadie le cree, pero todos comen.',
  },
  yogetta: {
    id: 'yogetta', name: 'YOGETTA', arche: 'Rushdown', archeGdd: 'Rushdown', diff: 'Media', body: 'yg0_body', big: 'y_big', icon: 'y_iconM', cut: 'yg0_cut',
    bodyFace: -1, bigFace: 1, iconFace: 1, h: 400, speed: 5.82, back: 4.2, jumpV: -22, jumpX: 5.4, dash: 12, atk: .9, def: 1,
    col: '#ff3fc0', col2: '#ffd21a', candy: 'lolli', playable: true,
    normals: { sL: { rx: [20, 108] }, sM: { st: 5, rx: [20, 130] }, sH: { st: 9, rx: [20, 152] }, cM: { st: 5 } },
    rating: { mov: 5, alc: 2, pres: 5, dano: 2, def: 3 },
    desc: 'Velocidad y combos cortos para mantener la iniciativa. Menos alcance y daño por golpe.',
    quote: '¡No vas a ver venir ni un solo dulce!',
    intro: 'Yogetta llega desde el carnaval del sur, con su bufanda de papel de china y prisa por ganar antes de que acabe la canción.',
    ending: 'Yogetta gana tan rápido que el jurado tarda tres canciones en darse cuenta. Usa el trofeo como pisapapeles para su colección de bufandas.',
  },
  gator: {
    id: 'gator', name: 'GATOR-8', arche: 'Brawler / Grappler', archeGdd: 'Grappler', diff: 'Media', body: 'g_body', big: 'g_big', icon: 'g_iconM', cut: 'g_cut',
    bodyFace: 1, bigFace: 1, iconFace: 1, h: 440, speed: 3.4, back: 2.8, jumpV: -20, jumpX: 4.3, dash: 8, atk: 1.15, def: .9,
    col: '#8be22a', col2: '#ffb21a', candy: 'wrap', playable: true,
    autoSu: { fwd: 'su', back: 'su2', down: 'su3', up: 'su4' },   // AUTO: ↑ + SÚPER = F-U SUPLEX (solo en INSULIN)
    normals: { sL: { name: 'Jab' }, sM: { st: 7, name: 'Cross' }, sH: { st: 11, rx: [20, 178], name: 'Overhand' },
      sLK: { name: 'Leg kick', ry: [.05, .3], lvl: 'low' }, sMK: { name: 'Body kick' }, sHK: { name: 'Head kick', rx: [20, 186] },
      cL: { name: 'Jab bajo' }, cM: { name: 'Golpe al cuerpo' }, cH: { name: 'Uppercut' }, cLK: { name: 'Calf kick' }, cMK: { name: 'Patada baja' }, cHK: { name: 'Barrida', rx: [20, 186] },
      jL: { name: 'Codazo aéreo' }, jM: { name: 'Rodilla aérea' }, jH: { name: 'Martillo aéreo' }, jLK: { name: 'Patada aérea' }, jMK: { name: 'Rodillazo volador' }, jHK: { name: 'Patada voladora' },
      grab: { range: 128, dmg: 150, name: 'Derribo (LP+LK)' } },
    rating: { mov: 1, alc: 4, pres: 4, dano: 5, def: 4 },
    desc: 'Peleador de MMA: golpea fuerte de cerca y derriba con agarres y llaves. Le cuesta atravesar proyectiles.',
    quote: '¡Entra al octágono y sales hecho confeti!',
    intro: 'Gator-8, campeón invicto del octágono del pantano, entra al torneo para probar que derribos y puños valen más que cualquier truco.',
    ending: 'Gator-8 levanta el trofeo como un cinturón de campeón y se lo ata a la cintura. No le queda, pero nadie se atreve a decírselo.',
  },
  kat: {
    id: 'kat', name: 'MINTY', arche: 'Rushdown', archeGdd: 'Rushdown', diff: 'Media', body: 't_body', big: 't_big_sel', icon: 't_iconM', cut: 't_cut',
    bodyFace: 1, bigFace: -1, iconFace: -1, h: 400, speed: 5.26, back: 3.8, jumpV: -22, jumpX: 5, dash: 11, atk: .95, def: 1,
    col: '#5fd14a', col2: '#ff3a4a', candy: 'wrap', playable: true,
    clawFx: { s1: 0, s2k: 0, s4: 1, su3: 1, s3: 2, s3k: 2, s2: 3, su2: 3, su: [0, 1] },   // fila de la hoja t_fx por movimiento
    normals: { sL: { name: 'Zarpazo' }, sM: { name: 'Garra de zorro' }, sH: { name: 'Latigazo de trenza', st: 10, rx: [20, 200], ry: [.45, .95] },
      cH: { name: 'Trenza antiaérea', rx: [0, 150], ry: [.5, 1.3] }, cHK: { name: 'Barrida de cola', rx: [20, 190] },
      jH: { name: 'Garra descendente' }, grab: { name: 'Lanzamiento kitsune (LP+LK)' } },
    rating: { mov: 4, alc: 4, pres: 4, dano: 3, def: 3 },
    desc: 'Artista marcial con máscara kitsune: zarpazos rápidos, la trenza de papel como látigo y fuego zorro de menta.',
    quote: 'Detrás de la máscara solo hay una sonrisa… y tu derrota.',
    intro: 'Minty guarda el santuario de los zorros de menta y entrena a quienes se atreven a cruzar su puerta.',
    ending: 'Minty cierra las puertas del santuario. Por primera vez se quita la máscara… y debajo hay otra máscara, igual de sonriente.',
  },
  kara: {
    id: 'kara', name: 'KARAMERU', arche: 'Tricky', archeGdd: 'Tricky', diff: 'Media', body: 'k_body', bodyL: 'k_bodyL', bodyR: 'k_bodyR', seals: ['k_seal1', 'k_seal2', 'k_seal3'], big: 'k_big', icon: 'k_iconM', cut: 'k_cut', wallCling: true, airThrow: true, bdash: { st: 30, v: 24, fr: .94, inv: 8 }, idleCurve: [.15, .45, .45, .2, .05, 0, .1, .25, .5, .7, .85, .9, 1, .8, .7, .4], blockFx: 'barrier',     bodyFace: -1, bigFace: -1, iconFace: -1, h: 390, speed: 4.8, back: 3.9, jumpV: -22.5, jumpX: 5.2, dash: 16, atk: .86, def: 1.12,
    col: '#2f5bff', col2: '#ff3a3a', candy: 'wrap', playable: true,
    // espadazos: los golpes fuertes y las patadas tienen alcance de katana
    sword: true, run: true,   // el PUÑO FUERTE es un espadazo con alcance de katana
    diveKick: 'KUNAI DIVE',   // patada en picada: en el aire ↓ + MK
    normals: { sL: { ac: 3 }, sH: { name: 'Espadazo', st: 11, rx: [20, 215], ry: [.35, .92] }, cH: { name: 'Katana antiaérea', rx: [10, 165], ry: [.4, 1.3] },
      jH: { name: 'Remolino de katana', ac: 9, hits: 2, rx: [-135, 175], ry: [.1, .85], spinSword: true }, grab: { name: 'Agarre ninja (LP+LK)' } },
    rating: { mov: 5, alc: 4, pres: 4, dano: 3, def: 2 },
    desc: 'Ninja de caramelo: espadazos de largo alcance, shurikens de dulce y se pega a las paredes para atacar desde arriba.',
    quote: 'Ni me viste llegar… ni me verás irme.',
    intro: 'Karameru, último ninja del clan Kashi (菓子), entrena sin descanso para devolverle la alegría a su aldea.',
    ending: 'Karameru vuelve a su aldea y desaparece en una nube de azúcar glas. Solo queda una nota: "Gracias por la fiesta."',
  },
  pig: {
    id: 'pig', name: 'JABARU', arche: 'Grappler', archeGdd: 'Grappler', diff: 'Alta', body: 'p_body', big: 'p_big', icon: 'p_iconM', cut: 'p_cut',
    bodyFace: -1, bigFace: 1, iconFace: -1, h: 470, speed: 3.0, back: 2.5, jumpV: -19, jumpX: 4, dash: 7, atk: 1.2, def: .85,
    col: '#ff3a5a', col2: '#3fa8ff', candy: 'gum', playable: true, spd: true,
    normals: { sL: { name: 'Manotazo' }, sM: { st: 7, name: 'Chop al pecho' }, sH: { st: 12, rx: [20, 190], name: 'Martillo doble' },
      sLK: { name: 'Pisotón', ry: [.0, .25], lvl: 'low' }, sMK: { name: 'Rodillazo' }, sHK: { name: 'Big boot', rx: [20, 190] },
      cL: { name: 'Golpe bajo' }, cM: { name: 'Codazo' }, cH: { name: 'Cabezazo antiaéreo', ry: [.5, 1.25] }, cLK: { name: 'Patada baja' }, cMK: { name: 'Barrida corta' }, cHK: { name: 'Barrida de bota', rx: [20, 190] },
      jL: { name: 'Codazo aéreo' }, jM: { name: 'Rodilla aérea' }, jH: { name: 'Doble martillo aéreo' }, jLK: { name: 'Patada aérea' }, jMK: { name: 'Bota aérea' }, jHK: { name: 'Body press', rx: [-30, 170] },
      grab: { range: 140, dmg: 170, name: 'Body slam (LP+LK)' } },
    rating: { mov: 1, alc: 3, pres: 3, dano: 5, def: 5 },
    desc: 'Luchador gigante: lento y difícil de mover, pero cada agarre quita media vida. Su arma es el PIÑATA DRIVER (→ ↓ ← + puño).',
    quote: '¡Aquí no hay cuerdas que te salven, cerdito!',
    intro: 'Jabaru, el campeón del cuadrilátero de las fiestas patronales, defiende su cinturón contra cualquiera que se atreva a subir.',
    ending: 'Jabaru suma el trofeo a su cinturón de campeón y da una vuelta al ring. Al final de la noche, lo rompe sobre su rodilla y reparte dulces a todo el público.',
  },
  skull: {
    id: 'skull', name: 'LAKA LAKA', arche: 'Zoner', archeGdd: 'Zoner', diff: 'Media-alta', body: 's_body', big: 's_big2', icon: 's_iconF', cut: 's_cut', pixH: 470, gun: true, ammo: 12, bdash: { st: 22, v: 28.6, fr: .9, inv: 6 },
    // idleSheet antiguo (s_idle) quitado: era del diseño anterior de Laka Laka
    bodyFace: 1, bigFace: 1, iconFace: 1, h: 480, stretchW: 1.05, speed: 4.1, back: 3.6, jumpV: -21, jumpX: 4.7, dash: 10, atk: .9, def: 1.3,   // def 1.3: recibe un 30 % más de daño = ~23 % menos vida efectiva que el resto
    col: '#ff4a4a', col2: '#ffd21a', candy: 'lolli', playable: true,
    normals: { sH: { rx: [20, 175] }, cHK: { name: 'Disparo al piso (derriba)', noAmmo: true, type: 'proj', rx: null, st: 9, rc: 22, dmg: 75, proj: 'bullet', speed: [135, 135, 135], w: 70, h: 40, yOff: .06, life: 3, lvl: 'low', kd: true, hs: 16, bs: 9 } },
    rating: { mov: 3, alc: 5, pres: 2, dano: 3, def: 2 },
    desc: 'Dos lanzadores de dulces para controlar el espacio. Sufre bajo presión cercana. (Modelo provisional)',
    quote: 'Un paso más y te lleno de gomitas, compadre.',
    intro: 'Laka Laka viene del Día de Muertos con su sombrero, su abrigo dorado y dos lanzadores cargados de gomitas.',
    ending: 'Laka Laka coloca el trofeo en su ofrenda, entre flores de cempasúchil. "Para los que ya no pueden venir a la fiesta", susurra.',
  },
  /* POWL: personaje BLOQUEADO (solo aparece en la selección, oscuro; no se puede elegir) */
  powl: {
    id: 'powl', name: 'TRANKILL', arche: 'Pistolero', diff: '???', body: 'pw_nobody', big: 'pw_big', icon: 'pw_icon', cut: 'pw_big', pixH: 470,
    bodyFace: -1, bigFace: -1, iconFace: -1, h: 460, col: '#4a6cff', col2: '#ffd21a', candy: 'gum', playable: false, lockImg: true, normals: {},
    rating: { mov: 0, alc: 0, pres: 0, dano: 0, def: 0 },
    desc: 'Próximamente.', quote: '', intro: '', ending: '',
  },
};
const GRID = [null, null, null, 'kara', 'kat', 'llama', 'pig', 'yogetta', 'gator', 'skull', null, null];   // TRANKILL (powl) quitado por ahora: volver a poner 'powl' al final   // 4 filas

/* ---------- Combos propios de cada luchador (cadenas de botones) ----------
   from: golpe desde el que se encadena · btn: botón (sin abajo) · base: normal del que hereda datos
   sp: el paso remata con ese especial del luchador · combo: nombre del combo completo (lista de movimientos)
   Karameru, Minty y Llamato: combo largo y fácil, siempre igual: LP > LP > MP > HP > HK (el HK remata con su habilidad) */
const TARGETS = {
  kara: [
    { id: 't1', from: 'sL', btn: 'L', base: 'sM', name: 'TWIN SLASH', mods: { dmg: 55, st: 5 } },
    { id: 't2', from: 't1', btn: 'M', base: 'sM', name: 'KAZE GIRI', mods: { dmg: 60, st: 6, rx: [20, 170] } },
    { id: 't3', from: 't2', btn: 'H', base: 'sH', name: 'IAIGIRI', mods: { dmg: 85, st: 8, hs: 22 } },
    { id: 't4', from: 't3', btn: 'HK', sp: 's3', name: 'SHADOW STEP', combo: 'DANZA DE LA KATANA' },
    { id: 't5', from: 't1', btn: 'H', base: 'sH', name: 'IAIGIRI', mods: { dmg: 110, kd: true, st: 9 }, combo: 'TWIN SLASH › IAIGIRI' },
  ],
  kat: [
    { id: 't1', from: 'sL', btn: 'L', base: 'sM', name: 'FOX CLAWS', mods: { dmg: 55, st: 5 } },
    { id: 't2', from: 't1', btn: 'M', base: 'sM', name: 'CLAW FLURRY', mods: { dmg: 60, st: 5, rx: [10, 160] } },
    { id: 't3', from: 't2', btn: 'H', base: 'sH', name: 'BRAID WHIP', mods: { dmg: 85, st: 8, hs: 22, rx: [20, 200] } },
    { id: 't4', from: 't3', btn: 'HK', sp: 's1', name: 'BERSERK SWIPES', combo: 'FURIA DE MENTA' },
    { id: 't5', from: 'sL', btn: 'M', base: 'sM', name: 'FOX CLAWS', mods: { dmg: 55, st: 5 } },
    { id: 't6', from: 't5', btn: 'H', base: 'sH', name: 'BRAID WHIP', mods: { dmg: 105, kd: true, st: 9, rx: [20, 200] }, combo: 'FOX CLAWS › BRAID WHIP' },
  ],
  llama: [
    { id: 't1', from: 'sL', btn: 'L', base: 'sM', name: 'CANDY JAB', mods: { dmg: 50, st: 5 } },
    { id: 't2', from: 't1', btn: 'M', base: 'sM', name: 'DRAGON TAIL', mods: { dmg: 60, rx: [20, 150], hs: 17 } },
    { id: 't3', from: 't2', btn: 'H', base: 'sH', name: 'CANDY FINISHER', mods: { dmg: 85, st: 8, hs: 22 } },
    { id: 't4', from: 't3', btn: 'HK', sp: 's3', name: 'SUGAR RUSH', combo: 'FIESTA DEL DRAGÓN' },
    { id: 't5', from: 'sM', btn: 'M', base: 'sM', name: 'DRAGON TAIL', mods: { dmg: 60, rx: [20, 150], hs: 17 } },
    { id: 't6', from: 't5', btn: 'H', base: 'sH', name: 'CANDY FINISHER', mods: { dmg: 110, kd: true, st: 9 }, combo: 'DRAGON TAIL › CANDY FINISHER' },
  ],
  yogetta: [
    { id: 't1', from: 'sM', btn: 'M', base: 'sM', name: 'SPIN KICK', mods: { dmg: 55, st: 5 } },
    { id: 't2', from: 't1', btn: 'M', base: 'sM', name: 'SCARF WHIP', mods: { dmg: 55, st: 5, rx: [20, 150] } },
    { id: 't3', from: 't2', btn: 'H', base: 'sH', name: 'CARNIVAL FINISH', mods: { dmg: 95, kd: true, st: 8 } },
  ],
  gator: [
    { id: 't1', from: 'sL', btn: 'M', base: 'sM', name: 'ONE-TWO', mods: { dmg: 70, st: 5 } },
    { id: 't2', from: 't1', btn: 'HK', base: 'sHK', name: 'HEAD KICK FINISH', mods: { dmg: 120, kd: true, st: 10 } },
  ],
  pig: [
    { id: 't1', from: 'sM', btn: 'H', base: 'sH', name: 'CLOTHESLINE', mods: { dmg: 120, kd: true, st: 9 } },
  ],
  skull: [
    { id: 't1', from: 'sM', btn: 'H', base: 'sH', name: 'BUTT STRIKE', mods: { dmg: 80 } },
    { id: 't2', from: 't1', btn: 'H', base: 'sH', name: 'POINT BLANK', mods: { dmg: 100, kd: true } },
  ],
};
/* Combo automático de 5 golpes (AUTO, pulsando L): L, L, M, H y remate especial */
/* FIESTALITY: comando propio de cada luchador según su arquetipo (se introduce durante DALE DALE DALE).
   Fichas: '2' abajo · '8' arriba · '6' adelante · '4' atrás (relativas a donde mira) · LP MP HP LK MK HK. */
const FIESTA = {
  kara: { cmd: ['2', '6', '2', '6', 'HP'], kind: 'seals', name: 'SELLOS KAGE' },          // Tricky: el clon lo sujeta mientras hace los sellos
  skull: { cmd: ['4', '6', '4', '6', 'HP'], kind: 'gun', name: 'GRANADA Y TIRO' },        // Zoner: granada y disparo en cámara lenta
  llama: { cmd: ['2', '2', '8', '8', 'HP'], kind: 'tatsu', name: 'SHORYUKEN + TATSUMAKI' },   // Estándar: shoryuken que lo eleva y, mientras cae, tatsumaki de 4 s debajo de él
  yogetta: { cmd: ['6', '6', '6', 'LP'], kind: 'flurry', name: 'RÁFAGA' },                // Rushdown: ráfaga de golpes
  kat: { cmd: ['6', '6', '2', 'LK'], kind: 'claws', name: 'ZARPAZO KITSUNE' },            // Rushdown: aparece detrás y lo despedaza a zarpazos
  gator: { cmd: ['2', '2', '2', 'HP'], kind: 'quake', name: 'TERREMOTO' },                // Brawler: tres pisotones sísmicos
  pig: { cmd: ['6', '2', '4', '8', 'HP'], kind: 'slam', name: 'PIÑATA DRIVER GIGANTE' },  // Grappler: salto gigante y aplastón
};
const FIESTA_DEF = { cmd: ['2', '2', '2', 'HP'], kind: 'boom', name: 'FIESTALITY' };
const AUTO_FINISH = { llama: 's2', yogetta: 's3', gator: 's2', skull: 's1', kara: 's3', kat: 's3', pig: 's1' };

/* Construye la tabla de movimientos de cada luchador (base + ajustes del arquetipo) */
function buildMoves(ch, sa = 0) {
  const out = {};
  for (const k in BASE_NORMALS) {
    out[k] = Object.assign({ id: k }, JSON.parse(JSON.stringify(BASE_NORMALS[k])), ch.normals[k] || {});
    if (out[k].dmg) out[k].dmg = Math.round(out[k].dmg * ch.atk);
  }
  // más alcance en todos los golpes normales (las animaciones se harán a la medida de estas cajas)
  for (const k in out) if (out[k].rx && out[k].rx[1] > 0) out[k].rx = [out[k].rx[0], Math.round(out[k].rx[1] * 1.45)];
  for (const t of TARGETS[ch.id] || []) {
    if (t.sp) continue;   // remate con especial: usa el especial tal cual
    const m = Object.assign({}, out[t.base], t.mods, { id: t.id, name: t.name, target: true });
    if (!t.mods.dmg) m.dmg = out[t.base].dmg; else m.dmg = Math.round(t.mods.dmg * ch.atk);
    out[t.id] = m;
  }
  const sp = SPECIALS[ch.id];
  for (const k in sp) out[k] = Object.assign({ id: k, special: !sp[k].isSuper }, sp[k]);
  // DIVE KICK (Karameru): en el aire, ↓ + patada media: cae en picada en diagonal hasta el suelo (golpe alto)
  if (ch.diveKick) out.jdive = { id: 'jdive', name: ch.diveKick, st: 5, ac: 70, rc: 3, dmg: Math.round(75 * ch.atk), rx: [0, 130], ry: [-.05, .4], hs: 17, bs: 10, push: 6,
    lvl: 'high', str: 'M', hitstop: 8, air: true, kick: true, dive: [10, 14], landRc: 10, gb: true, kd: true };   // la picada rebota al rival en el suelo
  const art = (SUPER_ARTS[ch.id] || [])[sa];
  // LANZADOR (todos, M + H): usa el gancho del luchador; lo manda por los aires para super salto y combo aéreo
  out.lau = Object.assign({}, out.cH, { id: 'lau', name: 'LANZADOR', crouch: false, st: 11, ac: 4, rc: 26, dmg: Math.round(70 * ch.atk), hs: 24, bs: 8, push: 4, str: 'M', hitstop: 10, launch: true, ry: [.35, 1.05], lvl: 'mid' });
  // ALPHA COUNTER (todos): al bloquear, ←↙↓ + golpe; gasta 1 nivel
  out.alpha = { id: 'alpha', name: 'ALPHA COUNTER', st: 3, ac: 5, rc: 20, dmg: 60, rx: [10, 155], ry: [.15, .95], hs: 22, bs: 14, push: 12, kd: true, lvl: 'mid', str: 'H', hitstop: 12, inv: [1, 14], special: true };
  // los 3 súpers están disponibles en combate, cada uno con su comando
  (SUPER_ARTS[ch.id] || []).forEach((a, i) => { const id = ['su', 'su2', 'su3', 'su4'][i]; out[id] = Object.assign({}, JSON.parse(JSON.stringify(a.move)), { id, special: false, isSuper: true, name: a.name });
    out[id].rc = Math.max(out[id].rc || 0, 48); });   // todos los súpers se pueden castigar si fallan o se bloquean
  for (const k in out) if (out[k].isSuper) out[k].rc = Math.max(out[k].rc || 0, 48);   // (también los súperes sueltos de SPECIALS)
  return out;
}

/* ---------- SUPER ARTS (estilo Street Fighter III): cada luchador elige 1 de 3 antes del combate.
   stocks = cuántos niveles de barra puede guardar; cada súper gasta 1 nivel. ---------- */
const SUPER_ARTS = {
  llama: [
    { name: 'GIGA CANDY', stocks: 1, desc: 'SÚPER 1 · Un caramelo gigante que sale disparado: más rápido con puño fuerte que con ligero (↓↘→↓↘→ + puño). Invencible al inicio. 1 nivel.', move: Object.assign({}, SPECIALS.llama.su) },
    { name: 'PIÑATA TORNADO', stocks: 1, desc: 'SÚPER 1 hacia atrás · Tatsumaki Senpukyaku: tornado de patadas que avanza girando (↓↙←↓↙← + puño). 1 nivel.', move: { type: 'spin', kick: true, st: 5, ac: 40, rc: 22, dmg: 270, hits: 8, hs: 16, bs: 6, vx: [7, 7, 7], rx: [-30, 140], ry: [.15, .9], lvl: 'mid', isSuper: true, inv: [1, 45] } },   // invencible mientras gira (st + ac); su recuperación sí se castiga
    { name: 'SUGAR IMPACT', stocks: 2, desc: 'NIVEL 2 · Tres golpes en secuencia: cada impacto deja al rival paralizado con la cámara encima, y el tercero lo lanza contra la pared (WALL SPLAT). ↓↘→↓↘→ + patada. 2 niveles.', move: { type: 'trio', cost: 2000, st: 8, ac: 90, rc: 26, dmg: 330, hs: 16, bs: 6, lvl: 'mid', isSuper: true, inv: [1, 12] } },
    { name: 'RAGING DRAGON', stocks: 2, desc: 'SÚPER MÁXIMO (solo con menos de 15 % de vida) · Raging Demon: → ← ↓ → + cualquier golpe. Gasta 2 barras y quita media vida. Es un AGARRE: no se bloquea ni se desvía con SUGAR COUNTER. Remate de 32 golpes con cámara encima. 2 niveles.', move: { type: 'demon', cost: 2000, st: 8, ac: 150, rc: 30, dmg: 500, hs: 16, bs: 6, lvl: 'grab', isSuper: true, inv: [1, 16] } },
  ],
  yogetta: [
    { name: 'SUGAR STORM', stocks: 1, desc: 'Embestida de 6 golpes que cruza la pantalla. Invencible al inicio. 1 nivel.', move: SPECIALS.yogetta.su },
    { name: 'LOLLIPOP CYCLONE', stocks: 2, desc: 'Remolino ascendente que sirve de antiaéreo. 2 niveles.', move: { type: 'rising', st: 4, ac: 28, rc: 26, dmg: 230, hits: 5, hs: 24, bs: 6, inv: [1, 12], vy: [-16, -16, -16], vx: 3, rx: [0, 110], ry: [.1, 1.1], kd: true, lvl: 'mid', isSuper: true } },
    { name: 'CONFETTI RAIN', stocks: 3, desc: 'Lluvia de caramelos frente a ella para presionar. 3 niveles.', move: { type: 'barrage', st: 7, rc: 26, dmg: 150, hits: 5, hs: 14, bs: 6, speed: [9, 11, 14], proj: 'shot', lvl: 'mid', isSuper: true, inv: [1, 8] } },
  ],
  gator: [
    { name: 'WALL CRUSHER', stocks: 1, desc: 'Embiste con la cabeza desde donde esté, se lleva al rival en la frente hasta la esquina y lo estampa contra la pared varias veces. No se puede bloquear. 1 nivel.', move: Object.assign({}, SPECIALS.gator.su) },
    { name: 'KNOCKOUT ELBOW', stocks: 2, desc: 'Dos golpes rápidos, salta y cae con un codazo que causa HARD KNOCKDOWN. 2 niveles.', move: { type: 'elbow', cost: 2000, st: 6, ac: 1, rc: 30, dmg: 230, pdmg: 55, prx: 190, hs: 24, bs: 10, rx: [-10, 150], ry: [-.05, .9], lvl: 'high', kd: true, hkd: true, isSuper: true, inv: [1, 10] } },
    { name: 'GUILLOTINE', stocks: 3, desc: 'Llave de estrangulación rápida a corta distancia. 3 niveles.', move: { type: 'cmdgrab', st: 3, ac: 4, rc: 30, dmg: 170, range: [125, 125, 125], lvl: 'grab', isSuper: true, inv: [1, 4] } },
    { name: 'F-U SUPLEX', stocks: 3, desc: 'SÚPER MÁXIMO (solo en MODO INSULIN) · → ← ↓ → + cualquier golpe. Gasta las 3 barras. Agarre que no se puede bloquear: lo carga sobre los hombros, gira con él y lo estampa de espaldas. 3 niveles.', move: { type: 'cmdgrab', fu: true, cost: 3000, st: 3, ac: 5, rc: 30, dmg: 560, range: [170, 170, 170], lvl: 'grab', isSuper: true, inv: [1, 6] } },
  ],
  pig: [
    { name: 'FINAL FIESTA DRIVER', stocks: 1, desc: 'Agarre que no se puede bloquear: lo levanta, salta hasta el techo y lo clava de cabeza. El agarre más fuerte del juego. 1 nivel.', move: Object.assign({}, SPECIALS.pig.su) },
    { name: 'CHAMPION RUSH', stocks: 2, desc: 'Embiste con el cinturón y remata con una ráfaga de lariats. 2 niveles.', move: { type: 'rush', st: 6, ac: 34, rc: 26, dmg: 250, hits: 5, hs: 20, bs: 6, vx: [11, 11, 11], rx: [-60, 160], ry: [.2, .95], lvl: 'mid', isSuper: true, inv: [1, 10] } },
    { name: 'BELLY FLOP', stocks: 3, desc: 'Salta muy alto y cae con todo su peso sobre el rival. 3 niveles.', move: { type: 'jumpslam', st: 6, ac: 34, rc: 22, dmg: 200, hs: 26, bs: 14, vy: [-16, -16, -16], vx: [9, 9, 9], rx: [-60, 170], ry: [0, .9], lvl: 'high', isSuper: true, inv: [1, 12] } },
  ],
  kara: [
    { name: 'GIANT SHURIKEN', stocks: 1, desc: 'Lanza un shuriken de caramelo gigante que golpea varias veces al atravesar al rival. También en el aire (baja en diagonal). 1 nivel.', move: { airOk: true, type: 'proj', st: 10, rc: 28, dmg: 250, hits: 5, hs: 18, bs: 8, speed: [4.5, 6, 8], proj: 'shuriken', w: 190, h: 190, lvl: 'mid', isSuper: true, inv: [1, 10] } },
    { name: 'KAGE BUNSHIN', stocks: 2, desc: 'Manda por delante un clon marioneta que pelea solo durante 6 segundos: camina hacia el rival, lanza shurikens y usa los mismos golpes y especiales de Karameru (menos los súper). 2 niveles.', move: { cost: 2000, type: 'clone', st: 8, ac: 2, rc: 24, dmg: 320, hits: 20, dur: 360, hs: 16, bs: 8, lvl: 'mid', isSuper: true, inv: [1, 10] } },
    { name: 'CANDY LOTUS', stocks: 3, desc: 'Corre hacia el rival, lo sube por los aires y lo estampa girando contra el suelo. Con el clon activo lo agarran los dos y quita 40 % más. 3 niveles.', move: { cost: 3000, type: 'lotus', st: 6, ac: 22, rc: 30, dmg: 340, lvl: 'mid', isSuper: true, inv: [1, 10] } },
  ],
  kat: [
    { name: 'BERSERKER FRENZY', stocks: 1, desc: 'Se lanza contra el rival con una tormenta de 10 zarpazos. 1 nivel.', move: { type: 'rush', st: 4, ac: 40, rc: 24, dmg: 300, hits: 10, hs: 22, bs: 6, vx: [15, 15, 15], rx: [0, 150], ry: [.15, .95], lvl: 'mid', isSuper: true, inv: [1, 10] } },
    { name: 'FATAL TORNADO', stocks: 1, desc: 'Tornado de garras que sube girando con 8 golpes. Invencible al inicio. 1 nivel.', move: { type: 'rising', st: 4, ac: 26, rc: 28, dmg: 320, hits: 8, hs: 28, bs: 10, vy: [-19, -19, -19], vx: 5, rx: [-40, 130], ry: [.05, 1.3], kd: true, lvl: 'mid', isSuper: true, inv: [1, 14] } },
    { name: 'CEREMONY OF SUGAR', stocks: 1, desc: 'Agarre ritual: atrapa al rival y lo golpea sin parar antes de estamparlo. No se puede bloquear. 1 nivel.', move: { type: 'cmdgrab', st: 3, ac: 5, rc: 32, dmg: 340, range: [150, 150, 150], lvl: 'grab', isSuper: true, inv: [1, 6] } },
  ],
  skull: [
    { name: 'SWEET SHOWDOWN', stocks: 1, desc: 'Duelo: recarga todo el revólver y dispara 6 balas invisibles seguidas (no gasta balas). 1 nivel.', move: SPECIALS.skull.su },
    { name: 'PHANTOM ARRAY', stocks: 1, desc: 'Invoca un fantasma detrás de él durante 10 s que repite todo lo que hace: se mueve con él y duplica cada disparo y granada. Recupera más rápido, levanta más en el aire y sus balas ganan a cualquier proyectil. 1 nivel.', move: { type: 'install', st: 8, rc: 22, dmg: 0, dur: 600, lvl: 'mid', isSuper: true, inv: [1, 12] } },
    { name: 'LAST BULLET', stocks: 1, desc: 'Un solo disparo certero que atraviesa la pantalla y derriba. 1 nivel.', move: { type: 'proj', st: 10, rc: 26, dmg: 220, hs: 30, bs: 12, speed: [300, 300, 300], proj: 'bullet', w: 110, h: 40, yOff: .44, lvl: 'mid', kd: true, isSuper: true, inv: [1, 12] } },
  ],
};

/* ---------- Comandos (GDD §17) ---------- */
const COMMANDS = {
  s1: { auto: 'SP', normal: '↓ ↘ → + P', ia: ['SP'], in: ['qcf', '+', 'P'] },
  s2: { auto: '→ + SP', normal: '→ ↓ ↘ + P', ia: ['6', '+', 'SP'], in: ['dp', '+', 'P'] },
  s3: { auto: '↓ + SP', normal: '↓ ↙ ← + P', ia: ['2', '+', 'SP'], in: ['qcb', '+', 'P'] },
  su: { auto: 'SÚPER', normal: '↓↘→↓↘→ + P', ia: ['SU'], in: ['qcf', 'qcf', '+', 'P'] },
  su2: { auto: '→ + SÚPER', normal: '↓↙←↓↙← + P', ia: ['6', '+', 'SU'], in: ['qcb', 'qcb', '+', 'P'] },
  su3: { auto: '↓ + SÚPER', normal: '↓↘→↓↘→ + K', ia: ['2', '+', 'SU'], in: ['qcf', 'qcf', '+', 'K'] },
  su4: { auto: '↑ + SÚPER', normal: '→ ← ↓ → + golpe', ia: ['8', '+', 'SU'], in: ['6', '4', '2', '6', '+', 'P'] },
  s0: { auto: '← + SP', normal: '→ ↓ ← + P', ia: ['4', '+', 'SP'], in: ['6', '2', '4', '+', 'P'] },
  s4: { auto: '↓ ↓ + P', normal: '↓ ↓ + P', ia: ['2', '2', '+', 'P'], in: ['2', '2', '+', 'P'] },
};
// Factores de daño del GDD (valores provisionales de prueba)
const ASSIST = { none: 1, special: .8, auto: .85 };

/* ---------- Escenarios (GDD §10 + extras) ---------- */
/* Geometría de escenarios anchos (cámara con zoom 65 %–115 %). Unidades del mundo: suelo en y = 662. */
const STAGE_GEO = {
  carnival: { w: 3584, wl: 122, wr: 3460, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: 1.15, zk: 1950, zoff: 1350 },
  training: { w: 3584, wl: 122, wr: 3460, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: 1.15, zk: 1950, zoff: 1350 },
  llamadojo: { w: 3100, wl: 110, wr: 2990, maxGap: 1500, bgL: 0, bgR: 3100, zmin: .72, zmax: 1.15, zk: 1950, zoff: 1350 },   // arte 2000x667 a escala 1.55 (luchadores a la medida del dojo); zoom mínimo .72 para no ver más allá del techo y el piso
  hall: { w: 3584, wl: 122, wr: 3460, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: 1.15, zk: 1950, zoff: 1350 },
  parque_mexicano: { w: 3584, wl: 122, wr: 3460, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: .9, zk: 1950, zoff: 1350 },   // zoom máximo 90 % (antes 100 %; 14 dic 2026, «que la cámara esté más alejada»): al acercarse los luchadores la plaza se queda a la distancia del arranque; los faroles quedan bajo las barras de vida
  cerezo: { w: 3584, wl: 122, wr: 3460, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: 1.0, zk: 1950, zoff: 1350 },
  factory: { w: 3584, wl: 122, wr: 3491, maxGap: 1700, bgL: -337, bgR: 3921, zmin: .65, zmax: 1.15, zk: 1950, zoff: 1350 },
};
const STAGES = [
  { id: 'carnival', name: 'MOONLIT CARNIVAL', desc: 'Feria nocturna con noria, carrusel y montaña rusa bajo las estrellas.', music: 'carnival' },
  { id: 'training', name: 'TRAINING STAGE', desc: 'Sala de pruebas con cuadrícula, al estilo clásico.', music: 'plaza' },
  { id: 'factory', name: 'CANDY FACTORY', desc: 'Cintas transportadoras, tuberías y máquinas de dulces.', music: 'factory' },
  { id: 'llamadojo', name: 'LLAMA DOJO', desc: 'El dojo de Llamato: tatami, katanas, papel picado y piñatas.', music: 'llamadojo' },
  { id: 'hall', name: 'CANDY HALL', desc: 'Salón de fiesta con pastel gigante, globos y guirnaldas de luces.', music: 'fight' },
  { id: 'parque_mexicano', name: 'BLACKOUT PLAZA', desc: 'Parque mexicano de noche: en MODO INSULIN se va la luz.', music: 'plaza' },
  { id: 'cerezo', name: 'CHERRY LOOKOUT', desc: 'Mirador de madera entre cerezos, faroles y pagodas bajo una luna enorme.', music: 'fight' },
];

/* ---------- Tutorial (GDD §11 y plan 08) ---------- */
const LESSONS = [
  { id: 'walk', title: 'MOVERSE', text: 'Camina hacia el rival y luego aléjate.', goal: 'Avanza y retrocede' },
  { id: 'jump', title: 'SALTAR', text: 'Salta tres veces (arriba, o arriba + adelante/atrás).', goal: 'Saltos' },
  { id: 'crouch', title: 'AGACHARSE', text: 'Mantén abajo un momento para agacharte.', goal: 'Mantén abajo' },
  { id: 'dash', title: 'AVANCE RÁPIDO', text: 'Toca dos veces adelante (→→) y dos veces atrás (←←).', goal: 'Avance y retroceso rápido' },
  { id: 'normals', title: 'PUÑOS Y PATADAS', text: 'Golpea al muñeco con un golpe ligero, uno medio y uno fuerte (puño o patada).', goal: 'Ligero, medio y fuerte' },
  { id: 'block', title: 'BLOQUEAR', text: 'El rival atacará. Mantén ATRÁS para bloquear 3 golpes.', goal: 'Bloqueos' },
  { id: 'blocklow', title: 'BLOQUEO BAJO', text: 'Ahora barre. Mantén ABAJO + ATRÁS para bloquear 2 barridas.', goal: 'Bloqueos bajos' },
  { id: 'grab', title: 'AGARRE', text: 'Acércate y pulsa PUÑO LIGERO + PATADA LIGERA (LP + LK) a la vez.', goal: 'Agarre' },
  { id: 'special', title: 'ESPECIAL', text: '↓ ↘ → + puño. Haz un especial.', goal: 'Especial' },
  { id: 'combo', title: 'COMBO', text: 'Ligero → medio → fuerte. Logra 3 golpes seguidos.', goal: 'Combo de 3' },
  { id: 'super', title: 'SÚPER', text: 'Tu barra de caramelo está llena: ↓↘→↓↘→ + puño.', goal: 'Súper' },
];

