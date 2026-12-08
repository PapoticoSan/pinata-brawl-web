'use strict';
/* =====================================================================
   PIÑATA BRAWL · icons.js — Comandos con iconos (palanca + botones),
   como en las guías de Street Fighter. Se asume que miras a la derecha.
   Fichas: '1'..'9' direcciones (numpad), 'qcf' ↓↘→, 'qcb' ↓↙←, 'dp' →↓↘,
   'LP','MP','HP','LK','MK','HK', 'P' (cualquier puño), 'K' (cualquier patada),
   'SP','SU' (ayudas AUTO), '+', '>' (luego), texto libre entre comillas.
   ===================================================================== */
const ICON_STR = { L: ['#2f9be0', 'L'], M: ['#f0b400', 'M'], H: ['#e8203a', 'H'] };
const DIRV = { 1: [-1, 1], 2: [0, 1], 3: [1, 1], 4: [-1, 0], 5: [0, 0], 6: [1, 0], 7: [-1, -1], 8: [0, -1], 9: [1, -1] };
function dirSVG(d) {   // dirección: bola roja con flecha negra hacia donde apunta; 5 = neutral (N)
  if (+d === 5) return `<svg class="ci" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="16" fill="#fff" stroke="#111" stroke-width="2.8"/><text x="20" y="27" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="19" fill="#111">N</text></svg>`;
  const [dx, dy] = DIRV[d] || [0, 0], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, px = -uy, py = ux;
  const cx = 20 - ux * 4, cy = 20 - uy * 4, tx = 20 + ux * 18.5, ty = 20 + uy * 18.5, bx = 20 + ux * 9, by = 20 + uy * 9;
  return `<svg class="ci" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><circle cx="${cx}" cy="${cy}" r="12.5" fill="#d8191c" stroke="#111" stroke-width="2.6"/>` +
    `<path d="M${cx} ${cy}L${bx} ${by}" stroke="#fff" stroke-width="8.5" stroke-linecap="round"/><polygon points="${tx},${ty} ${bx + px * 8},${by + py * 8} ${bx - px * 8},${by - py * 8}" fill="#fff" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M${cx} ${cy}L${bx} ${by}" stroke="#111" stroke-width="5" stroke-linecap="round"/>` +
    `<polygon points="${tx},${ty} ${bx + px * 8},${by + py * 8} ${bx - px * 8},${by - py * 8}" fill="#111" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
function iconStick(d) { return dirSVG(d); }
function iconMotion(kind) {   // bola roja con flecha curva negra (↓↘→, ↓↙←, →↓↘)
  const ball = `<circle cx="17" cy="16" r="12" fill="#d8191c" stroke="#111" stroke-width="2.4"/>`;
  let arrow = '';
  if (kind === 'qcf' || kind === 'qcb') arrow = `<path d="M17 21V31Q17 35 21 35H28" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/><polygon points="38,35 28,29 28,41" fill="#111"/>`;
  if (kind === 'dp') arrow = `<path d="M27 5H35L25 22L31 28" fill="none" stroke="#111" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/><polygon points="37.5,34 27,31.5 33.5,24" fill="#111"/>`;
  const halo = arrow.replace(/stroke="#111" stroke-width="([\d.]+)"/g, (m, w) => `stroke="#fff" stroke-width="${+w + 3.5}"`).replace(/<polygon([^>]*)fill="#111"/g, '<polygon$1fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"');
  return `<svg class="ci${kind === 'qcb' ? ' flip' : ''}" viewBox="0 0 40 42">${ball}${halo}${arrow}</svg>`;
}
function iconButton(t) {   // puño / patada en neón: débil azul, medio amarillo, fuerte rosa
  return `<img class="ci" src="assets/ic_${t}.png" alt="${t}">`;
}
function iconAssist(t) {
  const col = t === 'SP' ? '#ff3fc0' : '#ffd21a';
  return `<svg class="ci" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="${col}" stroke="#111" stroke-width="2.6"/><text x="18" y="22.5" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="12" fill="#111">${t}</text></svg>`;
}
function cmdHTML(tokens) {
  return '<span class="cmd">' + tokens.map(t => {
    if (/^[1-9]$/.test(t)) return iconStick(t);
    if (t === 'qcf' || t === 'qcb' || t === 'dp') return iconMotion(t);
    if (/^(LP|MP|HP|LK|MK|HK|P|K)$/.test(t)) return iconButton(t);
    if (t === 'SP' || t === 'SU') return iconAssist(t);
    if (t === '+') return '<i class="cplus">+</i>';
    if (t === '>') return '<i class="cplus">›</i>';
    if (t === '/') return '<i class="cplus">/</i>';
    return `<i class="ctxt">${t}</i>`;
  }).join('') + '</span>';
}
