/* Comentarios por capítulo (solo obras del catálogo). */
import { $, esc, toast, store, openSheet } from './util.js';
import * as nube from './nube.js';

const hace = f => {
  const s = (Date.now() - new Date(f)) / 1000;
  if (s < 60) return 'ahora'; if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`; if (s < 2592000) return `hace ${Math.floor(s / 86400)} d`;
  return new Date(f).toLocaleDateString('es');
};

export function abrirComentarios(obra, cap, titulo) {
  const apodo = store.get('apodo', '');
  const box = openSheet(`<h3>Comentarios</h3><p class="meta" style="margin-top:-6px">${esc(titulo)}</p>
    <form id="cmF" class="cmf">
      ${apodo ? '' : '<input id="cmA" maxlength="24" minlength="2" placeholder="Tu apodo (se verá en tus comentarios)" required>'}
      <textarea id="cmT" maxlength="500" rows="3" placeholder="¿Qué te pareció este capítulo?" required></textarea>
      <div class="row" style="justify-content:space-between"><label class="meta"><input type="checkbox" id="cmS"> Tiene spoiler</label><button class="pri" id="cmB">Publicar</button></div>
      <p class="meta" style="font-size:12px">Sé amable. No se permiten enlaces. Los comentarios con 3 reportes se ocultan solos.${apodo ? ` Comentas como <b>${esc(apodo)}</b>.` : ''}</p>
    </form>
    <div id="cmL" class="cml"><p class="meta">Cargando…</p></div>`);
  const lista = box.querySelector('#cmL');
  const pintar = async () => {
    try {
      const cs = await nube.comentarios(obra, cap), yo = nube.miId();
      lista.innerHTML = cs.length ? cs.map(c => `<div class="cm" data-id="${c.id}"><div class="cmh"><b>${esc(c.apodo)}</b><small>${hace(c.creado)}</small>
        ${c.autor === yo ? '<button class="ghost" data-c="borrar">Borrar</button>' : '<button class="ghost" data-c="reportar">Reportar</button>'}</div>
        ${c.spoiler ? `<p class="spo" data-c="ver">Spoiler: toca para ver</p><p hidden>${esc(c.texto)}</p>` : `<p>${esc(c.texto)}</p>`}</div>`).join('')
        : '<p class="meta">Aún no hay comentarios. ¡Sé el primero!</p>';
    } catch { lista.innerHTML = '<p class="meta">No se pudieron cargar los comentarios. Revisa tu conexión.</p>'; }
  };
  lista.addEventListener('click', async e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id;
    if (b.dataset.c === 'ver') { b.nextElementSibling.hidden = false; b.remove(); return; }
    try {
      if (b.dataset.c === 'borrar') { await nube.borrar(id); toast('Comentario borrado'); }
      else { await nube.reportar(id); toast('Gracias, lo revisaremos'); b.remove(); return; }
      pintar();
    } catch (err) { toast(err.status === 409 ? 'Ya lo reportaste' : 'No se pudo. Intenta de nuevo'); }
  });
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
