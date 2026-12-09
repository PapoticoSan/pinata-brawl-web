'use strict';
/* =====================================================================
   PIÑATA BRAWL · ranked.js
   Rangos, tarjeta de jugador (abajo a la derecha) y ventana RANKED del
   menú (START / OPTIONS / ENTER): personaje y repeticiones de EJEMPLO.
   ===================================================================== */
const RANKS = ['SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];   // MASTER (amatista) se reemplazó por EMERALD; emblemas en assets/rank_emblem_*.png
/* Letreros de rango (assets/rank_names.webp): [x, y, ancho, alto] */
const RANK_WORD = { ROOKIE: [200, 60, 370, 120], IRON: [670, 60, 280, 120], BRONZE: [1030, 60, 380, 120], SILVER: [1505, 60, 335, 120], GOLD: [255, 212, 320, 136], PLATINUM: [690, 212, 505, 136], DIAMOND: [1298, 212, 494, 136], EMERALD: [0, 0, 433, 150],'GRAND MASTER': [640, 385, 665, 167], LEGEND: [1355, 378, 500, 192] };
const rankWord = (name, h = 24) => { const [x, y, w, a] = RANK_WORD[name], k = h / a; if (name === 'EMERALD') return `<span class="rkword txt" aria-label="EMERALD" style="font-size:${h * .96}px;height:${h}px;line-height:${h}px">EMERALD</span>`;   // letrero en texto (sin arte propio todavía)
  return `<img class="rkword" alt="${name}" src="assets/rank_word_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.png" style="width:${w * k}px;height:${h}px">`; };   // PNG recortado a resolución original (antes: recorte de la hoja)
const rankIcon = name => `<img class="rkico" alt="${name}" src="assets/rank_emblem_${name.toLowerCase()}.png">`;
const RANK = { open: false, cur: 0, tab: 0 };   // tab: 0 = elegir piñata · 1 = ver repeticiones (van por separado)
const rankChars = () => GRID.filter(Boolean);
const rankMine = () => rankChars().includes(SET.rankChar) ? SET.rankChar : 'kara';
const rankFace = id => `<img src="${IMG[CHARS[id].icon].src}" alt="">`;
/* Repeticiones inventadas para mostrar cómo se verá: no se pueden reproducir */
const RANK_DEMO = [{ me: 'kara', win: true, score: '2 - 1', when: 'HOY' }, { me: 'llama', win: false, score: '0 - 2', when: 'AYER' }, { me: 'kara', win: true, score: '2 - 0', when: 'AYER' }];   // cada una con SU piñata: no cambia al elegir otra

/* Tarjeta: el mismo retrato de la barra de vida (misma cabeza y mismo octágono), sin marco */
function rankSync() {
  const box = $('#rankCard .me'), id = rankMine(), ch = CHARS[id]; if (!box || box.dataset.id === id) return;
  const img = IMG[ch.big]; if (!img || !img.width) return;   // aún cargando: se reintenta
  const cv = document.createElement('canvas'), r = 100; cv.width = cv.height = 2 * r;
  const c = cv.getContext('2d'), k = r * .42;
  c.beginPath(); [[k, 0], [2 * r - k, 0], [2 * r, k], [2 * r, 2 * r - k], [2 * r - k, 2 * r], [k, 2 * r], [0, 2 * r - k], [0, k]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.clip();
  const [fx, fy, fw] = PORT_FOCUS[id] || [.5, .38, .62], z = 2 * r / (img.width * fw);
  c.drawImage(img, r - fx * img.width * z, r - fy * img.height * z, img.width * z, img.height * z);
  box.replaceChildren(cv); box.dataset.id = id;
}
function rankRender() {
  const list = rankChars(), id = list[RANK.cur];
  const sel = () => `<div class="sec"><h3><span>PIÑATA RANKED</span><span>${CHARS[id].name}</span></h3>
    <div class="chars">${list.map((c, i) => `<div class="ch${i === RANK.cur ? ' on' : ''}" data-i="${i}">${rankFace(c)}</div>`).join('')}</div></div>`;
  const replays = () => `<div class="sec"><h4>REPETICIONES DE EJEMPLO</h4>${RANK_DEMO.map(r => `<div class="rp">
      <span class="res ${r.win ? 'w' : 'l'}">${r.win ? 'VICTORIA' : 'DERROTA'}</span>
      <span class="who">${rankIcon('PLATINUM')}<span><b>PuelloSan修</b>${rankWord('PLATINUM')}</span>${rankFace(r.me)}</span>
      <span class="score">${r.score}</span>
      <span class="who foe">${rankFace('skull')}<span><b>Kinkon28</b>${rankWord('PLATINUM')}</span>${rankIcon('PLATINUM')}</span>
      <span class="when">${r.when}</span></div>`).join('')}</div>`;
  $('#rankOv .box').innerHTML = `<div class="tabs">${['SELECCIONAR PIÑATA', 'VER REPETICIONES'].map((t, i) => `<div class="tab${i === RANK.tab ? ' on' : ''}" data-t="${i}">${t}</div>`).join('')}</div>` + (RANK.tab ? replays() : sel());
  const on = (q, fn) => $$(q).forEach(el => el.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); ac(); fn(el); }));
  on('#rankOv .ch', el => { RANK.cur = +el.dataset.i; rankPick(); });
  on('#rankOv .tab', el => rankTab(+el.dataset.t));
}
function rankTab(t) { if (t === RANK.tab) return; RANK.tab = t; SFX.move(); rankRender(); }
function rankOpen() { RANK.open = true; RANK.tab = 0; RANK.cur = rankChars().indexOf(rankMine()); rankRender(); $('#rankOv').classList.add('on'); SFX.confirm(); }
function rankClose() { RANK.open = false; const o = $('#rankOv'); if (o) o.classList.remove('on'); }
function rankPick() { SET.rankChar = rankChars()[RANK.cur]; saveSettings(); SFX.confirm(); rankSync(); rankClose(); }
const rankStart = () => !!(kjust.Enter || kjust.NumpadEnter || TOUCH.startJust || padDown(0, 'start') || padDown(1, 'start'));
/* devuelve true si se quedó con la entrada de este paso */
function rankStep() {
  if (!$('#panel').classList.contains('home')) return false;
  rankSync();
  if (!RANK.open) { if (!lockT && rankStart()) { rankOpen(); return true; } return false; }
  const I = menuInput(-1), n = rankChars().length;
  if (I.up || I.down || I.tabL || I.tabR) rankTab(1 - RANK.tab);
  else if (RANK.tab === 0 && (I.left || I.right)) { RANK.cur = (RANK.cur + (I.right ? 1 : n - 1)) % n; SFX.move(); rankRender(); }
  else if (I.ok) { if (RANK.tab) soonMsg(); else rankPick(); }
  else if (I.back || padDown(0, 'start') || padDown(1, 'start')) { SFX.back(); rankClose(); }
  return true;
}
{
  $('#panel').insertAdjacentHTML('beforeend', `<div id="rankCard"><div class="art"></div><div class="plat"></div><div class="platW">${rankWord('PLATINUM', 26)}</div><div class="me"></div></div>
    <div id="rankBtn" aria-label="Ranked">
      <svg class="k-kb" viewBox="0 0 48 44"><path d="M5 3 H43 Q45 3 45 5 V39 Q45 41 43 41 H19 Q17 41 17 39 V23 H5 Q3 23 3 21 V5 Q3 3 5 3 Z"/><path d="M36 10 V24 H25 M30 19 L25 24 L30 29"/></svg>
      <svg class="k-ps" viewBox="0 0 48 44"><rect x="14" y="3" width="20" height="38" rx="10"/><path d="M19 15 H29 M19 22 H29 M19 29 H29"/></svg>
      <svg class="k-xbox" viewBox="0 0 48 44"><circle cx="24" cy="22" r="19"/><path d="M15 15 H33 M15 22 H33 M15 29 H33"/></svg></div><div id="rankOv"><div class="box"></div></div>`);
  $('#rankBtn').addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); ac(); rankOpen(); });
  $('#rankOv').addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target.id === 'rankOv' && !e.button) { SFX.back(); rankClose(); } });
}
