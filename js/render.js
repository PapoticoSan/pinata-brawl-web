'use strict';
/* =====================================================================
   PIÑATA BRAWL · render.js — Presentación (GDD §21): escenarios con parallax,
   luchadores, sistema de caramelos, HUD, avisos y paneles de entrenamiento.
   ===================================================================== */
const cv = $('#cv'); let ctx = cv.getContext('2d');
const PCOL = ['#ff3fc0', '#ffd21a', '#29b6f6', '#8be22a', '#ff7a1a', '#ffffff', '#b46bff'];

/* ---------- Dulces de tu hoja de sprites ---------- */
const CANDY_META = [[0,0,46,28],[48,0,46,31],[96,0,46,30],[144,0,46,30],[192,0,46,30],[240,0,46,40],[288,0,46,29],[336,0,46,43],[384,0,46,43],[432,0,46,43],[480,0,30,46],[512,0,29,46],[543,0,29,46],[574,0,32,46],[608,0,31,46],[641,0,31,46],[674,0,46,46],[722,0,46,46],[770,0,45,46],[817,0,46,44],[865,0,46,43],[913,0,46,41],[961,0,46,41],[1009,0,46,42],[1057,0,46,42],[1105,0,46,42],[1153,0,46,42],[1201,0,46,38],[1249,0,46,38],[1297,0,46,37],[1345,0,46,30],[1393,0,46,30],[1441,0,46,38],[1489,0,46,41],[1537,0,46,41],[1585,0,46,41],[1633,0,46,41],[1681,0,46,42],[1729,0,46,43],[1777,0,46,42],[1825,0,46,42],[1873,0,46,39],[1921,0,46,19],[1969,0,46,33]];
const BURST_META = [[0,0,155,105],[157,0,198,165],[357,0,246,183],[605,0,277,201],[884,0,271,203],[1157,0,282,195]];
const CANDY_GROUPS = { wrap: [0, 1, 2, 3, 4, 6], lolli: [10, 11, 12, 13, 14, 15], bean: [16, 17, 18, 19, 20], gum: [21, 22, 23, 24, 25, 26], any: null };
const HIT_CANDY = [], BURSTS = [];
function buildCandies() {
  const sh = IMG.candy_sheet, bs = IMG.candy_bursts;
  if (sh && sh.width) for (const [x, y, w, h] of CANDY_META) { const c = mkCanvas(w, h); c.getContext('2d').drawImage(sh, x, y, w, h, 0, 0, w, h); HIT_CANDY.push(c); }
  if (bs && bs.width) for (const [x, y, w, h] of BURST_META) { const c = mkCanvas(w, h); c.getContext('2d').drawImage(bs, x, y, w, h, 0, 0, w, h); BURSTS.push(c); }
}
/* Dulces con la paleta de cada personaje: se eligen los sprites cuyo color se parece a los colores de su modelo */
const CANDY_PAL = {};
function hueOf(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1) return -1; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }
function sprHues(cv, n, minV = 70) {   // tonos dominantes (histograma de 24 casillas, colores saturados)
  const H = new Array(24).fill(0); try {
    const w = Math.min(120, cv.width), h = Math.round(cv.height * w / cv.width), t = mkCanvas(w, h), x = t.getContext('2d'); x.drawImage(cv, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < minV || mx - mn < 60) continue; const hu = hueOf(r, g, b); H[Math.floor(hu / 15) % 24] += (mx - mn) / 255; }
  } catch (e) {}
  return H.map((v, i) => [v, i * 15 + 7.5]).sort((a, b) => b[0] - a[0]).filter(x => x[0] > 0).slice(0, n);
}
function candyPool(id) {
  if (CANDY_PAL[id]) return CANDY_PAL[id]; const S = SPR[id]; if (!S || !HIT_CANDY.length) return null;
  const pal = sprHues(S.norm, 5), tot = pal.reduce((a, p) => a + p[0], 0), main = pal.filter(p => p[0] > tot * .1).map(p => p[1]);
  const dist = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  const bright = c => { try { const t = mkCanvas(32, 32), x = t.getContext('2d'); x.drawImage(c, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; let n = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; if (Math.max(d[i], d[i + 1], d[i + 2]) > 150) b++; } return n ? b / n : 0; } catch (e) { return 1; } };
  const pool = HIT_CANDY.filter(c => { if (bright(c) < .55) return false; const h = sprHues(c, 1, 150); return h.length && main.some(m => dist(m, h[0][1]) < 28); });
  return (CANDY_PAL[id] = pool.length >= 3 ? pool : HIT_CANDY);
}
function candyOf(group) {
  if (CHARS[group]) { const P = candyPool(group); if (P) return P[(Math.random() * P.length) | 0]; }
  const g = CANDY_GROUPS[group];
  if (!HIT_CANDY.length) return null;
  return HIT_CANDY[g ? g[(Math.random() * g.length) | 0] : (Math.random() * HIT_CANDY.length) | 0];
}

/* ---------- Sprites de luchadores (normal / silueta blanca / color alterno) ---------- */
const SPR = {};
function buildSkullPlaceholder() {
  // Modelo PROVISIONAL de la Calavera (Gunslinger) hasta tener su sprite: abrigo dorado y morado, flecos de papel y lanzadores.
  const W = 300, H = 520, c = mkCanvas(W, H), x = c.getContext('2d');
  x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#1a0630';
  const fringe = (x0, y0, w, h, c1, c2, rows) => { for (let r = 0; r < rows; r++) for (let i = 0; i < w / 14; i++) { x.fillStyle = (i + r) % 2 ? c1 : c2; x.fillRect(x0 + i * 14, y0 + r * h / rows, 13, h / rows + 2); } };
  // piernas
  x.fillStyle = '#4a1a6e'; x.beginPath(); x.moveTo(90, 330); x.lineTo(70, 500); x.lineTo(125, 500); x.lineTo(145, 340); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(160, 340); x.lineTo(190, 500); x.lineTo(245, 500); x.lineTo(210, 330); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ffc21a'; x.fillRect(64, 488, 66, 26); x.strokeRect(64, 488, 66, 26); x.fillRect(186, 488, 66, 26); x.strokeRect(186, 488, 66, 26);
  // abrigo con flecos
  x.save(); x.beginPath(); x.moveTo(70, 160); x.lineTo(230, 160); x.lineTo(250, 380); x.lineTo(50, 380); x.closePath(); x.clip();
  fringe(40, 150, 240, 240, '#ffc21a', '#e6a200', 10); x.restore();
  x.beginPath(); x.moveTo(70, 160); x.lineTo(230, 160); x.lineTo(250, 380); x.lineTo(50, 380); x.closePath(); x.stroke();
  x.fillStyle = '#6b2a99'; x.beginPath(); x.moveTo(128, 160); x.lineTo(172, 160); x.lineTo(165, 380); x.lineTo(135, 380); x.closePath(); x.fill(); x.stroke();
  // brazos y lanzadores de dulces
  x.fillStyle = '#ffc21a'; x.beginPath(); x.moveTo(225, 175); x.lineTo(285, 240); x.lineTo(268, 258); x.lineTo(212, 205); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(75, 175); x.lineTo(40, 250); x.lineTo(62, 262); x.lineTo(95, 205); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ff3fc0'; x.fillRect(250, 222, 48, 26); x.strokeRect(250, 222, 48, 26); x.fillStyle = '#ffd21a'; x.beginPath(); x.arc(298, 235, 9, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#ff3fc0'; x.fillRect(28, 246, 44, 24); x.strokeRect(28, 246, 44, 24);
  // cabeza: icono de la calavera recortado en círculo
  const ic = IMG.s_icon;
  x.save(); x.beginPath(); x.arc(150, 95, 92, 0, 7); x.clip();
  if (ic && ic.width) { const s = 200 / Math.min(ic.width, ic.height); x.drawImage(ic, 150 - ic.width * s / 2, 95 - ic.height * s * .45, ic.width * s, ic.height * s); }
  x.restore(); x.lineWidth = 7; x.beginPath(); x.arc(150, 95, 92, 0, 7); x.stroke();
  return c;
}
/* Filtro "32 bits": el sprite se reduce a resolución de arcade de los 90 (pixeles grandes),
   se limita la paleta a 15 bits de color (5 por canal) y el borde queda duro, sin suavizado. */
const PIX_H = 168;
const SPR_MAX_H = 640;   // alto máximo de un sprite en memoria (en pantalla mide ~540 como mucho): se dibuja casi 1:1 con suavizado barato
/* Calidad de los sprites (Opciones > Gráficos): 32 bits HD (más filas de píxel), 32 bits retro, o alta definición sin pixelar */
const GFX_MODES = [['hd', 'ALTA DEFINICIÓN']];   // el filtro de 32 bits se eliminó: solo alta definición
function pixelate(img, ph = PIX_H) {
  const mode = 'hd'; ph = img.height;   // sin reducir: resolución completa del dibujo
  {   // HD LOCK: el dibujo original sin tocar (sin umbral de alfa, sin contorno ni rellenos). En memoria se limita a SPR_MAX_H de alto,
    // casi el doble de lo que mide en pantalla (lienzo 1280x720): no se nota y evita que cada cuadro mueva imágenes enormes (60 FPS)
    let src = img, w = img.width, h = img.height;
    while (h > SPR_MAX_H * 1.5) { const nw = Math.round(w / 2), nh = Math.round(h / 2), t = mkCanvas(nw, nh), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, nw, nh); src = t; w = nw; h = nh; }
    const k = Math.min(1, SPR_MAX_H / h), c = mkCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    return c;   // quien la usa escala por proporción (S.w/S.h y fh/alto), así que el tamaño menor no cambia la figura
  }
  const k = ph / img.height, sw = Math.max(1, Math.round(img.width * k)), sh = ph;
  const small = mkCanvas(sw, sh), s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(img, 0, 0, sw, sh);
  try {
    const d = s.getImageData(0, 0, sw, sh), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 110) { p[i + 3] = 0; continue; }
      p[i + 3] = 255;   // sin transparencias dentro del personaje: sombras y negros quedan opacos
      if (mode !== 'hd') for (let c = 0; c < 3; c++) { const v = Math.min(255, p[i + c] * 1.04); p[i + c] = (v >> 3) << 3 | (v >> 5); }
    }
    // huecos cerrados dentro del diseño (entre brazo y cuerpo, etc.): se rellenan de negro para que no se vea el escenario a través
    { const seen = new Uint8Array(sw * sh), st = [];
      for (let x = 0; x < sw; x++) st.push(x, (sh - 1) * sw + x); for (let y = 0; y < sh; y++) st.push(y * sw, y * sw + sw - 1);
      while (st.length) { const q = st.pop(); if (seen[q] || p[q * 4 + 3]) continue; seen[q] = 1; const x = q % sw, y = (q / sw) | 0;
        if (x > 0) st.push(q - 1); if (x < sw - 1) st.push(q + 1); if (y > 0) st.push(q - sw); if (y < sh - 1) st.push(q + sw); }
      const lim = sw * sh * .035;
      for (let q0 = 0; q0 < sw * sh; q0++) {
        if (seen[q0] || p[q0 * 4 + 3]) continue;
        const comp = [], s2 = [q0]; seen[q0] = 2;
        while (s2.length) { const q = s2.pop(); comp.push(q); const x = q % sw;
          for (const n of [x > 0 ? q - 1 : -1, x < sw - 1 ? q + 1 : -1, q - sw, q + sw]) if (n >= 0 && n < sw * sh && !seen[n] && !p[n * 4 + 3]) { seen[n] = 2; s2.push(n); } }
        if (comp.length < lim) for (const q of comp) { p[q * 4] = 20; p[q * 4 + 1] = 6; p[q * 4 + 2] = 28; p[q * 4 + 3] = 255; }
      } }
    if (mode !== 'retro') return smoothEdge(img, small, d, sw, sh);
    // contorno oscuro de 1 pixel, como en los sprites de la época
    const o = new Uint8ClampedArray(p), A = (x, y) => (x < 0 || y < 0 || x >= sw || y >= sh) ? 0 : p[(y * sw + x) * 4 + 3];
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4; if (p[i + 3]) continue;
      if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) { o[i] = 26; o[i + 1] = 8; o[i + 2] = 34; o[i + 3] = 255; }
    }
    d.data.set(o); s.putImageData(d, 0, 0);
  } catch (e) {}
  const big = mkCanvas(img.width, img.height), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(small, 0, 0, img.width, img.height);
  return big;
}
/* Contorno suave (32 BITS HD y ALTA DEFINICIÓN): el borde sale del dibujo original, limpio de restos semitransparentes y
   con anti-aliasing; por dentro se conserva el mismo píxel. El trazo oscuro rodea la silueta sin escalones. */
function smoothEdge(img, small, d, sw, sh) {
  const W = img.width, H = img.height, p = d.data, n = sw * sh;
  const solid = new Uint8Array(n); for (let q = 0; q < n; q++) solid[q] = p[q * 4 + 3] ? 1 : 0;
  // píxeles de dentro (sus 4 vecinos son del personaje): quedan opacos aunque el original fuera translúcido ahí
  const inner = mkCanvas(sw, sh), ic = inner.getContext('2d'), id = ic.createImageData(sw, sh);
  for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) { const q = y * sw + x; if (solid[q] && solid[q - 1] && solid[q + 1] && solid[q - sw] && solid[q + sw]) id.data[q * 4 + 3] = 255; }
  ic.putImageData(id, 0, 0);
  // el color se extiende 2 píxeles hacia fuera para que el borde suave no tome negro
  const has = solid.slice();
  for (let pass = 0; pass < 2; pass++) {
    const prev = has.slice();
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const q = y * sw + x; if (prev[q]) continue;
      const m = x > 0 && prev[q - 1] ? q - 1 : x < sw - 1 && prev[q + 1] ? q + 1 : y > 0 && prev[q - sw] ? q - sw : y < sh - 1 && prev[q + sw] ? q + sw : -1;
      if (m >= 0) { for (let c = 0; c < 3; c++) p[q * 4 + c] = p[m * 4 + c]; p[q * 4 + 3] = 255; has[q] = 1; }
    }
  }
  small.getContext('2d').putImageData(d, 0, 0);
  const mask = mkCanvas(W, H), mc = mask.getContext('2d'); mc.drawImage(img, 0, 0);
  const md = mc.getImageData(0, 0, W, H), a = md.data;
  for (let i = 3; i < a.length; i += 4) a[i] = (a[i] - 70) * 2.4;   // fuera la pelusa; el borde queda firme pero suave
  mc.putImageData(md, 0, 0); mc.drawImage(inner, 0, 0, W, H);
  const body = mkCanvas(W, H), b = body.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(small, 0, 0, W, H);
  b.imageSmoothingEnabled = true; b.globalCompositeOperation = 'destination-in'; b.drawImage(mask, 0, 0);
  const sil = mkCanvas(W, H), s = sil.getContext('2d'); s.drawImage(body, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#1a0822'; s.fillRect(0, 0, W, H);
  const big = mkCanvas(W, H), g = big.getContext('2d'), r = Math.max(1, H / sh * .9);
  for (let k = 0; k < 12; k++) g.drawImage(sil, Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r);
  g.drawImage(body, 0, 0);
  return big;
}
const PIXURL = {};
/* Luz de contorno (rim light) magenta/violeta para la selección: viene de detrás del personaje a 45° y se queda dentro de la silueta */
function rimLight(src, face) {
  const w = src.width, h = src.height, L = [-face * .7071, -.7071];   // hacia la luz: detrás y arriba
  const layer = (d, col, blur) => {
    const c = mkCanvas(w, h), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-out'; x.drawImage(src, -L[0] * d, -L[1] * d);   // quita lo que tiene "tapada" la luz
    if (blur) { const b = mkCanvas(w, h), bx = b.getContext('2d'); try { bx.filter = `blur(${blur}px)`; } catch (e) {} bx.drawImage(c, 0, 0); return b; }
    return c;
  };
  const k = h / 520, out = mkCanvas(w, h), o = out.getContext('2d');
  o.drawImage(src, 0, 0);
  const rim = mkCanvas(w, h), r = rim.getContext('2d');
  r.globalAlpha = .35; r.drawImage(layer(18 * k, '#A52CFF', 6 * k), 0, 0);    // violeta difuso (profundidad)
  r.globalAlpha = .55; r.drawImage(layer(8 * k, '#FF35D3', 2 * k), 0, 0);    // magenta principal
  r.globalAlpha = .5; r.drawImage(layer(3.5 * k, '#FFD6F8', 1), 0, 0);           // brillo rosado
  r.globalAlpha = .45; r.drawImage(layer(1.5 * k, '#FFFFFF', 0), 0, 0);          // picos blancos
  r.globalCompositeOperation = 'destination-in'; r.globalAlpha = 1; r.drawImage(src, 0, 0);   // sin contorno externo
  o.globalCompositeOperation = 'screen'; o.drawImage(rim, 0, 0);
  // bloom suave dentro de la silueta
  const bl = mkCanvas(w, h), bx = bl.getContext('2d'); try { bx.filter = `blur(${8 * k}px)`; } catch (e) {} bx.drawImage(rim, 0, 0);
  bx.filter = 'none'; bx.globalCompositeOperation = 'destination-in'; bx.drawImage(src, 0, 0);
  o.globalAlpha = .18; o.globalCompositeOperation = 'lighter'; o.drawImage(bl, 0, 0);
  return out;
}
function pixURL(id) { if (PIXURL[id]) return PIXURL[id]; const S = SPR[id]; if (!S) return SRCX(CHARS[id].body); try { return (PIXURL[id] = rimLight(S.norm, CHARS[id].bodyFace || 1).toDataURL()); } catch (e) { return SRCX(CHARS[id].body); } }
/* Idle principal en la selección: si el personaje tiene clip 'idle' en ANIMS, se muestra su primer cuadro ya orientado
   (face 1 = mira a la derecha, jugador 1; -1 = mira a la izquierda, jugador 2). Devuelve null si no tiene. */
const IDLEURL = {};
function idleSelURL(id, face) {
  const k = id + '|' + face; if (IDLEURL[k]) return IDLEURL[k];
  const S = SPR[id], A = S && S.A, B = A && A.idle && A.idle[face > 0 ? 'R' : 'L'], fr = B && B.fr && B.fr[0]; if (!fr) return null;
  let im = fr; if (B.m.face !== face) { im = mkCanvas(fr.width, fr.height); const x = im.getContext('2d'); x.translate(fr.width, 0); x.scale(-1, 1); x.drawImage(fr, 0, 0); }
  try { return (IDLEURL[k] = rimLight(im, face > 0 ? 1 : -1).toDataURL()); } catch (e) { return null; }
}
function legCenter(c) {   // centro horizontal de los pies (filas de abajo), 0..1
  try {
    const h = c.height, y0 = Math.floor(h * .93), d = c.getContext('2d').getImageData(0, y0, c.width, h - y0).data;
    let a = c.width, b = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const x = ((i - 3) / 4) % c.width; if (x < a) a = x; if (x > b) b = x; }
    return b > a ? (a + b) / 2 / c.width : .5;
  } catch (e) { return .5; }
}
/* Caminar (referencia: los 10 cuadros de Karameru): abierto -> pies juntos -> abierto, con subida del cuerpo.
   La fase avanza con la distancia recorrida, así los pies no "patinan". */
const WALK_SPAN = [1, 1, .88, .54, .26, .37, .37, .72, .97, .96], WALK_BOB = [0, 0, .017, .052, .028, .006, .006, .043, .009, .004];
const WALK_D = new WeakMap();
function walkPhase(f, stride) {   // 0..1 dentro del ciclo, guiado por la distancia (solo para dibujar)
  let w = WALK_D.get(f); if (!w) WALK_D.set(f, w = { lx: f.x, d: 0 });
  const dx = f.x - w.lx; w.lx = f.x; if (Math.abs(dx) < 40) w.d += dx * f.facing;
  const u = (w.d / stride) % 1; return u < 0 ? u + 1 : u;
}
/* Caminar con cuadros (Karameru): la fase avanza con la velocidad de la simulación (sin saltos ni temblores);
   hacia atrás los cuadros van en orden inverso, con el cuerpo un poco echado hacia atrás. Pasos metálicos suaves. */
const SWALK = new WeakMap();
function sheetWalkIdx(f, sim) {
  const R = f.ch.walkSheet; let w = SWALK.get(f); if (!w) SWALK.set(f, w = { u: 0, fr: sim.frame, i: -1 });
  const steps = Math.max(0, Math.min(4, sim.frame - w.fr)); w.fr = sim.frame;
  const back = f.vx * f.facing < 0, stride = f.h * (back ? .8 : .89);
  w.u += steps * Math.abs(f.vx) / stride * (back ? -1 : 1); w.u -= Math.floor(w.u);
  const i = Math.floor(w.u * R.n) % R.n;
  if (steps && i !== w.i && (i === 0 || i === 5)) stepSnd();
  w.i = i; return { i, back };
}
function stepSnd() {   // paso metálico, muy bajito
  try { tone(2700 + Math.random() * 300, .045, 'triangle', .014); tone(4100, .03, 'sine', .007); noise(.018, .012, 5200, 0, 'highpass'); } catch (e) {}
}
function walkCurve(A, u) { const p = u * A.length, i = Math.floor(p) % A.length, t = p - Math.floor(p); return A[i] + (A[(i + 1) % A.length] - A[i]) * t; }
function buildSprites() {
  IMG.skull_body = buildSkullPlaceholder();
  for (const id in CHARS) {
    const img0 = IMG[CHARS[id].body]; if (!img0 || !img0.width) continue;
    const img = pixelate(img0, CHARS[id].pixH || PIX_H);
    const norm = mkCanvas(img.width, img.height); norm.getContext('2d').drawImage(img, 0, 0);
    const white = mkCanvas(img.width, img.height), w = white.getContext('2d'); w.drawImage(img, 0, 0); w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#fff'; w.fillRect(0, 0, white.width, white.height);
    const alt = mkCanvas(img.width, img.height), a = alt.getContext('2d'); try { a.filter = id === 'kat' ? 'hue-rotate(-12deg) saturate(1.08) brightness(1.04)' : 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} a.drawImage(img, 0, 0); a.filter = 'none';
    SPR[id] = { norm, white, alt, w: img.width, h: img.height, legC: legCenter(norm) };
    for (const [sfx, key, face] of [['#L', 'bodyL', -1], ['#R', 'bodyR', 1]]) {   // modelos propios por lado (espada, kanji y correa siempre del mismo lado)
    const iL = CHARS[id][key] && IMG[CHARS[id][key]];
    if (iL && iL.width) {
      const p = pixelate(iL, CHARS[id].pixH || PIX_H), n = mkCanvas(p.width, p.height); n.getContext('2d').drawImage(p, 0, 0);
      const wh = mkCanvas(p.width, p.height), wx = wh.getContext('2d'); wx.drawImage(p, 0, 0); wx.globalCompositeOperation = 'source-atop'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, wh.width, wh.height);
      const al = mkCanvas(p.width, p.height), ax = al.getContext('2d'); try { ax.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} ax.drawImage(p, 0, 0);
      SPR[id + sfx] = { norm: n, white: wh, alt: al, w: p.width, h: p.height, legC: legCenter(n), face };
    }
    }
    const BL = CHARS[id].blink;   // parpadeo: misma figura con los ojos entrecerrados / cerrados
    if (BL && BL.every(k => IMG[k] && IMG[k].width)) {
      SPR[id].blink = []; SPR[id].blinkAlt = [];
      for (const k of BL) {
        const px = pixelate(IMG[k]), n = mkCanvas(px.width, px.height); n.getContext('2d').drawImage(px, 0, 0);
        const al = mkCanvas(px.width, px.height), ax = al.getContext('2d'); try { ax.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} ax.drawImage(px, 0, 0);
        SPR[id].blink.push(n); SPR[id].blinkAlt.push(al);
      }
    }
    for (const key of ['run', 'idle', 'walk', 'walkR', 'crouch']) {
    const R = CHARS[id][key + 'Sheet'], rimg = R && IMG[R.img];
    if (rimg && rimg.width) {   // animaciones por cuadros (con el mismo filtro de 32 bits)
      SPR[id][key] = []; SPR[id][key + 'Alt'] = [];
      for (let i = 0; i < R.n; i++) {
        const fc = mkCanvas(R.fw, R.fh); fc.getContext('2d').drawImage(rimg, i * R.fw, 0, R.fw, R.fh, 0, 0, R.fw, R.fh);
        const px = pixelate(fc, R.ph), n = mkCanvas(px.width, px.height); n.getContext('2d').drawImage(px, 0, 0);
        const al = mkCanvas(px.width, px.height), ax = al.getContext('2d'); try { ax.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} ax.drawImage(px, 0, 0);
        SPR[id][key].push(n); SPR[id][key + 'Alt'].push(al);
      }
    }
    }
    buildAnims(id);   // sistema oficial de animación (si hay hojas en el manifiesto)
  }
}

/* =====================================================================
   ESCENARIOS (GDD §10): capas con desplazamiento diferencial (parallax).
   Capa de ancho 1280 + 640·f se dibuja en x = -cam·f.
   ===================================================================== */
const STAGE_CACHE = {};
const SPAD = 330;   // margen extra a cada lado para cuando la cámara se aleja
const layerW = f => Math.round(1280 + 640 * f + SPAD * 2);
function grad(x, y0, y1, stops) { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }

function buildTraining(w = 1920) {
  // Sala de pruebas con cuadrícula (estilo Training Stage clásico)
  const c = mkCanvas(w, 720), x = c.getContext('2d');
  const VX = w / 2, VY = 250, L = VX - 444, R = VX + 444, B = 458;
  const proj = (px, py, z) => [VX + (px - VX) / z, VY + (py - VY) / z];
  const zs = []; for (let k = 0; k < 40; k++) zs.push(1 / (1 + k * .16));
  const poly = (pts, fill) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = fill; x.fill(); };
  const far = .08;
  let g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#3f5272'); g.addColorStop(1, '#5e7598');
  poly([[L, -400], [L, B], proj(L, B, far), proj(L, -400, far)], g);
  g = x.createLinearGradient(w, 0, R, 0); g.addColorStop(0, '#3f5272'); g.addColorStop(1, '#5e7598');
  poly([[R, -400], [R, B], proj(R, B, far), proj(R, -400, far)], g);
  x.fillStyle = grad(x, 0, B, [[0, '#5d7497'], [1, '#8aa1c3']]); x.fillRect(L, -10, R - L, B + 10);
  poly([[L, B], [R, B], proj(R, B, far), proj(L, B, far)], grad(x, B, 720, [[0, '#8796ae'], [1, '#56647d']]));
  g = x.createRadialGradient(VX, 430, 20, VX, 430, 700); g.addColorStop(0, 'rgba(235,245,255,.32)'); g.addColorStop(1, 'rgba(235,245,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 720);
  const line = (a, b, lw, al) => { x.strokeStyle = `rgba(225,238,255,${al})`; x.lineWidth = lw; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); };
  const S = 48;
  for (let k = 0, px = L; px <= R + .5; px += S, k++) line([px, -10], [px, B], k % 5 === 0 ? 2.4 : 1.2, k % 5 === 0 ? .55 : .32);
  for (let k = 0, py = B; py >= -10; py -= S, k++) line([L, py], [R, py], k % 5 === 0 ? 2.4 : 1.2, k % 5 === 0 ? .55 : .32);
  for (let k = -40; k <= 60; k++) { const px = L + k * S; line([px, B], proj(px, B, far), k % 5 === 0 ? 2.2 : 1.1, k % 5 === 0 ? .5 : .28); }
  zs.forEach((z, k) => { const a = proj(L - 3000, B, z), b = proj(R + 3000, B, z); if (a[1] < 760) line(a, b, k % 5 === 0 ? 2.2 : 1.1, k % 5 === 0 ? .5 : .28); });
  for (const wx of [L, R]) {
    zs.forEach((z, k) => { line(proj(wx, -400, z), proj(wx, B, z), k % 5 === 0 ? 2.2 : 1.1, k % 5 === 0 ? .45 : .25); });
    for (let k = 0, py = B; py >= -400; py -= S, k++) line([wx, py], proj(wx, py, far), k % 5 === 0 ? 2.2 : 1.1, k % 5 === 0 ? .45 : .25);
  }
  line([L, -10], [L, B], 3, .6); line([R, -10], [R, B], 3, .6); line([L, B], [R, B], 3, .65);
  g = x.createRadialGradient(VX, 380, 300, VX, 380, 1000); g.addColorStop(0, 'rgba(10,16,32,0)'); g.addColorStop(1, 'rgba(10,16,32,.55)'); x.fillStyle = g; x.fillRect(0, 0, w, 720);
  return c;
}
// suelo en perspectiva que se mueve con la cámara (abajo a velocidad 1, más lento hacia el horizonte)
function drawFloor(cam, top, c1, c2, lineCol, spacing, rows = 7, plank = false) {
  ctx.fillStyle = grad(ctx, top, 720, [[0, c1], [1, c2]]); ctx.fillRect(-SPAD, top, 1280 + SPAD * 2, 720 - top);
  ctx.strokeStyle = lineCol; ctx.lineWidth = 2;
  const off = -(cam % spacing);
  for (let xb = off - spacing * 4 - SPAD * 2; xb < 1280 + spacing * 4 + SPAD * 2; xb += spacing) {
    const xt = 640 + (xb - 640) * .5;
    ctx.beginPath(); ctx.moveTo(xt, top); ctx.lineTo(xb, 720); ctx.stroke();
  }
  for (let r = 1; r <= rows; r++) { const y = top + (720 - top) * Math.pow(r / rows, 1.7); ctx.globalAlpha = plank ? .5 : 1; ctx.beginPath(); ctx.moveTo(-SPAD, y); ctx.lineTo(1280 + SPAD, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function papelPicado(x, w, y0, n, seedOff) {
  x.strokeStyle = '#e8d6ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y0); x.quadraticCurveTo(w / 2, y0 + 70, w, y0); x.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, px = w * t, py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (y0 + 70) + t * t * y0;
    const fl = mkCanvas(42, 56), fx = fl.getContext('2d'); fx.fillStyle = PCOL[(i + seedOff) % 5]; fx.fillRect(0, 0, 42, 48);
    for (let k = 0; k < 6; k++) { fx.beginPath(); fx.moveTo(4 + k * 7, 48); fx.lineTo(7.5 + k * 7, 56); fx.lineTo(11 + k * 7, 48); fx.fill(); }
    fx.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < 3; r++) for (let cc = 0; cc < 3; cc++) { fx.beginPath(); const cx = 8 + cc * 13, cy = 10 + r * 13; fx.moveTo(cx, cy - 4); fx.lineTo(cx + 4, cy); fx.lineTo(cx, cy + 4); fx.lineTo(cx - 4, cy); fx.fill(); }
    x.save(); x.translate(px, py); x.rotate(Math.sin(i * 7.3) * .08); x.globalAlpha = .92; x.drawImage(fl, -21, 0); x.restore();
  }
}
function buildPlaza() {
  const far = mkCanvas(layerW(.25), 720), f = far.getContext('2d');
  f.fillStyle = grad(f, 0, 560, [[0, '#090824'], [.6, '#1b1450'], [1, '#3a1f6a']]); f.fillRect(0, 0, far.width, 720);
  for (let i = 0; i < 160; i++) { f.fillStyle = `rgba(255,255,255,${Math.random() * .8})`; f.fillRect(Math.random() * far.width, Math.random() * 360, 2, 2); }
  f.fillStyle = '#fff6d6'; f.beginPath(); f.arc(far.width * .78, 110, 46, 0, 7); f.fill(); f.fillStyle = 'rgba(255,246,214,.15)'; f.beginPath(); f.arc(far.width * .78, 110, 80, 0, 7); f.fill();
  // iglesia y casas
  f.fillStyle = '#14103a'; const cxp = far.width * .5;
  f.fillRect(cxp - 180, 250, 360, 310); f.fillRect(cxp - 230, 150, 80, 410); f.fillRect(cxp + 150, 150, 80, 410);
  f.beginPath(); f.moveTo(cxp - 240, 150); f.lineTo(cxp - 190, 80); f.lineTo(cxp - 140, 150); f.fill(); f.beginPath(); f.moveTo(cxp + 140, 150); f.lineTo(cxp + 190, 80); f.lineTo(cxp + 240, 150); f.fill();
  f.beginPath(); f.arc(cxp, 250, 90, Math.PI, 0); f.fill();
  for (let i = 0; i < 12; i++) { const hx = (i * 170) % far.width; f.fillRect(hx, 380 + (i % 3) * 20, 150, 200); }
  f.fillStyle = 'rgba(255,210,120,.55)'; for (let i = 0; i < 40; i++) f.fillRect((i * 97) % far.width, 400 + (i * 37) % 120, 14, 18);
  const mid = mkCanvas(layerW(.6), 720), m = mid.getContext('2d');
  // puestos de feria
  for (let i = 0; i < 8; i++) {
    const x0 = 40 + i * (mid.width / 8), wv = mid.width / 8 - 40;
    m.fillStyle = '#2a1640'; m.fillRect(x0, 400, wv, 130);
    for (let k = 0; k < 6; k++) { m.fillStyle = k % 2 ? PCOL[i % 5] : '#fff3e0'; m.beginPath(); m.moveTo(x0 + k * wv / 6, 380); m.lineTo(x0 + (k + 1) * wv / 6, 380); m.lineTo(x0 + (k + .5) * wv / 6, 410); m.closePath(); m.fill(); }
    m.fillStyle = PCOL[(i + 2) % 5]; m.fillRect(x0 - 6, 360, wv + 12, 22);
    m.fillStyle = 'rgba(255,220,140,.25)'; m.fillRect(x0 + 10, 430, wv - 20, 60);
  }
  papelPicado(m, mid.width, 40, 30, 0); papelPicado(m, mid.width, 140, 26, 2);
  return { layers: [{ cv: far, f: .25 }, { cv: mid, f: .6 }], floor: (cam) => drawFloor(cam, 520, '#5a3a5e', '#2a1730', 'rgba(20,6,30,.55)', 110, 7),
    anim: (cam, t) => { // luces que parpadean
      for (let i = 0; i < 26; i++) { const xw = (i * 74) - cam * .6; const y = 70 + Math.sin(i * .9) * 6; ctx.fillStyle = PCOL[i % 5]; ctx.globalAlpha = .5 + .5 * Math.sin(t * .08 + i); ctx.beginPath(); ctx.arc(xw, y + 60, 5, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    } };
}
function buildBash() {
  const far = mkCanvas(layerW(.25), 720), f = far.getContext('2d');
  f.fillStyle = grad(f, 0, 560, [[0, '#ffb3e1'], [1, '#ff7cc8']]); f.fillRect(0, 0, far.width, 720);
  for (let i = 0; i < far.width; i += 60) { f.fillStyle = i % 120 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)'; f.fillRect(i, 0, 30, 560); }
  for (let i = 0; i < 4; i++) { const wx = 120 + i * 360; f.fillStyle = '#8fd3ff'; f.fillRect(wx, 90, 170, 200); f.strokeStyle = '#fff'; f.lineWidth = 10; f.strokeRect(wx, 90, 170, 200); f.beginPath(); f.moveTo(wx + 85, 90); f.lineTo(wx + 85, 290); f.moveTo(wx, 190); f.lineTo(wx + 170, 190); f.stroke(); }
  f.font = '64px "Luckiest Guy", sans-serif'; f.textAlign = 'center'; f.fillStyle = '#fff'; f.strokeStyle = '#c0157a'; f.lineWidth = 10; f.strokeText(tr('¡FELIZ CUMPLE!'), far.width / 2, 360); f.fillText(tr('¡FELIZ CUMPLE!'), far.width / 2, 360);
  const mid = mkCanvas(layerW(.6), 720), m = mid.getContext('2d');
  // pastel gigante
  const cx = mid.width / 2; m.lineWidth = 6; m.strokeStyle = '#5a1640';
  [[300, 420, 120, '#ffe6f2'], [230, 330, 100, '#ff9ad5'], [160, 260, 80, '#fff3a8']].forEach(([w, y, h, c]) => { m.fillStyle = c; m.fillRect(cx - w / 2, y, w, h); m.strokeRect(cx - w / 2, y, w, h); for (let k = 0; k < w; k += 26) { m.fillStyle = '#ff3fc0'; m.beginPath(); m.arc(cx - w / 2 + k + 13, y, 13, 0, Math.PI); m.fill(); } });
  for (let k = -2; k <= 2; k++) { m.fillStyle = PCOL[(k + 5) % 5]; m.fillRect(cx + k * 28 - 5, 210, 10, 50); m.fillStyle = '#ffd21a'; m.beginPath(); m.ellipse(cx + k * 28, 202, 6, 11, 0, 0, 7); m.fill(); }
  // regalos
  for (let i = 0; i < 9; i++) { const gx = (i < 4 ? 60 + i * 140 : mid.width - 640 + (i - 4) * 130), s = 70 + (i * 37) % 50; m.fillStyle = PCOL[i % 5]; m.fillRect(gx, 540 - s, s, s); m.strokeRect(gx, 540 - s, s, s); m.fillStyle = '#fff'; m.fillRect(gx + s / 2 - 7, 540 - s, 14, s); m.fillRect(gx, 540 - s / 2 - 7, s, 14); }
  return { layers: [{ cv: far, f: .25 }, { cv: mid, f: .6 }], floor: cam => drawFloor(cam, 530, '#c88a5a', '#7a4a2a', 'rgba(60,25,10,.45)', 90, 8, true),
    anim: (cam, t) => {
      // globos y piñatas colgando que se balancean
      for (let i = 0; i < 9; i++) { const bx = 80 + i * 230 - cam * .4, by = 160 + Math.sin(t * .02 + i) * 18 + (i % 3) * 40; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by + 40); ctx.quadraticCurveTo(bx + 10, by + 100, bx - 4, by + 170); ctx.stroke(); ctx.fillStyle = PCOL[i % 5]; ctx.beginPath(); ctx.ellipse(bx, by, 32, 40, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(bx - 10, by - 14, 8, 12, -.4, 0, 7); ctx.fill(); }
      for (let i = 0; i < 3; i++) { const px = 300 + i * 600 - cam * .3, a = Math.sin(t * .03 + i * 2) * .25; ctx.save(); ctx.translate(px, 0); ctx.rotate(a); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 120); ctx.stroke(); ctx.translate(0, 150); for (let k = 0; k < 7; k++) { ctx.fillStyle = PCOL[(k + i) % 5]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * .9) * 44, Math.sin(k * .9) * 44); ctx.lineTo(Math.cos(k * .9 + .45) * 22, Math.sin(k * .9 + .45) * 22); ctx.fill(); } ctx.restore(); }
    } };
}
function buildFactory() {
  const far = mkCanvas(layerW(.25), 720), f = far.getContext('2d');
  f.fillStyle = grad(f, 0, 560, [[0, '#1d1a2e'], [1, '#3b3250']]); f.fillRect(0, 0, far.width, 720);
  for (let i = 0; i < 7; i++) { const wx = 60 + i * 210; f.fillStyle = 'rgba(255,200,120,.25)'; f.fillRect(wx, 80, 130, 160); f.strokeStyle = '#121022'; f.lineWidth = 8; f.strokeRect(wx, 80, 130, 160); f.beginPath(); f.moveTo(wx + 65, 80); f.lineTo(wx + 65, 240); f.stroke(); }
  f.strokeStyle = '#ff7cc8'; f.lineWidth = 26; f.beginPath(); f.moveTo(0, 300); f.lineTo(far.width, 300); f.stroke(); f.strokeStyle = '#8fd3ff'; f.beginPath(); f.moveTo(0, 340); f.lineTo(far.width, 340); f.stroke();
  for (let i = 0; i < far.width; i += 180) { f.strokeStyle = '#ffd21a'; f.lineWidth = 22; f.beginPath(); f.moveTo(i, 0); f.lineTo(i, 300); f.stroke(); }
  const mid = mkCanvas(layerW(.6), 720), m = mid.getContext('2d');
  for (let i = 0; i < 5; i++) { const mx = 80 + i * (mid.width / 5); m.fillStyle = '#5b4d78'; m.fillRect(mx, 250, 200, 250); m.strokeStyle = '#1a1428'; m.lineWidth = 6; m.strokeRect(mx, 250, 200, 250); m.fillStyle = '#2a2040'; m.fillRect(mx + 30, 280, 140, 70); m.fillStyle = '#7dff9b'; m.fillRect(mx + 40, 290, 50, 20); m.fillStyle = '#ff3fc0'; m.beginPath(); m.arc(mx + 140, 315, 18, 0, 7); m.fill(); }
  return { layers: [{ cv: far, f: .25 }, { cv: mid, f: .6 }], floor: cam => {
      drawFloor(cam, 540, '#6d6a80', '#34324a', 'rgba(20,18,34,.6)', 120, 6);
      for (let i = -1; i < 26; i++) { ctx.fillStyle = i % 2 ? '#ffd21a' : '#1a1428'; ctx.fillRect(i * 60 - (cam % 120), 540, 60, 14); }
    },
    anim: (cam, t) => {
      // cinta transportadora con dulces y engranes girando
      const by = 506, off = (t * 2) % 80;
      ctx.fillStyle = '#2b2640'; ctx.fillRect(-SPAD, by, 1280 + SPAD * 2, 22); ctx.fillStyle = '#4b4566'; for (let i = -6; i < 23; i++) ctx.fillRect(i * 80 + off - cam * .8 % 80, by + 4, 40, 14);
      for (let i = 0; i < 14; i++) { const cxp = ((i * 140 + t * 2 - cam * .8) % 1960 + 1960) % 1960 - 340; const sp = HIT_CANDY[(i * 7) % (HIT_CANDY.length || 1)]; if (sp) ctx.drawImage(sp, cxp, by - 32, 36, 36 * sp.height / sp.width); }
      for (let g = 0; g < 4; g++) { const gx = 150 + g * 520 - cam * .6, gy = 200 + (g % 2) * 60, r = 60 + (g % 2) * 20; ctx.save(); ctx.translate(gx, gy); ctx.rotate(t * .02 * (g % 2 ? -1 : 1)); ctx.fillStyle = '#8a7fa8'; for (let k = 0; k < 10; k++) { ctx.rotate(Math.PI / 5); ctx.fillRect(-10, -r - 14, 20, 24); } ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = '#3b3250'; ctx.beginPath(); ctx.arc(0, 0, r * .35, 0, 7); ctx.fill(); ctx.restore(); }
    } };
}
function buildDojo() {
  const far = mkCanvas(layerW(.25), 720), f = far.getContext('2d');
  f.fillStyle = '#3a2418'; f.fillRect(0, 0, far.width, 720);
  for (let i = 0; i < far.width; i += 200) { f.fillStyle = '#f7e8c8'; f.fillRect(i + 14, 70, 172, 430); f.strokeStyle = '#5a3a24'; f.lineWidth = 6; for (let gx = 0; gx <= 172; gx += 43) { f.beginPath(); f.moveTo(i + 14 + gx, 70); f.lineTo(i + 14 + gx, 500); f.stroke(); } for (let gy = 70; gy <= 500; gy += 54) { f.beginPath(); f.moveTo(i + 14, gy); f.lineTo(i + 186, gy); f.stroke(); } }
  const g = f.createRadialGradient(far.width / 2, 300, 40, far.width / 2, 300, 700); g.addColorStop(0, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); f.fillStyle = g; f.fillRect(0, 0, far.width, 720);
  f.fillStyle = '#fff8e6'; f.fillRect(far.width / 2 - 70, 120, 140, 300); f.strokeStyle = '#7a1a1a'; f.lineWidth = 8; f.strokeRect(far.width / 2 - 70, 120, 140, 300);
  f.font = '64px "Luckiest Guy", sans-serif'; f.textAlign = 'center'; f.fillStyle = '#c0157a'; f.fillText('糖', far.width / 2, 230); f.fillText('道', far.width / 2, 330);
  const mid = mkCanvas(layerW(.6), 720), m = mid.getContext('2d');
  for (let i = 0; i < 6; i++) { const px = 90 + i * (mid.width / 6); m.fillStyle = '#fff'; m.fillRect(px, 0, 46, 540); m.save(); m.beginPath(); m.rect(px, 0, 46, 540); m.clip(); m.fillStyle = '#e8203a'; for (let y = -60; y < 600; y += 60) { m.beginPath(); m.moveTo(px - 10, y); m.lineTo(px + 56, y + 40); m.lineTo(px + 56, y + 64); m.lineTo(px - 10, y + 24); m.fill(); } m.restore(); m.strokeStyle = '#3a1a10'; m.lineWidth = 4; m.strokeRect(px, 0, 46, 540); }
  return { layers: [{ cv: far, f: .25 }, { cv: mid, f: .6 }], floor: cam => drawFloor(cam, 530, '#c8935a', '#7a5230', 'rgba(70,40,15,.45)', 70, 9, true),
    anim: (cam, t) => { for (let i = 0; i < 5; i++) { const lx = 200 + i * 400 - cam * .6, a = Math.sin(t * .025 + i) * .08; ctx.save(); ctx.translate(lx, 0); ctx.rotate(a); ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke(); ctx.fillStyle = '#ff5a3a'; ctx.shadowColor = '#ffb050'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.ellipse(0, 100, 34, 44, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#2a1408'; ctx.fillRect(-20, 54, 40, 8); ctx.fillRect(-20, 138, 40, 8); ctx.restore(); } } };
}
function stageData(id) {
  if (STAGE_CACHE[id]) return STAGE_CACHE[id];
  let d;
  if (id === 'training') d = { world: true, S: 1.65, sky: [[0, '#04040f'], [1, '#0c0e30']], layers: [{ img: 'st_training', f: 1, sy: -160, sx: -204 }] };   // sala de cuadrícula neón, del tamaño de los demás
  else if (id === 'plaza') d = buildPlaza();
  else if (id === 'bash') d = buildBash();
  else if (id === 'factory') d = {   // CANDY FACTORY: escenario ancho por capas (cielo · nubes · ciudad lejana · fábrica y suelo)
    world: true, S: 1.65, sky: [[0, '#4fa6bd'], [.45, '#6fc2c9'], [1, '#a6d8cc']],
    layers: [
      { img: 'fs_cloud', f: .15, sy: -160 }, { img: 'fs_city', f: .45, sy: 60 }, { img: 'fs_main', f: 1, sy: -160, sx: -204 },
    ] };
  else if (id === 'carnival' || id === 'hall') d = { world: true, S: 1.65, sky: [[0, '#120a2a'], [1, '#2a1640']], layers: [{ img: id === 'carnival' ? 'st_carnival' : 'st_hall', f: 1, sy: -160, sx: -204 }] };
  else if (id === 'parque_mexicano') d = { world: true, S: 1.65, gy: 535, lamps: true, sky: [[0, '#120a2a'], [1, '#2a1640']], layers: [{ img: 'st_parque', f: 1, sy: -160, sx: -204 }] };   // BLACKOUT PLAZA: las luces las dibuja js/parque.js
  else if (id === 'llamadojo') d = { world: true, S: 1.55, gy: 610, sky: [[0, '#1a0c08'], [1, '#2a160c']], layers: [{ img: 'st_llamadojo', f: 1, sy: 0, sx: 0 }] };   // LLAMA DOJO (arte del autor)
  else if (id === 'dojo') d = buildDojo();
  else d = { image: IMG.stage_canyon };
  STAGE_CACHE[id] = d; return d;
}
/* Escenario por capas en coordenadas del mundo: S = escala (px del mundo por px del arte), y del arte 575 = suelo */
function drawWorldStage(d, camC, Z, geo) {
  const S = d.S, toY = sy => GROUND + (sy - (d.gy || 575)) * S, C0 = (geo.bgL + geo.bgR) / 2;
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 720); d.sky.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(-60, -60, 1400, 840);
  ctx.translate(640, GROUND); ctx.scale(Z, Z); ctx.translate(-camC, -GROUND); ctx.imageSmoothingEnabled = AA();
  for (const L of d.layers) {
    const im = IMG[L.img]; if (!im || !im.width) continue;
    const w = im.width * S, x0 = L.sx != null ? L.sx * S : C0 - w / 2;
    ctx.drawImage(im, x0 + (camC - C0) * (1 - L.f), toY(L.sy), w, im.height * S);
    if (d.lamps && PARQUE.live) PARQUE.draw(x0, toY(L.sy), S, camC, Z);   // solo en el combate: las miniaturas quedan encendidas
  }
  ctx.restore();
}
function drawStage(id, cam, t, Z = 1) {
  const d = stageData(id);
  if (d.world) { const geo = STAGE_GEO[id]; drawWorldStage(d, clamp(cam + 640, geo.bgL + 640 / Z, geo.bgR - 640 / Z), Z, geo); return; }
  if (d.image) { const im = d.image; if (im && im.width) ctx.drawImage(im, -cam - (im.width - 1920) / 2, -10, im.width, im.height); return; }
  for (const L of d.layers) ctx.drawImage(L.cv, -cam * L.f - (L.cv.width > layerW(L.f) - 1 ? SPAD : 0), 0);
  if (d.anim && !d.floorFirst) d.anim(cam, t);
  if (d.floor) d.floor(cam);
}
// miniatura para la selección de escenario
function stageThumb(id, w = 300, h = 169) {
  const big = mkCanvas(1280, 720), keep = ctx; ctx = big.getContext('2d');
  try { const d = stageData(id), geo = STAGE_GEO[id]; if (d.world) drawStage(id, (geo.wl + geo.wr) / 2 - 640, 0, .7); else drawStage(id, 320, 0); } finally { ctx = keep; }
  const c = mkCanvas(w, h); c.getContext('2d').drawImage(big, 0, 0, w, h); return c;
}

/* =====================================================================
   LUCHADORES
   ===================================================================== */
/* Animación por franjas: cada franja horizontal del sprite se estira y se desplaza
   (piernas que se doblan al agacharse, zancada al caminar, piernas recogidas en el salto). yN: 0 = cabeza, 1 = pies */
const DEF = {
  crouch: (k = .5, lean = 16) => yN => yN > .52 ? { sy: k, dx: (yN - .52) * -10 } : { sy: .97, dx: (.52 - yN) * lean },
  walk: (ph, amp) => yN => yN > .55 ? { sy: 1 - .1 * Math.abs(Math.sin(ph)), dx: Math.sin(ph) * (yN - .55) / .45 * amp } : { sy: 1, dx: -Math.sin(ph) * .5 * (.55 - yN) * 6 },
  squash: k => yN => yN > .5 ? { sy: k, dx: 0 } : { sy: 1, dx: 0 },
  stretch: k => yN => yN > .5 ? { sy: k, dx: (yN - .5) * -18 } : { sy: 1.02, dx: 0 },
  tuck: k => yN => yN > .5 ? { sy: k, dx: (yN - .5) * -34 } : { sy: 1, dx: (.5 - yN) * 8 },
  breathe: a => yN => yN < .5 ? { sy: 1 + a, dx: 0 } : { sy: 1, dx: 0 },
};
function pose(f) {
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, def = null; const t = f.t;
  switch (f.state) {
    case 'dizzy': rot = Math.sin(t * .12) * .1; dx = Math.sin(t * .12) * 10; def = DEF.breathe(.03 * Math.sin(t * .24)); break;
    case 'idle':
      if (f.id === 'kat') {   // MINTY, estilo JEET KUNE DO: guardia que rebota sobre las puntas de los pies (rodillas flexionadas y pequeño brinco)
        const hop = Math.max(0, Math.sin(t * .2)), c = 1 - hop;
        dy = -hop * 8; rot = .02 * Math.sin(t * .1); dx = 3 * Math.sin(t * .1);
        def = yN => yN > .5 ? { sy: 1 - .06 * c, dx: (yN - .5) * -10 * c } : { sy: 1 - .01 * c, dx: (.5 - yN) * 6 * c };
        break;
      }
      if (!f.ch.gun) break;   // sin respiración (solo Laka Laka la conserva)
      if (f.ch.idleCurve) {   // respiración de guardia (animación de referencia: 16 cuadros a 130 ms)
        const C = f.ch.idleCurve, u = (t / 7.8) % C.length, i0 = Math.floor(u), c = C[i0] + (C[(i0 + 1) % C.length] - C[i0]) * (u - i0);
        def = yN => yN > .55 ? { sy: 1 - .085 * c, dx: (yN - .55) * -8 * c } : { sy: 1 - .012 * c, dx: (.55 - yN) * 10 * c };
        break;
      }
      def = DEF.breathe(.016 * Math.sin(t * .09)); sx = 1 - .006 * Math.sin(t * .09); break;
    case 'walk': { if (f.ch.walkSheet) break; const ph = t * .2 * (f.vx * f.facing >= 0 ? 1 : -1); sy = 1 - .022 * Math.abs(Math.sin(ph)); rot = .012 * Math.sin(ph); /* sin saltitos: los pies no se despegan */ def = DEF.walk(ph, 42); break; }
    case 'crouch': { const k = Math.min(1, t / 5); def = DEF.crouch(1 - .5 * k, 16 * k); sx = 1.04; break; }
    case 'prejump': def = DEF.squash(.7); sx = 1.05; break;
    case 'land': def = DEF.squash(.78); sx = 1.05; break;
    case 'jump': rot = f.vy < 0 ? -.06 : .1; def = f.vy < -6 ? DEF.stretch(1.08) : DEF.tuck(f.vy < 4 ? .62 : .8); break;
    case 'dash': rot = .1; dx = 6; if (f.ch.bdash) { const k = clamp(1 - f.st / 16, 0, 1); dy = -Math.sin(k * Math.PI) * 54; rot = .22; def = DEF.tuck(.82); } break;
    case 'bdash': rot = -.12; if (f.ch.bdash) { const k = 1 - f.st / f.ch.bdash.st; dy = -Math.sin(k * Math.PI) * 46; rot = -.2 - Math.sin(k * Math.PI) * .25; def = DEF.tuck(.8); } break;
    case 'block': dx = -6; rot = -.06; if (f.crouch) { def = DEF.crouch(.5, 6); sx = 1.04; } break;
    case 'hit': dx = -12 + (f.stun % 4 < 2 ? 3 : -3); rot = -.14; break;
    case 'air_hit': case 'ko': rot = -Math.min(1.5, f.t * .07); break;
    case 'down': rot = -1.5; break;
    case 'rise': rot = f.rollV ? -1.5 - (26 - f.st) / 26 * (Math.PI * 2 - 1.5) : -1.5 * f.st / 20; if (f.rollV) def = DEF.tuck(.7); break;   // voltereta hacia atrás: una vuelta completa
    case 'wallsplat': rot = (f.splatDir || 1) * -.1 + .05 * Math.sin(t * .9); dx = -(f.splatDir || 1) * 6 * f.facing + ((t & 2) ? 2 : -2); sx = .93; break;   // estampado contra la pared
    case 'dazed': rot = Math.sin(t * .08) * .16; dx = Math.sin(t * .08) * 8; sy = 1 + .02 * Math.sin(t * .16); break;
    case 'win':
      if (f.fsSpin) { sx = Math.cos(f.fsSpin * .85); rot = .12 * Math.sin(f.fsSpin * .3); def = DEF.tuck(.78); break; }   // FIESTALITY de Llamato: tatsumaki girando sobre su eje
      if (f.fsDash) { rot = .2; def = DEF.stretch(1.06); break; }   // FIESTALITY de Minty: cruza inclinada hacia delante
      if (f.fsLeap) { rot = f.fsLeap < 0 ? -.08 : .14; def = f.fsLeap < 0 ? DEF.stretch(1.08) : DEF.tuck(.7); break; }   // FIESTALITY de Chancho: salto gigante
      dy = -Math.abs(Math.sin(t * .12)) * 30; sy = 1 + .03 * Math.sin(t * .24); break;
    case 'held': dx = (t & 2) ? 3 : -3; rot = -.05 + .03 * Math.sin(t * .6); break;   // sujetado por el clon: forcejea
    case 'throwing': if (f.ramT && f.grabRam) { rot = .38; dx = 12; dy = f.pinned ? ((f.pinT & 2) ? 6 : 0) : 0; break; }   // WALL CRUSHER: embiste con la cabeza por delante
      if (f.fuT) {   // F-U SUPLEX: se agacha a cargarlo, gira con él sobre los hombros y se inclina al estamparlo
        const T = f.fuT; rot = T < 10 ? .22 : T < 24 ? .22 - (T - 10) * .02 : T < 50 ? -.04 : T < 62 ? .3 : .1; dx = T < 24 ? 8 : 0;
        if (T >= 24 && T < 50) sx = Math.cos((T - 24) * .5) * .5 + .5 * Math.sign(Math.cos((T - 24) * .5) || 1);
        if (T >= 50 && T < 60) dy = 10; break;
      }
      if (f.cgT) { const c = cgPose(f.cgT - 1); dx = c[0]; dy = c[1]; rot = c[2]; sy = c[3]; if (f.cgT > 26 && f.cgT < 57) { const w = Math.sin((f.cgT - 27) * .42); rot += .09 * w; dx += 10 * w; sx = .94 + .06 * Math.abs(w); } if (f.cgT > 60 && f.cgT < 70) dx += (f.cgT & 2) ? 2 : -2; break; }
      rot = .18; dx = 14; if (f.lotusT) { rot = f.lotusT > 30 ? .1 : -.4; dx = 0; if (f.lotusT > 30) sx = Math.cos(f.lotusT * .7); } break;   // giro horizontal, como trompo
    case 'run': { const ph = t * .34; dy = -Math.abs(Math.sin(ph)) * 4; rot = .16; def = DEF.walk(ph, 50); break; }
    case 'cling': rot = -.12; dx = -14; def = DEF.crouch(.72, -6); break;
    case 'thrown': if (f.cgOn) {   // reacción universal al agarre: el cuerpo sigue la coreografía del agarrador
        const th = f.cgA, L = f.h * .5, fx = f.cgCx - L * Math.sin(th), fy = f.cgCy + L * Math.cos(th);
        return { dx: (fx - f.x) * f.facing + (f.cgShake || 0), dy: fy - f.y, rot: th * f.facing, sx: f.cgSx || 1, sy: 1, def: null };
      }
      rot = f.lotusT ? (f.lotusT > 30 ? Math.PI : -1.4) : -.6 - Math.min(.9, t * .05); if (f.lotusT > 30) sx = Math.cos(f.lotusT * .7); break;
    case 'attack': {
      const m = f.move; if (!m) break; const k = f.mf, pre = k <= m.st;
      const p = pre ? k / Math.max(1, m.st) : (k <= m.st + (m.ac || 1) ? 1 : Math.max(0, 1 - (k - m.st - (m.ac || 1)) / Math.max(1, m.rc)));
      const big = m.str === 'H' ? 1.4 : m.str === 'M' ? 1.15 : .9;
      if (m.spinSword) { const w = whirlAngle(f); if (w != null) { const c = Math.cos(w - WHIRL_A0); sx = (c < 0 ? -1 : 1) * Math.max(.28, Math.abs(c)); } def = DEF.tuck(.75); rot = pre ? -.08 * p : 0; break; }   // vuelta con la espada en el aire (sincronizada con la katana)
      if (m.dive) { rot = pre ? .25 * p : .75; def = yN => yN > .55 ? { sy: .94, dx: (yN - .55) / .45 * 70 } : { sy: 1, dx: -10 }; break; }   // DIVE KICK: inclinado hacia abajo con la pierna estirada
      if (m.air) { rot = (m.str === 'L' ? .2 : m.str === 'M' ? .35 : .5) * p; def = DEF.tuck(.7); break; }
      switch (m.type) {
        case 'rising': rot = -.22; sy = 1.08; sx = .95;
          if (f.id === 'llama' && f.moveId === 's2' && f.vy > 0) { const pp = Math.min(1, f.vy / 15); sx = Math.cos(pp * Math.PI * 3) * .95; rot = -.1; sy = 1.04; }   // SHORYUKEN como en SF: al caer, el cuerpo gira sobre su eje
          break;
        case 'rush': rot = .2 * p; dx = 14 * p; break;
        case 'trio': case 'demon': {   // súper cinemático: embiste y luego lanza golpes alternados sin moverse
          if (!f.cineOn) { if (f.cineEndK) { rot = -.1; dx = 20; } else { rot = .2 * p; dx = 14 * p; } break; }
          const fl = m.type === 'demon' && f.cineT >= 40 && f.cineT < 102, w = Math.sin(f.cineT * (fl ? 1.9 : .6));
          dx = 30 + (fl ? 14 : 8) * w; rot = -.1 + .12 * w; dy = -5 * Math.abs(w); sx = 1 + .03 * w; break;
        }
        case 'jumpslam': rot = f.vy > 0 ? .5 : -.1; break;
        case 'spin': sx = Math.cos(k * .7); break;
        case 'grab': case 'cmdgrab': if (m.cg) { if (pre) { dx = -6 * p; dy = 8 * p; rot = .12 * p; sy = 1 - .06 * p; } else { dx = 42 * p; rot = .26 * p; sx = 1 + .05 * p; dy = 4 * p; } break; } dx = 24 * p; rot = .1 * p; break;
        case 'trap': def = DEF.crouch(.6, 10); sx = 1.06; break;
        case 'wave': if (pre) { dy = -16 * p; } else { sy = .85; sx = 1.1; } break;
        case 'barrage': dx = (k % 4 < 2 ? -6 : 0); rot = -.04; break;
        case 'proj': case 'aashot': if (pre) { sx = 1 - .06 * p; dx = -10 * p; } else { dx = 18 * p; rot = .1 * p; } break;
        default:
          if (m.crouch) { const sw = m.id === 'cHK', up = m.id === 'cH'; def = DEF.crouch(sw ? .36 : up ? .62 : .5, up ? 4 : 14); sx = 1.06; dx = 28 * p * big; rot = (sw ? -.12 : up ? -.2 : .1) * p; dy = up ? -14 * p : 0; }
          else if (m.kick) { const reach = (m.str === 'L' ? 46 : m.str === 'M' ? 64 : 84) * p, hi = m.str === 'H' ? .5 : .62; def = yN => yN > hi ? { sy: 1 - .12 * p, dx: (yN - hi) / (1 - hi) * reach } : { sy: 1, dx: -10 * p }; rot = -.1 * p; dx = 8 * p; }
          else if (m.str === 'L') { dx = pre ? -4 * p : 26 * p; rot = pre ? -.03 * p : .1 * p; }
          else if (m.str === 'M') { dx = pre ? -6 * p : 30 * p; rot = pre ? -.05 * p : -.18 * p; dy = -4 * p; }
          else { dx = pre ? -10 * p : 36 * p; rot = pre ? -.1 * p : -.3 * p; dy = -10 * p; sx = 1 + .05 * p; }
      }
      break;
    }
  }
  if (['air_hit', 'ko', 'down', 'rise', 'thrown'].includes(f.state)) dy -= Math.abs(Math.sin(rot)) * f.h * .22;
  return { dx, dy, rot, sx, sy, def };
}
/* PIÑATA DRIVER con el modelo normal de Chancho: [T, dx, dy, rot, sy]
   agarra (0) · jala (8) · levanta (16) · sobre la cabeza y gira (24-56) · lo clava (56-62) · impacto (62-70) · se recupera (70-84) */
const CG_KEYS = [[0, 22, 6, .16, .95], [8, 0, 0, -.04, 1], [16, -6, -6, -.16, 1.06], [24, -4, -8, -.08, 1.07], [56, -4, -8, -.08, 1.07], [59, 18, 4, .22, .97], [62, 26, 18, .36, .88], [70, 24, 16, .32, .9], [84, 0, 0, 0, 1]];
function cgPose(T) {
  let a = CG_KEYS[0], b = a;
  for (let i = 0; i < CG_KEYS.length - 1; i++) if (T >= CG_KEYS[i][0]) { a = CG_KEYS[i]; b = CG_KEYS[i + 1]; }
  const u = b[0] > a[0] ? Math.min(1, (T - a[0]) / (b[0] - a[0])) : 1, e = u * u * (3 - 2 * u);
  return [1, 2, 3, 4].map(i => a[i] + (b[i] - a[i]) * e);
}
const BODY_S = new WeakMap();
/* Copia chica en memoria de CPU para las siluetas (sombra y pies): leerlas con getImageData no obliga a bajar la imagen grande de la tarjeta gráfica */
const CPU_PROXY = new WeakMap();
function cpuProxy(img) {
  if (!img || !img.width) return img; let p = CPU_PROXY.get(img); if (p) return p;
  const k = Math.min(1, 240 / img.height); p = document.createElement('canvas'); p.width = Math.max(1, Math.round(img.width * k)); p.height = Math.max(1, Math.round(img.height * k));
  const g = p.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, p.width, p.height); CPU_PROXY.set(img, p); return p;
}
function drawBody(f, x, y, P, img, alpha) {
  const S = BODY_S.get(f) || SPR[f.id]; if (!S) return;
  if (SHADOW_PASS) img = cpuProxy(img);
  const w = f.h * S.w / S.h * (f.ch.stretchW || 1), flip = f.facing * (S.face || f.ch.bodyFace);
  ctx.save(); ctx.imageSmoothingEnabled = AA(); ctx.globalAlpha = alpha; ctx.translate(x + P.dx * f.facing, y + P.dy); ctx.rotate(P.rot * f.facing); ctx.scale(flip * P.sx, P.sy);
  if (!P.def) ctx.drawImage(img, -w / 2, -f.h, w, f.h);
  else {
    // franjas de abajo hacia arriba; dx > 0 = hacia delante (la imagen ya está girada hacia el rival)
    const N = f.state === 'walk' ? 64 : 28, sh = img.height / N, dh = f.h / N, fw = (f.ch.bodyFace || 1), lc = (S.legC || .5) * w; let yy = 0;
    for (let i = N - 1; i >= 0; i--) {
      const d = P.def((i + .5) / N), hh = dh * d.sy, kx = d.sx || 1; yy -= hh;
      ctx.drawImage(img, 0, i * sh, img.width, Math.min(sh + 1, img.height - i * sh), -w / 2 + lc * (1 - kx) + d.dx * fw, yy, w * kx, hh + .8);
    }
  }
  ctx.restore();
}
/* color de la guardia según el mareo acumulado: azul → naranja → rojo, de forma continua */
const GUARD_STOPS = [[0, 40, 140, 255], [.3, 255, 215, 150], [.55, 255, 135, 0], [1, 255, 20, 30]];
let guardCv = null;
function guardTint(im, fi, fw, heat) {
  const w = Math.ceil(fw), h = im.height;
  if (!guardCv) guardCv = document.createElement('canvas');
  if (guardCv.width !== w || guardCv.height !== h) { guardCv.width = w; guardCv.height = h; }
  let i = 1; while (i < GUARD_STOPS.length - 1 && heat > GUARD_STOPS[i][0]) i++;
  const A = GUARD_STOPS[i - 1], B = GUARD_STOPS[i], u = Math.max(0, Math.min(1, (heat - A[0]) / (B[0] - A[0])));
  const c = [1, 2, 3].map(k => Math.round(A[k] + (B[k] - A[k]) * u));
  const g = guardCv.getContext('2d'), frame = () => g.drawImage(im, fi * fw, 0, fw, h, 0, 0, w, h);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); frame();
  g.globalCompositeOperation = 'color'; g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in'; frame();
  return guardCv;
}
/* Guardia con barrera de energía (estilo MvC): escudo hexagonal de caramelo frente al luchador, brilla al recibir el golpe */
function drawBarrier(f) {   // (sin uso)
  const hitK = Math.min(1, f.stun / 14), h = f.h * (f.crouch ? .5 : .78), cx = f.x + f.facing * (f.hw + 75), cy = f.y - (f.crouch ? f.h * .3 : f.h * .5);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(f.facing, 1); ctx.globalCompositeOperation = 'lighter';
  const fl = .55 + .25 * Math.sin(f.t * .9), a = (.35 + hitK * .5) * fl;
  const g = ctx.createRadialGradient(-30, 0, 4, -10, 0, h * .7); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.35, `rgba(120,220,255,${a * .8})`); g.addColorStop(1, 'rgba(255,60,200,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 34 + hitK * 16, h / 2, 0, 0, 7); ctx.fill();
  // panel hexagonal
  ctx.strokeStyle = `rgba(170,240,255,${.5 + hitK * .5})`; ctx.lineWidth = 2;
  const r = h / 7;
  for (let row = -3; row <= 3; row++) for (let col = 0; col < 2; col++) {
    const hx = -6 + col * r * .9, hy = row * r * .95 + (col ? r * .47 : 0); if (Math.abs(hy) > h / 2 - r * .4) continue;
    ctx.globalAlpha = (.3 + hitK * .7) * (1 - Math.abs(hy) / (h / 2)) * (.7 + .3 * Math.sin(f.t * .5 + row + col * 2));
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; ctx.lineTo(hx + Math.cos(an) * r * .32, hy + Math.sin(an) * r * .5); } ctx.closePath(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (hitK > .5) {   // chispas al chocar
    ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const an = (f.t * 1.7 + i * 1.05) % 6.28; ctx.fillRect(Math.cos(an) * 30 * hitK, Math.sin(an) * h * .3 * hitK, 4, 4); }
  }
  ctx.restore();
}
const LOW_ROW = new WeakMap();
function lowRow(im) {   // última fila con pixeles visibles del cuadro (cacheada)
  let r = LOW_ROW.get(im); if (r != null) return r; r = -1;
  try {
    const c = im.getContext ? im : (() => { const t = mkCanvas(im.width, im.height); t.getContext('2d').drawImage(im, 0, 0); return t; })();
    const d = c.getContext('2d').getImageData(0, 0, im.width, im.height).data;
    for (let y = im.height - 1; y >= 0 && r < 0; y--) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 100) { r = y; break; }
  } catch (e) {}
  LOW_ROW.set(im, r); return r;
}
function drawSheetFrame(f, S, key, dy = 0, rot = 0, alpha = 1, frames = null, rev = false, fi = null) {
  const R = f.ch[(key === 'walk' && S.walkSheetKey || key) + 'Sheet'], k = f.h / R.figH, list = frames || (f.alt ? S[key + 'Alt'] : S[key]), i0 = fi != null ? fi % R.n : Math.floor(f.t / R.tpf) % R.n, i = rev ? R.n - 1 - i0 : i0, im = list[i];
  const fs = R.fh / im.height;   // escala del cuadro pixelado al original
  if ((key === 'walk' || key === 'idle') && f.y >= GROUND - 1) {   // el pie más bajo de cada cuadro siempre toca el piso
    const lr = lowRow(im); if (lr >= 0) dy = clamp((R.ay / fs - lr - 1) * k * fs, -10, 14);
  }
  ctx.save(); ctx.imageSmoothingEnabled = AA(); ctx.globalAlpha = alpha; ctx.translate(f.x, f.y + dy); ctx.rotate(rot * f.facing); ctx.scale(f.facing * R.face * k * fs * (f.ch.stretchW || 1), k * fs);
  ctx.drawImage(im, -R.ax / fs, -R.ay / fs); ctx.restore();
}
/* =====================================================================
   SISTEMA OFICIAL DE ANIMACIÓN (hojas del manifiesto ANIMS, js/anims.js)
   Máquina de estados solo visual: lee el estado de la simulación y elige clip y cuadro.
   Nunca modifica la simulación (determinismo intacto) y la jugabilidad siempre manda:
   cualquier acción corta la animación en el acto.
   Transiciones: idle→agacharse→agachado, agachado→de pie→idle, idle→salto, agachado→salto,
   salto→aterrizaje, aterrizaje→idle, aterrizaje→agachado.
   Saltos (12 fases): 1 anticipación · 2 compresión · 3 impulso · 4 ascenso inicial · 5 ascenso · 6 postura aérea
   · 7 cima · 8 descenso · 9 preparación del aterrizaje · 10 contacto · 11 absorción · 12 recuperación.
   La trayectoria la manda la física del juego: cada fase se elige según la velocidad y la altura reales.
   ===================================================================== */
const JUMP_PLAN = { 24: [2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 2, 2], 32: [3, 3, 2, 3, 3, 3, 3, 3, 3, 1, 2, 3] };   // cuadros por fase
const JUMP_W = [2, 2, 2, 2.5, 2.5, 2.5, 2.5, 3, 2, 1, 2, 2.5];   // reparto para otros números de cuadros
const AST = new WeakMap(), ALT_A = new WeakMap(), WHITE_A = new WeakMap(); let LIT_A = new WeakMap();
const animFeel = id => (typeof ANIM_FEEL !== 'undefined' && ANIM_FEEL[id]) || { idleFps: 24, crouchFps: 22, crouchIn: 7, crouchOut: 8, recover: 9, blinkEvery: 124 };
const isJumpClip = n => n === 'jumpN' || n === 'jumpF' || n === 'jumpB';
function jumpPhases(n, ph) {   // primer cuadro de cada una de las 12 fases; s[12] = n
  if (ph && ph.length >= 12) return ph.slice(0, 12).concat([n]);
  let cnt = JUMP_PLAN[n];
  if (!cnt) {
    const tot = JUMP_W.reduce((a, b) => a + b, 0), raw = JUMP_W.map(w => w * n / tot);
    cnt = raw.map(v => Math.max(n >= 12 ? 1 : 0, Math.floor(v)));
    let rest = n - cnt.reduce((a, b) => a + b, 0);
    const ord = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; rest > 0; k = (k + 1) % 12, rest--) cnt[ord[k][1]]++;
    for (let k = 0; rest < 0 && k < 200; k++) { const i = cnt.indexOf(Math.max(...cnt)); cnt[i]--; rest++; }
  }
  const s = [0]; for (let i = 0; i < 12; i++) s.push(s[i] + cnt[i]); return s;
}
const SEQ_CELLS = new Map();   // cuadros ya cortados de las hojas con seq (varios golpes comparten la misma hoja)
function buildClip(id, nm, m) {   // corta la hoja en cuadros y les aplica el mismo filtro de 32 bits que al modelo
  const im = IMG[m.img]; if (!im || !im.width || !m.n) return null;
  const cols = m.cols || m.n, ph = m.ph || Math.round((CHARS[id].pixH || PIX_H) * m.fh / m.figH), fr = [];   // misma densidad de píxeles que el modelo
  for (let i = 0; i < m.n; i++) {
    const cell = m.seq ? m.seq[i] : i, key = m.img + '#' + cell; if (m.seq && SEQ_CELLS.has(key)) { fr.push(SEQ_CELLS.get(key)); continue; }
    const c = mkCanvas(m.fw, m.fh); c.getContext('2d').drawImage(im, (cell % cols) * m.fw, Math.floor(cell / cols) * m.fh, m.fw, m.fh, 0, 0, m.fw, m.fh);
    const px = pixelate(c, ph), n = mkCanvas(px.width, px.height); n.getContext('2d').drawImage(px, 0, 0); fr.push(n); if (m.seq) SEQ_CELLS.set(key, n);
  }
  return { m, fr, nm, ph: isJumpClip(nm) ? jumpPhases(m.n, m.phases) : null };
}
function buildAnims(id) {
  if (!SPR[id]) return; SPR[id].A = null;
  if (typeof ANIMS === 'undefined' || !ANIMS[id]) return;
  const A = {}, made = new Map();
  for (const nm in ANIMS[id]) {
    const c = ANIMS[id][nm], sides = (c.L || c.R) ? { L: c.L || c.R, R: c.R || c.L } : { L: c, R: c }, o = {};
    for (const sd of ['L', 'R']) { const m = sides[sd]; if (!made.has(m)) made.set(m, buildClip(id, nm, m)); o[sd] = made.get(m); }
    if (o.L && o.R) A[nm] = o;
  }
  if (A.cH && !A.lau) A.lau = A.cH;   // el LANZADOR (M + H) usa la animación del gancho
  if (Object.keys(A).length) SPR[id].A = A;
}
function animAlt(cv) { let r = ALT_A.get(cv); if (!r) { r = mkCanvas(cv.width, cv.height); const x = r.getContext('2d'); try { x.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} x.drawImage(cv, 0, 0); ALT_A.set(cv, r); } return r; }
function animLit(cv) { if (!STAGE_LT) return cv; let r = LIT_A.get(cv); if (!r) LIT_A.set(cv, r = lightCanvas(cv, STAGE_LT)); return r; }
function animWhite(cv) { let r = WHITE_A.get(cv); if (!r) { r = mkCanvas(cv.width, cv.height); const x = r.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, r.width, r.height); WHITE_A.set(cv, r); } return r; }
function clipLen(B, def) { const m = B.m; return Math.max(1, m.len || (m.dur ? m.dur.reduce((a, b) => a + b, 0) : m.fps ? Math.round(m.n * 60 / m.fps) : def || Math.round(m.n * 2.5))); }
function clipAt(B, t, loop, def) {   // cuadro del clip en el tick t desde su inicio
  const m = B.m, D = clipLen(B, def);
  if (loop) t = ((t % D) + D) % D; else if (t >= D) return m.n - 1; else if (t < 0) t = 0;
  if (m.dur) { const tot = m.dur.reduce((a, b) => a + b, 0) || 1; let acc = 0; t *= tot / D; for (let i = 0; i < m.n; i++) { acc += m.dur[i] || 0; if (t < acc) return i; } return m.n - 1; }
  return Math.min(m.n - 1, Math.floor(t * m.n / D));
}
function phaseIdx(B, p0, p1, u) {   // cuadro dentro de las fases [p0, p1) según el avance u (0..1)
  const s = B.ph, a = s[p0], b = s[p1]; if (b <= a) return Math.min(B.m.n - 1, a);
  return Math.min(b - 1, a + Math.floor(clamp(u, 0, .9999) * (b - a)));
}
function jumpClipName(A, dir) { const n = dir > 0 ? 'jumpF' : dir < 0 ? 'jumpB' : 'jumpN'; return A[n] ? n : A.jumpN ? 'jumpN' : null; }
function animPick(f, sim) {   // una sola vez por tick de simulación (la sombra reutiliza el resultado)
  const S = SPR[f.id], A = S && S.A; if (!A) return null;
  let a = AST.get(f); if (!a) AST.set(f, a = { cur: null, sub: '', t0: 0, tl: -1, key: '', res: null, dir: 0, v0: 20, lt0: 0, lN: 3, rt0: 0, ps: '', low: false, fromCrouch: false });
  const key = f.t + '|' + f.state + '|' + f.facing; if (a.key === key) return a.res;
  a.key = key; a.o = sim ? (f === sim.p1 ? sim.p2 : sim.p1) : null; a.res = animStep(f, A, a); a.ps = f.state; return a.res;
}
function animStep(f, A, a) {
  const st = f.state, now = f.t, F = animFeel(f.id), side = f.facing === -1 ? 'L' : 'R';
  if (now < a.tl) { a.cur = null; a.sub = ''; } a.tl = now;   // ronda nueva
  const out = (nm, i) => ({ B: A[typeof blinkClip === 'function' ? blinkClip(f, A, nm) : nm][side], i });   // PULIDO: parpadeo (la misma hoja con los párpados cerrados, js/pulido.js)
  if (A.always) return out('always', 0);   // modelo único (Llamato): la misma imagen en todos los estados
  const walkSt = s => s === 'idle' || s === 'walk';
  if (A.midPose && walkSt(st)) {   // entre quieto (brazo abajo) y caminar: pose intermedia con el brazo al frente
    if (walkSt(a.ps) && a.ps !== st) a.mt = now; else if (!walkSt(a.ps)) a.mt = -999;
    if (now >= a.mt && now - a.mt < 9) { a.cur = null; return out('midPose', 0); }
  }
  const start = (nm, t0) => { a.cur = nm; a.t0 = t0; a.sub = ''; };
  const wasLow = a.low; a.low = false;
  if (st === 'block' && f.crouch && A.crouchBlock) { start('crouchBlock', now); a.low = true; return out('crouchBlock', 0); }   // guardia agachada
  if (st === 'block' && !f.crouch && A.block) { start('block', now); return out('block', 0); }   // guardia de pie con su propio arte
  if (st === 'idle') {
    const o = a.o;   // mira al rival: arriba si salta, abajo si está agachado y cerca
    if (o && A.lookUp && o.y < GROUND - 40) { a.cur = null; return out('lookUp', 0); }
    if (o && A.lookDown && o.crouch && Math.abs(o.x - f.x) < 330) { a.cur = null; return out('lookDown', 0); }
    if (isJumpClip(a.cur) && (a.sub === 'land' || a.sub === 'rec') && A[a.cur]) {   // aterrizaje → idle: recuperación (fase 12)
      if (a.sub !== 'rec') { a.sub = 'rec'; a.rt0 = now; }
      const B = A[a.cur][side], el = now - a.rt0;
      if (el < F.recover) return out(a.cur, phaseIdx(B, 11, 12, el / F.recover));
    }
    if ((a.cur === 'crouchIdle' || a.cur === 'crouchIn' || a.cur === 'crouchOut') && A.crouchOut) {   // agachado → de pie
      if (a.cur !== 'crouchOut') { const u = a.cur === 'crouchIn' ? clamp((now - a.t0) / F.crouchIn, 0, 1) : 1; start('crouchOut', now - Math.round((1 - u) * F.crouchOut)); }
      const el = now - a.t0; if (el < F.crouchOut) return out('crouchOut', clipAt(A.crouchOut[side], el, false, F.crouchOut));
    }
    if (!A.idle) { a.cur = null; return null; }
    if (a.cur !== 'idle') start('idle', now);
    const B = A.idle[side], i = clipAt(B, now + f.side * 37, true, Math.round(B.m.n * 60 / F.idleFps)), r = out('idle', i);
    if (A.blink && F.blinkEvery) {   // parpadeo encima del idle, siguiendo la cabeza
      const Bb = A.blink[side], bl = clipLen(Bb, Math.round(Bb.m.n * 2)), p = (now + f.side * 53) % F.blinkEvery;
      if (p < bl) { const tr = Bb.m.track && Bb.m.track[i]; r.bl = Bb; r.bi = clipAt(Bb, p, false, bl); r.bx = tr ? tr[0] : 0; r.by = tr ? tr[1] : 0; }
    }
    return r;
  }
  if (st === 'crouch') {
    if (!A.crouchIn && !A.crouchIdle) { a.cur = null; return null; }
    if (a.cur === 'crouchOut') { const u = clamp((now - a.t0) / F.crouchOut, 0, 1); start('crouchIn', now - Math.round((1 - u) * F.crouchIn)); }
    else if (isJumpClip(a.cur) && (a.sub === 'land' || a.sub === 'rec')) start('crouchIn', now - Math.round(F.crouchIn * .5));   // aterrizaje → agachado
    else if (a.cur !== 'crouchIn' && a.cur !== 'crouchIdle') { if (wasLow && A.crouchIdle) start('crouchIdle', now); else start('crouchIn', now); }   // tras golpe o guardia agachado: sigue abajo
    if (a.cur === 'crouchIn') {
      const el = now - a.t0;
      if (A.crouchIn && el < F.crouchIn) return out('crouchIn', clipAt(A.crouchIn[side], el, false, F.crouchIn));
      if (!A.crouchIdle) return out('crouchIn', A.crouchIn[side].m.n - 1);
      start('crouchIdle', a.t0 + (A.crouchIn ? F.crouchIn : 0));
    }
    const B = A.crouchIdle[side]; return out('crouchIdle', clipAt(B, now - a.t0, true, Math.round(B.m.n * 60 / F.crouchFps)));
  }
  if (st === 'jump' && A.jumpPose) { if (a.ps !== 'jump') a.nj = Math.abs(f.vx) < .5; if (a.nj) { a.cur = null; return out('jumpPose', 0); } }   // salto NEUTRAL (vertical) con su propio arte
  if (st === 'prejump') {
    const I = f.I, fwd = I && (f.facing === 1 ? I.right : I.left), back = I && (f.facing === 1 ? I.left : I.right);
    const nm = jumpClipName(A, fwd ? 1 : back ? -1 : 0); if (!nm) { a.cur = null; return null; }
    if (!isJumpClip(a.cur) || a.sub !== 'pre') { a.fromCrouch = a.cur === 'crouchIdle' || a.cur === 'crouchIn' || a.ps === 'crouch'; a.sub = 'pre'; }
    a.cur = nm; return out(nm, phaseIdx(A[nm][side], a.fromCrouch ? 1 : 0, 2, (3 - f.st) / 3));   // agachado → salto: sin repetir la anticipación
  }
  if (st === 'jump') {
    if (!isJumpClip(a.cur) || a.sub !== 'air') {   // despegue: la dirección sale de la velocidad real (adelante / atrás / neutral)
      a.sub = 'air'; a.dir = Math.sign(Math.round(f.vx * f.facing * 10)); a.v0 = Math.max(4, Math.abs(f.vy), Math.abs((f.ch.jumpV || 20) * (typeof JUMP_K !== 'undefined' ? JUMP_K : 1)));
    }
    const nm = jumpClipName(A, a.dir); if (!nm) { a.cur = null; return null; }
    a.cur = nm; const B = A[nm][side], v0 = a.v0, vy = f.vy;
    if (vy < 0) {
      const u = 1 - (-vy) / v0;   // 0 al despegar → 1 en la cima
      if (u < .12) return out(nm, phaseIdx(B, 2, 3, u / .12));
      if (u < .42) return out(nm, phaseIdx(B, 3, 4, (u - .12) / .3));
      if (u < .72) return out(nm, phaseIdx(B, 4, 5, (u - .42) / .3));
      if (u < .9) return out(nm, phaseIdx(B, 5, 6, (u - .72) / .18));
      return out(nm, phaseIdx(B, 6, 7, (u - .9) / .2));
    }
    const tg = (-vy + Math.sqrt(vy * vy + 2 * GRAV * Math.max(0, GROUND - f.y))) / GRAV;   // ticks hasta tocar el suelo
    if (tg <= 6) return out(nm, phaseIdx(B, 8, 9, 1 - tg / 6));
    const d = vy / v0;
    if (d < .1) return out(nm, phaseIdx(B, 6, 7, .5 + d * 5));
    return out(nm, phaseIdx(B, 7, 8, (d - .1) / .65));
  }
  if (st === 'land') {   // contacto + absorción mientras dura el aterrizaje del juego
    const nm = isJumpClip(a.cur) && A[a.cur] ? a.cur : jumpClipName(A, 0); if (!nm) { a.cur = null; return null; }
    if (a.cur !== nm || a.sub !== 'land') { a.cur = nm; a.sub = 'land'; a.lt0 = now; a.lN = Math.max(2, (f.landRc || 1) + 1); }
    const B = A[nm][side], el = now - a.lt0;
    return out(nm, el < 1 ? phaseIdx(B, 9, 10, 0) : phaseIdx(B, 10, 11, (el - 1) / Math.max(1, a.lN - 1)));
  }
  if (st === 'throwing' && f.cgT && f.grabMove && A[f.grabMove.id] && A[f.grabMove.id][side].m.cg) {   // agarre de comando: cuadros según el tiempo del agarre
    const B = A[f.grabMove.id][side], T = f.cgT - 1; let i = B.m.cg[0][1];
    for (const [t0, fi] of B.m.cg) if (T >= t0) i = fi;
    a.cur = f.grabMove.id; a.sub = ''; return out(f.grabMove.id, Math.min(B.m.n - 1, i));
  }
  if (st === 'attack' && f.move && f.move.id === 'sH' && A.draw1 && f.mf <= f.move.st) {   // puño fuerte: lleva la mano atrás y agarra la espada
    a.cur = 'sH'; a.sub = ''; return out(f.mf <= f.move.st * .45 ? 'draw1' : 'draw2', 0);
  }
  if (st === 'attack' && f.move && A[f.move.id] && A[f.move.id][side].m.cg) {   // intento de agarre: se estira y, si falla, vuelve a la guardia
    const m = f.move, k = f.mf, st0 = Math.max(1, m.st), ac = Math.max(1, m.ac || 1);
    a.cur = m.id; a.sub = '';
    if (k <= st0) return out(m.id, Math.min(1, Math.floor(k / st0 * 2)));
    if (k <= st0 + ac) return out(m.id, 2);
    const u = (k - st0 - ac) / Math.max(1, m.rc); return out(m.id, u < .5 ? 2 : u < .8 ? 1 : 0);
  }
  if (st === 'attack' && f.move && A[f.move.id]) {   // golpe animado: arranque → activo → recuperación con los cuadros del clip
    const m = f.move, B = A[m.id][side], h = B.m.hit || [0, Math.floor(B.m.n / 2), B.m.n - 1], k = f.mf, st0 = Math.max(1, m.st), ac = Math.max(1, m.ac || 1);
    a.cur = m.id; a.sub = '';
    if (k <= st0) return out(m.id, Math.min(h[1] - 1, h[0] + Math.floor(k / st0 * (h[1] - h[0]))));
    if (k <= st0 + ac) return out(m.id, Math.min(h[2] - 1, h[1] + Math.floor((k - st0 - 1) / ac * (h[2] - h[1]))));
    const r0 = Math.max(h[1], h[2] - 1);   // recuperación: el brazo sigue estirado un momento y luego vuelve a la guardia
    return out(m.id, Math.min(B.m.n - 1, r0 + Math.floor((k - st0 - ac) / Math.max(1, m.rc) * (B.m.n - r0))));
  }
  if (typeof animExtra === 'function') { const x = animExtra(f, A, a, out, wasLow); if (x !== undefined) return x; }   // PULIDO: recibir golpes, caer, levantarse, caminar, correr… con hojas propias si el personaje las trae (js/pulido.js)
  if (st === 'walk') { a.cur = 'walk'; a.sub = ''; return null; }
  a.cur = null; a.sub = ''; a.low = !!(f.crouch || (f.move && f.move.crouch));   // ataques, golpes, guardia…: la pose actual del juego
  return null;
}
function drawAnimFrame(f, B, i, alpha = 1, ox = 0, oy = 0, white = false) {
  const m = B.m, fr = B.fr[i]; if (!fr) return;
  let im = white === 'blue' ? blueOf(animWhite(fr)) : white ? animWhite(fr) : f.alt ? animAlt(fr) : fr; if (!white && !SHADOW_PASS && SPRL[f.id]) im = animLit(im);
  const k = f.h / m.figH, fs = m.fh / im.height;
  ctx.save(); ctx.imageSmoothingEnabled = AA(); ctx.globalAlpha = alpha; ctx.translate(f.x, f.y);
  ctx.scale(f.facing * m.face * k * fs * (f.ch.stretchW || 1), k * fs); ctx.drawImage(im, (ox - m.ax) / fs, (oy - m.ay) / fs); ctx.restore();
}
/* silueta azul (para el destello del parry): la blanca teñida, guardada para no rehacerla */
const PRING_LEN = 30, PGLOW_LEN = 24, BLUE_SIL = new WeakMap();
function blueOf(w) {
  if (!w || !w.width) return w; let b = BLUE_SIL.get(w); if (b) return b;
  b = mkCanvas(w.width, w.height); const x = b.getContext('2d'); x.drawImage(w, 0, 0); x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, 0, 0, w.height); g.addColorStop(0, '#9fe8ff'); g.addColorStop(1, '#2f7bff'); x.fillStyle = g; x.fillRect(0, 0, w.width, w.height);
  BLUE_SIL.set(w, b); return b;
}
function drawAnimPick(f, R, alpha = 1, white = false) {
  let ox = 0, oy = 0;
  if (R.shake || R.wy) {   // PULIDO: temblor al recibir el golpe (sigue durante la pausa del impacto) y saltito del dash atrás; vienen en píxeles del mundo
    const k = f.h / R.B.m.figH, tk = typeof FT !== 'undefined' && FT ? FT.tick : f.t;
    if (R.shake) ox = ((tk & 1) ? 1 : -1) * R.shake / k;
    if (R.wy) oy = R.wy / k;
  }
  drawAnimFrame(f, R.B, R.i, alpha, ox, oy, white);
  if (R.bl) drawAnimFrame(f, R.bl, R.bi, alpha, R.bx, R.by, white);
}
/* ---------- Luz del escenario sobre los luchadores ----------
   Se mide el color medio y el brillo del escenario y se crean copias "iluminadas" de los sprites:
   multiplicación por el tono ambiente (oscurece en escenarios oscuros) + resplandor del color dominante desde arriba. */
let SPRL = {}, LIGHT_ID = null;
const STAGE_LIGHT_FIX = {};   // ajustes manuales opcionales por escenario: { mul: [r,g,b], glow: [r,g,b], ga: 0..1 }
function stageLight(id) {
  if (STAGE_LIGHT_FIX[id]) return STAGE_LIGHT_FIX[id];
  const th = stageThumb(id, 160, 90), x = th.getContext('2d'), d = x.getImageData(0, 0, 160, 66).data;   // parte alta (sin el suelo)
  let r = 0, g = 0, b = 0, n = 0, hr = 0, hg = 0, hb = 0, hn = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    if (mx > 150 && mx - mn > 60) { hr += d[i]; hg += d[i + 1]; hb += d[i + 2]; hn++; }   // luces saturadas (neones, faroles)
  }
  r /= n; g /= n; b /= n;
  const L = .3 * r + .59 * g + .11 * b, dark = clamp(.5 + L / 260, .62, 1.02), mx = Math.max(r, g, b) || 1;
  const tint = [r / mx, g / mx, b / mx].map(v => clamp((.62 + .38 * v) * dark, 0, 1.05));
  let glow = hn > 30 ? [hr / hn, hg / hn, hb / hn] : [r, g, b];
  { const gm = Math.min(...glow), gM = Math.max(...glow) - gm * .7 || 1; glow = glow.map(v => clamp((v - gm * .7) / gM * 255, 0, 255)); }   // color de luz saturado
  const LIGHT_K = .5;   // intensidad de la luz del escenario sobre los luchadores (0 = nada, 1 = completa)
  return { mul: tint.map(v => Math.round((1 - LIGHT_K + LIGHT_K * Math.min(1, v)) * 255)), glow: glow.map(Math.round), ga: clamp(.35 + (hn / n) * 1.2, .35, .7) * LIGHT_K };
}
function lightCanvas(cv, Lt) {
  const c = mkCanvas(cv.width, cv.height), x = c.getContext('2d'); x.drawImage(cv, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${Lt.mul})`; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(cv, 0, 0);   // conserva la silueta original
  x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, `rgba(${Lt.glow},${Lt.ga})`); g.addColorStop(.6, `rgba(${Lt.glow},${Lt.ga * .45})`); g.addColorStop(1, `rgba(${Lt.glow},${Lt.ga * .15})`);
  x.fillStyle = g; x.globalCompositeOperation = 'soft-light'; x.fillRect(0, 0, c.width, c.height); x.fillRect(0, 0, c.width, c.height * .45);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(cv, 0, 0);
  return c;
}
let STAGE_LT = null, LIT_CANDY = new Map();
function litCandy(spr) {   // dulces iluminados con la luz del escenario (copia en caché)
  if (!STAGE_LT) return spr; let c = LIT_CANDY.get(spr); if (!c) { try { c = lightCanvas(spr, STAGE_LT); } catch (e) { c = spr; } LIT_CANDY.set(spr, c); } return c;
}
function applyStageLight(id) {
  if (LIGHT_ID === id) return; LIGHT_ID = id; SPRL = {}; LIT_CANDY = new Map(); STAGE_LT = null; LIT_A = new WeakMap();
  let Lt; try { Lt = stageLight(id); } catch (e) { return; } STAGE_LT = Lt;
  for (const k in SPR) {
    const S = SPR[k], o = Object.assign({}, S);
    for (const key of ['norm', 'alt']) if (S[key]) o[key] = lightCanvas(S[key], Lt);
    for (const key of ['run', 'runAlt', 'idle', 'idleAlt', 'walk', 'walkAlt', 'walkR', 'walkRAlt', 'crouch', 'crouchAlt', 'blink', 'blinkAlt']) if (S[key]) o[key] = S[key].map(c => lightCanvas(c, Lt));
    SPRL[k] = o;
  }
}
/* Fantasma de PHANTOM ARRAY: copia translúcida detrás del pistolero que repite sus movimientos con un leve retraso */
const GHOST_HIST = {};
function drawPhantom(f, sim) {
  const H = GHOST_HIST[f.side] || (GHOST_HIST[f.side] = []);
  H.push({ x: f.x, y: f.y, facing: f.facing }); if (H.length > 7) H.shift();
  if (!(f.phantom > 0)) return;
  const p = H[0], a = Math.min(1, f.phantom / 40) * (.5 + .08 * Math.sin(f.t * .3));
  const g = Object.assign(Object.create(Object.getPrototypeOf(f)), f, { x: p.x - p.facing * 90, y: p.y - 8, phantom: 0, flash: 0, hue: 0 });
  ctx.save(); ctx.globalAlpha = a; try { ctx.filter = 'grayscale(1) sepia(1) hue-rotate(220deg) saturate(3) brightness(1.15)'; } catch (e) {}
  drawFighter0(g, sim); ctx.restore();
}
let HEADLESS_CV = null;
/* ---------- SUGAR BLOCK: burbuja de 16 cuadros (sube 0-3, se mantiene 4-8, se apaga 9-15).
   El color sigue a la barra: turquesa → amarillo → rojo cuando está por romperse. ---------- */
const SB_TINT = {};
function sbSheet(col) {
  const im = IMG.fx_sblock; if (!im || !im.width) return null;
  if (col === 'c') return im;
  if (!SB_TINT[col]) { const c = mkCanvas(im.width, im.height), x = c.getContext('2d'); try { x.filter = col === 'y' ? 'hue-rotate(-125deg) saturate(1.6) brightness(1.05)' : 'hue-rotate(178deg) saturate(2.2)'; } catch (e) {} x.drawImage(im, 0, 0); SB_TINT[col] = c; }
  return SB_TINT[col];
}
const sbCol = r => r > .6 ? 'c' : r > .3 ? 'y' : 'r';
const SB_HOLD = [4, 5, 6, 7, 8, 7, 6, 5];
function drawSbFrame(col, fi, x, y, face, h, alpha = 1) {
  const im = sbSheet(col); if (!im) return;
  const cw = im.width / 8, chh = im.height / 2, k = h * 1.08 / 300;
  ctx.save(); ctx.globalAlpha = alpha * .62; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.translate(x, y);   // en HD (sin pixelar) y transparente
  ctx.scale(face * k, k);
  ctx.drawImage(im, (fi % 8) * cw, Math.floor(fi / 8) * chh, cw, chh, -286, -185, cw, chh); ctx.restore();
}
const sbPos = f => [f.x + f.facing * ((f.hw * .95 + (f.gap || 0)) + 12), f.y - f.h * .5];
function drawShield(f) {
  if (f.state !== 'shield') return;
  const t = f.sbT || 0, fi = (f.sbFlash || 0) > 0 ? 7 : t < 8 ? Math.floor(t / 2) : SB_HOLD[Math.floor((t - 8) / 4) % 8];
  const [x, y] = sbPos(f); drawSbFrame(sbCol((f.sbar || 0) / SB_MAX), fi, x, y, f.facing, f.h);
}
/* GOLPE FALLADO (whiff): tres chispas amarillas sobre la cabeza (copia vectorial del dibujo del usuario: nítida a cualquier tamaño) */
const WHIFF_RAYS = [[[4.5,12.5],[13,9.5],[15,13],[6,30.5],[3,29.5]], [[23,16.5],[30,24.5],[11.5,37],[10,36]], [[28,36],[27,42],[14,41.5],[14,40]]];
function drawWhiffMark(f) {
  const m = f.move; if (f.state !== 'attack' || !m || !m.rx || m.isSuper || f.didContact || f.gone) return;
  const k = f.mf - (m.st || 1) - (m.ac || 1); if (k <= 0) return;
  const sc = 1.9 * (1 + .45 * Math.max(0, 1 - k / 5));
  ctx.save(); ctx.translate(f.x + f.facing * f.h * .15, f.y - f.h * .93); ctx.scale(f.facing * sc, sc); ctx.translate(-4, -45);
  ctx.lineJoin = 'round';
  for (const r of WHIFF_RAYS) { vbPath(ctx, r); ctx.lineWidth = 4.4; ctx.strokeStyle = '#3a0f66'; ctx.stroke(); ctx.fillStyle = '#fcc70a'; ctx.fill(); }
  ctx.restore();
}
/* Tras ganar con el RAGING DRAGON, Llamato se queda de espaldas en su sitio (la misma imagen del corte) hasta que acaba la ronda */
function drawBackPose(f) {
  const bk = IMG.d_back, sk = IMG.d_skull, h = f.h * DEMON_POSE_H, w = h * bk.width / bk.height, x0 = f.x - w / 2, y0 = f.y - h + h * DEMON_POSE_FOOT;
  ctx.save(); if (f.hue) try { ctx.filter = `hue-rotate(${f.hue}deg) saturate(1.15)`; } catch (e) {}
  ctx.drawImage(bk, x0, y0, w, h);
  if (sk && sk.width && !SHADOW_PASS) {   // la calavera de la espalda sigue brillando
    const t = (typeof FT !== 'undefined' && FT ? FT.tick : 0) * .7, s = h / BACK_SKULL.h, cx = x0 + BACK_SKULL.x * s, cy = y0 + BACK_SKULL.y * s, dw = BACK_SKULL.w * s, dh = dw * 237 / 240;
    const idx = Math.floor(t / 3) % 9, k = idx <= 4 ? idx / 4 : (8 - idx) / 4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 150 * s * (.7 + .5 * k));
    gr.addColorStop(0, `rgba(255,90,230,${.55 * k})`); gr.addColorStop(1, 'rgba(255,90,230,0)'); ctx.fillStyle = gr; ctx.fillRect(cx - 160 * s, cy - 160 * s, 320 * s, 320 * s); ctx.restore();
    ctx.shadowColor = '#ff3fe0'; ctx.shadowBlur = 6 + 30 * k; ctx.drawImage(sk, idx * 240, 0, 240, 237, cx - dw / 2, cy - dh / 2, dw, dh);
  }
  ctx.restore();
}
const BACK_SKULL = { h: 1402, x: 581, y: 441, w: 199 };   // d_back3.png (1122x1402): centro y ancho de la calavera de la espalda
const DEMON_POSE_H = 1.05, DEMON_POSE_FOOT = .02;   // alto de la imagen respecto al luchador y cuánto baja bajo el piso
function drawFighter(f, sim) {   // colores 3 y 4: tinte al dibujar
  if (typeof FT !== 'undefined' && FT && FT.demonPose === f.side && IMG.d_back && IMG.d_back.width) return drawBackPose(f);
  if (typeof lungeDraw === 'function' && lungeDraw(f, sim)) return;   // PULIDO: paso hacia el rival al golpear, para que el puño o el pie lleguen de verdad (js/pulido.js)
  if (f.hopT > 0 && f.state === 'idle') {   // tras SUGAR IMPACT: saltitos como en la victoria
    f.state = 'win'; try { drawFighter(f, sim); } finally { f.state = 'idle'; } return;
  }
  if (f.stalk || f.aim) {   // FIESTALITY del pistolero: camina y apunta
    const keep = [f.state, f.move, f.mf, f.stalk, f.aim];
    if (f.stalk) f.state = 'walk'; else { f.state = 'attack'; f.move = f.moves.s1; f.mf = f.move.st + 1; }
    f.stalk = f.aim = false; try { drawFighter(f, sim); } finally { [f.state, f.move, f.mf, f.stalk, f.aim] = keep; } return;
  }
  if (f.headless) {   // sin cabeza: se recorta la parte de arriba
    const main = ctx, cv = main.canvas, T = main.getTransform();
    const off = HEADLESS_CV && HEADLESS_CV.width === cv.width && HEADLESS_CV.height === cv.height ? HEADLESS_CV : (HEADLESS_CV = mkCanvas(cv.width, cv.height));
    const ox = off.getContext('2d'); ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, off.width, off.height); ox.setTransform(T);
    f.headless = false; ctx = ox;
    try { drawFighter(f, sim); } finally { ctx = main; f.headless = true; }
    const p = T.transformPoint(new DOMPoint(f.x, f.y - f.h * .74)), sy = Math.max(0, Math.min(cv.height, Math.round(p.y)));
    main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(off, 0, sy, cv.width, cv.height - sy, 0, sy, cv.width, cv.height - sy); main.restore(); return;
  }
  if (f.ch.ammo) drawPhantom(f, sim);
  const sink = FOOT_SINK * clamp(1 - (GROUND - f.y) / 24, 0, 1);   // se hunde en el piso y sale suave al saltar
  if (!f.hue) { ctx.save(); ctx.translate(0, sink); try { drawFighter0(f, sim); } finally { ctx.restore(); } drawShield(f); return; }
  ctx.save(); ctx.translate(0, sink); try { ctx.filter = `hue-rotate(${f.hue}deg) saturate(1.15)`; } catch (e) {} try { drawFighter0(f, sim); } finally { ctx.restore(); }
  drawShield(f);
}
/* Agacharse (Karameru): cuadros 0-7 bajan, 8-15 suben. Avanza 1 cuadro por paso de la simulación. */
const CROUCH_A = new WeakMap();
function crouchFrame(f, sim) {
  let c = CROUCH_A.get(f); if (!c) CROUCH_A.set(f, c = { v: 0, up: false, fr: sim.frame });
  const down = f.state === 'crouch', calm = down || f.state === 'idle';
  const steps = Math.max(0, Math.min(4, sim.frame - c.fr)); c.fr = sim.frame;
  if (!calm) { c.v = 0; c.up = false; return -1; }
  for (let i = 0; i < steps; i++) { if (down) { c.up = false; c.v = Math.min(7, c.v + 1); } else if (c.v > 0) { c.up = true; c.v--; } }
  if (down) return c.v;
  return c.v > 0 ? 15 - c.v : -1;
}
/* Sombra con la forma del personaje: se dibuja su silueta en negro, aplastada sobre el piso desde los pies
   e inclinada según de dónde viene la luz del escenario y hacia dónde se mueve. */
let SHADOW_PASS = false, SHADOW_CV = null; const LIGHT_DIR = {}, SH_SKEW = new WeakMap();
function stageLightDir(id) {   // -1..1: de qué lado viene la luz (centro de brillo de la parte alta del fondo)
  if (LIGHT_DIR[id] != null) return LIGHT_DIR[id];
  try {
    const th = stageThumb(id, 160, 90), d = th.getContext('2d').getImageData(0, 0, 160, 60).data; let sw = 0, sx = 0;
    for (let i = 0; i < d.length; i += 4) { const L = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], w = L * L; sw += w; sx += w * ((i / 4) % 160); }
    return (LIGHT_DIR[id] = clamp((sx / sw / 160 - .5) * 6, -1, 1));
  } catch (e) { return (LIGHT_DIR[id] = .4); }
}
function drawFighterBodyOnly(f, sim, S, P) {   // solo la figura (para la sombra), sin efectos
  const AN = animPick(f, sim), cf = !AN && S.crouch ? crouchFrame(f, sim) : -1;
  if (AN) drawAnimPick(f, AN);
  else if (cf >= 0) drawSheetFrame(f, S, 'crouch', 0, 0, 1, null, false, cf);
  else if ((f.state === 'run' || f.state === 'dash') && S.run) drawSheetFrame(f, S, 'run', P.dy, f.state === 'dash' ? .06 : 0);
  else if (f.state === 'idle' && S.idle) drawSheetFrame(f, S, 'idle');
  else if (f.state === 'walk' && S.walk && !f.crouch) { const wi = sheetWalkIdx(f, sim); drawSheetFrame(f, S, 'walk', wi.back ? 2 : 0, wi.back ? -.035 : 0, 1, null, false, wi.i); }
  else drawBody(f, f.x, f.y, P, S.norm, 1);
}
/* Bufanda de Karameru: dos puntas rojas que salen de la nuca hacia atrás.
   Quieta (caída suave) siempre, y ondea solo cuando camina hacia atrás. */
const SCARF = new WeakMap();
function drawScarf(f, P, w) {
  if (!['idle', 'walk', 'block', 'land'].includes(f.state) || f.crouch) return;
  const back = f.state === 'walk' && f.vx * f.facing < 0;
  let st = SCARF.get(f); if (!st) SCARF.set(f, st = { ph: 0, amp: 0 });
  st.amp += ((back ? 1 : 0) - st.amp) * .12; if (back) st.ph += .32;
  const dir = -f.facing, ax = f.x + P.dx * f.facing - f.facing * .11 * w, ay = f.y + P.dy - f.h * .675;
  const tail = (len, wid, drop, phOff, col) => {
    const N = 12, top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = ax + dir * len * u, wave = Math.sin(st.ph - u * 4.2 + phOff) * st.amp * 16 * u;
      const y = ay + drop * u * u + wave + (1 - st.amp) * Math.sin(u * 3) * 3, hw = wid * (1 - u * .55) / 2;
      top.push([x, y - hw]); bot.push([x, y + hw]);
    }
    ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    const e = top[N], eb = bot[N]; ctx.lineTo(e[0] + dir * 10, (e[1] + eb[1]) / 2 + 6);   // punta en pico
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#2a0610'; ctx.stroke();
    ctx.beginPath(); top.slice(1, N).forEach(([x, y], i) => i ? ctx.lineTo(x, y + 3) : ctx.moveTo(x, y + 3)); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,140,140,.55)'; ctx.stroke();
  };
  ctx.save(); ctx.lineJoin = 'round';
  if (f.alt) { try { ctx.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} }
  tail(f.h * .3, f.h * .055, f.h * .07, 1.3, '#b9141d');
  tail(f.h * .4, f.h * .07, f.h * .02, 0, '#e3232b');
  ctx.restore();
}
/* Lienzos de trabajo por luchador (sombra, aura, lectura de pies). Se reutilizan: solo crecen, nunca se recrean cada cuadro. */
const FCV = new WeakMap();
function fcv(f, key, w, h, read) {
  let o = FCV.get(f); if (!o) FCV.set(f, o = {});
  let c = o[key];
  if (!c || c.width < w || c.height < h) {
    c = o[key] = mkCanvas(Math.max(w, c ? c.width : 0, 8), Math.max(h, c ? c.height : 0, 8));
    c.g = c.getContext('2d', read ? { willReadFrequently: true } : undefined);
  }
  return c;
}
/* Dibuja la silueta del luchador (solo su figura) en el lienzo c, recortada a la caja de pantalla [bx, by, bw, bh] y a escala k.
   Cuanto más chica la k, más barato (y más suave al estirarlo después). */
function silhouette(f, sim, T, c, k, bx, by, bw, bh) {
  const ox = c.g, W = Math.ceil(bw * k), H = Math.ceil(bh * k);
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalCompositeOperation = 'source-over'; ox.globalAlpha = 1; ox.clearRect(0, 0, W + 2, H + 2);
  ox.setTransform(k, 0, 0, k, -bx * k, -by * k); ox.transform(T.a, T.b, T.c, T.d, T.e, T.f);
  const main = ctx; SHADOW_PASS = true; ctx = ox; try { drawFighter0(f, sim); } finally { ctx = main; SHADOW_PASS = false; }
  ox.setTransform(1, 0, 0, 1, 0, 0);
  return [W, H];
}
/* Caja de pantalla que cubre al luchador con sus golpes estirados (para no trabajar sobre toda la pantalla) */
function fighterBox(f, T) {
  const sc = Math.abs(T.a) || 1, p = T.transformPoint(new DOMPoint(f.x, f.y)), hw = f.h * 1.05 * sc;
  return [Math.floor(p.x - hw), Math.floor(p.y - f.h * 1.4 * sc), Math.ceil(hw * 2), Math.ceil(f.h * 1.5 * sc)];
}
/* Blob suave bajo un punto (sustituye a los filtros de desenfoque, que son caros) */
function softBlob(c, x, y, rx, ry, col, a) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx); c.globalAlpha = a;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(.55, col); g.addColorStop(1, 'rgba(5,0,12,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore();
}
function drawShadow(f, sim, w) {
  const mode = SET.shadows || 'full'; if (mode === 'off') return;
  const main = ctx, T = main.getTransform(), air = Math.max(0, GROUND - f.y), fade = Math.max(0, 1 - air / 360);
  if (fade <= 0) return;
  const G0 = T.transformPoint(new DOMPoint(f.x, GROUND)).y, sx = T.transformPoint(new DOMPoint(f.x, GROUND)).x, sc = Math.abs(T.a) || 1;
  if (mode === 'simple') {   // sombra simple: una mancha bajo los pies (lo más barato)
    main.save(); main.setTransform(1, 0, 0, 1, 0, 0);
    softBlob(main, sx, G0, f.h * .3 * sc * (1 - air / 900), f.h * .045 * sc, '#06000c', .5 * fade);
    main.restore(); return;
  }
  // silueta a media resolución, solo en la caja del luchador; al estirarla con suavizado queda difuminada sin filtro
  const [bx, by, bw, bh] = fighterBox(f, T), K = .5, c = fcv(f, 'sh', Math.ceil(bw * K) + 2, Math.ceil(bh * K) + 2);
  const [W, H] = silhouette(f, sim, T, c, K, bx, by, bw, bh);
  const ox = c.g; ox.globalCompositeOperation = 'source-in'; ox.fillStyle = '#06000c'; ox.fillRect(0, 0, W, H); ox.globalCompositeOperation = 'source-over';
  // inclinación: la luz del escenario viene del fondo, la sombra cae hacia delante, apenas ladeada según la luz y el movimiento
  const ld = stageLightDir(FT && FT.cfg ? G.stage : 'hall');
  const tgt = -ld * .35 - clamp(f.vx, -14, 14) * .012;
  let sk = SH_SKEW.get(f); sk = sk == null ? tgt : sk + (tgt - sk) * .12; SH_SKEW.set(f, sk);
  const k = .13, ft = scanFeet(f, sim, T, G0, air), lift = ft.lift * sc * Math.max(0, 1 - air / 40);
  // aplastada hacia abajo desde la línea de los pies y subida hasta la suela del pie de atrás: los dos pies quedan pegados a su sombra
  main.save(); main.setTransform(1, 0, sk, -k, -sk * G0, G0 * (1 + k) - lift); main.globalAlpha = .42 * fade;
  main.imageSmoothingEnabled = true; main.drawImage(c, 0, 0, W, H, bx, by, W / K, H / K); main.restore();
  const ca = Math.max(0, 1 - air / 70); if (ca <= 0 || !ft.segs.length) return;   // marca de contacto justo bajo cada suela
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0);
  for (const [al, kw, ry] of [[.4, 1.15, 8], [.6, .85, 3.5]])
    for (const [a0, a1, b] of ft.segs) {
      const xa = sx + a0 * sc, xb = sx + a1 * sc;
      softBlob(main, (xa + xb) / 2, G0 + b * sc, Math.max(5, (xb - xa) * .5 * kw), ry * sc, '#05000c', al * ca);
    }
  main.restore();
}
/* Pies reales del cuadro que se está dibujando (de la silueta de la sombra): tramos de suela y su altura.
   Se lee una franja chica cerca del piso cada 3 dibujos (o al cambiar de estado); solo visual. */
const FEET_SCAN = new WeakMap();
/* Pies sin leer la pantalla: con el modelo único (drawBody) se calculan del borde inferior de la imagen, ya medido una vez.
   Leer píxeles del lienzo (getImageData) en cada cuadro frena el dibujo (espera a la tarjeta gráfica) y tiraba los FPS. */
function spriteBottom(img) {
  const p = cpuProxy(img); if (p.bot) return p;
  const W = p.width, H = p.height, d = p.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, bot = new Int16Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) if (d[(y * W + x) * 4 + 3] > 70) { bot[x] = y; break; }
  p.bot = bot; return p;
}
function feetFromBody(f, c) {
  const S = BODY_S.get(f) || SPR[f.id]; if (!S || !S.norm) return false;
  if (SPR[f.id] && SPR[f.id].A) return false;   // personajes con animación por cuadros: método de siempre
  const P = pose(f), p = spriteBottom(S.norm), W = p.width, H = p.height, bot = p.bot;
  const w = f.h * S.w / S.h * (f.ch.stretchW || 1), flip = f.facing * (S.face || f.ch.bodyFace), d = P.def ? P.def(.995) : { dx: 0, sy: 1 }, kx = d.sx || 1;
  const fw = (f.ch.bodyFace || 1), lc = (S.legC || .5) * w, x0 = -w / 2 + (P.def ? lc * (1 - kx) + d.dx * fw : 0), cw = w * kx / W;
  const lim = f.h * .085, minW = f.h * .06, jump = Math.max(3, f.h * .02), rowH = f.h * P.sy / H, segs = [];
  let s0 = -1, lo = 0;
  const hAt = x => bot[x] < 0 ? Infinity : (H - 1 - bot[x]) * rowH;   // altura de la suela sobre el borde de abajo
  for (let x = 0; x <= W; x++) {
    const h = x < W ? hAt(x) : Infinity, ok = h <= lim;
    if (ok && s0 >= 0 && Math.abs(h - hAt(x - 1)) > jump) { if ((x - s0) * cw >= minW) segs.push([s0, x, lo]); s0 = -1; }
    if (ok && s0 < 0) { s0 = x; lo = h; } else if (ok) lo = Math.min(lo, h);
    if (!ok && s0 >= 0) { if ((x - s0) * cw >= minW) segs.push([s0, x, lo]); s0 = -1; }
  }
  const sx = flip * P.sx, off = P.dx * f.facing;
  c.segs = segs.map(([a, b, l]) => { const xa = off + sx * (x0 + a * cw), xb = off + sx * (x0 + b * cw); return [Math.min(xa, xb), Math.max(xa, xb), -(l) + P.dy]; });
  const hi = c.segs.length ? -Math.min(...c.segs.map(q => q[2])) : 0, lowest = c.segs.length ? -Math.max(...c.segs.map(q => q[2])) : 0;
  c.lift = c.lift + (clamp(hi - lowest, 0, f.h * .07) - c.lift) * .6;
  return true;
}
function scanFeet(f, sim, T, G0, air) {
  let c = FEET_SCAN.get(f);
  if (!(SPR[f.id] && SPR[f.id].A)) { if (!c) FEET_SCAN.set(f, c = { st: f.state, fc: f.facing, n: 0, segs: [], lift: 0 }); try { if (feetFromBody(f, c)) return c; } catch (e) {} }
  if (c && c.st === f.state && c.fc === f.facing && ++c.n % 3) return c;
  c = { st: f.state, fc: f.facing, n: 0, segs: [], lift: c ? c.lift : 0 };
  FEET_SCAN.set(f, c);
  try {
    // solo se dibuja la franja de los pies en un lienzo chico de CPU (willReadFrequently): leerla no frena a la tarjeta gráfica
    const sc = Math.abs(T.a) || 1, sx = T.transformPoint(new DOMPoint(f.x, GROUND)).x, top = G0 - air * sc;
    const hw = f.h * .8 * sc, band = f.h * .14 * sc;
    const x0 = Math.floor(sx - hw), x1 = Math.ceil(sx + hw), y0 = Math.floor(top - band), y1 = Math.ceil(top + 3);
    if (x1 - x0 < 8 || y1 - y0 < 4) return c;
    const W = x1 - x0, H = y1 - y0, cv = fcv(f, 'feet', W, H, true);
    silhouette(f, sim, T, cv, 1, x0, y0, W, H);
    const d = cv.g.getImageData(0, 0, W, H).data, bot = new Int16Array(W).fill(-1);
    for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) if (d[(y * W + x) * 4 + 3] > 70) { bot[x] = y; break; }
    const lim = f.h * .085 * sc, minW = f.h * .06 * sc, jump = Math.max(3, f.h * .02 * sc), segs = [];
    let s0 = -1, lo = 0;
    for (let x = 0; x <= W; x++) {
      const b = x < W ? bot[x] : -1, ok = b >= 0 && (top - (y0 + b + 1)) <= lim;
      if (ok && s0 >= 0 && Math.abs(b - bot[x - 1]) > jump) { if (x - s0 >= minW) segs.push([s0, x, lo]); s0 = -1; }
      if (ok && s0 < 0) { s0 = x; lo = b; } else if (ok) lo = Math.max(lo, b);
      if (!ok && s0 >= 0) { if (x - s0 >= minW) segs.push([s0, x, lo]); s0 = -1; }
    }
    // pasa a medidas del mundo, relativas al centro del personaje y a la línea del piso (sin la altura del salto)
    c.segs = segs.map(([a, b, l]) => [(x0 + a - sx) / sc, (x0 + b - sx) / sc, (y0 + l + 1 - top) / sc]);
    const hi = c.segs.length ? -Math.min(...c.segs.map(q => q[2])) : 0, lowest = c.segs.length ? -Math.max(...c.segs.map(q => q[2])) : 0;
    const tgt = clamp(hi - lowest, 0, f.h * .07);   // cuánto más arriba está la suela del pie de atrás
    c.lift = c.lift + (tgt - c.lift) * .6;
  } catch (e) {}
  return c;
}
/* FIESTALITY de Karameru: primer plano de los sellos 1 · 2 · 3 sobre fondo negro con galaxia azul */
let SEAL_GAL = null;
function sealGalaxy() {
  if (SEAL_GAL) return SEAL_GAL;
  const c = mkCanvas(1600, 1000), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 1000);
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) {   // nubes de nebulosa azul
    const cx = 800 + (r() - .5) * 1100, cy = 500 + (r() - .5) * 600, rr = 160 + r() * 340, g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
    const col = r() < .7 ? '40,90,255' : '20,180,255'; g.addColorStop(0, `rgba(${col},${.18 + r() * .2})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 1600, 1000);
  }
  for (let i = 0; i < 900; i++) { const a = r(), s = a > .985 ? 2.6 : a > .9 ? 1.6 : 1; x.fillStyle = `rgba(${200 + r() * 55 | 0},${215 + r() * 40 | 0},255,${.4 + r() * .6})`; x.fillRect(r() * 1600, r() * 1000, s, s); }
  return (SEAL_GAL = c);
}
function drawSealCloseup(sim) {
  const w = sim.winner; if (sim.phase !== 'pinality' || !w || !w.ch.seals || sim.sealT0 == null) return;
  const T = sim.phaseT - sim.sealT0; if (T < 0 || T >= 96) return; const n = T < 25 ? 0 : T < 43 ? 1 : 2, lt = T - [8, 25, 43][n], im = IMG[w.ch.seals[n]];
  const bgA = Math.min(1, T / 4, (96 - T) / 4);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = bgA;
  const G = sealGalaxy(), dr = T * .6; ctx.drawImage(G, 160 - dr, 140 - dr * .4, 1280, 720, 0, 0, 1280, 720);
  if (im && im.width) {
    const al = n === 2 ? Math.min(1, Math.max(0, lt) / 3, (96 - T) / 4) : Math.max(0, Math.min(1, lt / 3, (17 - lt) / 3));
    const z = 1 + Math.max(0, lt) * .004, h = 1250 * z, ww = h * im.width / im.height;   // primer plano: cabeza y manos
    ctx.globalAlpha = al * bgA; ctx.drawImage(im, 640 - ww / 2, 330 - h * .36, ww, h);
  }
  ctx.restore();
}
/* REMOLINO DE KATANA (Karameru, puño fuerte en el aire): la katana da una vuelta horizontal completa alrededor
   del cuerpo durante los cuadros activos, con estela azul. Solo visual: lee f.move / f.mf de la sim, nunca escribe.
   La mitad de la vuelta que pasa por detrás se dibuja antes del cuerpo y la de delante, después. */
const WHIRL_A0 = -.35;
function whirlAngle(f) {
  const m = f.move; if (!m || !m.spinSword || f.state !== 'attack') return null;
  const k = f.mf - m.st; if (k <= 0) return null;
  return WHIRL_A0 + Math.PI * 2 * Math.min(1, k / Math.max(1, m.ac || 1));
}
function drawWhirl(f, front) {
  const a = whirlAngle(f); if (a == null) return;
  const m = f.move, over = f.mf - m.st - (m.ac || 1), fade = over <= 0 ? 1 : Math.max(0, 1 - over / Math.max(1, m.rc || 1));
  if (fade <= 0) return;
  const R = f.h * .56, r = f.h * .15, cx = f.x, cy = f.y - f.h * .48;
  const pt = (an, rad) => [cx + f.facing * rad * Math.cos(an), cy + rad / R * r * Math.sin(an)];
  const isFront = an => Math.sin(an) >= 0;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (f.alt) { try { ctx.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {} }
  // estela: rebanadas del anillo entre el radio interno y la punta, más brillantes cerca de la hoja
  const tail = Math.min(2.4, a - WHIRL_A0), N = 18;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) {
    const b0 = a - tail * (1 - i / N), b1 = a - tail * (1 - (i + 1) / N);
    if (isFront((b0 + b1) / 2) !== front) continue;
    const q = (i + 1) / N, al = q * q * .75 * fade;
    const o0 = pt(b0, R), o1 = pt(b1, R * 1.02), i1 = pt(b1, R * .38), i0 = pt(b0, R * .38);
    ctx.fillStyle = `rgba(60,130,255,${al * .7})`;
    ctx.beginPath(); ctx.moveTo(...o0); ctx.lineTo(...o1); ctx.lineTo(...i1); ctx.lineTo(...i0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(110,180,255,${al * .8})`; ctx.lineWidth = 10 + 14 * q;
    ctx.beginPath(); ctx.moveTo(...o0); ctx.lineTo(...o1); ctx.stroke();
    ctx.strokeStyle = `rgba(225,245,255,${al})`; ctx.lineWidth = 4 + 7 * q;
    ctx.beginPath(); ctx.moveTo(...o0); ctx.lineTo(...o1); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // la katana: empuñadura, guarda y hoja apuntando hacia fuera
  if (isFront(a) === front && over <= 0 && !f.ch.swordSheet) {   // swordSheet: la hoja del golpe ya trae la espada en la mano (Karameru nuevo); queda solo la estela
    const h0 = pt(a, R * .06), g = pt(a, R * .24), tip = pt(a, R * 1.02);
    ctx.strokeStyle = '#1a0630'; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(...h0); ctx.lineTo(...tip); ctx.stroke();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(...h0); ctx.lineTo(...g); ctx.stroke();
    ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(...g); ctx.lineTo(...tip); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...g); ctx.lineTo(...tip); ctx.stroke();
    ctx.fillStyle = '#e0b030'; ctx.strokeStyle = '#1a0630'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g[0], g[1], 10, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
/* RITMO DE LA MÚSICA: cada pista de combate se analiza una vez (en segundo plano, a 11 kHz) y se guarda dónde caen sus golpes
   (bombo, caja…). Con el tiempo actual de la pista sabemos cuántos golpes van (n) y cuánto hace del último (pulse 1 → 0).
   Solo visual: nunca toca la simulación. Sin música (o mientras se analiza) se usa el reloj de frames. */
const BEATMAP = {};
const BEAT_FPS = 11025 / 128;
function beatMapLoad(k) {
  if (!k || k === 'crowd' || BEATMAP[k] !== undefined || typeof OfflineAudioContext === 'undefined' || !TRACK_SRC[k]) return;
  BEATMAP[k] = null;
  fetch(TRACK_SRC[k]).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 11025).decodeAudioData(b)).then(ab => {
    const d = ab.getChannelData(0), hop = 128, n = Math.floor(d.length / hop), on = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop, e = j + hop; j < e; j++) s += d[j] * d[j]; const l = Math.log(1e-6 + s); on[i] = i ? Math.max(0, l - prev) : 0; prev = l; }
    const W = Math.round(BEAT_FPS * .6), minGap = Math.round(BEAT_FPS * .22), cnt = new Uint16Array(n), at = new Float32Array(n);
    let sum = 0, c = 0, last = -1e9;
    for (let i = 0; i < Math.min(n, W); i++) sum += on[i];
    for (let i = 0; i < n; i++) {   // golpe = pico claro sobre la media local, con un mínimo de separación
      if (i + W < n) sum += on[i + W]; if (i - W - 1 >= 0) sum -= on[i - W - 1];
      const mean = sum / (Math.min(n - 1, i + W) - Math.max(0, i - W) + 1);
      const pk = on[i] > mean * 2.2 && on[i] > .6 && on[i] >= (on[i - 1] || 0) && on[i] >= (on[i + 1] || 0) && i - last >= minGap;
      if (pk) { last = i; c++; }
      cnt[i] = c; at[i] = last;
    }
    // energía de cada pico (~70 ms desde el golpe) → acento = el cuarto más fuerte de la canción; iv = segundos entre los dos últimos golpes
    const en = new Float32Array(n), acc = new Uint8Array(n), iv = new Float32Array(n), peaks = [];
    for (let i = 0; i < n; i++) if (at[i] === i) { let s = 0; const e = Math.min(d.length, (i + 6) * hop); for (let j = i * hop; j < e; j++) s += d[j] * d[j]; en[i] = s / Math.max(1, e - i * hop); peaks.push(en[i]); }
    const thr = peaks.sort((a, b) => a - b)[Math.floor(peaks.length * .75)] || Infinity;
    for (let i = 0, prevPk = -1; i < n; i++) { const p = at[i]; if (p >= 0) { acc[i] = en[p] >= thr ? 1 : 0; if (i === p) { iv[i] = prevPk >= 0 ? (i - prevPk) / BEAT_FPS : .5; prevPk = i; } else iv[i] = iv[i - 1]; } }
    BEATMAP[k] = { n, cnt, at, acc, iv };
  }).catch(() => {});
}
// { n: golpes desde el inicio, pulse: 1 justo en el golpe → 0 } o null si no hay música sonando
function musicBeat() {
  const k = curTrack, a = k && TRACKS[k];
  if (!a || a.paused || SET.musicVol <= 0) return null;
  beatMapLoad(k);
  const B = BEATMAP[k]; if (!B) return null;
  const i = Math.min(B.n - 1, Math.max(0, Math.floor(a.currentTime * BEAT_FPS)));
  const dt = (i - B.at[i]) / BEAT_FPS;
  return { n: B.cnt[i], pulse: dt < 0 ? 0 : Math.exp(-dt / .14), accent: !!B.acc[i], gap: B.iv[i] || .5 };
}
/* MODO INSULIN (35 % de vida o menos): aura piñatera. Detrás del cuerpo, capas de la silueta del luchador, cada una de un color
   de papel de piñata (rosa mexicano, amarillo, turquesa, naranja, verde limón, morado), más grandes y subiendo como llamas,
   y los colores saltan de capa en capa con cada golpe de la música (el aura late con ella). Delante, confeti de papel de china.
   Sin filtros de desenfoque: la silueta se dibuja a ¼ de resolución y se estira con suavizado. Solo visual: lee f.hp, nunca escribe en la sim. */
const PINATA_COLS = ['#ff3fa4', '#ffd21a', '#25d0ff', '#ff8a1a', '#8cff3a', '#b25bff'];
const rageOn = f => !f.gone && f.hp > 0 && f.hp <= (typeof RAGE_HP !== 'undefined' ? RAGE_HP : 250) && !['ko', 'down', 'thrown'].includes(f.state);
const frac = v => v - Math.floor(v);
function drawRageAura(f, sim, front) {
  if (!rageOn(f)) return;
  const main = ctx, T = main.getTransform(), sc = Math.abs(T.a) || 1, t = f.t, low = SET.fxq === 'low';
  if (!front) {
    const [bx, by, bw, bh] = fighterBox(f, T), K = .25, m = fcv(f, 'rg', Math.ceil(bw * K) + 2, Math.ceil(bh * K) + 2);
    const [W, H] = silhouette(f, sim, T, m, K, bx, by, bw, bh);
    const foot = T.transformPoint(new DOMPoint(f.x, f.y)), midX = T.transformPoint(new DOMPoint(f.x, f.y - f.h * .5)).x;
    const L = low ? [[1.14, 14, .85], [1.3, 52, .6]] : [[1.1, 8, .85], [1.22, 34, .7], [1.35, 64, .55], [1.48, 96, .38]];   // [escala, cuánto sube, opacidad]: más piñatas hacia arriba y más visibles
    const mb = musicBeat(), bp = mb ? mb.pulse : 0;   // al ritmo de la música: color nuevo y latido en cada golpe
    const rot = mb ? mb.n : Math.floor(t / 6);
    main.save(); main.imageSmoothingEnabled = true;   // capas opacas (no se suman): cada color de papel se ve saturado
    // resplandor en el piso, del color de la capa de dentro
    main.setTransform(1, 0, 0, 1, 0, 0);
    softBlob(main, foot.x, foot.y, f.h * (.4 + .12 * bp) * sc, f.h * .07 * sc, PINATA_COLS[rot % 6], mb ? .28 + .3 * bp : .3 + .1 * Math.sin(t * .21));
    for (let j = L.length - 1; j >= 0; j--) {
      const tc = fcv(f, 'rg' + j, W + 2, H + 2), x = tc.g;   // capa teñida de un color de piñata
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W + 2, H + 2); x.drawImage(m, 0, 0, W, H, 0, 0, W, H);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = PINATA_COLS[(rot + j * 2) % 6]; x.fillRect(0, 0, W, H);
      const [s0, up, al] = L[j], fl = Math.sin(t * .37 + j * 2.1) * .5 + Math.sin(t * .83 + j) * .5;
      const s = s0 + .03 * fl + .07 * bp * (j + 1) / L.length, dy = -(up + 10 * fl + 14 * bp) * sc, sw = 1 + .03 * Math.sin(t * .29 + j), dx = Math.sin(t * .23 + j * 1.7) * 6 * j * sc;
      main.globalAlpha = Math.min(1, al * (.8 + .2 * fl) * (mb ? .8 + .4 * bp : 1));
      main.setTransform(s * sw, 0, 0, s, midX * (1 - s * sw) + dx, foot.y * (1 - s) + dy);
      main.drawImage(tc, 0, 0, W, H, bx, by, W / K, H / K);
    }
    main.restore();
    return;
  }
  // confeti de papel de china delante del cuerpo: rectangulitos que suben girando
  main.save();
  const N = low ? 11 : 32, cyc = 54;   // confeti: más piezas
  for (let i = 0; i < N; i++) {
    const k = t + i * 29, u = (k % cyc) / cyc, seed = Math.floor(k / cyc) * 13 + i;
    const r1 = frac(Math.sin(seed * 12.9898) * 43758.5453), r2 = frac(Math.sin(seed * 78.233) * 12345.678);
    const x = f.x + (r1 - .5) * f.h * .6 + Math.sin(u * 7 + i) * 12, y = f.y - f.h * (.1 + r2 * .5) - u * f.h * .7;
    const a = Math.min(1, u * 6) * (1 - u), w = 9 + 6 * r2, h = 5 + 4 * r1, sp = Math.cos(u * 9 + i);
    main.globalAlpha = a; main.fillStyle = PINATA_COLS[(i + seed) % 6];
    main.setTransform(T); main.translate(x, y); main.rotate(u * 6 + i); main.scale(1, sp);
    main.fillRect(-w / 2, -h / 2, w, h);
  }
  main.restore();
}
/* Pies pegados al piso: el sprite se hunde unos píxeles en el suelo (la sombra y las marcas de contacto están en drawShadow). */
const FOOT_SINK = 5;
function drawFighter0(f, sim) {
  if (f.logSub) return;   // reemplazado por el tronco (kawarimi)
  if (f.gone) return;
  let S = SPRL[f.id] || SPR[f.id]; if (!S) return;
  const sk = f.id + (f.facing === -1 ? '#L' : '#R'), SL = SPRL[sk] || SPR[sk];   // modelo propio según el lado (sin parpadeo del modelo viejo)
  if (SL) S = Object.assign({}, S, SL, { blink: null, blinkAlt: null });
  if (f.facing === 1 && S.walkR) S = Object.assign({}, S, { walk: S.walkR, walkAlt: S.walkRAlt, walkSheetKey: 'walkR' });
  BODY_S.set(f, S);
  const P = pose(f), w = f.h * S.w / S.h;
  if (SHADOW_PASS) { drawFighterBodyOnly(f, sim, S, P); return; }
  drawShadow(f, sim, w);
  if (!(typeof insulinTrail === 'function' && insulinTrail(f, sim))) drawRageAura(f, sim, false);   // modo rage: rastro de copias (js/estelas.js) o, sin él, llamas detrás del cuerpo
  if (f.ch.scarf) drawScarf(f, P, w);
  const AXP = f.ch.animTrail ? animPick(f, sim) : null;   // PULIDO: con hojas propias, la estela y los brillos usan el mismo cuadro que se ve (antes: el cuerpo de pie detrás del golpe)
  if (f.trail || (f.state === 'dash' && !S.run)) for (let i = 1; i <= 3; i++) { if (AXP) { ctx.save(); ctx.translate(-f.vx * i * 2.2, 0); drawAnimPick(f, AXP, .08 * (4 - i), true); ctx.restore(); } else drawBody(f, f.x - f.vx * i * 2.2, f.y, P, S.white, .08 * (4 - i)); }
  if (f.state === 'dazed') { ctx.save(); ctx.globalAlpha = .4 + .25 * Math.sin(f.t * .3); ctx.shadowColor = '#ff3fc0'; ctx.shadowBlur = 40; if (AXP) drawAnimPick(f, AXP, 1); else drawBody(f, f.x, f.y, P, S.norm, 1); ctx.restore(); }
  if (f.inv > 0 && f.state === 'attack') { ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 24; if (AXP) drawAnimPick(f, AXP, 1); else drawBody(f, f.x, f.y, P, f.alt ? S.alt : S.norm, 1); ctx.restore(); }
  const SLX = typeof slashFx === 'function' && slashFx(f, sim, false);   // tajos del autor sobre los golpes de espada (js/estelas.js)
  if (!SLX) drawWhirl(f, false);   // remolino de katana: mitad trasera
  const AN = animPick(f, sim), cf = !AN && S.crouch ? crouchFrame(f, sim) : -1;
  if (AN) drawAnimPick(f, AN);   // hojas del sistema oficial de animación
  else if (cf >= 0) drawSheetFrame(f, S, 'crouch', 0, 0, 1, null, false, cf);
  else if ((f.state === 'run' || f.state === 'dash') && S.run) drawSheetFrame(f, S, 'run', P.dy, f.state === 'dash' ? .06 : 0);
  else if (f.state === 'idle' && S.idle) drawSheetFrame(f, S, 'idle');
  else if (f.state === 'walk' && S.walk && !f.crouch) { const wi = sheetWalkIdx(f, sim); drawSheetFrame(f, S, 'walk', wi.back ? 2 : 0, wi.back ? -.035 : 0, 1, null, false, wi.i); }
  else {
    let img = f.alt ? S.alt : S.norm;
    if (S.blink && ['idle', 'walk', 'crouch', 'block', 'land'].includes(f.state)) {   // parpadeo cada ~3.5 s
      const p = (f.t + f.side * 97) % 214, bi = p < 3 ? 0 : p < 9 ? 1 : p < 12 ? 0 : -1;
      if (bi >= 0) img = (f.alt ? S.blinkAlt : S.blink)[bi];
    }
    drawBody(f, f.x, f.y, P, img, 1);
  }
  if (f.flash > 0) { const fa = (SET.reduceFlash ? .35 : .85) * f.flash / 6; if (AN) drawAnimPick(f, AN, fa, true); else drawBody(f, f.x, f.y, P, S.white, fa); }
  { const jd = typeof PFX !== 'undefined' && PFX[f.side] ? PFX[f.side].jd : -99, tk = typeof FT !== 'undefined' && FT ? FT.tick : 0, t = tk - jd;
    if (t >= 0 && t < PGLOW_LEN && !SHADOW_PASS) {   // PARRY: destello azul transparente que se apaga solo
      const ga = (t < 3 ? (t + 1) / 3 : 1 - (t - 3) / (PGLOW_LEN - 3)) * (SET.reduceFlash ? .3 : .55);
      ctx.save(); ctx.shadowColor = 'rgba(80,190,255,.9)'; ctx.shadowBlur = 18;
      if (AN) drawAnimPick(f, AN, ga, 'blue'); else drawBody(f, f.x, f.y, P, blueOf(S.white), ga);
      ctx.restore();
    } }
  if (!(SLX && slashFx(f, sim, true))) drawWhirl(f, true);    // remolino de katana: mitad delantera
  drawRageAura(f, sim, true);    // modo rage: brasas delante
  if (f.state === 'dazed') for (let i = 0; i < 4; i++) { const a = f.t * .09 + i * Math.PI / 2, sp = HIT_CANDY[(i * 11 + 3) % (HIT_CANDY.length || 1)]; if (sp) { ctx.save(); ctx.translate(f.x + Math.cos(a) * 60, f.y - f.h - 10 + Math.sin(a) * 14); ctx.rotate(a); ctx.drawImage(sp, -sp.width * .4, -sp.height * .4, sp.width * .8, sp.height * .8); ctx.restore(); } }
  // (estela de golpe y halo de bloqueo dibujados por código eliminados: solo quedan los efectos de tus hojas)
  if (f.state === 'dizzy') {   // MAREO: caramelitos girando sobre la cabeza
    const hy = f.y - f.h * 1.04, n = HIT_CANDY.length;
    for (let k = 0; k < 6; k++) {
      const an = f.t * .12 + k * 1.0472, x = f.x + Math.cos(an) * 52, y = hy + Math.sin(an) * 13, front = Math.sin(an) > 0, sp = n ? HIT_CANDY[(k * 5 + 2) % n] : null;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(f.t * .1 + k) * .5); ctx.globalAlpha = front ? 1 : .55; const sc = front ? 1 : .8;
      if (sp) { const w = 30 * sc, h = w * sp.height / sp.width; ctx.drawImage(sp, -w / 2, -h / 2, w, h); }
      else { ctx.fillStyle = ['#ff5fc8', '#ffe14d', '#7ff0ff', '#9dff5a', '#ff8a3d', '#c77dff'][k]; ctx.beginPath(); ctx.arc(0, 0, 9 * sc, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  }
}
function drawEnts(sim) {
  for (const e of sim.ents) {
    if (e.kind === 'blast') continue;
    if (e.kind === 'bullet') {   // bala visible: trazo dorado del tramo recorrido + punta
      const dir = Math.sign(e.vx) || 1, len = Math.min(Math.abs(e.vx), 260), ang = Math.atan2(e.vy || 0, e.vx);
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(-len, 0, 0, 0); g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(1, 'rgba(255,240,190,.95)');
      ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#5a3a08'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(4, -4); ctx.quadraticCurveTo(12, 0, 4, 4); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      continue;
    }
    if (e.kind === 'grenade') {   // granada de dulce: caramelo envuelto girando con mecha encendida
      const sp = e.spr || (e.spr = candyOf('wrap'));
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.t * .35 * Math.sign(e.vx || 1));
      if (sp) ctx.drawImage(sp, -30, -30 * sp.height / sp.width, 60, 60 * sp.height / sp.width); else { ctx.fillStyle = '#ff3fc0'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(8, -30, 4, -38); ctx.stroke();
      if (e.armed && ((e.t >> (e.fuse < 30 ? 1 : 2)) & 1)) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,80,60,.45)'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }   // parpadea antes de explotar
      ctx.fillStyle = (e.t >> 1) & 1 ? '#fff6a0' : '#ff8a1a'; ctx.beginPath(); ctx.arc(4, -40, 5 + ((e.t >> 1) & 1) * 2, 0, 7); ctx.fill(); ctx.restore();
      continue;
    }
    const o = e.owner === 1 ? sim.p1 : sim.p2;
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.kind === 'puppet') {   // marioneta de sombra: repite la pose del dueño
      ctx.restore(); const S = SPR[e.char];
      if (S) {
        const att = !!(e.mv && o.moves[e.mv]);
        const ey = e.y || GROUND, air = ey < GROUND - 2;
        const ff = e.lotus ? Object.assign({}, o, { x: e.x, y: ey, facing: e.facing, trail: false, flash: 0, inv: 0, alt: false }) : Object.assign({}, o, { x: e.x, y: ey, facing: e.facing, state: att ? 'attack' : air ? 'jump' : e.crouch ? 'crouch' : 'idle', crouch: !!e.crouch, trail: false, flash: 0, inv: 0, alt: false }, att ? { moveId: e.mv, move: o.moves[e.mv], mf: e.mf } : null);
        const P = pose(ff); ctx.save(); try { ctx.filter = 'grayscale(1) sepia(1) hue-rotate(225deg) saturate(3.5) brightness(.85)'; } catch (_) {}
        if (ff.state === 'idle' && S.idle) drawSheetFrame(ff, S, 'idle', 0, 0, Math.min(.72, e.life / 40), S.idle);
        else drawBody(ff, e.x, ey, P, S.norm, Math.min(.72, e.life / 40)); ctx.restore();
        if (e.hold > 0) {   // KAGE nivel 2 / FIESTALITY: el clon sujeta al rival con cuerdas de caramelo
          const v = e.owner === 1 ? sim.p2 : sim.p1;
          if (!v.gone) {
            const hx = e.x - e.back * 20, hy = ey - o.h * .58, wob = Math.sin(FT ? FT.tick * .4 : 0) * 4;
            ctx.save(); ctx.lineCap = 'round';
            for (const [k, fy] of [[0, .62], [1, .42]]) {
              const vy = v.y - v.h * fy, vx = v.x;
              ctx.lineWidth = 9; ctx.strokeStyle = '#fff4fa'; ctx.setLineDash([]);
              ctx.beginPath(); ctx.moveTo(hx, hy + k * 22); ctx.quadraticCurveTo((hx + vx) / 2, (hy + vy) / 2 + 16 + wob, vx, vy); ctx.stroke();
              ctx.strokeStyle = '#ff3a7a'; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -(FT ? FT.tick : 0) * .6; ctx.stroke();
              // vuelta alrededor del cuerpo
              ctx.setLineDash([]); ctx.lineWidth = 8; ctx.strokeStyle = '#fff4fa'; ctx.beginPath(); ctx.ellipse(vx, vy, v.hw + 12, 12, 0, 0, 7); ctx.stroke();
              ctx.strokeStyle = '#ff3a7a'; ctx.setLineDash([9, 9]); ctx.stroke();
            }
            ctx.restore();
          }
        }
        if (att && e.mf > (o.moves[e.mv].st || 4) && e.mf <= (o.moves[e.mv].st || 4) + 7 && o.moves[e.mv].type !== 'proj') { ctx.save(); ctx.translate(e.x + e.facing * 80, ey - o.h * (e.crouch ? .3 : .6)); ctx.strokeStyle = '#d9b8ff'; ctx.lineWidth = 9; ctx.shadowColor = '#b46bff'; ctx.shadowBlur = 18; ctx.globalAlpha = .85; ctx.beginPath(); if (e.facing > 0) ctx.arc(-40, 0, 110, -1.2, 1.1); else ctx.arc(40, 0, 110, Math.PI - 1.1, Math.PI + 1.2); ctx.stroke(); ctx.restore(); }
      }
      continue;
    }
    if (e.kind === 'shuriken' && IMG.fx_shuriken && IMG.fx_shuriken.width) {   // shuriken de Karameru: color al azar (rojo, azul, amarillo o naranja), aparece creciendo y gira
      const im = IMG.fx_shuriken, cw = im.width / 8, ch = im.height / 4, row = e.row != null ? e.row : (e.id * 7 + 3) % 4, fi = e.row != null ? Math.min(7, 5 + Math.floor(e.t / 2)) : e.t < 14 ? Math.floor(e.t / 2) : 7, sz = e.w * 1.25;
      ctx.rotate(e.t * .6 * (e.vx < 0 ? -1 : 1)); ctx.drawImage(im, fi * cw, row * ch, cw, ch, -sz / 2, -sz / 2, sz, sz);
      ctx.restore(); continue;
    }
    if (e.kind === 'shuriken') {   // estrella ninja de caramelo
      ctx.rotate(e.t * .6); ctx.scale(e.w / 46, e.w / 46); ctx.shadowColor = o.ch.col2; ctx.shadowBlur = 14;
      ctx.fillStyle = '#e8eef8'; ctx.strokeStyle = '#1a0630'; ctx.lineWidth = 3 * 46 / e.w; ctx.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 24, a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff3a3a'; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.fillRect(-2, -20, 4, 9); ctx.restore(); }
      ctx.fillStyle = '#1a0630'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
      ctx.restore(); continue;
    }
    if (e.kind === 'ball' && o.id === 'llama' && IMG.fx_llama_ball && IMG.fx_llama_ball.width) {   // Llamato: estallido de caramelo (SUGAR BALL pequeño, GIGA CANDY grande)
      const im = IMG.fx_llama_ball, sz = e.w * (e.isSuper ? 1.95 : 2.6) * (1 + .05 * Math.sin(e.t * .7)), hh = sz * im.height / im.width;
      if (e.vx < 0) ctx.scale(-1, 1);
      ctx.shadowColor = '#e04bff'; ctx.shadowBlur = e.isSuper ? 40 : 18; ctx.rotate(Math.sin(e.t * .35) * .12); ctx.drawImage(im, -sz / 2, -hh / 2, sz, hh);
      ctx.restore();
      if (e.t % 3 === 0) FX.push({ k: 'spark', x: e.x - e.vx * 2, y: e.y + (Math.random() - .5) * e.h, vx: -e.vx * .2, vy: (Math.random() - .5) * 2, life: 12, col: o.ch.col2 });
      continue;
    }
    if (e.kind === 'trap') {
      ctx.globalAlpha = e.armT > 0 ? .5 : 1;
      for (let i = 0; i < 9; i++) { ctx.fillStyle = PCOL[i % 7]; ctx.save(); ctx.rotate(i * .7 + e.t * (e.armT > 0 ? 0 : .02)); ctx.fillRect(-4, -26, 8, 16); ctx.restore(); }
      ctx.fillStyle = '#ff3fc0'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 10, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#1a0630'; ctx.lineWidth = 3; ctx.stroke();
    } else if (e.kind === 'wave') {
      ctx.globalAlpha = .9; ctx.fillStyle = o.ch.col; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-e.vx * i * 1.5, 0, 26 - i * 3, 14 + Math.sin(e.t * .5 + i) * 4, 0, 0, 7); ctx.fill(); }
      const sp = HIT_CANDY[(e.t >> 2) % (HIT_CANDY.length || 1)]; if (sp) ctx.drawImage(sp, -14, -34, 28, 28 * sp.height / sp.width);
    } else {
      ctx.shadowColor = o.ch.col; ctx.shadowBlur = 22;
      ctx.rotate(e.t * (e.kind === 'shot' ? .5 : .3));
      const group = o.id, sp = e.spr || (e.spr = candyOf(group));
      let s = e.kind === 'shot' ? 1.1 : 1.8;
      if (e.isSuper && e.kind === 'ball' && sp) { s = e.w / sp.width * .95; ctx.shadowBlur = 50; }   // GIGA CANDY: caramelo gigante
      if (sp) ctx.drawImage(sp, -sp.width * s / 2, -sp.height * s / 2, sp.width * s, sp.height * s);
      else { ctx.fillStyle = o.ch.col; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    if (e.kind !== 'trap' && (e.t % 3 === 0)) FX.push({ k: 'spark', x: e.x - e.vx * 2, y: e.y + (Math.random() - .5) * 20, vx: -e.vx * .2, vy: (Math.random() - .5) * 2, life: 12, col: o.ch.col2 });
  }
}

/* =====================================================================
   SISTEMA DE CARAMELOS (GDD §6) — partículas solo visuales
   ===================================================================== */
let FX = [], CANDIES = [], SHARDS = [], RINGS = [], NOTICES = [];
let shakeAmt = 0, whiteout = 0;
function shake(n) { if (!SET.reduceMotion) shakeAmt = Math.max(shakeAmt, n); }
function sparks(x, y, col, n, blue) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 4 + Math.random() * 9; FX.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 12 + Math.random() * 8, col }); }
  FX.push({ k: 'star', x, y, life: 8, col: blue ? '#bff0ff' : '#fff7c2', r: blue ? 40 : 60 });
}
function confetti(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 3 + Math.random() * 9; FX.push({ k: 'conf', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, life: 60 + Math.random() * 50, col: PCOL[i % 7], rot: Math.random() * 7, vr: (Math.random() - .5) * .5 }); } }
function paper(x, y, n, dir) { for (let i = 0; i < n; i++) { const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * 1.1, s = 6 + Math.random() * 9; FX.push({ k: 'paper', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, life: 40 + Math.random() * 30, col: PCOL[(Math.random() * 5) | 0], rot: Math.random() * 7, vr: (Math.random() - .5) * .6, w: 6 + Math.random() * 6, h: 18 + Math.random() * 12 }); } }
function sugar(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 2 + Math.random() * 7; FX.push({ k: 'sugar', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 30 + Math.random() * 30 }); } }
/* polvo de la hoja fx_dust: fila 0 = despegue, 1 = aterrizaje, 2 = paso/dash. Cada cuadro: [x0, x1] y la fila [y0, y1] */
const PUFF = [
  { y: [10, 183], x: [[280, 465], [470, 665], [680, 880], [895, 1100], [1105, 1325], [1335, 1550], [1555, 1755], [1780, 1985]] },
  { y: [262, 395], x: [[285, 425], [465, 640], [665, 868], [885, 1097], [1112, 1322], [1338, 1545], [1560, 1765], [1785, 1985]] },
  { y: [535, 604], x: [[285, 460], [475, 645], [670, 840], [875, 1025], [1055, 1180], [1220, 1320]] }];
function puff(row, x, sc, flip) { FX.push({ k: 'puff', row, x, y: GROUND + 4, sc, flip: !!flip, age: 0, life: PUFF[row].x.length * 3 }); }
function dust(x) { for (let i = 0; i < 6; i++) FX.push({ k: 'dust', x: x + (Math.random() - .5) * 60, y: GROUND, vx: (Math.random() - .5) * 3, vy: -Math.random() * 1.5, life: 22, r: 8 + Math.random() * 10 }); }
function candyBurst(x, y, n, dir, power, group) {
  for (let i = 0; i < n; i++) {
    const a = dir ? (-Math.PI / 2 + dir * (.2 + Math.random() * 1.1)) : Math.random() * Math.PI * 2, s = (4 + Math.random() * 7) * power;
    CANDIES.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (4 + Math.random() * 5), rot: Math.random() * 7, vr: (Math.random() - .5) * .5, spr: candyOf(group || 'any'), life: 420 + Math.random() * 200, ground: false, bounce: 0 });
  }
  if (CANDIES.length > 520) { const k = CANDIES.findIndex(c => c.ground); CANDIES.splice(k >= 0 ? k : 0, CANDIES.length - 520); }
  SFX.candy();
}
/* Zarpazos rojos de Minty (hoja 8×4: fila = tipo de corte, 7 cuadros + 1 de remate) */
function burstSprite(x, y, big) { if (BURSTS.length) FX.push({ k: 'burst', x, y, spr: BURSTS[(Math.random() * BURSTS.length) | 0], life: 16, rot: (Math.random() - .5) * .6, big }); }
function notice(text, side, color) { NOTICES.push({ text, side, color: color || '#ffd21a', t: 0 }); if (NOTICES.length > 4) NOTICES.shift(); }
function explodeFX(sim, ev) {
  const d = ev.f === 1 ? sim.p1 : sim.p2, S = SPR[d.id]; if (!S) return;
  const r0 = ev.bodyOnly ? 2 : 0;   // bodyOnly: la cabeza no se rompe (sale volando aparte)
  const img = S.norm, cols = 5, rows = 7, pw = img.width / cols, ph = img.height / rows, w = d.h * S.w / S.h, sx = w / img.width, sy = d.h / img.height, flip = d.facing * d.ch.bodyFace;
  for (let r = r0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lx = (-w / 2 + (c + .5) * pw * sx) * flip, ly = -d.h + (r + .5) * ph * sy, ang = Math.atan2(ly + d.h * .5, lx), sp = 6 + Math.random() * 10;
    SHARDS.push({ img, sx: c * pw, sy: r * ph, sw: pw, sh: ph, w: pw * sx, h: ph * sy, flip, x: d.x + lx, y: d.y + ly, vx: Math.cos(ang) * sp + (Math.random() - .5) * 4, vy: Math.sin(ang) * sp - 8 - Math.random() * 6, rot: 0, vr: (Math.random() - .5) * .4, life: 200 });
  }
  candyBurst(ev.x, ev.y, 130, 0, 2.4, d.id); confetti(ev.x, ev.y, 90); sparks(ev.x, ev.y, '#fff', 30); RINGS.push({ x: ev.x, y: ev.y, r: 10, a: 1 });
  if (!SET.reduceFlash) whiteout = 14; shake(28);
}
/* Cabeza que sale volando tras la granada (FIESTALITY del pistolero) */
function drawFlyingHead(h, sim) {
  const d = h.side === 1 ? sim.p1 : sim.p2, S = SPRL[d.id] || SPR[d.id]; if (!S) return;
  const img = S.norm, sh = img.height * .27, w = d.h * S.w / S.h, k = w / img.width, flip = d.facing * d.ch.bodyFace;
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot); ctx.scale(flip * k, k); ctx.imageSmoothingEnabled = AA();
  ctx.drawImage(img, 0, 0, img.width, sh, -img.width / 2, -sh / 2, img.width, sh); ctx.restore();
}
/* Tiro en la cabeza: solo la cabeza revienta en dulces */
function headFX(sim, ev) {
  const d0 = ev.f === 1 ? sim.p1 : sim.p2, S = SPR[d0.id]; if (!S) return;
  const d = ev.flying ? { x: ev.x, y: ev.y + d0.h * .86, h: d0.h, facing: d0.facing, ch: d0.ch } : d0;
  const img = S.norm, cols = 5, rows = 7, hr = 2, pw = img.width / cols, ph = img.height / rows, w = d.h * S.w / S.h, sx = w / img.width, sy = d.h / img.height, flip = d.facing * d.ch.bodyFace;
  for (let r = 0; r < hr; r++) for (let c = 0; c < cols; c++) {
    const lx = (-w / 2 + (c + .5) * pw * sx) * flip, ly = -d.h + (r + .5) * ph * sy, ang = Math.atan2(ly + d.h * .85, lx) - Math.PI / 6, sp = 5 + Math.random() * 9;
    SHARDS.push({ img, sx: c * pw, sy: r * ph, sw: pw, sh: ph, w: pw * sx, h: ph * sy, flip, x: d.x + lx, y: d.y + ly, vx: Math.cos(ang) * sp + (Math.random() - .5) * 4, vy: Math.sin(ang) * sp - 6, rot: 0, vr: (Math.random() - .5) * .4, life: 140 });
  }
  candyBurst(ev.x, ev.y, 70, 0, 2, d0.id); confetti(ev.x, ev.y, 50); sparks(ev.x, ev.y, '#fff', 24); RINGS.push({ x: ev.x, y: ev.y, r: 10, a: 1 });
  FX.push({ k: 'gun', x: ev.x, y: ev.y, dir: 1, f0: 2, f1: 11, life: 34, max: 34, sc: 2 });
  if (!SET.reduceFlash) whiteout = 10; shake(22);
}
function updFX() {
  for (const p of FX) {
    p.life--;
    if (p.k === 'spark') { p.x += p.vx; p.y += p.vy; p.vx *= .85; p.vy *= .85; }
    else if (p.k === 'conf' || p.k === 'paper') { p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy += .25; p.rot += p.vr; if (p.y > GROUND + 20) { p.y = GROUND + 20; p.vy *= -.3; p.vx *= .6; } }
    else if (p.k === 'sugar') { p.x += p.vx; p.y += p.vy; p.vy += .12; p.vx *= .96; }
    else if (p.k === 'dust') { p.x += p.vx; p.y += p.vy; p.r += .6; }
    else if (p.k === 'burst') p.y -= .6;
    else if (p.k === 'shield' || p.k === 'hitfx' || p.k === 'sbfade' || p.k === 'chomp' || p.k === 'puff' || p.k === 'pring' || p.k === 'clawx') p.age++;
    else if (p.k === 'doll') {   // cae desde media pantalla dejando un rastro de vapor
      p.age++; if (p.stay && p.life < 30) p.life = 30;
      if (p.y == null) { p.y = GROUND - 330; p.vy = 0; p.landed = false; }
      if (!p.landed) {
        p.vy = Math.min(p.vy + .32, 9); p.y += p.vy;
        for (let k = 0; k < 2; k++) FX.push({ k: 'steam', x: p.x + (Math.random() - .5) * 60, y: p.y - 90 + (Math.random() - .5) * 30, vx: (Math.random() - .5) * .6, vy: -.4 - Math.random() * .5, r: 14 + Math.random() * 12, life: 34, max: 34 });
        if (p.y >= GROUND) { p.y = GROUND; p.landed = true; p.land = p.age; for (let k = 0; k < 10; k++) FX.push({ k: 'steam', x: p.x + (Math.random() - .5) * 140, y: GROUND - 20, vx: (Math.random() - .5) * 3, vy: -.6 - Math.random(), r: 16 + Math.random() * 14, life: 40, max: 40 }); }
      }
    }
    else if (p.k === 'steam') { p.x += p.vx; p.y += p.vy; p.r += .5; }
    else if (p.k === 'log') { p.x += p.vx; p.y += p.vy; p.vy += .5; p.rot += p.vr; if (p.y > GROUND - 40) { p.y = GROUND - 40; p.vy *= -.3; p.vx *= .6; p.vr *= .5; if (p.stay) { p.vr *= .8; if (p.life < 30) p.life = 30; } } }
  }
  FX = FX.filter(p => p.life > 0);
  for (const c of CANDIES) {
    c.life--;   // en el piso duran 120 frames (se fijan al aterrizar) y solo los quita Laka Laka al pasar por encima
    if (!c.ground) {
      c.x += c.vx; c.y += c.vy; c.vy += .5; c.rot += c.vr;
      if (c.x < WL - 30 || c.x > WR + 30) { c.vx *= -.6; c.x = clamp(c.x, WL - 30, WR + 30); }
      const gy = GROUND + 4 + ((c.x * 7) % 14);
      if (c.y > gy && c.vy > 0) { c.y = gy; c.vy *= -.42; c.vx *= .7; c.vr *= .6; c.bounce++; if (c.bounce > 2 || Math.abs(c.vy) < 1.5) { c.ground = true; c.vy = 0; c.vx = 0; c.life = 120; } }
    }
  }
  CANDIES = CANDIES.filter(c => c.life > 0);
  for (const s of SHARDS) { s.x += s.vx; s.y += s.vy; s.vy += .55; s.rot += s.vr; s.life--; if (s.y > GROUND + 10) { s.y = GROUND + 10; s.vy *= -.35; s.vx *= .7; s.vr *= .7; } }
  SHARDS = SHARDS.filter(s => s.life > 0);
  for (const r of RINGS) { r.r += 18; r.a -= .04; } RINGS = RINGS.filter(r => r.a > 0);
  for (const n of NOTICES) n.t++; NOTICES = NOTICES.filter(n => n.t < 80);
}
function kickCandies(sim) {
  // los dulces del piso ya no se barren al caminar: se quedan en su lugar
}
function drawFX() {
  for (const c of CANDIES) { if (!c.spr) continue; const sp = litCandy(c.spr); ctx.save(); ctx.globalAlpha = Math.min(1, c.life / 60); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.drawImage(sp, -c.spr.width * .42, -c.spr.height * .42, c.spr.width * .84, c.spr.height * .84); ctx.restore(); }
  for (const p of FX) {
    if (typeof drawFxPlus === 'function' && drawFxPlus(p)) continue;   // PULIDO: efectos nuevos 'q_…' (js/pulido.js)
    if (p.k === 'spark') { ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, p.life / 10); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke(); }
    else if (p.k === 'star') { ctx.globalAlpha = p.life / 8; ctx.fillStyle = p.col; ctx.beginPath(); const r = p.r * (1.2 - p.life / 10); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * .35 : r; ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); } ctx.fill(); }
    else if (p.k === 'conf') { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-6, -3, 12, 6); ctx.restore(); }
    else if (p.k === 'paper') { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < p.h; k += 5) ctx.fillRect(-p.w / 2, -p.h / 2 + k, p.w, 1); ctx.restore(); }
    else if (p.k === 'sugar') { ctx.globalAlpha = Math.min(1, p.life / 15); ctx.fillStyle = '#fff'; ctx.fillRect(p.x, p.y, 3, 3); }
    else if (p.k === 'steam') { ctx.globalAlpha = p.life / p.max * .55; ctx.fillStyle = '#e6e2ff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    else if (p.k === 'dust') { ctx.globalAlpha = p.life / 22 * .5; ctx.fillStyle = '#d7b8ff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    else if (p.k === 'hitfx') {   // impacto: estrella de fuego que estalla y suelta chispas en la dirección del golpe
      const im = IMG.fx_hit; if (im && im.width) {
        const fi = Math.min(7, Math.floor(p.age / 3)), fw = im.width / 8, s = 300 * p.sc / im.height;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(p.x, p.y); if (p.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(im, fi * fw, 0, fw, im.height, -170 * s, -im.height * s / 2, fw * s, im.height * s); ctx.restore();
      }
    }
    else if (p.k === 'clawx') {   // MINTY: zarpazo rojo en X (se abre con un tajo rápido, brilla y se desvanece)
      const im = p.v === 'x' ? IMG.fx_clawx : IMG.fx_claw1; if (im && im.width) {
        const u = Math.min(1, p.age / 5), fade = Math.min(1, p.life / 14), W = (p.v === 'x' ? 300 : 250) * p.sc, H = W * im.height / im.width;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); if (p.dir < 0) ctx.scale(-1, 1); if (p.flip) ctx.scale(-1, 1); ctx.scale(.82 + .18 * u, .82 + .18 * u);
        ctx.globalAlpha = fade;
        ctx.beginPath(); ctx.rect(-W / 2, -H / 2, W * u, H); ctx.clip();   // el tajo se dibuja de un lado al otro
        ctx.shadowColor = 'rgba(60,0,10,.9)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; ctx.drawImage(im, -W / 2, -H / 2, W, H);   // trazo rojo nítido con sombra oscura
        ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * .25 * (1 - u * .5); ctx.drawImage(im, -W / 2, -H / 2, W, H);   // destello leve al abrirse
        ctx.restore();
      }
    }
    else if (p.k === 'chomp') {   // MORDIDA: dos mandíbulas con dientes que se cierran sobre el punto de impacto
      const u = Math.min(1, p.age / 6), open = (1 - u) * .85 + .05, fade = Math.min(1, p.life / 10), R = 64 * p.sc;
      ctx.save(); ctx.translate(p.x, p.y); if (p.dir < 0) ctx.scale(-1, 1); ctx.globalAlpha = fade; ctx.lineJoin = 'round';
      for (const sg of [-1, 1]) {
        ctx.save(); ctx.rotate(sg * open); ctx.fillStyle = '#7cc02a'; ctx.strokeStyle = '#1b2a08'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-R * .9, 0); ctx.quadraticCurveTo(0, sg * R * .55, R * .9, 0); ctx.lineTo(R * .9, sg * -6); ctx.lineTo(-R * .9, sg * -6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
        for (let i = -3; i <= 3; i++) { const tx = i * R * .26; ctx.beginPath(); ctx.moveTo(tx - 8, -sg * 2); ctx.lineTo(tx, -sg * 24 * p.sc); ctx.lineTo(tx + 8, -sg * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      }
      ctx.restore();
    }
    else if (p.k === 'sbfade') { const fi = Math.min(15, 9 + Math.floor(p.age / (p.fast ? 1 : 2))); drawSbFrame(p.col, fi, p.x, p.y, p.face, p.h); }
    else if (p.k === 'puff') {
      const im = IMG.fx_dust, R = PUFF[p.row]; if (im && im.width) {
        const [a, b] = R.x[Math.min(R.x.length - 1, Math.floor(p.age / 3))], w = (b - a) * p.sc, h = (R.y[1] - R.y[0]) * p.sc;
        ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(im, a, R.y[0], b - a, R.y[1] - R.y[0], -w / 2, -h, w, h); ctx.restore();
      }
    }
    else if (p.k === 'pring') {   // PARRY: primero el anillo chico (se cierra con fuerza) y luego el grande (se abre y se desvanece)
      const t = p.age, A = IMG.fx_parry1, B = IMG.fx_parry2, ease = u => 1 - (1 - u) * (1 - u);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (A && A.width && t < 12) {   // anillo chico: el aro ocupa ~68 % de la imagen
        const u = t / 12, sc = 1.25 - .25 * ease(Math.min(1, u * 2)), w = p.r * 2 / .68 * sc;
        ctx.globalAlpha = t < 2 ? .6 : 1 - Math.max(0, u - .6) / .4; ctx.drawImage(A, p.x - w / 2, p.y - w / 2, w, w);
      }
      if (B && B.width && t >= 8) {   // anillo grande: el aro ocupa ~92 % de la imagen
        const u = Math.min(1, (t - 8) / (PRING_LEN - 8)), w = p.r * 2 / .92 * (1.05 + .35 * ease(u));
        ctx.globalAlpha = (t < 11 ? (t - 7) / 4 : 1) * (1 - u * u); ctx.drawImage(B, p.x - w / 2, p.y - w / 2, w, w);
      }
      ctx.restore();
    }
    else if (p.k === 'shield') {   // escudo de bloqueo (8 cuadros); la referencia es el jugador 2 mirando a la izquierda, se invierte para el que mira a la derecha
      const im = p.big ? IMG.fx_block2 : IMG.fx_block, nf = p.big ? 9 : 8; if (im && im.width) {   // golpes grandes (fuertes, especiales, súper): escudo más grande
        const fi = Math.min(nf - 1, Math.floor(p.age / 3)), fw = im.width / nf, s = 340 * (p.sc || 1) / im.height;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(p.x, p.y); if (p.face === 1) ctx.scale(-1, 1);
        const g = guardTint(im, fi, fw, p.heat || 0); ctx.drawImage(g, 0, 0, g.width, g.height, (p.big ? -30 : -62) * s, -im.height * s / 2, fw * s, im.height * s); ctx.restore();
      }
    }
    else if (p.k === 'doll') {   // muñeco de sustitución de Karameru: sale de la nube de humo y se queda sentado
      const im = IMG.k_doll; if (im && im.width) {
        const i = p.landed ? Math.min(12, 8 + Math.floor((p.age - p.land) / 4)) : Math.min(8, 4 + Math.floor(p.age / 4)), fw = im.width / 13, h = 235, w = h * fw / im.height, y = (p.y == null ? GROUND : p.y);
        ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 20); ctx.drawImage(im, i * fw, 0, fw, im.height, p.x - w / 2, y + 10 - h, w, h); ctx.restore();
      }
    }
    else if (p.k === 'log') { const im = IMG.k_log; if (im && im.width) { ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 20); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(im, -im.width * .45, -im.height * .45, im.width * .9, im.height * .9); ctx.restore(); } }
    else if (p.k === 'fgren') {   // granada de la FIESTALITY en arco
      const k = Math.min(1, (FT.tick - p.t0) / p.dur); if (k >= 1) continue;
      const x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 170, sp = candyOf('wrap');
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * 14); if (sp) ctx.drawImage(sp, -30, -30 * sp.height / sp.width, 60, 60 * sp.height / sp.width);
      ctx.fillStyle = (FT.tick >> 1) & 1 ? '#fff6a0' : '#ff8a1a'; ctx.beginPath(); ctx.arc(4, -38, 6, 0, 7); ctx.fill(); ctx.restore();
    }
    else if (p.k === 'slowbullet') {   // bala visible en cámara lenta
      const k = Math.min(1, (FT.tick - p.t0) / p.dur); if (k >= 1) continue;
      const x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k, dir = Math.sign(p.x1 - p.x0) || 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(x - dir * 120, y, x, y); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(1, 'rgba(255,240,200,.9)');
      ctx.strokeStyle = g; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - dir * 120, y); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.ellipse(x, y, 11, 5, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    else if (p.k === 'gun') {   // fogonazo (cuadros 0-1) o impacto con humo (2-11)
      const im = IMG.s_fx; if (!im || !im.width) continue;
      const cw = im.width / 12, k = 1 - p.life / p.max, fr = Math.min(p.f1, p.f0 + Math.floor(k * (p.f1 - p.f0 + 1)));
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.dir * p.sc, p.sc); ctx.globalAlpha = Math.min(1, p.life / 5);
      ctx.drawImage(im, fr * cw, 0, cw, im.height, -cw / 2, -im.height / 2 - (p.f0 ? 20 : 0), cw, im.height); ctx.restore();
    }
    else if (p.k === 'burst') { const k = 1 - p.life / 16, sc = (p.big ? .75 : .55) * (.6 + .5 * k); ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 8); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(p.spr, -p.spr.width * sc / 2, -p.spr.height * sc / 2, p.spr.width * sc, p.spr.height * sc); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
  for (const r of RINGS) { ctx.save(); ctx.globalAlpha = Math.max(0, r.a); ctx.strokeStyle = '#ffd21a'; ctx.lineWidth = 14 * r.a; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); ctx.restore(); }
  for (const s of SHARDS) { ctx.save(); ctx.globalAlpha = Math.min(1, s.life / 40); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(s.flip, 1); ctx.drawImage(s.img, s.sx, s.sy, s.sw, s.sh, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore(); }
}

/* =====================================================================
   HUD (GDD §19)
   ===================================================================== */
const HS = 1244 / 2123, HX = 18, HY = 4;
const hp_ = (x, y) => [HX + x * HS, HY + y * HS];
const HUDA = { final: { w: 506, h: 336, n: 9, d: 120 }, round: { w: 494, h: 261, n: 9, d: 100 }, fight: { w: 430, h: 212, n: 16, d: 80 }, dale: { w: 431, h: 339, n: 8, d: 160 } };
let barCv = null, superCv = null, hudAnim = null, banner = null, superCut = null;
const BTN_RE = /\b(LP|MP|HP|LK|MK|HK)\b/;
/* texto del juego con el estilo de los letreros: Bangers, contorno morado y (desde 22 px) un color pastel por letra */
const PASTEL = ['#ffe3ae', '#ff8fd6', '#7fe4ff', '#d6a0ff', '#dcdcff'], INK = '#3a0f66', TXT_A = .68;   // TXT_A: transparencia de los letreros de pelea
function styledRun(t, x, y, size, fill) {
  ctx.textAlign = 'left'; ctx.lineWidth = Math.max(3, size * .22); ctx.strokeStyle = INK; ctx.strokeText(t, x, y);
  if (size < 22) { ctx.fillStyle = fill; ctx.fillText(t, x, y); return; }
  const ch = Array.from(t); let pre = '', k = 0;
  for (const c of ch) { if (c.trim()) { ctx.fillStyle = PASTEL[k++ % 5]; ctx.fillText(c, x + ctx.measureText(pre).width, y); } pre += c; }
}
function strokeText(t, x, y, size, fill, stroke, sw, align = 'center', font) {
  t = String(tr(t)); ctx.font = `${size}px 'Bangers', 'DotGothic16', sans-serif`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const btn = BTN_RE.test(t) && IMG.ic_LP && IMG.ic_LP.width;   // cada LP/MP/HP/LK/MK/HK se dibuja con su ícono neón
  const parts = btn ? t.split(/\b(LP|MP|HP|LK|MK|HK)\b/) : [t], isz = size * 1.35, W = parts.map((p, i) => i & 1 ? isz : ctx.measureText(p).width), tot = W.reduce((a, b) => a + b, 0);
  let px = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  parts.forEach((p, i) => { if (i & 1) drawBtnIcon(p, px + isz / 2, y, isz); else if (p) styledRun(p, px, y, size, fill); px += W[i]; });
}
function octPath(cx, cy, r, c) { ctx.beginPath(); ctx.moveTo(cx - r + c, cy - r); ctx.lineTo(cx + r - c, cy - r); ctx.lineTo(cx + r, cy - r + c); ctx.lineTo(cx + r, cy + r - c); ctx.lineTo(cx + r - c, cy + r); ctx.lineTo(cx - r + c, cy + r); ctx.lineTo(cx - r, cy + r - c); ctx.lineTo(cx - r, cy - r + c); ctx.closePath(); }
/* Cara en la barra de vida: se usa el retrato grande, centrado en la cabeza y a una escala que la deja entera */
const PORT_FOCUS = { llama: [.54, .3, .7], yogetta: [.52, .37, .56], gator: [.48, .22, .6], kara: [.42, .36, .58], kat: [.45, .36, .6], skull: [.6, .4, .45], pig: [.6, .3, .72] };
function drawPortrait(f, cx, cy, mirror) {
  const sk2 = SKIN2[f.id] && f.alt, big = IMG[sk2 ? 't_big_sel2' : f.ch.big], useBig = big && big.width, img = useBig ? big : IMG[f.ch.icon]; if (!img || !img.width) return;
  const [x, y] = hp_(cx, cy), r = 104 * HS;
  ctx.save(); octPath(x, y, r, r * .42); ctx.fillStyle = '#1a0630'; ctx.fill(); ctx.clip();
  ctx.translate(x, y); if (mirror) ctx.scale(-1, 1);
  { const hh = SKIN2[f.id] ? f.hue : (f.alt || f.hue) ? (f.hue || 160) : 0; if (hh) { try { ctx.filter = `hue-rotate(${hh}deg)`; } catch (e) {} } }
  if (useBig) {
    const [fx, fy, fw] = sk2 ? [.49, .36, .6] : PORT_FOCUS[f.id] || [.5, .38, .62], s = 2 * r / (img.width * fw);
    ctx.drawImage(img, -fx * img.width * s, -fy * img.height * s, img.width * s, img.height * s);
  } else { const s = Math.max(2 * r / img.height, 2 * r / img.width); ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s); }
  ctx.filter = 'none';
  // barra de MAREO: una capa en NEGATIVO que sube desde abajo por la foto del jugador (llena = mareado)
  const sv = Math.min(1, (f.stunV || 0) / STUN_MAX);
  if (sv > 0) {
    const tk = typeof FT !== 'undefined' && FT ? FT.tick : 0, dz = f.state === 'dizzy', h = 2 * r * (dz ? 1 : sv), top = r - h;
    ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = dz && (tk >> 2) & 1 ? '#8fffd0' : '#ffffff'; ctx.fillRect(-r - 2, top, 2 * r + 4, h + 2);
    ctx.globalCompositeOperation = 'source-over';
    if (!dz) { ctx.fillStyle = sv > .75 ? '#ff4a3a' : '#ffe14d'; ctx.fillRect(-r - 2, top - 1.5, 2 * r + 4, 3); }   // filo del nivel
  }
  if (f.gone || f.state === 'dazed' || f.state === 'ko') { ctx.fillStyle = 'rgba(255,40,80,.35)'; ctx.fillRect(-r, -r, 2 * r, 2 * r); }
  ctx.restore();
}
function drawBars(sim, tick) {
  const m = IMG.hud_mask; if (!m || !m.width) return; if (!barCv) barCv = mkCanvas(m.width, m.height);
  const b = barCv.getContext('2d'); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, barCv.width, barCv.height);
  const L0 = 256, L1 = 929, R0 = 1193, R1 = 1857, Y0 = 140, Y1 = 202, { p1, p2 } = sim;
  const seg = (x0, x1, col) => { b.fillStyle = col; b.fillRect(x0, Y0, x1 - x0, Y1 - Y0); };
  p1.dhp = p1.dhp == null ? 1000 : p1.dhp; p2.dhp = p2.dhp == null ? 1000 : p2.dhp;
  for (const f of [p1, p2]) { if (f.dhp < f.hp) f.dhp = f.hp; else if (f.dhp > f.hp && !['hit', 'air_hit', 'thrown'].includes(f.state)) f.dhp = Math.max(f.hp, f.dhp - 8); }
  const w1 = (L1 - L0) * p1.hp / 1000, d1 = (L1 - L0) * p1.dhp / 1000, w2 = (R1 - R0) * p2.hp / 1000, d2 = (R1 - R0) * p2.dhp / 1000;
  seg(L0, L0 + d1, '#ff2b2b'); seg(R1 - d2, R1, '#ff2b2b');
  const blink = (tick >> 3) & 1, g1 = b.createLinearGradient(0, Y0, 0, Y1); g1.addColorStop(0, '#f2ff5a'); g1.addColorStop(.5, '#c8f000'); g1.addColorStop(1, '#8fc400');
  const gl = b.createLinearGradient(0, Y0, 0, Y1); gl.addColorStop(0, '#ffd25a'); gl.addColorStop(1, '#ff8a00');
  const low1 = p1.hp < 300, low2 = p2.hp < 300;
  seg(L0, L0 + w1, low1 && blink ? '#ffe066' : (low1 ? gl : g1)); seg(R1 - w2, R1, low2 && blink ? '#ffe066' : (low2 ? gl : g1));
  b.fillStyle = 'rgba(255,255,255,.35)'; b.fillRect(L0, Y0 + 8, w1, 6); b.fillRect(R1 - w2, Y0 + 8, w2, 6);
  b.globalCompositeOperation = 'destination-in'; b.drawImage(m, 0, 0);
  ctx.drawImage(barCv, HX, HY, m.width * HS, m.height * HS);
}
const SS = 1244 / 2139, SX = 18, SY = 720 - 203 * SS - 2, SLOT = { L: [283, 934], R: [1210, 1855], y0: 95, y1: 146 };
function drawSuperBars(sim, tick) {
  const img = IMG.hud_super, m = IMG.hud_super_mask; if (!img || !m || !img.width) return;
  ctx.drawImage(img, SX, SY, img.width * SS, img.height * SS);
  if (!superCv) superCv = mkCanvas(m.width, m.height);
  const b = superCv.getContext('2d'); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, superCv.width, superCv.height);
  const blink = (tick >> 3) & 1;
  for (const [f, side] of [[sim.p1, 'L'], [sim.p2, 'R']]) {
    const [a0, a1] = SLOT[side], len = (a1 - a0) * Math.min(1, f.meter / 1000); if (len <= 0) continue;
    const full = f.meter >= 1000, g = b.createLinearGradient(0, SLOT.y0, 0, SLOT.y1);
    g.addColorStop(0, full && blink ? '#ffffff' : '#ff9be8'); g.addColorStop(.45, full && blink ? '#ffe3fb' : '#ff3fe0'); g.addColorStop(1, '#b0129a'); b.fillStyle = g;
    if (side === 'L') b.fillRect(a0 - 60, SLOT.y0 - 4, len + 60, SLOT.y1 - SLOT.y0 + 8); else b.fillRect(a1 - len, SLOT.y0 - 4, len + 60, SLOT.y1 - SLOT.y0 + 8);
    b.fillStyle = 'rgba(255,255,255,.35)'; if (side === 'L') b.fillRect(a0, SLOT.y0 + 14, len, 8); else b.fillRect(a1 - len, SLOT.y0 + 14, len, 8);
    b.strokeStyle = '#3a0a40'; b.lineWidth = 6; for (let k = 1; k < 5; k++) { const x = a0 + (a1 - a0) * k / 5; b.beginPath(); b.moveTo(x + 12, SLOT.y0 - 4); b.lineTo(x - 12, SLOT.y1 + 4); b.stroke(); }
  }
  b.globalCompositeOperation = 'destination-in'; b.drawImage(m, 0, 0); ctx.drawImage(superCv, SX, SY, m.width * SS, m.height * SS);
  for (const [f, x, al] of [[sim.p1, SX + 120, 'left'], [sim.p2, 1280 - SX - 120, 'right']])
    if (f.meter >= 1000 && ((tick >> 4) & 1)) strokeText('¡SÚPER LISTO!', x, SY + 36, 22, '#ffd21a', '#1a0630', 5, al);   // texto + color + forma (GDD §12)
}
/* BARRA DE VIDA (arte del usuario, hud_barra3: 2000×667, fondo transparente, dibujada para J1; J2 va en espejo).
   La cara de cada luchador va DEBAJO del marco y recortada a su ventana: nunca se sale del recuadro. */
const VB_E = 146, vbSX = x => x <= 700 ? x : x >= 1800 ? x + VB_E : 700 + (x - 700) * (1100 + VB_E) / 1100;   // la barra se alarga casi hasta el reloj (solo el tramo recto se estira)
const VB = { K: .29, x: -27, y: -36,   // pegada a la esquina
  win: [[230,158],[604,158],[628,191],[528,523],[172,523],[133,485]],   // ventana del retrato (hasta la mitad de las líneas del marco)
  bar: [[614,292],[1893 + VB_E,292],[1953 + VB_E,345],[1866 + VB_E,399],[583,399]], x0: 583, x1: 1953 + VB_E, by: 292, bh: 108,   // la vida llega hasta la punta
  wins: [[vbSX(1830),470],[vbSX(1700),470]] };   // el 1er dulce de victoria va junto al reloj
let vbTpl = null;
const vbPath = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
function vbTemplate() {   // el marco con la vida vaciada (la vida se rellena encima según la salud)
  if (vbTpl) return vbTpl;
  const im = IMG.hud_barra3; if (!im || !im.width) return null;
  const E = VB_E, W = 2000 + E, c = mkCanvas(W, 667), g = c.getContext('2d');
  g.drawImage(im, 0, 0, 700, 667, 0, 0, 700, 667); g.drawImage(im, 700, 0, 1100, 667, 700, 0, 1100 + E, 667); g.drawImage(im, 1800, 0, 200, 667, 1800 + E, 0, 200, 667);
  VB.life = mkCanvas(W, 667); VB.life.getContext('2d').drawImage(c, 0, 0);   // la vida verde del dibujo (ya alargada)
  g.globalCompositeOperation = 'destination-out'; vbPath(g, VB.bar); g.fill(); g.globalCompositeOperation = 'source-over';   // fondo de la vida: transparente
  return vbTpl = c;
}
/* Retrato de la barra: la imagen recortada (PNG sin fondo) de la selección, centrada en la cara y mirando hacia el reloj.
   El kanji de Karameru nunca se espeja: a la derecha usa su versión ya volteada. */
const HUD_PORT = { yogetta: { img: 'y_big_png' } };
const HUD_ZOOM = { gator: [1, 34], kara: [1, 0], llama: [1, 0], kat: [1, 0], yogetta: [1, 0], pig: [1, 0], skull: [1, 0] };   // [zoom, cuánto más arriba]
let vbOff = null;
/* Efectos del retrato que dependen de eventos (solo dibujo): cuadro en que se activó el súper y el último Just Defense */
const PFX = { 1: { sup: -99, jd: -99 }, 2: { sup: -99, jd: -99 } }, HURT_LEN = 26;
const VB_CRACKS = [[[300,160],[330,230],[300,280],[345,350],[320,410],[360,520]], [[330,230],[400,260],[450,240]], [[345,350],[260,380],[200,370]], [[540,200],[500,300],[530,380],[470,460]]];
const vbLine = (g, pts, dx = 0, dy = 0) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)); };
function vbPerim(t) {   // punto del contorno de la ventana del retrato, t de 0 a 1
  const W = VB.win, L = []; let tot = 0;
  for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(d); tot += d; }
  let s = ((t % 1) + 1) % 1 * tot;
  for (let i = 0; i < W.length; i++) { if (s <= L[i]) { const a = W[i], b = W[(i + 1) % W.length], k = s / L[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } s -= L[i]; }
  return W[0];
}
function star4(g, x, y, r, rot = 0) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, q = i & 1 ? r * .32 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
function star5(g, x, y, r, rot = 0) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
/* FIESTALITY: el retrato del que pierde estalla en pedazos de papel y confeti (solo dibujo; posiciones calculadas a partir del tiempo) */
const BOOM_LEN = 80, BOOM_COLS = ['#ff4fa3', '#ffd23a', '#4fd2ff', '#8cff5a', '#b46bff', '#ffffff'];
function vbBoom(side, tick) {
  const P = PFX[side]; if (!P || P.boomT == null || !P.boomCv) return;
  const t = tick - P.boomT; if (t < 0 || t > BOOM_LEN) return;
  const OX = 100, OY = 140, cv = P.boomCv, cols = 7, rows = 5, pw = 560 / cols, ph = 400 / rows, cx = 280, cy = 210;
  const rnd = k => { const x = Math.sin(k * 127.1 + side * 311.7) * 43758.5453; return x - Math.floor(x); };   // al azar pero fijo para cada pedazo
  ctx.save();
  if (t < 10) {   // destello
    ctx.globalAlpha = 1 - t / 10; ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(OX + cx, OY + cy, 120 + t * 30, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  const fade = t > BOOM_LEN - 20 ? (BOOM_LEN - t) / 20 : 1;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const k = i * rows + j, sx = i * pw, sy = j * ph, px = sx + pw / 2, py = sy + ph / 2;
    const a = Math.atan2(py - cy, px - cx) + (rnd(k) - .5) * .9, v = 14 + rnd(k + 50) * 20;
    const x = OX + px + Math.cos(a) * v * t, y = OY + py + Math.sin(a) * v * t - 10 * t + .9 * t * t, rot = (rnd(k + 90) - .5) * .5 * t;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, .5 + .5 * Math.abs(Math.cos(rot * 1.3)));   // el papel gira al volar
    ctx.drawImage(cv, sx, sy, pw, ph, -pw / 2, -ph / 2, pw, ph); ctx.restore();
  }
  for (let k = 0; k < 40; k++) {   // confeti
    const a = rnd(k + 200) * Math.PI * 2, v = 12 + rnd(k + 300) * 26, x = OX + cx + Math.cos(a) * v * t, y = OY + cy + Math.sin(a) * v * t - 8 * t + .8 * t * t, rot = rnd(k + 400) * 6 + t * .3;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = BOOM_COLS[k % BOOM_COLS.length]; ctx.fillRect(-14, -8, 28, 16); ctx.restore();
  }
  ctx.restore();
}
function vbFrameFx(f, side, tick) {   // en coordenadas del dibujo de la barra, encima del marco
  const ko = f.state === 'ko' || f.gone || f.hp <= 0, dz = f.state === 'dizzy', sv = Math.min(1, (f.stunV || 0) / STUN_MAX);
  ctx.save();
  if (!ko && f.hp <= 200) {   // VIDA CRÍTICA: marco rojo con latido (pum-pum)
    const ph = (tick % 50) / 50, beat = Math.max(Math.exp(-Math.pow((ph - .08) / .05, 2)), .75 * Math.exp(-Math.pow((ph - .26) / .05, 2)));
    vbPath(ctx, VB.win); ctx.lineJoin = 'round'; ctx.shadowColor = '#ff1a2a'; ctx.shadowBlur = 20 + 50 * beat;
    ctx.strokeStyle = 'rgba(255,' + (30 + 60 * beat | 0) + ',50,' + (.55 + .45 * beat) + ')'; ctx.lineWidth = 16 + 14 * beat; ctx.stroke(); ctx.shadowBlur = 0;
  }
  if (!ko && !dz && sv >= .6) {   // CERCA DEL MAREO: destellos amarillos alrededor del marco
    for (let i = 0; i < 7; i++) {
      const life = (tick + i * 9) % 26, a = Math.sin(Math.PI * life / 26); if (a <= .05) continue;
      const [x, y] = vbPerim(i / 7 + Math.floor((tick + i * 9) / 26) * .37);
      ctx.fillStyle = 'rgba(255,230,80,' + a + ')'; ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 18; star4(ctx, x, y, 14 + 22 * a, life * .08); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  if (dz) {   // MAREADO: caramelitos girando sobre la cabeza
    const n = HIT_CANDY.length;
    for (let i = 0; i < 6; i++) {
      const a = tick * .09 + i * Math.PI * 2 / 6, x = 380 + Math.cos(a) * 170, y = 205 + Math.sin(a) * 42, s = .7 + .3 * Math.sin(a), sp = n ? HIT_CANDY[(i * 5 + 2) % n] : null;
      ctx.globalAlpha = .55 + .45 * s;
      if (sp) { const w = 74 * s, h = w * sp.height / sp.width; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(tick * .1 + i) * .5); ctx.drawImage(sp, -w / 2, -h / 2, w, h); ctx.restore(); }
      else { ctx.fillStyle = ['#ff5fc8', '#ffe14d', '#7ff0ff'][i % 3]; ctx.beginPath(); ctx.arc(x, y, 22 * s, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  const dj = tick - (PFX[side] || {}).jd;   // JUST DEFENSE: el marco brilla celeste
  if (!ko && dj >= 0 && dj < 16) { vbPath(ctx, VB.win); ctx.shadowColor = '#6ee1ff'; ctx.shadowBlur = 40; ctx.strokeStyle = 'rgba(160,240,255,' + (1 - dj / 16) + ')'; ctx.lineWidth = 18; ctx.stroke(); ctx.shadowBlur = 0; }
  const ds = tick - (PFX[side] || {}).sup;
  if (!ko && ds >= 0 && ds < 10) { vbPath(ctx, VB.win); ctx.strokeStyle = 'rgba(255,255,255,' + (1 - ds / 10) + ')'; ctx.lineWidth = 24; ctx.stroke(); }
  ctx.restore();
}
/* VICTORIAS: un caramelo por ronda ganada, distinto según cómo se ganó (solo dibujo; se apunta al ver subir f.wins) */
function winKinds(f, side) {
  const P = PFX[side]; if (!P) return []; P.wk = P.wk || [];
  if (f.wins < P.wk.length) P.wk.length = f.wins;   // partida nueva
  while (P.wk.length < f.wins) {
    const s = typeof FT !== 'undefined' && FT && FT.sim, o = PFX[side === 1 ? 2 : 1] || {};
    P.wk.push(f.hp >= 1000 ? 'perfect' : s && s.timeUp ? 'time' : o.last === 'chip' ? 'chip' : o.last === 'super' ? 'super' : 'normal');
  }
  return P.wk;
}
const WIN_CANDY = { normal: ['#ff7ad0', '#ff3fa8', '#b0126e'], perfect: ['#fff2a0', '#ffd21a', '#c98a00'], time: ['#9fe8ff', '#3fb8ff', '#1260b0'], chip: ['#c8ff9a', '#7ad84a', '#2f8a1a'], super: ['#e6b0ff', '#b04bff', '#5a0f9e'] };
const WIN_ORDER = ['normal', 'perfect', 'time', 'chip', 'super'];
let winBoxes = null;
function winSheet() {   // hoja hud_wins (5 dulces en fila, fondo transparente): se buscan las columnas vacías
  if (winBoxes) return winBoxes; const im = IMG.hud_wins; if (!im || !im.width) return null;
  const cv = mkCanvas(im.width, im.height), g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height).data, W = im.width, H = im.height, col = new Uint8Array(W);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y += 2) if (d[(y * W + x) * 4 + 3] > 40) { col[x] = 1; break; }
  const runs = []; let a = -1; for (let x = 0; x <= W; x++) { if (x < W && col[x]) { if (a < 0) a = x; } else if (a >= 0) { if (x - a > 40) runs.push([a, x]); a = -1; } }
  winBoxes = runs.slice(0, 5).map(([x0, x1]) => { let y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = x0; x < x1; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { if (y < y0) y0 = y; if (y > y1) y1 = y; break; } return [x0, y0, x1 - x0, y1 - y0 + 1]; });
  return winBoxes;
}
function drawWinCandy(x, y, kind, tick, mir) {
  const B = winSheet(), b = B && B[WIN_ORDER.indexOf(kind)];
  if (b) {   // el dulce del usuario: cabe en unos 120 de alto (coordenadas del dibujo de la barra)
    const s = 120 / Math.max(b[2], b[3]); ctx.save(); ctx.translate(x, y); if (mir) ctx.scale(-1, 1);   // nunca en espejo
    if (kind === 'perfect' || kind === 'super') { ctx.shadowColor = kind === 'perfect' ? '#ffe680' : '#c04bff'; ctx.shadowBlur = 16 + 8 * Math.sin(tick * .15); }
    ctx.drawImage(IMG.hud_wins, b[0], b[1], b[2], b[3], -b[2] * s / 2, -b[3] * s / 2, b[2] * s, b[3] * s); ctx.restore(); return;
  }
  drawWinCandyVec(x, y, kind, tick, mir);
}
function drawWinCandyVec(x, y, kind, tick, mir) {   // respaldo mientras carga la hoja
  const [hi, mid, lo] = WIN_CANDY[kind] || WIN_CANDY.normal, R = 24;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.35);
  if (kind === 'perfect' || kind === 'super') { ctx.shadowColor = kind === 'perfect' ? '#ffe680' : '#c04bff'; ctx.shadowBlur = 22 + 10 * Math.sin(tick * .15); }
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#1a0630';
  for (const s of [-1, 1]) {   // envoltura: dos moños
    ctx.beginPath(); ctx.moveTo(s * (R - 4), -7); ctx.lineTo(s * (R + 20), -20); ctx.lineTo(s * (R + 14), 0); ctx.lineTo(s * (R + 20), 20); ctx.lineTo(s * (R - 4), 7); ctx.closePath();
    ctx.fillStyle = mid; ctx.fill(); ctx.stroke();
  }
  ctx.save();
  if (kind === 'chip') { ctx.beginPath(); ctx.rect(-80, -80, 160, 160); ctx.arc(R * .72, -R * .72, R * .5, 0, Math.PI * 2); ctx.clip('evenodd'); }   // le falta un mordisco
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(-8, -9, 2, 0, 0, R); g.addColorStop(0, hi); g.addColorStop(.55, mid); g.addColorStop(1, lo);
  ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
  if (kind === 'chip') { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip(); ctx.beginPath(); ctx.arc(R * .72, -R * .72, R * .5, 0, Math.PI * 2); ctx.lineWidth = 12; ctx.stroke(); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, R - 3, 0, Math.PI * 2); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 5;   // rayas del caramelo
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 12 - 14, -R); ctx.lineTo(k * 12 + 14, R); ctx.stroke(); } ctx.restore();
  ctx.rotate(.35); if (mir) ctx.scale(-1, 1);   // el icono siempre derecho y sin espejo
  ctx.lineWidth = 4; ctx.strokeStyle = '#1a0630'; ctx.fillStyle = '#ffffff';
  if (kind === 'perfect') { star5(ctx, 0, 1, 14, tick * .04); ctx.fill(); ctx.stroke(); }
  else if (kind === 'time') { ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.moveTo(0, 0); ctx.lineTo(6, 3); ctx.stroke(); }
  else if (kind === 'super') { ctx.beginPath(); ctx.moveTo(3, -15); ctx.lineTo(-8, 2); ctx.lineTo(0, 2); ctx.lineTo(-4, 15); ctx.lineTo(9, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fillStyle = '#fff36a'; ctx.fill(); ctx.stroke(); }
  else if (kind === 'chip') { ctx.fillStyle = '#ffffff'; ctx.fillRect(-11, -3, 6, 6); ctx.fillRect(-2, 5, 5, 5); ctx.fillRect(4, -10, 4, 4); }   // migajas
  ctx.restore();
}
function vbPortrait(f, side) {   // en coordenadas del dibujo; se dibuja ANTES que el marco
  const OX = 100, OY = 140, OW = 560, OH = 400, cx = 380, cy = 345;
  if (!vbOff) vbOff = mkCanvas(OW, OH);
  const g = vbOff.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, OW, OH);
  g.save(); g.translate(-OX, -OY); vbPath(g, VB.win); g.clip();
  const tkH = typeof FT !== 'undefined' && FT ? FT.tick : 0, hurtT = tkH - ((PFX[side] || {}).hurt ?? -999), hurtImg = IMG['hurt_' + f.id + side];
  if (hurtT >= 0 && hurtT < HURT_LEN && hurtImg && hurtImg.width && f.hp > 0) {   // CARA DE DAÑO (arte del usuario, ya recortada a la ventana, 560×400 × 2,65)
    g.restore(); g.save(); if (side === 2) { g.translate(OW, 0); g.scale(-1, 1); }   // la barra de J2 se dibuja en espejo: se compensa
    g.drawImage(hurtImg, 0, 0, OW, OH); g.restore(); g.save();
  } else {
  const ch = f.ch, F = SEL_FRAME[frameKey(f.id, f.alt ? 1 : 0)], face = side === 1 ? 1 : -1, own = F && face === 1 && F.imgR && IMG[F.imgR] && IMG[F.imgR].width;
  const key = own ? F.imgR : (SKIN2[f.id] && f.alt ? F.img : (HUD_PORT[f.id] && HUD_PORT[f.id].img) || (F && F.img)) || ch.big, img = IMG[key];
  if (img && img.width) {
    const flipS = own ? false : (ch.bigFace || 1) !== face, lx = (flipS ? -1 : 1) * (side === 2 ? -1 : 1);   // la barra de J2 ya va en espejo
    const [zm, up] = HUD_ZOOM[f.id] || [1, 0];
    g.translate(cx, cy - up); g.scale(lx, 1);
    { const hh = SKIN2[f.id] ? f.hue : (f.alt || f.hue) ? (f.hue || 160) : 0; if (hh) { try { g.filter = `hue-rotate(${hh}deg)`; } catch (e) {} } }
    if (F) {
      const k = 1.0 * F.s * (F.w / img.width) * zm, fx = own ? F.w - F.fx : F.fx;   // misma cabeza que en la selección, más grande
      g.scale(k, k); g.drawImage(img, -fx * img.width / F.w, -F.fy * img.height / F.h);
    } else { const s = 400 / Math.max(img.width, img.height); g.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s); }
    g.filter = 'none';
  }
  }
  g.restore();
  const tk = typeof FT !== 'undefined' && FT ? FT.tick : 0, P = PFX[side] || {}, ko = f.state === 'ko' || f.gone || f.hp <= 0;
  const sv = Math.min(1, (f.stunV || 0) / STUN_MAX), top0 = 158 - OY, bot = 523 - OY, dz = f.state === 'dizzy';
  if (ko) {   // K.O.: escala de grises con grietas de papel
    g.save(); g.filter = 'grayscale(1) contrast(1.1) brightness(.85)'; g.globalCompositeOperation = 'copy'; g.drawImage(vbOff, 0, 0); g.restore(); g.filter = 'none';
    g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'miter';
    for (const crack of VB_CRACKS) { g.strokeStyle = 'rgba(20,10,20,.9)'; g.lineWidth = 15; vbLine(g, crack, -OX, -OY); g.stroke(); g.strokeStyle = 'rgba(255,250,235,.85)'; g.lineWidth = 6; vbLine(g, crack, -OX + 5, -OY + 4); g.stroke(); }
  } else if (dz || sv > 0) {   // MAREO: negativo que sube por la cara (lleno y parpadeando al marearse)
    const h = (bot - top0) * (dz ? 1 : sv), top = bot - h;
    g.save(); g.beginPath(); g.rect(0, top, OW, h); g.clip(); g.filter = dz && (tk >> 2) & 1 ? 'invert(1) hue-rotate(90deg)' : 'invert(1)'; g.globalCompositeOperation = 'copy'; g.drawImage(vbOff, 0, 0); g.restore(); g.filter = 'none';
    if (!dz) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = sv > .75 ? '#ff4a3a' : '#ffe14d'; g.fillRect(0, top - 4, OW, 9); g.globalCompositeOperation = 'source-over'; }
  }
  if (!ko) {
    const ds = tk - (P.sup ?? -99);   // ACTIVACIÓN DEL SÚPER: negativo 3 cuadros y destello blanco
    if (ds >= 0 && ds < 3) { g.save(); g.filter = 'invert(1)'; g.globalCompositeOperation = 'copy'; g.drawImage(vbOff, 0, 0); g.restore(); g.filter = 'none'; }
    else if (ds >= 3 && ds < 14) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,' + (1 - (ds - 3) / 11) + ')'; g.fillRect(0, 0, OW, OH); }
    const dj = tk - (P.jd ?? -99);   // JUST DEFENSE: destello azul celeste
    if (dj >= 0 && dj < 16) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(110,225,255,' + (.75 * (1 - dj / 16)) + ')'; g.fillRect(0, 0, OW, OH); }
  }
  if (!ko && f.state === 'dazed') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,40,80,.35)'; g.fillRect(0, 0, OW, OH); }
  g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  const sh = hurtT >= 0 && hurtT < HURT_LEN ? ((PFX[side] || {}).hurtAmp || 10) * (1 - hurtT / HURT_LEN) : 0;   // el retrato tiembla con el golpe
  const PB = PFX[side] || {};
  if (PB.boomT != null && tkH >= PB.boomT) {   // FIESTALITY: el retrato revienta (se guarda una copia y se dibuja en pedazos encima del marco)
    if (!PB.boomCv) { PB.boomCv = mkCanvas(OW, OH); PB.boomCv.getContext('2d').drawImage(vbOff, 0, 0); }
    return;
  }
  ctx.drawImage(vbOff, OX + (sh ? (Math.random() * 2 - 1) * sh : 0), OY + (sh ? (Math.random() * 2 - 1) * sh * .6 : 0));
}
/* Copia reducida (una sola vez, alta calidad) de un arte fijo, para dibujarlo 1:1 cada cuadro con suavizado barato.
   El suavizado 'high' de cada cuadro rehace los mipmaps de los lienzos y tiraba los FPS a ~30. */
const SCALED_ART = new WeakMap();
function scaledArt(img, k) {
  if (!img || !img.width || k >= 1) return null; let m = SCALED_ART.get(img); if (!m) SCALED_ART.set(img, m = {});
  const key = k.toFixed(4); if (m[key]) return m[key];
  let src = img, w = img.width, h = img.height; const tw = Math.max(1, Math.round(img.width * k)), th = Math.max(1, Math.round(img.height * k));
  while (w / 2 > tw) { const t = mkCanvas(Math.round(w / 2), Math.round(h / 2)), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, t.width, t.height); src = t; w = t.width; h = t.height; }
  const c = mkCanvas(tw, th), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, tw, th); c.k = tw / img.width; return (m[key] = c);
}
function drawArt(img, k, ...a) {   // como ctx.drawImage(img, ...) pero desde la copia reducida a la escala k
  const s = scaledArt(img, k); if (!s) return ctx.drawImage(img, ...a);
  if (a.length === 2) return ctx.drawImage(s, a[0], a[1], img.width, img.height);
  if (a.length === 8) { const q = s.k; return ctx.drawImage(s, a[0] * q, a[1] * q, a[2] * q, a[3] * q, a[4], a[5], a[6], a[7]); }
  return ctx.drawImage(img, ...a);
}
function drawVidaBar(f, side, tick) {
  const tpl = vbTemplate(); if (!tpl) return;
  const K = VB.K, len = VB.x1 - VB.x0;
  f.dhp = f.dhp == null ? 1000 : f.dhp;
  if (f.dhp < f.hp) f.dhp = f.hp; else if (f.dhp > f.hp && !['hit', 'air_hit', 'thrown'].includes(f.state)) f.dhp = Math.max(f.hp, f.dhp - 8);
  ctx.save(); if (side === 2) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
  ctx.translate(VB.x, VB.y); ctx.scale(K, K); ctx.imageSmoothingQuality = 'low';
  vbPortrait(f, side);
  drawArt(tpl, K, 0, 0);
  vbFrameFx(f, side, tick);
  if (!f.gone && f.hp > 0 && PFX[side]) { PFX[side].boomT = null; PFX[side].boomCv = null; }   // ronda nueva: el retrato vuelve
  vbBoom(side, (typeof FT !== 'undefined' && FT) ? FT.tick : tick);
  ctx.save(); vbPath(ctx, VB.bar); ctx.clip();
  const w = len * Math.max(0, f.hp) / 1000, dw = len * Math.max(0, f.dhp) / 1000;
  const bg = ctx.createLinearGradient(0, VB.by, 0, VB.by + VB.bh); bg.addColorStop(0, '#4a2a30'); bg.addColorStop(1, '#24141a');
  ctx.fillStyle = bg; ctx.fillRect(VB.x0, VB.by, len + 40, VB.bh);   // vida ausente: rojo grisáceo oscuro
  ctx.fillStyle = '#ff2b2b'; ctx.fillRect(VB.x0, VB.by, dw, VB.bh);
  const gw = len * Math.min(1000, Math.max(0, f.hp) + (f.grey || 0)) / 1000;   // VIDA RECUPERABLE (bloqueos): azul
  if (f.grey > 0) { const gb = ctx.createLinearGradient(0, VB.by, 0, VB.by + VB.bh); gb.addColorStop(0, '#7fd4ff'); gb.addColorStop(1, '#1f6fe0'); ctx.fillStyle = gb; ctx.fillRect(VB.x0, VB.by, gw, VB.bh); }
  if (w > 0) {
    if (f.hp < 300) { const gr = ctx.createLinearGradient(0, VB.by, 0, VB.by + VB.bh); gr.addColorStop(0, '#ffd25a'); gr.addColorStop(1, '#ff8a00'); ctx.fillStyle = (tick >> 3) & 1 ? '#ffe066' : gr; ctx.fillRect(VB.x0, VB.by, w, VB.bh); }
    else drawArt(VB.life, K, VB.x0, VB.by, w, VB.bh, VB.x0, VB.by, w, VB.bh);   // la vida verde del propio dibujo
  }
  ctx.restore();
  const wk = winKinds(f, side);
  VB.wins.forEach(([x, y], i) => { if (f.wins > i) drawWinCandy(x, y, wk[i] || 'normal', tick, side === 2); });
  ctx.restore();
  // nombre debajo de la barra y tipo de control (sin espejo)
  const mx = x => side === 1 ? x : 1280 - x, name = tr(f.ch.name);
  strokeText(name, mx(VB.x + 600 * K), VB.y + 470 * K, 21, '#fff2c0', '#1a0630', 5, side === 1 ? 'left' : 'right', 'Bangers');
  const tag = f.cpu ? 'CPU' : '';
  strokeText(side === 1 ? (tag ? 'J1 · ' + tag : 'J1') : (tag ? tag + ' · J2' : 'J2'), mx(VB.x + 960 * K), VB.y + 466 * K, 15, f.cpu ? '#e0e0e0' : f.ctrl === 'AUTO' ? '#8fe3ff' : '#ffb0e0', '#1a0630', 4, side === 1 ? 'left' : 'right', 'Bangers');
}
const HUD_SCALE = .74;
let hudTopCv = null, sbCv = null;
/* Parte superior: se dibuja entera en un lienzo aparte y se reparte en 3 trozos:
   vida J1 pegada a la esquina izquierda, reloj al centro y vida J2 pegada a la derecha. */
let hudTopSig = '';
function drawHUDTop(sim, tick) {
  const { p1, p2 } = sim;
  if (!hudTopCv) hudTopCv = mkCanvas(1280, 200);
  // el marco de arriba (retratos, vidas, reloj) solo se vuelve a dibujar cuando cambia algo que muestra: dibujarlo entero en cada cuadro costaba ~25 FPS
  const fs_ = f => [Math.round(f.hp), Math.round(f.dhp || 0), Math.round((f.stunV || 0) * 4), f.gone ? 1 : 0, f.alt ? 1 : 0, f.hue || 0, f.wins, f.state === 'dizzy' ? 1 : 0].join(',');
  const sig = fs_(p1) + '|' + fs_(p2) + '|' + sim.timer + '|' + (sim.timer <= 10 && !sim.training ? sim.phaseT : 0) + '|' + !!sim.training;
  const regen = sig !== hudTopSig; hudTopSig = sig;
  const keep = ctx; if (regen) { ctx = hudTopCv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 200); }
  if (regen) try {
    if (IMG.hud_bar && IMG.hud_bar.width) {
      drawPortrait(p1, 148, 148, (p1.ch.bigFace || 1) !== 1); drawPortrait(p2, 1980, 148, (p2.ch.bigFace || 1) !== -1);
      ctx.drawImage(IMG.hud_bar, HX, HY, IMG.hud_bar.width * HS, IMG.hud_bar.height * HS);
    }
    drawBars(sim, tick);
    const [tx, ty] = hp_(1062, 162);
    if (sim.training) drawClockNum(sim, tx, ty + 4, 99);   // entrenamiento: siempre 99
    else drawClockNum(sim, tx, ty + 4);
    // iconos de victoria: ahora ENCIMA de la barra de vida (se borran los huecos que traía dibujados el marco debajo)
    [[808, p1], [880, p1], [1312, p2], [1240, p2]].forEach(([dx]) => { const [x, y] = hp_(dx, 269); ctx.clearRect(x - 34, y - 30, 68, 60); });
    [[808, 269, p1, 0], [880, 269, p1, 1], [1312, 269, p2, 0], [1240, 269, p2, 1]].forEach(([dx, dy, f, i]) => {
      const [x, y] = hp_(dx, dy), won = f.wins > i; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      if (won) { ctx.fillStyle = '#ff3fc0'; ctx.shadowColor = '#ffd21a'; ctx.shadowBlur = 12; ctx.fillRect(-10, -10, 20, 20); ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#fff6d0'; ctx.strokeRect(-10, -10, 20, 20); }
      else { ctx.fillStyle = 'rgba(10,4,20,.7)'; ctx.fillRect(-9, -9, 18, 18); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.strokeRect(-9, -9, 18, 18); }
      ctx.restore();
    });
  } finally { ctx = keep; }
  // Trozos (coordenadas del lienzo aparte): retrato | barra recta (se estira) | punta con rombos | reloj
  const S = HUD_SCALE, Hh = 200, y0 = 2, X = n => 18 + n * HS;
  const A0 = X(0), A1 = X(262), M1 = X(790), E1 = X(955), T1 = X(1169), RM0 = X(1334), RA0 = X(1862), RA1 = X(2123);
  const tw = (T1 - E1) * S, tx = 640 - tw / 2, ew = (M1 === 0 ? 0 : (E1 - M1)) * S, aw = (A1 - A0) * S;
  const put = (sx0, sx1, dx, dw) => ctx.drawImage(hudTopCv, sx0, 0, sx1 - sx0, Hh, dx, y0, dw, Hh * S);
  drawVidaBar(p1, 1, tick); drawVidaBar(p2, 2, tick);
  if (!sim.training && sim.timer <= 0) clockBoom(E1, T1, tx, tw, Hh, y0, S);   // 00: el marco estalla en papelitos
  else { CLOCK_BOOM = null; put(E1, T1, tx, tw); }       // reloj
}
/* RELOJ: 99–31 blanco · 30–11 amarillo con brillo · 10–06 naranja que late cada segundo · 05–01 rojo que crece 12 % cada segundo */
function drawClockNum(sim, x, y, val) {
  const t = val != null ? 99 : sim.timer, ph = val != null ? 1 : sim.phase === 'fight' ? (sim.phaseT % 60) / 60 : 1, kick = Math.max(0, 1 - ph / .35);   // justo al cambiar de segundo
  let col = '#ffffff', glow = 0, sc = 1;
  if (t <= 5) { col = '#ff3434'; sc = 1 + .12 * kick; glow = 10 + 14 * kick; }
  else if (t <= 10) { col = '#ff9a1f'; sc = 1 + .05 * kick; glow = 6 + 16 * kick; }
  else if (t <= 30) { col = '#ffe14d'; glow = 8; }
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.font = "italic 800 64px 'Barlow Condensed', 'Noto Sans JP', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const s = String(val != null ? val : Math.max(0, t)).padStart(2, '0');
  ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.strokeText(s, 0, 0);
  if (glow) { ctx.shadowColor = col; ctx.shadowBlur = glow; }
  ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.shadowBlur = 0; ctx.restore();
}
let CLOCK_BOOM = null;
function clockBoom(E1, T1, tx, tw, Hh, y0, S) {
  if (!CLOCK_BOOM) {   // se trocea el reloj (ya con "00") en pedacitos de papel que salen volando
    const w = T1 - E1, src = mkCanvas(w, Hh); src.getContext('2d').drawImage(hudTopCv, E1, 0, w, Hh, 0, 0, w, Hh);
    const P = [], cols = 7, rows = 5, cw = w / cols, chh = Hh / rows, cols2 = ['#ff4fa3', '#ffd23a', '#4fd2ff', '#8cff5a', '#b46bff', '#ffffff'];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const sx = i * cw, sy = j * chh, cx = sx + cw / 2 - w / 2, cy = sy + chh / 2 - Hh * .45, a = Math.atan2(cy, cx) + (Math.random() - .5) * .8, v = 4 + Math.random() * 7;
      P.push({ img: true, sx, sy, w: cw, h: chh, x: tx + (sx + cw / 2) * S, y: y0 + (sy + chh / 2) * S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: 0, vr: (Math.random() - .5) * .5 });
    }
    for (let k = 0; k < 26; k++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 8; P.push({ col: cols2[k % cols2.length], w: 6 + Math.random() * 8, h: 4 + Math.random() * 5, x: tx + tw / 2, y: y0 + Hh * S * .45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: Math.random() * 6, vr: (Math.random() - .5) * .6 }); }
    CLOCK_BOOM = { src, P, t: 0 };
  }
  const B = CLOCK_BOOM; B.t++;
  for (const p of B.P) {
    if (B.t > 1) { p.vy += .35; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; }
    if (p.y > 760) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, .55 + .45 * Math.abs(Math.cos(p.r * 1.7)));   // el papel se voltea al caer
    if (p.img) ctx.drawImage(B.src, p.sx, p.sy, p.w, p.h, -p.w * S / 2, -p.h * S / 2, p.w * S, p.h * S);
    else { ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
    ctx.restore();
  }
}
/* Barra de súper (tu diseño del caramelo): el número = niveles guardados; la barra = el nivel que se está llenando. */
const SB = { w: 1286, h: 252, cx: 177, cy: 138, x0: 341, x1: 1224, y0: 118, y1: 192, scale: .34 };
/* BARRA DE SÚPER (hoja del usuario): 6 estados. Ancla de cada uno = centro del número, a la altura de la barra. */
const SUP = { S: .45, ax: 52, ay: 668,
  st: { 0: [135, 107, 0], 1: [1105, 107, 1], 2: [142, 299, 2], 3: [1112, 298, 3], on: [148, 505, 4], use: [1115, 506, 5] },
  box: [[40, 22, 945, 176, 685, 159], [1010, 14, 940, 184, 1645, 159], [40, 205, 950, 184, 698, 354], [1010, 200, 955, 190, 1612, 354], [40, 400, 935, 205, 640, 579], [985, 400, 990, 220, 1612, 579]],
  seg: [[84, 322], [310, 548], [537, 796]] };
const supCv = {};
function supArt(k) {   // recorta un estado: quita el halo y el letrero de abajo
  if (supCv[k]) return supCv[k];
  const im = IMG.hud_super_hoja; if (!im || !im.width) return null;
  const [x, y, w, h, lx, ly] = SUP.box[SUP.st[k][2]], c = mkCanvas(w, h), g = c.getContext('2d');
  g.drawImage(im, x, y, w, h, 0, 0, w, h); g.clearRect(lx - x, ly - y, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data, glow = k === 'on' || k === 'use';
  for (let i = 3; i < p.length; i += 4) p[i] = glow && p[i - 3] > 150 && p[i - 1] > 190 ? p[i] : Math.max(0, Math.min(255, (p[i] - 234) * 13));
  g.putImageData(d, 0, 0); return supCv[k] = c;
}
/* BARRA DE SÚPER nueva (hoja del usuario: 8 cuadros de electricidad, 2 columnas × 4 filas, fondo transparente).
   Cada cuadro se alinea por la esquina de abajo a la izquierda de la barra. La barra limpia = mediana de los 8 (sin rayos). */
const SE = { W: 800, H: 150, L: 40, B: 110, S: .6, x: 24, y: 708,
  fr: [[68,189],[904,189],[68,406],[905,409],[68,628],[904,629],[68,847],[898,847]],   // [izquierda, abajo] de la barra en la hoja
  in: { x0: 50, x1: 719, y0: 52, y1: 101 }, shape: [[38,50],[46,41],[723,41],[753,76],[723,112],[38,112]], tip: [[719,52],[733,52],[746,76],[733,101],[719,101]] };
let seArt = null;
function superElecArt() {
  if (seArt) return seArt;
  const im = IMG.hud_super_elec; if (!im || !im.width) return null;
  const frames = SE.fr.map(([l, b]) => { const c = mkCanvas(SE.W, SE.H); c.getContext('2d').drawImage(im, SE.L - l, SE.B - b); return c; });
  const ds = frames.map(c => c.getContext('2d').getImageData(0, 0, SE.W, SE.H).data);
  const full = mkCanvas(SE.W, SE.H), fg = full.getContext('2d'), fd = fg.createImageData(SE.W, SE.H), o = fd.data, n = ds.length, idx = new Array(n);
  for (let i = 0; i < o.length; i += 4) {   // mediana por brillo: los rayos (pasajeros) desaparecen
    for (let k = 0; k < n; k++) idx[k] = k;
    idx.sort((a, b) => (ds[a][i + 3] * (ds[a][i] + ds[a][i + 1] + ds[a][i + 2])) - (ds[b][i + 3] * (ds[b][i] + ds[b][i + 1] + ds[b][i + 2])));
    const m = ds[idx[n >> 1]]; o[i] = m[i]; o[i + 1] = m[i + 1]; o[i + 2] = m[i + 2]; o[i + 3] = m[i + 3] < 120 ? 0 : m[i + 3];
  }
  fg.putImageData(fd, 0, 0);
  fg.globalCompositeOperation = 'destination-in'; vbPath(fg, SE.shape); fg.fill(); fg.globalCompositeOperation = 'source-over';   // fuera de la silueta: nada de halo
  const empty = mkCanvas(SE.W, SE.H), eg = empty.getContext('2d'); eg.drawImage(full, 0, 0);   // segmentos vacíos: oscuros y semitransparentes
  const R = SE.in, ed = eg.getImageData(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0), e = ed.data;
  for (let i = 0; i < e.length; i += 4) if (e[i + 2] > 120) { e[i] = 24; e[i + 1] = 6; e[i + 2] = 44; e[i + 3] = 150; }
  eg.putImageData(ed, R.x0, R.y0);
  return seArt = { frames, full, empty };
}
function drawSuperBar(f, side, tick) {
  const A = superElecArt(); if (!A) return;
  const m = Math.max(0, Math.min(3000, f.meter)), stocks = Math.min(3, Math.floor(m / 1000 + 1e-6)), full = stocks >= 3;
  const R = SE.in, seg = [[R.x0, 284], [290, 502], [508, R.x1]], S = SE.S;
  ctx.save(); if (side === 2) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
  ctx.translate(SE.x - SE.L * S, SE.y - SE.B * S); ctx.scale(S, S); ctx.imageSmoothingQuality = 'low';
  if (full) drawArt(A.frames[(tick >> 2) % A.frames.length], S, 0, 0);   // 3 barras: secuencia de electricidad
  else {
    drawArt(A.empty, S, 0, 0);
    let xe = R.x0; if (m > 0) { const k = Math.min(2, Math.floor(m / 1000)), p = (m - k * 1000) / 1000; xe = seg[k][0] + (seg[k][1] - seg[k][0]) * p; if (p <= 0 && k > 0) xe = seg[k - 1][1]; }
    if (xe > R.x0) { ctx.save(); ctx.beginPath(); ctx.rect(R.x0, R.y0 - 2, xe - R.x0, R.y1 - R.y0 + 4); ctx.clip(); drawArt(A.full, S, 0, 0); ctx.restore(); }
  }
  if (full) {   // al 100 % el morado llega hasta la punta
    const gr = ctx.createLinearGradient(0, R.y0, 0, R.y1); gr.addColorStop(0, '#b43cff'); gr.addColorStop(1, '#8400ee');
    ctx.fillStyle = gr; vbPath(ctx, SE.tip); ctx.fill();
  }
  if (typeof barRainbow === 'function') barRainbow(f, tick);   // MODO INSULIN: barra arcoíris (js/estelas.js)
  ctx.restore();
  if (f.ch.ammo) {   // balas del revólver sobre la barra de súper, en colores de cumpleaños
    ctx.save(); if (side === 2) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
    const COLS = ['#ff4fa3', '#ffd23a', '#4fd2ff', '#8cff5a', '#b46bff', '#ff8a3a'];
    for (let i = 0; i < f.ch.ammo; i++) {
      const x = 104 + (i % 12) * 21, y = 606, has = i < f.ammo, rl = f.move && f.move.type === 'reload' && i === f.ammo;
      ctx.fillStyle = has ? COLS[i % COLS.length] : rl && (tick >> 2) & 1 ? '#fff' : 'rgba(255,255,255,.16)'; ctx.strokeStyle = '#1a0630'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 5, y + 18); ctx.lineTo(x - 5, y + 6); ctx.quadraticCurveTo(x, y - 4, x + 5, y + 6); ctx.lineTo(x + 5, y + 18); ctx.closePath(); ctx.stroke(); ctx.fill();
      if (has) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - 3, y + 6, 2, 9); ctx.fillStyle = '#c8a040'; ctx.fillRect(x - 5, y + 15, 10, 3); }
    }
    ctx.restore();
  }
}
/* Barra de aturdimiento: fina, debajo de la vida */
function drawStunBar(f, side, tick) {
  const v = Math.min(1, (f.stunV || 0) / STUN_MAX), dz = f.state === 'dizzy';
  ctx.save(); if (side === 2) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
  const a = 322, b = 574, y0 = 101, y1 = 109, k = 5;
  const para = (x0, x1) => { ctx.beginPath(); ctx.moveTo(x0 + k, y0); ctx.lineTo(x1 + k, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); };
  para(a - 2, b + 2); ctx.fillStyle = 'rgba(10,4,20,.85)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
  if (v > 0) { const e = b - (b - a) * v; para(e, b); ctx.fillStyle = dz ? ((tick >> 2) & 1 ? '#ffffff' : '#ff3a8a') : v > .75 ? '#ff4a3a' : '#ffb21a'; ctx.fill(); }
  ctx.restore();
}
/* Barra del SUGAR BLOCK: debajo de la de aturdimiento, del color del escudo */
function drawSugarBar(f, side, tick) {
  const v = Math.max(0, Math.min(1, (f.sbar == null ? SB_MAX : f.sbar) / SB_MAX)), c = sbCol(v);
  ctx.save(); if (side === 2) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
  const a = 322, b = 574, y0 = 112, y1 = 121, k = 4, broken = v <= 0, low = c !== 'c' && c !== 'y', shielding = f.state === 'shield';
  const para = (x0, x1) => { ctx.beginPath(); ctx.moveTo(x0 + k, y0); ctx.lineTo(x1 + k, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); };
  para(a - 2, b + 2); ctx.fillStyle = 'rgba(10,4,20,.88)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = broken && (tick >> 2) & 1 ? '#ff3a3a' : low && !broken && (tick >> 3) & 1 ? '#ff8a8a' : shielding ? '#ffffff' : 'rgba(255,255,255,.55)'; ctx.stroke();
  if (v > 0) {
    const e = b - (b - a) * v; para(e, b);
    const col = c === 'c' ? ['#aefcf4', '#3ff0e0', '#0fa89c'] : c === 'y' ? ['#fff4a8', '#ffe14d', '#d9a800'] : (tick >> 2) & 1 ? ['#ffb0b0', '#ff3a3a', '#b01010'] : ['#ffd0d0', '#ff8a8a', '#d04040'];
    const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, col[0]); gr.addColorStop(.45, col[1]); gr.addColorStop(1, col[2]);
    ctx.fillStyle = shielding && (f.sbFlash || 0) > 0 ? '#ffffff' : gr; ctx.fill();
  }
  ctx.save(); para(a - 2, b + 2); ctx.clip(); ctx.strokeStyle = 'rgba(10,4,20,.9)'; ctx.lineWidth = 1.5;   // marcas cada 20 %: se lee de un vistazo cuánto escudo queda
  for (let q = 1; q < 5; q++) { const x = a + (b - a) * q / 5; ctx.beginPath(); ctx.moveTo(x + k, y0); ctx.lineTo(x, y1); ctx.stroke(); } ctx.restore();
  // icono del escudo al inicio de la barra (rombo con caramelo): rojo y parpadeante si está roto
  const ix = a - 14, iy = (y0 + y1) / 2; ctx.beginPath(); ctx.moveTo(ix, iy - 8); ctx.lineTo(ix + 8, iy); ctx.lineTo(ix, iy + 8); ctx.lineTo(ix - 8, iy); ctx.closePath();
  ctx.fillStyle = broken ? ((tick >> 2) & 1 ? '#ff3a3a' : '#3a0a10') : '#141418'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = broken ? '#ffb0b0' : c === 'c' ? '#3ff0e0' : c === 'y' ? '#ffe14d' : '#ff6a6a'; ctx.stroke();
  ctx.restore();
  if (broken) { const tx = side === 1 ? 322 + 6 : 1280 - 322 - 6; strokeText('¡BLOQUEO ROTO!', tx, 142, 12, '#ff6a6a', '#1a0630', 4, side === 1 ? 'left' : 'right', 'Press Start 2P'); }
}
function drawHUD(sim, tick, mode) {
  const { p1, p2 } = sim;
  drawHUDTop(sim, tick);
  drawSuperBar(p1, 1, tick); drawSuperBar(p2, 2, tick);  // contador de combo
  for (const [f, o] of [[p1, p2], [p2, p1]]) if (o.comboHits >= 2 && ['hit', 'air_hit', 'thrown', 'down', 'ko', 'gone'].includes(o.state)) drawComboNum(f, o);
  // avisos breves en los márgenes (Counter, Punish, Tech…)
  NOTICES.forEach((n, i) => {
    const x = n.side === 1 ? 40 : n.side === 2 ? 1240 : 640, al = n.side === 1 ? 'left' : n.side === 2 ? 'right' : 'center';
    const s = n.t < 8 ? 1.5 - n.t / 16 : 1; ctx.save(); ctx.globalAlpha = TXT_A * Math.min(1, (80 - n.t) / 20); ctx.translate(x, 452 + i * 40); ctx.scale(s, s);
    strokeText(n.text, 0, 0, 34, n.color, '#1a0630', 7, al); ctx.restore();
  });
}
/* HITS: números de la hoja hud_nums, recortados uno a uno (sin el halo gris), fijos en el lado del jugador que hace el combo */
const NUMS = {}, NUM_BOX = { 1: [60, 85, 296, 327], 2: [370, 85, 346, 327], 3: [718, 85, 315, 327], 4: [1034, 85, 322, 327], 5: [1356, 85, 362, 327],
  6: [30, 480, 326, 314], 7: [368, 480, 297, 314], 8: [665, 480, 303, 314], 9: [968, 480, 307, 314], 10: [1275, 480, 467, 314], 0: [1462, 480, 280, 314] };
const comboPop = [{}, {}, {}];
function numImg(n) {
  if (NUMS[n]) return NUMS[n];
  const im = IMG.hud_nums; if (!im || !im.width) return null;
  const [x, y, w, h] = NUM_BOX[n], c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(im, x, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 3; i < p.length; i += 4) p[i] = Math.max(0, Math.min(255, (p[i] - 120) * 2.2));
  g.putImageData(d, 0, 0); return NUMS[n] = c;
}
function drawComboNum(f, o) {
  const n = o.comboHits, parts = (n <= 10 ? [n] : String(n).split('').map(Number)).map(numImg);
  if (parts.some(c => !c)) return;
  const P = comboPop[f.side]; if (P.n !== n) { P.n = n; P.t = FT.tick; }
  const x = f.side === 1 ? 150 : 1130, y = 315;   // fijo en el lado de cada jugador
  const H = 130, k = H / 320, ov = 22, W = parts.reduce((a, c) => a + c.width * k - ov, ov);
  const s = 1 + .5 * Math.max(0, 1 - Math.abs(FT.tick - P.t) / 8);
  ctx.save(); ctx.globalAlpha = .68; ctx.translate(x, y); ctx.scale(s, s);
  let cx = -W / 2; for (const c of parts) { ctx.drawImage(c, cx, -c.height * k / 2, c.width * k, c.height * k); cx += c.width * k - ov; }
  strokeText('HITS', 0, H / 2 + 22, 34, '#fff', '#3a0f6b', 6, 'center', 'Bangers');
  ctx.restore();
}

/* K / K.O: se les quita el fondo negro (solo el que toca el borde; el contorno y el hueco de la O se quedan) */
const KOART = {};
function koArt(key) {
  if (KOART[key]) return KOART[key];
  const im = IMG[key]; if (!im || !im.width) return null;
  const w = 900, h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h), st = [];
  const add = i => { if (!seen[i] && Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 34) { seen[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
  while (st.length) {
    const i = st.pop(), x = i % w; p[i * 4 + 3] = 0;
    if (x > 0) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < w * (h - 1)) add(i + w);
  }
  g.putImageData(d, 0, 0); return KOART[key] = c;
}
function drawHudAnim() {
  const H = hudAnim; if (!H) return;
  const pic = H.k === 'title' && { 0: IMG.hud_round1, 1: IMG.hud_round2, 2: IMG.hud_final3, 3: IMG.hud_dale3 }[H.row];
  if (pic && pic.width) {   // ROUND 1 / ROUND 2 / DALE: imagen fija que entra de golpe
    const end = 280 + H.hold; if (H.t > end) { hudAnim = null; return; }
    const w = H.row === 3 ? 540 : H.row === 2 ? 780 : 860, h = w * pic.height / pic.width;
    const s = (1 + 1.4 * Math.pow(Math.max(0, 1 - H.t / 160), 2)) * (H.pulse ? 1 + .04 * Math.sin(H.t / 90) : 1);
    ctx.save(); ctx.globalAlpha = TXT_A * Math.max(0, Math.min(1, H.t / 70, (end - H.t) / 200)); ctx.translate(640, H.row === 3 ? H.y + 10 : H.y); ctx.scale(s, s); ctx.drawImage(pic, -w / 2, -h / 2, w, h); ctx.restore(); return;
  }
  if (H.k === 'title') {   // FINAL ROUND (4 cuadros que crecen)
    const im = IMG.t_rounds; if (!im || !im.width) { hudAnim = null; return; }
    const fi = Math.min(3, Math.floor(H.t / 70)), cw = im.width / 4, ch = im.height / 4;
    if (H.t > 280 + H.hold) { hudAnim = null; return; }
    const out = Math.max(0, H.t - 280 - H.hold + 200) / 200, s = 1.45 * (H.pulse && fi === 3 ? 1 + .04 * Math.sin(H.t / 90) : 1);
    ctx.save(); ctx.globalAlpha = TXT_A * (1 - out); ctx.translate(640, H.y); ctx.drawImage(im, fi * cw, H.row * ch, cw, ch, -cw * s / 2, -ch * s / 2, cw * s, ch * s); ctx.restore(); return;
  }
  if (H.k === 'ko') {   // K.O.: primero la K (golpe) y luego entra el K.O (segundo golpe)
    const second = H.t >= 450, im = koArt(second ? 'hud_ko' : 'hud_k'), end = 2100;
    if (!im || H.t > end) { hudAnim = null; return; }
    if (second && !H.hit2) { H.hit2 = true; SFX.hitH(); SFX.boom(); shake(16); }
    const t = second ? H.t - 450 : H.t, s = 1 + 1.8 * Math.pow(Math.max(0, 1 - t / 140), 2), w = second ? 820 : 430, h = w * im.height / im.width;
    ctx.save(); ctx.globalAlpha = TXT_A * Math.max(0, Math.min(1, t / 50, (end - H.t) / 250)); ctx.translate(640, H.y); ctx.scale(s, s); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return;
  }
  if (H.k === 'brawl') {   // BRAWL: entra de golpe (grande → su tamaño), se queda un instante y se desvanece
    const im = IMG.hud_brawl; if (!im || !im.width) { hudAnim = null; return; }
    const end = 1300; if (H.t > end) { hudAnim = null; return; }
    const s = 1 + 1.4 * Math.pow(Math.max(0, 1 - H.t / 160), 2), w = 860, h = w * im.height / im.width;
    ctx.save(); ctx.globalAlpha = TXT_A * Math.min(1, H.t / 70, (end - H.t) / 220); ctx.translate(640, H.y); ctx.scale(s, s); ctx.rotate(-.03); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return;
  }
  const A = HUDA[H.k], img = IMG['hud_' + H.k]; if (!img || !img.width) { hudAnim = null; return; }
  const nf = H.to - H.from + 1, idx = Math.min(nf - 1, Math.floor(H.t / A.d)), playEnd = nf * A.d;
  if (H.k === 'fight' && H.t > playEnd) { hudAnim = null; return; }
  if (H.k !== 'dale' && H.k !== 'fight' && H.t > playEnd + H.hold) { hudAnim = null; return; }
  let sc = H.scale * 1.6; if (H.k === 'dale') sc *= 1 + .05 * Math.sin(H.t / 90);
  const w = A.w * sc, h = A.h * sc; ctx.save(); ctx.translate(640, H.y); ctx.drawImage(img, (H.from + idx) * A.w, 0, A.w, A.h, -w / 2, -h / 2, w, h); ctx.restore();
}
function drawBanner(tick) {
  const T = banner; if (!T) return; const age = tick - T.t0; if (T.dur && age > T.dur) { banner = null; return; }
  const s = age < 12 ? 3 - 2 * age / 12 : 1 + .02 * Math.sin(age * .2);
  const fz = T.t === 'FIESTALITY!' && koArt('hud_fiesta');
  if (fz) {   // logo FIESTALITY (arte del usuario, sin el fondo negro)
    const w = 880, h = w * fz.height / fz.width;
    ctx.save(); ctx.globalAlpha = TXT_A; ctx.translate(640, T.y || 260); ctx.scale(s, s); ctx.drawImage(fz, -w / 2, -h / 2, w, h); ctx.restore(); return;
  }
  ctx.save(); ctx.globalAlpha = TXT_A; ctx.translate(640, T.y || 300); ctx.scale(s, s); ctx.rotate(-.05);
  strokeText(T.t, 0, 0, T.big, '#fff', INK, 0);
  ctx.restore();
}
/* Imagen de súper: entra desde el lado del luchador que lo activa.
   Las imágenes están dibujadas para el lado del J2 (derecha); para el que está a la izquierda se invierten. */
/* RAGING DRAGON: pantalla negra, el kanji 壊 de fondo y Llamato de espaldas; la calavera de su espalda se enciende y brilla */
function drawDemonCut(S) {
  // cámara lenta: la misma animación estirada a 120 cuadros (2 s)
  const t = S.t * .7, out = t > 72 ? Math.min(1, (t - 72) / 12) : 0, kj = IMG.d_kanji, bk = IMG.d_back, sk = IMG.d_skull;
  ctx.save(); ctx.fillStyle = '#000'; ctx.globalAlpha = Math.min(1, t / 5) * (1 - out); ctx.fillRect(0, 0, 1280, 720);
  if (kj && kj.width) {   // kanji de fondo: crece despacio y late
    const h = 690 * (1 + t * .0012) * (1 + .012 * Math.sin(t * .25)), w = h * kj.width / kj.height;
    ctx.globalAlpha = Math.min(1, Math.max(0, (t - 3) / 16)) * .85 * (1 - out); ctx.drawImage(kj, 640 - w / 2, 372 - h / 2, w, h);
  }
  if (bk && bk.width) {   // Llamato de espaldas sube desde abajo
    const e = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - 3) / 20)), 3), h = 640, w = h * bk.width / bk.height, x0 = 640 - w / 2, y0 = 720 - h + 50 * (1 - e) + 14;
    ctx.globalAlpha = Math.min(1, Math.max(0, (t - 3) / 10)) * (1 - out); ctx.drawImage(bk, x0, y0, w, h);
    if (sk && sk.width && t > 10) {   // calavera nueva sobre la espalda: 9 cuadros de brillo (ojos y filo se encienden) + halo
      const s = h / BACK_SKULL.h, cx = x0 + BACK_SKULL.x * s, cy = y0 + BACK_SKULL.y * s, dw = BACK_SKULL.w * s, dh = dw * 237 / 240;
      const idx = Math.floor(Math.max(0, t - 16) / 3) % 9, k = t < 16 ? 0 : idx <= 4 ? idx / 4 : (8 - idx) / 4;
      ctx.globalAlpha = Math.min(1, (t - 10) / 6) * (1 - out);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 150 * s * (.7 + .5 * k));
      gr.addColorStop(0, `rgba(255,90,230,${.55 * k})`); gr.addColorStop(1, 'rgba(255,90,230,0)'); ctx.fillStyle = gr; ctx.fillRect(cx - 220, cy - 220, 440, 440); ctx.restore();
      ctx.shadowColor = '#ff3fe0'; ctx.shadowBlur = 6 + 30 * k; ctx.drawImage(sk, idx * 240, 0, 240, 237, cx - dw / 2, cy - dh / 2, dw, dh);
    }
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = Math.min(1, Math.max(0, (t - 36) / 10)) * (1 - out);
  strokeText(S.name, 640, 668, 62, '#fff3a0', '#3a0a60', 10, 'center'); strokeText('CANDY SUPER', 640, 700, 22, '#ff6bf0', '#1a0630', 5, 'center', 'Bangers');
  ctx.restore();
}
/* El súper usa el retrato de la selección (mismo arte, mismo skin) mirando al rival: devuelve { img, flip } o null si no hay */
function superArt(f, left) {
  const F = SEL_FRAME[frameKey(f.id, f.alt ? 1 : 0)]; if (!F || !F.img) return null;
  const want = left ? 1 : -1;   // el jugador de la izquierda mira a la derecha
  if (F.imgR && IMG[F.imgR] && IMG[F.imgR].width) return { img: want === 1 ? IMG[F.imgR] : IMG[F.img], flip: false };   // versiones ya volteadas (el kanji no se espeja)
  return { img: IMG[F.img], flip: f.ch.bigFace !== want };
}
function drawSuperCut() {
  const S = superCut; if (!S) return; if (S.demon) return drawDemonCut(S); const t = S.t, f = S.f, sim = FT && FT.sim;
  const other = sim ? (f === sim.p1 ? sim.p2 : sim.p1) : null, left = other ? f.x < other.x : f.side === 1;
  ctx.save(); ctx.fillStyle = `rgba(10,0,25,${Math.min(.6, t * .06)})`; ctx.fillRect(0, 0, 1280, 720);
  const P = superArt(f, left), img = P ? P.img : IMG[f.ch.cut], out = t > 36 ? Math.min(1, (t - 36) / 10) : 0;
  const ease = 1 - Math.pow(1 - Math.min(1, t / 9), 3);
  if (P && img && img.width) {   // retrato de la selección: entra desde su lado, apoyado abajo y mirando al rival
    const h = 660, w = h * img.width / img.height, y = 720 - h;
    let x = left ? -w + ease * (w + 10) + t * .8 : 1280 - ease * (w + 10) - t * .8;
    if (out) x += (left ? -1 : 1) * out * 500;
    ctx.globalAlpha = 1 - out;
    ctx.save(); if (P.flip) { ctx.translate(x + w / 2, 0); ctx.scale(-1, 1); ctx.translate(-(x + w / 2), 0); }
    ctx.drawImage(img, x, y, w, h); ctx.restore();
  } else if (img && img.width) {
    const w = 1060, h = w * img.height / img.width, y = 360 - h / 2;
    let x = left ? -w + ease * (w - 60) + t * .8 : 1280 - ease * (w - 60) - t * .8;   // entra desde su borde
    if (out) x += (left ? -1 : 1) * out * 500;
    ctx.globalAlpha = 1 - out;
    ctx.save(); if (left) { ctx.translate(x + w / 2, 0); ctx.scale(-1, 1); ctx.translate(-(x + w / 2), 0); }
    ctx.drawImage(img, x, y, w, h); ctx.restore();
  } else {   // sin imagen: banda de color con el retrato
    ctx.globalAlpha = .9 * (1 - out); const g = ctx.createLinearGradient(0, 0, 1280, 0); g.addColorStop(0, f.ch.col); g.addColorStop(1, f.ch.col2); ctx.fillStyle = g; ctx.fillRect(0, 250, 1280, 220);
  }
  ctx.globalAlpha = 1 - out;
  const tx = left ? 1200 : 80, al = left ? 'right' : 'left';
  strokeText(S.name, tx, 560, 58, '#fff3a0', '#1a0630', 10, al);
  strokeText('CANDY SUPER', tx, 612, 26, '#ffd21a', '#1a0630', 6, al, 'Bangers');
  ctx.restore();
}

/* ---------- Entrenamiento: historial de entradas, cajas y frame data ---------- */
const DIR_GLYPH = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '•', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
function inputHistory(f) {
  // agrupa pasos iguales: [glifo, botones, duración]
  const out = []; let last = null;
  for (const b of f.buf) {
    const btn = ['L', 'M', 'H', 'SP', 'SU', 'GR'].filter((_, i) => b.p & (1 << i)).join('+');
    const key = b.d + '|' + btn;
    if (last && last.key === key && !btn) last.n++; else { last = { key, d: b.d, btn, n: 1 }; out.push(last); }
  }
  return out.slice(-14).reverse();
}
const DIR_IMG = {};
function dirImg(d) {   // íconos de dirección (los mismos de la lista de movimientos) como imagen para el lienzo
  if (DIR_IMG[d]) return DIR_IMG[d].complete && DIR_IMG[d].naturalWidth ? DIR_IMG[d] : null;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dirSVG(d).replace('class="ci" ', '')); DIR_IMG[d] = im; return null;
}
function drawBtnIcon(t, x, y, sz) { const im = IMG['ic_' + t]; if (im && im.width) ctx.drawImage(im, x - sz / 2, y - sz / 2, sz, sz); else strokeText(t, x, y, sz * .6, '#ffd21a', '#1a0630', 3, 'center', 'Bangers'); }
/* Números con el estilo de los menús (Barlow Condensed cursiva, blanco con contorno oscuro y brillo) */
function menuNum(t, x, y, size, align = 'center', fill = '#fff', sw = .22) {
  ctx.save(); ctx.font = "italic 800 " + size + "px 'Barlow Condensed', 'Noto Sans JP', sans-serif"; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * sw); ctx.strokeStyle = '#0a0418'; ctx.strokeText(t, x, y);
  ctx.shadowColor = 'rgba(180,200,255,.55)'; ctx.shadowBlur = size * .25; ctx.fillStyle = fill; ctx.fillText(t, x, y); ctx.restore();
}
function drawTrainingOverlay(sim, hist1) {
  if (SET.showData !== false) drawTrainData();
  // historial de J1 (mantiene los últimos cambios)
  if (SET.showInputs) {
    // estilo SF6: cuadros que duró · dirección · botones, con línea fina entre filas y sin fondo
    ctx.save();
    hist1.forEach((h, i) => {
      const y = 214 + i * 26; ctx.globalAlpha = 1 - i * .045;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(18, y + 13); ctx.lineTo(176, y + 13); ctx.stroke();
      menuNum(String(Math.min(99, h.n)), 44, y, 20, 'right');
      const di = dirImg(h.d); if (di) ctx.drawImage(di, 50, y - 11, 22, 22);
      if (h.btn) h.btn.split('+').forEach((b, k) => { if (/^(L|M|H)(P|K)$/.test(b)) drawBtnIcon(b, 88 + k * 23, y, 24); else strokeText(b, 78 + k * 23, y, 14, '#ffd21a', '#1a0630', 3, 'left', 'Bangers'); });
    });
    ctx.restore();
  }
}
/* Panel de DATOS DE COMBATE del entrenamiento (lado derecho, bajo la barra de vida): lo calcula trainTrack en js/main.js */
function drawTrainData() {
  const T = FT && FT.td; if (!T) return;
  const x = 1262, y0 = 214, L = (t, y, col, sz = 17) => strokeText(t, x, y, sz, col || '#fff', '#1a0630', 3, 'right', 'Bangers');
  ctx.save(); ctx.globalAlpha = .96;
  L('COMBO', y0, '#ffd21a');
  const c = T.comboT > 0 ? T.combo : null;
  if (c) { menuNum(c.hits + ' HITS', x, y0 + 32, 32, 'right', c.hits >= 5 ? '#ff7a2a' : '#fff'); L('DAÑO ' + Math.round(c.dmg), y0 + 62); L('ESCALADO ' + Math.round(c.scale * 100) + ' %', y0 + 84, c.scale < .5 ? '#ff6a6a' : '#8be22a'); if (c.juggle > 0) L('JUGGLE ' + c.juggle + ' / ' + (typeof JUGGLE_MAX === 'number' ? JUGGLE_MAX : 4), y0 + 106, c.juggle > (typeof JUGGLE_MAX === 'number' ? JUGGLE_MAX : 4) ? '#ff6a6a' : '#d9c6ff'); }
  else L('—', y0 + 28, '#b9a6d8');
  const fd = SET.frameData !== false, y1 = y0 + 140;
  if (fd) L('ÚLTIMO GOLPE', y1, '#ffd21a');
  if (!fd) { /* medidor de frame data apagado */ } else if (T.mv) { L(String(T.mv.name).slice(0, 26), y1 + 24, '#fff', 15); L('ARRANQUE ' + (T.mv.st || '—') + ' · ACTIVO ' + (T.mv.ac || '—') + ' · RECUP. ' + (T.mv.rc || '—'), y1 + 46, '#d9c6ff', 14); if (T.mv.dmg) L('DAÑO BASE ' + (Array.isArray(T.mv.dmg) ? T.mv.dmg.join('/') : T.mv.dmg), y1 + 66, '#d9c6ff', 14); }
  else if (fd) L('—', y1 + 24, '#b9a6d8');
  const y2 = y1 + 96;
  if (fd) L('VENTAJA', y2, '#ffd21a');
  if (!fd) { /* sin ventaja */ } else if (T.adv != null && T.advT > 0) L((T.adv > 0 ? '+' : '') + T.adv + ' CUADROS', y2 + 28, T.adv > 0 ? '#8be22a' : T.adv < 0 ? '#ff6a6a' : '#fff', 22); else if (fd) L('—', y2 + 24, '#b9a6d8');
  // DEPURADOR DE MOTIONS: se enciende cada comando cuya secuencia está dentro de su ventana de reconocimiento (las mismas que usa la simulación)
  if (FT.sim) {
    const f = FT.sim.p1, S = FT.sim, y3 = y2 + 66, MO = [['236', [[[2], [3], [6]], [[2], [6]]], 14], ['214', [[[2], [1], [4]], [[2], [4]]], 14], ['623', [[[6], [2, 1], [3]]], 16], ['63214', [[[6], [1, 2, 3], [4]]], 22], ['22', [[[2], [4, 5, 6, 7, 8, 9], [2]]], 16], ['236236', [[[2], [3, 6], [2], [3, 6]]], 34]];
    L('MOTIONS  ' + (f.dir || 5), y3, '#ffd21a');
    MO.forEach(([n, seq, win], i) => {
      let on = false; try { on = S.motion(f, seq, win); } catch (e) {}
      const cx = x - (i % 3) * 66, cy = y3 + 26 + Math.floor(i / 3) * 26;
      ctx.fillStyle = on ? 'rgba(139,226,42,.85)' : 'rgba(20,8,40,.55)'; ctx.strokeStyle = on ? '#e8ffb0' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - 62, cy - 11, 62, 22, 6) : ctx.rect(cx - 62, cy - 11, 62, 22); ctx.fill(); ctx.stroke();
      strokeText(n, cx - 31, cy, 14, on ? '#1a0630' : '#d9c6ff', on ? '#e8ffb0' : '#1a0630', on ? 1 : 3, 'center', 'Bangers');
    });
  }
  // VENTANA DE CANCELACIÓN del golpe de J1: arranque (azul) · activo (rojo) · recuperación (gris) · verde = desde el impacto hasta que se cierra la ventana (activo + 18 cuadros)
  const A = FT.sim && FT.sim.p1;
  if (A && A.state === 'attack' && A.move && fd) {
    const m = A.move, st = m.st || 0, ac = m.ac || 1, rc = m.rc || 0, tot = st + ac + rc, W = 360, X0 = 460, Y = 240, u = W / Math.max(tot, 24);
    ctx.globalAlpha = .95;
    ctx.fillStyle = '#3a8cff'; ctx.fillRect(X0, Y, st * u, 14);
    ctx.fillStyle = '#ff3a4a'; ctx.fillRect(X0 + st * u, Y, ac * u, 14);
    ctx.fillStyle = '#8a7aa8'; ctx.fillRect(X0 + (st + ac) * u, Y, rc * u, 14);
    if (!m.special && !m.isSuper && m.type !== 'grab') {
      const c1 = Math.min(tot, st + ac + 18) * u; ctx.strokeStyle = A.didContact ? '#8be22a' : 'rgba(139,226,42,.45)'; ctx.lineWidth = 3; ctx.strokeRect(X0 + st * u, Y - 4, Math.max(2, c1 - st * u), 22);
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(X0 + Math.min(tot, A.mf) * u - 1.5, Y - 7, 3, 28);
    strokeText((A.moveId || '') + ' · ' + st + ' / ' + ac + ' / ' + rc + (A.didContact ? ' · CANCELABLE' : ''), X0 + W / 2, Y - 14, 13, A.didContact ? '#8be22a' : '#d9c6ff', '#1a0630', 3, 'center', 'Bangers');
  }
  ctx.restore();
}
function drawBoxes(sim, cam) {
  ctx.save(); ctx.translate(-cam, 0); ctx.lineWidth = 2;
  for (const f of [sim.p1, sim.p2]) {
    const hb = f.hurtbox(); if (hb) { ctx.strokeStyle = 'rgba(60,160,255,.9)'; ctx.fillStyle = 'rgba(60,160,255,.15)'; ctx.fillRect(hb.x1, hb.y1, hb.x2 - hb.x1, hb.y2 - hb.y1); ctx.strokeRect(hb.x1, hb.y1, hb.x2 - hb.x1, hb.y2 - hb.y1); }
    const ab = sim.hitboxOf(f); if (ab) { ctx.strokeStyle = 'rgba(255,40,60,.95)'; ctx.fillStyle = 'rgba(255,40,60,.25)'; ctx.fillRect(ab.x1, ab.y1, ab.x2 - ab.x1, ab.y2 - ab.y1); ctx.strokeRect(ab.x1, ab.y1, ab.x2 - ab.x1, ab.y2 - ab.y1); }
    ctx.strokeStyle = 'rgba(60,255,120,.8)'; { const pw = f.hw * .95 + (f.gap || 0); ctx.strokeRect(f.x - pw, f.y - 40, pw * 2, 40); }   // pushbox: el choque empieza donde se tocan las figuras
    ctx.fillStyle = '#fff'; ctx.fillRect(f.x - 3, f.y - 3, 6, 6);                                         // pivote de los pies
  }
  for (const e of sim.ents) { ctx.strokeStyle = 'rgba(255,40,60,.95)'; if (e.kind === 'trap') ctx.strokeRect(e.x - 40, GROUND - 40, 80, 40); else ctx.strokeRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); }
  ctx.restore();
}

/* ---------- Fundido entre rounds ---------- */
function roundFade(sim) {
  if (sim.training) return 0;
  if (sim.phase === 'trans') return Math.min(1, sim.phaseT / 26);
  if (sim.phase === 'ko' && sim.phaseT > 0) { const end = sim.exploded ? 190 : 220, left = end - sim.phaseT; if (left < 34 && !(sim.p1.wins >= sim.need || sim.p2.wins >= sim.need)) return Math.max(0, 1 - left / 34) * .999; }
  if (sim.phase === 'intro' && sim.round > 1) return Math.max(0, 1 - sim.phaseT / 34);
  return 0;
}
