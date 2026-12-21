/* Lector de libros: novelas, clásicos, EPUB, TXT, PDF de texto, MOBI/AZW3 y FB2.
   Diccionario al seleccionar, subrayado con notas, marcadores y posición guardada sola. */
import { $, $$, esc, uid, toast, openSheet, closeSheet, openModal, closeModal } from './util.js';
import { DB } from './db.js';
import { aj, aplicarLibro, htmlLibro, conectar } from './ajustes.js';
import * as dicc from './dicc.js';
import * as stats from './stats.js';

const B = { it: null, ch: 0, notas: [], urls: [], onClose: null, onAsComic: null };
const bk = $('#bk'), sc = $('#bScroll'), tx = $('#bText');
let saveT, lastY = 0, raf = 0;

const totalPal = it => it.caps.reduce((a, c) => a + (c.n || 1), 0);

export async function abrirLibro(it, { ch, p, onClose, onAsComic } = {}) {
  B.it = it; if (onClose) B.onClose = onClose; if (onAsComic !== undefined) B.onAsComic = onAsComic;
  const pr = it.progress || {};
  B.ch = ch ?? (pr.started ? pr.ch : 0);
  const pos = p ?? (pr.started && B.ch === pr.ch ? pr.p : 0);
  bk.hidden = false; document.body.style.overflow = 'hidden';
  aplicarLibro(bk);
  $('#bTitle').textContent = it.titulo;
  $('#bAsComic').hidden = !(it.formato === 'PDF' && it.src && B.onAsComic);
  B.notas = await DB.notas(it.id);
  stats.empezar(it);
  dicc.precargar();
  await cargarCap(B.ch, pos);
  mostrarBarras();
}

export function cerrarLibro() {
  if (bk.hidden) return;
  guardarPos(true); stats.parar();
  bk.hidden = true; document.body.style.overflow = ''; tx.innerHTML = ''; ocultarSel(); liberar();
  B.onClose && B.onClose();
}
function liberar() { B.urls.forEach(u => URL.revokeObjectURL(u)); B.urls = []; }

async function cargarCap(ch, p = 0) {
  const it = B.it; B.ch = ch; liberar();
  const html = await DB.blob(`${it.id}:c:${ch}`);
  const c = it.caps[ch];
  const ult = ch >= it.caps.length - 1;
  tx.innerHTML = `<h2 class="cht">${esc(c.t)}</h2>${html || '<p>(No se pudo cargar este capítulo)</p>'}
    <div class="chend" data-fin><p>${ult ? 'Fin del libro' : 'Fin del capítulo'}</p>${ult ? '<button data-nav="close">Cerrar libro</button>' : `<button class="pri" data-nav="next">Siguiente: ${esc(it.caps[ch + 1].t)}</button>`}${ch > 0 ? '<button data-nav="prev">Capítulo anterior</button>' : ''}</div>`;
  const prim = tx.children[1];
  const norm = x => (x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  if (prim && /^H[1-4]$/.test(prim.tagName) && norm(prim.textContent) === norm(c.t)) prim.remove();
  $$(':scope > :not([data-fin])', tx).forEach((el, i) => el.dataset.i = i);
  for (const im of $$('img[data-blob]', tx)) { const b = await DB.blob(im.dataset.blob); if (b) { const u = URL.createObjectURL(b); B.urls.push(u); im.src = u; } }
  $('#bCh').textContent = c.t;
  aplicarNotas();
  const el = p ? tx.querySelector(`[data-i="${p}"]`) : null;
  sc.scrollTop = el ? el.offsetTop - 80 : 0;
  lastY = sc.scrollTop;
  actualizarPos();
}

/* ---------- posición y progreso ---------- */
function bloqueActual() {
  const top = sc.getBoundingClientRect().top + 72;
  let cur = 0;
  for (const el of tx.children) { if (!el.dataset.i) continue; if (el.getBoundingClientRect().bottom > top) { cur = +el.dataset.i; break; } }
  return cur;
}
function actualizarPos() {
  const it = B.it, total = totalPal(it);
  const antes = it.caps.slice(0, B.ch).reduce((a, c) => a + (c.n || 1), 0);
  const frac = sc.scrollHeight > sc.clientHeight ? Math.min(1, sc.scrollTop / (sc.scrollHeight - sc.clientHeight)) : 1;
  const pct = Math.min(100, Math.round((antes + frac * (it.caps[B.ch].n || 1)) / total * 100));
  $('#bProg').style.width = pct + '%';
  const restan = Math.max(0, Math.round((total - antes - frac * (it.caps[B.ch].n || 1)) / 230));
  $('#bPos').textContent = `${pct}%${restan ? ` · ${restan < 60 ? restan + ' min' : Math.round(restan / 60) + ' h'} restantes` : ''}`;
  it.pct = pct;
  marcaActiva();
}
function guardarPos(ya) {
  clearTimeout(saveT);
  const f = () => { const it = B.it; if (!it) return; it.progress = { ch: B.ch, p: bloqueActual(), started: true }; it.updated = Date.now(); DB.put(it); };
  if (ya) f(); else saveT = setTimeout(f, 600);
}
function capLeido() {
  const c = B.it.caps[B.ch];
  if (!c.leido) { c.leido = true; stats.capituloLeido(); if (B.ch === B.it.caps.length - 1) { B.it.terminado = true; stats.terminado(B.it.id); } DB.put(B.it); }
}
sc.addEventListener('scroll', () => {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const y = sc.scrollTop;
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
  return { p: +blk.dataset.i, s: s0, e: e0, texto, rect: r.getBoundingClientRect() };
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
    posicionar(selBar, sel.rect);
  }, 180);
});
selBar.addEventListener('pointerdown', e => e.preventDefault());
selBar.addEventListener('click', async e => {
  const b = e.target.closest('[data-sel]'); if (!b || !sel) return;
  const a = b.dataset.sel, s = sel;
  if (a === 'def') { definir(s.texto); }
  else if (a === 'copy') { try { await navigator.clipboard.writeText(s.texto); toast('Copiado'); } catch { toast('No se pudo copiar'); } }
  else if (a === 'hl') { await nuevaNota(s, getComputedStyle(b).getPropertyValue('--c').trim()); }
  else if (a === 'note') { const n = await nuevaNota(s, '#7c5cff'); editarNota(n); }
  getSelection().removeAllRanges(); selBar.hidden = true;
});
async function nuevaNota(s, color) {
  const n = { id: uid(), libro: B.it.id, cap: B.ch, p: s.p, s: s.s, e: s.e, texto: s.texto.slice(0, 600), nota: '', color, fecha: Date.now() };
  B.notas.push(n); await DB.putNota(n); recargarNotas();
  return n;
}
function editarNota(n) {
  const b = openModal(`<h2>Nota</h2><p class="meta" style="font-style:italic;margin:0 0 12px">«${esc(n.texto.slice(0, 220))}${n.texto.length > 220 ? '…' : ''}»</p>
    <textarea id="nTxt" rows="5" placeholder="Escribe lo que pensaste…" autofocus>${esc(n.nota)}</textarea>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button data-c>Cancelar</button><button class="pri" data-ok>Guardar</button></div>`);
  b.querySelector('[data-c]').onclick = closeModal;
  b.querySelector('[data-ok]').onclick = async () => { n.nota = b.querySelector('#nTxt').value.trim(); await DB.putNota(n); recargarNotas(); closeModal(); toast('Nota guardada'); };
}
tx.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { const a = nav.dataset.nav; if (a === 'next') { capLeido(); cargarCap(B.ch + 1); } else if (a === 'prev') cargarCap(B.ch - 1); else cerrarLibro(); return; }
  const m = e.target.closest('mark[data-n]');
  if (m && getSelection().isCollapsed) { hlSel = B.notas.find(n => n.id === m.dataset.n); if (hlSel) { selBar.hidden = true; posicionar(hlBar, m.getBoundingClientRect()); } return; }
  if (getSelection().isCollapsed) { ocultarSel(); bk.classList.toggle('hide'); }
});
hlBar.addEventListener('click', async e => {
  const b = e.target.closest('[data-hl]'); if (!b || !hlSel) return;
  if (b.dataset.hl === 'note') editarNota(hlSel);
  else { await DB.delNota(hlSel.id); B.notas = B.notas.filter(n => n !== hlSel); recargarNotas(); toast('Subrayado quitado'); }
  hlBar.hidden = true; hlSel = null;
});

/* ---------- diccionario ---------- */
async function definir(palabra) {
  const w = dicc.limpiarPalabra(palabra).split(/\s+/)[0];
  const box = openSheet(`<div id="dRes"><p class="meta">Buscando «${esc(w)}»…</p></div>`);
  try { box.querySelector('#dRes').innerHTML = dicc.html(await dicc.buscar(w)); }
  catch { box.querySelector('#dRes').innerHTML = '<p class="meta">No se pudo abrir el diccionario. Si es la primera vez, necesitas internet para descargarlo.</p>'; }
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
  const box = openSheet(`<h3>${esc(it.titulo)}</h3>${tabs}${body}`);
  box.onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { panel(t.dataset.t); return; }
    const g = e.target.closest('[data-go]'); if (g) { const [c, p] = g.dataset.go.split(':').map(Number); closeSheet(); cargarCap(c, p); }
  };
}
$('#bToc').onclick = () => panel();
$('#bSet').onclick = () => {
  const box = openSheet(`<h3>Ajustes de lectura</h3><p class="meta" style="margin:0 0 8px">Se aplican a todos tus libros. El manga y el cómic tienen sus propios ajustes.</p><div data-aj>${htmlLibro()}</div>`);
  conectar(box, 'libro', () => { const p = bloqueActual(); aplicarLibro(bk); const el = tx.querySelector(`[data-i="${p}"]`); if (el) sc.scrollTop = el.offsetTop - 80; });
};
$('#bClose').onclick = cerrarLibro;
$('#bAsComic').onclick = () => { const it = B.it, f = B.onAsComic; cerrarLibro(); f && f(it); };
document.addEventListener('keydown', e => {
  if (bk.hidden || !$('#modal').hidden || !$('#sheet').hidden) return;
  if (e.key === 'Escape') cerrarLibro();
});
