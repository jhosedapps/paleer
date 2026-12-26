/* «Invítanos un tinto»: apoyo voluntario a Pa'leer con una llave Bre-B. No desbloquea nada y nunca sale solo.
   La plata va directo del banco de quien invita a la cuenta de quien hace Pa'leer: la app no cobra ni se entera.
   Solo en la web: en Android hay que revisar antes las reglas de pagos de Google Play. Tampoco sale en Kids ni en el
   modo sencillo, que tienen sus propias pantallas.
   Este repositorio es público: aquí va el correo público de Beltec o una llave alfanumérica (@...), nunca un celular ni una cédula. */
import { esc, toast, openModal, closeModal } from './util.js';
import { icono } from './iconos.js';

const LLAVE = 'contacto@beltec.me'; // vacía, el botón no sale

const NATIVO = !!window.Capacitor?.isNativePlatform?.();

export const botonTinto = () => LLAVE && !NATIVO
  ? `<button class="opinar" data-tinto>${icono('tinto')}<span><b>Invítanos un tinto</b><small>Si te gusta Pa'leer, puedes ayudar a que siga gratis</small></span></button>` : '';

export function invitarTinto() {
  const m = openModal(`<h2>Invítanos un tinto</h2>
    <p class="meta">Pa'leer lo hace una sola persona, desde Colombia. Si te ha acompañado un rato, puedes invitarnos un tinto. Tú eliges cuánto.</p>
    <div class="apo-llave"><small>Llave Bre-B</small><b>${esc(LLAVE)}</b><button class="pri" data-copiar>Copiar llave</button></div>
    <ol class="tinto-pasos"><li>Copia la llave. Es un correo, pero funciona como llave.</li><li>Abre Nequi, Daviplata o la app de tu banco y busca Bre-B o «Enviar con llave».</li><li>Pega la llave y elige cuánto. Puede salirte el nombre de la persona que hace Pa'leer, en vez de Beltec Software.</li></ol>
    <p class="meta apo-aviso">Es voluntario y no cambia nada en la app: leer es gratis para todos, invites o no. El envío lo hace tu banco; Pa'leer no ve ni guarda tus datos de pago. Si eres menor de edad, pregúntale antes a un adulto.</p>
    <div class="row" style="justify-content:flex-end"><button class="ghost" data-cerrar>Cerrar</button></div>`, { cls: 'apo' });
  m.querySelector('[data-cerrar]').onclick = closeModal;
  m.querySelector('[data-copiar]').onclick = async () => {
    try { await navigator.clipboard.writeText(LLAVE); toast('Llave copiada. ¡Gracias!'); } catch { toast('No se pudo copiar: ' + LLAVE); }
  };
}
