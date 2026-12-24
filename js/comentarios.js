/* Comentarios por capítulo y en la ficha de la obra (solo obras del catálogo). */
import { $, esc, toast, store, openSheet, TERMINOS } from './util.js';
import * as nube from './nube.js';
import { dibujo } from './pandilla.js';
import { bloqueado, bloquear, desbloquear } from './bloqueados.js';

const hace = f => {
  const s = (Date.now() - new Date(f)) / 1000;
  if (s < 60) return 'ahora'; if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`; if (s < 2592000) return `hace ${Math.floor(s / 86400)} d`;
  return new Date(f).toLocaleDateString('es');
};

/* `donde`: capítulo, para la ficha · `tapa`: por qué va tapado, si no debe verse de entrada */
const tarjeta = (c, yo, { donde = '', tapa = c.spoiler ? 'Spoiler: toca para ver' : '' } = {}) => `<div class="cm" data-id="${c.id}" data-autor="${esc(c.autor)}"><div class="cmh"><b>${esc(c.apodo)}</b><small>${donde ? esc(donde) + ' · ' : ''}${hace(c.creado)}</small>
  ${c.autor === yo ? '<button class="ghost" data-c="borrar">Borrar</button>' : ''}</div>
  ${tapa ? `<button class="spo" data-c="ver">${tapa}</button><p hidden>${esc(c.texto)}</p>` : `<p>${esc(c.texto)}</p>`}
  ${c.autor === yo ? '' : '<div class="cma"><button class="ghost" data-c="reportar">Reportar</button><button class="ghost" data-c="bloquear">Bloquear</button></div>'}</div>`;

/* Bloquear: se van todos los comentarios de esa persona, y en el lugar del que se tocó queda cómo deshacerlo */
let tocado = null; // el aviso recién puesto, mientras se guarda la lista
function quitarDe(cm) {
  const { autor } = cm.dataset, apodo = cm.querySelector('.cmh b').textContent, lista = cm.parentElement;
  const nota = document.createElement('div'); nota.className = 'cm cmbloq';
  nota.innerHTML = `<p role="status">Ya no verás los comentarios de <b>${esc(apodo)}</b>. Lo puedes cambiar en Perfil.</p><button class="ghost">Deshacer</button>`;
  nota.querySelector('button').onclick = () => desbloquear(autor); // el aviso de la lista vuelve a pintar
  cm.before(nota);
  for (const x of [...lista.children]) if (x.dataset.autor === autor) x.remove();
  nota.querySelector('button').focus({ preventScroll: true });
  tocado = nota; bloquear(autor, apodo); tocado = null;
}
/* Repinta si la lista de bloqueados cambió en otra parte. Donde se acaba de bloquear no: ahí está el botón «Deshacer». */
function alCambiarBloqueos(caja, pintar) {
  const f = () => {
    if (!caja.isConnected) { removeEventListener('paleer:bloqueados', f); return; }
    if (caja.contains(tocado)) return;
    pintar();
  };
  addEventListener('paleer:bloqueados', f);
}

const alTocar = pintar => async e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id;
  if (b.dataset.c === 'bloquear') { quitarDe(b.closest('.cm')); return; }
  if (b.dataset.c === 'ver') { b.nextElementSibling.hidden = false; b.remove(); return; }
  try {
    if (b.dataset.c === 'borrar') { await nube.borrar(id); toast('Comentario borrado'); }
    else { await nube.reportar(id); toast('Gracias, lo revisaremos'); b.remove(); return; }
    pintar();
  } catch (err) { toast(err.status === 409 ? 'Ya lo reportaste' : 'No se pudo. Intenta de nuevo'); }
};

const SOLO_BLOQUEADOS = 'Aquí solo hay comentarios de personas que bloqueaste.';

/* En la ficha: los últimos de toda la obra. Solo se leen; se escriben al terminar cada capítulo.
   `leido(cap)` dice si la persona ya pasó por ahí: lo de más adelante va tapado, porque puede contar la historia.
   Se piden cuando la sección está por verse, para no gastar datos de quien no baja hasta ahí. */
export function comentariosFicha(caja, { obra, quien, leido, nombreCap }) {
  const aviso = t => `<div class="cmvacio">${dibujo(quien)}<p>${t}</p></div>`;
  let todos = false;
  const pintar = async () => {
    let cs;
    try { cs = await nube.comentariosDeObra(obra); }
    catch { caja.innerHTML = aviso('Los comentarios necesitan internet. Cuando vuelva la conexión, aparecen aquí.'); return; }
    if (!cs.length) { caja.innerHTML = aviso('Nadie ha comentado todavía. Al terminar un capítulo puedes dejar el primero.'); return; }
    cs = cs.filter(c => !bloqueado(c.autor));
    if (!cs.length) { caja.innerHTML = aviso(SOLO_BLOQUEADOS); return; }
    const yo = nube.miId(), tapado = c => c.autor !== yo && (c.spoiler || !leido(c.cap));
    cs = [...cs.filter(c => !tapado(c)), ...cs.filter(tapado)]; // primero lo que se puede leer sin arruinar nada
    const ver = () => {
      cs = cs.filter(c => !bloqueado(c.autor)); // pudo bloquear a alguien antes de tocar «Ver más»
      caja.innerHTML = `<div class="cml">${(todos ? cs : cs.slice(0, 3)).map(c => tarjeta(c, yo, { donde: nombreCap(c.cap), tapa: !tapado(c) ? '' : c.spoiler ? 'Spoiler: toca para ver' : 'Habla de un capítulo que no has leído: toca para ver' })).join('')}</div>
        ${!todos && cs.length > 3 ? `<button data-mas>Ver más comentarios (${cs.length - 3})</button>` : ''}`;
      caja.querySelector('[data-mas]')?.addEventListener('click', () => { todos = true; ver(); });
    };
    ver();
  };
  caja.addEventListener('click', alTocar(pintar));
  alCambiarBloqueos(caja, pintar);
  if (!('IntersectionObserver' in window)) { pintar(); return; }
  const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); pintar(); } }, { rootMargin: '300px' });
  o.observe(caja);
}

export function abrirComentarios(obra, cap, titulo) {
  const apodo = store.get('apodo', '');
  const box = openSheet(`<h3>Comentarios</h3><p class="meta" style="margin-top:-6px">${esc(titulo)}</p>
    <form id="cmF" class="cmf">
      ${apodo ? '' : '<input id="cmA" maxlength="24" minlength="2" placeholder="Tu apodo (se verá en tus comentarios)" required>'}
      <textarea id="cmT" maxlength="500" rows="3" placeholder="¿Qué te pareció este capítulo?" required></textarea>
      <div class="row" style="justify-content:space-between"><label class="meta"><input type="checkbox" id="cmS"> Tiene spoiler</label><button class="pri" id="cmB">Publicar</button></div>
      <p class="meta" style="font-size:12px">Sé amable. No se permiten enlaces. Los comentarios con 3 reportes se ocultan solos. Al publicar aceptas los <a href="${TERMINOS}" target="_blank" rel="noopener">Términos</a>.${apodo ? ` Comentas como <b>${esc(apodo)}</b>.` : ''}</p>
    </form>
    <div id="cmL" class="cml"><p class="meta">Cargando…</p></div>`);
  const lista = box.querySelector('#cmL');
  const pintar = async () => {
    try {
      const todos = await nube.comentarios(obra, cap), yo = nube.miId(), cs = todos.filter(c => !bloqueado(c.autor));
      lista.innerHTML = cs.length ? cs.map(c => tarjeta(c, yo)).join('')
        : todos.length ? `<p class="meta">${SOLO_BLOQUEADOS}</p>` : '<p class="meta">Aún no hay comentarios. ¡Sé el primero!</p>';
    } catch { lista.innerHTML = '<p class="meta">No se pudieron cargar los comentarios. Revisa tu conexión.</p>'; }
  };
  lista.addEventListener('click', alTocar(pintar));
  alCambiarBloqueos(lista, pintar);
  box.querySelector('#cmF').onsubmit = async e => {
    e.preventDefault();
    const a = box.querySelector('#cmA'), nom = (a ? a.value : store.get('apodo', '')).trim(), txt = box.querySelector('#cmT').value.trim();
    if (nom.length < 2) { toast('Escribe un apodo de al menos 2 letras'); return; }
    if (!txt) return;
    if (/https?:\/\/|www\.|\.(com|net|org|io|me|co)\b/i.test(txt)) { toast('Los comentarios no pueden llevar enlaces'); return; }
    const btn = box.querySelector('#cmB'); btn.disabled = true;
    try {
      await nube.comentar(obra, cap, nom, txt, box.querySelector('#cmS').checked);
      if (a) { store.set('apodo', nom); a.remove(); }
      box.querySelector('#cmT').value = ''; box.querySelector('#cmS').checked = false;
      toast('Comentario publicado'); pintar();
    } catch (err) { toast(/segundos/.test(err.message) ? 'Espera unos segundos antes de comentar otra vez' : 'No se pudo publicar. Revisa tu conexión'); }
    finally { btn.disabled = false; }
  };
  pintar();
}
