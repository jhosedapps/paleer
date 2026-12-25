/* «El libro misterioso»: un libro del catálogo por día, el mismo para todos, con seis pistas de la más difícil a la más fácil.
   Cada intento fallido, o «Otra pista», muestra la siguiente. Se guarda en el dispositivo (stats.js) y va en la copia.
   Las pistas salen de data/misterio.json (herramientas/misterio.py): ninguna cuenta el final. */
import { esc, mini, hoy, plural } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import { normal } from './buscar.js';
import { compartirEnlace } from './compartir.js';
import * as stats from './stats.js';

const TOTAL = 6, DESDE = Date.UTC(2026, 11, 24);
const ROMANOS = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const romano = n => ROMANOS.reduce((r, [v, l]) => { while (n >= v) { r += l; n -= v; } return r; }, '');
const epoca = a => +a ? 'Siglo ' + romano(Math.ceil(a / 100)) : a;
const fechaDe = k => new Date(k + 'T12:00');
const atras = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return hoy(d); };
export const ultimos = () => [6, 5, 4, 3, 2, 1, 0].map(atras);

let datos = null;
const traer = () => datos ||= fetch('data/misterio.json').then(r => { if (!r.ok) throw new Error('red'); return r.json(); }).catch(e => { datos = null; throw e; });
export function elDe(orden, dia) { // el día es el del calendario de cada quien: a todos les sale el mismo
  const [a, m, d] = dia.split('-').map(Number), n = Math.round((Date.UTC(a, m - 1, d) - DESDE) / 864e5);
  return orden[(n % orden.length + orden.length) % orden.length];
}
const jugada = dia => stats.misterio()[dia] || { i: [] };
const termino = j => !!j.ok || j.i.length >= TOTAL;

/* Lo que dice la tarjeta de Comunidad */
export function estado() {
  const j = jugada(hoy()), { racha } = stats.rachaMisterio();
  if (termino(j)) return j.ok && racha > 1 ? `Resuelto. ${plural(racha, 'día')} seguidos` : 'Mañana sale otro';
  return j.i.length ? `Vas en la pista ${j.i.length + 1} de ${TOTAL}` : 'Seis pistas para adivinar el de hoy';
}

export async function vMisterio(view, catalogo, { arg, avisar }) {
  const dias = ultimos(), dia = dias.includes(arg) ? arg : hoy(), esHoy = dia === hoy();
  view.innerHTML = '<div class="wrap mist"><p class="meta">Cargando…</p></div>';
  const caja = view.firstChild;
  let d; try { d = await traer(); } catch { caja.innerHTML = '<div class="libh"><h1>El libro misterioso</h1></div><p>No se pudieron bajar las pistas. Revisa tu conexión e intenta de nuevo.</p><button class="pri" data-re>Intentar de nuevo</button>'; caja.querySelector('[data-re]').onclick = () => vMisterio(view, catalogo, { arg, avisar }); return; }
  if (!caja.isConnected) return;
  // si ya jugó ese día, sigue con el mismo libro aunque el orden haya cambiado
  const libros = catalogo.obras.filter(o => o.tipo === 'libro' && o.origen !== 'creador'), id = [jugada(dia).o, elDe(d.orden, dia)].find(x => d.libros[x] && libros.some(o => o.id === x)), o = libros.find(x => x.id === id);
  if (!o) { caja.innerHTML = '<p>Hoy no hay libro misterioso. Vuelve mañana.</p>'; return; }
  const { p, f } = d.libros[id];
  const letra = o.titulo.match(/[\p{L}]/u)[0].toUpperCase(), palabras = o.titulo.match(/[\p{L}\p{N}]+/gu).length;
  const PISTAS = [
    ['Palabras que salen al comienzo', `<p class="mpal">${p.map(x => `<span>${esc(x)}</span>`).join('')}</p>`],
    ['Qué es y de cuándo', `<p>${esc(o.generos.slice(0, 2).join(' y '))}. ${esc(epoca(o.anio))}</p>`],
    ['De dónde viene', `<p>${esc(o.pais)}</p>`],
    ['Una frase del comienzo', `<blockquote>${esc(f).replace(/_{5}/g, '<i aria-label="palabra escondida"></i>')}</blockquote>`],
    ['La portada, entre la niebla', `<div class="mcov" role="img" aria-label="Portada borrosa"><img src="${esc(mini(o.portada))}" alt=""></div>`],
    ['El título', `<p>Empieza por <b>${letra}</b> y tiene ${plural(palabras, 'palabra')}</p>`],
  ];
  const nombreDia = k => k === hoy() ? 'Hoy' : fechaDe(k).toLocaleDateString('es', { weekday: 'short' }).replace('.', '');
  function pintar(nueva) {
    const j = jugada(dia), fin = termino(j), van = Math.min(TOTAL, j.i.length + 1);
    const otros = `<nav class="mdias" aria-label="Días anteriores">${dias.map(k => { const x = jugada(k), t = termino(x); return `<a href="#/misterio${k === hoy() ? '' : '/' + k}" class="${k === dia ? 'on' : ''}" ${k === dia ? 'aria-current="page"' : ''}><small>${nombreDia(k)}</small><b>${fechaDe(k).getDate()}</b><i aria-label="${x.ok ? 'resuelto' : t ? 'sin resolver' : 'pendiente'}">${x.ok ? icono('check') : t ? '–' : ''}</i></a>`; }).join('')}</nav>`;
    const fallos = j.i.filter(Boolean).filter(x => x !== id).map(x => libros.find(y => y.id === x)).filter(Boolean);
    const lista = fallos.length ? `<ul class="mfallos">${fallos.map(x => { const igual = x.autor === o.autor ? 'mismo autor' : x.pais === o.pais ? 'mismo país' : x.generos[0] === o.generos[0] ? 'mismo género' : ''; return `<li>${icono('cerrar')}<span>${esc(x.titulo)}</span>${igual ? `<small>${igual}</small>` : ''}</li>`; }).join('')}</ul>` : '';
    const pista = (k, cls = '') => `<li class="${cls}"><small>Pista ${k + 1}. ${PISTAS[k][0]}</small>${PISTAS[k][1]}</li>`;
    if (fin) {
      const { racha } = stats.rachaMisterio(), n = j.i.length;
      caja.innerHTML = `<div class="bvbox mfin"><div class="bv"><small class="jpaso">El libro misterioso</small>
        <a class="jcov" href="#/obra/${esc(id)}" tabindex="-1" aria-hidden="true"><img src="${esc(mini(o.portada))}" alt=""></a>
        <h1 tabindex="-1">${j.ok ? (n === 1 ? '¡A la primera!' : `Lo sacaste con ${n} pistas`) : 'Era este'}</h1><p><b>${esc(o.titulo)}</b><br>${esc(o.autor)}</p>
        ${esHoy && j.ok && j.h && racha > 1 ? `<p class="mracha">${icono('llama')} ${plural(racha, 'día')} seguidos</p>` : ''}
        <div class="jacc"><a class="btn pri" href="#/obra/${esc(id)}">Leer gratis</a><button data-comp>${icono('compartir')} Compartir</button></div>
        <p class="jmas">${esHoy ? 'Mañana sale otro. Mientras, puedes jugar los de estos días:' : 'Puedes jugar los otros días:'}</p></div>${otros}</div>`;
      if (nueva) caja.querySelector('h1').focus({ preventScroll: true });
      return;
    }
    caja.innerHTML = `<div class="mcab">${dibujo('anonimono', { vivo: true })}<div><h1>El libro misterioso</h1><p>${j.i.length ? 'Si no lo sabes, pide otra pista.' : 'Pssst. Está en Pa\'leer. ¿Cuál es?'}</p></div></div>
      <ul class="mpis">${pista(van - 1, nueva ? 'ult nueva' : 'ult')}</ul>
      <div class="mjug"><label for="mQ">¿Qué libro es?</label><input id="mQ" type="search" autocomplete="off" enterkeyhint="done" placeholder="Escribe el título o el autor"><div class="msug" aria-live="polite"></div>
      <div class="mpie"><span>Pista ${van} de ${TOTAL}</span><button data-otra>${van < TOTAL ? 'Otra pista' : 'Me rindo'}</button></div>${lista}</div>
      ${van > 1 ? `<ul class="mpis" aria-label="Pistas anteriores">${Array.from({ length: van - 1 }, (_, k) => pista(van - 2 - k)).join('')}</ul>` : ''}${otros}`;
    const q = caja.querySelector('#mQ'), sug = caja.querySelector('.msug');
    q.oninput = () => {
      const t = normal(q.value); if (t.length < 2) { sug.innerHTML = ''; return; }
      const l = libros.filter(x => !j.i.includes(x.id) && normal(x.titulo + ' ' + x.autor).includes(t)).sort((a, b) => normal(b.titulo).startsWith(t) - normal(a.titulo).startsWith(t));
      sug.innerHTML = l.length ? l.slice(0, 5).map(x => `<button data-id="${esc(x.id)}"><b>${esc(x.titulo)}</b><small>${esc(x.autor)}</small></button>`).join('') : '<p class="meta">Ese no está en Pa\'leer. Prueba con otro.</p>';
    };
  }
  function intentar(x) {
    const j = jugada(dia); if (termino(j)) return;
    j.o = id; j.i = [...j.i, x]; if (x === id) j.ok = 1; if (esHoy && dia === hoy()) j.h = 1;
    stats.guardarMisterio(dia, j); pintar(true);
    if (termino(j)) { scrollTo({ top: 0, behavior: 'instant' }); if (j.ok) avisar(); }
    else { scrollTo({ top: 0, behavior: 'smooth' }); }
  }
  caja.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.id) intentar(b.dataset.id);
    else if (b.dataset.otra !== undefined) intentar('');
    else if (b.dataset.comp !== undefined) { const j = jugada(dia), n = j.i.length; compartirEnlace({ title: 'El libro misterioso', text: `${j.ok ? `Adiviné el libro misterioso ${esHoy ? 'de hoy' : 'del ' + fechaDe(dia).toLocaleDateString('es', { day: 'numeric', month: 'long' })} con ${plural(n, 'pista')}.` : 'El libro misterioso me ganó.'} ¿Y tú?`, url: 'https://leer.beltec.me/#/misterio' + (esHoy ? '' : '/' + dia), menu: 'Compartir resultado', conTexto: true }); }
  };
  pintar();
}
