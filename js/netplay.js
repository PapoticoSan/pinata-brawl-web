'use strict';
/* =====================================================================
   PIÑATA BRAWL · netplay.js — ONLINE de igual a igual (WebRTC), sin servidor propio.
   Las salas se encuentran con un código de 5 dígitos.
   Combate en "lockstep" con retraso de entrada: solo viajan las entradas y
   las dos PCs corren la misma simulación determinista.
   ===================================================================== */
const NET = { pc: null, ch: null, host: false, on: false, me: null, peer: null, n: 0, rx: {}, hashes: {}, rtt: 80, timer: 0, rematch: [false, false], stall: 0, leaveT: 0 };
const NET_ICE = [{ urls: 'stun:stun.l.google.com:19302' }];

function netToast(msg) { $('#toast').textContent = msg; $('#toast').classList.add('on'); toastT = 240; }
function netSend(m) { if (NET.ch && NET.ch.readyState === 'open') NET.ch.send(JSON.stringify(m)); }
function netClose() {
  NET.on = false; clearInterval(NET.timer); netSignalClose();
  const pc = NET.pc, ch = NET.ch; NET.pc = NET.ch = null;
  if (ch) { ch.onclose = ch.onmessage = null; ch.close(); }
  if (pc) { pc.onconnectionstatechange = null; pc.close(); }
  netBox(null);
}
function netExit(msg, quiet) {
  netClose(); if (FT) { $$('#fight .ovl').forEach(o => o.classList.remove('on')); FT = null; }
  if (!msg || quiet) { versusHub(1); if (msg) netToast(msg); return; }
  // pop-up de desconexión: se queda hasta aceptarlo
  const ok = () => { netBox(null); netMenu(); };
  openPanel('ONLINE', [{ label: 'ACEPTAR', act: ok }], ok, {});
  netBox({ title: 'DESCONEXIÓN', text: msg, closeText: 'ACEPTAR', close: ok });
}

/* ---------- Cargador: 4 dulces saltando y LOADING (arte de candy_sheet.png) ---------- */
function candyLoader(k = 1) {
  if (!$('#candycss')) {
    const st = document.createElement('style'); st.id = 'candycss';
    st.textContent = '.candyload{display:grid;grid-template-columns:repeat(4,auto);gap:10px 16px;align-items:end;justify-content:center;padding-top:18px;pointer-events:none}.candyload i{display:block;image-rendering:pixelated;animation:candyHop .9s ease-in-out infinite}.candyload b{grid-column:1/-1;text-align:center;font-size:24px;letter-spacing:6px;color:#fff}@keyframes candyHop{0%,60%,100%{translate:0 0;rotate:0deg}30%{translate:0 -18px;rotate:14deg}}';
    document.head.appendChild(st);
  }
  const box = document.createElement('div'); box.className = 'candyload'; box.style.zoom = k;
  [0, 8, 14, 4].forEach((n, i) => {
    const [x, y, w, h] = CANDY_META[n], c = document.createElement('i');
    c.style.cssText = `width:${w}px;height:${h}px;background:url(assets/candy_sheet.png) -${x}px -${y}px no-repeat;animation-delay:${i * .15}s`;
    box.appendChild(c);
  });
  box.appendChild(document.createElement('b')).textContent = 'LOADING...';
  return box;
}
{ const l = $('#loading'); if (l) { l.style.flexDirection = 'column'; l.appendChild(candyLoader(1.2)); } }

/* ---------- Sala con código de 5 dígitos ----------
   Un servidor público de señalización (MQTT de EMQX) solo presenta a las dos PCs; el combate va directo entre ellas. */
const NET_SIGNAL = 'wss://broker.emqx.io:8084/mqtt';
const netRand = () => Math.random().toString(36).slice(2, 12);
function netGathered(pc) {   // espera a tener las direcciones antes de enviar la oferta
  return new Promise(ok => {
    if (pc.iceGatheringState === 'complete') return ok();
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); });
    setTimeout(ok, 4000);
  });
}
function netPeer() {
  const pc = NET.pc = new RTCPeerConnection({ iceServers: NET_ICE });
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') netExit('NO SE PUDO CONECTAR'); };
  return pc;
}
function netChannel(ch) {
  NET.ch = ch;
  ch.onopen = () => {
    NET.on = true; NET.lastRx = performance.now(); netSignalClose(); netBox(null);
    NET.timer = setInterval(() => netSend({ t: 'ping', at: performance.now() }), 500);
    netToast('¡CONECTADO!'); netLobby();
  };
  ch.onclose = () => netExit('EL RIVAL SE DESCONECTÓ');
  ch.onmessage = e => { try { netMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
}
function netSignalClose() {
  const ws = NET.ws; NET.ws = null; clearInterval(NET.beat); clearTimeout(NET.wait);
  if (ws) { ws.onopen = ws.onclose = ws.onmessage = ws.onerror = null; ws.close(); }
}
/* Los datos de conexión viajan cifrados con una clave derivada del código de la sala */
async function netKey(code) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('r5q:' + code));
  return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function netSeal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  const out = new Uint8Array(12 + data.length); out.set(iv); out.set(data, 12); return out;
}
async function netOpenSeal(key, buf) {
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12))));
}
/* Cliente MQTT mínimo: suscribirse a un tema y publicar mensajes */
function netSignal(topic, onReady, onData, fail) {
  const ws = NET.ws = new WebSocket(NET_SIGNAL, 'mqtt'); ws.binaryType = 'arraybuffer';
  const enc = new TextEncoder(), str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (head, body) => { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); len.push(n ? d | 128 : d); } while (n); ws.send(new Uint8Array([head, ...len, ...body])); };
  const publish = (to, bytes) => { if (ws.readyState === 1) packet(0x30, [...str(to), ...bytes]); };
  const run = fn => Promise.resolve().then(fn).catch(err => { console.error(err); fail('NO SE PUDO CONECTAR'); });
  let pend = new Uint8Array(0);
  ws.onopen = () => packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('r5q' + netRand())]);
  ws.onmessage = e => {
    const add = new Uint8Array(e.data), all = new Uint8Array(pend.length + add.length); all.set(pend); all.set(add, pend.length); pend = all;
    for (;;) {
      let i = 1, n = 0, m = 1, d;
      do { if (i >= pend.length) return; d = pend[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
      if (pend.length < i + n) return;
      const type = pend[0] >> 4, body = pend.slice(i, i + n); pend = pend.slice(i + n);
      if (type === 2) packet(0x82, [0, 1, ...str(topic), 0]);
      else if (type === 9) run(() => onReady(publish));
      else if (type === 3) run(() => onData(body.slice(2 + (body[0] << 8 | body[1])), publish));
    }
  };
  ws.onerror = ws.onclose = () => fail('SIN CONEXIÓN CON EL SERVIDOR DE SALAS');
  NET.beat = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 10000);
}
function netFail(msg) { netClose(); netRoomMenu(); if (msg) netToast(msg); }
function netCreate() {   // anfitrión: abre una sala y espera al rival
  netClose(); NET.host = true;
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 100000).padStart(5, '0'), topic = 'r5q/' + code;
  NET.code = null; netBox({ title: 'CREANDO SALA…', loading: true });
  let busy = false;
  netSignal(topic + '/o', () => { NET.code = code; netBox({ title: 'TU SALA', code, text: 'Dile este código a tu rival', loading: true }); }, async (data, publish) => {
    if (busy) return;
    const key = await netKey(code), m = await netOpenSeal(key, data); busy = true;
    const pc = netPeer(); pc.ondatachannel = e => netChannel(e.channel);
    await pc.setRemoteDescription(m.sdp);
    await pc.setLocalDescription(await pc.createAnswer()); await netGathered(pc);
    publish(topic + '/a/' + m.from, await netSeal(key, { sdp: pc.localDescription }));
  }, netFail);
}
function netJoin(code) {   // invitado: busca la sala por su código
  netClose(); NET.host = false; NET.code = code; netBox({ title: 'BUSCANDO SALA ' + code, loading: true });
  const topic = 'r5q/' + code, me = netRand();
  netSignal(topic + '/a/' + me, async publish => {
    const pc = netPeer(); netChannel(pc.createDataChannel('pb'));
    await pc.setLocalDescription(await pc.createOffer()); await netGathered(pc);
    publish(topic + '/o', await netSeal(await netKey(code), { from: me, sdp: pc.localDescription }));
    NET.wait = setTimeout(() => netFail('NO SE ENCONTRÓ LA SALA'), 12000);
  }, async data => {
    const m = await netOpenSeal(await netKey(code), data);
    clearTimeout(NET.wait); await NET.pc.setRemoteDescription(m.sdp);
    NET.wait = setTimeout(() => netFail('NO SE PUDO CONECTAR'), 15000);
  }, netFail);
}
let NETBOX = null;   // ventana abierta que se maneja también con teclado / mando (opt.keys)
function netBox(opt) {
  let box = $('#netbox'); NETBOX = opt && opt.keys ? opt : null;
  if (!opt) { if (box) box.remove(); return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'netbox';
    box.style.cssText = 'position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(12,3,28,.94);color:#fff;font:28px Bangers,sans-serif;letter-spacing:2px;text-align:center';
    box.addEventListener('keydown', e => e.stopPropagation());
    $('#root').appendChild(box);
  }
  box.innerHTML = '';
  const add = (tag, text, css) => { const el = document.createElement(tag); if (text) el.textContent = text; el.style.cssText = css || ''; box.appendChild(el); return el; };
  const button = (text, fn) => { const b = add('button', text, 'font:26px Bangers,sans-serif;padding:6px 30px;cursor:pointer'); b.onclick = fn; return b; };
  add('div', opt.title, 'font-size:44px;color:#ffe14d');
  if (opt.text) add('div', opt.text);
  if (opt.code) add('div', opt.code, 'font-size:110px;letter-spacing:26px;padding-left:26px;user-select:text;-webkit-user-select:text');
  if (opt.ask) {
    const inp = add('input', '', 'width:360px;font:64px Bangers,monospace;letter-spacing:22px;text-align:center;user-select:text;-webkit-user-select:text');
    inp.inputMode = 'numeric'; inp.maxLength = 5; inp.placeholder = '00000';
    const err = add('div', '', 'color:#ff6b6b;min-height:30px');
    const go = () => { if (inp.value.length === 5) opt.ok(inp.value); else err.textContent = 'EL CÓDIGO TIENE 5 DÍGITOS'; };
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, ''); };
    inp.onkeydown = e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') netFail(''); };
    button('ENTRAR', go);
    setTimeout(() => inp.focus(), 50);
  }
  if (opt.loading) box.appendChild(candyLoader(1.3));
  if (opt.retry) button(opt.retryText || 'REINTENTAR', opt.retry);
  if (!opt.noCancel) button(opt.closeText || 'CANCELAR', opt.close || (() => { netClose(); netRoomMenu(); }));
}
/* Al entrar a ONLINE: primero se comprueba la conexión con el servidor (pantalla de carga).
   Si responde, se sigue; si no, aparece el error con REINTENTAR / VOLVER. */
function netServerCheck(next) {
  let ws = null, over = false; const t0 = performance.now(), wait = f => setTimeout(f, Math.max(0, 900 - (performance.now() - t0)));
  const stop = () => { over = true; clearTimeout(limit); if (ws) { ws.onopen = ws.onerror = ws.onclose = null; try { ws.close(); } catch (e) {} ws = null; } };
  const fail = () => { if (over) return; stop(); wait(() => { SFX.deny(); netBox({ keys: true, title: 'SIN CONEXIÓN', text: 'No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.', retry: () => { SFX.confirm(); netServerCheck(next); }, closeText: 'VOLVER', close: () => { SFX.back(); netBox(null); } }); }); };
  const ok = () => { if (over) return; stop(); wait(() => { netBox(null); next(); }); };
  netBox({ keys: true, title: 'CONECTANDO AL SERVIDOR…', loading: true, closeText: 'CANCELAR', close: () => { SFX.back(); stop(); netBox(null); } });
  const limit = setTimeout(fail, 6000);
  try { ws = new WebSocket(NET_SIGNAL, 'mqtt'); ws.onopen = ok; ws.onerror = fail; ws.onclose = fail; } catch (e) { fail(); }
}
function netMenu() {
  if (!SESSION) return accountMenu();
  netClose();
  openPanel('ONLINE', [
    { label: 'RANKED', desc: 'Próximamente.', dis: true },
    { label: 'CASUAL MATCHES', desc: 'Próximamente.', dis: true },
    { label: 'PRIVATE ROOM', desc: 'Juega con quien tú invites, con un código de 5 dígitos.', act: () => netRoomMenu() },
    { label: 'CUENTA', value: sessionName, desc: 'Cambiar de cuenta.', act: () => { setSession(null); accountMenu(); } },
    { label: 'VOLVER', act: () => versusHub(1) },
  ], () => versusHub(1), { logo: true, sub: 2 });
}
function netRoomMenu() {
  openPanel('PRIVATE ROOM', [
    { label: 'CREAR SALA', desc: 'Obtén un código de 5 dígitos para tu rival.', act: () => netCreate() },
    { label: 'UNIRSE', desc: 'Escribe el código de 5 dígitos que te dieron.', act: () => { netClose(); netBox({ title: 'UNIRSE', ask: true, ok: netJoin }); } },
    { label: 'VOLVER', act: () => netMenu() },
  ], () => netMenu(), { logo: true, sub: 2 });
}
/* Dulces mientras se espera al rival (sala, revancha o conexión lenta) */
setInterval(() => {
  const waiting = NET.on && ((scene === 'panel' && PANEL && PANEL.net && NET.me && (NET.me.ready || NET.me.locked)) || (scene === 'fight' && FT && FT.net && (NET.stall > 30 || NET.rematch[0])));
  const el = $('#netwait');
  if (waiting && !el) { const w = candyLoader(); w.id = 'netwait'; w.style.cssText += ';position:absolute;right:40px;bottom:70px;z-index:55'; $('#root').appendChild(w); }
  else if (!waiting && el) el.remove();
}, 200);

/* ---------- Cuenta (se elige al entrar a ONLINE) ----------
   STEAM: OpenID oficial; la contraseña solo se escribe en la web de Steam. El número de cuenta que vuelve no se
   verifica (haría falta un servidor): sirve para mostrar quién juega, NO para ranked.
   GOOGLE: necesita el ID de cliente OAuth del juego (Google Cloud Console); pegarlo en GOOGLE_CLIENT_ID. */
const GOOGLE_CLIENT_ID = '';
let SESSION = null;
try { SESSION = JSON.parse(localStorage.getItem('pb_session')); } catch (e) {}
function setSession(s) {
  SESSION = s;
  try { if (s && !s.guest) localStorage.setItem('pb_session', JSON.stringify(s)); else localStorage.removeItem('pb_session'); } catch (e) {}
}
const sessionName = () => !SESSION ? '' : SESSION.guest ? 'INVITADO' : SESSION.via + ' · ' + SESSION.name;
/* STEAM: se abre en una ventana aparte encima del juego (la pantalla se oscurece y la música sigue).
   La web de Steam vuelve a steam_return.html, que le pasa la respuesta al juego y se cierra sola.
   Si el navegador bloquea la ventana, se usa el camino de antes (ir a Steam y volver). */
let STEAM_WIN = null, STEAM_STATE = null;
const steamUrl = back => { const ns = 'http://specs.openid.net/auth/2.0'; return 'https://steamcommunity.com/openid/login?' + new URLSearchParams({
  'openid.ns': ns, 'openid.mode': 'checkid_setup', 'openid.return_to': back, 'openid.realm': location.origin,
  'openid.identity': ns + '/identifier_select', 'openid.claimed_id': ns + '/identifier_select' }); };
function steamCheck(qs, state) {   // valida la respuesta de Steam; devuelve true si quedó la sesión iniciada
  const q = new URLSearchParams(qs), m = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(q.get('openid.claimed_id') || '');
  if (!state || q.get('steam') !== state || !m || q.get('openid.mode') !== 'id_res') return false;
  setSession({ via: 'STEAM', name: '…' + m[1].slice(-6), id: m[1] }); return true;
}
function steamLogin() {
  const state = netRand(); STEAM_STATE = state;
  const W = 820, H = 720, x = Math.max(0, (screen.width - W) / 2 | 0), y = Math.max(0, (screen.height - H) / 2 | 0);
  STEAM_WIN = window.open(steamUrl(new URL('steam_return.html', location.href).href + '?steam=' + state), 'pb_steam', 'popup=yes,width=' + W + ',height=' + H + ',left=' + x + ',top=' + y);
  if (!STEAM_WIN) {   // ventana bloqueada: camino de antes
    sessionStorage.setItem('pb_steam', state);
    location.href = steamUrl(location.origin + location.pathname + '?steam=' + state); return;
  }
  const cancel = () => { try { STEAM_WIN && STEAM_WIN.close(); } catch (e) {} STEAM_WIN = null; STEAM_STATE = null; netBox(null); };
  netBox({ keys: true, title: 'INICIAR CON STEAM', text: 'Completa el inicio de sesión en la ventana de Steam.', loading: true, closeText: 'CANCELAR', close: cancel });
  const t = setInterval(() => { if (!STEAM_WIN || STEAM_WIN.closed) { clearInterval(t); if (STEAM_WIN) { STEAM_WIN = null; netBox(null); } } }, 400);   // si cierran la ventana sin entrar
}
addEventListener('message', e => {
  if (!STEAM_WIN || e.source !== STEAM_WIN || !e.data || e.data.t !== 'pb_steam') return;
  const ok = steamCheck(e.data.q, STEAM_STATE); STEAM_WIN = null; STEAM_STATE = null; netBox(null);
  if (ok) { SFX.confirm(); netMenu(); } else netToast('NO SE PUDO INICIAR SESIÓN CON STEAM');
});
const STEAM_BACK = (() => {   // regreso desde la web de Steam
  const q = new URLSearchParams(location.search), state = q.get('steam');
  if (!state) return false;
  const ok = state === sessionStorage.getItem('pb_steam'), m = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(q.get('openid.claimed_id') || '');
  sessionStorage.removeItem('pb_steam'); history.replaceState(null, '', location.pathname);
  if (ok && m && q.get('openid.mode') === 'id_res') setSession({ via: 'STEAM', name: '…' + m[1].slice(-6), id: m[1] });
  return true;
})();
function googleLogin() {
  if (!GOOGLE_CLIENT_ID) { netToast('GOOGLE: FALTA CONFIGURAR EL ID DE CLIENTE DEL JUEGO'); return; }
  netBox({ title: 'INICIAR CON GOOGLE', loading: true });
  const ready = () => {
    if (!$('#netbox')) return;
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: r => {
      const b = r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))));
      setSession({ via: 'GOOGLE', name: d.given_name || d.name || 'JUGADOR' }); netBox(null); netMenu();
    } });
    const slot = document.createElement('div'); $('#netbox').insertBefore(slot, $('#netbox').lastChild);
    const l = $('#netbox .candyload'); if (l) l.remove();
    google.accounts.id.renderButton(slot, { theme: 'filled_black', size: 'large' });
  };
  if (window.google && google.accounts) return ready();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ready;
  s.onerror = () => netFail('NO SE PUDO ABRIR GOOGLE'); document.head.appendChild(s);
}
function accountMenu() {
  netClose();
  openPanel('TU CUENTA', [
    { label: 'INICIAR CON GOOGLE', desc: GOOGLE_CLIENT_ID ? 'Entra con tu cuenta de Google.' : 'Aún falta registrar el juego en Google.', act: googleLogin },
    { label: 'INICIAR CON STEAM', desc: 'Abre la página oficial de Steam y vuelve al juego.', act: steamLogin },
    { label: 'CONTINUAR COMO INVITADO', act: () => { setSession({ guest: true }); netMenu(); } },
    { label: 'VOLVER', act: () => versusHub(1) },
  ], () => versusHub(1), { logo: true, sub: 2 });
}
/* ---------- Sala (máximo 2 personas): pantalla VS → LISTO → elegir personaje → combate ---------- */
const NET_FT = [2, 3, 5, 10];
const netCyc = (arr, cur, d) => arr[(arr.indexOf(cur) + d + arr.length) % arr.length];
const netSendPick = () => netSend({ t: 'pick', pick: NET.me });
const netFirstTo = () => (NET.host ? NET.me.firstTo : NET.peer && NET.peer.firstTo) || 2;
function netLobby() {
  if (!NET.me) NET.me = { id: 'kara', ctrl: 'NORMAL', color: 0 };
  Object.assign(NET.me, { ready: false, locked: false, firstTo: NET.me.firstTo || 2 });
  NET.peer = null; NET.rematch = [false, false]; NET.stage = NET.stage || G.stage;
  netSendPick();
  netRoomScreen(0);
}
function netRoomScreen(idx) {
  const me = NET.me;
  const items = [
    { label: 'LISTO', value: () => (me.ready ? 'SÍ' : 'NO') + ' · RIVAL: ' + (NET.peer && NET.peer.ready ? 'SÍ' : 'NO'), act: () => { me.ready = !me.ready; netSendPick(); netTryPick(); } },
    { label: 'CONTROL', value: () => me.ctrl, adj: () => { me.ctrl = me.ctrl === 'AUTO' ? 'NORMAL' : 'AUTO'; netSendPick(); } },
    { label: 'RONDAS', value: () => 'FIRST TO ' + netFirstTo(), desc: NET.host ? '' : 'Las rondas las elige quien creó la sala.',
      adj: NET.host ? d => { me.firstTo = netCyc(NET_FT, me.firstTo, d); me.ready = false; netSendPick(); } : undefined },
    ...(NET.host ? [{ label: 'ESCENARIO', value: () => (STAGES.find(s => s.id === NET.stage) || STAGES[0]).name, adj: d => { NET.stage = netCyc(STAGES.map(s => s.id), NET.stage, d); } }] : []),
    { label: 'DESCONECTAR', act: () => netExit() },
  ];
  openPanel('SALA', items, () => netExit(), { small: true, top: '440px' });
  PANEL.idx = idx; PANEL.net = 'room'; listRender(PANEL);
  $$('#panel .it').forEach(e => { e.style.fontSize = '26px'; e.style.lineHeight = '1.15'; e.style.padding = '1px 0'; e.style.margin = '0'; });
  netVs();
}
function netVs() {   // fondo: la pantalla VS, todavía sin personajes
  if (!$('#netroomcss')) {
    const st = document.createElement('style'); st.id = 'netroomcss';
    st.textContent = '#panel.netroom{z-index:20;background:none!important;animation:none!important}#panel.netroom h1,#panel.netroom>.bgcycle,#panel.netroom>.rays{display:none!important}#panel.netroom:before,#panel.netroom:after{display:none!important}#panel.netroom .items{background:rgba(8,1,20,.86);border-radius:18px;padding:6px 0;width:560px!important;left:360px!important;right:auto!important}';
    document.head.appendChild(st);
  }
  $('#panel').classList.add('netroom');
  const v = $('#vs'); v.classList.add('on');
  v.querySelector('.l').style.setProperty('--c', '#c8128a'); v.querySelector('.r').style.setProperty('--c', '#1a6fd0');
  v.querySelectorAll('.half img').forEach(i => { i.style.display = 'none'; });
  v.querySelector('.stg').style.display = v.querySelector('.mode').style.display = 'none';
  v.querySelector('.l .nm').textContent = NET.host ? 'TÚ' : 'RIVAL'; v.querySelector('.r .nm').textContent = NET.host ? 'RIVAL' : 'TÚ';
  const info = document.createElement('div'); info.id = 'netinfo';
  info.style.cssText = "position:absolute;left:50%;top:28px;transform:translateX(-50%);z-index:5;white-space:nowrap;font:30px Bangers,'DotGothic16',sans-serif;letter-spacing:3px;color:#fff;background:rgba(8,1,20,.9);border-radius:12px;padding:6px 24px";
  info.textContent = 'SALA ' + (NET.code || '') + ' · 2/2';
  $('#panel').appendChild(info);
}
function netTryPick() {   // el anfitrión decide cuándo pasar a la selección
  if (!NET.host || !NET.me.ready || !NET.peer || !NET.peer.ready) return;
  netSend({ t: 'topick' }); netPickScreen();
}
function netPickScreen() {
  const me = NET.me; me.ready = me.locked = false; if (NET.peer) NET.peer.ready = NET.peer.locked = false;
  const lock = () => { me.locked = !me.locked; netSendPick(); netFaces(); netTryStart(); };
  openPanel('ELIGE TU LUCHADOR', [
    { label: 'TU LUCHADOR', value: () => CHARS[me.id].name, adj: d => { me.id = netCyc(PLAYABLE, me.id, d); me.locked = false; netSendPick(); netFaces(); } },
    { label: 'CONFIRMAR', value: () => (me.locked ? 'SÍ' : 'NO') + ' · RIVAL: ' + (NET.peer && NET.peer.locked ? 'SÍ' : 'NO'), act: lock },
    { label: 'DESCONECTAR', act: () => netExit() },
  ], () => netExit(), { top: '360px' });
  PANEL.net = 'pick'; listRender(PANEL); netFaces();
}
/* Caras para elegir luchador en la sala (J1/J2 marcan lo que tiene cada uno) */
function netFaces() {
  let box = $('#netfaces');
  if (!box) {
    box = document.createElement('div'); box.id = 'netfaces';
    box.style.cssText = 'position:absolute;left:0;right:0;top:165px;z-index:5;display:flex;justify-content:center;gap:16px';
    $('#panel').appendChild(box);
  }
  box.innerHTML = '';
  const mine = NET.host ? 'J1' : 'J2', theirs = NET.host ? 'J2' : 'J1';
  PLAYABLE.forEach(id => {
    const me = NET.me.id === id, foe = NET.peer && NET.peer.id === id, d = document.createElement('div');
    d.dataset.id = id;
    d.style.cssText = `width:128px;cursor:pointer;text-align:center;font:20px Bangers,'DotGothic16',sans-serif;color:#fff;border:4px solid ${me ? '#ffd21a' : foe ? '#3fe0ff' : '#4a2a6a'};border-radius:14px;overflow:hidden;background:#1a0630`;
    const im = document.createElement('img'); im.src = SRCX(CHARS[id].icon); im.style.cssText = 'display:block;width:128px;height:128px;object-fit:cover';
    const name = document.createElement('div'); name.textContent = [me ? mine : '', foe ? theirs : '', CHARS[id].name].filter(Boolean).join(' · '); name.style.cssText = 'white-space:nowrap;font-size:17px;padding:2px 0';
    d.append(im, name);
    d.onpointerdown = e => { e.preventDefault(); ac(); NET.me.id = id; NET.me.locked = false; netSendPick(); SFX.confirm(); listRender(PANEL); netFaces(); };
    box.appendChild(d);
  });
}
/* Al iniciar: comprueba el servidor de salas (solo se usa para el P2P) */
function netBoot(done) {
  show('boot');
  netBox({ title: 'CONECTANDO AL SERVIDOR…', loading: true, noCancel: true });
  let ws = null, over = false; const t0 = performance.now();
  const end = ok => {
    if (over) return; over = true; clearTimeout(limit);
    if (ws) { ws.onopen = ws.onerror = null; ws.close(); }
    setTimeout(() => { netBox(null); done(); if (!ok) netToast('SIN SERVIDOR · EL ONLINE NO ESTÁ DISPONIBLE'); }, Math.max(0, 1200 - (performance.now() - t0)));
  };
  const limit = setTimeout(() => end(false), 6000);
  try { ws = new WebSocket(NET_SIGNAL, 'mqtt'); ws.onopen = () => end(true); ws.onerror = () => end(false); } catch (e) { end(false); }
}
function netTryStart() {
  if (!NET.host || !NET.me.locked || !NET.peer || !NET.peer.locked || !CHARS[NET.peer.id]) return;
  const a = NET.me, b = NET.peer, st = STAGES.find(s => s.id === NET.stage) || STAGES[0];
  const delay = clamp(Math.ceil(NET.rtt / 2 / (1000 / 60)) + 1, 2, 12);
  const cfg = { mode: 'versus', seed: (Math.random() * 2 ** 31) | 0, geo: STAGE_GEO[st.id], reduceFlash: !!SET.reduceFlash, firstTo: NET.me.firstTo,
    p1: { id: a.id, ctrl: a.ctrl, sa: 0, cpu: false, level: 2, color: 0 },
    p2: { id: b.id, ctrl: b.ctrl, sa: 0, cpu: false, level: 2, color: a.id === b.id ? 1 : 0 } };
  const m = { t: 'start', n: NET.n + 1, stage: st.id, delay, cfg };
  netSend(m); netBegin(m);
}
function netBegin(m) {
  NET.n = m.n; NET.rx = {}; NET.hashes = {}; NET.rematch = [false, false]; NET.stall = 0; NET.idle = 0;
  if (NET.me) NET.me.ready = NET.me.locked = false; NET.peer = null;
  G.mode = 'online'; G.stage = m.stage;
  G.p1 = { id: m.cfg.p1.id, ctrl: m.cfg.p1.ctrl, color: m.cfg.p1.color };
  G.p2 = { id: m.cfg.p2.id, ctrl: m.cfg.p2.ctrl, color: m.cfg.p2.color, cpu: false, level: 2 };
  beginSim(m.cfg, null);
  FT.net = { delay: m.delay, local: {}, sent: m.delay };
  netToast('ERES EL JUGADOR ' + (NET.host ? 1 : 2));
}
function netMessage(m) {
  NET.lastRx = performance.now();
  if (m.t === 'ping') netSend({ t: 'pong', at: m.at });
  else if (m.t === 'pong') NET.rtt = performance.now() - m.at;
  else if (m.t === 'i') { if (m.n === NET.n) NET.rx[m.f] = m.v | 0; }
  else if (m.t === 'h') { if (m.n === NET.n) netCheck(m.f, 1, m.h); }
  else if (m.t === 'pick') {
    NET.peer = m.pick;
    if (scene === 'panel' && PANEL && PANEL.net) { listRender(PANEL); if (PANEL.net === 'pick') { netFaces(); netTryStart(); } else netTryPick(); }
  } else if (m.t === 'topick') { if (!NET.host) netPickScreen(); }
  else if (m.t === 'start') { if (!NET.host) netBegin(m); }
  else if (m.t === 'rematch') { NET.rematch[1] = true; netToast('EL RIVAL QUIERE LA REVANCHA'); netTryRematch(); }
  else if (m.t === 'lobby') { if (FT) { $$('#fight .ovl').forEach(o => o.classList.remove('on')); FT = null; } netLobby(); }
}
function netCheck(f, who, h) {   // compara la huella de las dos simulaciones
  const p = NET.hashes[f] || (NET.hashes[f] = []);
  p[who] = h;
  if (p[0] !== undefined && p[1] !== undefined) { if (p[0] !== p[1]) netExit('LAS PARTIDAS SE DESINCRONIZARON'); else delete NET.hashes[f]; }
}

/* ---------- Combate ---------- */
// Devuelve [entrada J1, entrada J2] del siguiente paso, o null si aún no llegó la del rival.
function netInputs(s) {
  const N = FT.net, f = s.frame + 1, ahead = f + N.delay;
  while (N.sent < ahead) {
    const v = FT.view === 'results' ? 0 : rawFightInput(0, false);
    N.local[++N.sent] = v; netSend({ t: 'i', n: NET.n, f: N.sent, v });
  }
  const mine = f <= N.delay ? 0 : N.local[f], theirs = f <= N.delay ? 0 : NET.rx[f];
  if (theirs === undefined) { if (++NET.stall === 90) netToast('ESPERANDO AL RIVAL…'); return null; }
  NET.stall = 0; delete N.local[f]; delete NET.rx[f];
  NET.idle = mine || theirs ? 0 : (NET.idle || 0) + 1;
  return NET.host ? [mine, theirs] : [theirs, mine];
}
function netAfterStep(s) {
  if (s.frame % 120) return;
  const h = s.hash(); netSend({ t: 'h', n: NET.n, f: s.frame, h }); netCheck(s.frame, 0, h);
}
/* Sin actividad o con mala conexión: ofrecer salir. Sin noticias del rival: desconexión. */
setInterval(() => {
  const quietFor = NET.on ? performance.now() - NET.lastRx : 0;
  if (quietFor > 12000) { netExit('SE PERDIÓ LA CONEXIÓN CON EL RIVAL'); return; }
  const inFight = NET.on && scene === 'fight' && FT && FT.net && !FT.view;
  const bad = inFight && (quietFor > 2500 || NET.stall > 90), idle = inFight && NET.idle > 600;
  let el = $('#netleave');
  if (!bad && !idle) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'netleave';
    el.style.cssText = "position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:56;white-space:nowrap;font:30px Bangers,'DotGothic16',sans-serif;letter-spacing:2px;color:#fff;background:rgba(12,3,28,.9);border:3px solid #ffd21a;border-radius:14px;padding:10px 28px;text-align:center;pointer-events:none";
    $('#root').appendChild(el);
  }
  const text = (bad ? 'MALA CONEXIÓN' : 'NADIE SE MUEVE') + ' · PRESIONA PAUSA (ESC) PARA SALIR';
  if (el.textContent !== text) el.textContent = text;
}, 250);
function netEscape() {   // sin pausa en línea: pulsar dos veces para salir
  if ($('#netleave') || (NET.leaveT && performance.now() - NET.leaveT < 2500)) { NET.leaveT = 0; netExit('SALISTE DE LA PARTIDA', true); return; }
  NET.leaveT = performance.now(); netToast('PULSA OTRA VEZ PARA ABANDONAR');
}
function netTryRematch() {
  if (!NET.host || !NET.rematch[0] || !NET.rematch[1] || !FT) return;
  const cfg = Object.assign({}, FT.cfg, { seed: (Math.random() * 2 ** 31) | 0 });
  const m = { t: 'start', n: NET.n + 1, stage: G.stage, delay: FT.net.delay, cfg };
  netSend(m); netBegin(m);
}
function netResultItems() {
  return [
    { label: 'REVANCHA', act: () => { NET.rematch[0] = true; netSend({ t: 'rematch' }); netToast('ESPERANDO AL RIVAL…'); netTryRematch(); } },
    { label: 'CAMBIAR LUCHADOR', act: () => { netSend({ t: 'lobby' }); FT = null; netLobby(); } },
    { label: 'DESCONECTAR', act: () => netExit() },
  ];
}
