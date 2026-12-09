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
  "kara": {
    "idle": { "L": {"img": "k_stanceL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_stanceR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "block": { "L": {"img": "k_blockL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_blockR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "crouchBlock": { "L": {"img": "k_cblockL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_cblockR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "jumpPose": { "L": {"img": "k_njumpL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_njumpR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "crouchIdle": { "L": {"img": "k_crouchL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_crouchR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "s1": { "L": {"img": "k_idleL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1, "hit": [0, 1, 1]}, "R": {"img": "k_idleR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1, "hit": [0, 1, 1]} },
    "sMK": { "L": {"img": "k_kickL", "n": 1, "fw": 320, "fh": 330, "cols": 1, "ax": 223, "ay": 320, "figH": 306, "face": -1, "hit": [0, 1, 1]}, "R": {"img": "k_kickR", "n": 1, "fw": 320, "fh": 330, "cols": 1, "ax": 97, "ay": 320, "figH": 306, "face": 1, "hit": [0, 1, 1]} },
    "sHK": { "L": {"img": "k_kickL", "n": 1, "fw": 320, "fh": 330, "cols": 1, "ax": 223, "ay": 320, "figH": 306, "face": -1, "hit": [0, 1, 1]}, "R": {"img": "k_kickR", "n": 1, "fw": 320, "fh": 330, "cols": 1, "ax": 97, "ay": 320, "figH": 306, "face": 1, "hit": [0, 1, 1]} },
    "midPose": { "L": {"img": "k_midL", "n": 1, "fw": 276, "fh": 330, "cols": 1, "ax": 144, "ay": 308, "figH": 306, "face": -1}, "R": {"img": "k_midR", "n": 1, "fw": 276, "fh": 330, "cols": 1, "ax": 132, "ay": 308, "figH": 306, "face": 1} },
    "lookUp": { "L": {"img": "k_lookupL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_lookupR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "lookDown": { "L": {"img": "k_lookdnL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_lookdnR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "draw1": { "L": {"img": "k_draw1L", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_draw1R", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "draw2": { "L": {"img": "k_draw2L", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1}, "R": {"img": "k_draw2R", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1} },
    "blink": { "L": {"img": "k_sblinkL", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": -1, "len": 10}, "R": {"img": "k_sblinkR", "n": 1, "fw": 276, "fh": 306, "cols": 1, "ax": 138, "ay": 306, "figH": 306, "face": 1, "len": 10} },
    "sH": { "L": {"img": "k_sHpL", "n": 1, "fw": 535, "fh": 574, "cols": 1, "ax": 274, "ay": 569, "figH": 560, "face": -1, "hit": [0, 1, 1]}, "R": {"img": "k_sHpR", "n": 1, "fw": 535, "fh": 574, "cols": 1, "ax": 261, "ay": 569, "figH": 560, "face": 1, "hit": [0, 1, 1]} }
  },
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

/* RAGING DRAGON de Llamato: espalda, kanji de fondo y calavera con 9 cuadros de brillo */
SRC.d_back = 'assets/anim/d_back3.png'; SRC.d_kanji = 'assets/anim/d_kanji.png'; SRC.d_skull = 'assets/anim/d_skull.png';
for (const id in ANIMS) for (const nm in ANIMS[id]) {   // registra las hojas para que se carguen con el resto
  const c = ANIMS[id][nm];
  for (const s of (c.L || c.R) ? [c.L, c.R] : [c]) if (s && s.img && !SRC[s.img]) SRC[s.img] = 'assets/anim/' + s.img + '.png';
}
