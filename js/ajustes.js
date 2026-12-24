/* Ajustes de lectura: unos para libros y otros para manga/cómic */
import { store, esc } from './util.js';

export const DEF = {
  libro: { tam: matchMedia('(max-width:600px)').matches ? 18 : 20, fuente: 'serif', inter: 1.7, tema: 'oscuro', margen: 'normal', justificar: false, regla: false, vel: 1, voz: '', modo: 'scroll', elegido: false },
  comic: { filtro: 'normal', modoManga: 'paged', modoManhwa: 'vertical', sentido: 'rtl' }
};
/* Ajustes guardados antes de que existiera «Márgenes»: el ancho pasa a su margen equivalente.
   El 20 era la letra de entrada y se guardaba sola al tocar cualquier ajuste: quien lo tiene pasa a la nueva. */
function alDia(g) {
  if (g.margen || !Object.keys(g).length) return g;
  const { ancho, tam, ...resto } = g;
  if (tam && tam !== 20) resto.tam = tam;
  resto.margen = { 560: 'amplio', 860: 'angosto' }[ancho] || 'normal';
  return resto;
}
/* Modo sencillo (js/sencillo.js): tiene sus propios ajustes de libro, para que al volver al modo normal cada quien
   encuentre su letra y su fondo como los dejó. Mientras está activo, aj.libro son esos. */
const SENCILLO = { tam: 26, inter: 1.6, tema: 'claro', margen: 'angosto', elegido: true };
export const TAM = { libro: [14, 32], sencillo: [20, 44] };
let modo = store.get('modo', null); // null: nunca ha respondido «¿Quién va a leer?»
export const sencillo = () => modo === 'sencillo';
export const modoElegido = () => modo;
export function ponerModo(m) { modo = m; store.set('modo', m); recargar(); }

export const aj = {};
export function recargar() {
  const libro = { ...DEF.libro, ...alDia(store.get('aj-libro', {}) || {}) };
  aj.libro = sencillo() ? { ...DEF.libro, voz: libro.voz, ...SENCILLO, ...store.get('aj-sencillo', {}), modo: 'scroll' } : libro;
  aj.comic = { ...DEF.comic, ...store.get('aj-comic', {}) };
}
recargar();
export function guardar(tipo) { store.set('aj-' + (tipo === 'libro' && sencillo() ? 'sencillo' : tipo), aj[tipo]); }
export function cambiarLetra(d) { // modo sencillo; devuelve false si ya no da más
  const [min, max] = TAM.sencillo, t = Math.min(max, Math.max(min, aj.libro.tam + d));
  if (t === aj.libro.tam) return false;
  aj.libro.tam = t; guardar('libro'); return true;
}

const FUENTES = { dislexia: "'Paleer Dislexia','Outfit',sans-serif", serif: "'Literata',Georgia,serif", sans: "'Outfit',system-ui,sans-serif", sistema: 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif' };
// margen: espacio a cada lado en celular; ancho: lo que puede medir el texto en pantallas grandes
const MARGENES = { angosto: [22, 860], normal: [36, 680], amplio: [52, 560] };
export function aplicarLibro(el) {
  const a = aj.libro, [margen, ancho] = MARGENES[a.margen] || MARGENES.normal;
  el.style.setProperty('--rfs', a.tam + 'px');
  el.style.setProperty('--rlh', a.inter);
  el.style.setProperty('--rw', ancho + 'px');
  el.style.setProperty('--rm', margen + 'px');
  el.style.setProperty('--rfont', FUENTES[a.fuente] || FUENTES.serif);
  el.classList.remove('t-oscuro', 't-negro', 't-sepia', 't-claro');
  el.classList.add('t-' + a.tema);
  el.querySelector('.btext')?.classList.toggle('just', a.justificar);
  el.classList.toggle('paginas', a.modo !== 'scroll');
  el.classList.toggle('conregla', a.regla); // por páginas, el texto deja sitio para los botones de la regla
}

const opt = (k, v, label, cur) => `<button data-k="${k}" data-v="${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${label}</button>`;

export function htmlLibro() {
  const a = aj.libro;
  return `
  <div class="setrow"><span>Cómo leer</span><div class="row">${opt('modo', 'scroll', 'Deslizar hacia abajo', a.modo)}${opt('modo', 'paginas', 'Pasar página', a.modo)}${opt('modo', 'hoja', 'Hoja de libro', a.modo)}</div></div>
  <div class="setrow"><span>Tamaño</span><div class="row"><button data-step="tam:-1" aria-label="Letra más pequeña">A−</button><b style="min-width:44px;text-align:center">${a.tam}</b><button data-step="tam:1" aria-label="Letra más grande">A+</button></div></div>
  <div class="setrow"><span>Letra</span><div class="row">${opt('fuente', 'serif', 'Clásica', a.fuente)}${opt('fuente', 'sans', 'Moderna', a.fuente)}${opt('fuente', 'sistema', 'Del sistema', a.fuente)}${opt('fuente', 'dislexia', 'Para dislexia', a.fuente)}</div></div>
  <div class="setrow"><span>Fondo</span><div class="row themes">
    <button data-k="tema" data-v="oscuro" class="${a.tema === 'oscuro' ? 'on' : ''}" style="background:#15120f;color:#ebe3d6" aria-label="Noche">Aa</button>
    <button data-k="tema" data-v="negro" class="${a.tema === 'negro' ? 'on' : ''}" style="background:#000;color:#d8d6e0" aria-label="Negro">Aa</button>
    <button data-k="tema" data-v="sepia" class="${a.tema === 'sepia' ? 'on' : ''}" style="background:#f4ecd8;color:#3b2f22" aria-label="Sepia">Aa</button>
    <button data-k="tema" data-v="claro" class="${a.tema === 'claro' ? 'on' : ''}" style="background:#f8f3e8;color:#2a251e" aria-label="Papel">Aa</button></div></div>
  <div class="setrow"><span>Interlineado</span><div class="row">${opt('inter', 1.45, 'Junto', a.inter)}${opt('inter', 1.7, 'Normal', a.inter)}${opt('inter', 2, 'Amplio', a.inter)}</div></div>
  <div class="setrow"><span>Márgenes</span><div class="row">${opt('margen', 'angosto', 'Angosto', a.margen)}${opt('margen', 'normal', 'Normal', a.margen)}${opt('margen', 'amplio', 'Amplio', a.margen)}</div></div>
  <div class="setrow"><span>Alinear</span><div class="row">${opt('justificar', false, 'Izquierda', a.justificar)}${opt('justificar', true, 'Justificado', a.justificar)}</div></div>
  <div class="setrow"><span>Regla</span><div class="row">${opt('regla', false, 'No', a.regla)}${opt('regla', true, 'Resaltar la línea que lees', a.regla)}</div></div>`;
}
export function htmlComic() {
  const a = aj.comic;
  return `
  <div class="setrow"><span>Manga</span><div class="row">${opt('modoManga', 'paged', 'Por páginas', a.modoManga)}${opt('modoManga', 'vertical', 'Vertical', a.modoManga)}</div></div>
  <div class="setrow"><span>Manhwa</span><div class="row">${opt('modoManhwa', 'vertical', 'Vertical', a.modoManhwa)}${opt('modoManhwa', 'paged', 'Por páginas', a.modoManhwa)}</div></div>
  <div class="setrow"><span>Sentido manga</span><div class="row">${opt('sentido', 'rtl', 'Derecha a izquierda', a.sentido)}${opt('sentido', 'ltr', 'Izquierda a derecha', a.sentido)}</div></div>
  <div class="setrow"><span>Filtro</span><div class="row">${opt('filtro', 'normal', 'Normal', a.filtro)}${opt('filtro', 'noche', 'Noche', a.filtro)}${opt('filtro', 'sepia', 'Sepia', a.filtro)}</div></div>`;
}

/* Conecta los botones de un panel de ajustes; onChange se llama tras cada cambio */
export function conectar(root, tipo, onChange) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-k],[data-step]'); if (!b || !root.contains(b)) return;
    const a = aj[tipo];
    if (b.dataset.step) {
      const [k, d] = b.dataset.step.split(':');
      a[k] = Math.min(TAM.libro[1], Math.max(TAM.libro[0], a[k] + Number(d)));
    } else {
      const k = b.dataset.k, v = b.dataset.v, base = DEF[tipo][k];
      a[k] = typeof base === 'number' ? Number(v) : typeof base === 'boolean' ? v === 'true' : v;
    }
    guardar(tipo);
    const host = b.closest('[data-aj]');
    if (host) host.innerHTML = tipo === 'libro' ? htmlLibro() : htmlComic();
    onChange && onChange();
  });
}
