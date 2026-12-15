'use strict';
/* BLACKOUT PLAZA: las diez lámparas del parque. Solo presentación: lee la pelea, nunca escribe en la simulación y usa
   Math.random (no el generador de la sim).
   14 dic 2026 (pedido: «en el round uno vaya mostrando cómo parpadean las luces y ya en el round 2 hay un apagón. Que con la música se vuelva
   siempre y cuando suene», «un sonido de electricidad […] muy leve […] no cuando está en insulin»):
   · Round 1: todo encendido, con parpadeos sueltos de uno a tres faroles, cada vez más seguidos según avanza el round o baja la vida.
   · Round 2 en adelante: apagón. En la presentación del round 2 la corriente titila y se corta.
   · Mientras suena la pista INSULIN, en cualquier round: coreografía. Al dejar de sonar se vuelve al estado del round.
   · Sonido (T.snd): un chasquido eléctrico muy leve con cada parpadeo y con el corte del round 2. Nunca durante la coreografía.
   Coreografía: cada golpe de la canción prende a la vez un grupo cercano a los luchadores (2, o 3 en los acentos).
   Las diez capas de apagado se arman una vez recortando la imagen apagada (assets/st_parque_off.jpg) alrededor de cada lámpara. */
const PARQUE = (() => {
  /* [x, y] de la bombilla en píxeles del arte (2580×884) · alcance horizontal y vertical de su luz · peso */
  const LAMPS = [
    [253, 355, 260, 650, 0],    // 01 farol grande izquierdo
    [350, 492, 70, 90, 1.6],    // 02 fondo izquierdo
    [861, 465, 90, 110, 1.6],   // 03 fondo junto al árbol izquierdo
    [1129, 395, 200, 600, 0],   // 04 quiosco izquierdo
    [1294, 355, 160, 600, .2],  // 05 quiosco centro
    [1456, 395, 200, 600, 0],   // 06 quiosco derecho
    [1571, 507, 70, 90, 1.6],   // 07 fondo derecho 1
    [1826, 517, 75, 95, 1.6],   // 08 fondo derecho 2
    [2218, 398, 260, 650, 0],   // 09 farol grande derecho
    [2389, 445, 95, 140, 1.4],  // 10 fondo extremo derecho
  ];
  const N = LAMPS.length, W = 2580, H = 884, STEP = 8, EPS = .04;
  const WX = LAMPS.map(l => (-204 + l[0]) * 1.65);   // posición en el mundo
  const T = { cut: 120, back: 300, rise: [40, 70], fall: [150, 260], follow: .2, leave: 180, fake: 500, hys: 60,
    flGap: [[3600, 6400], [900, 1900]],   // ms entre parpadeos del round 1: al empezar → al final del round (o con alguien cerca del MODO INSULIN)
    flDur: [170, 520], flDepth: [.4, .95], flFull: 65000, flTrain: 0,   // duración y hondura de cada parpadeo · ms de pelea hasta el ritmo máximo · tope en entrenamiento
    failWait: 1000, failDur: 1200,         // round 2: espera desde el cambio de round y lo que dura el titileo antes del corte
    snd: { flick: true, cut: true, vol: 1 } };   // sonido eléctrico: parpadeos del round 1 · corte del round 2 · volumen (1 = muy leve)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hash = x => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };
  /* ¿suena la pista INSULIN? En la HISTORIA y en las repeticiones esa pista no se pone: ahí cuenta que alguien esté en MODO INSULIN */
  const insOn = s => curTrack === 'insulin' || ((G.mode === 'story' || !!FT.replay) && s.phase === 'fight' && [s.p1, s.p2].some(f => !f.gone && f.hp > 0 && f.hp <= RAGE_HP));
  /* chasquido eléctrico: dos o tres chispas de ruido agudo y un zumbido de red (100 Hz) casi inaudible */
  function zap(dur, k = 1) {
    const v = T.snd.vol * k * (SET.reduceFlash ? .6 : 1); if (v <= 0 || typeof noise !== 'function') return;
    const n = 2 + (Math.random() * 2 | 0);
    for (let i = 0; i < n; i++) noise(rnd(.012, .03), v * rnd(.035, .06), rnd(3200, 5200), i ? rnd(0, dur / 1000) : 0, 'bandpass');
    tone(100, Math.max(.08, dur / 1000), 'sawtooth', v * .014);
  }
  function cutSnd() {   // el corte: última chispa y el golpe sordo de la corriente al irse
    const v = T.snd.vol; if (v <= 0 || typeof noise !== 'function') return;
    noise(.05, v * .09, 2600, 0, 'bandpass'); noise(.16, v * .05, 700, .02, 'bandpass'); thump(95, 42, .28, v * .13); tone(100, .22, 'sawtooth', v * .02, .5);
  }
  let layers = null, L = null;

  function build() {
    const dark = IMG.st_parque_off;
    if (layers || !dark || !dark.width) return;
    const gw = Math.ceil(W / STEP), gh = Math.ceil(H / STEP), a = LAMPS.map(() => new Float32Array(gw * gh)), k = new Float64Array(N);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const x = (gx + .5) * STEP, y = (gy + .5) * STEP;
      let max = -1e9, sum = 0;
      for (let i = 0; i < N; i++) { const [lx, ly, sx, sy, w] = LAMPS[i]; k[i] = w - ((x - lx) / sx) ** 2 - ((y - ly) / sy) ** 2; if (k[i] > max) max = k[i]; }
      for (let i = 0; i < N; i++) { k[i] = Math.exp((k[i] - max) * 3); sum += k[i]; }   // ×3: cada lámpara manda en su zona; las vecinas apagadas no la tapan
      for (let i = 0; i < N; i++) a[i][gy * gw + gx] = 1 - Math.pow(EPS, k[i] / sum);
    }
    layers = a.map(al => {
      let x0 = gw, y0 = gh, x1 = -1, y1 = -1;
      for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) if (al[gy * gw + gx] > .02) { if (gx < x0) x0 = gx; if (gx > x1) x1 = gx; if (gy < y0) y0 = gy; if (gy > y1) y1 = gy; }
      const mw = x1 - x0 + 1, mh = y1 - y0 + 1, m = mkCanvas(mw, mh), mx = m.getContext('2d'), id = mx.createImageData(mw, mh);
      for (let gy = 0; gy < mh; gy++) for (let gx = 0; gx < mw; gx++) id.data[(gy * mw + gx) * 4 + 3] = Math.round(al[(gy + y0) * gw + gx + x0] * 255);
      mx.putImageData(id, 0, 0);
      const x = x0 * STEP, y = y0 * STEP, w = Math.min(W - x, mw * STEP), h = Math.min(H - y, mh * STEP), cv = mkCanvas(w, h), c = cv.getContext('2d');
      c.drawImage(dark, x, y, w, h, 0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(m, 0, 0, mw * STEP, mh * STEP);
      return { cv, x, y, w, h };
    });
  }

  function reset(ft) {
    L = { ft, t: 0, now: performance.now(), mode: 0, I: new Array(N).fill(1), base: new Array(N).fill(1), pulse: new Array(N).fill(null), follow: new Array(N).fill(0),
      from: 0, beat: null, src: '', paused: false, round: ft.sim.round, near: [null, null], x: [null, null], v: [0, 0], step: 0, lastGroup: [], group: [],
      flick: new Array(N).fill(null), nextFl: rnd(2200, 4200), tFight: 0, fail: null, failOff: false, zapT: -1e9, snd: { flick: 0, cut: 0 } };
    if (ft.sim.round >= 2 && !insOn(ft.sim)) { L.mode = 1; L.base.fill(0); L.I.fill(0); }   // por si se entra con el round ya empezado
  }

  /* ROUND 1: un parpadeo. Uno a tres faroles a la vista titilan un instante; cuanto más avanzado el round, más seguidos y más a la vez. */
  function flicker(view, p) {
    const soft = !!SET.reduceFlash, seen = [];
    for (let i = 0; i < N; i++) if (WX[i] > view[0] - 60 && WX[i] < view[1] + 60 && !L.flick[i]) seen.push(i);
    if (!seen.length) return;
    const n = Math.min(seen.length, soft ? 1 : 1 + (Math.random() < .25 + .45 * p ? 1 : 0) + (Math.random() < .3 * p ? 1 : 0));
    let dur = 0;
    for (let k = 0; k < n; k++) {
      const i = seen.splice((Math.random() * seen.length) | 0, 1)[0], d = soft ? 520 : rnd(...T.flDur);
      L.flick[i] = { t0: L.t + (k ? rnd(0, 90) : 0), dur: d, depth: soft ? .3 : rnd(...T.flDepth), seed: Math.random() * 100, soft };
      dur = Math.max(dur, d);
    }
    if (T.snd.flick) { zap(dur); L.snd.flick++; }
  }
  /* cuánto apaga un parpadeo en este instante (0 = nada, 1 = del todo) */
  function dip(f) {
    const t = L.t - f.t0; if (t < 0) return 0;
    if (f.soft) return f.depth * Math.sin(Math.PI * t / f.dur);
    const k = Math.floor(t / 42), last = Math.floor(f.dur / 42);
    return k === 0 || (k < last && hash(f.seed + k) > .45) ? f.depth * (.75 + .25 * hash(f.seed + k + .5)) : 0;
  }
  /* ROUND 2: la corriente titila cada vez más y se va. Devuelve lo que queda de luz en el farol i (1 = todo). */
  function failing(i) {
    const F = L.fail, t = L.t - F.t0; if (t < 0) return 1;
    const u = t / F.dur;
    if (F.soft) return 1 - u;
    const k = Math.floor(t / 55), off = hash(F.seed + k) < .12 + .8 * u, own = hash(F.seed + k * 1.7 + i * 3.1) < .35 * u;
    return off ? .12 : own ? .45 : 1;
  }

  /* un golpe de música nuevo desde la última lectura (nunca se disparan golpes atrasados) */
  function newBeat(mb) {
    const src = mb ? curTrack : 'reloj', n = mb ? mb.n : Math.floor(L.t / T.fake), old = L.beat, same = src === L.src;
    L.src = src; L.beat = n;
    return same && old != null && n > old && n - old <= 3;
  }

  /* farol más cercano a cada luchador (solo x: saltar no cambia de farol), con margen para no titubear a mitad de camino */
  function track(s) {
    [s.p1, s.p2].forEach((f, j) => {
      let best = 0; for (let i = 1; i < N; i++) if (Math.abs(WX[i] - f.x) < Math.abs(WX[best] - f.x)) best = i;
      const cur = L.near[j];
      if (cur == null || Math.abs(WX[cur] - f.x) - Math.abs(WX[best] - f.x) > T.hys) L.near[j] = best;
      if (L.x[j] != null) L.v[j] = L.v[j] * .8 + (f.x - L.x[j]) * .2;
      L.x[j] = f.x;
    });
  }

  /* el grupo de este golpe: 2 lámparas, o 3 en un acento */
  function pick(accent, view) {
    const seen = i => WX[i] > view[0] - 20 && WX[i] < view[1] + 20;
    const [a, b] = L.near, mover = Math.abs(L.v[0]) >= Math.abs(L.v[1]) ? 0 : 1, moving = Math.abs(L.v[mover]) > 1.5;
    const dir = moving ? Math.sign(L.v[mover]) : (L.step & 2 ? -1 : 1);
    const near = (i, avoid) => {   // la vecina visible más próxima que no esté ya elegida, primero hacia dir (null si no hay otra en cámara)
      for (let d = 1; d < N; d++) for (const j of [i + d * dir, i - d * dir]) if (j >= 0 && j < N && !avoid.includes(j) && seen(j)) return j;
      return null;
    };
    let g = [a, b === a ? near(a, [a]) ?? (a ? a - 1 : 1) : b];
    const turn = L.step % 3;
    if (moving) {   // la pareja avanza con ellos; un golpe de cada dos se adelanta un farol
      if (L.step & 1) { const lead = near(L.near[mover], g); if (lead != null) g = [L.near[mover], lead]; }
    } else if (turn === 1) {   // quietos: un farol de ancla y cambia el vecino
      const anchor = L.step % 6 < 3 ? g[0] : g[1], other = near(anchor, g); if (other != null) g = [anchor, other];
    } else if (turn === 2) {   // respuesta hacia fuera: se abre desde el centro del grupo
      const lo = Math.min(...g), hi = Math.max(...g), left = lo > 0 && seen(lo - 1) ? lo - 1 : lo, right = hi < N - 1 && seen(hi + 1) && Math.random() < .5 ? hi + 1 : hi;
      g = left !== right ? [left, right] : g;
    }
    const same = x => x.length === L.lastGroup.length && x.every(i => L.lastGroup.includes(i));
    if (!accent && same(g)) { const k = Math.random() < .5 ? 0 : 1, other = near(g[1 - k], g); if (other != null) g[k] = other; }
    if (accent) {   // una tercera: entre los dos, o por delante del que avanza, o al lado del grupo
      const lo = Math.min(...g), hi = Math.max(...g), mid = [];
      for (let i = lo + 1; i < hi; i++) if (!g.includes(i) && seen(i)) mid.push(i);
      const third = mid.length ? mid[(Math.random() * mid.length) | 0] : near(dir > 0 ? hi : lo, g);
      if (third != null) g.push(third);
    }
    L.step++; L.lastGroup = g.slice();
    return g;
  }

  function fire(mb, view) {
    const accent = mb ? mb.accent : L.step % 4 === 3, gap = (mb ? mb.gap : T.fake / 1000) * 1000, soft = !!SET.reduceFlash;
    if (soft && (L.step & 1)) { L.step++; return; }
    const g = pick(accent, view), fault = false;   // la luz sigue a la canción con intensidad limpia (el acento, a tope)
    const rise = soft ? 400 : rnd(...T.rise), fall = soft ? 800 : Math.max(T.fall[0], Math.min(T.fall[1], gap - rise - 40));
    const peak = soft ? .35 : accent ? 1 : .88;
    L.pulse.forEach((p, i) => { if (p && !g.includes(i)) p.cut = true; });   // el grupo anterior se apaga ya: nunca más de tres picos
    for (const i of g) L.pulse[i] = { t0: L.t, peak, rise, fall, fault, seed: Math.random() * 100 };
    L.group = g;
  }

  function level(p, i, pulse) {
    const t = L.t - p.t0;
    if (t < p.rise) return p.peak * t / p.rise;
    const u = (t - p.rise) / p.fall;
    if (u >= 1) return -1;
    let v = p.peak * (1 - u) * (.8 + .2 * pulse);
    if (p.fault) v *= .8 + .2 * Math.abs(Math.sin(p.seed + Math.floor(L.t / 33) * 12.9898));
    return v;
  }

  function update(view) {
    const s = FT.sim;
    if (!L || L.ft !== FT || s.round < L.round) reset(FT);
    const now = performance.now(), dt = Math.min(100, now - L.now); L.now = now;
    if (FT.paused) { L.paused = true; return; }
    if (L.paused) { L.paused = false; L.beat = null; }
    L.t += dt; L.round = s.round;
    if (s.phase === 'fight') L.tFight += dt;
    track(s);
    const mb = musicBeat(), hit = newBeat(mb);
    const mode = insOn(s) ? 2 : s.round >= 2 ? 1 : 0;   // 2 = coreografía con la pista INSULIN · 1 = apagón (round 2 en adelante) · 0 = encendido (round 1)
    if (mode !== L.mode) {
      if (mode === 2) { L.from = L.t + (L.mode === 0 ? T.cut : 0); L.fail = null; L.flick.fill(null); }   // apagón breve antes del primer grupo
      else L.pulse.fill(null);
      if (mode === 1 && L.mode === 0) L.fail = { t0: L.t + T.failWait, dur: SET.reduceFlash ? 700 : T.failDur, seed: Math.random() * 100, soft: !!SET.reduceFlash };   // se venía con luz: titila y se corta
      if (mode === 0) { L.tFight = 0; L.nextFl = L.t + rnd(1500, 3200); }
      if (mode === 1 && L.mode === 2 && T.snd.cut) { cutSnd(); L.snd.cut++; }   // la pista INSULIN calla y la plaza queda a oscuras: el mismo corte
      L.mode = mode;
    }
    if (L.mode === 2 && hit && L.t >= L.from) fire(mb, view);
    if (L.mode === 0 && L.t >= L.nextFl) {   // ROUND 1: parpadeos
      const hp = Math.min(...[s.p1, s.p2].filter(f => !f.gone).map(f => f.hp / (f.maxHp || 1000)));
      let p = Math.max(L.tFight / T.flFull, 1 - (hp - RAGE_HP / 1000) / (1 - RAGE_HP / 1000));
      p = Math.max(0, Math.min(s.training ? T.flTrain : 1, p));
      if (L.base.every(v => v > .99)) flicker(view, p);
      L.nextFl = L.t + rnd(T.flGap[0][0] + (T.flGap[1][0] - T.flGap[0][0]) * p, T.flGap[0][1] + (T.flGap[1][1] - T.flGap[0][1]) * p) * (SET.reduceFlash ? 1.8 : 1);
    }
    if (L.fail) {   // ROUND 2: el titileo y el corte
      const t = L.t - L.fail.t0;
      if (t >= L.fail.dur) { L.fail = null; L.failOff = false; if (T.snd.cut) { cutSnd(); L.snd.cut++; } }
      else if (t >= 0 && !L.fail.soft) {
        const off = failing(-1) < .5;
        if (off && !L.failOff && L.t - L.zapT > 110 && T.snd.cut) { zap(60, .8); L.zapT = L.t; }
        L.failOff = off;
      }
    }
    const pulse = mb ? mb.pulse : Math.exp(-(L.t % T.fake) / 140);
    for (let i = 0; i < N; i++) {
      L.base[i] = L.mode === 0 || L.fail ? Math.min(1, L.base[i] + dt / T.back) : Math.max(0, L.base[i] - dt / T.cut);
      const lit = L.mode === 2 && L.t >= L.from && L.near.includes(i);   // anticipo: el farol junto a cada luchador
      L.follow[i] = lit ? Math.min(T.follow, L.follow[i] + T.follow * dt / T.leave) : Math.max(0, L.follow[i] - T.follow * dt / T.leave);
      let v = 0; const p = L.pulse[i];
      if (p) {
        v = level(p, i, pulse);
        if (p.cut) { p.peak -= dt / 80; if (p.peak <= 0) v = -1; }
        if (v < 0) { L.pulse[i] = null; v = 0; }
      }
      v = Math.max(L.base[i], L.follow[i], v);
      const f = L.flick[i];
      if (f) { if (L.t - f.t0 >= f.dur) L.flick[i] = null; else v *= 1 - dip(f); }
      if (L.fail) v *= failing(i);
      L.I[i] = v;
    }
  }

  /* se llama desde drawWorldStage, dentro de la transformación de la cámara */
  function draw(xBase, yBase, S, camC, Z) {
    if (!FT) return;
    build(); update([camC - 640 / Z, camC + 640 / Z]);
    if (!layers || !L || L.I.every(v => v > .995)) return;
    const a0 = ctx.globalAlpha;
    if (L.I.every(v => v < .005)) ctx.drawImage(IMG.st_parque_off, xBase, yBase, W * S, H * S);
    else {
      const left = camC - 700 / Z, right = camC + 700 / Z;
      for (let i = 0; i < N; i++) {
        const c = layers[i], x = xBase + c.x * S, w = c.w * S;
        if (L.I[i] > .995 || x > right || x + w < left) continue;
        ctx.globalAlpha = a0 * (1 - L.I[i]);
        ctx.drawImage(c.cv, x, yBase + c.y * S, w, c.h * S);
      }
    }
    ctx.globalAlpha = a0;
  }

  return { live: false, build, draw, state: () => L, layers: () => layers, WX };
})();
