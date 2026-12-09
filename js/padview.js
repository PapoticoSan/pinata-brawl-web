/* =====================================================================
   PAUSA EN LA SELECCIÓN + VISTA DEL CONTROL
   - En la selección: START / P abre una pausa (CONTINUAR · VERIFICAR CONTROL · VOLVER AL MENÚ).
   - Opciones → PRUEBA DE MANDO abre la misma vista del control.
   - El dibujo del control es transparente (sin fondo), solo lleva los botones que usa el juego,
     y cambia de color según el mando conectado. Los botones se iluminan al pulsarlos.
   ===================================================================== */
const OV = { view: null, list: null, back: null, from: null };

/* ----- tipo de mando según su id ----- */
function padKindOf(id) {
  id = id || '';
  if (/0ce6|0df2|dualsense|edge/i.test(id)) return 'ps5';
  if (isPS(id)) return 'ps4';
  if (/045e|xbox|xinput|x-box/i.test(id)) return 'xbox';
  return 'generic';
}
const PAD_THEME = {
  ps5:     { name: 'DUALSENSE (PS5)', body: '#f1f3f8', edge: '#b9bfd0', btn: '#2a2d3d', glyph: '#eef1ff', stick: '#262a38', face: 'ps' },
  ps4:     { name: 'DUALSHOCK 4 (PS4)', body: '#2c2f3e', edge: '#6c7390', btn: '#161823', glyph: '#e8ecff', stick: '#14161f', face: 'ps' },
  xbox:    { name: 'XBOX', body: '#202124', edge: '#3fae3f', btn: '#0e0f10', glyph: '#f2f2f2', stick: '#101112', face: 'xbox' },
  generic: { name: 'MANDO GENÉRICO', body: '#565a66', edge: '#9aa0b0', btn: '#2a2c34', glyph: '#ffffff', stick: '#23252c', face: 'xbox' },
  none:    { name: 'SIN MANDO', body: 'rgba(255,255,255,.06)', edge: '#8e86a8', btn: 'rgba(255,255,255,.10)', glyph: '#cfc6e8', stick: 'rgba(255,255,255,.10)', face: 'ps' },
};
const FACE_COL = {
  ps: { LK: '#6fa8ff', MK: '#ff6b7a', L: '#ff8fd0', M: '#5fe39a' },
  xbox: { LK: '#4cd964', MK: '#ff4a4a', L: '#4a8dff', M: '#ffd21a' },
};
const FACE_TXT = { ps: { LK: '✕', MK: '○', L: '□', M: '△' }, xbox: { LK: 'A', MK: 'B', L: 'X', M: 'Y' } };

/* ----- datos: qué hace cada botón en este juego ----- */
function padLegend(face) {
  const t = FACE_TXT[face], ps = face === 'ps';
  return [
    ['L', t.L, 'PUÑO DÉBIL'], ['M', t.M, 'PUÑO MEDIO'], ['H', ps ? 'R1' : 'RB', 'PUÑO FUERTE'],
    ['LK', t.LK, 'PATADA DÉBIL · ACEPTAR'], ['MK', t.MK, 'PATADA MEDIA · VOLVER'], ['HK', ps ? 'R2' : 'RT', 'PATADA FUERTE'],
    ['SB', ps ? 'L1' : 'LB', 'SUGAR BLOCK'], ['SP', ps ? 'L2' : 'LT', 'ESPECIAL'], ['SU', ps ? 'L3 / R3' : 'LS / RS', 'SÚPER'],
    ['start', ps ? 'OPTIONS' : 'MENÚ', 'PAUSA'], ['dir', '✛', 'MOVER · SALTAR · AGACHARSE'],
  ];
}

function padSvg(kind) {
  const th = PAD_THEME[kind], face = th.face, ft = FACE_TXT[face], fc = FACE_COL[face], ps = face === 'ps';
  const circ = (k, x, y, r, txt, col) => `<g class="pb" data-k="${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="${th.btn}" stroke="${th.edge}" stroke-width="2"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="${r > 20 ? 19 : 17}" font-weight="800" fill="${col || th.glyph}">${txt}</text></g>`;
  const pill = (k, x, y, w, h, txt) => `<g class="pb" data-k="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, 12)}" fill="${th.btn}" stroke="${th.edge}" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${th.glyph}">${txt}</text></g>`;
  const arm = (k, x, y, w, h) => `<rect class="pb" data-k="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${th.btn}" stroke="${th.edge}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 700 330" xmlns="http://www.w3.org/2000/svg">
  <path d="M150 112 C150 84 190 76 232 76 H468 C510 76 550 84 550 112 C575 192 602 286 586 326 C576 352 536 352 516 322 L470 240 C462 228 450 220 436 220 H264 C250 220 238 228 230 240 L184 322 C164 352 124 352 114 326 C98 286 125 192 150 112 Z" fill="${th.body}" stroke="${th.edge}" stroke-width="4" stroke-linejoin="round"/>
  ${pill('SP', 178, 18, 78, 30, ps ? 'L2' : 'LT')}${pill('SB', 170, 52, 92, 22, ps ? 'L1' : 'LB')}
  ${pill('HK', 444, 18, 78, 30, ps ? 'R2' : 'RT')}${pill('H', 438, 52, 92, 22, ps ? 'R1' : 'RB')}
  ${arm('up', 204, 108, 22, 26)}${arm('down', 204, 158, 22, 26)}${arm('left', 178, 134, 26, 24)}${arm('right', 226, 134, 26, 24)}
  <rect x="204" y="134" width="22" height="24" fill="${th.btn}"/>
  ${circ('M', 484, 108, 19, ft.M, fc.M)}${circ('MK', 522, 146, 19, ft.MK, fc.MK)}${circ('LK', 484, 184, 19, ft.LK, fc.LK)}${circ('L', 446, 146, 19, ft.L, fc.L)}
  <g class="pb" data-k="SUl"><circle cx="276" cy="196" r="30" fill="${th.stick}" stroke="${th.edge}" stroke-width="3"/><circle cx="276" cy="196" r="17" fill="none" stroke="${th.edge}" stroke-width="2" opacity=".7"/></g>
  <g class="pb" data-k="SUr"><circle cx="424" cy="196" r="30" fill="${th.stick}" stroke="${th.edge}" stroke-width="3"/><circle cx="424" cy="196" r="17" fill="none" stroke="${th.edge}" stroke-width="2" opacity=".7"/></g>
  <g class="pb" data-k="start"><rect x="334" y="108" width="32" height="14" rx="7" fill="${th.btn}" stroke="${th.edge}" stroke-width="2"/></g>
  </svg>`;
}

/* ----- vista del control ----- */
function padActiveIdx() { for (const i of [0, 1]) if (pads[i] && Object.keys(pads[i]).length) return i; return -1; }
function padViewBuild() {
  const el = $('#ovPad'), i = padActiveIdx(), info = i >= 0 ? PADINFO[i] : null;
  const kind = info ? padKindOf(info.id) : 'none', th = PAD_THEME[kind];
  OV.kind = kind; OV.idx = i;
  const leg = padLegend(th.face).map(([k, b, t]) => `<div class="lg" data-k="${k}"><b>${b}</b><span>${t}</span></div>`).join('');
  const msg = info ? `${th.name} · ${(info.id || '').slice(0, 48)}` : 'NO SE DETECTA MANDO · PULSA UN BOTÓN DEL MANDO (el navegador lo muestra al pulsar)';
  el.innerHTML = `<h2>CONTROL</h2><div class="pvwrap">${padSvg(kind)}</div><div class="pvname">${msg}</div><div class="pvleg">${leg}</div><div class="hint"><b>○ / ESC / K</b> volver</div>`;
}
function padViewUpdate() {
  const el = $('#ovPad'); if (!el || !el.classList.contains('on')) return;
  const i = padActiveIdx(), kind = i >= 0 ? padKindOf(PADINFO[i].id) : 'none';
  if (kind !== OV.kind || i !== OV.idx) padViewBuild();   // se conectó o cambió el mando: otro color
  const p = i >= 0 ? pads[i] : {}, K = SET && SET.keys && SET.keys.p1 || {};
  const kp = a => (K[a] || []).some(c => keys[c]);
  const on = {};
  for (const k of ['L', 'M', 'H', 'LK', 'MK', 'HK', 'SB', 'SP', 'SU', 'start', 'up', 'down', 'left', 'right']) on[k] = !!p[k] || (i < 0 && kp(k));
  on.SUl = on.SUr = on.SU; on.dir = on.up || on.down || on.left || on.right;
  el.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('hit', !!on[n.dataset.k]));
}

/* ----- apertura / cierre ----- */
function ovShow(id) { $$('.ovx').forEach(e => e.classList.toggle('on', e.id === id)); }
function ovClose() { OV.view = null; OV.list = null; $$('.ovx').forEach(e => e.classList.remove('on')); lockT = 6; }
function ovOpenPad(back) {
  OV.view = 'pad'; OV.back = back; padViewBuild(); ovShow('ovPad');
}
function ovOpenMenu() {
  OV.view = 'menu'; ovShow('ovMenu');
  OV.list = mkList($('#ovMenu .items'), $('#ovMenu .desc'), [
    { label: 'CONTINUAR', desc: 'Volver a la selección.', act: ovClose },
    { label: 'VERIFICAR CONTROL', desc: 'Mira qué mando detecta el juego y qué hace cada botón.', act: () => ovOpenPad(ovOpenMenu) },
    { label: 'VOLVER AL MENÚ', desc: 'Salir de la selección de piñata.', act: () => { ovClose(); backFromSelect(); } },
  ], ovClose);
  SFX.confirm && SFX.confirm();
}
/* se llama en cada paso del juego; devuelve true si hay una ventana abierta y ella consume la entrada */
function ovStep() {
  if (OV.view === 'pad') {
    const I = menuInput(-1); padViewUpdate();
    if (I.back || I.start || I.ok || pointerJust) { SFX.back(); const b = OV.back; OV.view = null; $('#ovPad').classList.remove('on'); if (b) b(); else ovClose(); lockT = 6; }
    return true;
  }
  if (OV.view === 'set') { ovSetStep(); return true; }
  if (OV.view === 'menu') { listUpdate(OV.list, menuInput(-1)); return true; }
  if (scene === 'panel' && PANEL && $('#panel').classList.contains('home') && !lockT && (padDown(0, 'start') || padDown(1, 'start') || kjust.KeyP || kjust.Tab)) { openSettings(0); return true; }
  if (scene === 'select' && !lockT && !S.stagePick) {
    if (padDown(0, 'start') || padDown(1, 'start') || kjust.KeyP || kjust.Tab) { ovOpenMenu(); return true; }
  }
  return false;
}
function ovInit() {
  const root = $('#root'); if (!root || $('#ovMenu')) return;
  root.insertAdjacentHTML('beforeend', '<div id="ovMenu" class="ovl ovx"><h2>PAUSA</h2><div class="items"></div><div class="desc"></div><div class="hint"><b>↑↓</b> elegir · <b>ENTER / ✕</b> aceptar · <b>○ / K</b> continuar</div></div><div id="ovPad" class="ovl ovx"></div><div id="ovSet" class="ovl ovx"><canvas class="sbg" width="1280" height="720"></canvas><div class="shade"></div><div class="pbig"><img alt=""></div><div class="pname"></div><div class="stabs"></div><div class="items"></div><div class="cstrip"></div><div class="sum"></div><div class="rk"></div><div class="desc"></div><div class="hint"><b>L1 / R1 · Q / E</b> pestaña · <b>◀ ▶</b> cambiar · <b>○ / ESC</b> volver</div></div>');
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ovInit); else ovInit();
