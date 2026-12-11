'use strict';
/* =====================================================================
   PIÑATA BRAWL · gallery.js
   GALERÍA del menú principal: personajes, retratos, escenarios, rangos
   online y HUD. Visor de una foto a la vez: ← → para pasar, atrás cierra.
   ===================================================================== */
const GAL_ORDER = ['kara', 'kat', 'llama', 'pig', 'yogetta', 'gator', 'skull'];
const GAL_SEL = { kara: 'k_big_sel.webp', kat: 't_big_sel.webp', llama: 'l_big_sel.webp', pig: 'p_jabaru.webp', yogetta: 'y_big_sel.jpg', gator: 'g_big_sel2.webp', skull: 's_big_sel.webp' };   // arte de la selección de personaje
const galChar = id => CHARS[id] || { name: id.toUpperCase() };
const galSrc = key => (SRC[key] || ('assets/' + key));   // clave de IMG → archivo
const GAL_CATS = {
  chars: { title: 'PERSONAJES', items: () => GAL_ORDER.map(id => { const c = galChar(id); return { src: 'assets/' + GAL_SEL[id], name: c.name, desc: [c.arche, c.intro].filter(Boolean).join(' · ') }; }) },
  portraits: { title: 'RETRATOS', items: () => [
    ...GAL_ORDER.map(id => { const c = galChar(id); return { src: galSrc(c.big), name: c.name, desc: 'Retrato de la barra de vida.' }; }),
    { src: 'assets/t_big_sel2.webp', name: 'MINTY · SKIN 2', desc: 'Retrato de la skin secundaria (COLOR 2).' },
    ...GAL_ORDER.map(id => { const c = galChar(id); return { src: galSrc(c.cut), name: c.name, desc: 'Retrato del súper (corte en pantalla).', wide: true }; }),
  ] },
  stages: { title: 'ESCENARIOS', items: () => [
    ...STAGES.filter(s => s.id !== 'factory').map(s => ({ src: { carnival: 'assets/st_carnival.jpg', training: 'assets/st_training.jpg', llamadojo: 'assets/st_llamadojo.webp', hall: 'assets/st_hall.jpg' }[s.id], name: s.name, desc: s.desc, wide: true })),
    { src: 'assets/st_canyon.jpg', name: 'CANDY CANYON', desc: 'El cañón de caramelo, el primer escenario del juego.', wide: true },
  ] },
  ranks: { title: 'RANGOS ONLINE', items: () => [
    { src: 'assets/ranks.webp', name: 'RANGOS', desc: 'Los cinco rangos del modo online, de menor a mayor.', wide: true },
    ...RANKS.map((r, i) => ({ src: 'assets/rank_emblem_' + r.toLowerCase() + '.png', word: r, name: r, desc: 'Rango ' + (i + 1) + ' de ' + RANKS.length + '.' })),
    { src: 'assets/rank_card.webp', name: 'TARJETA DE JUGADOR', desc: 'Tarjeta del rango DIAMOND.', wide: true },
    { src: 'assets/rank_card2.webp', name: 'TARJETA DE JUGADOR', desc: 'Otra versión de la tarjeta.', wide: true },
    { src: 'assets/rank_card3.webp', name: 'TARJETA DE JUGADOR', desc: 'Otra versión de la tarjeta.', wide: true },
  ] },
  hud: { title: 'HUD', items: () => [
    ['hud_barra.webp', 'BARRA DE VIDA', 'Barra de vida con retrato, nombre y rondas ganadas.'],
    ['hud_barra2.webp', 'BARRA DE VIDA', 'Segunda versión de la barra de vida.'],
    ['hud_barra3.webp', 'BARRA DE VIDA', 'Tercera versión de la barra de vida.'],
    ['hud_super_hoja.webp', 'BARRA DE SÚPER', 'La barra de caramelo para los súpers.'],
    ['hud_super_elec.webp', 'BARRA DE SÚPER', 'Barra de súper cargada.'],
    ['hud_round1.webp', 'ROUND 1', 'Letrero del inicio de la primera ronda.'],
    ['hud_round2.webp', 'ROUND 2', 'Letrero de la segunda ronda.'],
    ['hud_final_round.webp', 'FINAL ROUND', 'Letrero de la ronda final.'],
    ['hud_brawl2.webp', 'BRAWL', 'Letrero al empezar la pelea.'],
    ['hud_dale.webp', 'DALE DALE DALE', 'El rival queda aturdido: hora del FIESTALITY.'],
    ['hud_fiesta.webp', 'FIESTALITY', 'Letrero del remate.'],
    ['hud_ko.webp', 'K.O.', 'Letrero de fin de ronda.'],
    ['hud_k.webp', 'K', 'Letra del K.O.'],
    ['hud_wins.webp', 'WINS', 'Letrero de victoria.'],
    ['hud_nums.webp', 'NÚMEROS', 'Números del reloj y los combos.'],
  ].map(([f, name, desc]) => ({ src: 'assets/' + f, name, desc, wide: true })) },
};
const GAL = { open: false, cat: null, list: [], i: 0 };

function galleryMenu(idx = 0) {
  menuMusic();
  const cat = (k, desc) => ({ label: GAL_CATS[k].title, desc, act: () => galOpen(k) });
  openPanel('GALERÍA', [
    cat('chars', 'Las piñatas de Piñata Brawl, como aparecen en la selección de personaje.'),
    cat('portraits', 'Retratos de la barra de vida y de los súpers de cada piñata.'),
    cat('stages', 'Los escenarios donde se pelea.'),
    cat('ranks', 'Emblemas, nombres y tarjetas de los rangos del modo online.'),
    cat('hud', 'Barras de vida, barras de súper y letreros de la pelea.'),
    { label: 'VOLVER', act: () => mainMenu(4) },
  ], () => mainMenu(4), { logo: true, sub: 4 });
  PANEL.idx = idx; listRender(PANEL);
}

function galOpen(k) {
  GAL.open = true; GAL.cat = k; GAL.list = GAL_CATS[k].items(); GAL.i = 0;
  $('#galOv').classList.add('on'); galRender(true);
}
function galClose() { if (!GAL.open) return; GAL.open = false; const o = $('#galOv'); if (o) o.classList.remove('on'); }
function galGo(d) { const n = GAL.list.length; GAL.i = (GAL.i + d + n) % n; SFX.move(); galRender(); }
function galRender(full) {
  const o = $('#galOv'), it = GAL.list[GAL.i];
  if (full) {
    o.querySelector('h2').textContent = GAL_CATS[GAL.cat].title;
    o.querySelector('.thumbs').innerHTML = GAL.list.map((t, i) => `<div class="th" data-i="${i}"><img src="${t.src}" alt="" loading="lazy"></div>`).join('');
  }
  const pic = o.querySelector('.pic');
  pic.className = 'pic' + (it.wide ? ' wide' : '');
  pic.innerHTML = `<img src="${it.src}" alt="${it.name}">` + (it.word && typeof rankWord === 'function' ? `<div class="word">${rankWord(it.word, 54)}</div>` : '');
  o.querySelector('.name').textContent = it.name;
  o.querySelector('.txt').textContent = it.desc || '';
  o.querySelector('.cnt').textContent = (GAL.i + 1) + ' / ' + GAL.list.length;
  o.querySelectorAll('.th').forEach((t, i) => t.classList.toggle('on', i === GAL.i));
  const cur = o.querySelector('.th.on'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
}
/* devuelve true si se quedó con la entrada de este paso */
function galStep() {
  if (!GAL.open) return false;
  if (scene !== 'panel') { galClose(); return false; }
  if (lockT) return true;
  const I = menuInput(-1);
  if (I.left || I.up || I.tabL) galGo(-1);
  else if (I.right || I.down || I.tabR || I.ok) galGo(1);
  else if (I.back || I.start) { SFX.back(); galClose(); }
  return true;
}
{
  $('#panel').insertAdjacentHTML('beforeend', `<div id="galOv"><h2></h2><div class="cnt"></div>
    <div class="view"><div class="arr l">‹</div><div class="pic"></div><div class="arr r">›</div></div>
    <div class="cap"><div class="name"></div><div class="txt"></div></div><div class="thumbs"></div>
    <div class="help">← → PASAR · ATRÁS PARA SALIR</div></div>`);
  const o = $('#galOv');
  o.addEventListener('pointerdown', e => {
    e.stopPropagation(); if (e.button > 0) { if (e.button === 2) { SFX.back(); galClose(); } return; } ac();
    const th = e.target.closest('.th'), ar = e.target.closest('.arr');
    if (th) { GAL.i = +th.dataset.i; SFX.move(); galRender(); }
    else if (ar) galGo(ar.classList.contains('l') ? -1 : 1);
    else if (e.target === o) { SFX.back(); galClose(); }
  });
  o.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
  o.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); galGo(e.deltaY > 0 ? 1 : -1); }, { passive: false });
}
