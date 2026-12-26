/* Copia de seguridad del progreso, en un archivo que guarda la propia persona (sin cuentas ni servidores).
   Lleva: estadísticas, velocidad de lectura, lo jugado (libro misterioso y personaje), rachas, insignias, el código de Fundador, por dónde iba cada obra, marcadores, subrayados, notas, ajustes, obras guardadas para después, listas, palabras buscadas y personas bloqueadas.
   También las novelas que la persona está escribiendo y las claves de sus historias (js/historias.js) y de «Leer juntos» (js/juntos.js).
   No lleva los archivos propios (pesan mucho) ni la cuenta anónima de comentarios (js/nube.js), que es una clave.
   Recuperar siempre SUMA a lo que ya hay: nunca borra ni pisa lo más reciente. */
import { DB, persistir } from './db.js';
import { store, hoy } from './util.js';
import { DEF, TAM, recargar, modoElegido, ponerModo } from './ajustes.js';
import { normal } from './buscar.js';
import * as stats from './stats.js';
import { fundador, activar } from './fundadores.js';
import * as historias from './historias.js';
import * as bloq from './bloqueados.js';
import * as guard from './guardadas.js';
import * as listas from './listas.js';
import * as palabras from './palabras.js';
import * as juntos from './juntos.js';

const FORMATO = 1, MAX = 30 * 1024 * 1024;
/* Obras de una copia que aún no están en este dispositivo: archivos propios que falta volver a abrir
   y obras del catálogo que esta versión de la app todavía no trae. Sus notas ya quedan en DB. */
const pendientes = () => store.get('pendientes', []);
const guardarPendientes = l => store.set('pendientes', l);

/* ---------- limpiar: el archivo puede venir dañado o de otra persona, solo pasa lo conocido ---------- */
const txt = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : '';
const ent = (v, max = 1e6) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0;
const lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const COLOR = /^#[0-9a-f]{3,8}$/i;

/* Lo que se guarda de cada obra (también sirve para limpiar lo que se lee) */
function resumir(it) {
  const comic = it.tipo === 'comic', p = it.progress || {};
  const r = { id: txt(it.id, 120), tipo: comic ? 'comic' : 'libro', origen: it.origen === 'catalogo' ? 'catalogo' : 'propio', titulo: txt(it.titulo), autor: txt(it.autor), updated: Math.min(Date.now(), ent(it.updated, 1e14)) };
  if (r.origen === 'catalogo') r.obra = txt(it.obra, 120);
  if (comic) {
    r.progress = { ch: ent(p.ch), page: ent(p.page), started: !!p.started };
    r.chapters = lista(it.chapters).map(c => ({ name: txt(c.name), count: ent(c.count), read: !!c.read }));
    if (['auto', 'vertical', 'paged'].includes(it.mode)) r.mode = it.mode;
    if (['rtl', 'ltr'].includes(it.dir)) r.dir = it.dir;
  } else {
    r.progress = { ch: ent(p.ch), p: ent(p.p), started: !!p.started };
    r.caps = lista(it.caps).map(c => ({ t: txt(c.t), n: ent(c.n), leido: !!c.leido }));
    r.marks = lista(it.marks).map(m => ({ ch: ent(m.ch), p: ent(m.p), t: txt(m.t, 90), fecha: ent(m.fecha, 1e14) }));
    r.pct = ent(it.pct, 100); r.terminado = !!it.terminado;
  }
  return r;
}
const limpiarNota = n => ({ id: txt(n.id, 60), libro: txt(n.libro, 120), cap: ent(n.cap), p: ent(n.p), s: ent(n.s), e: ent(n.e), texto: txt(n.texto, 600), nota: txt(n.nota, 20000), color: COLOR.test(n.color) ? n.color : '#7c5cff', fecha: ent(n.fecha, 1e14), ...(n.editada && { editada: ent(n.editada, 1e14) }) });

/* ---------- guardar ---------- */
async function crear(version) {
  const items = [...await DB.items(), ...pendientes()].map(resumir), ids = new Set(items.map(i => i.id));
  return { app: 'paleer', tipo: 'progreso', formato: FORMATO, version, creado: Date.now(),
    stats: stats.datos(), ajustes: { libro: store.get('aj-libro', null), comic: store.get('aj-comic', null), sencillo: store.get('aj-sencillo', null) }, modo: modoElegido(), apodo: store.get('apodo', ''), bloqueados: bloq.bloqueados(), guardadas: guard.guardadas(), listas: listas.listas(), palabras: palabras.palabras(), juntos: juntos.paraCopia(), fundador: fundador(),
    historias: await historias.paraCopia(),
    items, notas: (await DB.todasNotas()).filter(n => ids.has(n.libro)) };
}
/* Devuelve 'descarga' (web), 'compartir' (Android) o null si la persona cerró el menú de compartir */
export async function guardarCopia(version) {
  return guardarArchivo(`paleer-copia-${hoy()}.json`, JSON.stringify(await crear(version)), 'application/json', '¿Dónde guardas tu copia?');
}
export async function guardarArchivo(nombre, data, type, dialogTitle) {
  const C = window.Capacitor;
  if (C?.isNativePlatform?.()) { // el WebView de Android no descarga archivos: se usa el menú de compartir
    const { Filesystem, Share } = C.Plugins;
    const { uri } = await Filesystem.writeFile({ path: nombre, data, directory: 'CACHE', encoding: 'utf8' });
    try { await Share.share({ title: nombre, files: [uri], dialogTitle }); }
    catch (e) { if (/cancel/i.test(e?.message || '')) return null; throw e; }
    return 'compartir';
  }
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type }));
  a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
  return 'descarga';
}

/* ---------- leer el archivo ---------- */
export async function leerCopia(file) {
  const malo = new Error("Ese archivo no es una copia de Pa'leer");
  if (file.size > MAX) throw malo;
  let d; try { d = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch { throw malo; }
  if (d?.app !== 'paleer' || d.tipo !== 'progreso') throw malo;
  if (!(d.formato <= FORMATO)) throw new Error("Esta copia es de una versión más nueva de Pa'leer. Actualiza la app e intenta otra vez");
  return { creado: ent(d.creado, 1e14), stats: stats.limpiar(d.stats), ajustes: d.ajustes || {}, modo: d.modo === 'sencillo' ? 'sencillo' : null, apodo: txt(d.apodo, 40), bloqueados: bloq.limpiar(d.bloqueados), guardadas: guard.limpiar(d.guardadas), listas: listas.limpiar(d.listas), palabras: palabras.limpiar(d.palabras), juntos: juntos.limpiar(d.juntos),
    fundador: { codigo: txt(d.fundador?.codigo, 40), desde: /^\d{4}-\d\d-\d\d$/.test(d.fundador?.desde) ? d.fundador.desde : '' },
    historias: d.historias, // se limpia en historias.deCopia
    items: lista(d.items).map(resumir).filter(i => i.id && (i.origen === 'propio' || i.id === 'cat-' + i.obra)),
    notas: lista(d.notas).map(limpiarNota).filter(n => n.id && n.libro) };
}

/* ---------- recuperar ---------- */
/* Suma a la obra `it` lo que trae la copia. Gana la posición más reciente; lo leído y los marcadores se juntan. */
function unir(it, c) {
  const nueva = !it.progress?.started || c.updated > (it.updated || 0);
  if (it.tipo === 'comic') {
    const clave = x => x.name + '|' + x.count, usados = new Set();
    // los del catálogo van por orden; los propios se buscan por nombre y número de páginas
    const donde = c.chapters.map((x, i) => {
      if (it.origen === 'catalogo') return i < it.chapters.length ? i : -1;
      const k = it.chapters.findIndex((y, j) => !usados.has(j) && clave(y) === clave(x));
      if (k >= 0) usados.add(k); return k;
    });
    c.chapters.forEach((x, i) => { const y = it.chapters[donde[i]]; if (x.read && y && y.count <= x.count) y.read = true; });
    const ch = donde[c.progress.ch] ?? -1;
    if (nueva && c.progress.started && ch >= 0) {
      it.progress = { ch, page: Math.min(c.progress.page, Math.max(0, it.chapters[ch].count - 1)), started: true };
      if (c.mode) it.mode = c.mode; if (c.dir) it.dir = c.dir;
      it.updated = Math.max(it.updated || 0, c.updated);
    }
    return c.chapters.filter((_, i) => donde[i] < 0); // capítulos que aún no están aquí
  }
  c.caps.forEach((x, i) => { if (x.leido && it.caps[i]) it.caps[i].leido = true; });
  if (nueva && c.progress.started && c.progress.ch < it.caps.length) { it.progress = { ...c.progress }; it.pct = c.pct; it.updated = Math.max(it.updated || 0, c.updated); }
  if (c.terminado) it.terminado = true;
  it.marks = it.marks || [];
  for (const m of c.marks) if (m.ch < it.caps.length && !it.marks.some(x => x.ch === m.ch && x.p === m.p)) it.marks.push(m);
  return [];
}
/* ¿El archivo propio `it` es el mismo de la copia? Al volver a abrirlo cambia su id, así que se compara el contenido. */
function esElMismo(it, c) {
  if (it.origen !== 'propio' || c.origen !== 'propio' || it.tipo !== c.tipo) return false;
  if (it.id === c.id) return true;
  const titulo = normal(it.titulo) === normal(c.titulo);
  if (it.tipo === 'libro') return titulo && it.caps.length === c.caps.length;
  return c.chapters.some(x => it.chapters.some(y => x.count === y.count && x.name === y.name && (titulo || !/^(cap[ií]tulo \d+|sin título)$/i.test(x.name))));
}
async function pasarA(it, c) {
  const faltan = unir(it, c);
  await DB.put(it);
  if (it.id !== c.id) {
    for (const n of await DB.notas(c.id)) await DB.putNota({ ...n, libro: it.id });
    stats.cambiarId(c.id, it.id);
  }
  return faltan;
}

/* crearObra(o, c): pone en la biblioteca una obra del catálogo sin descargarla todavía */
export async function recuperar(d, catalogo, crearObra) {
  stats.unir(d.stats);
  for (const t of ['libro', 'comic', 'sencillo']) {
    const a = d.ajustes[t]; if (!a || typeof a !== 'object' || store.get('aj-' + t, null)) continue; // aquí ya eligió los suyos
    const base = DEF[t] || DEF.libro, r = { ...base }, lim = TAM[t];
    for (const [k, b] of Object.entries(base)) if (k !== 'voz' && typeof a[k] === typeof b && (typeof b !== 'string' || /^\w{1,20}$/.test(a[k]))) r[k] = a[k]; // la voz depende de cada celular
    if (lim) r.tam = Math.min(lim[1], Math.max(lim[0], r.tam));
    store.set('aj-' + t, r);
  }
  if (d.modo && !modoElegido()) ponerModo(d.modo); else recargar();
  if (d.apodo && !store.get('apodo', '')) store.set('apodo', d.apodo);
  bloq.unir(d.bloqueados); guard.unir(d.guardadas); listas.unir(d.listas); palabras.unir(d.palabras); juntos.unir(d.juntos);
  if (d.fundador.codigo) await activar(d.fundador.codigo, d.fundador.desde).catch(() => {}); // si falla, lo demás se recupera igual
  await historias.deCopia(d.historias).catch(e => console.error(e));
  const aqui = new Map((await DB.todasNotas()).map(n => [n.id, n]));
  for (const n of d.notas) {
    const y = aqui.get(n.id);
    if (!y) await DB.putNota(n);
    else if ((n.editada || n.fecha) > (y.editada || y.fecha)) await DB.putNota({ ...n, libro: y.libro });
  }
  const ids = new Set(d.items.map(i => i.id));
  guardarPendientes([...pendientes().filter(p => !ids.has(p.id)), ...d.items]);
  await revisarPendientes(catalogo, crearObra);
  persistir();
}

/* Junta lo pendiente con lo que ya hay en el dispositivo. Se llama al recuperar, al abrir archivos y al iniciar. */
export async function revisarPendientes(catalogo, crearObra) {
  const antes = pendientes(); if (!antes.length) return false;
  const quedan = []; let cambio = false;
  for (const c of antes) {
    if (c.origen === 'catalogo') {
      const o = catalogo.obras.find(x => x.id === c.obra && (x.tipo === 'comic') === (c.tipo === 'comic'));
      const it = await DB.item(c.id) || (o && await crearObra(o, c));
      if (!it) { quedan.push(c); continue; }
      await pasarA(it, c); cambio = true; continue;
    }
    const it = await DB.item(c.id) || (await DB.items()).find(i => esElMismo(i, c));
    if (!it) { quedan.push(c); continue; }
    const faltan = await pasarA(it, c); cambio = true;
    // cómic abierto a medias: lo de los otros capítulos espera a que los agregue
    const k = c.progress.started ? faltan.indexOf(c.chapters?.[c.progress.ch]) : -1;
    if (k >= 0 || faltan.some(x => x.read)) quedan.push({ ...c, chapters: faltan, progress: k >= 0 ? { ...c.progress, ch: k } : { ch: 0, page: 0, started: false } });
  }
  guardarPendientes(quedan);
  return cambio;
}
export const porAbrir = () => pendientes().filter(p => p.origen === 'propio' && (p.progress.started || (p.chapters || p.caps).some(x => x.read || x.leido)));
export async function olvidarPorAbrir() {
  for (const p of pendientes()) if (p.origen === 'propio' && !await DB.item(p.id)) for (const n of await DB.notas(p.id)) await DB.delNota(n.id);
  guardarPendientes(pendientes().filter(p => p.origen !== 'propio'));
}
