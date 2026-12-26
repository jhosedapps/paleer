/* Lector de manga, manhwa y cómic. Sin anuncios dentro del lector. */
import { $, esc, plural, store, toast, entrarLector, salirLector, openModal, closeModal, openSheet, closeSheet } from './util.js';
import * as ocr from './ocr.js';
import * as tr from './traducir.js';
import { abrirComentarios } from './comentarios.js';
import { icono } from './iconos.js';
import * as lecturas from './lecturas.js';
import * as juntos from './juntos.js';
import { entreCapitulos, pideAnuncioTraducir, primeraTraduccionUsada, verAnuncioTraducir } from './ads.js';
import { finVenta } from './venta.js';
import { DB } from './db.js';
import { aj, guardar, sencillo } from './ajustes.js';
import * as stats from './stats.js';
import { finCapitulo, celebrar } from './pandilla.js';
import { compartible, compartirVineta } from './compartir.js';
import { bajarPaginas, soltarPaginas } from './bajar.js';
import { hayAmbiente, abrirAmbiente } from './ambiente.js';
import { abrirDormir } from './dormir.js';
import { contarProblema, leyendo } from './problema.js';

const R = { s: null, ch: 0, urls: [], page: 0, mode: 'paged', dir: 'rtl', end: false, onClose: null };
const FIL = ['normal', 'noche', 'sepia'];
let saveT, hideT;

export function modoEfectivo(s) { return s.mode === 'auto' ? (s.kind === 'manhwa' ? aj.comic.modoManhwa : aj.comic.modoManga) : s.mode; }

function freeUrls() { [...(R.urlsEs || R.urls), ...(R.urlsEn || [])].forEach(u => u && u.startsWith('blob:') && URL.revokeObjectURL(u)); R.urls = []; R.urlsEs = []; R.urlsEn = []; }

export async function abrirComic(s, ch = 0, page = 0, { onClose, onAsBook, bajar, precargar, venta, autor, finalDe } = {}) {
  if (!s.chapters[ch]) return;
  if (bajar !== undefined) { R.bajar = bajar; R.precargar = precargar; R.venta = venta; R.autor = autor; R.finalDe = finalDe; }
  if (s.chapters[ch].falta && !await traer(s, ch)) return;
  if (onClose) R.onClose = onClose;
  if (onAsBook !== undefined) R.onAsBook = onAsBook;
  R.s = s; R.ch = ch; R.page = page || 0; R.end = false; R.mode = modoEfectivo(s); R.dir = s.dir;
  freeUrls();
  const c = s.chapters[ch];
  entrarLector(cerrarComic); lecturas.abrio(s, ch); juntos.abrio(s, ch);
  const rd = $('#rd'); rd.hidden = false; document.body.style.overflow = 'hidden';
  $('#rTitle').textContent = s.titulo; $('#rCh').textContent = c.name;
  // ya en español (obra del catálogo o detectado al traducir antes): no hay nada que traducir
  $('#rTr').hidden = idiomaDe(s) === 'es';
  if (R.langObra !== s.id) { R.lang = 'es'; R.langObra = s.id; }   // siempre abre en español
  const otra = s.versiones?.en?.episodios?.[ch];
  if (!otra) R.lang = 'es';
  $('#rLang').hidden = !otra;
  $('#rImg').hidden = true; compartible(s).then(o => { if (R.s === s) { R.obra = o; $('#rImg').hidden = !o; } });
  $('#rAsBook').hidden = !(s.formato === 'PDF' && s.src && R.onAsBook);
  $('#vs').hidden = true; $('#pg').hidden = true; $('#rLoad').hidden = false;
  const blobs = await Promise.all(Array.from({ length: c.count }, (_, i) => DB.blob(c.id + ':' + i)));
  R.urlsEs = blobs.map(b => b ? URL.createObjectURL(b) : '');
  if (R.lang === 'en' && !await traerIngles(s, ch)) R.lang = 'es';
  if (R.s !== s || R.ch !== ch || rd.hidden) return;
  R.urls = R.lang === 'en' ? R.urlsEn : R.urlsEs;
  pintarLang();
  $('#rLoad').hidden = true;
  if (R.page >= c.count) R.page = 0;
  s.progress = { ch, page: R.page, started: true }; s.updated = Date.now(); DB.put(s);
  if (!s.prueba) stats.empezar(s);
  applyFil(); render(true); showUI(); maybeHint();
  R.precargar?.(s, ch + 1);
}
/* Episodio del catálogo que aún no está en el dispositivo: se baja antes de abrirlo */
async function traer(s, ch) {
  return !!R.bajar && conReintento(`${s.chapters[ch].name} queda guardado para leer sin conexión.`, avisar => R.bajar(s, ch, avisar));
}
/* Las páginas en inglés no se guardan: se bajan al pedirlas y duran mientras el capítulo está abierto */
async function traerIngles(s, ch) {
  if (R.urlsEn.length) return true;
  const id = s.chapters[ch].id + ':en', paginas = s.versiones.en.episodios[ch].map(u => WEB + u);
  let blobs;
  if (!await conReintento(`${s.chapters[ch].name}, en inglés.`, async avisar => { blobs = await bajarPaginas(id, paginas, avisar); return true; })) return false;
  soltarPaginas(id);
  R.urlsEn = blobs.map(b => URL.createObjectURL(b));
  return true;
}
/* Muestra el avance de una descarga; si no se pudo, lo dice y deja reintentar. Devuelve false si la persona desiste. */
async function conReintento(normal, tarea) {
  let sigue = true, otraVez = null;
  const alVolver = () => otraVez?.(true); // volvió el internet: se intenta solo
  const m = openModal('', { onClose: () => { sigue = false; removeEventListener('online', alVolver); otraVez?.(false); } });
  addEventListener('online', alVolver);
  for (;;) {
    m.innerHTML = `<h2>Preparando el episodio…</h2><p class="meta" role="status">${esc(normal)}</p><div class="pbar"><i style="width:4%"></i></div>`;
    const texto = m.querySelector('.meta'), barra = m.querySelector('.pbar i');
    try {
      const listo = await tarea((x, reintentando) => {
        barra.style.width = Math.max(4, Math.round(x * 100)) + '%';
        const t = reintentando ? 'La señal está fallando. Lo estamos intentando otra vez…' : normal;
        if (texto.textContent !== t) texto.textContent = t;
      });
      if (!sigue) return false;
      closeModal(); return listo;
    } catch (e) {
      if (!sigue) return false;
      if (e?.name === 'QuotaExceededError') { closeModal(); toast('No hay espacio suficiente en el dispositivo'); return false; }
      m.innerHTML = `<h2>${navigator.onLine ? 'No pudimos bajar el episodio' : 'No hay internet'}</h2>
        <p class="meta" role="alert">${navigator.onLine ? 'Puede que la señal esté muy débil. Lo que ya bajó no se pierde.' : 'Apenas vuelva la señal seguimos solos. Lo que ya bajó no se pierde.'}</p>
        <div class="row" style="justify-content:flex-end;margin-top:20px"><button class="ghost" data-no>Ahora no</button><button class="pri" data-si>Reintentar</button></div>`;
      m.querySelector('[data-no]').onclick = closeModal;
      const si = m.querySelector('[data-si]'); si.focus({ preventScroll: true });
      const seguir = await new Promise(res => { otraVez = res; si.onclick = () => res(true); });
      otraVez = null;
      if (!seguir) return false;
    }
  }
}
export function cerrarComic() {
  quitarTraduccion();
  if ($('#rd').hidden) return;
  salirLector(); lecturas.cerro();
  stats.parar();
  freeUrls(); $('#rd').hidden = true; $('#hint').hidden = true; document.body.style.overflow = ''; $('#vs').innerHTML = ''; $('#pg').innerHTML = '';
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
  R.onClose && R.onClose();
}
function endHTML() {
  const s = R.s, last = R.ch >= s.chapters.length - 1, fin = R.finalDe?.(R.ch); // botón propio del episodio
  return `<div class="endc"><h2>${last ? (s.chapters.length > 1 ? '¡Terminaste la serie!' : '¡Terminaste!') : 'Capítulo terminado'}</h2><p>${esc(s.chapters[R.ch].name)}</p>${finCapitulo(s, R.ch, last, s.chapters.every((c, i) => c.read || i === R.ch))}<p class="erac">${icono('llama')} ${plural(stats.rachas().conHoy, 'día')} de racha</p>${fin ? `<a class="clasicof" href="${esc(fin.ir)}">${icono(fin.ico)} ${esc(fin.t)}</a>` : ''}<div class="row" style="justify-content:center">${last ? '' : `<button class="pri" data-act="next">Siguiente: ${esc(s.chapters[R.ch + 1].name)}</button>`}<button data-act="close">Volver</button></div>${juntos.botonFin(s, R.ch)}${finVenta(R.venta, R.autor)}${s.obra ? '<button data-act="coment" style="margin-top:12px">' + icono('comentario') + ' Comentarios del capítulo</button>' : ''}</div>`;
}
const WEB = window.Capacitor?.isNativePlatform?.() ? 'https://leer.beltec.me/' : '';
const idiomaDe = s => s.idioma || (s.origen === 'catalogo' ? 'es' : null);
function pintarLang() { $('#rLang').textContent = R.lang === 'en' ? 'Español' : 'English'; $('#rLang').setAttribute('aria-label', R.lang === 'en' ? 'Leer en español' : 'Leer en inglés'); }
$('#rLang').onclick = async e => {
  e.stopPropagation();
  const otra = R.s.versiones?.en?.episodios?.[R.ch]; if (!otra) return;
  const s = R.s, ch = R.ch;
  if (R.lang === 'es' && !await traerIngles(s, ch)) return;
  if (R.s !== s || R.ch !== ch || $('#rd').hidden) return;
  R.lang = R.lang === 'en' ? 'es' : 'en';
  R.urls = R.lang === 'en' ? R.urlsEn : R.urlsEs;
  pintarLang(); render(true); showUI();
  toast(R.lang === 'en' ? 'Reading in English' : 'Leyendo en español');
};
function render(restore) {
  quitarTraduccion();
  const vs = $('#vs'), pg = $('#pg'), c = R.s.chapters[R.ch];
  $('#rd').classList.toggle('porpag', R.mode === 'paged');
  $('#rMode').textContent = R.mode === 'vertical' ? 'Modo: vertical' : 'Modo: páginas';
  $('#rDir').hidden = R.mode !== 'paged';
  $('#rDir').textContent = R.dir === 'rtl' ? 'Sentido: derecha → izquierda' : 'Sentido: izquierda → derecha';
  $('#rPrev').disabled = R.ch === 0; $('#rNext').disabled = R.ch >= R.s.chapters.length - 1;
  $('#rPrev').hidden = $('#rNext').hidden = R.s.chapters.length < 2;
  const sl = $('#rSl'); sl.max = Math.max(0, c.count - 1); sl.dir = R.mode === 'paged' && R.dir === 'rtl' ? 'rtl' : 'ltr';
  if (R.mode === 'vertical') {
    pg.hidden = true; pg.innerHTML = ''; vs.hidden = false;
    vs.innerHTML = R.urls.map((u, i) => `<img src="${u}" alt="Página ${i + 1}" data-i="${i}" loading="${i < 4 ? 'eager' : 'lazy'}">`).join('') + endHTML();
    vs.scrollTop = 0;
    if (restore && R.page > 0) { const t = R.page, imgs = [...vs.querySelectorAll('img')].slice(0, t + 1); Promise.all(imgs.map(i => i.decode().catch(() => {}))).then(() => { if (imgs[t]) { imgs[t].scrollIntoView(); R.page = t; updSlider(); } }); }
    updSlider();
  } else { vs.hidden = true; vs.innerHTML = ''; pg.hidden = false; showPage(); }
}
function updSlider() { const n = R.s.chapters[R.ch].count; $('#sAnt').disabled = !R.end && R.page === 0; $('#sSig').disabled = R.end; $('#rSl').value = R.page; $('#rNum').textContent = R.end ? 'Fin' : `${R.page + 1} / ${n}`; }
function saveProg() { clearTimeout(saveT); saveT = setTimeout(() => { R.s.progress = { ch: R.ch, page: R.page, started: true }; R.s.updated = Date.now(); DB.put(R.s); }, 500); }
function markRead() {
  celebrar(); lecturas.termino(R.s, R.ch);
  const c = R.s.chapters[R.ch];
  if (!c.read) { c.read = true; if (R.s.prueba) return; R.s.updated = Date.now(); DB.put(R.s); stats.capituloLeido(); if (R.s.chapters.every(x => x.read)) stats.terminado(R.s.id); juntos.termino(R.s); }
}
function showPage() {
  quitarTraduccion();
  const pg = $('#pg');
  if (R.end) { pg.innerHTML = endHTML(); markRead(); }
  else { pg.innerHTML = `<img src="${R.urls[R.page]}" alt="Página ${R.page + 1}">`; if (R.urls[R.page + 1]) { const i = new Image(); i.src = R.urls[R.page + 1]; } }
  updSlider(); saveProg();
}
function go(d) {
  if (R.mode !== 'paged') return;
  const n = R.s.chapters[R.ch].count;
  if (R.end) { if (d < 0) { R.end = false; R.page = n - 1; showPage(); } return; }
  const p = R.page + d; if (p < 0) return;
  if (p >= n) { R.end = true; showPage(); return; }
  R.page = p; showPage();
}
function act(a) { if (a === 'coment') abrirComentarios(R.s.obra, R.ch, R.s.chapters[R.ch].name); else if (a === 'next') { const s = R.s, c = R.ch + 1; entreCapitulos(s).finally(() => abrirComic(s, c, 0)); } else if (a === 'close') cerrarComic(); }
function showUI() { $('#rd').classList.remove('hide'); clearTimeout(hideT); if (!sencillo()) hideT = setTimeout(() => $('#rd').classList.add('hide'), 2800); }
function toggleUI() { if (sencillo() || $('#rd').classList.contains('hide')) showUI(); else { clearTimeout(hideT); $('#rd').classList.add('hide'); } }
function applyFil() { const r = $('#rd'); r.classList.remove('f-noche', 'f-sepia'); if (aj.comic.filtro !== 'normal') r.classList.add('f-' + aj.comic.filtro); $('#rFil').textContent = 'Filtro: ' + aj.comic.filtro; }

function maybeHint() {
  const k = 'hint-' + R.mode; if (sencillo() || store.get(k)) return;
  const items = R.mode === 'vertical'
    ? [['↓', 'Desliza hacia abajo para leer de corrido.'], ['•', 'Toca la pantalla para mostrar u ocultar los controles.'], ['⇄', 'En los controles puedes cambiar a modo por páginas.']]
    : [['⇆', R.dir === 'rtl' ? 'Toca el borde izquierdo o desliza a la derecha para avanzar (estilo manga).' : 'Toca el borde derecho o desliza a la izquierda para avanzar.'], ['•', 'Toca el centro para mostrar u ocultar los controles.'], ['⇄', 'En los controles puedes cambiar el sentido o pasar a modo vertical.']];
  $('#hintList').innerHTML = items.map(([a, b]) => `<li><i>${a}</i><span>${b}</span></li>`).join('');
  $('#hint').hidden = false; $('#hintOk').onclick = () => { $('#hint').hidden = true; store.set(k, 1); };
}

/* ---------- eventos ---------- */
const vs = $('#vs'), pg = $('#pg'); let raf = 0, px = 0, py = 0, swiped = false;
vs.addEventListener('scroll', () => {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const mid = vs.getBoundingClientRect().top + vs.clientHeight * .4; let p = 0;
    for (const im of vs.querySelectorAll('img')) { if (im.getBoundingClientRect().top <= mid) p = +im.dataset.i; else break; }
    if (p !== R.page) { R.page = p; updSlider(); saveProg(); }
    if (vs.scrollTop + vs.clientHeight >= vs.scrollHeight - 60) markRead();
  });
}, { passive: true });
vs.addEventListener('click', e => { if (e.target.closest('a')) return; const a = e.target.closest('[data-act]'); if (a) act(a.dataset.act); else toggleUI(); });
pg.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; swiped = false; });
pg.addEventListener('pointerup', e => { const dx = e.clientX - px; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - py)) { swiped = true; go((R.dir === 'rtl' ? dx > 0 : dx < 0) ? 1 : -1); } });
pg.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a) { act(a.dataset.act); return; }
  if (swiped) { swiped = false; return; }
  if (R.end) return;
  const x = e.clientX / innerWidth;
  if (x < .3) go(R.dir === 'rtl' ? 1 : -1); else if (x > .7) go(R.dir === 'rtl' ? -1 : 1); else toggleUI();
});
$('#rSl').addEventListener('input', e => {
  const v = +e.target.value; R.page = v; R.end = false;
  if (R.mode === 'paged') showPage(); else { const im = vs.querySelector(`img[data-i="${v}"]`); if (im) im.scrollIntoView(); updSlider(); saveProg(); }
  showUI();
});
$('#rClose').onclick = cerrarComic;
$('#sAnt').onclick = () => go(-1); $('#sSig').onclick = () => go(1);
$('#rPrev').onclick = () => abrirComic(R.s, R.ch - 1, 0);
$('#rNext').onclick = () => abrirComic(R.s, R.ch + 1, 0);
$('#rMode').onclick = () => { R.mode = R.mode === 'vertical' ? 'paged' : 'vertical'; R.s.mode = R.mode; R.end = false; DB.put(R.s); render(true); showUI(); maybeHint(); };
$('#rDir').onclick = () => { R.dir = R.dir === 'rtl' ? 'ltr' : 'rtl'; R.s.dir = R.dir; DB.put(R.s); render(false); showUI(); };
$('#rFil').onclick = () => { aj.comic.filtro = FIL[(FIL.indexOf(aj.comic.filtro) + 1) % FIL.length]; guardar('comic'); applyFil(); showUI(); };
$('#rFull').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('#rd').requestFullscreen(); } catch { toast('Pantalla completa no disponible aquí'); } };
$('#rAmb').onclick = abrirAmbiente; $('#rAmb').hidden = !hayAmbiente; $('#rDor').onclick = abrirDormir;
$('#rProb').onclick = () => contarProblema(leyendo(R.s, R.s.chapters[R.ch].name, `capítulo ${R.ch + 1}, ${R.end ? 'al final' : 'página ' + (R.page + 1)}, modo ${R.mode === 'vertical' ? 'vertical' : 'páginas'}${R.lang === 'en' ? ', en inglés' : ''}`));
$('#rImg').onclick = () => { const im = imgActual(); compartirVineta(R.obra, R.urls, R.mode === 'vertical' && im?.dataset.i ? +im.dataset.i : R.page); };
$('#rAsBook').onclick = () => { const s = R.s, f = R.onAsBook; cerrarComic(); f && f(s); };
document.addEventListener('keydown', e => {
  if ($('#rd').hidden || !$('#modal').hidden || !$('#sheet').hidden) return;
  if (e.key === 'Escape') cerrarComic();
  else if (R.mode === 'paged' && e.key === 'ArrowRight') go(R.dir === 'rtl' ? -1 : 1);
  else if (R.mode === 'paged' && e.key === 'ArrowLeft') go(R.dir === 'rtl' ? 1 : -1);
  else if (R.mode === 'paged' && (e.key === ' ' || e.key === 'PageDown')) { e.preventDefault(); go(1); }
});

/* ---------- traducir la página (OCR + traducción, todo en el dispositivo) ---------- */
const NOMBRES = { en: 'Inglés', ja: 'Japonés', ko: 'Coreano', zh: 'Chino', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán' };
function imgActual() {
  if (!$('#pg').hidden) return $('#pg img');
  const imgs = [...$('#vs').querySelectorAll('img')], mid = innerHeight / 2;
  return imgs.find(im => { const r = im.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; }) || imgs.find(im => im.getBoundingClientRect().bottom > 0);
}
function quitarTraduccion() { document.querySelectorAll('#rd .trcapa').forEach(e => e.remove()); $('#rTr').classList.remove('on'); }
$('#rTr').onclick = e => {
  e.stopPropagation();
  if ($('#rd .trcapa')) { quitarTraduccion(); return; }
  if (!tr.motor() || !ocr.motor()) { openSheet(`<h3>Traducir la página</h3><p class="meta">Este navegador no puede traducir dentro del dispositivo. Prueba con la app de Android de Pa'leer o con Chrome, Firefox o Brave actualizados.</p>`); return; }
  const soloMotor = tr.idiomasMotor();
  const ids = ocr.idiomas().filter(k => !soloMotor || soloMotor.includes(k)), act = ids.includes(aj.comic.idioma) ? aj.comic.idioma : ids[0];
  const box = openSheet(`<h3>Traducir esta página al español</h3>
    <label class="meta trde">Idioma del cómic <select id="trOcr">${ids.map(k => `<option value="${k}" ${k === act ? 'selected' : ''}>${NOMBRES[k] || k}</option>`).join('')}</select></label>
    <p class="meta" style="font-size:13px"><span id="trPeso"></span>Se hace en tu dispositivo; la página no se sube a ningún lado.</p>
    <button class="pri" id="trGo">Traducir</button>`);
  const pesoTxt = async () => { const p = await tr.pesoDescarga(box.querySelector('#trOcr').value); box.querySelector('#trPeso').textContent = p ? `La primera vez se descarga el traductor (${p}, una sola vez). ` : ''; };
  box.querySelector('#trOcr').onchange = pesoTxt; pesoTxt();
  box.querySelector('#trGo').onclick = () => { aj.comic.idioma = box.querySelector('#trOcr').value; guardar('comic'); closeSheet(); conPermiso(() => traducirPagina(aj.comic.idioma)); };
};
/* Oferta del anuncio opcional: pantalla aparte y opaca, sin el cómic detrás */
function conPermiso(traducir) {
  if (!pideAnuncioTraducir()) { traducir(); return; }
  const m = $('#modal'); let sigue = true;
  const b = openModal(`<div class="tIco">${icono('regalo')}</div><h2>Traduce gratis por 24 horas</h2>
    <p class="meta">Mira un anuncio completo y traduce todas las páginas que quieras durante 24 horas. Si no quieres, puedes seguir leyendo normal.</p>
    <div class="row" style="justify-content:center;margin-top:20px"><button data-no>Ahora no</button><button class="pri" data-ver>Ver anuncio</button></div>`,
    { cls: 'tour', onClose: () => { sigue = false; m.classList.remove('sola'); } });
  m.classList.add('sola');
  b.querySelector('[data-no]').onclick = closeModal;
  b.querySelector('[data-ver]').onclick = async e => {
    e.target.disabled = true; e.target.textContent = 'Cargando el anuncio…';
    const r = await verAnuncioTraducir(() => sigue);
    if (!sigue) return;
    closeModal();
    if (r === 'cancelado') { toast('Cerraste el anuncio antes de terminar. Puedes intentarlo de nuevo cuando quieras.'); return; }
    toast(r === 'premio' ? '¡Listo! Traduce gratis por 24 horas' : 'El anuncio no cargó. Traducimos igual.');
    traducir();
  };
}
async function traducirPagina(idioma) {
  const img = imgActual(); if (!img || !img.src) return;
  const cont = img.parentElement;
  const capa = document.createElement('div'); capa.className = 'trcapa';
  capa.innerHTML = '<div class="trest">Leyendo la página…</div>';
  Object.assign(capa.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px' });
  cont.appendChild(capa); $('#rTr').classList.add('on');
  const est = capa.querySelector('.trest');
  try {
    const blob = await (await fetch(img.src)).blob();
    const bloques = await ocr.leer(blob, idioma, (st, p) => { est.textContent = (st.startsWith('loading') ? 'Preparando el lector de texto… ' : 'Leyendo la página… ') + Math.round((p || 0) * 100) + '%'; });
    if (!capa.isConnected) return;
    if (!bloques.length) { est.textContent = 'No encontré texto en esta página'; setTimeout(() => capa.isConnected && quitarTraduccion(), 2000); return; }
    const detectado = await tr.detectar(bloques.map(b => b.texto).join(' '));
    if (detectado && !R.s.idioma) { R.s.idioma = detectado; DB.put(R.s); }
    if (detectado === 'es') { $('#rTr').hidden = true; est.textContent = 'Esta página ya está en español'; setTimeout(() => capa.isConnected && quitarTraduccion(), 2500); return; }
    est.textContent = 'Traduciendo…';
    const W = img.naturalWidth, H = img.naturalHeight, k = img.offsetWidth / W;
    for (const b of bloques) {
      const t = await tr.traducir(b.texto, idioma, p => { est.textContent = `Descargando el traductor… ${Math.round(p * 100)}%`; });
      if (!capa.isConnected) return;
      const g = document.createElement('div'); g.className = 'trglobo'; g.textContent = t;
      const w = b.w * k, h = b.h * k;
      Object.assign(g.style, { left: b.x / W * 100 + '%', top: b.y / H * 100 + '%', width: b.w / W * 100 + '%', minHeight: b.h / H * 100 + '%',
        fontSize: Math.max(9, Math.min(20, Math.sqrt(w * h / Math.max(8, t.length) / 0.55))) + 'px' });
      g.onclick = ev => { ev.stopPropagation(); g.classList.toggle('ver'); };
      capa.appendChild(g);
    }
    est.remove(); primeraTraduccionUsada();
  } catch (err) {
    console.warn('traducir', err && (err.stack || err.message || err)); est.textContent = 'No se pudo traducir. Si es la primera vez, necesitas internet para descargar el idioma.';
    setTimeout(() => capa.isConnected && quitarTraduccion(), 3500);
  }
}
