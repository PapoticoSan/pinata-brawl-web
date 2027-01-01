/* =====================================================================
   SISTEMA OFICIAL DE ANIMACIÓN — manifiesto de hojas por personaje
   Lo escribe tools/anim_intake.py al aprobar cada hoja (también se puede editar a mano).

   Animaciones: idle (32 cuadros, bucle) · blink (párpados encima del idle) · crouchIn (8–12)
   · crouchIdle (16–24, bucle) · crouchOut (8–12) · jumpN / jumpF / jumpB (24–32, 12 fases).
   Si a un personaje le falta una animación, el juego sigue usando su pose actual para ese estado.

   Cada clip: { img, n, fw, fh, cols, ax, ay, figH, face, fps | dur | len, phases, track }
     img    archivo en assets/anim/ (sin .png)
     n      número de cuadros            fw, fh  tamaño de cada cuadro (igual en toda la hoja)
     cols   columnas de la hoja (orden: izquierda→derecha, luego arriba→abajo)
     ax, ay pivote raíz: centro entre los pies a nivel del suelo (el mismo en todos los cuadros)
     figH   altura de la figura de pie dentro de la hoja: la escala del juego sale de aquí, nunca por cuadro
     face   1 = mira a la derecha · -1 = mira a la izquierda
     fps    velocidad del clip (24–30) · dur [ticks a 60 Hz por cuadro] · len duración total en ticks
            (la duración se ajusta sin depender del número de cuadros)
     phases (saltos) primer cuadro de cada una de las 12 fases
     track  (blink) desplazamiento [dx, dy] de la cabeza en cada cuadro del idle
   Personajes con modelo propio por lado (Karameru: kanji y espada siempre del mismo lado): { L: clip, R: clip }.
   ===================================================================== */
const ANIMS = /*ANIMS-BEGIN*/{
  "kara": {},   // sin animaciones por cuadros: Karameru usa solo su modelo definitivo (assets/k_body*.png). Copia anterior en assets/anim/_bak/anims.kara.js.txt
  "pig": {
    "s0": {"img": "p_cg", "n": 15, "fw": 835, "fh": 670, "cols": 5, "ax": 490, "ay": 670, "figH": 620, "face": -1, "cg": [[0, 3], [5, 4], [10, 5], [16, 6], [24, 7], [32, 8], [40, 9], [48, 10], [56, 11], [60, 12], [70, 13], [78, 14]]},
    "su": {"img": "p_cg", "n": 15, "fw": 835, "fh": 670, "cols": 5, "ax": 490, "ay": 670, "figH": 620, "face": -1, "cg": [[0, 3], [5, 4], [10, 5], [16, 6], [24, 7], [32, 8], [40, 9], [48, 10], [56, 11], [60, 12], [70, 13], [78, 14]]}
  }
}/*ANIMS-END*/;

/* Ritmo propio de cada personaje (solo visual, ticks a 60 Hz). La simulación no cambia. */
const ANIM_FEEL = {
  llama: { idleFps: 24, crouchFps: 22, crouchIn: 7, crouchOut: 8, recover: 9, blinkEvery: 124 },    // shoto: respiración controlada
  gator: { idleFps: 20, crouchFps: 18, crouchIn: 9, crouchOut: 10, recover: 13, blinkEvery: 150 },  // reptil pesado: peso abajo
  kat:   { idleFps: 28, crouchFps: 26, crouchIn: 6, crouchOut: 7, recover: 7, blinkEvery: 0 },      // rushdown: ligera y rápida (máscara: sin parpadeo)
  kara:  { idleFps: 24, crouchFps: 22, crouchIn: 6, crouchOut: 7, recover: 8, blinkEvery: 130 },    // ninja: mínimo movimiento
  pig:   { idleFps: 20, crouchFps: 18, crouchIn: 9, crouchOut: 10, recover: 14, blinkEvery: 140 },  // grappler: lento e intimidante
  skull: { idleFps: 22, crouchFps: 20, crouchIn: 7, crouchOut: 8, recover: 10, blinkEvery: 0 },     // esqueleto: sin párpados
};

/* YOGETTA (modelo 3D): el mismo golpe en todos sus puños. La duración la marca cada golpe (arranque, activo y recuperación),
   así que el ligero sale rápido y el fuerte lento; además el fuerte usa toda la preparación del brazo.
   seq = celdas de la hoja · hit = [primer cuadro del arranque, primer cuadro activo, primer cuadro de recuperación] */
{
  const base = { fw: 640, fh: 640, ax: 347, ay: 591, figH: 516, face: -1 };
  const clip = (img, seq, extra) => Object.assign({ img, seq, n: seq.length, cols: img === 'yg0_poses' ? 4 : 5 }, base, extra);
  const all = [...Array(14).keys()], A = {};
  const hits = { L: [3, 5, 8], M: [2, 5, 8], H: [0, 5, 8] };
  const punch = (img, ids) => { for (const [str, list] of Object.entries(ids)) { const m = clip(img, all, { hit: hits[str] }); for (const id of list) A[id] = m; } };
  punch('yg0_punch', { L: ['sL'], M: ['sM', 't1', 't2'], H: ['sH', 't3', 's1', 'su', 'alpha'] });
  punch('yg0_cpunch', { L: ['cL'], M: ['cM'], H: ['cH'] });
  punch('yg0_jpunch', { L: ['jL'], M: ['jM'], H: ['jH'] });
  A.idle = clip('yg0_idle', [...Array(20).keys()], { len: 80 });
  A.crouchIn = clip('yg0_poses', [0, 1]); A.crouchIdle = clip('yg0_poses', [1]); A.crouchOut = clip('yg0_poses', [0]);
  A.block = clip('yg0_poses', [5]); A.crouchBlock = clip('yg0_poses', [6]);
  A.jumpN = A.jumpF = A.jumpB = clip('yg0_poses', [0, 1, 2, 2, 3, 3, 3, 4, 4, 1, 0, 0]);
  ANIMS.yogetta = A;
}

/* KARAMERU (modelo 3D nuevo): cuerpo y hojas kz_* renderizadas del modelo 3D con la foto pintada encima (proyecto E:/Karameru_GGST,
   menú de Unity "Pinata Brawl > Karameru PB: hojas para el juego web"). Solo cambia lo que se ve: golpes, tiempos y cajas siguen iguales.
   Cada clip tiene su hoja por lado (L y R): la hoja L trae el kanji 菓 ya volteado para que al espejarla se lea bien.
   Los estados sin hoja (caminar, correr, recibir golpes, agarres, clones…) usan la pose del juego sobre el cuerpo nuevo.
   KARA_3D = false vuelve al modelo anterior (assets/k_body*.png). Copia de este archivo antes del cambio: respaldos/anims_antes_karameru3d.js */
const KARA_3D = false;   // 1 ene 2027: pedido del autor, Karameru vuelve al modelo 2D de siempre (assets/k_body*.png); true = hojas kz_*
const KARA_ARTE = false;   // ilustración nueva sobre el modelo (bloque de más abajo); false = vuelve a estas hojas kz_*
if (KARA_3D && !KARA_ARTE) {
  const base = { fw: 600, fh: 480, ax: 248, ay: 442, figH: 281, face: 1 };
  const clip = (nm, n, extra) => { const o = sd => Object.assign({ img: 'kz_' + nm + sd, n, cols: Math.min(n, 5) }, base, extra); return { L: o('L'), R: o('R') }; };
  const A = {}, HIT = { hit: [0, 3, 5] };   // 9 cuadros: 3 de arranque, 2 activos, 4 de recuperación
  A.idle = clip('idle', 15, { len: 60 });
  A.crouchIn = clip('crouchIn', 3); A.crouchIdle = clip('crouchIdle', 6, { len: 60 }); A.crouchOut = clip('crouchOut', 3);
  A.block = clip('block', 1); A.crouchBlock = clip('crouchBlock', 1);
  A.jumpN = A.jumpF = A.jumpB = clip('jumpN', 12);
  for (const id of ['sL', 'sM', 'sH', 'cL', 'cM', 'cH', 'jL', 'jM', 'jH', 'sLK', 'sMK', 'sHK', 'cLK', 'cMK', 'cHK', 'jLK', 'jMK', 'jHK', 't1', 't2', 't3', 's3', 'su']) A[id] = clip(id, 9, HIT);
  A.s1 = A.sL; A.s2 = A.cH; A.alpha = A.t2; A.jdive = A.jHK; A.t5 = A.t3;   // sin hoja propia: comparten la del golpe más parecido
  A.s4 = clip('block', 1, { hit: [0, 1, 1] });   // kawarimi: guardia (un solo cuadro)
  ANIMS.kara = A;
  SRC.kz_bodyL = 'assets/kz_bodyL.png'; SRC.kz_bodyR = 'assets/kz_bodyR.png';
  Object.assign(CHARS.kara, { body: 'kz_bodyL', bodyL: 'kz_bodyL', bodyR: 'kz_bodyR' });
}

/* KARAMERU CON LA ILUSTRACIÓN NUEVA (13 dic 2026). La ilustración va pintada sobre el modelo 3D y cada cuadro sale de la cámara
   de pelea (E:\Karameru_GGST: scripts/s27_movimientos.py anima, s29_hojas.py saca las hojas, s30_webp.py las pasa a WebP).
   Hojas assets/anim/ka_<clip>L|R.webp y cuerpo suelto assets/ka_bodyL|R.png. La hoja L trae el kanji 菓 ya volteado: al espejarla se lee bien.
   Además de los golpes trae hojas propias para lo que antes era el cuerpo girado: recibir golpes (arriba, al cuerpo, agachado), salir
   despedido, rebotar en el piso, levantarse de un salto, K.O., mareo, pared, caminar, correr, dash, dash atrás y victoria; esas las
   elige animExtra (js/pulido.js). Solo cambia lo que se ve: golpes, tiempos y cajas siguen iguales.
   14 dic 2026: ESPADA de piñata (a la espalda; en la mano en el puño fuerte de pie, agachado y en el aire, IAIGIRI y KATANA RISING), acabado de
   hoja de modelo (un sol, sombras violetas) y PARPADEO. Hojas nuevas con scripts/s44_hojas_espada.py; las de antes están en respaldos/antes_espada.
   14 dic 2026 (2): ACABADO DIBUJADO (la ilustración tal cual, sin luz ni corrección de color), CARRERA con el sello de dos dedos (guía «Sello aéreo»)
   y PATADA FUERTE de la guía «Patada fuerte aérea» (sHK con un saltito y jHK); KUNAI DIVE (jdive) conserva la patada en picada de antes en su propia hoja.
   Las hojas de antes están en respaldos/antes_dibujo.
   KARA_ARTE = false vuelve a las hojas kz_* de antes. Copia de este archivo antes del cambio: respaldos/anims_antes_karameru_arte.js */
if (KARA_ARTE) {
  const T = {   // clip: [cuadros, ancho, alto, ancla x, ancla y] de cada celda (renders/web_dibujo/ka_anims.json; 277 px por metro)
    idle: [15, 365, 518, 180, 504], crouchIn: [3, 365, 518, 180, 504], crouchIdle: [6, 365, 412, 180, 398], crouchOut: [3, 365, 491, 180, 477],
    block: [1, 405, 481, 180, 466], crouchBlock: [1, 365, 412, 180, 398], jumpN: [12, 365, 533, 180, 506], sL: [10, 433, 519, 180, 505],
    sM: [10, 430, 518, 180, 504], sH: [10, 567, 602, 272, 587], cL: [10, 415, 414, 180, 400], cM: [10, 392, 414, 180, 400],
    cH: [10, 566, 703, 341, 688], jL: [10, 383, 528, 167, 503], jM: [10, 342, 528, 167, 503], jH: [12, 598, 673, 299, 648],
    sLK: [10, 473, 523, 180, 509], sMK: [10, 480, 529, 180, 515], sHK: [10, 434, 661, 180, 632], cLK: [10, 481, 437, 180, 407],
    cMK: [10, 419, 444, 183, 402], cHK: [10, 518, 432, 214, 402], jLK: [10, 418, 531, 167, 506], jMK: [10, 466, 532, 171, 507],
    jHK: [10, 419, 563, 196, 538], jdive: [10, 375, 533, 167, 508], t1: [10, 428, 518, 180, 504], t2: [10, 436, 520, 180, 504],
    t3: [10, 511, 520, 186, 504], s2: [10, 375, 744, 190, 713], s3: [10, 481, 522, 180, 504], su: [10, 597, 522, 211, 504],
    hitHi: [5, 410, 512, 225, 498], hitLo: [5, 371, 504, 186, 490], hitCr: [4, 368, 417, 183, 401], launch: [7, 559, 445, 298, 478],
    knock: [6, 547, 364, 292, 353], rise: [6, 566, 465, 286, 440], ko: [4, 534, 368, 286, 353], dizzy: [8, 365, 508, 180, 494],
    wall: [3, 304, 537, 159, 550], walk: [12, 436, 518, 216, 503], run: [8, 427, 499, 227, 488], dash: [4, 425, 485, 199, 480],
    bdash: [5, 365, 529, 180, 515], win: [8, 365, 584, 180, 570], idleB1: [15, 365, 518, 180, 504], idleB2: [15, 365, 518, 180, 504],
    crouchIdleB1: [6, 365, 412, 180, 398], crouchIdleB2: [6, 365, 412, 180, 398], walkB1: [12, 436, 518, 216, 503], walkB2: [12, 436, 518, 216, 503],
  };
  const clip = (nm, extra) => {
    const [n, fw, fh, ax, ay] = T[nm];
    const o = sd => { const img = 'ka_' + nm + sd; SRC[img] = 'assets/anim/' + img + '.webp'; return Object.assign({ img, n, cols: Math.min(n, 5), fw, fh, ax, ay, figH: 512, face: 1 }, extra); };
    return { L: o('L'), R: o('R') };
  };
  const A = {}, HIT = { hit: [0, 3, 5] };   // 10 cuadros: 3 de arranque, 2 activos (el primero es la pose extrema), 5 de recuperación
  A.idle = clip('idle', { len: 60 });
  A.crouchIn = clip('crouchIn'); A.crouchIdle = clip('crouchIdle', { len: 60 }); A.crouchOut = clip('crouchOut');
  A.block = clip('block'); A.crouchBlock = clip('crouchBlock');
  A.jumpN = A.jumpF = A.jumpB = clip('jumpN');
  for (const id of ['sL', 'sM', 'sH', 'cL', 'cM', 'cH', 'jL', 'jM', 'sLK', 'sMK', 'sHK', 'cLK', 'cMK', 'cHK', 'jLK', 'jMK', 'jHK', 'jdive', 't1', 't2', 't3', 's2', 's3', 'su']) A[id] = clip(id, HIT);
  A.jH = clip('jH', { hit: [0, 3, 9] });   // remolino de katana: 3 cuadros para sacar la espada, 6 posiciones de la vuelta (las de la estela de drawWhirl) y 3 para guardarla
  A.s1 = A.sL; A.alpha = A.t2; A.t5 = A.t3;   // sin hoja propia: comparten la del golpe más parecido
  A.s4 = clip('block', { hit: [0, 1, 1] });   // kawarimi: guardia (un solo cuadro)
  for (const id of ['hitHi', 'hitLo', 'hitCr', 'launch', 'knock', 'rise', 'ko', 'dizzy', 'wall', 'walk', 'run', 'dash', 'bdash', 'win']) A[id] = clip(id);   // reacciones y movimiento (js/pulido.js)
  for (const b of ['B1', 'B2']) { A['idle' + b] = clip('idle' + b, { len: 60 }); A['crouchIdle' + b] = clip('crouchIdle' + b, { len: 60 }); A['walk' + b] = clip('walk' + b); }   // parpadeo: párpados a medias (B1) y cerrados (B2), mismas celdas (blinkClip en js/pulido.js)
  ANIMS.kara = A;
  SRC.ka_bodyL = 'assets/ka_bodyL.png'; SRC.ka_bodyR = 'assets/ka_bodyR.png';
  Object.assign(CHARS.kara, { body: 'ka_bodyL', bodyL: 'ka_bodyL', bodyR: 'ka_bodyR', animTrail: true, swordSheet: true });   // animTrail: la estela y los brillos usan el cuadro que se ve
}

/* KARAMERU V2 (14 dic 2026). Pedido: «no me gusta el modelo y los movimientos que tiene, quiero rehacer a Karameru» y «conserva el menú y todo
   lo que esté antes del versus screen, analiza este blender y añade este modelo para que sea movible». Es el modelo Karameru_V2.blend del autor,
   con el aspecto de su video de pelea (papel, luz y tinta), sobre un esqueleto propio y movido con los mismos movimientos del juego.
   Hojas assets/anim/kv_<clip>L|R.webp y cuerpo por lado assets/kv_bodyL|R.png (E:\Karameru_GGST: scripts/s72_v2_esqueleto.py arma el esqueleto,
   s73_hojas_v2.py saca las hojas, s30_webp.py prefijo=kv las pasa a WebP y s75_juego_v2.py escribe este bloque). La hoja L trae el kanji 菓 ya
   volteado: al espejarla se lee bien. Solo cambia lo que se ve en la pelea: golpes, tiempos y cajas siguen iguales.
   El menú principal y la selección siguen con el Karameru de antes: su idle queda como idleSel y idleSelURL (js/render.js) lo usa a él;
   CHARS.kara.body sigue siendo ka_bodyL (lo que muestra el menú si el idle aún no está listo) y solo bodyL/bodyR (la pelea) pasan a V2.
   KARA_V2 = false vuelve a las hojas ka_* de arriba. Copia de este archivo antes del cambio: respaldos/antes_v2/anims.js */
const KARA_V2 = true;
if (KARA_ARTE && KARA_V2) {
  const T = {   // clip: [cuadros, ancho, alto, ancla x, ancla y] de cada celda (renders/web_v2/kv_anims.json; 277 px por metro)
    idle: [15, 360, 498, 168, 495], crouchIn: [3, 370, 507, 168, 495], crouchIdle: [6, 370, 402, 168, 390], crouchOut: [3, 373, 481, 168, 468],
    block: [1, 397, 465, 168, 461], crouchBlock: [1, 370, 402, 168, 390], jumpN: [12, 363, 502, 168, 496], sL: [10, 427, 499, 168, 496],
    sM: [10, 370, 498, 168, 495], sH: [10, 501, 515, 272, 511], cL: [10, 410, 403, 168, 391], cM: [10, 370, 402, 168, 390],
    cH: [10, 544, 617, 315, 604], jL: [10, 385, 483, 155, 494], jM: [10, 345, 483, 155, 494], jH: [12, 429, 552, 223, 563],
    sLK: [10, 448, 503, 168, 500], sMK: [10, 456, 509, 168, 506], sHK: [10, 432, 627, 170, 619], cLK: [10, 460, 411, 170, 398],
    cMK: [10, 395, 412, 177, 392], cHK: [10, 465, 406, 173, 393], jLK: [10, 404, 485, 155, 496], jMK: [10, 444, 489, 157, 497],
    jHK: [10, 424, 533, 193, 526], jdive: [10, 368, 495, 155, 497], t1: [10, 420, 498, 168, 495], t2: [10, 425, 500, 168, 495],
    t3: [10, 431, 500, 174, 495], s2: [10, 378, 638, 188, 629], s3: [10, 471, 508, 168, 495], su: [10, 596, 502, 200, 495],
    hitHi: [5, 399, 494, 210, 491], hitLo: [5, 377, 488, 188, 480], hitCr: [4, 368, 410, 179, 398], launch: [7, 533, 440, 279, 486],
    knock: [6, 523, 356, 277, 355], rise: [6, 548, 449, 277, 436], ko: [4, 515, 374, 277, 355], dizzy: [8, 377, 485, 168, 482],
    wall: [3, 287, 517, 141, 539], walk: [12, 427, 498, 203, 494], run: [8, 423, 496, 222, 481], dash: [4, 420, 465, 193, 472],
    bdash: [5, 358, 507, 168, 504], win: [8, 358, 562, 168, 559], idleB1: [15, 360, 498, 168, 495], idleB2: [15, 360, 498, 168, 495],
    crouchIdleB1: [6, 370, 402, 168, 390], crouchIdleB2: [6, 370, 402, 168, 390], walkB1: [12, 427, 498, 203, 494], walkB2: [12, 427, 498, 203, 494],
  };
  const clip = (nm, extra) => {
    const [n, fw, fh, ax, ay] = T[nm];
    const o = sd => { const img = 'kv_' + nm + sd; SRC[img] = 'assets/anim/' + img + '.webp'; return Object.assign({ img, n, cols: Math.min(n, 5), fw, fh, ax, ay, figH: 492, face: 1 }, extra); };
    return { L: o('L'), R: o('R') };
  };
  const ANTES = ANIMS.kara, A = {}, HIT = { hit: [0, 3, 5] };   // mismos clips y tiempos que las hojas ka_*
  A.idle = clip('idle', { len: 60 });
  A.crouchIn = clip('crouchIn'); A.crouchIdle = clip('crouchIdle', { len: 60 }); A.crouchOut = clip('crouchOut');
  A.block = clip('block'); A.crouchBlock = clip('crouchBlock');
  A.jumpN = A.jumpF = A.jumpB = clip('jumpN');
  for (const id of ['sL', 'sM', 'sH', 'cL', 'cM', 'cH', 'jL', 'jM', 'sLK', 'sMK', 'sHK', 'cLK', 'cMK', 'cHK', 'jLK', 'jMK', 'jHK', 'jdive', 't1', 't2', 't3', 's2', 's3', 'su']) A[id] = clip(id, HIT);
  A.jH = clip('jH', { hit: [0, 3, 9] });
  A.s1 = A.sL; A.alpha = A.t2; A.t5 = A.t3;
  A.s4 = clip('block', { hit: [0, 1, 1] });
  for (const id of ['hitHi', 'hitLo', 'hitCr', 'launch', 'knock', 'rise', 'ko', 'dizzy', 'wall', 'walk', 'run', 'dash', 'bdash', 'win']) A[id] = clip(id);
  for (const b of ['B1', 'B2']) { A['idle' + b] = clip('idle' + b, { len: 60 }); A['crouchIdle' + b] = clip('crouchIdle' + b, { len: 60 }); A['walk' + b] = clip('walk' + b); }
  A.idleSel = ANTES.idle;   // menú y selección: el idle del Karameru de antes (hojas ka_idle)
  ANIMS.kara = A;
  SRC.kv_bodyL = 'assets/kv_bodyL.png'; SRC.kv_bodyR = 'assets/kv_bodyR.png';
  Object.assign(CHARS.kara, { bodyL: 'kv_bodyL', bodyR: 'kv_bodyR' });   // la pelea usa el cuerpo de cada lado; body (ka_bodyL) queda para el menú
  const conIdleSel = () => {   // idleSelURL arma la imagen del menú y de la selección con el primer cuadro de A.idle: aquí ve el idle de antes
    if (typeof idleSelURL !== 'function' || idleSelURL.idleSel) return;
    const f0 = idleSelURL;
    idleSelURL = Object.assign(function (id, face) {
      const P = typeof SPR !== 'undefined' && SPR[id] && SPR[id].A; if (!P || !P.idleSel) return f0(id, face);
      const v2 = P.idle; P.idle = P.idleSel; try { return f0(id, face); } finally { P.idle = v2; }
    }, { idleSel: true });
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', conIdleSel); else conIdleSel();   // después de cargar js/render.js
}
/* KARA_V2-FIN */

/* RAGING DRAGON de Llamato: espalda, kanji de fondo y calavera con 9 cuadros de brillo */
SRC.d_back = 'assets/anim/d_back3.png'; SRC.d_kanji = 'assets/anim/d_kanji.png'; SRC.d_skull = 'assets/anim/d_skull.png';
for (const id in ANIMS) for (const nm in ANIMS[id]) {   // registra las hojas para que se carguen con el resto
  const c = ANIMS[id][nm];
  for (const s of (c.L || c.R) ? [c.L, c.R] : [c]) if (s && s.img && !SRC[s.img]) SRC[s.img] = 'assets/anim/' + s.img + '.png';
}
