/* Cuántas personas leen cada obra de un creador (se ve en el panel de administrador).
   Solo obras de creadores: nunca los clásicos, los archivos propios, las vistas previas ni Pa'leer Kids.
   Se avisa al llevar 10 segundos en un capítulo y al terminarlo. Sin conexión queda anotado aquí y sale después. */
import { store, esc, plural } from './util.js';
import * as nube from './nube.js';

const RATO = 10; // segundos con el capítulo a la vista: abrir y cerrar no cuenta
let v = null;
const cuenta = it => !it.prueba && it.origen === 'catalogo' && /^c-/.test(it.obra || '');

export function abrio(it, cap) {
  cerro(); if (!cuenta(it)) return;
  const x = v = { obra: it.obra, cap, seg: 0, fin: false };
  x.reloj = setInterval(() => { if (document.hidden || ++x.seg < RATO) return; clearInterval(x.reloj); x.listo = true; anotar(x); }, 1000);
}
export function termino(it, cap) {
  if (!v || v.fin || v.obra !== it.obra || v.cap !== cap) return;
  v.fin = true; if (v.listo) anotar(v);
}
export function cerro() { if (v) clearInterval(v.reloj); v = null; }

function anotar({ obra, cap, fin }) {
  store.set('lecturas', [...store.get('lecturas', []).filter(([o, c]) => o !== obra || c !== cap), [obra, cap, fin]].slice(-300));
  mandar();
}
let yendo = false;
export async function mandar() {
  if (yendo || !navigator.onLine) return; yendo = true;
  try {
    for (let l; (l = store.get('lecturas', [])[0]);) {
      try { await nube.rpc('anotar_lectura', { p_obra: l[0], p_cap: l[1], p_leido: l[2] }); }
      catch (e) { if (!(e.status >= 400 && e.status < 500) || e.status === 429) break; } // sin señal: más tarde
      const resto = store.get('lecturas', []), i = resto.findIndex(x => x.join() === l.join()); if (i >= 0) resto.splice(i, 1); store.set('lecturas', resto);
    }
  } finally { yendo = false; }
}
addEventListener('online', mandar);

/* Los números de una obra: iguales para su autor y para quien revisa */
export const mesDe = m => { const t = new Date(m + 'T12:00').toLocaleDateString('es', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
export const mil = n => (+n).toLocaleString('es-CO');
export function pintarNumeros(s, n) {
  if (!s) return; const max = Math.max(1, ...n.caps.map(c => c.lectores)), de = new Map(n.caps.map(c => [c.cap, c])); s.hidden = false;
  s.innerHTML = `<h3>Lectores</h3>${n.meses.length ? `<table class="revt"><thead><tr><th>Mes</th><th>Lectores</th><th>Capítulos leídos</th><th>Anuncios</th></tr></thead><tbody>${n.meses.map(m => `<tr><td>${mesDe(m.mes)}</td><td>${mil(m.lectores)}</td><td>${mil(m.leidos)}</td><td>${mil(m.anuncios)}</td></tr>`).join('')}</tbody></table>
    ${n.titulos.length ? `<h3>Hasta dónde llegan</h3><ul class="revb">${n.titulos.map((t, i) => { const x = de.get(i) || { lectores: 0, leidos: 0 }; return `<li><span>${esc(t)}</span><small>${plural(x.lectores, 'lector', 'lectores')}, ${mil(x.leidos)} hasta el final</small><i style="width:${x.lectores / max * 100}%"></i></li>`; }).join('')}</ul>` : ''}` : '<p class="meta">Todavía nadie la ha leído.</p>'}`;
}
