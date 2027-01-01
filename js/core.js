'use strict';
/* =====================================================================
   PIÑATA BRAWL · core.js
   Utilidades, azar determinista, ajustes guardados, recursos y audio.
   ===================================================================== */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const VERSION = 'GDD-0.1-web.1';

/* ---------- Azar determinista para la simulación (mulberry32) ----------
   La simulación SOLO usa rnd(); los efectos visuales usan Math.random.
   Así, mismas entradas + misma semilla = mismo combate (repeticiones, rollback). */
let RNG_STATE = 1;
function seedRng(s) { RNG_STATE = (s >>> 0) || 1; }
function rnd() {
  RNG_STATE = (RNG_STATE + 0x6D2B79F5) >>> 0;
  let t = RNG_STATE;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/* ---------- Escalado de la ventana a 1280x720 ---------- */
const root = $('#root');
function fit() {
  const vv = window.visualViewport, W = vv ? vv.width : document.documentElement.clientWidth || innerWidth, H = vv ? vv.height : document.documentElement.clientHeight || innerHeight;
  const s = Math.min(W / 1280, H / 720);
  root.style.transform = `scale(${s})`;
  root.style.left = ((W - 1280 * s) / 2) + 'px';
  root.style.top = ((H - 720 * s) / 2) + 'px';
}
addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200)); fit();

/* ---------- Ajustes (se guardan en este navegador) ---------- */
const DEFAULT_KEYS = {   // 6 botones estilo Street Fighter: puños (LP MP HP) y patadas (LK MK HK) + ayudas AUTO (SP, SU)
  p1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
        L: ['KeyY'], M: ['KeyU'], H: ['Space', 'KeyI'], LK: ['KeyH'], MK: ['KeyJ'], HK: [], SP: ['KeyL'], SU: ['KeyP'], SB: ['KeyG'], B: ['KeyO'] },   // estilo Guilty Gear: 2 puños (Y U) · 2 patadas (H J) · SLASH = puño fuerte (Espacio / I) · O = BRAWL (+ L/M/H = patada fuerte…)
  p2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
        L: ['Numpad4'], M: ['Numpad5'], H: ['Numpad6'], LK: ['Numpad1'], MK: ['Numpad2'], HK: [], SP: ['Numpad7'], SU: ['Numpad8'], SB: ['Numpad0'], B: ['Numpad9'] },
};
const DEFAULT_SETTINGS = {
  musicVol: 0.6, sfxVol: 0.8, voiceDuck: 0.4, announcer: true, vibration: true, gfx: 'hd',
  reduceFlash: false, reduceMotion: false, showInputs: true, showData: true,
  // video: sombras (full = con la forma del personaje · simple = mancha bajo los pies · off), anti-aliasing (suavizado de sprites),
  // V-Sync (sincronía con el monitor), contador de FPS y calidad de efectos (high / low)
  shadows: 'full', aa: true, aaSmooth: true, vsync: true, showFps: false, fxq: 'high',
  quality: 'custom', drawFps: 60,   // perfil de calidad (auto/high/mid/low/custom) y veces por segundo que se dibuja la pelea
  ctrl: { p1: 'NORMAL', p2: 'NORMAL' }, ctrlNormal: true, cpuLevel: 2,
  keys: JSON.parse(JSON.stringify(DEFAULT_KEYS)),
};
let SET = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
const AA = () => { try { if (SHADOW_PASS) return false; ctx.imageSmoothingQuality = 'low'; } catch (e) {} return !!SET.aa; };   // 'low' = bilineal (barato); los sprites ya vienen reducidos con alta calidad a casi su tamaño en pantalla   // siluetas de sombra/pies (lienzo de CPU): sin suavizado, mucho más barato   // anti-aliasing de los sprites (apagado = píxel nítido)
/* Niveles de la CPU: 1 a 8 (8 = PRO). Nombre que se muestra en menús. */
const CPU_MAX = 8, CPU_LV = ['', 'FÁCIL', 'NORMAL', 'DIFÍCIL', 'EXPERTO', 'MAESTRO', 'CAMPEÓN', 'LEYENDA', 'PRO'];
const cpuLvName = n => 'LVL ' + n + ' · ' + (typeof tr === 'function' ? tr(CPU_LV[n] || '') : CPU_LV[n]);
const SAVE_KEY = 'pinata_brawl_settings_v2';
function loadSettings() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      SET = Object.assign(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), s);
      SET.keys = Object.assign(JSON.parse(JSON.stringify(DEFAULT_KEYS)), s.keys || {});
      { const k = SET.keys.p1 || {}; if ((k.L || [])[0] === 'KeyU' && (k.LK || [])[0] === 'KeyJ' && (k.SP || [])[0] === 'KeyY') SET.keys.p1 = JSON.parse(JSON.stringify(DEFAULT_KEYS.p1)); }
      if (s.kbv !== 3) { for (const p of ['p1', 'p2']) { const k = SET.keys[p]; if (k) ['H', 'LK', 'MK', 'HK', 'B'].forEach(a => { k[a] = DEFAULT_KEYS[p][a].slice(); }); } }   // 4 botones: las patadas ya no tienen tecla propia (B + L/M/H) y B pasa a la H / Numpad1
      SET.kbv = 3;
      for (const p of ['p1', 'p2']) if (SET.keys[p] && !SET.keys[p].SB) SET.keys[p].SB = DEFAULT_KEYS[p].SB.slice();
      for (const p of ['p1', 'p2']) if (SET.keys[p] && !SET.keys[p].B) { SET.keys[p].B = DEFAULT_KEYS[p].B.slice(); if ((SET.keys[p].SP || [])[0] === SET.keys[p].B[0]) SET.keys[p].SP = DEFAULT_KEYS[p].SP.slice(); }   // BRAWL: tecla nueva; si la O (o el 9 del teclado numérico) la usaba el ESPECIAL AUTO, ese pasa a su tecla nueva
      SET.ctrl = Object.assign({ p1: 'NORMAL', p2: 'NORMAL' }, s.ctrlNormal ? s.ctrl : {});
      if (!s.aaSmooth) SET.aa = true;   // una sola vez: activa el suavizado en ajustes guardados antes
    } else if (window.AndroidPad || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600)) {
      SET.quality = 'auto';   // primera vez en teléfono: la calidad se ajusta sola
    }
  } catch (e) { /* sin almacenamiento: se usan los valores por defecto */ }
}
function saveSettings() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SET)); } catch (e) {} }
loadSettings();

/* ---------- Recursos ---------- */
const IMG = {};
const SRC = {
  hud_final3: 'assets/hud_final_round.webp', fx_dust: 'assets/fx_dust.webp', fx_clawx: 'assets/fx_claw_x.png', fx_claw1: 'assets/fx_claw_1.png', hud_k: 'assets/hud_k.webp', hud_barra: 'assets/hud_barra.webp', hud_barra2: 'assets/hud_barra2.webp', hud_barra3: 'assets/hud_barra3.webp', hud_super_elec: 'assets/hud_super_elec.webp', hud_super_hoja: 'assets/hud_super_hoja.webp', hud_fiesta: 'assets/hud_fiesta.webp', hud_ko: 'assets/hud_ko.webp', hud_nums: 'assets/hud_nums.webp', hud_round1: 'assets/hud_round1.webp', hud_round2: 'assets/hud_round2.webp', hud_dale3: 'assets/hud_dale.webp',   // letreros ROUND 1 / ROUND 2 / DALE DALE DALE
  hud_brawl: 'assets/hud_brawl2.webp',   // letrero BRAWL al empezar la ronda
  fx_counter: 'assets/fx_counter.webp',   // letrero COUNTER detrás de los luchadores
  s_iconF: 'assets/s_iconF.png',   // casilla de Laka Laka: cara del modelo actual
  s_big2: 'assets/s_big.png',   // cara grande de Laka Laka con el modelo actual
  pw_big: 'assets/powl.webp', pw_icon: 'assets/powl.webp',   // POWL (personaje bloqueado)
  g_body: 'assets/g_body.png',y_body: 'assets/y_body.png', yg0_body: 'assets/yg0_body.png', yg0_big: 'assets/yg0_big.png', yg0_icon: 'assets/yg0_icon.png', yg0_cut: 'assets/yg0_cut.png', l_body: 'assets/l_body.png', l_body2: 'assets/l_body2.png', l_body3: 'assets/l_body3.png', l_body4: 'assets/l_body4.png',
  g_big: 'assets/g_big.jpg', g_big_sel: 'assets/g_big_sel.jpg', g_big_sel2: 'assets/g_big_sel2.webp', s_big_sel: 'assets/s_big_sel.webp', k_big_sel: 'assets/k_big_sel.webp', t_big_sel: 'assets/t_big_sel.webp', t_big_sel2: 'assets/t_big_sel2.webp', k_big_sel_r: 'assets/k_big_sel_r.png', k_big_sel2: 'assets/k_big_sel2.png', k_big_sel2_r: 'assets/k_big_sel2_r.png', l_big_sel2: 'assets/l_big_sel2.png', l_big_sel2_r: 'assets/l_big_sel2_r.png', p_big_sel: 'assets/p_big_sel.png', s_big_sel2: 'assets/s_big_sel2.png', l_big_sel: 'assets/l_big_sel.webp',y_big_sel: 'assets/y_big_new.webp', y_big_png: 'assets/y_big_new.webp', hurt_llama1: 'assets/hurt_llama1.webp', hurt_llama2: 'assets/hurt_llama2.webp', hurt_kara1: 'assets/hurt_kara1.webp', hurt_kara2: 'assets/hurt_kara2.webp', hud_wins: 'assets/hud_wins.webp', fx_parry1: 'assets/fx_parry1.webp', fx_parry2: 'assets/fx_parry2.png', k_big_r: 'assets/k_big_r.jpg', y_big: 'assets/y_big_new.webp', l_big: 'assets/l_big.jpg',
  g_icon: 'assets/g_icon2.jpg', y_icon: 'assets/y_icon2.jpg', l_icon: 'assets/l_icon3.jpg', l_big2: 'assets/l_big2.jpg', s_icon: 'assets/s_icon2.jpg', t_body: 'assets/t_body.png', t_big: 'assets/t_big.jpg', t_icon: 'assets/t_icon.jpg', t_cut: 'assets/t_cut.png', t_fx: 'assets/t_fx.png', s_fx: 'assets/s_fx.png', s_cut: 'assets/s_cut.png', s_body: 'assets/s_body.png', k_body: 'assets/k_body.png', k_big: 'assets/k_big.jpg', k_icon: 'assets/k_icon.jpg', l_cut: 'assets/l_cut.png', y_cut: 'assets/y_cut.png', g_cut: 'assets/g_cut.png', k_cut: 'assets/k_cut.png', k_log: 'assets/k_log.png', k_run: 'assets/k_run.png', p_body: 'assets/p_body.png', p_big: 'assets/p_jabaru.webp', p_icon: 'assets/p_icon.jpg', p_cut: 'assets/p_cut.png', k_walk: 'assets/k_walk.png', dokan: 'assets/dokan.png', fx_block2: 'assets/fx_block2.png', fx_sblock: 'assets/fx_sblock.png', fx_shuriken: 'assets/fx_shuriken.png', fx_llama_ball: 'assets/fx_llama_ball.png', fx_hit: 'assets/fx_hit.png', t_rounds: 'assets/t_rounds.png', t_fiesta: 'assets/t_fiesta.png', k_doll: 'assets/k_doll.png', k_seal1: 'assets/k_seal1.png', k_seal2: 'assets/k_seal2.png', k_seal3: 'assets/k_seal3.png', ic_LP: 'assets/ic_LP.png', ic_MP: 'assets/ic_MP.png', ic_HP: 'assets/ic_HP.png', ic_LK: 'assets/ic_LK.png', ic_MK: 'assets/ic_MK.png', ic_HK: 'assets/ic_HK.png', ic_P: 'assets/ic_P.png', ic_K: 'assets/ic_K.png', l_iconM: 'assets/l_iconM.jpg', y_iconM: 'assets/y_iconM_new.jpg', g_iconM: 'assets/g_iconM.jpg', t_iconM: 'assets/t_iconM.jpg', k_iconM: 'assets/k_iconM.jpg', p_iconM: 'assets/p_iconM.jpg', s_iconM: 'assets/s_iconM.jpg', k_bodyL: 'assets/k_bodyL.png', k_bodyR: 'assets/k_bodyR.png', k_walkL: 'assets/k_walkL.png', k_walkR: 'assets/k_walkR.png', k_crouch: 'assets/k_crouch.png', fs_main: 'assets/fs_main.png', st_carnival: 'assets/st_carnival.jpg', st_hall: 'assets/st_hall.jpg', st_parque: 'assets/st_parque.jpg', st_cerezo: 'assets/st_cerezo.jpg', st_parque_off: 'assets/st_parque_off.jpg', st_llamadojo: 'assets/st_llamadojo.webp', st_training: 'assets/st_training.jpg', fs_city: 'assets/fs_city.png', fs_cloud: 'assets/fs_cloud.png', k_blink1: 'assets/k_blink1.png', k_blink2: 'assets/k_blink2.png',
  hud_bar: 'assets/hud_bar.png', hud_mask: 'assets/hud_mask.png', hud_round: 'assets/hud_round.png', hud_final: 'assets/hud_final.png',
  hud_fight: 'assets/hud_fight.png', hud_dale: 'assets/hud_dale.png', hud_super: 'assets/hud_super.png', hud_sbar: 'assets/hud_sbar.png', hud_sbar_mask: 'assets/hud_sbar_mask.png', hud_super_mask: 'assets/hud_super_mask.png',
  vs_logo: 'assets/vs_logo.webp', stage_canyon: 'assets/stage.jpg', candy_sheet: 'assets/candy_sheet.png', candy_bursts: 'assets/candy_bursts.png',
  sel_title: 'assets/sel_title.jpg',
};
function loadImages() {
  return Promise.all(Object.entries(SRC).map(([k, v]) => new Promise(r => {
    const i = new Image(); i.onload = i.onerror = () => r(); i.src = v; IMG[k] = i;
  })));
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- Sonido sintetizado (efectos) ---------- */
let AC = null, SFX_GAIN = null, SYN = null;   // SYN: bus de los sonidos sintetizados (pasa por compresor + un poco de reverb, como un juego de peleas moderno)
function ac() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)(); SFX_GAIN = AC.createGain(); SFX_GAIN.gain.value = SET.sfxVol; SFX_GAIN.connect(AC.destination);
      // bus sintetizado: compresor (pegada) + reverb corta de sala (cuerpo) → volumen de efectos
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .12;
      SYN = AC.createGain(); SYN.gain.value = 1.15; SYN.connect(comp); comp.connect(SFX_GAIN);
      const len = AC.sampleRate * 1.1 | 0, ir = AC.createBuffer(2, len, AC.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const verb = AC.createConvolver(); verb.buffer = ir; const wet = AC.createGain(); wet.gain.value = .16; const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
      SYN.connect(hp); hp.connect(verb); verb.connect(wet); wet.connect(comp);
    } catch (e) {}
  }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}
function setSfxVol(v) { SET.sfxVol = v; if (SFX_GAIN) SFX_GAIN.gain.value = v; }
function tone(f, d, type = 'square', v = .12, slide = 0, delay = 0) {
  const a = ac(); if (!a) return; const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + d);
  let out = o;
  if (type === 'square' || type === 'sawtooth') { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, Math.max(500, f * 2.5)); lp.Q.value = .5; o.connect(lp); out = lp; }
  out.connect(g).connect(SYN || SFX_GAIN); o.start(t); o.stop(t + d + .02);
}
function noise(d, v = .3, fr = 1200, delay = 0, type = 'lowpass') {
  const a = ac(); if (!a) return;
  const len = Math.max(1, a.sampleRate * d | 0), b = a.createBuffer(1, len, a.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < len; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = fr;
  const g = a.createGain(); g.gain.value = v; s.connect(fl).connect(g).connect(SYN || SFX_GAIN); s.start(a.currentTime + delay);
}
/* Piezas de sonido "modernas": golpe grave con caída de tono, ruido con barrido de filtro y brillo metálico (parciales no armónicos) */
function thump(f0, f1, d, v, delay = 0) {
  const a = ac(); if (!a) return; const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + d * .6);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(SYN || SFX_GAIN); o.start(t); o.stop(t + d + .02);
}
function sweep(d, v, f0, f1, q = 1.2, delay = 0, type = 'bandpass') {
  const a = ac(); if (!a) return; const t = a.currentTime + delay;
  const len = Math.max(1, a.sampleRate * d | 0), b = a.createBuffer(1, len, a.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < len; i++) c[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d);
  const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(fl).connect(g).connect(SYN || SFX_GAIN); s.start(t);
}
function shing(f, d, v, delay = 0) {}   // apagado: el 'tin' agudo tipo triángulo/campana ya no suena (antes: parciales 1 · 2,76 · 5,4 · 8,93 en seno)
/* Disparos reales del pistolero: un solo archivo con 19 tiros; se elige uno al azar en cada disparo */
const GUN_OFFS = [[0.0, 0.248], [0.298, 0.248], [0.596, 0.248], [0.894, 0.248], [1.192, 0.55], [1.792, 0.248], [2.09, 0.55], [2.69, 0.248], [2.988, 0.55], [3.588, 0.248], [3.886, 0.55], [4.486, 0.55], [5.086, 0.248], [5.384, 0.55], [5.984, 0.248], [6.282, 0.55], [6.882, 0.248], [7.18, 0.248], [7.478, 0.55]];
let GUN_BUF = null, GUN_LOAD = null;
const SAMPLES = {}, RELOAD_SRC = {};
function reloadSnd(side, ammo, max) {   // audio de recarga: dura 4 s = 6 balas; empieza según las balas que ya tiene
  if (RELOAD_SRC[side]) { try { RELOAD_SRC[side].stop(); } catch (e) {} RELOAD_SRC[side] = null; }
  if (ammo < 0) return; const a = ac(); if (!a) return;
  const S = SAMPLES.sfx_reload; if (!S || !S.buf) { playSample('sfx_reload', 0); return; }
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf; g.gain.value = .9; s.connect(g).connect(SFX_GAIN);
  s.start(a.currentTime, Math.min(S.buf.duration - .1, ammo / (max || 6) * 4)); RELOAD_SRC[side] = s;
}   // efectos grabados (granada: lanzar y explotar)
/* Volumen parejo de las voces grabadas (medido en cada archivo; el archivo no se toca) */
const VOICE_GAIN = { 'vo_round1.ogg': 1.37, 'vo_round2.ogg': 1, 'vo_final.ogg': .93, 'vo_brawl.ogg': .69, 'vo_fiest.ogg': .73, 'vo_ko.ogg': .8, 'vo_win_kara.ogg': 1.6, 'vo_win_llama.ogg': .98,
  'vo_dale1.ogg': .68, 'vo_dale2.ogg': .96, 'vo_dale3.ogg': .98, 'sfx_counter.ogg': 2.1, 'sfx_katsu': .63 };
/* DALE, DALE, DALE: las tres grabaciones una encima de otra (cada una entra un poco después), con el público de fondo */
const DALE_GAP = .4;   // segundos entre la entrada de un dale y el siguiente
let DALE_SRC = [], DALE_ID = 0;
function daleStop() { DALE_ID++; for (const s of DALE_SRC) try { s.stop(); } catch (e) {} DALE_SRC = []; }
function daleVoz() {
  daleStop(); const a = ac(); if (!a) return; const id = DALE_ID, names = [1, 2, 3].map(n => 'vo_dale' + n + '.ogg');
  names.forEach(n => playSample(n, 0));
  Promise.all(names.map(n => SAMPLES[n].buf || SAMPLES[n].load)).then(() => {
    if (id !== DALE_ID) return; let t = a.currentTime, total = 0;
    for (const n of names) { const b = SAMPLES[n] && SAMPLES[n].buf; if (!b) continue; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = VOICE_GAIN[n]; s.connect(g).connect(SFX_GAIN); s.start(t); total = Math.max(total, t - a.currentTime + b.duration); t += DALE_GAP; DALE_SRC.push(s); }
    voiceDuck(total);
  });
}
function playSample(name, vol = 1, fallback) {
  const a = ac(); if (!a) return; const S = SAMPLES[name] || (SAMPLES[name] = { buf: null, load: null });
  if (!S.buf) { if (!S.load) S.load = fetch('assets/' + name + (name.includes('.') ? '' : '.mp3')).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => a.decodeAudioData(b, res, rej))).then(b => (S.buf = b)).catch(() => { S.load = null; }); if (fallback) fallback(); return; }
  if (vol > 0) voiceDuck(Math.min(4, S.buf.duration));
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf; s.playbackRate.value = name.startsWith('sfx_seal') ? 1 : .96 + Math.random() * .08; g.gain.value = vol * (VOICE_GAIN[name] || 1); s.connect(g).connect(SFX_GAIN); s.start();
}
/* GOLPES: 4 sonidos del usuario (cartón grave). Se alternan sin repetir el anterior; la fuerza cambia volumen y tono.
   No bajan la música (no pasan por voiceDuck). Mientras cargan suena el golpe sintetizado de antes. */
const HIT_SFX = ['sfx_hit1', 'sfx_hit2', 'sfx_hit3', 'sfx_hit4']; let hitLast = -1;
function playHit(str, kick, combo) {
  const a = ac(); if (!a) return;
  if (!HIT_SFX.every(n => SAMPLES[n] && SAMPLES[n].buf)) { HIT_SFX.forEach(n => { if (!SAMPLES[n] || !SAMPLES[n].load) playSample(n, 0); }); SFX.hitV(str, kick, combo); return; }
  let i = Math.random() * HIT_SFX.length | 0; if (i === hitLast) i = (i + 1) % HIT_SFX.length; hitLast = i;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = SAMPLES[HIT_SFX[i]].buf;
  const rate = (str === 'L' ? 1.12 : str === 'M' ? 1 : .9) * (kick ? .95 : 1) * (1 + Math.min(.1, (combo || 0) * .015)) * (.97 + Math.random() * .06);
  s.playbackRate.value = rate; g.gain.value = str === 'L' ? .6 : str === 'M' ? .8 : 1; s.connect(g).connect(SFX_GAIN); s.start();
}
/* Efecto suelto del usuario (sin bajar la música); si aún no cargó, usa el de respaldo */
function playFx(name, vol = 1, rate = 1, fallback) {
  const a = ac(); if (!a) return; const S = SAMPLES[name];
  if (!S || !S.buf) { if (!S || !S.load) playSample(name, 0); if (fallback) fallback(); return; }
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(SFX_GAIN); s.start();
}
/* BLOQUEO: sonido del usuario (sin bajar la música). Golpes fuertes y especiales suenan más graves y altos. */
function playBlock(big) {
  const a = ac(); if (!a) return; const S = SAMPLES.sfx_block;
  if (!S || !S.buf) { if (!S || !S.load) playSample('sfx_block', 0); SFX.block(); return; }
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf;
  s.playbackRate.value = (big ? .92 : 1.04) * (.97 + Math.random() * .06); g.gain.value = big ? 1 : .8; s.connect(g).connect(SFX_GAIN); s.start();
}
/* Voz por megáfono a lo lejos (estadio): recorte suave de graves/agudos, bocina, un poco de saturación, eco y reverberación */
let MEGA_IR = null;
function megaphone(name, vol = 1) {
  const a = ac(), S = SAMPLES[name]; if (!a || !S || !S.buf) return false;
  if (!MEGA_IR) {
    const n = (a.sampleRate * 1.8) | 0; MEGA_IR = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = MEGA_IR.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  }
  const flt = (type, f, q, g) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; if (g) x.gain.value = g; return x; };
  const amp = v => { const x = a.createGain(); x.gain.value = v; return x; };
  const s = a.createBufferSource(); s.buffer = S.buf;
  const shaper = a.createWaveShaper(), curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 1.8) / Math.tanh(1.8);
  shaper.curve = curve; shaper.oversample = '4x';
  const horn = s.connect(flt('highpass', 380, .7)).connect(flt('peaking', 1700, 1, 6)).connect(flt('lowpass', 5200, .7)).connect(shaper);
  const out = amp(vol * (VOICE_GAIN[name] || 1)); out.connect(SFX_GAIN);
  horn.connect(amp(.62)).connect(out);
  const dl = a.createDelay(1), fb = amp(.28); dl.delayTime.value = .19;
  horn.connect(dl); dl.connect(flt('lowpass', 3000)).connect(fb).connect(dl); dl.connect(amp(.3)).connect(out);
  const rev = a.createConvolver(); rev.buffer = MEGA_IR; horn.connect(rev).connect(amp(.32)).connect(out);
  voiceDuck(Math.min(4, S.buf.duration)); s.start(); return true;
}
/* Público festivo del título por unos instantes (BRAWL, fin de ronda, FIESTALITY): entra y sale con fundido */
let SWELL = null;
function crowdHush(fade = .8) {
  if (!SWELL) return; const a = ac(), { s, g } = SWELL, t = a.currentTime; SWELL = null;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); s.stop(t + fade + .05);
}
function crowdSwell(vol = .45, dur = 4, fade = 1.2) {   // fade: segundos que tarda en apagarse al final
  const a = ac(), S = SAMPLES['music_crowd.wav']; if (!a) return;
  if (!S || !S.buf) { if (!S || !S.load) playSample('music_crowd.wav', 0); const L = SAMPLES['music_crowd.wav'] && SAMPLES['music_crowd.wav'].load; if (L) { const t0 = a.currentTime; L.then(() => { const left = dur - (a.currentTime - t0); if (left > .8) crowdSwell(vol, left, Math.min(fade, left - .3)); }); } return; }   // si aún carga, entra en cuanto esté
  if (SWELL) {   // ya suena: sube o sigue sin cortar el bucle
    const { s, g } = SWELL, t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(vol, t + .25); g.gain.setValueAtTime(vol, t + Math.max(.3, dur - fade)); g.gain.linearRampToValueAtTime(0, t + dur);
    try { s.stop(t + dur + .1); } catch (e) {} return;
  }
  const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime; s.buffer = S.buf; s.loop = true;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .25); g.gain.setValueAtTime(vol, t + Math.max(.3, dur - fade)); g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(g).connect(SFX_GAIN); s.start(); s.stop(t + dur + .1); SWELL = { s, g };
}
function gunShot() {
  const a = ac(); if (!a) return;
  if (!GUN_BUF) { if (!GUN_LOAD) GUN_LOAD = fetch('assets/sfx_gun.mp3').then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => a.decodeAudioData(b, res, rej))).then(b => (GUN_BUF = b)).catch(() => { GUN_LOAD = null; }); tone(900, .06, 'square', .08, .3); noise(.12, .5, 2600); return; }
  const [o, d] = GUN_OFFS[(Math.random() * GUN_OFFS.length) | 0], s = a.createBufferSource(), g = a.createGain();
  s.buffer = GUN_BUF; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = .9; s.connect(g).connect(SFX_GAIN); s.start(a.currentTime, o, d);
}
/* Silbato de árbitro: dos tonos casi iguales con trino rápido (la bolita) y soplido */
function whistle(f, d, delay = 0) {
  const a = ac(); if (!a) return; const t = a.currentTime + delay;
  const g = a.createGain(); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.13, t + .015); g.gain.setValueAtTime(.13, t + d * .75); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(SFX_GAIN);
  const lfo = a.createOscillator(), depth = a.createGain(); lfo.frequency.value = 34; depth.gain.value = f * .05; lfo.connect(depth); lfo.start(t); lfo.stop(t + d + .02);
  for (const [k, type] of [[1, 'sine'], [1.035, 'triangle']]) { const o = a.createOscillator(); o.type = type; o.frequency.value = f * k; depth.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d + .02); }
  noise(d, .07, f * 2, delay, 'bandpass');
}
// Impactos de cartón, choques de dulces, papel rasgado, envoltorios… (GDD §13)
const MENU_MOVE_VOL = 2.4;   // sfx_menu_move.mp3 (menu_navegation_figh_#2)
const MENU_OK_VOL = 1;   // sfx_menu_ok.mp3 (A_short,_punchy_elec_#3; el anterior está en assets/_bak_sfx)
const MENU_BACK_VOL = 1;   // sfx_menu_back.mp3 (Futuristic_electroni_#4)
try { setTimeout(() => { playSample('sfx_menu_move', 0); playSample('sfx_menu_ok.mp3?v=2', 0); playSample('sfx_press.mp3', 0); playSample('sfx_title_laugh.mp3', 0); playSample('sfx_vs_drop.mp3?v=2', 0); playSample('sfx_super_launch.mp3', 0); playSample('sfx_minty_claw.mp3', 0); playSample('sfx_heavy_hit.mp3', 0); playSample('sfx_menu_back', 0); playSample('vo_select.ogg?v=2', 0); }, 0); } catch (e) {}
let MOVE_MUTE = 0;   // tras ACEPTAR, el sonido de navegar calla un momento (al abrir un submenú bajo el ratón sonaban los dos mezclados)
const SFX = {
  move: () => performance.now() < MOVE_MUTE ? 0 : playFx('sfx_menu_move', MENU_MOVE_VOL, 1, () => { tone(620, .045, 'sine', .055); tone(930, .06, 'sine', .035, 0, .03); }),   // menú: sonido del usuario (mientras carga, la gotita de antes)
  confirm: () => (MOVE_MUTE = performance.now() + 450, 0) || playFx('sfx_menu_ok.mp3?v=2', MENU_OK_VOL, 1, () => { tone(880, .06, 'triangle', .09); tone(1320, .09, 'triangle', .09, 0, .055); tone(1760, .16, 'sine', .06, 0, .11); noise(.03, .06, 8000, 0, 'highpass'); }),   // aceptar: sonido del usuario (mientras carga, el de antes)
  back: () => playFx('sfx_menu_back', MENU_BACK_VOL, 1, () => { tone(1180, .05, 'triangle', .08); tone(740, .09, 'triangle', .08, 0, .045); }),   // atrás: sonido del usuario (mientras carga, el de antes)
  deny: () => { thump(140, 90, .16, .35); sweep(.12, .12, 900, 400, 2); },
  laugh: () => playFx('sfx_title_laugh.mp3', 1, 1, () => {}),
  vsDrop: () => playFx('sfx_vs_drop.mp3?v=2', 1, 1, () => SFX.hitH()),   // cuando cae el VS del face off   // risa de la portada al pulsar
  press: () => (MOVE_MUTE = performance.now() + 450, 0) || playFx('sfx_press.mp3', MENU_OK_VOL, 1, () => SFX.start()),   // PRESS ANY BUTTON en la portada
  start: () => { sweep(.5, .22, 300, 4200, 1.4); thump(90, 40, .6, .7, .42); shing(880, .7, .12, .42); },
  whoosh: () => sweep(.18, .22, 600, 3800, 1.6),
  jump: () => sweep(.14, .1, 500, 1800, 2),
  land: () => { thump(110, 45, .12, .45); noise(.06, .12, 700); },
  dash: () => { sweep(.2, .2, 2600, 500, 1.4); thump(80, 50, .1, .2); },
  hitL: () => { noise(.1, .35, 1600); thump(190, 70, .09, .45); noise(.02, .18, 7000, 0, 'highpass'); },                       // cartón ligero
  hitM: () => { noise(.14, .45, 2000); thump(160, 55, .14, .6); noise(.03, .22, 6500, 0, 'highpass'); },
  hitH: () => { noise(.2, .55, 2400); thump(140, 38, .3, .9); noise(.04, .3, 6000, 0, 'highpass'); sweep(.25, .14, 3000, 600, 1, .02); }, // + papel rasgado
  /* Impacto en combate: la misma base de cartón (ruido grave + golpe sordo) pero cada golpe suena distinto:
     tono al azar, patadas más graves y largas que los puños, 3 capas alternas (toc de madera, cartón que cruje,
     golpe seco) y el combo sube un poco el tono golpe a golpe. */
  hitV: (str, kick, combo) => {
    const p = (.9 + Math.random() * .2) * (1 + Math.min(.12, (combo || 0) * .02)), k = kick ? .8 : 1, v = Math.random() * 3 | 0;
    const S = str === 'L' ? [.12, .4, 1400, 170, .09, .3] : str === 'M' ? [.16, .5, 1800, 140, .13, .4] : [.22, .6, 2600, 110, .2, .5];
    noise(S[0] * (kick ? 1.2 : 1), S[1], S[2] * p * k);
    thump(S[3] * 1.3 * p * k, S[3] * .4 * p * k, S[4] * (kick ? 1.3 : 1.1), S[5] * 1.3); noise(.025, .16, 6500 * p, 0, 'highpass');
    if (v === 0) tone(900 * p * k, .04, 'triangle', .06, .6, .005);
    else if (v === 1) noise(.06, .14, 3200 * p, .01, 'bandpass');
    else thump(240 * p * k, 90 * p * k, .07, .2);
    if (str === 'M') tone(1500 * p, .05, 'triangle', .05, 1.4, .02);
    if (str === 'H') noise(.25, .25, 5000 * p, .02, 'highpass');   // papel rasgado
  },
  block: () => { const p = .92 + Math.random() * .16; noise(.07, .25, 4200 * p, 0, 'highpass'); tone(950 * p, .05, 'triangle', .08); },       // clac de dulce duro
  parry: low => { tone(low ? 1100 : 1400, .08, 'triangle', .1); tone(low ? 1650 : 2100, .14, 'sine', .08, 0, .04); noise(.05, .15, 6000, 0, 'highpass'); },   // SUGAR COUNTER / GUARD: campanita de caramelo
  // FIESTALITY: cada ficha del comando es un silbatazo grave, que sube un poco con cada ficha
  fsNote: (i, n) => {
    const f = 330 * Math.pow(1.09, Math.min(i, 6));
    whistle(f, .2);
    if (i >= n - 1) { whistle(f * 1.06, .16, .22); whistle(f * 1.12, .6, .42); }   // silbatazo final: corto-corto-largo
  },
  grab: () => { noise(.09, .3, 900); thump(150, 60, .14, .5); sweep(.1, .12, 1800, 700, 2); },
  tech: () => { shing(1100, .3, .1); thump(120, 60, .1, .3); },
  counter: () => { thump(120, 35, .4, .8); shing(1250, .55, .14, .01); sweep(.35, .18, 5000, 900, 1.2); },
  proj: () => { sweep(.3, .2, 400, 3000, 3); thump(160, 70, .12, .25); },
  wrapper: () => noise(.18, .2, 6000, 0, 'highpass'),                                           // envoltorio
  candy: () => tone(1500 + Math.random() * 900, .05, 'sine', .04, 1.4),
  superFx: () => { sweep(.55, .28, 200, 6000, 1.8); thump(70, 30, .9, .8, .05); shing(660, 1, .12, .05); tone(110, .9, 'sawtooth', .1, 2, .05); },
  ko: () => { thump(110, 28, 1.2, 1); noise(.7, .4, 700); sweep(.9, .2, 4000, 200, 1); shing(440, 1.2, .1, .02); },
  boom: () => { noise(1.2, .7, 900); tone(90, 1, 'sine', .5, .3); for (let i = 0; i < 10; i++) tone(1200 + Math.random() * 1500, .08, 'sine', .05, 1.3, .15 + i * .06); },
  dale: () => [0, .18, .36].forEach(d => { thump(140, 60, .14, .5, d); sweep(.12, .14, 900, 3000, 2, d); }),
  ok: () => { shing(880, .35, .1); thump(130, 60, .12, .3); },
};

/* ---------- Música (pistas normalizadas al mismo volumen) ---------- */
const TRACKS = {};
const TRACK_SRC = { story: 'assets/music_clear.mp3', clear: 'assets/music_clear.mp3', crowd: 'assets/music_crowd.wav', title: 'assets/music_title.mp3', select: 'assets/music_select.mp3', fight: 'assets/music_fight.mp3', plaza: 'assets/music_plaza.mp3', insulin: 'assets/music_insulin2.mp3', carnival: 'assets/music_carnival2.mp3', factory: 'assets/music_factory.mp3', llamadojo: 'assets/music_llamadojo.mp3', menu: 'assets/music_menu.mp3' };   // menu: DBZ Ultimate Tenkaichi - Anything Is Possible (provisional, pantalla de título y menú principal)   // llamadojo: Fighter's Destiny 2 - The Great Wall (provisional)   // provisionales (insulin2 = Turnabout Mode)   // insulin: PRUEBA (suena en MODO INSULIN)
const TRACK_GAIN = { story: .3, clear: .3, insulin: .38, carnival: .37, factory: .49, llamadojo: .51, menu: .37, select: .37 };   // select: RMS .200 (DBZ Ultimate Tenkaichi - The Warrior, provisional)   // menu: RMS .204   // llamadojo: RMS .147   // RMS medido: insulin .196, carnival .149, factory .153 → al nivel del resto (~.075)   // la pista INSULIN suena ~2,4× más fuerte que las demás (RMS .18 vs .075): se baja al mismo nivel
const tg = k => TRACK_GAIN[k] || 1;   // story: Dragon Ball Raging Blast 2 - Nose to Tail (modo HISTORIA, RMS .366 → .21)
const LAZY_TRACKS = ['story', 'clear', 'insulin', 'carnival', 'factory'];   // pistas grandes: se descargan al pedirlas (no todas a la vez al abrir el juego)
for (const k in TRACK_SRC) { const a = new Audio(TRACK_SRC[k]); a.loop = true; a.preload = LAZY_TRACKS.includes(k) ? 'none' : 'auto'; a.volume = SET.musicVol * tg(k); TRACKS[k] = a; }
let curTrack = null, audioLocked = false, musicDuck = 1;
/* Público del título: se reproduce con Web Audio en bucle exacto (sin ningún silencio entre vueltas) */
const CROWD = { buf: null, src: null, gain: null, loading: null };
function crowdLoad() {
  if (CROWD.loading) return CROWD.loading;
  if (!ac()) return Promise.reject(new Error('sin audio'));
  CROWD.loading = fetch(TRACK_SRC.crowd).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => AC.decodeAudioData(b, res, rej))).then(buf => (CROWD.buf = crowdSeamless(buf)));
  CROWD.loading.catch(() => { CROWD.loading = null; });
  return CROWD.loading;
}
/* El final se funde con el principio (0,4 s, potencia constante): al repetirse no hay salto, clic ni silencio */
function crowdSeamless(buf) {
  const sr = buf.sampleRate, X = Math.min(Math.round(sr * .4), buf.length >> 2), N = buf.length - X;
  const out = AC.createBuffer(buf.numberOfChannels, N, sr);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const a = buf.getChannelData(ch), o = out.getChannelData(ch);
    o.set(a.subarray(0, N));
    for (let i = 0; i < X; i++) { const t = i / X; o[i] = a[i] * Math.sin(t * Math.PI / 2) + a[N + i] * Math.cos(t * Math.PI / 2); }
  }
  return out;
}
function crowdStop() { if (CROWD.src) { try { CROWD.src.stop(); } catch (e) {} CROWD.src.disconnect(); CROWD.src = null; } }
function crowdPlay() {
  return crowdLoad().then(() => {
    if (curTrack !== 'crowd') return;
    const running = () => AC.state === 'running';
    const wait = running() ? Promise.resolve() : Promise.race([AC.resume(), new Promise(r => setTimeout(r, 250))]);
    return wait.then(() => {
      if (!running()) throw new Error('audio bloqueado');
      if (curTrack !== 'crowd' || CROWD.src) return;
      if (!CROWD.gain) { CROWD.gain = AC.createGain(); CROWD.gain.connect(AC.destination); }
      CROWD.gain.gain.value = SET.musicVol * musicDuck;
      const src = AC.createBufferSource(); src.buffer = CROWD.buf; src.loop = true; src.connect(CROWD.gain); src.start(); CROWD.src = src;
      src.onended = () => { if (CROWD.src === src) { CROWD.src = null; if (curTrack === 'crowd') crowdPlay().catch(() => {}); } };   // si algo lo corta, vuelve solo
      if (!AC.onstatechange) AC.onstatechange = () => { if (AC.state === 'running' && curTrack === 'crowd' && !CROWD.src) crowdPlay().catch(() => {}); };   // al volver el audio (pestaña, auriculares…)
    });
  });
}
function setTrack(n, restart = true) {
  const changed = n !== curTrack; curTrack = n;
  for (const k in TRACKS) if (k !== n || n === 'crowd') TRACKS[k].pause();
  if (n !== 'crowd') crowdStop();
  if (!n || SET.musicVol <= 0) { crowdStop(); return Promise.resolve(); }
  if (n === 'crowd') return crowdPlay().catch(e => {
    if (/bloqueado/.test(e.message)) throw e;
    const a = TRACKS.crowd; a.volume = SET.musicVol * musicDuck; return a.play();   // respaldo si Web Audio no puede cargar el archivo
  });
  const a = TRACKS[n]; a.volume = SET.musicVol * musicDuck * tg(n);
  if (a.error) a.load();   // si la descarga falló (varias pistas grandes a la vez), se reintenta al pedirla
  if (changed && restart) a.currentTime = 0;
  const p = a.play(); return p ? p : Promise.resolve();
}
function setMusicVol(v) { SET.musicVol = v; for (const k in TRACKS) TRACKS[k].volume = v * musicDuck * tg(k); if (CROWD.gain) CROWD.gain.gain.value = v * musicDuck; if (v > 0 && curTrack) setTrack(curTrack, false).catch(() => {}); else if (v <= 0) crowdStop(); }
function duckMusic(f) { musicDuck = f; applyMusicVol(); }
/* La música baja sola mientras suenan movimientos y frases de los personajes (nivel en Opciones > MÚSICA BAJO VOCES) */
let voiceDuckUntil = 0, voiceDuckT = null;
function applyMusicVol() {
  const vd = performance.now() < voiceDuckUntil ? (SET.voiceDuck == null ? .4 : SET.voiceDuck) : 1, v = SET.musicVol * musicDuck * vd;
  for (const k in TRACKS) TRACKS[k].volume = v * tg(k); if (CROWD.gain) CROWD.gain.gain.value = v;
}
function voiceDuck(sec) {
  if ((SET.voiceDuck == null ? .4 : SET.voiceDuck) >= 1) return;
  voiceDuckUntil = Math.max(voiceDuckUntil, performance.now() + sec * 1000 + 150); applyMusicVol();
  clearTimeout(voiceDuckT); voiceDuckT = setTimeout(applyMusicVol, voiceDuckUntil - performance.now() + 20);
}

/* ---------- Anunciador (voz del navegador, en inglés como el guion del GDD) ---------- */
let VOICE = null, VOICE_ES = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    VOICE_ES = vs.find(v => /^es[-_](MX|US|419)/i.test(v.lang) && /male|jorge|diego|pablo|raul|carlos|juan/i.test(v.name)) || vs.find(v => /^es[-_](MX|US|419)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
    VOICE = vs.find(v => /en-US/i.test(v.lang) && /male|david|guy|daniel|alex/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null;
  } catch (e) {}
}
try { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); } catch (e) {}
/* El narrador habla siempre en español: los avisos del guion (en inglés) se traducen aquí */
const ANN_ES = { 'Brawl!': '¡Pelea!', 'Round one!': '¡Ronda uno!', 'Round two!': '¡Ronda dos!', 'Final round!': '¡Ronda final!', 'K.O.!': '¡Nocaut!', 'Fiestality!': '¡Fiestalidad!',
  'Time up!': '¡Se acabó el tiempo!', 'Perfect!': '¡Perfecto!', 'PERFECT': '¡Perfecto!', 'Draw!': '¡Empate!', 'Draw game!': '¡Empate!', 'Great!': '¡Muy bien!', 'Tutorial complete!': '¡Tutorial completo!', 'Piñata Brawl!': '¡Piñata Brawl!' };
/* Voz del narrador: japonés */
const ANN_JA = { 'Brawl!': 'ファイト!', 'Round one!': 'ラウンド ワン!', 'Round two!': 'ラウンド ツー!', 'Final round!': 'ファイナル ラウンド!', 'K.O.!': 'ケーオー!', 'Fiestality!': 'フィエスタリティ!',
  'Time up!': 'タイム アップ!', 'Perfect!': 'パーフェクト!', 'PERFECT': 'パーフェクト!', 'Draw!': 'ひきわけ!', 'Draw game!': 'ひきわけ!', 'Great!': 'すばらしい!', 'Tutorial complete!': 'チュートリアル かんりょう!', 'Piñata Brawl!': 'ピニャータ ブロウル!', '¡Dale, dale, dale!': 'やれ、やれ、やれ!' };
const NAME_JA = { llamato: 'ラマート', yogetta: 'ヨゲッタ', 'gator eight': 'ゲイター エイト', minty: 'ミンティ', karameru: 'カラメル', 'oinkers': 'オインカーズ' };
let VOICE_JA = null;
function pickVoiceJa() { try { const vs = speechSynthesis.getVoices(); VOICE_JA = vs.find(v => /^ja/i.test(v.lang) && /male|ichiro|keita|otoya|takumi/i.test(v.name)) || vs.find(v => /^ja/i.test(v.lang)) || null; } catch (e) {} }
try { const pv = speechSynthesis.onvoiceschanged; speechSynthesis.onvoiceschanged = () => { if (pv) pv(); pickVoiceJa(); }; pickVoiceJa(); } catch (e) {}
function announce(text, lang) {   // el aviso se dice en japonés
  if (!SET.announcer) return;
  text = String(text); const win = /^(.*) wins!$/.exec(text);
  if (ANN_JA[text]) text = ANN_JA[text]; else if (win) text = (NAME_JA[win[1]] || win[1]) + ' の しょうり!'; lang = 'ja';
  // app de Android: el WebView no trae voz, así que habla el TextToSpeech del teléfono
  if (window.AndroidTTS) { try { voiceDuck(1.4); window.AndroidTTS.speak(String(text), Math.min(1, SET.sfxVol + .1)); setTimeout(() => voiceDuck(.1), 1400); } catch (e) {} return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    if (lang === 'ja') { if (VOICE_JA) u.voice = VOICE_JA; u.lang = VOICE_JA ? VOICE_JA.lang : 'ja-JP'; u.rate = 1.05; u.pitch = .75; }
    else if (lang === 'es') { if (VOICE_ES) u.voice = VOICE_ES; u.lang = VOICE_ES ? VOICE_ES.lang : 'es-MX'; u.rate = 1.12; u.pitch = .8; }
    else { if (VOICE) u.voice = VOICE; u.lang = 'en-US'; u.rate = 1.08; u.pitch = .85; }
    u.volume = Math.min(1, SET.sfxVol + .1);   // u.volume = Math.min(1, SET.sfxVol + .1);
    voiceDuck(1.4); u.onend = () => voiceDuck(.1);
    speechSynthesis.speak(u);   // se encolan en orden (dos avisos seguidos se oyen uno tras otro)
  } catch (e) {}
}

/* ---------- Destello de pantalla ---------- */
function flash() {
  if (SET.reduceFlash) return;
  const f = $('#flash'); f.classList.add('go'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('go')));
}

/* ---------- Huella (hash) de estado para comprobar determinismo ---------- */
function fnv(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/* VOZ DE PRESENTADOR POR MEGÁFONO: la grabación del autor sin tocar; el efecto se aplica al sonar
   (banda estrecha de bocina, saturación, compresión y eco de estadio). */
function playAnnouncer(name, vol = 1) {
  const a = ac(); if (!a) return; const S = SAMPLES[name];
  if (!S || !S.buf) { playSample(name, 0); if (SAMPLES[name].load) SAMPLES[name].load.then(() => { if (SAMPLES[name].buf) playAnnouncer(name, vol); }); return; }
  const g = v => { const n = a.createGain(); n.gain.value = v; return n; };
  const f = (type, freq, q, db) => { const n = a.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; if (db) n.gain.value = db; return n; };
  const src = a.createBufferSource(); src.buffer = S.buf; src.playbackRate.value = .96;
  const drive = a.createWaveShaper(), curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 3.2);
  drive.curve = curve; drive.oversample = '2x';
  const comp = a.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .18;
  const out = g(.62 * vol);
  [src, f('highpass', 380, .8), f('highpass', 300, .7), f('peaking', 1900, 1.1, 9), drive, f('lowpass', 4200, .8), comp, out].reduce((x, y) => (x.connect(y), y));
  out.connect(SFX_GAIN);
  const d = a.createDelay(1), fb = g(.34), wet = g(.4);   // eco que rebota en el estadio
  d.delayTime.value = .17; out.connect(d); d.connect(f('lowpass', 2600, .7)).connect(fb).connect(d); d.connect(wet).connect(SFX_GAIN);
  src.start(); voiceDuck(Math.min(4, S.buf.duration + .4));
}

/* Zarpazo de Minty: un solo corte del archivo del autor por garrazo (el archivo trae una ráfaga; se toca un trozo cada vez, sin que siga sonando) */
const CLAW_SLICES = [[0, .33], [.33, .33], [.66, .36], [1.05, .32], [2.04, .36], [2.41, .36]];
let CLAW_I = 0;
function playClaw(vol = 1) {
  const a = ac(), S = SAMPLES['sfx_minty_claw.mp3']; if (!a) return; if (!S || !S.buf) { playSample('sfx_minty_claw.mp3', 0); return SFX.whoosh(); }
  const [o, d] = CLAW_SLICES[CLAW_I++ % CLAW_SLICES.length], t = a.currentTime;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf; s.playbackRate.value = .97 + Math.random() * .06;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol, t + d - .05); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(g).connect(SFX_GAIN); s.start(t, o, d + .01);
}

/* Puño y patada fuertes: un golpe del archivo del autor, recortado para que no siga sonando */
function playHeavy(vol = 1) {
  const a = ac(), S = SAMPLES['sfx_heavy_hit.mp3']; if (!a) return false; if (!S || !S.buf) { playSample('sfx_heavy_hit.mp3', 0); return false; }
  const t = a.currentTime, d = .5, s = a.createBufferSource(), g = a.createGain(); s.buffer = S.buf; s.playbackRate.value = .97 + Math.random() * .06;
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d - .16); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(g).connect(SFX_GAIN); s.start(t, 0, d + .01); return true;
}
