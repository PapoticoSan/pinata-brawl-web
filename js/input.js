'use strict';
/* =====================================================================
   PIÑATA BRAWL · input.js
   Teclado (reasignable), mandos (PS5/PS4/Xbox/genéricos) y codificación
   de la entrada de cada paso en un número (para repeticiones y rollback).
   ===================================================================== */
const keys = {}, kjust = {};
let remapCapture = null;           // función que recibe la siguiente tecla (pantalla de reasignar)
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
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
addEventListener('pointerdown', () => { try { window.focus(); } catch (e) {} ac(); anyInputPressed = true; pointerJust = true; });
let anyInputPressed = false, pointerJust = false;

/* ---------- Mandos ----------
   Distribución estilo PlayStation:  □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L1 SUGAR BLOCK · L2 especial · L3/R3 súper
   Menús: ✕ elegir · ○ volver · OPTIONS pausa · CREATE/SHARE reinicio en entrenamiento */
const ACTS = ['up', 'down', 'left', 'right', 'L', 'M', 'H', 'LK', 'MK', 'HK', 'SP', 'SU', 'SB'];
let pads = [{}, {}], padsPrev = [{}, {}];
const PADINFO = [{ ps: false, id: '' }, { ps: false, id: '' }];
let padHint = null, padBlocked = false, padEverSeen = false, padNote = null;
const PADCACHE = {};   // algunos navegadores solo entregan el mando por el evento
addEventListener('gamepadconnected', e => { PADCACHE[e.gamepad.index] = e.gamepad; padEverSeen = true; padNote = '🎮 MANDO CONECTADO: ' + (isPS(e.gamepad.id) ? 'PLAYSTATION' : e.gamepad.id.slice(0, 28)); });
addEventListener('gamepaddisconnected', e => { delete PADCACHE[e.gamepad.index]; padNote = '🎮 MANDO DESCONECTADO'; });
const isPS = id => /054c|dualsense|dualshock|wireless controller|playstation|ps5|ps4/i.test(id || '');
function hatDir(v) {
  if (v === undefined || v > 1.05 || v < -1.05) return {};
  const d = Math.round((v + 1) * 3.5);
  return { up: d === 0 || d === 1 || d === 7, right: d >= 1 && d <= 3, down: d >= 3 && d <= 5, left: d >= 5 && d <= 7 };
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
  for (const g of gp) {
    if (!g || g.connected === false || idx > 1 || !g.buttons) continue;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)); const ax = g.axes || [];
    padEverSeen = true;
    const ps = isPS(g.id); PADINFO[idx] = { ps, id: g.id }; padHint = padHint || (ps ? 'ps' : 'xbox');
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
      L: square, M: tri, H: r1, LK: cross, MK: circle, HK: r2, SP: l2, SU: b(10) || b(11), SB: l1,   // L1/LB = SUGAR BLOCK · L2/LT especial · L3/R3 súper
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

function rawFightInput(pi, alsoOther) {
  const sets = [SET.keys[pi === 0 ? 'p1' : 'p2']];
  if (alsoOther) sets.push(SET.keys.p2);
  const held = a => {
    for (const s of sets) for (const k of (s[a] || [])) if (keys[k] || kjust[k]) return true;
    if (pads[pi][a]) return true;
    if (pi === 0 && TOUCH.held[a]) return true;
    if (alsoOther && pads[1][a]) return true;
    return false;
  };
  let bits = 0;
  if (held('up')) bits |= 1; if (held('down')) bits |= 2; if (held('left')) bits |= 4; if (held('right')) bits |= 8;
  BTN.forEach((b, i) => { if (held(b)) bits |= 1 << (4 + i); });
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
  const kset = pi === 1 ? [SET.keys.p2] : pi === 0 ? [SET.keys.p1] : [SET.keys.p1, SET.keys.p2];
  const kj = a => kset.some(s => (s[a] || []).some(k => kjust[k]));
  const pj = k => (pi === -1 ? [0, 1] : [pi]).some(i => padDown(i, k));
  const extraOk = pi !== 1 ? (kjust.Enter || kjust.Space || kjust.NumpadEnter) : (kjust.Enter || kjust.NumpadEnter);
  return {
    up: kj('up') || pj('up'), down: kj('down') || pj('down'), left: kj('left') || pj('left'), right: kj('right') || pj('right'),
    ok: kj('LK') || !!extraOk || pj('ok'),   // en menús: patada débil acepta
    back: kj('MK') || (pi !== 1 && (kjust.Backspace || kjust.Escape || TOUCH.backJust)) || pj('back'),
    start: (pi !== 1 && (kjust.Escape || TOUCH.startJust)) || pj('start'),
    tabL: (pi !== 1 && !!kjust.KeyQ) || pj('tabL'), tabR: (pi !== 1 && !!kjust.KeyE) || pj('tabR'),   // pestañas: Q / E · L1 / R1
  };
}
function endInputFrame() { for (const k in kjust) delete kjust[k]; anyInputPressed = false; pointerJust = false; TOUCH.backJust = TOUCH.startJust = false; }

/* Nombre legible de una tecla para la pantalla de reasignar */
function keyLabel(code) {
  if (!code) return '—';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ').replace('Arrow', '').replace('Comma', ',').replace('Period', '.')
    .replace('Slash', '/').replace('Semicolon', ';').replace('Quote', "'").replace('Space', 'Espacio').replace('Backspace', 'Retroceso');
}
