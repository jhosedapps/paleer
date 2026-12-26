export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
export const plural = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`;
export const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let tt;
export function toast(m) {
  const t = $('#toast'); t.textContent = m; t.hidden = false;
  clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3200);
}

/* Las portadas del catálogo tienen una copia pequeña para tarjetas y listas (las arma herramientas/miniaturas.py).
   Si a una obra le falta la suya, se muestra la grande. */
const MINI = 'data/portadas/mini/';
export const mini = u => /^data\/portadas\/[^/]+\.jpg$/.test(u || '') ? u.replace('data/portadas/', MINI).replace(/jpg$/, 'webp') : u;
document.addEventListener('error', e => {
  const im = e.target, u = im.tagName === 'IMG' && im.getAttribute('src');
  if (u && u.startsWith(MINI)) im.src = u.replace(MINI, 'data/portadas/').replace(/webp$/, 'jpg');
}, true);

export const VERSION_APP = '1.0.1'; // subirla con cada AAB
export const TERMINOS = 'https://beltec.me/paleer/terminos.html', PRIVACIDAD = 'https://beltec.me/paleer/privacidad.html';

export const store = {
  get(k, def) { try { const v = localStorage.getItem('paleer-' + k); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem('paleer-' + k, JSON.stringify(v)); } catch {} }
};

export const ico = d => `<svg viewBox="0 0 24 24">${d}</svg>`;

/* Modal centrado y hoja inferior reutilizables */
let modalClose = null;
export function openModal(html, { onClose, cls = '' } = {}) {
  const m = $('#modal'), b = $('#mbox');
  b.className = 'box ' + cls; b.innerHTML = html; m.hidden = false;
  modalClose = onClose || null;
  b.scrollTop = 0;
  setTimeout(() => { // sin saltar hasta el botón: en textos largos se abría por el final
    const campo = b.querySelector('[autofocus]');
    if (campo) campo.focus(); else b.querySelector('button,input,select,textarea')?.focus({ preventScroll: true });
  }, 30);
  return b;
}
export function closeModal() { $('#modal').hidden = true; $('#mbox').innerHTML = ''; const f = modalClose; modalClose = null; f && f(); }
let sheetClose = null;
export function openSheet(html, { onClose } = {}) {
  const s = $('#sheet'), b = $('#sbox');
  b.onclick = null; // la hoja se reutiliza: que no quede el toque del panel anterior
  b.innerHTML = `<button class="x" data-x>Cerrar</button>` + html; s.hidden = false; sheetClose = onClose || null;
  return b;
}
export function closeSheet() { $('#sheet').hidden = true; $('#sbox').innerHTML = ''; const f = sheetClose; sheetClose = null; f && f(); }
document.addEventListener('click', e => {
  if (e.target.id === 'modal') closeModal();
  if (e.target.id === 'sheet' || e.target.closest('#sbox [data-x]')) closeSheet();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#sheet').hidden) { closeSheet(); e.stopImmediatePropagation(); }
  else if (!$('#modal').hidden) { closeModal(); e.stopImmediatePropagation(); }
}, true);

/* Portada de reserva cuando una obra propia no tiene imagen */
export function placeholderCover(title) {
  return `<div class="ph">${esc(title)}</div>`;
}

/* Botón atrás del celular: cierra el lector abierto en vez de salir de la página */
let lectorAbierto = null, ignorarPop = false;
export function entrarLector(cerrar) {
  if (!lectorAbierto) history.pushState({ paleerLector: 1 }, '');
  lectorAbierto = cerrar;
  dispatchEvent(new CustomEvent('paleer:lector', { detail: true }));
}
export function salirLector() {
  if (!lectorAbierto) return;
  lectorAbierto = null;
  dispatchEvent(new CustomEvent('paleer:lector', { detail: false }));
  if (history.state?.paleerLector) { ignorarPop = true; history.back(); }
}
export function olvidarLector() { lectorAbierto = null; dispatchEvent(new CustomEvent('paleer:lector', { detail: false })); }
addEventListener('popstate', () => {
  if (ignorarPop) { ignorarPop = false; return; }
  if (!lectorAbierto) return;
  if (!$('#sheet').hidden) closeSheet();
  if (!$('#modal').hidden) closeModal();
  const f = lectorAbierto; lectorAbierto = null; dispatchEvent(new CustomEvent('paleer:lector', { detail: false })); f();
});
