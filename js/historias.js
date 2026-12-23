/* Historias de creadores: los borradores (en el celular), el envío a revisión y las obras ya publicadas.
   Las pantallas están en js/escribir.js (creador) y js/revisar.js (panel de administrador); la base, en herramientas/creadores.sql.

   Un borrador vive solo aquí hasta que su autor toca «Enviar». Su `clave` demuestra que es suyo: con ella ve cómo va,
   manda capítulos nuevos o la retira, aunque cambie de celular (va en la copia de seguridad). */
import { store } from './util.js';
import { DB, persistir } from './db.js';
import * as nube from './nube.js';
import { aHtml, palabras } from './escrito.js';

export const GENEROS = ['Romance', 'BL', 'GL', 'Fantasía', 'Aventura', 'Ciencia ficción', 'Misterio', 'Terror', 'Drama', 'Humor', 'Acción', 'Vida diaria', 'Histórica', 'Poesía'];
export const PAISES = ['Colombia', 'Argentina', 'Bolivia', 'Brasil', 'Chile', 'Costa Rica', 'Cuba', 'Ecuador', 'El Salvador', 'España', 'Estados Unidos', 'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú', 'Puerto Rico', 'República Dominicana', 'Uruguay', 'Venezuela'];
const azar = (n, abc = 'abcdefghijkmnpqrstuvwxyz23456789') => [...crypto.getRandomValues(new Uint8Array(n))].map(x => abc[x % abc.length]).join('');
export const esComic = h => h.tipo === 'comic';

/* ---------- borradores ---------- */
let dbp;
const idb = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('paleer-escribir', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('historias', { keyPath: 'id' }); r.result.createObjectStore('imagenes'); };
  r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
});
async function run(almacen, modo, fn) {
  const t = (await idb()).transaction(almacen, modo), q = fn(t.objectStore(almacen));
  return new Promise((res, rej) => { t.oncomplete = () => res(q?.result); t.onerror = t.onabort = () => rej(t.error || new Error('No se pudo guardar')); });
}
export const lista = async () => (await run('historias', 'readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated);
export const una = id => run('historias', 'readonly', s => s.get(id));
export const poner = h => run('historias', 'readwrite', s => s.put(h));       // sin contar como un cambio del autor
export const guardar = h => { h.updated = Date.now(); return poner(h); };
export const imagen = (h, n) => run('imagenes', 'readonly', s => s.get(h.id + '/' + n));
export const quitarImagenes = (h, l) => run('imagenes', 'readwrite', s => { l.forEach(n => s.delete(h.id + '/' + n)); });
export async function borrar(h) {
  await run('historias', 'readwrite', s => s.delete(h.id));
  await run('imagenes', 'readwrite', s => s.delete(IDBKeyRange.bound(h.id + '/', h.id + '/\uffff')));
}
export async function borrarTodo() {
  try { (await idb()).close(); } catch {} dbp = null;
  await new Promise(r => { const q = indexedDB.deleteDatabase('paleer-escribir'); q.onsuccess = q.onerror = q.onblocked = () => r(); });
}
export async function crear(tipo) {
  const h = { id: crypto.randomUUID(), clave: azar(32), tipo, clase: tipo === 'comic' ? 'Cómic' : 'Novela', dir: 'ltr', titulo: '', sinopsis: '', generos: [], publico: 'todos', portada: null, caps: [], creada: Date.now() };
  if (tipo === 'libro') h.caps.push(capNuevo(h));
  await guardar(h); persistir(); return h;
}
export const capNuevo = h => ({ id: azar(8), t: 'Capítulo ' + (h.caps.length + 1), ...(esComic(h) ? { paginas: [] } : { texto: '' }) });
export const autor = () => { let a = store.get('autor', null); if (!a?.clave) store.set('autor', a = { nombre: '', pais: '', bio: '', enlace: '', llave: '', contacto: '', real: '', ...a, clave: azar(32) }); return a; };
export const ponerAutor = a => store.set('autor', { ...autor(), ...a });

/* ---------- imágenes ----------
   Se vuelven a guardar siempre: quedan livianas y sin los datos ocultos de la foto (como el lugar donde se tomó). */
const TOPE = 1.9 * 1024 * 1024;
async function comprimir(cv) {
  for (const q of [.84, .72, .58, .4]) {
    for (const t of ['image/webp', 'image/jpeg']) { // Safari no guarda en WebP y devuelve PNG
      const b = await new Promise(r => cv.toBlob(r, t, q));
      if (b?.type === t) { if (b.size <= TOPE) return b; break; }
    }
  }
  throw new Error('Una de las imágenes pesa demasiado');
}
async function lienzo(blob, medir) {
  let im; try { im = await createImageBitmap(blob); } catch { throw new Error('No se pudo abrir una de las imágenes'); }
  const { w, h, sx = 0, sy = 0, sw = im.width, sh = im.height } = medir(im.width, im.height);
  const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high';
  g.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height); im.close();
  return cv;
}
async function guardarImagen(h, cv) {
  const b = await comprimir(cv), n = azar(16) + (b.type === 'image/webp' ? '.webp' : '.jpg');
  await run('imagenes', 'readwrite', s => s.put(b, h.id + '/' + n)); return n;
}
/* Página de cómic: hasta 1200 de ancho. Las tiras de manhwa muy largas se achican lo justo para que cualquier celular las abra. */
export const ponerPagina = async (h, blob) => guardarImagen(h, await lienzo(blob, (w, a) => { const e = Math.min(1, 1200 / w, 16000 / a, Math.sqrt(16e6 / (w * a))); return { w: w * e, h: a * e }; }));
export async function ponerPortada(h, blob) {
  const cv = await lienzo(blob, (w, a) => { const sw = Math.min(w, a * 2 / 3), sh = sw * 1.5; return { w: Math.min(720, sw), h: Math.min(720, sw) * 1.5, sx: (w - sw) / 2, sy: w * 3 > a * 2 ? 0 : Math.min((a - sh) / 2, a * .1), sw, sh }; });
  const antes = h.portada; h.portada = await guardarImagen(h, cv); h.portadaAuto = false; await guardar(h);
  if (antes) await quitarImagenes(h, [antes]);
}
/* Quien no pone portada sale con la primera página del cómic, o con el título sobre un fondo */
export async function portadaAuto(h) {
  if (h.portada && !h.portadaAuto) return;
  const firma = esComic(h) ? h.caps.flatMap(c => c.paginas)[0] : h.titulo + '|' + autor().nombre;
  if (h.portada && h.portadaAuto === firma) return;
  const antes = h.portada;
  if (esComic(h)) { await ponerPortada(h, await imagen(h, firma)); h.portadaAuto = firma; await poner(h); return; }
  await document.fonts.load('800 80px Outfit').catch(() => {});
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 720; cv.height = 1080;
  const [a, b] = [['#5b3fe0', '#15102e'], ['#1f7a6c', '#0c1a1f'], ['#8a3f7d', '#1a0f22'], ['#3a5fc0', '#0e1326']][parseInt(h.id[0], 16) % 4];
  const d = g.createLinearGradient(0, 0, 500, 1080); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(0, 0, 720, 1080);
  g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(620, 160, 330, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  let tam = 96, ls; do {
    g.font = `800 ${tam}px Outfit, sans-serif`; ls = [''];
    for (const p of h.titulo.split(/\s+/)) { const x = (ls.at(-1) + ' ' + p).trim(); if (g.measureText(x).width > 600 && ls.at(-1)) ls.push(p); else ls[ls.length - 1] = x; }
    tam -= 6;
  } while (tam > 36 && (ls.length * tam > 620 || ls.some(l => g.measureText(l).width > 600)));
  ls.forEach((l, i) => g.fillText(l, 60, 300 + i * tam * 1.15, 600));
  g.font = '500 38px Outfit, sans-serif'; g.globalAlpha = .8; g.fillText(autor().nombre, 60, 1000, 600);
  h.portada = await guardarImagen(h, cv); h.portadaAuto = firma; await poner(h);
  if (antes) await quitarImagenes(h, [antes]);
}

/* ---------- vista previa ----------
   traer(nombre) da la imagen: del borrador, o de la nube en el panel de administrador. */
export function previa({ id, titulo, tipo, clase, dir, caps }, n, traer, { abrirLibro, abrirComic }) {
  const base = 'prueba', onClose = () => DB.devolver(base);
  DB.devolver(base);
  const it = { id: base, prueba: true, origen: base, tipo, titulo: titulo || 'Sin título', idioma: 'es', progress: { ch: 0, started: false } };
  if (tipo === 'comic') {
    Object.assign(it, { kind: clase === 'Manhwa' ? 'manhwa' : 'manga', ...comoSeLee({ clase, dir }), chapters: caps.map((c, i) => ({ id: `${base}~${i}`, name: c.t, count: c.paginas.length, read: false, falta: true })) });
    const bajar = async (_, i, prog) => {
      const c = it.chapters[i]; if (!c?.falta) return true;
      let k = 0; const l = await Promise.all(caps[i].paginas.map(async p => { const b = await traer(p); prog?.(++k / caps[i].paginas.length); if (!b) throw new Error('Falta una página'); return b; }));
      DB.prestar(l.map((b, j) => [`${c.id}:${j}`, b])); delete c.falta; return true;
    };
    return abrirComic(it, n, 0, { onClose, onAsBook: null, bajar, precargar: null, venta: null });
  }
  it.caps = caps.map(c => ({ t: c.t, n: palabras(c.texto) })); it.marks = [];
  DB.prestar(caps.map((c, i) => [`${base}:c:${i}`, aHtml(c.texto) || '<p>(Este capítulo está vacío)</p>']));
  return abrirLibro(it, { ch: n, onClose, onAsComic: null });
}
export const comoSeLee = o => o.clase === 'Manga' ? { mode: 'paged', dir: o.dir } : { mode: 'vertical', dir: 'ltr' };

/* ---------- envío ---------- */
/* Lo que falta para poder enviarla, en palabras */
export function revisar(h) {
  const f = [], vacio = h.caps.findIndex(c => esComic(h) ? !c.paginas.length : !c.texto.trim());
  if (!h.titulo.trim()) f.push('Ponle título a la historia');
  if (h.sinopsis.trim().length < 20) f.push('Cuenta de qué trata, en una o dos frases');
  if (!h.generos.length) f.push('Elige al menos un género');
  if (!h.caps.length) f.push('Agrega el primer capítulo');
  else if (vacio >= 0) f.push(`«${h.caps[vacio].t || 'Capítulo ' + (vacio + 1)}» está vacío`);
  return f;
}
/* El acuerdo se firma una vez por historia. Vuelve a salir si hay una versión nueva o si la había retirado. */
export const faltaAcuerdo = (h, version) => h.envio?.acuerdo !== version || h.envio.estado === 'retirada';
export const acuerdo = nube.acuerdo;
export const misNumeros = h => nube.rpc('mis_numeros', { p_id: h.id, p_clave: h.clave });
export const miAcuerdo = h => nube.rpc('mi_acuerdo', { p_id: h.id, p_clave: h.clave });
/* firma: { version, nombre } si acaba de aceptar el acuerdo */
export async function enviar(h, prog = () => {}, firma = null) {
  await portadaAuto(h);
  const a = autor(), datos = { titulo: h.titulo, sinopsis: h.sinopsis, tipo: h.tipo, clase: h.clase, dir: h.dir, publico: h.publico, generos: h.generos, portada: h.portada, nombre: a.nombre, pais: a.pais, bio: a.bio, enlace: a.enlace, llave: a.llave, contacto: a.contacto };
  const cuando = h.updated, capitulos = h.caps.map((c, i) => ({ t: c.t.trim() || 'Capítulo ' + (i + 1), ...(esComic(h) ? { paginas: c.paginas } : { texto: c.texto }) }));
  prog(.03);
  let { faltan } = await nube.rpc('guardar_envio', { p_id: h.id, p_clave: h.clave, p_autor: a.clave, p_datos: datos, p_capitulos: capitulos }), r;
  if (firma) await nube.rpc('aceptar_acuerdo', { p_id: h.id, p_clave: h.clave, p_version: firma.version, p_nombre: firma.nombre });
  h.envio = { ...h.envio, estado: 'subiendo', ...(firma && { acuerdo: firma.version }) }; await poner(h);
  const total = faltan.length; let van = 0;
  const cola = [...faltan], obrero = async () => {
    for (let n; (n = cola.shift());) {
      const b = await imagen(h, n); if (!b) throw new Error('Falta una imagen en este celular. Vuelve a ponerla en su capítulo');
      for (let k = 0; ; k++) try { await nube.subirImagen('historias', `${h.id}/${n}`, b); break; } catch (e) { if (k >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * 2 ** k)); }
      prog(.05 + .9 * ++van / total);
    }
  };
  await Promise.all([obrero(), obrero(), obrero()]);
  try { r = await nube.rpc('enviar_historia', { p_id: h.id, p_clave: h.clave }); }
  catch (e) { if (/acuerdo/.test(e.message)) { h.envio.acuerdo = null; await poner(h); throw new Error('El acuerdo cambió. Toca «Enviar a revisión» otra vez para leerlo'); } throw e; }
  if (r.estado !== 'pendiente') throw new Error('No llegaron todas las imágenes. Intenta de nuevo');
  h.envio = { ...h.envio, estado: 'pendiente', version: r.version, nota: '', cuando }; await poner(h); prog(1);
}
/* Pregunta cómo van las que ya se enviaron. Devuelve true si algo cambió. */
export async function actualizar(l) {
  const idas = l.filter(h => h.envio); if (!idas.length) return false;
  const r = await nube.rpc('mis_historias', { p: idas.map(({ id, clave }) => ({ id, clave })) }); let cambio = false;
  for (const x of r) {
    const h = idas.find(i => i.id === x.id), e = h.envio;
    if (e.estado === x.estado && e.nota === x.nota && e.publicada === x.publicada && e.obra === x.obra) continue;
    h.envio = { ...e, estado: x.estado, nota: x.nota, obra: x.obra, publicada: x.publicada }; await poner(h); cambio = true;
  }
  return cambio;
}
export async function retirar(h) {
  const nombres = await nube.rpc('retirar_historia', { p_id: h.id, p_clave: h.clave });
  h.envio = { ...h.envio, estado: 'retirada', publicada: false, nota: '' }; await poner(h);
  await nube.borrarImagenes('historias', nombres).catch(() => {}); // si falla, las borra el panel
}

/* ---------- publicadas → obras del catálogo ---------- */
function aObra(p) {
  const d = p.datos, comic = d.tipo === 'comic', caps = d.capitulos;
  return { id: p.obra, nube: p.historia, tipo: d.tipo, clase: d.clase, origen: 'creador', titulo: d.titulo, autor: d.nombre, creador: p.autor_pub, anio: d.anio, pais: d.pais, generos: d.generos, sinopsis: d.sinopsis, publico: d.publico, edicion: p.edicion,
    portada: nube.urlPortada(d.portada), capitulos: caps.length, ...(comic ? { ...comoSeLee(d), episodios: caps } : { palabras: caps.reduce((a, c) => a + c.n, 0) }) };
}
const aCreador = p => { const d = p.datos; return { id: p.autor_pub, nombre: d.nombre, pais: d.pais, bio: d.bio, redes: d.enlace ? { 'Sus redes': d.enlace } : {}, ...(d.llave && { apoyo: { llave: d.llave } }) }; };
/* Primero lo último que se vio (sirve sin conexión) y después lo nuevo. avisar(obras, creadores) */
export async function traerPublicadas(avisar, soloGuardado) {
  const dar = l => { const c = new Map(); for (const p of [...l].reverse()) c.set(p.autor_pub, aCreador(p)); avisar(l.map(aObra), [...c.values()]); };
  const guardadas = store.get('publicadas', []); if (guardadas.length) dar(guardadas);
  if (soloGuardado) return;
  try {
    const l = await nube.publicadas(AbortSignal.timeout?.(15000));
    if (JSON.stringify(l) !== JSON.stringify(guardadas)) { store.set('publicadas', l); dar(l); }
  } catch {} // sin conexión se queda con lo guardado
}
export const capitulosDe = async id => { const l = await nube.textosDe(id); if (!l.length) throw new Error('red'); return l.map(c => ({ t: c.t, h: aHtml(c.texto) })); };

/* ---------- copia de seguridad (js/copia.js) ----------
   Las novelas van completas. De los cómics va la ficha y la clave: las páginas pesan demasiado. */
export async function paraCopia() {
  try { return { autor: store.get('autor', null), historias: (await lista()).map(h => ({ ...h, portada: null, portadaAuto: false, ...(esComic(h) && { caps: h.caps.map(c => ({ ...c, paginas: [] })) }) })) }; } catch { return null; }
}
export async function deCopia(c) {
  if (!c || typeof c !== 'object') return;
  const t = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', a = c.autor;
  if (a && /^[a-z0-9]{32}$/.test(a.clave) && !store.get('autor', null)?.nombre) store.set('autor', Object.fromEntries(['clave', 'nombre', 'pais', 'bio', 'enlace', 'llave', 'contacto', 'real'].map(k => [k, t(a[k], 400)])));
  const ya = new Set((await lista()).map(h => h.id));
  for (const h of Array.isArray(c.historias) ? c.historias : []) {
    if (!/^[0-9a-f-]{36}$/.test(h?.id) || !/^[a-z0-9]{32}$/.test(h.clave) || ya.has(h.id) || !Array.isArray(h.caps)) continue;
    const comic = h.tipo === 'comic', e = h.envio;
    await poner({ id: h.id, clave: h.clave, tipo: comic ? 'comic' : 'libro', clase: comic ? (['Manga', 'Manhwa'].includes(h.clase) ? h.clase : 'Cómic') : 'Novela', dir: h.dir === 'rtl' ? 'rtl' : 'ltr', titulo: t(h.titulo, 120), sinopsis: t(h.sinopsis, 1200),
      generos: (Array.isArray(h.generos) ? h.generos : []).filter(g => GENEROS.includes(g)).slice(0, 3), publico: h.publico === '13' ? '13' : 'todos', portada: null, creada: +h.creada || Date.now(), updated: +h.updated || Date.now(),
      caps: h.caps.slice(0, 300).map(x => ({ id: azar(8), t: t(x?.t, 120), ...(comic ? { paginas: [] } : { texto: t(x?.texto, 2e6) }) })),
      ...(e && typeof e === 'object' && { envio: { estado: t(e.estado, 20), nota: t(e.nota, 1000), obra: t(e.obra, 60) || null, publicada: !!e.publicada, cuando: +e.cuando || 0, acuerdo: +e.acuerdo || null } }) });
  }
}
