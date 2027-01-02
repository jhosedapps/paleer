import { $, $$, esc, plural, toast, store, ico, openModal, closeModal, placeholderCover, olvidarLector, mini, TERMINOS, PRIVACIDAD, VERSION_APP } from './util.js';
import './tts-nativo.js';
import { DB, persistir } from './db.js';
import { aj, htmlLibro, htmlComic, conectar, sencillo, ponerModo } from './ajustes.js';
import * as imp from './importar.js';
import { abrirComic as abrirComicBase, cerrarComic } from './manga.js';
import { abrirLibro, cerrarLibro, editarNota } from './libro.js';
import * as stats from './stats.js';
import { slot, enRuta, hayBonificado, verBonificado } from './ads.js';
import * as nube from './nube.js';
import { icono } from './iconos.js';
import { revisar as revisarBloqueo } from './antibloqueo.js';
import { buscar } from './buscar.js';
import { botonVenta, avisoVenta } from './venta.js';
import { botonTinto, invitarTinto } from './tinto.js';
import * as copia from './copia.js';
import { comentariosFicha } from './comentarios.js';
import { bloqueados, desbloquear } from './bloqueados.js';
import * as guard from './guardadas.js';
import * as listas from './listas.js';
import { fundador, activar, nombres } from './fundadores.js';
import { vCielo, vCieloTodo, tarjetaCielo, cuentaCielo } from './cielo.js';
import { PANDILLA, IDS, dibujo, dueno, frase, recomendados, tarjetaReco, asomar, esconder, conocer, callados } from './pandilla.js';
import { saludar, tarjetaCompanero, precargar as precargarGestos } from './companero.js';
import { seccionQueLeer, conectarQueLeer } from './queleer.js';
import { temporada, QUITA } from './temporadas.js';
import { hayRecuerdo, abrirRecuerdo, traerResumenes } from './recuerdo.js';
import { mandar as mandarLecturas } from './lecturas.js';
import { vDescubrir } from './descubrir.js';
import * as cuaderno from './cuaderno.js';
import * as misterio from './misterio.js';
import * as personaje from './personaje.js';
import { compartirEnlace } from './compartir.js';
import { enKids, entrarKids, guardia, vKids } from './kids.js';
import * as sen from './sencillo.js';
import * as historias from './historias.js';
import * as escribir from './escribir.js';
import * as revisar from './revisar.js';
import { bajarPaginas, soltarPaginas } from './bajar.js';
import { contarProblema, mandarPendientes } from './problema.js';
import * as juntos from './juntos.js';

const view = $('#view');
let items = [], catalogo = { obras: [], masLeidos: [], creadores: [] };
const covers = new Map();

/* ---------- datos ---------- */
// una obra que su autor retiró deja de salir también en la biblioteca de quien la tenía (si la vuelve a publicar, sigue donde iba)
// QUITADAS: las que sacamos nosotros del catálogo. Se esconden y se borran sus páginas, pero el avance queda por si vuelven
const QUITADAS = ['little-nemo'];
const retirada = it => QUITADAS.includes(it.obra) || it.obra?.startsWith('c-') && propias.obras.length && !obra(it.obra);
async function soltarQuitada(it) {
  const con = (it.chapters || []).filter(c => !c.falta); if (!con.length) return;
  for (const c of con) { await DB.delPrefix(c.id + ':'); c.falta = true; }
  await DB.put(it);
}
async function cargarItems() {
  const todos = await DB.items();
  for (const it of todos) if (QUITADAS.includes(it.obra)) soltarQuitada(it).catch(() => {}); // sin espacio o sin permiso: queda escondida igual
  items = todos.filter(it => !retirada(it));
  items.sort((a, b) => (b.updated || 0) - (a.updated || 0)); stats.sincronizarCielo(items);
}
async function cargarCatalogo() {
  try { const r = await fetch('data/catalogo.json', { cache: 'no-cache' }); catalogo = await r.json(); }
  catch { try { const r = await fetch('data/catalogo.json'); catalogo = await r.json(); } catch {} }
  propias = catalogo; if (catalogo.obras.length) historias.traerPublicadas(sumarCreadas, true); // las de creadores que ya se conocían
  stats.usarCatalogo(catalogo.obras); conocer(catalogo.obras); avisarInsignias();
}
/* Obras de creadores (js/historias.js): se suman a las del catálogo cuando llegan. En Kids no se piden: allá nada sale a internet. */
let propias = catalogo, pedidas = false;
function sumarCreadas(obras, creadores) {
  catalogo = { ...propias, obras: [...propias.obras, ...obras], creadores: [...(propias.creadores || []), ...creadores] };
  stats.usarCatalogo(catalogo.obras); conocer(catalogo.obras);
}
async function pedirCreadas() {
  if (pedidas || enKids() || !propias.obras.length) return; pedidas = true;
  const antes = catalogo; await historias.traerPublicadas(sumarCreadas); await cargarItems();
  // la pantalla se repinta solo si las muestra y nadie está leyendo ni respondiendo algo
  if (catalogo !== antes && /^#\/(explorar|catalogo|obra|creador|listas?|compartida|juntos|invitacion)(\/|$)/.test(location.hash) && $('#modal').hidden && $('#rd').hidden && $('#bk').hidden && scrollY < 200) { primera = true; render(); }
}
addEventListener('paleer:publicadas', () => { pedidas = false; pedirCreadas(); });
const propios = () => items.filter(i => i.origen === 'propio');
const obra = id => catalogo.obras.find(o => o.id === id);
// las obras del catálogo pueden traer otras versiones oficiales (p. ej. Pepper&Carrot en inglés)
// al terminar un episodio de la historieta: el clásico que visita, o la invitación a escribir en el último
const finalDe = e => { const o = e?.clasico && obra(e.clasico); return o ? { ir: '#/obra/' + o.id, ico: 'libro', t: `Lee ${o.titulo} completo` } : e?.final === 'escribir' ? { ir: '#/escribir', ico: 'lapiz', t: 'Escribe tu historia' } : null; };
const abrirComic = (it, ch, page, op) => { if (it.obra) { const o = obra(it.obra); it.versiones = o?.versiones || null; } return abrirComicBase(it, ch, page, { ...op, bajar: it.obra ? bajarEpisodio : null, precargar: it.obra ? precargar : null, finalDe: c => finalDe(obra(it.obra)?.episodios?.[c]), ...ventaDe(it) }); };
// dónde vende sus cómics el autor de una obra del catálogo (la obra puede tener su propio enlace)
const ventaDe = it => { const o = it.obra && obra(it.obra), c = creador(o?.creador); return { venta: o?.venta || c?.venta || null, autor: c?.nombre || o?.autor }; };

async function portada(it) {
  if (it.portada) return mini(it.portada);
  if (covers.has(it.id)) return covers.get(it.id);
  let b = null;
  if (it.tipo === 'comic') b = it.chapters[0] ? await DB.blob(it.chapters[0].id + ':0') : null;
  else if (it.cover) b = await DB.blob(it.id + ':cover');
  const u = b ? URL.createObjectURL(b) : '';
  covers.set(it.id, u); return u;
}
function olvidarPortada(id) { const u = covers.get(id); if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); covers.delete(id); }

function progreso(it) {
  if (it.tipo === 'comic') {
    const n = it.chapters.length, done = it.chapters.filter(c => c.read).length, p = it.progress || {};
    const pct = n ? Math.round(done / n * 100) : 0;
    const txt = n && done === n ? 'Terminado' : p.started && it.chapters[p.ch] ? (n > 1 ? `Cap. ${p.ch + 1} de ${n} · pág. ${p.page + 1}` : `Página ${p.page + 1} de ${it.chapters[0].count}`) : n > 1 ? plural(n, 'capítulo') : plural(it.chapters[0]?.count || 0, 'página');
    return { pct, txt, leyendo: !!p.started && done < n };
  }
  const pct = it.terminado ? 100 : it.pct || 0;
  const p = it.progress || {};
  const txt = it.terminado ? 'Terminado' : p.started ? `${pct}% · ${it.caps[p.ch]?.t || ''}` : plural(it.caps.length, 'capítulo');
  return { pct, txt, leyendo: !!p.started && !it.terminado };
}
const claseComic = o => o?.clase || 'Cómic'; // el catálogo marca con `clase` los que son manga
const etiqueta = it => it.tipo === 'comic' ? (it.origen === 'catalogo' ? claseComic(obra(it.obra)) : it.kind === 'manhwa' ? 'Manhwa' : it.formato === 'PDF' ? 'PDF' : 'Manga') : obra(it.obra)?.origen === 'creador' ? 'Novela' : it.origen === 'catalogo' ? 'Clásico' : it.formato || 'Libro';

/* ---------- tarjetas ---------- */
function tarjetaObra(o, extra = '') {
  const it = items.find(i => i.id === 'cat-' + o.id);
  const p = it ? progreso(it) : null;
  return `<a class="card" href="#/obra/${esc(o.id)}"><div class="cover"><img src="${esc(mini(o.portada))}" alt="Portada de ${esc(o.titulo)}" loading="lazy">${p && p.pct ? `<div class="bar"><i style="width:${p.pct}%"></i></div>` : ''}</div><small>${esc(o.autor)}${extra}</small></a>`;
}
function tarjetaItem(it) {
  const p = progreso(it);
  const href = it.origen === 'catalogo' && it.obra ? `#/obra/${esc(it.obra)}` : `#/item/${esc(it.id)}`;
  return `<a class="card" href="${href}"><div class="cover"><img data-cv="${esc(it.id)}" alt="Portada de ${esc(it.titulo)}" hidden>${placeholderCover(it.titulo)}<span class="tag">${esc(etiqueta(it))}</span><div class="bar"><i style="width:${p.pct}%"></i></div></div>${it.origen === 'catalogo' ? '' : `<b>${esc(it.titulo)}</b>`}<small>${esc(p.txt)}</small></a>`;
}
async function pintarPortadas(root) {
  for (const im of $$('img[data-cv]', root)) {
    const it = items.find(i => i.id === im.dataset.cv); if (!it) continue;
    const u = await portada(it); if (u) { im.src = u; im.hidden = false; im.nextElementSibling?.classList.contains('ph') && im.nextElementSibling.remove(); }
  }
}
const fila = (titulo, cards, extra = '') => cards.length ? `<section class="shelf"><div class="sh"><h2>${titulo}</h2>${extra}</div><div class="rowc">${cards.join('')}</div></section>` : '';

/* Lo que las pantallas del modo sencillo (js/sencillo.js) usan de aquí */
const paraSencillo = () => ({ catalogo, items, propios: propios(), progreso, dur, pintarPortadas, abrirItem, abrirImportar, ayuda, creditos, quienLee, enviarOpinion, contarProblema });

/* ---------- Explorar ---------- */
const dur = o => { if (o.tipo === 'comic') return ` · ${plural(o.capitulos, 'episodio')}`; const m = Math.max(1, Math.round(o.palabras / 230)); return m < 60 ? ` · ${m} min` : ` · ${Math.round(m / 60)} h`; };
/* Las filas de Explorar. Allí sale una muestra que cambia cada día y no repite obras entre filas; «Ver todas» abre la
   fila completa en #/catalogo/<clave>. #/catalogo es todo el catálogo. */
const MUESTRA = 10;
const FILAS = [
  { id: 'comics', t: 'Manga y cómics libres', va: o => o.tipo === 'comic' && o.origen !== 'creador', extra: o => ` · ${plural(o.capitulos, 'episodio')}` },
  { id: 'latinoamerica', t: 'Clásicos latinoamericanos', va: o => o.region === 'latam' && o.tipo === 'libro' && o.origen !== 'creador', extra: o => ` · ${esc(o.pais)}` },
  { id: 'espana', t: 'Clásicos de España', va: o => o.region === 'espana', extra: () => '' },
  { id: 'mundo', t: 'Clásicos del mundo', va: o => o.region === 'mundo' && o.tipo === 'libro', extra: o => ` · ${esc(o.pais)}` },
  { id: 'un-rato', t: 'Para leer en un rato', va: o => o.tipo !== 'comic' && o.origen !== 'creador' && o.palabras < 60000, orden: (a, b) => a.palabras - b.palabras, extra: dur },
  { id: 'creadores', t: 'Historias de creadores', va: o => o.origen === 'creador', extra: o => ` · ${esc(o.pais)}` }
];
const deFila = f => { const l = catalogo.obras.filter(f.va); return f.orden ? l.sort(f.orden) : l; };
// En Explorar solo sale una fila de clásicos; las otras dos quedan como enlaces
const SOLO_ENLACE = ['espana', 'mundo'];
function filasCortas(dia, temp) {
  const vistas = new Set(temp ? [temp.dest, ...temp.resto].map(o => o.id) : []);
  const filas = FILAS.filter(f => !SOLO_ENLACE.includes(f.id) && (!temp || f.id !== QUITA)).map(f => {
    const todas = deFila(f), n = todas.length, nuevas = todas.filter(o => !vistas.has(o.id));
    const giro = n > MUESTRA ? dia * 7 % nuevas.length || 0 : 0; // las filas que caben enteras no cambian de orden
    const l = [...nuevas.slice(giro), ...nuevas.slice(0, giro)].slice(0, MUESTRA); if (f.orden) l.sort(f.orden);
    l.forEach(o => vistas.add(o.id));
    return { id: f.id, html: fila(f.t, l.map(o => tarjetaObra(o, f.extra(o))), n > l.length ? `<a class="vertodas" href="#/catalogo/${f.id}" aria-label="Ver todas: ${f.t}">Ver todas · ${n}</a>` : '') };
  });
  const otras = FILAS.filter(f => SOLO_ENLACE.includes(f.id)).map(f => `<a class="vertodas" href="#/catalogo/${f.id}">${f.t} · ${deFila(f).length}</a>`).join('');
  return { comics: filas.filter(f => f.id === 'comics').map(f => f.html).join(''), resto: filas.filter(f => f.id !== 'comics').map(f => f.html).join(''),
    otras: `<div class="row" style="flex-wrap:wrap;gap:16px;margin:8px 0 20px">${otras}</div>` };
}
function filaTemporada({ fila: titulo, resto, suelto: s }) {
  const primera = s ? [`<a class="card" href="#/leer/${esc(s.o.id)}/${s.c}"><div class="cover"><img src="${esc(mini(s.o.portada))}" alt="" loading="lazy"><span class="tag">${s.o.tipo === 'comic' ? 'Episodio' : 'Cuento'}</span></div><b>${esc(s.t)}</b><small>${esc(s.o.titulo)}</small></a>`] : [];
  return fila(titulo, [...primera, ...resto.map(o => tarjetaObra(o, dur(o)))]);
}
let genero = 'Todo', generoDe = '';
// Arriba en Explorar: los géneros con más obras, cada uno abre el catálogo ya filtrado
function botonesGenero(obras) {
  const n = new Map(); obras.forEach(o => o.generos.forEach(g => n.set(g, (n.get(g) || 0) + 1)));
  const l = [...n].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  return `<nav class="genres gtira" aria-label="Géneros">${l.map(g => `<a href="#/catalogo/${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}</nav>`;
}
// 0 sin abrir, 1 empezada, 2 leída; con capítulo, solo si ya leyó ese
function leidoDe(o, c) {
  const it = items.find(i => i.id === 'cat-' + o.id); if (!it) return 0;
  if (c !== undefined) return (it.tipo === 'comic' ? it.chapters[c]?.read : it.caps[c]?.leido) ? 2 : 0;
  const p = progreso(it); return p.pct === 100 ? 2 : p.leyendo ? 1 : 0;
}
/* Portada viva: la del destacado se mueve despacio (css/app.css, «Portada viva») y se puede dejar quieta.
   Fuera de la pantalla también se detiene, para no gastar batería. */
let miraPortada = null;
function portadaViva(h) {
  const b = h.querySelector('[data-mov]');
  const pintar = () => {
    const quieta = store.get('portadaQuieta', false), t = quieta ? 'Mover la portada' : 'Dejar quieta la portada';
    h.classList.toggle('quieta', quieta); b.innerHTML = icono(quieta ? 'play' : 'pausa'); b.title = t; b.setAttribute('aria-label', t);
  };
  b.onclick = () => { store.set('portadaQuieta', !store.get('portadaQuieta', false)); pintar(); };
  pintar();
  miraPortada?.disconnect();
  miraPortada = new IntersectionObserver(([e]) => h.classList.toggle('lejos', !e.isIntersecting));
  miraPortada.observe(h);
}
async function vExplorar() {
  const obras = catalogo.obras;
  if (!obras.length) { view.innerHTML = `<div class="wrap soon">${dibujo('leechuza', { pose: 'dormida', cls: 'pjg' })}<h1>Sin conexión</h1><p>Conéctate a internet una vez para cargar el catálogo. Mientras tanto puedes leer lo que tienes en Mi biblioteca.</p><a href="#/biblioteca"><button class="pri">Ir a Mi biblioteca</button></a></div>`; return; }
  if (sencillo()) { sen.vInicio(view, paraSencillo()); return; }
  const dia = Math.floor(Date.now() / 864e5);
  const temp = temporada(obras), dest = temp ? temp.dest : obras[dia % obras.length];
  const leyendo = items.filter(i => progreso(i).leyendo).slice(0, 12);
  const cortas = filasCortas(dia, temp);
  view.innerHTML = `
  <section class="hero viva"><div class="hbg" style="background-image:url('${esc(mini(dest.portada))}')"></div>
    <div class="wrap"><div>
      <small>${temp ? esc(temp.lema) : (dest.origen === 'creador' ? `${esc(dest.clase)} gratis` : dest.tipo === 'comic' ? claseComic(dest) + (dest.propia ? ' original' : ' libre') : 'Clásico gratis') + ' · ' + esc(dest.pais)}</small>
      <h1>${esc(dest.titulo)}</h1>
      <div class="chips">${dest.generos.map(g => `<span class="chip">${esc(g)}</span>`).join('')}<span class="chip">${dest.anio}</span><span class="chip">${dur(dest).slice(3)}${dest.tipo === 'comic' ? '' : ' de lectura'}</span></div>
      <p>${esc(dest.sinopsis)}</p>
      <div class="row"><a href="#/leer/${esc(dest.id)}"><button class="pri">Leer gratis</button></a><a href="#/obra/${esc(dest.id)}"><button>Más información</button></a></div>
    </div><div class="hcov"><img loading="lazy" src="${esc(dest.portada)}" alt=""></div></div><button class="hmov" data-mov></button></section>
  <div class="wrap">
    ${botonesGenero(obras)}
    ${fila('Seguir leyendo', leyendo.map(tarjetaItem))}
    ${cortas.comics}
    <div class="puertas"><a class="puerta" href="#/descubrir">${icono('cartas')}<span><b>Descubrir</b><small>Desliza y encuentra tu próxima lectura</small></span></a>
      <button class="puerta kentra" data-kids>${dibujo('tucuento')}<span><b>Kids</b><small>Cuentos y cómics de 3 a 12 años</small></span></button></div>
    ${seccionQueLeer(obras)}
    ${temp ? filaTemporada(temp) : ''}
    ${callados() ? '' : fila('La pandilla recomienda', recomendados(obras, o => items.some(i => i.id === 'cat-' + o.id)).map(tarjetaReco)).replace('rowc', 'rowc pjfila')}
    ${catalogo.masLeidos?.length ? `<section class="shelf"><div class="sh"><h2>Lo más leído en Pa'leer</h2></div><div class="rowc">${catalogo.masLeidos.slice(0, 10).map((id, k) => obra(id) ? `<div class="rank"><span class="n">${k + 1}</span>${tarjetaObra(obra(id))}</div>` : '').join('')}</div></section>` : ''}
    ${cortas.resto}
    ${cortas.otras}
    <a class="verlista" href="#/catalogo">${icono('biblioteca')}<span><b>Ver todo el catálogo</b><small>${plural(obras.length, 'obra')}, por género. Gratis y legales.</small></span>${icono('siguiente')}</a>
    <section class="shelf"><div class="promo"><div><h3>¿Tienes una historia?</h3><p>Escribe tu novela o sube tu cómic, manga o manhwa. Gratis para leer, y con un botón para que tus lectores te apoyen.</p><a href="#/escribir"><button class="pri" style="margin-top:14px">Escribir mi historia</button></a></div></div></section>
    ${slot('explorar')}
    <p class="lic">Al usar Pa'leer aceptas los <a href="${TERMINOS}" target="_blank" rel="noopener">Términos</a> y la <a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a>.</p>
    <p class="lic">Todo el catálogo es de dominio público, tiene licencia libre, lo publica su propio autor o es nuestro. Textos de Project Gutenberg y Wikisource, cómics de autores que permiten compartirlos y portadas con pinturas e ilustraciones de dominio público.${WEB ? '' : ' <a href="/catalogo/">Ver la lista completa</a>.'}</p>
  </div>`;
  view.querySelector('[data-kids]').onclick = entrarKids;
  portadaViva(view.querySelector('.hero'));
  conectarQueLeer(obras, leidoDe);
  pintarPortadas(view);
}

/* ---------- El catálogo completo, o una fila entera ---------- */
function vCatalogo(clave) {
  const f = FILAS.find(x => x.id === clave), obras = f ? deFila(f) : catalogo.obras;
  if (!obras.length) { if (catalogo.obras.length) vNoExiste(); else vExplorar(); return; }
  const generos = ['Todo', ...new Set(obras.flatMap(o => o.generos))];
  if (generoDe !== (f?.id || '') || !generos.includes(genero)) { genero = 'Todo'; generoDe = f?.id || ''; }
  if (!f && clave) genero = generos.includes(clave) ? clave : 'Todo';
  view.innerHTML = `<div class="wrap vcat">
    <button class="back" data-back>← Volver</button>
    <div class="sh"><h1>${f ? f.t : 'Todo el catálogo'}</h1><small class="meta" id="genN" role="status"></small></div>
    <div class="genres" id="gen" role="group" aria-label="Género">${generos.map(g => `<button data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    <div class="grid" id="genL"></div></div>`;
  view.querySelector('[data-back]').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/explorar');
  // al cambiar de género solo cambia la lista: lo demás de la pantalla no se mueve
  const pintar = () => {
    const l = genero === 'Todo' ? obras : obras.filter(o => o.generos.includes(genero));
    $$('#gen button').forEach(b => { b.classList.toggle('on', b.dataset.g === genero); b.setAttribute('aria-pressed', b.dataset.g === genero); });
    $('#genN').textContent = plural(l.length, 'obra');
    $('#genL').innerHTML = l.map(o => tarjetaObra(o, f ? f.extra(o) : '')).join('');
  };
  $('#gen').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; genero = b.dataset.g; pintar();
    // la dirección sigue al género elegido, para que al volver no cambie
    if (!f) history.replaceState(history.state, '', genero === 'Todo' ? '#/catalogo' : `#/catalogo/${encodeURIComponent(genero)}`); };
  pintar();
}

/* ---------- Buscar ---------- */
function vBuscar(texto) {
  view.innerHTML = `<div class="wrap">
    <h1 class="sr">Buscar</h1>
    <div class="busca" role="search">${icono('lupa')}<input type="search" id="q" value="${esc(texto)}" maxlength="80" placeholder="Título, autor o género" aria-label="Buscar por título, autor o género" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button id="qx" aria-label="Borrar búsqueda">${icono('cerrar')}</button></div>
    <div id="res"></div></div>`;
  const q = $('#q'), res = $('#res');
  const pintar = () => {
    const t = q.value.trim();
    $('#qx').hidden = !q.value;
    if (!t) {
      const generos = [...new Set(catalogo.obras.flatMap(o => o.generos))];
      const populares = (catalogo.masLeidos || []).map(obra).filter(Boolean).slice(0, 10);
      res.innerHTML = `${generos.length ? `<div class="genres">${generos.map(g => `<button data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>` : ''}${fila("Lo más leído en Pa'leer", populares.map(o => tarjetaObra(o)))}`;
      return;
    }
    const obras = buscar(catalogo.obras, t, o => ({ titulo: o.titulo, autor: o.autor, extra: [...o.generos, o.pais] }));
    const mios = buscar(propios(), t, i => ({ titulo: i.titulo, autor: i.autor }));
    const grupo = (titulo, cards) => cards.length ? `<section class="shelf"><div class="sh"><h2>${titulo}</h2><small class="meta">${plural(cards.length, 'resultado')}</small></div><div class="grid">${cards.join('')}</div></section>` : '';
    res.innerHTML = grupo('En el catálogo', obras.map(o => tarjetaObra(o))) + grupo('En tu biblioteca', mios.map(tarjetaItem))
      || `<div class="nada">${dibujo('leechuza', { cls: 'pjg' })}<h2>No encontramos «${esc(t)}»</h2><p class="meta">Prueba con otra palabra del título o con el apellido del autor.</p><a href="#/catalogo"><button>Ver todo el catálogo</button></a></div>`;
    pintarPortadas(res);
  };
  // la búsqueda queda en la dirección: al volver de una ficha siguen los mismos resultados
  const cambiar = () => { const t = q.value.trim(); history.replaceState(history.state, '', '#/buscar' + (t ? '/' + encodeURIComponent(t) : '')); pintar(); };
  q.oninput = cambiar;
  q.onkeydown = e => { if (e.key === 'Enter') q.blur(); };
  $('#qx').onclick = () => { q.value = ''; cambiar(); q.focus(); };
  res.onclick = e => { const b = e.target.closest('[data-g]'); if (b) { q.value = b.dataset.g; cambiar(); scrollTo(0, 0); } };
  pintar();
}

/* ---------- Ficha de una obra del catálogo ---------- */
async function vObra(id) {
  const o = obra(id); if (!o) return vNoExiste();
  const it = items.find(i => i.id === 'cat-' + id);
  const p = it ? progreso(it) : null;
  const pr = it?.progress;
  const comic = o.tipo === 'comic';
  const horas = (o.palabras || 0) / 230 / 60;
  const faltan = comic && (it ? o.episodios.some((e, i) => !it.chapters[i] || it.chapters[i].falta) : true);
  const cont = pr?.started ? 'Continuar · ' + esc(comic ? it.chapters[pr.ch]?.name || '' : it.caps[pr.ch]?.t || '') : 'Leer gratis';
  const iba = hayRecuerdo(it);
  const lista = comic
    ? o.episodios.map((e, i) => { const c = it?.chapters[i]; return `<li><button data-ch="${i}" class="${c?.read ? 'rd' : ''} ${pr?.started && i === pr.ch ? 'now' : ''}"><span>${esc(e.t)}</span><small>${e.paginas.length} págs${c?.read ? ' · leído' : ''}</small></button></li>`; }).join('')
    : it ? it.caps.map((c, i) => `<li><button data-ch="${i}" class="${c.leido ? 'rd' : ''} ${pr?.started && i === pr.ch ? 'now' : ''}"><span>${esc(c.t)}</span><small>${c.leido ? 'leído' : Math.max(1, Math.round(c.n / 230)) + ' min'}</small></button></li>`).join('') : '';
  // listas largas: solo los capítulos de donde va la persona, y el resto con un toque
  const total = comic ? o.episodios.length : it?.caps.length || 0;
  const desde = Math.max(0, Math.min((pr?.started ? pr.ch : 0) - 1, total - 5)), corta = total > 8 || sencillo() && total > 1;
  const f = o.frase, similares = (o.similares || []).map(obra).filter(Boolean);
  const cp = o.creditoPortada;
  const cr = creador(o.creador);
  const apoyo = o.apoyo || cr?.apoyo;
  view.innerHTML = `<div class="det"><div class="dbg" style="background-image:url('${esc(mini(o.portada))}')"></div><div class="wrap">
    <button class="back" data-back>← Volver</button>
    <div class="dcol"><div class="dpri"><div class="dh"><div class="cover"><img src="${esc(o.portada)}" alt="Portada de ${esc(o.titulo)}"></div><div>
      <span class="kind">${cr && o.nube ? esc(o.clase) : comic ? claseComic(o) + (o.propia ? ' original' : ' libre') : 'Clásico'} · ${esc(o.pais)} · ${o.anio}</span>
      <h1>${esc(o.titulo)}</h1>
      <p class="meta" style="margin:0 0 16px;font-size:18px">${cr ? `<a class="autor" href="#/creador/${esc(cr.id)}">${esc(o.autor)} ›</a>` : esc(o.autor)}</p>
      <div class="chips">${o.generos.map(g => `<span class="chip">${esc(g)}</span>`).join('')}${o.publico === '13' ? '<span class="chip">Mayores de 13</span>' : ''}<span class="chip">${comic ? plural(o.capitulos, 'episodio') : plural(o.capitulos, 'capítulo')}</span>${comic ? '' : `<span class="chip">${horas < 1 ? Math.max(1, Math.round(horas * 60)) + ' min' : '≈ ' + Math.round(horas) + ' h'} de lectura</span>`}</div>
      <div class="row"><button class="pri" data-leer>${cont}</button>${iba ? botonRecuerdo() : ''}${apoyo ? `<button class="apoyar" data-apoyo>${ico('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')} Apoyar al autor</button>` : ''}${p ? `<span class="meta">${esc(p.txt)}</span>` : ''}</div>
    </div></div>
    ${sencillo() ? '' : `<div class="acciones">${botonGuardar(id)}${botonLista(id)}<button data-enlace>${icono('compartir')} Compartir</button>${it ? `<button data-quitar>${icono('basura')} Quitar</button>` : ''}</div>`}
    <div id="fJun"></div>
    <p class="syn">${esc(o.sinopsis)}</p>
    ${f ? `<figure class="frase"><figcaption>Así empieza${f.de ? ` «${esc(f.de)}»` : ''}</figcaption><blockquote>${esc(f.t).replace(/\n/g, '<br>')}</blockquote>${pr?.started ? '' : '<button class="ghost" data-frase>Seguir leyendo desde aquí</button>'}</figure>` : ''}
    ${lista ? `<ul class="chs${corta ? ' corta' : ''}">${lista}</ul>` : ''}
    ${lista && (corta || comic && faltan) ? `<div class="row chsb">${corta ? `<button data-lista>Ver los ${total} ${comic ? 'episodios' : 'capítulos'}</button>` : ''}${comic && faltan ? '<button data-todo>Descargar todo para leer sin conexión</button>' : ''}</div>` : ''}
    ${similares.length ? `<section class="fsec fsim"><h2>Si te gustó esta, lee también</h2><div class="simil">${similares.map(x => tarjetaObra(x, `<b>${esc(x.titulo)}</b>`)).join('')}</div></section>` : ''}
    <section class="fsec"><h2>Lo que dice la gente</h2><div id="fCom"><p class="meta">Cargando…</p></div></section>
    <p class="lic">${o.nube ? `© ${o.anio} ${esc(o.autor)}, que la publica gratis en Pa'leer. No se puede copiar ni volver a subir sin su permiso. <button class="ghost enl" data-reportar>Reportar esta obra</button>` : comic ? esc(o.credito) + (o.versiones?.en ? ' ' + esc(o.versiones.en.credito) + ' Dentro del lector puedes cambiar entre español e inglés.' : '') + licCC(o) : `${esc(o.licencia)}. Texto de ${esc(o.fuente)}${o.traduccion ? ', traducción de ' + esc(o.traduccion) : ''}, adaptado para leer en pantalla. Puedes leerlo, compartirlo y descargarlo libremente.`}
    ${cp ? `<br>Portada: <a href="${esc(cp.url)}" target="_blank" rel="noopener">${esc(cp.obra)}</a>${cp.autor ? ', de ' + esc(cp.autor) : ''} (${esc(cp.licencia)}, ${esc(cp.fuente || 'Wikimedia Commons')}).` : ''}</p>
    </div><aside class="dlado"></aside></div>
  </div></div>`;
  acomodarFicha();
  view.querySelector('[data-back]').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/explorar');
  view.querySelector('[data-leer]').onclick = () => leerObra(id); // sin pasar por #/leer: dejaba la ficha repetida al volver
  view.querySelector('.acciones')?.addEventListener('click', e => {
    if (e.target.closest('[data-lis]')) { listas.elegirListas(o, () => { const b = location.hash === '#/obra/' + id && $('[data-lis]', view); if (b) { b.outerHTML = botonLista(id); $('[data-lis]', view).focus(); } }); return; }
    const b = e.target.closest('[data-guardar]'); if (!b) return;
    const si = !guard.guardada(id); guard.guardar(id, si);
    b.outerHTML = botonGuardar(id); $('[data-guardar]', view).focus();
    toast(si ? 'Guardada. Está en Mi biblioteca, en «Para leer después»' : 'Ya no está guardada');
  });
  view.querySelector('[data-enlace]')?.addEventListener('click', () => compartirObra(o));
  view.querySelector('[data-quitar]')?.addEventListener('click', () => quitarObra(it, o));
  view.querySelector('[data-apoyo]')?.addEventListener('click', () => apoyar({ ...o, apoyo }));
  view.querySelector('[data-iba]')?.addEventListener('click', () => { it.dueno = dueno(o); it.recuerdos = o.recuerdos; recordar(it, () => leerObra(id)); });
  view.querySelector('[data-frase]')?.addEventListener('click', () => leerObra(id, f.cap));
  view.querySelector('[data-reportar]')?.addEventListener('click', () => revisar.reportar(o));
  juntos.enFicha($('#fJun'), o, it);
  if (corta) $$('.chs li', view).forEach((li, i) => li.classList.toggle('mas', i < desde || i >= desde + 5));
  view.querySelector('[data-lista]')?.addEventListener('click', e => { view.querySelector('.chs').classList.remove('corta'); e.target.remove(); });
  if (!sencillo()) comentariosFicha($('#fCom'), { obra: id, quien: dueno(o),
    leido: c => c === 0 || !!pr?.started && c <= pr.ch || !!(comic ? it?.chapters[c]?.read : it?.caps[c]?.leido),
    nombreCap: c => (comic ? o.episodios[c]?.t : it?.caps[c]?.t) || 'Capítulo ' + (c + 1) });
  view.querySelector('[data-todo]')?.addEventListener('click', () => bajarTodo(id));
  view.querySelector('.chs')?.addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) leerObra(id, +b.dataset.ch); });
}

/* En pantallas anchas la ficha usa dos columnas: la sinopsis y los botones suben al lado de la portada, y «Leer juntos» y las parecidas van a la derecha.
   Se mueven los mismos elementos (no se vuelve a pintar) para no perder un comentario a medio escribir al cambiar el tamaño de la ventana. */
const pantallaAncha = matchMedia('(min-width:1000px)');
function acomodarFicha() {
  const det = $('.det', view), lado = det && $('.dlado', det); if (!lado || sencillo()) return;
  const si = pantallaAncha.matches, dh = $('.dh', det), fila = $('.row', dh);
  const acc = $('.acciones', det), jun = $('#fJun', det), syn = $('.syn', det), sim = $('.fsim', det);
  det.classList.toggle('ancha', si);
  if (si) { fila.before(syn); fila.append(acc); lado.append(jun); if (sim) lado.append(sim); }
  else { dh.after(acc, jun, syn); if (sim) $('#fCom', det).closest('.fsec').before(sim); }
}
pantallaAncha.addEventListener('change', acomodarFicha);

const botonGuardar = id => { const si = guard.guardada(id); return `<button data-guardar aria-pressed="${si}">${icono('guardar')} ${si ? 'Guardada' : 'Guardar'}</button>`; };
const botonLista = id => { const si = listas.enAlguna(id); return `<button data-lis aria-pressed="${si}">${icono('indice')} ${si ? 'En lista' : 'A una lista'}</button>`; };
/* El enlace de una obra: las del catálogo tienen su página fija, con portada al compartirla; las de creadores abren la ficha */
const compartirObra = o => compartirEnlace({ title: o.titulo, text: `Lee gratis «${o.titulo}», de ${o.autor}, en Pa'leer`, menu: 'Compartir obra',
  url: 'https://leer.beltec.me/' + (o.origen === 'creador' ? '#/obra/' : 'obra/') + encodeURIComponent(o.id) + (o.origen === 'creador' ? '' : '/') });
/* Quitar una obra del catálogo de Mi biblioteca. Dice exactamente qué se borra; la racha, las insignias y Tu cielo se guardan aparte. */
async function quitarObra(it, o) {
  const notas = it.tipo === 'libro' ? (await DB.notas(it.id)).length : 0, marcas = it.marks?.length || 0;
  const pierde = [it.progress?.started && 'el lugar donde ibas', marcas && plural(marcas, 'marcador', 'marcadores'), notas && plural(notas, 'subrayado o nota', 'subrayados y notas')].filter(Boolean);
  const m = openModal(`<h2>¿Quitar «${esc(o.titulo)}»?</h2>
    <p class="meta">Sale de Mi biblioteca y se borra la descarga de este dispositivo.${pierde.length ? ` También pierdes <b>${pierde.length > 1 ? pierde.slice(0, -1).join(', ') + ' y ' + pierde.at(-1) : pierde[0]}</b>. No se puede deshacer.` : ''}</p>
    <p class="meta">Tu racha, tus insignias y las estrellas de tu cielo siguen igual. Puedes volver a leerla gratis cuando quieras.</p>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button data-c>Cancelar</button><button class="pri" data-ok>Sí, quitar</button></div>`);
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-ok]').onclick = async e => {
    e.target.disabled = true; stats.sincronizarCielo(items); // lo leído queda en Tu cielo antes de borrar
    await imp.borrarItem(it); olvidarPortada(it.id); await cargarItems(); closeModal(); toast('Quitada de Mi biblioteca');
    if (location.hash === '#/obra/' + o.id) vObra(o.id);
  };
}

const LIC_CC = { 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/deed.es', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.es', 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.es' };
function licCC(o) {
  const u = LIC_CC[o.licencia]; if (!u) return '';
  const fuente = o.fuente ? `<a href="https://${esc(o.fuente.replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener">${esc(o.fuente)}</a>` : '';
  return `<br>Licencia: <a href="${u}" target="_blank" rel="noopener">${esc(o.licencia)}</a>${fuente ? ' · Original en ' + fuente : ''}. ${esc(o.autor)} no patrocina ni respalda a Pa'leer.`;
}

/* ---------- Creadores ---------- */
const creador = id => id ? (catalogo.creadores || []).find(c => c.id === id) : null;
function vCreador(id) {
  const c = creador(id); if (!c) return vNoExiste();
  const suyas = catalogo.obras.filter(o => o.creador === c.id);
  const redes = Object.entries(c.redes || {}).filter(([, u]) => /^https:\/\//.test(u));
  view.innerHTML = `<div class="wrap crea">
    <button class="back" data-back>← Volver</button>
    <div class="crh"><div class="av">${c.foto ? `<img src="${esc(c.foto)}" alt="">` : esc((c.nombre || '?')[0])}</div><div>
      <span class="kind">Creador · ${esc(c.pais || '')}</span><h1>${esc(c.nombre)}</h1>
      ${c.bio ? `<p class="syn" style="margin:6px 0 12px">${esc(c.bio)}</p>` : ''}
      <div class="row">${botonVenta(c.venta)}${c.apoyo ? `<button class="apoyar" data-apoyo>${ico('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')} Apoyar a ${esc(c.nombre)}</button>` : ''}
      ${redes.map(([r, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><button class="ghost">${esc(r[0].toUpperCase() + r.slice(1))}</button></a>`).join('')}</div>
      ${avisoVenta(c.venta, c.nombre)}
    </div></div>
    <section class="shelf"><div class="sh"><h2>Sus obras en Pa'leer</h2><small class="meta">${plural(suyas.length, 'obra')}</small></div>
    <div class="grid">${suyas.map(o => tarjetaObra(o)).join('')}</div></section>
  </div>`;
  view.querySelector('[data-back]').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/explorar');
  view.querySelector('[data-apoyo]')?.addEventListener('click', () => apoyar({ titulo: suyas[0]?.titulo || c.nombre, autor: c.nombre, apoyo: c.apoyo }));
}
/* ---------- Apoyar al autor ----------
   Fase 0: el aporte va directo del lector al creador (llave Bre-B, QR o su propia página).
   Pa'leer no cobra, no procesa pagos ni guarda saldos. */
export function apoyar(o) {
  const a = o.apoyo; if (!a) return;
  const m = openModal(`<h2>Apoyar a ${esc(o.autor)}</h2>
    <p class="meta">${esc(a.nota || `Leer ${o.titulo} es gratis y lo seguirá siendo. Si te gusta, puedes darle un aporte a quien lo crea.`)}</p>
    ${a.llave ? `<div class="apo-llave"><small>Llave Bre-B</small><b>${esc(a.llave)}</b><button class="pri" data-copiar>Copiar llave</button></div>
      <p class="meta" style="font-size:14px">Ábrela en Nequi, Daviplata o la app de tu banco, en «Enviar con llave». Tú eliges cuánto.</p>` : ''}
    ${a.qr ? `<div class="apo-qr"><img src="${esc(a.qr)}" alt="Código QR para apoyar a ${esc(o.autor)}"></div>` : ''}
    ${a.enlace ? `<p><a href="${esc(a.enlace)}" target="_blank" rel="noopener"><button class="${a.llave ? '' : 'pri'}">Ir a la página de apoyo de ${esc(o.autor)}</button></a></p>` : ''}
    <p class="meta apo-aviso">El 100% va directo al creador. Pa'leer no cobra comisión, no procesa el pago ni guarda tu dinero. Apoyar es voluntario: nunca se cobra por leer.</p>
    <div class="row" style="justify-content:flex-end"><button class="ghost" data-cerrar>Cerrar</button></div>`, { cls: 'apo' });
  m.querySelector('[data-cerrar]').onclick = closeModal;
  m.querySelector('[data-copiar]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(a.llave); toast('Llave copiada'); } catch { toast('No se pudo copiar: ' + a.llave); }
  });
}

/* Cómics del catálogo: cada episodio se baja al abrirlo (y el siguiente mientras lees). Los marcados
   `web` no van dentro del APK: en Android se leen de la web. */
const WEB = window.Capacitor?.isNativePlatform?.() ? 'https://leer.beltec.me/' : '';
const bajando = new Map();
function bajarEpisodio(it, i, prog) {
  const c = it.chapters[i]; if (!c?.falta) return Promise.resolve(true);
  let b = bajando.get(c.id);
  if (!b) {
    b = { avisos: new Set() };
    b.fin = traerEpisodio(it, i, (...x) => { b.va = x; b.avisos.forEach(f => f(...x)); }).finally(() => bajando.delete(c.id));
    bajando.set(c.id, b);
  }
  if (prog) { b.avisos.add(prog); if (b.va) prog(...b.va); } // si ya venía bajando, muestra por dónde va
  return b.fin;
}
async function traerEpisodio(it, i, prog) {
  const c = it.chapters[i], e = obra(it.obra)?.episodios?.[i];
  if (!e) throw new Error('No existe');
  const n = obra(it.obra).nube; // de un creador: sus páginas están en Supabase y piden la sesión
  const blobs = await bajarPaginas(c.id, e.paginas.map(u => n ? nube.urlPagina(n, u) : (e.web ? WEB : '') + u), prog, n && await nube.cabeceras());
  await DB.putBlobs(blobs.map((b, k) => [c.id + ':' + k, b]));
  soltarPaginas(c.id);
  // la lista se pudo recargar mientras bajaba: guardar sobre la copia vigente para no pisar el progreso
  const vivo = items.find(x => x.id === it.id);
  if (!vivo) { await DB.delPrefix(c.id + ':'); return false; }
  for (const x of new Set([it, vivo])) { const cc = x.chapters.find(y => y.id === c.id); if (cc) { delete cc.falta; cc.count = blobs.length; } }
  await DB.put(vivo);
  return true;
}
function precargar(it, i) { if (it.chapters[i]?.falta && navigator.onLine) bajarEpisodio(it, i).catch(() => {}); }
async function bajarTodo(id) {
  const it = await asegurarObra(id);
  const faltan = it.chapters.map((c, i) => c.falta ? i : -1).filter(i => i >= 0);
  let seguir = true;
  const m = openModal(`<h2>Descargando ${esc(it.titulo)}</h2><p class="meta" data-n></p><div class="pbar"><i style="width:2%"></i></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="ghost" data-c>Detener</button></div>`, { onClose: () => { seguir = false; } });
  m.querySelector('[data-c]').onclick = closeModal;
  try {
    for (let k = 0; k < faltan.length && seguir; k++) {
      m.querySelector('[data-n]').textContent = `Episodio ${k + 1} de ${faltan.length}`;
      await bajarEpisodio(it, faltan[k], x => { const b = seguir && m.querySelector('.pbar i'); if (b) b.style.width = Math.round((k + x) / faltan.length * 100) + '%'; });
    }
    if (seguir) { closeModal(); toast('Listo: ya puedes leerlo todo sin conexión'); }
    else toast('Descarga detenida. Lo que ya bajó queda guardado');
  } catch (e) { if (seguir) closeModal(); toast(e?.name === 'QuotaExceededError' ? 'No hay espacio suficiente en el dispositivo' : 'No se pudo descargar. Revisa tu conexión.'); }
  if (location.hash === '#/obra/' + id) vObra(id);
}
/* El autor puede cambiar páginas, mover o quitar capítulos de lo ya publicado: lo que cambió se vuelve a bajar */
const firma = e => e.paginas.join();
async function alDia(it, o) {
  if (it.chapters.length <= o.episodios.length && it.chapters.every((c, i) => c.firma === firma(o.episodios[i]))) return;
  const sobran = it.chapters.splice(o.episodios.length);
  for (const c of sobran) await DB.delPrefix(c.id + ':');
  for (const [i, c] of it.chapters.entries()) {
    const e = o.episodios[i]; c.name = e.t; if (c.firma === firma(e)) continue;
    await DB.delPrefix(c.id + ':'); Object.assign(c, { firma: firma(e), count: e.paginas.length, falta: true, read: false });
  }
  if (it.progress.ch >= it.chapters.length) it.progress = { ch: 0, page: 0, started: false };
  await DB.put(it);
}
async function asegurarComic(o) {
  const id = 'cat-' + o.id;
  let it = items.find(i => i.id === id) || await DB.item(id);
  const nuevo = !it;
  if (it && o.nube) await alDia(it, o);
  if (nuevo) it = { id, tipo: 'comic', origen: 'catalogo', titulo: o.titulo, kind: 'comic', mode: o.mode || 'vertical', dir: o.dir || 'ltr', chapters: [], progress: { ch: 0, page: 0, started: false }, created: Date.now(), updated: Date.now(), obra: o.id, idioma: o.idioma || 'es', creador: o.creador || null, portada: o.portada, autor: o.autor };
  // episodios que se agregaron al catálogo después de que la persona empezó a leer
  const antes = it.chapters.length;
  for (let i = antes; i < o.episodios.length; i++) it.chapters.push({ id: `${id}~${i}`, name: o.episodios[i].t, count: o.episodios[i].paginas.length, read: false, falta: true, ...(o.nube && { firma: firma(o.episodios[i]) }) });
  // y los que crecieron (por ejemplo, tiras nuevas en el último grupo) se vuelven a bajar
  let cambio = nuevo || it.chapters.length > antes;
  for (let i = 0; i < antes; i++) { const c = it.chapters[i], e = o.episodios[i]; if (e && !c.falta && e.paginas.length > c.count) { c.falta = true; c.read = false; cambio = true; } }
  if (cambio) { await DB.put(it); persistir(); await cargarItems(); it = items.find(i => i.id === id) || it; }
  return it;
}
async function asegurarObra(id) {
  if (QUITADAS.includes(id)) throw new Error('Ya no está');
  const o = obra(id);
  if (o?.tipo === 'comic') return asegurarComic(o);
  let it = items.find(i => i.id === 'cat-' + id) || await DB.item('cat-' + id);
  const vieja = it && !it.falta; // ya está descargada; solo se vuelve a bajar si el catálogo trae una edición corregida
  if (vieja && (!o || (it.edicion || 1) === (o.edicion || 1))) return it;
  if (!o) throw new Error('No existe');
  const previo = it; // también puede venir de una copia de seguridad: ya tiene avance, falta el texto
  const m = openModal(`<h2>Preparando el libro…</h2><p class="meta">${esc(o.titulo)} queda guardado para leer sin conexión.</p><div class="pbar"><i style="width:30%"></i></div>`);
  try {
    const d = o.nube ? { capitulos: await historias.capitulosDe(o.id) } : await fetch(o.archivo).then(r => { if (!r.ok) throw new Error('red'); return r.json(); });
    if (previo && (previo.edicion || 1) !== (o.edicion || 1)) { await pasarEdicion(previo, d.capitulos); await DB.delPrefix(`cat-${id}:c:`); }
    m.querySelector('.pbar i').style.width = '80%';
    it = await imp.guardarLibro({ id: 'cat-' + id, titulo: o.titulo, autor: o.autor, caps: d.capitulos.map((c, i) => ({ t: c.t, h: c.h, leido: previo?.caps[i]?.leido })) }, null, 'Clásico', { origen: 'catalogo', item: { obra: id, creador: o.creador || null, portada: o.portada, ...(o.edicion && { edicion: o.edicion }), ...(previo && { progress: previo.progress.ch < d.capitulos.length ? previo.progress : { ch: 0, p: 0, started: false }, marks: previo.marks, pct: previo.pct, terminado: previo.terminado, created: previo.created }) } });
    closeModal(); await cargarItems(); return it;
  } catch (e) { closeModal(); if (vieja) return previo; toast('No se pudo descargar. Revisa tu conexión.'); throw e; }
}
/* El libro cambió en el catálogo (capítulos que entran o salen, o una traducción nueva): lleva el avance, lo leído, los marcadores y las notas a su nuevo capítulo */
async function pasarEdicion(it, nuevos) {
  const n = nuevos.map(c => imp.palabras(c.h));
  const donde = it.caps.map(c => {
    const igual = nuevos.findIndex((x, i) => x.t === c.t && n[i] === c.n); if (igual >= 0) return igual;
    const mismos = nuevos.flatMap((x, i) => x.t === c.t ? [i] : []); return mismos.length === 1 ? mismos[0] : -1;
  });
  // mismos capítulos con otro título: van por su orden
  if (it.caps.length === nuevos.length) donde.forEach((d, i) => { if (d < 0 && !donde.includes(i)) donde[i] = i; });
  // si cambió el texto del capítulo, el párrafo se busca en proporción (el 0 es el título)
  const parrafos = h => [...new DOMParser().parseFromString(h || '', 'text/html').body.children].map(e => e.textContent);
  const textos = await Promise.all(it.caps.map(async (c, i) => donde[i] < 0 || n[donde[i]] === c.n ? null : { de: parrafos(await DB.blob(`${it.id}:c:${i}`)).length, a: parrafos(nuevos[donde[i]].h) }));
  const mover = (cap, p) => { const x = textos[cap]; return !x || !p ? p : Math.max(1, Math.min(x.a.length, Math.round(p * x.a.length / (x.de || x.a.length)))); };
  const moverNota = x => {
    const p = mover(x.cap, x.p), v = { ...x, cap: donde[x.cap], p }; if (!textos[x.cap]) return v;
    const s = (textos[x.cap].a[p - 1] || '').indexOf(x.texto); return s >= 0 && x.texto ? { ...v, s, e: s + x.texto.length } : { ...v, s: 0, e: 0 }; // sin su frase no se pinta, pero la nota queda en la lista
  };
  const caps = nuevos.map((c, i) => ({ t: c.t, n: n[i] }));
  it.caps.forEach((c, i) => { if (c.leido && donde[i] >= 0) caps[donde[i]].leido = true; });
  const ch = donde[it.progress?.ch] ?? -1;
  it.progress = ch >= 0 ? { ...it.progress, ch, p: mover(it.progress.ch, it.progress.p) } : { ch: 0, p: 0, started: !!it.progress?.started };
  it.marks = (it.marks || []).flatMap(m => donde[m.ch] >= 0 ? [{ ...m, ch: donde[m.ch], p: mover(m.ch, m.p), ...(textos[m.ch] && m.p && { t: textos[m.ch].a[mover(m.ch, m.p) - 1].trim().slice(0, 90) }) }] : []);
  for (const x of await DB.notas(it.id)) await DB.putNota(donde[x.cap] >= 0 ? moverNota(x) : { ...x, cap: 0, p: 0, s: 0, e: 0 });
  it.caps = caps;
}
const botonRecuerdo = () => `<button data-iba>${icono('recordar')} ¿En qué iba?</button>`;
const recordar = (it, seguir) => abrirRecuerdo(it, { seguir }).then(ok => ok || toast('Todavía no hay nada que recordar.'));
async function leerObra(id, ch) {
  try {
    const ultima = items.find(i => i.id === 'cat-' + id)?.updated; // antes de que una edición nueva la cambie
    const it = await asegurarObra(id), o = obra(id);
    if (o) { it.dueno = dueno(o); it.recuerdos = o.recuerdos; } // quién cuenta el resumen, y qué resúmenes trae
    if (it.tipo === 'libro') traerResumenes(it); // quedan guardados para leer sin conexión
    if (it.tipo === 'comic') { const p = it.progress || {}; const c = ch ?? (p.started ? p.ch : 0); abrirComic(it, c, p.started && p.ch === c ? p.page : 0, { onClose: alCerrar, onAsBook: null }); }
    else abrirLibro(it, { ch, p: ch !== undefined && ch !== it.progress?.ch ? 0 : undefined, ultima, onClose: alCerrar, onAsComic: null });
  } catch {}
}

/* ---------- Mi biblioteca ---------- */
let filtro = store.get('filtro', 'todo');
async function vBiblioteca() {
  if (sencillo()) { sen.vMios(view, paraSencillo()); return; }
  const todos = items, despues = guard.porLeer(catalogo.obras, o => items.some(i => i.id === 'cat-' + o.id && (i.progress?.started || i.terminado)));
  if (!todos.length && !despues.length && !listas.listas().length) {
    view.innerHTML = `<div class="wrap"><div class="empty"><div>
      <h2>Tus mangas, cómics y libros, <em>en un solo lugar</em></h2>
      <p class="meta">Abre tus archivos: PDF, EPUB, TXT, MOBI, AZW3, FB2, imágenes, carpetas o ZIP/CBZ. Pa'leer detecta si es manga (por páginas, de derecha a izquierda), manhwa (scroll vertical) o libro, y recuerda dónde ibas.</p>
      <div class="row" style="margin-top:22px"><button class="pri" data-add>Abrir mis archivos</button><a href="#/explorar"><button>Ver clásicos gratis</button></a></div>
      <div class="private">${ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>').replace('<svg', '<svg style="width:20px;flex:none"')}<span>Tus archivos son privados: se quedan en este dispositivo, nunca se suben a internet y no cuentan para ningún ranking.</span></div>
      ${botonPorAbrir()}
    </div>${dibujo('leechuza', { vivo: true, cls: 'pjxl' })}</div></div>`;
    view.querySelector('[data-add]').onclick = () => abrirImportar();
    view.querySelector('[data-falta]')?.addEventListener('click', verPorAbrir);
    return;
  }
  const lista = todos.filter(i => filtro === 'todo' || (filtro === 'comic' ? i.tipo === 'comic' : i.tipo === 'libro'));
  const r = todos.length > 1 && todos.find(i => progreso(i).leyendo); // con un solo libro saldría dos veces
  view.innerHTML = `<div class="wrap">
    <div class="libh"><h1>Mi biblioteca</h1><button class="pri" data-add>+ Abrir archivos</button></div>
    ${r ? `<section class="hero" style="min-height:0;border-radius:20px;margin-bottom:28px"><div class="hbg" id="cBg"></div><div class="wrap" style="grid-template-columns:120px minmax(0,1fr);gap:24px;padding:28px">
      <div class="cover"><img id="cImg" alt="" hidden>${placeholderCover(r.titulo)}</div>
      <div><small>Seguir leyendo</small><h1 style="font-size:clamp(26px,4vw,42px);margin:6px 0 8px">${esc(r.titulo)}</h1><p style="margin:0 0 14px">${esc(progreso(r).txt)}</p><button class="pri" data-cont>Continuar</button></div></div></section>` : ''}
    <a class="verlista" href="#/cuaderno">${icono('cuaderno')}<span><b>Mi cuaderno</b><small>${esc(await cuaderno.resumen())}</small></span>${icono('siguiente')}</a>
    <a class="verlista" href="#/listas">${icono('indice')}<span><b>Mis listas</b><small>${esc(listas.resumen())}</small></span>${icono('siguiente')}</a>
    ${fila('Para leer después', despues.map(o => tarjetaObra(o, dur(o))))}
    ${todos.length ? `<div class="filt" id="filt"><button data-f="todo" class="${filtro === 'todo' ? 'on' : ''}">Todo · ${todos.length}</button><button data-f="comic" class="${filtro === 'comic' ? 'on' : ''}">Manga y cómic</button><button data-f="libro" class="${filtro === 'libro' ? 'on' : ''}">Libros</button></div>` : ''}
    ${!todos.length ? '' : lista.length ? `<div class="grid">${lista.map(tarjetaItem).join('')}</div>` : `<div class="nada">${dibujo('leechuza', { pose: 'dormida', cls: 'pjg' })}<p class="meta">Nada por aquí todavía.</p></div>`}
    ${botonPorAbrir()}
    ${slot('biblioteca')}
    <div class="private">${ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>').replace('<svg', '<svg style="width:20px;flex:none"')}<span>Tus archivos se quedan en este dispositivo. Si borras los datos del navegador o cambias de celular, tendrás que abrirlos otra vez. Para no perder por dónde ibas, guarda una copia desde tu <a href="#/perfil">Perfil</a>.</span></div>
  </div>`;
  view.querySelector('[data-add]').onclick = () => abrirImportar();
  view.querySelector('[data-falta]')?.addEventListener('click', verPorAbrir);
  if (todos.length) $('#filt').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; store.set('filtro', filtro); vBiblioteca(); } };
  if (r) {
    view.querySelector('[data-cont]').onclick = () => abrirItem(r);
    const u = await portada(r); if (u) { const im = $('#cImg'); im.src = u; im.hidden = false; im.nextElementSibling?.remove(); $('#cBg').style.backgroundImage = `url("${u}")`; }
  }
  pintarPortadas(view);
}

/* ---------- Ficha de un archivo propio ---------- */
let delArm = false;
/* Las frases, notas y palabras de todos los libros (js/cuaderno.js) */
function vCuaderno() {
  const titulos = new Map([...store.get('pendientes', []), ...items].map(i => [i.id, i.titulo]));
  return cuaderno.vCuaderno(view, { titulos, tiene: id => items.find(i => i.id === id), editar: editarNota, async abrir(id, ch, p) {
    let it = items.find(i => i.id === id); if (!it) return;
    try { if (it.obra) { it = await asegurarObra(it.obra); const o = obra(it.obra); if (o) it.dueno = dueno(o); } } catch { return; }
    if (ch < it.caps.length) abrirLibro(it, { ch, p, visita: true, onClose: alCerrar, onAsComic: null });
  } });
}
async function vItem(id) {
  const it = items.find(i => i.id === id); if (!it) return vNoExiste();
  delArm = false;
  const p = progreso(it), pr = it.progress || {};
  const esComic = it.tipo === 'comic';
  const contTxt = pr.started ? (esComic ? `Continuar · ${it.chapters[pr.ch]?.name || ''}` : `Continuar · ${it.caps[pr.ch]?.t || ''}`) : 'Empezar a leer';
  view.innerHTML = `<div class="det"><div class="dbg" id="dBg"></div><div class="wrap">
    <button class="back" data-back>← Mi biblioteca</button>
    <div class="dh"><div class="cover"><img id="dCov" alt="" hidden>${placeholderCover(it.titulo)}</div><div>
      <span class="kind">${esComic ? (it.kind === 'manhwa' ? 'Manhwa · scroll vertical' : 'Manga · por páginas') : 'Libro · ' + esc(it.formato || '')}${esComic && it.formato === 'PDF' ? ' · desde PDF' : ''}</span>
      <h1>${esc(it.titulo)}</h1>
      <p class="meta" style="margin:0 0 16px">${it.autor ? esc(it.autor) + ' · ' : ''}${esc(p.txt)}</p>
      <div class="row"><button class="pri" data-go>${esc(contTxt)}</button>${hayRecuerdo(it) ? botonRecuerdo() : ''}${esComic && it.formato !== 'PDF' ? '<button data-addch>+ Agregar capítulos</button>' : ''}${it.formato === 'PDF' && it.src ? `<button data-conv>${esComic ? 'Abrir como libro' : 'Ver como páginas'}</button>` : ''}</div>
      ${esComic ? `<div class="opts">
        <label>Forma de leer<select id="sMode"><option value="auto">Automática</option><option value="vertical">Vertical continua</option><option value="paged">Por páginas</option></select></label>
        <label>Sentido de las páginas<select id="sDir"><option value="rtl">Derecha a izquierda (manga)</option><option value="ltr">Izquierda a derecha</option></select></label></div>` : '<div style="height:18px"></div>'}
      <button class="del" data-del>Eliminar de mi biblioteca</button>
    </div></div>
    <ul class="chs">${esComic
      ? it.chapters.map((c, i) => `<li><button data-ch="${i}" class="${c.read ? 'rd' : ''} ${pr.started && i === pr.ch ? 'now' : ''}"><span>${esc(c.name)}</span><small>${c.count} págs${c.read ? ' · leído' : ''}</small></button></li>`).join('')
      : it.caps.map((c, i) => `<li><button data-ch="${i}" class="${c.leido ? 'rd' : ''} ${pr.started && i === pr.ch ? 'now' : ''}"><span>${esc(c.t)}</span><small>${c.leido ? 'leído' : Math.max(1, Math.round((c.n || 0) / 230)) + ' min'}</small></button></li>`).join('')}</ul>
    <p class="lic">Este archivo es privado: está guardado solo en este dispositivo.</p>
  </div></div>`;
  const u = await portada(it);
  if (u) { const im = $('#dCov'); im.src = u; im.hidden = false; im.nextElementSibling?.remove(); $('#dBg').style.backgroundImage = `url("${u}")`; }
  view.querySelector('[data-back]').onclick = () => location.hash = '#/biblioteca';
  view.querySelector('[data-go]').onclick = () => abrirItem(it);
  view.querySelector('[data-iba]')?.addEventListener('click', () => recordar(it, () => abrirItem(it)));
  view.querySelector('[data-addch]')?.addEventListener('click', () => abrirImportar(it));
  view.querySelector('[data-conv]')?.addEventListener('click', () => convertir(it, esComic ? 'libro' : 'comic'));
  view.querySelector('.chs').onclick = e => {
    const b = e.target.closest('[data-ch]'); if (!b) return; const i = +b.dataset.ch;
    if (esComic) abrirComic(it, i, pr.started && pr.ch === i ? pr.page : 0, { onClose: alCerrar, onAsBook: x => convertir(x, 'libro') });
    else abrirLibro(it, { ch: i, p: pr.started && pr.ch === i ? pr.p : 0, onClose: alCerrar, onAsComic: x => convertir(x, 'comic') });
  };
  if (esComic) {
    $('#sMode').value = it.mode; $('#sDir').value = it.dir;
    $('#sMode').onchange = e => { it.mode = e.target.value; DB.put(it); };
    $('#sDir').onchange = e => { it.dir = e.target.value; DB.put(it); };
  }
  const del = view.querySelector('[data-del]');
  del.onclick = async () => {
    if (!delArm) { delArm = true; del.textContent = '¿Seguro? Toca otra vez para borrar'; del.classList.add('warn'); setTimeout(() => { delArm = false; del.textContent = 'Eliminar de mi biblioteca'; del.classList.remove('warn'); }, 4000); return; }
    await imp.borrarItem(it); olvidarPortada(it.id); await cargarItems(); toast('Eliminado'); location.hash = '#/biblioteca';
  };
}

function abrirItem(it) {
  if (it.obra) { leerObra(it.obra); return; }
  if (it.tipo === 'comic') { const p = it.progress || {}; abrirComic(it, p.started ? p.ch : 0, p.started ? p.page : 0, { onClose: alCerrar, onAsBook: x => convertir(x, 'libro') }); }
  else abrirLibro(it, { onClose: alCerrar, onAsComic: x => convertir(x, 'comic') });
}
async function convertir(it, a) {
  const m = openModal(`<h2>${a === 'libro' ? 'Abriendo como libro…' : 'Abriendo como páginas…'}</h2><p class="meta" id="cvTxt">Un momento.</p><div class="pbar"><i id="cvBar"></i></div>`);
  try {
    const nuevo = await imp.convertirPDF(it, a, (f, t) => { m.querySelector('#cvBar').style.width = Math.round(f * 100) + '%'; if (t) m.querySelector('#cvTxt').textContent = t; });
    await revisarCopia(); closeModal(); olvidarPortada(it.id); await cargarItems();
    pendiente = items.find(i => i.id === nuevo.id) || nuevo; location.hash = '#/item/' + nuevo.id;
  } catch (e) { closeModal(); toast(e.message || 'No se pudo convertir'); }
}
async function alCerrar() { await cargarItems(); render(); }

/* ---------- Abrir archivos ---------- */
let pend = { caps: [], libros: [] }, destino = null;
function abrirImportar(target = null) {
  destino = target; pend = { caps: [], libros: [] };
  const b = openModal(`<h2>${target ? 'Agregar capítulos' : 'Abrir mis archivos'}</h2>
    <p class="meta" style="margin:0">${target ? `Se agregarán al final de «${esc(target.titulo)}».` : 'Elige archivos o una carpeta. También puedes soltarlos aquí.'}</p>
    <div class="picks">
      <label>Archivos<small>${target ? 'Imágenes o ZIP/CBZ' : 'PDF, EPUB, TXT, MOBI, AZW3, FB2, CBZ, ZIP o imágenes'}</small><input type="file" id="fFiles" multiple accept="${target ? '.zip,.cbz,image/*' : imp.ACEPTA}"></label>
      <label>Carpeta<small>cada subcarpeta es un capítulo</small><input type="file" id="fDir" webkitdirectory multiple></label>
    </div>
    <label class="fld" id="aTitleRow" hidden>Nombre de la serie<input id="aTitle" placeholder="Ej: Mi manga favorito" autocomplete="off"></label>
    <div class="sum" id="aSum" style="margin-top:12px">Todavía no has elegido archivos.</div>
    <div class="pbar" id="aBar" hidden><i></i></div>
    <button id="aHelp" class="ghost" style="padding:0;margin-top:8px;color:var(--acc2)">¿Cómo organizo mis carpetas?</button>
    <div class="row" style="margin-top:18px;justify-content:flex-end"><button id="aCancel">Cancelar</button><button class="pri" id="aSave" disabled>Guardar</button></div>`);
  b.querySelector('#fFiles').onchange = e => elegir(e.target.files);
  b.querySelector('#fDir').onchange = e => elegir(e.target.files);
  b.querySelector('#aCancel').onclick = closeModal;
  b.querySelector('#aSave').onclick = guardarPend;
  b.querySelector('#aHelp').onclick = () => { closeModal(); ayuda(); };
  b.ondragover = e => { e.preventDefault(); b.classList.add('drop'); };
  b.ondragleave = () => b.classList.remove('drop');
  b.ondrop = e => { e.preventDefault(); b.classList.remove('drop'); elegir(e.dataTransfer.files); };
}
async function elegir(files) {
  const b = $('#mbox'); if (!files?.length) return;
  const sum = b.querySelector('#aSum'); sum.textContent = 'Leyendo archivos…';
  try {
    const { comics, libros } = imp.separar([...files]);
    if (comics.length) pend.caps.push(...await imp.aCapitulos(comics));
    if (!destino) pend.libros.push(...libros);
    const partes = [];
    if (pend.caps.length) { const pages = pend.caps.reduce((a, c) => a + c.pages.length, 0); partes.push(`${plural(pend.caps.length, 'capítulo')} de manga o cómic · ${pages} páginas (${pend.caps.slice(0, 3).map(c => esc(c.name)).join(', ')}${pend.caps.length > 3 ? '…' : ''})`); }
    if (pend.libros.length) partes.push(`${plural(pend.libros.length, 'archivo')}: ${pend.libros.slice(0, 4).map(f => esc(f.name)).join(', ')}${pend.libros.length > 4 ? '…' : ''}`);
    if (!partes.length) { sum.textContent = 'No encontré archivos que Pa\'leer pueda abrir.'; return; }
    sum.innerHTML = partes.join('<br>');
    const tr = b.querySelector('#aTitleRow'), t = b.querySelector('#aTitle');
    tr.hidden = !pend.caps.length || !!destino;
    if (!t.value.trim() && pend.caps[0] && pend.caps[0].name !== 'Capítulo') t.value = pend.caps[0].name.split(' / ')[0];
    b.querySelector('#aSave').disabled = false;
  } catch (e) { sum.textContent = e.message || 'No pude leer esos archivos.'; }
}
async function guardarPend() {
  const b = $('#mbox'), save = b.querySelector('#aSave'), bar = b.querySelector('#aBar'), sum = b.querySelector('#aSum');
  save.disabled = true; save.textContent = 'Guardando…'; bar.hidden = false;
  const prog = (f, t) => { bar.firstElementChild.style.width = Math.round(f * 100) + '%'; if (t) sum.textContent = t; };
  let ultimo = null, errores = [];
  try {
    if (pend.caps.length) { prog(0.1, 'Guardando páginas…'); ultimo = await imp.guardarComic(pend.caps, { titulo: b.querySelector('#aTitle').value.trim(), target: destino }); olvidarPortada(ultimo.id); }
    for (const [k, f] of pend.libros.entries()) {
      try { ultimo = await imp.importarLibro(f, (x, t) => prog((k + x) / pend.libros.length, `${f.name}: ${t || ''}`)); }
      catch (e) { console.error(e); errores.push(f.name); }
    }
  } catch (e) { console.error(e); errores.push(e?.name === 'QuotaExceededError' ? 'No hay espacio suficiente en el dispositivo' : 'los archivos'); }
  await revisarCopia(); closeModal(); await cargarItems();
  if (errores.length) toast(`No pude abrir: ${errores.join(', ')}`); else toast(destino ? 'Capítulos agregados' : 'Listo, ya está en tu biblioteca');
  const cuantos = (pend.caps.length ? 1 : 0) + pend.libros.length;
  if (destino) vItem(destino.id);
  else if (ultimo && cuantos === 1) location.hash = '#/item/' + ultimo.id;
  else if (location.hash === '#/biblioteca') render(); else location.hash = '#/biblioteca';
}

/* ---------- Comunidad ---------- */
async function pintarVotos() {
  const sec = $('#votos'); if (!sec) return;
  try {
    const es = await nube.encuestas(); if (!es.length || !$('#votos')) return;
    const e = es[0];
    const [res, mio] = await Promise.all([nube.resultados(e.id), nube.miVoto(e.id).catch(() => null)]);
    const cuenta = e.opciones.map((_, i) => +(res.find(r => r.opcion === i)?.votos || 0)), total = cuenta.reduce((a, b) => a + b, 0);
    sec.innerHTML = `<div class="sh"><h2>Vota</h2><small class="meta">${total === 1 ? '1 voto' : total + ' votos'} · un voto por persona, gratis</small></div>
      <div class="encuesta"><b>${esc(e.pregunta)}</b>
      ${e.opciones.map((o, i) => `<button class="opc ${mio === i ? 'mia' : ''}" data-op="${i}"><i style="width:${mio !== null && total ? Math.round(cuenta[i] / total * 100) : 0}%"></i><span>${esc(o)}</span>${mio !== null ? `<small>${total ? Math.round(cuenta[i] / total * 100) : 0}%</small>` : ''}</button>`).join('')}
      <p class="meta" style="font-size:13px;margin:8px 0 0">${mio !== null ? 'Ya votaste. Puedes cambiar tu voto mientras la votación siga abierta.' : 'Toca una opción para votar. Verás los resultados después de votar.'}</p></div>`;
    sec.onclick = async ev => {
      const b = ev.target.closest('[data-op]'); if (!b) return;
      sec.querySelectorAll('.opc').forEach(x => x.disabled = true);
      try { await nube.votar(e.id, +b.dataset.op); toast('¡Voto guardado!'); } catch { toast('No se pudo votar. Revisa tu conexión'); }
      pintarVotos();
    };
  } catch { sec.innerHTML = ''; }
}
/* Los juegos, juntos en una sola tarjeta */
function tarjetaJuegos() {
  const yo = personaje.miPersonaje();
  return `<section class="juegos"><h2>Juegos</h2>
    <a href="#/misterio"><i>${icono('lupa')}</i><span><b>El libro misterioso</b><small>${misterio.estado()}</small></span>${icono('siguiente')}</a>
    <a href="#/personaje"><i>${icono('mascara')}</i><span><b>¿Qué personaje eres?</b><small>${yo ? `Eres ${esc(yo.n)}` : 'Cuatro preguntas y un libro para ti'}</small></span>${icono('siguiente')}</a></section>`;
}
function vComunidad() {
  const rs = stats.retos(), hechos = rs.filter(r => r.hecho).length;
  const mes = MESES[new Date().getMonth()], leyendo = items.find(i => i.obra && progreso(i).leyendo);
  view.innerHTML = `<div class="wrap">
    <div class="libh"><h1>Comunidad</h1></div>
    ${tarjetaJuegos()}
    <a class="verlista" href="#/juntos">${icono('dos')}<span><b>Leer juntos</b><small>${esc(juntos.resumen())}</small></span>${icono('siguiente')}</a>
    <section class="votos" id="votos"></section>
    <section class="retos"><div class="sh"><h2>Retos de ${mes}</h2><small class="meta">${hechos} de ${rs.length} logrados</small></div>
      <p class="meta" style="margin-top:-4px">Se cuentan solo en este dispositivo, sin cuenta. Cada mes empiezan de nuevo.</p>
      <div class="rlist">${rs.map(r => `<div class="reto ${r.hecho ? 'ok' : ''}"><span class="ri">${icono(r.hecho ? 'check' : r.ico)}</span><div><b>${esc(r.t)}</b>
        <div class="pbar"><i style="width:${Math.round(r.v / r.meta * 100)}%"></i></div>
        <small>${esc(r.d)} · ${r.meta === 1 ? (r.hecho ? 'Logrado' : 'Pendiente') : (r.fmt ? r.fmt(r.v) + ' de ' + r.fmt(r.meta) : r.v + ' de ' + r.meta)}</small></div></div>`).join('')}</div>
    </section>
    <section class="opina">${dibujo('tucuento')}<div><h2>Comenta lo que lees</h2><p>Al final de cada capítulo del catálogo puedes dejar tu comentario y leer los de los demás. No tienes que registrarte.</p>
      <a href="${leyendo ? '#/obra/' + esc(leyendo.obra) : '#/explorar'}"><button>${leyendo ? 'Seguir con ' + esc(leyendo.titulo) : 'Buscar qué leer'}</button></a></div></section>
  </div>`;
  pintarVotos();
}

/* «Escríbenos», en Perfil: lleva a contar un problema (llega al panel) o a enviar comentarios (abre el correo) */
function escribenos() {
  const m = openModal(`<h2>Escríbenos</h2>
    <button class="opinar" data-problema>${icono('aviso')}<span><b>Contar un problema</b><small>¿Algo falló o se ve raro? Avísanos en un minuto</small></span></button>
    <button class="opinar" data-opinar>${icono('comentario')}<span><b>Enviar comentarios</b><small>Cuéntanos qué te gusta o qué quieres que agreguemos</small></span></button>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ghost" data-c>Cerrar</button></div>`);
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-problema]').onclick = () => { closeModal(); contarProblema(); };
  m.querySelector('[data-opinar]').onclick = () => { closeModal(); enviarOpinion(); };
}
/* ---------- Enviar comentarios: abre un correo a contacto@beltec.me (no se guarda nada en servidores) ---------- */
function enviarOpinion() {
  let estrellas = 0, tipo = 'idea';
  const m = openModal(`<h2>Enviar comentarios</h2>
    <p class="meta" style="margin-top:-4px">Lo lee directamente quien hace Pa'leer. Gracias por ayudar a mejorarla.</p>
    <div class="estrellas" role="radiogroup" aria-label="¿Qué tanto te gusta Pa'leer?">${[1, 2, 3, 4, 5].map(n => `<button data-e="${n}" aria-label="${n} de 5">★</button>`).join('')}</div>
    <div class="filt" id="opTipo"><button data-t="idea" class="on">Idea</button><button data-t="otro">Otro</button></div>
    <textarea id="opTxt" rows="5" maxlength="1500" placeholder="Escribe aquí tu comentario…" style="width:100%"></textarea>
    <p class="meta" style="font-size:12px">Se abre tu app de correo con el mensaje listo para enviarlo a contacto@beltec.me.</p>
    <div class="row" style="justify-content:flex-end"><button class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Abrir correo</button></div>`, { cls: 'opbox' });
  const pintar = () => m.querySelectorAll('[data-e]').forEach(b => b.classList.toggle('on', +b.dataset.e <= estrellas));
  m.querySelector('.estrellas').onclick = e => { const b = e.target.closest('[data-e]'); if (b) { estrellas = +b.dataset.e; pintar(); } };
  m.querySelector('#opTipo').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tipo = b.dataset.t; m.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); };
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-ok]').onclick = () => {
    const texto = m.querySelector('#opTxt').value.trim();
    if (texto.length < 3) { toast('Escribe un poco más'); return; }
    const nombre = { idea: 'Idea', otro: 'Comentario' }[tipo];
    const plataforma = window.Capacitor?.isNativePlatform?.() ? 'Android' : 'web';
    const cuerpo = `${texto}\n\n—\n${estrellas ? 'Calificación: ' + '★'.repeat(estrellas) + '☆'.repeat(5 - estrellas) + '\n' : ''}Pa'leer ${VERSION_APP} (${plataforma})`;
    location.href = `mailto:contacto@beltec.me?subject=${encodeURIComponent(`Pa'leer: ${nombre}`)}&body=${encodeURIComponent(cuerpo)}`;
    closeModal(); toast('Abriendo tu correo…');
  };
}

/* ---------- Copia de seguridad (js/copia.js) ---------- */
/* Obra del catálogo que llega en una copia: aparece con su avance y se descarga al abrirla */
async function obraDeCopia(o, c) {
  if (o.tipo === 'comic') return asegurarComic(o);
  return { id: 'cat-' + o.id, tipo: 'libro', origen: 'catalogo', titulo: o.titulo, autor: o.autor, formato: 'Clásico', caps: c.caps.map(({ t, n }) => ({ t, n })), progress: { ch: 0, p: 0, started: false }, marks: [], cover: false, src: false, created: Date.now(), updated: c.updated, obra: o.id, creador: o.creador || null, portada: o.portada, falta: true };
}
async function revisarCopia() {
  try { if (await copia.revisarPendientes(catalogo, obraDeCopia)) await cargarItems(); } catch (e) { console.error(e); }
}
async function guardarCopia() {
  try {
    const r = await copia.guardarCopia(VERSION_APP);
    if (r === 'descarga') toast('Copia guardada. Búscala en tus descargas');
    else if (r) toast('Listo. Guarda bien ese archivo');
  } catch (e) { console.error(e); toast('No se pudo guardar la copia'); }
}
async function recuperarCopia(file) {
  let d; try { d = await copia.leerCopia(file); } catch (e) { toast(e.message); return; }
  if (!catalogo.obras.length) { toast('Conéctate a internet para recuperar tu copia'); return; }
  const f = d.creado ? new Date(d.creado) : null;
  const partes = [plural(Object.keys(d.stats.dias).length, 'día') + ' de lectura', plural(Object.keys(d.stats.insignias).length, 'insignia'), plural(d.items.length, 'obra'), plural(d.notas.length, 'nota o subrayado', 'notas y subrayados')];
  const m = openModal(`<h2>¿Recuperar esta copia?</h2>
    <p class="meta">${f ? `Es del ${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}. ` : ''}Trae ${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}.</p>
    <p class="meta">No se borra nada de lo que ya tienes aquí: las dos cosas se juntan.</p>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button data-c>Cancelar</button><button class="pri" data-ok>Recuperar</button></div>`);
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-ok]').onclick = async e => {
    e.target.disabled = true; e.target.textContent = 'Recuperando…';
    try { await copia.recuperar(d, catalogo, obraDeCopia); }
    catch (err) { console.error(err); closeModal(); toast('No se pudo recuperar todo. Intenta otra vez'); return; }
    finally { await cargarItems(); }
    closeModal(); vestirModo(); if (location.hash === '#/perfil') vPerfil();
    toast('Listo, recuperaste tu progreso');
    if (copia.porAbrir().length) verPorAbrir();
  };
}
function botonPorAbrir() {
  const n = copia.porAbrir().length;
  return n ? `<button class="falta" data-falta>${n === 1 ? 'Falta abrir 1 archivo de tu copia' : `Faltan por abrir ${n} archivos de tu copia`}. Ver ${n === 1 ? 'cuál' : 'cuáles'}</button>` : '';
}
function verPorAbrir() {
  const l = copia.porAbrir();
  const m = openModal(`<h2>${l.length === 1 ? 'Falta abrir un archivo' : 'Faltan por abrir estos archivos'}</h2>
    <p class="meta">Tu avance está guardado. Abre el mismo archivo en Mi biblioteca y sigue donde ibas.</p>
    <ul class="meta">${l.slice(0, 30).map(p => `<li>${esc(p.titulo)}</li>`).join('')}${l.length > 30 ? `<li>y ${l.length - 30} más</li>` : ''}</ul>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="ghost" data-no>Ya no los necesito</button><button class="pri" data-ok>Entendido</button></div>`);
  m.querySelector('[data-ok]').onclick = closeModal;
  const no = m.querySelector('[data-no]');
  no.onclick = async () => {
    if (!no.dataset.seguro) { no.dataset.seguro = 1; no.textContent = '¿Seguro? Se borra su avance'; return; }
    await copia.olvidarPorAbrir(); closeModal(); if (location.hash === '#/biblioteca') vBiblioteca();
  };
}

/* ---------- Perfil ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
/* Al salir del lector se avisa si se ganó una insignia */
function avisarInsignias() {
  if (enKids() || sencillo()) return false;
  const n = stats.insigniasNuevas(); if (!n.length) return false;
  toast(n.length === 1 ? `¡Nueva insignia: ${n[0].t}!` : `¡Ganaste ${n.length} insignias! Míralas en tu Perfil`);
  return true;
}
/* Y si lo leído prendió estrellas, Leechuza se asoma a contarlo */
let antes = null; // cómo estaba el cielo al abrir el lector
addEventListener('paleer:lector', e => {
  if (sencillo()) { antes = null; return; } // sin avisos: las insignias y estrellas se guardan igual
  if (e.detail) { esconder(); antes ??= cuentaCielo(catalogo); return; }
  const a = antes; antes = null;
  setTimeout(() => { const hay = avisarInsignias(); if (a) setTimeout(() => avisarEstrellas(a), hay ? 3400 : 400); }, 500);
});
function avisarEstrellas(a) {
  if (antes || !$('#modal').hidden || location.hash.startsWith('#/cielo')) return;
  stats.sincronizarCielo(items);
  const c = cuentaCielo(catalogo), n = c.estrellas - a.estrellas;
  if (n > 0 && c.completas === a.completas) asomar('leechuza', n === 1 ? 'Se prendió una estrella' : `Se prendieron ${n} estrellas`, frase('leechuza', 'asoma'), '#/cielo'); // si terminó una obra, ya lo contó en el lector
}
function vPerfil() {
  if (sencillo()) { sen.vPerfil(view, paraSencillo()); return; }
  const r = stats.resumen(), anio = new Date().getFullYear();
  const top = r.obras.slice(0, 3);
  const ra = stats.rachas();
  const ins = stats.insignias(), ganadas = ins.filter(b => b.hecho).length;
  // a la vista: las dos últimas que ganó y las que tiene más cerca; las demás, con «Ver las 16 insignias»
  const ultimas = ins.filter(b => b.hecho).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 2);
  const cerca = new Set([...ultimas, ...ins.filter(b => !b.hecho).sort((a, b) => b.v / b.meta - a.v / a.meta), ...ins.filter(b => b.hecho)].slice(0, 4));
  const avisoRacha = ra.leyoHoy ? 'Leechuza está feliz: hoy ya leyeron juntos.' : 'Leechuza duerme. Se despierta cuando quieras leer.';
  const leyo = ra.dias > 0 || r.caps > 0 || r.terminados > 0 || ganadas > 0; // sin nada leído, no se muestran ceros ni candados
  view.innerHTML = `<div class="wrap">
    <div class="libh"><h1>Perfil</h1></div>
    ${tarjetaFundador()}
    <button class="opinar" data-quien>${icono('lector')}<span><b>¿Quién va a leer?</b><small>Cambia a letra grande y pocos botones, o entra a Kids</small></span></button>
    ${leyo ? `<section class="racha ${ra.leyoHoy ? 'on' : ''}">
      <div class="rtop">${dibujo('leechuza', { pose: ra.leyoHoy ? '' : 'dormida', vivo: true })}<div><b>${plural(ra.racha, 'día')} de racha</b><span>${avisoRacha}</span></div></div>
      <div class="rsem">${ra.semana.map((d, i) => `<div class="${d.leido ? 'ok' : ''} ${d.hoy ? 'hoy' : ''}" role="img" aria-label="${DIAS[i]}${d.hoy ? ' (hoy)' : ''}: ${d.leido ? 'leíste' : d.futuro || d.hoy ? 'pendiente' : 'sin leer'}"><small>${d.l}</small><i>${d.leido ? icono('check') : ''}</i></div>`).join('')}</div>
      ${ra.mejor ? `<small class="rmejor">Tu mejor racha: ${plural(ra.mejor, 'día')}</small>` : ''}
    </section>` : ''}
    ${tarjetaCompanero()}
    ${tarjetaCielo(catalogo)}
    ${leyo ? `<div class="stats">
      <div class="stat"><b>${stats.fmtTiempo(r.total)}</b><span>leyendo en total</span></div>
      <div class="stat"><b>${ra.dias}</b><span>${ra.dias === 1 ? 'día de lectura' : 'días de lectura'}</span></div>
      <div class="stat"><b>${r.caps}</b><span>capítulos terminados</span></div>
      <div class="stat"><b>${r.terminados}</b><span>obras terminadas</span></div>
    </div>
    <section class="wrapped">
      <small style="font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.8">Tu ${anio} en Pa'leer</small>
      ${r.seg >= 600 ? `<h2 style="margin:10px 0 6px">Leíste</h2><div class="big">${stats.fmtTiempo(r.seg)}</div><p>En ${plural(r.diasLeidos, 'día')} distintos${r.mejorMes >= 0 ? `, y tu mejor mes fue ${MESES[r.mejorMes]}` : ''}.</p>
        <div class="wgrid">${top.map((o, k) => `<div><small style="opacity:.75">#${k + 1} de tu año</small><b style="display:block;font-size:18px;margin-top:4px">${esc(o.titulo)}</b><small style="opacity:.75">${stats.fmtTiempo(o.seg)}</small></div>`).join('')}</div>`
      : `<h2 style="margin:10px 0 10px">Tu resumen del año se arma solo</h2><p>Mientras más leas, más completo queda: tus horas de lectura, tus obras favoritas y tu mejor mes. Se queda en tu dispositivo.</p><a href="#/explorar"><button class="pri" style="background:#fff;color:#2a1d63">Empezar a leer</button></a>`}
    </section>
    <div class="insh"><h2>Insignias</h2><small class="meta">${ganadas} de ${ins.length}</small></div>
    <div class="badges corta">${ins.map(b => `<div class="bdg ${b.hecho ? 'on' : ''}${cerca.has(b) ? '' : ' mas'}"><i>${icono(b.ico)}</i><b>${b.t}</b><small>${b.d}</small>${b.hecho ? '<em>Lograda</em>' : `<div class="pbar"><span style="width:${Math.round(b.v / b.meta * 100)}%"></span></div>${b.meta > 1 ? `<em>${b.fmt ? b.fmt(b.v) + ' de ' + b.fmt(b.meta) : b.v + ' de ' + b.meta}</em>` : ''}`}</div>`).join('')}</div>
    <button data-insignias class="todas">Ver las ${ins.length} insignias</button>` : ''}
    <button class="opinar" data-escribenos>${icono('comentario')}<span><b>Escríbenos</b><small>Cuéntanos si algo falló, o qué te gusta y qué quieres que agreguemos</small></span></button>
    ${botonTinto()}
    <section class="setsec copia"><h3>Copia de seguridad</h3>
      <p>Guarda tu progreso en un archivo, para cambiar de celular o pasar de la web a la app.</p>
      <div class="row"><button class="pri" data-copia="guardar">${icono('descargar')} Guardar copia</button><button data-copia="recuperar">${icono('subir')} Recuperar copia</button></div>
      <input type="file" id="copiaF" hidden aria-label="Elegir el archivo de la copia">
      <details><summary>Qué lleva la copia</summary>
        <p>Tu racha, insignias, tu cielo, notas, palabras buscadas, marcadores, por dónde ibas, las obras guardadas para después, tus listas, con quién lees y las novelas que estés escribiendo.</p>
        <p>Tus propios libros y cómics no van porque pesan mucho. Guárdalos aparte: cuando los abras en el otro celular, siguen donde ibas.</p></details></section>
    <details class="setsec plega"><summary><h3>Ajustes de lectura</h3><small>Letra, fondo y forma de pasar las páginas</small></summary>
      <section><h4>Para libros</h4><div data-aj id="ajL">${htmlLibro()}</div></section>
      <section><h4>Para manga y cómic</h4><div data-aj id="ajC">${htmlComic()}</div></section></details>
    <div class="links">${hayBonificado() ? `<button data-a="premio">${store.get('sinBanner', 0) > Date.now() ? icono('check') + ' Hoy no ves banners' : icono('regalo') + ' Un día sin banners: mira un anuncio corto (opcional)'}</button>` : ''}${fundador() ? '' : `<button data-a="fundador">Tengo un código de Fundador</button>`}<button data-a="creador">Escribir mi historia</button>${revisar.revisa() ? '<button data-a="revisar">Panel de administrador <em id="nRev"></em></button>' : ''}${bloqueados().length ? `<button data-a="bloqueados">Personas bloqueadas (${bloqueados().length})</button>` : ''}<button data-a="ayuda">Cómo usar Pa'leer</button><button data-a="guia">Repetir la bienvenida</button><button data-a="borrar" class="del" style="justify-content:flex-start">Borrar todos mis datos de este dispositivo</button></div>
    <p class="legal"><a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a><a href="${TERMINOS}" target="_blank" rel="noopener">Términos de uso</a><button data-creditos>Créditos y licencias</button></p>
    <p class="lic">Pa'leer es de Beltec Software. Leer es gratis y siempre lo será: nunca cobramos por capítulos.</p>
  </div>`;
  if (revisar.revisa()) revisar.porRevisar().then(n => { const e = $('#nRev'); if (e && n) e.textContent = n; });
  conectar($('#ajL').parentElement, 'libro');
  conectar($('#ajC').parentElement, 'comic');
  view.querySelector('[data-copia="guardar"]').onclick = guardarCopia;
  view.querySelector('[data-copia="recuperar"]').onclick = () => $('#copiaF').click();
  $('#copiaF').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) recuperarCopia(f); };
  view.querySelector('[data-quien]').onclick = () => quienLee();
  view.querySelector('[data-escribenos]').onclick = escribenos;
  view.querySelector('[data-tinto]')?.addEventListener('click', invitarTinto);
  view.querySelector('[data-creditos]').onclick = () => creditos();
  const vi = view.querySelector('[data-insignias]'); if (vi) vi.onclick = e => { view.querySelector('.badges').classList.remove('corta'); e.currentTarget.remove(); };
  view.querySelector('.links').onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'fundador') { ponerCodigo(); return; }
    if (a === 'creador') { location.hash = '#/escribir'; return; }
    if (a === 'bloqueados') { verBloqueados(); return; }
    if (a === 'revisar') { location.hash = '#/revisar'; return; }
    if (a === 'premio') { if (!(store.get('sinBanner', 0) > Date.now())) verBonificado().then(ok => { toast(ok ? '¡Listo! Hoy no verás banners' : 'No se pudo cargar el anuncio. Intenta más tarde'); vPerfil(); }); return; }
    if (a === 'ayuda') ayuda(); else if (a === 'guia') quienLee(true);
    else if (a === 'borrar') {
      const b = openModal(`<h2>¿Borrar todo?</h2><p class="meta">Se borran de este dispositivo tus archivos, tu progreso, notas, marcadores, estadísticas y las historias que estés escribiendo. No se puede deshacer. Si quieres conservar tu progreso, guarda antes una copia de seguridad.${fundador() ? ' También se quita tu insignia de Fundador: guarda tu código para volver a activarla.' : ''}</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button data-c>Cancelar</button><button class="pri" data-ok>Sí, borrar todo</button></div>`);
      b.querySelector('[data-c]').onclick = closeModal;
      b.querySelector('[data-ok]').onclick = async () => { await juntos.borrarTodo(); await DB.borrarTodo(); await historias.borrarTodo(); try { Object.keys(localStorage).filter(k => k.startsWith('paleer-')).forEach(k => localStorage.removeItem(k)); } catch {} location.reload(); };
    }
  };
}
/* ---------- Personas bloqueadas en los comentarios (js/bloqueados.js) ---------- */
function verBloqueados() {
  const m = openModal(`<h2>Personas bloqueadas</h2><p class="meta">No ves sus comentarios, o no pueden volver a leer contigo en «Leer juntos». Ellas no saben que las bloqueaste.</p>
    <div class="bloqs">${bloqueados().map(b => `<div><b>${esc(b.apodo || 'Sin apodo')}</b><button data-des="${esc(b.autor)}">Desbloquear</button></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="pri" data-ok>Listo</button></div>`, { onClose: () => { if (location.hash === '#/perfil') { const y = scrollY; vPerfil(); scrollTo(0, y); } } });
  m.querySelector('[data-ok]').onclick = closeModal;
  m.querySelector('.bloqs').onclick = async e => {
    const b = e.target.closest('[data-des]'); if (!b || b.disabled) return;
    if (bloqueados().find(x => x.autor === b.dataset.des)?.juntos) {
      b.disabled = true;
      try { await juntos.desbloquear(b.dataset.des); } catch { b.disabled = false; toast('No se pudo. Revisa tu conexión'); return; }
    }
    desbloquear(b.dataset.des); b.parentElement.remove();
    if (!bloqueados().length) closeModal();
  };
}
/* ---------- Fundadores (js/fundadores.js) ---------- */
function tarjetaFundador() {
  const f = fundador(); if (!f) return '';
  const [a, m] = f.desde.split('-');
  return `<section class="fund"><span>${icono('medalla')}</span><div><b>Fundador</b><small>Desde ${MESES[m - 1]} de ${a}. Sin anuncios para siempre.</small></div></section>`;
}
function ponerCodigo() {
  const m = openModal(`<h2>Código de Fundador</h2>
    <p class="meta">Es para quienes ayudan a probar Pa'leer. Activa tu insignia y quita los anuncios para siempre.</p>
    <form><input id="fundC" maxlength="40" placeholder="PALEER-XXXX-XXXX-XXXX" aria-label="Tu código" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus style="width:100%">
    <p class="ferr" role="alert"></p>
    <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Activar</button></div></form>`);
  const ok = m.querySelector('[data-ok]'), err = m.querySelector('.ferr');
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('#fundC').oninput = () => { err.textContent = ''; };
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault(); if (ok.disabled) return;
    ok.disabled = true; err.textContent = '';
    try {
      if (await activar(m.querySelector('#fundC').value)) {
        if (location.hash === '#/perfil') vPerfil();
        const g = openModal(`<div class="fundok"><span>${icono('medalla')}</span><h2>¡Ya eres Fundador!</h2><p>Gracias por ayudar a que Pa'leer exista. Ya tienes tu insignia y no verás anuncios nunca.</p><p class="meta">¿Quieres salir en los créditos? Dile a quien te dio el código qué nombre poner.</p><button class="pri" data-ok>Listo</button></div>`);
        g.querySelector('[data-ok]').onclick = () => { closeModal(); scrollTo(0, 0); };
        return;
      }
      err.textContent = 'Ese código no es válido. Revisa que esté completo.';
    } catch (x) { err.textContent = x.message; }
    ok.disabled = false;
  };
}
async function pintarNombres(caja) {
  const l = await nombres().catch(() => []);
  if (l.length) caja.innerHTML = `<b>Fundadores:</b> gracias a ${esc(new Intl.ListFormat('es').format(l))} por ayudar a probar Pa'leer desde el comienzo.`;
  caja.hidden = !l.length;
}
function creditos() {
  const m = openModal(`<h2>Créditos y licencias</h2><div class="help">
    <p id="credFund" hidden></p>
    <p><b>Clásicos:</b> textos de dominio público tomados de Project Gutenberg, Wikisource, Internet Archive y Aozora Bunko, adaptados para leer en pantalla. Los libros cuya ficha dice «traducción de Pa'leer» los tradujimos nosotros, con ayuda de IA, a partir del original de dominio público en inglés, alemán o japonés.</p>
    <p><b>Cómics:</b> Pepper&Carrot, de David Revoy (<a href="https://www.peppercarrot.com" target="_blank" rel="noopener">peppercarrot.com</a>), licencia <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>. Traducción al español de la comunidad de Pepper&Carrot (nombres en la ficha del cómic). Mini Fantasy Theater, también de David Revoy, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Pesadillas de queso (<i>Dreams of the Rarebit Fiend</i>), de Winsor McCay (1905), y Krazy Kat, de George Herriman (1922), dominio público, con traducción y rotulado de Pa'leer hechos con ayuda de IA. Korosuke, de Sanpei Yoshimoto, dominio público, digitalizado por la Biblioteca Nacional de la Dieta de Japón, también con traducción y rotulado de Pa'leer hechos con ayuda de IA. Wuffle, de Piti Yindee, <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.es" target="_blank" rel="noopener">CC0 1.0</a>, también con traducción y rotulado de Pa'leer hechos con ayuda de IA. Superfluo, de Gee (<a href="https://grisebouille.net/en/serie/superfluous" target="_blank" rel="noopener">grisebouille.net</a>), licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>, con traducción y rotulado de Pa'leer hechos con ayuda de IA y compartidos con la misma licencia. El modelo de Pickman, de Kim Holm a partir del cuento de H. P. Lovecraft (<a href="https://archive.org/details/PickmansModel" target="_blank" rel="noopener">archive.org</a>), licencia <a href="https://creativecommons.org/licenses/by/3.0/deed.es" target="_blank" rel="noopener">CC BY 3.0</a>, con traducción y rotulado de Pa'leer hechos con ayuda de IA. Imágenes adaptadas para el celular.</p>
    <p><b>Portadas:</b> pinturas e ilustraciones de dominio público tomadas de Wikimedia Commons y Project Gutenberg. El crédito de cada una está en la ficha de su obra.</p>
    <p><b>Diccionario:</b> definiciones del Wikcionario en español, de sus autores, con licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>, extraídas con reader.dict. Lista de frecuencias: FrequencyWords (OpenSubtitles 2018), CC BY-SA 4.0. El archivo del diccionario se comparte con la misma licencia.</p>
    <p><b>Sonidos de ambiente:</b> lluvia, de ezwa (PDSounds), dominio público. Bosque, de kvgarlic y felix.blume (Freesound), CC0. Fuego, de Glaneur de sons (<a href="https://commons.wikimedia.org/wiki/File:Campfire_sound_ambience.ogg" target="_blank" rel="noopener">original</a>), licencia <a href="https://creativecommons.org/licenses/by/3.0/deed.es" target="_blank" rel="noopener">CC BY 3.0</a>, recortado y nivelado por Pa'leer.</p>
    <p><b>Programas libres:</b> foliate-js (MIT), PDF.js (Apache 2.0), JSZip (MIT), Tesseract.js (Apache 2.0), traductor Bergamot y modelo inglés-español de Firefox Translations de Mozilla (MPL 2.0, <a href="https://github.com/browsermt/bergamot-translator" target="_blank" rel="noopener">código fuente</a>), fuentes Outfit y Literata, y la letra para dislexia, hecha a partir de la de Abbie Gonzalez (SIL Open Font License). El mapa de Tu cielo sale de Natural Earth (dominio público).</p>
    <p class="meta">Pa'leer no aloja ni enlaza contenido con derechos de autor sin permiso. Los archivos que abres en Mi biblioteca son tuyos y se quedan en tu dispositivo.</p></div>
    <div class="row" style="justify-content:flex-end"><button class="pri" data-ok>Cerrar</button></div>`);
  m.querySelector('[data-ok]').onclick = closeModal;
  pintarNombres(m.querySelector('#credFund'));
}

/* ---------- Guía y ayuda ---------- */
/* «¿Quién va a leer?»: acomoda la app para un niño (Kids), para uno mismo o con todo más grande (js/sencillo.js).
   `inicio`: es la bienvenida, y a quien lee normal le sigue «¿Qué personaje eres?». En Perfil solo cambia el modo. */
/* Versión de los términos y la privacidad. Al subirla, quien ya usaba la app ve un aviso corto una sola vez.
   2: quién es el responsable y lo que guarda «Contar un problema».
   3: en Kids el año se pregunta al entrar, no al salir.
   4: nombra la velocidad de lectura, los juegos y «Para leer después», que se quedan en el dispositivo.
   5: las palabras buscadas de Mi cuaderno.
   6: Mis listas y su enlace para compartir.
   7: Leer juntos. */
const TEXTOS = 7;
function quienLee(inicio) {
  const b = openModal(`<div class="bv">${dibujo('leechuza', { vivo: true })}<h2 tabindex="-1" autofocus>¿Quién va a leer?</h2><p>${inicio ? 'Hola, soy Leechuza. Dime y te acomodo todo.' : 'Dime y te acomodo todo.'}</p>
    <div class="bvq">
      <button data-q="kids" class="pjc-tucuento">${dibujo('tucuento')}<span><b>Un niño o una niña</b><small>Cuentos y cómics de 3 a 12 años</small></span></button>
      <button data-q="normal" class="pjc-leechuza${!inicio && !sencillo() ? ' on' : ''}">${dibujo('anonimono')}<span><b>Yo</b><small>Con todas las opciones</small></span></button>
      <button data-q="sencillo" class="pjc-anteojo${!inicio && sencillo() ? ' on' : ''}">${dibujo('anteojo')}<span><b>Alguien que prefiere todo más grande</b><small>Letra grande y pocos botones</small></span></button></div>
    <p class="bvnota">${inicio ? `Se puede cambiar después en Perfil. Al continuar aceptas los <a href="${TERMINOS}" target="_blank" rel="noopener">Términos</a> y la <a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a>.` : ''}</p>
    <div class="row bvpie"><button class="ghost" data-x>${inicio ? 'Saltar' : 'Cerrar'}</button></div></div>`, { cls: 'bvbox', onClose: () => { store.set('tour', 1); if (inicio) store.set('terminos', TEXTOS); } });
  b.querySelector('[data-x]').onclick = closeModal;
  b.querySelector('.bvq').onclick = e => {
    const q = e.target.closest('[data-q]')?.dataset.q; if (!q) return;
    if (q === 'kids') { closeModal(); entrarKids(); return; }
    const cambia = sencillo() !== (q === 'sencillo');
    ponerModo(q); vestirModo();
    if (inicio && q === 'normal') { if (cambia) render().then(bienvenida); else bienvenida(); return; }
    closeModal(); if (inicio && q === 'sencillo' && location.hash !== '#/explorar') location.hash = '#/explorar'; else render();
  };
}
/* La barra de abajo, con menos botones y palabras más claras en el modo sencillo */
function vestirModo() {
  const s = sencillo(); document.body.classList.toggle('sencillo', s);
  for (const [t, normal, facil] of [['explorar', 'Explorar', 'Inicio'], ['biblioteca', 'Mi biblioteca', 'Mis libros']]) $(`#tabs [data-tab="${t}"] span`).textContent = s ? facil : normal;
}
vestirModo();
/* Lo que sigue en la bienvenida: «¿Qué personaje eres?» (js/personaje.js), que termina en un libro para empezar */
function bienvenida() {
  if (!catalogo.obras.length) { ayuda(); return; }
  const b = openModal('<div></div>', { cls: 'bvbox', onClose: () => store.set('tour', 1) }).firstChild; // el diálogo se reutiliza: los toques, en una caja propia
  b.addEventListener('click', e => { const x = e.target.closest('[data-x],[data-mios]'); if (x) { closeModal(); location.hash = x.dataset.x ?? '#/biblioteca'; } });
  personaje.jugar(b, catalogo, { pie: p => p === 'final' ? '<button data-x="#/explorar">Ver todo</button>' : '<button class="ghost" data-mios>Tengo mis archivos</button><button class="ghost" data-x="#/explorar">Saltar</button>' });
  b.querySelector('h2').focus();
}
function ayuda() {
  if (sencillo()) { sen.ayuda(); return; }
  const b = openModal(`<h2>Cómo usar Pa'leer</h2><div class="help"><ol>
    <li><b>Leer un clásico</b><span>En Explorar toca una portada y luego «Leer gratis». Queda guardado para leer sin internet.</span></li>
    <li><b>Buscar</b><span>Toca la lupa de arriba y escribe un título, un autor o un género. No importan las tildes.</span></li>
    <li><b>Abrir tus archivos</b><span>En Mi biblioteca toca «+ Abrir archivos» y elige tus PDF, EPUB, TXT, MOBI, AZW3, FB2, imágenes, carpetas o ZIP/CBZ.</span></li>
    <li><b>Manga y cómic</b><span>Toca los bordes o desliza para pasar página. Toca el centro para ver los controles. El manhwa se lee bajando.</span></li>
    <li><b>Libros</b><span>Mantén presionada una palabra para ver qué significa, subrayarla o dejar una nota. Los audífonos te lo leen en voz alta y el ícono de marcador guarda dónde vas.</span></li>
    <li><b>Cambiar de celular</b><span>En Perfil toca «Guardar copia» y pasa ese archivo al otro celular. Allá toca «Recuperar copia».</span></li>
    <li><b>PDF</b><span>Si el PDF es de dibujos se abre como manga. Si quieres leerlo como texto, toca «Abrir como libro».</span></li>
  </ol>
  <p style="margin:0"><b>Así conviene organizar una carpeta de manga:</b></p>
  <pre style="background:var(--bg);border-radius:12px;padding:12px 14px;font-size:14px;overflow:auto">Mi serie/
  Capítulo 1/
     001.jpg
     002.jpg
  Capítulo 2/
     001.jpg</pre>
  <p class="meta" style="font-size:15px;margin:0">Cada subcarpeta se vuelve un capítulo y las páginas se ordenan por nombre. Numera con ceros (001, 002…).</p>
  <div class="note"><b>Tus archivos son privados.</b> Se guardan solo en este dispositivo y nunca se suben a internet.</div></div>
  <div class="row" style="margin-top:18px;justify-content:space-between"><button class="ghost" data-p>Contar un problema</button><button class="pri" data-ok>Entendido</button></div>`);
  b.querySelector('[data-ok]').onclick = closeModal;
  b.querySelector('[data-p]').onclick = () => { closeModal(); contarProblema(); };
}
$('#helpBtn').onclick = ayuda;

/* ---------- Rutas ---------- */
function vNoExiste() { view.innerHTML = `<div class="wrap soon">${dibujo('leechuza', { cls: 'pjg' })}<h1>No encontramos eso</h1><a href="#/explorar"><button class="pri">Ir a Explorar</button></a></div>`; }
let primera = true, pendiente = null;
/* Un enlace mal copiado puede traer un % suelto, que decodeURIComponent no acepta */
const leerUrl = s => { try { return decodeURIComponent(s || ''); } catch { return s; } };
/* Al volver a una pantalla queda donde estaba, también las filas que se deslizan de lado. Cada entrada del historial
   lleva su número, y aquí se guarda por dónde iba. La del lector abierto no cuenta: es la misma pantalla de abajo. */
history.scrollRestoration = 'manual';
const lugares = new Map(), filas = () => $$('.shelf', view).map(s => [s.querySelector('h2')?.textContent, s.querySelector('.rowc')]).filter(([, r]) => r);
let lugar = null;
function cambiarLugar() {
  if (lugar) lugares.set(lugar, { y: scrollY, filas: new Map(filas().map(([t, r]) => [t, r.scrollLeft])) });
  if (history.state?.paleerLector && lugar) return;
  lugar = history.state?.lugar;
  if (!lugar) { lugar = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); history.replaceState({ ...history.state, lugar }, ''); }
}
function volverAlLugar() {
  const l = lugares.get(lugar);
  if (l) filas().forEach(([t, r]) => { if (l.filas.get(t)) r.scrollTo({ left: l.filas.get(t), behavior: 'instant' }); });
  scrollTo({ top: l?.y || 0, behavior: 'instant' });
}
async function render() {
  cambiarLugar();
  const [pedida] = location.hash.replace(/^#\/?/, '').split('/');
  const ruta = guardia(pedida, primera); // en Kids, cualquier otra ruta vuelve a Kids
  const [, arg, ...mas] = location.hash.replace(/^#\/?/, '').split('/');
  if (!$('#modal').hidden && !pendiente) closeModal();
  if (ruta !== 'leer' && (!$('#rd').hidden || !$('#bk').hidden)) { olvidarLector(); cerrarComic(); cerrarLibro(); }
  const tab = { explorar: 'explorar', obra: 'explorar', creador: 'explorar', biblioteca: 'biblioteca', item: 'biblioteca', cuaderno: 'biblioteca', listas: 'biblioteca', lista: 'biblioteca', comunidad: 'comunidad', juntos: 'comunidad', invitacion: 'comunidad', personaje: 'comunidad', misterio: 'comunidad', perfil: 'perfil', cielo: 'perfil', escribir: 'explorar', revisar: 'perfil', buscar: '' }[ruta] ?? 'explorar';
  $$('#tabs a').forEach(a => { a.classList.toggle('on', a.dataset.tab === tab); a.toggleAttribute('aria-current', a.dataset.tab === tab); });
  $('#searchBtn').classList.toggle('on', ruta === 'buscar');
  document.body.classList.toggle('encielo', ruta === 'cielo' || ruta === 'descubrir');
  enRuta(ruta === 'catalogo' ? 'explorar' : ruta || 'explorar'); // el catálogo completo es parte de Explorar
  if (ruta === 'leer' && arg) { // #/leer/<obra> sigue donde iba; #/leer/<obra>/<n> abre ese capítulo
    const id = leerUrl(arg), o = obra(id), ch = /^\d+$/.test(mas[0]) && +mas[0] < (o?.episodios?.length ?? o?.capitulos) ? +mas[0] : undefined;
    history.replaceState(null, '', '#/obra/' + arg); await vObra(id); leerObra(id, ch); return;
  }
  if (ruta === 'obra') await vObra(leerUrl(arg));
  else if (ruta === 'creador') vCreador(leerUrl(arg));
  else if (ruta === 'item') await vItem(leerUrl(arg));
  else if (ruta === 'biblioteca') await vBiblioteca();
  else if (ruta === 'cuaderno') await vCuaderno();
  else if (ruta === 'listas') listas.vListas(view, catalogo);
  else if (ruta === 'lista') { if (!listas.vLista(view, catalogo, leerUrl(arg), tarjetaObra)) vNoExiste(); }
  else if (ruta === 'compartida') { if (!listas.vCompartida(view, catalogo, leerUrl(arg), leerUrl(mas[0]), tarjetaObra)) vNoExiste(); }
  else if (ruta === 'comunidad') vComunidad();
  else if (ruta === 'juntos' && !arg) juntos.vJuntos(view, catalogo);
  else if (ruta === 'juntos') { if (!await juntos.vPareja(view, catalogo, leerUrl(arg), leerObra)) location.replace('#/juntos'); }
  else if (ruta === 'invitacion' && catalogo.obras.length) await juntos.vInvitacion(view, catalogo, leerUrl(arg));
  else if (ruta === 'descubrir' && catalogo.obras.length) vDescubrir(view, catalogo, { dur, compartir: compartirObra, abierta: o => items.some(i => i.id === 'cat-' + o.id), guardada: si => toast(si ? 'Guardada. La encuentras en Mi biblioteca' : 'Ya no está guardada') });
  else if (ruta === 'misterio' && catalogo.obras.length) await misterio.vMisterio(view, catalogo, { arg, avisar: avisarInsignias });
  else if (ruta === 'personaje' && catalogo.obras.length) personaje.vPersonaje(view, catalogo);
  else if (ruta === 'perfil') vPerfil();
  else if (ruta === 'cielo') arg === 'todo' ? vCieloTodo(view, catalogo) : await vCielo(view, catalogo, leerUrl(arg));
  else if (ruta === 'kids') await vKids(view, catalogo, [arg, ...mas]);
  else if (ruta === 'estante' && catalogo.obras.length) sen.vEstante(view, paraSencillo(), arg);
  else if (ruta === 'escribir') await escribir.vEscribir(view, [arg, ...mas]);
  else if (ruta === 'revisar') await revisar.vRevisar(view, [arg, ...mas]);
  else if (ruta === 'catalogo') vCatalogo(leerUrl(arg));
  else if (ruta === 'buscar') vBuscar(leerUrl(arg));
  else await vExplorar();
  if (!primera) { volverAlLugar(); view.focus({ preventScroll: true }); }
  if (ruta === 'buscar' && !arg) $('#q').focus({ preventScroll: true });
  primera = false;
  if (pendiente) { const x = pendiente; pendiente = null; abrirItem(x); }
}
addEventListener('hashchange', render); addEventListener('hashchange', pedirCreadas); if (!enKids()) { mandarLecturas(); mandarPendientes(); juntos.alDia(contarJuntos); } // lo que se leyó sin conexión
[escribir, revisar].forEach(m => m.usarLectores({ abrirLibro, abrirComic: abrirComicBase }));
/* Lo que pasó en «Leer juntos» mientras la app estaba cerrada. No interrumpe a quien lee. */
function contarJuntos(n) { if ($('#rd').hidden && $('#bk').hidden && $('#modal').hidden && !location.hash.startsWith('#/juntos')) toast(n.t); }
const revisarJuntos = () => { if (!document.hidden && juntos.tocaRevisar()) juntos.alDia(contarJuntos); };
document.addEventListener('visibilitychange', revisarJuntos); addEventListener('online', () => juntos.alDia(contarJuntos));
/* El saludo del día (js/companero.js). Quien llega por primera vez ya tiene la bienvenida. */
let porSaludar = false;
function saludo() {
  if (!porSaludar) return;
  setTimeout(() => {
    if (!porSaludar || !/^#\/(explorar|biblioteca)$/.test(location.hash) || antes || enKids() || document.hidden || !$('#modal').hidden || !catalogo.obras.length || document.body.classList.contains('sencillo')) return;
    if (!$('#toast').hidden) { setTimeout(saludo, 2500); return; } // primero el aviso de insignia
    porSaludar = false; saludar(catalogo.obras, items.filter(i => progreso(i).leyendo), o => items.some(i => i.id === 'cat-' + o.id));
  }, 900);
}
const yaLee = () => items.length > 0 || stats.rachas().dias > 0;
function bienvenidaPendiente() {
  if (store.get('tour') || enKids() || !yaLee() || !catalogo.obras.length) return;
  setTimeout(() => { if (!store.get('tour') && location.hash === '#/explorar' && $('#modal').hidden && $('#rd').hidden && $('#bk').hidden) quienLee(true); }, 600);
}
addEventListener('hashchange', bienvenidaPendiente);
addEventListener('hashchange', () => { esconder(); saludo(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { porSaludar ||= yaLee(); saludo(); } }); // la app pudo quedar abierta desde ayer

(async () => {
  await Promise.all([cargarItems(), cargarCatalogo()]);
  await cargarItems(); await revisarCopia();
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    history.replaceState(null, '', propios().length && !sencillo() ? '#/biblioteca' : '#/explorar');
  }
  // quien llega directo a leer (desde Google) o a jugar (con el enlace de alguien) no ve la bienvenida encima: sale en la próxima visita
  const directo = /^#\/(leer|personaje|misterio|descubrir|compartida|juntos|invitacion)(\/|$)/.test(location.hash);
  await render();
  // y quien ya venía leyendo tampoco la necesita
  // la bienvenida no tapa la primera visita: sale al volver a Explorar, ya con algo abierto
  bienvenidaPendiente();
  pedirCreadas();
  if (yaLee() && !directo && !enKids() && store.get('terminos', 0) < TEXTOS) { store.set('terminos', TEXTOS); toast('Actualizamos los términos y la privacidad. Míralos en Perfil'); }
  porSaludar = yaLee(); saludo(); setTimeout(precargarGestos, 2500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
setTimeout(() => { if (!enKids()) revisarBloqueo(); }, 1500);
