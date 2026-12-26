/* «Mi cuaderno» (#/cuaderno): las frases subrayadas, las notas y las palabras buscadas de todos los libros, juntas.
   No guarda nada nuevo: las frases y notas están en DB (js/db.js) y las palabras en js/palabras.js.
   Tocar una frase abre el libro ahí sin mover por dónde iba la persona (`visita`, en js/libro.js). */
import { esc, plural, toast, openSheet, closeSheet } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import { DB } from './db.js';
import { normal } from './buscar.js';
import { compartible, compartirFrase } from './compartir.js';
import * as dicc from './dicc.js';
import * as pal from './palabras.js';

let tab = 'frases';
export async function resumen() { // lo que dice la tarjeta de Mi biblioteca
  const n = (await DB.todasNotas()).length, p = Object.keys(pal.palabras()).length;
  return [n && plural(n, 'frase'), p && plural(p, 'palabra')].filter(Boolean).join(' y ') || 'Tus frases, notas y palabras, en un solo lugar';
}
const COLOR = /^#[0-9a-f]{3,8}$/i;

/* titulos: id de la obra → título, también de los libros que falta volver a abrir · abrir(id, cap, p) · editar(nota, luego) */
export async function vCuaderno(view, { titulos, tiene, abrir, editar }) {
  let notas = await DB.todasNotas(); const imagen = new Map();
  for (const id of new Set(notas.map(n => n.libro))) if (tiene(id)) imagen.set(id, await compartible(tiene(id)));
  view.innerHTML = `<div class="wrap cuad"><div class="libh"><h1>Mi cuaderno</h1></div><div class="seg" role="group" aria-label="Qué ver"></div>
    <input type="search" id="cuQ" autocomplete="off" hidden><div class="cul"></div></div>`;
  const caja = view.firstChild, seg = caja.querySelector('.seg'), q = caja.querySelector('#cuQ'), cul = caja.querySelector('.cul');
  const vacio = (t, d) => `<div class="nada">${dibujo('topoema', { cls: 'pjg' })}<h2>${t}</h2><p class="meta">${d}</p></div>`;
  const nadie = '<p class="meta">No hay nada con esas letras.</p>';

  function frases() {
    if (!notas.length) return vacio('Aún no hay frases', 'Mientras lees, deja presionada una frase y elige un color para subrayarla, o escríbele una nota.');
    const t = normal(q.value), libros = new Map();
    for (const n of notas) if (!t || normal(n.texto + ' ' + n.nota + ' ' + (titulos.get(n.libro) || '')).includes(t)) libros.set(n.libro, [...libros.get(n.libro) || [], n]);
    const ult = l => Math.max(...l.map(n => n.editada || n.fecha || 0));
    return [...libros].sort((a, b) => ult(b[1]) - ult(a[1])).map(([id, l]) => `<section><h2>${esc(titulos.get(id) || 'Un libro que ya no está')}</h2><ul>${l.sort((a, b) => a.cap - b.cap || a.p - b.p || a.s - b.s).map(n => `
      <li data-n="${esc(n.id)}" style="--c:${COLOR.test(n.color) ? n.color : '#7c5cff'}"><${tiene(id) ? 'button data-a="ir"' : 'div'} class="cuf"><q>${esc(n.texto.trim())}</q>${n.nota ? `<span>${esc(n.nota)}</span>` : ''}</${tiene(id) ? 'button' : 'div'}>
        <div class="cua"><button data-a="nota" aria-label="${n.nota ? 'Cambiar la nota' : 'Escribir una nota'}">${icono('lapiz')}</button>${imagen.get(id) ? `<button data-a="img" aria-label="Compartir como imagen">${icono('compartir')}</button>` : ''}<button data-a="copiar" aria-label="Copiar">${icono('cartas')}</button><button data-a="quitar" aria-label="Quitar">${icono('basura')}</button></div></li>`).join('')}</ul></section>`).join('') || nadie;
  }
  function listaPalabras() {
    const p = Object.entries(pal.palabras()), t = normal(q.value), l = p.filter(([w]) => !t || normal(w).includes(t));
    if (!p.length) return vacio('Aún no hay palabras', 'Mientras lees, deja presionada una palabra y toca «Definir». Quedará aquí, con la frase donde la encontraste.');
    return l.length ? `<ul class="cup">${l.map(([w, d]) => `<li><button data-w="${esc(w)}"><b>${esc(w)}</b>${d.x ? `<span>${esc(d.x)}</span>` : ''}<small>${esc(d.t)}</small></button></li>`).join('')}</ul>` : nadie;
  }
  function pintar() {
    const np = Object.keys(pal.palabras()).length, n = tab === 'frases' ? notas.length : np;
    seg.innerHTML = [['frases', 'Frases y notas', notas.length], ['palabras', 'Palabras', np]].map(([k, l, c]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}">${l}${c ? ` · ${c}` : ''}</button>`).join('');
    q.hidden = n < 8 && !q.value; q.placeholder = tab === 'frases' ? 'Buscar en tus frases y notas' : 'Buscar una palabra'; q.setAttribute('aria-label', q.placeholder);
    cul.innerHTML = tab === 'frases' ? frases() : listaPalabras();
  }
  /* Quitar se puede deshacer: donde estaba queda un renglón con el botón */
  function deshacer(li, texto, volver) {
    li.className = 'cud'; li.innerHTML = `<span>${texto}</span><button>Deshacer</button>`;
    const b = li.querySelector('button'); b.onclick = async e => { e.stopPropagation(); await volver(); pintar(); }; b.focus({ preventScroll: true });
  }
  async function verPalabra(w, li) {
    const d = pal.palabras()[w]; if (!d) return;
    const box = openSheet(`<div id="cuD"><p class="meta">Buscando «${esc(w)}»…</p></div>${d.x ? `<p class="cux">«${esc(d.x)}»<small>${esc(d.t)}</small></p>` : ''}
      <div class="row">${tiene(d.l) ? `<button class="pri" data-ir>Abrir en el libro</button>` : ''}<button data-quitar>${icono('basura')} Quitar del cuaderno</button></div>`);
    box.onclick = e => {
      if (e.target.closest('[data-ir]')) { closeSheet(); abrir(d.l, d.c, d.p); }
      else if (e.target.closest('[data-quitar]')) { closeSheet(); pal.quitar(w); deshacer(li, 'Palabra quitada', () => pal.poner(w, d)); }
    };
    const res = box.querySelector('#cuD');
    try { res.innerHTML = dicc.html(await dicc.buscar(w)); }
    catch { res.innerHTML = `<div class="dict"><div class="lema">${esc(w)}</div><p class="meta">No se pudo abrir el diccionario. Revisa tu conexión.</p></div>`; }
  }
  seg.onclick = e => { const b = e.target.closest('[data-t]'); if (b && b.dataset.t !== tab) { tab = b.dataset.t; q.value = ''; pintar(); seg.querySelector('.on').focus(); } };
  q.oninput = () => { cul.innerHTML = tab === 'frases' ? frases() : listaPalabras(); };
  cul.onclick = async e => {
    const w = e.target.closest('[data-w]'); if (w) { verPalabra(w.dataset.w, w.closest('li')); return; }
    const a = e.target.closest('[data-a]')?.dataset.a, li = e.target.closest('[data-n]'), n = li && notas.find(x => x.id === li.dataset.n); if (!a || !n) return;
    if (a === 'ir') abrir(n.libro, n.cap, n.p);
    else if (a === 'nota') editar(n, pintar);
    else if (a === 'img') compartirFrase(imagen.get(n.libro), n.texto);
    else if (a === 'copiar') { try { await navigator.clipboard.writeText(`«${n.texto.trim()}»${n.nota ? '\n' + n.nota : ''}\n${titulos.get(n.libro) || ''}`.trim()); toast('Copiado'); } catch { toast('No se pudo copiar'); } }
    else if (a === 'quitar') { await DB.delNota(n.id); notas = notas.filter(x => x !== n); deshacer(li, n.nota ? 'Frase y nota quitadas' : 'Frase quitada', async () => { await DB.putNota(n); notas.push(n); }); }
  };
  pintar();
}
