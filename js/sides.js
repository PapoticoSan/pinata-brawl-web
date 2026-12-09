'use strict';
/* =====================================================================
   PIÑATA BRAWL · sides.js
   VERSUS → LOCAL: cada mando o teclado elige su lado (J1 rojo · J2 azul).
   Solo cambia qué dispositivo maneja cada lado: no toca la simulación.
   ===================================================================== */
const SIDES = { list: [], two: false, sig: '' };

function sidesDevices(two) {   // máximo 2 dispositivos: primero los mandos, después el teclado
  const n = pads.filter(p => p && 'ok' in p).length, d = [];
  for (let i = 0; i < n && d.length < 2; i++) d.push({ id: 'pad' + i, pad: i });
  if (d.length < 2) d.push({ id: 'kb', keys: 'p1' });
  if (d.length < 2 && two) d.push({ id: 'kb2', keys: 'p2' });
  return d;
}
function sidesFill() {
  SIDES.list = sidesDevices(SIDES.two); SIDES.sig = SIDES.list.map(d => d.id).join();
  SIDES.list.forEach((d, i) => { d.pos = SIDES.two ? (i ? 1 : -1) : 0; });
  if (!SIDES.two) (SIDES.list.find(d => (LAST_DEV === 'kb') === !!d.keys) || SIDES.list[0]).pos = -1;
  sidesRender();
}
function enterSides(mode) {
  G.mode = mode; G.vsHuman = mode === 'versus'; DEVMAP = null; SIDES.two = mode === 'versus';
  if (curTrack !== 'menu') setTrack('menu').catch(() => {});
  sidesBg(); show('sides'); sidesFill();
}

const KB_SVG = keys => `<svg viewBox="0 0 270 170" class="kbsvg">
  <path class="shell" d="M22 30 H98 L112 18 H158 L172 30 H248 Q262 30 262 46 L256 142 Q254 156 240 156 H30 Q16 156 14 142 L8 46 Q8 30 22 30 Z"/>
  <path class="line" d="M25 38 H101 L115 26 H155 L169 38 H245 Q254 38 253 48 L248 139 Q247 148 238 148 H32 Q23 148 22 139 L17 48 Q16 38 25 38 Z"/>
  ${[0, 1, 2].map(r => Array.from({ length: 9 - r }, (_, c) => `<rect class="key" x="${31 + r * 11 + c * 23.5}" y="${50 + r * 24}" width="17" height="17" rx="3"/>`).join('')).join('')}
  <rect class="key" x="70" y="124" width="130" height="15" rx="3"/>
  <rect class="tag" x="96" y="66" width="78" height="46" rx="8"/><text x="135" y="101">${keys}</text></svg>`;

function sidesIcon(d, i) {
  const art = d.pad != null ? `<span class="padart p${i + 1}"></span>` : KB_SVG(SIDES.list.some(x => x.id === 'kb2') ? (d.keys === 'p1' ? 'WASD' : '← →') : 'KB');
  const arrow = dir => `<span class="arw ${dir < 0 ? 'l' : 'r'} p${i + 1}${(dir < 0 ? d.pos > -1 : d.pos < 1) ? '' : ' off'}" data-i="${i}" data-d="${dir}"></span>`;
  return `<div class="dev c${i + 1}" style="--x:${d.pos};--y:${i}">${arrow(-1)}<div class="art">${art}</div>${arrow(1)}</div>`;
}
function sidesRender() {
  const box = $('#sides .devs'); box.innerHTML = SIDES.list.map(sidesIcon).join('');
  box.querySelectorAll('.arw').forEach(a => a.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ac(); sidesMove(+a.dataset.i, +a.dataset.d); }));
  const has = p => SIDES.list.some(d => d.pos === p);
  for (const [sel, p] of [['.zone.p1', -1], ['.zone.p2', 1]]) { const z = $('#sides ' + sel); z.classList.toggle('on', has(p)); z.querySelector('em').textContent = !has(p) && !SIDES.two && SIDES.list.some(d => d.pos) ? 'CPU' : ''; }
  $('#sides .vs').classList.toggle('ready', sidesReady());
}
const sidesReady = () => { const a = SIDES.list.filter(d => d.pos === -1).length, b = SIDES.list.filter(d => d.pos === 1).length; return SIDES.two ? a === 1 && b === 1 : a + b === 1; };
function sidesMove(i, dir) {
  const d = SIDES.list[i], to = clamp(d.pos + dir, -1, 1); if (to === d.pos) return;
  if (to && SIDES.list.some(x => x !== d && x.pos === to)) { SFX.deny(); return; }   // lado ocupado
  if (to && !SIDES.two) SIDES.list.forEach(x => { if (x !== d) x.pos = 0; });   // contra la CPU solo juega uno
  d.pos = to; SFX.move(); sidesRender();
}
function sidesOk() {
  if (!sidesReady()) { SFX.deny(); return; }
  const pick = p => { const d = SIDES.list.find(x => x.pos === p); return d ? { keys: d.keys, pad: d.pad } : null; };
  DEVMAP = [pick(-1), pick(1)]; SFX.confirm(); enterSelect();
}
function sidesStep() {
  if (sidesDevices(SIDES.two).map(d => d.id).join() !== SIDES.sig) return sidesFill();   // se conectó o quitó un mando
  if (lockT) return;
  let ok = !!(kjust.Enter || kjust.NumpadEnter || kjust.Space), back = !!(kjust.Escape || kjust.Backspace || TOUCH.backJust);
  SIDES.list.forEach((d, i) => {
    const kj = a => d.keys && (SET.keys[d.keys][a] || []).some(k => kjust[k]);
    const pj = a => d.pad != null && padDown(d.pad, a);
    if (kj('left') || pj('left')) sidesMove(i, -1); else if (kj('right') || pj('right')) sidesMove(i, 1);
    if (kj('LK') || pj('ok')) ok = true;
    if (kj('MK') || pj('back')) back = true;
  });
  if (back) { SFX.back(); return versusMenu(SIDES.two ? 0 : 1); }
  if (ok) sidesOk();
}

/* Fondo: metal oscuro, esquirlas, salpicaduras y rayones (rojo a la izquierda, azul a la derecha). Se genera una sola vez */
function sidesBg() {
  const cv = $('#sides canvas'); if (cv._done) return; cv._done = true;
  const W = cv.width = 1280, H = cv.height = 720, c = cv.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const col = (x, a) => x < W / 2 ? `rgba(255,30,55,${a})` : `rgba(30,120,255,${a})`;
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#46040f'); g.addColorStop(.42, '#150209'); g.addColorStop(.58, '#040617'); g.addColorStop(1, '#04164a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 34) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, y, W, 6); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, y + 6, W, 2); }   // persiana metálica
  for (let i = 0; i < 70; i++) {   // esquirlas anguladas que salen del centro
    const x = rnd() * W, y = rnd() * H, a = Math.atan2(y - H / 2, x - W / 2) + (rnd() - .5) * .5, len = 60 + rnd() * 240, w = 6 + rnd() * 30;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.lineTo(x - Math.sin(a) * w, y + Math.cos(a) * w); c.closePath();
    c.fillStyle = col(x, .06 + rnd() * .18); c.fill(); if (rnd() < .35) { c.strokeStyle = col(x, .8); c.lineWidth = 1.5; c.stroke(); }
  }
  for (let k = 0; k < 16; k++) {   // salpicaduras de pintura
    const x = rnd() * W, y = rnd() * H, R = 8 + rnd() * 30;
    for (let i = 0; i < 55; i++) { const a = rnd() * 7, d = Math.pow(rnd(), 2) * R * 4; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(.8, (R - d / 4) * rnd() * .35), 0, 7); c.fillStyle = col(x, .28); c.fill(); }
  }
  c.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H, l = 10 + rnd() * 70; c.strokeStyle = `rgba(255,255,255,${.03 + rnd() * .14})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * (.35 + rnd() * .15)); c.stroke(); }
  c.globalCompositeOperation = 'lighter';   // rayos que unen los dos lados
  for (let k = 0; k < 7; k++) {
    let y = 130 + rnd() * 460; const pts = [[0, y]];
    for (let x = 60; x <= W; x += 60) { y += (rnd() - .5) * 60; y += (H / 2 - y) * (1 - Math.abs(x - W / 2) / (W / 2)) * .35; pts.push([x, y]); }
    for (let i = 1; i < pts.length; i++) { const mid = 1 - Math.abs(pts[i][0] - W / 2) / (W / 2); c.strokeStyle = col(pts[i][0] - 30, .1 + mid * .5); c.shadowColor = col(pts[i][0] - 30, 1); c.shadowBlur = 14; c.lineWidth = .6 + mid * 2; c.beginPath(); c.moveTo(...pts[i - 1]); c.lineTo(...pts[i]); c.stroke(); }
  }
  c.shadowBlur = 0; const v = c.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 760); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)'); c.globalCompositeOperation = 'source-over'; c.fillStyle = v; c.fillRect(0, 0, W, H);
}
