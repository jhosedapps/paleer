/* «Guardar»: las obras del catálogo que la persona deja para leer después. Solo su id y la fecha, en este dispositivo.
   Van en la copia de seguridad (js/copia.js). No descarga nada: la obra se baja al abrirla, como siempre. */
import { store } from './util.js';

const ID = /^[\w-]{1,120}$/, MAX = 1000;
export const limpiar = x => Object.fromEntries(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).filter(([k, v]) => ID.test(k) && k !== '__proto__' && Number.isFinite(v) && v > 0).slice(0, MAX));
export const guardadas = () => limpiar(store.get('guardadas', {}));
export const guardada = id => Object.hasOwn(guardadas(), id);
export function guardar(id, si) {
  const g = guardadas(); if (si) g[id] = Date.now(); else delete g[id];
  store.set('guardadas', g);
}
export const unir = c => store.set('guardadas', { ...c, ...guardadas() });
/* Las que aún no ha empezado, de la más reciente a la más vieja */
export const porLeer = (obras, empezada) => { const g = guardadas(); return obras.filter(o => Object.hasOwn(g, o.id) && !empezada(o)).sort((a, b) => g[b.id] - g[a.id]); };
