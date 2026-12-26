/* Lector de libros: novelas, clásicos, EPUB, TXT, PDF de texto, MOBI/AZW3 y FB2.
   Diccionario al seleccionar, subrayado con notas, marcadores y posición guardada sola. */
import { $, $$, esc, uid, toast, openSheet, closeSheet, openModal, closeModal, entrarLector, salirLector } from './util.js';
import { contarProblema, leyendo } from './problema.js';
import { DB } from './db.js';
import { aj, aplicarLibro, htmlLibro, conectar, guardar, sencillo, cambiarLetra } from './ajustes.js';
import * as dicc from './dicc.js';
import * as tr from './traducir.js';
import { abrirComentarios } from './comentarios.js';
import { icono } from './iconos.js';
import { entreCapitulos } from './ads.js';
import * as lecturas from './lecturas.js';
import * as juntos from './juntos.js';
import * as stats from './stats.js';
import { finCapitulo, celebrar } from './pandilla.js';
import { compartible, compartirFrase, textoDeRango } from './compartir.js';
import { hayAmbiente, abrirAmbiente, bajarAmbiente } from './ambiente.js';
import { crearRegla } from './regla.js';
import { abrirDormir, estadoDormir, revisarSueno, volumen } from './dormir.js';
import * as palabras from './palabras.js';
import { hayRecuerdo, tocaRecordar, abrirRecuerdo } from './recuerdo.js';

const B = { it: null, ch: 0, notas: [], urls: [], onClose: null, onAsComic: null };
const bk = $('#bk'), sc = $('#bScroll'), tx = $('#bText');
let saveT, lastY = 0, raf = 0;
const regla = crearRegla({ bk, sc, tx, pag: () => pag(), pasar: d => pasar(d), callada: () => voz.activo || sencillo() });

const totalPal = it => it.caps.reduce((a, c) => a + (c.n || 1), 0);

export async function abrirLibro(it, { ch, p, ultima, visita, onClose, onAsComic } = {}) {
  B.it = it; if (onClose) B.onClose = onClose; if (onAsComic !== undefined) B.onAsComic = onAsComic;
  const pr = it.progress || {};
  B.ch = ch ?? (pr.started ? pr.ch : 0);
  const pos = p ?? (pr.started && B.ch === pr.ch ? pr.p : 0);
  // `visita`: vino a ver una frase de Mi cuaderno. Por dónde iba no se mueve hasta que lea más allá de las dos.
  B.visita = visita && pr.started ? (pr.ch > B.ch || pr.ch === B.ch && pr.p > pos + 2 ? { ch: pr.ch, p: pr.p } : { ch: B.ch, p: pos + 2 }) : null;
  // si vuelve después de varios días a donde iba, primero se le recuerda qué pasó (`ultima`: la última vez que lo leyó)
  const recordar = !visita && B.ch === pr.ch && tocaRecordar(it, ultima ?? it.updated);
  entrarLector(cerrarLibro);
  bk.hidden = false; document.body.style.overflow = 'hidden';
  aplicarLibro(bk);
  $('#bTitle').textContent = it.titulo;
  $('#bAsComic').hidden = !(it.formato === 'PDF' && it.src && B.onAsComic);
  B.imagen = null; // la ficha de la obra, si sus frases se pueden compartir
  compartible(it).then(o => { if (B.it === it) { B.imagen = o; hlBar.querySelector('[data-hl="img"]').hidden = !o; } });
  B.notas = await DB.notas(it.id);
  if (!it.prueba) stats.empezar(it);
  dicc.precargar();
  await cargarCap(B.ch, pos); buscarGrabadas();
  mostrarBarras();
 
  if (!aj.libro.elegido) { aj.libro.elegido = true; guardar('libro'); toast('Cambia la forma de leer y el fondo en Aa'); }
  else if (recordar) abrirRecuerdo(it, { pos: { ch: B.ch, p: pos }, espera: 1500, vigente: () => !bk.hidden && B.it === it && $('#sheet').hidden });
}

export function cerrarLibro() {
  if (bk.hidden) return;
  salirLector(); voz.parar(); lecturas.cerro();
  guardarPos(true); stats.parar();
  bk.hidden = true; document.body.style.overflow = ''; tx.innerHTML = ''; ocultarSel(); liberar();
  B.onClose && B.onClose();
}
function liberar() { B.urls.forEach(u => URL.revokeObjectURL(u)); B.urls = []; }

/* idioma del libro: se detecta una vez con el texto y se guarda; si es español no se ofrece Traducir */
async function idiomaLibro(it) {
  const boton = document.querySelector('[data-sel="tr"]');
  const poner = () => { boton.hidden = (it.idioma || (it.origen === 'catalogo' ? 'es' : null)) === 'es'; };
  poner();
  if (it.idioma || it.origen === 'catalogo') return;
  const muestra = tx.textContent.replace(/\s+/g, ' ').slice(0, 1500);
  if (muestra.length < 200) return;
  const l = await tr.detectar(muestra);
  if (l && B.it === it) { it.idioma = l; DB.put(it); poner(); }
}
async function cargarCap(ch, p = 0) {
  const it = B.it; B.ch = ch; liberar(); lecturas.abrio(it, ch); juntos.abrio(it, ch);
  const html = await DB.blob(`${it.id}:c:${ch}`);
  const c = it.caps[ch];
  const ult = ch >= it.caps.length - 1;
  const num = /^cap[ií]tulo/i.test(c.t) ? `${ch + 1} de ${it.caps.length}` : `Capítulo ${ch + 1} de ${it.caps.length}`;
  const dr = stats.rachas().conHoy;
  tx.innerHTML = `<h2 class="cht" data-num="${esc(num)}">${esc(c.t)}</h2>${html || '<p>(No se pudo cargar este capítulo)</p>'}
    <div class="chend" data-fin><h3>${ult ? '¡Terminaste el libro!' : 'Capítulo terminado'}</h3>
    ${finCapitulo(it, ch, ult, ult)}
    <div class="chst"><span><b>${dr}</b>${dr === 1 ? 'día de racha' : 'días de racha'}</span><span><b>${Math.round((ch + 1) / it.caps.length * 100)}%</b>del libro</span></div>${ult ? '<button data-nav="close">Cerrar libro</button>' : `<button class="pri" data-nav="next">Siguiente: ${esc(it.caps[ch + 1].t)}</button>`}${ch > 0 ? '<button data-nav="prev">Capítulo anterior</button>' : ''}${juntos.botonFin(it, ch)}${it.obra ? '<button data-nav="coment">' + icono('comentario') + ' Comentarios del capítulo</button>' : ''}</div>`;
  idiomaLibro(it);
  const prim = tx.children[1];
  const norm = x => (x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  if (prim && /^H[1-4]$/.test(prim.tagName) && norm(prim.textContent) === norm(c.t)) prim.remove();
  $$(':scope > :not([data-fin])', tx).forEach((el, i) => el.dataset.i = i);
  for (const im of $$('img[data-blob]', tx)) { const b = await DB.blob(im.dataset.blob); if (b) { const u = URL.createObjectURL(b); B.urls.push(u); im.src = u; } else im.remove(); }
  $('#bCh').textContent = c.t;
  aplicarNotas();
  const el = p ? tx.querySelector(`[data-i="${p}"]`) : null;
  if (pag()) { prepararPaginas(); sc.scrollLeft = 0; if (el) irABloque(el, false); }
  else { sc.scrollLeft = 0; sc.scrollTop = el ? el.offsetTop - 80 : 0; }
  lastY = sc.scrollTop;
  actualizarPos(); regla.desdeCero(); regla.pintar();
}

/* ---------- modo pasar página (columnas) ---------- */
const pag = () => aj.libro.modo !== 'scroll';
let pw = 0;
function prepararPaginas() {
  pw = sc.clientWidth; hojaCap = -1;
  bk.style.setProperty('--pw', pw + 'px');
  tx.style.columnWidth = pw + 'px';
}
const paginas = () => Math.max(1, Math.round(sc.scrollWidth / pw));
const paginaActual = () => Math.round(sc.scrollLeft / pw);
function irAPagina(n, suave = true) {
  n = Math.max(0, Math.min(paginas() - 1, n));
  sc.scrollTo({ left: n * pw, behavior: suave ? 'smooth' : 'instant' });
}
function irABloque(el, suave = true) {
  const r = el.getClientRects()[0] || el.getBoundingClientRect();
  irAPagina(Math.floor((r.left - sc.getBoundingClientRect().left + sc.scrollLeft + 2) / pw), suave);
}
function pasar(d) {
  const n = paginaActual() + d;
  if (n < 0 || n >= paginas()) return;
  ocultarSel();
  if (aj.libro.modo === 'hoja' && !regla.activa() && !matchMedia('(prefers-reduced-motion: reduce)').matches) hojaVuelta(paginaActual(), n);
  else irAPagina(n);
}

/* «Hoja de libro»: la hoja se dobla como papel de verdad.
   La esquina sigue al dedo (o a una curva suave al tocar). La línea del doblez es la mediatriz entre
   la esquina y el dedo: de un lado queda la página, del otro se ve el dorso de la hoja y, debajo, la siguiente.
   Solo se recalculan recortes (clip-path) y degradados, sin librerías. */
let hoja = null, hojaCap = -1, girando = false, anim = 0;
function prepararHoja() {
  if (!hoja) {
    hoja = document.createElement('div'); hoja.className = 'hoja';
    hoja.innerHTML = '<div class="hfrente"></div><div class="hbajo"></div><div class="hdorso"></div>';
    bk.appendChild(hoja);
  }
  const fr = hoja.querySelector('.hfrente');
  if (hojaCap !== B.ch || !fr.querySelector('.btext')) {
    fr.innerHTML = '';
    const c = tx.cloneNode(true); c.removeAttribute('id'); c.style.columnWidth = pw + 'px';
    fr.appendChild(c); hojaCap = B.ch;
  }
  return fr.querySelector('.btext');
}
// recorta el rectángulo W×H con el semiplano (X−M)·d ≥ 0 (o < 0)
function recortar(W, H, M, d, lado) {
  const pts = [[0, 0], [W, 0], [W, H], [0, H]], out = [];
  const f = q => ((q[0] - M[0]) * d[0] + (q[1] - M[1]) * d[1]) * lado;
  for (let k = 0; k < 4; k++) {
    const a = pts[k], b = pts[(k + 1) % 4], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const poly = ps => ps.length ? `polygon(${ps.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})` : 'polygon(0 0)';
function degradado(W, H, M, u, paradas) {
  // posición (px) del doblez sobre la línea del degradado de CSS
  const ang = Math.atan2(u[0], -u[1]), L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
  const tf = (M[0] - W / 2) * u[0] + (M[1] - H / 2) * u[1] + L / 2;
  return `linear-gradient(${(ang * 180 / Math.PI).toFixed(1)}deg, ${paradas.map(([c, o]) => `${c} ${(tf + o).toFixed(1)}px`).join(',')})`;
}
function dibujarHoja(P, C) {
  const W = hoja.clientWidth, H = hoja.clientHeight;
  let d = [P[0] - C[0], P[1] - C[1]];
  const len = Math.hypot(d[0], d[1]);
  if (len < 1) { hoja.querySelector('.hfrente').style.clipPath = 'none'; hoja.querySelector('.hdorso').style.clipPath = hoja.querySelector('.hbajo').style.clipPath = 'polygon(0 0)'; return; }
  const u = [d[0] / len, d[1] / len], M = [(P[0] + C[0]) / 2, (P[1] + C[1]) / 2];
  const frente = recortar(W, H, M, d, 1), esquina = recortar(W, H, M, d, -1);
  const refl = esquina.map(q => { const t = 2 * ((q[0] - M[0]) * u[0] + (q[1] - M[1]) * u[1]); return [q[0] - t * u[0], q[1] - t * u[1]]; });
  const fr = hoja.querySelector('.hfrente'), ba = hoja.querySelector('.hbajo'), dor = hoja.querySelector('.hdorso');
  fr.style.clipPath = poly(frente);
  ba.style.clipPath = poly(esquina);
  dor.style.clipPath = poly(refl);
  const fuerza = Math.min(1, len / (W * 0.5));
  // sombra que la hoja proyecta sobre la página de abajo
  ba.style.background = degradado(W, H, M, [-u[0], -u[1]], [[`rgba(0,0,0,${0.38 * fuerza})`, 0], ['rgba(0,0,0,0)', 46]]);
  // dorso: más oscuro en el doblez (curvatura), con brillo y luego papel
  dor.style.backgroundImage = degradado(W, H, M, u, [['rgba(0,0,0,.30)', 0], ['rgba(255,255,255,.10)', 18], ['rgba(0,0,0,.06)', 60], ['rgba(0,0,0,.14)', Math.max(120, len * 0.5)]]);
  // sombra suave de la hoja levantada sobre la página
  fr.style.filter = '';
}
const facil = t => 1 - Math.pow(1 - t, 3), suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function animarHoja(desde, hasta, C, ms, fin, curva = facil) {
  cancelAnimationFrame(anim);
  const t0 = performance.now(), H = hoja.clientHeight;
  const paso = now => {
    const t = Math.min(1, (now - t0) / ms), e = curva(t);
    // la esquina hace un arco: sube un poco a mitad de camino, como al levantar la hoja
    const arco = Math.sin(Math.PI * e) * H * 0.06 * (C[1] > 0 ? 1 : -1);
    dibujarHoja([desde[0] + (hasta[0] - desde[0]) * e, desde[1] + (hasta[1] - desde[1]) * e - arco], C);
    if (t < 1) anim = requestAnimationFrame(paso); else fin();
  };
  anim = requestAnimationFrame(paso);
}
// adelante: la hoja de encima es la página actual y debajo ya está la siguiente
// atrás: la hoja de encima es la anterior, que vuelve a caer sobre la actual
function empezarHoja(de, a, y) {
  const c = prepararHoja(), adelante = a > de, W = hoja.clientWidth || sc.clientWidth, H = hoja.clientHeight || sc.clientHeight;
  c.style.transform = `translateX(${-(adelante ? de : a) * pw}px)`;
  hoja.classList.add('on');
  const C = [W, y > H * 0.45 ? H : 0];
  if (adelante) irAPagina(a, false);
  return { C, W, H, adelante, de, a };
}
function terminarHoja(h, completa) {
  if (completa && !h.adelante) irAPagina(h.a, false);
  if (!completa && h.adelante) irAPagina(h.de, false);
  hoja.classList.remove('on'); girando = false;
}
function hojaVuelta(de, a) {
  if (girando) return;
  girando = true;
  const h = empezarHoja(de, a, sc.clientHeight * 0.8);
  const ida = [h.W, h.C[1] ? h.H - 1 : 1], vuelta = [-h.W, h.C[1]];
  if (h.adelante) { dibujarHoja(ida, h.C); animarHoja(ida, vuelta, h.C, 720, () => terminarHoja(h, true), suave); }
  else { dibujarHoja(vuelta, h.C); animarHoja(vuelta, ida, h.C, 720, () => terminarHoja(h, true), suave); }
}
let toque = null, arrastre = null;
sc.addEventListener('touchstart', e => {
  if (!pag() || e.touches.length !== 1) return;
  toque = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}, { passive: true });
sc.addEventListener('touchmove', e => {
  if (!toque || aj.libro.modo !== 'hoja' || regla.activa() || (girando && !arrastre) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t = e.touches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y;
  if (!arrastre) {
    if (Math.abs(dx) < 12 || Math.abs(dy) > Math.abs(dx) || !getSelection().isCollapsed) return;
    const cur = paginaActual(), a = cur + (dx < 0 ? 1 : -1);
    if (a < 0 || a >= paginas()) return;
    girando = true; arrastre = empezarHoja(cur, a, toque.y - sc.getBoundingClientRect().top); toque.swipe = true;
  }
  const r = sc.getBoundingClientRect(), fx = t.clientX - r.left, fy = Math.max(0, Math.min(arrastre.H, t.clientY - r.top));
  const h = arrastre;
  // adelante: la esquina va con el dedo; atrás: la hoja anterior entra desde la izquierda
  const px = h.adelante ? Math.min(h.W, fx + (h.W - toque.x + r.left) * 0.15) : -h.W + 2 * fx;
  const py = h.C[1] + (fy - h.C[1]) * 0.35 + (fy - (toque.y - r.top)) * 0.4;
  h.P = [Math.max(-h.W, Math.min(h.W, px)), py];
  dibujarHoja(h.P, h.C);
}, { passive: true });
sc.addEventListener('touchend', e => {
  if (!toque || !pag()) return;
  const t = e.changedTouches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y;
  if (arrastre) {
    const h = arrastre; arrastre = null;
    const P = h.P || [h.W, h.C[1]], rapido = Date.now() - toque.t < 300;
    const completa = h.adelante ? (P[0] < h.W * 0.6 || (rapido && dx < -30)) : (P[0] > -h.W * 0.3 || (rapido && dx > 30));
    const destino = (h.adelante === completa) ? [-h.W, h.C[1]] : [h.W, h.C[1]];
    animarHoja(P, destino, h.C, 380, () => terminarHoja(h, completa));
  } else if (Math.abs(dx) > 50 && Math.abs(dy) < 70 && Date.now() - toque.t < 700 && getSelection().isCollapsed) { pasar(dx < 0 ? 1 : -1); toque.swipe = true; }
  setTimeout(() => toque = null, 50);
}, { passive: true });
addEventListener('resize', () => {
  if (bk.hidden || !pag()) return;
  const b = bloqueActual(); prepararPaginas();
  const el = tx.querySelector(`[data-i="${b}"]`); if (el) irABloque(el, false);
});
addEventListener('resize', () => { if (!bk.hidden) regla.luego(); });

/* ---------- posición y progreso ---------- */
function bloqueActual() {
  if (pag()) {
    const izq = sc.getBoundingClientRect().left + 4;
    for (const el of tx.children) { if (!el.dataset.i) continue; const rs = el.getClientRects(); if (rs.length && rs[rs.length - 1].right > izq) return +el.dataset.i; }
    return 0;
  }
  const top = sc.getBoundingClientRect().top + 72;
  let cur = 0;
  for (const el of tx.children) { if (!el.dataset.i) continue; if (el.getBoundingClientRect().bottom > top) { cur = +el.dataset.i; break; } }
  return cur;
}
/* A qué velocidad lee cada quien (stats.ritmo), para que los minutos que quedan sean los suyos. Cada tramo de unas 150
   palabras es una medida; los saltos, volver atrás, la voz y la pantalla apagada empiezan de nuevo. */
let tramo = null;
function medirRitmo() {
  const fin = tx.querySelector('[data-fin]'), n = B.it.caps[B.ch].n || 0;
  if (!n || !fin || B.it.prueba || voz.activo || document.hidden) { tramo = null; return; }
  const x = pag() ? paginaActual() * pw : sc.scrollTop, largo = pag() ? sc.scrollLeft + fin.getBoundingClientRect().left - sc.getBoundingClientRect().left : fin.offsetTop;
  const pal = Math.min(1, x / Math.max(1, largo)) * n, t = Date.now(), pantalla = pag() ? pw : sc.clientHeight, ya = tramo;
  const nuevo = () => { tramo = { ch: B.ch, id: B.it.id, pal, x, largo, t }; };
  // `largo` cambia con la letra, los márgenes o el giro de la pantalla
  if (!ya || ya.ch !== B.ch || ya.id !== B.it.id || Math.abs(largo - ya.largo) > 40 || x < ya.x - 4 || x - ya.x > pantalla * 1.3) { nuevo(); return; }
  ya.x = x;
  if (pal - ya.pal < 150 && t - ya.t < 60000) return;
  stats.sumarRitmo(pal - ya.pal, (t - ya.t) / 1000); nuevo();
}
document.addEventListener('visibilitychange', () => { tramo = null; if (!document.hidden && !bk.hidden) medirRitmo(); });
function actualizarPos() {
  medirRitmo();
  const it = B.it, total = totalPal(it), ppm = stats.ritmo();
  const antes = it.caps.slice(0, B.ch).reduce((a, c) => a + (c.n || 1), 0);
  const frac = pag() ? (paginas() > 1 ? paginaActual() / (paginas() - 1) : 1)
    : sc.scrollHeight > sc.clientHeight ? Math.min(1, sc.scrollTop / (sc.scrollHeight - sc.clientHeight)) : 1;
  $('#bFino').style.width = Math.round(frac * 100) + '%';
  const capMin = Math.round((it.caps[B.ch].n || 0) * (1 - frac) / ppm);
  const pct = Math.min(100, Math.round((antes + frac * (it.caps[B.ch].n || 1)) / total * 100));
  $('#bProg').style.width = pct + '%';
  const restan = Math.max(0, Math.round((total - antes - frac * (it.caps[B.ch].n || 1)) / ppm));
  $('#bPos').textContent = `${pct}% del libro${capMin >= 1 ? ` · quedan ${capMin} min del capítulo` : restan ? ` · ${restan < 60 ? restan + ' min' : Math.round(restan / 60) + ' h'} en total` : ''}`
    + (pag() ? ` · pág. ${paginaActual() + 1} de ${paginas()}` : '');
  if (!B.visita) it.pct = pct;
  marcaActiva();
}
function guardarPos(ya) {
  clearTimeout(saveT);
  const f = () => {
    const it = B.it, v = B.visita; if (!it) return;
    if (v) { if (B.ch < v.ch || B.ch === v.ch && bloqueActual() <= v.p) return; B.visita = null; }
    it.progress = { ch: B.ch, p: bloqueActual(), started: true }; it.updated = Date.now(); DB.put(it);
  };
  if (ya) f(); else saveT = setTimeout(f, 600);
}
function capLeido() {
  celebrar(); lecturas.termino(B.it, B.ch);
  const c = B.it.caps[B.ch];
  if (!c.leido) { c.leido = true; if (B.it.prueba) return; stats.capituloLeido(); if (B.ch === B.it.caps.length - 1) { B.it.terminado = true; stats.terminado(B.it.id); } DB.put(B.it); juntos.termino(B.it); }
}
sc.addEventListener('scroll', () => {
  regla.luego();
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const y = sc.scrollTop;
    if (pag()) { actualizarPos(); guardarPos(); if (paginaActual() >= paginas() - 1) capLeido(); ocultarSel(); return; }
    if (Math.abs(y - lastY) > 12) { bk.classList.toggle('hide', y > lastY && y > 120); lastY = y; }
    actualizarPos(); guardarPos();
    if (y + sc.clientHeight >= sc.scrollHeight - 40) capLeido();
    ocultarSel();
  });
}, { passive: true });
function mostrarBarras() { bk.classList.remove('hide'); }

/* ---------- subrayados y notas ---------- */
function rangoEnBloque(blk, s, e) {
  const r = document.createRange(); let pos = 0, ini = false;
  const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const L = n.data.length;
    if (!ini && s <= pos + L) { r.setStart(n, s - pos); ini = true; }
    if (ini && e <= pos + L) { r.setEnd(n, e - pos); return r; }
    pos += L;
  }
  return null;
}
function envolver(r, n) {
  const nodos = [];
  const w = document.createTreeWalker(r.commonAncestorContainer.nodeType === 3 ? r.commonAncestorContainer.parentNode : r.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) if (r.intersectsNode(t)) nodos.push(t);
  for (const t of nodos) {
    let a = 0, b = t.data.length;
    if (t === r.startContainer) a = r.startOffset;
    if (t === r.endContainer) b = r.endOffset;
    if (a >= b) continue;
    const sel = document.createRange(); sel.setStart(t, a); sel.setEnd(t, b);
    const m = document.createElement('mark'); m.dataset.n = n.id; m.style.setProperty('--hc', n.color); if (n.nota) m.className = 'n';
    sel.surroundContents(m);
  }
}
function aplicarNotas() {
  for (const n of B.notas.filter(n => n.cap === B.ch).sort((a, b) => a.p - b.p || b.s - a.s)) {
    const blk = tx.querySelector(`[data-i="${n.p}"]`); if (!blk) continue;
    const r = rangoEnBloque(blk, n.s, n.e); if (r) try { envolver(r, n); } catch {}
  }
}
function recargarNotas() {
  hojaCap = -1;
  for (const m of $$('mark[data-n]', tx)) m.replaceWith(...m.childNodes);
  tx.normalize(); aplicarNotas();
}

/* ---------- selección ---------- */
const selBar = $('#selBar'), hlBar = $('#hlBar');
let sel = null, hlSel = null, selT;
function ocultarSel() { selBar.hidden = true; hlBar.hidden = true; }
function posicionar(bar, rect) {
  bar.hidden = false;
  const w = bar.offsetWidth, h = bar.offsetHeight;
  let top = rect.bottom + 12; if (top + h > innerHeight - 70) top = rect.top - h - 12;
  bar.style.top = Math.max(60, top) + 'px';
  bar.style.left = Math.min(innerWidth - w - 8, Math.max(8, rect.left + rect.width / 2 - w / 2)) + 'px';
}
function leerSeleccion() {
  const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return null;
  const r = s.getRangeAt(0); if (!tx.contains(r.commonAncestorContainer)) return null;
  const blk = (r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer).closest('[data-i]');
  if (!blk || blk.matches('[data-fin]')) return null;
  const pre = document.createRange(); pre.selectNodeContents(blk); pre.setEnd(r.startContainer, r.startOffset);
  const s0 = pre.toString().length;
  let e0;
  if (blk.contains(r.endContainer)) { pre.setEnd(r.endContainer, r.endOffset); e0 = pre.toString().length; }
  else e0 = blk.textContent.length;
  const texto = blk.textContent.slice(s0, e0);
  if (!texto.trim()) return null;
  return { p: +blk.dataset.i, s: s0, e: e0, texto, completo: textoDeRango(r), rect: r.getBoundingClientRect() };
}
document.addEventListener('selectionchange', () => {
  if (bk.hidden) return;
  clearTimeout(selT);
  selT = setTimeout(() => {
    sel = leerSeleccion();
    if (!sel) { selBar.hidden = true; return; }
    hlBar.hidden = true;
    const unaPalabra = dicc.limpiarPalabra(sel.texto).split(/\s+/).length === 1;
    selBar.querySelector('[data-sel="def"]').hidden = !unaPalabra;
    selBar.querySelector('[data-sel="img"]').hidden = unaPalabra || !B.imagen;
    if (sencillo() && !unaPalabra) { selBar.hidden = true; return; } // ahí solo queda «¿Qué significa?»
    posicionar(selBar, sel.rect);
  }, 180);
});
selBar.addEventListener('pointerdown', e => e.preventDefault());
selBar.addEventListener('click', async e => {
  const b = e.target.closest('[data-sel]'); if (!b || !sel) return;
  const a = b.dataset.sel, s = sel;
  if (a === 'def') { definir(s.texto, s); }
  else if (a === 'tr') { traducirSel(s.texto); }
  else if (a === 'copy') { try { await navigator.clipboard.writeText(s.texto); toast('Copiado'); } catch { toast('No se pudo copiar'); } }
  else if (a === 'img') compartirFrase(B.imagen, s.completo);
  else if (a === 'hl') { await nuevaNota(s, getComputedStyle(b).getPropertyValue('--c').trim()); }
  else if (a === 'note') { const n = await nuevaNota(s, '#7c5cff'); editarNota(n); }
  getSelection().removeAllRanges(); selBar.hidden = true;
});
async function nuevaNota(s, color) {
  const n = { id: uid(), libro: B.it.id, cap: B.ch, p: s.p, s: s.s, e: s.e, texto: s.texto.slice(0, 600), nota: '', color, fecha: Date.now() };
  B.notas.push(n); await DB.putNota(n); recargarNotas();
  return n;
}
export function editarNota(n, luego = recargarNotas) {
  const b = openModal(`<h2>Nota</h2><p class="meta" style="font-style:italic;margin:0 0 12px">«${esc(n.texto.slice(0, 220))}${n.texto.length > 220 ? '…' : ''}»</p>
    <textarea id="nTxt" rows="5" placeholder="Escribe lo que pensaste…" autofocus>${esc(n.nota)}</textarea>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button data-c>Cancelar</button><button class="pri" data-ok>Guardar</button></div>`);
  b.querySelector('[data-c]').onclick = closeModal;
  b.querySelector('[data-ok]').onclick = async () => { n.nota = b.querySelector('#nTxt').value.trim(); n.editada = Date.now(); await DB.putNota(n); luego(); closeModal(); toast('Nota guardada'); };
}
tx.addEventListener('click', e => {
  if (e.target.closest('.pjcielo')) return;
  const nav = e.target.closest('[data-nav]');
  if (nav) { const a = nav.dataset.nav; if (a === 'coment') abrirComentarios(B.it.obra, B.ch, B.it.caps[B.ch].t);
    else if (a === 'next') { capLeido(); entreCapitulos(B.it).finally(() => cargarCap(B.ch + 1)); } else if (a === 'prev') cargarCap(B.ch - 1); else cerrarLibro(); return; }
  const m = e.target.closest('mark[data-n]');
  if (m && getSelection().isCollapsed) { hlSel = B.notas.find(n => n.id === m.dataset.n); if (hlSel) { selBar.hidden = true; posicionar(hlBar, m.getBoundingClientRect()); } return; }
  if (!getSelection().isCollapsed) return;
  ocultarSel();
  if (pag() && !toque?.swipe) {
    const x = e.clientX / innerWidth;
    if (x < 0.28) { pasar(-1); return; }
    if (x > 0.72) { pasar(1); return; }
  }
  if (!toque?.swipe && !regla.tocar(e)) bk.classList.toggle('hide');
});
hlBar.addEventListener('click', async e => {
  const b = e.target.closest('[data-hl]'); if (!b || !hlSel) return;
  if (b.dataset.hl === 'note') editarNota(hlSel);
  else if (b.dataset.hl === 'img') {
    const blk = tx.querySelector(`[data-i="${hlSel.p}"]`), r = blk && rangoEnBloque(blk, hlSel.s, hlSel.e);
    compartirFrase(B.imagen, r ? textoDeRango(r) : hlSel.texto);
  }
  else { await DB.delNota(hlSel.id); B.notas = B.notas.filter(n => n !== hlSel); recargarNotas(); toast('Subrayado quitado'); }
  hlBar.hidden = true; hlSel = null;
});

/* ---------- diccionario ---------- */
async function definir(palabra, s) {
  const w = dicc.limpiarPalabra(palabra).split(/\s+/)[0];
  const box = openSheet(`<div id="dRes"><p class="meta">Buscando «${esc(w)}»…</p></div>`);
  const it = B.it, donde = { l: it.id, t: it.titulo, c: B.ch, p: s.p, x: palabras.oracion(tx.querySelector(`[data-i="${s.p}"]`)?.textContent || '', s.s, s.e) };
  try {
    const d = await dicc.buscar(w); box.querySelector('#dRes').innerHTML = dicc.html(d);
    if (d.res.length && !it.prueba) palabras.anotar(d.res[0].p, donde); // queda en Mi cuaderno
  }
  catch { box.querySelector('#dRes').innerHTML = '<p class="meta">No se pudo abrir el diccionario. Si es la primera vez, necesitas internet para descargarlo.</p>'; }
}

/* ---------- traducir (en el dispositivo) ---------- */
async function traducirSel(texto) {
  if (!tr.motor()) {
    openSheet(`<h3>Traducir</h3><p class="meta">Este navegador no puede traducir dentro del dispositivo. Prueba con la app de Android de Pa'leer o con Chrome, Firefox o Brave actualizados.</p>`);
    return;
  }
  const box = openSheet(`<h3>Traducir al español</h3>
    <p class="trsrc">${esc(texto.length > 600 ? texto.slice(0, 600) + '…' : texto)}</p>
    <label class="meta trde">Idioma original <select id="trDe"></select></label>
    <div id="trRes" class="trres"><p class="meta">Traduciendo…</p></div>
    <p class="meta" style="font-size:13px">Se traduce en tu dispositivo: el texto no se envía a ningún servidor. La primera vez se descarga el idioma; luego funciona sin internet.</p>`);
  const sel = box.querySelector('#trDe'), res = box.querySelector('#trRes');
  let de = await tr.detectar(texto) || aj.libro.idioma || 'en';
  if (de === 'es') { res.innerHTML = '<p class="meta">Este texto ya parece estar en español. Si no es así, elige el idioma original.</p>'; }
  let ops = { ...tr.IDIOMAS }; if (!ops[de] && de !== 'es') ops[de] = de.toUpperCase();
  const soloMotor = tr.idiomasMotor();
  if (soloMotor) { ops = Object.fromEntries(Object.entries(ops).filter(([k]) => soloMotor.includes(k))); if (de !== 'es' && !ops[de]) { res.innerHTML = '<p class="meta">En este navegador por ahora solo se traduce del inglés. En la app de Android y en Chrome hay más idiomas.</p>'; de = 'en'; } }
  sel.innerHTML = Object.entries(ops).map(([k, v]) => `<option value="${k}" ${k === de ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const correr = async (permitir) => {
    de = sel.value; aj.libro.idioma = de; guardar('libro');
    const peso = !permitir && await tr.pesoDescarga(de);
    if (peso) {
      res.innerHTML = `<p class="meta">Para traducir aquí se descarga el traductor una sola vez (${peso}; mejor con wifi). Después funciona sin internet.</p><button class="pri" id="trBaja">Descargar y traducir</button>`;
      res.querySelector('#trBaja').onclick = () => correr(true); return;
    }
    res.innerHTML = '<p class="meta">Traduciendo…</p>';
    try {
      const t = await tr.traducir(texto, de, p => { res.innerHTML = `<p class="meta">Descargando el traductor… ${Math.round(p * 100)}%</p>`; });
      res.innerHTML = `<p>${esc(t)}</p>`;
    } catch (e) {
      res.innerHTML = `<p class="meta">${e.message === 'idioma' ? 'Ese idioma no está disponible para traducir en este dispositivo.' : 'No se pudo traducir. Si es la primera vez con este idioma, necesitas internet para descargarlo.'}</p>`;
    }
  };
  sel.onchange = () => correr();
  if (de !== 'es' && !res.textContent.includes('solo se traduce')) correr();
}

/* ---------- marcadores ---------- */
function marcaActiva() {
  const p = bloqueActual();
  const on = (B.it.marks || []).some(m => m.ch === B.ch && Math.abs(m.p - p) <= 1);
  $('#bMark').classList.toggle('on', on);
}
$('#bMark').onclick = () => {
  const it = B.it, p = bloqueActual(); it.marks ||= [];
  const i = it.marks.findIndex(m => m.ch === B.ch && Math.abs(m.p - p) <= 1);
  if (i >= 0) { it.marks.splice(i, 1); toast('Marcador quitado'); }
  else { const el = tx.querySelector(`[data-i="${p}"]`); it.marks.push({ ch: B.ch, p, t: (el?.textContent || '').trim().slice(0, 90), fecha: Date.now() }); toast('Marcador guardado'); }
  DB.put(it); marcaActiva();
};

/* ---------- índice, marcadores y notas ---------- */
function panel(tab = 'caps') {
  const it = B.it;
  const tabs = `<div class="seg"><button data-t="caps" class="${tab === 'caps' ? 'on' : ''}">Capítulos</button><button data-t="marks" class="${tab === 'marks' ? 'on' : ''}">Marcadores</button><button data-t="notas" class="${tab === 'notas' ? 'on' : ''}">Notas</button></div>`;
  let body = '';
  if (tab === 'caps') body = `<ul class="list">${it.caps.map((c, i) => `<li><button data-go="${i}:0" class="${i === B.ch ? 'cur' : ''}">${esc(c.t)}${c.leido ? '<small>Leído</small>' : ''}</button></li>`).join('')}</ul>`;
  if (tab === 'marks') body = (it.marks || []).length ? `<ul class="list">${[...it.marks].sort((a, b) => a.ch - b.ch || a.p - b.p).map(m => `<li><button data-go="${m.ch}:${m.p}">${esc(m.t || 'Marcador')}<small>${esc(it.caps[m.ch]?.t || '')}</small></button></li>`).join('')}</ul>` : '<p class="meta">Toca el ícono de marcador arriba para guardar el punto donde vas.</p>';
  if (tab === 'notas') body = B.notas.length ? `<ul class="list">${[...B.notas].sort((a, b) => a.cap - b.cap || a.p - b.p).map(n => `<li><button data-go="${n.cap}:${n.p}" style="box-shadow:inset 3px 0 0 ${esc(n.color)}">«${esc(n.texto.slice(0, 120))}»${n.nota ? `<small>${esc(n.nota)}</small>` : ''}<small>${esc(it.caps[n.cap]?.t || '')}</small></button></li>`).join('')}</ul>` : '<p class="meta">Selecciona un texto y elige un color para subrayarlo o toca «Nota» para escribir algo.</p>';
  if (tab === 'notas') body += `<a class="btn cuver" href="#/cuaderno">${icono('cuaderno')} Ver todo en Mi cuaderno</a>`;
  const box = openSheet(`<h3>${esc(it.titulo)}</h3>${tabs}${body}`);
  box.onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { panel(t.dataset.t); return; }
    const g = e.target.closest('[data-go]'); if (g) { const [c, p] = g.dataset.go.split(':').map(Number); closeSheet(); cargarCap(c, p); }
  };
}
/* menú de la barra de arriba: lo que no se usa en cada página */
$('#bMas').onclick = () => {
  const fondo = () => `${icono(['claro', 'sepia'].includes(aj.libro.tema) ? 'sol' : 'luna')} Cambiar fondo<small>${NOMBRE_TEMA[aj.libro.tema]}</small>`;
  const pos = { ch: B.ch, p: bloqueActual() };
  const box = openSheet(`<h3>${esc(B.it.titulo)}</h3><ul class="list bmenu">
    ${hayRecuerdo(B.it, pos) ? `<li><button data-m="recuerdo">${icono('recordar')} ¿En qué iba?</button></li>` : ''}
    <li><button data-m="indice">${icono('indice')} Índice, marcadores y notas</button></li>
    ${hayAmbiente ? `<li><button data-m="ambiente">${icono('sonido')} Ambiente<small>Lluvia, bosque o fuego</small></button></li>` : ''}
    <li><button data-m="dormir">${icono('dormir')} Modo dormir<small>${estadoDormir()}</small></button></li>
    <li><button data-m="fondo">${fondo()}</button></li>
    <li><button data-m="problema">${icono('aviso')} Contar un problema</button></li></ul>`);
  box.onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'indice') panel();
    else if (b.dataset.m === 'ambiente') abrirAmbiente();
    else if (b.dataset.m === 'dormir') abrirDormir();
    else if (b.dataset.m === 'problema') { closeSheet(); contarProblema(leyendo(B.it, B.it.caps[pos.ch]?.t || `capítulo ${pos.ch + 1}`, `capítulo ${pos.ch + 1}, párrafo ${pos.p + 1}`)); }
    else if (b.dataset.m === 'recuerdo') abrirRecuerdo(B.it, { pos }).then(ok => ok || toast('Todavía no hay nada que recordar.'));
    else { // sigue abierto, para ver cada fondo detrás
      aj.libro.tema = TEMAS[(TEMAS.indexOf(aj.libro.tema) + 1) % TEMAS.length]; guardar('libro');
      aplicarLibro(bk); b.innerHTML = fondo();
    }
  };
};
$('#bSet').onclick = () => {
  const box = openSheet(`<h3>Ajustes de lectura</h3><p class="meta" style="margin:0 0 8px">Se aplican a todos tus libros. El manga y el cómic tienen sus propios ajustes.</p><div data-aj>${htmlLibro()}</div>`);
  conectar(box, 'libro', () => { const p = bloqueActual(); aplicarLibro(bk); cargarCap(B.ch, p); });
};
/* modo sencillo: letra más chica, más grande y escuchar, siempre a la vista. Sigue en la misma línea al cambiar la letra. */
$('#bSen').onclick = e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  if (b.dataset.s === 'oir') { voz.activo ? voz.parar() : voz.empezar(); return; }
  const el = tx.querySelector(`[data-i="${bloqueActual()}"]`), f = el ? (sc.scrollTop + 80 - el.offsetTop) / el.offsetHeight : 0;
  if (!cambiarLetra(+b.dataset.s)) { toast(b.dataset.s > 0 ? 'Es la letra más grande' : 'Es la letra más pequeña'); return; }
  aplicarLibro(bk);
  if (el) sc.scrollTop = el.offsetTop - 80 + f * el.offsetHeight;
};
$('#bClose').onclick = cerrarLibro;
$('#bAsComic').onclick = () => { const it = B.it, f = B.onAsComic; cerrarLibro(); f && f(it); };
document.addEventListener('keydown', e => {
  if (bk.hidden || !$('#modal').hidden || !$('#sheet').hidden) return;
  if (e.key === 'Escape') cerrarLibro();
  else if (regla.activa() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); regla.mover(e.key === 'ArrowDown' ? 1 : -1); }
  else if (pag() && (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ')) { e.preventDefault(); pasar(1); }
  else if (pag() && (e.key === 'ArrowLeft' || e.key === 'PageUp')) { e.preventDefault(); pasar(-1); }
});


const TEMAS = ['oscuro', 'claro', 'sepia', 'negro'];
const NOMBRE_TEMA = { oscuro: 'Noche', claro: 'Papel', sepia: 'Sepia', negro: 'Negro' };

/* ---------- lectura en voz alta (voz del dispositivo, gratis) ----------
   En la app de Android, js/tts-nativo.js pone la voz nativa detrás de la misma API. */
const VELS = [0.8, 1, 1.2, 1.5, 1.8];
/* Algunos capítulos del catálogo los lee una persona (data/voces.json, lo arma herramientas/estudio-armar.mjs): un archivo por
   capítulo, y `b` dice en qué segundo empieza cada párrafo. */
let grabadas = null;
async function buscarGrabadas() {
  if (B.it.obra && !grabadas) grabadas = await fetch('data/voces.json').then(r => r.ok ? r.json() : null).then(v => v?.libros || null).catch(() => null);
  if (B.it) pintarOir();
}
const voz = {
  activo: false, pausado: false, i: 0, partes: [], k: 0, tok: 0, malas: new Set(),
  callar() { this.tok++; clearInterval(this.reloj); this.au?.pause(); try { speechSynthesis.cancel(); } catch {} },
  hayGrabada(ch = B.ch) { const g = B.it?.obra && grabadas?.[B.it.obra]?.[ch]; return g && !this.malas.has(g.a) ? g : null; },
  grabada() { return aj.libro.vozReal === false && this.ok ? null : this.hayGrabada(); },
  /* Suena de corrido y el resaltado la sigue. `desde`: el párrafo donde empezar; sin él, sigue donde se pausó. */
  sonar(g, desde) {
    const tok = this.tok; if (this.au?.g !== g) { this.au = new Audio(g.a); this.au.g = g; }
    const a = this.au, bl = this.bloques(), par = el => +el.dataset.i - 1; // el 0 es el título
    if (desde != null) a.currentTime = g.b[par(bl[desde])] ?? 0;
    a.playbackRate = aj.libro.vel || 1; a.volume = volumen();
    a.play().then(() => {
      if (tok !== this.tok) return;
      this.reloj = setInterval(() => {
        if (tok !== this.tok) return;
        revisarSueno(); if (this.dormirse) { this.parar(); return; } // Modo dormir
        a.volume = volumen();
        if (a.error) { this.sinGrabada(g); return; }
        if (a.ended) {
          this.i = bl.length;
          // si el capítulo que sigue no está grabado, para: que no cambie de voz a mitad de camino
          if (B.ch < B.it.caps.length - 1 && !this.hayGrabada(B.ch + 1)) { capLeido(); this.parar(); } else this.leer();
          return;
        }
        const k = bl.findLastIndex(el => g.b[par(el)] <= a.currentTime + .05); if (k >= 0 && k !== this.i) { this.i = k; this.seguir(bl[k]); }
      }, 100);
    }).catch(e => { if (tok === this.tok && e.name !== 'AbortError') this.sinGrabada(g); });
  },
  sinGrabada(g) {
    this.malas.add(g.a);
    if (this.ok) { toast('No se pudo bajar la voz grabada. Sigue la de tu dispositivo'); this.leer(); } else { this.parar(); toast('No se pudo bajar la voz grabada. Revisa tu conexión'); }
  },
  seguir(el) {
    $$('.tts-on', tx).forEach(e => e.classList.remove('tts-on')); el.classList.add('tts-on');
    if (pag()) irABloque(el); else { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 140) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  },
  ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  voces() { return speechSynthesis.getVoices().filter(v => /^es(-|_|$)/i.test(v.lang)); },
  elegida() {
    const vs = this.voces(), guard = aj.libro.voz;
    return vs.find(v => v.voiceURI === guard) || vs.find(v => /es[-_](CO|MX|US|419|AR)/i.test(v.lang)) || vs[0] || null;
  },
  bloques() { return $$(':scope > [data-i]', tx).filter(el => el.textContent.trim()); },
  async empezar() {
    const real = !!this.grabada();
    if (!this.ok && !real) { toast('Tu navegador no tiene voz para leer en voz alta'); return; }
    if (!real && !speechSynthesis.getVoices().length) await new Promise(r => { speechSynthesis.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1200); });
    if (!real && !speechSynthesis.getVoices().length) { toast('Este dispositivo no tiene voces instaladas para leer en voz alta'); return; }
    this.fallos = 0;
    const p = bloqueActual();
    const bl = this.bloques(); this.i = Math.max(0, bl.findIndex(el => +el.dataset.i >= p));
    // en el modo sencillo no hay pausa: si el párrafo donde se paró sigue en pantalla, continúa desde ahí
    const u = sencillo() && this.ult?.ch === B.ch && this.ult.it === B.it.id ? bl[this.ult.i]?.getBoundingClientRect() : null;
    if (u && u.bottom > 72 && u.top < innerHeight - 90) this.i = this.ult.i;
    this.activo = true; this.pausado = false; $('#ttsBar').hidden = false; pintarOir();
    this.leer();
  },
  leer() {
    this.callar();
    const bl = this.bloques(); $$('.tts-on', tx).forEach(e => e.classList.remove('tts-on'));
    if (this.i >= bl.length) {
      capLeido();
      if (B.ch < B.it.caps.length - 1) { cargarCap(B.ch + 1).then(() => { this.i = 0; if (this.activo) this.leer(); }); }
      else this.parar();
      return;
    }
    const el = bl[this.i], g = this.grabada(); this.seguir(el);
    if (g) { this.sonar(g, this.i); return; }
    // Chrome corta frases largas: se lee por oraciones
    this.partes = el.textContent.replace(/\s+/g, ' ').trim().match(/[^.!?;:…]+[.!?;:…»"”]*\s*|.+$/g) || [];
    this.k = 0; this.hablar();
  },
  hablar() {
    revisarSueno(); if (this.dormirse) { this.parar(); return; } // Modo dormir: para al terminar la frase
    if (!this.activo) return;
    const g = this.grabada(); if (g) { this.sonar(g); return; }
    if (this.k >= this.partes.length) { this.i++; this.leer(); return; }
    const u = new SpeechSynthesisUtterance(this.partes[this.k]), tok = this.tok;
    const v = this.elegida(); if (v) { try { u.voice = v; } catch {} u.lang = v.lang; } else u.lang = 'es-419';
    u.rate = aj.libro.vel || 1; u.volume = volumen();
    u.onend = () => { if (tok === this.tok && this.activo && !this.pausado) { this.k++; this.hablar(); } };
    u.onerror = e => {
      if (tok !== this.tok || e.error === 'interrupted' || e.error === 'canceled' || !this.activo || this.pausado) return;
      if (++this.fallos >= 3) { this.parar(); toast('No se pudo usar la voz de este dispositivo'); return; }
      this.k++; this.hablar();
    };
    speechSynthesis.speak(u);
  },
  pausa() {
    if (!this.activo) return;
    this.pausado = !this.pausado;
    if (this.pausado) this.callar(); else this.hablar();
    $('#ttsPlay').textContent = this.pausado ? '▶' : '⏸';
    $('#ttsPlay').setAttribute('aria-label', this.pausado ? 'Seguir leyendo' : 'Pausar');
  },
  saltar(d) { if (!this.activo) return; this.i = Math.max(0, this.i + d); this.pausado = false; $('#ttsPlay').textContent = '⏸'; this.leer(); },
  parar() {
    if (!this.activo && $('#ttsBar').hidden) return;
    this.activo = false; this.pausado = false; this.dormirse = false; clearTimeout(this.sueno);
    this.ult = { it: B.it?.id, ch: B.ch, i: this.i }; pintarOir();
    this.callar();
    $$('.tts-on', tx).forEach(e => e.classList.remove('tts-on'));
    $('#ttsBar').hidden = true; $('#ttsPlay').textContent = '⏸';
  }
};
addEventListener('paleer:dormir', () => { if (!bk.hidden) guardarPos(true); if (voz.activo) { if (voz.pausado) voz.parar(); else { voz.dormirse = true; voz.sueno = setTimeout(() => voz.parar(), 20000); } } });
$('#bOir').onclick = () => { voz.activo ? voz.parar() : voz.empezar(); };
function pintarOir() { // el botón de la barra y el del modo sencillo
  bajarAmbiente(voz.activo); regla.luego(); if (voz.activo) regla.pintar();
  const b = $('#bOir'), t = voz.activo ? 'Dejar de escuchar' : 'Escuchar en voz alta';
  b.classList.toggle('on', voz.activo); b.title = t; b.setAttribute('aria-label', t);
  $('#bSen [data-s="oir"]').innerHTML = `${icono(voz.activo ? 'pausa' : 'voz')} ${voz.activo ? 'Parar' : 'Escuchar'}`;
  $('#bSen [data-s="oir"]').hidden = b.hidden = !voz.ok && !voz.hayGrabada();
}
pintarOir();
$('#ttsVel').textContent = String(aj.libro.vel || 1).replace('.', ',') + '×';
$('#ttsBar').addEventListener('click', e => {
  const a = e.target.closest('[data-tts]')?.dataset.tts; if (!a) return;
  if (a === 'play') voz.pausa();
  else if (a === 'prev') voz.saltar(-1);
  else if (a === 'next') voz.saltar(1);
  else if (a === 'stop') voz.parar();
  else if (a === 'vel') {
    const v = VELS[(VELS.indexOf(aj.libro.vel || 1) + 1) % VELS.length];
    aj.libro.vel = v; guardar('libro'); $('#ttsVel').textContent = String(v).replace('.', ',') + '×';
    if (voz.activo && !voz.pausado) { voz.callar(); voz.hablar(); }
  } else if (a === 'voz') {
    const vs = voz.ok ? voz.voces() : [], real = voz.hayGrabada();
    if (!vs.length && !real) { toast('No hay voces en español instaladas en este dispositivo'); return; }
    const act = !voz.grabada() && voz.elegida();
    const box = openSheet(`<h3>Voz para leer</h3><ul class="list">${real ? `<li><button data-real class="${voz.grabada() ? 'cur' : ''}">Voz grabada<small>Leída por una persona</small></button></li>` : ''}${vs.map(v => `<li><button data-v="${esc(v.voiceURI)}" class="${act && v.voiceURI === act.voiceURI ? 'cur' : ''}">${esc(v.name)}<small>${esc(v.lang)}${v.localService ? ' · sin internet' : ''}</small></button></li>`).join('')}</ul>`);
    box.onclick = ev => { const b = ev.target.closest('[data-v],[data-real]'); if (!b) return; if (b.dataset.v) { aj.libro.voz = b.dataset.v; if (real) aj.libro.vozReal = false; } else aj.libro.vozReal = true; guardar('libro'); closeSheet(); if (voz.activo && !voz.pausado) { if (real) voz.leer(); else { voz.callar(); voz.hablar(); } } };
  }
});
