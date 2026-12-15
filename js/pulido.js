/* =====================================================================
   PULIDO — golpes, reacciones al daño, MODO INSULIN y sonido del súper (13 dic 2026)
   Capa solo visual y de sonido: lee el estado de la simulación y sus eventos, nunca los cambia (0 desync).
   Cada parte se apaga sola poniendo su interruptor en false:
     golpes    destello, anillo, rayas y onda encima de la chispa del autor (fx_hit); onda y polvo al caer derribado; estela al salir despedido
     reaccion  cuadros propios (si el personaje los trae en ANIMS) para recibir golpes, salir despedido, rebotar, quedar tendido,
               levantarse, pared, mareo, caminar, correr, dash y victoria. Hoy solo los trae Karameru (hojas ka_*).
     insulin   activación del MODO INSULIN: columna de energía, ondas en el piso, rayos, líneas de velocidad, letrero y sonido propio;
               chispazos alrededor del luchador mientras dura
     superSnd  capa de sonido debajo del archivo del autor (sfx_super_launch.mp3, que sigue sonando igual): golpe grave, carga y estallido
     avance    paso hacia el rival al golpear: el dibujo entero se adelanta lo justo para que el puño o el pie lleguen (ver AVANCE AL GOLPEAR)
   Ganchos (una línea cada uno): render.js → animExtra, drawFxPlus, lungeDraw y los desplazamientos de drawAnimPick;
   main.js → hitPlus, landPlus, insulinPlus, insulinBlowPlus, superPlus, polishTick y drawOverlayPlus.
   ===================================================================== */
const PULIDO = { golpes: true, reaccion: true, insulin: true, superSnd: true, avance: true, esquina: true, parpadeo: true };
const OVL = { flash: null, ins: null, imp: null };   // capas a pantalla completa (se dibujan encima de la pelea, debajo del HUD)
const frq = v => v - Math.floor(v);
const pulLow = () => typeof SET !== 'undefined' && SET.fxq === 'low';
const pulCalm = () => typeof SET !== 'undefined' && !!SET.reduceMotion;

/* ---------------------------------------------------------------------
   REACCIONES: qué cuadro de qué hoja toca en cada estado que antes solo giraba la imagen del cuerpo.
   Estilo Dragon Ball FighterZ: el primer cuadro del golpe es la pose extrema y se queda (el cuerpo tiembla en el sitio),
   después vuelve a la guardia; despedido gira según sube o cae, rebota al tocar el piso y se levanta de un salto.
   Devuelve undefined si el personaje no tiene esa hoja: el juego sigue con su pose de siempre.
   --------------------------------------------------------------------- */
/* PARPADEO: las hojas de reposo (quieto, agachado, caminar) existen también con los párpados a medio cerrar (…B1) y cerrados (…B2),
   con las mismas celdas. Cada ~3 s parpadea (a veces dos veces seguidas): medio, cerrado, cerrado, medio. Solo cambia la hoja que se
   dibuja; sale del reloj del luchador (f.t) y de su lado, así que no toca la simulación y se ve igual en las repeticiones. */
const BLINK_WIN = 170, BLINK_LEN = 9;
function blinkLevel(t, side) {
  const w = Math.floor(t / BLINK_WIN), h = ((w * 2654435761 + (side + 1) * 40503) >>> 0) % 9973, p = t - w * BLINK_WIN - (20 + h % (BLINK_WIN - 60));
  const one = q => q < 0 || q >= BLINK_LEN ? 0 : q < 2 || q >= BLINK_LEN - 2 ? 1 : 2;
  return one(p) || (h % 4 === 0 ? one(p - BLINK_LEN - 5) : 0);   // una de cada cuatro veces, doble
}
function blinkClip(f, A, nm) {
  if (!PULIDO.parpadeo || !A[nm + 'B2']) return nm;
  const lv = blinkLevel(f.t | 0, f.side | 0);
  return lv ? nm + 'B' + lv : nm;
}
function animExtra(f, A, a, out, wasLow) {
  if (!PULIDO.reaccion) return undefined;
  const st = f.state, now = f.t, side = f.facing === -1 ? 'L' : 'R', enter = a.ps !== st;
  if (enter) a.x0 = now;
  const el = now - (a.x0 || 0), N = nm => A[nm][side].m.n;
  const pick = (nm, i, ex) => { a.cur = nm; a.sub = ''; const r = out(nm, Math.max(0, Math.min(N(nm) - 1, i | 0))); return ex ? Object.assign(r, ex) : r; };
  const cyc = (nm, D, dir) => {   // bucle de D ticks que arranca en su primer cuadro al entrar y avanza (o retrocede) con el reloj del luchador
    const n = N(nm); if (enter || a.xc == null || a.xcn !== nm) { a.xc = 0; a.xcn = nm; } else a.xc += dir * n / D * clamp(now - a.xt, 0, 8);
    a.xt = now; return pick(nm, ((Math.floor(a.xc) % n) + n) % n);
  };
  switch (st) {
    case 'hit': {
      if (!A.hitHi) return undefined;
      const P = typeof PFX !== 'undefined' ? PFX[f.side] : null, ht = P && P.hitT != null ? P.hitT : -1;
      if (enter || ht !== a.xht || f.stun > (a.xls || 0)) {   // golpe nuevo (también en mitad de un combo): vuelve a la pose extrema
        const wasCr = enter ? (wasLow || a.ps === 'crouch' || /^c[LMH]|^crouch/.test(a.cur || '')) : a.xk === 'hitCr';   // lo golpearon agachado
        const rel = P && P.hitY != null && ht >= 0 ? (f.y - P.hitY) / f.h : .7;   // altura del golpe: 0 = pies, 1 = cabeza
        a.xk = wasCr && A.hitCr ? 'hitCr' : rel < .5 && A.hitLo ? 'hitLo' : 'hitHi';   // agachado (a cualquier altura: no se pone de pie de golpe) · al cuerpo (se dobla) · arriba (cabeza atrás)
        a.x0 = now; a.xh0 = Math.max(8, f.stun); a.xht = ht;
      }
      a.xls = f.stun;
      const n = N(a.xk), e = now - a.x0, S = a.xh0, hold = Math.min(S - 4, Math.max(5, Math.round(S * .45)));
      const r = pick(a.xk, e < hold ? 0 : 1 + Math.floor((e - hold) / Math.max(1, S - hold) * (n - 1)), { shake: pulCalm() || e > 6 ? 0 : (7 - e) * .8 });
      if (a.xk === 'hitCr') { a.cur = 'crouchIdle'; a.low = true; }   // al terminar sigue agachado o se levanta con su animación, sin salto de pose
      return r;
    }
    case 'air_hit': case 'ko': {
      if (!A.launch) return undefined;
      const air = f.y < GROUND - 2 || f.vy < 0;
      if (enter) a.xg = null;
      if (st === 'ko' && !air && A.ko) {   // K.O.: rebota y queda tendido
        if (a.xg == null) a.xg = now;
        const e = now - a.xg; return pick('ko', e < 3 ? 0 : e < 8 ? 1 : e < 14 ? 2 : 3);
      }
      const n = N('launch');
      if (f.splat) return pick('launch', n >> 1);   // en línea recta hacia la pared: cuerpo tendido en el aire
      return pick('launch', Math.round(clamp((f.vy + 11) / 22, 0, 1) * (n - 1)));   // sube · cima · cae de espaldas
    }
    case 'down': {
      if (!A.knock) return undefined;
      let i = 0; for (const [t0, fi] of [[0, 0], [3, 1], [6, 2], [9, 3], [12, 4], [16, 5]]) if (el >= t0) i = fi;   // golpe contra el piso, rebote y tendido
      return pick('knock', i);
    }
    case 'rise': {
      if (!A.rise) return undefined;
      if (enter || !a.xr0) a.xr0 = Math.max(1, f.st);
      return pick('rise', Math.floor(clamp(1 - f.st / a.xr0, 0, .999) * N('rise')));
    }
    case 'wallsplat': if (!A.wall) return undefined; return pick('wall', f.st > 16 ? 0 : f.st > 8 ? 1 : 2, { shake: pulCalm() || el > 6 ? 0 : (7 - el) * .9 });
    case 'dizzy': case 'dazed': if (!A.dizzy) return undefined; return cyc('dizzy', 64, 1);
    case 'walk': {   // el paso sigue a la velocidad real (unos 150 px por ciclo) para que los pies no patinen; hacia atrás, el mismo paso al revés
      if (!A.walk || f.crouch) return undefined;
      return cyc('walk', 150 / clamp(Math.abs(f.vx), 3, 12), f.vx * f.facing >= 0 ? 1 : -1);
    }
    case 'run': if (!A.run) return undefined; return cyc('run', 22, 1);
    case 'dash': {
      if (!A.dash) return undefined;
      if (enter || !a.xd0) a.xd0 = Math.max(1, f.st);
      return pick('dash', Math.floor(clamp(1 - f.st / a.xd0, 0, .999) * N('dash')));
    }
    case 'bdash': {
      if (!A.bdash) return undefined;
      const B = f.ch.bdash, T = B ? B.st : 16, k = clamp(1 - f.st / T, 0, .999);
      return pick('bdash', Math.floor(k * N('bdash')), { wy: B ? -Math.sin(k * Math.PI) * 46 : 0 });   // el mismo saltito hacia atrás de antes
    }
    case 'win': {
      if (!A.win || f.fsSpin || f.fsDash || f.fsLeap) return undefined;
      const n = N('win'), intro = Math.min(4, n);   // sube el puño (4 cuadros) y respira con él arriba
      return pick('win', el < intro * 9 ? Math.floor(el / 9) : n > intro ? intro - 1 + Math.floor((el - intro * 9) / 11) % (n - intro + 1) : n - 1);
    }
  }
  return undefined;
}

/* ---------------------------------------------------------------------
   EFECTOS NUEVOS (se suman a los del autor; coordenadas del mundo). Edad = FT.tick - t0; duran p.dur cuadros.
   --------------------------------------------------------------------- */
function drawFxPlus(p) {
  const k = p.k; if (k.charCodeAt(0) !== 113 || k[1] !== '_') return false;   // 'q_…'
  const age = FT.tick - p.t0; if (age < 0 || age >= p.dur) return true;   // todavía no empieza, o ya terminó (la pausa del impacto no los congela)
  const u = age / p.dur, sc = p.sc || 1;
  ctx.save();
  if (k === 'q_core') {   // destello blanco del contacto
    const r = 44 * sc * (1 + age * .45), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(255,255,255,${.95 * (1 - u)})`); g.addColorStop(.35, `rgba(255,244,190,${.6 * (1 - u)})`); g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  } else if (k === 'q_ring') {   // anillo del impacto, de canto (se abre rápido y se afina)
    const e = 1 - (1 - u) * (1 - u), r = (26 + 96 * e) * sc;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * .9; ctx.strokeStyle = p.col || '#fff3c4'; ctx.lineWidth = Math.max(1, 9 * sc * (1 - u));
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * .42, r, 0, 0, 7); ctx.stroke();
  } else if (k === 'q_lines') {   // rayas que salen disparadas en la dirección del golpe
    ctx.globalCompositeOperation = 'lighter'; ctx.translate(p.x, p.y); ctx.fillStyle = p.col || '#ffffff'; ctx.globalAlpha = (1 - u) * .95;
    for (const [an, len, w, sp] of p.rays) {
      const r0 = (14 + age * sp) * sc, L = len * sc * (1 - u * .7), c = Math.cos(an), s = Math.sin(an), nx = -s * w * (1 - u), ny = c * w * (1 - u);
      ctx.beginPath(); ctx.moveTo(c * r0 + nx, s * r0 + ny); ctx.lineTo(c * (r0 + L), s * (r0 + L)); ctx.lineTo(c * r0 - nx, s * r0 - ny); ctx.closePath(); ctx.fill();
    }
  } else if (k === 'q_wave') {   // onda de presión de los golpes fuertes
    const R = (70 + age * 26) * sc, a0 = p.dir > 0 ? 0 : Math.PI;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * .7; ctx.strokeStyle = p.col || '#ffffff'; ctx.lineWidth = Math.max(1, 14 * sc * (1 - u)); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(p.x - p.dir * R * .55, p.y, R, a0 - .75, a0 + .75); ctx.stroke();
  } else if (k === 'q_swoosh') {   // trazo del golpe: media luna que cubre el alcance real (de la punta del puño o del pie hasta donde llega el golpe)
    const cx = p.r0 * .35, rx = (p.r1 - cx) * (1 + .05 * Math.max(0, age - 2)), ry = p.hh + 18, A = 1.05, open = Math.min(1, (age + 1) / 3), fade = age < 3 ? 1 : 1 - (age - 2) / (p.dur - 2);
    const a0 = p.up ? A - 2 * A * open : -A, a1 = p.up ? A : -A + 2 * A * open;   // se abre de arriba abajo (o de abajo arriba en los golpes hacia arriba)
    ctx.translate(p.x, p.y); ctx.scale(p.dir, 1); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = p.a * fade;
    const g = ctx.createLinearGradient(cx + rx * .7, 0, cx + rx, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, p.col); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, a0, a1);
    ctx.quadraticCurveTo(cx + rx * .9, ry * Math.sin((a0 + a1) / 2) * .8, cx + rx * Math.cos(a0), ry * Math.sin(a0)); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = p.a * fade * .9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, a0, a1); ctx.stroke();   // filo blanco
  } else if (k === 'q_gshock') {   // onda a ras del piso
    const e = 1 - (1 - u) * (1 - u), rx = (40 + 170 * e) * sc, col = p.col || '#f4ecff';
    ctx.globalAlpha = (1 - u) * .85; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, 7 * (1 - u) * sc); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * .17, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = (1 - u) * .22; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * .8, rx * .12, 0, 0, 7); ctx.fill();
  } else if (k === 'q_pillar') {   // columna de energía del MODO INSULIN (rosa y amarillo de piñata)
    const w = p.h * .5 * Math.sin(Math.min(1, age / 5) * Math.PI / 2) * (1 - u * u) * (.9 + .1 * Math.sin(age * 1.7)), top = p.y - 1500;
    if (w > 1) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u * .6;
      const g = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
      g.addColorStop(0, 'rgba(255,63,164,0)'); g.addColorStop(.3, 'rgba(255,63,164,.5)'); g.addColorStop(.5, 'rgba(255,244,250,.9)'); g.addColorStop(.7, 'rgba(255,210,26,.5)'); g.addColorStop(1, 'rgba(255,210,26,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - w, top, w * 2, p.y - top);
      const R = w * 2.4, fg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); fg.addColorStop(0, 'rgba(255,255,255,.9)'); fg.addColorStop(.4, 'rgba(255,63,164,.5)'); fg.addColorStop(1, 'rgba(255,63,164,0)');
      ctx.translate(p.x, p.y); ctx.scale(1, .28); ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    }
  } else if (k === 'q_bolt') {   // chispazo: núcleo blanco con halo de color
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const fl = (age & 1) ? .55 : 1;
    for (const [lw, col, al] of [[7, p.col || '#ff3fa4', .45], [2.4, '#ffffff', .95]]) {
      ctx.globalAlpha = al * fl * (1 - u * .8); ctx.strokeStyle = col; ctx.lineWidth = lw * sc; ctx.beginPath();
      p.pts.forEach((q, i) => i ? ctx.lineTo(p.x + q[0], p.y + q[1]) : ctx.moveTo(p.x + q[0], p.y + q[1])); ctx.stroke();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1; return true;
}
function boltAt(x, y, len, ang, sc, dur, col) {
  const pts = [[0, 0]], n = 5 + (Math.random() * 3 | 0), c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 1; i <= n; i++) { const d = len * i / n, j = (Math.random() - .5) * len * .34; pts.push([c * d - s * j, s * d + c * j]); }
  FX.push({ k: 'q_bolt', x, y, pts, t0: FT.tick, dur, life: dur + 1, sc, col });
}

/* Alcance que se ve: píxeles de hoja desde el ancla hasta el punto opaco más adelantado del cuadro (se mide una vez por cuadro) */
const REACH = new WeakMap();
function frameReach(B, i) {
  let t = REACH.get(B); if (!t) REACH.set(B, t = []);
  if (t[i] != null) return t[i];
  const c = B.fr[i]; let mx = 0;
  try { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; for (let y = 0; y < h; y += 2) for (let x = w - 1; x > mx; x--) if (d[(y * w + x) * 4 + 3] > 60) { mx = x; break; } } catch (e) {}
  return t[i] = mx * (B.m.fh / c.height) - B.m.ax;
}
const reachOf = (s, f) => { const R = animPick(f, s); return R ? frameReach(R.B, R.i) * (f.h / R.B.m.figH) * (f.ch.stretchW || 1) : null; };

/* ---------------------------------------------------------------------
   AVANCE AL GOLPEAR. El alcance de cada golpe lo fijó el autor para su arte (el puño fuerte de Karameru era un tajo de espada
   que llega a 400 px); el brazo de la ilustración llega a menos y el golpe se quedaba en el aire. Aquí el dibujo entero (cuerpo,
   sombra, aura) da un paso hacia el rival mientras arranca el golpe, queda clavado en el contacto y vuelve a su sitio al recogerse.
   Solo cuando el golpe alcanza al rival donde está; un golpe al aire se queda en su sitio. Es dibujo: la simulación no cambia.
   --------------------------------------------------------------------- */
const LUNGE = new WeakMap();
let LUNGE_IN = false;
const LUNGE_MAX = 215, LUNGE_BODY = 112, LUNGE_RATE = 28;   // tope del paso · a cuánto del centro del rival queda la punta del puño o del pie · cuánto puede cambiar el paso por tick
function lungeReach(f, m) {   // hasta dónde llega el brazo o la pierna en el primer cuadro activo del golpe (píxeles del mundo)
  const S = typeof SPR !== 'undefined' ? SPR[f.id] : null, A = S && S.A, C = A && A[m.id], B = C && C[f.facing === -1 ? 'L' : 'R']; if (!B || !B.fr) return null;
  const h = B.m.hit || [0, Math.floor(B.m.n / 2), B.m.n - 1];
  return frameReach(B, Math.min(B.m.n - 1, h[1])) * (f.h / B.m.figH) * (f.ch.stretchW || 1);
}
function lungeState(f, sim) {   // una vez por tick de simulación (la pausa del impacto lo deja quieto)
  let L = LUNGE.get(f); if (!L) LUNGE.set(f, L = { key: '', x: 0, px: 0, x0: 0, tgt: 0, m: null, mf: 0, lock: false });
  if (!sim || !PULIDO.avance || !f.ch.animTrail) { L.x = L.px = 0; return L; }
  const key = f.t + '|' + f.state; if (L.key === key) return L;
  if (f.t < L.t) L.x = 0;   // ronda nueva o reinicio del entrenamiento
  L.key = key; L.t = f.t; L.px = L.x;
  const m = f.state === 'attack' ? f.move : null, o = f === sim.p1 ? sim.p2 : sim.p1;
  if (m && m.rx && m.ry && !m.air && !m.type && !m.isSuper && f.grounded !== false && o && !o.gone) {
    const fresh = L.m !== m || f.mf < L.mf; if (fresh) { L.m = m; L.x0 = L.x; L.lock = false; }   // golpe nuevo (también encadenado): sale desde donde quedó el anterior
    L.mf = f.mf;
    const st = Math.max(1, m.st), ac = Math.max(1, m.ac || 1), rc = Math.max(1, m.rc || 1), dir = f.facing;
    if (!L.lock) {   // durante el arranque sigue al rival; al hacerse activo el paso queda fijo
      // ¿alcanza el golpe al rival donde está ahora? La misma cuenta que la simulación: caja del golpe contra caja del cuerpo
      const Lo = LUNGE.get(o), dist = (o.x + (Lo ? Lo.x : 0) - f.x) * dir, far = m.rx[1] + (f.gap || 0);
      const oh = o.h * (o.grounded === false ? .8 : o.crouch ? .62 : .92), y1 = f.y - f.h * m.ry[1], y2 = f.y - f.h * m.ry[0];
      const inX = (o.x - f.x) * dir - (o.hw + (o.gap || 0)) <= far + 6 && (o.x - f.x) * dir > 0, inY = y2 > o.y - oh && y1 < o.y, vis = lungeReach(f, m);
      const want = inX && inY && vis != null ? clamp(dist - LUNGE_BODY - vis, 0, LUNGE_MAX) * dir : 0;
      L.tgt = fresh ? want : L.tgt + clamp(want - L.tgt, -LUNGE_RATE, LUNGE_RATE);
      if (f.mf > st) L.lock = true;
    }
    if (f.mf <= st) { const u = f.mf / st; L.x = L.x0 + (L.tgt - L.x0) * u * u; }                 // arranque: acelera hacia el rival
    else if (f.mf <= st + ac) L.x = L.tgt;                                                         // activo (y la pausa del impacto): clavado en el contacto
    else { const u = clamp((f.mf - st - ac) / rc, 0, 1), e = u < .2 ? 0 : (u - .2) / .8; L.x = L.tgt * (1 - e * e * (3 - 2 * e)); }   // recogida: aguanta un momento y vuelve
  } else { L.m = null; L.lock = false; L.tgt = 0; L.x *= .5; if (Math.abs(L.x) < 1.5) L.x = 0; }   // el golpe terminó o lo interrumpieron: vuelve enseguida
  return L;
}
const lungeX = (f, sim) => (f && sim ? lungeState(f, sim).x : 0);
/* Gancho de drawFighter (render.js): dibuja al luchador desplazado, con una estela corta mientras el paso es rápido */
function lungeDraw(f, sim) {
  if (LUNGE_IN || !PULIDO.avance || !sim || !f.ch.animTrail) return false;
  const L = lungeState(f, sim); if (!L.x) return false;
  LUNGE_IN = true; ctx.save(); ctx.translate(L.x, 0);
  try {
    const v = L.x - L.px;
    if (Math.abs(v) > 8 && !pulLow() && !pulCalm()) { const R = animPick(f, sim); if (R) for (let i = 2; i >= 1; i--) { ctx.save(); ctx.translate(-v * i * 1.25, 0); drawAnimPick(f, R, .09 * (3 - i), true); ctx.restore(); } }
    drawFighter(f, sim);
  } finally { ctx.restore(); LUNGE_IN = false; }
  return true;
}

/* Dónde se ve el contacto: si quien pega trae hojas propias, en la punta del puño o del pie (sin pasar del cuerpo del rival);
   si no llega, en el borde del rival, como siempre. null = la regla de siempre (bloqueos, proyectiles, otros personajes). */
function contactPlus(s, side) {
  if (!PULIDO.golpes) return null;
  const d = fighterOf(s, side), a = fighterOf(s, side === 1 ? 2 : 1);
  if (!d || !a || !a.ch.animTrail || a.state !== 'attack' || d.state === 'block') return null;
  const dir = d.x >= a.x ? 1 : -1; if (a.facing !== dir) return null;
  const reach = reachOf(s, a); if (reach == null) return null;
  const dx = d.x + lungeX(d, s), edge = dx - dir * (d.hw * .95 + (d.gap || 0)), tip = a.x + lungeX(a, s) + dir * (reach - 14), lim = dx - dir * 24;
  return dir > 0 ? Math.min(Math.max(tip, edge), lim) : Math.max(Math.min(tip, edge), lim);
}
/* Trazo del golpe: aparece en el primer cuadro activo cuando, aun con el paso, el alcance del golpe pasa de lo que se ve del brazo o la pierna (golpes en el aire) */
function swooshAt(s, f) {
  const m = f.move, reach = reachOf(s, f); if (reach == null) return;
  const lx = Math.abs(lungeX(f, s)), far = m.rx[1] + (f.gap || 0) - lx; if (far - reach < 36) return;
  const y1 = f.y - f.h * m.ry[1], y2 = f.y - f.h * m.ry[0], str = m.isSuper || m.str === 'H' ? 2 : m.str === 'M' ? 1 : 0;
  FX.push({ k: 'q_swoosh', x: f.x + lx * f.facing, y: (y1 + y2) / 2, dir: f.facing, r0: Math.max(40, reach - 46), r1: far - 6, hh: (y2 - y1) / 2, t0: FT.tick, dur: 8, life: 9,
    up: m.type === 'rising' || m.ry[1] > 1, a: [.5, .68, .85][str], col: typeof rageOn === 'function' && rageOn(f) ? 'rgba(255,95,184,.75)' : 'rgba(120,170,255,.75)' });
}

/* GOLPE: capas encima de la chispa del autor. Guarda además la altura del golpe para elegir la reacción (alta o al cuerpo). */
function hitPlus(s, e, d, str) {
  if (typeof PFX !== 'undefined' && PFX[e.f]) { PFX[e.f].hitY = e.y; PFX[e.f].hitT = FT.tick; }
  if (!PULIDO.golpes) return;
  const low = pulLow(), x = contactX(s, e.f, e.x), y = e.y, dir = e.dir || 1, sup = !!e.isSuper, T = FT.tick;
  const sc = sup ? 1.45 : str === 'H' ? 1.2 : str === 'M' ? .92 : .72;
  FX.push({ k: 'q_core', x, y, t0: T, dur: 5, life: 6, sc });
  FX.push({ k: 'q_ring', x, y, t0: T, dur: 11, life: 12, sc, col: sup ? '#ffd9f0' : '#fff3c4' });
  const n = low ? 4 : sup ? 12 : str === 'H' ? 9 : str === 'M' ? 6 : 4, base = dir > 0 ? 0 : Math.PI, rays = [];
  for (let i = 0; i < n; i++) rays.push([i < n * .7 ? base + (Math.random() - .5) * 1.7 : base + Math.PI + (Math.random() - .5) * 2.2, 46 + Math.random() * 80, 2 + Math.random() * 3.2, 10 + Math.random() * 10]);
  FX.push({ k: 'q_lines', x, y, t0: T, dur: 9, life: 10, sc, rays });
  if (str === 'H' || sup) {
    FX.push({ k: 'q_wave', x, y, t0: T + 1, dur: 10, life: 12, sc, dir });
    if (!low && !SET.reduceFlash) OVL.imp = { t0: T, x, y, dur: sup ? 9 : 6, a: sup ? .34 : .22 };   // líneas de impacto en toda la pantalla, solo un instante
  }
}
/* CAÍDA DE DERRIBO: onda a ras del piso y polvo a los lados */
function landPlus(e) {
  if (!PULIDO.golpes || !e.heavy) return;
  FX.push({ k: 'q_gshock', x: e.x, y: GROUND + 4, t0: FT.tick, dur: 15, life: 16, sc: 1 });
  if (!pulLow()) { dust(e.x - 34); dust(e.x + 34); }
}
/* Cada cuadro: estela de humo del que sale despedido y chispazos del que está en MODO INSULIN */
function polishTick(s) {
  if (!FT || !s) return; const T = FT.tick, low = pulLow();
  for (const f of [s.p1, s.p2]) {
    if (!f || f.gone) continue;
    if (PULIDO.golpes && f.ch.animTrail && f.state === 'attack' && f.move && f.move.rx && f.move.ry && !f.move.spinSword && (!f.move.type || f.move.type === 'rising' || f.move.type === 'rush') && f.mf === (f.move.st || 0) + 1) {
      const P = typeof PFX !== 'undefined' ? PFX[f.side] : null, tag = f.t - f.mf;   // un trazo por golpe (la pausa del impacto no lo repite)
      if (P && P.swTag !== tag) { P.swTag = tag; swooshAt(s, f); }
    }
    if (typeof PFX !== 'undefined' && PFX[f.side] && (f.state !== 'attack' || f.mf <= 1)) PFX[f.side].swTag = null;   // fuera del golpe se borra la marca
    if (PULIDO.avance && f.ch.animTrail && f.state === 'attack' && f.mf === 2 && !low) { const L = lungeState(f, s); if (Math.abs(L.tgt) >= 70) dust(f.x - f.facing * 26); }   // polvo en el arranque de un paso largo
    if (PULIDO.golpes && (f.state === 'air_hit' || f.state === 'ko') && f.y < GROUND - 8 && f.vx * f.vx + f.vy * f.vy > 30 && T % (low ? 4 : 2) === 0)
      FX.push({ k: 'steam', x: f.x + (Math.random() - .5) * 26, y: f.y - f.h * .45 + (Math.random() - .5) * 30, vx: -f.vx * .08, vy: -.3, r: 9 + Math.random() * 8, life: 16, max: 16 });
    if (PULIDO.insulin && !low && typeof rageOn === 'function' && rageOn(f) && T % 5 === (f.side * 2) % 5)   // un rayo cada 5 cuadros (antes cada 9), más largo y grueso
      boltAt(f.x + (Math.random() - .5) * f.h * .6, f.y - f.h * (.1 + Math.random() * .85), 36 + Math.random() * 56, Math.random() * 7, 1, 6, T % 18 < 9 ? '#ff3fa4' : '#ffd21a');
    if (SKID && SKID.side === f.side && !low && !s.hitstop && f.blowT > 0 && f.grounded && Math.abs(f.blowV) > 5 && T % 3 === 0) dust(f.x - Math.sign(f.blowV) * 30);   // polvo que dejan los pies al deslizarse tras el empuje de la esquina
  }
  if (SKID && T > SKID.end) SKID = null;
}

/* MODO INSULIN (35 % de vida): activación. Mantiene el primer plano en cámara lenta de antes y le suma el estallido. */
function insulinPlus(s, e) {
  const f = fighterOf(s, e.f), T = FT.tick, low = pulLow();
  confetti(e.x, e.y, 30); rumbleSide(e.f, .8, .9, 320);
  FT.focus = { x: e.x, y: e.y, t: 54 }; shake(13);
  FX.push({ k: 'q_pillar', x: f.x, y: GROUND + 4, h: f.h, t0: T, dur: 40, life: 41 });
  FX.push({ k: 'q_gshock', x: f.x, y: GROUND + 4, t0: T, dur: 20, life: 21, sc: 1.7, col: '#ff3fa4' });
  FX.push({ k: 'q_gshock', x: f.x, y: GROUND + 4, t0: T + 6, dur: 24, life: 31, sc: 2.4, col: '#ffd21a' });
  RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); RINGS.push({ x: e.x, y: e.y, r: 70, a: .7 });
  sparks(e.x, e.y, '#ff3fa4', low ? 10 : 26);
  if (!low) for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + (i - 3) * .42 + (Math.random() - .5) * .2; boltAt(f.x, f.y - f.h * .5, f.h * (.55 + Math.random() * .5), an, 1.1, 9 + (i & 3), i & 1 ? '#ffd21a' : '#ff3fa4'); }
  OVL.ins = { t0: T, side: e.f, x: e.x, y: e.y, dur: 60 };
  if (!SET.reduceFlash) OVL.flash = { t0: T, col: '255,80,176', a: .5, life: 12 };
  SFXP.insulin();
}
function insulinBlowPlus(e) {   // la onda que empuja al rival al activarse
  if (!PULIDO.insulin) return;
  FX.push({ k: 'q_wave', x: e.x, y: e.y, t0: FT.tick, dur: 12, life: 13, sc: 1.7, dir: e.dir || 1, col: '#ff9fd0' });
  FX.push({ k: 'q_wave', x: e.x, y: e.y, t0: FT.tick, dur: 12, life: 13, sc: 1.7, dir: -(e.dir || 1), col: '#ff9fd0' });
}
/* EMPUJE EN LA ESQUINA: al 3.er golpe seguido contra un rival arrinconado la simulación hace retroceder al atacante, con una pausa de impacto
   larga (js/sim.js, cornerPush). Aquí solo se ve y se oye: onda de choque hacia el atacante durante la pausa y polvo bajo sus pies al deslizarse. */
let SKID = null;
function pushbackPlus(s, e) {
  if (!e.corner || !PULIDO.esquina) return;
  const T = FT.tick, low = pulLow(), dir = e.dir || 1, a = fighterOf(s, e.a), stop = s.hitstop || 0;
  FX.push({ k: 'q_ring', x: e.x, y: e.y, t0: T, dur: 14, life: 15, sc: 1.5, col: '#ffffff' });
  FX.push({ k: 'q_wave', x: e.x, y: e.y, t0: T, dur: 13, life: 14, sc: 1.3, dir: -dir, col: '#ffffff' });
  FX.push({ k: 'q_wave', x: e.x, y: e.y, t0: T + 4, dur: 13, life: 18, sc: 1.75, dir: -dir, col: '#fff3c4' });
  if (a) FX.push({ k: 'q_gshock', x: a.x, y: GROUND + 4, t0: T + stop, dur: 16, life: stop + 17, sc: 1.15 });   // sale de sus pies cuando arranca el deslizamiento
  if (!low && !SET.reduceFlash) OVL.imp = { t0: T, x: e.x, y: e.y, dur: 9, a: .3 };
  shake(9); rumbleSide(e.a, .5, .7, 180);
  SKID = { side: e.a, end: T + stop + 22 };
  SFXP.pushback(stop / 60);
}
/* SÚPER: el archivo del autor sigue igual; debajo entra la capa nueva y una onda en el piso */
function superPlus(s, e) {
  if (e.quiet) return;
  if (PULIDO.superSnd) SFXP.superLayer((s.superFreeze || 46) / 60 - .02);   // la descarga cae cuando termina la pausa del súper
  if (PULIDO.golpes) { const f = fighterOf(s, e.f); FX.push({ k: 'q_gshock', x: f.x, y: GROUND + 4, t0: FT.tick, dur: 18, life: 19, sc: 1.5, col: '#ffe9a8' }); }
}

/* Capas a pantalla completa */
function w2s(x, y) { const Z = FT.zoom || 1; return [640 + (x - 640 - FT.cam) * Z, GROUND + (y - GROUND) * Z]; }
function speedLines(cx, cy, n, alpha, col, seed, inner) {
  ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const r1 = frq(Math.sin((seed + i) * 12.9898) * 43758.5453), r2 = frq(Math.sin((seed + i) * 78.233) * 12345.678);
    const an = (i + r1) / n * Math.PI * 2, w = .008 + r2 * .02, R0 = inner * (.75 + r1 * .8), R1 = 1700, c = Math.cos(an), s = Math.sin(an);
    ctx.beginPath(); ctx.moveTo(cx + c * R0, cy + s * R0); ctx.lineTo(cx + Math.cos(an - w) * R1, cy + Math.sin(an - w) * R1); ctx.lineTo(cx + Math.cos(an + w) * R1, cy + Math.sin(an + w) * R1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawOverlayPlus() {
  if (!FT) return; const T = FT.tick;
  if (OVL.flash) { const a = T - OVL.flash.t0, L = OVL.flash.life; if (a < 0 || a >= L) OVL.flash = null; else { ctx.fillStyle = `rgba(${OVL.flash.col},${OVL.flash.a * (1 - a / L)})`; ctx.fillRect(0, 0, 1280, 720); } }
  if (OVL.imp) {   // golpe fuerte: líneas de impacto alrededor del punto de contacto
    const a = T - OVL.imp.t0, D = OVL.imp.dur; if (a < 0 || a >= D) OVL.imp = null;
    else { const [cx, cy] = w2s(OVL.imp.x, OVL.imp.y); speedLines(cx, cy, 26, OVL.imp.a * (1 - a / D), a < 2 ? '#ffffff' : '#1a0630', OVL.imp.t0 * 7 + (a >> 1), 230 + a * 26); }
  }
  if (OVL.ins) {   // activación del MODO INSULIN: líneas de velocidad hacia el luchador, viñeta rosa y letrero
    const a = T - OVL.ins.t0, D = OVL.ins.dur; if (a < 0 || a >= D) { OVL.ins = null; return; }
    const io = Math.min(1, a / 5) * Math.min(1, (D - a) / 10), [cx, cy] = w2s(OVL.ins.x, OVL.ins.y), calm = pulCalm();
    const v = ctx.createRadialGradient(cx, cy, 160, cx, cy, 900); v.addColorStop(0, 'rgba(120,0,70,0)'); v.addColorStop(1, `rgba(120,0,70,${.5 * io})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 720);
    if (!calm) { speedLines(cx, cy, 34, .5 * io, '#ffffff', OVL.ins.t0 * 3 + (a >> 1) * 5, 250); speedLines(cx, cy, 20, .4 * io, '#ff5fb8', OVL.ins.t0 * 11 + (a >> 1) * 3, 300); }
    // letrero: franja inclinada que entra desde el lado del luchador y el texto que cae de golpe
    const left = OVL.ins.side === 1, inK = 1 - Math.pow(1 - Math.min(1, a / 7), 3), outK = a > D - 10 ? (a - (D - 10)) / 10 : 0, off = (1 - inK) * 1400 + outK * outK * 1500, sx = (left ? -1 : 1) * off;
    ctx.save(); ctx.translate(640 + sx, 598); ctx.rotate(-.045);
    ctx.fillStyle = 'rgba(20,2,26,.86)'; ctx.fillRect(-900, -52, 1800, 104);
    ctx.fillStyle = '#ff3fa4'; ctx.fillRect(-900, -58, 1800, 6); ctx.fillStyle = '#ffd21a'; ctx.fillRect(-900, 52, 1800, 6);
    const ts = 1 + 1.4 * Math.pow(1 - Math.min(1, a / 8), 2); ctx.scale(ts, ts);
    strokeText('¡INSULIN!', 0, 4, 96, a < 8 && (a & 1) ? '#ffffff' : '#ff3fa4', '#1a0630', 12, 'center', 'Bangers');
    ctx.restore();
  }
}

/* ---------------------------------------------------------------------
   SONIDO NUEVO (sintetizado con las piezas de core.js: tone, noise, thump, sweep). Sin tonos agudos de campana.
   Medido fuera de línea (13 dic 2026): el archivo del autor del súper (sfx_super_launch.mp3) es casi todo un estruendo grave
   de unos 100 Hz que dura 0,7 s y se apaga en 2 s; le falta ataque, subida de energía y descarga. La capa pone eso y casi nada de grave,
   para no saturar junto al archivo.
   --------------------------------------------------------------------- */
/* Dos piezas que core.js no trae: sonidos que SUBEN de tono y de volumen hasta el final (carga de energía) */
function riser(d, v, f0, f1, delay = 0, q = 1.6) {   // ruido filtrado que sube
  const a = ac(); if (!a) return; const t = a.currentTime + delay, len = Math.max(1, a.sampleRate * d | 0), b = a.createBuffer(1, len, a.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < len; i++) c[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = b; fl.type = 'bandpass'; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(v * .05, t); g.gain.exponentialRampToValueAtTime(v, t + d * .92); g.gain.linearRampToValueAtTime(.0001, t + d);   // empieza al 5 %: la subida se oye desde el principio
  src.connect(fl).connect(g).connect(SYN || SFX_GAIN); src.start(t);
}
function riseTone(f0, f1, d, v, delay = 0) {   // zumbido grave (diente de sierra) que sube mientras el filtro se abre
  const a = ac(); if (!a) return; const t = a.currentTime + delay, o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(f0 * 3, t); lp.frequency.exponentialRampToValueAtTime(Math.min(5200, f1 * 5), t + d);
  g.gain.setValueAtTime(v * .08, t); g.gain.exponentialRampToValueAtTime(v, t + d * .9); g.gain.linearRampToValueAtTime(.0001, t + d + .03);
  o.connect(lp).connect(g).connect(SYN || SFX_GAIN); o.start(t); o.stop(t + d + .05);
}
const SFXP = {
  pushback: (d = .27) => {   // empuje en la esquina: golpe seco en el choque y, al terminar la pausa, el arrastre de los pies al retroceder
    thump(165, 44, .26, .5); noise(.06, .36, 1300, 0, 'bandpass'); noise(.15, .26, 520, 0, 'bandpass');
    sweep(.3, .36, 1500, 280, 1, d); noise(.24, .18, 800, d, 'bandpass'); },
  /* SÚPER, debajo del archivo del autor. d = lo que dura la pausa del súper en segundos (46 cuadros; 30 con "reducir destellos"):
     chasquido al activar · la energía sube durante toda la pausa · descarga justo cuando el golpe sale */
  superLayer: (d = .75) => {
    const r = Math.max(.3, d - .05);
    noise(.05, .5, 2100, 0, 'bandpass'); noise(.11, .3, 900, 0, 'bandpass'); thump(170, 70, .12, .3);                 // chasquido del arranque (el ataque que al archivo le falta)
    riser(r, .28, 380, 2800, .03); riseTone(98, 392, r, .1, .03); riseTone(147, 588, r, .06, .03);                 // carga: la energía sube
    for (let i = 0; i < 8; i++) noise(.03, .12, 1400 + i * 170, .03 + r * (1 - Math.pow(.72, i + 1)), 'bandpass');    // chisporroteo que se acelera con la carga
    sweep(.5, .42, 3400, 300, 1.1, d); thump(190, 55, .3, .4, d); noise(.32, .26, 1000, d);                          // descarga: el aire sale disparado
    noise(.05, .32, 2200, d, 'bandpass');                                                                           // y su chasquido
  },
  /* MODO INSULIN (encima del estruendo del autor, que sigue sonando con la onda): golpe grave en el cuadro del destello ·
     dos latidos y la energía que sube durante la cámara lenta (54 cuadros) · descarga al volver el tiempo · azúcar que cruje */
  insulin: () => {
    thump(115, 27, 1.1, .7); noise(.5, .28, 700); noise(.08, .45, 1800, 0, 'bandpass'); noise(.2, .28, 1000, 0, 'bandpass');   // golpe del arranque
    thump(72, 36, .2, .55, .3); thump(62, 32, .26, .46, .47);                                                       // latido: lub-dub
    riser(.85, .4, 240, 2600, .06); riseTone(55, 220, .85, .2, .06); riseTone(82.5, 330, .85, .13, .06);             // gruñido que sube durante la cámara lenta
    sweep(.5, .42, 2800, 240, 1, .92); thump(95, 30, .55, .62, .92); noise(.06, .32, 1900, .92, 'bandpass');         // descarga al volver el tiempo
    for (let i = 0; i < 6; i++) noise(.045, .12, 1700 + (i % 3) * 400, 1 + i * .08, 'bandpass');                     // azúcar que cruje al final
  },
};
