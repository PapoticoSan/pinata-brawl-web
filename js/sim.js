'use strict';
/* =====================================================================
   PIÑATA BRAWL · sim.js — Simulación determinista a 60 pasos/s (GDD §4, §21-23)
   La simulación solo recibe números de entrada por paso y usa rnd(); todo lo
   visual (partículas, sonido, voz) sale como "eventos" que dibuja render.js.
   ===================================================================== */
const DEMON_T = [5]; for (const g of [9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]) DEMON_T.push(DEMON_T[DEMON_T.length - 1] + g);
const GROUND = 662, GRAV = .95, STUN_MAX = 650;
const SB_ON = false;   // SUGAR GUARD (escudo con barra): desactivado
const GREY_WAIT = 90, GREY_RATE = 2;   // vida recuperable: espera (pasos) y ritmo
/* SUGAR BLOCK (G / L1 / LB): escudo que para todo sin chip damage. Barra de 1000: se gasta sola en 10 s
   manteniéndolo y más con cada golpe; vacía = se rompe y el personaje queda aturdido. Con 25 % de vida o
   menos ya no se rompe, pero en rojo deja pasar chip damage. Se recupera sola cuando no se usa. */
const SB_MAX = 1000, SB_DRAIN = SB_MAX / 600, SB_REGEN = SB_MAX / 420, SB_WAIT = 50;
// geometría del escenario (cada escenario puede ser más ancho; la fija la configuración del combate)
const JUMP_K = 1.07;   // saltos un poco más altos (≈15 % más de altura)
// CROSS-UP: distancia "de cerca" (px más allá de estar tocándose), dónde cae (× separación de cuerpos detrás del rival),
// velocidad máxima (× jumpX) y empuje máximo por cuadro entre cuerpos en el aire (sin saltos bruscos al caer detrás)
const CROSS_EXTRA = 140, CROSS_LAND = .7, CROSS_VMAX = 4, AIR_PUSH = 10;
// MODO INSULIN: con 35 % de vida o menos se activa solo (jugadores y CPU), pega más fuerte
// y en pantalla se rodea de un aura piñatera al ritmo de la música (con primer plano al activarse)
const DEMON_HP = 149;   // RAGING DRAGON (Llamato): solo con menos del 15 % de vida
const su4HP = f => f.moves.su4.type === 'demon' ? DEMON_HP : RAGE_HP;   // el su4 de los demás sigue en INSULIN
const RAGE_HP = 350, RAGE_DMG = 1.2, METER_K = 4.6;   // METER_K: multiplicador de carga de la barra de súper
// SUGAR COUNTER / SUGAR GUARD (parry): ventana tras el toque, bloqueo contra machacar, y pasos que el atacante queda congelado
const COUNTER_CD = 300, COUNTER_DMG = 100;   // KAWARIMI: 5 s de espera y quita el 10 % de la vida
const KARA_ATK = 1.15, KARA_DEF = .8;   // Karameru: TOP TIER: pega un 75 % más fuerte y recibe un 53 % menos
const LOTUS_CLONE_K = 1.4;   // CANDY LOTUS con el clon: 40 % más de daño
const CLONE_DELAY = 14;   // retraso del KAGE BUNSHIN respecto a Karameru
const SC_COST = 500;   // SPECIAL CANCEL: media barra
const SUPER_K = 1.25, SUPER_MIN_SCALE = .5, SUPER_CAP_K = 1.35;   // SÚPERS (todos los personajes): +25 % de daño, el escalado del combo nunca los baja de la mitad y pueden pasar el tope de combo
const JUGGLE_MAX = 4, STUN_DECAY_FROM = 6;   // juggle: a partir del 5.º golpe aéreo del mismo combo el rival cae · aturdimiento en el suelo: -4 % por golpe desde el 7.º (mínimo 60 %)
const DMG_K = .78, COMBO_CAP = 300, CAP_KARA = 310;   // daño general y máximo que quita un combo (de 1000)
const CARRY = 1.6;   // Karameru CPU: empuja más y sigue pegada (lleva al rival a la esquina)
const BLOCK_PUSH = 1.8, HIT_PUSH = 1.3;   // empuje al bloquear y al recibir un golpe
/* ESQUINA: el rival arrinconado no puede retroceder, así que al 3.er golpe directo seguido que recibe ahí (acertado o bloqueado) el que
   retrocede es el atacante, con una pausa de impacto más larga; se repite cada 3 golpes. NEAR: a cuánto de la pared cuenta como arrinconado ·
   WIN: pasos como máximo entre un golpe y el siguiente · PUSH: cuánto retrocede el atacante (px) · STOP: pasos de pausa de impacto. */
const CORNER_NEAR = 40, CORNER_WIN = 75, CORNER_HITS = 3, CORNER_PUSH = 160, CORNER_STOP = 16;
const GRAB_TOUCH = 2;   // AGARRES: un agarre siempre alcanza a un rival al que se está tocando, con este margen (px) más allá del contacto
const PARRY_WIN = 8, PARRY_LOCK = 22, PARRY_FREEZE = 18;
const WHIFF_RC = 10;   // cuadros extra de recuperación cuando un golpe falla (whiff punish)
// KAGE BUNSHIN: cuadros que el clon sujeta al rival · distancia mínima entre el rival y el clon (pared invisible)
const KAGE_HOLD = 80, KAGE_WALL = 92;
let WORLD_W = 1920, WL = 50, WR = 1870, MAXGAP = 1360;
function setGeo(g) { g = g || {}; WORLD_W = g.w || 1920; WL = g.wl != null ? g.wl : 50; WR = g.wr != null ? g.wr : WORLD_W - 50; MAXGAP = g.maxGap || 1360; }
const midX = () => (WL + WR) / 2;
const HALF_W = { llama: 60, yogetta: 54, gator: 74, skull: 60, kat: 62, pig: 84 };
/* Ancho visible de cada modelo (px del juego, del centro al borde delantero): el choque entre luchadores empieza
   donde se tocan las figuras. 'gap' = lo que sobresale la figura más allá del cuerpo de juego (hw); los alcances
   de golpes y agarres se miden desde ese borde para que el juego siga igual. */
const VIS_W = { llama: 130, gator: 131, kat: 139, kara: 139, pig: 199, skull: 127, yogetta: 110 };   // torso y piernas (puños y espuelas pueden encimarse un poco) · kat y kara medidos otra vez sobre el dibujo (13 dic 2026): con 165 y 154 quedaba aire entre las figuras

/* ---------- Luchador ---------- */
class Fighter {
  constructor(id, side, opt) {
    this.id = id; this.ch = CHARS[id]; this.side = side; this.sa = opt.sa || 0; this.moves = buildMoves(this.ch, this.sa);
    this.meterMax = 3000;   // 3 niveles de barra; cada súper gasta 1
    this.ctrl = 'NORMAL'; this.cpu = !!opt.cpu; this.level = opt.level || 2; this.alt = opt.skin2 != null ? !!opt.skin2 : opt.color != null ? opt.color === 1 : !!opt.alt; this.hue = [0, opt.skin2 != null ? 160 : 0, 95, 255][opt.color || 0] || 0;   // skin2: personajes con SKIN 2 propia (la skin es aparte del color)
    this.h = this.ch.h; this.hw = HALF_W[id] || 60; this.gap = Math.max(0, (VIS_W[id] || this.hw) * .97 - this.hw);
    this.wins = 0; this.stats = { dmg: 0, maxCombo: 0, supers: 0, counters: 0, punishes: 0, throws: 0, specials: 0, blocks: 0 };
    this.reset(midX() + (side === 1 ? -320 : 320));
  }
  reset(x) {
    Object.assign(this, {
      x, y: GROUND, vx: 0, vy: 0, facing: this.side === 1 ? 1 : -1, hp: 1000, meter: this.meter || 0, ammo: this.ch && this.ch.ammo ? this.ch.ammo : 0, phantom: 0, headless: false, stalk: false, aim: false,
      state: 'idle', t: 0, st: 0, move: null, mf: 0, hitsDone: 0, lastHitF: -99, didContact: false, contactType: '',
      stun: 0, crouch: false, inv: 0, throwInv: 0, airUsed: false, comboHits: 0, comboDmg: 0, juggle: 0,
      buf: [], lastDir: 5, tapF: { 4: -99, 6: -99 }, dashDir: 0, assist: 'none', strength: 1, autoStep: 0, parryF: -99, parryLvl: '', parryStun: 0, pspd: 1, ctrF: -99, airLink: false, heldT: 0,
      grabPartner: null, grabT: 0, grabBack: false, superScale: 1, kdFlag: false, projCount: 0, sbar: SB_MAX, sbT: 0, sbWait: 0, sbBroken: false, sbFlash: 0,
      hardKd: false, wake: null, rollV: 0, splat: false, splatT: 0, splatDir: 0, splatDmg: 0, cineOn: false, cineT: 0, cineEndK: 0, cineGap: 0,
      gone: false, cdCounter: 0, autoRun: 0, hopT: 0, landRc: 0, holdBack: false, xJump: false, lastInput: 0, blockedHits: 0, frameAdv: null, grey: 0, greyT: 0, cornerHits: 0, cornerF: -999, blowT: 0, blowV: 0,
    });
    this.meter = this.meter || 0;
  }
  get grounded() { return this.y >= GROUND - .01; }
  hurtbox() {
    if (['down', 'rise', 'gone', 'ko'].includes(this.state)) return null;
    let hh = this.h * .92;
    const crouching = (this.crouch && ['crouch', 'block', 'idle', 'walk'].includes(this.state)) || (this.move && this.move.crouch && this.state === 'attack');
    if (crouching) hh = this.h * .62;
    if (!this.grounded) hh = this.h * .8;
    const w = this.hw + this.gap; return { x1: this.x - w, x2: this.x + w, y1: this.y - hh, y2: this.y };
  }
}
const ov = (a, b) => a && b && a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/* ---------- Simulación ---------- */
class Sim {
  constructor(cfg) {
    this.cfg = cfg; seedRng(cfg.seed || 1); setGeo(cfg.geo); this.drops = [];
    this.mode = cfg.mode;                         // versus | cpu | arcade | training | tutorial
    this.training = cfg.mode === 'training' || cfg.mode === 'tutorial';
    const same = cfg.p1.id === cfg.p2.id;
    this.p1 = new Fighter(cfg.p1.id, 1, cfg.p1);
    this.p2 = new Fighter(cfg.p2.id, 2, Object.assign({ alt: same }, cfg.p2));
    this.frame = 0; this.round = 1; this.timer = 99; this.phase = 'intro'; this.phaseT = 0;
    this.ents = []; this.entId = 0; this.events = []; this.hitstop = 0; this.superFreeze = 0; this.superBy = null;
    this.winner = null; this.loser = null; this.matchWinner = null; this.exploded = false; this.drawRounds = 0; this.fsStep = 0; this.fsKind = '';
    this.tset = Object.assign({ dummy: 'stand', block: 'none', refill: true, meter: 'normal', boxes: false }, cfg.training || {});
    if (this.training) { this.timer = 99; this.phase = 'fight'; this.p1.meter = this.p1.meterMax; this.p2.meter = this.p2.meterMax; }
    this.inputs = [];
  }
  ev(type, o) { this.events.push(Object.assign({ type }, o || {})); }
  other(f) { return f === this.p1 ? this.p2 : this.p1; }

  /* ---------- Paso de simulación ---------- */
  step(i1, i2) {
    this.frame++;
    this.inputs.push([i1, i2]);
    const in1 = decodeInput(i1), in2 = decodeInput(i2);
    this.feed(this.p1, in1); this.feed(this.p2, in2);
    if (this.superFreeze > 0) { this.superFreeze--; return; }
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.phaseT++;
    this.rounds();
    const live = this.phase === 'fight' || this.phase === 'dale';
    const A = live ? in1 : null, B = live ? in2 : null;
    // en DALE DALE DALE nadie se mueve: las entradas del ganador solo cuentan para el comando de la FIESTALITY
    this.updF(this.p1, this.p2, this.phase === 'dale' ? null : A);
    this.updF(this.p2, this.p1, this.phase === 'dale' ? null : B);
    for (const f of [this.p1, this.p2]) if (f.blowT > 0) { f.blowT--; f.x = clamp(f.x + f.blowV, WL, WR); f.blowV *= .85; }   // empujón del MODO INSULIN
    this.separate();
    this.updEnts();
    this.resolveHits();
    this.greyUpkeep();
    this.trainingUpkeep();
    this.releaseOrphans();
  }
  /* Agarre roto: si al que agarra le pegan a mitad del agarre (un proyectil, un clon…), la víctima ya no queda flotando 'agarrada'
     para siempre: se suelta (cae si estaba en el aire). Y el agarrador no conserva banderas viejas del agarre (CANDY LOTUS, aéreo…) */
  releaseOrphans() {
    for (const v of [this.p1, this.p2]) {
      const g = v === this.p1 ? this.p2 : this.p1;
      if (g.state !== 'throwing' && (g.grabPartner || g.grabLotus || g.grabAir || g.grabCG || g.grabFU || g.grabRam)) {
        g.grabPartner = null; g.grabLotus = g.grabAir = g.grabCG = g.grabFU = g.grabRam = false; g.lotusT = 0; g.ramT = 0; g.pinned = false;
      }
      if (v.state !== 'thrown') continue;
      if ((g.state === 'throwing' && g.grabPartner === v) || (g.state === 'attack' && g.cineOn)) continue;   // agarre en curso (normal, de comando o súper con cámara)
      v.cgOn = false; v.lotusT = 0; v.vx = 0; v.move = null;
      if (v.y < GROUND - 2) { v.state = 'air_hit'; v.vy = 0; v.splat = false; v.hardKd = false; }   // en el aire: cae
      else { v.state = 'idle'; v.y = GROUND; v.vy = 0; v.throwInv = 6; }
      this.ev('release', { f: v.side });
    }
  }
  /* VIDA RECUPERABLE (azul): tras 1,5 s sin recibir golpes vuelve 2 puntos por paso. Solo enteros (determinista). */
  greyUpkeep() {
    for (const f of [this.p1, this.p2]) {
      if (!f.grey) continue;
      if (f.hp <= 0 || f.state === 'ko' || this.phase !== 'fight') { if (f.hp <= 0) f.grey = 0; continue; }
      if (++f.greyT < GREY_WAIT) continue;
      const r = Math.min(GREY_RATE, f.grey, 1000 - f.hp); f.hp += r; f.grey -= r; if (r <= 0) f.grey = 0;
    }
  }

  /* Historial de entradas por luchador (dirección relativa en notación numérica) */
  feed(f, I) {
    const fwd = f.facing === 1 ? I.right : I.left, back = f.facing === 1 ? I.left : I.right;
    const h = back ? -1 : fwd ? 1 : 0, v = I.down ? -1 : I.up ? 1 : 0;
    const dir = 5 + h + v * 3;
    let pressed = 0; BTN.forEach((b, i) => { if (I['p' + b]) pressed |= 1 << i; });
    f.buf.push({ d: dir, p: pressed }); if (f.buf.length > 40) f.buf.shift();
    if (pressed) { f.pend = (f.pend && this.frame - f.pendT <= 18 ? f.pend : 0) | pressed; f.pendT = this.frame; }   // búfer de botones (también durante el hitstop)
    if (pressed && f.state === 'attack') { (f.cq || (f.cq = [])).push(pressed); if (f.cq.length > 6) f.cq.shift(); }   // cola de combo: botones pulsados durante el golpe, en orden
    // doble toque para avance/retroceso rápido
    f.dashDir = 0;
    if ((dir === 6 || dir === 4) && f.lastDir !== dir) {
      if (this.frame - f.tapF[dir] <= 12 && f.lastDir === 5) f.dashDir = dir === 6 ? 1 : -1;
      f.tapF[dir] = this.frame;
    }
    // SUGAR COUNTER (toque → o ←: parry justo al recibir el golpe) / SUGAR GUARD (toque ↓): abre una ventana de parry de PARRY_WIN pasos.
    // Repetir el toque no la renueva hasta PARRY_LOCK pasos después (evita machacar), salvo tras un parry logrado.
    // SUGAR PARRY: tocar → (adelante) justo antes del golpe abre una ventana de PARRY_WIN pasos, en el suelo o en el aire.
    // Repetir el toque no la renueva hasta PARRY_LOCK pasos después (evita machacar).
    if (dir === 6 && f.lastDir !== 6 && f.lastDir !== 9 && f.lastDir !== 3 && this.frame - f.parryF > PARRY_LOCK) f.parryF = this.frame;
    f.lastDir = dir; f.I = I; f.dir = dir;
  }
  // ¿se hizo la secuencia de direcciones (en orden) dentro de la ventana?
  motion(f, seqs, win) {
    for (const seq of seqs) {
      let k = seq.length - 1, n = 0;
      for (let i = f.buf.length - 1; i >= 0 && n < win; i--, n++) {
        if (seq[k].includes(f.buf[i].d)) { k--; if (k < 0) return true; }
      }
    }
    return false;
  }
  spd(f) { return this.motion(f, [[[6], [1, 2, 3], [4]]], 22); }   // → ↓ ← (media vuelta hacia atrás)
  readSpecial(f) {
    const I = f.I; if (!I) return null;
    const pStr = (I.pH || I.pHK) ? 2 : (I.pM || I.pMK) ? 1 : (I.pL || I.pLK) ? 0 : -1;
    const meterOk = f.meter >= 1000 || this.tset.meter === 'inf';
    // Súper (cada uno cuesta su nivel: 1 por defecto, 2 y 4 en Llamato)
    const cost = k => (f.moves[k] && f.moves[k].cost) || 1000, can = k => !!f.moves[k] && (k !== 'su4' || (f.hp > 0 && f.hp <= su4HP(f))) && (this.tset.meter === 'inf' || f.meter >= cost(k));   // su4 (RAGING DRAGON): solo en MODO INSULIN, con las 3 barras
    if (meterOk) {
      if (I.pSU && f.ctrl === 'AUTO') {
        const d = f.dir, au = f.ch.autoSu;
        let k = au ? ((d === 7 || d === 8 || d === 9) ? au.up : (d === 4 || d === 1) ? au.back : (d === 2 || d === 3) ? au.down : au.fwd)
          : ((d === 6 || d === 9 || d === 3) ? 'su2' : (d === 2 || d === 1) ? 'su3' : 'su');
        if (au && f.cpu && can(au.up)) k = au.up;   // la CPU de Llamato, en INSULIN con 3 barras, siempre suelta el RAGING DRAGON
        if (au && !can(k)) k = au.fwd;   // sin barra para el súper pedido: el de 1 nivel
        return { k, s: 2, ps: 1, assist: 'special' };
      }
      const pP = I.pL || I.pM || I.pH, pK = I.pLK || I.pMK || I.pHK;
      // RAGING DRAGON (nivel 4): → ← ↓ → + cualquier golpe
      if (pStr >= 0 && can('su4') && this.motion(f, [[[6, 9, 3], [4, 7, 1], [2, 1, 3], [6, 3, 9]]], 36)) return { k: 'su4', s: 2, ps: pStr, assist: 'none' };
      if (pStr >= 0 && this.motion(f, [[[2], [3, 6], [2], [3, 6]]], 34) && this.motion(f, [[[2], [6]], [[2], [3]]], 12)) { const k = pK && !pP ? 'su3' : 'su'; if (can(k)) return { k, s: 2, ps: pStr, assist: 'none' }; }
      if (pStr >= 0 && this.motion(f, [[[2], [1, 4], [2], [1, 4]]], 34) && this.motion(f, [[[2], [4]], [[2], [1]]], 12)) return { k: 'su2', s: 2, ps: pStr, assist: 'none' };
    }
    // → ↓ ← + puño (Chancho): PIÑATA DRIVER
    if (f.moves.s0 && (I.pL || I.pM || I.pH) && this.spd(f)) return { k: 's0', s: pStr, ex: false, assist: 'none' };
    // contraataque (↓ ↓ + puño) si el luchador lo tiene
    if (f.moves.s4 && (I.pL || I.pM || I.pH) && this.motion(f, [[[2], [4, 5, 6, 7, 8, 9], [2]]], 16)) {
      let pb = 0; for (let i = f.buf.length - 1, c = 0; i >= 0 && c < 3; i--, c++) pb |= f.buf[i].p;
      const ex = ((pb & 1) + (pb >> 1 & 1) + (pb >> 2 & 1)) >= 2 && (f.meter >= 500 || this.tset.meter === 'inf');
      return { k: 's4', s: pStr, ex, assist: 'none' };
    }
    // Especiales por comando (sirven en AUTO y NORMAL; daño completo)
    if (pStr >= 0) {
      // EX: dos puños o dos patadas a la vez (gasta medio nivel de barra)
      let pb = 0; for (let i = f.buf.length - 1, c = 0; i >= 0 && c < 3; i--, c++) pb |= f.buf[i].p;
      const bits = v => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1);
      const ex = (bits(pb & 7) >= 2 || bits(pb >> 3 & 7) >= 2) && (f.meter >= 500 || this.tset.meter === 'inf');
      const kOnly = (I.pLK || I.pMK || I.pHK) && !(I.pL || I.pM || I.pH);
      const r = k => ({ k: kOnly && f.moves[k + 'k'] ? k + 'k' : k, s: ex ? 2 : pStr, ex, assist: 'none' });   // versión de patada si existe
      if (this.motion(f, [[[6], [2, 1], [3]]], 16)) return r('s2');
      if (this.motion(f, [[[2], [3], [6]], [[2], [6]]], 14)) return r('s1');
      if (this.motion(f, [[[2], [1], [4]], [[2], [4]]], 14)) return r('s3');
    }
    /* BRAWL (B) = especial simplificado: B, →B, ↓B y ←B. En AUTO es el especial asistido de siempre; en NORMAL sale con daño completo
       (los comandos 236 / 623 / 214 siguen valiendo igual). Va como último recurso: un comando bien hecho manda sobre él.
       B + L/M/H es una patada (js/input.js), así que no pasa por aquí. */
    if (I.pSP && (f.ctrl === 'AUTO' || !f.cpu)) {   // la CPU en NORMAL ya convierte su SP en un comando (cpuNormalCmd)
      const d = f.dir, as = f.ctrl === 'AUTO' ? 'special' : 'none';
      if (d === 6 || d === 9 || d === 3) return { k: 's2', s: 1, assist: as };
      if (d === 2 || d === 1) return { k: 's3', s: 1, assist: as };
      if ((d === 4 || d === 7) && f.moves.s0) return { k: 's0', s: 1, assist: as };
      return { k: 's1', s: 1, assist: as };
    }
    return null;
  }
  readGrab(f) {
    const I = f.I; if (!I) return false;
    // agarre: LP + LK a la vez (con 2 pasos de tolerancia)
    const recent = (bit, n) => { for (let i = f.buf.length - 1, c = 0; i >= 0 && c < n; i--, c++) if (f.buf[i].p & bit) return true; return false; };
    return (I.pL && recent(8, 3)) || (I.pLK && recent(1, 3));
  }
  /* LANZADOR (M + H a la vez, con 3 pasos de margen): golpe de pie que lanza al rival; sigue con super salto (↑) y combo aéreo */
  readLauncher(f) {
    const I = f.I; if (!I || !f.moves.lau) return false;
    const recent = (bit, n) => { for (let i = f.buf.length - 1, c = 0; i >= 0 && c < n; i--, c++) if (f.buf[i].p & bit) return true; return false; };
    return (I.pM && recent(4, 3)) || (I.pH && recent(2, 3));
  }
  readNormal(f) {
    const I = f.I; if (!I) return null;
    const p = I.pH ? 'H' : I.pHK ? 'HK' : I.pM ? 'M' : I.pMK ? 'MK' : I.pL ? 'L' : I.pLK ? 'LK' : null; if (!p) return null;
    if (!f.grounded) return p === 'MK' && I.down && f.moves.jdive && f.y < GROUND - 70 ? 'jdive' : 'j' + p;   // ↓+MK en el aire: DIVE KICK
    return (I.down ? 'c' : 's') + p;
  }

  /* ---------- Empezar acciones ---------- */
  startMove(f, id, opt = {}) {
    const mv = f.moves[id]; if (!mv) return false;
    f.pend = 0; if (!opt.chain) f.cq = []; if (!f.sj) f.sjUsed = false; f.airLink = false; f.cineOn = false; f.cineEndK = 0;
    // un solo proyectil / una sola trampa propia en pantalla (regla clásica)
    const gunK = mv.proj === 'bullet' || mv.proj === 'grenade';   // pistolero: balas y granadas cuentan por separado
    const nGren = this.ents.filter(e => e.owner === f.side && e.kind === 'grenade' && !e.dead && !e.ghost).length;
    if ((mv.proj === 'grenade' || mv.type === 'hopgren') && nGren >= 2) return false;   // máximo 2 granadas a la vez
    // (el clon de KAGE BUNSHIN no cuenta: con el clon activo Karameru sigue lanzando shurikens)
    if ((mv.type === 'proj' || mv.type === 'aashot') && mv.proj !== 'grenade' && this.ents.some(e => e.owner === f.side && e.kind !== 'trap' && e.kind !== 'puppet' && (gunK ? e.kind === mv.proj : e.kind !== 'blast'))) return false;
    if (mv.type === 'trap' && this.ents.some(e => e.owner === f.side && e.kind === 'trap')) return false;
    if (mv.free && mv.isSuper && f.ch.ammo) f.ammo = f.ch.ammo;   // súper 1: recarga todo y no depende de las balas
    if (f.ch.ammo && !mv.free && !mv.noAmmo && (mv.proj === 'bullet' || mv.type === 'hopshot')) {   // revólver
      if (f.ammo < 1) { this.ev('empty', { f: f.side }); return false; }
    }
    if (mv.type === 'reload' && f.ammo >= f.ch.ammo) return false;
    if (mv.type === 'counter') { if (f.cdCounter > 0) return false; f.cdCounter = COUNTER_CD; }   // KAWARIMI: se recarga en 5 s
    if (mv.type === 'reload' && opt.ex && (f.meter >= 500 || this.tset.meter === 'inf')) {   // recarga EX: todas las balas al instante, media barra
      if (this.tset.meter !== 'inf') f.meter -= 500; f.ammo = f.ch.ammo; this.ev('reloadEx', { f: f.side, x: f.x, y: f.y - f.h * .5 }); return true;
    }
    if (mv.isSuper) {
      if (!opt.free) {   // free: remate CANDY LOTUS desde KAGE BUNSHIN (no gasta barra)
        const cost = mv.cost || 1000;   // nivel del súper: 1 por defecto (Llamato tiene de 2 y de 4)
        if (f.meter < cost && this.tset.meter !== 'inf') return false;
        f.meter = this.tset.meter === 'inf' ? f.meterMax : f.meter - cost;
      }
      f.stats.supers++;
      const quiet = false;   // todos los súpers (también KAGE BUNSHIN, nivel 2 de Karameru) muestran su activación: pausa + presentación
      this.superFreeze = quiet ? 0 : (this.cfg.reduceFlash != null ? this.cfg.reduceFlash : SET.reduceFlash) ? 30 : 46; this.superBy = f;
      this.ev('super', { f: f.side, name: mv.name, quiet }); f.superScale = 1;
    } else if (mv.special) {
      f.stats.specials++;
      if (opt.ex && (f.meter >= 500 || this.tset.meter === 'inf')) { if (this.tset.meter !== 'inf') f.meter -= 500; this.ev('ex', { f: f.side, x: f.x, y: f.y - f.h * .6, name: mv.name }); }
      else opt.ex = false;
      this.ev('special', { f: f.side, name: mv.name });
    }
    f.ex = !!(opt.ex && mv.special);
    f.airMove = !f.grounded && !!mv.airOk;   // súper lanzado en el aire (shuriken gigante de Karameru)
    f.sCancelled = false;     f.move = mv; f.moveId = id; f.state = 'attack'; f.mf = 0; f.hitsDone = 0; f.lastHitF = -99; f.didContact = false; f.contactType = '';
    f.strength = opt.s != null ? opt.s : 1; f.pspd = opt.ps != null ? opt.ps : f.strength; f.assist = opt.assist || 'none'; f.grabbedOk = false;
    if (!mv.air) { f.vx = 0; }
    if (!mv.special && !mv.isSuper) this.ev('swing', { f: f.side, str: mv.str || 'M' });
    if (mv.air) f.airUsed = true;
    f.frameAdv = null;
    return true;
  }
  tryActions(f, o, allowMove) {
    const I = f.I;
    // especial / súper
    const sp = this.readSpecial(f);
    if (sp && (f.grounded || (f.moves[sp.k] && f.moves[sp.k].airOk && !f.airUsed && f.y < GROUND - 40))) {
      if (f.moves[sp.k] && f.moves[sp.k].type === 'proj' && !f.moves[sp.k].isSuper && this.ents.some(e => e.owner === f.side && e.kind === f.moves[sp.k].proj && f.moves[sp.k].proj !== 'grenade' && !e.dead)) { /* un proyectil de cada tipo a la vez (se puede disparar con una granada en el suelo) */ }
      else if (sp.k === 's3' && f.moves.s3.type === 'wave' && this.ents.some(e => e.owner === f.side && e.kind === 'wave' && !e.dead)) {}
      else if (this.startMove(f, sp.k, sp)) return true;
    }
    if (f.grounded && this.readGrab(f) && this.kageLotus(f)) return true;
    if (f.grounded && this.readGrab(f)) { this.startMove(f, 'grab', { assist: 'none' }); return true; }
    if (f.grounded && this.readLauncher(f)) { this.startMove(f, 'lau', { assist: 'none' }); return true; }
    if (!f.grounded && f.ch.airThrow && !f.airUsed && this.readGrab(f) && this.tryAirGrab(f, o)) return true;
    if (f.cpu && f.ch.ammo && f.ammo === 0 && f.grounded && this.gx(f, o) > 380 && this.startMove(f, 's4', {})) return true;   // la CPU recarga a distancia
    const n = this.readNormal(f);
    if (n) {
      if (n[0] === 'j') { if (!f.airUsed) { this.startMove(f, n, {}); return true; } }
      else { this.startMove(f, n, {}); return true; }
    }
    return false;
  }

  /* ---------- Actualizar un luchador ---------- */
  updF(f, o, I) {
    f.t++; if (f.inv > 0) f.inv--; if (f.throwInv > 0) f.throwInv--;
    if (f.phantom > 0 && --f.phantom === 0) this.ev('phantomEnd', { f: f.side });
    if (f === this.p1 && this.drops.length) this.drops = this.drops.filter(p => --p.t > 0);   // los dulces del piso duran ~120 frames (más el vuelo)
    if (f.ch.ammo && f.ammo < f.ch.ammo && f.grounded && this.drops.length) {   // al tocar un dulce   // pasar por encima de dulces: recarga 1 bala por dulce
      const i = this.drops.findIndex(p => Math.abs(p.x - f.x) < 64);
      if (i >= 0) { const p = this.drops.splice(i, 1)[0]; f.ammo++; this.ev('pickup', { f: f.side, x: p.x }); }
    }
    if (f.guardT > 0) f.guardT--;
    if (f.sbFlash > 0) f.sbFlash--;
    if (f.state !== 'shield') { if (f.sbWait > 0) f.sbWait--; else if (f.sbar < SB_MAX && f.state !== 'dizzy') f.sbar = Math.min(SB_MAX, f.sbar + SB_REGEN); if (f.sbBroken && f.sbar >= SB_MAX * .3) f.sbBroken = false; }
    // barra de aturdimiento: baja sola si pasa un rato sin recibir golpes
    if (f.state !== 'dizzy' && !['hit', 'air_hit', 'thrown', 'down'].includes(f.state)) { if ((f.stunT || 0) > 0) f.stunT--; else if (f.stunV > 0) f.stunV = Math.max(0, f.stunV - 1); }   // recuperación lenta (antes 3 por cuadro)
    if (!I) f.I = null;
    { const mm = 3000;   // 3 barras siempre (no hay 4.ª): en MODO INSULIN, Llamato gasta las 3 en el RAGING DRAGON
      if (f.meterMax !== mm) { f.meterMax = mm; if (f.meter > mm) f.meter = mm; if (this.tset.meter === 'inf') f.meter = mm; } }
    if (f.parryStun > 0) { f.parryStun--; return; }   // su golpe fue desviado (SUGAR COUNTER / GUARD): congelado un momento
    // sujetado por el clon de KAGE BUNSHIN: no camina, no salta, no bloquea ni ataca; sí recibe golpes.
    // Se suelta al acabar el tiempo, si lo lanzan al aire o si el clon desaparece.
    if (f.heldT > 0) {
      const pup = this.ents.find(e => e.kind === 'puppet' && e.owner !== f.side && !e.dead);
      if (!pup || !f.grounded || ['air_hit', 'thrown', 'gone', 'ko', 'down', 'dazed', 'dizzy'].includes(f.state)) { f.heldT = 0; if (pup) pup.hold = 0; if (f.state === 'held') f.state = 'idle'; }
      else {
        f.heldT--; pup.hold = f.heldT;
        if (['idle', 'walk', 'crouch', 'block', 'held', 'land', 'prejump', 'dash', 'bdash', 'run'].includes(f.state)) {
          f.state = f.heldT > 0 ? 'held' : 'idle'; f.move = null; f.vx = 0; f.crouch = false; f.facing = o.x >= f.x ? 1 : -1; this.phys(f);
          if (f.heldT === 0) this.ev('kageFree', { f: f.side });
          return;
        }
      }
    }
    const face = () => { f.facing = o.x >= f.x ? 1 : -1; };
    if (f.autoRun) {   // dash automático tras SUGAR IMPACT; al llegar se queda dando saltitos (pose de victoria)
      if (!['idle', 'walk', 'run', 'crouch'].includes(f.state) || this.phase !== 'fight') { if (f.state !== 'attack' && f.state !== 'land') f.autoRun = 0; }
      else if (I && this.tryActions(f, o, true)) { f.autoRun = 0; return; }
      else {
        face(); f.autoRun--;
        if (Math.abs(o.x - f.x) - (f.gap || 0) - (o.gap || 0) > 90 && f.autoRun > 0) { f.state = 'run'; f.vx = f.facing * Math.max(f.ch.dash, f.ch.speed * 2.6); this.phys(f); return; }
        f.autoRun = 0; f.state = 'idle'; f.vx = 0; f.t = 0; f.hopT = 120; return;
      }
    }
    if (f.cdCounter > 0) f.cdCounter--;
    if (f.hopT) f.hopT = f.state === 'idle' ? f.hopT - 1 : 0;
    // MODO INSULIN: Laka Laka recupera sola 1 bala cada 10 frames
    if (f.ch.ammo && f.hp > 0 && f.hp <= RAGE_HP && this.phase === 'fight' && f.ammo < f.ch.ammo) { if ((f.insT = (f.insT || 0) + 1) >= 10) { f.insT = 0; f.ammo++; } }
    else f.insT = 0;
    // MODO INSULIN: Llamato recarga la barra solo, para hacer el RAGING DRAGON más veces
    if (f.moves.su4 && f.hp > 0 && f.hp <= RAGE_HP && this.phase === 'fight' && f.state !== 'attack' && f.state !== 'throwing') f.meter = Math.min(f.meterMax, f.meter + 6);
    switch (f.state) {
      case 'gone': case 'dazed': case 'win': return;
      case 'ko': this.phys(f); if (f.grounded) f.vx *= .85; return;
      case 'hit': f.stun--; f.vx *= .82; this.phys(f); if (f.stun <= 0) { f.state = 'idle'; f.throwInv = 6; f.comboHits = 0; this.tryDizzy(f); } return;
      case 'dizzy': f.vx = 0; this.phys(f); f.stunV = STUN_MAX * Math.max(0, f.st) / (f.stMax || 120); if (--f.st <= 0) { f.state = 'idle'; f.stunV = 0; f.stunT = 0; face(); } return;
      case 'shield': {   // SUGAR BLOCK
        f.sbT++; f.sbWait = SB_WAIT; face();
        { const fw = I && (f.facing === 1 ? I.right : I.left);   // con →/hacia el rival el escudo AVANZA despacio (sirve para acercarse a un zoner)
          if (fw && f.stun <= 0 && f.grounded) f.vx = f.facing * f.ch.speed * 1.3 * .6; else f.vx *= .8; }
        this.phys(f);
        if (f.stun > 0) { f.stun--; return; }   // golpe recibido en el escudo (sin retroceso)
        f.sbar -= SB_DRAIN;
        if (f.sbar <= 0) { if (!this.sbBreak(f)) f.sbar = 1; else return; }
        if (!I || !I.SB) { f.state = 'idle'; f.throwInv = 4; this.ev('sbOff', { f: f.side }); }
        return;
      }
      case 'block':
        // ALPHA COUNTER: ←↙↓ + golpe (AUTO: SP) durante el bloqueo, gasta 1 nivel
        if (I && f.grounded && (f.meter >= 1000 || this.tset.meter === 'inf') && ((I.pL || I.pM || I.pH || I.pLK || I.pMK || I.pHK) && this.motion(f, [[[4], [1], [2]]], 16) || (f.ctrl === 'AUTO' && I.pSP))) {
          if (this.tset.meter !== 'inf') f.meter -= 1000;
          f.state = 'idle'; f.stun = 0; this.startMove(f, 'alpha', {}); this.ev('alpha', { f: f.side, x: f.x, y: f.y - f.h * .6 }); return;
        }
        f.stun--; f.vx *= .8; this.phys(f); if (f.stun <= 0) { f.state = f.crouch ? 'crouch' : 'idle'; f.throwInv = 4; } return;
      case 'air_hit':
        if (f.splat) {   // lanzado en línea recta hacia la pared (sin gravedad): al llegar se estampa (WALL SPLAT)
          f.splatT++; f.vy = 0; f.x = clamp(f.x + f.vx, WL, WR);
          if (f.x <= WL + .5 || f.x >= WR - .5) {
            f.splat = false; f.state = 'wallsplat'; f.st = 44; f.vx = 0; f.hardKd = true; f.splatDir = f.x <= WL + .5 ? -1 : 1;
            this.ev('splat', { f: f.side, x: f.x, y: f.y - f.h * .5, dir: f.splatDir });
            this.damage(o, f, f.splatDmg || 60, { assist: 'none', str: 'H', x: f.x, y: f.y - f.h * .5, throwHit: true, isSuper: true, multi: true, hitstop: 16 });
            if (f.hp > 0) { f.dizzyPending = true; f.splatDz = true; }   // el WALL SPLAT deja mareado
          } else if (f.splatT > 140) f.splat = false;   // por seguridad: si no llega, cae normal
          return;
        }
        this.phys(f);
        if (f.grounded && f.vy >= 0 && f.gbPend && !f.gbUsed && f.hp > 0) {   // GROUND BOUNCE: rebota una sola vez por combo y sigue siendo golpeable en el aire
          f.gbPend = false; f.gbUsed = true; f.vy = -9.5; f.vx *= .5; f.y = GROUND - 3; f.grounded = false; f.hardKd = false;
          this.ev('land', { f: f.side, x: f.x, heavy: true }); return;
        }
        if (f.grounded && f.vy >= 0) { f.state = 'down'; f.st = f.hardKd ? 58 : 30; f.wake = null; f.vx = 0; this.ev('land', { f: f.side, x: f.x, heavy: true }); }
        return;
      case 'wallsplat':   // pegado a la pared un momento (se le puede seguir golpeando); luego se despega y cae
        f.vx = 0; f.vy = 0;
        if (f.splatDz && f.st <= 16) f.y += (GROUND - f.y) * .3;   // resbala por la pared hasta el piso
        if (--f.st <= 0) {
          if (f.splatDz && f.hp > 0) { f.splatDz = false; f.dizzyPending = false; f.noStun = false; f.stunV = 0; f.y = GROUND; f.vx = f.vy = 0; f.state = 'dizzy'; f.st = f.stMax = 150; f.move = null; f.stun = 0; f.hardKd = false; this.ev('dizzy', { f: f.side, x: f.x, y: f.y - f.h }); }
          else { f.state = 'air_hit'; f.vx = -f.splatDir * 1.5; f.vy = -2; }
        }
        return;
      case 'down': {
        // FORMAS DE LEVANTARSE: ↓ = rápido (en el sitio) · neutro = normal · hard knockdown (supers, agarres, uppercut…) = sin opciones y más tiempo en el piso
        if (!f.hardKd && !f.wake && I && I.down) f.wake = 'quick';
        if (--f.st <= 0) {
          f.state = 'rise';
          f.st = f.wake === 'quick' ? 14 : f.hardKd ? 24 : 20; f.rollV = 0;
        }
        return;
      }
      case 'rise':
        if (f.rollV) { f.vx = f.rollV; this.phys(f); f.rollV *= .93; }
        if (--f.st <= 0) { f.state = 'idle'; f.inv = 2; f.throwInv = 6; f.comboHits = 0; f.hardKd = false; f.wake = null; f.rollV = 0; f.vx = 0; face(); this.tryDizzy(f); }
        return;
      case 'thrown': return;                      // lo maneja el atacante
      case 'throwing': this.updThrow(f, o); return;
      case 'land': f.clingUsed = false; f.sjUsed = false; if (--f.landRc <= 0) { f.state = 'idle'; face(); } this.phys(f); return;
      case 'prejump':
        if (--f.st <= 0) {
          f.state = 'jump'; f.vy = f.ch.jumpV * JUMP_K * (f.sj ? 1.3 : 1); f.sj = false; f.y -= 1;
          const fwd = I && (f.facing === 1 ? I.right : I.left), back = I && (f.facing === 1 ? I.left : I.right);
          f.vx = (fwd ? 1 : back ? -1 : 0) * f.facing * f.ch.jumpX; f.airUsed = false; f.xJump = false; this.ev('jump', { f: f.side });
          if (fwd) {   // todo salto hacia delante recorre lo mismo que un cross-up (de pegado al rival a caer justo detrás); de cerca se ajusta para cruzar
            const T = 2 * Math.abs(f.vy) / GRAV, min = (f.hw + o.hw) * .95 + (f.gap || 0) + (o.gap || 0);
            f.vx = f.facing * (min * (1 + CROSS_LAND) + CROSS_EXTRA * .5) / T;
            this.crossJump(f, o);
          }
        }
        return;
      case 'dash': case 'bdash':
        f.st--; f.vx *= (f.state === 'bdash' && f.ch.bdash) ? f.ch.bdash.fr : .9; this.phys(f);
        if (f.state === 'dash' && I && (f.facing === 1 ? I.right : I.left) && f.st <= 6) { f.state = 'run'; return; }   // mantener adelante: corre
        if (f.st <= 0) { f.state = 'idle'; f.vx = 0; }
        return;
      case 'run':
        if (I && (f.facing === 1 ? I.right : I.left) && !I.down && !I.up) {
          if (this.tryActions(f, o, true)) return;
          f.vx = f.facing * Math.max(f.ch.dash * .85, f.ch.speed * 2.3); this.phys(f); face(); return;
        }
        f.state = 'idle'; f.vx = 0; this.phys(f); return;
      case 'attack': this.updAttack(f, o, I); return;
      case 'jump':
        if (I && !f.airUsed) this.tryActions(f, o, false);
        if (f.state === 'jump') {
          face(); this.phys(f);
          if (f.grounded && f.vy >= 0) { f.state = 'land'; f.landRc = 3; f.vx = 0; f.clingUsed = false; this.ev('land', { f: f.side, x: f.x }); }
          // ninja: se pega a la pared si salta contra ella sosteniendo hacia la pared
          else if (f.ch.wallCling && !f.clingUsed && f.vy > -10 && ((f.x <= WL + 2 && ((I && I.left) || f.vx < 0)) || (f.x >= WR - 2 && ((I && I.right) || f.vx > 0)))) {
            f.state = 'cling'; f.st = 14; f.vx = 0; f.vy = 0; f.clingUsed = true; f.facing = f.x <= WL + 2 ? 1 : -1;
            this.ev('cling', { f: f.side, x: f.x, y: f.y - f.h * .5 });
          }
        }
        return;
      case 'cling': {
        f.st--; f.vy = .7; f.y = Math.min(GROUND - 1, f.y + f.vy);
        const pressed = I && (I.pL || I.pM || I.pH || I.pLK || I.pMK || I.pHK || I.pSP);
        if ((I && I.up && f.st < 12) || (f.st <= 0 && !(I && I.down))) {   // rebota de la pared (solo, o antes con ARRIBA)
          f.state = 'jump'; f.vy = f.ch.jumpV * .92; f.airUsed = false;
          // salto de pared corto: llega como mucho a la distancia de un cross-up (justo detrás del rival si está cerca)
          const T = 2 * Math.abs(f.vy) / GRAV, reach = 340;
          const tx = clamp(f.x + f.facing * reach, WL + 40, WR - 40);
          f.vx = (tx - f.x) / T; this.ev('jump', { f: f.side });
        } else if (pressed) { f.state = 'jump'; f.vy = -2; f.airUsed = false; this.tryActions(f, o, false); }
        else if (f.st <= 0 || (I && I.down)) { f.state = 'jump'; f.vy = 1; f.vx = f.facing * 1.5; }
        return;
      }
    }
    // estados libres en el suelo: idle / walk / crouch
    face();
    if (!I) { f.vx = 0; f.state = 'idle'; this.phys(f); return; }
    const fwd = f.facing === 1 ? I.right : I.left, back = f.facing === 1 ? I.left : I.right;
    f.crouch = I.down; f.holdBack = back && !I.up;
    if (SB_ON && I.SB && f.grounded && f.sbar > 60 && !f.sbBroken) { f.state = 'shield'; f.sbT = 0; f.stun = 0; f.vx = 0; f.move = null; this.ev('sbOn', { f: f.side }); return; }
    if (this.tryActions(f, o, true)) return;
    if (f.dashDir && !I.down) {
      if (f.dashDir === 1) { f.state = 'dash'; f.st = 16; f.vx = f.facing * f.ch.dash * 1.4; }
      else { const B = f.ch.bdash; f.state = 'bdash'; f.st = B ? B.st : 16; f.vx = -f.facing * (B ? B.v : f.ch.dash * 1.25); f.inv = B ? B.inv : 4; }
      this.ev('dash', { f: f.side }); return;
    }
    if (I.up) { f.state = 'prejump'; f.st = 3; f.crouch = false; return; }
    if (f.crouch) { f.state = 'crouch'; f.vx = 0; }
    else if (fwd) { f.state = 'walk'; f.vx = f.facing * f.ch.speed * 1.3; }
    else if (back) { f.state = 'walk'; f.vx = -f.facing * f.ch.back * 1.3; }
    else { f.state = 'idle'; f.vx = 0; }
    this.phys(f);
  }
  phys(f) {
    f.x += f.vx; f.y += f.vy;
    if (f.y < GROUND) f.vy += GRAV; else { f.y = GROUND; if (f.vy > 0) f.vy = 0; }
    f.x = clamp(f.x, WL, WR);
  }

  /* ---------- Ataques, especiales y súper ---------- */
  specialCancel(f, o) {
    const sp = this.readSpecial(f); if (!sp || sp.k === f.moveId) return false;
    const nm = f.moves[sp.k]; if (!nm || nm.air) return false;
    const inf = this.tset.meter === 'inf', sup = !!nm.isSuper;
    if (!sup && f.meter < SC_COST && !inf) return false;
    const m0 = f.meter, from = f.moveId;
    if (!sup && !inf) f.meter -= SC_COST;
    if (!this.startMove(f, sp.k, Object.assign({}, sp, { assist: sp.assist || 'none' }))) { f.meter = m0; return false; }
    f.sCancelled = !sup;   // una cancelación por cadena (la habilidad nueva ya no se cancela otra vez, salvo en súper)
    this.ev('sCancel', { f: f.side, x: f.x, y: f.y - f.h * .55, from, to: sp.k });
    return true;
  }
  updAttack(f, o, I) {
    const m = f.move; if (!m) { f.state = f.grounded ? 'idle' : 'jump'; f.airMove = false; return; }   // seguridad: 'attack' sin golpe nunca debe congelar al luchador
    f.mf++;
    if (f.phantom > 0 && !m.isSuper && f.mf > m.st + (m.ac || 1) + 1 && f.mf % 2 === 0 && m.type !== 'reload' && m.type !== 'hopshot' && m.type !== 'hopgren' && m.type !== 'install') f.mf++;   // recuperación más rápida
    const s = f.strength, k = f.mf;
    const pick = v => Array.isArray(v) ? v[Math.min(2, s)] : v;
    const pickS = v => Array.isArray(v) ? v[Math.min(2, f.pspd != null ? f.pspd : s)] : v;   // velocidad del proyectil: según el botón (LP/MP/HP), también en los súper
    const inAct = k > m.st && k <= m.st + (m.ac || 1);
    // CANCELAR (estilo Roman Cancel): SUGAR BLOCK + cualquier golpe cuando el ataque conecta o es bloqueado; gasta 1 nivel y corta la recuperación
    if (I && I.SB && f.didContact && f.grounded && !f.cineOn && !m.isSuper && (I.pL || I.pM || I.pH || I.pLK || I.pMK || I.pHK || I.pSP || I.L || I.M || I.H || I.LK || I.MK || I.HK || I.SP) && (f.meter >= 1000 || this.tset.meter === 'inf')) {   // el golpe sigue apretado (el hitstop se come el flanco)
      if (this.tset.meter !== 'inf') f.meter -= 1000;
      f.state = 'idle'; f.move = null; f.stun = 0; f.vx = 0; f.throwInv = 4; f.inv = Math.max(f.inv, 2); this.ev('rcancel', { f: f.side, x: f.x, y: f.y - f.h * .55 }); return;
    }
    // SPECIAL CANCEL: una habilidad se cancela en otra (o en súper) desde que sale hasta poco después del golpe; gasta media barra de súper (el súper gasta lo suyo)
    if (I && m.special && !m.isSuper && m.type !== 'counter' && m.type !== 'grab' && !f.cineOn && f.grounded && !f.sCancelled && k >= m.st && k <= m.st + (m.ac || 1) + 16 && this.specialCancel(f, o)) return;
    // invulnerabilidad
    if (m.inv && k >= m.inv[0] && k <= m.inv[1]) f.inv = Math.max(f.inv, 1);
    if (f.ex && k <= m.st + 2) f.inv = Math.max(f.inv, 1);   // EX: invencible al arrancar
    switch (m.type) {
      case 'install':   // PHANTOM ARRAY: activa el fantasma
        if (k === m.st) { f.phantom = m.dur; this.ev('phantom', { f: f.side, x: f.x, y: f.y - f.h * .5 }); }
        break;
      case 'stance': {   // GUNSLINGER STANCE: puño = disparo, patada = granada
        f.vx = 0; this.phys(f);
        if (k > m.st && I) {
          const P = I.pL || I.pM || I.pH, K = I.pLK || I.pMK || I.pHK;
          if (P || K) { const s2 = (I.pH || I.pHK) ? 2 : (I.pM || I.pMK) ? 1 : 0; f.move = null; f.state = 'idle'; if (this.startMove(f, P ? 'stP' : 'stK', { s: s2 })) return; return; }
        }
        if (k > m.st + m.dur) return this.endAttack(f, m.rc);
        return;
      }
      case 'hopshot': case 'hopgren':   // salta hacia atrás disparando / lanzando la granada
        if (k === m.st + 1) { f.vy = -12; f.vx = -f.facing * 10; f.y -= 1; }
        this.phys(f);
        if (k > m.st + 1 && f.grounded && f.vy >= 0) return this.endAttack(f, m.rc, true);
        break;
      case 'reload': {   // recarga bala por bala: 40 pasos por bala (6 balas = 4 s); se interrumpe pulsando otra cosa
        f.vx = 0; this.phys(f);
        if (k === 1) this.ev('reloadStart', { f: f.side, ammo: f.ammo, max: f.ch.ammo });
        if (k > 1 && (k - 1) % Math.round(240 / f.ch.ammo) === 0) { f.ammo = Math.min(f.ch.ammo, f.ammo + 1); this.ev('reload1', { f: f.side }); }
        const I2 = f.I, cut = k > 8 && (f.cpu ? this.gx(f, o) < 280 : I2 && (I2.pL || I2.pM || I2.pH || I2.pLK || I2.pMK || I2.pHK || I2.up || I2.left || I2.right));
        if (f.ammo >= f.ch.ammo || cut) { this.ev('reloadStop', { f: f.side }); f.move = null; f.state = 'idle'; return; }
        return;
      }
      case 'trio': case 'demon': return this.updCine(f, o, m, k);
      case 'rising':
        if (k === m.st + 1) { f.vy = pick(m.vy); f.vx = f.facing * (m.vx || 0); f.y -= 1; }
        this.phys(f);
        if (k > m.st + 1 && f.grounded && f.vy >= 0) return this.endAttack(f, m.rc, true);
        break;
      case 'jumpslam':
        if (k === m.st + 1) { f.vy = pick(m.vy); f.vx = f.facing * pick(m.vx); f.y -= 1; }
        this.phys(f);
        if (k > m.st + 1 && f.grounded && f.vy >= 0) { this.ev('land', { f: f.side, x: f.x, heavy: true }); return this.endAttack(f, m.rc, true); }
        break;
      case 'elbow': {   // KNOCKOUT ELBOW (Gator-8, nivel 2): 2 golpes, salta y cae con un codazo → hard knockdown
        const H1 = m.st + 3, H2 = m.st + 12, J = m.st + 20;
        if (k <= J) f.vx = (k > m.st && k < H2 + 4) ? f.facing * 5 : f.vx * .7;
        if ((k === H1 || k === H2) && o.hp > 0 && !o.inv && o.state !== 'thrown' && this.gx(f, o) < m.prx) {
          f.didContact = true;
          this.contact(f, o, { dmg: m.pdmg, hs: m.hs, bs: m.bs, lvl: 'mid', push: 4, kd: false, str: k === H2 ? 'H' : 'M', assist: f.assist, special: false, isSuper: true, hitstop: 7, x: o.x - f.facing * 30, y: f.y - f.h * .62, multi: false });
        }
        if (k === J) { const T = 2 * 17 / GRAV; f.vy = -17; f.vx = clamp((o.x - f.x) / T, -13, 13); f.y -= 1; f.elbow = true; this.ev('jump', { f: f.side }); }
        this.phys(f);
        if (k > J + 1 && f.grounded && f.vy >= 0) { f.elbow = false; this.ev('land', { f: f.side, x: f.x, heavy: true }); return this.endAttack(f, m.rc, true); }
        break;
      }
      case 'rush':
        if (inAct) f.vx = f.facing * pick(m.vx) * (f.hitsDone && !m.hits ? .25 : 1); else f.vx *= .75;
        if (m.isSuper && f.hitsDone) f.vx *= .3;
        this.phys(f); f.trail = true;
        break;
      case 'spin':
        if (inAct) f.vx = f.facing * pick(m.vx); else f.vx *= .7;
        this.phys(f);
        break;
      case 'rain':   // salta y lanza una lluvia de shurikens sobre el rival
        if (k === m.st) { f.vy = -15; f.vx = 0; f.y -= 1; }
        this.phys(f);
        if (k >= m.st && k < m.st + m.ac && (k - m.st) % 4 === 0) {
          const i = (k - m.st) / 4, off = ((i * 7) % 5 - 2) * 55;
          this.ents.push({ id: ++this.entId, owner: f.side, kind: 'shuriken', x: clamp(o.x + off, WL, WR), y: 40, vx: f.facing * 2, vy: 13, w: 50, h: 50, life: 80, t: 0, dead: false,
            dmg: m.dmg / m.hits, hs: m.hs, bs: m.bs, lvl: 'high', assist: f.assist, name: m.name, isSuper: true });
          this.ev('proj', { f: f.side, kind: 'shuriken' });
        }
        if (k > m.st + 2 && f.grounded && f.vy >= 0) { this.ev('land', { f: f.side, x: f.x }); return this.endAttack(f, m.rc, true); }
        return;
      case 'lotus':   // carrera hacia el rival; si lo alcanza empieza la secuencia aérea
        if (k > m.st && k <= m.st + m.ac) {
          f.vx = f.facing * 20; this.phys(f); f.trail = true;
          const free = !['gone', 'ko', 'thrown', 'throwing', 'down', 'rise'].includes(o.state) && o.inv <= 0;
          if (free && this.gx(f, o) < f.hw + o.hw + 30 && Math.abs(o.y - f.y) < 160) {
            if (this.canBlock(o, f, 'mid')) { o.state = 'block'; o.stun = 16; o.vx = f.facing * 8; this.ev('block', { f: o.side, x: o.x, y: o.y - o.h * .5, str: 'H' }); f.vx = 0; return this.endAttack(f, m.rc, true); }
            f.state = 'throwing'; f.grabT = 0; f.grabPartner = o; f.grabCmd = true; f.grabMove = m; f.grabLotus = true; f.trail = false;
            f.lotusClone = false; for (const e of this.ents) if (e.owner === f.side && e.kind === 'puppet' && !e.dead) { e.lotus = true; f.lotusClone = true; }
            o.state = 'thrown'; o.vx = 0; o.vy = 0; o.move = null; o.st = 0;
            this.ev('grab', { f: f.side, x: (f.x + o.x) / 2, y: f.y - f.h * .6, cmd: true, super: true });
            return;
          }
        } else { f.vx *= .7; this.phys(f); }
        if (k >= m.st + m.ac + m.rc) this.endAttack(f, 0, false);
        return;
      default:
        if (m.air) {
          if (m.dive) {   // DIVE KICK: queda suspendido el arranque y luego baja en línea recta (sin gravedad)
            if (k <= m.st) { f.vy = Math.min(f.vy, 0) * .5; f.vx *= .5; }
            else { f.vx = f.facing * (f.didContact ? 3 : m.dive[0]); f.vy = m.dive[1]; }
          }
          this.phys(f);
          if (f.grounded && f.vy >= 0) {
            f.move = null; f.state = 'land'; f.landRc = m.dive ? (f.didContact ? 4 : m.landRc) : 3; f.vx = 0; this.ev('land', { f: f.side, x: f.x });
            if (f.airLink) {   // enlace aéreo fuerte → fuerte en el piso: +4 después de la caída y el arranque del golpe fuerte más lento
              f.airLink = false; const o = this.other(f), mv = f.moves;
              const st = Math.max(mv.sH ? mv.sH.st : 10, mv.sHK ? mv.sHK.st : 12, mv.cH ? mv.cH.st : 7, mv.cHK ? mv.cHK.st : 9);
              if (o.state === 'hit' && o.grounded) o.stun = Math.max(o.stun, f.landRc + st + 4);
            }
            return;
          }
        } else if (f.airMove) {   // flota un instante al lanzar y luego cae
          if (k <= m.st + 4) { f.vy = Math.min(f.vy, .4); f.vx *= .85; }
          this.phys(f);
          if (f.grounded && f.vy >= 0 && k > m.st) { f.airMove = false; f.move = null; f.state = 'land'; f.landRc = 8; f.vx = 0; this.ev('land', { f: f.side, x: f.x }); return; }
        } else { f.vx *= .8; this.phys(f); }
    }
    // creación de entidades
    if (m.burst && m.type === 'proj' && k > m.st && (k - m.st) % 6 === 0 && (k - m.st) / 6 < m.burst) this.spawn(f, { kind: m.proj, w: m.w || 52, h: m.h || 40, hits: m.hits || 0, hitsMax: m.hits || 0, hitCd: 0, isSuper: !!m.isSuper, life: m.life || (m.hits ? 260 : 200), vx: pickS(m.speed), vy: m.vy != null ? pick(m.vy) : f.airMove ? pick(m.speed) * (m.proj === 'shuriken' ? .85 : .55) : 0, bounces: m.bounces || 0, ricochet: !!m.ricochet, dmg: m.hits ? m.dmg / m.hits : m.dmg, hs: m.hs, bs: m.bs, lvl: m.lvl, kd: m.kd, assist: f.assist, name: m.name, yOff: m.yOff, row: m.burst ? Math.round((k - m.st) / 6) : undefined });   // ráfaga: los shurikens 2 y 3
    if (k === m.st) {
      if (m.type === 'proj' && m.proj === 'bullet' && f.ch.ammo && !m.noAmmo && !m.free) f.ammo = Math.max(0, f.ammo - 1);
      if (m.type === 'proj') this.spawn(f, { kind: m.proj, w: m.w || 52, h: m.h || 40, hits: m.hits || 0, hitsMax: m.hits || 0, hitCd: 0, isSuper: !!m.isSuper, life: m.life || (m.hits ? 260 : 200), vx: pickS(m.speed), vy: m.vy != null ? pick(m.vy) : f.airMove ? pick(m.speed) * (m.proj === 'shuriken' ? .85 : .55) : 0, bounces: m.bounces || 0, ricochet: !!m.ricochet, dmg: m.hits ? m.dmg / m.hits : m.dmg, hs: m.hs, bs: m.bs, lvl: m.lvl, kd: m.kd, assist: f.assist, name: m.name, yOff: m.yOff, row: m.burst ? Math.round((k - m.st) / 6) : undefined });
      if (m.type === 'aashot') this.spawn(f, { kind: 'shot', vx: pickS(m.speed) * .72, vy: -pickS(m.speed) * .72, dmg: m.dmg, hs: m.hs, bs: m.bs, lvl: m.lvl, kd: m.kd, assist: f.assist, name: m.name, yOff: .8 });
      if (m.type === 'clone') {   // clon de sí mismo que cruza la pantalla dando espadazos
        for (const e of this.ents) if (e.owner === f.side && e.kind === 'puppet') e.dead = true;
        const back = o.x >= f.x ? 1 : -1;   // aparece detrás del rival
        const hold = 0;   // el clon ya no agarra al rival al aparecer
        this.ents.push({ id: ++this.entId, owner: f.side, kind: 'puppet', x: o.x + back * 120, y: GROUND, vx: 0, vy: 0, w: 150, h: f.h * .7, life: m.dur || 260, t: 0, dead: false, swing: 0,
          dmg: m.dmg / m.hits, hits: m.hits, hitCd: 0, hs: 16, bs: 10, lvl: 'mid', assist: f.assist, name: m.name, isSuper: true, facing: -back, char: f.id, back, hold });
        this.ev('proj', { f: f.side, kind: 'clone' });
      }
      if (m.type === 'wave') this.spawn(f, { kind: 'wave', vx: pickS(m.speed), vy: 0, dmg: m.dmg, hs: m.hs, bs: m.bs, lvl: 'low', life: pick(m.life), assist: f.assist, name: m.name, yOff: .05 });
      if (m.type === 'trap') {
        for (const e of this.ents) if (e.owner === f.side && e.kind === 'trap') e.dead = true;
        this.ents.push({ id: ++this.entId, owner: f.side, kind: 'trap', x: clamp(f.x + f.facing * pick(m.dist), WL, WR), y: GROUND - 8, vx: 0, vy: 0, w: 60, h: 24, dmg: m.dmg, hs: m.hs, bs: m.bs, lvl: 'low', kd: true, life: 150, armT: 24, assist: f.assist, name: m.name });
        this.ev('trap', { f: f.side });
      }
    }
    if (m.type === 'hopgren' && k === m.st + 3) {   // granada lanzada en pleno salto hacia atrás; la fuerte cae siempre donde está el rival
      let vx = pickS(m.speed);
      const sx = f.x + f.facing * (f.hw + 30 + (f.gap || 0) * .6), sy = f.y - f.h * m.yOff, dy = GROUND - 16 - sy;
      if (!vx) { const t = (-m.vy + Math.sqrt(m.vy * m.vy + 1.2 * dy)) / .6; vx = clamp((o.x - sx) * f.facing / t, 1, 40); }
      this.spawn(f, { kind: 'grenade', w: m.w, h: m.h, vx, vy: m.vy, dmg: m.dmg, hs: m.hs, bs: m.bs, lvl: m.lvl, kd: m.kd, assist: f.assist, name: m.name, yOff: m.yOff, bounces: 0, life: 400 });
    }
    if (m.type === 'hopshot' && k >= m.st + 3 && (k - m.st - 3) % 6 === 0 && (k - m.st - 3) / 6 < (m.shots || 2) && f.ammo > 0) {   // solo las balas que le quedan
      f.ammo = Math.max(0, f.ammo - 1);
      this.spawn(f, { kind: 'bullet', w: m.w, h: m.h, vx: pickS(m.speed), vy: 0, dmg: m.dmg, hs: m.hs, bs: m.bs, lvl: m.lvl, assist: f.assist, name: m.name, yOff: m.yOff, life: 200 });
    }
    if (m.type === 'barrage' && k >= m.st && (k - m.st) % 5 === 0 && (k - m.st) / 5 < m.hits) {
      if (f.ch.ammo && m.proj === 'bullet' && !m.free) { if (f.ammo <= 0) { this.ev('empty', { f: f.side }); } else { f.ammo--; this.spawnBar(f, m, k); } }
      else this.spawnBar(f, m, k);
    }
    // agarres: comprobación en frames activos
    if ((m.type === 'grab' || m.type === 'cmdgrab') && inAct && !f.grabbedOk) this.tryGrab(f, o, m);
    // fin del movimiento
    // WHIFF: un golpe normal / embestida que no toca a nadie tarda más en recuperarse → se puede castigar (whiff punish)
    const whiff = !f.didContact && !m.air && !m.isSuper && (!m.type || m.type === 'rush' || m.type === 'spin');
    const total = m.st + (m.ac || 1) + m.rc + (whiff ? WHIFF_RC : 0);
    if (m.type === 'barrage') { if (k >= m.st + m.hits * 5 + m.rc) this.endAttack(f, 0, false); return; }
    if (['rising', 'jumpslam', 'elbow'].includes(m.type)) return;
    if (m.air) return;
    if (f.airMove) { if (k >= total) { f.move = null; f.airMove = false; f.state = 'jump'; f.airUsed = true; } return; }
    if (k >= total) this.endAttack(f, 0, false);
    // cancelaciones (solo en ventanas autorizadas: al impactar o ser bloqueado)
    if (f.state === 'attack' && f.didContact && I && !m.special && !m.isSuper && m.type !== 'grab' && k <= m.st + (m.ac || 1) + 18) this.tryCancel(f, o, I);
  }
  /* Súperes "cinemáticos" de Llamato. Embiste; si el rival no bloquea, lo deja paralizado y le encadena los golpes con la cámara encima.
     trio (nivel 2): 3 golpes; el tercero lo lanza contra la pared (WALL SPLAT).
     demon (nivel 4, RAGING DRAGON): 2 puños + patada + ráfaga de golpes de lento a rápido (32 en total) + remate que lo manda al cielo (hard knockdown). */
  updCine(f, o, m, k) {
    const P = f.facing, demon = m.type === 'demon';
    if (f.cineEndK) {   // ya remató: se recupera
      f.vx *= .7; this.phys(f);
      if (k >= f.cineEndK + m.rc) { f.cineEndK = 0; this.endAttack(f, 0, false); if (m.type === 'trio') f.autoRun = 110; }   // SUGAR IMPACT: va detrás del rival con dash
      return;
    }
    if (!f.cineOn) {
      if (k <= m.st) { f.vx = 0; this.phys(f); return; }
      if (k <= m.st + 14) {   // arremete hacia el rival
        f.vx = P * 16; this.phys(f); f.trail = true;
        const free = !['gone', 'ko', 'thrown', 'throwing', 'down', 'rise', 'air_hit', 'wallsplat', 'dazed'].includes(o.state) && o.inv <= 0;
        if (free && this.gx(f, o) < f.hw + o.hw + 40 && Math.abs(o.y - f.y) < 160) {
          /* el RAGING DRAGON es un agarre: no se bloquea ni se desvía con SUGAR COUNTER */ if (!demon && this.canBlock(o, f, 'mid')) { o.state = 'block'; o.stun = 16; o.vx = P * 8; this.ev('block', { f: o.side, x: o.x, y: o.y - o.h * .5, str: 'H' }); f.vx = 0; return this.endAttack(f, m.rc, true); }
          f.cineOn = true; f.cineT = 0; f.trail = false; f.vx = 0; f.hitsDone = 0; f.superScale = 1;
          f.cineGap = f.hw + o.hw + (f.gap || 0) + (o.gap || 0) - 24;
          o.state = 'thrown'; o.vx = 0; o.vy = 0; o.move = null; o.st = 0; o.y = GROUND; o.cgOn = true; o.cgSx = 1; o.cgA = 0; o.cgShake = 0;
          this.ev('grab', { f: f.side, x: (f.x + o.x) / 2, y: f.y - f.h * .6, cmd: true, super: true });
        }
        return;
      }
      f.vx *= .7; this.phys(f);   // falló: recuperación completa
      if (k >= m.st + 14 + m.rc) this.endAttack(f, 0, false);
      return;
    }
    // secuencia conectada
    const T = ++f.cineT; f.inv = 2; f.vx = 0; f.vy = 0; f.y = GROUND;
    if (o.state !== 'thrown') { o.cgOn = false; f.cineOn = false; return this.endAttack(f, 14, false); }   // el rival cayó (KO) o salió de la secuencia
    o.x = clamp(f.x + P * f.cineGap, WL + 30, WR - 30); o.y = GROUND; o.cgCx = o.x; o.cgCy = GROUND - o.h * .5;
    o.cgA = (o.cgA || 0) * .82; o.cgShake = 0;
    const hit = (frac, str, lean, hitstop, focus) => {
      f.hitsDone++;
      o.cgA = -lean; o.cgShake = (T & 1) ? 4 : -4;
      this.damage(f, o, m.dmg * frac, { assist: f.assist, str, x: o.x - P * 30, y: o.y - o.h * .55, throwHit: true, isSuper: true, multi: true, hitstop, fixed: demon, noKill: demon && T < 108 });   // en el RAGING DRAGON solo el remate puede matar: la animación siempre se ve completa
      if (o.hp > 0 && focus) this.ev('cine', { x: (f.x + o.x) / 2, y: o.y - o.h * .5, t: focus });
    };
    const launchEnd = () => { f.cineEndK = k; f.cineOn = false; o.cgOn = false; };
    if (!demon) {   // SUGAR IMPACT
      if (T === 6) hit(.18, 'M', .2, 9, 12);
      else if (T === 24) hit(.22, 'M', .26, 9, 12);
      else if (T === 44) {
        this.ev('trio3', { f: f.side, x: o.x, y: o.y - o.h * .55 });   // solo sonido (el evento no toca el estado)
        hit(.5, 'H', 0, 18, 30);
        if (o.state === 'thrown') {   // lo manda volando hacia la pared
          launchEnd(); o.state = 'air_hit'; o.y = GROUND - 150; o.vy = 0; o.vx = P * 56; o.splat = true; o.splatT = 0; o.splatDmg = m.dmg * .1; o.hardKd = true; o.juggle++;
          this.ev('cineEnd', { f: f.side, x: o.x, y: o.y, dir: P });
        }
      }
    } else {   // RAGING DRAGON
      const n = DEMON_T.indexOf(T);   // 31 golpes de lento a rápido (como el de Akuma) + el remate = 32
      if (n >= 0) hit(.74 / DEMON_T.length, n === 2 ? 'H' : 'M', .12 + (n % 2) * .12, n < 3 ? 9 : n < 10 ? 5 : 2, n === 0 ? 10 : n % 8 === 2 ? 16 : 0);
      else if (T === 108) {
        hit(.26, 'H', 0, 22, 34);
        this.superFreeze = 120; this.ev('demonFinale', { f: f.side, kill: o.hp <= 0 });   // la foto de espaldas con el kanji y la calavera: siempre al final, mate o no (si no mata, la pelea sigue después)
        if (o.state === 'thrown') {   // remate: lo manda al cielo
          launchEnd(); o.state = 'air_hit'; o.y = GROUND - 2; o.vy = -17; o.vx = P * 3; o.hardKd = true; o.juggle++;
          this.ev('cineEnd', { f: f.side, x: o.x, y: o.y, dir: P, demon: true });
        }
      }
    }
  }
  endAttack(f, rc, landing) {
    f.move = null; f.trail = false; f.autoStep = 0; f.cq = [];
    if (rc > 0) { f.state = 'land'; f.landRc = rc; f.vx = 0; } else { f.state = f.I && f.I.down ? 'crouch' : 'idle'; }
  }
  tryCancel(f, o, I0) {
    // usa también los botones pulsados en los últimos 10 pasos (búfer de cancelación)
    const I = Object.assign({}, I0);
    if (f.pend && this.frame - f.pendT <= 18) BTN.forEach((b, i) => { if (f.pend & (1 << i)) I['p' + b] = true; });
    const keep = f.I; f.I = I;
    this._tryCancel(f, o, I);
    if (f.I === I) f.I = keep;
  }
  // KAGE BUNSHIN activo + agarre (LP+LK): el clon desaparece y Karameru remata con CANDY LOTUS sin gastar barra
  kageLotus(f) {
    if (!f.grounded || !f.moves.su3 || f.moves.su3.type !== 'lotus' || !kageOn(this, f)) return false;
    if (!this.startMove(f, 'su3', { free: true, assist: 'none' })) return false;
    for (const e of this.ents) if (e.owner === f.side && e.kind === 'puppet') e.spent = true;   // se queda para agarrar con ella
    this.ev('kageLotus', { f: f.side, x: f.x, y: f.y - f.h * .6 });
    return true;
  }
  _tryCancel(f, o, I) {
    const id = f.moveId;
    /* SUPER JUMP CANCEL: tras conectar un antiaéreo (especial 'rising') o un golpe fuerte agachado, ↑ cancela en un salto alto (×1,3) para seguir en el aire */
    if (I.up && f.grounded && ((f.move && f.move.type === 'rising') || id === 'cH' || id === 'lau') && !f.sjUsed) {
      this.endAttack(f, 0, false); f.state = 'prejump'; f.st = 3; f.sj = true; f.sjUsed = true; f.crouch = false; f.cq = []; return;
    }
    if (this.readGrab(f) && this.kageLotus(f)) return;   // también como remate de un combo
    // AUTO: combo automático de 5 golpes pulsando L (L, L, M, H, especial)
    if (f.ctrl === 'AUTO' && I.pL && !I.pM && !I.pH) {
      const fin = AUTO_FINISH[f.id] || 's1';
      if (!f.autoStep) f.autoSeq = id[0] === 'c' ? ['cL', 'cL', 'cM', 'sH', fin] : ['sL', 'sL', 'sM', 'sH', fin];
      const seq = f.autoSeq || [];
      const pos = f.autoStep ? f.autoStep : seq.indexOf(id);
      const nx = pos >= 0 ? seq[pos + 1] : null;
      if (nx) {
        const isSp = nx === fin;
        if (this.startMove(f, nx, { s: 1, assist: isSp ? 'special' : 'auto' })) { f.autoStep = pos + 1; if (pos + 1 === 4) this.ev('autoFinish', { f: f.side }); return; }
      }
    }
    // target combos propios del luchador
    // (usa la cola de combo: vale cualquier botón pulsado durante el golpe actual, en el orden en que se pulsó → fácil de ejecutar)
    const TG = TARGETS[f.id];
    if (TG && !I.down && f.cq && f.cq.length) {
      for (let qi = 0; qi < f.cq.length; qi++) {
        const bits = f.cq[qi], t = TG.find(x => x.from === id && (bits & (1 << BTN.indexOf(x.btn))));
        if (!t) continue;
        const ok = t.sp ? (f.moves[t.sp] && this.startMove(f, t.sp, { s: 1, assist: 'none', chain: true }))   // remate con su habilidad
          : this.startMove(f, t.id, { assist: f.autoStep ? 'auto' : 'none', chain: true });
        if (ok) { f.cq = f.cq.slice(qi + 1); this.ev('target', { f: f.side, name: t.name }); return; }
        break;
      }
    }
    const sp = this.readSpecial(f);
    if (sp && (SPECIAL_CANCEL[id] || sp.k === 'su')) { const a = f.autoStep ? (sp.assist === 'none' ? 'none' : 'special') : sp.assist; if (this.startMove(f, sp.k, Object.assign({}, sp, { assist: a }))) return; }
    if (f.grounded && (CHAIN[id] || []).includes('sH') && this.readLauncher(f) && this.startMove(f, 'lau', { assist: 'none', chain: true })) return;   // serie mágica: L → M → LANZADOR
    const n = this.readNormal(f);
    if (n && (CHAIN[id] || []).includes(n)) this.startMove(f, n, { assist: f.autoStep ? 'auto' : 'none' });
  }

  /* ---------- Agarres (GDD §22: caja propia y estado de la víctima) ---------- */
  tryGrab(f, o, m) {
    if (!o.grounded || o.throwInv > 0 || o.inv > 0) return;
    if (['hit', 'block', 'air_hit', 'down', 'rise', 'gone', 'ko', 'thrown', 'throwing', 'prejump'].includes(o.state)) return;
    const range = Array.isArray(m.range) ? m.range[Math.min(2, f.strength)] : (m.range || 100);
    // Pegados siempre alcanza. El alcance suma el 30 % del ancho del rival, pero el choque de cuerpos separa a los dos el 95 % de sus anchos: contra los
    // más anchos (Gator, Jabaru) el agarre normal no llegaba ni tocándose. Ahora llega como mínimo hasta el contacto más GRAB_TOUCH; lo demás no cambia.
    if (this.gx(f, o) > Math.max(range + o.hw * .3, (f.hw + o.hw) * .95 + GRAB_TOUCH)) return;
    if (Math.sign(o.x - f.x) !== f.facing) return;
    // agarre contra agarre en el mismo paso → se anulan
    if (o.state === 'attack' && o.move && o.move.type === 'grab' && o.mf > o.move.st && o.mf <= o.move.st + o.move.ac) { this.tech(f, o); return; }
    f.grabbedOk = true;
    f.state = 'throwing'; f.grabT = 0; f.grabPartner = o; f.grabCmd = m.type === 'cmdgrab'; f.grabMove = m;
    f.grabBack = !!(f.I && ((f.facing === 1 && f.I.left) || (f.facing === -1 && f.I.right)));
    f.grabCG = !!m.cg; if (f.grabCG) { f.grabBack = false; f.cgT = 1; }
    f.grabRam = !!m.ram; f.ramT = 0; f.pinT = 0; f.pinned = false; if (f.grabRam) f.grabBack = false;   // WALL CRUSHER (Gator-8, súper 1)
    f.grabFU = !!m.fu; f.fuT = 0; if (f.grabFU) f.grabBack = false;   // F-U SUPLEX (Gator-8, INSULIN)
    o.state = 'thrown'; o.vx = 0; o.vy = 0; o.move = null; o.st = 0;
    this.ev('grab', { f: f.side, x: (f.x + o.x) / 2, y: f.y - f.h * .6, cmd: f.grabCmd, super: !!m.isSuper });
  }
  /* PIÑATA DRIVER de Chancho (15 cuadros): agarra, jala, levanta, sobre la cabeza, gira, lo clava y se recupera.
     Reacción universal del agarrado: su cuerpo sigue la coreografía (centro, ángulo, giro), sea cual sea el personaje. */
  updCG(f, o, m) {
    const T = f.grabT, H = f.h, oh = o.h, P = Math.PI; f.inv = 2; f.cgT = T + 1;
    const K = [   // [T, cx (en altos de Chancho, hacia delante), centro y (px sobre el suelo), ángulo]
      [0, .44, oh * .5, -.08], [8, .36, oh * .5, -.28], [16, .2, oh * .5 + H * .2, -.6], [24, .0, H * .9, -P / 2],
      [56, .0, H * .9, -P / 2], [59, .42, H * .5, -P], [62, .6, oh * .16, -P * 1.5], [72, .6, oh * .16, -P * 1.5]];
    let a = K[0], b = K[0];
    for (let i = 0; i < K.length - 1; i++) if (T >= K[i][0]) { a = K[i]; b = K[i + 1]; }
    const u = b[0] > a[0] ? clamp((T - a[0]) / (b[0] - a[0]), 0, 1) : 1, lp = (p, q) => p + (q - p) * u;
    let cx = lp(a[1], b[1]), cy = lp(a[2], b[2]), ang = lp(a[3], b[3]);
    if (T > 60) return this.cgEnd(f, T);
    o.cgOn = true; o.cgSx = T >= 26 && T < 56 ? Math.cos((T - 26) * .42) : 1; if (Math.abs(o.cgSx) < .3) o.cgSx = o.cgSx < 0 ? -.3 : .3;
    o.cgShake = T < 16 ? ((T & 2) ? 3 : -3) : 0;
    o.cgCx = clamp(f.x + f.facing * cx * H, WL + 20, WR - 20); o.cgCy = GROUND - cy; o.cgA = ang * f.facing;
    o.x = clamp(o.cgCx, WL + 30, WR - 30); o.y = GROUND;
    if (T === 4) this.ev('land', { f: o.side, x: o.x, heavy: false });
    if (T === 60) {
      o.cgOn = false; { o.state = 'air_hit'; o.y = GROUND - 2; o.vy = -5; o.vx = f.facing * 1.5; o.x = clamp(o.cgCx, WL + 30, WR - 30); }
      const base = Array.isArray(m.dmg) ? m.dmg[Math.min(2, f.strength)] : m.dmg;
      this.damage(f, o, base, { assist: f.assist, str: 'H', x: o.cgCx, y: GROUND - 20, throwHit: true, isSuper: !!m.isSuper, special: !m.isSuper, hitstop: 14 });
      this.ev('land', { f: o.side, x: o.cgCx, heavy: true }); this.ev('lotusSlam', { f: f.side, x: o.cgCx }); f.stats.throws++;
    }
  }
  /* F-U SUPLEX de Gator-8 (78 cuadros): lo carga sobre los hombros, gira con él y lo estampa de espaldas en el piso. */
  updFU(f, o, m) {
    const T = ++f.fuT, H = f.h, oh = o.h, P = Math.PI; f.inv = 2;
    const K = [[0, .44, oh * .5, -.08], [10, .36, oh * .55, -.3], [24, .0, H * .88, -P / 2], [50, .0, H * .98, -P / 2], [56, .5, oh * .2, -P / 2], [62, .55, oh * .16, -P / 2], [80, .55, oh * .16, -P / 2]];
    let a = K[0], b = K[0];
    for (let i = 0; i < K.length - 1; i++) if (T >= K[i][0]) { a = K[i]; b = K[i + 1]; }
    const u = b[0] > a[0] ? clamp((T - a[0]) / (b[0] - a[0]), 0, 1) : 1, lp = (p, q) => p + (q - p) * u;
    const cx = lp(a[1], b[1]), cy = lp(a[2], b[2]), ang = lp(a[3], b[3]);
    if (T > 76) { f.state = 'idle'; f.grabPartner = null; f.move = null; f.grabFU = false; f.fuT = 0; return; }
    if (T < 56 && o.state === 'thrown') {
      o.cgOn = true; o.cgSx = T >= 24 && T < 50 ? Math.cos((T - 24) * .5) : 1; if (Math.abs(o.cgSx) < .3) o.cgSx = o.cgSx < 0 ? -.3 : .3;
      o.cgShake = T < 12 ? ((T & 2) ? 3 : -3) : 0;
      o.cgCx = clamp(f.x + f.facing * cx * H, WL + 20, WR - 20); o.cgCy = GROUND - cy; o.cgA = ang * f.facing;
      o.x = clamp(o.cgCx, WL + 30, WR - 30); o.y = GROUND;
    }
    if (T === 12) { this.damage(f, o, Math.round(m.dmg * .12), { assist: f.assist, str: 'M', x: o.x, y: o.y - o.h * .5, throwHit: false, isSuper: true, hitstop: 5 }); }   // rodillazo al levantarlo
    if (T === 56 && o.state === 'thrown') {
      o.cgOn = false; o.state = 'air_hit'; o.y = GROUND - 2; o.vy = -4; o.vx = f.facing * 1.2; o.x = clamp(o.cgCx, WL + 30, WR - 30);
      this.damage(f, o, Math.round(m.dmg * .88), { assist: f.assist, str: 'H', x: o.x, y: GROUND - 20, throwHit: true, isSuper: true, hitstop: 18 });
      this.ev('land', { f: o.side, x: o.x, heavy: true }); this.ev('lotusSlam', { f: f.side, x: o.x }); f.stats.throws++;
    }
  }
  /* WALL CRUSHER de Gator-8: embiste con la cabeza desde donde esté, lo lleva en la frente hasta la esquina y lo estampa varias veces. */
  updRam(f, o, m) {
    const T = ++f.ramT, dir = f.facing, wall = dir > 0 ? WR - 60 : WL + 60, gp = (f.gap || 0) + (o.gap || 0), gapx = f.hw + o.hw - 25 + gp; f.inv = 2;
    const end = () => { o.cgOn = false; f.state = 'idle'; f.grabPartner = null; f.move = null; f.grabRam = false; f.ramT = 0; f.pinT = 0; };
    if (o.state !== 'thrown' && f.pinT < 40) { end(); return; }   // si el rival ya no está agarrado, termina
    const tx = clamp(o.x - dir * gapx, WL, WR);
    const carry = () => { o.cgOn = true; o.cgSx = 1; o.cgCx = f.x + dir * gapx * 1.05; o.cgCy = GROUND - f.h * .5; o.cgA = -.42 * dir * f.facing; o.x = clamp(o.cgCx, WL + 10, WR - 10); o.y = GROUND; };
    if (T <= 10) { f.x += (tx - f.x) * .45; if (T === 10) f.x = tx; return; }   // arranca corriendo hasta el rival, esté donde esté
    if (!f.pinned) {
      f.x += dir * 26; carry(); o.cgShake = (T & 2) ? 4 : -4;
      if (T % 6 === 0) this.ev('land', { f: o.side, x: f.x, heavy: false });
      if (dir * (o.x - wall) >= 0 || T > 90) { f.pinned = true; f.pinT = 0; f.x = o.x - dir * gapx * 1.05; this.ev('land', { f: o.side, x: o.x, heavy: true }); }
      return;
    }
    const P = ++f.pinT; carry(); o.x = clamp(wall, WL + 10, WR - 10); o.cgCx = o.x; o.cgShake = (P & 2) ? 6 : -6;
    if (P >= 4 && P < 40 && (P - 4) % 7 === 0) {   // 5 estampes contra la pared
      this.damage(f, o, Math.round(m.dmg * .13), { assist: f.assist, str: 'H', x: o.x, y: GROUND - f.h * .5, throwHit: false, isSuper: true, hitstop: 8 });
      this.ev('land', { f: o.side, x: o.x, heavy: true }); this.ev('wallPound', { f: f.side, x: o.x });
    }
    if (P === 42) {
      o.cgOn = false; o.state = 'air_hit'; o.y = GROUND - 2; o.vy = -7; o.vx = -dir * 3;
      this.damage(f, o, Math.round(m.dmg * .35), { assist: f.assist, str: 'H', x: o.x, y: GROUND - 40, throwHit: true, isSuper: true, hitstop: 16, capK: f.lotusClone ? LOTUS_CLONE_K : 1 });
      this.ev('lotusSlam', { f: f.side, x: o.x }); f.stats.throws++;
    }
    if (P >= 62) { f.pinned = false; end(); }
  }
  cgEnd(f, T) { if (T >= 84) { f.state = 'idle'; f.grabPartner = null; f.move = null; f.grabCG = false; f.cgT = 0; } }
  tryAirGrab(f, o) {   // agarre aéreo (Karameru): rival en el aire, cerca y sin invencibilidad
    if (o.grounded || o.throwInv > 0 || o.inv > 0) return false;
    if (['air_hit', 'down', 'ko', 'thrown', 'throwing', 'gone'].includes(o.state)) return false;
    if (this.gx(f, o) > f.hw + o.hw + 50 || Math.abs(o.y - f.y) > 140) return false;
    f.facing = o.x >= f.x ? 1 : -1; f.airUsed = true;
    f.state = 'throwing'; f.grabT = 0; f.grabPartner = o; f.grabCmd = true; f.grabAir = true; f.move = null;
    f.grabMove = { dmg: 135, isSuper: false, special: false };
    f.grabBack = !!(f.I && ((f.facing === 1 && f.I.left) || (f.facing === -1 && f.I.right)));
    o.state = 'thrown'; o.vx = 0; o.vy = 0; o.move = null; o.st = 0;
    f.vx = f.facing * 1.5; f.vy = Math.min(f.vy, -4);
    this.ev('grab', { f: f.side, x: (f.x + o.x) / 2, y: f.y - f.h * .6, cmd: true, super: false });
    return true;
  }
  tech(f, o) {
    for (const p of [f, o]) { p.state = 'block'; p.stun = 14; p.vx = (p.x < this.other(p).x ? -1 : 1) * 9; p.move = null; p.grabPartner = null; }
    this.ev('tech', { x: (f.x + o.x) / 2, y: f.y - f.h * .6 });
  }
  updThrow(f, o) {
    f.grabT++;
    const m = f.grabMove;
    if (f.grabLotus) {   // CANDY LOTUS: sube al rival, giran juntos y lo estampa contra el suelo
      const T = f.grabT, TOP = GROUND - 430; f.inv = 2; o.lotusT = f.lotusT = T;
      let oy;
      if (T <= 30) oy = GROUND - (1 - Math.pow(1 - T / 30, 2)) * 430;
      else if (T <= 42) oy = TOP;
      else oy = TOP + Math.pow(Math.min(1, (T - 42) / 18), 2) * 430;
      o.y = Math.min(GROUND, oy); o.x = clamp(o.x, WL + 40, WR - 40);
      f.x = o.x - f.facing * (T > 30 ? 18 : 60); f.y = Math.min(GROUND, o.y - (T > 30 ? 40 : -20));
      if (T === 60) {
        o.y = GROUND - 2; o.state = 'air_hit'; o.vy = -6; o.vx = f.facing * 3; o.lotusT = 0;
        this.damage(f, o, f.lotusClone ? m.dmg * LOTUS_CLONE_K : m.dmg, { assist: f.assist, str: 'H', x: o.x, y: GROUND - 30, throwHit: true, isSuper: true, hitstop: 16, capK: f.lotusClone ? LOTUS_CLONE_K : 1 });
        this.ev('land', { f: o.side, x: o.x, heavy: true }); this.ev('lotusSlam', { f: f.side, x: o.x });
        f.stats.throws++;
      }
      if (T >= 62) { f.grabLotus = false; f.lotusT = 0; f.y = GROUND - 2; f.x = clamp(o.x - f.facing * 90, WL, WR); f.state = 'jump'; f.vy = -13; f.vx = -f.facing * 8; f.airUsed = true; f.grabPartner = null; f.move = null; }   // salta hacia atrás: cae a ~2 cuerpos del rival
      return;
    }
    if (f.grabCG) { this.updCG(f, o, m); return; }
    if (f.grabFU) { this.updFU(f, o, m); return; }
    if (f.grabRam) { this.updRam(f, o, m); return; }
    if (f.grabAir) {   // agarre aéreo: caen juntos girando y lo estampa contra el suelo
      f.inv = 2; f.vy += GRAV; f.y += f.vy; f.x = clamp(f.x + f.vx, WL, WR);
      const T = f.grabT, ang = f.grabBack ? Math.min(1, T / 14) * Math.PI : 0, R = f.hw + o.hw - 20 + (f.gap || 0) + (o.gap || 0);
      o.x = clamp(f.x + f.facing * Math.cos(ang) * R, WL, WR); o.y = Math.min(GROUND, f.y - Math.sin(ang) * f.h * .5 + 10);
      if (f.y >= GROUND) {
        f.y = GROUND; f.vy = 0; f.vx = 0; f.grabAir = false;
        const dir = f.grabBack ? -f.facing : f.facing;
        o.x = clamp(f.x + dir * (f.hw + o.hw - 10 + (f.gap || 0) + (o.gap || 0)), WL, WR); o.y = GROUND - 2; o.state = 'air_hit'; o.vy = -7; o.vx = dir * 7;
        this.damage(f, o, m.dmg, { assist: f.assist, str: 'H', x: o.x, y: GROUND - 30, throwHit: true, hitstop: 12 });
        this.ev('land', { f: o.side, x: o.x, heavy: true }); f.stats.throws++;
        f.state = 'land'; f.landRc = 10; f.grabPartner = null; f.move = null; f.clingUsed = false;
      }
      return;
    }
    // escape (solo agarre normal): la víctima pulsa agarre o L+M en los primeros 8 pasos
    if (!f.grabCmd && f.grabT <= 8 && o.I && this.readGrab(o)) { this.tech(f, o); return; }
    if (f.ch.gun && !f.grabCmd && !f.grabBack) {   // pistolero: tres disparos a quemarropa que lo mandan a un cuerpo de distancia
      const T = f.grabT; if (T < 26) { o.x = clamp(f.x + f.facing * (f.hw + o.hw - 10 + (f.gap || 0) + (o.gap || 0)), WL, WR); o.y = GROUND; }
      if (T === 10 || T === 18 || T === 26) {
        f.ammo = Math.max(0, f.ammo - 1);
        this.ev('proj', { f: f.side, kind: 'bullet', x: f.x + f.facing * (f.hw + 20 + (f.gap || 0) * .6), y: f.y - f.h * .44, dir: f.facing });
        const base = Array.isArray(m.dmg) ? m.dmg[Math.min(2, f.strength)] : m.dmg;
        this.damage(f, o, Math.round(base / 3), { assist: f.assist, str: T === 26 ? 'H' : 'M', x: o.x - f.facing * o.hw * .4, y: o.y - o.h * .5, throwHit: true, fromProj: true, pkind: 'bullet', hitstop: 6 });
        if (T === 26 && o.hp > 0) { o.state = 'air_hit'; o.y = GROUND - 2; o.vy = -6; o.vx = f.facing * 9; f.stats.throws++; }
      }
      if (T >= 34) { f.state = 'idle'; f.grabPartner = null; f.move = null; }
      return;
    }
    if (f.grabBack) {   // agarre hacia atrás: lo pasa por encima de la cabeza y lo lanza hacia atrás
      const k = Math.min(1, f.grabT / 22), ang = k * Math.PI, R = f.hw + o.hw - 10 + (f.gap || 0) + (o.gap || 0);
      o.x = clamp(f.x + f.facing * Math.cos(ang) * R, WL, WR); o.y = GROUND - Math.sin(ang) * f.h * .75;
    } else { o.x = f.x + f.facing * (f.hw + o.hw - 10 + (f.gap || 0) + (o.gap || 0)); o.y = GROUND - Math.sin(Math.min(1, f.grabT / 20) * Math.PI) * 60; }
    if (m.two && (f.grabT === 7 || f.grabT === 15) && o.hp > 0 && o.state === 'thrown') {   // agarra y da 2 golpes (rodillazo / cabezazo, o 2 mordidas) antes de lanzar
      const base2 = Array.isArray(m.dmg) ? m.dmg[Math.min(2, f.strength)] : m.dmg;
      this.damage(f, o, Math.round(base2 * .22), { assist: f.assist, str: f.grabT === 15 ? 'H' : 'M', x: o.x - f.facing * o.hw * .3, y: o.y - o.h * (f.grabT === 15 ? .78 : .5), hitstop: 6, bite: !!m.bite, special: !m.isSuper });
    }
    if (f.grabT === 22) {
      const dir = f.grabBack ? -f.facing : f.facing;
      if (f.grabBack) { o.x = clamp(f.x - f.facing * (f.hw + o.hw + (f.gap || 0) + (o.gap || 0)), WL, WR); }
      o.y = GROUND - 2; o.state = 'air_hit'; o.vy = f.grabBack ? -11 : -9; o.vx = dir * (f.grabBack ? 9 : 6);
      const base = Array.isArray(m.dmg) ? m.dmg[Math.min(2, f.strength)] : m.dmg;
      this.damage(f, o, base, { assist: f.assist, str: 'H', x: o.x, y: o.y - o.h * .5, throwHit: true, isSuper: !!m.isSuper, special: !!m.special });
      f.stats.throws++;
    }
    if (f.grabT >= 34) { f.state = 'idle'; f.grabPartner = null; f.move = null; }
  }

  /* ---------- Entidades: proyectiles, ondas y trampas ---------- */
  spawn(f, o) {
    const e = Object.assign({ id: ++this.entId, owner: f.side, x: f.x + f.facing * (f.hw + 30 + (f.gap || 0) * .6), y: f.y - f.h * (o.yOff || .62), w: 52, h: 40, life: 200, t: 0, dead: false }, o);
    e.vx = o.vx * f.facing; if (f.ex && !e.isSuper) { e.ex = true; e.vx *= 1.3; e.w *= 1.3; e.h *= 1.3; } if (f.phantom > 0) e.prio = true;
    // PRIORIDAD (durabilidad, en enteros): normal 6 · EX 12 · súper 18 (+6 si pega varias veces) · balas del fantasma 18.
    // Una ráfaga (3 shurikens) reparte su 6 entre todos. El más fuerte gana y pierde lo que tenía el otro; si empatan, chocan los dos.
    if (e.pw == null) { const mv = f.move; e.pw = e.prio ? 18 : e.isSuper ? 18 + (e.hitsMax > 1 ? 6 : 0) : e.ex ? 12 : (mv && mv.burst > 1 && !o.ghost ? Math.max(1, Math.round(6 / mv.burst)) : 6); }
    // LAKA LAKA: dispara desde el hombro y la bala sale en diagonal hacia la CABEZA del rival (no los tiros al piso ni el SKY SHOT, que ya llevan su propia trayectoria)
    if (e.kind === 'bullet' && f.id === 'skull' && !o.vy && e.lvl !== 'low') {
      const t = this.other(f), dx = (t.x - e.x) * f.facing;
      if (dx > 40 && !t.gone) { const ty = t.y - t.h * .88, vy = (ty - e.y) * Math.abs(e.vx) / dx; e.vy = clamp(vy, -Math.abs(e.vx) * .6, Math.abs(e.vx) * .6); }
    }
    this.ents.push(e);
    if (f.phantom > 0 && !o.ghost && (e.kind === 'bullet' || e.kind === 'grenade')) {   // el fantasma (detrás de él) repite el disparo
      const g = Object.assign({}, e, { id: ++this.entId, ghost: true, x: e.x - f.facing * 90, y: e.y - 10 }); this.ents.push(g);
      this.ev('proj', { f: f.side, kind: g.kind, x: g.x, y: g.y, dir: f.facing, ghost: true });
    } this.ev('proj', { f: f.side, kind: e.kind, x: e.x, y: e.y, dir: f.facing, name: e.name });
  }
  spawnBar(f, m, k) { const pick = v => Array.isArray(v) ? v[Math.min(2, f.pspd != null ? f.pspd : (f.strength || 0))] : v; this.spawn(f, { kind: m.proj || 'shot', w: m.w || 52, h: m.h || 40, vx: pick(m.speed), vy: 0, dmg: m.dmg / m.hits, hs: m.hs, bs: m.bs, lvl: 'mid', assist: f.assist, name: m.name, isSuper: true, yOff: m.yOff != null ? m.yOff + ((k - m.st) / 5 % 2) * .04 : .55 + ((k - m.st) / 5 % 2) * .1 }); }
  detonate(e) { const air = !e.armed && e.y < GROUND - 90; e.kind = 'blast'; e.armed = false; e.vx = e.vy = 0; e.y = air ? e.y : GROUND - 75; e.w = 190; e.h = 150; e.life = 7; e.kd = true; e.lvl = 'mid'; this.ev('blast', { f: e.owner, x: e.x, y: air ? e.y + 15 : GROUND - 60 }); }
  updEnts() {
    for (const e of this.ents) {
      if (e.dead) continue;
      e.t++;
      if (e.kind === 'trap') { if (e.armT > 0) e.armT--; e.life--; if (e.life <= 0) e.dead = true; continue; }
      if (e.kind === 'puppet') {   // marioneta: se queda detrás del rival y repite cada golpe del dueño
        const own = e.owner === 1 ? this.p1 : this.p2, o = this.other(own);
        if (e.lotus) {   // CANDY LOTUS entre los dos: el clon lo agarra por el otro lado
          if (!own.grabLotus) { e.dead = true; continue; }
          e.x = o.x + own.facing * (own.grabT > 30 ? 18 : 60); e.y = own.y; e.facing = -own.facing; e.swing = 0; continue;
        }
        if (e.spent && !(own.move && own.move.type === 'lotus')) { e.dead = true; continue; }   // remate fallado o bloqueado
        const back = o.x >= own.x ? 1 : -1;
        const tx = o.x + back * 115;   // siempre pegado a la espalda del rival, esté Karameru cerca o lejos (aunque quede fuera de la pantalla en la esquina)
        // PARED INVISIBLE: el clon solo avanza hacia el rival (nunca retrocede), así el rival no puede alejarse caminando ni saltando hacia atrás.
        // Si el rival cruza al otro lado de Karameru, el clon se reacomoda detrás de él.
        if (e.back !== back) { e.back = back; e.x = tx; }
        else e.x += (tx - e.x) * .25;
        e.facing = o.x >= e.x ? 1 : -1;
        if (o.gone) e.dead = true;
        // copia la dirección del dueño: se agacha y salta con él
        // como los Ice Climbers: el clon obedece lo mismo que Karameru, CLONE_DELAY cuadros después
        const atk = own.state === 'attack' && own.move && !own.move.isSuper && own.move.type !== 'counter';
        (e.q || (e.q = [])).push({ y: own.y, c: own.grounded && (own.crouch || own.state === 'crouch' || (atk && own.moveId[0] === 'c')), m: atk ? own.moveId : null, mf: atk ? own.mf : 0 });
        if (e.q.length > CLONE_DELAY) {
          const s = e.q.shift(), p = e.prev;
          e.y = s.y; e.crouch = s.c; e.prev = s;
          if (s.m && (!p || p.m !== s.m || s.mf < p.mf)) { e.mv = s.m; e.mf = 0; e.used = false; }
        } else { e.y = GROUND; e.crouch = false; }
        e.swing = 0;
        const mv = e.mv && own.moves[e.mv];
        if (mv) {
          e.mf++;
          const st = mv.st || 4, ac = Math.max(5, Math.min(12, mv.ac || 5));
          if (mv.type === 'proj') { if (e.mf === st) this.spawn(own, { kind: mv.proj || 'shuriken', x: e.x + e.facing * 60, y: e.y - own.h * .55, w: mv.w || 52, h: mv.h || 40, vx: (Array.isArray(mv.speed) ? mv.speed[1] : mv.speed) * e.facing * own.facing, dmg: e.dmg, hs: mv.hs, bs: mv.bs, lvl: 'mid', name: mv.name, ghost: true }); }
          else if (e.mf > st && e.mf <= st + ac && !e.used) { e.swing = 1; e.swLvl = mv.lvl === 'low' || mv.lvl === 'high' ? mv.lvl : 'mid'; }
          if (e.mf >= st + ac + 6) e.mv = null;
        }
        if (e.hitCd > 0) e.hitCd--;
        if (--e.life <= 0 || own.state === 'ko' || own.gone) e.dead = true;
        continue;
      }
      if (e.kind === 'grenade') {   // granada de dulce: arco con gravedad, rebota y explota al tocar el suelo
        e.vy += .6; e.x += e.vx; e.y += e.vy;
        if (e.armed) { e.vy = 0; e.y = GROUND - 16; e.x = clamp(e.x + e.vx, WL, WR); e.vx *= .82; if (--e.fuse <= 0) this.detonate(e); }   // se arrastra un poco y espera   // en el suelo: espera 1,5 s o un disparo
        else if (e.y >= GROUND - 16 && e.vy > 0) {
          if (e.bounces > 0) { e.y = GROUND - 16; e.vy = -Math.max(3, e.vy * .45); e.vx *= .9; e.bounces--; this.ev('bounce', { x: e.x }); }
          else { e.y = GROUND - 16; e.vx *= .3; e.vy = 0; e.armed = true; e.fuse = 90; this.ev('bounce', { x: e.x }); }
        }
        if (e.x < WL - 80 || e.x > WR + 80) e.dead = true;
        continue;
      }
      if (e.kind === 'blast') { if (--e.life <= 0) e.dead = true; continue; }
      e.x += e.vx; e.y += e.vy || 0; if (e.kind === 'shot' && e.vy) e.vy += .05;
      if (e.hitCd > 0) e.hitCd--;
      if (e.ricochet && e.y < 40 && e.vy < 0) { e.y = 40; e.vy = -e.vy; e.ricochet = false; e.floorB = true; this.ev('ricochet', { x: e.x, y: 40 }); }   // rebota en el techo (el ángulo decide la distancia)
      else if (e.floorB && e.vy > 0 && e.y + e.vy > GROUND - 12) { e.vy = -e.vy; e.floorB = false; this.ev('ricochet', { x: e.x, y: GROUND - 12 }); }   // si no estaba el rival, rebota en el piso
      e.life--; if (e.life <= 0 || e.x < WL - 80 || e.x > WR + 80 || e.y < -100 || e.y > GROUND + 10) e.dead = true;
    }
    // un disparo propio que pasa por encima de la granada la hace explotar
    for (const g of this.ents) {
      if (g.dead || g.kind !== 'grenade') continue;
      for (const b of this.ents) {
        if (b.dead || b.kind !== 'bullet' || b.owner !== g.owner) continue;
        const x0 = Math.min(b.x - b.vx, b.x) - 30, x1 = Math.max(b.x - b.vx, b.x) + 30;
        if (g.x >= x0 && g.x <= x1 && (g.armed ? b.y > GROUND - 300 : Math.abs(b.y - g.y) < 150)) { b.dead = true; this.detonate(g); break; }   // también en el aire
      }
    }
    // choque entre proyectiles de distinto dueño
    for (const a of this.ents) for (const b of this.ents) {
      if (a.dead || b.dead || a.owner === b.owner || a.kind === 'trap' || b.kind === 'trap' || a.kind === 'puppet' || b.kind === 'puppet' || a.id >= b.id) continue;
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) {
        if (a.kind === 'grenade' || b.kind === 'grenade') { const g = a.kind === 'grenade' ? a : b, o2 = g === a ? b : a; if (o2.kind !== 'blast') { o2.dead = true; this.detonate(g); } continue; }   // un proyectil rival también la hace explotar
        const pa = a.pw || 6, pb = b.pw || 6, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        if (pa === pb) { a.dead = b.dead = true; this.ev('clash', { x: cx, y: cy }); }
        else { const w = pa > pb ? a : b, l = w === a ? b : a; l.dead = true; w.pw -= l.pw || 6; this.ev('clash', { x: cx, y: cy, eat: true, owner: w.owner }); }
      }
    }
  }

  /* ---------- Contactos del paso (regla estable: se calculan todos y luego se aplican) ---------- */
  hitboxOf(f) {
    const m = f.move; if (!m || f.state !== 'attack' || !m.rx) return null;
    const k = f.mf;
    let active;
    if (m.type === 'jumpslam') active = k > m.st + 1 && f.vy > -2;
    else if (m.type === 'elbow') active = !!f.elbow && f.vy > 1;   // solo el codazo de la caída
    else if (m.type === 'rising') active = k > m.st && k <= m.st + m.ac;
    else active = k > m.st && k <= m.st + (m.ac || 1);
    if (!active) return null;
    const g = f.gap || 0, a = f.x + f.facing * (m.rx[0] + g), b = f.x + f.facing * (m.rx[1] + g);
    return { x1: Math.min(a, b), x2: Math.max(a, b), y1: f.y - f.h * m.ry[1], y2: f.y - f.h * m.ry[0] };
  }
  resolveHits() {
    const hits = [];
    // un golpe cuerpo a cuerpo sobre una granada la hace explotar
    for (const f of [this.p1, this.p2]) { const hb = this.hitboxOf(f); if (!hb) continue;
      for (const g of this.ents) if (!g.dead && g.kind === 'grenade' && g.x > hb.x1 - 22 && g.x < hb.x2 + 22 && g.y > hb.y1 - 22) this.detonate(g); }
    for (const [a, d] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const hb = this.hitboxOf(a); if (!hb) continue;
      const m = a.move; const nh = m.hits || 1;
      const interval = nh > 1 ? Math.max(3, Math.floor((m.ac || 30) / nh)) : 999;
      if (a.hitsDone >= nh) continue;
      if (nh > 1 && a.mf - a.lastHitF < interval) continue;
      if (d.inv > 0 || d.state === 'thrown') continue;
      if (ov(hb, d.hurtbox())) hits.push({ a, d, m, hb });
    }
    for (const h of hits) {
      const { a, d, m, hb } = h;
      a.hitsDone++; a.lastHitF = a.mf; a.didContact = true;
      const nh = m.hits || 1;
      const s = Math.min(2, a.strength);
      const base = (Array.isArray(m.dmg) ? m.dmg[s] : m.dmg) / nh;
      this.contact(a, d, {
        dmg: base, hs: m.hs, bs: m.bs, lvl: m.lvl, push: m.push || 6, kd: m.kd && a.hitsDone >= nh, str: m.str || 'H',
        assist: a.assist, special: !!m.special, isSuper: !!m.isSuper, hitstop: m.hitstop, x: d.x - a.facing * 30, y: (hb.y1 + hb.y2) / 2, multi: nh > 1,
        launch: m.type === 'rising' || !!m.launch, rising: m.type === 'rising', final: a.hitsDone >= nh, ex: !!a.ex, hkd: !!m.hkd, gb: !!m.gb,
      });
      if (m.closeUp && a.hitsDone >= nh && d.hp > 0) { this.hitstop = Math.max(this.hitstop, 24); this.ev('cine', { x: (a.x + d.x) / 2, y: d.y - d.h * .5, t: 34 }); }   // SHORYUREPPA: el 3.er golpe, con la cámara encima
    }
    // proyectiles y trampas
    for (const e of this.ents) {
      if (e.dead) continue;
      const d = e.owner === 1 ? this.p2 : this.p1, a = this.other(d);
      if (e.kind === 'grenade') continue;   // las granadas nunca golpean directo: solo su explosión
      const safe = d.inv > 0 || d.state === 'thrown', solid = e.kind !== 'trap' && e.kind !== 'puppet' && e.kind !== 'blast';
      if ((safe && !solid) || d.gone) continue;
      let box;
      if (e.kind === 'trap') { if (e.armT > 0 || !d.grounded) continue; box = { x1: e.x - 40, x2: e.x + 40, y1: GROUND - 40, y2: GROUND }; }
      else if (e.kind === 'puppet') { if (!e.swing) continue; const a1 = e.x, b1 = e.x + e.facing * 170, hh = e.crouch ? .7 : 1.25; box = { x1: Math.min(a1, b1), x2: Math.max(a1, b1), y1: e.y - e.h * hh, y2: e.y - e.h * (e.crouch ? 0 : .2) }; }
      else if (e.kind === 'bullet') {   // bala casi instantánea: se comprueba todo el tramo recorrido en el paso
        const px = e.x - e.vx, py = e.y - (e.vy || 0);
        box = { x1: Math.min(px, e.x) - e.w / 2, x2: Math.max(px, e.x) + e.w / 2, y1: Math.min(py, e.y) - e.h / 2, y2: Math.max(py, e.y) + e.h / 2 };
      }
      else box = { x1: e.x - e.w / 2, x2: e.x + e.w / 2, y1: e.y - e.h / 2, y2: e.y + e.h / 2 };
      if (!ov(box, d.hurtbox())) continue;
      if (e.kind === 'bullet') { e.x = d.x - Math.sign(e.vx || 1) * d.hw * .5; if (e.vy) e.y = clamp(e.y, d.y - d.h, d.y - 20); }
      if (safe) { e.dead = true; this.ev('fizzle', { x: e.x, y: e.y }); continue; }   // ningún proyectil atraviesa: contra un rival invulnerable se deshace sin dañar
      if (e.hits && solid && e.kind !== 'bullet') e.x = d.x - Math.sign(e.vx || 1) * d.hw * .9;   // los de varios golpes se quedan delante del rival
      if (e.kind === 'puppet') e.used = true;   // un golpe por cada ataque repetido
      if (e.hits) { if (e.hitCd > 0) continue; e.hits--; e.hitCd = 8; if (e.hits <= 0) e.dead = true; }
      else e.dead = true;
      this.contact(a, d, { srcX: e.kind === 'puppet' ? a.x : e.x, dmg: e.dmg, hs: e.hs, bs: e.bs, lvl: e.kind === 'puppet' ? (e.swLvl || 'mid') : e.lvl, push: 6, kd: e.kd || (e.hitsMax > 0 && e.hits <= 0), str: 'M', assist: e.assist, special: !e.isSuper, isSuper: !!e.isSuper, proj: e.kind, x: e.x, y: e.kind === 'trap' ? GROUND - 30 : e.y, fromProj: true, ex: !!e.ex, pkind: e.kind, launch: e.kind === 'trap' || (e.kind === 'shot' && e.vy < 0) });
    }
    this.ents = this.ents.filter(e => !e.dead);
  }

  /* ¿bloquea? Debe estar libre o en bloqueo, en el suelo y sosteniendo atrás (alto: de pie; bajo: agachado) */
  canBlock(d, a, lvl, srcX) {
    // muñeco de entrenamiento con BLOQUEO activo: se cubre solo (alto o bajo) sin caminar nunca hacia atrás
    if (this.training && d.side === 2 && this.cfg.p2 && this.cfg.p2.cpu && this.tset.dummy !== 'cpu' && (this.tset.block === 'all' || (this.tset.block === 'after1' && (d.guardT || 0) > 0))) {
      if (!d.grounded || !['idle', 'walk', 'crouch', 'block'].includes(d.state)) return false;
      d.crouch = lvl === 'low' ? true : lvl === 'high' ? false : d.crouch; return true;
    }
    if (!d.grounded || !d.I) return false;
    if (!['idle', 'walk', 'crouch', 'block'].includes(d.state)) return false;
    const sx = srcX != null ? srcX : a.x;   // el golpe puede venir de la marioneta (otro lado)
    const awayFromAttacker = sx >= d.x ? d.I.left : d.I.right;
    if (!awayFromAttacker || d.I.up) return false;
    if (lvl === 'low' && !d.I.down) return false;
    if (lvl === 'high' && d.I.down) return false;
    return true;
  }
  contact(a, d, h) {
    if (d.state === 'dazed') return;   // la piñata aturdida solo se revienta con la FIESTALITY (↓ ↓ ↓)
    const sx = h.srcX != null ? h.srcX : a.x, dir = d.x >= sx ? 1 : -1;
    // KAWARIMI: si golpean a Karameru durante su contraataque, explota en dulces, aparece arriba y aleja al rival
    if (d.state === 'attack' && d.move && d.move.type === 'counter' && d.mf > d.move.st && d.mf <= d.move.st + d.move.ac && !h.isSuper) {
      this.ev('kawarimi', { f: d.side, x: d.x, y: d.y - d.h * .5 });
      d.move = null; d.state = 'jump'; d.y = GROUND - 380; d.vy = 0; d.vx = 0; d.airUsed = false; d.inv = 14; d.clingUsed = false;
      if (!h.fromProj) {   // la explosión de dulces hace un poco de daño
        this.damage(d, a, COUNTER_DMG, { fixed: true, assist: 'none', str: 'M', x: a.x, y: a.y - a.h * .6, special: true, hitstop: 10 });
        if (a.hp <= 0) return;
        a.move = null; a.trail = false; const ad = a.x >= d.x ? 1 : -1;
        if (a.grounded) { a.state = 'hit'; a.stun = 24; a.vx = ad * 16; a.comboHits = 0; } else { a.state = 'air_hit'; a.vy = -6; a.vx = ad * 8; } }
      return;
    }
    const jumpX = !h.fromProj && !a.grounded && a.moveId && a.moveId[0] === 'j' && a.facing !== (d.x >= a.x ? 1 : -1);   // saltó por encima y pega por detrás
    if (jumpX || ((sx !== a.x || (!h.fromProj && !a.grounded)) && (sx - d.x) * d.facing < 0)) this.ev('crossup', { f: a.side, x: d.x, y: d.y - d.h * .7 });
    // SUGAR COUNTER (→: altos y medios) / SUGAR GUARD (↓: bajos): desvía el golpe sin daño; el atacante queda congelado y se le puede castigar
    // SUGAR PARRY (toque → justo antes del golpe, en el suelo o en el aire): para altos, medios y bajos sin daño; los agarres le ganan.
    // Solo quita la desventaja del bloqueo: quien hace el parry no queda en guardia (puede actuar enseguida) y el atacante sigue con su recuperación normal.
    if (!h.throwHit && h.lvl !== 'grab' && this.frame - d.parryF <= PARRY_WIN &&
        ((d.grounded && ['idle', 'walk', 'crouch'].includes(d.state)) || (!d.grounded && d.state === 'jump'))) {
      d.parryF = -99; d.ctrF = this.frame; if (d.grounded) d.facing = sx >= d.x ? 1 : -1;
      d.meter = Math.min(d.meterMax, d.meter + 60 * METER_K);
      this.hitstop = Math.max(this.hitstop, 12);
      this.ev('parry', { f: d.side, x: h.x, y: h.y, low: d.grounded && d.crouch, air: !d.grounded });
      return;
    }
    if (d.state === 'shield' && !h.throwHit) {   // SUGAR BLOCK: para todo, por delante o por detrás
      d.sbar -= h.dmg * (h.isSuper ? 2.2 : h.special ? 1.8 : 1.5); d.sbFlash = 8;
      const low = d.hp <= 250;
      if (d.sbar <= 0 && !low) { d.sbar = 0; this.sbBreak(d); this.hitstop = Math.max(this.hitstop, 12); return; }
      if (d.sbar <= 0) d.sbar = 1;
      if (low && d.sbar < SB_MAX * .3) { const chip = Math.round(h.dmg * .1); d.hp = Math.max(this.training ? 1 : ((h.special || h.isSuper) ? 0 : 1), d.hp - chip); }   // en rojo con poca vida: chip damage
      d.stun = Math.round(h.bs * .8); d.vx = 0;   // SUGAR BLOCK sin pushback: ni el que bloquea ni el atacante retroceden
      a.meter = Math.min(a.meterMax, a.meter + (h.isSuper ? 0 : h.dmg * .2 * METER_K));
      this.hitstop = Math.max(this.hitstop, Math.round((h.hitstop || 8) * .7));
      this.ev('sblock', { f: d.side, x: h.x, y: h.y, str: h.str, special: !!h.special, isSuper: !!h.isSuper });
      if (d.hp <= 0) this.knockout(a, d);
      return;
    }
    if (this.canBlock(d, a, h.lvl, sx)) {
      // chip damage: los normales quitan un poco sin poder rematar; especiales y súper sí pueden rematar
      // (más chip que antes: normales 9 %, especiales/súper 18 %; el clon de KAGE BUNSHIN muele la guardia con un 60 %)
      const chip = Math.round(h.dmg * (h.pkind === 'puppet' ? .6 : (h.special || h.isSuper) ? .4 : .2));   // chip damage fuerte: bloquear sin escudo desgasta mucho
      const hpB = d.hp; d.hp = Math.max(this.training ? 1 : ((h.special || h.isSuper) ? 0 : 1), d.hp - chip);
      if (d.hp > 0) { d.grey += hpB - d.hp; d.greyT = 0; }   // VIDA RECUPERABLE: el chip del bloqueo vuelve si no lo golpean
      d.blockChain = this.frame - (d.lastBlockF || -99) < 40 ? (d.blockChain || 0) + 1 : 1; d.lastBlockF = this.frame;   // golpes bloqueados seguidos
      d.state = 'block'; d.stun = h.bs; d.crouch = !!(d.I && d.I.down); d.vx = dir * h.push * BLOCK_PUSH; d.stats.blocks++; d.blockedHits++;
      if (!h.fromProj && a.grounded) a.vx = -dir * Math.max(4, h.push * .8);   // pushback: el atacante también retrocede al ser bloqueado
      if (d.blockChain >= 3) { d.blockChain = 0; d.vx = dir * Math.max(10, h.push * 2.4); a.vx = -dir * Math.max(6, h.push * 1.3); this.ev('pushback', { f: d.side, x: d.x, y: d.y - d.h * .5 }); }   // al 3er golpe bloqueado: empuje
      if (this.atWall(d)) a.vx = -dir * h.push * .8;
      if (a.cpu && a.id === 'kara' && !h.fromProj && a.grounded) { d.vx *= CARRY; a.vx = this.atWall(d) ? 0 : d.vx; }   // corner carry
      this.cornerPush(a, d, h, dir);   // ESQUINA: al 3.er golpe seguido retrocede el atacante
      a.meter = Math.min(a.meterMax, a.meter + (h.isSuper ? 0 : h.dmg * .35 * METER_K)); d.meter = Math.min(d.meterMax, d.meter + h.dmg * .3 * METER_K);
      this.hitstop = Math.max(this.hitstop, Math.round((h.hitstop || 8) * .7));
      this.ev('block', { f: d.side, x: h.x, y: h.y, str: h.str, special: !!h.special, isSuper: !!h.isSuper });
      this.recordAdv(a, d, true);
      if (d.hp <= 0) this.knockout(a, d); else this.guardStun(d, h);
      return;
    }
    // MODO INSULIN: SUPER ARMOR mientras ataca. Recibe el daño pero no se interrumpe (no aguanta agarres ni súpers)
    if (d.state === 'attack' && d.move && d.hp > 0 && d.hp <= RAGE_HP && !h.throwHit && !h.isSuper && d.move.type !== 'grab') {
      this.damage(a, d, h.dmg, Object.assign({}, h, { counter: false, punish: false }));
      d.comboHits = 0;   // el golpe absorbido no abre combo
      if (d.hp <= 0) return;
      if (!h.fromProj && a.grounded) a.vx = -dir * Math.max(3, h.push * .5);
      this.ev('armor', { f: d.side, x: h.x, y: h.y });
      return;
    }
    // golpe
    const inCombo =['hit', 'air_hit', 'thrown'].includes(d.state) && d.comboHits > 0;   // SUGAR COUNTER solo en el primer golpe
    const forced = !inCombo && this.training && this.tset.counter === 'always' && d.side === 2 && !h.throwHit;   // entrenamiento: el primer golpe al muñeco siempre es SUGAR COUNTER
    const counter = !inCombo && (forced || (d.state === 'attack' && d.move && d.mf <= d.move.st && !h.fromProj));
    const punish = !inCombo && !counter && ((d.state === 'attack' && d.move && d.mf > d.move.st + (d.move.ac || 1)) || d.state === 'land');
    d.hardKd = false;   // se vuelve a decidir con cada golpe: súper, agarre o golpe "hkd" = hard knockdown
    this.damage(a, d, h.dmg, Object.assign({}, h, { counter, punish }));
    if (counter || punish) a.ctrF = this.frame;   // la CPU lo usa para soltar su combo máximo
    if (d.hp <= 0) return;
    if (this.training && this.tset.block === 'after1') d.guardT = 60;
    const air = !d.grounded;
    if (h.kd || air || h.launch || (h.isSuper && h.multi && a.hitsDone >= (a.move && a.move.hits || 1))) {
      d.state = 'air_hit'; d.vy = h.rising && !h.final ? Math.min(-6, a.vy - 1) : h.launch ? -13 : -9; d.y = Math.min(d.y, GROUND - 2); d.vx = dir * (h.launch ? 3 : 5); d.juggle++;
      d.gbPend = !!h.gb && !d.gbUsed;   // REBOTE DE SUELO: al caer rebota una vez por combo
      if (d.juggle > JUGGLE_MAX && !h.isSuper) { d.vy = Math.max(d.vy, 3); d.vx = dir * 2; }   // LÍMITE DE JUGGLE: ya no sube más, cae
      if (a.phantom > 0) { d.vy = Math.min(d.vy, -12); d.vx = dir * 3; }   // PHANTOM ARRAY: más altura para hacer juggle
    } else {
      d.state = 'hit'; d.stun = h.hs + (counter || punish ? 30 : 0);
      if (d.comboHits > STUN_DECAY_FROM) d.stun = Math.max(8, Math.round(d.stun * Math.max(.6, 1 - .04 * (d.comboHits - STUN_DECAY_FROM))));   // el aturdimiento se acorta con cada golpe del combo d.vx = dir * h.push * (counter || punish ? .6 : HIT_PUSH); d.crouch = false;   // SUGAR COUNTER: aturdido el tiempo justo para entrar con dash
      // PUSHBACK EN HIT: desde el 3.er golpe del combo el rival sale más empujado (y el atacante retrocede un poco)
      if (d.comboHits >= 3 && !h.fromProj) {
        const k = Math.min(1.8, 1 + .2 * (d.comboHits - 2));
        d.vx = dir * h.push * k; if (a.grounded) a.vx = -dir * h.push * .4 * k;
        if (d.comboHits === 3) this.ev('pushback', { f: d.side, x: d.x, y: d.y - d.h * .5 });
      }
      if (this.atWall(d)) a.vx = -dir * h.push * .8;
      if (a.cpu && a.id === 'kara' && !h.fromProj && a.grounded) { d.vx *= CARRY; a.vx = this.atWall(d) ? 0 : d.vx; }   // corner carry
      // golpe fuerte en el aire: al caer, el rival sigue aturdido lo justo para enlazar un golpe fuerte en el piso (plus on hit)
      if (!h.fromProj && !a.grounded && a.move && a.move.air && h.str === 'H') { a.airLink = true; d.vx = dir * Math.min(3, h.push); }
    }
    this.cornerPush(a, d, h, dir);   // ESQUINA: al 3.er golpe seguido retrocede el atacante
    d.move = null; d.trail = false;
    this.recordAdv(a, d, false);
  }
  sbBreak(f) {   // el escudo se rompe (salvo con 25 % de vida o menos): queda aturdido
    if (f.hp <= 250) return false;
    f.sbar = 0; f.sbWait = 90; f.sbBroken = true; f.state = 'dizzy'; f.st = f.stMax = 120; f.move = null; f.stun = 0;
    this.ev('sbBreak', { f: f.side, x: f.x, y: f.y - f.h * .5 }); this.ev('dizzy', { f: f.side, x: f.x, y: f.y - f.h });
    return true;
  }
  guardStun(d, h) {   // bloquear también marea; si la barra se llena solo cubriendo: mareo de 4 s
    if (this.training) return;
    d.stunV = Math.min(STUN_MAX, (d.stunV || 0) + h.dmg * (h.isSuper ? .4 : 1)); d.stunT = 120;
    if (d.stunV < STUN_MAX) return;
    d.state = 'dizzy'; d.st = d.stMax = 240; d.move = null; d.stun = 0; d.dizzyPending = false; this.ev('dizzy', { f: d.side, x: d.x, y: d.y - d.h });
  }
  tryDizzy(f) {   // al llenarse la barra de aturdimiento queda mareado ~2 s
    f.noStun = false; if (!f.dizzyPending || f.hp <= 0) return;
    f.dizzyPending = false; f.state = 'dizzy'; f.st = f.stMax = 120; f.move = null; this.ev('dizzy', { f: f.side, x: f.x, y: f.y - f.h });
  }
  // MODO INSULIN: al activarse suelta una onda que aleja al rival unos 2 cuerpos (deslizándose) y corta lo que estaba haciendo
  insulinBlow(f, o) {
    if (!o || o.gone || o.hp <= 0) return;
    const dir = o.x >= f.x ? 1 : -1, dist = o.h * .85;
    o.blowT = 18; o.blowV = dir * dist * .15 / (1 - Math.pow(.85, 18));
    if (!['ko', 'down', 'thrown', 'throwing', 'wallsplat', 'air_hit'].includes(o.state) && !o.cineOn) {
      o.move = null; o.airMove = false; o.trail = false; o.vx = 0;
      if (o.grounded) { o.state = 'hit'; o.stun = Math.max(o.stun || 0, 20); o.crouch = false; }
      else { o.state = 'air_hit'; o.vy = Math.min(o.vy, -4); o.vx = dir * 4; }   // en el aire: sale despedido (antes quedaba en 'attack' sin golpe y se congelaba)
    }
    this.ev('insulinBlow', { f: f.side, x: f.x, y: f.y - f.h * .5, dir });
  }
  damage(a, d, base, h) {
    if (d.state === 'dizzy') { d.stunV = 0; d.noStun = true; }
    const wasStun = ['hit', 'air_hit', 'thrown', 'wallsplat'].includes(d.state) && d.comboHits > 0;
    d.comboHits = wasStun ? d.comboHits + 1 : 1; if (!wasStun) { d.comboDmg = 0; d.juggle = 0; d.gbUsed = false; d.gbPend = false; }
    let scale = Math.max(h.isSuper ? SUPER_MIN_SCALE : .2, 1 - .12 * (d.comboHits - 1));
    d.comboScale = scale;   // solo para el panel de entrenamiento
    if (h.isSuper && h.multi) { if (a.hitsDone === 1) a.superScale = scale; scale = a.superScale; }
    const assistF = ASSIST[h.assist || 'none'] || 1;                    // una sola categoría de asistencia por impacto
    const rageK = (a.hp > 0 && a.hp <= RAGE_HP ? RAGE_DMG : 1) * (a.id === 'kara' ? KARA_ATK : 1);   // MODO INSULIN del atacante
    let dmg = h.fixed ? Math.max(1, Math.round(base)) : Math.max(1, Math.round(base * DMG_K * scale * assistF * d.ch.def * (d.id === 'kara' ? KARA_DEF : 1) * (h.counter ? 1.2 : 1) * (h.ex ? 1.35 : 1) * (h.isSuper ? SUPER_K : 1) * rageK));   // fixed: daño exacto (KAWARIMI y RAGING DRAGON)
    const cap = (a.id === 'kara' ? CAP_KARA : COMBO_CAP) * (h.capK || 1) * (h.isSuper ? SUPER_CAP_K : 1);   // TOPE por combo: ni uno ni dos combos matan desde la vida llena
    if (!h.fixed) dmg = Math.max(1, Math.min(dmg, cap - d.comboDmg));
    if (h.isSuper || h.throwHit || h.hkd) d.hardKd = true;   // HARD KNOCKDOWN: no puede elegir cómo levantarse y tarda más
    const hp0 = d.hp; d.hp = Math.max(h.noKill ? 1 : 0, d.hp - dmg); d.comboDmg += dmg; d.grey = 0; d.greyT = 0;   // un golpe limpio quema la vida recuperable
    if (hp0 > RAGE_HP && d.hp <= RAGE_HP && d.hp > 0) { d.meter = d.meterMax; this.ev('rage', { f: d.side, x: d.x, y: d.y - d.h * .6 }); this.insulinBlow(d, a); }   // al entrar en INSULIN (35 % de vida) ya tiene las 3 barras
    if (!d.noStun && !this.training) { d.stunV = Math.min(STUN_MAX, (d.stunV || 0) + dmg * (h.isSuper ? .4 : 1)); d.stunT = 120; if (d.stunV >= STUN_MAX) d.dizzyPending = true; }
    if (this.training && d.hp <= 0 && (this.tset.refill || this.trainKoT > 0)) d.hp = 1;   // con RECUPERAR VIDA (o durante un K.O. de práctica) no se muere
    a.stats.dmg += dmg; a.stats.maxCombo = Math.max(a.stats.maxCombo, d.comboHits);
    if (h.counter) a.stats.counters++; if (h.punish) a.stats.punishes++;
    if (!h.isSuper) a.meter = Math.min(a.meterMax, a.meter + dmg * METER_K * 1.0);   // la barra de súper se llena más rápido
    d.meter = Math.min(d.meterMax, d.meter + dmg * METER_K * .5);
    if (this.tset.meter === 'inf') { a.meter = a.meterMax; }
    this.hitstop = Math.max(this.hitstop, h.hitstop || (dmg > 80 ? 10 : 7));
    if (this.drops) for (let i = 0, n = 1; i < n; i++) this.drops.push({ x: clamp(h.x + (rnd() - .5) * 220, WL, WR), t: 150 });   // dulces en el piso (recargan al pistolero)
    if (this.drops && this.drops.length > 40) this.drops.splice(0, this.drops.length - 40);
    this.ev('hit', { a: a.side, f: d.side, x: h.x, y: h.y, proj: !!h.fromProj, pkind: h.pkind, dmg, str: h.str, kick: !h.fromProj && !!(a.move && (a.move.kick || /K$/.test(a.moveId))), bite: !!(h.bite || (a.move && a.move.bite)), counter: h.counter, punish: h.punish, special: h.special, isSuper: h.isSuper, candy: a.ch.candy, dir: d.x >= a.x ? 1 : -1, combo: d.comboHits, throwHit: h.throwHit, assist: h.assist });
    if (d.hp <= 0) this.knockout(a, d);
  }
  gx(f, o) { return Math.max(0, Math.abs(o.x - f.x) - (f.gap || 0) - (o.gap || 0)); }   // distancia entre bordes de las figuras
  atWall(f) { return f.x <= WL + 2 || f.x >= WR - 2; }
  /* ESQUINA: cuenta los golpes directos seguidos (acertados o bloqueados) que recibe el rival arrinconado. Al tercero, como él no puede
     retroceder, retrocede el atacante (se desliza igual que con la onda del MODO INSULIN) y la pausa de impacto es más larga.
     No cuentan proyectiles, agarres ni súpers. Un golpe múltiple no se corta a la mitad: el empuje espera a su último golpe. */
  cornerPush(a, d, h, dir) {
    if (h.fromProj || h.throwHit || h.isSuper || a.cineOn || d.gone) return;
    if (!(dir > 0 ? d.x >= WR - CORNER_NEAR : d.x <= WL + CORNER_NEAR)) return;
    d.cornerHits = this.frame - d.cornerF <= CORNER_WIN ? d.cornerHits + 1 : 1; d.cornerF = this.frame;
    if (d.cornerHits < CORNER_HITS || (h.multi && !h.final) || !a.grounded) return;
    d.cornerHits = 0;
    if (a.blowT > 0) return;   // este mismo golpe activó el MODO INSULIN del rival y su onda ya lo aleja más: no se le recorta
    a.vx = 0; a.blowT = 18; a.blowV = -dir * CORNER_PUSH * .15 / (1 - Math.pow(.85, 18));
    this.hitstop = Math.max(this.hitstop, CORNER_STOP);
    this.ev('pushback', { f: d.side, a: a.side, x: d.x - dir * (d.hw * .95 + (d.gap || 0)), y: d.y - d.h * .5, dir, corner: true, blocked: d.state === 'block' });
  }
  recordAdv(a, d, blocked) {
    // ventaja aproximada para entrenamiento: aturdimiento del rival − recuperación restante del atacante
    if (!this.training || !a.move) return;
    const m = a.move, rem = Math.max(0, (m.st + (m.ac || 1) + m.rc) - a.mf);
    if (m.type === 'proj' || m.type === 'barrage' || m.air || m.type === 'rising' || m.type === 'jumpslam') { this.lastAdv = null; }
    else this.lastAdv = { move: m.name, st: m.st, ac: m.ac || 1, rc: m.rc, adv: (blocked ? d.stun : d.stun) - rem, blocked };
    this.lastMoveData = { name: m.name, st: m.st, ac: m.ac || 1, rc: m.rc, dmg: Array.isArray(m.dmg) ? m.dmg[1] : m.dmg };
  }

  /* CROSS-UP para todos: el salto hacia delante desde cerca pasa por encima del rival y cae justo detrás.
     Solo ajusta la velocidad horizontal del despegue; lejos del rival, o si está arrinconado sin espacio detrás, el salto es el normal. */
  crossJump(f, o) {
    if (!o || o.gone || ['thrown', 'throwing', 'ko'].includes(o.state)) return;
    const d = (o.x - f.x) * f.facing; if (d <= 0) return;   // el rival tiene que estar delante
    const T = 2 * Math.abs(f.vy) / GRAV, min = (f.hw + o.hw) * .95 + (f.gap || 0) + (o.gap || 0);
    if (d > min + CROSS_EXTRA) return;   // demasiado lejos: salto normal
    const tx = clamp(o.x + f.facing * min * CROSS_LAND, WL + 20, WR - 20);
    if ((tx - o.x) * f.facing < min * .5) return;   // rival en la esquina: no hay sitio detrás
    const vx = (tx - f.x) / T; if (Math.abs(vx) > f.ch.jumpX * CROSS_VMAX) return;   // no le alcanza el salto: salto normal
    f.vx = vx; f.xJump = true;   // salto que cruza: sin empuje mientras sube
  }

  /* ---------- Separación de cuerpos (pushbox) y límites de pantalla ---------- */
  separate() {
    const a = this.p1, b = this.p2;
    if (a.gone || b.gone || a.fsDash || b.fsDash) return;   // FIESTALITY de Minty: cruza a través de la piñata
    const skip = s => ['air_hit', 'down', 'ko', 'thrown', 'throwing', 'wallsplat'].includes(s);
    if (a.grounded) a.xJump = false; if (b.grounded) b.xJump = false;
    // salto que cruza (crossJump): mientras sube no hay empuje, así pasa por encima del rival; al bajar el empuje es suave
    const rising = f => f.xJump && f.vy < 0 && (f.state === 'jump' || (f.state === 'attack' && f.move && f.move.air));
    if (!skip(a.state) && !skip(b.state) && !rising(a) && !rising(b)) {
      const dx = b.x - a.x, min = (a.hw + b.hw) * .95 + (a.gap || 0) + (b.gap || 0), soft = a.xJump || b.xJump;
      const air = a.y < GROUND - 1 || b.y < GROUND - 1, dyMax = Math.min(a.h, b.h) * (air ? .42 : .7);   // no se atraviesan; solo un salto alto puede cruzar (cross-up)   // en el aire se pueden cruzar (cross-up)
      if (Math.abs(dx) < min && Math.abs(a.y - b.y) < dyMax) {
        const push = Math.min((min - Math.abs(dx)) / 2, air && soft ? AIR_PUSH : 1e9) * (dx >= 0 ? 1 : -1);
        a.x -= push; b.x += push;
        if (a.x < WL) { b.x += WL - a.x; a.x = WL; } if (b.x > WR) { a.x -= b.x - WR; b.x = WR; }
        if (b.x < WL) { a.x += WL - b.x; b.x = WL; } if (a.x > WR) { b.x -= a.x - WR; a.x = WR; }
      }
    }
    // la cámara no se abre más que la pantalla
    const gap = Math.abs(a.x - b.x);
    if (gap > MAXGAP && !a.splat && !b.splat) {   // (durante el vuelo del WALL SPLAT no se limita; después el atacante corre tras él)
      const left = a.x < b.x ? a : b, right = left === a ? b : a, over = (left.state === 'wallsplat' || right.state === 'wallsplat') ? Math.min(gap - MAXGAP, 30) : gap - MAXGAP;
      if (right.state === 'wallsplat') left.x += over; else if (left.state === 'wallsplat') right.x -= over;
      else if (Math.abs(left.vx) > Math.abs(right.vx)) left.x += over; else right.x -= over;
    }
    // KAGE BUNSHIN: el clon es una pared invisible detrás del rival (también en el aire)
    for (const e of this.ents) {
      if (e.dead || e.kind !== 'puppet' || !e.back || e.lotus) continue;
      const o = e.owner === 1 ? this.p2 : this.p1;
      if (o.gone || o.state === 'thrown') continue;
      const lim = e.x - e.back * KAGE_WALL;
      if ((o.x - lim) * e.back > 0) { o.x = lim; if (o.vx * e.back > 0) o.vx = 0; }
    }
  }

  /* ---------- Rondas (GDD §4: mejor de tres, 99 s, empates) ---------- */
  rounds() {
    if (this.training) return;
    switch (this.phase) {
      case 'intro':
        if (this.phaseT === 1) this.ev('round', { n: this.round, final: this.isFinal() });
        if (this.phaseT === 100) this.ev('brawl');
        if (this.phaseT >= 128) { this.phase = 'fight'; this.phaseT = 0; }
        break;
      case 'fight':
        if (this.phaseT % 60 === 0 && this.timer > 0) {
          this.timer--;
          if (this.timer === 0) { this.phase = 'ko'; this.phaseT = 0; this.timeUp = true; this.ev('timeup'); }
        }
        break;
      case 'dale': {
        const w = this.winner, l = this.loser;
        if (w && this.phaseT > 20 && this.fsStep < fiestaOf(w).cmd.length && this.fsHit(w, fiestaOf(w).cmd[this.fsStep])) {   // cada ficha del comando, en orden
          this.fsStep++; this.ev('fsStep', { f: w.side, i: this.fsStep - 1, n: fiestaOf(w).cmd.length });
        }
        if (w && this.fsStep >= fiestaOf(w).cmd.length) {
          this.phase = 'pinality'; this.phaseT = 0; w.state = 'win'; w.vx = 0; w.t = 0; this.fsKind = fiestaOf(w).kind;
          this.ev('pinality', { f: w.side, x: l.x, y: l.y - l.h * .6, kind: this.fsKind });
        } else if (this.phaseT > 420) {   // no se hizo a tiempo: la piñata cae sin explotar
          l.state = 'ko'; l.vy = -10; l.y -= 2; l.vx = (l.x >= w.x ? 1 : -1) * 5;
          this.phase = 'ko'; this.phaseT = 0;
          this.ev('ko', { f: l.side, x: l.x, y: l.y - l.h * .6, dir: l.x >= w.x ? 1 : -1, double: false });
        }
        break;
      }
      case 'pinality': {
        const w = this.winner, l = this.loser, T = this.phaseT;
        if (w && w.ch.gun) {   // FIESTALITY del pistolero: granada; de cerca la cabeza sale volando y le revienta de un tiro en cámara lenta
          const dir = l.x >= w.x ? 1 : -1;
          if (T === 1) { w.facing = dir; w.aim = false; }
          if (T === 8) this.ev('fGrenade', { f: w.side, x: w.x + dir * (w.hw + 20), y: w.y - w.h * .6, tx: l.x, ty: GROUND - 16 });
          if (T === 40) {   // la granada revienta el cuerpo; solo queda la cabeza volando
            this.ev('blast', { f: w.side, x: l.x, y: GROUND - 60 });
            this.fhead = { x: l.x, y: l.y - l.h * .86, vy: -12.5, vx: -dir * 1.5, rot: 0, id: l.id, side: l.side };
            this.ev('bodyBlast', { f: l.side, a: w.side, x: l.x, y: l.y - l.h * .45 });
            l.state = 'gone'; l.gone = true; this.exploded = true;
          }
          if (this.fhead) { const h = this.fhead; h.y += h.vy; h.vy += .6; h.x += h.vx; h.rot += .18 * dir; }
          if (T === 48) { w.state = 'jump'; w.vy = -12; w.vx = -dir * 7; w.y -= 2; w.airUsed = true; w.facing = dir; }   // salta hacia atrás
          if (T > 48) w.facing = dir;
          w.aim = T >= 56 && T < 92;
          this.slowmo = T >= 62 && T < 80;
          if (T === 66 && this.fhead) this.ev('shotFire', { f: w.side, x: w.x + dir * (w.hw + 26), y: w.y - w.h * .55, tx: this.fhead.x + this.fhead.vx * 8, ty: this.fhead.y + this.fhead.vy * 8 + 19, dur: 8 });
          if (T === 74 && this.fhead) { this.exploded = true; this.ev('headshot', { f: l.side, a: w.side, x: this.fhead.x, y: this.fhead.y, flying: true }); this.fhead = null; }
          if (T === 150) { w.aim = false; w.state = 'win'; this.phase = 'ko'; this.phaseT = 0; }
          break;
        }
        if (w && w.ch.seals) {   // FIESTALITY de Karameru: sellos de mano 1 · 2 · 3 y el rival estalla dos veces
          const dir = l.x >= w.x ? 1 : -1;
          // sin desplazarse: un clon de sombra aparece detrás del rival y lo sujeta durante toda la animación
          if (T === 1) {
            w.facing = dir; w.state = 'win'; w.vx = 0; this.sealT0 = 10;
            for (const e of this.ents) if (e.owner === w.side && e.kind === 'puppet') e.dead = true;
            const back = l.x >= w.x ? 1 : -1;
            this.ents.push({ id: ++this.entId, owner: w.side, kind: 'puppet', x: l.x + back * 110, y: GROUND, vx: 0, vy: 0, w: 150, h: w.h * .7, life: 400, t: 0, dead: false, swing: 0,
              dmg: 0, hits: 0, hitCd: 0, hs: 0, bs: 0, lvl: 'mid', assist: 'none', name: 'KAGE', isSuper: true, facing: -back, char: w.id, back, hold: 999, fs: true });
            this.ev('proj', { f: w.side, kind: 'clone' }); this.ev('kageHold', { f: l.side, x: l.x, y: l.y - l.h * .55 });
          }
          if (T < this.sealT0) break;
          const U = T - this.sealT0;
          if (U === 43) this.ev('katsuSnd', { f: w.side });   // última pose de manos + "¡Katsu!" + ¡DOKAN!!; el estallido del audio cae en U 103
          if (U === 8 || U === 25 || U === 43) this.ev('seal', { f: w.side, n: U === 8 ? 1 : U === 25 ? 2 : 3 });
          if (U === 97) this.ev('blast', { f: w.side, x: l.x, y: l.y - l.h * .35 });
          if (U === 103) { this.explode(l, w); w.logSub = true; this.ev('selfBlast', { f: w.side, x: w.x, y: w.y - w.h * .5 }); }   // él también estalla... pero era un tronco
          break;
        }
        // FIESTALITY de los demás, según su arquetipo (eventos 'fsAct' = solo efectos de dibujo y sonido)
        const dir = l.x >= w.x ? 1 : -1, ly = l.y - l.h * .55, act = (k, o) => this.ev('fsAct', Object.assign({ k, f: w.side, l: l.side, x: l.x, y: ly, dir }, o || {}));
        if (T === 1) { w.facing = dir; w.state = 'win'; w.vx = 0; }
        switch (this.fsKind) {
          case 'beam':   // ESTÁNDAR (Llamato): carga una bola de caramelo y la dispara
            if (T === 6) act('charge', { x: w.x + dir * 70, y: w.y - w.h * .6 });
            if (T === 34) act('beam', { x0: w.x + dir * 80, y0: w.y - w.h * .6 });
            if (T === 46) this.explode(l, w);
            break;
          case 'tatsu': {   // ESTÁNDAR (Llamato): SHORYUKEN que lo eleva; mientras cae se mete debajo y le hace un TATSUMAKI de 4 s que lo desbarata y riega sus dulces
            const SH = 26, UP = 62, TS = 180;   // subida · caída (él aterriza, el rival cae sobre su cabeza) · tatsumaki de 3 s (180 cuadros)
            if (T === 1) { this.fsBase = { x: w.x, lx: w.x + dir * 50, hx: clamp(w.x + dir * 50, WL + 135, WR - 135) }; w.fsSpin = 0; l.state = 'air_hit'; l.comboHits = 1; l.vx = l.vy = 0; act('sho', { x: w.x, y: GROUND - 60 }); }
            const b = this.fsBase || { x: w.x, lx: l.x }, HX = b.hx != null ? b.hx : b.x + dir * 50; l.vy = 0; l.vx = 0;   // HX: donde aterriza Llamato (sin gravedad propia: la coreografía lo mueve)
            if (T <= SH) { const u = T / SH, e = 1 - (1 - u) * (1 - u); w.fsLeap = -1; w.y = GROUND - 340 * e; w.x = b.x + (HX - b.x) * e; l.x = clamp(w.x + dir * 40, WL, WR); l.y = GROUND - 760 * e; }   // el rival sale volando mucho más alto
            else if (T <= UP) { const u = (T - SH) / (UP - SH); w.fsLeap = 1; w.y = GROUND - 340 * (1 - u * u); w.x = HX; l.x = clamp(HX + dir * 40 * (1 - u), WL, WR); l.y = GROUND - 760 + 440 * u * u; }   // Llamato aterriza y el rival cae justo encima de su cabeza
            else if (T <= UP + TS) {
              const S = T - UP; w.fsLeap = 0; w.fsSpin = S; w.y = GROUND; w.x = HX;
              l.y = GROUND - 320 - 16 * Math.sin(S * .13); l.x = HX + Math.sin(S * .2) * 125; l.vx = 0;   // el tatsumaki lo barre de lado a lado sobre su cabeza
              if (S === 1) act('tatsuS', { x: l.x, y: l.y - l.h * .5 });
              if (S % 4 === 0) act('tatsuC', { x: l.x, y: l.y - l.h * .5, n: S / 4 });
              const x = Math.min(1, S / 178), hits = 1 + Math.floor(30 * x * Math.sqrt(x));   // los golpes se cuentan de lento a rápido
              if (hits > l.comboHits) { l.comboHits = hits; act('tatsuH', { x: l.x, y: l.y - l.h * .5, n: hits }); }
            }
            else { w.fsSpin = 0; w.fsLeap = 0; w.y = GROUND; l.comboHits = 32; act('tatsuE', { x: l.x, y: l.y - l.h * .5 }); this.explode(l, w); }
            break;
          }
          case 'flurry':   // RUSHDOWN (Yogetta): ráfaga de golpes
            if (T >= 6 && T <= 46 && (T - 6) % 5 === 0) act('punch', { n: (T - 6) / 5 });
            if (T === 54) this.explode(l, w);
            break;
          case 'claws': {   // RUSHDOWN (Minty): garrazos de lado a lado: cruza a través de la piñata una y otra vez, un zarpazo en cada pasada
            const C0 = 8, PASS = 7, N = 7, D = 170;
            if (T <= C0 - 2) this.fsCD = dir; const cdir = this.fsCD || dir;   // la dirección cambia al cruzar: se guarda la del principio
            if (T === C0 - 2) act('blink', { x: w.x, y: w.y - w.h * .5 });
            if (T >= C0 && T < C0 + PASS * N) {
              const n = Math.floor((T - C0) / PASS), u = ((T - C0) % PASS + 1) / PASS, side = (n % 2 ? 1 : -1) * cdir;   // pasada n: de un lado al otro
              const xa = clamp(l.x + side * D, WL + 30, WR - 30), xb = clamp(l.x - side * D, WL + 30, WR - 30), e = 1 - Math.pow(1 - u, 2);
              w.x = xa + (xb - xa) * e; w.facing = xb > xa ? 1 : -1; w.fsDash = 1;
              if ((T - C0) % PASS === 3) act('slash', { n, side: w.facing, x: l.x, y: l.y - l.h * (.35 + .1 * (n % 3)) });
            }
            if (T === C0 + PASS * N) { w.fsDash = 0; w.facing = l.x >= w.x ? 1 : -1; act('slash', { n: N, side: w.facing, x: l.x, y: l.y - l.h * .5, big: true }); }   // zarpazo final en X
            if (T === C0 + PASS * N + 8) this.explode(l, w);
            break;
          }
          case 'quake':   // BRAWLER (Gator-8): tres pisotones sísmicos
            if (T === 8 || T === 24 || T === 40) { act('stomp', { n: (T - 8) / 16, x: w.x, y: GROUND }); }
            if (T === 50) this.explode(l, w);
            break;
          case 'slam': {   // GRAPPLER (Chancho): salto gigante y aplastón encima de la piñata
            const J0 = 8, J1 = 44;
            if (T === J0) { this.fsJump = { x0: w.x, x1: l.x - dir * 40 }; act('leap', { x: w.x, y: GROUND }); }
            // (sigue en estado 'win' para que la física no lo mueva; fsLeap le da la pose de salto al dibujarlo)
            if (T > J0 && T <= J1 && this.fsJump) { const u = (T - J0) / (J1 - J0); w.fsLeap = u < .5 ? -1 : 1; w.x = this.fsJump.x0 + (this.fsJump.x1 - this.fsJump.x0) * u; w.y = GROUND - Math.sin(u * Math.PI) * 420; }
            if (T === J1) { w.y = GROUND; w.fsLeap = 0; act('slam', { x: l.x, y: GROUND }); }
            if (T === J1 + 4) this.explode(l, w);
            break;
          }
          default: if (T === 72) this.explode(l, w);
        }
        break;
      }
      case 'ko':
        if (this.phaseT === 140) {
          let w = this.winner;
          if (this.timeUp) { const r1 = this.p1.hp, r2 = this.p2.hp; w = r1 > r2 ? this.p1 : r2 > r1 ? this.p2 : null; this.winner = w; }
          if (w && w.state !== 'attack' && !w.gone) { w.state = 'win'; w.vx = 0; }
        }
        if (this.phaseT >= (this.exploded ? 190 : 220)) this.endRound();
        break;
      case 'trans':
        if (this.phaseT >= 30) this.newRound();
        break;
    }
  }
  // FIESTALITY: ¿la entrada de este paso completa la ficha? Dirección: recién entrada (no mantenida). Botón: recién pulsado.
  fsHit(f, tok) {
    const b = f.buf[f.buf.length - 1], pb = f.buf[f.buf.length - 2] || { d: 5, p: 0 }; if (!b) return false;
    const DIRS = { 2: [1, 2, 3], 8: [7, 8, 9], 6: [3, 6, 9], 4: [1, 4, 7] };
    if (DIRS[tok]) return DIRS[tok].includes(b.d) && !DIRS[tok].includes(pb.d);
    const bi = { LP: 0, MP: 1, HP: 2, LK: 3, MK: 4, HK: 5 }[tok];
    return bi != null && !!(b.p & (1 << bi));
  }
  get need() { return this.cfg.firstTo || 2; }   // rondas para ganar
  isFinal() { const n = this.need - 1; return this.round >= n * 2 + 1 || (this.p1.wins === n && this.p2.wins === n); }
  knockout(a, d) {
    if (this.cfg.immortal1 && d === this.p1 && !this.training) { d.hp = 1; return; }   // prueba de la HISTORIA: Karameru no puede perder
    if (this.training) return this.trainKO(a, d);   // entrenamiento: K.O. de práctica, sin rondas
    if (this.phase !== 'fight') { if (this.phase === 'ko' && a.hp <= 0 && d.hp <= 0) this.doubleKO = true; return; }
    // doble KO en el mismo paso
    if (a.hp <= 0) { this.doubleKO = true; }
    this.winner = this.doubleKO ? null : a; this.loser = this.doubleKO ? null : d;
    const decisive = !this.doubleKO && a.wins + 1 >= this.need && !this.cfg.noFiesta;   // noFiesta (HISTORIA): sin DALE DALE DALE ni FIESTALITY, el último golpe es un K.O. normal
    if (decisive) {
      d.state = 'dazed'; d.vx = d.vy = 0; d.y = GROUND; d.facing = a.x >= d.x ? 1 : -1; d.hp = 0; d.heldT = 0; this.fsStep = 0;
      this.phase = 'dale'; this.phaseT = 0; this.hitstop = 18;
      this.ev('dale', { f: d.side, x: d.x, y: d.y - d.h * .6 });
    } else {
      for (const f of this.doubleKO ? [a, d] : [d]) { f.state = 'ko'; f.vy = -13; f.y -= 2; f.vx = (f.x >= this.other(f).x ? 1 : -1) * 7; }
      this.phase = 'ko'; this.phaseT = 0; this.hitstop = 14;
      this.ev('ko', { f: d.side, x: d.x, y: d.y - d.h * .6, dir: d.x >= a.x ? 1 : -1, double: !!this.doubleKO });
    }
  }
  explode(d, a) {
    d.state = 'gone'; d.gone = true; this.exploded = true; this.phase = 'ko'; this.phaseT = 0; this.hitstop = 10;
    this.ev('explode', { f: d.side, a: a.side, x: d.x, y: d.y - d.h * .55 });
  }
  endRound() {
    const w = this.doubleKO ? null : this.winner; this.winner = w;
    if (w) {
      w.wins++;
      if (w.hp >= 1000) this.ev('perfect', { f: w.side });
    } else { this.drawRounds++; this.ev('draw'); }
    if (w && w.wins >= this.need) { this.phase = 'end'; this.phaseT = 0; this.matchWinner = w; w.state = 'win'; this.ev('matchEnd', { f: w.side }); return; }
    if (this.round >= this.need * 2 + 1 && !w) { this.phase = 'end'; this.phaseT = 0; this.matchWinner = null; this.ev('matchEnd', { f: 0 }); return; }
    this.round++; this.phase = 'trans'; this.phaseT = 0;
  }
  newRound() {
    this.p1.logSub = this.p2.logSub = false;
    this.slowmo = false; this.fhead = null;
    this.p1.reset(midX() - 320); this.p2.reset(midX() + 320);
    this.ents = []; this.timer = 99; this.phase = 'intro'; this.phaseT = 0;
    this.winner = this.loser = null; this.exploded = false; this.timeUp = false; this.doubleKO = false;
  }

  /* ---------- Entrenamiento: rellenar vida/energía al terminar el combo ---------- */
  /* Entrenamiento sin RECUPERAR VIDA: al llegar a 0 sale el K.O., cae, y luego se reinicia la posición con la vida elegida */
  trainKO(a, d) {
    if (this.tset.refill || this.trainKoT > 0) { if (d.hp <= 0) d.hp = 1; return; }
    d.hp = 0; this.trainKoT = 110; this.hitstop = 14;
    if (d.state !== 'thrown') { d.state = 'ko'; d.vy = -13; d.y -= 2; d.vx = (d.x >= a.x ? 1 : -1) * 7; }
    this.ev('ko', { f: d.side, x: d.x, y: d.y - d.h * .6, dir: d.x >= a.x ? 1 : -1, double: false, training: true });
  }
  trainingUpkeep() {
    if (!this.training) return;
    if (this.trainKoT > 0 && --this.trainKoT === 0) { this.resetPositions(this.tset.reset || 'center'); this.ev('trainReset'); }
    for (const f of [this.p1, this.p2]) {
      const free = ['idle', 'walk', 'crouch'].includes(f.state);
      if (free) { f.idleT = (f.idleT || 0) + 1; } else f.idleT = 0;
      if (this.tset.refill && f.idleT === 40) { f.hp = this.trainHp(f); f.comboHits = 0; if (this.tset.meter !== 'inf') f.meter = this.trainMeter(f); }
      if (this.tset.meter === 'inf') f.meter = f.meterMax;
    }
  }
  // vida (%) y barra de súper elegidas en el menú de entrenamiento
  trainHp(f) { const p = this.tset['hp' + f.side]; return p > 0 ? Math.round(p * 10) : 1000; }
  trainMeter(f) { const m = this.tset['m' + f.side]; return m == null ? f.meter : clamp(m, 0, f.meterMax); }
  resetPositions(where) {
    const xs = where === 'left' ? [WL + 90, WL + 330] : where === 'right' ? [WR - 330, WR - 90] : [midX() - 320, midX() + 320];
    this.p1.reset(xs[0]); this.p2.reset(xs[1]); this.ents = [];
    if (this.tset.meter !== 'normal') { this.p1.meter = this.p1.meterMax; this.p2.meter = this.p2.meterMax; }
    else if (this.training) for (const f of [this.p1, this.p2]) f.meter = this.trainMeter(f);
    if (this.training) for (const f of [this.p1, this.p2]) f.hp = this.trainHp(f);
  }

  /* ---------- Huella del estado (para repeticiones y futuro rollback) ---------- */
  hash() {
    const r = v => Math.round(v * 100);
    const fs = [this.p1, this.p2].map(f => [r(f.x), r(f.y), r(f.vx), r(f.vy), f.hp, r(f.meter), f.state, f.mf, f.stun, f.facing, f.wins, f.grey].join(','));
    const es = this.ents.map(e => [e.kind, r(e.x), r(e.y), e.life].join(',')).join(';');
    return fnv([this.frame, this.round, this.timer, this.phase, fs.join('|'), es, RNG_STATE].join('#'));
  }
}

/* =====================================================================
   CPU (GDD: respeta las mismas reglas: produce entradas como un jugador AUTO)
   ===================================================================== */
/* Niveles de la CPU (1 a 8). react: probabilidad de reaccionar (bloquear, antiaéreo, castigo) · think: pasos entre decisiones.
   Desde el 4 aparecen hábitos de jugador avanzado; el 8 (PRO) los usa casi siempre. */
const CPU_REACT = [0, .28, .55, .78, .84, .89, .93, .96, .99];
const CPU_THINK = [0, 18, 11, 7, 5, 4, 3, 2, 2];
/* Secuencias de entrada (una por paso) para comandos: las direcciones son relativas al rival (fw = hacia él, bk = hacia atrás) */
function cpuSeq(ai, steps, cancel) { ai.seq = steps.slice(); ai.seqNew = true; ai.seqCancel = !!cancel; }
const SEQ = {
  qcfP: b => [{ down: 1 }, { down: 1, fw: 1 }, { fw: 1, ['p' + b]: 1 }],          // ↓ ↘ → + botón (s1 / s1k)
  dpP: b => [{ fw: 1 }, { down: 1 }, { down: 1, fw: 1, ['p' + b]: 1 }],            // → ↓ ↘ + botón (s2 / s2k)
  qcbP: b => [{ down: 1 }, { down: 1, bk: 1 }, { bk: 1, ['p' + b]: 1 }],          // ↓ ↙ ← + botón (s3 / s3k)
  spdP: b => [{ fw: 1 }, { down: 1 }, { bk: 1, ['p' + b]: 1 }],                    // → ↓ ← + puño (s0)
  su: b => [{ down: 1 }, { down: 1, fw: 1 }, { fw: 1 }, { down: 1 }, { down: 1, fw: 1, ['p' + b]: 1 }],   // ↓↘→↓↘→ + botón (súper I / III)
  su2: b => [{ down: 1 }, { down: 1, bk: 1 }, { bk: 1 }, { down: 1 }, { down: 1, bk: 1, ['p' + b]: 1 }], // ↓↙←↓↙← + puño (súper II)
  demon: b => [{ fw: 1 }, { bk: 1 }, { down: 1 }, { fw: 1, ['p' + b]: 1 }],       // → ← ↓ → + botón (RAGING DRAGON)
  shuri: b => [{}, {}, {}, {}, {}, {}, {}, {}, {}, {}, { down: 1 }, { down: 1, fw: 1 }, { fw: 1, ['p' + b]: 1 }],   // ↓↘→ limpio (sin que se lea como →↓↘)
  reload: () => [{ down: 1 }, {}, { down: 1, pL: 1 }],                            // ↓ · ↓ + puño (RECARGA)
  bdash: () => [{ bk: 1 }, {}, { bk: 1 }],                                          // ← ← (paso atrás)
};
/* LAKA LAKA (CPU): zoner. Se queda lejos, dispara, tira granadas para cubrirse y busca derribar al rival
   (disparo al piso, HIGH NOON, granadas) para recargar las balas mientras se levanta. */
function zonerPlan(sim, f, o, ai, lvl, dist, R) {
  const react = CPU_REACT[lvl], pro = lvl >= 5, ammo = f.ammo, max = f.ch.ammo || 12;
  const down = ['down', 'rise', 'air_hit'].includes(o.state) && o.y >= GROUND - 200;   // rival derribado: momento de recargar
  const myNade = sim.ents.some(e => e.owner === f.side && e.kind === 'grenade' && !e.dead);
  const corner = f.x <= WL + 60 || f.x >= WR - 60;
  // 1) setup de recarga: rival en el suelo o muy lejos con cobertura → recarga (se corta sola si se acerca)
  if (ammo < max && f.grounded && ((down && dist > 220) || (dist > 620 && (myNade || ammo <= 3)) || (dist > 780 && ammo < max * .6))) { cpuSeq(ai, SEQ.reload()); return; }
  // 2) rival encima: escapar o derribarlo para crear el setup
  if (dist < 200) {
    if (!corner && R() < (pro ? .55 : .3)) { cpuSeq(ai, R() < .5 ? SEQ.qcfP('LK') : SEQ.bdash()); return; }   // BACKSTEP SHOT o paso atrás
    if (R() < .45) { ai.hold = { down: true }; ai.press = 'HK'; return; }   // disparo al piso: derriba (no gasta balas)
    if (R() < .3) { ai.press = 'GR'; return; }
    ai.press = R() < .5 ? 'L' : 'M'; ai.mash = lvl >= 3 ? 2 : 1; return;
  }
  // 3) media distancia: derribo para recargar o granada para frenar el avance
  if (dist < 420) {
    if (ammo <= 2 && R() < .6) { ai.hold = { down: true }; ai.press = 'HK'; return; }
    if (ammo > 0 && R() < (pro ? .35 : .22)) { cpuSeq(ai, SEQ.dpP('H')); return; }       // HIGH NOON: derriba
    if (!myNade && R() < .3) { cpuSeq(ai, SEQ.dpP('MK')); return; }                      // GRENADE DROP
    if (ammo > 0 && R() < .35) { ai.press = 'SP'; return; }                              // QUICK DRAW
    if (!corner) { ai.hold = { bk: true }; ai.t += 6; return; }                          // recupera distancia
    ai.hold = { up: true, fw: true }; return;                                            // arrinconado: salta por encima
  }
  // 4) lejos: control de espacio a tiros, sin malgastar las últimas balas
  const keep = pro ? 2 : 0;
  if (ammo > keep && R() < .55 + react * .2) { ai.press = 'SP'; if (R() < .25) ai.hold = { down: true }; return; }   // QUICK DRAW / SKY SHOT
  if (!myNade && R() < .25) { cpuSeq(ai, SEQ.dpP('LK')); return; }
  if (ammo < max && R() < .4) { cpuSeq(ai, SEQ.reload()); return; }
  if (dist > 760) { ai.hold = { fw: true }; return; }
  ai.hold = {}; ai.t += 4;
}
/* KARAMERU (CPU): rushdown. Siempre encima del rival: entra con dash, salto y SHADOW STEP, presiona con cadenas,
   bajos, agarres y cross-ups, y gasta la barra en KAGE BUNSHIN (súper II): el clon aparece detrás del rival y la deja
   atacar por los dos lados. No gasta barra en los otros súpers. */
const fiestaOf = f => (typeof FIESTA !== 'undefined' && FIESTA[f.id]) || FIESTA_DEF;   // comando y tipo de FIESTALITY del luchador
const kageOn = (sim, f) => sim.ents.some(e => e.owner === f.side && e.kind === 'puppet' && !e.dead);
const KZ = { bd: 0, mid: 0, wait: 0, ctr: .1 };   // Karameru CPU: pasos atrás, espera a distancia y counter al adivinar
function rushPlan(sim, f, o, ai, lvl, dist, R) {
  const react = CPU_REACT[lvl], clone = kageOn(sim, f);
  const oDown = ['down', 'rise'].includes(o.state);
  const free = ['idle', 'walk', 'crouch', 'block'].includes(o.state);
  // 1) KAGE BUNSHIN: con barra, sin clon activo y en un momento seguro (rival derribado, o sin atacar a media distancia)
  if (f.meter >= 2000 && !clone && f.grounded && (oDown || (dist < 300 && o.state !== 'attack')) && R() < .2 + react * .4) { ai.press = 'SU'; return; }
  // de vez en cuando, de lejos: GIANT SHURIKEN (súper I) y corre detrás del shuriken para rematar
  if (f.meter >= 3000 && !clone && f.grounded && dist > 330 && dist < 760 && !ai.chase && R() < .07) { ai.press = 'SU'; ai.su1 = true; ai.chase = 170; ai.chaseSeen = false; return; }
  // 2) lejos: cerrar distancia sin dar respiro
  if (dist > 150 && dist <= 480 && f.grounded && o.state !== 'attack' && R() < .6) { if (f.state !== 'run' && R() < .7) ai.dash = true; ai.hold = { fw: true }; ai.t = 8; return; }   // CORNER CARRY: no lo deja respirar
  const jumpIn = lvl >= 6 ? .08 : lvl >= 4 ? .16 : .25;   // a más nivel salta menos de frente (el rival lo derriba con antiaéreo)
  const mine = sim.ents.some(e => e.owner === f.side && e.kind === 'shuriken' && !e.dead);
  if (!mine && f.grounded && dist > 480 && !oDown && R() < .45) { cpuSeq(ai, SEQ.shuri(R() < .4 ? 'L' : R() < .7 ? 'M' : 'H')); return; }   // ZONING: ráfagas de 3 shurikens
  if (!clone && f.grounded && dist > 150 && dist < 300 && R() < KZ.mid) { cpuSeq(ai, SEQ.bdash()); return; }   // se aparta para volver a disparar
  if (!clone && dist > 300 && dist < 620 && R() < KZ.wait) { ai.hold = {}; ai.t = 6; return; }   // mantiene la distancia
  if (dist > 420) {        // shuriken lento para cubrir la entrada
    if (R() < .5) { ai.dash = true; return; }
    if (R() < jumpIn) { ai.hold = { up: true, fw: true }; ai.t = 30; return; }
    ai.hold = { fw: true }; ai.t += 6; return;
  }
  // 3) media distancia: entrar
  if (dist > 170) {
    if (R() < (lvl >= 6 ? .05 : .1)) { cpuSeq(ai, SEQ.qcbP('L')); return; }    // SHADOW STEP de vez en cuando (si lo bloquean, la castigan)
    if (R() < .2) { ai.dash = true; return; }
    if (R() < jumpIn) { ai.hold = { up: true, fw: true }; ai.t = 30; return; }
    if (R() < .22) { ai.press = R() < .7 ? 'MK' : 'M'; if (ai.press === 'MK') ai.hold = { down: true }; return; }   // golpe largo al entrar (casi siempre por abajo)
    ai.hold = { fw: true }; ai.t += 4; return;
  }
  // 4) cerca: presión
  if (!clone && f.grounded && o.state !== 'hit' && f.x > WL + 80 && f.x < WR - 80 && R() < KZ.bd) { cpuSeq(ai, SEQ.bdash()); return; }   // no se queda pegada: sale para volver a disparar
  if (clone && lvl >= 4 && dist > 40 && o.grounded && free && R() < .12) { cpuSeq(ai, [{ up: 1, fw: 1 }, { up: 1, fw: 1 }, { fw: 1 }]); ai.t = 30; ai.xup = true; return; }   // con el clon detrás: cross-up para atraparlo entre los dos
  const r = R();
  if (r < .1) ai.press = 'GR';
  else if (r < .26) { ai.press = 'L'; ai.mash = lvl >= 4 ? 4 : 2; if (lvl >= 4) ai.confirm = 1; }   // TWIN SLASH → IAIGIRI
  else if (r < .5) { ai.hold = { down: true }; ai.press = 'LK'; ai.mash = lvl >= 3 ? 2 : 1; if (lvl >= 4) ai.confirm = 1; }   // bajo
  else if (r < .62) { ai.hold = { down: true }; ai.press = 'MK'; if (lvl >= 4) ai.confirm = 1; }    // patada baja media
  else if (r < .72) { ai.hold = { down: true }; ai.press = 'HK'; }                                  // barrida
  else if (r < .76) ai.press = R() < .5 ? 'M' : 'MK';
  else if (r < .8) { ai.hold = { fw: true }; ai.t = 6; }                                            // frame trap: avanza y vuelve a apretar
  else { ai.hold = { bk: true, down: R() < .5 }; ai.t = 18 + (R() * 12 | 0); }                      // se cubre y vuelve a entrar
}
/* Cadenas que usa la CPU con control NORMAL tras conectar el primer golpe */
const CPU_CHAIN = { def: ['M', 'H'], kara: ['L', 'M', 'H', 'HK'], kat: ['L', 'M', 'H', 'HK'], llama: ['L', 'M', 'H', 'HK'] };   // combo largo: LP > LP > MP > HP > HK
/* Control NORMAL: la CPU no tiene botón SP/SU asistido, así que los convierte en el comando equivalente */
function cpuNormalCmd(f, ai, I, tw, aw) {
  if (f.ctrl === 'AUTO' || !(I.pSP || I.pSU)) return false;
  const fwd = I[tw], bk = I[aw], dn = I.down;
  let seq;
  if (I.pSU && f.moves.su4 && f.hp > 0 && f.hp <= su4HP(f) && f.meter >= f.moves.su4.cost) seq = SEQ.demon('H');   // Llamato en INSULIN con las 3 barras: RAGING DRAGON
  else if (I.pSU) seq = fwd ? SEQ.su2('H') : SEQ.su(dn ? 'HK' : 'H');
  else if (fwd) seq = SEQ.dpP('M');
  else if (dn) seq = SEQ.qcbP('M');
  else if (bk && f.moves.s0) seq = SEQ.spdP('M');
  else seq = SEQ.qcfP('M');
  cpuSeq(ai, seq, f.state === 'attack');
  return true;
}
/* CPU: castigos. Rival MAREADO → combo máximo por tierra (cadena → remate o súper; Llamato en INSULIN, RAGING DRAGON).
   Rival recuperándose de un golpe fallado o bloqueado → castigo inmediato según lo que le quede, sin esperar a "pensar". */
function cpuPunish(sim, f, o, ai, lvl, dist, tw) {
  const free = f.grounded && ['idle', 'walk', 'crouch', 'run', 'block'].includes(f.state) && !(ai.seq && ai.seq.length);
  const demonReady = !!f.moves.su4 && f.hp > 0 && f.hp <= su4HP(f) && f.meter >= f.moves.su4.cost;
  const combo = () => { ai.maxRun = 130; ai.maxGo = false; ai.blockT = undefined; ai.hold = {}; ai.press = null; ai.t = 2; };
  if (o.state === 'dizzy') {
    if (!free || f.state === 'block') return;
    ai.blockT = undefined;
    if (demonReady && dist < 200) { ai.press = 'SU'; ai.hold = {}; ai.maxRun = 0; ai.t = 30; return; }
    if (dist > 150) { ai.hold = { [tw]: true }; if (dist > 300 && f.state !== 'run' && !ai.dash) ai.dash = true; ai.t = 3; ai.maxRun = 0; return; }
    if (!demonReady && !(ai.maxRun > 0)) combo();
    return;
  }
  ai.dzJump = false;
  const m = o.move, whiff = o.state === 'attack' && m && o.mf > (m.st || 1) + (m.ac || 1);
  if (!free || !(whiff || o.state === 'land')) return;
  const key = whiff ? sim.frame - o.mf : -1;
  if (whiff && ai.punKey === key) return;
  const left = whiff ? (m.st || 1) + (m.ac || 1) + (m.rc || 10) - o.mf : (o.landRc || 0);
  if (left < 5 || dist > 330) return;
  ai.punKey = key;
  if (Math.random() > CPU_REACT[lvl]) return;
  ai.blockT = undefined; ai.hold = {};
  if (demonReady && dist < 200 && left > 16) { ai.press = 'SU'; ai.t = 30; }
  else if (dist <= 150) { if (left >= 9) { ai.punT = sim.frame + left + 20; combo(); } else { ai.press = 'L'; ai.mash = 3; ai.confirm = 1; ai.t = 20; } }
  else if (dist < 240 || left < 18) { ai.press = 'HK'; ai.hold = { [tw]: true }; ai.t = 16; }
  else { ai.dash = true; ai.punT = sim.frame + left + 20; combo(); }
}
/* COMBO MÁXIMO (control NORMAL): receta por luchador y barras = cadena de botones + remate. Medida probando todas las
   combinaciones contra un rival mareado. 'd' delante = agachado. El remate es una entrada de SEQ ([nombre, botón]). */
const R_ = (ch, fin) => ({ ch: ch.split(' '), fin: fin ? fin.split(' ') : null });
const CPU_MAXC = {   // [sin barra, 1 barra, 3 barras]
  llama: { 0: R_('L M H HK', 'qcbP L'), 1: R_('M H HK', 'su LK'), 3: R_('M H HK', 'su LK') },
  yogetta: { 0: R_('L M H HK', 'qcfP L'), 1: R_('L M H HK', 'qcfP L'), 3: R_('L M H HK', 'qcfP L') },
  gator: { 0: R_('M H HK', 'qcbP L'), 1: R_('M H HK', 'qcbP L'), 3: R_('M H HK', 'qcbP L') },
  kat: { 0: R_('M H HK', 'qcbP HK'), 1: R_('M HK', 'su2 H'), 3: R_('M HK', 'su2 H') },
  kara: { 0: R_('L M H HK', 'qcbP L'), 1: R_('M H HK', 'su LK'), 3: R_('M H HK', 'su LK') },
  pig: { 0: R_('H HK', 'dpP L'), 1: R_('H HK', 'su LK'), 3: R_('H HK', 'su LK') },
  skull: { 0: R_('H HK', 'qcfP LK'), 1: R_('H HK', 'su LK'), 3: R_('H HK', 'su LK') },
};
function cpuRecipe(f, ai) {
  if (ai.rec) return ai.rec;   // pruebas
  const t = CPU_MAXC[f.id]; if (!t) return null;
  return f.meter >= 3000 ? t[3] : f.meter >= 1000 ? t[1] : t[0];
}
function cpuTok(I, tok) { if (tok[0] === 'd') { I.down = true; tok = tok.slice(1); } I['p' + tok] = true; }
/* Arranque del round: después del «BRAWL!» la CPU no ataca al instante; cada una espera un rato distinto (solo camina) */
const CPU_WAIT_MIN = 36, CPU_WAIT_VAR = 36;   // pasos de combate (60 = 1 s)
function cpuIntent(sim, f, o) {
  const v = cpuRaw(sim, f, o), ai = f.ai;
  if (!ai || sim.training || (sim.phase !== 'intro' && sim.phase !== 'fight')) return v;
  if (ai.waitR !== sim.round) { ai.waitR = sim.round; ai.wait = CPU_WAIT_MIN + (Math.random() * CPU_WAIT_VAR | 0); }
  return sim.phase === 'intro' || sim.phaseT < ai.wait ? v & 12 : v;   // 12 = solo izquierda / derecha
}
function cpuRaw(sim, f, o) {
  const m = o.move;
  if (o.state === 'attack' && m && m.type === 'counter' && o.mf <= m.st + m.ac) {   // la CPU no puede saber que el rival está haciendo un counter
    o.state = 'idle'; o.move = null;
    try { return cpuThink(sim, f, o); } finally { o.state = 'attack'; o.move = m; }
  }
  return cpuThink(sim, f, o);
}
function cpuThink(sim, f, o) {
  const ai = f.ai || (f.ai = { t: 0, hold: {}, press: null, air: false, fin: false });
  const I = {};
  const lvl = clamp(f.level || 2, 1, 8);
  const d = o.x - f.x, dist = Math.max(0, Math.abs(d) - (f.gap || 0) - (o.gap || 0)), tw = d > 0 ? 'right' : 'left', aw = d > 0 ? 'left' : 'right';
  if (sim.phase === 'dale') {
    if (sim.phaseT < 50) return 0;
    if (sim.winner === f) {   // la CPU también hace su FIESTALITY, pero "a mano": duda al empezar y deja un respiro irregular entre fichas
      const cmd = fiestaOf(f).cmd, k = sim.fsStep, tok = cmd[k];
      if (ai.fsK !== k || sim.phaseT < ai.fsT - 120 || sim.phaseT >= ai.fsT + 6) { ai.fsK = k; ai.fsT = sim.phaseT + (k === 0 ? 22 + (Math.random() * 22 | 0) : 11 + (Math.random() * 19 | 0)); }   // ~30 % más rápida que antes
      const on = sim.phaseT >= ai.fsT && sim.phaseT < ai.fsT + 6;
      if (on && tok) {
        if (tok === '2') I.down = true; else if (tok === '8') I.up = true; else if (tok === '6') I[tw] = true; else if (tok === '4') I[aw] = true;
        else I['p' + { LP: 'L', MP: 'M', HP: 'H', LK: 'LK', MK: 'MK', HK: 'HK' }[tok]] = true;
      }
    }
    return encodeIntent(I);
  }
  if (sim.phase !== 'fight') return 0;
  const R = Math.random;
  const react = CPU_REACT[lvl];
  // fw / bk (relativos al rival) → izquierda / derecha
  const rel = h => { const o2 = Object.assign({}, h); if (o2.fw) { o2[tw] = true; delete o2.fw; } if (o2.bk) { o2[aw] = true; delete o2.bk; } return o2; };
  // levantarse: a veces voltereta hacia atrás (←), si no en el sitio (↓); el hard knockdown no deja elegir
  if (f.state === 'down') {
    if (!f.hardKd && f.st <= 14 && lvl >= 3) { if (ai.wake == null) ai.wake = Math.random() < .5 ? 'quick' : 'none'; if (ai.wake === 'quick') I.down = true; return encodeIntent(I); }
  } else ai.wake = null;
  // secuencia de comando en curso: tiene prioridad (un paso por cuadro)
  if (ai.seq && ai.seq.length) {
    if (ai.seqNew && !ai.seqCancel && !['idle', 'walk', 'crouch', 'block', 'run'].includes(f.state)) ai.seq = null;   // no se puede empezar: se descarta
    else { ai.seqNew = false; Object.assign(I, rel(ai.seq.shift())); if (!ai.seq.length) ai.seq = null; return encodeIntent(I); }
  }
  if (lvl >= 3 || o.state === 'dizzy') cpuPunish(sim, f, o, ai, lvl, dist, tw);
  // tras un SUGAR COUNTER (golpe de contraataque o parry) la CPU suelta su combo máximo
  if (f.ctrF > (ai.ctrSeen == null ? -99 : ai.ctrSeen)) { ai.ctrSeen = f.ctrF; ai.maxRun = 100; ai.maxGo = false; ai.mx = null; ai.blockT = undefined; ai.hold = {}; }
  if (ai.maxRun > 0) {
    ai.maxRun--;
    const oStun = ['hit', 'air_hit', 'dizzy'].includes(o.state) || o.parryStun > 0 || ai.punT > sim.frame;
    if (!ai.maxGo && !ai.hold.up && f.grounded && ['idle', 'walk', 'crouch', 'run'].includes(f.state)) {
      if (!oStun) ai.maxRun = 0;
      else if (dist > 150) { ai.hold = { fw: true }; ai.t = 2; }
      else if (f.ctrl !== 'AUTO' && cpuRecipe(f, ai) && !(f.id === 'kara' && kageOn(sim, f))) {
        ai.maxGo = true; ai.hold = {}; ai.press = null; ai.mash = 0; ai.confirm = 0; ai.t = 45;
        if (f.moves.su4 && f.hp > 0 && f.hp <= su4HP(f) && f.meter >= f.moves.su4.cost) ai.press = 'SU'; else ai.mx = { r: cpuRecipe(f, ai), i: 0, from: null, n: 0 };
      }
      else { ai.maxGo = true; ai.press = 'L'; ai.hold = {}; ai.mash = (f.ctrl !== 'AUTO' && CPU_CHAIN[f.id] || CPU_CHAIN.def).length + (f.ctrl === 'AUTO' ? 2 : 0); ai.confirm = 1; ai.t = 45; }
    }
  }
  // SUGAR PARRY de la CPU (nivel 5+): toca → justo antes del golpe
  if (ai.pTap) { ai.pTap = null; return encodeIntent({ [tw]: true }); }
  if (ai.pCool > 0) ai.pCool--;
  else if (lvl >= 5 && !ai.maxRun && f.grounded && ['idle', 'walk', 'crouch'].includes(f.state)) {
    const m = o.move, soon = o.state === 'attack' && m && !m.isSuper && m.rx && m.lvl !== 'grab' && m.type !== 'grab' && m.type !== 'cmdgrab' && o.mf === Math.max(1, (m.st || 1) - 2) && dist < m.rx[1] + 40;
    const pj = !soon && sim.ents.some(e => e.owner === o.side && !e.dead && !['trap', 'puppet', 'grenade', 'blast'].includes(e.kind) && Math.sign(e.vx) === Math.sign(f.x - e.x) && Math.abs(e.x - f.x) < 60 + Math.abs(e.vx) * 4);
    if ((soon || pj) && R() < react * (.1 + .07 * (lvl - 5))) { ai.pTap = soon && m.lvl === 'low' ? 'low' : 'high'; ai.pCool = 40; ai.hold = {}; ai.blockT = undefined; return encodeIntent({}); }
  }
  // Karameru: KAWARIMI en cuanto está listo y el rival está encima (al ver arrancar un golpe, o adivinando)
  if (f.id === 'kara' && f.moves.s4 && !f.cdCounter && f.grounded && dist < 230 && !ai.maxRun && !['hit', 'air_hit', 'down', 'rise', 'dizzy', 'ko'].includes(o.state) && ['idle', 'walk', 'crouch', 'block'].includes(f.state)) {
    const starts = o.state === 'attack' && o.move && !o.move.isSuper && o.mf <= 3;
    if (R() < (starts ? react * .4 : KZ.ctr * .6 * react)) { cpuSeq(ai, SEQ.reload()); ai.hold = {}; ai.blockT = undefined; return encodeIntent({}); }
  }
  // Karameru ZONING: de lejos y sin amenaza, lanza otra ráfaga en cuanto no tiene shurikens en pantalla
  if (f.id === 'kara' && f.grounded && dist > 520 && !ai.maxRun && !ai.chase && !ai.jumpT && ai.blockT === undefined && ['idle', 'walk', 'crouch'].includes(f.state) && !['down', 'rise', 'ko'].includes(o.state) && o.state !== 'attack' && R() < .02 + .1 * react && !sim.ents.some(e => e.owner === f.side && e.kind === 'shuriken' && !e.dead)) { cpuSeq(ai, SEQ.shuri(R() < .4 ? 'L' : R() < .7 ? 'M' : 'H')); ai.hold = {}; return encodeIntent({}); }
  // Karameru: tras lanzar el GIANT SHURIKEN (súper I) corre detrás de él y remata al llegar
  if (ai.chase > 0) {
    ai.chase--;
    const sh = sim.ents.find(e => e.owner === f.side && e.kind === 'shuriken' && e.isSuper && !e.dead);
    if (sh) {   // corre (6 6 y mantener) hasta quedar pegada detrás del shuriken
      ai.chaseSeen = true; ai.chase = Math.max(ai.chase, 60); const gap = (sh.x - f.x) * (d > 0 ? 1 : -1);
      if (gap > 70) { ai.hold = { fw: true }; if (f.state !== 'run' && !ai.dash && ['idle', 'walk'].includes(f.state)) ai.dash = true; } else ai.hold = {};
      ai.t = Math.max(ai.t, 2); ai.blockT = undefined;
    }
    else if (ai.chaseSeen && f.state !== 'attack') {
      if (dist > 110 && ['hit', 'block', 'air_hit', 'down', 'rise'].includes(o.state)) {   // el shuriken ya pegó: sigue corriendo hasta llegar encima
        ai.hold = { fw: true }; if (f.state !== 'run' && !ai.dash && ['idle', 'walk'].includes(f.state)) ai.dash = true; ai.t = Math.max(ai.t, 2); ai.blockT = undefined;
      } else {   // llegó: combo si sigue aturdido o bloqueando; si está en el suelo, el plan normal (KAGE BUNSHIN sobre el derribado)
        ai.chase = 0; ai.chaseSeen = false; ai.hold = {};
        if (dist < 200 && ['hit', 'block'].includes(o.state)) { ai.press = 'L'; ai.mash = 4; ai.confirm = 1; }
        ai.t = 2;
      }
    }
  }
  // PRO (7+): SUGAR BLOCK contra súper y especiales cercanos
  // SUGAR GUARD (barra de escudo): la CPU la usa mucho más; mantiene el escudo ~16 pasos mientras dure la amenaza
  if (ai.sbHold > 0 && f.grounded && !f.sbBroken && f.sbar > 40 && !['attack', 'hit', 'air_hit', 'down', 'thrown'].includes(f.state)) { ai.sbHold--; I.SB = true; return encodeIntent(I); }
  ai.sbHold = 0;
  if (SB_ON && lvl >= 2 && f.grounded && f.sbar > 110 && !f.sbBroken && ['idle', 'walk', 'crouch', 'block', 'shield'].includes(f.state) && !ai.maxRun) {
    const mm = o.move, near = o.state === 'attack' && mm && mm.lvl !== 'grab' && dist < (mm.rx ? mm.rx[1] + 70 : 340) && o.mf <= (mm.st || 1) + 3,
      proj = sim.ents.some(e => e.owner === o.side && !e.dead && !['trap', 'puppet', 'grenade'].includes(e.kind) && Math.abs(e.x - f.x) < 260 && Math.sign(e.vx) === Math.sign(f.x - e.x)),
      big = (sim.superBy === o && sim.superFreeze > 0) || (o.state === 'attack' && mm && (mm.isSuper || mm.special) && dist < 340 && o.mf <= mm.st + 2);
    const hurt = f.hp < 450 ? 1.35 : 1;   // con poca vida el chip damage mata: se cubre casi siempre con el SUGAR GUARD
    if ((big && R() < Math.min(1, react * hurt + .1)) || ((near || proj) && (f.id !== 'kara' || R() < .15) && R() < Math.min(1, react * hurt * (.75 + .07 * lvl)))) { ai.sbHold = 14 + (R() * 8 | 0); I.SB = true; return encodeIntent(I); }
  }
  // LAKA LAKA es zoner: contra ella la CPU SIEMPRE busca acercarse. Si hay disparos o ella ataca, avanza con el SUGAR BLOCK (sin pushback); si no, camina hacia ella.
  if (o.id === 'skull' && f.id !== 'skull' && f.grounded && ['idle', 'walk', 'crouch', 'block', 'shield', 'run'].includes(f.state) && dist > 120 && !['down', 'ko'].includes(o.state) && !ai.maxRun && !ai.chase) {
    ai.blockT = undefined; ai.hold = {}; ai.t = 0; ai.jumpT = 0;
    const fire = o.state === 'attack' || sim.ents.some(e => e.owner === o.side && !e.dead && e.kind !== 'trap' && Math.abs(e.x - f.x) < 700);
    I[tw] = true;
    if (SB_ON && fire && f.sbar > 80 && !f.sbBroken) I.SB = true;
    return encodeIntent(I);
  }
  // defensa reactiva: bloquear si el rival ataca de cerca o viene un proyectil
  const guard = f.id === 'kara';   // Karameru se cubre más
  const threat = (o.state === 'attack' && dist < (guard ? 380 : 260)) || sim.ents.some(e => e.owner === o.side && Math.abs(e.x - f.x) < 300 && e.kind !== 'trap');
  const shot = sim.ents.find(e => e.owner === o.side && e.kind !== 'trap' && Math.sign(e.vx) === Math.sign(f.x - e.x) && Math.abs(e.x - f.x) < 330 && Math.abs(e.x - f.x) > 150);
  if (shot && f.grounded && ai.blockT === undefined && !ai.jumpT && R() < react * .25) { ai.jumpT = 20; ai.hold = { up: true, [tw]: true }; ai.t = 20; }   // saltar el proyectil
  const trapAhead = sim.ents.find(e => e.owner === o.side && e.kind === 'trap' && Math.sign(e.x - f.x) === Math.sign(d) && Math.abs(e.x - f.x) < 170);
  if (trapAhead && f.grounded && !ai.jumpT && ai.blockT === undefined && R() < react) { ai.jumpT = 24; ai.hold = R() < .5 ? { up: true, [tw]: true } : { [aw]: true }; ai.t = 24; }   // evitar la trampa
  if (ai.jumpT) ai.jumpT--;
  else if (threat && ai.blockT === undefined && R() < react) {
    ai.blockT = (guard ? 26 : 14) + (R() * 10 | 0);
    const low = o.move && o.move.lvl === 'low';
    ai.hold = { [aw]: true, down: !!low };
  }
  if (ai.blockT !== undefined) { ai.blockT--; if (ai.blockT <= 0) { ai.blockT = undefined; ai.hold = {}; ai.t = 0; } }
  else if (--ai.t <= 0) {
    ai.hold = {}; ai.t = CPU_THINK[lvl] + (R() * (lvl >= 6 ? 3 : 7) | 0);
    const r = R();
    const recovering = o.state === 'land' || (o.state === 'attack' && o.move && o.mf > o.move.st + (o.move.ac || 1));
    const zoner = f.id === 'skull', grappler = f.id === 'gator' || f.id === 'pig';
    const demonOn = !!f.moves.su4 && f.hp > 0 && f.hp <= su4HP(f), demonReady = demonOn && f.meter >= f.moves.su4.cost && f.grounded;   // Llamato en INSULIN: guarda la barra para el RAGING DRAGON
    if (demonReady && dist < 300 && !['attack', 'thrown', 'throwing', 'dazed', 'wallsplat'].includes(o.state) && R() < .9) { ai.press = 'SU'; ai.hold = {}; }   // en cuanto está cerca y la barra llena, lo suelta
    else if (demonReady && dist >= 300 && o.grounded && R() < .95) { ai.hold = { [tw]: true }; ai.t = 6; if (f.state !== 'run' && !ai.dash && R() < .5) ai.dash = true; }   // INSULIN con 3 barras: siempre busca acercarse para el RAGING DRAGON
    else if (recovering && dist < 330 && R() < Math.min(1, react * (o.didContact ? 1 : 1.25))) {   // castigo (más fiable si el golpe falló: whiff punish); lejos usa la patada larga
      const hkR = (f.moves.sHK && f.moves.sHK.rx ? f.moves.sHK.rx[1] : 180) + 40;
      if (dist >= 230 && dist > hkR) { ai.dash = true; ai.t = 4; }   // fuera del alcance de la patada larga: primero se acerca (antes las dos CPU se quedaban pateando al aire sin fin)
      else { ai.press = dist >= 230 ? 'HK' : f.meter >= 1000 && !demonOn && !f.moves.su4 && R() < .12 ? 'SU' : 'H'; if (dist >= 230) ai.hold = { [tw]: true }; if (lvl >= 6) ai.confirm = 1; }
    }
    else if (lvl >= 2 && !zoner && !grappler && f.id !== 'kara' && o.grounded && dist > 150 && dist < 420 && !['hit', 'air_hit', 'down', 'rise', 'thrown', 'dazed'].includes(o.state) && R() < .75) {
      // NEUTRAL: se mueve justo en el borde del alcance del rival (entra y sale) y suelta pokes largos; no se lanza a ciegas
      const oR = (o.moves && o.moves.sHK && o.moves.sHK.rx ? o.moves.sHK.rx[1] : 240), fR = (f.moves.sMK && f.moves.sMK.rx ? f.moves.sMK.rx[1] : 200), n = R();
      if (o.state === 'attack') { ai.hold = { [aw]: true }; ai.t = 8; }   // el rival ataca: se aparta para que falle
      else if (dist > oR + 90) { if (n < .6) { ai.hold = { [tw]: true }; ai.t = 8; } else if (n < .9) ai.dash = true; else ai.t = 4; }   // fuera de su alcance: acorta
      else if (dist > fR + 10) { if (n < .25) { ai.hold = { [aw]: true }; ai.t = 4; } else if (n < .65) { ai.hold = { [tw]: true }; ai.t = 4; } else if (n < .8) ai.dash = true; else ai.t = 4; }   // en su zona: espera y baila al borde
      else { ai.press = n < .5 ? 'MK' : n < .8 ? 'M' : 'HK'; ai.t = 8; }   // en MI alcance: poke
    }
    else if (!o.grounded && o.vy < 2 && dist < 260 && R() < react * (lvl >= 4 ? .95 : .8)) {   // antiaéreo
      if (zoner && f.ammo > 0) { ai.press = 'SP'; ai.hold = { down: true }; }   // Laka Laka: SKY SHOT
      else { ai.press = 'SP'; ai.hold = { [tw]: true }; ai.dirFwd = true; }      // →+SP
    }
    else if (zoner) zonerPlan(sim, f, o, ai, lvl, dist, R);   // Laka Laka: plan de zoner
    else if (f.id === 'kara') rushPlan(sim, f, o, ai, lvl, dist, R);   // Karameru: plan de rushdown
    else if (f.meter >= 1000 && !demonOn && !f.moves.su4 && dist < 300 && r < .05) ai.press = 'SU';   // los súper sueltos son raros: se guardan para combos (y, en Llamato, para el RAGING DRAGON)
    else if (lvl >= 6 && dist < CROSS_EXTRA * .8 && dist > 40 && o.grounded && ['idle', 'walk', 'crouch', 'block'].includes(o.state) && r < .1) { cpuSeq(ai, [{ up: 1, fw: 1 }, { up: 1, fw: 1 }, { fw: 1 }]); ai.t = 30; ai.xup = true; }   // salto que cruza (cross-up): solo un toque de salto
    else if (lvl >= 4 && dist > 170 && dist < 300 && r < .075 * (lvl - 4) + .03) { ai.hold = { [aw]: true }; ai.t = 8; }   // espaciado (más cuanto más nivel; PRO ≈ 33 %): sale del alcance y espera el error
    else if (grappler && dist > 170) {
      // el luchador de agarres busca acercarse: salto, avance rápido o caminar
      if (r < .3) ai.hold = { up: true, [tw]: true };
      else if (r < .55) ai.dash = true;
      else { ai.hold = { [tw]: true }; ai.t += 10; }
    }
    else if (dist > 420) {
      if (r < .18) ai.press = 'SP';
      else if (r < .32) ai.hold = { up: true, [tw]: true };
      else if (r < .45) { ai.dash = true; }
      else ai.hold = { [tw]: true };
    } else if (dist > 170) {
      if (r < .2) ai.press = 'M';
      else if (r < .32) { ai.hold = { up: true, [tw]: true }; ai.t = 30; }
      else if (r < .85) ai.hold = { [tw]: true };
      else ai.hold = { [aw]: true };
    } else {
      if (grappler && r < .3) { ai.press = 'SP'; if (f.moves.s0) ai.hold = { [aw]: true }; }   // Chancho: ←+SP = PIÑATA DRIVER
      else if (r < .14) ai.press = 'GR';
      else if (r < .4) { ai.press = 'L'; ai.mash = lvl >= 6 ? (f.ctrl !== 'AUTO' && CPU_CHAIN[f.id] ? 4 : 3) : lvl >= 2 ? 2 : 1; if (lvl >= 6 || (lvl >= 3 && f.meter >= 1000)) ai.confirm = 1; }
      else if (r < .56) ai.press = r < .48 ? 'M' : 'MK';
      else if (r < .66) { ai.hold = { down: true }; ai.press = 'HK'; }
      else if (r < .74) { ai.hold = { down: true }; ai.press = 'M'; }
      else if (r < .86) { ai.hold = { [aw]: true }; ai.t = 14; }
      else { ai.hold = { [aw]: true, down: true }; ai.t = 14; }
    }
  }
  if (ai.seq && ai.seq.length) return encodeIntent(I);   // la secuencia empieza el próximo paso
  Object.assign(I, rel(ai.hold));
  if (ai.dash) { ai.dashF = (ai.dashF || 0) + 1; const s = ai.dashF; if (s === 1 || s === 3) I[tw] = true; else I[tw] = false; if (s >= 3) { ai.dash = false; ai.dashF = 0; } }
  // en el aire: patada media al cruzar (cross-up) o puño fuerte al caer encima
  if (f.state === 'jump' && !ai.air) {
    const behind = (o.x - f.x) * f.facing < 0 || Math.abs(o.x - f.x) < 40;
    if (ai.xup && f.vy > 3 && Math.abs(o.x - f.x) < 170) { I.pMK = true; ai.air = true; }   // patada al bajar, ya encima o detrás
    else if (!ai.xup && dist < 170 && f.vy > -5 && !behind) { I.pH = true; ai.air = true; }
  }
  if (f.state !== 'jump' && f.state !== 'prejump') { ai.air = false; if (f.grounded && f.state !== 'attack') ai.xup = false; }
  if (ai.mx) {   // combo máximo en curso: cada golpe que conecta cancela al siguiente y al final al remate
    const x = ai.mx, ch = x.r.ch; ai.t = Math.max(ai.t, 20); ai.press = null; ai.dash = false;
    if (x.i === 0) { cpuTok(I, ch[0]); x.i = 1; return encodeIntent(I); }
    if (++x.n > 200 || (x.n > 8 && f.state !== 'attack')) ai.mx = null;
    else if (f.state === 'attack' && f.didContact && f.move !== x.from && f.mf > f.move.st) {
      x.from = f.move;
      if (x.i < ch.length) cpuTok(I, ch[x.i++]);
      else { if (x.r.fin) cpuSeq(ai, SEQ[x.r.fin[0]](x.r.fin[1]), true); ai.mx = null; ai.maxRun = 0; }
    }
    return encodeIntent(I);
  }
  if (ai.press === 'GR') { I.pL = I.pLK = true; ai.press = null; }
  const kara = f.id === 'kara';
  if (ai.press === 'SU' && kara && (kageOn(sim, f) || (!ai.su1 && f.meter < 2000))) ai.press = 'H';   // Karameru no pisa su propio clon y guarda las 2 barras para él
  if (ai.press) {
    I['p' + ai.press] = true; if (ai.press === 'SP' && ai.dirFwd) { I[tw] = true; ai.dirFwd = false; }
    if (ai.press === 'SU' && kara && ai.su1) { I[tw] = I[aw] = false; I.down = false; ai.su1 = false; }   // GIANT SHURIKEN (súper I)
    else if (ai.press === 'SU' && kara && f.meter >= 2000) { I[tw] = true; I[aw] = false; I.down = false; }   // Karameru: casi siempre KAGE BUNSHIN (súper II)
    if (ai.press === 'L' || ai.press === 'LK') { ai.chainI = 0; ai.chainFrom = null; }
    ai.press = null;
  }
  else if (ai.confirm && !(ai.maxRun > 0 && ai.mash > 0) && f.state === 'attack' && f.didContact && o.state === 'hit' && f.move && !f.move.special && !f.move.isSuper && f.mf > f.move.st && (ai.maxRun > 0 || R() < react)) {
    I.pSP = true; if (kara) { I.down = true; I[tw] = I[aw] = false; }   // Karameru remata con SHADOW STEP (↓↙← / ↓+SP)
    if (kara && ai.maxRun > 0 && kageOn(sim, f)) { I.pSP = I.down = false; I.pL = I.pLK = true; }   // con el clon: remate CANDY LOTUS (LP+LK)
    else if (f.meter >= 1000 && !(f.moves.su4 && f.hp > 0 && f.hp <= su4HP(f) && f.meter < f.moves.su4.cost) && (ai.maxRun > 0 || (lvl >= 3 && R() < .3 + .06 * lvl)) && !(kara && kageOn(sim, f))) { I.pSP = false; I.pSU = true; if (kara) { I[tw] = true; I[aw] = false; I.down = false; } else if (ai.maxRun > 0 && f.meter >= 3000 && f.moves.su3 && !['cmdgrab', 'install', 'clone', 'lotus'].includes(f.moves.su3.type)) { I.down = true; I[tw] = I[aw] = false; } } ai.confirm = 0; ai.mash = 0;   // PRO: golpe confirmado → cancela a especial / súper
  }
  else if (ai.mash && f.state === 'attack' && f.didContact) {
    if (f.ctrl === 'AUTO') { I.pL = true; ai.mash--; }   // AUTO: LP repetido = combo automático
    else if (ai.chainFrom !== f.move && kara && ai.maxRun > 0 && kageOn(sim, f) && (ai.chainI || 0) >= 3) { I.pL = I.pLK = true; ai.mash = 0; ai.chainFrom = f.move; }   // combo máximo con el clon: remata con CANDY LOTUS
    else if (ai.chainFrom !== f.move) {                  // NORMAL: cadena ligero → medio → fuerte (o el combo propio del luchador)
      const ch = CPU_CHAIN[f.id] || CPU_CHAIN.def;
      I['p' + ch[Math.min(ai.chainI || 0, ch.length - 1)]] = true; ai.chainI = (ai.chainI || 0) + 1; ai.chainFrom = f.move; ai.mash--;
    }
  }
  if (ai.confirm) ai.confirm = ai.confirm >= (ai.maxRun > 0 ? 120 : 40) ? 0 : ai.confirm + 1;   // la ventana para confirmar dura ~40 pasos
  if (cpuNormalCmd(f, ai, I, tw, aw)) { const H = rel(ai.hold || {}); delete H.up; return encodeIntent(H); }   // NORMAL: SP/SU → comando (empieza el próximo paso)
  return encodeIntent(I);
}

/* Muñeco de entrenamiento / tutorial */
function dummyIntent(sim, f, o, opt) {
  const I = {};
  const d = o.x - f.x, aw = d > 0 ? 'left' : 'right', tw = d > 0 ? 'right' : 'left';
  const mode = opt.dummy, block = opt.block;
  if (mode === 'crouch') I.down = true;
  if (mode === 'jump' && f.grounded && ['idle', 'walk', 'crouch'].includes(f.state)) I.up = true;
  if (mode === 'cpu') return cpuIntent(sim, f, o);
  if (mode === 'attackM' && f.state === 'idle' && sim.frame % 70 === 0) { I.pM = true; }
  if (mode === 'attackLow' && f.state !== 'attack' && sim.frame % 80 === 0) { I.down = true; I.pHK = true; }
  if (mode === 'approach' && Math.abs(d) > 180) I[tw] = true;
  const shouldBlock = block === 'all' || (block === 'after1' && (f.state === 'block' || f.comboHits > 0 || (f.blockT || 0) > 0));
  if (block === 'after1') { if (f.state === 'hit') f.blockT = 50; else if (f.blockT > 0) f.blockT--; }
  // solo se cubre cuando hay una amenaza real (golpe del rival cerca o proyectil en camino): así no camina hacia atrás
  const threat = f.state === 'block' || ((o.state === 'attack' || o.state === 'throwing') && Math.abs(d) < 520) || sim.ents.some(e => e.owner === o.side && !e.dead && Math.abs(e.x - f.x) < 560);
  // el bloqueo lo hace la simulación (canBlock): aquí no se pulsa atrás, así nunca camina hacia atrás
  if (shouldBlock && threat && mode === 'jump') I.up = false;
  return encodeIntent(I);
}
