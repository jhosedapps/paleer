/* «Mis listas»: cada persona junta obras del catálogo en listas con su nombre («Para llorar», «Para el bus») y las comparte.
   Viven en este dispositivo y van en la copia de seguridad (js/copia.js). No hay servidor: el enlace para compartir
   lleva adentro el nombre y las obras, así que quien lo abre ve la lista como estaba ese día.
   Los archivos propios no entran: son privados y no se comparten.
   #/listas · #/lista/<id> (la mía) · #/compartida/<nombre>/<obra~obra~obra> (la de alguien) */
import { store, uid, esc, plural, toast, openModal, closeModal, mini } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import { buscar } from './buscar.js';
import { compartirEnlace } from './compartir.js';

const ID = /^[\w-]{1,120}$/, NOMBRE = 40, MAX = 100, OBRAS = 100; // con más obras el enlace no cabe en un mensaje
const IDEAS = ['Para llorar', 'Para el bus', 'Para antes de dormir', 'Para reír', 'Para regalar'];
const nombrar = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, NOMBRE).trim() : '';
const soloIds = v => [...new Set((Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && ID.test(x)))].slice(0, OBRAS);
const fecha = v => Number.isFinite(v) && v > 0 ? Math.min(v, Date.now()) : 0;

/* ---------- datos: { id, nombre, obras: [ids], editada } ---------- */
export const limpiar = v => (Array.isArray(v) ? v : []).filter(l => l && typeof l.id === 'string' && ID.test(l.id) && nombrar(l.nombre)).slice(0, MAX)
  .map(l => ({ id: l.id, nombre: nombrar(l.nombre), obras: soloIds(l.obras), editada: fecha(l.editada) }));
export const listas = () => limpiar(store.get('listas', [])).sort((a, b) => b.editada - a.editada);
const guardar = l => store.set('listas', l);
const lista = id => listas().find(l => l.id === id);
/* Recuperar una copia: suma las que faltan; en las repetidas junta las obras y deja el nombre más reciente */
export function unir(otras) {
  const aqui = new Map(listas().map(l => [l.id, l]));
  for (const c of otras) {
    const l = aqui.get(c.id);
    if (!l) { if (aqui.size < MAX) aqui.set(c.id, c); continue; }
    const [a, b] = c.editada > l.editada ? [c, l] : [l, c];
    aqui.set(c.id, { ...a, obras: soloIds([...a.obras, ...b.obras]) });
  }
  guardar([...aqui.values()]);
}
function cambiar(id, d) { guardar(listas().map(l => l.id === id ? { ...l, ...d, editada: Date.now() } : l)); }
function crear(nombre, obras = []) {
  nombre = nombrar(nombre); if (!nombre) { toast('Escribe un nombre para la lista'); return null; }
  const l = listas(); if (l.length >= MAX) { toast(`Puedes tener hasta ${MAX} listas`); return null; }
  const n = { id: uid(), nombre, obras: soloIds(obras), editada: Date.now() };
  guardar([n, ...l]); return n;
}
/* Pone o quita una obra. Devuelve si quedó puesta. */
function alternar(id, obra) {
  const l = lista(id); if (!l) return false;
  const si = !l.obras.includes(obra);
  if (si && l.obras.length >= OBRAS) { toast(`En una lista caben hasta ${OBRAS} obras`); return false; }
  cambiar(id, { obras: si ? [...l.obras, obra] : l.obras.filter(x => x !== obra) });
  return si;
}
export const resumen = () => { const n = listas().length; return n ? plural(n, 'lista') : 'Arma las tuyas y compártelas'; };

/* ---------- compartir ---------- */
const codificar = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const enlace = l => `https://leer.beltec.me/#/compartida/${codificar(l.nombre)}/${l.obras.join('~')}`;
const compartir = l => compartirEnlace({ title: l.nombre, text: `Mira mi lista «${l.nombre}» en Pa'leer. Todo se lee gratis.`, menu: 'Compartir lista', url: enlace(l) });

/* ---------- piezas ---------- */
const deLista = (l, catalogo) => l.obras.map(id => catalogo.obras.find(o => o.id === id)).filter(Boolean);
const cuantas = n => n ? plural(n, 'obra') : 'Sin obras todavía';
const formulario = (valor, boton) => `<form class="lnue"><input name="n" maxlength="${NOMBRE}" value="${esc(valor)}" placeholder="Nombre de la lista" aria-label="Nombre de la lista" autocomplete="off" enterkeyhint="done"><button class="pri">${boton}</button></form>`;
const faltan = n => n ? `<p class="meta">${n === 1 ? 'Una obra de esta lista ya no está' : `${n} obras de esta lista ya no están`} en el catálogo.</p>` : '';

function pedirNombre({ titulo, valor = '', boton, listo }) {
  const usados = new Set(listas().map(l => l.nombre)), ideas = valor ? [] : IDEAS.filter(x => !usados.has(x));
  const m = openModal(`<h2>${titulo}</h2>${formulario(valor, boton)}${ideas.length ? `<div class="genres lide" role="group" aria-label="Ideas de nombre">${ideas.map(x => `<button data-idea>${esc(x)}</button>`).join('')}</div>` : ''}`);
  const f = m.querySelector('form'); f.n.setAttribute('autofocus', '');
  m.querySelector('.lide')?.addEventListener('click', e => { const b = e.target.closest('[data-idea]'); if (b) { f.n.value = b.textContent; f.n.focus(); } });
  f.onsubmit = e => { e.preventDefault(); listo(f.n.value); };
}

/* Desde la ficha de una obra: en cuáles listas va. `luego` se llama al cerrar. */
export function elegirListas(o, luego) {
  if (!listas().length) {
    pedirNombre({ titulo: 'Tu primera lista', boton: 'Crear', listo: n => { const l = crear(n, [o.id]); if (l) { closeModal(); toast(`Quedó en «${l.nombre}». Está en Mi biblioteca, en «Mis listas»`); luego(); } } });
    return;
  }
  const m = openModal(`<h2>¿A cuál lista va?</h2><p class="meta">${esc(o.titulo)}</p><div class="lele"></div>${formulario('', 'Crear')}<div class="row lfin"><button data-ok>Listo</button></div>`, { onClose: luego });
  const caja = m.querySelector('.lele'), f = m.querySelector('form'); f.n.placeholder = 'Otra lista nueva';
  const orden = listas().map(l => l.id); // que no salten de lugar al tocarlas
  const pintar = () => { caja.innerHTML = orden.map(lista).filter(Boolean).map(l => `<button data-l="${esc(l.id)}" aria-pressed="${l.obras.includes(o.id)}"><span><b>${esc(l.nombre)}</b><small>${cuantas(l.obras.length)}</small></span>${icono('check')}</button>`).join(''); };
  caja.onclick = e => { const id = e.target.closest('[data-l]')?.dataset.l; if (!id) return; alternar(id, o.id); pintar(); caja.querySelector(`[data-l="${id}"]`).focus(); };
  f.onsubmit = e => { e.preventDefault(); const l = crear(f.n.value, [o.id]); if (l) { orden.unshift(l.id); f.reset(); pintar(); } };
  m.querySelector('[data-ok]').onclick = closeModal;
  pintar();
}
export const enAlguna = id => listas().some(l => l.obras.includes(id));

/* Agregar o quitar obras desde la lista misma */
function elegirObras(id, catalogo, luego) {
  const m = openModal(`<div class="lcab"><h2>Agregar o quitar</h2><button class="pri" data-ok>Listo</button></div>
    <input type="search" class="lq" placeholder="Título, autor o género" aria-label="Buscar obras" autocomplete="off" enterkeyhint="search"><div class="lele"></div>`, { onClose: luego });
  const q = m.querySelector('.lq'), caja = m.querySelector('.lele'), antes = new Set(lista(id).obras);
  const todas = [...catalogo.obras.filter(o => antes.has(o.id)), ...catalogo.obras.filter(o => !antes.has(o.id))];
  const pintar = () => {
    const t = q.value.trim(), en = new Set(lista(id).obras);
    const l = t ? buscar(catalogo.obras, t, o => ({ titulo: o.titulo, autor: o.autor, extra: [...o.generos, o.pais] })) : todas;
    caja.innerHTML = l.map(o => `<button data-o="${esc(o.id)}" aria-pressed="${en.has(o.id)}"><img src="${esc(mini(o.portada))}" alt="" loading="lazy"><span><b>${esc(o.titulo)}</b><small>${esc(o.autor)}</small></span>${icono('check')}</button>`).join('') || '<p class="meta">No hay obras con esas letras.</p>';
  };
  q.oninput = pintar;
  q.onkeydown = e => { if (e.key === 'Enter') q.blur(); };
  caja.onclick = e => { const b = e.target.closest('[data-o]'); if (b) b.setAttribute('aria-pressed', alternar(id, b.dataset.o)); };
  m.querySelector('[data-ok]').onclick = closeModal;
  pintar();
}

/* ---------- pantallas ---------- */
export function vListas(view, catalogo) {
  const l = listas();
  view.innerHTML = `<div class="wrap vlis"><button class="back" data-back>← Mi biblioteca</button>
    <div class="libh"><h1>Mis listas</h1>${l.length ? '<button class="pri" data-nueva>+ Nueva lista</button>' : ''}</div>
    ${l.length ? `<div class="lisg">${l.map(x => { const o = deLista(x, catalogo); return `<a href="#/lista/${esc(x.id)}"><span class="labn">${o.slice(0, 3).map(y => `<img src="${esc(mini(y.portada))}" alt="" loading="lazy">`).join('') || icono('mas')}</span><b>${esc(x.nombre)}</b><small>${cuantas(o.length)}</small></a>`; }).join('')}</div>`
    : `<div class="nada">${dibujo('leechuza', { cls: 'pjg' })}<h2>Arma tu primera lista</h2><p class="meta">Junta lo que quieras leer o recomendar, ponle un nombre y compártela con quien quieras.</p><button class="pri" data-nueva>Nueva lista</button></div>`}</div>`;
  view.querySelector('[data-back]').onclick = () => location.hash = '#/biblioteca';
  view.querySelector('[data-nueva]').onclick = () => pedirNombre({ titulo: 'Nueva lista', boton: 'Crear', listo: n => { const x = crear(n); if (x) { closeModal(); location.hash = '#/lista/' + x.id; } } });
}

/* Devuelve false si esa lista no existe */
export function vLista(view, catalogo, id, tarjeta) {
  if (!lista(id)) return false;
  const aqui = location.hash;
  const pintar = () => {
    const l = lista(id); if (!l || location.hash !== aqui) return;
    const o = deLista(l, catalogo);
    view.innerHTML = `<div class="wrap vlis"><button class="back" data-back>← Mis listas</button>
      <h1>${esc(l.nombre)}</h1><p class="meta">${cuantas(o.length)}</p>
      <div class="acciones">${o.length ? `<button data-comp>${icono('compartir')} Compartir</button>` : ''}<button data-nombre>${icono('lapiz')} Nombre</button><button data-borrar>${icono('basura')} Eliminar</button></div>
      <button class="${o.length ? '' : 'pri '}lagr" data-obras>${o.length ? 'Agregar o quitar obras' : '+ Agregar obras'}</button>
      <div class="grid">${o.map(x => tarjeta(x)).join('')}</div>${faltan(l.obras.length - o.length)}</div>`;
    view.querySelector('[data-back]').onclick = () => location.hash = '#/listas';
    view.querySelector('[data-comp]')?.addEventListener('click', () => compartir({ ...l, obras: o.map(x => x.id) }));
    view.querySelector('[data-obras]').onclick = () => elegirObras(id, catalogo, pintar);
    view.querySelector('[data-nombre]').onclick = () => pedirNombre({ titulo: 'Cambiar el nombre', valor: l.nombre, boton: 'Guardar', listo: n => { if (!nombrar(n)) { toast('Escribe un nombre para la lista'); return; } cambiar(id, { nombre: nombrar(n) }); closeModal(); pintar(); } });
    view.querySelector('[data-borrar]').onclick = () => {
      const m = openModal(`<h2>¿Eliminar «${esc(l.nombre)}»?</h2><p class="meta">Solo se borra la lista. Las obras, tu avance y tus notas siguen igual. Quien ya tenga el enlace podrá seguir abriéndola.</p>
        <div class="row lfin"><button data-c>Cancelar</button><button class="pri" data-ok>Sí, eliminar</button></div>`);
      m.querySelector('[data-c]').onclick = closeModal;
      m.querySelector('[data-ok]').onclick = () => { guardar(listas().filter(x => x.id !== id)); closeModal(); toast('Lista eliminada'); location.replace('#/listas'); };
    };
  };
  pintar();
  return true;
}

/* La lista de alguien más: se ve y, si gusta, se guarda una copia propia */
export function vCompartida(view, catalogo, nombre, ids, tarjeta) {
  const l = { nombre: nombrar(nombre) || 'Lista sin nombre', obras: soloIds((ids || '').split('~')) }, o = deLista(l, catalogo);
  if (!o.length) return false;
  const mia = () => listas().find(x => x.nombre === l.nombre && x.obras.join() === l.obras.join());
  view.innerHTML = `<div class="wrap vlis"><p class="kind">Una lista que te compartieron</p><h1>${esc(l.nombre)}</h1><p class="meta">${cuantas(o.length)}. Todo se lee gratis.</p>
    <div class="row"><button class="pri" data-mia>${mia() ? 'Ver en Mis listas' : 'Guardar en Mis listas'}</button><a class="btn" href="#/explorar">Ver más obras</a></div>
    <div class="grid">${o.map(x => tarjeta(x)).join('')}</div>${faltan(l.obras.length - o.length)}</div>`;
  view.querySelector('[data-mia]').onclick = e => {
    const x = mia(); if (x) { location.hash = '#/lista/' + x.id; return; }
    if (crear(l.nombre, l.obras)) { e.target.textContent = 'Ver en Mis listas'; toast('Guardada. Está en Mi biblioteca, en «Mis listas»'); }
  };
  return true;
}
