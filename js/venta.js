/* Botón «Comprar los cómics»: lleva a donde vende el propio autor (Instagram, WhatsApp, su tienda).
   La compra ocurre fuera de Pa'leer, que no cobra, no procesa pagos ni recibe comisión.
   Google Play no deja que una app enlace a compras de contenido digital fuera de su sistema de pagos, pero sí
   de productos físicos. Por eso en Android solo sale si la venta está marcada como "fisico". */
import { esc } from './util.js';
import { icono } from './iconos.js';

const NATIVO = !!window.Capacitor?.isNativePlatform?.();

export const seVende = v => /^https:\/\//.test(v?.enlace || '') && (!NATIVO || v.tipo === 'fisico');

export const botonVenta = v => seVende(v)
  ? `<a class="comprar" href="${esc(v.enlace)}" target="_blank" rel="noopener">${icono('bolsa')} Comprar los cómics</a>` : '';

export const avisoVenta = (v, autor) => seVende(v)
  ? `<p class="meta venta-aviso">${esc(v.nota ? v.nota + ' ' : '')}Le compras directo a ${esc(autor)}. Pa'leer no cobra ni recibe nada por la venta.</p>` : '';

// al terminar un capítulo
export const finVenta = (v, autor) => seVende(v)
  ? `<div class="venta-fin"><b>¿Te gustó este cómic?</b>${botonVenta(v)}${avisoVenta(v, autor)}</div>` : '';
