/* Lectura de archivos propios. Todo ocurre en el dispositivo: nada se sube a internet. */
import { DB, persistir } from './db.js';
import { nat, uid } from './util.js';
import { aj } from './ajustes.js';

const IMG = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif' };
export const LIBRO = /\.(epub|txt|mobi|azw3?|kf8|prc|fb2|fbz|pdf)$/i;
export const ACEPTA = '.zip,.cbz,.epub,.txt,.mobi,.azw,.azw3,.prc,.fb2,.fbz,.pdf,image/*,application/pdf,application/epub+zip,text/plain';

/* ---------- utilidades ---------- */
export async function JSZipLib() {
  if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/jszip.min.js'; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar el lector de ZIP')); document.head.append(s); });
  return window.JSZip;
}
let pdfjsP;
export function pdfjs() {
  if (!pdfjsP) pdfjsP = import('../vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href; return m; });
  return pdfjsP;
}
function ratio(blob) { return new Promise(r => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { r(i.naturalHeight / Math.max(1, i.naturalWidth)); URL.revokeObjectURL(u); }; i.onerror = () => { r(1.4); URL.revokeObjectURL(u); }; i.src = u; }); }
export async function detectarKind(blobs) {
  const s = blobs.slice(0, 6); if (!s.length) return 'manga';
  const r = await Promise.all(s.map(ratio));
  return r.reduce((a, b) => a + b, 0) / r.length > 1.9 ? 'manhwa' : 'manga';
}
const limpiaTitulo = n => n.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
export const palabras = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

/* ---------- clasificar lo que eligió la persona ---------- */
export function separar(files) {
  const comics = [], libros = [];
  for (const f of files) {
    if (/\.(zip|cbz)$/i.test(f.name) || f.type.startsWith('image/') || IMG.test(f.name)) comics.push(f);
    else if (LIBRO.test(f.name) || f.type === 'application/pdf' || f.type === 'application/epub+zip' || f.type === 'text/plain') libros.push(f);
  }
  return { comics, libros };
}

/* imágenes, carpetas y ZIP/CBZ → capítulos */
export async function aCapitulos(files) {
  const groups = new Map();
  const add = (g, name, blob) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push({ name, blob }); };
  for (const f of files) {
    if (/\.(zip|cbz)$/i.test(f.name)) {
      const JSZip = await JSZipLib();
      const z = await JSZip.loadAsync(f); const base = limpiaTitulo(f.name);
      const ents = Object.values(z.files).filter(e => !e.dir && IMG.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name));
      for (const e of ents) {
        const parts = e.name.split('/'); const file = parts.pop(); const folder = parts.length ? parts[parts.length - 1] : '';
        const g = folder && folder !== base ? `${base} / ${folder}` : base;
        const ext = file.split('.').pop().toLowerCase(); const b = await e.async('blob');
        add('z:' + g, file, new Blob([b], { type: MIME[ext] || 'image/jpeg' }));
      }
      continue;
    }
    if (!(f.type.startsWith('image/') || IMG.test(f.name))) continue;
    const parts = (f.webkitRelativePath || '').split('/');
    add('f:' + (parts.length > 1 ? parts[parts.length - 2] : 'Capítulo'), f.name, f);
  }
  return [...groups.entries()].map(([k, pages]) => ({ name: k.slice(2), pages: pages.sort((a, b) => nat(a.name, b.name)) })).sort((a, b) => nat(a.name, b.name));
}

export async function guardarComic(chs, { titulo, target, origen = 'propio', extra = {} } = {}) {
  let s = target; const nuevo = !s;
  if (nuevo) {
    const kind = extra.kind || await detectarKind(chs.flatMap(c => c.pages.map(p => p.blob)));
    s = { id: uid(), tipo: 'comic', origen, titulo: titulo || 'Sin título', kind, mode: 'auto', dir: kind === 'manga' ? aj.comic.sentido : 'ltr', chapters: [], progress: { ch: 0, page: 0, started: false }, created: Date.now(), ...extra };
  }
  for (const c of chs) {
    const id = s.id + '~' + uid();
    const name = c.name === 'Capítulo' ? `Capítulo ${s.chapters.length + 1}` : c.name;
    await DB.putBlobs(c.pages.map((p, i) => [id + ':' + i, p.blob]));
    s.chapters.push({ id, name, count: c.pages.length, read: false });
  }
  s.updated = Date.now();
  await DB.put(s); persistir();
  return s;
}

/* ---------- libros ---------- */
export async function importarLibro(file, prog = () => {}) {
  const n = file.name.toLowerCase();
  if (n.endsWith('.pdf') || file.type === 'application/pdf') return importarPDF(file, prog);
  if (n.endsWith('.txt') || file.type === 'text/plain') return guardarLibro(await desdeTXT(file), file, 'TXT');
  const { makeBook } = await import('./foliate.js');
  prog(0.05, 'Abriendo el libro…');
  const book = await makeBook(file);
  if (book.rendition?.layout === 'pre-paginated' || await esEpubDeImagenes(book)) return epubComoComic(book, file, prog);
  const fmt = /\.fb2|\.fbz/.test(n) ? 'FB2' : /\.epub$/.test(n) ? 'EPUB' : /\.azw3|\.kf8/.test(n) ? 'AZW3' : 'MOBI';
  const data = await desdeFoliate(book, file, prog);
  return guardarLibro(data, file, fmt);
}

function texto(v) {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(texto).filter(Boolean).join(', ');
  if (v.name) return texto(v.name);
  const k = Object.keys(v); return k.length ? texto(v[k[0]]) : '';
}

async function esEpubDeImagenes(book) {
  if (!book.sections?.length || !book.loadBlob) return false;
  const muestra = book.sections.filter(s => s.linear !== 'no').slice(1, 7);
  if (muestra.length < 3) return false;
  let img = 0, chars = 0;
  for (const s of muestra) { const d = await s.createDocument(); img += d.querySelectorAll('img,image').length; chars += (d.body?.textContent || '').trim().length; }
  return img >= muestra.length && chars / muestra.length < 120;
}

async function epubComoComic(book, file, prog) {
  const pages = []; const secs = book.sections.filter(s => s.linear !== 'no');
  for (let i = 0; i < secs.length; i++) {
    prog(i / secs.length, `Leyendo página ${i + 1} de ${secs.length}…`);
    const d = await secs[i].createDocument();
    for (const im of d.querySelectorAll('img,image')) {
      const src = im.getAttribute('src') || im.getAttribute('href') || im.getAttribute('xlink:href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (!src) continue;
      const b = await book.loadBlob(secs[i].resolveHref(src)); if (b) pages.push({ name: String(pages.length), blob: b instanceof Blob ? b : new Blob([b]) });
    }
  }
  const titulo = texto(book.metadata?.title) || limpiaTitulo(file.name);
  const s = await guardarComic([{ name: titulo, pages }], { titulo, extra: { autor: texto(book.metadata?.author), formato: 'EPUB' } });
  if (book.dir === 'rtl') { s.dir = 'rtl'; await DB.put(s); }
  return s;
}

/* Limpia el HTML del libro: solo etiquetas seguras, sin estilos ni scripts */
const BLOQUE = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'DT', 'DD', 'PRE', 'BLOCKQUOTE', 'FIGCAPTION', 'TR']);
const CONT = new Set(['DIV', 'SECTION', 'ARTICLE', 'BODY', 'MAIN', 'ASIDE', 'HEADER', 'FOOTER', 'UL', 'OL', 'DL', 'TABLE', 'TBODY', 'THEAD', 'FIGURE', 'NAV', 'CENTER', 'POEM', 'STANZA', 'EPIGRAPH', 'CITE', 'ANNOTATION']);
function inline(node, ctx) {
  let out = '';
  for (const c of node.childNodes) {
    if (c.nodeType === 3) { out += c.data.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x])); continue; }
    if (c.nodeType !== 1) continue;
    const t = c.localName.toUpperCase();
    if (t === 'SCRIPT' || t === 'STYLE') continue;
    if (t === 'BR') { out += '<br>'; continue; }
    if ((t === 'IMG' || t === 'IMAGE') && ctx.img) { out += ctx.img(c); continue; }
    const inner = inline(c, ctx);
    if (t === 'EM' || t === 'I' || t === 'EMPHASIS') out += `<em>${inner}</em>`;
    else if (t === 'STRONG' || t === 'B') out += `<strong>${inner}</strong>`;
    else if (t === 'SUP' || t === 'SUB' || t === 'SMALL') out += `<${t.toLowerCase()}>${inner}</${t.toLowerCase()}>`;
    else out += inner;
  }
  return out;
}
export function limpiar(root, ctx = {}) {
  const out = [];
  const emit = (tag, html) => { const h = html.replace(/\s+/g, ' ').replace(/\s*<br>\s*/g, '<br>').trim(); if (h && h.replace(/<br>/g, '').trim()) out.push(tag === 'h' ? `<h3>${h}</h3>` : tag === 'q' ? `<blockquote><p>${h}</p></blockquote>` : `<p>${h}</p>`); };
  const walk = el => {
    for (const c of el.childNodes) {
      if (c.nodeType === 3) { if (c.data.trim()) emit('p', c.data.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]))); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.localName.toUpperCase();
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'HEAD') continue;
      if ((t === 'IMG' || t === 'IMAGE' || t === 'SVG') && ctx.img) { const im = t === 'SVG' ? c.querySelector('image') : c; if (im) { const h = ctx.img(im); if (h) out.push(h); } continue; }
      if (/^H[1-6]$/.test(t) || t === 'TITLE' || t === 'SUBTITLE') { emit('h', inline(c, ctx)); continue; }
      if (t === 'PRE') { emit('p', c.textContent.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x])).replace(/\n/g, '<br>')); continue; }
      if (t === 'BLOCKQUOTE' && !c.querySelector('p,div')) { emit('q', inline(c, ctx)); continue; }
      if (t === 'HR') { out.push('<p style="text-align:center">* * *</p>'); continue; }
      if (t === 'V') { emit('p', inline(c, ctx)); continue; }
      const tieneBloques = [...c.children].some(k => BLOQUE.has(k.localName.toUpperCase()) || CONT.has(k.localName.toUpperCase()) || /^H[1-6]$/i.test(k.localName));
      if (BLOQUE.has(t) && !tieneBloques) emit('p', inline(c, ctx));
      else if (CONT.has(t) || BLOQUE.has(t) || tieneBloques) walk(c);
      else emit('p', inline(c, ctx));
    }
  };
  walk(root);
  return out.join('');
}

async function desdeFoliate(book, file, prog) {
  const id = uid(); const imgs = [];
  const titulos = new Map();
  const flat = (l, d = 0) => (l || []).flatMap(t => [{ ...t, d }, ...flat(t.subitems, d + 1)]);
  for (const t of flat(book.toc)) {
    try { const r = await book.resolveHref(t.href); if (r && r.index >= 0 && !titulos.has(r.index)) titulos.set(r.index, (t.label || '').trim()); } catch {}
  }
  const caps = [];
  const secs = book.sections.map((s, i) => ({ s, i })).filter(x => x.s.linear !== 'no' || book.sections.length < 3);
  for (let k = 0; k < secs.length; k++) {
    const { s, i } = secs[k];
    prog(0.1 + 0.85 * k / secs.length, `Preparando ${k + 1} de ${secs.length}…`);
    // EPUB: las imágenes se leen del ZIP. MOBI/AZW3/FB2: se carga la sección ya con sus imágenes (blob: o data:)
    let doc;
    try {
      if (!book.loadBlob && s.load) {
        const url = await s.load();
        const txt = await (await fetch(url)).text();
        doc = new DOMParser().parseFromString(txt, /<\?xml|xmlns=/.test(txt.slice(0, 400)) ? 'application/xhtml+xml' : 'text/html');
        if (doc.querySelector('parsererror')) doc = new DOMParser().parseFromString(txt, 'text/html');
      } else doc = await s.createDocument();
    } catch { try { doc = await s.createDocument(); } catch { continue; } }
    const ctx = { img: el => {
      const src = el.getAttribute('src') || el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href'); if (!src) return '';
      let ref;
      if (/^(blob:|data:image)/.test(src)) ref = { url: src };
      else if (book.loadBlob && s.resolveHref) ref = { path: s.resolveHref(src) };
      else return '';
      const key = `${id}:img:${imgs.length}`; imgs.push([key, ref]);
      return `<img data-blob="${key}" alt="">`;
    } };
    const html = limpiar(doc.body || doc.documentElement, ctx);
    if (!html) continue;
    const t = titulos.get(i);
    if (!t && caps.length && palabras(html) < 60 && !/<img/.test(html)) { caps[caps.length - 1].h += html; continue; }
    caps.push({ t: t || '', h: html });
  }
  // une secciones sin título con la anterior cuando son muy cortas
  caps.forEach((c, k) => { if (!c.t) c.t = k === 0 ? 'Inicio' : `Sección ${k + 1}`; });
  const imgBlobs = [];
  for (const [key, ref] of imgs) {
    try {
      const b = ref.url ? await (await fetch(ref.url)).blob() : await book.loadBlob(ref.path);
      if (b && (b.size ?? b.byteLength) > 0) imgBlobs.push([key, b instanceof Blob ? b : new Blob([b])]);
    } catch {}
  }
  for (const s of book.sections) try { s.unload?.(); } catch {}
  let cover = null; try { cover = await book.getCover(); } catch {}
  return { id, titulo: texto(book.metadata?.title) || limpiaTitulo(file.name), autor: texto(book.metadata?.author), caps, cover, extra: imgBlobs };
}

async function desdeTXT(file) {
  const buf = await file.arrayBuffer();
  let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { txt = new TextDecoder('windows-1252').decode(buf); }
  txt = txt.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const conBlancos = /\n[ \t]*\n/.test(txt);
  const paras = (conBlancos ? txt.split(/\n[ \t]*\n+/) : txt.split('\n')).map(p => p.trim()).filter(Boolean);
  const esc = s => s.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]));
  const RX = /^(cap[ií]tulo|chapter|parte|libro|pr[oó]logo|ep[ií]logo|acto|canto)\b.{0,80}$/i;
  const esTitulo = p => { const l = p.replace(/\s+/g, ' '); return l.length < 90 && RX.test(l); };
  const usarTitulos = paras.filter(esTitulo).length >= 2;
  const caps = []; let cur = { t: 'Inicio', h: '', n: 0 };
  for (const p of paras) {
    if (usarTitulos && esTitulo(p)) { if (cur.h) caps.push(cur); cur = { t: p.replace(/\s+/g, ' '), h: '', n: 0 }; continue; }
    cur.h += `<p>${esc(p).replace(/\n/g, conBlancos ? '<br>' : ' ')}</p>`;
    cur.n += p.split(/\s+/).length;
    if (!usarTitulos && cur.n > 4000) { caps.push(cur); cur = { t: `Parte ${caps.length + 1}`, h: '', n: 0 }; }
  }
  if (cur.h) caps.push(cur);
  if (!usarTitulos && caps.length > 1) caps[0].t = 'Parte 1';
  return { id: uid(), titulo: limpiaTitulo(file.name), autor: '', caps: caps.map(({ t, h }) => ({ t, h })) };
}

export async function guardarLibro(data, file, formato, { origen = 'propio', guardarOriginal = false, item: extraItem = {} } = {}) {
  const { id } = data;
  const caps = data.caps.length ? data.caps : [{ t: 'Sin texto', h: '<p>Este archivo no tiene texto que se pueda leer como libro.</p>' + (formato === 'PDF' ? '<p>Toca «Ver como páginas» abajo para verlo con sus imágenes.</p>' : '') }];
  const blobs = caps.map((c, i) => [`${id}:c:${i}`, c.h]);
  if (data.cover) blobs.push([`${id}:cover`, data.cover]);
  if (data.extra) blobs.push(...data.extra);
  if (guardarOriginal && file) blobs.push([`${id}:src`, file]);
  await DB.putBlobs(blobs);
  const item = { id, tipo: 'libro', origen, titulo: data.titulo || 'Sin título', autor: data.autor || '', formato, caps: caps.map(c => ({ t: c.t, n: palabras(c.h), ...(c.leido && { leido: true }) })), progress: { ch: 0, p: 0, started: false }, marks: [], cover: !!data.cover, src: guardarOriginal, created: Date.now(), updated: Date.now(), ...extraItem };
  await DB.put(item); persistir();
  return item;
}

/* ---------- PDF ---------- */
async function abrirPDF(file) { const lib = await pdfjs(); return lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }

export async function esPDFdeImagenes(pdf) {
  const n = pdf.numPages; const idx = [...new Set([0, 1, 2, Math.floor(n / 2), n - 1].filter(i => i < n))];
  let chars = 0;
  for (const i of idx) { const p = await pdf.getPage(i + 1); const tc = await p.getTextContent(); chars += tc.items.reduce((a, it) => a + (it.str || '').trim().length, 0); }
  return chars / idx.length < 25;
}

/* Las páginas de un PDF como imágenes, o el texto de un libro por capítulos, sin guardar nada en la biblioteca:
   para que un creador suba su historia (js/escribir.js) */
export async function paginasPDF(file, prog = () => {}) {
  const pdf = await abrirPDF(file), pages = [];
  for (let i = 0; i < pdf.numPages; i++) { prog(i / pdf.numPages); pages.push(await renderPagina(pdf, i, 2400)); }
  return pages;
}
export async function textoDeLibro(file, prog = () => {}) {
  const n = file.name.toLowerCase();
  if (n.endsWith('.pdf') || file.type === 'application/pdf') {
    const pdf = await abrirPDF(file);
    if (await esPDFdeImagenes(pdf)) throw new Error('Ese PDF es de imágenes, no trae texto que se pueda copiar');
    return textoPDF(pdf, prog);
  }
  if (n.endsWith('.txt') || file.type === 'text/plain') return (await desdeTXT(file)).caps;
  const { makeBook } = await import('./foliate.js');
  return (await desdeFoliate(await makeBook(file), file, prog)).caps;
}

async function importarPDF(file, prog) {
  prog(0.03, 'Abriendo el PDF…');
  const pdf = await abrirPDF(file);
  const imagenes = await esPDFdeImagenes(pdf);
  return imagenes ? pdfAComic(pdf, file, prog) : pdfALibro(pdf, file, prog);
}

async function renderPagina(pdf, i, max = 1600) {
  const p = await pdf.getPage(i + 1);
  const v1 = p.getViewport({ scale: 1 });
  const scale = Math.min(3, max / Math.max(v1.width, v1.height));
  const v = p.getViewport({ scale });
  const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
  await p.render({ canvasContext: c.getContext('2d'), viewport: v, canvas: c }).promise;
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  p.cleanup(); c.width = c.height = 0;
  return b;
}

export async function pdfAComic(pdf, file, prog, { reemplaza } = {}) {
  const pages = [];
  for (let i = 0; i < pdf.numPages; i++) { prog(0.05 + 0.9 * i / pdf.numPages, `Página ${i + 1} de ${pdf.numPages}…`); pages.push({ name: String(i), blob: await renderPagina(pdf, i) }); }
  const titulo = reemplaza?.titulo || limpiaTitulo(file.name);
  const s = await guardarComic([{ name: titulo, pages }], { titulo, extra: { formato: 'PDF', src: true } });
  await DB.putBlobs([[`${s.id}:src`, file]]);
  return s;
}

async function textoPDF(pdf, prog) {
  const textos = [];
  for (let i = 0; i < pdf.numPages; i++) {
    prog(0.05 + 0.8 * i / pdf.numPages, `Leyendo página ${i + 1} de ${pdf.numPages}…`);
    const p = await pdf.getPage(i + 1); const tc = await p.getTextContent();
    const lineas = []; let cur = '', lastY = null, h = 0;
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const y = it.transform[5]; h = Math.max(h, it.height || 0);
      if (lastY !== null && Math.abs(y - lastY) > (it.height || 10) * 0.6 && cur) { lineas.push(cur); cur = ''; }
      cur += it.str; if (it.hasEOL) { lineas.push(cur); cur = ''; lastY = null; continue; }
      lastY = y;
    }
    if (cur) lineas.push(cur);
    textos.push(lineas.map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean));
    p.cleanup();
  }
  const esc = s => s.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]));
  const paginaHTML = ls => {
    if (!ls.length) return '';
    const largo = ls.map(l => l.length).sort((a, b) => a - b)[Math.floor(ls.length * 0.8)] || 60;
    const out = []; let buf = '';
    for (const l of ls) {
      if (/^\d{1,4}$/.test(l)) continue; // números de página
      buf = buf ? (buf.endsWith('-') ? buf.slice(0, -1) + l : buf + ' ' + l) : l;
      if (l.length < largo * 0.75 && /[.!?:»"”)]$/.test(l)) { out.push(buf); buf = ''; }
    }
    if (buf) out.push(buf);
    return out.map(p => `<p>${esc(p)}</p>`).join('');
  };
  // capítulos: índice del PDF si existe; si no, bloques de 10 páginas
  let cortes = [];
  try {
    const ol = await pdf.getOutline();
    for (const o of ol || []) {
      let dest = o.dest; if (typeof dest === 'string') dest = await pdf.getDestination(dest);
      if (Array.isArray(dest)) { const idx = await pdf.getPageIndex(dest[0]); cortes.push({ i: idx, t: o.title }); }
    }
  } catch {}
  cortes = cortes.filter((c, k, a) => k === 0 || c.i > a[k - 1].i);
  if (cortes.length < 2) { cortes = []; for (let i = 0; i < pdf.numPages; i += 10) cortes.push({ i, t: `Páginas ${i + 1}–${Math.min(pdf.numPages, i + 10)}` }); }
  if (cortes[0].i > 0) cortes.unshift({ i: 0, t: 'Inicio' });
  return cortes.map((c, k) => ({ t: c.t, h: textos.slice(c.i, cortes[k + 1]?.i ?? pdf.numPages).map(paginaHTML).join('') })).filter(c => c.h);
}
export async function pdfALibro(pdf, file, prog, { reemplaza } = {}) {
  const caps = await textoPDF(pdf, prog);
  let meta = {}; try { meta = (await pdf.getMetadata()).info || {}; } catch {}
  const data = { id: uid(), titulo: reemplaza?.titulo || (meta.Title && meta.Title.length > 2 && !/^(about:|untitled|sin t[ií]tulo|microsoft word|documento\d*$)/i.test(meta.Title.trim()) ? meta.Title : limpiaTitulo(file.name)), autor: meta.Author || '', caps };
  data.cover = await renderPagina(pdf, 0, 600);
  return guardarLibro(data, file, 'PDF', { guardarOriginal: true });
}

/* Cambiar un PDF de cómic a libro y al revés, usando el archivo original guardado */
export async function convertirPDF(item, a, prog) {
  const file = await DB.blob(item.id + ':src'); if (!file) throw new Error('No encontré el PDF original');
  const pdf = await abrirPDF(file);
  const nuevo = a === 'libro' ? await pdfALibro(pdf, file, prog, { reemplaza: item }) : await pdfAComic(pdf, file, prog, { reemplaza: item });
  await borrarItem(item);
  return nuevo;
}

export async function borrarItem(item) {
  await DB.delPrefix(item.id + ':'); await DB.delPrefix(item.id + '~');
  if (item.tipo === 'libro') for (const n of await DB.notas(item.id)) await DB.delNota(n.id);
  await DB.del(item.id);
}
