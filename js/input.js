'use strict';
/* =====================================================================
   PIÑATA BRAWL · input.js
   Teclado (reasignable), mandos (PS5/PS4/Xbox/genéricos) y codificación
   de la entrada de cada paso en un número (para repeticiones y rollback).
   ===================================================================== */
const keys = {}, kjust = {};
/* ALT + ENTER: pantalla completa sí / no. Va antes que lo demás para que ese Enter no elija nada en el menú */
addEventListener('keydown', e => {
  if (!e.altKey || (e.code !== 'Enter' && e.code !== 'NumpadEnter')) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
}, true);
let remapCapture = null;           // función que recibe la siguiente tecla (pantalla de reasignar)
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  LAST_DEV = 'kb';   // barra de botones: teclado (F aceptar · ESC atrás)
  ac();
  if (remapCapture) { const f = remapCapture; remapCapture = null; f(e.code); return; }
  kjust[e.code] = true; keys[e.code] = true;
  anyInputPressed = true; mouseOff();
});
/* Ratón: al usar teclado o mando el puntero se oculta y deja de elegir con solo pasar por encima;
   al moverlo de nuevo vuelve a aparecer y a funcionar. */
let MOUSE_ON = true, mouseLast = null;
function mouseOff() { if (!MOUSE_ON) return; MOUSE_ON = false; document.documentElement.classList.add('nocur'); }
const mouseWake = e => {
  if (mouseLast && Math.abs(e.screenX - mouseLast[0]) + Math.abs(e.screenY - mouseLast[1]) < 3) return;
  mouseLast = [e.screenX, e.screenY];
  if (!MOUSE_ON) { MOUSE_ON = true; document.documentElement.classList.remove('nocur'); }
};
addEventListener('pointerover', mouseWake, true); addEventListener('pointermove', mouseWake, true);
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
/* Clic derecho = ATRÁS en cualquier pantalla (en combate abre la pausa). Va antes que los demás clics: no elige opciones ni avanza textos */
function mouseBack() { if (typeof scene === 'undefined' || ['title', 'logo', 'loading', 'lang'].includes(scene)) return; if (scene === 'fight' && FT && !FT.view) TOUCH.startJust = true; else TOUCH.backJust = true; }
addEventListener('pointerdown', e => { if (e.button === 2 && e.pointerType !== 'touch') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // el clic derecho no elige opciones
addEventListener('contextmenu', e => { if (e.target && e.target.closest && e.target.closest('input,textarea')) return; e.preventDefault(); try { ac(); } catch (_) {} mouseBack(); });   // clic derecho = atrás
addEventListener('pointerdown', e => { try { window.focus(); } catch (_) {} ac(); if (e.button > 0) return; anyInputPressed = true; pointerJust = true; });
let anyInputPressed = false, pointerJust = false;

/* ---------- Mandos ----------
   Distribución estilo PlayStation:  □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L1 SUGAR BLOCK · L2 especial · L3/R3 súper
   Menús: ✕ elegir · ○ volver · OPTIONS pausa · CREATE/SHARE reinicio en entrenamiento */
const ACTS = ['up', 'down', 'left', 'right', 'L', 'M', 'H', 'LK', 'MK', 'HK', 'SP', 'SU', 'SB', 'B'];
let pads = [{}, {}], padsPrev = [{}, {}];
const PADINFO = [{ ps: false, id: '' }, { ps: false, id: '' }];
let padHint = null, padBlocked = false, padEverSeen = false, padNote = null;
let LAST_DEV = 'xbox';   // barra de botones de los menús: 'xbox' por defecto · 'kb' al usar el teclado · 'ps' / 'xbox' al usar un mando
const PADCACHE = {};   // algunos navegadores solo entregan el mando por el evento
addEventListener('gamepadconnected', e => { PADCACHE[e.gamepad.index] = e.gamepad; padEverSeen = true; LAST_DEV = isPS(e.gamepad.id) ? 'ps' : 'xbox'; padNote = '🎮 MANDO CONECTADO: ' + (isPS(e.gamepad.id) ? 'PLAYSTATION' : e.gamepad.id.slice(0, 28)); });
addEventListener('gamepaddisconnected', e => { delete PADCACHE[e.gamepad.index]; delete PADSEEN[e.gamepad.index]; padNote = '🎮 MANDO DESCONECTADO'; });
const isPS = id => /054c|dualsense|dualshock|wireless controller|playstation|ps5|ps4/i.test(id || '');
function hatDir(v) {
  if (v === undefined || v > 1.05 || v < -1.05) return {};
  const d = Math.round((v + 1) * 3.5);
  return { up: d === 0 || d === 1 || d === 7, right: d >= 1 && d <= 3, down: d >= 3 && d <= 5, left: d >= 5 && d <= 7 };
}
/* STEAM (Steam Input) abierto: el mando físico queda oculto/inerte y Steam crea uno virtual, o aparecen los dos con los mismos botones.
   - Los mandos se ordenan por QUIEN HA DADO SEÑAL primero (un mando muerto nunca se queda con el lugar del J1).
   - Si dos mandos reportan exactamente lo mismo mientras se usan, el segundo es un espejo del primero y se ignora. */
const PADSEEN = {}; let padSeenN = 0;
const padLive = g => !!(g && g.buttons && (g.buttons.some(x => x && (x.pressed || x.value > .5)) || (g.axes || []).some((v, i) => i < 4 && Math.abs(v) > .6)));
const padSig = g => (g.buttons || []).map(x => x && (x.pressed || x.value > .5) ? 1 : 0).join('') + '|' + (g.axes || []).slice(0, 4).map(v => Math.round(v * 2)).join(',');
function orderPads(gp) {
  const list = gp.filter(g => g && g.connected !== false && g.buttons);
  for (const g of list) if (padLive(g) && PADSEEN[g.index] == null) PADSEEN[g.index] = ++padSeenN;
  list.sort((a, b) => (PADSEEN[a.index] != null ? PADSEEN[a.index] : 1e6 + a.index) - (PADSEEN[b.index] != null ? PADSEEN[b.index] : 1e6 + b.index));
  const out = [];
  for (const g of list) {
    if (padLive(g) && out.some(o => padLive(o) && padSig(o) === padSig(g))) continue;   // espejo de otro mando
    out.push(g);
  }
  return out;
}
function pollPads() {
  padsPrev = pads; pads = [{}, {}];
  let gp = [];
  try { gp = navigator.getGamepads ? Array.from(navigator.getGamepads() || []) : []; padBlocked = false; }
  catch (e) { padBlocked = true; }
  if (!gp.some(Boolean)) gp = Object.values(PADCACHE);   // dentro de un marco sin permiso de mandos: el teclado sigue funcionando
  // App de Android: el mando llega por un puente nativo (el WebView no expone la Gamepad API)
  if (window.AndroidPad) {
    try {
      const st = JSON.parse(window.AndroidPad.state());
      const list = (st || []).filter(p => p && p.c).map((p, i) => ({ id: p.id, mapping: 'standard', connected: true, index: i, buttons: p.b.map(v => ({ pressed: v > .5, value: v })), axes: p.a }));
      if (list.length) { if (!padEverSeen) padNote = '🎮 MANDO CONECTADO: ' + (isPS(list[0].id) ? 'PLAYSTATION' : list[0].id.slice(0, 28)); gp = list; padBlocked = false; }
    } catch (e) {}
  }
  let idx = 0; padHint = null; setTimeout(() => { for (const p of pads) for (const k in p) if (p[k] === true && !(padsPrev[0][k] || padsPrev[1][k])) return mouseOff(); }, 0);
  gp = orderPads(gp);
  for (const g of gp) {
    if (!g || g.connected === false || idx > 1 || !g.buttons) continue;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)); const ax = g.axes || [];
    padEverSeen = true;
    const ps = isPS(g.id); PADINFO[idx] = { ps, id: g.id }; padHint = padHint || (ps ? 'ps' : 'xbox');
    if (g.buttons.some(x => x && (x.pressed || x.value > .5)) || ax.some(v => Math.abs(v) > .6)) LAST_DEV = ps ? 'ps' : 'xbox';
    let cross, circle, square, tri, l1, r1, l2, r2, share, options, du, dd, dl, dr;
    if (g.mapping === 'standard' || !ps) {
      cross = b(0); circle = b(1); square = b(2); tri = b(3); l1 = b(4); r1 = b(5); l2 = b(6); r2 = b(7); share = b(8); options = b(9);
      du = b(12); dd = b(13); dl = b(14); dr = b(15);
    } else {   // DualSense con mapeo crudo (p. ej. Firefox): cruceta en el eje 9
      square = b(0); cross = b(1); circle = b(2); tri = b(3); l1 = b(4); r1 = b(5); l2 = b(6); r2 = b(7); share = b(8); options = b(9);
      const h = hatDir(ax[9]); du = !!h.up; dd = !!h.down; dl = !!h.left; dr = !!h.right;
    }
    const dz = .45;
    pads[idx] = {
      up: du || ax[1] < -dz, down: dd || ax[1] > dz, left: dl || ax[0] < -dz, right: dr || ax[0] > dz,
      L: square, M: tri, H: r1, LK: cross, MK: circle, HK: r2, SP: false, B: l2, SU: b(10) || b(11), SB: l1,   // L1/LB = SUGAR BLOCK · L2/LT especial · L3/R3 súper
      ok: cross, back: circle, start: options, select: share, tabL: l1, tabR: r1,
      any: cross || circle || square || tri || options || r1 || r2 || l1 || l2 || share,
    };
    if (pads[idx].any && !padsPrev[idx].any) anyInputPressed = true;
    idx++;
  }
}
const padDown = (i, k) => !!(pads[i][k] && !padsPrev[i][k]);

/* ---------- Vibración ---------- */
function rumble(padIdx, strong, weak, ms) {
  if (!SET.vibration) return;
  try {
    const gp = navigator.getGamepads ? navigator.getGamepads() : []; let n = 0;
    for (const g of gp) {
      if (!g || !g.connected) continue;
      if (n++ === padIdx) { const va = g.vibrationActuator; if (va && va.playEffect) va.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); return; }
    }
  } catch (e) {}
}

/* ---------- Entrada de combate de un jugador en este paso ----------
   Bits: 0-3 dirección (arriba, abajo, izq, der) · 4-12 botones mantenidos · 13-21 botones recién pulsados */
const BTN = ['L', 'M', 'H', 'LK', 'MK', 'HK', 'SP', 'SU', 'SB'];   // L/M/H = puños LP/MP/HP · SB = SUGAR BLOCK
const prevHeld = [0, 0];
/* ---------- Controles táctiles (móvil / tablet) ---------- */
const TOUCH = { held: {}, backJust: false, startJust: false, dev: false };
function setupTouch() {
  const root = $('#root');
  // los botones en pantalla son solo para la app de Android (en el navegador de PC o del teléfono no se muestran)
  const mark = () => { if (!TOUCH.dev) { TOUCH.dev = true; if (window.AndroidPad) root.classList.add('touchdev'); } };
  if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) mark();
  addEventListener('touchstart', mark, { passive: true });
  // palanca
  const zone = $('#tstick'), base = zone.querySelector('.base'), knob = zone.querySelector('.knob');
  let sid = null;
  const dirs = ['up', 'down', 'left', 'right'];
  const upd = e => {
    const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const len = Math.hypot(dx, dy), dz = R * .22;
    const k = len > R ? R / len : 1; knob.style.transform = `translate(${dx * k / r.width * 100 * 2}%,${dy * k / r.height * 100 * 2}%)`;
    dirs.forEach(d => TOUCH.held[d] = false);
    if (len > dz) {
      if (Math.abs(dx) > dz && Math.abs(dx) > Math.abs(dy) * .45) TOUCH.held[dx > 0 ? 'right' : 'left'] = true;
      if (Math.abs(dy) > dz && Math.abs(dy) > Math.abs(dx) * .45) TOUCH.held[dy > 0 ? 'down' : 'up'] = true;
    }
  };
  const end = () => { sid = null; knob.style.transform = ''; dirs.forEach(d => TOUCH.held[d] = false); };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); ac(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (_) {} upd(e); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === sid) upd(e); });
  zone.addEventListener('pointerup', e => { if (e.pointerId === sid) end(); });
  zone.addEventListener('pointercancel', end);
  // botones
  $$('#touch .tb').forEach(b => {
    const a = b.dataset.b;
    const keysOf = a === 'GR' ? ['L', 'LK'] : [a];   // AGARRE = LP + LK
    const down = e => { e.preventDefault(); e.stopPropagation(); ac(); try { b.setPointerCapture(e.pointerId); } catch (_) {} keysOf.forEach(k => TOUCH.held[k] = true); b.classList.add('on'); };
    const up = () => { keysOf.forEach(k => TOUCH.held[k] = false); b.classList.remove('on'); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  });
  $('#tpause').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TOUCH.startJust = true; });
  $('#tback').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ac(); TOUCH.backJust = true; });
}

/* Elección de lado (VERSUS LOCAL): DEVMAP[lado] = { keys: 'p1'|'p2' } o { pad: 0|1 } · null = reparto normal */
let DEVMAP = null;
const BSTATE = [null, null], BRAWL_TOL = 3;   // BRAWL_TOL: pasos (a 60 por segundo) de margen para B + L/M/H a la vez
function rawFightInput(pi, alsoOther) {
  const dv = DEVMAP && DEVMAP[pi];
  const sets = DEVMAP ? (dv && dv.keys ? [SET.keys[dv.keys]] : []) : [SET.keys[pi === 0 ? 'p1' : 'p2']];
  if (alsoOther && (!DEVMAP || (dv && dv.keys))) sets.push(SET.keys.p2);
  const pad = DEVMAP ? (dv && dv.pad != null ? dv.pad : -1) : pi;
  const held = a => {
    for (const s of sets) for (const k of (s[a] || [])) if (keys[k] || kjust[k]) return true;
    if (pad >= 0 && pads[pad][a]) return true;
    if (pi === 0 && TOUCH.held[a]) return true;
    if (!DEVMAP && alsoOther && pads[1][a]) return true;
    return false;
  };
  /* BRAWL (B), cuarto botón: L M H B.
     · B solo = ESPECIAL (el bit SP de siempre). Espera BRAWL_TOL pasos por si le sigue un L/M/H.
     · B + L/M/H (B primero o a la vez, con BRAWL_TOL pasos de margen) = PATADA ligera / media / fuerte (LK/MK/HK).
     Las teclas de patada directas siguen valiendo como atajos opcionales. Todo se resuelve aquí, antes de codificar el número del paso:
     la simulación, la red y las repeticiones siguen viendo los mismos 9 botones. */
  const bs = BSTATE[pi] || (BSTATE[pi] = { age: 0, chord: false }), bHeld = held('B'), ov = {};
  if (bHeld) {
    bs.age++;
    const l = held('L'), m = held('M'), h = held('H');
    if (l || m || h) bs.chord = true;
    if (bs.chord) { ov.L = ov.M = ov.H = false; ov.LK = held('LK') || l; ov.MK = held('MK') || m; ov.HK = held('HK') || h; }
    else if (bs.age > BRAWL_TOL) ov.SP = true;
  } else { bs.age = 0; bs.chord = false; }
  const hv = b => b in ov ? ov[b] : held(b);
  let bits = 0;
  if (held('up')) bits |= 1; if (held('down')) bits |= 2; if (held('left')) bits |= 4; if (held('right')) bits |= 8;
  BTN.forEach((b, i) => { if (hv(b)) bits |= 1 << (4 + i); });
  // recién pulsado = mantenido ahora y no en el paso anterior
  const heldMask = (bits >> 4) & 511, newMask = heldMask & ~prevHeld[pi];
  prevHeld[pi] = heldMask;
  return bits | (newMask << 13);
}
function decodeInput(v) {
  const o = { up: !!(v & 1), down: !!(v & 2), left: !!(v & 4), right: !!(v & 8) };
  BTN.forEach((b, i) => { o[b] = !!(v & (1 << (4 + i))); o['p' + b] = !!(v & (1 << (13 + i))); });
  return o;
}
function encodeIntent(o) {   // para la CPU: objeto -> número
  let v = 0;
  if (o.up) v |= 1; if (o.down) v |= 2; if (o.left) v |= 4; if (o.right) v |= 8;
  BTN.forEach((b, i) => { if (o['p' + b]) v |= (1 << (13 + i)) | (1 << (4 + i)); else if (o[b]) v |= 1 << (4 + i); });
  return v;
}

/* ---------- Entrada de menús (cualquier dispositivo del jugador) ---------- */
function menuInput(pi) {
  // pi: 0, 1 o -1 (cualquiera)
  const dv = DEVMAP && pi >= 0 ? DEVMAP[pi] : null;
  const who = dv ? (dv.keys === 'p2' ? 1 : dv.keys ? 0 : -2) : pi;   // juego de teclas que le toca (-2: ninguno, juega con mando)
  const kset = who === -2 ? [] : who === 1 ? [SET.keys.p2] : who === 0 ? [SET.keys.p1] : [SET.keys.p1, SET.keys.p2];
  const kj = a => kset.some(s => (s[a] || []).some(k => kjust[k]));
  const pj = k => (dv ? (dv.pad != null ? [dv.pad] : []) : pi === -1 ? [0, 1] : [pi]).some(i => padDown(i, k));
  const main = who === 0 || who === -1;   // Enter / ESC / clic derecho
  const extraOk = main ? (kjust.Enter || kjust.Space || kjust.NumpadEnter || kjust.KeyF) : who === 1 && (kjust.Enter || kjust.NumpadEnter);
  return {
    up: kj('up') || pj('up'), down: kj('down') || pj('down'), left: kj('left') || pj('left'), right: kj('right') || pj('right'),
    ok: kj('LK') || !!extraOk || pj('ok'),   // en menús: patada débil acepta
    back: kj('MK') || (main && (kjust.Backspace || kjust.Escape || TOUCH.backJust)) || pj('back'),
    start: (main && (kjust.Escape || TOUCH.startJust)) || pj('start'),
    tabL: (main && !!kjust.KeyQ) || pj('tabL'), tabR: (main && !!kjust.KeyE) || pj('tabR'),   // pestañas: Q / E · L1 / R1
  };
}
function endInputFrame() { for (const k in kjust) delete kjust[k]; anyInputPressed = false; pointerJust = false; TOUCH.backJust = TOUCH.startJust = false; }

/* Nombre legible de una tecla para la pantalla de reasignar */
function keyLabel(code) {
  if (!code) return '—';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ').replace('Arrow', '').replace('Comma', ',').replace('Period', '.')
    .replace('Slash', '/').replace('Semicolon', ';').replace('Quote', "'").replace('Space', 'Espacio').replace('Backspace', 'Retroceso');
}
