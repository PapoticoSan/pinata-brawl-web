'use strict';
/* ESTELAS (14 dic 2026). Solo presentación: lee la pelea, nunca escribe en la simulación.
   Tres piezas, cada una con su interruptor:
     slashes   las cuatro estelas de espada animadas por el autor (assets/anim/ka_corte*.webp, 8 dibujos cada una) sobre los
               golpes de espada de Karameru. En el remolino aéreo sustituyen a la estela azul dibujada por código (drawWhirl).
     insulin   MODO INSULIN al estilo del Genei Jin de Yun: copias teñidas del luchador que se quedan atrás cuando se mueve;
               si se queda en el sitio, las copias suben un poco. Sustituye a las capas de llamas de drawRageAura (el confeti sigue).
     barras    la barra de súper (abajo) se vuelve arcoíris mientras su dueño está en MODO INSULIN.
   Con un interruptor en false, esa pieza vuelve a verse como antes. Ganchos: drawFighter0 y drawSuperBar en js/render.js.
   Las hojas de los tajos salen de Karameru_Slashes.zip con E:\Karameru_GGST\scripts\s51_slashes_zip.py (solo recorta y reduce). */
const ESTELAS = { slashes: true, insulin: false, barras: false };   // insulin: false = vuelve el aura de capas de colores de piñata (drawRageAura); true = rastro de copias

/* ---------- TAJOS DE KARAMERU ---------- */
/* Estelas de espada del autor (Karameru_Slashes.zip): Vertical, Horizontal, Ascendente y Giro, 8 dibujos cada una, en dos
   paletas (Cobalto y Menta). Cada hoja es 4×2; [ancho, alto] de la celda y [px, py] = dónde cae en ella el pivote del autor
   (el centro de su celda de 1024, aquí reducida a 640). Datos de renders/slashes_zip/cortes.json. */
const KA_CORTE = { V: [495, 585, 235, 285], H: [610, 145, 305, 70], A: [550, 585, 285, 315], G: [590, 400, 290, 185] }, KA_CORTE_CELDA = 640;
for (const k in KA_CORTE) SRC['ka_corte' + k] = 'assets/anim/ka_corte' + k + '.webp';
const KA_CORTE_M = {};   // paleta Menta: solo se descarga si hay un Karameru verde en la pelea
function corteMenta(art) {
  let im = KA_CORTE_M[art]; if (!im) { im = KA_CORTE_M[art] = new Image(); im.src = 'assets/anim/ka_corte' + art + 'm.webp'; }
  return im.complete && im.naturalWidth ? im : null;
}
const KA_VERDE = 255;   // tono del color verde de la selección (setFighterColor): ese Karameru corta en Menta
/* Por golpe: hoja · x hacia delante e y sobre el piso del pivote (en alturas del luchador) · s tamaño de la celda completa del
   autor · rot giro · ring: el arco rodea el cuerpo (mitad de arriba detrás, mitad de abajo delante).
   Guía del autor: un dibujo por cuadro de juego, el dibujo 04 en el impacto (primer cuadro activo, mf = st + 1), nada después del 08, y
   espejar la capa para el otro lado (los dibujos miran a la izquierda). t0 y tk permiten cambiarlo por golpe. */
const KA_SLASH_MOVES = {
  sH: { art: 'V', x: .12, y: .68, s: 1.15, rot: .45 },  // Espadazo → Vertical
  cH: { art: 'A', x: 0, y: .8, s: 1.15, rot: .3 },      // Katana antiaérea → Ascendente
  s2: { art: 'A', x: .05, y: .85, s: 1.35, rot: .45 },  // KATANA RISING → Ascendente
  t3: { art: 'H', x: .32, y: .48, s: 1 },               // IAIGIRI → Horizontal
  jH: { art: 'G', x: 0, y: .6, s: 1.15, ring: true },   // Remolino de katana → Giro
};
KA_SLASH_MOVES.t5 = KA_SLASH_MOVES.t3;
function slashFx(f, sim, front) {
  if (!ESTELAS.slashes || f.id !== 'kara' || !f.ch.swordSheet) return false;
  const menta = f.hue === KA_VERDE && !f.alt;
  if (menta && !KA_CORTE_M.G) for (const k in KA_CORTE) corteMenta(k);   // pide las hojas Menta en cuanto aparece, no en el primer tajo
  if (f.state !== 'attack' || !f.move) return false;
  const c = KA_SLASH_MOVES[f.moveId]; if (!c) return false;
  const im0 = IMG['ka_corte' + c.art]; if (!im0 || !im0.width) return false;   // sin la hoja queda el efecto de antes
  const k = f.mf - ((f.move.st || 1) + (c.t0 != null ? c.t0 : -2)), i = Math.floor(k / (c.tk || 1));
  if (k < 0 || i > 7 || (!c.ring && !front)) return true;
  const imV = menta ? corteMenta(c.art) : null, im = imV || im0;
  const [fw, fh, px, py] = KA_CORTE[c.art], u = f.h * c.s / KA_CORTE_CELDA, sx = (i % 4) * fw, sy = (i >> 2) * fh;
  ctx.save();
  ctx.translate(f.x + f.facing * c.x * f.h, f.y - c.y * f.h);
  ctx.scale(-f.facing, 1);
  if (c.rot) ctx.rotate(c.rot);
  try { if (imV) ctx.filter = 'none'; else if (f.alt) ctx.filter = 'hue-rotate(160deg) saturate(1.2)'; } catch (e) {}   // Menta va tal cual; los demás colores, teñidos como el cuerpo
  if (c.ring) { const R = KA_CORTE_CELDA * u; ctx.beginPath(); if (front) ctx.rect(-R, 0, R * 2, R); else ctx.rect(-R, -R, R * 2, R); ctx.clip(); }
  ctx.drawImage(im, sx, sy, fw, fh, -px * u, -py * u, fw * u, fh * u);
  ctx.restore();
  return true;
}

/* ---------- MODO INSULIN: rastro de copias ---------- */
const GJ = new WeakMap(), GJ_N = 3, GJ_GAP = 6;   // 3 copias, una cada 6 cuadros de la simulación (más juntas se empastan)
function insulinTrail(f, sim) {
  if (!ESTELAS.insulin) return false;
  if (!rageOn(f)) { const o = GJ.get(f); if (o) o.shots.length = 0; return false; }
  const low = SET.fxq === 'low', n = low ? 2 : GJ_N, K = low ? .4 : .75, life = n * GJ_GAP;
  let o = GJ.get(f); if (!o) GJ.set(f, o = { shots: [], last: -99, slot: 0, col: 0 });
  if (sim.frame < o.last) { o.shots.length = 0; o.last = -99; }   // la simulación retrocedió (red): se empieza de nuevo
  const bw = f.h * 2.1, bh = f.h * 1.55;
  // las copias ya tomadas, de la más vieja a la más nueva
  o.shots = o.shots.filter(s => sim.frame - s.fr < life);
  const a0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  for (const s of o.shots) {
    const u = (sim.frame - s.fr) / life;
    const still = 1 - Math.min(1, Math.hypot(s.x - f.x, s.y - f.y) / (f.h * .3));   // 1 = sigue en el mismo sitio
    const up = still * u * f.h * .15, g = 1 + .05 * still * u;                        // quieto: la copia sube y crece un poco
    ctx.globalAlpha = a0 * (SET.reduceFlash ? .35 : .72) * (1 - u);
    ctx.drawImage(s.cv, 0, 0, s.w, s.h, s.x - bw / 2 * g, s.y - f.h * 1.4 * g - up, bw * g, bh * g);
  }
  ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
  // una copia nueva: la figura tal como se ve ahora, a media resolución y teñida de un color de papel de piñata
  if (sim.frame - o.last >= GJ_GAP && !SHADOW_PASS) {
    o.last = sim.frame;
    const W = Math.ceil(bw * K), H = Math.ceil(bh * K), cv = fcv(f, 'gj' + (o.slot = (o.slot + 1) % (GJ_N + 1)), W + 2, H + 2);
    try {
      silhouette(f, sim, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, cv, K, f.x - bw / 2, f.y - f.h * 1.4, bw, bh);
      const x = cv.g; x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .5;
      x.fillStyle = PINATA_COLS[o.col++ % 6];   // cada copia, el color siguiente x.fillRect(0, 0, W + 2, H + 2);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      o.shots.push({ cv, w: W, h: H, x: f.x, y: f.y, fr: sim.frame });
    } catch (e) {}
  }
  return true;
}

/* ---------- BARRA DE SÚPER ARCOÍRIS ---------- */
const RAINBOW = ['#ff3fa4', '#ff8a1a', '#ffd21a', '#8cff3a', '#25d0ff', '#b25bff'];
/* Se llama dentro de drawSuperBar, con la transformación de la barra puesta. Toda la barra toma el tono del arcoíris
   (lo vacío sigue oscuro) y la parte llena, además, se enciende: se sigue leyendo cuánta barra hay. */
function barRainbow(f, tick) {
  if (!ESTELAS.barras || !rageOn(f)) return;
  const R = SE.in, shape = SE.shape, x0 = shape[0][0], x1 = Math.max(...shape.map(p => p[0])), y0 = 36, hh = 82;
  const P = 260, off = (tick * (SET.reduceFlash ? 1 : 3)) % P, span = x1 - x0 + 2 * P, n = Math.ceil(span / P) * RAINBOW.length;
  const g = ctx.createLinearGradient(x0 - P + off, 0, x1 + P + off, 0);
  for (let i = 0; i <= n; i++) g.addColorStop(Math.min(1, i * (P / RAINBOW.length) / span), RAINBOW[i % RAINBOW.length]);
  const m = Math.max(0, Math.min(3000, f.meter)), k = Math.min(2, Math.floor(m / 1000)), p = (m - k * 1000) / 1000, seg = [[R.x0, 284], [290, 502], [508, R.x1]];
  let xe = m >= 3000 ? x1 : m <= 0 ? R.x0 : seg[k][0] + (seg[k][1] - seg[k][0]) * p; if (m < 3000 && p <= 0 && k > 0) xe = seg[k - 1][1];
  ctx.save(); vbPath(ctx, shape); ctx.clip();
  ctx.globalCompositeOperation = 'color'; ctx.fillStyle = g; ctx.fillRect(x0 - 4, y0, x1 - x0 + 8, hh);
  if (xe > R.x0) {
    ctx.beginPath(); ctx.rect(R.x0, R.y0 - 2, xe - R.x0, R.y1 - R.y0 + 4); ctx.clip();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .62; ctx.fillRect(x0 - 4, y0, x1 - x0 + 8, hh);
    ctx.globalAlpha = .3; ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 4, R.y0 + 5, x1 - x0 + 8, 9);   // brillo de arriba, como en la barra normal
  }
  ctx.restore();
}
