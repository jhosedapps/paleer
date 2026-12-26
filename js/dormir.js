/* Modo dormir: en 15 o 30 minutos la pantalla se va poniendo cálida y, al final, se apagan la voz y el ambiente.
   Aquí van el reloj y el color. La voz (js/libro.js) y el ambiente (js/ambiente.js) preguntan volumen() y se apagan con
   el aviso «paleer:dormir». La pantalla se queda cálida hasta apagar el modo o cerrar el lector. */
import { openSheet } from './util.js';
import { icono } from './iconos.js';

const TIEMPOS = [15, 30], BAJADA = 60e3; // el sonido baja durante el último minuto
let fin = 0, dura = 0, reloj = 0, alCambiar = null;
const capa = document.createElement('div'); capa.className = 'dormir'; capa.hidden = true; document.body.append(capa);

const falta = () => Math.max(0, fin - Date.now());
export const volumen = () => fin ? Math.max(.15, Math.min(1, falta() / BAJADA)) : 1;
/* También lo llama la voz entre frase y frase: con la pantalla apagada, el celular frena los relojes */
export function revisarSueno() {
  if (!fin) return;
  capa.style.opacity = .35 + .65 * (1 - falta() / dura);
  if (!falta()) { fin = 0; clearInterval(reloj); dispatchEvent(new CustomEvent('paleer:dormir')); }
  else if (falta() < BAJADA) dispatchEvent(new CustomEvent('paleer:dormirse'));
  alCambiar?.();
}
function poner(min) {
  clearInterval(reloj); fin = 0; dura = min * 60e3; capa.hidden = !min;
  dispatchEvent(new CustomEvent('paleer:dormirse')); // si ya venía bajando, el volumen vuelve
  if (!min) return;
  fin = Date.now() + dura; reloj = setInterval(revisarSueno, 1000); revisarSueno();
}
export const estadoDormir = () => capa.hidden ? 'Apagado' : fin ? `Quedan ${Math.ceil(falta() / 60e3)} min` : 'Pantalla cálida';

export function abrirDormir() {
  const boton = (m, ic, n) => `<button data-min="${m}">${icono(ic)}<span>${n}</span></button>`;
  const box = openSheet(`<h3>Modo dormir</h3><p class="meta" style="margin:0 0 14px">La pantalla se pone cálida poco a poco. Al final se apagan la voz y el ambiente, y queda guardado por dónde ibas.</p>
    <div class="ambi tres">${boton(0, 'sol', 'Apagado')}${TIEMPOS.map(m => boton(m, 'dormir', m + ' minutos')).join('')}</div><p class="meta dorq" aria-live="off"></p>`, { onClose: () => { alCambiar = null; } });
  const marcar = () => {
    box.querySelectorAll('[data-min]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.min === (capa.hidden ? 0 : dura / 60e3)));
    box.querySelector('.dorq').textContent = capa.hidden ? '' : estadoDormir() + (fin ? '' : '. Lo demás ya se apagó.');
  };
  box.querySelector('.ambi').onclick = e => { const b = e.target.closest('[data-min]'); if (b) { poner(+b.dataset.min); marcar(); } };
  marcar(); alCambiar = marcar;
}
addEventListener('paleer:lector', e => { if (!e.detail) poner(0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarSueno(); });
