/* =====================================================================
   AJUSTES / RANKED (START, P o Tab en el menú principal) — estilo "Battle Settings":
   pestañas arriba (L1/R1), filas ◀ valor ▶ a la izquierda, retrato difuminado de TU piñata de ranked,
   a la derecha ajustes de personaje y escenario, y abajo a la derecha tu rango.
   Usa OV / ovShow / ovClose / ovOpenPad de padview.js y SET.rankChar de ranked.js.
   ===================================================================== */
const SETTAB = ['PERSONAJE', 'CONTROL', 'ESCENARIO', 'JUEGO', 'SONIDO'];
const CTRL_NAME = { NORMAL: 'CLÁSICO', AUTO: 'AUTO' };
const setStageId = () => (G.stage === 'random' || STAGES.some(s => s.id === G.stage)) ? G.stage : (SET.stage && (SET.stage === 'random' || STAGES.some(s => s.id === SET.stage)) ? SET.stage : STAGES[0].id);
function setStage(id) { G.stage = SET.stage = id; saveSettings(); }
function setRankChar(d) { const l = rankChars(), i = l.indexOf(rankMine()); SET.rankChar = l[(i + d + l.length) % l.length]; saveSettings(); rankSync(); }
const setThumbs = {};
function setThumb(id) {   // miniatura del escenario (se dibuja una vez)
  if (id === 'random') return '';
  if (!setThumbs[id]) { try { setThumbs[id] = stageThumb(id, 320, 180).toDataURL('image/jpeg', .72); } catch (e) { setThumbs[id] = ''; } }
  return setThumbs[id];
}

function setItems(t) {
  const back = () => mainMenu(5), ST = [...STAGES, { id: 'random', name: 'ALEATORIO', desc: 'Un escenario distinto al azar en cada combate.' }];
  if (t === 0) return [
    { label: 'PIÑATA RANKED', value: () => CHARS[rankMine()].name, adj: d => setRankChar(d), act: () => setRankChar(1), desc: 'La piñata con la que juegas en ranked. También puedes elegirla abajo con el ratón.' },
    { label: 'ARQUETIPO', value: () => (CHARS[rankMine()].arche || '').toUpperCase(), desc: 'Estilo de juego de esta piñata.' },
  ];
  if (t === 1) return [
    { label: 'TIPO DE CONTROL', value: () => CTRL_NAME[SET.ctrl.p1] || SET.ctrl.p1, adj: () => { SET.ctrl.p1 = SET.ctrl.p1 === 'AUTO' ? 'NORMAL' : 'AUTO'; }, desc: 'CLÁSICO: comandos de siempre. AUTO: botones de ayuda para especial y súper (hace menos daño).' },
    { label: 'BOTONES DEL MANDO', value: () => '', desc: 'Mira qué mando detecta el juego y qué hace cada botón.', act: () => ovOpenPad(() => openSettings(1, true)) },
    { label: 'TECLAS J1', value: () => '', desc: 'Reasignar las teclas del jugador 1.', act: () => { ovClose(); remapMenu('p1', 0, back); } },
    { label: 'TECLAS J2', value: () => '', desc: 'Reasignar las teclas del jugador 2.', act: () => { ovClose(); remapMenu('p2', 0, back); } },
    { label: 'VIBRACIÓN', value: () => onoff(SET.vibration), adj: () => { SET.vibration = !SET.vibration; rumble(0, .8, .8, 200); }, desc: 'Vibración del mando.' },
    { label: 'RESTABLECER', desc: 'Vuelve a los valores de fábrica.', act: () => { SET = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)); saveSettings(); setMusicVol(SET.musicVol); setSfxVol(SET.sfxVol); openSettings(1, true); } },
  ];
  if (t === 2) return ST.map(s => ({ label: s.name, value: () => setStageId() === s.id ? '✔' : '', desc: s.desc, act: () => setStage(s.id), adj: null }));
  if (t === 3) return [
    { label: 'DIFICULTAD CPU', value: () => cpuLvName(SET.cpuLevel), adj: d => { SET.cpuLevel = clamp(SET.cpuLevel + d, 1, CPU_MAX); }, desc: 'Nivel de la computadora: 1 (fácil) a 8 (PRO).' },
    { label: 'HISTORIAL DE ENTRADAS', value: () => onoff(SET.showInputs), adj: () => { SET.showInputs = !SET.showInputs; }, desc: 'Se muestra en Entrenamiento.' },
    { label: 'IDIOMA / LANGUAGE', value: () => LANGS.find(l => l.id === LANG).name, adj: d => { const i = LANGS.findIndex(l => l.id === LANG); setLang(LANGS[(i + d + LANGS.length) % LANGS.length].id); }, desc: 'Idioma del juego.' },
    { label: 'VIDEO', value: () => '', desc: 'Gráficos, sombras, V-Sync y contador de FPS.', act: () => { ovClose(); videoMenu(0, back); } },
  ];
  return [
    { label: 'MÚSICA', value: () => Math.round(SET.musicVol * 100) + '%', adj: d => setMusicVol(clamp(Math.round((SET.musicVol + d * .1) * 10) / 10, 0, 1)), desc: 'Volumen de la música.' },
    { label: 'EFECTOS', value: () => Math.round(SET.sfxVol * 100) + '%', adj: d => { setSfxVol(clamp(Math.round((SET.sfxVol + d * .1) * 10) / 10, 0, 1)); SFX.hitM(); }, desc: 'Volumen de golpes y efectos.' },
    { label: 'ANUNCIADOR', value: () => onoff(SET.announcer), adj: () => { SET.announcer = !SET.announcer; announce('Piñata Brawl!'); }, desc: 'La voz que anuncia las rondas.' },
  ];
}

/* panel derecho: ajustes de personaje y de juego (con el escenario), y abajo el rango */
function setSide() {
  const pi = padActiveIdx(), kind = pi >= 0 ? padKindOf(PADINFO[pi].id) : 'none', id = setStageId();
  const sg = id === 'random' ? { name: 'ALEATORIO' } : STAGES.find(s => s.id === id), th = setThumb(id);
  const row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
  return `<h4>AJUSTES DE PERSONAJE</h4>${row('Tipo de control', CTRL_NAME[SET.ctrl.p1] || SET.ctrl.p1)}${row('Mando', PAD_THEME[kind].name)}
    <h4>AJUSTES DE JUEGO</h4>${row('Escenario', sg.name)}<div class="thumb" data-d="1">${th ? `<img src="${th}" alt="">` : '<em>?</em>'}</div>
    ${row('Música', Math.round(SET.musicVol * 100) + '%')}${row('Dificultad CPU', cpuLvName(SET.cpuLevel))}${row('Idioma', LANGS.find(l => l.id === LANG).name)}`;
}
function setRank() {
  return rankBadge(92);
}
/* insignia de rango SIN panel (emblema · línea blanca · nombre · rango), como el ejemplo; s = alto del emblema en px */
function rankBadge(s = 84, rank = 'PLATINUM') {
  return `<div class="rkb" style="--s:${s}px"><img class="em" src="assets/rank_emblem_${rank.toLowerCase()}.png" alt="${rank}"><i class="sl"></i><div class="nm"><b>PuelloSan修</b>${rankWord(rank, Math.round(s * .4))}</div></div>`;
}
{ const rc = $('#rankCard'); if (rc) rc.insertAdjacentHTML('beforeend', rankBadge(100)); }   // menú principal
/* retrato, nombre, fondo de escenario e iconos: se refrescan solos si cambia la piñata o el escenario */
function setRefresh(force) {
  const id = rankMine(), sid = setStageId(), key = id + '|' + sid + '|' + OV.tab;
  if (!force && key === OV.setKey) return; OV.setKey = key; OV.setChar = id;
  frameBig($('#ovSet .pbig img'), id, -1); $('#ovSet .pname').textContent = CHARS[id].name;
  const cv = $('#ovSet .sbg');
  if (cv) { const x = cv.getContext('2d'); x.clearRect(0, 0, 1280, 720); if (sid !== 'random') { try { if (!SEL_BG[sid]) SEL_BG[sid] = stageThumb(sid, 1280, 720); x.drawImage(SEL_BG[sid], 0, 0); } catch (e) {} } }
  const list = rankChars(), strip = $('#ovSet .cstrip');
  strip.style.display = OV.tab === 0 ? '' : 'none';
  strip.innerHTML = list.map((c, i) => `<div class="ch${c === id ? ' on' : ''}" data-c="${c}">${rankFace(c)}</div>`).join('');
}
function openSettings(tab = 0, keep) {
  OV.view = 'set'; OV.tab = tab; ovShow('ovSet');
  $('#ovSet .stabs').innerHTML = '<i>L1</i>' + SETTAB.map((n, i) => `<span class="${i === tab ? 'on' : ''}" data-t="${i}">${n}</span>`).join('') + '<i>R1</i>';
  $$('#ovSet .stabs span').forEach(s => s.addEventListener('pointerdown', e => { e.preventDefault(); SFX.move(); openSettings(+s.dataset.t, true); }));
  OV.list = mkList($('#ovSet .items'), $('#ovSet .desc'), setItems(tab), () => { saveSettings(); ovClose(); });
  OV.sum = ''; setRefresh(true); ovSetSummary();
}
function ovSetSummary() {
  setRefresh();
  const h = setSide() + '|' + setRank(); if (h === OV.sum) return; OV.sum = h;
  $('#ovSet .sum').innerHTML = setSide(); $('#ovSet .rk').innerHTML = setRank();
}
/* lo llama ovStep() cada paso mientras la ventana está abierta */
function ovSetStep() {
  const I = menuInput(-1);
  if (I.tabL || I.tabR) { SFX.move(); openSettings((OV.tab + (I.tabR ? 1 : SETTAB.length - 1)) % SETTAB.length, true); }
  else listUpdate(OV.list, I);
  if (OV.view === 'set') ovSetSummary();
}
/* clics: iconos de piñata y miniatura del escenario */
document.addEventListener('pointerdown', e => {
  if (OV.view !== 'set' || e.button > 0) return;
  const c = e.target.closest('#ovSet .ch'), t = e.target.closest('#ovSet .thumb');
  if (c) { e.preventDefault(); SET.rankChar = c.dataset.c; saveSettings(); rankSync(); SFX.confirm(); listRender(OV.list); ovSetSummary(); }
  else if (t) { e.preventDefault(); const ids = [...STAGES.map(s => s.id), 'random'], i = ids.indexOf(setStageId()); setStage(ids[(i + 1) % ids.length]); SFX.move(); if (OV.tab === 2) listRender(OV.list); ovSetSummary(); }
});
/* el botón / la tarjeta de ranked del menú abren esta ventana (la de ranked antigua ya no se usa) */
rankOpen = function () { RANK.open = false; openSettings(0); SFX.confirm(); };
