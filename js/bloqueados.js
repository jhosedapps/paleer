/* Personas bloqueadas en los comentarios y en «Leer juntos» (esas llevan `juntos` y el número del bloqueo en lugar de la cuenta).
   La lista vive solo en este dispositivo: nadie se entera de que lo bloquearon.
   Se guarda la cuenta anónima, no el apodo: si la persona cambia de apodo, sigue bloqueada. */
import { store } from './util.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const leer = () => store.get('bloqueados', null) || {};
const guardar = l => { store.set('bloqueados', l); dispatchEvent(new CustomEvent('paleer:bloqueados')); };

export const bloqueado = autor => Object.hasOwn(leer(), autor);
export const bloqueados = () => Object.entries(leer()).map(([autor, b]) => ({ autor, ...b })).sort((a, b) => b.fecha - a.fecha);
export const bloquear = (autor, apodo, juntos) => guardar({ ...leer(), [autor]: { apodo, fecha: Date.now(), ...(juntos && { juntos: 1 }) } });
export const desbloquear = autor => { const l = leer(); delete l[autor]; guardar(l); };

/* Copia de seguridad: solo pasa lo que tiene la forma correcta, y se suma a los que ya hay */
export const limpiar = l => (Array.isArray(l) ? l : []).filter(b => UUID.test(b?.autor)).slice(0, 5000)
  .map(b => ({ autor: b.autor, apodo: typeof b.apodo === 'string' ? b.apodo.slice(0, 24) : '', fecha: Number.isFinite(b.fecha) ? b.fecha : 0, ...(b.juntos && { juntos: 1 }) }));
export const unir = l => { if (l.length) guardar({ ...Object.fromEntries(l.map(({ autor, ...b }) => [autor, b])), ...leer() }); };
