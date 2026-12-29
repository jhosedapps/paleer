/* Estudio de grabación (#/revisar/estudio): grabar los guiones de data/estudio.json, pedazo por pedazo, oírlos y guardarlos.
   Solo se abre desde el panel (js/revisar.js) y se baja cuando se usa. La base está en herramientas/estudio.sql.
   Se graba sin los filtros del navegador y se guarda siempre el original. Para oírlo limpio o unido se arregla al vuelo
   (js/sonido.js), con el mismo código que arma el archivo que se publica (herramientas/estudio-armar.mjs).
   Una grabación sin guardar queda en el celular (IndexedDB `paleer-estudio`): ni cerrar la página ni quedarse sin señal la pierde. */
import { $, $$, esc, plural, toast, store } from './util.js';
import { icono } from './iconos.js';
import * as nube from './nube.js';
import { HZ, arreglar, unir, pausa, FONDO, MARGEN, NIVEL_FONDO } from './sonido.js';

const MAXIMO = 240, KBPS = 160000, RITMO = { lento: ['Despacio', 118], normal: ['Ritmo normal', 145], rapido: ['Rápido', 172] };
const FORMATOS = [['audio/webm;codecs=opus', 'webm'], ['audio/mp4', 'm4a'], ['audio/ogg;codecs=opus', 'ogg']];
let view, guion = null, tomas = null, voces = null, vez = 0, filtro = '', paso = null;
const audios = new Map(); // las que ya se bajaron en esta visita
const fallo = e => { console.warn('estudio', e); toast(e?.status ? e.message : 'No se pudo. Revisa tu conexión'); };
const min = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const limpio = t => t.replace(/ \/ /g, ' ').replace(/\*/g, '');
const palabras = t => (limpio(t).match(/[\p{L}\p{N}]+/gu) || []).length;
const marcado = t => esc(t).replace(/ \/ /g, ' <i class="epau" role="img" aria-label="pausa"></i> ').replace(/\*(.+?)\*/g, '<em>$1</em>');
const de = l => tomas.filter(t => t.linea === l), lista = l => tomas.some(t => t.linea === l.id);
const deGuion = id => guion.guiones.find(g => g.id === id);

/* ---------- lo que está sin guardar, en el celular ---------- */
let base;
const abrirBase = () => base ||= new Promise((ok, no) => {
  const r = indexedDB.open('paleer-estudio', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('sueltas'); r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; no(r.error); };
});
const suelta = async (modo, f) => { const t = (await abrirBase()).transaction('sueltas', modo), r = f(t.objectStore('sueltas')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onabort = t.onerror = () => no(t.error); }); };
const leerSuelta = l => suelta('readonly', s => s.get(l)), ponerSuelta = (l, d) => suelta('readwrite', s => s.put(d, l)), quitarSuelta = l => suelta('readwrite', s => s.delete(l)), idsSueltas = () => suelta('readonly', s => s.getAllKeys());

/* ---------- micrófono ---------- */
let mic = null; // { flujo, ctx, oido }
export function soltarMic() { if (!mic) return; mic.flujo.getTracks().forEach(t => t.stop()); mic.ctx.close().catch(() => {}); mic = null; }
async function abrirMic(otro) {
  if (mic && !otro && mic.flujo.getAudioTracks()[0].readyState === 'live') { await mic.ctx.resume(); return mic; }
  soltarMic();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Object.assign(new Error(), { name: 'SinGrabadora' });
  const id = store.get('estudioMic', ''), quiero = { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: id ? { ...quiero, deviceId: { ideal: id } } : quiero });
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), oido = ctx.createAnalyser();
  oido.fftSize = 2048; ctx.createMediaStreamSource(flujo).connect(oido); await ctx.resume();
  return mic = { flujo, ctx, oido };
}
const porqueMic = e => ({
  NotAllowedError: 'No hay permiso para usar el micrófono. Toca el candado junto a la dirección, permite el micrófono e intenta otra vez.',
  NotFoundError: 'No encontramos ningún micrófono. Si es de cable, desconéctalo y vuelve a conectarlo.',
  NotReadableError: 'Otra aplicación está usando el micrófono. Ciérrala e intenta otra vez.',
  SinGrabadora: 'Aquí no se puede grabar. Abre leer.beltec.me en Chrome.'
}[e?.name] || 'No se pudo abrir el micrófono. Intenta otra vez.');

/* La barrita: qué tan fuerte está llegando la voz en este momento */
function barrita(caja) {
  const m = mic, d = new Float32Array(m.oido.fftSize), i = caja.querySelector('i'), t = caja.querySelector('small'); let sube = 0, alto = -90, cambio = 0, tope = 0; // el aviso de «muy fuerte» se queda un momento, para alcanzar a leerlo
  const cuadro = () => {
    if (!caja.isConnected || mic !== m) return;
    m.oido.getFloatTimeDomainData(d); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x));
    const db = 20 * Math.log10(p || 1e-5); sube = Math.max((db + 60) / 60, sube - .02); alto = Math.max(db, alto - .4); if (db > -1) tope = Date.now();
    i.style.width = Math.max(0, Math.min(100, sube * 100)) + '%';
    const n = Date.now() - tope < 1500 ? 'mucho' : alto > -28 ? 'bien' : 'poco';
    if (n !== caja.dataset.n && Date.now() - cambio > 250) { caja.dataset.n = n; cambio = Date.now(); t.textContent = { mucho: 'Muy fuerte: aléjate un poco', bien: 'Se oye bien', poco: 'Casi no se oye' }[n]; }
    requestAnimationFrame(cuadro);
  };
  cuadro();
}
const BARRA = '<div class="evol" data-n="poco"><div><i></i></div><small>Casi no se oye</small></div>';

/* Graba hasta que se llama a parar(). Si el micrófono se desconecta, entrega lo que alcanzó y lo dice. */
function grabadora() {
  const [tipo, ext] = FORMATOS.find(([t]) => MediaRecorder.isTypeSupported(t)) || ['', 'webm'], pista = mic.flujo.getAudioTracks()[0];
  const g = new MediaRecorder(mic.flujo, { ...(tipo && { mimeType: tipo }), audioBitsPerSecond: KBPS }), partes = []; let cortada = false;
  const fin = () => { cortada = true; if (g.state !== 'inactive') g.stop(); };
  pista.addEventListener('ended', fin);
  const listo = new Promise((ok, no) => {
    g.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
    g.onerror = e => no(e.error || new Error('grabadora'));
    g.onstop = () => { pista.removeEventListener('ended', fin); ok({ blob: new Blob(partes, { type: (g.mimeType || tipo).split(';')[0] || 'audio/webm' }), ext, cortada }); };
  });
  g.start(1000);
  return { listo, parar: () => { if (g.state !== 'inactive') g.stop(); } };
}

/* ---------- medir ---------- */
/* Trozos de 20 ms. El ruido es lo que suena en los momentos callados; la voz, lo que sobresale de ahí. */
export function medir(x, hz) {
  const n = Math.round(hz * .02), db = []; let pico = 0, tope = 0;
  for (let i = 0; i + n <= x.length; i += n) {
    let s = 0; for (let j = i; j < i + n; j++) { const v = Math.abs(x[j]); s += v * v; if (v > pico) pico = v; if (v > .985) tope++; }
    db.push(10 * Math.log10(s / n + 1e-9));
  }
  const orden = [...db].sort((a, b) => a - b), q = p => orden[Math.floor(p * (orden.length - 1))] ?? -90;
  const ruido = q(.08), alto = q(.95), corte = Math.max(ruido + 9, alto - 28), con = db.map((d, i) => d > corte ? i : -1).filter(i => i >= 0);
  const voz = con.length ? 10 * Math.log10(con.reduce((a, i) => a + 10 ** (db[i] / 10), 0) / con.length) : -90;
  const dur = x.length / hz, a = (con[0] ?? 0) * .02, b = ((con.at(-1) ?? 0) + 1) * .02, r1 = v => Math.round(v * 10) / 10;
  const ondas = Array.from({ length: 90 }, (_, k) => { let p = 0; const s = x.length / 90; for (let j = Math.floor(k * s); j < (k + 1) * s && j < x.length; j++) p = Math.max(p, Math.abs(x[j])); return Math.round(p * 100) / 100; });
  return { dur: r1(dur), hubo: con.length > 8 && alto - ruido > 10, voz: r1(voz), ruido: r1(ruido), pico: r1(20 * Math.log10(pico || 1e-5)), satura: tope > hz / 4000, ini: r1(a), fin: r1(dur - b), habla: r1(b - a), ondas };
}
async function medirBlob(blob) {
  return medir(await muestras(blob), HZ);
}
async function muestras(blob) { // decodifica y deja todo a HZ
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, HZ);
  return (await ctx.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
}
function aWav(x) {
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}
/* Qué decirle a quien graba. Mide sonido y velocidad; si quedó con emoción, eso lo juzga la persona al oírse. */
export function consejos(m, l) {
  if (!m.hubo && m.ruido > -50) return [['mal', 'Hay tanto ruido que tu voz casi no se distingue. Busca un cuarto más callado y acércate al micrófono.']];
  if (!m.hubo) return [['mal', 'No se oyó tu voz. Mira que el micrófono esté conectado y acércate.']];
  const c = [], limpia = m.voz - m.ruido;
  if (m.satura) c.push(['mal', 'Sonó tan fuerte que se dañó el sonido. Aléjate un poco y repítela.']);
  else if (m.voz < -42) c.push(['ojo', 'Quedó muy bajita. Acércate a una cuarta del micrófono.']);
  if (limpia < 18) c.push(['ojo', 'Hay bastante ruido de fondo. Apaga el ventilador o busca un cuarto más callado.']);
  if (l && m.ini < .06) c.push(['ojo', 'Empezaste muy rápido y pudo cortarse el comienzo. Espera medio segundo.']);
  if (l && m.fin < .06) c.push(['ojo', 'Pudo cortarse el final. Espera medio segundo antes de terminar.']);
  const n = l && palabras(l.t);
  if (n >= 15) {
    const v = n / m.habla * 60, [t, meta] = RITMO[l.r];
    if (v > meta * 1.3) c.push(['ojo', `Vas rápido para esta parte (${t.toLowerCase()}). Dale más aire a las pausas.`]);
    else if (v < meta * .65) c.push(['ojo', 'Quedó muy lenta. Puedes soltarla un poco.']);
  }
  return c.length ? c : [['ok', l ? 'Se oye limpia y con buen volumen.' : 'Tu micrófono está listo: se oye limpio y con buen volumen.']];
}
const LISTA = c => `<ul class="econ">${c.map(([k, t]) => `<li class="${k}">${icono(k === 'ok' ? 'check' : 'aviso')}${esc(t)}</li>`).join('')}</ul>`;

/* ---------- oír ---------- */
let sonando = null;
export function callar() { if (sonando) { sonando.pause(); sonando = null; } }
const reproductor = (m, t) => `<div class="eoir"><button type="button" data-oir aria-label="Oír ${esc(t)}">${icono('play')}</button><div class="eond" data-ir>${(m.ondas || []).map(o => `<i style="height:${Math.max(6, Math.round(Math.sqrt(o) * 100))}%"></i>`).join('')}</div><small>${min(m.dur || 0)}</small><button type="button" class="elim" data-lim aria-pressed="false">Oír limpio</button></div>`;
function conectar(caja, traer) {
  const b = caja.querySelector('[data-oir]'), lim = caja.querySelector('[data-lim]'), on = caja.querySelector('[data-ir]'), bar = [...on.children], hechos = {}; let a = null, limpia = false;
  const largo = () => Number.isFinite(a?.duration) ? a.duration : 1;
  const pinta = () => { const k = a ? a.currentTime / largo() * bar.length : 0; bar.forEach((x, i) => x.classList.toggle('ya', i < k)); if (a && !a.paused && caja.isConnected) requestAnimationFrame(pinta); };
  const estado = () => { b.innerHTML = icono(a && !a.paused ? 'pausa' : 'play'); pinta(); };
  // las dos versiones, la original y la limpia; siempre en WAV, que deja saltar a cualquier parte
  const version = async () => {
    const k = limpia ? 'limpia' : 'original'; if (hechos[k]) return hechos[k];
    const x = await (hechos.x ||= traer().then(muestras).catch(e => { hechos.x = null; throw e; })), n = new Audio(URL.createObjectURL(aWav(limpia ? await arreglar(x) : x)));
    n.onplay = n.onpause = estado; n.onended = () => { n.currentTime = 0; estado(); };
    await new Promise((ok, no) => { n.onloadedmetadata = ok; n.onerror = no; }); return hechos[k] = n;
  };
  const tocar = async (parte) => {
    if (a && !a.paused && parte == null) { a.pause(); return; }
    b.disabled = lim.disabled = true;
    try {
      const n = await version(); if (!caja.isConnected) return;
      const p = parte ?? (a && a !== n ? a.currentTime / largo() : null);
      if (sonando !== n) callar(); a = sonando = n; if (p != null) a.currentTime = p * largo(); await a.play();
    } catch (e) { fallo(e); }
    b.disabled = lim.disabled = false;
  };
  b.onclick = () => tocar();
  lim.onclick = () => { limpia = !limpia; lim.setAttribute('aria-pressed', limpia); tocar(a ? a.currentTime / largo() : 0); };
  on.onclick = e => { const r = on.getBoundingClientRect(); tocar((e.clientX - r.left) / r.width); };
}
const bajar = async t => { if (!audios.has(t.id)) audios.set(t.id, await nube.bajarArchivo('estudio', t.archivo)); return audios.get(t.id); };

/* ---------- pantallas ---------- */
/* Fuera del estudio, o con el celular en otra cosa, el micrófono se apaga. Lo que se estaba grabando se conserva. */
function salir() { paso?.(); callar(); soltarMic(); }
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/revisar/estudio')) salir(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) salir(); });

export async function vEstudio(v, [gid, n] = []) {
  view = v; const yo = ++vez; paso?.(); callar();
  if (!guion) { const r = await fetch('data/estudio.json'); if (!r.ok) throw new Error('red'); guion = await r.json(); }
  if (!tomas || !voces || !gid) [tomas, voces] = await Promise.all([nube.rpc('rev_tomas'), nube.rpc('rev_guiones_voz')]);
  const sueltas = new Set(await idsSueltas().catch(() => []));
  if (yo !== vez) return;
  if (gid === 'microfono') return vMic();
  if (gid === 'limpiar') return vLimpiar();
  const g = deGuion(gid); if (!g) return vInicio(sueltas);
  soltarSiCambia(gid);
  if (n === 'todo' && g.lineas.some(lista) && g.id !== 'voces') return vTodo(g);
  const l = /^\d+$/.test(n || '') && g.lineas[n - 1];
  l ? await vLinea(g, +n - 1, yo) : vGuion(g, sueltas);
}
let ultimo = ''; const soltarSiCambia = gid => { if (gid !== ultimo) { ultimo = gid; filtro = ''; } };
const volver = (a, t) => `<a class="btn back" href="#/revisar${a}">← ${t}</a>`;
const barra = (h, t) => `<div class="pbar"><i style="width:${h / t * 100}%"></i></div>`;

function vInicio(sueltas) {
  const p = store.get('estudioPrueba', null), falta = guion.guiones.flatMap(g => g.lineas).filter(l => sueltas.has(l.id)).length;
  view.innerHTML = `<div class="wrap esc est1">${volver('', 'Panel')}<h1>Estudio de grabación</h1><p class="meta">Tú pones la voz. Va de a un pedazo: lo grabas, lo oyes y lo repites hasta que te guste.</p>
    <a class="escf revn" href="#/revisar/estudio/microfono">${icono('micro')}<span><b>${p ? 'Volver a probar el micrófono' : 'Primero, prueba tu micrófono'}</b><small>${p ? esc(p.ok ? 'La última vez se oyó bien' : 'La última vez hubo algo por mejorar') : 'Toma medio minuto'}</small></span>${icono('siguiente')}</a>
    ${falta ? `<section class="escav cambios"><b>${plural(falta, 'grabación', 'grabaciones')} sin guardar</b><p>Están solo en este celular. Ábrelas donde dice «Sin guardar».</p></section>` : ''}
    <a class="escf revn" href="#/revisar/estudio/limpiar">${icono('audifonos')}<span><b>Limpiar un audio</b><small>Una nota de voz u otra grabación</small></span>${icono('siguiente')}</a>
    <h2>Guiones</h2><div class="escl">${guion.guiones.map(g => { const h = g.lineas.filter(lista).length, s = g.lineas.some(l => sueltas.has(l.id)); return `<a class="escf revn egui" href="#/revisar/estudio/${g.id}">${icono(h === g.lineas.length ? 'check' : g.id === 'voces' ? 'mascara' : 'libro')}<span><b>${esc(g.t)}</b><small>${h} de ${g.lineas.length} grabados${s ? ' · <em>Sin guardar</em>' : voces[g.id]?.lista ? ' · <em>Listo para publicar</em>' : ''}</small>${barra(h, g.lineas.length)}</span>${icono('siguiente')}</a>`; }).join('')}</div>
    <details class="setsec"><summary><b>Para que suene bien</b></summary><ul class="crreq"><li>Un cuarto con cama, cortinas o ropa: el sonido rebota menos.</li><li>El celular a una cuarta de la boca y un poco de lado, para que no se oiga el aire.</li><li>Modo avión no: las grabaciones se guardan por internet. Mejor «No molestar».</li><li>Graba el mismo personaje de corrido, para que la voz no cambie.</li><li>Si te equivocas, no pares: respira y repite la frase, o graba otra vez ese pedazo.</li></ul></details>
    <p class="meta">Todo queda privado. Nada sale en Pa'leer hasta que tú digas.</p></div>`;
}
function vGuion(g, sueltas) {
  const quienes = [...new Set(g.lineas.map(l => l.q))]; if (!quienes.includes(filtro)) filtro = '';
  const l = g.lineas.map((x, i) => [x, i]).filter(([x]) => !filtro || x.q === filtro), h = g.lineas.filter(lista).length, sigue = l.find(([x]) => !lista(x)) || l[0];
  view.innerHTML = `<div class="wrap esc est1">${volver('/estudio', 'Estudio')}<h1>${esc(g.t)}</h1><p class="meta">${esc(g.intro)}</p>${barra(h, g.lineas.length)}<p class="meta">${h} de ${g.lineas.length} grabados</p>
    <a class="btn pri egr" href="#/revisar/estudio/${g.id}/${sigue[1] + 1}">${icono('micro')} ${!h ? 'Empezar a grabar' : lista(sigue[0]) ? 'Repasar los pedazos' : 'Seguir grabando'}</a>
    ${h && g.id !== 'voces' ? `<a class="btn egr" href="#/revisar/estudio/${g.id}/todo">${icono('audifonos')} ${h < g.lineas.length ? 'Oír cómo va' : 'Oír completo'}</a>` : ''}
    ${quienes.length > 1 && g.id !== 'voces' ? `<div class="filt">${['', ...quienes].map(q => `<button data-q="${q}" class="${q === filtro ? 'on' : ''}">${q ? esc(guion.voces[q].n) : 'Todos'}</button>`).join('')}</div>` : ''}
    <ol class="elin">${l.map(([x, i]) => `<li><a href="#/revisar/estudio/${g.id}/${i + 1}" class="vz-${x.q}">${lista(x) ? icono('check') : `<b>${i + 1}</b>`}<span><small><b>${esc(guion.voces[x.q].n)}</b>${sueltas.has(x.id) ? ' · <em>Sin guardar</em>' : ''}</small>${esc(limpio(x.t))}</span></a></li>`).join('')}</ol></div>`;
  view.querySelector('.filt')?.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { filtro = b.dataset.q; vGuion(g, sueltas); } });
}

/* Si cambia una grabación, el guion deja de estar listo: lo que oyó completo ya no es lo mismo */
async function cambio(g) { const v = voces[g.id]; if (v?.lista) { v.lista = null; await nube.rpc('rev_guion_voz', { p_guion: g.id, p_ajustes: v.ajustes, p_lista: false }); } }

/* ---------- oír todo unido ---------- */
/* Suena pedazo por pedazo, arreglando el siguiente mientras tanto: así empieza rápido y no llena la memoria del celular */
function vTodo(g) {
  const yo = vez, vivo = () => yo === vez, v = voces[g.id] ||= { ajustes: {}, lista: null }, aj = v.ajustes, l = g.lineas.filter(lista), falta = g.lineas.length - l.length;
  view.innerHTML = `<div class="wrap esc est1">${volver('/estudio/' + g.id, esc(g.t))}<h1>${falta ? 'Así va' : 'Así queda'}</h1><p class="meta">Con el ruido limpio, el volumen parejo y las pausas puestas.${falta ? ` ${falta === 1 ? 'Falta 1 pedazo' : `Faltan ${falta} pedazos`} por grabar, y aquí se ${falta === 1 ? 'salta' : 'saltan'}.` : ''}</p>
    <div class="etod"><p class="equi" id="eQ"></p><p class="etxt" id="eT"></p><div class="row"><button data-a="-1" aria-label="Pedazo anterior">${icono('atras')}</button><button class="pri" data-a="0">${icono('play')} Oír</button><button data-a="1" aria-label="Pedazo siguiente">${icono('siguiente')}</button><small class="meta" id="eN"></small></div></div>
    <section class="setsec"><h3>Pausas</h3><div class="filt" data-op="pausas">${[['corta', 'Cortas'], ['normal', 'Normales'], ['larga', 'Largas']].map(o => opcion(o, aj.pausas || 'normal')).join('')}</div>
      ${g.obra ? `<h3>Sonido de fondo</h3><div class="filt" data-op="fondo">${[['', 'Ninguno'], ['lluvia', 'Lluvia'], ['bosque', 'Bosque'], ['fuego', 'Fuego']].map(o => opcion(o, aj.fondo || '')).join('')}</div>
      <div class="filt" data-op="nivel"${aj.fondo ? '' : ' hidden'}>${[['suave', 'Suave'], ['medio', 'Más presente']].map(o => opcion(o, aj.nivel || 'suave')).join('')}</div>` : ''}</section>
    <button class="egr" id="eBajar">Descargar audio</button>
    <div id="eL"></div></div>`;
  let ac = null, i = 0, n = 0, fuente = null, fondo = null, luego = 0, pausado = false; const listos = new Map();
  const boton = view.querySelector('[data-a="0"]');
  const pintar = () => { const x = l[i]; $('#eQ').textContent = guion.voces[x.q].n; $('#eQ').className = 'equi vz-' + x.q; $('#eT').innerHTML = marcado(x.t); $('#eT').classList.toggle('largo', palabras(x.t) > 30); $('#eN').textContent = `${i + 1} de ${l.length}`; boton.innerHTML = fuente && !pausado ? `${icono('pausa')} Pausar` : `${icono('play')} Oír`; };
  const lista1 = () => {
    $('#eL').innerHTML = falta || !(g.obra || g.cuento) ? '' : v.lista ? `<section class="escav aprobada"><b>Listo para publicar</b><p>Dile a Claude: «publica ${esc(g.t)}». Cuando salga, tu voz sonará ${g.cuento ? 'en Kids, al tocar «Léemelo»' : 'en el libro, al tocar los audífonos'}.</p><button data-l="">Todavía no</button></section>` : `<button class="pri egr" data-l="1">${icono('check')} Me gusta: está listo</button><p class="meta">Marcarlo no lo publica. Solo avisa que ya lo revisaste.</p>`;
    const b = view.querySelector('[data-l]'); if (b) b.onclick = async () => { b.disabled = true; try { await guardarV(!!b.dataset.l); if (vivo()) lista1(); } catch (e) { b.disabled = false; fallo(e); } };
  };
  const guardarV = async si => { await nube.rpc('rev_guion_voz', { p_guion: g.id, p_ajustes: aj, p_lista: si }); v.lista = si ? new Date().toISOString() : null; };
  const pieza = k => {
    const t = tomas.find(t => t.linea === l[k].id && t.elegida); if (!t) throw new Error('sin toma');
    if (!listos.has(k)) listos.set(k, bajar(t).then(muestras).then(arreglar).catch(e => { listos.delete(k); throw e; }));
    for (const x of listos.keys()) if (x < k - 1 || x > k + 2) listos.delete(x);
    return listos.get(k);
  };
  const parar = () => { n++; if (fuente) { fuente.onended = null; try { fuente.stop(); } catch {} } fuente = null; if (fondo) { try { fondo.stop(); } catch {} fondo = null; } pausado = false; if (sonando === yoSueno) sonando = null; if (vivo()) { boton.disabled = false; pintar(); } };
  const yoSueno = { pause: () => { parar(); ac?.close().catch(() => {}); ac = null; } };
  async function ponerFondo() {
    if (fondo) { try { fondo.stop(); } catch {} fondo = null; } if (!g.obra || !aj.fondo) return;
    const mio = n, id = aj.fondo, r = await fetch(`data/sonidos/${id}.mp3`); if (!r.ok) throw new Error('red');
    const b = await ac.decodeAudioData(await r.arrayBuffer()); if (mio !== n || aj.fondo !== id || !ac) return;
    const f = ac.createBufferSource(), v1 = ac.createGain(); f.buffer = b; f.loop = true; f.loopStart = MARGEN; f.loopEnd = MARGEN + FONDO[id]; v1.gain.setValueAtTime(0, ac.currentTime); v1.gain.linearRampToValueAtTime(NIVEL_FONDO[aj.nivel || 'suave'], ac.currentTime + 1.5);
    f.connect(v1).connect(ac.destination); f.start(0, MARGEN); fondo?.stop(); fondo = f;
  }
  async function tocar(k, primero) {
    const mio = n; i = k; boton.disabled = primero;
    if (primero) { boton.textContent = 'Preparando…'; ponerFondo().catch(fallo); }
    const x = await pieza(k); if (mio !== n || !ac) return;
    const b = ac.createBuffer(1, x.length, HZ); b.getChannelData(0).set(x);
    const f = ac.createBufferSource(), cuando = Math.max(ac.currentTime + .03, luego); f.buffer = b; f.connect(ac.destination); f.start(cuando); fuente = f;
    luego = cuando + b.duration + pausa(l[k], l[k + 1], aj.pausas); boton.disabled = false; pintar();
    if (l[k + 1]) pieza(k + 1).catch(() => {});
    f.onended = () => { if (mio !== n) return; if (l[k + 1]) tocar(k + 1).catch(e => { parar(); fallo(e); }); else { i = 0; parar(); } };
  }
  const empezar = k => { parar(); if (sonando !== yoSueno) callar(); sonando = yoSueno; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); luego = 0; const mio = n; tocar(k, true).catch(e => { if (mio === n) { parar(); fallo(e); } }); };
  view.querySelector('.etod').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (a == null) return;
    if (a !== '0') { const k = Math.max(0, Math.min(l.length - 1, i + +a)); if (fuente && !pausado) empezar(k); else { parar(); i = k; pintar(); } return; }
    if (!fuente) empezar(i); else { pausado = !pausado; pausado ? ac.suspend() : ac.resume(); pintar(); }
  };
  view.querySelector('.setsec').onclick = async e => {
    const b = e.target.closest('[data-v]'), op = b?.closest('[data-op]').dataset.op; if (!b) return;
    aj[op] = b.dataset.v; $$('button', b.parentNode).forEach(x => x.classList.toggle('on', x === b));
    if (op !== 'pausas') { const nv = view.querySelector('[data-op="nivel"]'); nv.hidden = !aj.fondo; if (fuente) ponerFondo().catch(fallo); }
    try { await guardarV(false); if (vivo()) lista1(); } catch (x) { fallo(x); }
  };
  $('#eBajar').onclick = async e => {
    const b = e.currentTarget, poner = t => { b.textContent = t; }; b.disabled = true;
    try {
      const piezas = [];
      for (const [k, x] of l.entries()) {
        poner(`Preparando ${k + 1} de ${l.length}…`);
        const t = tomas.find(t => t.linea === x.id && t.elegida); if (!t) throw new Error('sin toma');
        piezas.push({ x: await arreglar(await muestras(await bajar(t))), l: x }); if (!vivo()) return;
      }
      let f = null;
      if (g.obra && aj.fondo) {
        const r = await fetch(`data/sonidos/${aj.fondo}.mp3`); if (!r.ok) throw new Error('red');
        f = { x: await muestras(await r.blob()), dura: FONDO[aj.fondo], nivel: NIVEL_FONDO[aj.nivel || 'suave'] };
      }
      bajarWav(unir(piezas, { ritmo: aj.pausas, fondo: f }).x, `paleer-${g.id}.wav`);
    } catch (er) { fallo(er); }
    if (vivo()) { b.disabled = false; poner('Descargar audio'); }
  };
  pintar(); lista1();
}

function bajarWav(x, nombre) {
  const u = URL.createObjectURL(aWav(x)), a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/* ---------- limpiar un audio de afuera: todo pasa en el celular, no se sube ---------- */
const LARGO = 600; // segundos: más que eso puede dejar sin memoria a un celular
function vLimpiar() {
  const yo = vez, vivo = () => yo === vez;
  view.innerHTML = `<div class="wrap esc est1">${volver('/estudio', 'Estudio')}<h1>Limpiar un audio</h1><p class="meta">Escoge una nota de voz o una grabación. Le quito el ruido, emparejo el volumen y recorto el silencio de las puntas. No se sube a ninguna parte.</p>
    <label class="revm">Tu audio <input type="file" accept="audio/*,video/*,.opus,.ogg,.m4a"></label><div id="eSale" role="status"></div></div>`;
  const sale = $('#eSale'), campo = view.querySelector('input[type="file"]');
  campo.onchange = async () => {
    const f = campo.files[0]; if (!f) return; callar(); campo.disabled = true; sale.innerHTML = '<p class="meta">Limpiando… puede tardar un momento.</p>';
    try {
      const x = await muestras(f); if (!vivo()) return;
      if (x.length > LARGO * HZ) sale.innerHTML = '<p class="ferr" role="alert">Dura más de 10 minutos. Pártelo y súbelo por partes.</p>';
      else {
        const y = await arreglar(x); if (!vivo()) return;
        const u = aWav(y);
        sale.innerHTML = `<p><b>Listo</b></p><audio controls style="width:100%" src="${URL.createObjectURL(u)}"></audio><button class="pri egr" type="button">Descargar</button>`;
        sale.querySelector('button').onclick = () => bajarWav(y, `${f.name.replace(/\.[^.]+$/, '')}-limpio.wav`);
      }
    } catch (e) { console.warn('limpiar', e); if (vivo()) sale.innerHTML = '<p class="ferr" role="alert">No pude abrir ese audio. Prueba con otro formato (MP3, M4A, OGG o WAV).</p>'; }
    campo.disabled = false; campo.value = '';
  };
}
const opcion = ([k, t], ya) => `<button data-v="${k}" class="${k === ya ? 'on' : ''}">${t}</button>`;

/* ---------- un pedazo ---------- */
async function vLinea(g, i, yo) {
  const l = g.lineas[i], voz = guion.voces[l.q], van = g.lineas.map((x, k) => k).filter(k => !filtro || g.lineas[k].q === filtro), k = van.indexOf(i);
  const ant = van[k - 1], sig = van[k + 1], ir = n => n == null ? `#/revisar/estudio/${g.id}` : `#/revisar/estudio/${g.id}/${n + 1}`;
  const muestra = g.id !== 'voces' && deGuion('voces').lineas.find(x => x.q === l.q), tm = muestra && tomas.find(t => t.linea === muestra.id && t.elegida);
  let nueva = await leerSuelta(l.id).catch(() => null); if (yo !== vez) return;
  view.innerHTML = `<div class="wrap esc est1 vz-${l.q}"><div class="ecab"><a class="btn back" href="${ir()}">← ${esc(g.t)}</a><small>${k < 0 ? i + 1 : k + 1} de ${k < 0 ? g.lineas.length : van.length}</small></div>
    <div class="edir"><b class="equi">${esc(voz.n)}</b><span class="est">${RITMO[l.r][0]}</span><p>${esc(l.c)}</p></div>
    ${i ? `<p class="evec">${esc(limpio(g.lineas[i - 1].t).slice(-90))}</p>` : ''}
    <p class="etxt${palabras(l.t) > 30 ? ' largo' : ''}">${marcado(l.t)}</p>
    ${tm ? `<div class="emue"><small class="meta">Así suena ${esc(voz.n)}</small>${reproductor(tm.datos, 'la muestra')}</div>` : ''}
    <div class="egra" id="eGra"></div><div id="eTom"></div>
    <div class="enav">${ant != null ? `<a class="btn" href="${ir(ant)}">${icono('atras')} Anterior</a>` : '<i></i>'}${sig != null ? `<a class="btn" href="${ir(sig)}">Siguiente ${icono('siguiente')}</a>` : ''}</div></div>`;
  if (tm) conectar(view.querySelector('.emue .eoir'), () => bajar(tm));
  const caja = $('#eGra'), vivo = () => yo === vez;

  const quieto = (err = '') => {
    paso = null;
    if (!nueva) {
      caja.innerHTML = `${err ? `<p class="ferr" role="alert">${esc(err)}</p>` : ''}<button class="erec" data-g>${icono('micro')}<span>${lista(l) ? 'Grabar otra' : 'Grabar'}</span></button><small class="meta">Cuenta 3, 2, 1 y empieza</small>`;
    } else {
      const m = nueva.medidas;
      caja.innerHTML = `<div class="enue" role="status"><b>${nueva.cortada ? 'El micrófono se desconectó. Esto alcanzó a grabar' : 'Así quedó'}</b>${m ? reproductor(m, 'lo que grabaste') + LISTA(consejos(m, l)) : '<p class="meta">No se pudo medir, pero está guardada en el celular.</p>'}
        ${err ? `<p class="ferr" role="alert">${esc(err)}</p>` : ''}<div class="row"><button data-g>${icono('otravez')} Repetir</button><button class="ghost" data-b>${icono('basura')} Borrar</button><button class="pri" data-s>${icono('check')} ${sig != null ? 'Guardar y seguir' : 'Guardar'}</button></div></div>`;
      if (m) conectar(caja.querySelector('.eoir'), async () => nueva.blob);
      caja.querySelector('[data-s]').onclick = guardar;
      const b = caja.querySelector('[data-b]'); b.onclick = async () => { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '¿Borrar esta?'; return; } callar(); await quitarSuelta(l.id).catch(() => {}); nueva = null; quieto(); };
    }
    caja.querySelector('[data-g]').onclick = grabar;
  };
  async function grabar() {
    callar(); caja.innerHTML = '<p class="meta">Abriendo el micrófono…</p>';
    let seguir = true, g1 = null; paso = () => { seguir = false; g1?.parar(); };
    try { await abrirMic(); } catch (e) { console.warn('micrófono', e); if (vivo()) quieto(porqueMic(e)); return; }
    if (!vivo() || !seguir) { if (vivo()) quieto(); return; }
    caja.innerHTML = `<button class="erec cta" data-x aria-label="Cancelar"><b aria-live="assertive">3</b></button>${BARRA}<small class="meta">Toca el número para cancelar</small>`; barrita(caja.querySelector('.evol'));
    caja.querySelector('[data-x]').onclick = () => { seguir = false; quieto(); };
    for (const n of [3, 2, 1]) { caja.querySelector('.cta b').textContent = n; await new Promise(r => setTimeout(r, 700)); if (!vivo()) return; if (!seguir) { if (!caja.querySelector('[data-g]')) quieto(); return; } }
    let luz = null, r; navigator.wakeLock?.request('screen').then(x => { luz = x; if (!g1) x.release(); }).catch(() => {});
    try { g1 = grabadora(); } catch (e) { console.warn('grabadora', e); quieto(porqueMic(e)); return; }
    caja.innerHTML = `<button class="erec on" data-p>${icono('parar')}<span>Terminar</span></button>${BARRA}<b class="etpo" role="timer">0:00</b>`; barrita(caja.querySelector('.evol'));
    caja.querySelector('[data-p]').onclick = () => g1.parar();
    const t0 = Date.now(), reloj = setInterval(() => { const s = (Date.now() - t0) / 1000, e = caja.querySelector('.etpo'); if (e) e.textContent = min(s); if (s >= MAXIMO) g1.parar(); }, 250);
    try { r = await g1.listo; } catch (e) { console.warn('grabadora', e); } finally { clearInterval(reloj); luz?.release().catch(() => {}); g1 = null; }
    if (!r?.blob.size) { if (vivo()) quieto('No se grabó nada. Intenta otra vez.'); return; }
    // primero al celular, y después se mide: si algo falla, la voz ya está a salvo
    const d = { id: crypto.randomUUID(), blob: r.blob, ext: r.ext, cortada: r.cortada, medidas: null }; let aviso = '';
    await ponerSuelta(l.id, d).catch(e => { console.warn('estudio', e); aviso = 'El celular está sin espacio: guárdala antes de salir de esta página.'; });
    try { d.medidas = await medirBlob(r.blob); await ponerSuelta(l.id, d); } catch (e) { console.warn('medir', e); }
    nueva = d; if (vivo()) quieto(aviso);
  }
  async function guardar() {
    const bs = $$('button', caja), d = nueva, s = caja.querySelector('[data-s]'); callar(); bs.forEach(b => b.disabled = true); s.textContent = 'Guardando…';
    try {
      const archivo = `${d.id}.${d.ext}`, datos = { quien: l.q, texto: limpio(l.t), ...(d.medidas || {}), ...(d.cortada && { cortada: true }) };
      await nube.subirImagen('estudio', archivo, d.blob);
      await nube.rpc('rev_toma_guardar', { p_id: d.id, p_linea: l.id, p_archivo: archivo, p_datos: datos });
      if (!tomas.some(t => t.id === d.id)) { de(l.id).forEach(t => { t.elegida = false; }); tomas.push({ id: d.id, linea: l.id, archivo, datos, elegida: true, creada: new Date().toISOString() }); }
      cambio(g).catch(fallo); audios.set(d.id, d.blob); await quitarSuelta(l.id).catch(() => {});
      if (!vivo()) return; nueva = null; toast('Guardada');
      if (sig != null) location.hash = ir(sig); else { quieto(); vTomas(); }
    } catch (e) { console.warn('estudio', e); if (vivo()) quieto(e?.status ? e.message : 'No se pudo guardar. Sigue en este celular: intenta cuando vuelva la señal.'); }
  }
  /* Las que ya están guardadas. La marcada es la que vale. */
  function vTomas() {
    const l1 = de(l.id).slice().reverse(), c = $('#eTom'); if (!l1.length) { c.innerHTML = ''; return; }
    c.innerHTML = `<h2>${l1.length > 1 ? 'Tus grabaciones' : 'Tu grabación'}</h2>${l1.map(t => `<div class="etom${t.elegida ? ' on' : ''}" data-id="${t.id}">${reproductor(t.datos, 'esta grabación')}<div class="row">${t.elegida ? `<span class="est ok">La que vale</span>` : '<button data-e>Usar esta</button>'}<button class="ghost" data-b>Borrar</button></div></div>`).join('')}`;
    $$('.etom', c).forEach(x => {
      const t = l1.find(y => y.id === x.dataset.id), b = x.querySelector('[data-b]'); conectar(x.querySelector('.eoir'), () => bajar(t));
      x.querySelector('[data-e]')?.addEventListener('click', async e => { e.target.disabled = true; try { await nube.rpc('rev_toma_elegir', { p_id: t.id }); l1.forEach(y => { y.elegida = y === t; }); cambio(g).catch(fallo); if (vivo()) vTomas(); } catch (er) { e.target.disabled = false; fallo(er); } });
      b.onclick = async () => {
        if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '¿Borrar para siempre?'; return; }
        b.disabled = true; callar();
        try {
          await nube.borrarImagenes('estudio', [t.archivo]); await nube.rpc('rev_toma_borrar', { p_id: t.id });
          tomas = tomas.filter(y => y !== t); audios.delete(t.id); if (t.elegida) { const o = de(l.id).at(-1); if (o) o.elegida = true; }
          cambio(g).catch(fallo); if (vivo()) { vTomas(); if (!nueva) quieto(); }
        } catch (e) { b.disabled = false; fallo(e); }
      };
    });
  }
  quieto(); vTomas();
}

/* ---------- probar el micrófono ---------- */
function vMic() {
  const yo = vez, vivo = () => yo === vez;
  view.innerHTML = `<div class="wrap esc est1">${volver('/estudio', 'Estudio')}<h1>Prueba tu micrófono</h1><div id="eSel"></div><div class="egra" id="eGra"></div></div>`;
  const caja = $('#eGra');
  const inicio = (err = '') => { paso = null; caja.innerHTML = `<p class="etxt largo">Primero te quedas callado un momento, para oír el ruido del cuarto. Después lees una frase.</p>${err ? `<p class="ferr" role="alert">${esc(err)}</p>` : ''}<button class="erec" data-g>${icono('micro')}<span>Empezar</span></button>`; caja.querySelector('[data-g]').onclick = probar; };
  async function cuales() {
    const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId); if (!vivo() || l.length < 2) return;
    const ya = mic?.flujo.getAudioTracks()[0].getSettings().deviceId;
    $('#eSel').innerHTML = `<label class="revm">Micrófono <select>${l.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === ya ? ' selected' : ''}>${esc(d.label || 'Micrófono ' + (i + 1))}</option>`).join('')}</select></label>`;
    $('#eSel select').onchange = e => { store.set('estudioMic', e.target.value); paso?.(); soltarMic(); inicio(); };
  }
  async function probar() {
    let g1 = null, seguir = true; paso = () => { seguir = false; g1?.parar(); };
    caja.innerHTML = '<p class="meta">Abriendo el micrófono…</p>';
    try { await abrirMic(true); } catch (e) { console.warn('micrófono', e); if (vivo()) inicio(porqueMic(e)); return; }
    if (!vivo()) return; cuales().catch(() => {});
    try { g1 = grabadora(); } catch (e) { inicio(porqueMic(e)); return; }
    caja.innerHTML = `<p class="etxt largo eshh" aria-live="polite">Shh… <em>no hables</em></p>${BARRA}`; barrita(caja.querySelector('.evol'));
    const turno = setTimeout(() => {
      if (!vivo() || !seguir) return;
      caja.querySelector('.etxt').classList.remove('eshh'); caja.querySelector('.etxt').innerHTML = '«Hola, soy la voz de Pa\'leer. / Hoy vamos a leer un cuento / y a conocer a la pandilla».'.replace(/ \/ /g, ' <i class="epau"></i> ');
      caja.insertAdjacentHTML('beforeend', `<button class="erec on" data-p>${icono('parar')}<span>Ya la leí</span></button>`); caja.querySelector('[data-p]').onclick = () => g1?.parar();
    }, 2500), tope = setTimeout(() => g1?.parar(), 25000);
    let r; try { r = await g1.listo; } catch {} clearTimeout(turno); clearTimeout(tope); g1 = null; if (!vivo()) return;
    if (!seguir) { inicio(); return; }
    let m; try { m = await medirBlob(r.blob); } catch (e) { console.warn('medir', e); inicio('No se pudo oír la prueba. Intenta otra vez.'); return; }
    const c = r.cortada ? [['mal', 'El micrófono se desconectó en plena prueba. Revisa el cable o usa el del celular.']] : consejos(m), ok = c.every(([k]) => k === 'ok'); store.set('estudioPrueba', { ok }); paso = null;
    caja.innerHTML = `<div class="enue" role="status"><b>Así te oyes</b>${reproductor(m, 'la prueba')}${LISTA(c)}<div class="row"><button data-g>${icono('otravez')} Probar otra vez</button><a class="btn pri" href="#/revisar/estudio">Ir a los guiones</a></div></div>`;
    conectar(caja.querySelector('.eoir'), async () => r.blob); caja.querySelector('[data-g]').onclick = probar;
  }
  inicio();
}
