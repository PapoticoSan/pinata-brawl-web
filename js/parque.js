'use strict';
/* BLACKOUT PLAZA: las diez lámparas del parque. Solo presentación: lee la pelea, nunca escribe en la simulación y usa
   Math.random (no el generador de la sim).
   Rounds 1 y 2 (música de la plaza): nadie en INSULIN, todo encendido · uno, apagón · los dos, coreografía con fallo eléctrico.
   Desde el FIGHT del round 3 (pista INSULIN, FT.plazaIns): coreografía toda la pelea, sin importar la vida.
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
  const T = { cut: 120, back: 300, rise: [40, 70], fall: [150, 260], follow: .2, leave: 180, fake: 500, hys: 60 };
  const rnd = (a, b) => a + Math.random() * (b - a);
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
      from: 0, beat: null, src: '', paused: false, round: ft.sim.round, near: [null, null], x: [null, null], v: [0, 0], step: 0, lastGroup: [], group: [], special: false };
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
    const g = pick(accent, view), fault = !L.special;   // antes del round 3: la corriente falla (intensidad irregular)
    const rise = soft ? 400 : rnd(...T.rise), fall = soft ? 800 : Math.max(T.fall[0], Math.min(T.fall[1], gap - rise - 40));
    const peak = soft ? .35 : fault ? rnd(.6, 1) : accent ? 1 : .88;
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
    const s = FT.sim, special = !!FT.plazaIns;
    if (!L || L.ft !== FT || (!special && s.phase === 'intro' && (L.mode || L.round !== s.round))) reset(FT);
    const now = performance.now(), dt = Math.min(100, now - L.now); L.now = now;
    if (FT.paused) { L.paused = true; return; }
    if (L.paused) { L.paused = false; L.beat = null; }
    L.t += dt;
    track(s);
    const playing = s.phase === 'fight' || (special && s.phase === 'intro');
    const n = [s.p1, s.p2].filter(f => !f.gone && f.hp > 0 && f.hp <= RAGE_HP).length;
    const mb = musicBeat(), hit = newBeat(mb);
    if (playing) {
      const mode = special ? 2 : n;
      if (mode !== L.mode || special !== L.special) {
        if (mode === 2) L.from = L.t + (L.mode === 0 || special ? T.cut : 0);   // apagón breve antes del primer grupo
        if (mode !== 2) L.pulse.fill(null);
        L.mode = mode; L.special = special;
      }
      if (L.mode === 2 && hit && L.t >= L.from) fire(mb, view);
    }
    const pulse = mb ? mb.pulse : Math.exp(-(L.t % T.fake) / 140);
    for (let i = 0; i < N; i++) {
      L.base[i] = L.mode === 0 ? Math.min(1, L.base[i] + dt / T.back) : Math.max(0, L.base[i] - dt / T.cut);
      const lit = L.mode === 2 && L.t >= L.from && L.near.includes(i);   // anticipo: el farol junto a cada luchador
      L.follow[i] = lit ? Math.min(T.follow, L.follow[i] + T.follow * dt / T.leave) : Math.max(0, L.follow[i] - T.follow * dt / T.leave);
      let v = 0; const p = L.pulse[i];
      if (p) {
        v = level(p, i, pulse);
        if (p.cut) { p.peak -= dt / 80; if (p.peak <= 0) v = -1; }
        if (v < 0) { L.pulse[i] = null; v = 0; }
      }
      L.I[i] = Math.max(L.base[i], L.follow[i], v);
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
