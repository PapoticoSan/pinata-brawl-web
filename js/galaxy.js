'use strict';
/* =====================================================================
   PIÑATA BRAWL · galaxy.js — Fondo animado de los menús: galaxia en espiral
   que gira, nebulosas y estrellas que vienen hacia la cámara.
   Solo es decoración (no afecta al juego).
   ===================================================================== */
const GX = (() => {
  const cv = $('#galaxy'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const CX = W / 2, CY = H * .46;
  // textura de la nebulosa y los brazos de la galaxia (se crea una vez)
  function spiralTex(size, arms, cols, blobs, rad, blur) {
    const c = mkCanvas(size, size), x = c.getContext('2d'), m = size / 2;
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < blobs; i++) {
      const arm = i % arms, t = Math.random(), r = Math.pow(t, .8) * m * .95;
      const ang = arm * Math.PI * 2 / arms + t * 5.2 + (Math.random() - .5) * .5;
      const px = m + Math.cos(ang) * r, py = m + Math.sin(ang) * r, s = rad * (0.4 + Math.random()) * (1 - t * .5);
      const gr = x.createRadialGradient(px, py, 0, px, py, s); const col = cols[(Math.random() * cols.length) | 0];
      gr.addColorStop(0, col.replace('A', (.22 + Math.random() * .2).toFixed(2))); gr.addColorStop(1, col.replace('A', '0'));
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill();
    }
    // estrellas de los brazos
    for (let i = 0; i < blobs * 6; i++) {
      const arm = i % arms, t = Math.random(), r = t * m * .95, ang = arm * Math.PI * 2 / arms + t * 5.2 + (Math.random() - .5) * .7;
      x.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},255,${.3 + Math.random() * .7})`; const sz = Math.random() < .08 ? 2 : 1;
      x.fillRect(m + Math.cos(ang) * r, m + Math.sin(ang) * r, sz, sz);
    }
    const core = x.createRadialGradient(m, m, 0, m, m, m * .28); core.addColorStop(0, 'rgba(255,220,250,.4)'); core.addColorStop(.25, 'rgba(255,90,220,.25)'); core.addColorStop(1, 'rgba(120,40,255,0)');
    x.fillStyle = core; x.beginPath(); x.arc(m, m, m * .28, 0, 7); x.fill();
    if (blur) { const b = mkCanvas(size, size), bx = b.getContext('2d'); try { bx.filter = `blur(${blur}px)`; } catch (e) {} bx.drawImage(c, 0, 0); return b; }
    return c;
  }
  const NEB = spiralTex(900, 3, ['rgba(140,60,255,A)', 'rgba(60,110,255,A)', 'rgba(255,60,200,A)', 'rgba(40,200,255,A)'], 90, 120, 6);
  const ARMS = spiralTex(760, 2, ['rgba(255,90,220,A)', 'rgba(110,140,255,A)', 'rgba(255,200,90,A)'], 60, 50, 0);
  // estrellas 3D
  const STARS = Array.from({ length: 260 }, () => newStar(true));
  function newStar(any) { return { x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2, z: any ? Math.random() : 1, c: Math.random() < .2 ? '#ffd21a' : Math.random() < .3 ? '#ff9be8' : '#cfe6ff' }; }
  let t = 0;
  function draw() {
    t++;
    const bg = g.createRadialGradient(CX, CY, 10, CX, CY, W * .75); bg.addColorStop(0, '#170833'); bg.addColorStop(.5, '#0a0322'); bg.addColorStop(1, '#030109');
    g.globalCompositeOperation = 'source-over'; g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // nebulosa lenta y brazos de la galaxia (giran en sentidos opuestos, inclinados)
    const pulse = 1 + .04 * Math.sin(t * .012);
    g.save(); g.translate(CX, CY); g.scale(1.25 * pulse, .62 * pulse); g.rotate(t * .0012); g.globalAlpha = .3; g.drawImage(NEB, -NEB.width / 2, -NEB.height / 2); g.restore();
    g.save(); g.translate(CX, CY); g.scale(1.05, .5); g.rotate(-t * .0028); g.globalAlpha = .38; g.drawImage(ARMS, -ARMS.width / 2, -ARMS.height / 2); g.restore();
    g.save(); g.translate(CX, CY); g.scale(.7, .36); g.rotate(t * .004 + 1); g.globalAlpha = .2; g.drawImage(ARMS, -ARMS.width / 2, -ARMS.height / 2); g.restore();
    // estrellas que vienen hacia la cámara
    for (const s of STARS) {
      const pz = s.z; s.z -= .0045; if (s.z <= .02) { Object.assign(s, newStar(false)); continue; }
      const k = 1 / s.z, k0 = 1 / pz, x = CX + s.x * W * .25 * k, y = CY + s.y * H * .25 * k;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { Object.assign(s, newStar(false)); continue; }
      const x0 = CX + s.x * W * .25 * k0, y0 = CY + s.y * H * .25 * k0, a = Math.min(1, (1 - s.z) * 1.6);
      g.strokeStyle = s.c; g.globalAlpha = a; g.lineWidth = Math.min(2.4, .4 + (1 - s.z) * 2);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(4,0,14,.35)'; g.fillRect(0, 0, W, H);   // oscurecer para que se lean las letras
    // viñeta
    const v = g.createRadialGradient(CX, H / 2, H * .35, CX, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(3,0,10,.75)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  return { draw, show: on => cv.classList.toggle('on', on) };
})();
