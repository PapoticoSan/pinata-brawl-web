'use strict';
/* =====================================================================
   MINIJUEGO 1 · PIÑATA STREETS — beat 'em up de 8 bits con scroll lateral.
   La Banda Gomita robó el Golden Candy: recorre la Calle Dulce a golpes hasta la plaza
   y vence a DON MAZAPÁN. Independiente del combate (no usa la simulación de peleas):
   lienzo propio de 320×180 escalado ×4 sin suavizado, paleta reducida, fuente de píxeles
   propia y música chiptune sintetizada.
   Los héroes son las piñatas del juego reducidas a 8 bits a partir de su propio sprite.
   ===================================================================== */
const BU_W = 320, BU_H = 180, BU_TOP = 118, BU_BOT = 172, BU_END = 1920;
const BU = { ready: false, mode: 'title', sel: 0, t: 0, heroes: [], spr: {}, cv: null, x: null };
const BU_PAP = ['#f878f8', '#3cbcfc', '#f8b800', '#b8f818', '#fc7460', '#9878f8'];   // colores de papel picado

/* ---------- Textos (la fuente de 8 bits solo tiene letras latinas: japonés usa inglés) ---------- */
const BU_EN = {
  'MINIJUEGO 1': 'MINIGAME 1', 'ELIGE TU LUCHADOR': 'CHOOSE YOUR FIGHTER', '←→ ELEGIR · ACEPTAR · ESC VOLVER': '←→ CHOOSE · ACCEPT · ESC BACK',
  'LA BANDA GOMITA SE ROBÓ EL GOLDEN CANDY.': 'THE GUMMY GANG STOLE THE GOLDEN CANDY.', 'RECORRE LA CALLE DULCE Y RECUPÉRALO.': 'FIGHT DOWN SWEET STREET AND GET IT BACK.',
  'PUÑO': 'PUNCH', 'SALTO': 'JUMP', 'ESPECIAL: PUÑO + SALTO': 'SPECIAL: PUNCH + JUMP', 'AGARRE: CAMINA HACIA EL RIVAL': 'GRAB: WALK INTO AN ENEMY',
  'PULSA ACEPTAR': 'PRESS ACCEPT', '¡ADELANTE!': 'GO GET THEM!', 'PAUSA': 'PAUSE', 'CONTINUAR': 'CONTINUE', 'SALIR': 'QUIT', 'PUNTOS': 'SCORE',
  '¿CONTINUAR?': 'CONTINUE?', 'FIN DEL JUEGO': 'GAME OVER', '¡GOLDEN CANDY RECUPERADO!': 'GOLDEN CANDY RECOVERED!', 'GRACIAS POR JUGAR': 'THANKS FOR PLAYING',
  'CALLE DULCE': 'SWEET STREET', 'PLAZA DEL KIOSCO': 'BANDSTAND PLAZA', '¡VIDA!': 'HEALTH!', 'DULCERÍA': 'CANDY SHOP', 'PANADERÍA': 'BAKERY', 'PIÑATAS': 'PINATAS', 'TACOS': 'TACOS', 'PAPELERÍA': 'PAPER SHOP', 'NIEVES': 'ICE CREAM',
};
const bt = s => LANG === 'es' ? s : (BU_EN[s] || s);

/* ---------- Fuente de píxeles 3×5 ---------- */
const BU_GLYPH = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111',
  V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111',
  7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '!': '010010010000010', '?': '110001010000010', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000',
  "'": '010010000000000', '/': '001001010100100', '+': '000010111010000', '×': '000101010101000', '·': '000000010000000', '→': '010001111001010',
  '←': '010100111100010', '↑': '010111010010010', '↓': '010010010111010', '(': '010100100100010', ')': '010001001001010', '&': '010101010101011',
};
BU_GLYPH['Ñ'] = '111000110101101';
const buNorm = s => String(s).toUpperCase().replace(/[¡¿]/g, '').replace(/✕/g, 'X').replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'Ñ');
const buTextW = (s, sc = 1) => buNorm(s).length * 4 * sc - sc;
function buText(c, s, x, y, col, sc = 1, align, ol = '#000') {
  s = buNorm(s); const w = s.length * 4 * sc - sc;
  x = Math.round(align === 'c' ? x - w / 2 : align === 'r' ? x - w : x); y = Math.round(y);
  const draw = (ox, oy, cl) => {
    c.fillStyle = cl; let cx = x + ox;
    for (const ch of s) { const g = BU_GLYPH[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(cx + (i % 3) * sc, y + oy + ((i / 3) | 0) * sc, sc, sc); cx += 4 * sc; }
  };
  if (ol) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1], [sc > 1 ? 2 : 1, sc > 1 ? 2 : 1]]) draw(ox, oy, ol);
  draw(0, 0, col); return w;
}

/* ---------- Sprites ---------- */
const buCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function buOutline(src) {   // contorno negro de 1 píxel (estilo 8 bits)
  const w = src.width, h = src.height, o = buCv(w + 2, h + 2), x = o.getContext('2d');
  const d = src.getContext('2d').getImageData(0, 0, w, h).data; x.fillStyle = '#000';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 0) x.fillRect(i, j, 3, 3);
  x.drawImage(src, 1, 1); return o;
}
function buFlip(src) { const o = buCv(src.width, src.height), x = o.getContext('2d'); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return o; }
function buWhite(src) { const o = buCv(src.width, src.height), x = o.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); return o; }
function buRot(src, face) {   // tumbado de espaldas: la cabeza queda hacia atrás
  const o = buCv(src.height, src.width), x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(-face * Math.PI / 2); x.drawImage(src, -src.width / 2, -src.height / 2); return o;
}
function buSet(c) { const l = buFlip(c); return { r: c, l, rw: buWhite(c), lw: buWhite(l), dr: buRot(c, 1), dl: buRot(l, -1), w: c.width, h: c.height }; }
function buPix(w, h, fn) { const c = buCv(w, h), x = c.getContext('2d'); fn((a, b, cw, ch, col) => { x.fillStyle = col; x.fillRect(a, b, cw, ch); }); return buOutline(c); }

/* Héroe: el sprite del personaje reducido a ~42 px, con colores en 5 niveles por canal y contorno */
function buHero(id) {
  const ch = CHARS[id], S = SPR[id], SR = SPR[id + '#R'], src = SR ? SR.norm : S ? S.norm : IMG[ch.body]; if (!src || !src.width) return null;   // modelo propio mirando a la derecha si existe
  const H = Math.max(36, Math.min(50, Math.round(42 * (ch.h || 400) / 400))), W = Math.max(1, Math.round(src.width * H / src.height));
  const a = buCv(W, H), x = a.getContext('2d'); x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {}
  if (!SR && (ch.bodyFace || 1) !== 1) { x.translate(W, 0); x.scale(-1, 1); }
  x.drawImage(src, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
  const im = x.getImageData(0, 0, W, H), d = im.data; let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
    d[i + 3] = 255; for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / 64) * 64);
    const p = i / 4, px = p % W, py = (p / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
  }
  if (x1 < 0) return null;
  x.putImageData(im, 0, 0);
  const t = buCv(x1 - x0 + 1, y1 - y0 + 1); t.getContext('2d').drawImage(a, -x0, -y0);
  return buSet(buOutline(t));
}

/* Enemigos (pixel art original, dibujados mirando a la derecha). Poses: i0/i1 caminar, w carga, a ataque, h dolor, s golpe al suelo */
function buGomi(p, pose) {   // osito de goma con paliacate
  return buPix(26, 28, R => {
    const hurt = pose === 'h', atk = pose === 'a', wind = pose === 'w', f1 = pose === 'i1', lean = hurt ? -1 : atk ? 1 : 0;
    R(5, 21, 4, f1 ? 6 : 7, p.d); R(11, 21, 4, f1 ? 7 : 6, p.d);
    R(2 + lean, 12, 2, 6, p.d);
    R(4 + lean, 11, 11, 10, p.m); R(3 + lean, 12, 13, 8, p.m); R(7 + lean, 13, 6, 6, p.l);
    const hx = 3 + lean * 2;
    R(hx + 1, 0, 3, 3, p.d); R(hx + 9, 0, 3, 3, p.d);
    R(hx + 1, 2, 11, 9, p.m); R(hx, 3, 13, 7, p.m);
    R(hx + 8, 6, 5, 4, p.l); R(hx + 11, 6, 2, 1, '#000');
    R(hx, 3, 13, 2, p.b);
    if (hurt) { R(hx + 4, 6, 2, 1, '#000'); R(hx + 8, 6, 2, 1, '#000'); } else { R(hx + 5, 5, 1, 2, '#000'); R(hx + 9, 5, 1, 2, '#000'); }
    R(hx + 9, 9, 3, 1, p.d);
    if (atk) { R(13 + lean, 12, 8, 3, p.m); R(20 + lean, 11, 4, 5, p.d); }
    else if (wind) { R(9, 9, 3, 6, p.m); R(8, 8, 4, 3, p.d); }
    else { R(13 + lean, 12, 3, 6, p.m); R(13 + lean, 17, 3, 2, p.d); }
  });
}
function buChicle(pose) {   // bola de chicle con lentes oscuros: embiste
  const m = '#f878f8', d = '#d800cc', l = '#fcc4fc';
  return buPix(42, 34, R => {
    const atk = pose === 'a', hurt = pose === 'h', f1 = pose === 'i1', wind = pose === 'w', lx = atk ? 3 : hurt ? -2 : 0;
    R(9, 27, 7, f1 ? 6 : 7, d); R(21, 27, 7, f1 ? 7 : 6, d);
    R(1 + lx + 2, 14, 3, 8, d);
    R(4 + lx, 10, 28, 17, m); R(2 + lx, 13, 32, 11, m); R(8 + lx, 13, 16, 9, l); R(10 + lx, 14, 3, 2, '#fff');
    R(12 + lx, 0, 14, 11, m); R(11 + lx, 2, 16, 8, m);
    if (hurt) { R(15 + lx, 5, 3, 1, '#000'); R(22 + lx, 5, 3, 1, '#000'); } else { R(14 + lx, 4, 12, 3, '#000'); R(16 + lx, 4, 2, 1, '#3cbcfc'); R(22 + lx, 4, 2, 1, '#3cbcfc'); }
    R(18 + lx, 8, 6, 1, d);
    if (atk) { R(29 + lx, 11, 6, 7, m); R(34 + lx, 10, 4, 9, d); }
    else if (wind) { R(0, 12, 5, 8, d); }
    else { R(30 + lx, 14, 5, 9, m); R(30 + lx, 22, 5, 3, d); }
  });
}
function buRegaliz(pose) {   // tira de regaliz con látigo
  const k = '#200008', r = '#a80020', r2 = '#e83850';
  return buPix(50, 38, R => {
    const atk = pose === 'a', wind = pose === 'w', hurt = pose === 'h', f1 = pose === 'i1', lx = hurt ? -1 : 0;
    R(6, 28, 3, f1 ? 9 : 10, k); R(12, 28, 3, f1 ? 10 : 9, k);
    for (let j = 0; j < 22; j++) R(5 + lx + ((j >> 1) % 2), 6 + j, 10, 1, (j >> 1) % 2 ? r : k);
    R(4 + lx, 0, 12, 8, r); R(5 + lx, 1, 10, 6, r2); R(4 + lx, 0, 12, 1, k);
    if (hurt) { R(7 + lx, 3, 2, 1, '#000'); R(11 + lx, 3, 2, 1, '#000'); } else { R(7 + lx, 2, 2, 3, '#fff'); R(11 + lx, 2, 2, 3, '#fff'); R(8 + lx, 3, 1, 2, '#000'); R(12 + lx, 3, 1, 2, '#000'); }
    if (atk) { R(15, 11, 6, 2, r); for (let i = 0; i < 27; i++) R(21 + i, 11 + Math.round(Math.sin(i / 3) * 1.5), 1, 2, i % 4 < 2 ? k : r); }
    else if (wind) { R(14, 3, 2, 9, r); R(13, 0, 5, 4, k); }
    else { R(15, 12, 2, 8, r); R(15, 19, 2, 4, k); }
  });
}
function buBoss(pose) {   // DON MAZAPÁN: disco de mazapán con sombrero de copa y bigote
  const m = '#e4a860', d = '#ac7c00', s = '#881400';
  return buPix(62, 58, R => {
    const atk = pose === 'a', wind = pose === 'w', hurt = pose === 'h', f1 = pose === 'i1', slam = pose === 's', lx = hurt ? -2 : atk ? 2 : 0;
    R(12, 44, 10, f1 ? 10 : 11, s); R(28, 44, 10, f1 ? 11 : 10, s); R(10, 54, 13, 3, '#000'); R(27, 54, 13, 3, '#000');
    R(1 + lx, 22, 5, 14, d);
    R(6 + lx, 16, 38, 28, m); R(3 + lx, 20, 44, 20, m); R(9 + lx, 13, 32, 4, m);
    for (const [a, b] of [[10, 22], [20, 34], [34, 24], [15, 37], [38, 35], [27, 41], [8, 31], [41, 28]]) R(a + lx, b, 2, 1, d);
    R(3 + lx, 30, 44, 3, '#d82800'); R(23 + lx, 29, 5, 5, '#f8b800');
    if (hurt) { R(15 + lx, 21, 5, 1, '#000'); R(30 + lx, 21, 5, 1, '#000'); }
    else { R(16 + lx, 20, 4, 3, '#000'); R(30 + lx, 20, 4, 3, '#000'); R(17 + lx, 20, 1, 1, '#fff'); R(31 + lx, 20, 1, 1, '#fff'); }
    R(14 + lx, 25, 22, 3, '#503000'); R(12 + lx, 26, 4, 2, '#503000'); R(34 + lx, 26, 4, 2, '#503000');
    R(13 + lx, 10, 24, 4, '#000'); R(17 + lx, 0, 16, 11, '#000'); R(17 + lx, 7, 16, 2, '#d82800');
    if (atk) { R(44 + lx, 22, 10, 6, m); R(53 + lx, 20, 6, 9, d); }
    else if (slam || wind) { R(42, 4, 6, 18, m); R(41, 0, 8, 6, d); R(2, 4, 6, 18, m); R(1, 0, 8, 6, d); }
    else { R(44 + lx, 22, 6, 14, m); R(44 + lx, 35, 7, 5, d); }
  });
}
const buConcha = () => buPix(12, 8, R => { R(1, 4, 10, 4, '#fce0a8'); R(2, 1, 8, 4, '#f878f8'); R(3, 0, 6, 2, '#f878f8'); R(3, 2, 1, 1, '#fcc4fc'); R(6, 1, 1, 2, '#fcc4fc'); R(8, 2, 1, 1, '#fcc4fc'); R(1, 6, 10, 2, '#ac7c00'); });
const buBag = () => buPix(10, 11, R => { R(2, 3, 6, 8, '#f8b800'); R(1, 5, 8, 6, '#f8b800'); R(3, 1, 4, 3, '#d82800'); R(4, 6, 2, 3, '#d82800'); R(3, 4, 1, 6, '#fce0a8'); });
const buCrate = () => buPix(20, 18, R => { R(0, 0, 20, 18, '#ac7c00'); R(1, 1, 18, 16, '#e4a860'); for (let i = 0; i < 5; i++) R(1 + i * 4, 1, 2, 16, BU_PAP[i]); R(0, 8, 20, 2, '#881400'); R(9, 0, 2, 18, '#881400'); });
const buGolden = () => buPix(26, 12, R => { R(0, 2, 6, 8, '#f8b800'); R(20, 2, 6, 8, '#f8b800'); R(6, 0, 14, 12, '#f8b800'); R(8, 2, 6, 3, '#fce0a8'); R(5, 5, 2, 2, '#ac7c00'); R(19, 5, 2, 2, '#ac7c00'); R(1, 3, 1, 1, '#fce0a8'); });

function buBuildSprites() {
  const pose = (fn) => ({ i0: buSet(fn('i0')), i1: buSet(fn('i1')), w: buSet(fn('w')), a: buSet(fn('a')), h: buSet(fn('h')), s: buSet(fn('s')) });
  BU.spr.gomiR = pose(p => buGomi({ m: '#e83850', d: '#a80020', l: '#fc9cb0', b: '#3cbcfc' }, p));
  BU.spr.gomiG = pose(p => buGomi({ m: '#58d854', d: '#00a800', l: '#b8f8b8', b: '#f8b800' }, p));
  BU.spr.gomiY = pose(p => buGomi({ m: '#f8b800', d: '#ac7c00', l: '#fce0a8', b: '#d82800' }, p));
  BU.spr.chicle = pose(buChicle); BU.spr.regaliz = pose(buRegaliz); BU.spr.boss = pose(buBoss);
  BU.spr.concha = buSet(buConcha()); BU.spr.bolsa = buSet(buBag()); BU.spr.crate = buSet(buCrate()); BU.spr.golden = buSet(buGolden());
}

/* ---------- Escenario: cielo al atardecer, casas de colores con papel picado, banqueta, calle y la plaza del kiosco ---------- */
function buRng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function buBuildStage() {
  const rnd = buRng(7);
  // capa lejana (parallax)
  const far = buCv(1300, 120), f = far.getContext('2d'), R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const bands = [['#2c1060', 0], ['#6844fc', 26], ['#a03cc8', 48], ['#d800cc', 66], ['#fc7460', 84], ['#f8b800', 104]];
  bands.forEach(([col, y], i) => { const y1 = i + 1 < bands.length ? bands[i + 1][1] : 120; R(f, 0, y, 1300, y1 - y, col); if (i) for (let x = 0; x < 1300; x += 2) R(f, x + (y % 2), y, 1, 1, bands[i - 1][0]); });   // bandas con tramado
  for (let i = 0; i < 70; i++) R(f, (rnd() * 1300) | 0, (rnd() * 40) | 0, 1, 1, rnd() < .3 ? '#fce0a8' : '#fcfcfc');
  f.fillStyle = '#fce0a8'; f.beginPath(); f.arc(250, 30, 11, 0, 7); f.fill(); R(f, 244, 25, 3, 3, '#f8d878');
  for (let x = 0; x < 1300;) {   // edificios lejanos
    const w = 24 + ((rnd() * 40) | 0), h = 30 + ((rnd() * 46) | 0);
    R(f, x, 120 - h, w, h, '#3c1a6e'); for (let wy = 120 - h + 4; wy < 116; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (rnd() < .4) R(f, wx, wy, 2, 2, '#f8b800');
    x += w + ((rnd() * 6) | 0);
  }
  // capa cercana
  const near = buCv(BU_END, 180), n = near.getContext('2d'), Rn = (x, y, w, h, col) => R(n, x, y, w, h, col);
  const signs = ['DULCERÍA', 'PANADERÍA', 'PIÑATAS', 'TACOS', 'PAPELERÍA', 'NIEVES'];
  const houseCols = [['#f878f8', '#a8007c'], ['#3cbcfc', '#0058f8'], ['#f8b800', '#ac7c00'], ['#b8f818', '#00a800'], ['#fc7460', '#d82800'], ['#9878f8', '#6844fc']];
  let hi = 0;
  for (let x = 0; x < 1600;) {
    const w = 84 + ((rnd() * 30) | 0), top = 34 + ((rnd() * 22) | 0), [cm, cd] = houseCols[hi % houseCols.length];
    Rn(x, top, w, 112 - top, cm); Rn(x, top, w, 4, cd); Rn(x, top + 4, w, 1, '#fcfcfc');
    for (let px = x; px < x + w; px += 4) if ((px / 4) % 2) Rn(px, top - 2, 2, 2, cd);   // pretil
    const floors = top < 44 ? 2 : 1;
    for (let fl = 0; fl < floors; fl++) {
      const wy = top + 12 + fl * 26;
      for (const wx of [x + 12, x + w - 26]) { Rn(wx - 1, wy - 1, 16, 16, '#fcfcfc'); Rn(wx, wy, 14, 14, '#1c2c6c'); Rn(wx + 6, wy, 2, 14, '#fcfcfc'); Rn(wx, wy + 6, 14, 2, '#fcfcfc'); if (rnd() < .5) Rn(wx + 1, wy + 1, 5, 5, '#f8b800'); Rn(wx - 2, wy + 15, 18, 3, cd); Rn(wx, wy + 13, 3, 2, '#e83850'); Rn(wx + 10, wy + 13, 3, 2, '#f8b800'); }
    }
    const dx = x + (w >> 1) - 8; Rn(dx - 1, 86, 18, 26, '#fcfcfc'); Rn(dx, 87, 16, 25, '#881400'); Rn(dx + 1, 88, 6, 23, '#ac4c00'); Rn(dx + 9, 88, 6, 23, '#ac4c00'); Rn(dx + 12, 99, 2, 2, '#f8b800');
    if (hi % 2 === 0) { const s = bt(signs[(hi / 2) % signs.length | 0]); const sw = buTextW(s) + 8; Rn(x + (w >> 1) - (sw >> 1), 74, sw, 9, '#fcfcfc'); Rn(x + (w >> 1) - (sw >> 1) + 1, 75, sw - 2, 7, cd); buText(n, s, x + (w >> 1), 76, '#fcfcfc', 1, 'c', null); }
    x += w + 2; hi++;
  }
  // plaza del kiosco (arena del jefe)
  Rn(1600, 40, 320, 72, '#6844fc'); for (let x = 1600; x < BU_END; x += 2) Rn(x, 40, 1, 72, (x / 2) % 2 ? '#6844fc' : '#7854fc');
  const kx = 1700; Rn(kx, 66, 140, 6, '#fcfcfc'); for (let i = 0; i < 6; i++) Rn(kx + 8 + i * 24, 72, 4, 40, '#fcfcfc');
  for (let i = 0; i < 9; i++) Rn(kx - 6 + i * 2, 66 - i * 3, 152 - i * 4, 3, i % 2 ? '#d82800' : '#f8b800');
  Rn(kx + 64, 30, 12, 10, '#f8b800'); Rn(kx + 68, 24, 4, 6, '#f8b800');
  for (const tx of [1620, 1880]) { Rn(tx, 70, 6, 42, '#503000'); Rn(tx - 10, 58, 26, 14, '#00a800'); Rn(tx - 6, 52, 18, 8, '#58d854'); }
  // papel picado colgado sobre toda la calle
  for (let x = 0; x < BU_END; x++) {
    const y = 22 + Math.round(Math.sin(x / 26) * 3); Rn(x, y, 1, 1, '#503000');
    if (x % 8 === 0) { const col = BU_PAP[(x / 8) % BU_PAP.length | 0]; Rn(x + 1, y + 1, 6, 5, col); Rn(x + 2, y + 6, 4, 1, col); Rn(x + 3, y + 7, 2, 1, col); Rn(x + 3, y + 3, 2, 1, '#fcfcfc'); }
  }
  // banqueta, faroles y calle
  Rn(0, 112, 1600, 10, '#bcbcbc'); for (let x = 0; x < 1600; x += 16) Rn(x, 112, 1, 10, '#7c7c7c'); Rn(0, 112, 1600, 1, '#fcfcfc');
  Rn(0, 122, 1600, 3, '#7c7c7c'); Rn(0, 122, 1600, 1, '#fcfcfc');
  Rn(0, 125, 1600, 55, '#4c4c4c'); for (let i = 0; i < 260; i++) Rn((rnd() * 1600) | 0, 126 + ((rnd() * 54) | 0), 1, 1, '#3c3c3c');
  for (let x = 6; x < 1600; x += 26) Rn(x, 150, 12, 2, '#f8b800');
  for (let x = 100; x < 1600; x += 240) { Rn(x, 64, 2, 50, '#3c3c3c'); Rn(x - 3, 60, 8, 5, '#3c3c3c'); Rn(x - 2, 61, 6, 3, '#fce0a8'); }
  for (let y = 112; y < 180; y += 8) for (let x = 1600; x < BU_END; x += 16) { Rn(x, y, 16, 8, ((x / 16) + (y / 8)) % 2 ? '#d8a060' : '#c08040'); Rn(x, y, 16, 1, '#e8c090'); }
  BU.far = far; BU.near = near;
}

/* ---------- Música chiptune (original): cuadrada + triángulo + ruido ---------- */
const BU_MUS = { g: null, next: 0, i: 0, on: false, nb: null };
const BU_LEAD = [69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 0, 67, 69, 0, 0, 0, 65, 0, 69, 0, 72, 0, 74, 72, 69, 0, 72, 0, 69, 0, 0, 0,
  67, 0, 71, 0, 74, 0, 76, 74, 71, 0, 74, 76, 79, 0, 0, 0, 76, 0, 75, 76, 0, 71, 0, 68, 71, 0, 68, 64, 0, 0, 0, 0];
const BU_BASS = [45, 41, 43, 40];
const buMf = n => 440 * Math.pow(2, (n - 69) / 12);
function buNote(f, t, d, type, v) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(BU_MUS.g); o.start(t); o.stop(t + d + .02);
}
function buDrum(t, fr, v, type, d) {
  if (!BU_MUS.nb) { const len = AC.sampleRate * .25 | 0; BU_MUS.nb = AC.createBuffer(1, len, AC.sampleRate); const c = BU_MUS.nb.getChannelData(0); for (let i = 0; i < len; i++) c[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = BU_MUS.nb; fl.type = type; fl.frequency.value = fr;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(BU_MUS.g); s.start(t); s.stop(t + d + .02);
}
function buMusic(on) {
  BU_MUS.on = on; const a = ac(); if (!a) return;
  if (!BU_MUS.g) { BU_MUS.g = a.createGain(); BU_MUS.g.connect(a.destination); }
  BU_MUS.g.gain.value = on ? SET.musicVol * .22 : 0; BU_MUS.next = a.currentTime + .08; BU_MUS.i = 0;
}
function buMusicTick() {
  if (!BU_MUS.on || !AC || AC.state !== 'running' || !BU_MUS.g) return;
  const st = .105; BU_MUS.g.gain.value = SET.musicVol * (BU.mode === 'pause' ? .07 : .22);
  if (BU_MUS.next < AC.currentTime) BU_MUS.next = AC.currentTime + .05;
  while (BU_MUS.next < AC.currentTime + .25) {
    const i = BU_MUS.i % 64, t = BU_MUS.next, bar = (i / 16) | 0, n = BU_LEAD[i];
    if (n) { buNote(buMf(n), t, st * 1.7, 'square', .16); buNote(buMf(n - 12), t, st * 1.2, 'square', .05); }
    if (i % 2 === 0) buNote(buMf(BU_BASS[bar] + (i % 4 === 2 ? 12 : 0)), t, st * 1.8, 'triangle', .5);
    if (i % 8 === 0) { buDrum(t, 180, .9, 'lowpass', .12); buNote(110, t, .08, 'sine', .5); }
    if (i % 8 === 4) buDrum(t, 2200, .45, 'bandpass', .12);
    if (i % 2 === 1) buDrum(t, 7000, .12, 'highpass', .03);
    BU_MUS.next += st; BU_MUS.i++;
  }
}
const buFanfare = () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i === 6 ? .5 : .14, 'square', .08, 0, i * .12));

/* ---------- Datos del nivel ---------- */
const BU_FOES = {
  gomi: { name: 'GOMI', spr: 'gomiR', hp: 26, spd: .62, reach: 20, dmg: 6, wind: 16, act: 4, rec: 24, cd: 70, score: 100 },
  goma: { name: 'GOMA', spr: 'gomiG', hp: 24, spd: .82, reach: 20, dmg: 5, wind: 12, act: 4, rec: 20, cd: 55, score: 120 },
  gomo: { name: 'GOMO', spr: 'gomiY', hp: 36, spd: .55, reach: 20, dmg: 8, wind: 18, act: 4, rec: 26, cd: 80, score: 150 },
  regaliz: { name: 'REGALIZ', spr: 'regaliz', hp: 32, spd: .9, reach: 40, dmg: 7, wind: 14, act: 5, rec: 28, cd: 75, score: 200 },
  chicle: { name: 'CHICLE', spr: 'chicle', hp: 60, spd: .48, reach: 22, dmg: 12, wind: 22, act: 4, rec: 30, cd: 100, score: 300, charge: true, heavy: true },
  boss: { name: 'DON MAZAPÁN', spr: 'boss', hp: 240, spd: .68, reach: 30, dmg: 10, wind: 14, act: 5, rec: 22, cd: 48, score: 5000, charge: true, heavy: true, boss: true },
};
const BU_ZONES = [
  { lock: 0, wave: ['gomi', 'gomi', 'goma'] },
  { lock: 400, wave: ['gomi', 'regaliz', 'gomo', 'goma'] },
  { lock: 800, wave: ['chicle', 'gomi', 'goma', 'regaliz'] },
  { lock: 1200, wave: ['regaliz', 'chicle', 'gomo', 'regaliz', 'goma'] },
  { lock: 1600, wave: ['boss', 'gomi', 'gomo', 'goma', 'regaliz', 'gomi'], boss: true },
];
const BU_CRATES = [[236, 128, 'concha'], [560, 162, 'bolsa'], [930, 130, 'concha'], [1330, 162, 'bolsa'], [1480, 128, 'concha'], [1660, 130, 'concha']];

/* ---------- Entrada / salida ---------- */
function buInit() {
  BU.cv = document.getElementById('bucv'); BU.x = BU.cv.getContext('2d'); BU.x.imageSmoothingEnabled = false;
  buBuildSprites(); buBuildStage();
  BU.heroes = PLAYABLE.map(id => ({ id, s: buHero(id) })).filter(h => h.s);
  BU.ready = true;
}
function buEnter() {
  show('bmu'); setTrack(null).catch(() => {});
  if (!BU.ready) buInit();
  const i = BU.heroes.findIndex(h => h.id === G.p1.id); if (i >= 0) BU.sel = i;
  BU.mode = 'title'; BU.t = 0; buMusic(true);
}
function buExit() { buMusic(false); minigamesMenu(0); }

function buStart() {
  const h = BU.heroes[BU.sel], ch = CHARS[h.id];
  BU.p = { id: h.id, name: ch.name, s: h.s, x: 60, y: 148, z: 0, vz: 0, vx: 0, face: 1, st: 'idle', t: 0, hp: 100, lives: 2, inv: 0,
    combo: 0, comboT: 0, landed: false, hitsN: 0, hitsT: 0, grabT: 0, g: null, knees: 0, jvx: 0, hitSet: null,
    spd: .9 + (ch.speed || 4.5) * .07, atk: ch.atk || 1, def: ch.def || 1 };
  BU.en = []; BU.items = []; BU.fx = []; BU.crates = BU_CRATES.map(([x, y, item]) => ({ x, y, hp: 2, shake: 0, item }));
  BU.cam = 0; BU.zi = 0; BU.zone = null; BU.queue = []; BU.spawnT = 0; BU.score = 0; BU.hs = 0; BU.shake = 0; BU.foe = null; BU.foeT = 0;
  BU.go = 0; BU.banner = null; BU.eid = 0; BU.cont = 0;
  BU.mode = 'intro'; BU.t = 0;
}

/* ---------- Bucle ---------- */
let BU_IN = null;
function buStep() {
  if (!BU.ready) buInit();
  BU.t++; buMusicTick();
  const M = menuInput(-1), I = decodeInput(rawFightInput(0, true));   // se lee siempre: así un botón mantenido no cuenta como pulsación nueva
  BU_IN = I;
  switch (BU.mode) {
    case 'title':
      if (M.left || M.right) { BU.sel = (BU.sel + (M.right ? 1 : BU.heroes.length - 1)) % BU.heroes.length; SFX.move(); }
      else if (M.ok && BU.heroes.length) { SFX.start(); buStart(); }
      else if (M.back) { SFX.back(); buExit(); }
      break;
    case 'intro': if ((M.ok && BU.t > 20) || BU.t > 600) { BU.mode = 'play'; BU.banner = { s: bt('¡ADELANTE!'), t: 90 }; SFX.ok(); } break;
    case 'play': if (M.start) { BU.mode = 'pause'; BU.pi = 0; SFX.back(); } else buUpdate(I); break;
    case 'pause':
      if (M.up || M.down) { BU.pi ^= 1; SFX.move(); }
      else if (M.ok) { if (BU.pi === 0) BU.mode = 'play'; else buExit(); SFX.confirm(); }
      else if (M.start || M.back) BU.mode = 'play';
      break;
    case 'over':
      if (BU.cnt > 0) { if (--BU.cnt === 0) { BU.t = 0; SFX.ko(); } if (M.ok) { buContinue(); SFX.start(); } }
      else if (BU.t > 150 || (M.ok && BU.t > 30)) buExit();
      break;
    case 'win': if (BU.t > 90 && M.ok) buExit(); break;
  }
}

const buClamp = (v, a, b) => v < a ? a : v > b ? b : v;
const buAlive = e => !['dead'].includes(e.st);
const buHittable = e => !['dead', 'air', 'down', 'getup'].includes(e.st) && !(e.inv > 0);

function buUpdate(I) {
  BU.frame = (BU.frame || 0) + 1;
  for (const f of BU.fx) f.t--; BU.fx = BU.fx.filter(f => f.t > 0);
  for (const f of BU.fx) if (f.k === 'conf') { f.x += f.vx; f.y += f.vy; f.vy += .12; }
  if (BU.banner && --BU.banner.t <= 0) BU.banner = null;
  if (BU.hs > 0) { BU.hs--; return; }   // pausa de impacto
  if (BU.shake > 0) BU.shake--;
  if (BU.foeT > 0) BU.foeT--;
  buPlayer(I);
  for (const e of BU.en) buFoe(e);
  BU.en = BU.en.filter(e => !(e.st === 'dead' && e.t <= 0));
  // los enemigos no se encimen
  for (let i = 0; i < BU.en.length; i++) for (let j = i + 1; j < BU.en.length; j++) {
    const a = BU.en[i], b = BU.en[j]; if (a.st !== 'walk' || b.st !== 'walk') continue;
    const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) < 10 && Math.abs(dy) < 5) { const s = dx >= 0 ? 1 : -1; a.x -= s * .4; b.x += s * .4; }
  }
  for (const c of BU.crates) if (c.shake) c.shake--;
  buItems();
  buZones();
}

/* ---------- Jugador ---------- */
function buPlayer(I) {
  const p = BU.p; p.t++; if (p.inv > 0) p.inv--; if (p.comboT > 0) p.comboT--; if (p.hitsT > 0) p.hitsT--;
  const pP = I.pL || I.pM || I.pH, pJ = I.pLK || I.pMK || I.pHK;
  const hP = I.L || I.M || I.H, hJ = I.LK || I.MK || I.HK;
  const pS = I.pSP || I.pSU || (pP && hJ) || (pJ && hP);
  const dx = (I.right ? 1 : 0) - (I.left ? 1 : 0), dy = (I.down ? 1 : 0) - (I.up ? 1 : 0);
  const minX = BU.cam + 8, maxX = BU.cam + BU_W - 8;
  const free = p.st === 'idle' || p.st === 'walk';
  if (free) {
    if (pS) return buSpecial(p);
    if (pJ) { p.st = 'jump'; p.t = 0; p.vz = 3.5; p.jvx = dx * p.spd * 1.1; p.jatk = false; p.hitSet = new Set(); SFX.jump(); return; }
    if (pP) return buAttack(p);
    if (dx || dy) {
      p.x += dx * p.spd; p.y += dy * p.spd * .66; if (dx) p.face = dx;
      p.st = 'walk';
      // agarre: caminar contra un enemigo
      const g = dx === p.face && BU.en.find(e => !e.d.boss && ['walk', 'hurt', 'wind'].includes(e.st) && e.z === 0 && (e.x - p.x) * p.face > 2 && Math.abs(e.x - p.x) < 15 && Math.abs(e.y - p.y) < 4);
      if (g) { if (++p.grabT >= 6) { p.st = 'grab'; p.t = 0; p.g = g; g.st = 'grabbed'; g.t = 0; p.knees = 0; p.grabT = 0; SFX.grab(); } } else p.grabT = 0;
    } else { p.st = 'idle'; p.grabT = 0; }
  }
  switch (p.st) {
    case 'atk': {
      const fin = p.combo === 2, act = fin ? [5, 8] : [3, 5], len = fin ? 22 : 12;
      if (p.t >= act[0] && p.t <= act[1] && !p.hitDone) {
        if (buSwing(p, fin ? 28 : 22, 6, Math.round((fin ? 9 : p.combo ? 5 : 4) * p.atk), fin, 14)) { p.hitDone = true; p.landed = true; if (!fin) p.comboT = 26; }
      }
      if (p.t === act[0]) SFX.whoosh();
      if (pP && p.t >= 3) p.buf = 8;   // golpe guardado: encadena aunque se pulse un poco antes
      if (p.buf > 0) p.buf--;
      if (p.t >= len) { p.st = 'idle'; if (fin) p.comboT = 0; if (p.buf > 0 && !fin) { p.buf = 0; buAttack(p); } }
      break;
    }
    case 'jump': {
      p.z += p.vz; p.vz -= .24; p.x += p.jvx;
      if (pP && !p.jatk && p.t > 3) { p.jatk = true; SFX.whoosh(); }
      if (p.jatk && p.z > 2) buSwing(p, 22, 7, Math.round(9 * p.atk), true, 14, true);
      if (p.z <= 0) { p.z = 0; p.st = 'land'; p.t = 0; SFX.land(); }
      break;
    }
    case 'land': if (p.t >= 5) p.st = 'idle'; break;
    case 'special': {
      p.inv = Math.max(p.inv, 2);
      if (p.t >= 5 && p.t <= 20) for (const e of BU.en) if (buHittable(e) && !p.hitSet.has(e) && Math.abs(e.x - p.x) < 32 && Math.abs(e.y - p.y) < 9) { p.hitSet.add(e); buHitFoe(e, Math.round(10 * p.atk), true, e.x >= p.x ? 1 : -1); }
      if (p.t >= 5 && p.t <= 20) for (const c of BU.crates) if (Math.abs(c.x - p.x) < 32 && Math.abs(c.y - p.y) < 9 && !p.hitSet.has(c)) { p.hitSet.add(c); buHitCrate(c); }
      if (p.t % 4 === 0) p.face = -p.face;
      if (p.t >= 28) { p.st = 'idle'; p.inv = 10; }
      break;
    }
    case 'grab': {
      const e = p.g;
      if (!e || e.st !== 'grabbed') { p.st = 'idle'; p.g = null; break; }
      e.x = p.x + p.face * 13; e.y = p.y; e.face = -p.face; e.z = 0;
      if (pP) {
        if (dx === -p.face) { p.face = dx; buThrow(p, e, dx); }   // atrás + puño: lo lanza por encima del hombro
        else { p.st = 'knee'; p.t = 0; }                           // puño: rodillazo (al tercero lo derriba)
      } else if (p.t > 110) { e.st = 'hurt'; e.t = 8; e.vx = p.face * 1.5; p.st = 'idle'; p.g = null; }
      break;
    }
    case 'knee': {
      const e = p.g;
      if (!e || e.st !== 'grabbed') { p.st = 'idle'; p.g = null; break; }
      e.x = p.x + p.face * 13; e.y = p.y;
      if (p.t === 4) { p.knees++; const last = p.knees >= 3; e.hp -= Math.round(5 * p.atk); buSpark(e.x, e.y - 14, last); SFX.hitM(); BU.hs = 3; BU.foe = e; BU.foeT = 150; if (last || e.hp <= 0) { e.st = 'grabbed'; buThrow(p, e, p.face, true); break; } }
      if (p.t >= 12) { p.st = 'grab'; p.t = Math.min(p.t, 60); }
      break;
    }
    case 'throw': if (p.t >= 16) p.st = 'idle'; break;
    case 'hurt': p.x += p.vx; p.vx *= .8; if (p.t >= 16) p.st = 'idle'; break;
    case 'air': {
      p.x += p.vx; p.z += p.vz; p.vz -= .22;
      if (p.z <= 0) { p.z = 0; if (!p.bounce && p.vz < -1) { p.bounce = 1; p.vz = 1.3; p.vx *= .5; SFX.land(); } else { p.st = 'down'; p.t = 0; } }
      break;
    }
    case 'down':
      if (p.t >= 46) {
        if (p.hp <= 0) {
          if (p.lives > 0) { p.lives--; p.hp = 100; buBlast(); p.st = 'getup'; p.t = 0; p.inv = 150; }
          else { BU.mode = 'over'; BU.cnt = 600; BU.t = 0; return; }
        } else { p.st = 'getup'; p.t = 0; }
      }
      break;
    case 'getup': if (p.t >= 14) { p.st = 'idle'; p.inv = Math.max(p.inv, 50); } break;
  }
  p.x = buClamp(p.x, minX, maxX); p.y = buClamp(p.y, BU_TOP, BU_BOT);
}
function buAttack(p) {
  p.combo = p.comboT > 0 && p.landed ? (p.combo + 1) % 3 : 0;
  p.st = 'atk'; p.t = 0; p.hitDone = false; p.landed = false;
}
function buSpecial(p) {
  if (p.hp > 8) p.hp -= 6;   // el PIÑATAZO cuesta un poco de vida
  p.st = 'special'; p.t = 0; p.hitSet = new Set(); p.inv = 30; SFX.superFx(); BU.shake = 4;
  for (let i = 0; i < 14; i++) buConf(p.x, p.y - 20, 2);
}
function buSwing(p, reach, lane, dmg, kd, stun, air) {   // golpe del jugador: delante, en su carril
  let hit = false;
  for (const e of BU.en) {
    if (!buHittable(e) || (air && p.hitSet.has(e))) continue;
    const fx = (e.x - p.x) * p.face; if (fx < -2 || fx > reach + (e.d.heavy ? 6 : 0)) continue;
    if (Math.abs(e.y - p.y) > lane || e.z > 18) continue;
    if (air) p.hitSet.add(e);
    if (buHitFoe(e, dmg, kd, p.face, stun)) hit = true;
  }
  for (const c of BU.crates) { const fx = (c.x - p.x) * p.face; if (fx > -2 && fx < reach + 6 && Math.abs(c.y - p.y) <= lane + 2 && !(air && p.hitSet.has(c))) { if (air) p.hitSet.add(c); buHitCrate(c); hit = true; } }
  return hit;
}
function buThrow(p, e, dir, knee) {
  p.st = 'throw'; p.t = 0; p.g = null;
  e.hp -= knee ? 2 : Math.round(12 * p.atk); e.st = 'air'; e.vx = dir * (knee ? 2.2 : 3.4); e.vz = knee ? 2.4 : 2.9; e.z = 2; e.bounce = 0; e.thrown = !knee; e.x = p.x + dir * 12;
  BU.foe = e; BU.foeT = 150; BU.shake = 4; SFX.hitH();
}
function buBlast() {   // al reaparecer: derriba a los que estén cerca
  const p = BU.p; buSpark(p.x, p.y - 20, true); BU.shake = 8;
  for (const e of BU.en) if (buHittable(e) && Math.abs(e.x - p.x) < 90) buHitFoe(e, 0, true, e.x >= p.x ? 1 : -1);
}
function buHurtP(dmg, kd, dir) {
  const p = BU.p;
  if (p.inv > 0 || ['air', 'down', 'getup', 'special'].includes(p.st)) return false;
  if (p.g) { p.g.st = 'hurt'; p.g.t = 10; p.g = null; }
  p.hp = Math.max(0, p.hp - Math.round(dmg * p.def)); SFX.hitM(); BU.hs = 4; buSpark(p.x, p.y - 22 - p.z, false);
  p.hitsN = (p.hitsT > 0 ? p.hitsN : 0) + 1; p.hitsT = 70;
  if (p.hp <= 0 || kd || p.hitsN >= 3 || p.z > 0) { p.st = 'air'; p.vx = dir * 1.8; p.vz = 2.4; p.z = Math.max(p.z, 1); p.bounce = 0; p.hitsN = 0; BU.shake = 5; if (p.hp <= 0) SFX.ko(); }
  else { p.st = 'hurt'; p.t = 0; p.vx = dir * 1.2; }
  return true;
}

/* ---------- Enemigos ---------- */
function buSpawn(k) {
  const d = BU_FOES[k], side = d.boss ? 1 : (BU.eid % 2 ? -1 : 1);
  const e = { id: ++BU.eid, k, d, x: side > 0 ? BU.cam + BU_W + 18 : BU.cam - 18, y: BU_TOP + 6 + Math.random() * (BU_BOT - BU_TOP - 12), z: 0, vz: 0, vx: 0,
    face: -side, st: 'walk', t: 0, hp: d.hp, side, cd: 40 + Math.random() * 60, hitN: 0, hitT: 0, inv: 0, token: false, ft: 0 };
  if (d.boss) { e.y = 146; BU.banner = { s: buNorm(d.name), t: 150, boss: true }; }
  BU.en.push(e);
}
function buFoe(e) {
  const p = BU.p, d = e.d; e.t++; if (e.cd > 0) e.cd--; if (e.inv > 0) e.inv--; if (e.hitT > 0) e.hitT--;
  const dx = p.x - e.x, dy = p.y - e.y, adx = Math.abs(dx), pDown = ['air', 'down', 'getup'].includes(p.st);
  const angry = d.boss && e.hp < d.hp / 2, spd = d.spd * (angry ? 1.25 : 1);
  switch (e.st) {
    case 'walk': {
      // reparto de lados y turnos de ataque (como en los beat 'em up clásicos: no atacan todos a la vez)
      if (e.t % 90 === 0) { const same = BU.en.filter(o => o !== e && o.st === 'walk' && o.side === e.side).length, other = BU.en.filter(o => o !== e && o.st === 'walk' && o.side === -e.side).length; if (same > other + 1) e.side = -e.side; }
      const tokens = BU.en.filter(o => o.token).length;
      if (!e.token && e.cd <= 0 && tokens < (BU.zone && BU.zone.boss ? 3 : 2)) e.token = true;
      const want = e.token ? d.reach * .8 : 54 + (e.id % 3) * 16;
      let tx = p.x + e.side * want;   // side: lado del jugador donde se coloca (+1 derecha)
      if (tx < BU.cam + 14 || tx > BU.cam + BU_W - 14) { tx = p.x - e.side * want; if (tx < BU.cam + 14 || tx > BU.cam + BU_W - 14) tx = buClamp(tx, BU.cam + 14, BU.cam + BU_W - 14); else if (e.t % 30 === 0) e.side = -e.side; }   // siempre a la vista
      const ty = p.y + (e.token ? 0 : (e.id % 2 ? -9 : 9));
      const mx = Math.abs(tx - e.x) > 2 ? Math.sign(tx - e.x) * spd : 0, my = Math.abs(ty - e.y) > 1.5 ? Math.sign(ty - e.y) * spd * .7 : 0;
      e.x += mx; e.y = buClamp(e.y + my, BU_TOP, BU_BOT); e.moving = !!(mx || my);
      if (adx > 4) e.face = dx > 0 ? 1 : -1;
      if (pDown) { e.token = false; break; }
      if (d.charge && e.cd <= 0 && Math.abs(dy) < 6 && adx > 50 && adx < 160 && Math.random() < (d.boss ? .025 : .015)) { e.st = 'wind'; e.t = 0; e.chg = true; e.face = dx > 0 ? 1 : -1; break; }
      if (d.boss && e.cd <= 0 && adx < 100 && Math.random() < (angry ? .012 : .006)) { e.st = 'slam'; e.t = 0; e.vz = 4.2; break; }
      if (e.token && e.cd <= 0 && adx <= d.reach + 4 && Math.abs(dy) <= 4 && (dx > 0) === (e.face > 0)) { e.st = 'wind'; e.t = 0; e.chg = false; }
      break;
    }
    case 'wind': if (e.t >= (angry ? d.wind * .7 : d.wind)) { e.st = 'atk'; e.t = 0; e.hit = false; if (e.chg) { e.vx = e.face * (d.boss ? 3.6 : 3.2); SFX.dash(); } else SFX.whoosh(); } break;
    case 'atk':
      if (e.chg) {
        e.x += e.vx;
        if (!e.hit && Math.abs(p.x - e.x) < 20 && Math.abs(dy) < 7 && p.z < 12) { if (buHurtP(d.dmg, true, e.face)) e.hit = true; }
        if (e.t >= 46 || e.hit || e.x < BU.cam - 30 || e.x > BU.cam + BU_W + 30) { e.st = 'rec'; e.t = 0; }
      } else {
        if (!e.hit && e.t <= d.act) { const fx = (p.x - e.x) * e.face; if (fx > -4 && fx < d.reach + 4 && Math.abs(dy) <= 6 && p.z < 14) { if (buHurtP(d.dmg, d.boss && e.combo === 1, e.face)) e.hit = true; } }
        if (e.t > d.act) { e.st = 'rec'; e.t = 0; }
      }
      break;
    case 'rec':
      if (e.t >= d.rec * (angry ? .6 : 1)) {
        if (d.boss && !e.chg && (e.combo = (e.combo || 0) + 1) < 2 && Math.abs(p.x - e.x) < d.reach + 8) { e.st = 'wind'; e.t = d.wind - 4; break; }   // el jefe pega dos veces
        e.combo = 0; e.st = 'walk'; e.t = 0; e.cd = d.cd * (.6 + Math.random() * .8); e.token = Math.random() < .3; e.chg = false;
      }
      break;
    case 'slam':   // DON MAZAPÁN salta y aplasta: onda en el suelo
      e.z += e.vz; e.vz -= .2; e.x += Math.sign(dx) * Math.min(1.6, adx / 30);
      if (e.z <= 0 && e.t > 4) {
        e.z = 0; e.st = 'rec'; e.t = 0; BU.shake = 10; noise(.4, .6, 500); tone(70, .4, 'sine', .5, .4);
        for (let i = 0; i < 10; i++) BU.fx.push({ k: 'dust', x: e.x + (i - 5) * 9, y: e.y, t: 18 });
        if (p.z < 4 && Math.abs(p.x - e.x) < 70 && Math.abs(p.y - e.y) < 14) buHurtP(d.dmg + 2, true, p.x >= e.x ? 1 : -1);
      }
      break;
    case 'hurt': e.x += e.vx; e.vx *= .8; if (e.t >= (e.stun || 14)) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 20); } break;
    case 'grabbed': if (e.t > 140) { e.st = 'hurt'; e.t = 0; e.stun = 4; } break;
    case 'air':
      e.x += e.vx; e.z += e.vz; e.vz -= .22;
      if (e.thrown) for (const o of BU.en) if (o !== e && buHittable(o) && Math.abs(o.x - e.x) < 14 && Math.abs(o.y - e.y) < 8) buHitFoe(o, 8, true, Math.sign(e.vx) || 1);
      if (e.z <= 0) { e.z = 0; if (!e.bounce && e.vz < -1) { e.bounce = 1; e.vz = 1.4; e.vx *= .5; BU.shake = Math.max(BU.shake, 3); for (let i = 0; i < 4; i++) BU.fx.push({ k: 'dust', x: e.x + (i - 2) * 6, y: e.y, t: 14 }); } else { e.st = 'down'; e.t = 0; e.thrown = false; } }
      e.x = buClamp(e.x, BU.cam - 10, BU.cam + BU_W + 10);
      break;
    case 'down':
      if (e.t >= 40) {
        if (e.hp <= 0) {   // ¡revienta como piñata!
          e.st = 'dead'; e.t = 36; BU.score += d.score; BU.fx.push({ k: 'pop', x: e.x, y: e.y - 12, s: String(d.score), t: 50 });
          for (let i = 0; i < (d.boss ? 60 : 18); i++) buConf(e.x, e.y - 8, d.boss ? 3 : 2); SFX.candy(); SFX.wrapper();
        } else { e.st = 'getup'; e.t = 0; }
      }
      break;
    case 'getup': if (e.t >= 16) { e.st = 'walk'; e.t = 0; e.inv = 24; e.hitN = 0; } break;
    case 'dead': e.t -= 2; break;
  }
}
function buHitFoe(e, dmg, kd, dir, stun = 14) {
  if (!buHittable(e)) return false;
  e.hp = Math.max(0, e.hp - dmg); BU.foe = e; BU.foeT = 150; e.token = false;
  e.hitN = (e.hitT > 0 ? e.hitN : 0) + 1; e.hitT = 50;
  if (dmg > 0) buSpark(e.x + (dir > 0 ? -4 : 4), e.y - 14 - e.z, kd);
  const heavy = e.d.heavy;
  if (kd || e.hp <= 0 || e.hitN >= (e.d.boss ? 7 : 4)) {
    e.st = 'air'; e.vx = dir * (heavy ? 1.4 : 2.2); e.vz = heavy ? 2 : 2.6; e.z = Math.max(e.z, 1); e.bounce = 0; e.thrown = false; e.hitN = 0;
    BU.shake = Math.max(BU.shake, 4); BU.hs = 6; SFX.hitH();
  } else { e.st = 'hurt'; e.t = 0; e.stun = e.d.boss ? 8 : stun; e.vx = dir * (heavy ? .4 : .9); BU.hs = 3; (dmg >= 5 ? SFX.hitM : SFX.hitL)(); }
  return true;
}

/* ---------- Cajas, objetos y efectos ---------- */
function buHitCrate(c) {
  if (c.hp <= 0) return; c.hp--; c.shake = 8; SFX.block();
  if (c.hp <= 0) { BU.crates = BU.crates.filter(o => o !== c); for (let i = 0; i < 16; i++) buConf(c.x, c.y - 8, 2); SFX.wrapper(); BU.items.push({ k: c.item, x: c.x, y: c.y, t: 0 }); }
}
function buItems() {
  const p = BU.p; if (p.z > 0 || !['idle', 'walk'].includes(p.st)) return;
  for (const it of BU.items) {
    if (Math.abs(it.x - p.x) < 11 && Math.abs(it.y - p.y) < 7) {
      it.got = true;
      if (it.k === 'concha') { p.hp = Math.min(100, p.hp + 40); BU.fx.push({ k: 'pop', x: it.x, y: it.y - 12, s: buNorm(bt('¡VIDA!')), t: 50, col: '#b8f818' }); SFX.ok(); }
      else { BU.score += 1000; BU.fx.push({ k: 'pop', x: it.x, y: it.y - 12, s: '1000', t: 50 }); SFX.candy(); SFX.ok(); }
    }
  }
  BU.items = BU.items.filter(i => !i.got);
}
function buSpark(x, y, big) { BU.fx.push({ k: 'spark', x, y, t: big ? 10 : 7, big }); }
function buConf(x, y, sp) { BU.fx.push({ k: 'conf', x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp * 1.6 - .5, t: 40 + (Math.random() * 30 | 0), col: BU_PAP[(Math.random() * BU_PAP.length) | 0] }); }

/* ---------- Zonas: la cámara se detiene, sale la oleada y al limpiarla aparece GO → ---------- */
function buZones() {
  const p = BU.p;
  const lockX = BU.zone ? BU.zone.lock : BU.zi < BU_ZONES.length ? BU_ZONES[BU.zi].lock : BU_END - BU_W;
  BU.cam = buClamp(Math.max(BU.cam, p.x - 130), 0, Math.min(lockX, BU_END - BU_W));
  if (!BU.zone && BU.zi < BU_ZONES.length && BU.cam >= BU_ZONES[BU.zi].lock - .5) {
    BU.zone = BU_ZONES[BU.zi]; BU.queue = BU.zone.wave.slice(); BU.spawnT = 20; BU.go = 0;
    if (BU.zone.boss) BU.banner = { s: buNorm(bt('PLAZA DEL KIOSCO')), t: 100 };
  }
  if (BU.zone) {
    const alive = BU.en.filter(buAlive).length;
    if (BU.queue.length && --BU.spawnT <= 0 && alive < (BU.zone.boss ? 4 : 3)) { buSpawn(BU.queue.shift()); BU.spawnT = 50; }
    if (!BU.queue.length && !alive) {
      BU.zi++; BU.zone = null;
      if (BU.zi >= BU_ZONES.length) { BU.mode = 'win'; BU.t = 0; buMusic(false); buFanfare(); for (let i = 0; i < 60; i++) buConf(p.x, p.y - 30, 3); }
      else { BU.go = 1; SFX.ok(); }
    }
  }
  if (BU.go) BU.go++;
}
function buContinue() {
  const p = BU.p; p.lives = 2; p.hp = 100; p.st = 'getup'; p.t = 0; p.inv = 150; BU.cont++; BU.score = 0; BU.mode = 'play'; buBlast();
}

/* ---------- Dibujo ---------- */
function buDraw() {
  if (!BU.ready) buInit();
  const c = BU.x; c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0);
  if (BU.mode === 'title') return buDrawTitle(c);
  buDrawWorld(c);
  buDrawHud(c);
  if (BU.mode === 'intro') buDrawIntro(c);
  if (BU.mode === 'pause') { buBox(c, 110, 62, 100, 50); buText(c, bt('PAUSA'), 160, 68, '#f8b800', 2, 'c'); [bt('CONTINUAR'), bt('SALIR')].forEach((s, i) => buText(c, (BU.pi === i ? '→ ' : '  ') + s, 124, 86 + i * 10, BU.pi === i ? '#fcfcfc' : '#7c7c7c')); }
  if (BU.mode === 'over') {
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, BU_W, BU_H);
    if (BU.cnt > 0) { buText(c, bt('¿CONTINUAR?'), 160, 66, '#fcfcfc', 2, 'c'); buText(c, String(Math.ceil(BU.cnt / 60) - 1 < 0 ? 0 : Math.ceil(BU.cnt / 60) - 1), 160, 84, '#f8b800', 4, 'c'); buText(c, bt('PULSA ACEPTAR'), 160, 112, BU.t % 40 < 26 ? '#fcfcfc' : '#7c7c7c', 1, 'c'); }
    else buText(c, bt('FIN DEL JUEGO'), 160, 80, '#e83850', 3, 'c');
  }
  if (BU.mode === 'win') buDrawWin(c);
}
function buBox(c, x, y, w, h) { c.fillStyle = '#000'; c.fillRect(x, y, w, h); c.fillStyle = '#fcfcfc'; c.fillRect(x + 1, y + 1, w - 2, 1); c.fillRect(x + 1, y + h - 2, w - 2, 1); c.fillRect(x + 1, y + 1, 1, h - 2); c.fillRect(x + w - 2, y + 1, 1, h - 2); }
function buDrawWorld(c) {
  const sh = BU.shake ? ((BU.shake % 2) ? 2 : -2) : 0, cam = Math.round(BU.cam);
  c.drawImage(BU.far, -Math.round(cam * .35), 0);
  c.drawImage(BU.near, -cam + sh, 0);
  const list = [];
  for (const it of BU.items) list.push({ y: it.y - 1, f: () => { const s = BU.spr[it.k]; if (BU.frame % 30 < 26 || it.t < 200) c.drawImage(s.r, Math.round(it.x - cam - s.w / 2 + sh), Math.round(it.y - s.h + Math.sin(BU.frame / 8) * 1)); } });
  for (const cr of BU.crates) list.push({ y: cr.y, f: () => { const s = BU.spr.crate, j = cr.shake ? (cr.shake % 2 ? 1 : -1) : 0; buShadow(c, cr.x - cam + sh, cr.y, 10); c.drawImage(cr.shake && BU.frame % 4 < 2 ? s.rw : s.r, Math.round(cr.x - cam - s.w / 2 + j + sh), cr.y - s.h + 1); } });
  for (const e of BU.en) list.push({ y: e.y, f: () => buDrawFoe(c, e, cam - sh) });
  const p = BU.p; list.push({ y: p.y + .1, f: () => buDrawHero(c, p, cam - sh) });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.f();
  // efectos
  for (const f of BU.fx) {
    const x = Math.round(f.x - cam + sh), y = Math.round(f.y);
    if (f.k === 'spark') { const r = f.big ? 7 : 5, k = f.t > 4 ? r : r - 2; c.fillStyle = '#fcfcfc'; c.fillRect(x - k, y, k * 2 + 1, 1); c.fillRect(x, y - k, 1, k * 2 + 1); c.fillStyle = '#f8b800'; c.fillRect(x - 1, y - 1, 3, 3); if (f.big) { c.fillRect(x - 3, y - 3, 1, 1); c.fillRect(x + 3, y - 3, 1, 1); c.fillRect(x - 3, y + 3, 1, 1); c.fillRect(x + 3, y + 3, 1, 1); } }
    else if (f.k === 'conf') { c.fillStyle = f.col; c.fillRect(x, y, 2, f.t % 6 < 3 ? 2 : 1); }
    else if (f.k === 'dust') { c.fillStyle = '#bcbcbc'; const r = (18 - f.t) / 4 + 1; c.fillRect(x - r, y - r, r * 2, r); }
    else if (f.k === 'pop') buText(c, f.s, x, y - (50 - f.t) / 3, f.col || '#fcfcfc', 1, 'c');
  }
  if (BU.go && BU.mode === 'play' && BU.go % 40 < 26) buText(c, 'GO →', 292, 76, '#f8b800', 2, 'r');
  if (BU.banner) { const b = BU.banner; buText(c, b.s, 160, 70, b.boss ? '#e83850' : '#fcfcfc', b.boss ? 3 : 2, 'c'); }
}
function buShadow(c, x, y, r) { x = Math.round(x); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x - r, y - 1, r * 2, 2); c.fillRect(x - r + 2, y - 2, r * 2 - 4, 4); }
function buImg(s, face, white, down) { return down ? (face > 0 ? s.dr : s.dl) : white ? (face > 0 ? s.rw : s.lw) : (face > 0 ? s.r : s.l); }
function buDrawHero(c, p, cam) {
  if (p.inv > 0 && !['special', 'getup'].includes(p.st) && (BU.frame >> 2) % 2) { buShadow(c, p.x - cam, p.y, 9); return; }
  const s = p.s, down = p.st === 'down' || (p.st === 'air' && p.z < 8 && p.vz < 0), white = p.st === 'hurt' && p.t < 4;
  const img = buImg(s, p.face, white, down);
  let ox = 0, oy = 0;
  if (p.st === 'walk') oy = (BU.frame >> 3) % 2 ? -1 : 0;
  if (p.st === 'atk') ox = p.face * (p.t >= 3 && p.t <= 8 ? 2 : 0);
  if (p.st === 'hurt') ox = -p.face * 2;
  if (p.st === 'getup') oy = p.t < 7 ? 6 : 2;
  if (p.st === 'land') oy = 1;
  buShadow(c, p.x - cam, p.y, Math.max(5, 10 - (p.z / 6 | 0)));
  const x = Math.round(p.x - cam - img.width / 2 + ox), y = Math.round(p.y - p.z - img.height + oy + (down ? 2 : 0));
  if (p.st === 'special') {   // PIÑATAZO: aro de papel picado girando
    for (let i = 0; i < 12; i++) { const a = p.t / 3 + i * Math.PI / 6; c.fillStyle = BU_PAP[i % BU_PAP.length]; c.fillRect(Math.round(p.x - cam + Math.cos(a) * 24), Math.round(p.y - s.h / 2 + Math.sin(a) * 10), 3, 3); }
  }
  c.drawImage(img, x, y);
  // puño / patada (golpes en 8 bits)
  const hand = p.y - p.z - s.h * .6, f = p.face;
  if (p.st === 'atk') {
    const fin = p.combo === 2, a0 = fin ? 5 : 3, a1 = fin ? 9 : 6;
    if (p.t >= a0 - 1 && p.t <= a1) { const ext = p.t >= a0 ? (fin ? 14 : 10) : 4, bx = Math.round(p.x - cam + f * (s.w / 2 - 4 + ext)), by = Math.round(hand); buFist(c, bx, by, f, fin); }
  }
  if (p.st === 'jump' && p.jatk) { const bx = Math.round(p.x - cam + f * (s.w / 2 + 2)), by = Math.round(p.y - p.z - s.h * .3); c.fillStyle = '#000'; c.fillRect(bx - 4, by - 3, 9, 7); c.fillStyle = '#fcfcfc'; c.fillRect(bx - 3, by - 2, 7, 5); c.fillStyle = '#f8b800'; for (let i = 1; i < 4; i++) c.fillRect(bx - f * (5 + i * 3), by - 1 + i % 2, 2, 1); }
  if (p.st === 'knee' && p.t >= 3 && p.t <= 6) buSpark(p.x + f * 10, p.y - 12, false);
}
function buFist(c, x, y, f, big) {
  const w = big ? 8 : 6, h = big ? 7 : 5;
  c.fillStyle = '#000'; c.fillRect(x - (w >> 1) - 1, y - (h >> 1) - 1, w + 2, h + 2);
  c.fillStyle = '#fcfcfc'; c.fillRect(x - (w >> 1), y - (h >> 1), w, h);
  c.fillStyle = '#bcbcbc'; c.fillRect(x - (w >> 1), y + (h >> 1) - 1, w, 1);
  c.fillStyle = '#f8b800'; for (let i = 1; i <= (big ? 4 : 3); i++) c.fillRect(x - f * (w / 2 + i * 3), y - 2 + (i % 3), 2, 1);
  if (big) { c.fillStyle = '#fcfcfc'; for (let i = -3; i <= 3; i++) c.fillRect(x - f * 4 + f * Math.abs(i), y + i * 2, 1, 1); }
}
function buDrawFoe(c, e, cam) {
  if (e.st === 'dead') return;
  if (e.inv > 0 && (BU.frame >> 1) % 2) { buShadow(c, e.x - cam, e.y, 8); return; }
  const S = BU.spr[e.d.spr];
  const down = e.st === 'down' || (e.st === 'getup' && e.t < 8) || (e.st === 'air' && e.z < 10 && e.vz < 0);
  const pose = e.st === 'atk' ? 'a' : e.st === 'wind' ? 'w' : e.st === 'slam' ? 's' : ['hurt', 'air', 'grabbed', 'down', 'getup'].includes(e.st) ? 'h' : (e.moving && (BU.frame >> 3) % 2) ? 'i1' : 'i0';
  const set = S[pose], white = (e.st === 'hurt' && e.t < 3) || (e.st === 'wind' && e.t % 6 < 2 && e.d.boss);
  const img = buImg(set, e.face, white, down), bx = buBodyX(e);
  buShadow(c, e.x - cam, e.y, Math.max(5, Math.round(bx * .7) - (e.z / 6 | 0)));
  const x = down ? e.x - cam - img.width / 2 : e.face > 0 ? e.x - cam - bx : e.x - cam - (img.width - bx);   // el ancla es el cuerpo, no el puño
  c.drawImage(img, Math.round(x), Math.round(e.y - e.z - img.height + (down ? 2 : 0)));
}
const BU_BODYX = { gomiR: 11, gomiG: 11, gomiY: 11, chicle: 19, regaliz: 11, boss: 26 };
const buBodyX = e => BU_BODYX[e.d.spr] || 10;
function buDrawHud(c) {
  const p = BU.p;
  c.fillStyle = '#000'; c.fillRect(0, 0, BU_W, 24);
  buText(c, p.name, 4, 3, '#f8b800', 1, null, null); buText(c, '×' + p.lives, 4 + buTextW(p.name) + 6, 3, '#fcfcfc', 1, null, null);
  c.fillStyle = '#fcfcfc'; c.fillRect(3, 11, 102, 7); c.fillStyle = '#881400'; c.fillRect(4, 12, 100, 5); c.fillStyle = p.hp > 30 ? '#f8b800' : (BU.frame % 20 < 10 ? '#e83850' : '#f8b800'); c.fillRect(4, 12, Math.round(p.hp), 5);
  buText(c, bt('PUNTOS'), 116, 3, '#3cbcfc', 1, null, null); buText(c, String(BU.score).padStart(7, '0'), 116, 12, '#fcfcfc', 1, null, null);
  const boss = BU.en.find(e => e.d.boss && e.st !== 'dead'), e = boss || (BU.foeT > 0 ? BU.foe : null);
  if (e) {
    buText(c, e.d.name, 316, 3, e.d.boss ? '#e83850' : '#fcfcfc', 1, 'r', null);
    const w = e.d.boss ? 150 : 80, x = 316 - w; c.fillStyle = '#fcfcfc'; c.fillRect(x - 1, 11, w + 2, 7); c.fillStyle = '#881400'; c.fillRect(x, 12, w, 5);
    c.fillStyle = e.d.boss ? '#e83850' : '#f8b800'; c.fillRect(x + w - Math.round(w * e.hp / e.d.hp), 12, Math.round(w * e.hp / e.d.hp), 5);
  } else { buText(c, bt(BU.zi >= 4 ? 'PLAZA DEL KIOSCO' : 'CALLE DULCE'), 316, 3, '#9878f8', 1, 'r', null); }
}
function buKey(a) { return keyLabel((SET.keys.p1[a] || [])[0]); }
function buDrawIntro(c) {
  c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(0, 24, BU_W, BU_H - 24);
  buText(c, bt('LA BANDA GOMITA SE ROBÓ EL GOLDEN CANDY.'), 160, 44, '#fcfcfc', 1, 'c');
  buText(c, bt('RECORRE LA CALLE DULCE Y RECUPÉRALO.'), 160, 54, '#fcfcfc', 1, 'c');
  const g = BU.spr.golden; c.drawImage(g.r, 160 - (g.w >> 1), 66 + Math.round(Math.sin(BU.t / 10) * 2));
  buText(c, bt('PUÑO') + ': ' + buKey('L') + ' / ' + buKey('M') + ' / ' + buKey('H'), 160, 94, '#f8b800', 1, 'c');
  buText(c, bt('SALTO') + ': ' + buKey('LK') + ' / ' + buKey('MK') + ' / ' + buKey('HK'), 160, 104, '#f8b800', 1, 'c');
  buText(c, bt('ESPECIAL: PUÑO + SALTO'), 160, 114, '#3cbcfc', 1, 'c');
  buText(c, bt('AGARRE: CAMINA HACIA EL RIVAL'), 160, 124, '#3cbcfc', 1, 'c');
  if (BU.t % 40 < 26) buText(c, bt('PULSA ACEPTAR'), 160, 146, '#fcfcfc', 1, 'c');
}
function buDrawWin(c) {
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 24, BU_W, BU_H - 24);
  buText(c, bt('¡GOLDEN CANDY RECUPERADO!'), 160, 50, '#f8b800', 2, 'c');
  const g = BU.spr.golden; c.drawImage(g.r, 160 - (g.w >> 1), 72 + Math.round(Math.sin(BU.t / 8) * 2));
  buText(c, bt('PUNTOS') + ' ' + String(BU.score).padStart(7, '0'), 160, 96, '#fcfcfc', 1, 'c');
  buText(c, bt('GRACIAS POR JUGAR'), 160, 110, '#3cbcfc', 1, 'c');
  if (BU.t > 90 && BU.t % 40 < 26) buText(c, bt('PULSA ACEPTAR'), 160, 140, '#fcfcfc', 1, 'c');
  for (const f of BU.fx) if (f.k === 'conf') { f.x += f.vx * .3; f.y += f.vy * .3; f.vy += .02; f.t--; }
}
function buDrawTitle(c) {
  c.drawImage(BU.far, -Math.round((BU.t * .2) % 400), 0); c.drawImage(BU.near, -Math.round(200 + (BU.t * .4) % 600), 0);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, BU_W, BU_H);
  buText(c, 'PIÑATA', 160, 10, '#f8b800', 4, 'c');
  buText(c, 'STREETS', 160, 34, '#f878f8', 4, 'c');
  buText(c, bt('MINIJUEGO 1'), 160, 58, '#3cbcfc', 1, 'c');
  buText(c, bt('ELIGE TU LUCHADOR'), 160, 70, '#fcfcfc', 1, 'c');
  const H = BU.heroes, n = H.length, gap = Math.min(44, 300 / Math.max(1, n)), x0 = 160 - gap * (n - 1) / 2;
  H.forEach((h, i) => {
    const sel = i === BU.sel, img = h.s.r, x = Math.round(x0 + i * gap - img.width / 2), y = 138 - img.height - (sel ? ((BU.t >> 3) % 2) : 0);
    c.globalAlpha = sel ? 1 : .45; c.drawImage(img, x, y); c.globalAlpha = 1;
    if (sel) buText(c, '↓', x0 + i * gap, y - 9, '#f8b800', 1, 'c');
  });
  const h = H[BU.sel]; if (h) buText(c, CHARS[h.id].name, 160, 146, '#fcfcfc', 2, 'c');
  buText(c, bt('←→ ELEGIR · ACEPTAR · ESC VOLVER'), 160, 168, '#bcbcbc', 1, 'c');
}
