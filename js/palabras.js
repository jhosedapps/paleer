/* Las palabras que la persona buscó en el diccionario mientras leía, para «Mi cuaderno» (js/cuaderno.js).
   Quedan en este dispositivo y van en la copia de seguridad. Por cada palabra: cuándo (f), de qué obra (l: su id, t: el
   título), dónde (c: capítulo, p: párrafo) y la frase donde salió (x). */
import { store } from './util.js';

const MAX = 500, PALABRA = /^[\p{L}][\p{L}\p{M}' -]{0,40}$/u;
const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', ent = v => Number.isFinite(v) && v > 0 ? Math.min(1e6, Math.floor(v)) : 0;
export const limpiar = x => Object.fromEntries(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {})
  .filter(([k, v]) => PALABRA.test(k) && k !== '__proto__' && Number.isFinite(v?.f) && v.f > 0)
  .map(([k, v]) => [k, { f: Math.min(Date.now(), v.f), l: txt(v.l, 120), t: txt(v.t, 300), c: ent(v.c), p: ent(v.p), x: txt(v.x, 200) }])
  .sort((a, b) => b[1].f - a[1].f).slice(0, MAX));
export const palabras = () => limpiar(store.get('palabras', {}));
export const anotar = (w, d) => store.set('palabras', limpiar({ ...palabras(), [w]: { ...d, f: Date.now() } }));
export const poner = (w, d) => store.set('palabras', limpiar({ ...palabras(), [w]: d }));
export function quitar(w) { const p = palabras(); delete p[w]; store.set('palabras', p); }
export const unir = c => store.set('palabras', limpiar({ ...c, ...palabras() }));

/* La oración del párrafo donde está la palabra, recortada alrededor si es muy larga */
export function oracion(texto, s, e) {
  let a = 0, b = texto.length;
  for (const m of texto.matchAll(/[.!?…]+[»”"')]*\s+/g)) { const f = m.index + m[0].length; if (f <= s) a = f; else if (m.index >= e) { b = f; break; } }
  if (b - a > 160) { const i = Math.max(a, s - 70), j = Math.min(b, e + 80); return (i > a ? '…' + texto.slice(i, j).replace(/^\S*\s/, '') : texto.slice(i, j)).replace(/\s+\S*$/, '').replace(/\s+/g, ' ').trim() + (j < b ? '…' : ''); }
  return texto.slice(a, b).replace(/\s+/g, ' ').trim();
}
