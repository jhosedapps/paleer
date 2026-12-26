/* «Contar un problema»: la persona escribe qué falló y llega al panel de administrador (#/revisar/problemas; base en
   herramientas/problemas.sql). Se envía solo al tocar «Enviar», y antes se le muestra todo lo que va.
   De los archivos propios nunca va el título, solo qué clase de archivo es. No se usa en Kids. */
import { esc, toast, store, openModal, closeModal, VERSION_APP, PRIVACIDAD } from './util.js';
import { sencillo } from './ajustes.js';
import { enKids } from './kids.js';
import * as nube from './nube.js';

/* Los últimos errores de la app, por si ayudan a entender qué pasó. Quedan en memoria: solo salen si la persona envía el aviso. */
const errores = [];
const anotar = e => { const t = String(e?.message || e || '').replace(/[«"'][^«»"']*\.\w{2,5}[»"']/g, '(archivo)').slice(0, 160); if (t && !errores.includes(t)) { errores.push(t); if (errores.length > 3) errores.shift(); } };
addEventListener('error', e => { if (e.message) anotar(e.message); });
addEventListener('unhandledrejection', e => anotar(e.reason));

const PANTALLA = { explorar: 'Explorar', catalogo: 'Catálogo completo', obra: 'Ficha de una obra', creador: 'Página de un autor', item: 'Ficha de un archivo propio', biblioteca: 'Mi biblioteca', cuaderno: 'Mi cuaderno', comunidad: 'Comunidad', descubrir: 'Descubrir', misterio: 'El libro misterioso', personaje: '¿Qué personaje eres?', perfil: 'Perfil', cielo: 'Tu cielo', estante: 'Un estante', escribir: 'Escribir mi historia', revisar: 'Panel', buscar: 'Buscador' };
function pantalla() { // sin lo que la persona buscó ni el nombre de sus archivos
  const [r, id] = location.hash.replace(/^#\/?/, '').split('/');
  return (PANTALLA[r] || 'Explorar') + (r === 'obra' && id ? ': ' + id.slice(0, 60) : '');
}
/* Lo que se estaba leyendo. `it` es la obra abierta en un lector. */
export const leyendo = (it, cap, lugar) => !it.obra || it.prueba
  ? `Un archivo propio (${it.formato || (it.tipo === 'comic' ? 'cómic' : 'libro')}), ${lugar}`
  : `${it.titulo}, ${cap}, ${lugar}`;

async function datos(donde) {
  const android = !!window.Capacitor?.isNativePlatform?.();
  let web = ''; try { web = (await caches.keys()).find(k => /^paleer-v\d+$/.test(k))?.slice(7) || ''; } catch {}
  return {
    'Dónde': donde || pantalla(),
    'Versión': `${VERSION_APP}${web ? ' ' + web : ''}, ${android ? 'Android' : matchMedia('(display-mode:standalone)').matches ? 'web instalada' : 'web'}`,
    'Celular o navegador': navigator.userAgent.slice(0, 250),
    'Pantalla': `${innerWidth} × ${innerHeight}${sencillo() ? ', modo sencillo' : ''}`,
    'Internet': navigator.onLine ? 'Con conexión' : 'Sin conexión',
    ...(errores.length ? { 'Errores': errores.join(' | ') } : {})
  };
}

const enviar = p => nube.rpc('contar_problema', { p_id: p.id, p_texto: p.texto, p_contacto: p.contacto, p_datos: p.datos });
const cola = () => store.get('problemas', []);
/* Los que quedaron sin enviar por falta de internet */
let mandando = false;
export async function mandarPendientes() {
  if (mandando || enKids() || !cola().length) return; mandando = true;
  try {
    for (const p of cola()) {
      if (Date.now() - p.fecha < 14 * 864e5) await enviar(p);
      store.set('problemas', cola().filter(x => x.id !== p.id));
    }
  } catch {} finally { mandando = false; } // se intenta la próxima vez
}
addEventListener('online', mandarPendientes);

export async function contarProblema(donde) {
  if (enKids()) return;
  try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
  const d = await datos(donde), id = crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const m = openModal(`<h2>Contar un problema</h2>
    <p class="meta" style="margin-top:-4px">Lo lee directamente quien hace Pa'leer.</p>
    <form class="crform">
      <label>¿Qué pasó?<textarea id="prTx" rows="4" maxlength="1500" autofocus placeholder="Ej: toqué «Siguiente» y la página quedó en blanco"></textarea></label>
      <label>Tu nombre o correo (opcional)<input id="prCo" maxlength="120" autocomplete="off" placeholder="Solo si quieres que te respondamos"></label>
      <details><summary>Qué más se envía</summary><dl class="prd">${Object.entries(d).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><p class="meta">Sirve para encontrar la falla. Tus archivos y sus títulos no se envían. <a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a></p></details>
      <p class="ferr" role="alert"></p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Enviar</button></div></form>`, { cls: 'opbox' });
  const tx = m.querySelector('#prTx'), co = m.querySelector('#prCo'), ok = m.querySelector('[data-ok]'), err = m.querySelector('.ferr');
  tx.value = store.get('problemaBorrador', '') || ''; tx.oninput = () => { store.set('problemaBorrador', tx.value); err.textContent = ''; }; // si se cierra sin querer, no se pierde
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault(); if (ok.disabled) return;
    const p = { id, texto: tx.value.trim(), contacto: co.value.trim(), datos: d, fecha: Date.now() };
    if (p.texto.length < 3) { err.textContent = 'Cuéntanos un poco más'; tx.focus(); return; }
    ok.disabled = true; ok.textContent = 'Enviando…';
    let aviso = '¡Gracias! Ya nos llegó';
    try { await enviar(p); }
    catch (x) {
      if (x.status === 400) { err.textContent = x.message; ok.disabled = false; ok.textContent = 'Enviar'; return; }
      store.set('problemas', [...cola(), p].slice(-10)); aviso = 'Quedó guardado. Se envía solo cuando haya conexión';
    }
    store.set('problemaBorrador', ''); if (ok.isConnected) closeModal(); toast(aviso);
  };
}
