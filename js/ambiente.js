/* Ambiente al leer: lluvia, bosque o fuego de fondo, en los dos lectores. Nunca empieza solo y se apaga al cerrar.
   Los archivos los arma herramientas/sonidos.py; se bajan la primera vez y quedan guardados para usarlos sin internet.
   Se usa Web Audio y no <audio>: el <audio> deja un silencio cada vez que repite. */
import { store, toast, openSheet } from './util.js';
import { icono } from './iconos.js';
import { volumen } from './dormir.js';

const MARGEN = .25; // igual que en herramientas/sonidos.py
const SONIDOS = { lluvia: { n: 'Lluvia', dura: 37 }, bosque: { n: 'Bosque', dura: 43 }, fuego: { n: 'Fuego', dura: 35 } };
const BAJO = .35; // mientras suena la voz
let ctx = null, vol = null, fuente = null, suena = '', turno = 0, conVoz = false;
const listos = {};

const nivel = () => { const v = store.get('ambiente', 70); return (Math.min(100, Math.max(0, v)) / 100) ** 2 * 1.3 * (conVoz ? BAJO : 1) * volumen(); };
const ajustar = (seg = .4) => { if (vol) { vol.gain.cancelScheduledValues(ctx.currentTime); vol.gain.setTargetAtTime(suena ? nivel() : 0, ctx.currentTime, seg / 3); } };

function callar() {
  const f = fuente; fuente = null; suena = ''; turno++;
  if (f) { ajustar(.6); f.ganancia.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => { try { f.stop(); } catch {} if (!suena) ctx.suspend(); }, 900); }
  else ctx?.suspend(); // cerró mientras se bajaba
}
async function poner(id) {
  callar(); const yo = turno;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)(); // solo tras un toque: el navegador lo exige
  if (!vol) { vol = ctx.createGain(); vol.gain.value = 0; vol.connect(ctx.destination); }
  suena = id; ctx.resume();
  listos[id] ||= await fetch(`data/sonidos/${id}.mp3`).then(r => { if (!r.ok) throw new Error('red'); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b));
  if (yo !== turno) return; // mientras bajaba, escogió otro o cerró
  const f = ctx.createBufferSource(); f.buffer = listos[id]; f.loop = true; f.loopStart = MARGEN; f.loopEnd = MARGEN + SONIDOS[id].dura;
  f.ganancia = ctx.createGain(); f.ganancia.gain.value = 1; f.connect(f.ganancia).connect(vol); f.start(0, MARGEN); fuente = f; ajustar(1.5);
}
export const hayAmbiente = !!(window.AudioContext || window.webkitAudioContext);
/* Mientras se lee en voz alta, el ambiente baja para no taparla */
export function bajarAmbiente(si) { if (conVoz !== si) { conVoz = si; ajustar(); } }

export function abrirAmbiente() {
  const boton = (id, ic, n) => `<button data-s="${id}" aria-pressed="${suena === id}">${icono(ic)}<span>${n}</span></button>`;
  const box = openSheet(`<h3>Ambiente</h3><p class="meta" style="margin:0 0 14px">Un sonido suave de fondo mientras lees. Se apaga al cerrar.</p>
    <div class="ambi">${boton('', 'silencio', 'Sin sonido')}${boton('lluvia', 'lluvia', 'Lluvia')}${boton('bosque', 'arbol', 'Bosque')}${boton('fuego', 'llama', 'Fuego')}</div>
    <label class="ambv"><span>Volumen</span><input type="range" min="5" max="100" value="${store.get('ambiente', 70)}"></label>`);
  const marcar = () => box.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === suena));
  box.querySelector('.ambi').onclick = async e => {
    const id = e.target.closest('[data-s]')?.dataset.s; if (id === undefined || id === suena) return;
    if (!id) { callar(); marcar(); return; }
    const p = poner(id); marcar();
    try { await p; } catch { if (suena === id) callar(); if (box.isConnected) marcar(); toast('No se pudo bajar el sonido. La primera vez necesitas internet'); }
  };
  box.querySelector('input').oninput = e => { store.set('ambiente', +e.target.value); ajustar(.1); };
}
addEventListener('paleer:lector', e => { if (!e.detail) callar(); });
addEventListener('paleer:dormirse', () => ajustar(1)); addEventListener('paleer:dormir', callar); // Modo dormir
document.addEventListener('visibilitychange', () => { if (ctx && suena) document.hidden ? ctx.suspend() : ctx.resume(); });
