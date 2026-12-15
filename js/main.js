'use strict';
/* =====================================================================
   PIÑATA BRAWL · main.js — Flujo del juego (GDD §11, §15, §19):
   logo → título → menú → selección → control → escenario → VS → combate →
   resultados (revancha / cambiar / repetición) · arcade · entrenamiento ·
   tutorial · opciones · créditos.
   ===================================================================== */
let scene = 'loading', lockT = 0;
{ const v = document.getElementById('selVid'); if (v) { v.loop = true; const go = () => { if (scene === 'select' && !document.hidden && (v.paused || v.ended)) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); } }; v.addEventListener('ended', go); setInterval(go, 1000); } }
function show(id) { if (id === 'title') { const t = document.getElementById('title'); if (t) t.classList.remove('eyeOn'); const bo = document.getElementById('homeBolt'); if (bo) bo.classList.remove('on'); } /* el rayo de HISTORIA se queda hasta volver a la portada */ $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); scene = id; lockT = 6; { const v = $('#selVid'); if (v) { if (id !== 'select') v.pause(); else if (v.paused) v.play().catch(() => {}); } } if (typeof rankClose === 'function') { rankClose(); rankSync(); } if (id === 'panel' && curTrack === 'select') setTrack('menu').catch(() => {}); { const b = $('#btnBar'), h = b && $(id === 'sides' ? '#sides' : '#panel'); if (h && b.parentNode !== h) h.appendChild(b); } $('#root').classList.toggle('menuback', ['panel', 'select', 'ctrl', 'arts', 'stages'].includes(id)); homeArtSync(); }
/* Fondo del menú principal: el video solo corre mientras se ve (al doble de velocidad: 60 fps × 2 = 120 cuadros por segundo) */
function homeArtSync() {
  const v = $('#homeVid'), p = $('#panel'); if (!v || !p) return;
  const on = scene === 'panel' && p.classList.contains('home');
  if (on) { v.defaultPlaybackRate = 1; v.playbackRate = 1; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
}
function homeArtPick(L) {   // menú principal: siempre Karameru y Minty (las otras imágenes quedan sin usar)
  const a = $('#homeArc'), b = $('#homeVs'), c = $('#homeLl'); if (!a || !b || !c || !$('#panel').classList.contains('home') || L.box !== $('#panel .items')) return;
  { const k = $('#homeK'), t = $('#homeT'); try { if (k && !k.src && typeof idleSelURL === 'function') k.src = idleSelURL('kara', 1) || pixURL('kara'); if (t && !t.src) t.src = pixURL('kat'); } catch (e) {} }   // personajes del menú: sprites con fondo transparente
  { const st = $('#homeStory'), bo = $('#homeBolt'); if (STORY_IN) { if (st) st.classList.add('on'); if (bo) bo.classList.add('on'); } else { const main = PANEL_TITLE === 'PIÑATA BRAWL'; if (st) st.classList.toggle('on', main && L.idx === 1); if (bo && !BOLT_T && (!main || L.idx !== 1)) bo.classList.remove('on'); } }   // el rayo solo vive dentro de HISTORIA y sus submenús   // HISTORIA: imagen oscura
  const art = 'vs'; a.classList.toggle('on', art === 'arc'); b.classList.toggle('on', art === 'vs'); c.classList.toggle('on', art === 'llama');
}
const PLAYABLE = Object.keys(CHARS).filter(k => CHARS[k].playable);
const SRCX = k => { if (SRC[k]) return SRC[k]; const c = IMG[k]; if (!c || !c.toDataURL) return ''; try { return c._url || (c._url = c.toDataURL()); } catch (e) { return SRC.s_icon; } };

/* Configuración de la partida en curso */
const G = { recSlots: [null, null, null, null, null], playOn: [false, false, false, false, false],
  mode: 'versus', vsHuman: true,
  p1: { id: 'llama', ctrl: 'AUTO' }, p2: { id: 'yogetta', ctrl: 'AUTO', cpu: false, level: 2 },
  stage: 'carnival', tset: { dummy: 'stand', block: 'none', refill: true, meter: 'inf', boxes: false, reset: 'center' },
  arc: null,
};
const MODE_NAME = { story: 'HISTORIA', arcade: 'ARCADE', versus: 'VERSUS', cpu: 'VERSUS CPU', training: 'ENTRENAMIENTO', fiesta: 'PRÁCTICA FIESTALITY', tutorial: 'TUTORIAL', cpucpu: 'CPU VS CPU', online: 'ONLINE' };

/* =====================================================================
   LISTAS DE MENÚ (sirven para menú, opciones, pausa y resultados)
   item: { label, value()?, act()?, adj(d)?, desc?, dis? }
   ===================================================================== */
function mkList(box, descEl, items, back, small) {
  const L = { box, descEl, items, back, small, idx: 0 };
  while (L.items[L.idx] && L.items[L.idx].dis) L.idx++;
  listRender(L); return L;
}
function listRender(L) {
  if (L._r) { const p0 = L.box.querySelector('.it'); if (p0) L.sty = p0.style.cssText; } L._r = true;   // conserva el tamaño de letra al navegar
  L.box.innerHTML = '';
  L.items.forEach((it, i) => {
    const d = document.createElement('div');
    if (L.sty) d.style.cssText = L.sty;
    d.className = 'it' + (L.small ? ' small' : '') + (i === L.idx ? ' sel' : '') + (i === L.shown && i !== L.idx ? ' was' : '') + (it.dis ? ' dis' : '') + (it.head ? ' head' : '') + (it.sep ? ' sep' : '');
    const v = it.value ? it.value() : null;
    d.innerHTML = `<span class="lb">${it.label}</span>` + (v != null ? `<span class="v">${it.adj ? '<b class="ar" data-d="-1">◀</b><span class="vv">' + v + '</span><b class="ar" data-d="1">▶</b>' : v}</span>` : '');
    d.querySelectorAll('.ar').forEach(a => a.addEventListener('pointerdown', e => {   // tap / click en las flechas: cambia el valor hacia ese lado
      if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); ac(); if (it.dis || !it.adj) return; L.idx = i; it.adj(+a.dataset.d); SFX.move(); saveSettings(); if (L === curList()) listRender(L);
    }));
    d.addEventListener('pointerenter', () => { if (MOUSE_ON && !it.dis && L.idx !== i) { L.idx = i; SFX.move(); listRender(L); } });
    d.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ac(); if (it.dis) return; L.idx = i; listActivate(L, 1); });
    L.box.appendChild(d);
  });
  L.shown = L.idx; homeArtPick(L);
  if (L.descEl) { const it = L.items[L.idx]; L.descEl.textContent = (it && it.desc) || ''; }
}
function listActivate(L, d) {
  const it = L.items[L.idx]; if (!it || it.dis) return;
  if (it.act) { SFX.confirm(); it.act(); } else if (it.adj) { it.adj(d); SFX.move(); saveSettings(); }
  if (L === curList()) listRender(L);
}
function listUpdate(L, I) {
  const n = L.items.length; if (!n) { if (I.back && L.back) { SFX.back(); L.back(); } return; }
  const mv = dir => { let k = L.idx; for (let t = 0; t < n; t++) { k = (k + dir + n) % n; if (!L.items[k].dis) break; } if (k !== L.idx) { L.idx = k; SFX.move(); listRender(L); } };
  if (I.up) mv(-1); else if (I.down) mv(1);
  else if (I.left || I.right) { const it = L.items[L.idx]; if (it && it.adj) { it.adj(I.left ? -1 : 1); SFX.move(); saveSettings(); listRender(L); } }
  else if (I.ok) listActivate(L, 1);
  else if (I.back && L.back) { SFX.back(); L.back(); }
}
let PANEL = null, credY = 0;
function curList() { if (typeof OV !== 'undefined' && OV.list) return OV.list; if (scene === 'panel') return PANEL; if (scene === 'fight' && FT) return FT.list; return null; }
let PANEL_TITLE = '';
function openPanel(title, items, back, opt = {}) {
  PANEL_TITLE = title;
  show('panel'); { for (const id of ['#netfaces', '#netinfo']) { const el = $(id); if (el) el.remove(); } $('#panel').classList.remove('netroom'); } $('#panel h1').textContent = title; $('#panel').classList.toggle('logo', !!opt.logo); $('#panel').classList.toggle('opts', !!opt.opts); const sub = opt.sub != null; $('#panel').classList.toggle('home', !!opt.home || sub); $('#panel').classList.toggle('sub', sub); if (opt.home) MAIN_LABELS = items.map(i => i.label); homeGhost(sub ? opt.sub : -1); homeArtSync();
  const sc = $('#panel .scroll'); sc.classList.toggle('on', !!opt.scroll);
  if (opt.scroll) { const inn = sc.querySelector('.in'); inn.innerHTML = opt.scroll; inn.style.top = '0px'; credY = 0; }
  PANEL = mkList($('#panel .items'), $('#panel .desc'), items, back, opt.small);
  $('#panel .items').style.top = sub ? Math.min(150 + opt.sub * 46, 640 - items.length * 46) + 'px' : (opt.top || '150px');   // submenú: a la altura de su opción del menú principal
}
/* Menú principal "fantasma" a la izquierda mientras se navega un submenú (su opción queda marcada; clic = volver a ella) */
let MAIN_LABELS = ['ARCADE', 'HISTORIA', 'VERSUS', 'ENTRENAMIENTO', 'GALERÍA', 'OPCIONES', 'CRÉDITOS', 'SALIR AL ESCRITORIO'];
function homeGhost(sel) {
  let g = $('#homeGhost'); if (!g) { g = document.createElement('div'); g.id = 'homeGhost'; $('#panel').appendChild(g); }
  if (sel < 0) { g.innerHTML = ''; return; }
  g.innerHTML = ''; MAIN_LABELS.forEach((t, i) => { const d = document.createElement('div'); d.className = 'g' + (i === sel ? ' on' : ''); d.textContent = t; d.addEventListener('click', e => { e.stopPropagation(); SFX.back(); mainMenu(i); }); g.appendChild(d); });
}
const onoff = v => v ? 'SÍ' : 'NO';

/* ---------- Menú principal ---------- */
function buildLogoConfetti() {
  const box = $('#logoBox .cf'); if (box.childElementCount) return;
  const cols = ['#ffd21a', '#ff3fc0', '#29c6f6'];
  for (let i = 0; i < 26; i++) {
    const e = document.createElement('i'), rib = Math.random() < .4;
    e.style.left = (Math.random() * 100) + '%'; e.style.background = cols[i % 3];
    e.style.width = (rib ? 6 : 8 + Math.random() * 6) + 'px'; e.style.height = (rib ? 16 + Math.random() * 8 : 8 + Math.random() * 6) + 'px'; if (rib) e.style.borderRadius = '6px';
    e.style.animationDuration = (2.2 + Math.random() * 2) + 's'; e.style.animationDelay = (-Math.random() * 4) + 's'; box.appendChild(e);
  }
}
let STORY_IN = 0;   // dentro de HISTORIA: el fondo del rayo no cambia
function mainMenu(idx = 0) { DEVMAP = null; if (G.p1) G.p1.cpu = false;
  G.trials = false;
  buildLogoConfetti();
  if (curTrack !== 'menu') setTrack('menu').catch(() => {});
  openPanel('PIÑATA BRAWL', [
    { label: 'ARCADE', desc: 'Arcade, modo supervivencia y minijuegos.', act: () => arcadeMenu() },
    { label: 'HISTORIA', desc: 'El modo historia de Piñata Brawl.', act: () => storyBolt(storyMenu) },
    { label: 'VERSUS', desc: 'Combate local (otro jugador o la CPU) u online.', act: () => versusHub() },
    { label: 'ENTRENAMIENTO', desc: 'Práctica libre, trials, práctica de Fiestality, tutorial y guía.', act: () => trainingMenu() },
    { label: 'GALERÍA', desc: 'Arte, piñatas y extras del juego.', act: () => galleryMenu() },
    { label: 'OPCIONES', desc: 'Volumen, anunciador, vibración, accesibilidad, control por defecto y teclas.', act: () => optionsMenu() },
    { label: 'CRÉDITOS', desc: '', act: credits },
    { label: 'SALIR AL ESCRITORIO', desc: 'Cierra el juego y vuelve al escritorio.', act: quitToDesktop },
  ], () => { show('title'); if (curTrack !== 'menu') setTrack('menu').catch(() => {}); }, { logo: true, home: true, top: '150px' });
  STORY_IN = 0; PANEL.idx = idx; listRender(PANEL);
}
/* Opciones que todavía no existen: avisan y no hacen nada más */
function soonMsg() { SFX.deny(); netToast('PRÓXIMAMENTE'); }
const menuMusic = () => { if (curTrack !== 'menu') setTrack('menu').catch(() => {}); };
function arcadeMenu(idx = 0) {
  menuMusic();
  openPanel('ARCADE', [
    { label: 'ARCADE', desc: 'Elige una piñata y vence a cinco rivales para llegar a campeón.', act: () => { G.mode = 'arcade'; enterSelect(); } },
    { label: 'SUPERVIVENCIA', desc: 'Pelea contra rivales sin fin con una sola barra de vida. (Próximamente)', act: soonMsg },
    { label: 'MINIJUEGOS', desc: 'Juegos extra de Piñata Brawl. El primero: PIÑATA STREETS, un beat \'em up de 8 bits.', act: () => minigamesMenu() },
    { label: 'VOLVER', act: () => mainMenu(0) },
  ], () => mainMenu(0), { logo: true, sub: 0 });
  PANEL.idx = idx; listRender(PANEL);
}
function storyMenu(idx = 0) {
  STORY_IN = 1;
  { const a = TRACKS.story; if (a && a.preload === 'none') { a.preload = 'auto'; a.load(); } }   // deja lista la pista de la HISTORIA antes de NUEVA PARTIDA
  menuMusic();
  openPanel('HISTORIA', [
    { label: 'NUEVA PARTIDA', desc: 'Empieza la historia desde el principio.', act: () => storyStart(1) },
    ...(storyLevel() > 1 ? [{ label: 'CONTINUAR', desc: 'Sigue la historia desde ' + (storyLevel() > 1 ? 'el capítulo ' + (storyLevel() - 1) : 'el prólogo') + '.', act: () => storyStart(storyLevel()) }] : []),
    { label: 'CAPÍTULOS', desc: 'Vuelve a jugar cualquier capítulo que ya hayas superado. (Próximamente)', act: soonMsg },
    { label: 'VOLVER', act: () => mainMenu(1) },
  ], () => mainMenu(1), { logo: true, sub: 1 });
  PANEL.idx = idx; listRender(PANEL);
}
function versusHub(idx = 0) {
  menuMusic();
  openPanel('VERSUS', [
    { label: 'LOCAL', desc: 'En el mismo equipo: J1 contra J2, contra la CPU o CPU contra CPU.', act: () => versusMenu() },
    { label: 'ONLINE', desc: 'Juega contra otra persona por internet, conectando las dos PCs directamente.', act: () => netServerCheck(() => netMenu()) },
    { label: 'VOLVER', act: () => mainMenu(2) },
  ], () => mainMenu(2), { logo: true, sub: 2 });
  PANEL.idx = idx; listRender(PANEL);
}
function minigamesMenu(idx = 0) {
  if (curTrack !== 'title') setTrack('title').catch(() => {});
  openPanel('MINIJUEGOS', [
    { label: '1 · PIÑATA STREETS', desc: 'Beat \'em up de 8 bits: recorre la Calle Dulce a golpes y detén a la Banda Gomita.', act: () => buEnter() },
    { label: 'VOLVER', act: () => arcadeMenu(2) },
  ], () => arcadeMenu(2), { logo: true, sub: 0 });
  PANEL.idx = idx; listRender(PANEL);
}
function trainingMenu(idx = 0) {
  menuMusic();
  openPanel('ENTRENAMIENTO', [
    { label: 'PRÁCTICA', desc: 'Muñeco configurable, grabación de acciones, cambio de escenario, cajas de colisión, historial de entradas y frame data.', act: () => { G.mode = 'training'; G.trials = false; enterSelect(); } },
    { label: 'TRIALS', desc: 'Retos de cada piñata: de los golpes básicos y especiales hasta combos completos.', act: () => { G.mode = 'training'; G.trials = true; enterSelect(); } },
    { label: 'PRÁCTICA FIESTALITY', desc: 'El rival empieza aturdido en DALE DALE DALE: practica el comando de remate propio de cada piñata (aparece abajo, ficha por ficha) una y otra vez.', act: () => { G.mode = 'fiesta'; G.trials = false; enterSelect(); } },
    { label: 'TUTORIAL', desc: 'Aprende paso a paso: moverte, bloquear, agarrar, especiales, combos y súper.', act: () => { G.mode = 'tutorial'; G.storyTut = false; enterSelect(); } },
    { label: 'GUÍA', desc: 'Explicación de los sistemas del juego: parry, súper, Fiestality y más. (Próximamente)', act: soonMsg },
    { label: 'VOLVER', act: () => mainMenu(3) },
  ], () => mainMenu(3), { logo: true, sub: 3 });
  PANEL.idx = idx; listRender(PANEL);
}
/* ---------- Trials: retos por personaje (básicos → especiales → combos) ---------- */
const BTN_TXT = { L: 'LP', M: 'MP', H: 'HP', LK: 'LK', MK: 'MK', HK: 'HK' };
function moveTxt(id, M) {
  if (/^[scj](L|M|H|LK|MK|HK)$/.test(id)) return (id[0] === 'c' ? '↓' : id[0] === 'j' ? '↗' : '') + BTN_TXT[id.slice(1)];
  return (M[id] && M[id].name) || id;
}
function buildTrials(id) {
  const M = buildMoves(CHARS[id], 0), T = [], add = (name, steps, combo) => T.push({ name, steps, combo });
  add('Golpe de pie: ' + M.sL.name, ['sL'], false);
  add('Patada media: ' + M.sMK.name, ['sMK'], false);
  add('Barrida: ' + M.cHK.name, ['cHK'], false);
  add('Golpe aéreo: ' + M.jH.name + ' (salta hacia el muñeco)', ['jH'], false);
  for (const k of ['s1', 's2', 's3', 's0', 's4']) if (M[k]) add('Especial: ' + M[k].name, [k], false);
  add('Súper: ' + M.su.name, ['su'], false);
  const TG = TARGETS[id] || [];
  if (TG.length) { const seq = [TG[0].from]; let last = TG[0].from; for (const t of TG) if (t.from === last) { seq.push(t.sp || t.id); last = t.id; } add('Combo especial: ' + ((TG.find(t => t.combo) || {}).combo || TG[TG.length - 1].name), seq, true); }
  add('Combo básico', ['cL', 'cL', 'cM'], true);
  const sp = ['s1', 's2', 's3'].find(k => M[k] && !['cmdgrab', 'counter', 'reload', 'jumpslam', 'stance'].includes(M[k].type)) || 's1';
  add('Combo con especial', ['cM', 'sH', sp], true);
  const su = ['su', 'su2', 'su3'].find(k => M[k] && !['cmdgrab', 'install', 'clone', 'lotus'].includes(M[k].type)) || 'su';
  add('Combo con súper', ['cL', 'cM', su], true);
  add('Combo maestro', ['jH', 'cM', 'sH', sp], true);
  return T;
}
function trialFrame(s) {
  const R = FT.trial; if (!R) return; const f = s.p1, cur = R.list[R.i]; if (!cur) return;
  if (R.done > 0) { if (--R.done === 0) { R.i = (R.i + 1) % R.list.length; R.k = 0; R.last = ''; s.resetPositions('center'); SFX.ok(); } return; }
  // nuevo movimiento iniciado
  let started = null;
  if (f.state === 'attack' && f.move) { const tag = f.moveId + ':' + (f.t - f.mf); if (tag !== R.tag) { R.tag = tag; started = f.moveId; if (f.move.special || f.move.isSuper) R.lastSp = tag; } }
  else if (f.state === 'throwing' && f.moveId) { const tag = 'g' + f.moveId + ':' + (f.t - (f.grabT || 0)); if (!R.gtag || R.gtag.split(':')[0] !== tag.split(':')[0] || f.grabT === 1) { if (f.grabT === 1) { R.gtag = tag; started = f.moveId; } } }
  const single = !cur.combo, need = cur.steps[R.k];
  if (single && started && /^s\d|^su/.test(need) && started === need) return trialOk(R);
  for (const e of s.events) {
    if (e.type !== 'hit' || e.a !== 1) continue;
    const inst = e.proj ? (R.lastSp || '') : (f.state === 'attack' || f.state === 'throwing' ? (f.moveId + ':' + (f.t - f.mf)) : R.tag || '');
    const mid = inst.split(':')[0];
    if (inst === R.last) continue; R.last = inst;
    if (single) { if (mid === need) return trialOk(R); continue; }
    if (mid === need && (R.k === 0 || e.combo > 1)) { R.k++; if (R.k >= cur.steps.length) return trialOk(R); }
    else R.k = mid === cur.steps[0] ? 1 : 0;
  }
  if (cur.combo && R.k > 0 && s.p2.state !== 'hit' && s.p2.state !== 'air_hit' && s.p2.state !== 'thrown' && !s.hitstop && f.state !== 'attack') { if (++R.drop > 50) { R.k = 0; R.drop = 0; } } else R.drop = 0;
}
function drawTrial(R, s) {
  const cur = R.list[R.i]; if (!cur) return; const M = s.p1.moves, n = Object.keys(R.cleared).length;
  ctx.save(); ctx.fillStyle = 'rgba(20,4,40,.78)'; ctx.strokeStyle = '#ff3fc0'; ctx.lineWidth = 3;
  const x = 640, y = 176, w = 820, h = 92; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, h, 14); ctx.fill(); ctx.stroke(); ctx.restore();
  strokeText(`TRIAL ${R.i + 1} / ${R.list.length}  ·  ${cur.name}`, x, y + 24, 20, '#ffe14d', '#1a0630', 4, 'center', 'Bangers');
  const parts = cur.steps.map(id => moveTxt(id, M)), gap = 30; ctx.font = "22px Bangers, 'DotGothic16'";
  const ws = parts.map(p => { const b = p.match(/(LP|MP|HP|LK|MK|HK)$/); return b ? (p.length > 2 ? 28 : 0) + 32 : ctx.measureText(p).width; }), tot = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1); let px = x - tot / 2;
  parts.forEach((p, i) => {
    const ok = i < R.k || R.done > 0, col = ok ? '#8be22a' : i === R.k ? '#fff' : '#b9a6d8', bt = p.match(/(LP|MP|HP|LK|MK|HK)$/);
    if (bt) {   // golpe normal: flecha + ícono neón del botón
      const pre = p.slice(0, -2), pw = pre ? 28 : 0, dd = pre === '↓' ? 2 : pre === '↗' ? 9 : 0, di = dd && dirImg(dd);
      if (di) ctx.drawImage(di, px, y + 47, 26, 26); else if (pre) strokeText(pre, px + 12, y + 60, 22, col, '#1a0630', 4, 'center', 'Bangers');
      ctx.globalAlpha = ok || i === R.k ? 1 : .6; drawBtnIcon(bt[1], px + pw + 15, y + 59, 32); ctx.globalAlpha = 1;
      if (ok) strokeText('✓', px + pw + 30, y + 48, 16, '#8be22a', '#1a0630', 3, 'center', 'Bangers');
    } else strokeText(p, px + ws[i] / 2, y + 60, 22, col, '#1a0630', 4, 'center', 'Bangers');
    px += ws[i];
    if (i < parts.length - 1) { strokeText('›', px + gap / 2, y + 60, 22, '#ff8ad8', '#1a0630', 4, 'center', 'Bangers'); px += gap; }
  });
  const id = cur.steps[0];
  if (!cur.combo && COMMANDS[id]) strokeText((s.p1.ctrl === 'AUTO' ? COMMANDS[id].auto : COMMANDS[id].normal) || '', x, y + 84, 15, '#d9c6ff', '#1a0630', 3, 'center', 'Bangers');
  else strokeText(`Completados ${n} / ${R.list.length} · ESC: siguiente / anterior`, x, y + 84, 14, '#d9c6ff', '#1a0630', 3, 'center', 'Bangers');
  if (R.done > 0) { ctx.globalAlpha = Math.min(1, R.done / 20); strokeText('¡LOGRADO!', x, 360, 64, '#8be22a', '#1a0630', 10); ctx.globalAlpha = 1; }
}
function trialOk(R) { R.k = R.list[R.i].steps.length; R.done = 100; R.cleared[R.i] = true; SFX.ok(); try { announce && announce('PERFECT'); } catch (e) {} }
/* Grabación del muñeco: los ← → se guardan relativos a hacia dónde mira (adelante / atrás) */
const relDir = (v, facing) => facing === -1 ? (v & ~12) | ((v & 4) << 1) | ((v & 8) >> 1) : v;
function backFromSelect() {
  const m = G.mode;
  if (m === 'arcade') return arcadeMenu(0);
  if (m === 'versus') return versusMenu(0);
  if (m === 'cpu') return versusMenu(1);
  if (m === 'cpucpu') return versusMenu(2);
  if (m === 'training') return trainingMenu(G.trials ? 1 : 0);
  if (m === 'fiesta') return trainingMenu(2);
  if (m === 'tutorial') return trainingMenu(3);
  return mainMenu();
}
function versusMenu(idx = 0) {   // VERSUS → LOCAL (la pantalla de elegir lado, js/sides.js, está desactivada: enterSides('versus'|'cpu'))
  DEVMAP = null;
  openPanel('LOCAL', [
    { label: 'J1 VS J2', desc: 'Dos jugadores en el mismo equipo (teclado compartido o dos mandos).', act: () => { G.mode = 'versus'; G.vsHuman = true; enterSelect(); } },
    { label: 'J1 VS CPU', desc: 'Juega contra la computadora. Eliges su dificultad al escoger al rival.', act: () => { G.mode = 'cpu'; G.vsHuman = false; enterSelect(); } },
    { label: 'CPU VS CPU', desc: 'Elige dos luchadores y un escenario, y mira pelear a la computadora contra sí misma.', act: () => { G.mode = 'cpucpu'; G.vsHuman = false; enterSelect(); } },
    { label: 'VOLVER', act: () => versusHub(0) },
  ], () => versusHub(0), { logo: true, sub: 2 });
  PANEL.idx = idx; listRender(PANEL);
}

/* ---------- Perfil de calidad gráfica (solo dibujo: no toca la simulación) ---------- */
const QUALITY_ORDER = ['auto', 'high', 'mid', 'low'];
const QUALITY_NAME = { auto: 'AUTO', high: 'ALTA', mid: 'MEDIA', low: 'BAJA', custom: 'PERSONALIZADA' };
const QUALITY_SET = { high: { shadows: 'full', fxq: 'high', drawFps: 60 }, mid: { shadows: 'simple', fxq: 'low', drawFps: 60 }, low: { shadows: 'off', fxq: 'low', drawFps: 30 } };
const AUTOQ = { slow: 0, n: 0, t0: 0 };
function applyQuality(q) {
  SET.quality = q; AUTOQ.slow = 0;
  Object.assign(SET, QUALITY_SET[q === 'auto' ? 'high' : q] || {});
}
function autoQualityTick(now) {   // AUTO: si la pelea va por debajo de ~50 FPS unos segundos, baja un escalón
  if (SET.quality !== 'auto') return;
  if (!AUTOQ.t0) AUTOQ.t0 = now; AUTOQ.n++;
  if (now - AUTOQ.t0 < 1000) return;
  const fps = AUTOQ.n * 1000 / (now - AUTOQ.t0); AUTOQ.n = 0; AUTOQ.t0 = now;
  const target = SET.drawFps === 30 ? 27 : 50;
  AUTOQ.slow = fps < target ? AUTOQ.slow + 1 : 0;
  const cur = SET.drawFps === 30 ? 'low' : SET.shadows !== 'full' || SET.fxq === 'low' ? 'mid' : 'high';   // escalón actual (puede venir guardado)
  if (AUTOQ.slow >= 3 && cur !== 'low') { AUTOQ.slow = 0; Object.assign(SET, QUALITY_SET[cur === 'high' ? 'mid' : 'low']); saveSettings(); }
}
/* ---------- Opciones (se guardan en este navegador) ---------- */
/* VIDEO: gráficos, sombras, anti-aliasing, V-Sync, efectos, FPS y accesibilidad visual */
function videoMenu(idx = 0, back) {
  const SHD = { full: 'COMPLETAS', simple: 'SIMPLES', off: 'NO' }, SHL = ['full', 'simple', 'off'];
  openPanel('VIDEO', [
    { label: 'CALIDAD', value: () => QUALITY_NAME[SET.quality] || 'PERSONALIZADA', adj: d => { const i = QUALITY_ORDER.indexOf(SET.quality); applyQuality(QUALITY_ORDER[(Math.max(0, i) + d + QUALITY_ORDER.length) % QUALITY_ORDER.length]); listRender(PANEL); }, desc: 'AUTO: empieza en alta y baja sola si el equipo no llega a 60 FPS (ideal en teléfono) · ALTA · MEDIA · BAJA: para teléfonos lentos.' },
    { label: 'FPS DE DIBUJO', value: () => SET.drawFps === 30 ? '30' : '60', adj: () => { SET.drawFps = SET.drawFps === 30 ? 60 : 30; SET.quality = 'custom'; }, desc: 'Cuántas veces por segundo se dibuja la pelea. 30 ahorra batería y ayuda a teléfonos lentos; el juego sigue corriendo a 60.' },
    { label: 'SOMBRAS', value: () => SHD[SET.shadows || 'full'], adj: d => { SET.shadows = SHL[(SHL.indexOf(SET.shadows || 'full') + d + 3) % 3]; SET.quality = 'custom'; }, desc: 'COMPLETAS: sombra con la forma de la piñata · SIMPLES: mancha bajo los pies (más rápido) · NO: sin sombras.' },
    { label: 'ANTI-ALIASING', value: () => onoff(SET.aa), adj: () => { SET.aa = !SET.aa; }, desc: 'Suaviza los bordes de los sprites al escalarlos. Apagado: píxel nítido.' },
    { label: 'V-SYNC', value: () => onoff(SET.vsync !== false), adj: () => { SET.vsync = SET.vsync === false; }, desc: 'Sincroniza el dibujo con el monitor: movimiento parejo, sin tirones. Apagado: un poco menos de retraso, pero puede verse menos fluido.' },
    { label: 'EFECTOS VISUALES', value: () => SET.fxq === 'low' ? 'BAJOS' : 'ALTOS', adj: () => { SET.fxq = SET.fxq === 'low' ? 'high' : 'low'; SET.quality = 'custom'; }, desc: 'BAJOS: menos partículas y capas del aura. Para equipos lentos.' },
    { label: 'MOSTRAR FPS', value: () => onoff(SET.showFps), adj: () => { SET.showFps = !SET.showFps; }, desc: 'Contador de cuadros por segundo en la esquina.' },
    { label: 'REDUCIR DESTELLOS', value: () => onoff(SET.reduceFlash), adj: () => { SET.reduceFlash = !SET.reduceFlash; }, desc: 'Suaviza los destellos blancos y acorta la pausa del súper.' },
    { label: 'REDUCIR MOVIMIENTO', value: () => onoff(SET.reduceMotion), adj: () => { SET.reduceMotion = !SET.reduceMotion; }, desc: 'Quita la sacudida de pantalla.' },
    { label: 'VOLVER', act: () => { saveSettings(); back(); } },
  ], () => { saveSettings(); back(); }, { small: true, top: '96px' });
  PANEL.idx = idx; listRender(PANEL);
}
function optionsMenu(idx = 1, from) {   // por secciones: SONIDO · JUEGO · CONTROLES (los encabezados no se seleccionan)
  const back = from || (() => mainMenu(5));
  openPanel('OPCIONES', [
    { label: 'SONIDO', head: true, dis: true },
    { label: 'MÚSICA', value: () => Math.round(SET.musicVol * 100) + '%', adj: d => setMusicVol(clamp(Math.round((SET.musicVol + d * .1) * 10) / 10, 0, 1)) },
    { label: 'EFECTOS', value: () => Math.round(SET.sfxVol * 100) + '%', adj: d => { setSfxVol(clamp(Math.round((SET.sfxVol + d * .1) * 10) / 10, 0, 1)); SFX.hitM(); } },
    { label: 'ANUNCIADOR', value: () => onoff(SET.announcer), adj: () => { SET.announcer = !SET.announcer; announce('Piñata Brawl!'); } },
    { label: 'JUEGO', head: true, dis: true },
    { label: 'VIDEO', value: () => '', desc: 'Gráficos, sombras, anti-aliasing, V-Sync, efectos visuales y contador de FPS.', act: () => videoMenu(0, () => optionsMenu(5, from)) },
    { label: 'DIFICULTAD CPU', value: () => cpuLvName(SET.cpuLevel), adj: d => { SET.cpuLevel = clamp(SET.cpuLevel + d, 1, CPU_MAX); }, desc: 'Nivel de la computadora: 1 (fácil) a 8 (PRO, juega como un profesional).' },
    { label: 'HISTORIAL DE ENTRADAS', value: () => onoff(SET.showInputs), adj: () => { SET.showInputs = !SET.showInputs; }, desc: 'Se muestra en Entrenamiento.' },
    { label: 'DATOS DE COMBATE', value: () => onoff(SET.showData), adj: () => { SET.showData = !SET.showData; }, desc: 'Entrenamiento: combo, escalado de daño, datos del golpe y ventaja de cuadros.' },
    { label: 'VIBRACIÓN', value: () => onoff(SET.vibration), adj: () => { SET.vibration = !SET.vibration; rumble(0, .8, .8, 200); } },
    { label: 'IDIOMA / LANGUAGE', value: () => LANGS.find(l => l.id === LANG).name, adj: d => { const i = LANGS.findIndex(l => l.id === LANG); setLang(LANGS[(i + d + LANGS.length) % LANGS.length].id); STAGE_CACHE.bash = null; delete STAGE_CACHE.bash; } },
    { label: 'CONTROLES', head: true, dis: true },
    { label: 'TECLAS J1', value: () => '', act: () => remapMenu('p1', 0, () => optionsMenu(11, from)) },
    { label: 'TECLAS J2', value: () => '', act: () => remapMenu('p2', 0, () => optionsMenu(12, from)) },
    { label: 'MAPA DE CONTROLES', desc: 'Elige un botón y pulsa la tecla nueva. Muestra también los botones del mando y se enciende al usarlos.', act: () => ctmapOpen(() => optionsMenu(14, from)) },
    { label: 'PRUEBA DE MANDO', desc: 'Comprueba si el navegador ve tu mando PS5 y qué botones pulsas.', act: () => padTest(() => optionsMenu(15, from)) },
    { label: 'RESTABLECER', desc: 'Vuelve a los valores de fábrica.', act: () => { SET = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)); saveSettings(); setMusicVol(SET.musicVol); setSfxVol(SET.sfxVol); optionsMenu(16, from); } },
    { label: 'VOLVER', act: () => { saveSettings(); back(); } },
  ], () => { saveSettings(); back(); }, { small: true, opts: true, top: '112px' });
  while (idx < PANEL.items.length - 1 && PANEL.items[idx].dis) idx++;
  PANEL.idx = idx; listRender(PANEL);
}
const ACT_NAME = { up: 'ARRIBA', down: 'ABAJO', left: 'IZQUIERDA', right: 'DERECHA', L: 'PUÑO LIGERO (LP)', M: 'PUÑO MEDIO (MP)', H: 'PUÑO FUERTE (HP)', LK: 'PATADA LIGERA (LK)', MK: 'PATADA MEDIA (MK)', HK: 'PATADA FUERTE (HK)', B: 'BRAWL (B): ESPECIAL · con L/M/H = PATADA', SP: 'ESPECIAL AUTO (SP)', SU: 'SÚPER AUTO (SU)' , SB: 'SUGAR BLOCK' };
function remapMenu(p, idx, back) {
  const items = Object.keys(ACT_NAME).filter(a => a !== 'SP' && a !== 'SU').map(a => ({
    label: ACT_NAME[a], value: () => (SET.keys[p][a] || []).map(keyLabel).join(' / '),
    act: () => {
      $('#remap').classList.add('on');
      remapCapture = code => {
        $('#remap').classList.remove('on');
        if (code !== 'Escape') { SET.keys[p][a] = [code]; saveSettings(); SFX.ok(); }
        const i = PANEL.idx; remapMenu(p, i, back);
      };
    },
  }));
  items.push({ label: 'VALORES DE FÁBRICA', act: () => { SET.keys[p] = JSON.parse(JSON.stringify(DEFAULT_KEYS[p])); saveSettings(); remapMenu(p, 11, back); } });
  items.push({ label: 'VOLVER', act: back });
  openPanel('TECLAS ' + (p === 'p1' ? 'J1' : 'J2'), items, back, { small: true, top: '140px' });
  PANEL.idx = idx; listRender(PANEL); $$('#panel .it').forEach(e => { e.style.fontSize = '21px'; e.style.padding = '2px 0 1px 6px'; });
  $('#panel .desc').textContent = 'Elige una acción y pulsa la nueva tecla (ESC cancela). Los mandos usan su distribución fija.';
}
/* Parpadeo en los retratos grandes de la selección: versión con el ojo cerrado que se muestra un instante */
const BIG_EYES = {   // ojo en pixeles de la imagen: centro x, y, radios, giro, color del párpado
  llama: [[300, 214, 58, 36, 0, '#f2a516']],
  yogetta: [[264, 218, 42, 26, -0.25, '#e8bcdc']],
  kara: [[178, 210, 40, 26, 0.12, '#2f50d8'], [272, 198, 40, 26, -0.1, '#2f50d8']],
  gator: [[247, 117, 34, 20, -0.15, '#76bd2a']],
  kat: [[199, 243, 50, 15, 0.42, '#fbf3ee'], [336, 207, 54, 15, -0.56, '#fbf3ee']],
};
const LIDURL = {};
function lidURL(id) {
  if (id in LIDURL) return LIDURL[id];
  const img = IMG[CHARS[id].big], E = BIG_EYES[id]; if (!img || !img.width || !E) return (LIDURL[id] = null);
  const c = mkCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0);
  for (const [cx, cy, rx, ry, rot, col] of E) {
    x.save(); x.translate(cx, cy); x.rotate(rot);
    const g = x.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, col); g.addColorStop(1, shade(col, .78));
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx + 4, ry + 4, 0, 0, 7); x.fill();
    x.strokeStyle = '#1e0626'; x.lineWidth = Math.max(4, ry * .22); x.lineCap = 'round';
    x.beginPath(); x.moveTo(-rx, ry * .1); x.quadraticCurveTo(0, ry * .75, rx, ry * .1); x.stroke();
    x.restore();
  }
  try { return (LIDURL[id] = c.toDataURL('image/jpeg', .9)); } catch (e) { return (LIDURL[id] = null); }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16 & 255) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})`; }
const BLINK = { p1: { t: 0, next: 40 }, p2: { t: 0, next: 90 } };
/* Parpadeo de los modelos de cuerpo (abajo) en la selección; los retratos grandes ya no parpadean */
const BODY_EYES = {   // ojo en px de la imagen de cuerpo original: x, y, rx, ry, giro, color del párpado
  llama: [[238, 103, 19, 14, 0, '#f2a516']],
  gator: [[357, 40, 13, 8, -0.15, '#76bd2a']],
  kat: [[191, 116, 21, 7, -0.4, '#f3e3d6'], [159, 126, 9, 5, -0.2, '#f3e3d6']],
};
const BODYLID = {};
function rebuildGfx() {
  buildSprites(); for (const k in PIXURL) delete PIXURL[k]; for (const k in IDLEURL) delete IDLEURL[k]; for (const k in BODYLID) delete BODYLID[k]; SPRL = {}; LIGHT_ID = null;
}
function bodyBlinkURL(id) {
  if (id in BODYLID) return BODYLID[id];
  const S = SPR[id]; if (!S) return (BODYLID[id] = null);
  try {
    if (S.blink) return (BODYLID[id] = rimLight(S.blink[1], CHARS[id].bodyFace || 1).toDataURL());
    const E = BODY_EYES[id]; if (!E) return (BODYLID[id] = null);
    const c = mkCanvas(S.norm.width, S.norm.height), x = c.getContext('2d'), k = S.norm.height / S.h; x.drawImage(S.norm, 0, 0);
    for (const [cx, cy, rx, ry, rot, col] of E) {
      x.save(); x.translate(cx * k, cy * k); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, rx * k + 1, ry * k + 1, 0, 0, 7); x.fill();
      x.strokeStyle = '#1e0626'; x.lineWidth = Math.max(1.5, ry * k * .35); x.beginPath(); x.moveTo(-rx * k, ry * k * .15); x.quadraticCurveTo(0, ry * k * .8, rx * k, ry * k * .15); x.stroke(); x.restore();
    }
    return (BODYLID[id] = rimLight(c, CHARS[id].bodyFace || 1).toDataURL());
  } catch (e) { return (BODYLID[id] = null); }
}
function selBlinkStep() {
  for (const p of ['p1', 'p2']) {
    const B = BLINK[p], body = $('.side.' + p + ' .body'), id = GRID[S[p].cur], idl = id && idleSelURL(id, p === 'p1' ? 1 : -1);
    if (idl) { B.t = 0; continue; }   // con idle propio no hay parpadeo del modelo viejo
    if (B.t > 0) { if (--B.t === 0 && id) body.src = pixURL(id); }
    else if (--B.next <= 0) { const u = id && bodyBlinkURL(id); if (u) body.src = u; B.t = 7; B.next = 130 + (Math.random() * 180 | 0); if (Math.random() < .25) B.next = 14; }
  }
}
let PADTEST = false;
function padTest(back) {
  if (typeof ovOpenPad === 'function') return ovOpenPad(back);   // vista del control (transparente, por color de mando)
  openPanel('PRUEBA DE MANDO', [{ label: 'VOLVER', act: () => { PADTEST = false; back(); } }], () => { PADTEST = false; back(); }, { scroll: '<div id="padInfo"></div>', top: '560px' });
  PADTEST = true;
}
function padTestUpdate() {
  const el = $('#padInfo'); if (!el) return;
  let gp = [], err = null; try { gp = [...(navigator.getGamepads() || [])].filter(Boolean); } catch (e) { err = e.name; }
  const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  let h = '';
  if (err) h += '<h3>ESTADO</h3>El navegador <b>bloquea los mandos</b> en esta vista (' + err + ').<br>';
  else if (!gp.length) h += '<h3>ESTADO</h3>No se detecta ningún mando.<br><b>Pulsa un botón del mando</b> (el navegador lo muestra solo después de pulsar uno).<br>';
  gp.forEach((g, i) => { const b = g.buttons.map((x, k) => x.pressed ? k : null).filter(x => x !== null); h += `<h3>MANDO ${i + 1}</h3>${g.id.slice(0, 60)}<br>Mapeo: ${g.mapping || 'crudo'} · Botones pulsados: ${b.join(', ') || '—'}<br>Ejes: ${g.axes.slice(0, 4).map(v => v.toFixed(1)).join(' / ')}<br>`; });
  if (inFrame) h += '<h3>CONSEJO</h3>El juego está dentro de un marco de la página. Si el mando no aparece al pulsar botones, el navegador no le da permiso aquí: abre el juego descargado (index.html) en Chrome.';
  el.innerHTML = h;
}
function credits() {
  const lines = `
    <h3>PIÑATA BRAWL</h3>Un juego de PUELLOSAN
    <h3>DIRECCIÓN Y DISEÑO</h3>PuelloSan
    <h3>PIÑATAS</h3>Llamato · Yogetta · Gator-8 · Karameru · Minty · Laka Laka
    <h3>ARTE</h3>Retratos, HUD, escenario del cañón y caramelos: PuelloSan
    <h3>PROGRAMACIÓN</h3>PuelloSan con ayuda de Claude (Anthropic)
    <h3>MÚSICA</h3>Pistas temporales solo para pruebas<br>(reemplazar antes de publicar)
    <h3>DOCUMENTO DE DISEÑO</h3>GDD Piñata Brawl
    <h3>GRACIAS POR JUGAR</h3>¡Dale, dale, dale!<br><br><br>`;
  openPanel('CRÉDITOS', [], () => mainMenu(6), { scroll: lines });
}

/* =====================================================================
   SELECCIÓN DE PERSONAJE (cuadrícula 3x3 en perspectiva)
   ===================================================================== */
const GCOLS = 3;
const S = { p1: { cur: 3, done: false, step: 0, color: 0, ctrl: 'AUTO' }, p2: { cur: 5, done: false, human: false, step: 0, color: 0, ctrl: 'AUTO' } };
/* Colores de cada luchador: 0 original · 1 alterno (en caché) · 2 y 3 se tiñen al dibujar */
const PALETTES = [{ hue: 0, name: 'ORIGINAL' }, { hue: 160, name: 'COLOR 2' }, { hue: 95, name: 'COLOR 3' }, { hue: 255, name: 'COLOR 4' }];
function setFighterColor(f, c) { if (SKIN2[f.id]) { f.hue = [0, 160, 95, 255][c] || 0; return; } f.alt = c === 1; f.hue = [0, 0, 95, 255][c] || 0; }
const SKIN2_READY = { kat: 'kat2' };   // arte de SKIN 2 ya hecho (Minty), guardado pero BLOQUEADO por ahora: para desbloquearla, pasar esta tabla a SKIN2
const SKIN2 = {};
function skin2Unlocked(id) { try { return localStorage.getItem('pb_skin2_' + id) === '1'; } catch (e) { return false; } }
function unlockSkin2(id) { if (!SKIN2_READY[id] || SKIN2[id]) return false; SKIN2[id] = SKIN2_READY[id]; try { localStorage.setItem('pb_skin2_' + id, '1'); } catch (e) {} return true; }
for (const id in SKIN2_READY) { SKIN2[id] = SKIN2_READY[id]; try { localStorage.setItem('pb_skin2_' + id, '1'); } catch (e) {} }   // desbloqueada desde el inicio (pedido del autor);   // personajes con SKIN 2 ya DESBLOQUEADA: usa el índice de color 1 y su propio retrato en SEL_FRAME. Los demás la muestran como silueta bloqueada
const hasSkinRow = id => !!(CHARS[id] && CHARS[id].playable);   // todos los jugables tienen la fila SKIN
const SKIN2_DARK = 'brightness(0)';   // SKIN 2 bloqueada: silueta negra del personaje

const nextColor = (id, cur, d) => (cur + d + PALETTES.length) % PALETTES.length;   // la SKIN va aparte: cada skin tiene sus 4 colores
const skin2Name = id => id === 'kat' ? 'CLÁSICA' : 'SKIN 2';   // la skin 2 de Minty se llama SKIN CLÁSICA
const frameKey = (id, skin) => skin && (SKIN2[id] || (G.mode === 'story' && SKIN2_READY[id])) || id;   // skin = 1 → retrato de la SKIN 2 (en la HISTORIA Minty siempre sale con la clásica)   // skin = 1 → retrato de la SKIN 2
const palFilter = (c, id) => c ? `hue-rotate(${PALETTES[c].hue}deg) saturate(1.15)` : '';
function renderOpts(p) {   // panel de color y control de cada jugador en la selección
  const o = $('.side.' + p + ' .opts'), st = S[p]; if (!o) return;
  o.classList.toggle('on', st.step > 0 || st.done);
  o.classList.toggle('s1', st.step === 1 && !st.done); o.classList.toggle('s2', st.step === 2 && !st.done); o.classList.toggle('fin', st.done);   // cada paso muestra solo lo suyo
  const sk = hasSkinRow(GRID[st.cur]), un = !!SKIN2[GRID[st.cur]], sw = PALETTES.map((q, i) => `<i data-c="${i}" class="${i === st.color ? 'on' : ''}" style="filter:${palFilter(i)};--c1:${CHARS[GRID[st.cur]].col};--c2:${CHARS[GRID[st.cur]].col2}"></i>`).join('');
  const btns = '';   // sin botones ATRÁS/ACEPTAR: se usa teclado, mando o tocar la muestra de color
  o.onpointerdown = e => optsClick(p, e);
  // pasar el ratón por un color lo muestra en el retrato y el cuerpo; al salir vuelve el color elegido
  const preview = c => { const id = GRID[st.cur], pk = !SKIN2[id] && st.peek && st.peekId === id; for (const el of $$('.side.' + p + ' .body, .side.' + p + ' .big')) el.style.filter = pk ? SKIN2_DARK : palFilter(c, id) || ''; if (SKIN2[id]) { const bi = $('.side.' + p + ' .big img'); if (bi) frameBig(bi, id, p === 'p1' ? 1 : -1, st.skin || 0); } };
  o.onpointerover = e => { const sw = e.target.closest('[data-c]'); if (sw && !st.done && scene === 'select') preview(+sw.dataset.c); };
  o.onpointerout = e => { const sw = e.target.closest('[data-c]'); if (sw && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-c]'))) preview(st.color); };
  if (p === 'p2' && cpuPick()) {   // rival CPU: elige el nivel; el control es siempre NORMAL
    const act = i => st.step === 1 && !st.done && (st.cr || 0) === i ? ' act' : '';
    if (SKIN2[GRID[st.cur]] || st.peek) preview(st.color);
    o.innerHTML = `<div class="row${act(0)}" data-r="lvl"><span>NIVEL</span><b data-d="-1">◀</b><em class="t">${cpuLvName(SET.cpuLevel)}</em><b data-d="1">▶</b></div>` +
      `<div class="row keep${act(1)}" data-r="color"><span>COLOR</span><b data-d="-1">◀</b><em>${sw}</em><b data-d="1">▶</b></div>` +
      (sk ? `<div class="row skin${act(2)}${un && st.skin ? ' sk2' : ''}" data-r="skin"><span>SKIN</span><b data-d="-1">◀</b><em class="t">${un ? (st.skin ? skin2Name(GRID[st.cur]) : 'SKIN 1') : st.peek && st.peekId === GRID[st.cur] ? skin2Name(GRID[st.cur]) + ' 🔒' : 'SKIN 1'}</em><b data-d="1">▶</b></div>` : '') +
      `<div class="tip">${st.done ? `<img class="rdy" src="assets/ready_${p}.png" alt="READY">` : ''}</div>`;
    preview(st.color);
    return;
  }
  if (SKIN2[GRID[st.cur]] || st.peek) preview(st.color);
  o.innerHTML = `<div class="row${st.step === 1 && !st.done ? ' act' : ''}" data-r="color"><span>COLOR</span><b data-d="-1">◀</b><em>${sw}</em><b data-d="1">▶</b></div>` +
    (sk ? `<div class="row skin${un && st.skin ? ' sk2' : ''}" data-r="skin"><span>SKIN</span><b data-d="-1">◀</b><em class="t">${un ? (st.skin ? skin2Name(GRID[st.cur]) : 'SKIN 1') : st.peek && st.peekId === GRID[st.cur] ? skin2Name(GRID[st.cur]) + ' 🔒' : 'SKIN 1'}</em><b data-d="1">▶</b></div>` : '') +
    `<div class="tip">${st.done ? `<img class="rdy" src="assets/ready_${p}.png" alt="READY">` : ''}</div>` + btns;
  preview(st.color);
}
/* clic o toque en el panel: flechas, muestras de color, control, ACEPTAR y ATRÁS (sin teclado) */
function optsClick(p, e) {
  e.preventDefault(); e.stopPropagation(); ac();
  const st = S[p]; if (scene !== 'select' || st.done || !st.step || S.stagePick) return;
  const t = e.target, act = t.closest('[data-a]');
  if (act) { if (act.dataset.a === 'ok') confirmSel(p); else stepBack(p); return; }
  const row = t.closest('[data-r]'); if (!row) return;
  const r = row.dataset.r, arrow = t.closest('[data-d]'), d = arrow ? +arrow.dataset.d : 1;
  st.cr = r === 'lvl' ? 0 : r === 'color' ? 1 : 2;
  if (r === 'lvl') { SET.cpuLevel = clamp(SET.cpuLevel + d, 1, CPU_MAX); if (st.step !== 1) st.step = 1; }
  else if (r === 'color') {
    const sw = t.closest('[data-c]');
    st.color = sw ? +sw.dataset.c : nextColor(GRID[st.cur], st.color, d > 0 ? 1 : -1);
    if (st.step !== 1) st.step = 1;
    if (sw) { confirmSel(p); return; }   // tocar un color lo elige y pasa al control
  } else if (r === 'skin') {
    if (SKIN2[GRID[st.cur]]) { st.skin = st.skin ? 0 : 1; SFX.move(); if (st.step !== 1) st.step = 1; }
    else { st.color = 0; st.peek = !st.peek; st.peekId = GRID[st.cur]; SFX.deny(); renderOpts(p); return; }   // bloqueada: solo se ve la silueta
  } else if (r === 'ctrl') {
    st.ctrl = st.ctrl === 'AUTO' ? 'NORMAL' : 'AUTO';
  }
  SFX.move(); renderOpts(p); refreshSel(p, false);
}
const soloPick = () => G.mode === 'arcade' || G.mode === 'tutorial';
const cpuPick = () => !S.p2.human && !soloPick() && G.mode !== 'training' && G.mode !== 'fiesta';   // J1 elige un rival CPU
function cellPos(i) { return { x: (i % GCOLS) * 198, y: ((i / GCOLS) | 0) * 136 }; }
function buildGrid() {
  const g = $('#grid'); g.innerHTML = '';
  GRID.forEach((c, i) => {
    const d = document.createElement('div'); d.className = 'cell' + (c ? ' char' : '') + (c && !CHARS[c].playable ? ' locked' : ''); const p = cellPos(i); d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
    if (c) {
      const inn = document.createElement('div'); inn.className = 'in'; const im = document.createElement('img'); im.src = SRCX(CHARS[c].icon); inn.appendChild(im); d.appendChild(inn);
      d.addEventListener('pointerenter', () => { if (!MOUSE_ON) return; const w = ctrlTarget(); if (w && S[w].cur !== i) { S[w].cur = i; SFX.move(); refreshSel(w, false); } });
      d.addEventListener('pointerdown', e => {
        if (e.button > 0) return; e.preventDefault(); ac(); const w = ctrlTarget();
        if (!w) {   // ya eligió personaje: el cursor NO se mueve; un clic sobre SU personaje acepta de una vez todo lo que falta (color, control…)
          const q = !S.p1.done ? 'p1' : (!S.p2.human && !S.p2.done ? 'p2' : null);
          if (q && S[q].step > 0 && S[q].cur === i && !S.stagePick) for (let n = 0; n < 4 && !S[q].done; n++) confirmSel(q);
          return;
        }
        S[w].cur = i; refreshSel(w, false); confirmSel(w);
      });
    } else d.textContent = '?';
    g.appendChild(d);
  });
  for (const p of ['p1', 'p2']) { const c = document.createElement('div'); c.className = 'cur ' + p; c.id = 'cur_' + p; c.innerHTML = '<b></b>'; g.appendChild(c); }
  const cf = $('#confs'); cf.innerHTML = '';
  for (let i = 0; i < 26; i++) { const e = document.createElement('div'); e.className = 'conf'; e.style.left = (Math.random() * 1280) + 'px'; e.style.background = PCOL[i % 5]; e.style.animationDuration = (6 + Math.random() * 8) + 's'; e.style.animationDelay = (-Math.random() * 14) + 's'; e.style.width = e.style.height = (8 + Math.random() * 12) + 'px'; cf.appendChild(e); }
}
function ctrlTarget() { if (!S.p1.done) return S.p1.step ? null : 'p1'; if (!S.p2.human && !S.p2.done) return S.p2.step ? null : 'p2'; return null; }   // con color/control en curso (step > 0) el cursor queda fijo: solo ATRÁS lo libera
/* Mientras un jugador solo está explorando (aún no confirma personaje): si comparte personaje con el otro
   ya posicionado/confirmado toma el color alterno; si no, vuelve automáticamente a su color original. */
function autoSelColors() {
  for (const q of ['p1', 'p2']) {
    const st = S[q], o = S[q === 'p1' ? 'p2' : 'p1'];
    if (st.done || st.step) continue;
    if (soloPick()) { if (st.color !== 0) { st.color = 0; renderOpts(q); } continue; }   // arcade/tutorial: no hay jugador 2 en pantalla → siempre el color 1
    const same = GRID[o.cur] === GRID[st.cur] && (o.done || o.step || q === 'p2');
    const want = same ? (o.color === 0 ? 1 : 0) : 0;
    if (st.color !== want) { st.color = want; renderOpts(q); }
  }
}
const diffStars = d => { const n = { 'Baja': 2, 'Media': 3, 'Media-alta': 4, 'Alta': 5 }[d]; return n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '???'; };
/* Retratos de la selección: cabezas de un tamaño parecido y mirando siempre hacia el rival.
   Altura según estatura (h en data.js): ojos en y ≈ 240 - 0,75·(h - 400). w/h: tamaño de la imagen · fx/fy: centro de la cabeza y ojos dentro de ella · s: escala · y: altura de los ojos en pantalla */
const SEL_FRAME = {
  kara: { img: 'k_big_sel2', imgR: 'k_big_sel2_r', noLid: 1, w: 1254, h: 1254, fx: 479, fy: 610, s: .46, y: 305, x: 345 },   // busto nuevo (antes: k_big_sel / k_big_sel_r, fx 545, fy 490, s .6)   // imgR: ya volteada, con el kanji 菓 sin espejar
  llama: { img: 'l_big_sel2', imgR: 'l_big_sel2_r', noLid: 1, w: 1254, h: 1254, fx: 575, fy: 490, s: .5, y: 240 },   // busto nuevo (antes: l_big_sel, fx 560, fy 420, s .6)
  kat: { img: 't_big_sel', noLid: 1, w: 1199, h: 1312, fx: 610, fy: 440, s: .675, y: 310 },   // busto nuevo (OUTFIT 1)
  kat2: { img: 't_big_sel2', noLid: 1, w: 1088, h: 1445, fx: 480, fy: 480, s: .64, y: 306 },   // SKIN 2 de Minty (desbloqueada): retrato propio, sin tinte
  yogetta: { img: 'y_big_sel', noLid: 1, w: 1254, h: 1254, fx: 590, fy: 450, s: .5, y: 300 },
  pig: { img: 'p_big_sel', noLid: 1, w: 1254, h: 1254, fx: 635, fy: 370, s: .5, y: 210 },   // JABARU, busto nuevo (antes: p_big, fx 640, fy 330, s .52, y 172)
  gator: { img: 'g_big_sel2', noLid: 1, w: 1254, h: 1254, fx: 760, fy: 200, s: .6, y: 135 },   // más alto que la fórmula: la cresta casi toca el borde de arriba
  skull: { img: 's_big_sel2', noLid: 1, w: 1254, h: 1254, fx: 661, fy: 482, s: .55, y: 180 },   // busto nuevo (antes: s_big_sel, fx 620, fy 460, s .58)
};
function frameBig(bi, id, face, color) {
  const ch = CHARS[id], F = SEL_FRAME[frameKey(id, color)], own = F && face === 1 && F.imgR, flip = !own && ch.bigFace !== face;
  bi.src = SRCX(own || (F && F.img) || ch.big); bi.style.cssText = ''; bi.style.scale = flip ? '-1 1' : '1 1';
  if (!F) return;
  const W = 480, H = 690, w = F.w * F.s, h = F.h * F.s, x = F.x || 265;
  const left = (face === 1 ? x : W - x) - (own || flip ? F.w - F.fx : F.fx) * F.s, top = F.y - F.fy * F.s;
  const fade = [];   // solo se difuminan los bordes de la imagen que quedan a la vista
  if (top > 0) fade.push('linear-gradient(180deg,transparent,#000 70px)');
  if (top + h < H + 20) fade.push('linear-gradient(0deg,transparent,#000 60px)');
  const edgeL = left > 0, edgeR = left + w < W;
  if (flip ? edgeR : edgeL) fade.push('linear-gradient(90deg,transparent,#000 40px)');   // el volteo también voltea la máscara
  if (flip ? edgeL : edgeR) fade.push('linear-gradient(270deg,transparent,#000 40px)');
  Object.assign(bi.style, { width: w + 'px', height: h + 'px', left: left + 'px', top: top + 'px' });
  if (fade.length) { bi.style.maskImage = bi.style.webkitMaskImage = fade.join(); bi.style.maskComposite = 'intersect'; bi.style.webkitMaskComposite = 'source-in'; }
}
/* el nombre cabe en su recuadro de abajo: máx. 430 × 92 px (coordenadas del juego) */
function fitSelName(el) {
  if (!el) return; el.style.setProperty('font-size', '88px', 'important');
  const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width, k = ($('#root').getBoundingClientRect().width || 1280) / 1280;
  if (w > 0 && w / k > 430) el.style.setProperty('font-size', Math.floor(88 * 430 / (w / k)) + 'px', 'important');
}
function refreshSel(p, anim) {
  autoSelColors();
  const id = GRID[S[p].cur], ch = CHARS[id], side = $('.side.' + p), face = p === 'p1' ? 1 : -1;
  const big = side.querySelector('.big'), bi = big.querySelector('img'), body = side.querySelector('.body');
  if (S[p].peek && S[p].peekId !== id) S[p].peek = false;   // al cambiar de personaje se quita la vista previa de la skin bloqueada
  frameBig(bi, id, face, S[p].skin || 0);
  big.style.filter = S[p].peek ? SKIN2_DARK : (palFilter(S[p].color, id) || '');
  const li = big.querySelector('.lid'); li.src = (SEL_FRAME[id] && SEL_FRAME[id].noLid) ? '' : lidURL(id) || ''; li.style.scale = bi.style.scale; big.classList.remove('blink');   // noLid: retrato nuevo sin párpados calibrados
  const idl = idleSelURL(id, face);   // idle principal propio (ya orientado a cada lado) o, si no hay, el modelo de siempre
  body.src = ch.lockImg ? SRCX(ch.big) : idl || pixURL(id); body.style.scale = idl || ch.bodyFace === face ? '1 1' : '-1 1'; body.style.height = Math.round(420 * ch.h / 400) + 'px';
  side.classList.toggle('placeholder', !!ch.placeholder && ch.playable); side.classList.toggle('locked', !ch.playable); side.classList.toggle('photo', !!ch.lockImg);
  if (ch.lockImg) big.querySelector('.lid').src = '';
  const L = side.querySelector('.letters'), fs = Math.min(92, 560 / ch.name.length / .9);
  L.innerHTML = [...ch.name].map((c, i) => `<span style="--i:${i};--c:${ch.col};--c2:${p === 'p1' ? '#ff2b3a' : '#2f7bff'};font-size:${fs}px">${c}</span>`).join('');
  const ps = side.querySelector('.plate span'); ps.textContent = ch.name; ps.style.fontSize = Math.min(58, Math.round(560 / ch.name.length)) + 'px';
  const r = ch.rating;
  side.querySelector('.arch').textContent = ch.name;   // abajo va el nombre (la dificultad está quitada por ahora)
  fitSelName(side.querySelector('.arch'));
  if (anim && !S[p].done) { const bg = side.querySelector('.big'); bg.classList.remove('flash'); void bg.offsetWidth; bg.classList.add('flash'); }   // destellito al moverse entre personajes
  if (anim) for (const el of [big, body]) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  for (const q of ['p1', 'p2']) {
    const c = $('#cur_' + q), pos = cellPos(S[q].cur); c.style.left = pos.x + 'px'; c.style.top = pos.y + 'px';
    c.querySelector('b').textContent = q === 'p1' ? (G.mode === 'cpucpu' ? 'CPU 1' : '1P') : G.mode === 'cpucpu' ? 'CPU 2' : S.p2.human ? '2P' : G.mode === 'training' ? 'MUÑECO' : 'CPU';
    c.classList.toggle('done', S[q].done); c.classList.toggle('same', S.p1.cur === S.p2.cur);
  }
  $('#cur_p2').style.display = soloPick() ? 'none' : '';
}
function moveCur(p, dx, dy) {
  const i = S[p].cur, x = i % GCOLS, y = (i / GCOLS) | 0; let best = null, bd = 1e9;
  // da la vuelta por la misma fila o columna (saltando casillas vacías): izquierda de Karameru → Minty, abajo de Laka Laka → Karameru
  const n = dx ? GCOLS : Math.ceil(GRID.length / GCOLS), pos = dx ? x : y, dir = dx || dy;
  for (let k = 1; k < n; k++) {
    const q = ((pos + dir * k) % n + n) % n, j = dx ? y * GCOLS + q : q * GCOLS + x;
    if (GRID[j]) { best = j; break; }
  }
  if (best == null) GRID.forEach((c, j) => {   // fila o columna sin nadie más: el más cercano en esa dirección, como antes
    if (!c || j === i) return; const cx = j % GCOLS, cy = (j / GCOLS) | 0;
    if (dx && Math.sign(cx - x) !== dx) return; if (dy && Math.sign(cy - y) !== dy) return;
    const d = dx ? Math.abs(cx - x) + Math.abs(cy - y) * 3 : Math.abs(cy - y) + Math.abs(cx - x) * 3; if (d < bd) { bd = d; best = j; }
  });
  if (best != null) { S[p].cur = best; SFX.move(); refreshSel(p, false); }
}
function confirmSel(p) {
  if (S[p].done) return;
  const side = $('.side.' + p), st = S[p];
  if (!CHARS[GRID[st.cur]].playable) { SFX.deny(); side.classList.remove('shake'); void side.offsetWidth; side.classList.add('shake'); return; }
  const humanSide = p === 'p1' || S.p2.human || G.mode === 'training';   // en entrenamiento también se elige color y control del muñeco
  if (humanSide && st.step < 1) {   // elegir piñata → color (el control se cambia en OPCIONES)
    if (st.step === 0) { st.ctrl = SET.ctrl[p] || 'NORMAL'; const o = p === 'p1' ? S.p2 : S.p1; st.color = !soloPick() && (o.done || o.step) && GRID[o.cur] === GRID[st.cur] && o.color === st.color ? (st.color + 1) % PALETTES.length : st.color; }
    st.peek = false; st.step++; SFX.confirm(); renderOpts(p); refreshSel(p, true); return;   // destello al elegir la piñata
  }
  if (!humanSide && p === 'p2' && cpuPick() && st.step === 0) {   // rival CPU: personaje → nivel de dificultad
    st.step = 1; st.ctrl = 'NORMAL'; SFX.confirm(); renderOpts(p); refreshSel(p, true); return;
  }
  if (!humanSide && p === 'p2' && cpuPick()) saveSettings();
  if (!humanSide) { st.ctrl = cpuPick() ? 'NORMAL' : 'AUTO'; st.color = GRID[S.p1.cur] === GRID[st.cur] && S.p1.color === st.color ? (st.color + 1) % PALETTES.length : st.color; }
  S[p].done = true; renderOpts(p); SFX.confirm(); side.classList.remove('ready'); void side.offsetWidth; side.classList.add('ready'); refreshSel(p, false);
  if (S.p1.done && S.p2.done) setTimeout(() => { if (scene === 'select') enterArts(); }, 750);
}
function unconfirm(p) { S[p].done = false; if (!(p === 'p1' || S.p2.human || G.mode === 'training')) S[p].step = 0; $('.side.' + p).classList.remove('ready'); renderOpts(p); refreshSel(p, false); SFX.back(); }
function stepBack(p) { S[p].step--; SFX.back(); renderOpts(p); refreshSel(p, false); }
function enterSelect() {
  if (curTrack !== 'select') setTrack('select').catch(() => {});
  playAnnouncer('vo_select.ogg?v=2');   // voz «select piñata» con efecto de megáfono
  try { crowdSwell(.5, 4, 2.2); } catch (e) {}   // el público suena al entrar a la selección y se apaga poco a poco
  S.p2.human = (G.mode === 'versus');
  S.p1.done = false; S.p2.done = soloPick(); S.p1.step = S.p2.step = 0; S.stagePick = false; stagePickRender(); selStageBg(); renderOpts('p1'); renderOpts('p2');
  $$('.side').forEach(s => s.classList.remove('ready'));
  show('select'); buildGrid(); refreshSel('p1', false); refreshSel('p2', false);
  $('.side.p2').style.visibility = soloPick() ? 'hidden' : '';
  $('#modeTag').textContent = G.mode === 'versus' ? '' : MODE_NAME[G.mode] + (G.mode === 'training' ? ' · J1 ELIGE TAMBIÉN AL MUÑECO' : G.mode === 'cpu' || G.mode === 'fiesta' ? ' · J1 ELIGE AL RIVAL' : G.mode === 'cpucpu' ? ' · J1 ELIGE A LOS DOS' : '');
}
// botón ATRÁS de la selección: deshace un paso (como ESC); sin nada elegido vuelve al menú
function selBack() {
  if (scene !== 'select' || lockT) return;
  if (S.stagePick) { S.stagePick = false; stagePickRender(); unconfirm(S.p2.done && !soloPick() ? 'p2' : 'p1'); return; }
  if (!soloPick()) {
    if (S.p2.done) return unconfirm('p2');
    if (S.p2.step) return stepBack('p2');
  }
  if (S.p1.done) return unconfirm('p1');
  if (S.p1.step) return stepBack('p1');
  // sin nada elegido: para salir hay que MANTENER (ver backHoldStep)
}
$('#selBack').addEventListener('pointerdown', e => { if (e.button > 0) return; BACK_MOUSE = true; if (selAtStart()) BACK_HOLD = 1; });
addEventListener('pointerup', () => { BACK_MOUSE = false; }); addEventListener('pointercancel', () => { BACK_MOUSE = false; });
$('#selBack').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); selBack(); });
function selectStep() {
  // sin parpadeo en la selección
  if (lockT) return;
  if (backHoldStep()) return;
  if (S.stagePick) {
    const I = menuInput(-1);
    if (I.left || I.up) stagePickMove(-1); else if (I.right || I.down) stagePickMove(1); else if (I.ok) stagePickOk();
    else if (I.back) { S.stagePick = false; stagePickRender(); unconfirm(S.p2.done && !soloPick() ? 'p2' : 'p1'); }
    return;
  }
  const human2 = S.p2.human;
  const i1 = menuInput(human2 ? 0 : -1), i2 = human2 ? menuInput(1) : null;
  const drive = (p, I) => {
    const st = S[p];
    if (st.step === 1 && p === 'p2' && cpuPick()) {
      const n = hasSkinRow(GRID[st.cur]) ? 3 : 2; st.cr = Math.min(st.cr || 0, n - 1);
      if (I.up || I.down) { st.cr = (st.cr + (I.down ? 1 : n - 1)) % n; SFX.move(); renderOpts(p); }
      else if (I.left || I.right) {
        if (st.cr === 0) SET.cpuLevel = clamp(SET.cpuLevel + (I.right ? 1 : -1), 1, CPU_MAX);
        else if (st.cr === 1) st.color = nextColor(GRID[st.cur], st.color, I.right ? 1 : -1);
        else if (SKIN2[GRID[st.cur]]) st.skin = st.skin ? 0 : 1;
        else { st.color = 0; st.peek = !st.peek; st.peekId = GRID[st.cur]; SFX.deny(); renderOpts(p); refreshSel(p, false); return; }
        SFX.move(); renderOpts(p); refreshSel(p, false);
      } else if (I.ok) confirmSel(p); return; }
    if (st.step === 1) { if (I.left || I.right) { st.color = nextColor(GRID[st.cur], st.color, I.right ? 1 : -1); SFX.move(); renderOpts(p); refreshSel(p, false); } else if ((I.up || I.down) && hasSkinRow(GRID[st.cur])) { if (!SKIN2[GRID[st.cur]]) { st.color = 0; st.peek = !st.peek; st.peekId = GRID[st.cur]; SFX.deny(); renderOpts(p); refreshSel(p, false); return; } st.skin = st.skin ? 0 : 1; SFX.move(); renderOpts(p); refreshSel(p, false); } else if (I.ok) confirmSel(p); return; }
    if (st.step === 2) { if (I.left || I.right || I.up || I.down) { st.ctrl = st.ctrl === 'AUTO' ? 'NORMAL' : 'AUTO'; SFX.move(); renderOpts(p); } else if (I.ok) confirmSel(p); return; }
    if (I.left) moveCur(p, -1, 0); else if (I.right) moveCur(p, 1, 0); else if (I.up) moveCur(p, 0, -1); else if (I.down) moveCur(p, 0, 1); else if (I.ok) confirmSel(p);
  };
  const back = (p, I) => I.back && S[p].step > 0 && !S[p].done ? (stepBack(p), true) : false;
  if (human2) {
    if (!S.p1.done) { if (back('p1', i1)) return; if (i1.back && !S.p2.done && !S.p2.step) return; drive('p1', i1); } else if (i1.back) unconfirm('p1');
    if (!S.p2.done) { if (!back('p2', i2)) drive('p2', i2); } else if (i2.back) unconfirm('p2');
    return;
  }
  if (!S.p1.done) { if (back('p1', i1)) return; if (i1.back) return; drive('p1', i1); }   // salir: mantener
  else if (soloPick()) { if (i1.back) unconfirm('p1'); }
  else if (!S.p2.done) { if (back('p2', i1)) return; if (i1.back) unconfirm('p1'); else drive('p2', i1); }
  else if (G.mode === 'training' && i1.back) unconfirm('p2');
}

/* =====================================================================
   SUPER ART (estilo Street Fighter III): 3 súpers por luchador, se elige uno
   ===================================================================== */
const AR = { p1: { v: 0, done: false }, p2: { v: 0, done: false, human: false } };
const ROMAN = ['I', 'II', 'III'];
function enterArts() {
  G.p1.id = GRID[S.p1.cur];
  if (!soloPick()) G.p2.id = GRID[S.p2.cur];
  G.p2.cpu = !S.p2.human; G.p1.cpu = false;
  G.p1.sa = G.p2.sa = 0;   // ya no se elige: los 3 súpers están disponibles con comandos distintos
  G.p1.color = S.p1.color; G.p2.color = S.p2.color; G.p1.skin = SKIN2[G.p1.id] ? (S.p1.skin || 0) : 0; G.p2.skin = SKIN2[G.p2.id] ? (S.p2.skin || 0) : 0;
  if (G.mode === 'cpucpu') { G.p1.ctrl = 'NORMAL'; G.p2.ctrl = 'NORMAL'; G.p2.level = CPU_MAX; return enterStages(); }
  // color y control ya se eligieron en la selección de personaje
  CT.p1 = { v: S.p1.ctrl, done: true }; CT.p2 = { v: S.p2.ctrl, done: true, human: S.p2.human };
  return afterCtrl();
  AR.p1 = { v: G.p1.sa || 0, done: false }; AR.p2 = { v: G.p2.sa || 0, done: !S.p2.human, human: S.p2.human };
  show('arts'); renderArts();
}
function renderArts() {
  const box = $('#arts .cards'); box.innerHTML = '';
  for (const p of ['p1', 'p2']) {
    if (p === 'p2' && !AR.p2.human) {
      if (soloPick()) continue;
      box.insertAdjacentHTML('beforeend', `<div class="card done"><div class="who">${G.mode === 'training' ? 'MUÑECO' : 'CPU'} · ${CHARS[G.p2.id].name}</div><div class="opt"><h4>AL AZAR</h4><p>La CPU elige su Super Art al empezar.</p></div></div>`);
      continue;
    }
    const c = AR[p], id = G[p].id, arts = SUPER_ARTS[id].slice(0, 3);   // (el 4.º súper de Llamato se abre solo en MODO INSULIN)
    const card = document.createElement('div'); card.className = 'card' + (c.done ? ' done' : '');
    card.innerHTML = `<div class="who">${p === 'p1' ? 'J1' : 'J2'} · ${CHARS[id].name}<small>${c.done ? '¡LISTO!' : ''}</small></div>` +
      arts.map((a, i) => `<div class="opt${c.v === i ? ' sel' : ''}" data-v="${i}"><h4>${ROMAN[i]} · ${a.name}</h4><p>${a.desc}</p><p class="lv">NIVELES ${'●'.repeat(a.stocks)}${'○'.repeat(3 - a.stocks)}</p></div>`).join('');
    card.querySelectorAll('.opt').forEach(o => o.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ac(); if (c.done) return; c.v = +o.dataset.v; artConfirm(p); }));
    box.appendChild(card);
  }
}
function artConfirm(p) {
  AR[p].done = true; SFX.confirm(); renderArts();
  if (AR.p1.done && AR.p2.done) setTimeout(() => { if (scene === 'arts') { G.p1.sa = AR.p1.v; if (AR.p2.human) G.p2.sa = AR.p2.v; else G.p2.sa = (Math.random() * 3) | 0; enterCtrl(); } }, 400);
}
function artsStep() {
  if (lockT) return;
  const ps = AR.p2.human ? [['p1', menuInput(0)], ['p2', menuInput(1)]] : [['p1', menuInput(-1)]];
  for (const [p, I] of ps) {
    const c = AR[p];
    if (!c.done) {
      if (I.up || I.left) { c.v = (c.v + 2) % 3; SFX.move(); renderArts(); }
      else if (I.down || I.right) { c.v = (c.v + 1) % 3; SFX.move(); renderArts(); }
      else if (I.ok) artConfirm(p);
      else if (I.back) { if (p === 'p1' || !AR.p1.done) { SFX.back(); enterSelect(); return; } }
    } else if (I.back) { c.done = false; SFX.back(); renderArts(); }
  }
}

/* =====================================================================
   SELECCIÓN DE CONTROL: AUTO / NORMAL (GDD §5)
   ===================================================================== */
const CT = { p1: { v: 'NORMAL', done: false }, p2: { v: 'NORMAL', done: false, human: false } };
const CTRL_TXT = {
  AUTO: { t: 'Especiales con un botón: SP, →+SP, ↓+SP. Súper con SU. Pulsa LP varias veces para un combo automático.', d: 'Daño: especiales 80% · combo automático 85%' },
  NORMAL: { t: '6 botones (3 puños y 3 patadas). Comandos clásicos: ↓↘→ / →↓↘ / ↓↙← + puño. Cadenas ligero → medio → fuerte. Súper: ↓↘→↓↘→ + puño.', d: 'Daño completo: 100%' },
};
function enterCtrl() {
  G.p1.id = GRID[S.p1.cur];
  if (G.mode === 'arcade' || G.mode === 'tutorial') G.p2.id = null; else G.p2.id = GRID[S.p2.cur];
  G.p2.cpu = !S.p2.human;
  CT.p1 = { v: SET.ctrl.p1, done: false }; CT.p2 = { v: SET.ctrl.p2, done: !S.p2.human, human: S.p2.human };
  show('ctrl'); renderCtrl();
}
function renderCtrl() {
  const box = $('#ctrl .cards'); box.innerHTML = '';
  for (const p of ['p1', 'p2']) {
    if (p === 'p2' && !CT.p2.human) {
      if (soloPick()) continue;
      const lvl = cpuLvName(SET.cpuLevel);
      box.insertAdjacentHTML('beforeend', `<div class="card done"><div class="who">${G.mode === 'training' ? 'MUÑECO' : 'CPU'} · ${CHARS[G.p2.id].name}</div><div class="opt"><h4>${G.mode === 'training' ? 'CONFIGURABLE' : 'CPU ' + lvl}</h4><p>${G.mode === 'training' ? 'Cambia su comportamiento desde la pausa: de pie, agachado, salta, ataca o CPU; y si bloquea.' : 'Usa las mismas reglas que un jugador AUTO. Cambia la dificultad en Opciones.'}</p></div></div>`);
      continue;
    }
    const c = CT[p], ch = CHARS[G[p].id];
    const card = document.createElement('div'); card.className = 'card' + (c.done ? ' done' : '');
    card.innerHTML = `<div class="who">${p === 'p1' ? 'J1' : 'J2'} · ${ch.name}<small>${c.done ? '¡LISTO!' : ''}</small></div>` +
      ['NORMAL', 'AUTO'].map(v => `<div class="opt${c.v === v ? ' sel' : ''}" data-v="${v}"><h4>${v}</h4><p>${CTRL_TXT[v].t}</p><p class="dmg">${CTRL_TXT[v].d}</p></div>`).join('');
    card.querySelectorAll('.opt').forEach(o => o.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ac(); if (c.done) return; c.v = o.dataset.v; ctrlConfirm(p); }));
    box.appendChild(card);
  }
}
function ctrlConfirm(p) {
  CT[p].done = true; SFX.confirm(); renderCtrl();
  if (CT.p1.done && CT.p2.done) setTimeout(() => { if (scene === 'ctrl') afterCtrl(); }, 400);
}
function ctrlStep() {
  if (lockT) return;
  const ps = CT.p2.human ? [['p1', menuInput(0)], ['p2', menuInput(1)]] : [['p1', menuInput(-1)]];
  for (const [p, I] of ps) {
    const c = CT[p];
    if (!c.done) {
      if (I.up || I.down || I.left || I.right) { c.v = c.v === 'AUTO' ? 'NORMAL' : 'AUTO'; SFX.move(); renderCtrl(); }
      else if (I.ok) ctrlConfirm(p);
      else if (I.back) { if (p === 'p1' || !CT.p1.done) { SFX.back(); enterSelect(); return; } }
    } else if (I.back) { c.done = false; SFX.back(); renderCtrl(); }
  }
}
function afterCtrl() {
  G.p1.ctrl = CT.p1.v; G.p2.ctrl = CT.p2.human || G.mode === 'training' ? CT.p2.v : cpuPick() ? 'NORMAL' : 'AUTO'; G.p2.level = SET.cpuLevel;
  if (G.mode === 'arcade') return startArcade();
  if (G.mode === 'tutorial') { G.p2 = { id: G.p1.id === 'llama' ? 'gator' : 'llama', ctrl: 'NORMAL', cpu: true, level: 1 }; G.stage = 'training'; return enterVS(); }
  enterStages();
}

/* =====================================================================
   SELECCIÓN DE ESCENARIO (incluye TRAINING STAGE)
   ===================================================================== */
let STG_I = 0; const THUMBS = {};
function buildThumbs() { for (const s of STAGES) THUMBS[s.id] = stageThumb(s.id, 320, 180); }
/* Escenario de fondo en la selección: se ve detrás de los luchadores elegidos, y se escoge ahí mismo */
const SEL_BG = {};
/* Modo ALEATORIO: entrada extra al final de la lista; se resuelve a un escenario real al confirmar */
const RANDOM_STG = { id: 'random', name: 'ALEATORIO', desc: 'Un escenario distinto al azar en cada combate.' };
const STG_LIST = [...STAGES, RANDOM_STG];
function resolveStage() { if (G.stage === 'random') { const p = STAGES.filter(s => s.id !== 'training'); G.stage = p[(Math.random() * p.length) | 0].id; } }
/* ESCENARIO ALEATORIO: muestra todos los escenarios pasando muy rápido (fondo de la selección y miniatura de la cuadrícula) */
let RC_T = null, RC_I = 0;
function randomCycle(on) {
  if (!on) { if (RC_T) { clearInterval(RC_T); RC_T = null; } return; }
  if (RC_T) return;
  const ids = STAGES.filter(s => s.id !== 'training').map(s => s.id);
  const tick = () => {
    if (G.stage !== 'random' && !(scene === 'stages' && STG_LIST[STG_I] && STG_LIST[STG_I].id === 'random')) { randomCycle(false); return; }
    const id = ids[RC_I++ % ids.length];
    const cv = $('#selStage'); if (cv && G.stage === 'random' && scene === 'select') { if (!SEL_BG[id]) { try { SEL_BG[id] = stageThumb(id, 1280, 720); } catch (e) { return; } } const x = cv.getContext('2d'); x.clearRect(0, 0, 1280, 720); x.drawImage(SEL_BG[id], 0, 0); }
    const rc = $('#sgrid .sc.rnd canvas'); if (rc && THUMBS[id]) { const x = rc.getContext('2d'); x.drawImage(THUMBS[id], 0, 0, rc.width, rc.height); }
  };
  RC_T = setInterval(tick, 140); tick();   // muy rápido, pero se alcanza a ver cada escenario (~8 cuadros cada uno)
}
function selStageBg() {
  const cv0 = $('#selStage');
  if (G.stage === 'random' && cv0) { randomCycle(true); return; }
  randomCycle(false);
  const id = G.stage && STAGES.some(s => s.id === G.stage) ? G.stage : STAGES[0].id, cv = $('#selStage'); if (!cv) return;
  if (!SEL_BG[id]) { try { SEL_BG[id] = stageThumb(id, 1280, 720); } catch (e) { return; } }
  const x = cv.getContext('2d'); x.clearRect(0, 0, 1280, 720); x.drawImage(SEL_BG[id], 0, 0);
  cv.classList.remove('pan'); void cv.offsetWidth; cv.classList.add('pan');   // vuelve a empezar el paneo con cada escenario
}
function stagePickRender() {
  const b = $('#stagePick'), s = STG_LIST[STG_I]; b.classList.toggle('on', !!S.stagePick); $('#select').classList.toggle('picking', !!S.stagePick);
  if (!S.stagePick) return;
  b.innerHTML = `<small>ESCENARIO</small><div><b data-d="-1">◀</b><span>${tr(s.name)}</span><b data-d="1">▶</b></div><em>${tr(s.desc)}</em><i>${STG_I + 1} / ${STG_LIST.length} · ACEPTAR para pelear</i><u>${tr('ACEPTAR')}</u>`;
  b.querySelectorAll('b').forEach(e => e.addEventListener('pointerdown', ev => { if (ev.button > 0) return; ev.preventDefault(); stagePickMove(+e.dataset.d); }));
  for (const el of [b.querySelector('span'), b.querySelector('u')]) el.addEventListener('pointerdown', ev => { if (ev.button > 0) return; ev.preventDefault(); stagePickOk(); });
}
function stagePickMove(d) { STG_I = (STG_I + d + STG_LIST.length) % STG_LIST.length; G.stage = STG_LIST[STG_I].id; SFX.move(); selStageBg(); stagePickRender(); }
function stagePickOk() { S.stagePick = false; stagePickRender(); G.stage = STG_LIST[STG_I].id; resolveStage(); SFX.confirm(); enterVS(); }
function enterStages() {
  if (scene === 'select') {   // se elige sin salir de la pantalla de selección
    S.stagePick = true; STG_I = Math.max(0, STG_LIST.findIndex(s => s.id === (G.mode === 'training' ? 'training' : G.stage && STG_LIST.some(q => q.id === G.stage) ? G.stage : 'carnival')));
    G.stage = STG_LIST[STG_I].id; selStageBg(); stagePickRender(); lockT = 8; return;
  }
  show('stages');
  const box = $('#sgrid'); box.innerHTML = '';
  STG_I = Math.max(0, STG_LIST.findIndex(s => s.id === (G.mode === 'training' ? 'training' : G.stage)));
  STG_LIST.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'sc' + (s.id === 'training' ? ' tr' : '');
    if (THUMBS[s.id]) d.appendChild(THUMBS[s.id]);
    else if (s.id === 'random') { d.classList.add('rnd'); const rc = mkCanvas(320, 180); d.appendChild(rc); }   // miniatura que cambia de escenario rápido
    d.insertAdjacentHTML('beforeend', `<span>${s.name}</span>`);
    d.addEventListener('pointerenter', () => { if (MOUSE_ON && STG_I !== i) { STG_I = i; SFX.move(); refreshStages(); } });
    d.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ac(); STG_I = i; confirmStage(); });
    box.appendChild(d);
  });
  refreshStages();
}
function refreshStages() { $$('#sgrid .sc').forEach((d, i) => d.classList.toggle('sel', i === STG_I)); randomCycle(true); const s = STG_LIST[STG_I]; $('#stages .desc').textContent = s.name + ' — ' + s.desc; }
function confirmStage() { G.stage = STG_LIST[STG_I].id; resolveStage(); SFX.confirm(); enterVS(); }
function stagesStep() {
  if (lockT) return; const I = menuInput(-1), n = STG_LIST.length;
  if (I.left) { STG_I = (STG_I + n - 1) % n; SFX.move(); refreshStages(); }
  else if (I.right) { STG_I = (STG_I + 1) % n; SFX.move(); refreshStages(); }
  else if (I.up || I.down) { STG_I = (STG_I + 4) % n; SFX.move(); refreshStages(); }
  else if (I.ok) confirmStage();
  else if (I.back) { SFX.back(); enterSelect(); }
}

/* =====================================================================
   ARCADE: cinco rivales, relato de inicio y final (GDD §11)
   ===================================================================== */
let STORY_NEXT = null;
function showStory(id, title, text, next) {
  const ch = CHARS[id]; show('story');
  const pic = $('#story .pic'); pic.src = SRCX(ch.big); pic.style.scale = ch.bigFace === 1 ? '1 1' : '-1 1';
  $('#story h2').textContent = title; $('#story .txt').textContent = text; STORY_NEXT = next; lockT = 30;
}
function storyStep() { if (lockT) return; const I = menuInput(-1); if (I.ok || I.back || pointerJust) { SFX.confirm(); const n = STORY_NEXT; STORY_NEXT = null; if (n) n(); } }
function startArcade() {
  const others = PLAYABLE.filter(k => k !== G.p1.id);
  for (let i = others.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [others[i], others[j]] = [others[j], others[i]]; }
  const stg = STAGES.filter(s => s.id !== 'training').map(s => s.id).sort(() => Math.random() - .5);
  G.arc = { ladder: others.slice(0, 5), stages: stg, idx: 0 };
  showStory(G.p1.id, CHARS[G.p1.id].name, CHARS[G.p1.id].intro + '  El torneo está por comenzar: cinco rivales te esperan.', nextArcade);
}
function nextArcade() {
  const A = G.arc; G.p2 = { id: A.ladder[A.idx], ctrl: 'NORMAL', cpu: true, level: clamp(SET.cpuLevel - 1 + A.idx, 1, Math.max(3, SET.cpuLevel)), sa: (Math.random() * 3) | 0 };
  G.stage = A.stages[A.idx % A.stages.length]; enterVS();
}

/* =====================================================================
   VS (pantalla de carga)
   ===================================================================== */
/* Del face off al combate: el contorno VS se agranda y dentro de él aparece el escenario, hasta cubrir la pantalla */
const VS_SHAPE = [[121,179],[584,134],[625,366],[826,112],[1316,30],[1165,196],[1764,146],[1497,446],[1457,397],[1425,440],[1513,547],[1334,780],[567,838],[609,785],[392,835],[282,376]];   // silueta de vs_outline.webp (1821×864)
const VS_TIME = 2000;
function vsWhoosh() {   // acercamiento: ruido filtrado que sube de tono y volumen, como un golpe de aire cortado
  const a = ac(); if (!a) return; const t = a.currentTime, d = VS_TIME / 1000, n = Math.floor(a.sampleRate * (d + .1)), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + d * .92);
  const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55, t + d * .85); g.gain.exponentialRampToValueAtTime(.0001, t + d + .08);
  s.connect(f).connect(g).connect(SFX_GAIN); s.start(t); s.stop(t + d + .1);
}
function vsTransition() {
  try { vsWhoosh(); } catch (e) {}
  startFight(); if (FT && !FT.net) FT.vsHold = true; talkStart();   // rivales: presentación con diálogo antes del combate (se puede saltar)
  const v = $('#vs'), f = $('#fight'), o = $('#vsZoom'), t0 = performance.now();
  const CX = 942, CY = 434, BASE = 420 / 1821;   // centro de la silueta (se expande parejo, sin irse hacia abajo) · tamaño inicial
  v.classList.add('under'); f.classList.add('over'); o.style.display = 'block';
  const end = () => { if (FT) FT.vsHold = false; v.classList.remove('under'); f.classList.remove('over'); f.style.clipPath = ''; o.style.display = 'none'; };
  const step = () => {
    const p = clamp((performance.now() - t0) / VS_TIME, 0, 1);
    if (p >= 1 || scene !== 'fight') return end();
    const k = BASE * Math.pow(32, p * p);
    f.style.clipPath = 'polygon(' + VS_SHAPE.map(([x, y]) => `${640 + (x - CX) * k}px ${360 + (y - CY) * k}px`).join(',') + ')';
    o.style.transform = `translate(${640 - CX * k}px, ${360 - CY * k}px) scale(${k})`;
    requestAnimationFrame(step);
  };
  step();
}
function enterVS() {
  // J1 VS CPU jugando del lado azul: la CPU pasa a la izquierda
  if (G.mode === 'cpu' && DEVMAP && !DEVMAP[0] && !G.p1.cpu) { const a = G.p1, b = G.p2; G.p1 = Object.assign({}, b, { cpu: true }); G.p2 = Object.assign({}, a, { cpu: false }); }
  const a = CHARS[G.p1.id], b = CHARS[G.p2.id], v = $('#vs');
  v.querySelector('.l').style.setProperty('--c', a.col); v.querySelector('.r').style.setProperty('--c', b.col);
  const li = v.querySelector('.l img'), ri = v.querySelector('.r img'); li.style.display = ri.style.display = ''; v.querySelector('.stg').style.display = v.querySelector('.mode').style.display = '';
  // los mismos retratos que la selección; a la izquierda, la versión ya volteada si existe (el kanji 菓 de Karameru nunca se espeja)
  const portrait = (img, ch, face, color) => {
    const F = SEL_FRAME[frameKey(ch.id, color)], own = F && face === 1 && F.imgR;
    img.src = SRCX(own || (F && F.img) || ch.big); img.style.scale = !own && ch.bigFace !== face ? '-1 1' : '1 1';
  };
  portrait(li, a, 1, G.p1.skin); portrait(ri, b, -1, G.p2.skin);
  ri.style.filter = a.id === b.id && (G.p1.skin || 0) === (G.p2.skin || 0) && (G.p1.color || 0) === (G.p2.color || 0) ? 'hue-rotate(160deg) saturate(1.2)' : (G.p2.color ? `hue-rotate(${PALETTES[G.p2.color].hue}deg) saturate(1.15)` : '');
  v.querySelector('.l .nm').innerHTML = '<small>' + (G.p1.cpu ? 'CPU' : 'PLAYER 1') + '</small>' + a.name; v.querySelector('.r .nm').innerHTML = '<small>' + (G.p2.cpu ? 'CPU' : 'PLAYER 2') + '</small>' + b.name;
  const st = STAGES.find(s => s.id === G.stage);
  v.querySelector('.stg').textContent = '— ' + st.name + ' —';
  { const sc = v.querySelector('.stcard'); sc.querySelector('b').textContent = st.name; const cv = sc.querySelector('canvas'), x = cv.getContext('2d'); x.clearRect(0, 0, 256, 112); try { if (!SEL_BG[st.id]) SEL_BG[st.id] = stageThumb(st.id, 1280, 720); x.drawImage(SEL_BG[st.id], 0, 24, 1280, 560, 0, 0, 256, 112); } catch (e) {} const ld = v.querySelector('.vload i'); ld.classList.remove('go'); void ld.offsetWidth; ld.classList.add('go'); }   // tarjeta del escenario + barra de carga
  v.querySelector('.mode').textContent = MODE_NAME[G.mode] + (G.mode === 'arcade' ? ` · COMBATE ${G.arc.idx + 1} DE ${G.arc.ladder.length}` : '') + (G.mode === 'cpucpu' ? ` · ${cpuLvName(CPU_MAX)}` : G.p1.cpu ? ` · J2 ${G.p2.ctrl}` : ` · J1 ${G.p1.ctrl}` + (G.p2.cpu ? '' : ` · J2 ${G.p2.ctrl}`));
  v.querySelectorAll('.half,.vsbig,.stg').forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  show('vs'); tone(110, .5, 'sawtooth', .15, .5); SFX.vsDrop();   // VS completo de una vez, con su sonido
  setTimeout(() => { if (scene === 'vs') vsTransition(); }, 3200);
}

/* =====================================================================
   COMBATE
   ===================================================================== */
let FT = null;
function startFight() {
  const tr = G.mode === 'training' ? (G.trials ? { dummy: 'stand', block: 'none', refill: true, meter: 'inf', boxes: false, reset: 'center' } : Object.assign({}, G.tset)) : G.mode === 'tutorial' ? { dummy: 'stand', block: 'none', refill: true, meter: 'inf', boxes: false } : undefined;
  const cfg = {
    mode: G.mode === 'cpu' || G.mode === 'cpucpu' || G.mode === 'fiesta' ? 'versus' : G.mode, noFiesta: G.mode === 'story', immortal1: G.mode === 'story' && STORY_TEST, seed: (Math.random() * 2 ** 31) | 0, training: tr, geo: STAGE_GEO[G.stage],
    p1: { id: G.p1.id, ctrl: G.p1.ctrl, sa: G.p1.sa || 0, cpu: G.mode === 'cpucpu' || !!G.p1.cpu, level: G.mode === 'cpucpu' || (G.mode === 'story' && G.p1.cpu) ? CPU_MAX : SET.cpuLevel, color: G.p1.color || 0, skin2: SKIN2[G.p1.id] ? (G.p1.skin ? 1 : 0) : undefined }, p2: { id: G.p2.id, ctrl: G.p2.cpu ? (G.mode === 'tutorial' ? 'NORMAL' : G.mode === 'training' ? (G.p2.ctrl || 'NORMAL') : (G.p2.ctrl || 'AUTO')) : G.p2.ctrl, cpu: G.p2.cpu, level: G.mode === 'cpucpu' ? CPU_MAX : G.p2.level, sa: G.p2.sa || 0, color: G.p2.id === G.p1.id && (G.p2.skin || 0) === (G.p1.skin || 0) && (G.p2.color || 0) === (G.p1.color || 0) ? ((G.p1.color || 0) + 1) % 4 : (G.p2.color || 0), skin2: SKIN2[G.p2.id] ? (G.p2.skin ? 1 : 0) : undefined },
  };
  beginSim(cfg, null);
}
function beginSim(cfg, replay) {
  proRemove();
  if ([cfg.p1, cfg.p2].some(p => CHARS[p.id] && CHARS[p.id].gun)) try { ['sfx_reload1', 'sfx_cock', 'sfx_deagle', 'sfx_boom', 'sfx_toss', 'sfx_bounce', 'sfx_reload'].forEach(n => playSample(n, 0)); } catch (e) {}   // precarga los sonidos del pistolero
  try { crowdHush(.1); ['round1', 'round2', 'final', 'brawl', 'fiest', 'ko'].forEach(n => playSample('vo_' + n + '.ogg', 0)); playSample('sfx_counter.ogg', 0); [1, 2, 3].forEach(n => playSample('vo_dale' + n + '.ogg', 0)); playSample('music_crowd.wav', 0); } catch (e) {}
  try { ['sfx_hit1', 'sfx_hit2', 'sfx_hit3', 'sfx_hit4', 'sfx_block', 'sfx_parry'].concat([cfg.p1, cfg.p2].some(p => p.id === 'llama') ? ['sfx_trio3', 'sfx_splat'] : []).forEach(n => playSample(n, 0)); } catch (e) {}   // golpes, bloqueo y el 3er golpe del SUGAR IMPACT: listos desde el principio
  if ([cfg.p1, cfg.p2].some(p => CHARS[p.id] && CHARS[p.id].seals)) try { ['sfx_seal1', 'sfx_seal2', 'sfx_seal3', 'sfx_katsu'].forEach(n => playSample(n, 0)); } catch (e) {}
  try { applyStageLight(G.stage); } catch (e) {}
  if (G.stage === 'parque_mexicano') try { PARQUE.build(); } catch (e) {}   // capas de las lámparas listas antes del combate
  FX = []; CANDIES = []; SHARDS = []; RINGS = []; NOTICES = []; hudAnim = banner = superCut = null; whiteout = 0; shakeAmt = 0; barCv = null;
  prevHeld[0] = prevHeld[1] = 0;
  FT = { cfg, sim: new Sim(cfg), cam: (cfg.geo ? (cfg.geo.wl + cfg.geo.wr) / 2 : 960) - 640, tick: 0, paused: false, list: null, view: null, replay, ri: 0, endT: 0, hist: [], sweet: {}, fsGlow: [], fsDone: 0, tut: G.mode === 'tutorial' && !replay ? { i: 0, prog: {}, doneT: 0, endT: 0 } : null };
  if (FT.sim.training) FT.sim.resetPositions(G.trials ? 'center' : G.tset.reset);
  FT.stageAt = G.stage; FT.rec = null; FT.pi = 0;
  if (G.mode === 'training' && G.trials && !replay) { const prev = G.trialSt && G.trialSt.id === G.p1.id ? G.trialSt : null; FT.trial = { list: buildTrials(G.p1.id), i: prev ? prev.i : 0, k: 0, done: 0, drop: 0, tag: '', last: '', cleared: prev ? prev.cleared : {} }; G.trialSt = { id: G.p1.id, i: FT.trial.i, cleared: FT.trial.cleared }; }
  $$('#fight .ovl').forEach(o => o.classList.remove('on'));
  show('fight'); duckMusic(1);
  const st = STAGES.find(s => s.id === G.stage), mus = G.mode === 'story' || G.storyTut ? ((STORY[G.storyLv - 1] || {}).music || 'story') : st.music; setTrack(mus).catch(() => {}); beatMapLoad(mus);   // HISTORIA: sigue su pista donde iba, sin reiniciarla
  if (G.mode !== 'story') setTimeout(() => { const ins = TRACKS.insulin; if (ins && ins.preload === 'none' && curTrack !== 'insulin') { ins.preload = 'auto'; ins.load(); } }, 5000);   // deja lista la pista INSULIN sin competir con la del escenario   // ritmo para el aura INSULIN
}
const fighterOf = (s, side) => side === 1 ? s.p1 : s.p2;
function contactX(s, side, x) {   // golpes y bloqueos se ven justo donde se tocan las figuras (el borde del que recibe)
  if (typeof contactPlus === 'function') { const v = contactPlus(s, side); if (v != null) return v; }   // PULIDO: con hojas propias, en la punta del puño o del pie que se ve (js/pulido.js)
  const d = fighterOf(s, side), a = fighterOf(s, side === 1 ? 2 : 1); if (!d || !a) return x;
  const dir = d.x >= a.x ? 1 : -1; return d.x - dir * (d.hw * .95 + (d.gap || 0));
}
function humanSide(side) { if (G.mode === 'cpucpu') return false; return side === 1 ? !G.p1.cpu : !G.p2.cpu; }
function rumbleSide(side, a, b, ms) { if (FT.replay) return; if (FT.net) { if (side === (NET.host ? 1 : 2)) rumble(0, a, b, ms); return; } if (humanSide(side)) { const d = DEVMAP && DEVMAP[side - 1]; if (!DEVMAP) rumble(side - 1, a, b, ms); else if (d && d.pad != null) rumble(d.pad, a, b, ms); } }

/* FIESTALITY: el letrero y la voz salen juntos */
function vo(name, text) { if (!SET.announcer) return; const n = 'vo_' + name + '.ogg'; playSample(n, 1, () => { const S = SAMPLES[n]; if (S && S.load) S.load.then(() => S.buf ? playSample(n, 1) : announce(text)); else announce(text); }); }   // voces grabadas de ronda (si aún cargan, se espera)
function fiestaBanner() { daleStop(); banner = { t: 'FIESTALITY!', big: 120, t0: FT.tick, dur: 170, y: 260 }; if (SET.announcer && !megaphone('vo_fiest.ogg', 1)) vo('fiest', 'Fiestality!'); crowdSwell(.28, 6); }

/* FIESTALITY por arquetipo: efectos de dibujo y sonido de cada golpe (la simulación solo manda el evento) */
function fsActFX(s, e) {
  const C = { kara: '#8fd0ff', llama: '#ffb43a', yogetta: '#ff6ad5', kat: '#c9a2ff', gator: '#8be22a', pig: '#ff8fb0' }, w = fighterOf(s, e.f), col = C[w.id] || '#ffe14d';
  switch (e.k) {
    case 'charge':   // carga la bola de caramelo
      SFX.superFx(); RINGS.push({ x: e.x, y: e.y, r: 60, a: 1 }); sugar(e.x, e.y, 30); sparks(e.x, e.y, col, 20, true);
      for (let i = 0; i < 5; i++) setTimeout(() => { sparks(e.x, e.y, col, 8, true); tone(300 + i * 140, .12, 'triangle', .08, 200); }, i * 80);
      break;
    case 'beam': {   // dispara: estela de dulce hasta la piñata
      SFX.proj(); tone(180, .5, 'sawtooth', .14, -120); shake(10);
      const n = 12; for (let i = 0; i <= n; i++) { const u = i / n; sparks(e.x0 + (e.x - e.x0) * u, e.y0 + (e.y - e.y0) * u, col, 4, true); }
      candyBurst(e.x, e.y, 16, e.dir, 1.4, fighterOf(s, e.l).id); if (!SET.reduceFlash) whiteout = 3; break;
    }
    case 'punch':   // ráfaga: cada golpe un poco más agudo
      playHit(e.n % 3 === 2 ? 'H' : 'M', e.n & 1, e.n + 1); FX.push({ k: 'hitfx', x: e.x - e.dir * 30, y: e.y + ((e.n * 37) % 60) - 30, dir: e.dir, age: 0, life: 18, sc: .9 });
      candyBurst(e.x, e.y, 4, e.dir, 1, fighterOf(s, e.l).id); shake(4); fighterOf(s, e.l).flash = 4; break;
    case 'blink':   // desaparece en humo
      sugar(e.x, e.y, 30); for (let k = 0; k < 10; k++) FX.push({ k: 'steam', x: e.x + (Math.random() - .5) * 90, y: e.y + (Math.random() - .5) * 140, vx: (Math.random() - .5) * 2, vy: -.6 - Math.random(), r: 18 + Math.random() * 18, life: 36, max: 36 });
      SFX.dash(); tone(1600, .2, 'sine', .08, -1200); break;
    case 'slash': {   // garrazos de lado a lado: cada pasada deja un tajo cruzado en la dirección en que va
      const L = fighterOf(s, e.l), keep = w.facing; w.facing = e.side || w.facing;
      SFX.whoosh(); playHit('H', e.n & 1, e.n + 1); if (e.big) w.facing = -w.facing;
      w.facing = keep; if (w.id === 'kat') clawX(e.x, e.y, e.side || 1, e.big ? 1.5 : 1, !!e.big);   // FIESTALITY de Minty: zarpazo rojo en X
      sparks(e.x, e.y, col, e.big ? 26 : 12); candyBurst(e.x, e.y, e.big ? 14 : 5, e.side || 1, e.big ? 1.6 : 1, L.id);
      FX.push({ k: 'hitfx', x: e.x, y: e.y, dir: e.side || 1, age: 0, life: 20, sc: e.big ? 1.4 : .9 }); L.flash = 4; shake(e.big ? 14 : 6); rumbleSide(e.l, .6, .7, 120);
      if (e.big && !SET.reduceFlash) whiteout = 4; break;
    }
    case 'stomp':   // pisotón sísmico
      SFX.land(); tone(60 - e.n * 10, .5, 'sine', .3, -20); noise(.3, .25, 180); shake(14 + e.n * 6); dust(e.x); dust(e.x + 120); dust(e.x - 120);
      RINGS.push({ x: e.x, y: e.y - 10, r: 30, a: 1 }); rumbleSide(e.f, .8, .6, 200); rumbleSide(e.l, .8, .6, 200); break;
    case 'sho': SFX.superFx(); tone(220, .35, 'sawtooth', .16, 500); shake(14); RINGS.push({ x: e.x, y: e.y, r: 20, a: 1 }); sparks(e.x, e.y - 60, col, 24, true); dust(e.x); break;
    case 'tatsuS': SFX.whoosh(); RINGS.push({ x: e.x, y: GROUND - 20, r: 30, a: 1 }); FT.focus = { x: e.x, y: e.y + 60, t: 60 }; break;
    case 'tatsuC': {   // riega los dulces del rival (los suyos) en todas direcciones mientras lo desbarata
      const id = fighterOf(s, e.l).id; candyBurst(e.x + (Math.random() - .5) * 80, e.y + (Math.random() - .5) * 120, 5, Math.random() < .5 ? -1 : 1, 1.5, id);
      if (e.n % 3 === 0) { paper(e.x, e.y, 10, Math.random() < .5 ? -1 : 1); sugar(e.x, e.y, 8); }
      fighterOf(s, e.l).flash = 3; break;
    }
    case 'tatsuH': playHit(e.n % 3 === 2 ? 'H' : 'M', e.n & 1, 3 + (e.n % 6)); FX.push({ k: 'hitfx', x: e.x + (Math.random() - .5) * 90, y: e.y + (Math.random() - .5) * 140, dir: Math.random() < .5 ? -1 : 1, age: 0, life: 18, sc: 1 }); shake(5); if (e.n % 4 === 0) tone(110, .25, 'triangle', .1, -40); break;
    case 'tatsuE': SFX.boom(); shake(26); candyBurst(e.x, e.y, 40, 0, 1.8, fighterOf(s, e.l).id); confetti(e.x, e.y, 40); if (!SET.reduceFlash) whiteout = 6; break;
    case 'leap': SFX.jump(); dust(e.x); tone(200, .6, 'triangle', .12, 600); break;
    case 'slam':   // aplastón desde lo alto
      SFX.boom(); shake(28); dust(e.x); candyBurst(e.x, e.y - 20, 30, 0, 1.6, 'wrap'); confetti(e.x, e.y - 40, 30); if (!SET.reduceFlash) whiteout = 5; break;
  }
}

function handleEvents(s) {
  for (const e of s.events) {
    switch (e.type) {
      case 'round': FT.demonPose = null; crowdSwell(.3, 6);   // el público se va animando antes del BRAWL
        if (e.final) { hudAnim = { k: 'title', row: 2, t: 0, hold: 1100, y: 290 }; vo('final', 'Final round!'); }
        else if (e.n === 1) { hudAnim = { k: 'title', row: 0, t: 0, hold: 1100, y: 290 }; vo('round1', 'Round one!'); }
        else if (e.n === 2) { hudAnim = { k: 'title', row: 1, t: 0, hold: 1100, y: 290 }; vo('round2', 'Round two!'); }
        else { banner = { t: 'ROUND ' + e.n, big: 96, t0: FT.tick, dur: 70, y: 290 }; if (SET.announcer) announce('Round ' + e.n); }
        break;
      case 'brawl': hudAnim = { k: 'brawl', t: 0, y: 300 }; SFX.start(); crowdSwell(.8, 3.2, 2.4); vo('brawl', 'Brawl!'); break;   // el público suena mientras se dice BRAWL y se apaga poco a poco (2,4 s) en vez de quedarse sonando
      case 'super': { const f = fighterOf(s, e.f); if (typeof PFX !== 'undefined' && PFX[e.f]) PFX[e.f].sup = FT.tick; if (e.quiet) { SFX.whoosh(); break; } superCut = { f, name: e.name, t: 0, demon: !!e.demon }; playFx('sfx_super_launch.mp3', 1, 1, () => SFX.superFx());   // sonido del super (archivo del autor)
        if (typeof superPlus === 'function') superPlus(s, e);   // PULIDO: capa de sonido debajo del archivo del autor y onda en el piso (js/pulido.js)
        if (e.name === 'LAST BULLET') { playSample('sfx_reload1', 1); setTimeout(() => playSample('sfx_cock', 1), 420); }   // recarga y amartilla durante la animación
        rumbleSide(e.f, .5, 1, 400); paper(f.x, f.y - f.h * .6, 30, f.facing); break; }
      case 'special': SFX.whoosh(); break;
      case 'pushback': if (typeof pushbackPlus === 'function') pushbackPlus(s, e); break;   // PULIDO: empuje en la esquina al 3.er golpe (lo decide js/sim.js; aquí solo se ve y se oye, js/pulido.js)
      case 'insulinBlow': RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); RINGS.push({ x: e.x, y: e.y, r: 60, a: .8 }); sparks(e.x, e.y, '#ff3fa4', 24); shake(9); SFX.whoosh(); if (SFX.boom) SFX.boom(); if (typeof insulinBlowPlus === 'function') insulinBlowPlus(e); break;   // onda del MODO INSULIN
      case 'rcancel': notice('CANCEL!', e.f, '#c58bff'); sparks(e.x, e.y, '#c58bff', 14); RINGS.push({ x: e.x, y: e.y, r: 10, a: .9 }); SFX.press && SFX.press(); break;
      case 'sCancel': notice('SPECIAL CANCEL!', e.f, '#7ff0ff'); sparks(e.x, e.y, '#7ff0ff', 12); RINGS.push({ x: e.x, y: e.y, r: 10, a: .8 }); break;
      case 'crossup': notice('CROSS-UP!', e.f, '#8fe3ff'); break;
      case 'rage':   // MODO INSULIN (35 % de vida): primer plano en cámara lenta sobre el luchador
        if (typeof insulinPlus === 'function' && PULIDO.insulin) { insulinPlus(s, e); break; }   // PULIDO: activación nueva con su letrero y su sonido (js/pulido.js); con PULIDO.insulin = false vuelve la de abajo
        notice('¡INSULIN!', e.f, '#ff3fa4'); confetti(e.x, e.y, 30); RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); rumbleSide(e.f, .6, .8, 250);
        FT.focus = { x: e.x, y: e.y, t: 54 }; shake(6); SFX.counter();
        break;
      case 'ex': notice('EX ' + e.name + '!', e.f, '#7ff0ff'); SFX.counter(); sparks(e.x, e.y, '#7ff0ff', 14); RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); break;
      case 'dizzy': notice('¡MAREADO!', e.f === 1 ? 2 : 1, '#ffe14d'); SFX.counter(); break;
      case 'sblock': { if (typeof PFX !== 'undefined' && PFX[e.f]) PFX[e.f].last = 'chip'; playBlock(e.str === 'H' || e.special || e.isSuper); const d = fighterOf(s, e.f); rumbleSide(e.f, .1, .35, 60); if (d.sbar < SB_MAX * .3) shake(3); break; }
      case 'sbOff': { const d = fighterOf(s, e.f), [x, y] = sbPos(d); FX.push({ k: 'sbfade', x, y, face: d.facing, h: d.h, col: sbCol(d.sbar / SB_MAX), age: 0, life: 14 }); break; }
      case 'sbBreak': { const d = fighterOf(s, e.f), [x, y] = sbPos(d); FX.push({ k: 'sbfade', x, y, face: d.facing, h: d.h, col: 'r', fast: true, age: 0, life: 8 }); notice('¡LOW SUGAR!', e.f === 1 ? 2 : 1, '#ff3a3a'); shake(12); SFX.ko && SFX.block(); rumbleSide(e.f, 1, 1, 300); break; }
      case 'alpha': notice('ALPHA!', e.f, '#ffd21a'); SFX.counter(); sparks(e.x, e.y, '#ffd21a', 16); if (!SET.reduceFlash) whiteout = 4; break;
      case 'kawarimi': FX.push({ k: 'doll', x: e.x, age: 0, life: 110 }); SFX.boom(); candyBurst(e.x, e.y, 34, 0, 1.4, 'wrap'); confetti(e.x, e.y, 30); sugar(e.x, e.y, 30); notice('KAWARIMI!', e.f, '#bfe8ff'); break;
      case 'cling': SFX.land(); sparks(e.x, e.y, '#bfe8ff', 6, true); break;
      case 'demonFinale': superCut = { f: fighterOf(s, e.f), name: 'RAGING DRAGON', t: 0, demon: true, keep: !!e.kill }; FT.focus = null; FT.demonPose = e.f; SFX.superFx(); break;   // gana con el RAGING DRAGON: se queda de espaldas
      case 'cine': FT.focus = { x: e.x, y: e.y, t: e.t }; shake(5); break;   // súper cinemático: cámara encima del impacto
      case 'cineEnd': shake(e.demon ? 30 : 18); if (!SET.reduceFlash) whiteout = e.demon ? 8 : 4; if (e.demon) { banner = { t: 'RAGING DRAGON!', big: 84, t0: FT.tick, dur: 80, y: 300 }; FT.focus = { x: e.x, y: e.y, t: 36 }; } break;
      case 'splat': FT.focus = { x: e.x, y: e.y, t: 40 }; shake(28); candyBurst(e.x, e.y, 36, 0, 1.6, 'wrap'); confetti(e.x, e.y, 30); FT.noHitSfx = FT.tick; playFx('sfx_splat', 1, 1, () => SFX.hitH());   /* sonido propio, sin el letrero WALL SPLAT */ if (!SET.reduceFlash) whiteout = 5; break;
      case 'roll': dust(e.x); dust(e.x - 20); break;
      case 'wallPound': shake(20); sparks(e.x, GROUND - 200, '#ffd21a', 14); candyBurst(e.x, GROUND - 160, 10, 0, 1.2, 'wrap'); break;
      case 'lotusSlam': shake(26); candyBurst(e.x, GROUND - 20, 40, 0, 1.8, 'wrap'); confetti(e.x, GROUND - 40, 40); if (!SET.reduceFlash) whiteout = 6; break;
      case 'target': SFX.whoosh(); break;
      case 'autoFinish': notice('AUTO COMBO x5!', e.f, '#ffd21a'); break;
      case 'swing': SFX.whoosh(); break;
      case 'jump': SFX.jump(); puff(0, fighterOf(s, e.f).x, 1.2, fighterOf(s, e.f).vx > 0); break;
      case 'land': SFX.land(); puff(1, e.x, e.heavy ? 1.6 : 1.2); if (e.heavy) shake(6); if (typeof landPlus === 'function') landPlus(e); break;
      case 'dash': { const f = fighterOf(s, e.f), right = (f.state === 'bdash' ? -f.facing : f.facing) > 0; SFX.dash(); puff(2, f.x + (right ? -50 : 50), 1.3, right); break; }
      case 'grab': SFX.grab(); sparks(e.x, e.y, '#ffd21a', 10); rumbleSide(e.f === 1 ? 2 : 1, .7, .4, 160); break;
      case 'tech': SFX.tech(); sparks(e.x, e.y, '#8fe3ff', 16, true); notice('¡ESCAPE!', 0, '#8fe3ff'); break;
      case 'empty': tone(1800, .03, 'square', .06); tone(1200, .03, 'square', .05, 0, .05); notice('SIN BALAS', e.f, '#ff9b6b'); break;
      case 'reloadEx': notice('EX RELOAD!', e.f, '#7ff0ff'); playSample('sfx_reload1', 1); sparks(e.x, e.y, '#ffd23a', 14); RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); break;
      case 'phantom': notice('PHANTOM ARRAY', e.f, '#c9a2ff'); SFX.counter(); RINGS.push({ x: e.x, y: e.y, r: 10, a: 1 }); sparks(e.x, e.y, '#c9a2ff', 20); break;
      case 'phantomEnd': break;
      case 'reloadStart': reloadSnd(e.f, e.ammo, e.max); break;
      case 'reloadStop': reloadSnd(e.f, -1); break;
      case 'pickup': {   // el pistolero recoge un dulce del piso: +1 bala
        let bi = -1, bd = 1e9; CANDIES.forEach((c, i) => { if (c.ground) { const dd = Math.abs(c.x - e.x); if (dd < bd) { bd = dd; bi = i; } } });
        if (bi >= 0 && bd < 90) { const c = CANDIES.splice(bi, 1)[0]; sparks(c.x, c.y - 10, '#ffd23a', 6); }
        playSample('sfx_reload1', .7); break;
      }
      case 'ricochet': sparks(e.x, e.y, '#ffd23a', 10); tone(2400, .05, 'triangle', .06, -1200); break;
      case 'bounce': playSample('sfx_bounce', .7, SFX.land); break;
      case 'selfBlast': for (let k = 0; k < 26; k++) FX.push({ k: 'steam', x: e.x + (Math.random() - .5) * 160, y: e.y + (Math.random() - .5) * 220, vx: (Math.random() - .5) * 2.4, vy: -.5 - Math.random() * 1.2, r: 22 + Math.random() * 26, life: 50, max: 50 }); playSample('sfx_seal3', .8); FX.push({ k: 'doll', x: e.x, age: 0, life: 240, stay: true }); break;
      case 'poof': sugar(e.x, e.y, 40); confetti(e.x, e.y, 30); sparks(e.x, e.y, '#8fe3ff', 18); SFX.ok(); notice('KAWARIMI!', e.f, '#8fe3ff'); break;
      case 'katsuSnd': playSample('sfx_katsu', 1.8); FT.katsu = 54; break;
      case 'seal': {   // sello de mano: un chasquido por pose + golpe grave que se hunde
        playSample('sfx_seal' + e.n, 1);
        tone(150, .55, 'sine', .3, .35); tone(80, .8, 'triangle', .22, .5); noise(.35, .2, 260); shake(5); rumbleSide(e.f, .5, .2, 160); break;
      }
      case 'blast': playSample('sfx_boom', 1, SFX.boom); FX.push({ k: 'gun', x: e.x, y: e.y - 30, dir: 1, f0: 2, f1: 11, life: 34, max: 34, sc: 2.3 }); candyBurst(e.x, e.y, 10, 0, 1.3, 'wrap'); shake(10); sparks(e.x, e.y, '#ffd21a', 16); break;
      case 'proj': case 'trap':
        if (e.kind === 'grenade') { playSample('sfx_toss', .9, SFX.whoosh); }
        else if (e.kind === 'bullet') { if (e.name === 'LAST BULLET') playSample('sfx_deagle', 1, gunShot); else gunShot(); const f = fighterOf(s, e.f); FX.push({ k: 'gun', x: e.x - e.dir * 20, y: e.y, dir: e.dir, f0: 0, f1: 1, life: 7, max: 7, sc: 1 }); f.recoil = 6; }
        else SFX.proj(); break;
      case 'parry': { if (typeof PFX !== 'undefined' && PFX[e.f]) PFX[e.f].jd = FT.tick;   // SUGAR PARRY (toque →, también en el aire): siempre con sonido, anillos y destello azul
        const d = fighterOf(s, e.f); playFx('sfx_parry', .4, 1, () => SFX.parry(e.low)); notice('SUGAR PARRY!', e.f, '#7fd7ff');
        FX.push({ k: 'pring', x: d.x, y: d.y - d.h * (e.low ? .38 : .55), r: d.h * .62, age: 0, life: PRING_LEN });   // anillo chico → anillo grande (arte del usuario)
        rumbleSide(e.f, .2, .5, 80);
        break;
      }
      case 'armor':   // MODO INSULIN: el golpe se absorbe sin interrumpir el ataque
        SFX.block(); sparks(e.x, e.y, '#ffd21a', 14, true); notice('SUPER ARMOR', e.f, '#ffd21a'); rumbleSide(e.f, .3, .4, 70); break;
      case 'fizzle': sparks(e.x, e.y, '#fff', 10, true); break;
      case 'clash': SFX.block(); sparks(e.x, e.y, '#fff', 14, true); if (!e.eat) notice('¡CHOQUE!', 0, '#fff'); break;   // eat: el proyectil más fuerte se comió al otro y sigue
      case 'hit': { if (typeof PFX !== 'undefined' && PFX[e.f]) { const P = PFX[e.f]; P.last = e.isSuper ? 'super' : 'normal'; P.hurt = FT.tick; P.hurtAmp = SET.reduceMotion ? 0 : e.isSuper ? 22 : e.str === 'H' ? 16 : e.str === 'M' ? 10 : 6; }   // cara de daño y temblor del retrato
        const d = fighterOf(s, e.f), str = e.isSuper ? 'H' : e.str || 'M';
        d.flash = 6;
        { const at = fighterOf(s, e.a); if (at.id === 'kat' && !e.proj && (e.isSuper || e.str === 'H') && !(FT.clawXT > FT.tick - 7)) { FT.clawXT = FT.tick; clawX(contactX(s, e.f, e.x), e.y, e.dir || at.facing, e.isSuper ? 1.15 : .9); } }   // MINTY: marca de garra roja en X en súpers y golpes fuertes
        { const at = fighterOf(s, e.a); if (at.id === 'kat' && at.ch.clawFx && at.move && (at.move.special || at.move.isSuper) && at.ch.clawFx[at.moveId] != null && (at.clawHits = (at.clawHits || 0) + 1) > 1) playClaw(); }   // golpes siguientes del mismo zarpazo: un corte por golpe
        if (e.pkind === 'grenade') { playSample('sfx_boom', 1, SFX.boom); FX.push({ k: 'gun', x: e.x, y: e.y - 20, dir: 1, f0: 2, f1: 11, life: 34, max: 34, sc: 2.3 }); shake(10); }
        else if (e.pkind === 'blast') {}
        else if (e.proj && fighterOf(s, e.a).ch.gun) FX.push({ k: 'gun', x: e.x, y: e.y, dir: e.dir || 1, f0: 2, f1: 11, life: 30, max: 30, sc: 1.3 });
        if (FT.noHitSfx !== FT.tick && !(e.proj && e.pkind === 'bullet' && fighterOf(s, e.a).id === 'skull' && playHeavy())) playHit(str, e.kick, e.combo);   // golpe fuerte del autor (sfx_heavy_hit): SOLO en los disparos de Laka Laka; los demás golpes usan el sonido normal SFX.wrapper();   // el 3er golpe del SUGAR IMPACT trae su propio sonido
        { const at = fighterOf(s, e.a); if (at.hp > 0 && at.hp <= RAGE_HP) {   // MODO INSULIN: los golpes suenan como estruendos, más fuertes y graves
          const k = str === 'H' || e.isSuper ? 1.4 : str === 'M' ? 1.15 : 1;
          tone(38, .55, 'sawtooth', .26 * k, -18); tone(24, .8, 'sine', .55 * k, -6); tone(30, .6, 'square', .12 * k, -10); noise(.34, .34 * k, 80); if (str !== 'L') { noise(.65, .26 * k, 55, .04); tone(30, .95, 'triangle', .4 * k, -9, .05); tone(19, 1, 'sine', .45 * k, -4, .08); }
          shake(6 * k); rumbleSide(e.f, .9, .7, 220); } }
        const n = e.isSuper ? 10 : str === 'H' ? 7 : str === 'M' ? 4 : 2;
        candyBurst(e.x, e.y, n + (e.special ? 4 : 0), e.dir, str === 'H' || e.isSuper ? 1.4 : 1, d.id);
        FX.push({ k: 'hitfx', x: contactX(s, e.f, e.x), y: e.y, dir: e.dir || 1, age: 0, life: 24, sc: e.isSuper ? 1.35 : str === 'H' ? 1.15 : str === 'M' ? .9 : .7 });   // chispa de impacto
        if (typeof hitPlus === 'function') hitPlus(s, e, d, str);   // PULIDO: destello, anillo y rayas encima de la chispa (js/pulido.js)
        shake(e.isSuper ? 14 : str === 'H' ? 10 : str === 'M' ? 5 : 2);
        if (e.bite) { FX.push({ k: 'chomp', x: contactX(s, e.f, e.x), y: e.y, dir: e.dir || 1, age: 0, life: 22, max: 22, sc: e.isSuper ? 1.3 : 1 }); tone(180, .08, 'square', .12, .5); tone(95, .12, 'sawtooth', .1, .5, .05); }   // ¡ÑAM!
        if (FT.demonOn) for (let q = 0; q < 3; q++) {   // RAGING DRAGON: impactos por toda la pantalla negra
          const Z = FT.zoom || 1, rx = FT.cam + 640 + (Math.random() - .5) * 1180 / Z, ry = GROUND + (90 + Math.random() * 500 - GROUND) / Z;
          FX.push({ k: 'hitfx', x: rx, y: ry, dir: Math.random() < .5 ? 1 : -1, age: 0, life: 24, sc: (.8 + Math.random() * .9) / Z });
          if (Math.random() < .6) burstSprite(rx, ry, true);
        }
        if (e.counter || e.punish) {
          if (e.punish && !e.proj && e.str === 'H' && !e.special && !e.isSuper && !e.throwHit) {   // cámara lenta + letrero gigante: SOLO castigo (punish) con puño fuerte o patada fuerte; habilidades, súpers y golpes débiles/medios llevan el letrero pequeño
            counterBg(e.dir || 1); playSample('sfx_counter.ogg', 1, SFX.counter); FT.ctrSign = null; FT.focus = { x: e.x, y: e.y, t: 66 }; shake(10);
          } else { counterSign(e.a); SFX.counter(); }   // COUNTER pequeño (golpe débil/medio o proyectil pequeño): letrero a un lado, sin close up
        }
        if (e.combo >= 5 && !FT.sweet[e.a]) { FT.sweet[e.a] = true; notice('SWEET COMBO!', e.a, '#ff3fc0'); }
        if (e.combo <= 1) FT.sweet[e.a] = false;
        rumbleSide(e.f, str === 'H' ? .9 : .5, str === 'L' ? .4 : .8, str === 'H' ? 200 : 100);
        rumbleSide(e.a, 0, .25, 60);
        break;
      }
      case 'trio3': FT.noHitSfx = FT.tick; playFx('sfx_trio3', 1, 1, () => SFX.hitH()); break;   // SUGAR IMPACT (nivel 2 de Llamato): tercer golpe
      case 'block': { if (typeof PFX !== 'undefined' && PFX[e.f]) PFX[e.f].last = 'chip'; const big = e.str === 'H' || e.special || e.isSuper; playBlock(big); FX.push({ k: 'shield', x: contactX(s, e.f, e.x), y: e.y, face: fighterOf(s, e.f).facing, age: 0, life: 30, big: true, sc: big ? 1 : .8, heat: Math.min(1, (fighterOf(s, e.f).stunV || 0) / STUN_MAX) }); rumbleSide(e.f, .1, .3, 50); break; }
      case 'trainReset': FX = []; CANDIES = []; FT.demonPose = null; superCut = null; break;   // entrenamiento: tras el K.O. de práctica, todo vuelve a su sitio
      case 'ko': daleStop(); SFX.ko(); SFX.hitH(); hudAnim = { k: 'ko', t: 0, y: 300 }; banner = e.double ? { t: 'DOBLE', big: 60, t0: FT.tick, dur: 130, y: 480 } : null; vo('ko', 'K.O.!'); crowdSwell(); candyBurst(e.x, e.y, 40, e.dir, 1.8, fighterOf(s, e.f).id); confetti(e.x, e.y, 50); shake(18); if (!SET.reduceFlash) whiteout = 8; rumbleSide(e.f, 1, 1, 500); break;
      case 'dale': hudAnim = { k: 'title', row: 3, t: 0, hold: 1e9, y: 175, pulse: true }; crowdSwell(.4, 4);   /* sin la voz DALE DALE DALE: solo el letrero */ break;
      case 'pinality': hudAnim = null; SFX.superFx(); tone(55, 1.1, 'sawtooth', .18, .5); rumbleSide(e.f, .4, .8, 600); FT.fsDone = FT.tick; break;
      case 'fsStep': { const off = Math.abs(s.phaseT - fsArr(e.i)); (FT.fsJudge = FT.fsJudge || [])[e.i] = off <= 5 ? { t: FT.tick, txt: 'PERFECT!', col: '#7ff0ff' } : off <= 11 ? { t: FT.tick, txt: 'GREAT', col: '#8be22a' } : off <= 20 ? { t: FT.tick, txt: 'GOOD', col: '#ffe14d' } : { t: FT.tick, txt: 'OK', col: '#d9c6ff' }; }
        FT.fsGlow[e.i] = FT.tick; SFX.fsNote(e.i, e.n); rumbleSide(e.f, .15 + .1 * e.i, .2, 60); break;   // ficha del comando acertada
      case 'kageHold': notice('¡KAGE: SUJETADO!', e.f === 1 ? 2 : 1, '#8fd0ff'); sparks(e.x, e.y, '#8fd0ff', 10, true); SFX.grab(); break;
      case 'kageFree': break;
      case 'fsAct': fsActFX(s, e); break;
      case 'shotFire': gunShot(); FX.push({ k: 'gun', x: e.x, y: e.y, dir: e.x < e.tx ? 1 : -1, f0: 0, f1: 1, life: 10, max: 10, sc: 1.2 }); FX.push({ k: 'slowbullet', x0: e.x, y0: e.y, x1: e.tx, y1: e.ty, t0: FT.tick, dur: e.dur || 10, life: 30, max: 30 }); break;
      case 'fGrenade': playSample('sfx_toss', .9); FX.push({ k: 'fgren', x0: e.x, y0: e.y, x1: e.tx, y1: e.ty, t0: FT.tick, dur: 32, life: 80, max: 80 }); break;
      case 'bodyBlast': hudAnim = null; SFX.boom(); explodeFX(s, Object.assign({ bodyOnly: true }, e)); rumbleSide(e.f, 1, 1, 500); break;
      case 'headPop': sparks(e.x, e.y, '#fff', 16); candyBurst(e.x, e.y, 18, 0, 1.4); break;
      case 'headshot': hudAnim = null; SFX.boom(); headFX(s, e); fiestaBanner(); rumbleSide(e.f, 1, 1, 700); rumbleSide(e.a, .6, .6, 400); break;
      case 'explode': if (typeof PFX !== 'undefined' && PFX[e.f] && PFX[e.f].boomT == null) { PFX[e.f].boomT = FT.tick; PFX[e.f].boomCv = null; }   // el retrato del HUD revienta con la piñata
        hudAnim = null; SFX.boom(); explodeFX(s, e); if (fighterOf(s, e.a).ch.seals) FT.bannerAt = 80; else fiestaBanner(); rumbleSide(e.f, 1, 1, 700); rumbleSide(e.a, .6, .6, 400); break;
      case 'timeup': banner = { t: '¡TIEMPO!', big: 130, t0: FT.tick, dur: 120 }; announce('Time up!'); crowdSwell(); break;
      case 'perfect': banner = { t: 'PERFECT!', big: 130, t0: FT.tick, dur: 110, y: 380 }; break;   // PERFECT: solo el letrero, sin voz
      case 'draw': banner = { t: 'EMPATE', big: 130, t0: FT.tick, dur: 110 }; announce('Draw!'); break;
      case 'matchEnd': {
        const w = e.f ? fighterOf(s, e.f) : null; hudAnim = null;
        banner = { t: w ? w.ch.name + ' GANA' : 'EMPATE', big: 100, t0: FT.tick, dur: 0, y: 250 };
        if (!w) announce('Draw game!');   // al ganar no se dice nada: solo el letrero
        FT.endT = 1; FT.endHash = s.hash(); FT.endFrame = s.frame; confetti(640 + FT.cam, 200, 120);
        break;
      }
    }
    if (FT.tut) tutEvent(s, e);
  }
  s.events.length = 0;
}

/* ---------- Tutorial ---------- */
function tutorIntent(s) {
  const L = LESSONS[FT.tut.i], f = s.p2, o = s.p1, I = {};
  if (!L || FT.tut.doneT) return 0;
  const d = o.x - f.x, dist = Math.max(0, Math.abs(d) - (f.gap || 0) - (o.gap || 0)), tw = d > 0 ? 'right' : 'left';
  if (L.id === 'block') { if (dist > 210) I[tw] = true; else if (f.state === 'idle' && s.frame % 45 === 0) I.pM = true; }
  if (L.id === 'blocklow') { if (dist > 220) I[tw] = true; else { I.down = true; if (s.frame % 50 === 0 && ['idle', 'crouch'].includes(f.state)) I.pHK = true; } }
  return encodeIntent(I);
}
function tutClear(ann) {   // lección superada: en el PRÓLOGO dice CLEAR y suena el PRESS ANY BUTTON de la portada
  const T = FT.tut; T.doneT = 1;
  if (G.storyTut) { try { SFX.press(); } catch (e) {} return; }
  SFX.ok(); notice('¡BIEN HECHO!', 0, '#8be22a'); if (ann) announce('Great!');
}
function tutEvent(s, e) {
  const T = FT.tut, L = LESSONS[T.i]; if (!L || T.doneT) return; const P = T.prog;
  const ok = () => tutClear(true);
  switch (L.id) {
    case 'jump': if (e.type === 'jump' && e.f === 1 && (P.n = (P.n || 0) + 1) >= 3) ok(); break;
    case 'dash': if (e.type === 'dash' && e.f === 1) { if (s.p1.state === 'dash') P.f = 1; else P.b = 1; if (P.f && P.b) ok(); } break;
    case 'normals': if (e.type === 'hit' && e.a === 1 && !e.special && !e.isSuper && !e.throwHit) { P[e.str] = 1; if (P.L && P.M && P.H) ok(); } break;
    case 'block': if (e.type === 'block' && e.f === 1 && (P.n = (P.n || 0) + 1) >= 3) ok(); break;
    case 'blocklow': if (e.type === 'block' && e.f === 1 && s.p1.crouch && (P.n = (P.n || 0) + 1) >= 2) ok(); break;
    case 'grab': if (e.type === 'grab' && e.f === 1 && !e.cmd) ok(); break;
    case 'special': if (e.type === 'special' && e.f === 1) ok(); break;
    case 'combo': if (e.type === 'hit' && e.a === 1 && e.combo >= 3) ok(); break;
    case 'super': if (e.type === 'super' && e.f === 1) ok(); break;
  }
}
function tutFrame(s) {
  const T = FT.tut, L = LESSONS[T.i], P = T.prog;
  if (T.endT) {
    if (G.storyTut) { if (++T.endT > 420 || (T.endT > 150 && pointerJust)) { proRemove(); FT = null; storySave(2); storyStart(2); } return; }   // suena la canción de victoria y sigue el capítulo 1
    if (++T.endT > 200) { FT = null; trainingMenu(3); } return;
  }
  if (T.doneT) {
    if (++T.doneT > 80) {
      T.i++; T.prog = {}; T.doneT = 0; s.resetPositions('center');
      if (T.i >= LESSONS.length) { T.endT = 1; banner = { t: G.storyTut ? '¡PRÓLOGO COMPLETO!' : '¡TUTORIAL COMPLETO!', big: 80, t0: FT.tick, dur: 0 }; announce('Tutorial complete!'); SFX.start(); confetti(960, 200, 120); }
    }
    return;
  }
  if (!L) return;
  const p = s.p1;
  if (L.id === 'walk' && p.state === 'walk') { if (Math.sign(p.vx) === p.facing) P.f = (P.f || 0) + 1; else P.b = (P.b || 0) + 1; if (P.f > 40 && P.b > 40) tutClear(false); }
  if (L.id === 'crouch') { if (p.state === 'crouch') P.c = (P.c || 0) + 1; if (P.c > 45) tutClear(false); }
}
function tutProgressText() {
  const T = FT.tut, L = LESSONS[T.i], P = T.prog; if (!L) return '';
  switch (L.id) {
    case 'walk': return `Adelante ${Math.min(100, (P.f || 0) * 2.5) | 0}% · Atrás ${Math.min(100, (P.b || 0) * 2.5) | 0}%`;
    case 'jump': return `Saltos ${P.n || 0}/3`;
    case 'crouch': return `${Math.min(100, (P.c || 0) * 2.2) | 0}%`;
    case 'dash': return `Avance ${P.f ? '✓' : '·'}  Retroceso ${P.b ? '✓' : '·'}`;
    case 'normals': return `L ${P.L ? '✓' : '·'}  M ${P.M ? '✓' : '·'}  H ${P.H ? '✓' : '·'}`;
    case 'block': return `Bloqueos ${P.n || 0}/3`;
    case 'blocklow': return `Bloqueos bajos ${P.n || 0}/2`;
    default: return L.goal;
  }
}
const PRO_LINES = {   // lo que dice Minty en cada lección del PRÓLOGO: una frase corta
  walk: ['Camina hacia Llamato y aléjate.', 'Walk toward Llamato, then back away.'],
  jump: ['Salta tres veces.', 'Jump three times.'],
  crouch: ['Mantén abajo para agacharte.', 'Hold down to crouch.'],
  dash: ['Dos toques adelante y dos atrás.', 'Tap forward twice, then back twice.'],
  normals: ['Un golpe ligero, uno medio y uno fuerte.', 'One light, one medium, one heavy hit.'],
  block: ['Mantén atrás: bloquea 3 golpes.', 'Hold back: block 3 hits.'],
  blocklow: ['Abajo + atrás: bloquea 2 barridas.', 'Down + back: block 2 sweeps.'],
  grab: ['Puño ligero + patada ligera.', 'Light punch + light kick.'],
  special: ['↓ ↘ → + puño.', '↓ ↘ → + punch.', 'Pulsa el botón ESPECIAL.', 'Press the SPECIAL button.'],
  combo: ['Ligero → medio → fuerte.', 'Light → medium → heavy.'],
  super: ['↓ ↘ → ↓ ↘ → + puño.', '↓ ↘ → ↓ ↘ → + punch.', 'Pulsa el botón SÚPER.', 'Press the SUPER button.'],
};
const PRO_END = ['¡Lo lograste, Karameru! Ya sabes lo básico. Entrénalo durante seis meses... y entonces nos veremos en combate de verdad.', 'You did it, Karameru! You know the basics. Train for six months... and then we\'ll meet in a real fight.'];
function proRemove() { const e = $('#tmaster'); if (e) e.remove(); }
function proOverlay() {
  const T = FT.tut, L = LESSONS[T.i], es = LANG === 'es'; let el = $('#tmaster');
  if (!el) { el = document.createElement('div'); el.id = 'tmaster'; el.innerHTML = '<div class="box"><div class="hd"><b class="nm">MINTY</b><small></small></div><p class="m"></p><p class="pr"></p></div>'; $('#fight').appendChild(el); }
  el.style.visibility = FT.talk ? 'hidden' : '';
  const key = T.endT ? 'end' : T.i;
  if (el._k !== key) {
    el._k = key; const q = (T.endT || !L) ? PRO_END : PRO_LINES[L.id], auto = FT.sim.p1.ctrl === 'AUTO' && q && q.length > 2;
    el.querySelector('small').textContent = T.endT || !L ? (es ? 'PRÓLOGO · COMPLETO' : 'PROLOGUE · COMPLETE') : (es ? 'LECCIÓN ' : 'LESSON ') + (T.i + 1) + '/' + LESSONS.length + ' · ' + tr(L.title);
    const mm = el.querySelector('.m'); mm.textContent = q ? (auto ? (es ? q[2] : q[3]) : (es ? q[0] : q[1])) : '';
    let fz = 46; mm.style.fontSize = fz + 'px'; while (mm.scrollWidth > mm.clientWidth + 1 && fz > 24) { fz -= 2; mm.style.fontSize = fz + 'px'; }
  }
  const pr = el.querySelector('.pr'), p = T.endT ? '' : T.doneT ? 'CLEAR!' : tutProgressText(); if (pr._p !== p) { pr._p = p; pr.textContent = p; pr.classList.toggle('ok', p === 'CLEAR!'); }
}
function drawTutorial() {
  if (G.storyTut) { proOverlay(); return; }
  const T = FT.tut, L = LESSONS[T.i]; if (!L || T.endT) return;
  ctx.save(); ctx.fillStyle = 'rgba(12,3,24,.78)'; ctx.strokeStyle = '#ff3fc0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(290, 150, 700, 112, 10) : ctx.rect(290, 150, 700, 112); ctx.fill(); ctx.stroke();
  strokeText(`LECCIÓN ${T.i + 1}/${LESSONS.length} · ${L.title}`, 640, 174, 30, '#ffe14d', '#1a0630', 6);
  let txt = L.text; if (L.id === 'special' || L.id === 'super' || L.id === 'combo') txt = txt.split(/ (?=NORMAL:)/)[FT.sim.p1.ctrl === 'NORMAL' && /NORMAL:/.test(txt) ? 1 : 0] || L.text;
  strokeText(txt, 640, 210, 19, '#fff', '#1a0630', 4, 'center', 'Bangers');
  strokeText(T.doneT ? '¡COMPLETADO!' : tutProgressText(), 640, 242, 22, T.doneT ? '#8be22a' : '#8fe3ff', '#1a0630', 5, 'center', 'Bangers');
  ctx.restore();
}

/* ---------- Paso del combate ---------- */
const PLAZA_ROUND_MUSIC = false;   // BLACKOUT PLAZA: true = la música la manda el round · false = la pista INSULIN suena en MODO INSULIN, como en los demás escenarios (ver fightStep)
function fightStep() {
  if (FT.vsHold) return;   // el ROUND 1 espera a que el VS salga del todo de la pantalla
  if (FT.talk) { talkStep(); return; }   // presentación de rivales: la pelea espera
  const s = FT.sim;
  // superposiciones: lista de movimientos, pausa, resultados
  if (FT.view === 'ctest') { ctestStep(); return; }
  if (FT.view === 'moves') { const I = menuInput(-1); if (I.back || I.ok || I.start || pointerJust) { SFX.back(); $('#moves').classList.remove('on'); FT.view = 'pause'; openPause(); } return; }
  if (FT.view === 'pause') {
    const I = menuInput(-1); if (I.start || kjust.KeyN) { if (FT.fpMenu) { closePause(); startFight(); return; } closePause(); return; }
    if (FT.tabs && (I.tabL || I.tabR)) { SFX.move(); openPause(((FT.ptab || 0) + (I.tabR ? 1 : -1) + FT.tabs.length) % FT.tabs.length); return; }
    if (FT.tabs && FT.ptab === FT.tabs.length - 1) { mvNav(I); return; }
    listUpdate(FT.list, I); return;
  }
  if (FT.view === 'results') { const I = menuInput(-1), cur = FT; listUpdate(FT.list, Object.assign(I, { back: false })); if (FT !== cur) return; }
  else if (!lockT) { const I = menuInput(-1); if (FT.net) { if (I.start) netEscape(); if (!FT) return; } else if (FT.rec && (I.start || kjust.KeyN || kjust.Enter)) { stopRec(); return; } if (!FT.net && (I.start || kjust.KeyN || kjust.Enter || (FT.replay && I.back))) { if (FT.replay) { showResults(); return; } openPause(); return; } }
  // reinicio rápido en entrenamiento (R o botón CREATE/SHARE)
  if (s.training && !FT.replay && (kjust.KeyR || padDown(0, 'select'))) {
    const k = SET.keys.p1, held = a => k[a].some(c => keys[c]) || pads[0][a];
    s.resetPositions(held('left') ? 'left' : held('right') ? 'right' : G.tset.reset); FX = []; CANDIES = []; SFX.ok();
  }
  let i1 = 0, i2 = 0;
  if (FT.replay) {
    if (FT.ri >= FT.replay.length) { if (FT.view !== 'results') showResults(); }
    else[i1, i2] = FT.replay[FT.ri++];
  } else if (FT.net) {
    if (s.slowmo && ((FT.slowC = (FT.slowC || 0) + 1) & 3)) return;
    if (FT.focus && FT.focus.t > 0) { FT.focus.t--; if ((FT.focusC = (FT.focusC || 0) + 1) % 3) { camFocus(s); return; } }
    const both = netInputs(s); if (!both) return;
    [i1, i2] = both;
  } else if (FT.view !== 'results') {
    i1 = G.mode === 'cpucpu' ? (rawFightInput(0, true), cpuIntent(s, s.p1, s.p2)) : G.p1.cpu ? cpuIntent(s, s.p1, s.p2) : rawFightInput(0, G.p2.cpu);
    i2 = G.mode === 'fiesta' ? 0 : !G.p2.cpu ? rawFightInput(1, !!G.p1.cpu) : G.mode === 'training' ? dummyIntent(s, s.p2, s.p1, s.tset) : G.mode === 'tutorial' ? tutorIntent(s) : cpuIntent(s, s.p2, s.p1);
    if (G.mode === 'training' && !G.trials && G.p2.cpu) {
      if (FT.rec) {   // grabando: el mando de J1 controla al muñeco
        if (FT.rec.cd > 0) { FT.rec.cd--; i1 = 0; i2 = 0; }
        else { i2 = i1; i1 = 0; FT.rec.data.push(relDir(i2, s.p2.facing)); if (FT.rec.data.length >= 600) stopRec(); }
      } else if (G.playOn.some((on, k) => on && G.recSlots[k])) {   // reproduce los slots activos, uno tras otro al azar
        if (FT.pcur == null || FT.pcur < 0 || !G.playOn[FT.pcur] || !G.recSlots[FT.pcur]) { const L = G.playOn.map((on, k) => on && G.recSlots[k] ? k : -1).filter(k => k >= 0); FT.pcur = L[(Math.random() * L.length) | 0]; FT.pi = 0; }
        const R = G.recSlots[FT.pcur];
        if (FT.pi < R.length) i2 = relDir(R[FT.pi], s.p2.facing); else i2 = 0;
        if (++FT.pi >= R.length + 40) { FT.pi = 0; FT.pcur = -1; }
      }
    }
  }
  if (G.mode === 'fiesta' && !FT.replay) {   // práctica: el rival queda aturdido al empezar y todo se repite tras el remate
    if (s.phase === 'fight' && !FT.fpDone) { FT.fpDone = true; s.p1.wins = 1; s.p2.hp = 0; s.knockout(s.p1, s.p2); }
    if (FT.fpDone && !FT.fpMenu && ((s.phase === 'ko' && s.phaseT >= 150) || s.phase === 'trans' || s.phase === 'end')) { FT.fpMenu = true; openRetry(); return; }
  }
  if (!FT.net && s.slowmo && ((FT.slowC = (FT.slowC || 0) + 1) & 3)) return;
  if (!FT.net && FT.focus && FT.focus.t > 0) { FT.focus.t--; if ((FT.focusC = (FT.focusC || 0) + 1) % 3) { camFocus(s); return; } }   // cámara lenta del SUGAR COUNTER (solo el ritmo; la simulación no cambia)   // cámara lenta (solo la animación; la simulación no cambia)
  s.step(i1, i2);
  if (FT.net) { netAfterStep(s); if (!FT) return; }
  // historial de entradas de J1 para entrenamiento
  if (s.training) {
    const b = s.p1.buf[s.p1.buf.length - 1];
    if (b) { const btn = ['LP', 'MP', 'HP', 'LK', 'MK', 'HK', 'SP', 'SU'].filter((_, i) => b.p & (1 << i)).join('+'), h = FT.hist[FT.hist.length - 1];
      if (h && h.d === b.d && !btn && !h.btn) h.n++; else { FT.hist.push({ d: b.d, btn, n: 1 }); if (FT.hist.length > 30) FT.hist.shift(); } }
  }
  if (s.training) trainTrack(s);
  if (FT.trial) trialFrame(s);
  /* BLACKOUT PLAZA. Con PLAZA_ROUND_MUSIC = true la música la manda el round, no la vida: rounds 1 y 2 con la música de la plaza; desde el FIGHT del 3, pista INSULIN
     hasta el final. Con false (14 dic 2026, pedido «vuelve a la música de antes en modo insulin») vale la regla de siempre, la de abajo. Las luces ya no miran el round 3
     ni FT.plazaIns: bailan mientras suena la pista INSULIN (curTrack, js/parque.js); round 1 con parpadeos, round 2 en adelante apagón. */
  if (G.stage === 'parque_mexicano') {
    if (G.mode !== 'story' && !FT.replay) {
      if (s.round >= 2 && !FT.insPre) { FT.insPre = true; const a = TRACKS.insulin; if (a && a.preload === 'none' && curTrack !== 'insulin') { a.preload = 'auto'; a.load(); } beatMapLoad('insulin'); }   // lista desde el round 2
      if (!FT.plazaIns && s.round >= 3 && (s.phase === 'fight' || (s.phase === 'intro' && s.phaseT >= 100))) { FT.plazaIns = true; if (PLAZA_ROUND_MUSIC) setTrack('insulin').catch(() => {}); beatMapLoad('insulin'); }
    }
  }
  if (!PLAZA_ROUND_MUSIC || G.stage !== 'parque_mexicano') {   // MODO INSULIN: mientras alguien está en rojo (≤ RAGE_HP) suena la pista INSULIN; al salir vuelve la música del escenario donde iba
      const raging = G.mode !== 'story' && s.phase === 'fight' && !FT.replay && [s.p1, s.p2].some(f => !f.gone && f.hp > 0 && f.hp <= RAGE_HP);   // en la HISTORIA la música no se interrumpe
      if (raging !== !!FT.insMusic && (raging || s.phase === 'fight')) {
        FT.insMusic = raging;
        const st = STAGES.find(x => x.id === G.stage) || STAGES[0];
        setTrack(raging ? 'insulin' : st.music, raging).catch(() => {});
        if (raging) beatMapLoad('insulin');
      }
  }
  FT.demonOn = [s.p1, s.p2].some(f => f.move && f.move.type === 'demon' && f.cineOn);   // RAGING DRAGON en curso: pantalla negra
  FT.demonA = (FT.demonA || 0) + ((FT.demonOn ? 1 : 0) - (FT.demonA || 0)) * (FT.demonOn ? .5 : .35);
  handleEvents(s);
  if (FT && typeof polishTick === 'function') polishTick(s);   // PULIDO: estela del que sale despedido y chispazos del MODO INSULIN (js/pulido.js)
  for (const f of [s.p1, s.p2]) if (f.state === 'attack' && f.move && f.ch.clawFx && (f.move.special || f.move.isSuper) && f.mf >= (f.move.st || 1)) { const tag = f.moveId + ':' + (f.t - f.mf); if (f.fxTag !== tag) { f.fxTag = tag; if (f.id === 'kat') { f.clawHits = 0; playClaw(); } } }   // cada zarpazo de Minty: un corte del archivo del autor
  if (FT === null) return;
  if (s.phase === 'intro' && s.phaseT === 1 && s.round > 1) { FX = []; CANDIES = CANDIES.filter(c => c.ground); SHARDS = []; RINGS = []; NOTICES = []; banner = null; }
  if (FT.tut) { tutFrame(s); if (FT === null) return; }
  // cámara (sigue el centro de los dos luchadores)
  // se aleja (zoom out) cuando los luchadores están lejos para dar más espacio
  const camX = [s.p1.x, s.p2.x].concat((s.ents || []).filter(e => e.kind === 'puppet' && e.life > 0).map(e => e.x));   // KAGE BUNSHIN: el clon también entra en cuadro
  const camL = Math.min(...camX), camR = Math.max(...camX);
  const geo = FT.cfg.geo || {}, gap = camR - camL;
  let zt = geo.zk ? clamp(geo.zk / (gap + geo.zoff), geo.zmin, geo.zmax) : clamp(1280 / (gap + 560), .82, 1);
  const foc = FT.focus && FT.focus.t > 0; if (foc) zt = Math.max(zt, 1.45);
  FT.zoom = (FT.zoom || 1) + (zt - (FT.zoom || 1)) * .08;
  const W = 1280 / FT.zoom, bl = geo.bgL != null ? geo.bgL : 0, br = geo.bgR != null ? geo.bgR : WORLD_W;
  const spl = [s.p1, s.p2].find(q => q.splat || q.state === 'wallsplat');   // WALL SPLAT: la cámara sigue al rival lanzado
  const target = clamp(foc ? FT.focus.x : spl ? spl.x : (camL + camR) / 2, bl + W / 2, br - W / 2) - 640;
  FT.cam += (target - FT.cam) * (foc ? .2 : .12);
  // efectos visuales
  FT.tick++;
  const demonPose = superCut && superCut.demon;   // RAGING DRAGON: el K.O. espera a que termine la pose de espaldas
  if (hudAnim && !(demonPose && hudAnim.k === 'ko')) hudAnim.t += 1000 / 60;
  if (superCut && ++superCut.t > (superCut.demon ? 122 : 46)) {
    if (superCut.demon) { FX.length = CANDIES.length = SHARDS.length = RINGS.length = 0; whiteout = 0; if (!superCut.keep) FT.demonPose = null; }   // si no mató: tras la pose, Llamato vuelve a la pelea   // tras la pose: sin rastro de golpes ni dulces
    superCut = null;
  }
  if (whiteout > 0) whiteout--;
  if (FT.bannerAt && --FT.bannerAt === 0) fiestaBanner();   // cuando todo cayó al piso
  { const tgt = s.phase === 'pinality' ? .55 : (s.exploded && s.phase === 'ko' && s.phaseT < 80) ? .96 : 0; FT.blackA = (FT.blackA || 0) + (tgt - (FT.blackA || 0)) * (tgt ? .12 : .05); }
  for (const f of [s.p1, s.p2]) if (f.flash > 0) f.flash--;
  if (!s.hitstop) { updFX(); kickCandies(s); }
  if (FT.endT && !FT.replay && FT.view !== 'results' && ++FT.endT > 170) showResults();
}

/* ---------- Pausa ---------- */
const DUMMY = [['stand', 'DE PIE'], ['crouch', 'AGACHADO'], ['jump', 'SALTANDO'], ['attackM', 'ATACA'], ['cpu', 'CPU']];
const BLOCK = [['none', 'NUNCA'], ['all', 'SIEMPRE'], ['after1', 'TRAS EL 1er GOLPE']];
const RESETS = [['center', 'CENTRO'], ['left', 'ESQUINA IZQ.'], ['right', 'ESQUINA DER.']];
const cyc = (arr, cur, d) => arr[(arr.findIndex(a => a[0] === cur) + d + arr.length) % arr.length][0];
const nameOf = (arr, cur) => (arr.find(a => a[0] === cur) || arr[0])[1];
/* Pausa. En ENTRENAMIENTO va por pestañas (Q / E en teclado, L1 / R1 en mando): SALIR · PRÁCTICA · CONTROLES · MOVIMIENTOS */
const PTABS = ['PAUSA', 'MUÑECO', 'VIDA Y BARRA', 'PANTALLA', 'GRABAR', 'JUGADOR', 'MOVIMIENTOS'], PT_MOVES = PTABS.length - 1;
function openPause(tab) {
  const s = FT.sim; FT.paused = true; FT.view = 'pause'; duckMusic(.3); $('#pause').classList.add('on');
  const T = s.tset, sync = () => Object.assign(G.tset, { dummy: T.dummy, block: T.block, refill: T.refill, meter: T.meter, boxes: T.boxes, hp1: T.hp1, hp2: T.hp2, m1: T.m1, m2: T.m2 });
  const exitTo = () => { closePause(); FT = null; mainMenu(); };
  const sound = { label: 'OPCIONES DE SONIDO', value: () => `MÚS ${Math.round(SET.musicVol * 100)}% · EF ${Math.round(SET.sfxVol * 100)}%`, adj: d => { setSfxVol(clamp(Math.round((SET.sfxVol + d * .1) * 10) / 10, 0, 1)); }, desc: '←/→ cambia el volumen de efectos. La música se ajusta en Opciones.' };
  const tabsEl = $('#pause .tabs'), ml = $('#pause .mlist');
  let items;
  if (G.mode === 'training') {
    FT.ptab = tab != null ? tab : (FT.ptab || 0); FT.tabs = PTABS;
    tabsEl.innerHTML = '<i>Q · L1</i>' + PTABS.map((t, i) => `<span class="${i === FT.ptab ? 'on' : ''}" data-i="${i}">${tr(t)}</span>`).join('') + '<i>E · R1</i>';
    tabsEl.querySelectorAll('span').forEach(e => e.addEventListener('pointerdown', ev => { if (ev.button > 0) return; ev.preventDefault(); SFX.move(); openPause(+e.dataset.i); }));
    tabsEl.style.display = '';
    const t = FT.ptab;
    // pestañas ordenadas de lo más usado a lo más técnico: PAUSA · MUÑECO · VIDA Y BARRA · PANTALLA · GRABAR · JUGADOR · MOVIMIENTOS
    if (t === 0) items = [
      { label: 'CONTINUAR', act: closePause },
      { label: 'REINICIAR POSICIÓN', act: () => { s.resetPositions(G.tset.reset); FX = []; CANDIES = []; closePause(); }, desc: 'También en combate: R o CREATE. Mantén ←/→ al reiniciar para ir a una esquina.' },
      { label: 'POSICIÓN AL REINICIAR', value: () => nameOf(RESETS, G.tset.reset), adj: d => { G.tset.reset = cyc(RESETS, G.tset.reset, d); }, desc: 'Dónde aparecen los dos luchadores al reiniciar la posición.' },
      ...(FT.trial ? [
        { label: 'SIGUIENTE TRIAL', act: () => { const R = FT.trial; R.i = (R.i + 1) % R.list.length; R.k = 0; R.done = 0; G.trialSt.i = R.i; s.resetPositions('center'); closePause(); } },
        { label: 'TRIAL ANTERIOR', act: () => { const R = FT.trial; R.i = (R.i - 1 + R.list.length) % R.list.length; R.k = 0; R.done = 0; G.trialSt.i = R.i; s.resetPositions('center'); closePause(); } }] : []),
      { label: 'REINICIAR COMBATE', act: () => { closePause(); startFight(); } },
      { label: 'CAMBIAR PIÑATA', act: () => { closePause(); FT = null; G.mode = 'training'; enterSelect(); }, desc: 'Vuelve a la selección para cambiar de piñata, muñeco o color.' },
      { label: 'SALIR AL MENÚ', act: exitTo }];
    else if (t === 1) items = [   // todo lo que hace el muñeco
      { label: 'MUÑECO', value: () => nameOf(DUMMY, T.dummy), adj: d => { T.dummy = cyc(DUMMY, T.dummy, d); sync(); }, desc: 'Qué hace el muñeco: quieto, agachado, saltando, CPU…' },
      { label: 'BLOQUEO', value: () => nameOf(BLOCK, T.block), adj: d => { T.block = cyc(BLOCK, T.block, d); sync(); }, desc: 'Cuándo bloquea el muñeco tus golpes.' },
      ...(G.trials ? [] : [
      { label: 'SUGAR COUNTER', value: () => T.counter === 'always' ? 'SIEMPRE' : 'NORMAL', adj: () => { T.counter = T.counter === 'always' ? 'normal' : 'always'; G.tset.counter = T.counter; }, desc: 'SIEMPRE: cada golpe al muñeco es SUGAR COUNTER (cámara cerca y cámara lenta). NORMAL: solo al golpear su arranque o castigar un golpe fallado.' },
      ]),
      { label: 'COLOR MUÑECO', value: () => PALETTES[G.p2.color || 0].name, adj: d => { G.p2.color = ((G.p2.color || 0) + d + 4) % 4; setFighterColor(s.p2, G.p2.color); } }];
    else if (t === 2) items = [   // vida y barras de los dos
      { label: 'RECUPERAR VIDA', value: () => onoff(T.refill), adj: () => { T.refill = !T.refill; sync(); }, desc: 'Al terminar cada combo la vida y la barra vuelven a los valores de abajo.' },
      ...[1, 2].map(n => { const f = n === 1 ? s.p1 : s.p2; return { label: n === 1 ? 'VIDA J1' : 'VIDA MUÑECO', value: () => (T['hp' + n] || 100) + ' %',
        adj: d => { T['hp' + n] = clamp((T['hp' + n] || 100) + d * 5, 5, 100); f.hp = s.trainHp(f); sync(); },
        desc: '←/→ cambia la vida en pasos de 5 %. Con 35 % o menos se activa INSULIN. Al terminar cada combo se rellena hasta este valor.' }; }),
      { label: 'ENERGÍA INFINITA', value: () => onoff(T.meter === 'inf'), adj: () => { T.meter = T.meter === 'inf' ? 'normal' : 'inf'; if (T.meter === 'normal') { s.p1.meter = s.trainMeter(s.p1); s.p2.meter = s.trainMeter(s.p2); } sync(); } },
      ...[1, 2].map(n => { const f = n === 1 ? s.p1 : s.p2; return { label: n === 1 ? 'BARRA SÚPER J1' : 'BARRA SÚPER MUÑECO',
        value: () => T.meter === 'inf' ? f.meterMax / 1000 + ' / ' + f.meterMax / 1000 + ' ∞' : ((T['m' + n] != null ? T['m' + n] : f.meterMax) / 1000).toFixed(1).replace('.0', '') + ' / ' + f.meterMax / 1000,
        adj: d => { const cur = T.meter === 'inf' ? f.meterMax : T['m' + n] != null ? T['m' + n] : f.meterMax; T['m' + n] = clamp(cur + d * 500, 0, f.meterMax); T.meter = 'normal'; f.meter = T['m' + n];
          const o = n === 1 ? s.p2 : s.p1; o.meter = s.trainMeter(o); sync(); },
        desc: '←/→ cambia la barra de súper en medios niveles (desactiva ENERGÍA INFINITA). Se rellena hasta este valor tras cada combo.' }; })];
    else if (t === 3) items = [   // lo que se ve en pantalla
      { label: 'MEDIDOR DE FRAME DATA', value: () => onoff(SET.frameData !== false), adj: () => { SET.frameData = SET.frameData === false; }, desc: 'Muestra inicio, activos, recuperación, daño y ventaja del último golpe.' },
      { label: 'HISTORIAL DE ENTRADAS', value: () => onoff(SET.showInputs), adj: () => { SET.showInputs = !SET.showInputs; } },
      { label: 'DATOS DE COMBATE', value: () => onoff(SET.showData), adj: () => { SET.showData = !SET.showData; } },
      { label: 'CAJAS DE COLISIÓN', value: () => onoff(T.boxes), adj: () => { T.boxes = !T.boxes; sync(); } },
      { label: 'ESCENARIO', value: () => (STAGES.find(x => x.id === G.stage) || STAGES[0]).name, adj: d => { const i = STAGES.findIndex(x => x.id === G.stage); G.stage = STAGES[(i + d + STAGES.length) % STAGES.length].id; }, desc: '←/→ elige el escenario. Cambia al salir de la pausa.' },
      sound,
      { label: 'VIBRACIÓN', value: () => onoff(SET.vibration), adj: () => { SET.vibration = !SET.vibration; rumble(0, .8, .8, 200); } }];
    else if (t === 4) items = G.trials ? [{ label: 'NO DISPONIBLE EN TRIALS', act: closePause }] : [   // 5 espacios para grabar y 5 para reproducir
      ...[0, 1, 2, 3, 4].map(i => ({ label: 'GRABAR SLOT ' + (i + 1), value: () => G.recSlots[i] ? (G.recSlots[i].length / 60).toFixed(1) + ' s' : 'VACÍO', act: () => startRec(i), desc: 'Tras la cuenta atrás controlas al muñeco con tus controles (hasta 10 s). Pulsa PAUSA para terminar y guardar en este slot.' })),
      ...[0, 1, 2, 3, 4].map(i => ({ label: 'REPRODUCIR SLOT ' + (i + 1), value: () => !G.recSlots[i] ? 'VACÍO' : G.playOn[i] ? 'SÍ' : 'NO', adj: () => { if (G.recSlots[i]) { G.playOn[i] = !G.playOn[i]; FT.pcur = -1; FT.pi = 0; } }, act: () => { if (G.recSlots[i]) { G.playOn[i] = !G.playOn[i]; FT.pcur = -1; FT.pi = 0; } }, desc: 'Los slots marcados con SÍ se reproducen uno tras otro al azar, en bucle.' })),
      { label: 'BORRAR GRABACIONES', act: () => { G.recSlots = [null, null, null, null, null]; G.playOn = [false, false, false, false, false]; FT.pcur = -1; openPause(4); } }];
    else if (t === 5) items = [   // tu luchador y tus controles
      { label: 'COLOR J1', value: () => PALETTES[G.p1.color || 0].name, adj: d => { G.p1.color = ((G.p1.color || 0) + d + 4) % 4; setFighterColor(s.p1, G.p1.color); } },
      { label: 'TECLADO J1', value: () => 'WASD · Y U I · H J K · G · O · P', desc: 'Mover WASD · Puños Y U I · Patadas H J K · Sugar Block G · Especial O · Súper P. Se cambian en Opciones > Teclas.' },
      { label: 'PRUEBA DE CONTROLES', act: ctestOpen, desc: 'Muestra los botones asignados y enciende la palanca y los 6 botones al usarlos (teclado o mando).' },
      { label: 'MANDO', value: () => '□ △ R1 · ✕ ○ R2 · L1 · L2', desc: 'Puños □ △ R1 · Patadas ✕ ○ R2 · Sugar Block L1 · Especial L2 · Súper L3/R3 · OPTIONS pausa.' }];
    else items = [];
    ml.style.display = t === PT_MOVES ? '' : 'none';
    if (t === PT_MOVES) { ml.innerHTML = movesHTML(); mvBind(ml); }
  } else {
    const NT = ['PAUSA', 'MOVIMIENTOS']; FT.tabs = NT; FT.ptab = tab != null ? tab : 0;
    tabsEl.innerHTML = '<i>Q · L1</i>' + NT.map((t, i) => `<span class="${i === FT.ptab ? 'on' : ''}" data-i="${i}">${tr(t)}</span>`).join('') + '<i>E · R1</i>';
    tabsEl.querySelectorAll('span').forEach(e => e.addEventListener('pointerdown', ev => { if (ev.button > 0) return; ev.preventDefault(); SFX.move(); openPause(+e.dataset.i); }));
    tabsEl.style.display = ''; ml.style.display = FT.ptab === 1 ? '' : 'none';
    items = [];
    if (FT.ptab === 1) { ml.innerHTML = movesHTML(); mvBind(ml); }
    else {
    items = [{ label: 'CONTINUAR', act: closePause }];
    if (G.mode === 'tutorial') items.push({ label: 'SALTAR LECCIÓN', act: () => { FT.tut.doneT = 79; closePause(); } });
    if (G.storyTut) items.push({ label: 'SALTAR PRÓLOGO', desc: 'Pasa directo al capítulo 1.', act: () => { closePause(); proRemove(); FT = null; G.storyTut = false; storySave(2); storyStart(2); } });
    if (G.mode !== 'tutorial') items.push({ label: 'REINICIAR COMBATE', act: () => { closePause(); startFight(); } });
    if (G.mode !== 'online' && !FT.replay) items.push({ label: 'CAMBIAR PIÑATA', act: () => { const m = G.mode; closePause(); FT = null; G.mode = m; enterSelect(); } });
    items.push({ label: 'PRUEBA DE CONTROLES', sep: true, act: ctestOpen }, sound, { label: 'SALIR AL MENÚ', sep: true, act: exitTo });
    }
  }
  FT.list = mkList($('#pause .items'), $('#pause .desc'), items, closePause, true);
  $$('#pause .it').forEach(e => { e.style.padding = '3px 0 2px 9px'; });   // letra y brillo: CSS (estilo PRESS ANY BUTTON)
}
function openRetry() {   // fin de la PRÁCTICA FIESTALITY: reintentar
  FT.paused = true; FT.view = 'pause'; FT.tabs = null; duckMusic(.3); $('#pause').classList.add('on'); $('#pause h2').textContent = '¡FIESTALITY!';
  $('#pause .tabs').style.display = 'none'; $('#pause .mlist').style.display = 'none';
  const exitTo = () => { closePause(); FT = null; mainMenu(); };
  FT.list = mkList($('#pause .items'), $('#pause .desc'), [
    { label: 'REINTENTAR', desc: 'Repite la FIESTALITY con los mismos luchadores.', act: () => { closePause(); startFight(); } },
    { label: 'CAMBIAR PIÑATAS', act: () => { closePause(); FT = null; G.mode = 'fiesta'; enterSelect(); } },
    { label: 'SALIR AL MENÚ', act: exitTo }], () => { closePause(); startFight(); }, true);
}
function closePause() { $('#pause h2').textContent = tr('PAUSA'); if (!FT) return; FT.paused = false; FT.view = null; $('#pause').classList.remove('on'); duckMusic(1); lockT = 4; if (G.mode === 'training' && FT.stageAt && G.stage !== FT.stageAt) startFight(); }
function drawKatsu() {   // ¡DOKAN!! (6 cuadros) sobre la última pose de manos, junto con la voz "¡Katsu!"
  const sm = FT.sim, w0 = sm.winner; if (sm.phase !== 'pinality' || !w0 || !w0.ch.seals || sm.sealT0 == null) return;
  const e = sm.phaseT - sm.sealT0 - 43, k = 53 - e, im = IMG.dokan; if (e < 0 || k <= 0) return;
  const a = Math.min(1, k / 4);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  if (im && im.width) { const fi = Math.min(5, Math.floor(e / 3)), fw = im.width / 6, w = 640, h = w * im.height / fw, sh = e >= 15 && e < 23 ? (e & 1 ? 5 : -5) : 0; ctx.drawImage(im, fi * fw, 0, fw, im.height, 930 - w / 2 + sh, 175 - h / 2, w, h); }
  ctx.restore();
}
function camFocus(s) {   // mientras dura la cámara lenta: acercar la cámara al golpe
  FT.zoom += (1.45 - FT.zoom) * .14; const W = 1280 / FT.zoom, geo = FT.cfg.geo || {}, bl = geo.bgL != null ? geo.bgL : 0, br = geo.bgR != null ? geo.bgR : WORLD_W;
  FT.cam += (clamp(FT.focus.x, bl + W / 2, br - W / 2) - 640 - FT.cam) * .2; FT.tick++; updFX();
}
function startRec(slot) { closePause(); if (!FT) return; FT.rec = { cd: 90, data: [], slot }; FT.pi = 0; FT.pcur = -1; FT.sim.resetPositions(G.tset.reset); }
function stopRec() { if (!FT || !FT.rec) return; const r = FT.rec; if (r.data.length > 10) { G.recSlots[r.slot] = r.data; G.playOn[r.slot] = true; } FT.rec = null; FT.pi = 0; FT.pcur = -1; SFX.ok(); }
/* ---------- LISTA DE MOVIMIENTOS: personaje + secciones + frame data ---------- */
const MV_SECS = ['DE PIE', 'AGACHADO', 'AIRE', 'COMBOS', 'ESPECIALES', 'SÚPERS', 'SISTEMA'];
const MV_LVL = { high: 'ALTO', mid: 'MEDIO', low: 'BAJO' };
const mvChars = () => Object.keys(CHARS).filter(id => CHARS[id].playable);
function mvCells(m) {
  const D = '—', sg = v => (v > 0 ? '+' : '') + v, cls = v => (typeof v === 'number' ? (v > 0 ? ' pos' : v < 0 ? ' neg' : '') : '');
  if (!m || m.dmg == null) return { dmg: D, st: D, ac: D, rc: D, hit: D, blk: D, lvl: D, hc: '', bc: '' };
  const A = v => Array.isArray(v) ? v.join('/') : v; if ([m.dmg, m.st, m.ac, m.rc, m.hs, m.bs].some(Array.isArray)) { const hasAdv = false; return { dmg: A(m.dmg), st: Array.isArray(m.st) ? m.st.map(x => x + 1).join('/') : m.st != null ? m.st + 1 : D, ac: m.ac != null ? A(m.ac) : D, rc: m.rc != null ? A(m.rc) : D, hit: D, blk: D, lvl: MV_LVL[m.lvl] || D, hc: '', bc: '' }; }
  const adv = m.ac != null && m.rc != null && !m.proj && m.type !== 'proj' && m.type !== 'barrage' && m.type !== 'grab';
  const h = adv && m.hs != null ? m.hs - (m.ac - 1) - m.rc : null, b = adv && m.bs != null ? m.bs - (m.ac - 1) - m.rc : null;
  return { dmg: m.dmg, st: m.st != null ? m.st + 1 : D, ac: m.ac != null ? m.ac : D, rc: m.rc != null ? m.rc : D, hit: h != null ? sg(h) : D, blk: b != null ? sg(b) : D, lvl: MV_LVL[m.lvl] || D, hc: cls(h), bc: cls(b) };
}
function movesHTML() {
  const ids = mvChars(), st = FT.mv || (FT.mv = { c: FT.sim.p1.id, s: 0 });
  if (!CHARS[st.c] || !CHARS[st.c].playable) st.c = ids[0];
  st.s = clamp(st.s, 0, MV_SECS.length - 1);
  const ch = CHARS[st.c], M = buildMoves(ch, 0), auto = FT.sim.p1.ctrl === 'AUTO', fake = { ch, id: st.c };
  const B = { L: 'LP', M: 'MP', H: 'HP', LK: 'LK', MK: 'MK', HK: 'HK' }, KS = ['L', 'M', 'H', 'LK', 'MK', 'HK'];
  const rows = [], row = (name, cmd, m) => { const c = mvCells(m); rows.push(`<div class="r"><span class="n">${name}</span><b class="c">${cmd ? cmdHTML(cmd) : ''}</b><i>${c.dmg}</i><i>${c.st}</i><i>${c.ac}</i><i>${c.rc}</i><i class="${c.hc}">${c.hit}</i><i class="${c.bc}">${c.blk}</i><i>${c.lvl}</i></div>`); };
  const s = st.s;
  if (s === 0) { for (const k of KS) if (M['s' + k]) row(M['s' + k].name, [B[k]], M['s' + k]); }
  else if (s === 1) { for (const k of KS) if (M['c' + k]) row(M['c' + k].name + (M['c' + k].kd ? ' (derriba)' : ''), ['2', '+', B[k]], M['c' + k]); }
  else if (s === 2) {
    for (const k of KS) if (M['j' + k]) row(M['j' + k].name, ['8', '>', B[k]], M['j' + k]);
    if (M.jdive) row(M.jdive.name, ['8', '>', '2', '+', 'MK'], M.jdive);
    if (ch.airThrow) row('Agarre aéreo', ['8', '>', 'LP', '+', 'LK'], M.grab);
  } else if (s === 3) {
    if (auto) row('Combo automático', ['LP', '>', 'LP', '>', 'LP', '>', 'LP', '>', 'LP'], null);
    const T = TARGETS[ch.id] || [];
    T.filter(t => !T.some(x => x.from === t.id)).forEach(t => {
      const path = [t]; let p = t; while ((p = T.find(x => x.id === p.from))) path.unshift(p);
      const first = M[path[0].from], seq = [B[path[0].from.slice(1)] || 'LP']; path.forEach(x => seq.push('>', B[x.btn]));
      const last = M[t.id] || null; let tot = first && first.dmg || 0; path.forEach(x => { tot += (M[x.id] && M[x.id].dmg) || 0; });
      row(t.combo || t.name, seq, last ? Object.assign({}, last, { dmg: tot }) : null);
    });
    if (!rows.length) rows.push('<div class="r"><span class="n">—</span></div>');
  } else if (s === 4) {
    for (const k of ['s1', 's2', 's3']) { if (M[k]) row(M[k].name, auto ? COMMANDS[k].ia : COMMANDS[k].in, M[k]); if (M[k + 'k']) row(M[k + 'k'].name, COMMANDS[k].in.map(t => t === 'P' ? 'K' : t), M[k + 'k']); }
    if (M.s0) row(M.s0.name + ' (360°)', auto ? COMMANDS.s0.ia : COMMANDS.s0.in, M.s0);
    if (M.s4) row(M.s4.name + (M.s4.type === 'counter' ? ' (contraataque)' : ''), auto && M.s4.type === 'counter' ? COMMANDS.s4.ia : COMMANDS.s4.in, M.s4);
    row('Especial EX (½ barra, más daño e invencible al inicio)', ['qcf', '+', 'P', 'P', '/', 'K', 'K'], null);
  } else if (s === 5) {
    for (const k of ['su', 'su2', 'su3', 'su4']) if (M[k]) {
      let ia = COMMANDS[k].ia; const au = ch.autoSu;
      if (au) { const dir = k === au.fwd ? null : k === au.back ? '4' : k === au.down ? '2' : '8'; ia = dir ? [dir, '+', 'SU'] : ['SU']; }   // dirección propia en AUTO
      row(M[k].name + (M[k].cost ? ' (' + M[k].cost / 1000 + ' NIVELES)' : ''), auto ? ia : COMMANDS[k].in, M[k]);
    }
    if (M.su2 && M.su2.type === 'clone' && M.su3 && M.su3.type === 'lotus') row('Remate KAGE BUNSHIN → CANDY LOTUS (con el clon, sin barra)', ['LP', '+', 'LK'], null);
  } else {
    row('Agarre', ['LP', '+', 'LK'], M.grab); row('Lanzador', ['MP', '+', 'HP'], M.lau); row('Agarre hacia atrás', ['4', '+', 'LP', '+', 'LK'], M.grab); row('Escapar de agarre', ['LP', '+', 'LK'], null);
    row('SUGAR PARRY (adelante justo antes del golpe)', ['6'], null); row('Avance / retroceso rápido', ['6', '6', '/', '4', '4'], null); row('Bloqueo alto / bajo', ['4', '/', '1'], null);
    row('Alpha Counter (al bloquear, 1 nivel)', auto ? ['SP'] : ['4', '1', '2', '+', 'P', '/', 'K'], M.alpha); row('Cross-up (saltar por encima)', ['9', '>', 'MK'], null);
    if (ch.run) row('Correr', ['6', '6', '>', '6'], null);
    if (ch.wallCling) row('Pegarse a la pared / salto de pared', ['7', '/', '9', '>', '8'], null);
    try { row('FIESTALITY (en DALE DALE DALE)', fiestaOf(fake).cmd, null); } catch (e) {}
  }
  const strip = ids.map(id => `<span class="mc${id === st.c ? ' on' : ''}" data-c="${id}"><img src="${SRCX(CHARS[id].icon)}" alt=""></span>`).join('');
  const secs = MV_SECS.map((n, i) => `<span class="ms${i === s ? ' on' : ''}" data-s="${i}">${tr(n)}</span>`).join('');
  const head = `<div class="r h"><span class="n"></span><b class="c"></b>${['DAÑO', 'INICIO', 'ACTIVO', 'RECUP.', 'HIT', 'BLOQ.', 'NIVEL'].map(x => `<i>${tr(x)}</i>`).join('')}</div>`;
  return `<div class="mvtop"><i>↑</i>${strip}<i>↓</i></div><div class="mvname">${ch.name} · ${ch.arche.toUpperCase()}</div><div class="mvsecs"><i>←</i>${secs}<i>→</i></div><div class="mvtab">${head}${rows.join('')}</div>`;
}
function mvRender() { const ml = $('#pause .mlist'); if (!ml) return; ml.innerHTML = movesHTML(); mvBind(ml); }
function mvBind(ml) {
  ml.onpointerdown = e => {
    const c = e.target.closest('[data-c]'), s = e.target.closest('[data-s]'); if (!c && !s) return; e.preventDefault();
    if (c) FT.mv.c = c.dataset.c; if (s) FT.mv.s = +s.dataset.s; SFX.move(); mvRender();
  };
}
function mvNav(I) {   // ↑/↓ personaje · ←/→ sección
  const st = FT.mv, ids = mvChars();
  if (I.up || I.down) { const i = ids.indexOf(st.c); st.c = ids[(i + (I.down ? 1 : -1) + ids.length) % ids.length]; SFX.move(); mvRender(); }
  else if (I.left || I.right) { st.s = (st.s + (I.right ? 1 : -1) + MV_SECS.length) % MV_SECS.length; SFX.move(); mvRender(); }
  else if (I.back) { SFX.back(); if (G.mode === 'training') closePause(); else openPause(0); }
}

/* ---------- PRUEBA DE CONTROLES (estilo SF5): lista de botones asignados + palanca y 6 botones que se encienden al usarlos.
   Con un mando de Xbox se muestra el diagrama del control. ESC / mantener ○ cierra · Q/E cambia de jugador ---------- */
const CT_ROWS = [['L', 'Puño ligero', ['LP']], ['M', 'Puño medio', ['MP']], ['H', 'Puño fuerte', ['HP']], ['LK', 'Patada ligera', ['LK']], ['MK', 'Patada media', ['MK']], ['HK', 'Patada fuerte', ['HK']], ['GR', 'Agarre', ['LP', 'LK']], ['SB', 'Sugar Block', ['SB']], ['B', 'BRAWL (con L/M/H = patada)', ['B']], ['SU', 'Súper', ['SU']]];
const CT_PS = { L: '□', M: '△', H: 'R1', LK: '✕', MK: '○', HK: 'R2', GR: '□ + ✕', SB: 'L1', B: 'L2', SP: 'L2', SU: 'L3 / R3' };
const CT_XB = { L: 'X', M: 'Y', H: 'RB', LK: 'A', MK: 'B', HK: 'RT', GR: 'X + A', SB: 'LB', B: 'LT', SP: 'LT', SU: 'LS / RS' };
const ctXbox = p => !!PADINFO[p].id && !PADINFO[p].ps;
let CTS = null;
const CT_EDIT = [['up', 'Arriba', '▲'], ['down', 'Abajo', '▼'], ['left', 'Izquierda', '◀'], ['right', 'Derecha', '▶']];
function ctKey(p, a) {
  const s = SET.keys[p ? 'p2' : 'p1'], k = x => keyLabel((s[x] || [])[0] || '');
  return a === 'GR' ? k('L') + ' + ' + k('LK') : k(a);
}
function ctOctagon() {
  const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], ur: [.7, -.7], ul: [-.7, -.7], dr: [.7, .7], dl: [-.7, .7] };
  const arrows = Object.entries(dirs).map(([k, [x, y]]) => { const a = Math.atan2(y, x) * 180 / Math.PI + 90; return `<polygon data-k="${k}" points="0,-62 14,-44 -14,-44" transform="translate(110 110) rotate(${a}) translate(0 -16)"/>`; }).join('');
  const btn = k => `<span class="cb" data-k="${k}">${iconButton({ L: 'LP', M: 'MP', H: 'HP', LK: 'LK', MK: 'MK', HK: 'HK' }[k])}</span>`;
  return `<div class="ctstick"><svg viewBox="0 0 220 220"><circle cx="110" cy="110" r="50" class="ring"/>${arrows}</svg></div><div class="ctb6">${['L', 'M', 'H', 'LK', 'MK', 'HK'].map(btn).join('')}</div>`;
}
function ctXboxSVG() {
  const lab = (x, y, t, an, k) => `<text x="${x}" y="${y}" text-anchor="${an}" ${k ? `data-t="${k}"` : ''}>${t}</text>`;
  return `<svg class="xbsvg" viewBox="-70 20 740 280">
    <path class="xbody" d="M170 92 Q200 70 250 70 L350 70 Q400 70 430 92 Q490 140 496 225 Q498 262 466 258 Q438 254 418 218 Q408 202 384 202 L216 202 Q192 202 182 218 Q162 254 134 258 Q102 262 104 225 Q110 140 170 92Z"/>
    <rect data-k="SP" class="xt" x="170" y="40" width="80" height="16" rx="8"/><rect data-k="SB" class="xt" x="165" y="60" width="90" height="12" rx="6"/>
    <rect data-k="HK" class="xt" x="350" y="40" width="80" height="16" rx="8"/><rect data-k="H" class="xt" x="345" y="60" width="90" height="12" rx="6"/>
    <circle class="xring" cx="215" cy="125" r="30"/><circle data-k="SU" id="xbLS" class="xknob" cx="215" cy="125" r="17"/>
    <path class="xdpad" d="M250 168 h14 v12 h12 v14 h-12 v12 h-14 v-12 h-12 v-14 h12z" transform="translate(-6 -2)"/>
    <circle class="xring" cx="345" cy="180" r="28"/><circle data-k="SU" class="xknob" cx="345" cy="180" r="16"/>
    <circle data-k="M" class="xb y" cx="395" cy="100" r="15"/><text class="xl" x="395" y="105" text-anchor="middle">Y</text>
    <circle data-k="L" class="xb x" cx="366" cy="128" r="15"/><text class="xl" x="366" y="133" text-anchor="middle">X</text>
    <circle data-k="MK" class="xb b" cx="424" cy="128" r="15"/><text class="xl" x="424" y="133" text-anchor="middle">B</text>
    <circle data-k="LK" class="xb a" cx="395" cy="156" r="15"/><text class="xl" x="395" y="161" text-anchor="middle">A</text>
    <g class="xlead"><path d="M170 48 H80"/><path d="M165 66 H80"/><path d="M430 48 H520"/><path d="M435 66 H520"/><path d="M410 100 H520"/><path d="M439 128 H520"/><path d="M410 156 H520"/><path d="M366 143 V215 H520"/><path d="M215 155 V240 H80"/><path d="M345 208 V250 H80"/></g>
    <g class="xtx"><text x="76" y="53" text-anchor="end">ESPECIAL · LT</text><text x="76" y="71" text-anchor="end">SUGAR BLOCK · LB</text>
    <text x="524" y="53">PATADA FUERTE · RT</text><text x="524" y="71">PUÑO FUERTE · RB</text><text x="524" y="105">PUÑO MEDIO · Y</text><text x="524" y="133">PATADA MEDIA · B</text><text x="524" y="161">PATADA LIGERA · A</text><text x="524" y="220">PUÑO LIGERO · X</text>
    <text x="76" y="245" text-anchor="end">MOVER · LS</text><text x="76" y="255" text-anchor="end" class="sm">SÚPER: PRESIONAR LS / RS</text></g></svg>`;
}
function ctestBuild() {
  const c = CTS, p = c.pi, xb = ctXbox(p), lab = PADINFO[p].id ? (PADINFO[p].ps ? CT_PS : CT_XB) : null; c.xb = xb;
  $('#ctest .cth span').textContent = tr('JUGADOR') + ' ' + (p + 1);
  const ed = CTS.edit, mk = (a, n, ic, i) => `<div class="crow${CTS.sel === i ? ' sel' : ''}" data-k="${a}" data-i="${i}"><span class="ci2">${ic}</span><span class="cn">${tr(n)}</span><b>${CTS.wait && CTS.sel === i ? '…' : ctKey(p, a)}</b><b>${lab && lab[a] || '—'}</b></div>`;
  if (ed) { const rows = [...CT_EDIT.map(([a, n, g]) => [a, n, `<span class="ga">${g}</span>`]), ...CT_ROWS.filter(r => !['GR', 'SP', 'SU'].includes(r[0])).map(([a, n, ic]) => [a, n, ic.map(t => t === 'SB' ? iconAssist(t) : iconButton(t)).join('')])]; CTS.rows = rows.map(r => r[0]);
    $('#ctest .ctl').innerHTML = `<div class="crow hd"><span></span><span></span><b>${tr('TECLADO')}</b><b>${tr('MANDO')}</b></div>` + rows.map((r, i) => mk(r[0], r[1], r[2], i)).join(''); }
  else $('#ctest .ctl').innerHTML = `<div class="crow hd"><span></span><span></span><b>${tr('TECLADO')}</b><b>${tr('MANDO')}</b></div>` + CT_ROWS.map(([a, n, ic]) =>
    `<div class="crow" data-k="${a}"><span class="ci2">${ic.map(t => (t === 'SB' || t === 'SP' || t === 'SU') ? iconAssist(t) : iconButton(t)).join('')}</span><span class="cn">${tr(n)}</span><b>${ctKey(p, a)}</b><b>${lab && lab[a] || '—'}</b></div>`).join('');
  $('#ctest .ctb').innerHTML = xb ? ctXboxSVG() : ctOctagon();
  $('#ctest .ctb').classList.toggle('xbox', xb);
}
function ctestOpen() {
  FT.view = 'ctest'; CTS = { pi: 0, hold: 0 }; $('#pause').classList.remove('on'); $('#ctest').classList.add('on'); ctestBuild();
  const sw = e => { e.preventDefault(); CTS.pi ^= 1; SFX.move(); ctestBuild(); };
  $$$('#ctest .cth b').forEach(b => { b.onpointerdown = sw; });
  $('#ctest .cclose').onpointerdown = e => { e.preventDefault(); ctestClose(); };
}
function ctestClose() { $('#ctest').classList.remove('on'); if (!FT) return; FT.view = 'pause'; SFX.back(); openPause(FT.ptab); }
/* Mapa de controles (Opciones): el mismo diseño, pero eligiendo una fila y pulsando la tecla nueva. Los mandos usan su distribución fija. */
function ctmapOpen(back) {
  CTS = { pi: 0, hold: 0, edit: true, sel: 0, back, wait: false }; $('#ctest').classList.add('on'); $('#ctest .cclose').textContent = 'ENTER / ✕ cambia la tecla · ESC vuelve';
  const sw = e => { e.preventDefault(); CTS.pi ^= 1; SFX.move(); ctestBuild(); };
  $$('#ctest .cth b').forEach(b => { b.onpointerdown = sw; });
  $('#ctest .cclose').onpointerdown = e => { e.preventDefault(); ctmapClose(); };
  $('#ctest .ctl').onpointerdown = e => { const r = e.target.closest('[data-i]'); if (!r || CTS.wait) return; e.preventDefault(); CTS.sel = +r.dataset.i; ctmapBind(); };
  ctestBuild();
}
function ctmapClose() { $('#ctest').classList.remove('on'); const b = CTS && CTS.back; CTS = null; saveSettings(); SFX.back(); if (b) b(); }
function ctmapBind() {
  const c = CTS, a = c.rows[c.sel], set = SET.keys[c.pi ? 'p2' : 'p1']; c.wait = true; SFX.ok(); ctestBuild(); $('#remap').classList.add('on');
  remapCapture = code => { $('#remap').classList.remove('on'); c.wait = false; if (code !== 'Escape') { set[a] = [code]; saveSettings(); SFX.ok(); } ctestBuild(); };
}
function ctmapStep() {
  const c = CTS; if (!c || !c.edit) return false;
  if (c.wait) return true;
  const I = menuInput(-1);
  if (ctXbox(c.pi) !== c.xb) ctestBuild();
  if (I.up || I.down) { c.sel = (c.sel + (I.down ? 1 : -1) + c.rows.length) % c.rows.length; SFX.move(); ctestBuild(); }
  else if (I.ok) ctmapBind();
  else if (I.back || I.start) ctmapClose();
  else if (I.tabL || I.tabR) { c.pi ^= 1; SFX.move(); ctestBuild(); }
  const set = SET.keys[c.pi ? 'p2' : 'p1'], pd = pads[c.pi] || {}, held = a => (set[a] || []).some(k => keys[k]) || !!pd[a];
  const H = { up: held('up'), down: held('down'), left: held('left'), right: held('right') }, on = { up: H.up, down: H.down, left: H.left, right: H.right, ur: H.up && H.right, ul: H.up && H.left, dr: H.down && H.right, dl: H.down && H.left };
  for (const a of ['L', 'M', 'H', 'LK', 'MK', 'HK', 'SB']) on[a] = held(a);
  $$('#ctest .ctb [data-k]').forEach(e => e.classList.toggle('on', !!on[e.dataset.k]));
  return true;
}
function ctestStep() {
  const c = CTS, p = c.pi, set = SET.keys[p ? 'p2' : 'p1'], pd = pads[p] || {};
  if (ctXbox(p) !== c.xb) ctestBuild();
  const held = a => (set[a] || []).some(k => keys[k]) || !!pd[a] || (p === 0 && !!TOUCH.held[a]);
  const H = { up: held('up'), down: held('down'), left: held('left'), right: held('right') };
  const on = { up: H.up, down: H.down, left: H.left, right: H.right, ur: H.up && H.right, ul: H.up && H.left, dr: H.down && H.right, dl: H.down && H.left };
  for (const a of ['L', 'M', 'H', 'LK', 'MK', 'HK', 'SP', 'SU', 'SB', 'B']) on[a] = held(a);
  on.GR = on.L && on.LK; on.SP = on.SP || on.B;
  $$('#ctest [data-k]').forEach(e => e.classList.toggle('on', !!on[e.dataset.k]));
  const kn = $('#xbLS'); if (kn) kn.style.transform = `translate(${(H.right - H.left) * 9}px,${(H.down - H.up) * 9}px)`;
  const held2 = pads[0].back || pads[1].back; c.hold = held2 ? c.hold + 1 : 0;   // mantener ○ para cerrar
  $('#ctest .chold i').style.width = Math.min(100, c.hold * 100 / 40) + '%';
  if (kjust.Escape || kjust.Backspace || TOUCH.backJust || c.hold >= 40) { ctestClose(); return; }
  if (kjust.KeyQ || kjust.KeyE || kjust.Tab) { c.pi ^= 1; SFX.move(); ctestBuild(); }
}

function openMoves() {
  const h = movesHTML();
  $('#moves .list').innerHTML = h; $('#pause').classList.remove('on'); $('#moves').classList.add('on'); FT.view = 'moves';
}

/* ---------- Resultados ---------- */
function showResults() {
  const s = FT.sim; FT.view = 'results'; const w = s.matchWinner;
  $('#results h2').textContent = FT.replay ? 'FIN DE LA REPETICIÓN' : w ? w.ch.name + ' GANA' : 'EMPATE';
  const col = f => { const t = f.stats; return `<div class="col"><h3>${f.cpu ? 'CPU ' + f.side : f.side === 1 ? 'J1' : 'J2'} · ${f.ch.name}</h3>` +
    [['Rondas ganadas', f.wins], ['Daño causado', t.dmg], ['Combo máximo', t.maxCombo + ' golpes'], ['Súpers', t.supers], ['Especiales', t.specials], ['Counters', t.counters], ['Punish', t.punishes], ['Agarres', t.throws], ['Bloqueos', t.blocks]]
      .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('') + `</div>`; };
  $('#results .stats').innerHTML = col(s.p1) + col(s.p2);
  const v = $('#results .verify');
  v.textContent = '';   // sin huella del combate en pantalla
  const items = [];
  const rec = FT.replay ? FT.replay : FT.sim.inputs.slice(0, FT.endFrame || FT.sim.frame);
  const recInfo = FT.replay ? FT.replayOf : { hash: FT.endHash || s.hash(), frame: FT.endFrame || s.frame };
  const cfg = FT.cfg;
  const replayIt = { label: 'VER REPETICIÓN', desc: 'Reproduce el combate a partir de las entradas guardadas y comprueba que el resultado sea idéntico.', act: () => { beginSim(cfg, rec.map(x => x.slice())); FT.replayOf = recInfo; } };
  if (FT.net) items.push(...netResultItems());
  else if (G.mode === 'story') {
    const won = w && w.side === 1, n = G.storyLv;
    if (won && n < STORY.length) { storySave(n + 1); items.push({ label: 'SIGUIENTE CAPÍTULO', act: () => { FT = null; storyStart(n + 1); } }); }
    else if (won) { storySave(STORY.length); items.push({ label: 'CONTINUARÁ...', desc: 'Has terminado los capítulos disponibles.', act: () => { FT = null; storyMenu(); } }); }
    else items.push({ label: 'REINTENTAR', act: () => { FT = null; startFight(); } });
    items.push(replayIt, { label: 'MENÚ PRINCIPAL', act: () => { FT = null; mainMenu(1); } });
  }
  else if (G.mode === 'arcade') {
    const won = w && w.side === 1;
    if (won && G.arc.idx < G.arc.ladder.length - 1) items.push({ label: 'SIGUIENTE COMBATE', act: () => { G.arc.idx++; FT = null; nextArcade(); } });
    else if (won && G.p1.id === 'kat' && unlockSkin2('kat')) { setTimeout(() => { try { SFX.ok(); netToast('¡SKIN CLÁSICA DE MINTY DESBLOQUEADA!'); } catch (e) {} }, 900); items.push({ label: 'VER FINAL', act: () => { const ch = CHARS[G.p1.id]; FT = null; showStory(G.p1.id, '¡' + ch.name + ' CAMPEÓN!', ch.ending, () => credits()); setTrack('title').catch(() => {}); } }); }
    else if (won) items.push({ label: 'VER FINAL', act: () => { const ch = CHARS[G.p1.id]; FT = null; showStory(G.p1.id, '¡' + ch.name + ' CAMPEÓN!', ch.ending, () => credits()); setTrack('title').catch(() => {}); } });
    else items.push({ label: 'CONTINUAR', desc: 'Repite este combate.', act: () => { FT = null; startFight(); } });
    items.push(replayIt, { label: 'MENÚ PRINCIPAL', act: () => { FT = null; mainMenu(0); } });
  } else {
    items.push({ label: 'REVANCHA', act: () => { FT = null; startFight(); } }, { label: 'CAMBIAR LUCHADOR', act: () => { FT = null; enterSelect(); } });
    items.push(replayIt, { label: 'MENÚ PRINCIPAL', act: () => { FT = null; mainMenu(); } });
  }
  FT.list = mkList($('#results .items'), null, items, null, false);
  $$('#results .it').forEach(e => { e.style.fontSize = '28px'; e.style.padding = '5px 20px 2px'; });
  $('#results').classList.add('on'); lockT = 20;
}

/* ---------- Entrenamiento: datos de combate (solo presentación: lee la simulación, nunca la modifica) ----------
   combo del rival · escalado de daño · datos del último golpe de J1 (arranque / activo / recuperación) · ventaja de cuadros
   (cuadros que tarda el rival en poder actuar menos los que tarda J1; + = J1 sale primero). */
const TD_FREE = ['idle', 'walk', 'run', 'crouch', 'dash', 'bdash'];
function trainTrack(s) {
  const a = s.p1, d = s.p2, T = FT.td || (FT.td = { mv: null, combo: null, comboT: 0, pend: null, adv: null, advT: 0, hits: 0 });
  const free = f => f.grounded && (TD_FREE.includes(f.state) || (f.state === 'block' && (f.stun || 0) <= 0));
  if (a.state === 'attack' && a.move && T.mvId !== a.moveId + ':' + (a.t - a.mf)) {
    T.mvId = a.moveId + ':' + (a.t - a.mf);
    const m = a.move; T.mv = { name: m.name || a.moveId, st: m.st, ac: m.ac, rc: m.rc, dmg: m.dmg, id: a.moveId };
  }
  if (a.state === 'attack' && a.didContact && !T.cont) { T.cont = true; T.pend = { aF: null, dF: null, t: s.frame }; }
  if (a.state !== 'attack' && !(T.pend && !T.pend.aF)) T.cont = false;
  if (T.pend) {
    if (T.pend.aF == null && free(a)) T.pend.aF = s.frame;
    if (T.pend.dF == null && free(d) && s.frame - T.pend.t > 2) T.pend.dF = s.frame;
    if (T.pend.aF != null && T.pend.dF != null) { T.adv = T.pend.dF - T.pend.aF; T.advT = 240; T.pend = null; T.cont = false; }
    else if (s.frame - T.pend.t > 400) { T.pend = null; T.cont = false; }
  }
  if (T.advT > 0) T.advT--;
  if (d.comboHits > 0 && ['hit', 'air_hit', 'thrown', 'wallsplat', 'block'].includes(d.state)) { T.combo = { hits: d.comboHits, dmg: d.comboDmg || 0, scale: d.comboScale == null ? 1 : d.comboScale, juggle: d.juggle || 0 }; T.comboT = 150; }
  else if (T.comboT > 0) T.comboT--;
}

/* ---------- Dibujo del combate ---------- */
function controlHint() {
  const k = SET.keys, l = (p, a) => keyLabel(k[p][a][0]);
  const kb = p => `${l(p, 'up')}${l(p, 'left')}${l(p, 'down')}${l(p, 'right')} ${tr('mover')} · ${tr('puños')} ${l(p, 'L')} ${l(p, 'M')} ${l(p, 'H')} · BRAWL ${l(p, 'B')} (+ ${tr('patadas')})`;
  if (TOUCH.dev && !padHint) return '';   // teléfono sin mando: sin barra de ayuda (los botones ya están en pantalla)
  if (padHint === 'ps') return '🎮 □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L2 BRAWL (+ □ △ R1 = patadas) · L3/R3 SÚPER · LP+LK AGARRE · OPTIONS pausa';
  if (padHint === 'xbox') return '🎮 X LP · Y MP · RB HP · A LK · B MK · RT HK · LT BRAWL (+ X Y RB = patadas) · LS/RS SÚPER · START pausa';
  return tr('J1') + ': ' + kb('p1') + (G.p2.cpu || G.mode === 'online' ? '' : '   ·   ' + tr('J2') + ': ' + kb('p2')) + ' · ' + tr('ESC pausa');
}
/* Placa de texto moderna (cristal oscuro, filo de neón y texto limpio) para las ayudas de la pantalla de combate */
function hudPlate(text, cx, cy, size = 17) {
  if (!text) return;
  ctx.save(); ctx.font = `${size}px 'Bangers','DotGothic16',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = Math.min(1240, ctx.measureText(text).width + 44), h = size + 18, x = cx - w / 2, y = cy - h / 2, r = h / 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(24,14,48,.82)'); g.addColorStop(1, 'rgba(8,4,20,.9)');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.5; const e = ctx.createLinearGradient(x, 0, x + w, 0); e.addColorStop(0, '#ff3fc0'); e.addColorStop(.5, '#7a5cff'); e.addColorStop(1, '#3fe0ff'); ctx.strokeStyle = e; ctx.stroke();
  ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(text, cx, cy + 1, w - 30); ctx.fillStyle = '#f2ecff'; ctx.fillText(text, cx, cy + 1, w - 30); ctx.restore();
}
/* Hora (en cuadros de la fase DALE) a la que cada ficha cae sobre su receptor, al compás de 32 cuadros (el aro del círculo estilo osu! lo toca en ese momento) */
function fsArr(i) { return 44 + i * 32; }
/* FIESTALITY estilo osu!: cada ficha aparece en el centro de la pantalla como un círculo; un aro se cierra sobre él
   y hay que meter la dirección o el botón cuando el aro lo toca. Abajo, una fila pequeña marca el avance. */
function fsIcon(tok, w, r, dark) {   // flecha en la dirección real de la pantalla (según hacia dónde mira el ganador) o el botón
  if ('2468'.includes(tok)) {
    const ang = tok === '2' ? Math.PI / 2 : tok === '8' ? -Math.PI / 2 : (tok === '6') === (w.facing === 1) ? 0 : Math.PI;
    ctx.save(); ctx.rotate(ang); const a = r * .62;
    ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a * .05, -a * .78); ctx.lineTo(a * .05, -a * .32); ctx.lineTo(-a * .8, -a * .32); ctx.lineTo(-a * .8, a * .32); ctx.lineTo(a * .05, a * .32); ctx.lineTo(a * .05, a * .78); ctx.closePath();
    ctx.fillStyle = dark ? '#5a1a00' : '#fff'; ctx.fill(); ctx.lineWidth = Math.max(2, r * .06); ctx.strokeStyle = dark ? '#fff6c4' : '#1a0630'; ctx.stroke(); ctx.restore();
  } else drawBtnIcon(tok, 0, 0, r * 1.5);
}
function drawFiestaCmd(s) {
  const w = s.winner; if (!w) return;
  let A = 1;
  if (s.phase === 'pinality') { const d = FT.tick - FT.fsDone; if (d > 24) return; A = 1 - d / 24; }   // al completarlo se desvanece
  else if (s.phase !== 'dale' || s.phaseT <= 20) return;
  else A = Math.min(1, (s.phaseT - 20) / 12);
  const F = fiestaOf(w), cmd = F.cmd, n = cmd.length, done = s.phase === 'pinality' ? n : s.fsStep, t = FT.tick, CX = 640, CY = 372, R = 64;
  FT.fsJudge = FT.fsJudge || [];
  ctx.save(); ctx.globalAlpha = A;
  const hitF = FT.fsGlow.reduce((m, v) => v != null && t - v < 10 ? Math.max(m, 1 - (t - v) / 10) : m, 0);
  const g = ctx.createRadialGradient(CX, CY, 110, CX, CY, 760); g.addColorStop(0, 'rgba(6,0,16,0)'); g.addColorStop(.35, 'rgba(6,0,16,' + (.25 + .08 * hitF) + ')'); g.addColorStop(1, 'rgba(6,0,16,.6)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // comando en una fila simple (sin círculos ni aros estilo osu!): la ficha que toca brilla, las hechas quedan doradas
  const SZ = 58, GAP = 16, tot = n * SZ + (n - 1) * GAP, x0 = CX - tot / 2 + SZ / 2, yb = CY + 150;
  for (let i = 0; i < n; i++) {
    const cx = x0 + i * (SZ + GAP), isDone = i < done, isNext = i === done && s.phase === 'dale', since = FT.fsGlow[i] != null ? t - FT.fsGlow[i] : 99, pop = since < 8 ? 1 + .25 * (1 - since / 8) : 1;
    ctx.save(); ctx.globalAlpha = A * (isDone || isNext ? 1 : .7); ctx.translate(cx, yb); ctx.scale(pop, pop);
    ctx.beginPath(); ctx.arc(0, 0, SZ / 2, 0, 7); ctx.fillStyle = isDone ? 'rgba(255,190,40,.95)' : isNext ? 'rgba(163,18,122,.95)' : 'rgba(30,14,50,.85)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = isDone ? '#fff6c4' : isNext ? '#fff' : '#5a3a7a'; ctx.stroke(); fsIcon(cmd[i], w, SZ / 2, isDone); ctx.restore();
  }
  strokeText('FIESTALITY · ' + tr(F.name), CX, yb + 40, 24, '#ffe14d', '#1a0630', 6, 'center', 'Bangers');
  ctx.restore();
}
/* SUGAR COUNTER: letrero COUNTER gigante detrás de los luchadores (estilo Guilty Gear) */
function counterBg(dir) { if (FT) FT.ctrBg = { t0: FT.tick, dur: 84, dir: dir || 1 }; }
function drawCounterBg() {
  const C = FT.ctrBg, im = IMG.fx_counter; if (!C) return;
  const k = FT.tick - C.t0; if (k > C.dur || !im || !im.width) { FT.ctrBg = null; return; }
  const a = Math.min(1, k / 4) * Math.min(1, (C.dur - k) / 16), sc = 1 + .35 * Math.pow(Math.max(0, 1 - k / 9), 2);
  const w = 1560 * sc, h = w * im.height / im.width;
  ctx.save(); ctx.fillStyle = `rgba(10,2,24,${.32 * a})`; ctx.fillRect(-40, -40, 1360, 800);   // oscurece un poco el fondo para que resalte
  ctx.globalAlpha = a * TXT_A; ctx.translate(640 + (k * .7 - 28) * C.dir, 340); ctx.rotate(-.05); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
/* COUNTER: letrero pequeño del lado de quien conecta el golpe */
function counterSign(side) { if (FT) FT.ctrSign = { t0: FT.tick, dur: 70, side }; }
function drawCounterSign() {
  const C = FT.ctrSign, im = IMG.fx_counter; if (!C) return;
  const k = FT.tick - C.t0; if (k > C.dur || !im || !im.width) { FT.ctrSign = null; return; }
  const a = Math.min(1, k / 4) * Math.min(1, (C.dur - k) / 14), sc = 1 + .3 * Math.pow(Math.max(0, 1 - k / 8), 2), left = C.side === 1;
  const w = 270 * sc, h = w * im.height / im.width;
  ctx.save(); ctx.globalAlpha = a * TXT_A; ctx.translate(left ? 175 : 1105, 215); ctx.rotate(left ? -.05 : .05); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
function runDust(s) {   // polvo mientras corren: una nube cada 9 cuadros bajo los pies
  for (const f of [s.p1, s.p2]) {
    if (f.state !== 'run' || !f.grounded) continue;
    const k = 'run' + f.side; if (Math.abs(FT.tick - (FT[k] || -99)) < 9) continue;
    FT[k] = FT.tick; const right = f.vx > 0; puff(2, f.x + (right ? -55 : 55), 1, right);
  }
}
function renderFight() {
  if (!FT) return; const s = FT.sim;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save();
  if (shakeAmt > .5) { ctx.translate((Math.random() - .5) * shakeAmt, (Math.random() - .5) * shakeAmt); shakeAmt *= .85; } else shakeAmt = 0;
  const Z = FT.zoom || 1;
  PARQUE.live = true;
  if (stageData(G.stage).world) drawStage(G.stage, FT.cam, FT.tick, Z);   // escenario ancho: zoom completo y parallax
  else { ctx.save(); ctx.translate(640, GROUND); ctx.scale(Z, 1); ctx.translate(-640, -GROUND);   // escenario: solo se comprime en horizontal
  drawStage(G.stage, FT.cam, FT.tick); ctx.restore(); }
  PARQUE.live = false;
  if (FT.blackA > .01) { ctx.fillStyle = `rgba(0,0,0,${FT.blackA})`; ctx.fillRect(-40, -40, 1360, 800); }   // FIESTALITY: todo a negro menos los luchadores
  drawCounterBg();   // COUNTER: entre el escenario y los luchadores
  runDust(s);
  ctx.save(); ctx.translate(640, GROUND); ctx.scale(Z, Z); ctx.translate(-640 - FT.cam, -GROUND);
  let order = s.p1.state === 'attack' || s.p1.state === 'throwing' ? [s.p2, s.p1] : [s.p1, s.p2];
  if (s.p1.cgT || s.p1.fuT) order = [s.p1, s.p2]; else if (s.p2.cgT || s.p2.fuT) order = [s.p2, s.p1];   // PIÑATA DRIVER: el agarrado se ve encima
  const dA = FT.demonA || 0;   // RAGING DRAGON: pantalla negra; solo se ven el HUD y los impactos
  if (dA > .02) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dA * 1.05)})`; ctx.fillRect(-40, -40, 1360, 800); ctx.restore(); }
  if (dA < .5) { order.forEach(f => drawFighter(f, s)); order.forEach(drawWhiffMark); if (s.fhead) drawFlyingHead(s.fhead, s); drawEnts(s); }
  drawFX();
  if (s.training && s.tset.boxes) drawBoxes(s, 0);
  ctx.restore();
  ctx.restore();
  if (whiteout > 0) { ctx.fillStyle = `rgba(255,255,255,${whiteout / 14})`; ctx.fillRect(0, 0, 1280, 720); }
  if (typeof drawOverlayPlus === 'function') drawOverlayPlus();   // PULIDO: líneas de impacto y activación del MODO INSULIN, debajo del HUD (js/pulido.js)
  drawSuperCut(); drawHUD(s, FT.tick, G.mode); drawSealCloseup(s);
  const fade = roundFade(s); if (fade > 0) { ctx.fillStyle = `rgba(8,2,16,${fade})`; ctx.fillRect(0, 0, 1280, 720); }
  drawCounterSign(); if (!(superCut && superCut.demon && hudAnim && hudAnim.k === 'ko')) drawHudAnim(); drawBanner(FT.tick);
  if (G.mode === 'training' && !FT.replay) drawTrainingOverlay(s, FT.hist.slice(-14).reverse());
  if (FT.tut) drawTutorial();
  drawFiestaCmd(s);
  if (s.need > 2) strokeText(s.p1.wins + '  ·  FIRST TO ' + s.need + '  ·  ' + s.p2.wins, 640, 128, 24, '#ffe14d', '#1a0630', 5, 'center', 'Bangers');
  if (FT.replay && (FT.tick >> 5) & 1) strokeText('▶ REPETICIÓN', 640, 140, 30, '#8fe3ff', '#1a0630', 6);
  if (G.mode === 'training' && !FT.replay && !FT.trial) strokeText('ENTRENAMIENTO · ESC pausa y ajustes · R reinicia posición', 640, 190, 18, '#d9c6ff', '#1a0630', 4, 'center', 'Bangers');
  if (FT.rec) { if (FT.rec.cd > 0) strokeText('GRABANDO EN ' + Math.ceil(FT.rec.cd / 30), 640, 300, 44, '#ff4d6d', '#1a0630', 8); else { if ((FT.tick >> 4) & 1) strokeText('● REC', 640, 226, 26, '#ff4d6d', '#1a0630', 5); strokeText((FT.rec.data.length / 60).toFixed(1) + ' s / 10 s · PAUSA para terminar', 640, 256, 18, '#fff', '#1a0630', 4, 'center', 'Bangers'); } }
  else if (G.mode === 'training' && !G.trials && FT.pcur >= 0 && G.recSlots[FT.pcur]) strokeText('▶ REPRODUCIENDO SLOT ' + (FT.pcur + 1), 640, 226, 18, '#8fe3ff', '#1a0630', 4, 'center', 'Bangers');
  if (FT.trial) drawTrial(FT.trial, s);
  if (G.mode !== 'cpucpu' && !FT.replay && !(superCut && superCut.demon) && !FT.demonOn && (s.phase === 'intro' || s.phase === 'fight') && ((s.round === 1 && s.frame < 420 && !s.training) || (s.training && s.frame < 360))) {
    ctx.globalAlpha = Math.min(1, (420 - s.frame) / 60); hudPlate(controlHint(), 640, 610); ctx.globalAlpha = 1;
  }
  drawKatsu();
}

/* =====================================================================
   LOGO, TÍTULO Y BUCLE
   ===================================================================== */
/* Pantalla inicial: elegir idioma con banderas */
let LANG_I = 0;
function pixelFlags() {   // convierte las banderas a píxel (32 bits): se dibujan a 36×24 y se amplían sin suavizar
  $$('#lang .flag svg').forEach(svg => {
    const W = 36, H = 24, c = mkCanvas(W, H), x = c.getContext('2d'), img = new Image();
    img.onload = () => {
      x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H), p = d.data;
      for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] >> 3) << 3;   // paleta reducida
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (y === H - 1 || xx === W - 1) { const i = (y * W + xx) * 4; p[i] *= .55; p[i + 1] *= .55; p[i + 2] *= .55; }   // sombra de borde
      x.putImageData(d, 0, 0); svg.replaceWith(c);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  });
}
function enterLang() {   // banderas limpias (ya no se pasan a píxel)
  show('lang'); LANG_I = Math.max(0, LANGS.findIndex(l => l.id === LANG)); refreshLang();
  $$('#lang .flag').forEach((f, i) => { f.onpointerenter = () => { if (MOUSE_ON && LANG_I !== i) { LANG_I = i; SFX.move(); refreshLang(); } }; f.onpointerdown = e => { e.preventDefault(); ac(); LANG_I = i; refreshLang(); confirmLang(); }; });
}
function refreshLang() { $$('#lang .flag').forEach((f, i) => f.classList.toggle('sel', i === LANG_I)); setLang(LANGS[LANG_I].id); }
/* Pantalla de idioma desactivada por ahora: se arranca con el idioma guardado (o español) y se cambia en OPCIONES → IDIOMA. Para volver a mostrarla: enterLang() en lugar de skipLang() al terminar de cargar */function skipLang() {  setLang(LANG); delete STAGE_CACHE.bash;  netBoot(() => { show('title'); audioLocked = false; setTrack('menu').catch(() => { audioLocked = true; $('#sndHint').classList.add('on'); }); });}
function confirmLang() {
  SFX.confirm(); setLang(LANGS[LANG_I].id); delete STAGE_CACHE.bash;
  netBoot(() => {
    show('title'); audioLocked = false;
    setTrack('menu').catch(() => { audioLocked = true; $('#sndHint').classList.add('on'); });
  });
}
function langStep() {
  if (lockT) return; const I = menuInput(-1), n = LANGS.length;
  if (I.left) { LANG_I = (LANG_I + n - 1) % n; SFX.move(); refreshLang(); }
  else if (I.right) { LANG_I = (LANG_I + 1) % n; SFX.move(); refreshLang(); }
  else if (I.ok || I.start) confirmLang();
}
let logoT = 0;
function logoStep() { if (logoT === 0) try { crowdLoad().catch(() => {}); } catch (e) {} logoT++; if ((logoT > 30 && (anyInputPressed)) || logoT > 150) { show('title'); setTrack('menu').catch(() => { audioLocked = true; $('#sndHint').classList.add('on'); }); } }
/* Llamato parpadea en la pantalla de título (párpados dibujados sobre el video) */
const EYES = [
  [[240, 320, 334], [246, 322, 349], [255, 326, 361], [265, 331, 368], [275, 335, 371], [285, 339, 371], [295, 343, 367], [305, 347, 363], [315, 351, 359]],
  [[409, 356, 361], [418, 351, 364], [430, 345, 369], [440, 340, 370], [450, 335, 369], [460, 331, 366], [470, 327, 359], [480, 323, 350], [490, 319, 337]],
];
let blinkT = 0, blinkNext = 14;
function drawLids(x) {
  if (blinkT <= 0) return;
  const seq = [.35, .75, 1, 1, 1, .7, .35], t = seq[seq.length - blinkT] || 0;
  for (const E of EYES) {
    const top = E.map(([px, a]) => [px, a - 3]), edge = E.map(([px, a, b]) => [px, a - 3 + (b - 1 - (a - 3)) * t]);
    const g = x.createLinearGradient(0, E[0][1] - 4, 0, E[4][2]); g.addColorStop(0, '#8e0e5c'); g.addColorStop(.6, '#c0157a'); g.addColorStop(1, '#d93a92');
    x.fillStyle = g; x.beginPath(); top.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); for (let i = edge.length - 1; i >= 0; i--) x.lineTo(edge[i][0], edge[i][1]); x.closePath(); x.fill();
    x.strokeStyle = '#1e0626'; x.lineWidth = 3.5; x.lineJoin = x.lineCap = 'round'; x.beginPath(); edge.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
  }
}
/* Llamato "vivo": el video se dibuja en franjas verticales que se estiran un poco desde abajo (respiración);
   el logo (lado derecho) no se mueve. Los párpados siguen el mismo movimiento. */
let titleCover = null, titleTick = 0, titleBgT = -1;
function drawTitle() {
  if ($('#titleArt')) return;   // la portada usa ahora una imagen fija (el video de Llamato ya no se dibuja)
  const v = $('#title .fgv'), c = $('#titlecv'), x = c.getContext('2d');
  if (!v || v.readyState < 2) return;
  if ((++titleTick & 1) && !blinkT) return;   // a 30 cuadros por segundo (el video y la respiración no necesitan más)
  const W = c.width, H = c.height, vw = v.videoWidth || W, vh = v.videoHeight || H, kx = vw / W;
  const br = Math.sin(performance.now() / 1000 * Math.PI * 2 / 3.6), amp = .008 * (br + 1);
  x.clearRect(0, 0, W, H);
  const X0 = 500, X1 = 640, step = 14, s0 = 1 + amp;
  x.drawImage(v, 0, 0, X0 * kx, vh, 0, H - H * s0, X0, H * s0);   // Llamato entero estirado de una vez; solo la transición va en franjas
  for (let px = X0; px < X1; px += step) {
    const w = 1 - (px + step / 2 - X0) / (X1 - X0), k = w * w * (3 - 2 * w), s = 1 + amp * k, dh = H * s;
    x.drawImage(v, px * kx, 0, step * kx, vh, px, H - dh, step + .6, dh);
  }
  x.drawImage(v, X1 * kx, 0, (W - X1) * kx, vh, X1, 0, W - X1, H);
  if (!titleCover) {   // tapa del logo viejo del video: el desenfoque se calcula una sola vez
    titleCover = document.createElement('canvas'); titleCover.width = W; titleCover.height = H; const q = titleCover.getContext('2d');
    try { q.filter = 'blur(16px)'; } catch (e) {}
    const lg = q.createLinearGradient(575, 0, 955, 0); lg.addColorStop(0, '#15041f'); lg.addColorStop(.55, '#1d0533'); lg.addColorStop(1, '#3a0c58');
    q.fillStyle = lg; q.beginPath(); q.ellipse(774, 352, 196, 136, 0, 0, 7); q.fill();
  }
  x.drawImage(titleCover, 0, 0);
  x.save(); x.translate(0, H); x.scale(1, 1 + amp); x.translate(0, -H); drawLids(x); x.restore();
  if (titleTick - titleBgT >= 6) {   // fondo difuminado: el mismo video en 160×120, cinco veces por segundo
    titleBgT = titleTick; const b = $('#titlebg'); if (b) { const g = b.getContext('2d'); try { g.filter = 'blur(5px) brightness(.55) saturate(1.3)'; } catch (e) {} g.drawImage(v, -12, -12, b.width + 24, b.height + 24); }
  }
}
function blinkStep() {
  if (blinkT > 0) blinkT--;
  else if (--blinkNext <= 0) { blinkT = 7; blinkNext = 140 + (Math.random() * 200 | 0); if (Math.random() < .25) blinkNext = 16; }
}
let titleGo = 0;
function titleStep() {
  blinkStep();
  const msg = padBlocked ? '🎮 EL NAVEGADOR BLOQUEA LOS MANDOS EN ESTA VISTA · EL TECLADO SÍ FUNCIONA' : audioLocked ? '🔊 PRIMERA PULSACIÓN: ACTIVA EL SONIDO' : '';
  $('#sndHint').textContent = msg; $('#sndHint').classList.toggle('on', !!msg);
    if (titleGo) { if (--titleGo === 0) { flash(); $('#press').classList.remove('fast'); mainMenu(); } return; }
  if (lockT || !anyInputPressed) return;
  if (audioLocked) { audioLocked = false; $('#sndHint').classList.remove('on'); setTrack('menu').catch(() => {}); lockT = 15; return; }
  SFX.press(); $('#press').classList.add('fast'); $('#title').classList.add('eyeOn');
  titleGo = 40;   // (la risa ahora suena al aceptar HISTORIA, no en la portada)   // el ojo se enciende mientras suena
}
function panelStep() {
  if (typeof galStep === 'function' && galStep()) return;   // visor de la GALERÍA encima del menú
  if (!(NETBOX && $('#netbox')) && typeof rankStep === 'function' && rankStep()) return;
  if (CTS && CTS.edit) { ctmapStep(); return; }
  if (lockT || !PANEL) return;
  if (NETBOX && $('#netbox')) { const I = menuInput(-1); if (I.back && NETBOX.close) NETBOX.close(); else if (I.ok && NETBOX.retry) NETBOX.retry(); return; }   // ventana de conexión encima: el menú de atrás no se mueve
  if ($('#panel .scroll').classList.contains('on') && !PADTEST) { credY -= .8; const inn = $('#panel .scroll .in'); inn.style.top = (460 + credY) + 'px'; if (460 + credY < -inn.offsetHeight) credY = 0; }
  if (PADTEST) padTestUpdate();
  listUpdate(PANEL, menuInput(-1));
}
let toastT = 0;
const IN_FRAME = (() => { try { return window.top !== window; } catch (e) { return true; } })();
function padOpenUpdate() {   // dentro del marco de Claude el navegador suele bloquear los mandos: ofrecer abrir el juego aparte
  const show = IN_FRAME && !padEverSeen && ['title', 'panel', 'lang'].includes(scene) && !PADTEST;
  const a = $('#padOpen'); if (show && !a.href) a.href = location.href; a.classList.toggle('on', show);
}
function step() {
  try { pollPads(); } catch (e) { console.error(e); }
  if (padNote) { $('#toast').textContent = padNote; $('#toast').classList.add('on'); toastT = 180; padNote = null; }
  if (toastT && --toastT === 0) $('#toast').classList.remove('on');
  padOpenUpdate();
  if (lockT > 0) lockT--;
  if (typeof ovStep === 'function' && ovStep()) { endInputFrame(); return; }   // pausa/vista del control encima
  switch (scene) {
    case 'logo': logoStep(); break;
    case 'lang': langStep(); break;
    case 'title': titleStep(); break;
    case 'panel': panelStep(); break;
    case 'select': selectStep(); break;
    case 'sides': sidesStep(); break;
    case 'ctrl': ctrlStep(); break;
    case 'arts': artsStep(); break;
    case 'stages': stagesStep(); break;
    case 'story': storyStep(); break;
    case 'fight': if (FT) fightStep(); break;
    case 'bmu': buStep(); break;
  }
  endInputFrame();
}
/* Bucle principal: la simulación siempre va a 60 pasos por segundo.
   V-SYNC activo: se dibuja con el refresco del monitor y, si el monitor va a ~60 Hz, cada cuadro avanza exactamente 1 paso
   (sin esto, el temblor del reloj hacía cuadros de 0 y de 2 pasos: tirones). V-SYNC apagado: bucle propio sin esperar al monitor
   (algo menos de retraso de entrada; el navegador igual presenta la imagen a su ritmo).
   La pelea solo se redibuja si avanzó la simulación (no se gasta en cuadros repetidos en monitores de 120/144 Hz). */
const STEP_MS = 1000 / 60;
let last = performance.now(), acc = 0, needDraw = true, drawTick = 0;
const FPSC = { n: 0, t0: performance.now(), el: null };
function fpsTick(now) {
  FPSC.n++;
  if (now - FPSC.t0 < 500) return;
  if (!FPSC.el) { FPSC.el = document.createElement('div'); FPSC.el.id = 'fps'; FPSC.el.style.cssText = 'position:fixed;right:8px;top:6px;z-index:9999;font:italic 800 20px Barlow Condensed,DotGothic16,sans-serif;letter-spacing:3px;color:#fff;text-shadow:0 0 10px rgba(255,63,192,.8),2px 2px 0 rgba(20,4,35,.9);background:rgba(10,2,24,.6);padding:1px 12px;border-radius:2px;pointer-events:none'; document.body.appendChild(FPSC.el); }
  FPSC.el.textContent = Math.round(FPSC.n * 1000 / (now - FPSC.t0)) + ' FPS'; FPSC.el.style.display = SET.showFps ? 'block' : 'none';
  FPSC.n = 0; FPSC.t0 = now;
}
function frame(now) {
  if (now == null) now = performance.now();
  let dt = Math.min(100, now - last); last = now;
  if (SET.vsync !== false && Math.abs(dt - STEP_MS) < 2.5) dt = STEP_MS;   // monitor de 60 Hz: 1 paso exacto por cuadro
  acc += dt;
  let steps = 0;
  while (acc >= STEP_MS - .01) { acc -= STEP_MS; steps++; try { step(); } catch (e) { console.error(e); } }
  if (acc < 0) acc = 0;
  if (steps) needDraw = true;
  if (scene === 'fight' && needDraw && (SET.drawFps !== 30 || (++drawTick & 1))) { try { renderFight(); } catch (e) { console.error(e); } needDraw = false; if (SET.showFps || FPSC.el) fpsTick(now); autoQualityTick(now); }
  else if (scene === 'bmu') { if (needDraw) { try { buDraw(); } catch (e) { console.error(e); } needDraw = false; } if (SET.showFps || FPSC.el) fpsTick(now); }
  else if (scene !== 'fight') { needDraw = true; if (SET.showFps || FPSC.el) fpsTick(now); }
  if (scene === 'title' || scene === 'logo') try { drawTitle(); } catch (e) { console.error(e); }
  const gal = ['panel', 'ctrl', 'arts', 'stages', 'story', 'lang'].includes(scene); GX.show(gal); if (gal && steps) GX.draw();
  scheduleFrame();
}
function scheduleFrame() {
  if (SET.vsync === false) setTimeout(frame, 2); else requestAnimationFrame(frame);
}
setupTouch();
/* Teléfono (APK): sin resplandores (shadowBlur), que en GPU de gama media cuestan muchos FPS */
if (window.AndroidPad) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { set() {}, get() { return 0; }, configurable: true });
/* ---------- Ayudas de botones de los menús según el aparato ----------
   mando conectado → sus botones (✕ ○ de PlayStation o A B de Xbox) · teléfono sin mando → sin barra · PC → teclado */
const HINT_SWAP = {
  'ENTER / J / ✕': { ps: '✕', xbox: 'A' }, 'ESC / K / ○': { ps: '○', xbox: 'B' }, 'ESC / ○ / ENTER': { ps: '○', xbox: 'B' },
  '←→': { ps: '✚ ←→', xbox: '✚ ←→' }, '↑↓': { ps: '✚ ↑↓', xbox: '✚ ↑↓' }, '←→↑↓': { ps: '✚', xbox: '✚' },
};
function updateHints() {   // (se repasa siempre: el cambio de idioma vuelve a escribir las barras)
  const mode = padHint || (TOUCH.dev ? 'touch' : 'kb');
  $('#root').classList.toggle('padon', !!padHint);
  $$('.hint').forEach(h => {
    const disp = mode === 'touch' ? 'none' : ''; if (h.style.display !== disp) h.style.display = disp;
    h.querySelectorAll('b').forEach(b => {
      if (b._orig == null) b._orig = b.textContent;
      const sw = HINT_SWAP[b._orig], want = sw && (mode === 'ps' || mode === 'xbox') ? sw[mode] : b._orig;
      if (b.textContent !== want) b.textContent = want;
    });
  });
  $$('.legend').forEach(h => {   // leyenda de la selección de personaje
    if (h._orig == null) h._orig = h.innerHTML;
    const disp = mode === 'touch' ? 'none' : ''; if (h.style.display !== disp) h.style.display = disp;
    const want = mode === 'ps' || mode === 'xbox' ? `<b>${mode === 'ps' ? '✕' : 'A'}</b> ${tr('elegir')} · <b>${mode === 'ps' ? '○' : 'B'}</b> ${tr('volver')}` : h._orig;
    if (h._mode !== mode) { h._mode = mode; h.innerHTML = want; }
  });
}
function updateBtnBar() { const b = $('#btnBar'); if (!b) return; const m = TOUCH.dev && !padHint ? 'none' : (LAST_DEV || 'xbox'); if (b._m === m) return; b._m = m; b.className = m === 'none' ? '' : m; b.style.display = m === 'none' ? 'none' : ''; }   // Xbox por defecto · teclado → F / ESC · PS5 → ✕ / ○
setInterval(updateHints, 300); updateHints(); setInterval(updateBtnBar, 100); updateBtnBar();
{ const b = $('#btnBar'); if (b) { b.querySelector('.bk').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); ac(); mouseBack(); }); b.querySelector('.ok').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); ac(); kjust.KeyF = true; }); } }   // barra de botones: clic en ATRÁS / ACEPTAR
/* ---------- App (Android / PC): botón atrás y pausa al salir ---------- */
window.androidBack = () => {
  if (scene === 'title' || scene === 'logo' || scene === 'loading') return 'exit';
  if (scene === 'fight' && FT && !FT.view) TOUCH.startJust = true; else TOUCH.backJust = true;
  return 'ok';
};
/* SALIR AL ESCRITORIO: usa el puente de la app (Electron / Android) si existe; en el navegador cierra la pestaña o, si no deja, la deja en blanco */
function quitToDesktop() {
  try { for (const k in TRACKS) TRACKS[k].pause(); crowdStop(); } catch (e) {}
  try {
    if (window.electronAPI && window.electronAPI.quit) return window.electronAPI.quit();
    if (window.Android && window.Android.exitApp) return window.Android.exitApp();
    if (window.AndroidApp && window.AndroidApp.exit) return window.AndroidApp.exit();
    if (window.pinata && window.pinata.quit) return window.pinata.quit();
  } catch (e) {}
  window.close();
  setTimeout(() => { if (!window.closed) location.replace('about:blank'); }, 150);
}
window.quitToDesktop = quitToDesktop;
function appPause() { for (const k in TRACKS) TRACKS[k].pause(); crowdStop(); if (scene === 'fight' && FT && !FT.view && !FT.replay && !FT.net) openPause(); }
function appResume() { if (curTrack && !audioLocked) setTrack(curTrack, false).catch(() => {}); }
window.appPause = appPause; window.appResume = appResume;
document.addEventListener('visibilitychange', () => document.hidden ? appPause() : appResume());
const fontsReady = document.fonts ? Promise.all(["20px 'Press Start 2P'", "40px 'Luckiest Guy'", "40px 'Bangers'", "italic 700 40px 'Barlow Condensed'", "italic 800 40px 'Barlow Condensed'"].map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();
Promise.all([loadImages(), fontsReady]).then(() => {
  buildCandies(); buildSprites(); buildThumbs();
  $('#loading').style.display = 'none'; if (STEAM_BACK) { audioLocked = true; netMenu(); } else enterLang(); SFX.ok;
  scheduleFrame();
});

/* ---------- PRESENTACIÓN DE RIVALES (antes del combate, se puede saltar) ----------
   Diálogo provisional inventado: Diálogos de la HISTORIA. No es definitivo. */
const RIVAL_TALK = {
  'kara|kat': [   // capítulo 1: seis meses después del prólogo, Karameru se enfrenta a su maestra
    ['kat', 'Han pasado seis meses, Karameru. Ya no eres el novato que tropezaba con su propia espada.', 'Six months have passed, Karameru. You\'re no longer the rookie who tripped over his own sword.'],
    ['kara', 'Todo lo que sé me lo enseñaste tú, maestra. Hoy quiero demostrarte que no fue en vano.', 'Everything I know, you taught me, master. Today I want to show it wasn\'t in vain.'],
    ['kat', 'Entonces nada de contenerte. Para vencerme tendrás que usar todo lo básico... y un poco más.', 'Then no holding back. To beat me you\'ll need all the basics... and a little more.'],
    ['kara', 'Moverme, bloquear, agarrar, combos y especiales. Lo recuerdo todo.', 'Moving, blocking, throws, combos and specials. I remember it all.'],
    ['kat', '¡Eso quiero ver! ¡Guardia arriba, discípulo!', 'That\'s what I want to see! Guard up, disciple!'],
  ],
  'kara|llama': [   // capítulo 2: Llamato, el hijo del Gran Maestro, será su rival durante todo el viaje
    ['llama', '¿Tú eres el discípulo de Minty? Esperaba a alguien más alto.', 'You\'re Minty\'s disciple? I expected someone taller.'],
    ['kara', 'Y yo esperaba mejores modales del hijo del Gran Maestro.', 'And I expected better manners from the Grand Master\'s son.'],
    ['llama', 'Mi padre me lo enseñó todo, y no pienso perder contra nadie que no lleve su apellido.', 'My father taught me everything, and I won\'t lose to anyone who doesn\'t carry his name.'],
    ['kara', 'Entonces nos veremos muchas veces, porque no pienso parar hasta llegar a lo más alto.', 'Then we\'ll meet many times, because I won\'t stop until I reach the top.'],
    ['llama', '¡Perfecto! Por fin un rival a mi altura. ¡Dale, Karameru!', 'Perfect! At last, a rival worthy of me. Come on, Karameru!'],
  ],
};
/* Retrato de Karameru para los diálogos de la HISTORIA: el arte nuevo mira a la izquierda; se voltea para que mire a Minty y el kanji 菓 se vuelve a pintar sin espejar */
const KARA_TALK = { url: null, busy: false };
function karaTalkPrep() {
  if (KARA_TALK.url || KARA_TALK.busy) return; KARA_TALK.busy = true; const im = new Image();
  im.onload = () => { try {
    const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.translate(W, 0); x.scale(-1, 1); x.drawImage(im, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    const kx = W * .44, ky = H * .455, kw = W * .19, kh = H * .15;   // el kanji, tal como está en el arte original
    x.save(); x.beginPath(); x.rect(W - kx - kw, ky, kw, kh); x.clip(); x.clearRect(W - kx - kw, ky, kw, kh); x.restore();
    x.drawImage(im, kx, ky, kw, kh, W - kx - kw, ky, kw, kh);
    KARA_TALK.url = c.toDataURL('image/webp', .92); document.querySelectorAll('#talk img[data-kara]').forEach(e => { e.src = KARA_TALK.url; e.style.transform = ''; });
  } catch (e) {} KARA_TALK.busy = false; };
  im.src = 'assets/k_big_story.webp';
}
const PRO_INTRO = [   // antes del entrenamiento del PRÓLOGO
  ['kat', 'Ya pasó una semana en cama, Karameru. Se acabó el descanso: si quieres ganarle a Llamato dentro de seis meses, tienes que prepararte desde hoy.', 'A week in bed is over, Karameru. No more rest: if you want to beat Llamato in six months, you must start preparing today.'],
  ['kara', 'Lo sé, maestra. Llamato no me va a esperar. Enséñame.', 'I know, master. Llamato won\'t wait for me. Teach me.'],
  ['kat', 'Tu sparring será el propio Llamato. Practica con él lo básico y yo te iré explicando cada paso desde aquí.', 'Your sparring partner will be Llamato himself. Practice the basics with him and I\'ll explain every step from here.'],
  ['kara', 'Estoy listo.', 'I\'m ready.'],
];
function rivalLines(a, b) { return RIVAL_TALK[a + '|' + b] || RIVAL_TALK[b + '|' + a] || null; }
function talkStart() {
  if (!FT || FT.net || FT.replay || (['training', 'tutorial', 'fiesta'].includes(G.mode) && !G.storyTut)) return;
  const s = FT.sim, L = G.storyTut ? PRO_INTRO : rivalLines(s.p1.id, s.p2.id); if (!L) return;
  FT.talk = { L, i: 0, t: -6, n: 0, hold: 0, shown: -1 };
  let el = $('#talk'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'talk';
  const inStory = G.mode === 'story' || G.storyTut;
  const sp2 = G.storyTut ? { id: 'kat', ch: CHARS.kat } : s.p2;   // en el prólogo habla Minty, no el sparring
  const port = (f, face) => {
    const ch = f.ch; let src = SRCX(ch.big), bf = ch.bigFace || 1, kara = false;
    if (inStory && f.id === 'kara') { kara = true; src = KARA_TALK.url || 'assets/k_big_story.webp'; bf = KARA_TALK.url ? 1 : -1; }   // arte nuevo de Karameru al hablar
    if (G.storyTut && f.id === 'kat') { src = 'assets/t_big_sel2.webp'; bf = -1; }   // PRÓLOGO: Minty narra con su SKIN CLÁSICA; a los 6 meses (capítulo 1) usa la skin por defecto
    const flip = bf !== face; return `<div class="tp ${face === 1 ? 'l' : 'r'}" data-id="${f.id}" style="--c:${ch.col || '#ff3fc0'}"><img ${kara ? 'data-kara="1" ' : ''}src="${src}" style="${flip ? 'transform:scaleX(-1)' : ''}" alt=""></div>`;
  };
  el.innerHTML = port(s.p1, 1) + port(sp2, -1) + '<div class="box"><b class="nm"></b><p></p></div><div class="skip">' + (LANG === 'es' ? 'ENTER: SIGUIENTE · START / ESC: SALTAR' : 'ENTER: NEXT · START / ESC: SKIP') + '</div>';
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (FT && FT.talk) FT.talk.click = true; });
  $('#fight').appendChild(el);
}
function talkEnd() {
  const el = $('#talk'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 350); }
  if (FT) FT.talk = null; lockT = Math.max(lockT, 8);
}
function talkStep() {
  const T = FT.talk, el = $('#talk'); if (!el) { FT.talk = null; return; }
  if (++T.t < 0) return;                       // todavía dura el zoom del VS
  if (T.t === 1) el.classList.add('on');
  const I = menuInput(-1);
  if (I.start || I.back) { SFX.back(); return talkEnd(); }
  const [who, es, en] = T.L[T.i], txt = LANG === 'es' ? es : en;
  if (T.shown !== T.i) {                       // nueva línea: quién habla se ilumina, el otro se apaga
    T.shown = T.i; T.n = 0; T.hold = 0;
    const f = FT.sim.p1.id === who ? FT.sim.p1 : (G.storyTut ? { id: who, ch: CHARS[who] } : FT.sim.p2), left = FT.sim.p1.id === who;
    el.querySelectorAll('.tp').forEach(p => p.classList.toggle('on', p.classList.contains(left ? 'l' : 'r')));
    const nm = el.querySelector('.nm'); nm.textContent = tr(f.ch.name); nm.style.background = f.ch.col || '#ff3fc0';
    el.querySelector('.box').classList.toggle('r', !left);
  }
  const full = T.n >= txt.length;
  if (!full) T.n = Math.min(txt.length, T.n + 1.1);   // el texto se escribe en silencio
  el.querySelector('p').textContent = txt.slice(0, T.n | 0);
  const adv = I.ok || T.click || kjust.Enter; T.click = false;
  if (adv && !full) T.n = txt.length;
  else if ((adv && full) || (full && ++T.hold > 170)) { T.i++; if (T.i >= T.L.length) talkEnd(); }
}

/* ---------- SALIR DE LA SELECCIÓN MANTENIENDO ATRÁS (evita salir por un toque sin querer) ---------- */
let BACK_HOLD = 0, BACK_MOUSE = false;
const BACK_FRAMES = 42;   // ~0,7 s
function selAtStart() { return !S.stagePick && !S.p1.done && !S.p1.step && (soloPick() || (!S.p2.done && !S.p2.step)); }
function backHoldStep() {
  const b = $('#selBack'), dev = LAST_DEV === 'kb' ? 'kb' : LAST_DEV === 'ps' ? 'ps' : 'xbox';
  if (b && b._d !== dev) { b._d = dev; b.className = dev; }
  const held = keys.Escape || keys.Backspace || BACK_MOUSE || [SET.keys.p1, SET.keys.p2].some(s => (s.MK || []).some(k => keys[k])) || [0, 1].some(i => pads[i] && pads[i].back);
  const at = selAtStart();
  if (at && !BACK_HOLD && held && (kjust.Escape || kjust.Backspace || [0, 1].some(i => pads[i] && padDown(i, 'back')) || [SET.keys.p1, SET.keys.p2].some(s => (s.MK || []).some(k => kjust[k])))) BACK_HOLD = 1;
  else if (BACK_HOLD && held && at) BACK_HOLD++;
  else BACK_HOLD = 0;
  const c = b && b.querySelector(b.classList.contains('kb') ? '.ringk rect' : '.ring circle'); if (c) c.style.strokeDashoffset = 132 * (1 - Math.min(1, BACK_HOLD / BACK_FRAMES));
  if (BACK_HOLD >= BACK_FRAMES) { BACK_HOLD = 0; if (c) c.style.strokeDashoffset = 132; SFX.back(); backFromSelect(); return true; }
  return BACK_HOLD > 0;
}

/* MENÚ PRINCIPAL · HISTORIA: al aceptar cae un rayo (destello + trueno) y luego entra al modo historia */
let BOLT_T = 0;
function storyBolt(next) {
  const b = $('#homeBolt'), f = $('#homeFlash'); if (!b || !f) return next();
  lockT = 70; BOLT_T = 1; try { SFX.laugh(); } catch (e) {} b.classList.add('on'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  try { noise(.12, .55, 6000, 0, 'highpass'); thump(70, 30, .9, .9, .02); noise(1.6, .45, 700, .05); noise(1.2, .25, 260, .25); } catch (e) {}
  setTimeout(() => { next(); BOLT_T = 0; }, 1000);   // el rayo se queda de fondo mientras estemos en los submenús de HISTORIA
}

/* ---------- MODO HISTORIA: pantalla negra «Una producción de Kombora Studios» + tarjeta del capítulo según el nivel, y su combate ---------- */
const STORY_INTRO = [   // reseña que se lee al empezar la HISTORIA (provisional: el lore definitivo vendrá después)
  ['Karameru despierta tras una semana en cama.', 'Karameru wakes up after a week in bed.'],
  ['Su maestra Minty lo obliga a volver a entrenar: el camino será largo.', 'His master Minty makes him train again: the road will be long.'],
  ['Y en cada paso lo espera Llamato, el hijo del Gran Maestro: su rival.', 'And at every step Llamato awaits, the Grand Master\'s son: his rival.'],
];
const STORY = [   // provisional: el rival, el escenario y la dificultad suben con cada capítulo
  { pro: true, foe: 'llama', stage: 'training', cpu: 1, es: 'APRENDE LO BÁSICO', en: 'LEARN THE BASICS' },   // PRÓLOGO: Minty, la maestra, enseña lo básico (tutorial)
  { foe: 'kat', stage: 'carnival', cpu: 2, es: 'KARAMERU CONTRA SU MAESTRA', en: 'KARAMERU VS HIS MASTER' },   // capítulo 1: seis meses después, el combate contra Minty
  { foe: 'llama', stage: 'llamadojo', cpu: 3, es: 'LLAMATO, EL HIJO DEL GRAN MAESTRO', en: "LLAMATO, THE GRAND MASTER'S SON" },   // capítulo 2: su rival durante todo el viaje
  { foe: 'pig', stage: 'hall', cpu: 4, es: 'KARAMERU CONTRA JABARU', en: 'KARAMERU VS JABARU' },
  { foe: 'gator', stage: 'factory', cpu: 5, es: 'LA FÁBRICA DE DULCES', en: 'THE CANDY FACTORY' },
];
/* MODO DE PRUEBA de la HISTORIA: CPU contra CPU y Karameru nunca pierde (sus K.O. se anulan). Para volver a jugarla normal: STORY_TEST = false */
const STORY_TEST = true;
function storyLevel() { const n = parseInt(localStorage.getItem('pb_story_lvl') || '1', 10); return Math.max(1, Math.min(STORY.length, n || 1)); }
function storySave(n) { try { localStorage.setItem('pb_story_lvl', String(Math.max(1, Math.min(STORY.length, n)))); } catch (e) {} }
function storyStart(n) {
  n = Math.max(1, Math.min(STORY.length, n)); const ch = STORY[n - 1], es = LANG === 'es';
  let el = $('#kombora'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'kombora'; el.className = 'screen';
  el.innerHTML = '<div class="k1"><small>' + (es ? 'UNA PRODUCCIÓN DE' : 'A PRODUCTION BY') + '</small><b>KOMBORA STUDIOS</b></div>' +
    (n === 1 ? '<div class="k0">' + STORY_INTRO.map(l => '<p>' + (es ? l[0] : l[1]) + '</p>').join('') + '</div>' : '') +
    '<div class="k2"><small>' + (ch.pro ? (es ? 'PRÓLOGO' : 'PROLOGUE') : (es ? 'CAPÍTULO ' : 'CHAPTER ') + (n - 1)) + '</small><b>' + (es ? ch.es : ch.en) + '</b></div>';
  $('#root').appendChild(el); show('kombora'); try { curTrack = null; setTrack(ch.music || 'story').catch(() => {}); } catch (e) {}   // la pista de la HISTORIA empieza aquí y sigue sin cortes hasta el final del combate
  let done = false; const go = () => {
    if (done) return; done = true; removeEventListener('keydown', skip, true); el.removeEventListener('pointerdown', skip);
    G.storyLv = n; G.trials = false; DEVMAP = null; G.storyTut = !!ch.pro; karaTalkPrep();
    if (ch.pro) {   // PRÓLOGO: tutorial con Minty de maestra (siempre lo juegas tú)
      G.mode = 'tutorial'; G.p1 = { id: 'kara', ctrl: S.p1.ctrl || 'AUTO', color: 0 }; G.p2 = { id: 'llama', ctrl: 'NORMAL', cpu: true, level: 1, color: 0 };   // el sparring del prólogo es Llamato
      G.stage = 'training'; enterVS(); setTimeout(() => el.remove(), 600); return;
    }
    G.mode = 'story';
    G.p1 = STORY_TEST ? { id: 'kara', ctrl: 'NORMAL', cpu: true, color: 0 } : { id: 'kara', ctrl: S.p1.ctrl || 'AUTO', color: 0 };
    G.p2 = { id: ch.foe, ctrl: 'NORMAL', cpu: true, level: ch.cpu, color: 0, skin: 0 };   // a los 6 meses Minty lleva su skin por defecto
    G.stage = ch.stage; enterVS(); setTimeout(() => el.remove(), 600);
  };
  const skip = e => { if (e.type === 'keydown' && e.repeat) return; e.preventDefault(); go(); };
  const intro = n === 1;   // NUEVA PARTIDA: tras el sello del estudio, una breve reseña de la historia que aparece poco a poco
  setTimeout(() => { if (done) return; el.classList.add('s1'); addEventListener('keydown', skip, true); el.addEventListener('pointerdown', skip); }, 500);
  if (intro) setTimeout(() => { if (!done) el.classList.add('s0'); }, 3600);
  setTimeout(() => { if (!done) { el.classList.remove('s0'); el.classList.add('s2'); } }, intro ? 16500 : 3600);
  setTimeout(go, intro ? 25000 : 7000);   // el prólogo tarda varios segundos en empezar mientras entra la música
}

/* Paleta (dulce en espiral, como la del emblema PLATINUM) pintada con los dos colores del personaje */
function lollySVG(c1, c2) {
  let d = '';
  for (let k = 0; k <= 90; k++) { const t = k / 90 * Math.PI * 5.2, r = 1.5 + t * 1.12; d += (k ? 'L' : 'M') + (25 + Math.cos(t) * r).toFixed(1) + ' ' + (22 + Math.sin(t) * r).toFixed(1); }
  return '<svg viewBox="0 0 50 66"><rect x="22.5" y="36" width="5" height="28" rx="2.5" fill="#f4eefc" stroke="#1a0630" stroke-width="1.5"/>' +
    '<circle cx="25" cy="22" r="20" fill="' + c1 + '" stroke="#1a0630" stroke-width="3"/>' +
    '<path d="' + d + '" fill="none" stroke="' + c2 + '" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55" transform="translate(1.2 -1.2)"/>' +
    '<ellipse cx="17" cy="12" rx="6" ry="3.5" fill="#fff" opacity=".45" transform="rotate(-30 17 12)"/></svg>';
}

let CLAW_N = 0;
function clawX(x, y, dir, sc = 1, big = false) {   // zarpazos rojos de Minty (solo dibujo): casi siempre 3 garras sueltas en una dirección; a veces una X grande
  const v = big || (CLAW_N++ % 3 === 2 && Math.random() < .7) ? 'x' : '1';
  FX.push({ k: 'clawx', v, flip: v === '1' && Math.random() < .45, x: x + (Math.random() - .5) * 30, y: y - 10 + (Math.random() - .5) * 30, dir, sc: v === 'x' ? sc * 1.15 : sc * (.85 + Math.random() * .3), rot: (Math.random() - .5) * (v === 'x' ? .3 : .6), age: 0, life: 30, max: 30 });
}
