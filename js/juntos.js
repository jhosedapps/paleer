/* «Leer juntos»: dos personas leen la misma obra del catálogo, ven por dónde va la otra y se dejan notas al final de cada
   capítulo, que se abren cuando la otra llega ahí. Si las dos la terminan, comparten una estrella en Tu cielo.
   La base y los permisos están en herramientas/juntos.sql: el servidor no suelta una nota antes de tiempo.
   Aquí queda, por cada obra, la clave de la persona y lo último que se supo ('juntos'). No se usa en Kids ni con archivos propios.
   #/juntos · #/juntos/<obra> · #/invitacion/<código> */
import { store, esc, uuid, plural, toast, mini, openModal, closeModal, openSheet, closeSheet, TERMINOS, PRIVACIDAD } from './util.js';
import { DB } from './db.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import { sencillo } from './ajustes.js';
import { enKids } from './kids.js';
import { compartirEnlace } from './compartir.js';
import { bloquear } from './bloqueados.js';
import * as nube from './nube.js';
import * as stats from './stats.js';

const NOMBRE = 24, NOTA = 500, ID = /^[a-z0-9-]{2,60}$/, UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, SECRETO = /^[0-9a-f]{32}$/;
const secreto = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const nombrar = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, NOMBRE).trim() : '';
const fallo = e => e?.status === 400 ? e.message : 'No se pudo. Revisa tu conexión';

/* ---------- datos: { id, clave, codigo, obra, yo, fin, otro: { nombre, va, leidos, fin } | null, notas, vistas: [caps], porEnviar: { cap: texto } } ---------- */
const todas = () => { const l = store.get('juntos', []); return Array.isArray(l) ? l : []; };
const guardar = l => store.set('juntos', l);
export const con = obra => todas().find(p => p.obra === obra) || null;
const cambiar = (id, d) => { guardar(todas().map(p => p.id === id ? { ...p, ...d } : p)); return todas().find(p => p.id === id) || null; };
const avisar = obra => dispatchEvent(new CustomEvent('paleer:juntos', { detail: obra }));
function quitar(id) { const p = todas().find(x => x.id === id); guardar(todas().filter(x => x.id !== id)); if (p) avisar(p.obra); }
const nuevas = p => p.notas.filter(n => !n.mia && !n.cerrada && !p.vistas.includes(n.cap));

/* Copia de seguridad: va la clave, para seguir la misma lectura en otro celular. Lo demás lo trae el servidor. */
export const paraCopia = () => todas().map(({ id, clave, codigo, obra, yo, vistas }) => ({ id, clave, codigo, obra, yo, vistas }));
export const limpiar = l => (Array.isArray(l) ? l : []).filter(p => UUID.test(p?.id) && SECRETO.test(p.clave) && ID.test(p.obra) && nombrar(p.yo)).slice(0, 60)
  .map(p => ({ id: p.id, clave: p.clave, codigo: SECRETO.test(p.codigo) ? p.codigo : '', obra: p.obra, yo: nombrar(p.yo), vistas: (Array.isArray(p.vistas) ? p.vistas : []).filter(Number.isInteger).slice(0, 1000), fin: false, otro: null, notas: [], porEnviar: {} }));
export function unir(l) { const aqui = new Set(todas().map(p => p.obra)); guardar([...todas(), ...l.filter(p => !aqui.has(p.obra) && aqui.add(p.obra))]); if (l.length) alDia(); }

/* ---------- hablar con el servidor ---------- */
const avance = it => {
  if (!it) return { p_va: null, p_leidos: [], p_fin: false };
  const caps = it.chapters || it.caps, leidos = caps.flatMap((c, i) => c.read || c.leido ? [i] : []);
  return { p_va: it.progress?.ch ?? 0, p_leidos: leidos, p_fin: !!it.terminado || leidos.length === caps.length };
};
/* Guarda lo que llegó. Devuelve la pareja como quedó, o null si ya no existe. */
function recibir(id, e) {
  const antes = todas().find(p => p.id === id); if (!antes) return null;
  if (!e) { quitar(id); return null; }
  const p = cambiar(id, { yo: e.yo, fin: e.fin, otro: e.otro, notas: e.notas, vistas: antes.vistas.filter(c => e.notas.some(n => n.cap === c && !n.mia)), sabe: Date.now() });
  if (e.fin && e.otro?.fin) stats.compartida('cat-' + p.obra, e.otro.nombre);
  if (JSON.stringify([antes.otro, antes.notas, antes.fin]) !== JSON.stringify([p.otro, p.notas, p.fin])) avisar(p.obra);
  return p;
}
/* De a una por obra: si llega otra mientras va una, se repite al final con lo más nuevo */
const yendo = new Map();
function sincronizar(obra, it) {
  const v = yendo.get(obra); if (v) { v.otra = true; v.it = it || v.it; return v.fin; }
  const x = { it }; yendo.set(obra, x);
  x.fin = (async () => {
    try {
      let p;
      do {
        x.otra = false; p = con(obra); if (!p) return null;
        const e = await nube.rpc('juntos_al_dia', { p_id: p.id, p_clave: p.clave, ...avance(x.it || await DB.item('cat-' + obra)) });
        p = recibir(p.id, e); if (!p) return null;
        for (const [cap, texto] of Object.entries(p.porEnviar || {})) p = await mandarNota(p, +cap, texto) || p;
      } while (x.otra);
      return p;
    } finally { yendo.delete(obra); }
  })();
  return x.fin;
}
async function mandarNota(p, cap, texto) {
  const soltar = () => { const a = con(p.obra); if (a && a.porEnviar?.[cap] === texto) { const { [cap]: _, ...resto } = a.porEnviar; cambiar(a.id, { porEnviar: resto }); } };
  try { const e = await nube.rpc('juntos_nota', { p_id: p.id, p_clave: p.clave, p_cap: cap, p_texto: texto }); soltar(); return recibir(p.id, e); }
  catch (e) { if (e.status === 400) soltar(); throw e; }
}

/* Los lectores avisan al abrir y al terminar un capítulo. Sin conexión no pasa nada: se pone al día después. */
export function abrio(it, ch) { if (toca(it)) sincronizar(it.obra, { ...it, progress: { ...it.progress, ch } }).catch(() => {}); }
export function termino(it) { if (toca(it)) sincronizar(it.obra, it).catch(() => {}); }
const toca = it => !!it.obra && !it.prueba && !enKids() && !!con(it.obra);

/* Al abrir la app o volver a ella: pone todas al día y cuenta lo más importante que pasó */
let ultima = 0;
export async function alDia(contar) {
  if (enKids() || !todas().length || !navigator.onLine) return; ultima = Date.now();
  let novedad = null;
  for (const a of todas()) {
    try {
      const p = await sincronizar(a.obra), n = p && a.sabe && noticia(a, p);
      if (!p) novedad ||= { t: a.otro ? `Ya no lees con ${a.otro.nombre}: esa lectura se cerró` : 'Venció una invitación para leer juntos' };
      else if (n) novedad = { t: n + '. Mira en Comunidad' };
    } catch {}
  }
  if (novedad) contar?.(novedad);
}
const noticia = (a, p) => !p.otro ? '' : !a.otro ? `${p.otro.nombre} aceptó leer contigo`
  : p.fin && p.otro.fin && !a.otro.fin ? `${p.otro.nombre} también terminó. ¡Comparten una estrella!`
  : nuevas(p).length > nuevas(a).length ? `${p.otro.nombre} te dejó una nota` : '';
export const tocaRevisar = () => Date.now() - ultima > 5 * 60000;

/* ---------- textos ---------- */
const capDe = (o, it) => c => (o?.episodios ? o.episodios[c]?.t : it?.caps?.[c]?.t) || 'Capítulo ' + (c + 1);
const totalDe = o => o?.episodios?.length || o?.capitulos || 1;
const vaEn = (p, cap) => { const o = p.otro; return o.fin ? `${o.nombre} ya la terminó` : !o.va && !o.leidos ? `${o.nombre} todavía no empieza` : `${o.nombre} va en: ${cap(o.va)}`; };
const enlace = codigo => 'https://leer.beltec.me/#/invitacion/' + codigo;
const enviarEnlace = (p, o) => compartirEnlace({ title: 'Leer juntos', text: `¿Leemos juntos «${o?.titulo || 'esta obra'}»? Es gratis y no hay que registrarse. Vemos por dónde va cada quien y nos dejamos notas:`, url: enlace(p.codigo), menu: 'Invitar a leer juntos', conTexto: true });
const legal = `<p class="meta jleg">La otra persona ve tu nombre, por dónde vas y tus notas. Nadie más. Es para mayores de 13 años. Al seguir aceptas los <a href="${TERMINOS}" target="_blank" rel="noopener">Términos</a> y la <a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a>.</p>`;
const campo = (auto = '') => `<label>¿Cómo te llamas?<input name="n" maxlength="${NOMBRE}" autocomplete="off" value="${esc(store.get('juntosNombre', '') || store.get('apodo', ''))}" placeholder="Tu nombre o un apodo" ${auto}></label><p class="ferr" role="alert"></p>`;

/* ---------- invitar ---------- */
function invitar(o) {
  const nueva = { id: uuid(), clave: secreto(), codigo: secreto() }; // si se corta la señal y reintenta, es la misma
  const m = openModal(`<h2>Leer juntos</h2><p class="meta">Invita a una persona a leer «${esc(o.titulo)}». Cada quien va a su ritmo y se dejan notas al final de los capítulos.</p>
    <form class="crform">${campo('autofocus')}${legal}<div class="row lfin"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Crear invitación</button></div></form>`);
  const f = m.querySelector('form'), ok = m.querySelector('[data-ok]'), err = m.querySelector('.ferr');
  m.querySelector('[data-c]').onclick = closeModal;
  f.onsubmit = async e => {
    e.preventDefault(); const yo = nombrar(f.n.value); if (ok.disabled) return;
    if (yo.length < 2) { err.textContent = 'Escribe un nombre de al menos 2 letras'; f.n.focus(); return; }
    ok.disabled = true; err.textContent = '';
    try {
      const est = await nube.rpc('juntos_crear', { p_id: nueva.id, p_clave: nueva.clave, p_codigo: nueva.codigo, p_obra: o.id, p_nombre: yo });
      store.set('juntosNombre', yo); entrar({ ...nueva, obra: o.id }, est);
      if (f.isConnected) listoParaEnviar(o);
    } catch (x) { err.textContent = fallo(x); ok.disabled = false; }
  };
}
function entrar(d, est) { guardar([...todas().filter(p => p.obra !== d.obra), { ...d, yo: est.yo, fin: false, otro: null, notas: [], vistas: [], porEnviar: {} }]); recibir(d.id, est); avisar(d.obra); sincronizar(d.obra).catch(() => {}); }
function listoParaEnviar(o) {
  const p = con(o.id);
  const m = openModal(`<div class="jlisto">${dibujo('leechuza', { vivo: true })}<h2>Ahora envíale el enlace</h2><p class="meta">Mándaselo solo a esa persona: sirve para una sola y vence en 7 días.</p>
    <div class="row"><button class="pri" data-env>${icono('compartir')} Enviar invitación</button><button class="ghost" data-c>Después</button></div></div>`);
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-env]').onclick = async () => { await enviarEnlace(p, o); if (m.querySelector('.jlisto')) closeModal(); };
}

/* En la ficha de una obra. En el modo sencillo solo sale si ya está leyendo con alguien. */
export function enFicha(caja, o, it) {
  const pintar = () => {
    const p = con(o.id);
    if (!p) { caja.innerHTML = sencillo() ? '' : `<button class="jpar" data-inv>${icono('dos')}<span><b>Leer juntos</b><small>Invita a alguien y déjense notas</small></span>${icono('siguiente')}</button>`; }
    else if (!p.otro) caja.innerHTML = `<div class="jpar"><i>${icono('dos')}</i><span><b>Invitación sin aceptar</b><small>Cuando abra tu enlace, empiezan</small></span><a class="btn" href="#/juntos/${esc(o.id)}">Ver</a></div>`;
    else { const n = nuevas(p).length; caja.innerHTML = `<a class="jpar on" href="#/juntos/${esc(o.id)}">${icono('dos')}<span><b>Leyendo con ${esc(p.otro.nombre)}</b><small>${esc(vaEn(p, capDe(o, it)))}${n ? ` · <em>${plural(n, 'nota nueva', 'notas nuevas')}</em>` : ''}</small></span>${icono('siguiente')}</a>`; }
    const b = caja.querySelector('[data-inv]'); if (b) b.onclick = () => invitar(o);
  };
  pintar(); alCambiar(caja, o.id, pintar);
  if (con(o.id)) sincronizar(o.id, it).catch(() => {});
}
function alCambiar(caja, obra, pintar) {
  const f = e => { if (!caja.isConnected) removeEventListener('paleer:juntos', f); else if (!obra || e.detail === obra) pintar(); };
  addEventListener('paleer:juntos', f);
}

/* ---------- notas al final de un capítulo (los dos lectores) ---------- */
const textoFin = (p, ch) => p.notas.some(n => n.cap === ch && !n.mia && !p.vistas.includes(ch)) ? `${p.otro.nombre} te dejó una nota` : p.notas.some(n => n.cap === ch) || p.porEnviar?.[ch] ? `Notas con ${p.otro.nombre}` : `Dejarle una nota a ${p.otro.nombre}`;
export function botonFin(it, ch) {
  const p = toca(it) && con(it.obra); if (!p?.otro) return '';
  const t = textoFin(p, ch);
  return `<button data-jfin="${ch}" data-jobra="${esc(it.obra)}" class="jfin${/te dejó/.test(t) ? ' hay' : ''}">${icono('dos')} <span>${esc(t)}</span></button>`;
}
addEventListener('paleer:juntos', e => document.querySelectorAll('[data-jfin]').forEach(b => {
  if (b.dataset.jobra !== e.detail) return;
  const p = con(e.detail); if (!p?.otro) { b.remove(); return; }
  const t = textoFin(p, +b.dataset.jfin); b.querySelector('span').textContent = t; b.classList.toggle('hay', /te dejó/.test(t));
}));
// en la captura: los lectores toman los toques para pasar la página
document.addEventListener('click', e => { const b = e.target.closest?.('[data-jfin]'); if (b) { e.stopPropagation(); e.preventDefault(); abrirNotas(b.dataset.jobra, +b.dataset.jfin); } }, true);

const suya = (p, n) => `<div class="cm jnota"><div class="cmh"><b>${esc(p.otro.nombre)}</b></div><p>${esc(n.texto)}</p></div>`;
export async function abrirNotas(obra, ch) {
  const it = await DB.item('cat-' + obra); let p = con(obra); if (!p?.otro) return;
  const cap = it?.chapters?.[ch]?.name || it?.caps?.[ch]?.t || 'Capítulo ' + (ch + 1);
  const box = openSheet(`<h3>Notas con ${esc(p.otro.nombre)}</h3><p class="meta" style="margin-top:-6px">${esc(cap)}</p><div data-suya aria-live="polite"></div>
    <form class="cmf"><textarea maxlength="${NOTA}" rows="3" aria-label="Tu nota para ${esc(p.otro.nombre)}" placeholder="¿Qué te pareció este capítulo?"></textarea>
    <div class="row" style="justify-content:space-between"><button type="button" class="ghost" data-b>Borrar mi nota</button><button class="pri" data-ok>Guardar nota</button></div><p class="meta" data-aviso style="font-size:14px;margin:0"></p></form>`);
  const f = box.querySelector('form'), tx = f.querySelector('textarea'), ok = f.querySelector('[data-ok]'), borrar = f.querySelector('[data-b]'), clave = `juntosBorrador-${obra}-${ch}`;
  let escrito = false;
  const pintar = () => {
    if (!f.isConnected) { removeEventListener('paleer:juntos', pintar); return; }
    p = con(obra); if (!p?.otro) { closeSheet(); return; }
    const n = p.notas.find(x => x.cap === ch && !x.mia), mia = p.notas.find(x => x.cap === ch && x.mia), espera = p.porEnviar?.[ch];
    box.querySelector('[data-suya]').innerHTML = !n ? '' : n.cerrada ? `<p class="cm">${esc(p.otro.nombre)} te dejó una nota. Se abre cuando haya internet.</p>` : suya(p, n);
    if (n && !n.cerrada && !p.vistas.includes(ch)) { p = cambiar(p.id, { vistas: [...p.vistas, ch] }); setTimeout(() => avisar(obra)); }
    if (!escrito) tx.value = store.get(clave, '') || espera || mia?.texto || '';
    borrar.hidden = !mia && !espera; ok.textContent = mia || espera ? 'Cambiar nota' : 'Guardar nota';
    box.querySelector('[data-aviso]').textContent = espera ? 'Tu nota se envía sola cuando haya internet.' : mia?.abierta ? `${p.otro.nombre} ya puede leerla.` : `${p.otro.nombre} la verá cuando termine este capítulo.`;
  };
  addEventListener('paleer:juntos', pintar); pintar();
  sincronizar(obra, it).then(pintar, () => {});
  tx.oninput = () => { escrito = true; store.set(clave, tx.value); };
  const mandar = async texto => {
    ok.disabled = borrar.disabled = true;
    try {
      await sincronizar(obra, await DB.item('cat-' + obra)); // el servidor tiene que saber que ya terminé el capítulo
      await mandarNota(con(obra) || p, ch, texto); store.set(clave, ''); escrito = false;
      toast(texto ? `Nota guardada para ${p.otro.nombre}` : 'Nota borrada'); if (texto) { closeSheet(); return; }
    } catch (e) {
      if (e.status === 400) toast(e.message);
      else if (texto) { const a = con(obra); if (a) { cambiar(a.id, { porEnviar: { ...a.porEnviar, [ch]: texto } }); store.set(clave, ''); avisar(obra); } toast('Sin conexión. Se envía sola cuando vuelva'); if (a) { closeSheet(); return; } }
      else toast(fallo(e));
    }
    ok.disabled = borrar.disabled = false; pintar();
  };
  f.onsubmit = e => {
    e.preventDefault(); const t = tx.value.trim(); if (!t || ok.disabled) return;
    if (/https?:\/\/|www\.|\.(com|net|org|app)\b/i.test(t)) { toast('Las notas no pueden llevar enlaces'); return; }
    mandar(t);
  };
  borrar.onclick = () => {
    if (!borrar.dataset.seguro) { borrar.dataset.seguro = 1; borrar.textContent = '¿Borrarla?'; return; }
    delete borrar.dataset.seguro; borrar.textContent = 'Borrar mi nota';
    const a = con(obra); if (a?.porEnviar?.[ch]) { const { [ch]: _, ...r } = a.porEnviar; cambiar(a.id, { porEnviar: r }); }
    mandar('');
  };
}

/* ---------- pantallas ---------- */
const PASOS = `<ol class="jpasos"><li><b>Invita</b><span>En la ficha de una obra toca «Leer juntos» y manda el enlace.</span></li><li><b>Lean</b><span>Cada quien a su ritmo. Ven por dónde va el otro.</span></li><li><b>Déjense notas</b><span>Se abren cuando el otro termina ese capítulo, así nadie adelanta nada.</span></li></ol>`;
/* La fila de Comunidad */
export function resumen() {
  const l = todas().filter(p => p.otro), n = l.reduce((a, p) => a + nuevas(p).length, 0);
  return n ? plural(n, 'nota nueva', 'notas nuevas') : l.length === 1 ? `Con ${l[0].otro.nombre}` : l.length ? plural(l.length, 'lectura') + ' con alguien' : 'Una obra, dos personas y notas';
}
export function vJuntos(view, catalogo) {
  const pintar = () => {
    if (location.hash !== '#/juntos') return;
    const l = todas();
    view.innerHTML = `<div class="wrap vlis"><button class="back" data-back>← Comunidad</button><h1>Leer juntos</h1>
      ${l.length ? `<div class="jlis">${l.map(p => { const o = catalogo.obras.find(x => x.id === p.obra), n = nuevas(p).length; return `<a class="escf" href="#/juntos/${esc(p.obra)}"><i class="cover">${o ? `<img src="${esc(mini(o.portada))}" alt="">` : ''}</i><span><b>${esc(o?.titulo || 'Una obra que ya no está')}</b><small>${p.otro ? 'Con ' + esc(p.otro.nombre) : 'Invitación sin aceptar'}${n ? ` · <em>${plural(n, 'nota nueva', 'notas nuevas')}</em>` : ''}</small></span>${icono('siguiente')}</a>`; }).join('')}</div>`
        : `<div class="nada">${dibujo('leechuza', { cls: 'pjg' })}<h2>Lee con alguien</h2><p class="meta">Tu pareja, tu mejor amiga, tu papá. Aunque estén lejos.</p></div>`}
      ${PASOS}<a class="btn${l.length ? '' : ' pri'}" href="#/explorar">Buscar qué leer</a></div>`;
    view.querySelector('[data-back]').onclick = () => location.hash = '#/comunidad';
  };
  pintar(); alCambiar(view, null, pintar); alDia();
}

/* Una lectura con alguien. Devuelve false si no hay. */
export async function vPareja(view, catalogo, obra, leer) {
  if (!con(obra)) return false;
  const aqui = location.hash, o = catalogo.obras.find(x => x.id === obra), it = await DB.item('cat-' + obra), cap = capDe(o, it), total = totalDe(o);
  const barra = (nombre, donde, leidos, fin) => `<div class="jva"><b>${esc(nombre)}</b><small>${esc(donde)}</small><div class="pbar"><i style="width:${fin ? 100 : Math.min(100, Math.round(leidos / total * 100))}%"></i></div></div>`;
  const pintar = () => {
    if (location.hash !== aqui) return;
    const p = con(obra); if (!p) { toast('Esta lectura juntos ya terminó'); location.replace('#/juntos'); return; }
    const mio = avance(it), va = !it?.progress?.started ? 'Todavía no empiezas' : p.fin ? 'Ya la terminaste' : 'Vas en: ' + cap(it.progress.ch), caps = [...new Set(p.notas.map(n => n.cap))].sort((a, b) => a - b);
    view.innerHTML = `<div class="wrap vlis jver"><button class="back" data-back>← Volver</button>
      <div class="jcab">${o ? `<a class="cover" href="#/obra/${esc(obra)}"><img src="${esc(mini(o.portada))}" alt="Ver la ficha de ${esc(o.titulo)}"></a>` : ''}<div><p class="kind">${p.otro ? 'Leyendo con ' + esc(p.otro.nombre) : 'Leer juntos'}</p><h1>${esc(o?.titulo || 'Una obra que ya no está')}</h1></div></div>
      ${!p.otro ? `<section class="setsec"><h3>Falta que acepte</h3><p class="meta">Mándale el enlace a la persona con la que quieres leer. Sirve para una sola y vence a los 7 días de crearlo.</p>${p.codigo ? `<button class="pri" data-env>${icono('compartir')} Enviar invitación</button>` : ''}</section>`
        : `<section class="setsec jvan">${barra('Tú', va, mio.p_leidos.length, p.fin)}${barra(p.otro.nombre, vaEn(p, cap).replace(p.otro.nombre + ' ', '').replace(/^./, c => c.toUpperCase()), p.otro.leidos, p.otro.fin)}</section>
        ${p.fin && p.otro.fin ? `<a class="jpar on jest" href="#/cielo/${esc(obra)}">${icono('estrella')}<span><b>Tienen una estrella juntos</b><small>Mírala en tu cielo</small></span>${icono('siguiente')}</a>` : ''}`}
      ${o && !p.fin ? `<button class="${p.otro ? 'pri' : ''}" data-leer>${it?.progress?.started ? 'Seguir leyendo' : 'Empezar a leer'}</button>` : ''}
      ${!p.otro ? '' : `<section class="fsec"><h2>Notas</h2>${caps.length ? caps.map(c => { const s = p.notas.find(n => n.cap === c && !n.mia), m = p.notas.find(n => n.cap === c && n.mia); return `<div class="jcap"><h3>${esc(cap(c))}</h3>${!s ? '' : s.cerrada ? `<p class="cm jcer">${icono('candado')} ${esc(p.otro.nombre)} te dejó una nota. Se abre cuando termines este capítulo.</p>` : suya(p, s)}${m ? `<div class="cm"><div class="cmh"><b>Tú</b><small>${m.abierta ? 'Ya puede leerla' : 'La verá cuando llegue aquí'}</small></div><p>${esc(m.texto)}</p></div>` : ''}${(m || s && !s.cerrada) ? `<button class="ghost" data-nota="${c}">${m ? 'Cambiar mi nota' : 'Responder'}</button>` : ''}</div>`; }).join('') : `<p class="meta">Todavía no hay. Al terminar un capítulo puedes dejarle una a ${esc(p.otro.nombre)}.</p>`}</section>`}
      <div class="jfuera"><button class="ghost" data-salir>${p.otro ? 'Dejar de leer juntos' : 'Cancelar la invitación'}</button>${p.otro ? '<button class="ghost" data-bloq>Bloquear</button><button class="ghost" data-rep>Reportar</button>' : ''}</div></div>`;
    const q = s => view.querySelector(s);
    q('[data-back]').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/juntos');
    q('[data-env]')?.addEventListener('click', () => enviarEnlace(p, o));
    q('[data-leer]')?.addEventListener('click', () => leer(obra));
    view.querySelectorAll('[data-nota]').forEach(b => b.onclick = () => abrirNotas(obra, +b.dataset.nota));
    q('[data-salir]').onclick = () => salir(p); q('[data-bloq]')?.addEventListener('click', () => salir(p, true)); q('[data-rep]')?.addEventListener('click', () => reportar(p));
    // las que ya se ven aquí quedan leídas; «nuevas» se cuenta en las otras pantallas
    if (nuevas(p).length) cambiar(p.id, { vistas: [...p.vistas, ...nuevas(p).map(n => n.cap)] });
  };
  pintar(); alCambiar(view, obra, pintar); sincronizar(obra, it).catch(() => {});
  return true;
}

function salir(p, bloqueando) {
  const quien = esc(p.otro?.nombre || '');
  const m = openModal(`<h2>${bloqueando ? `¿Bloquear a ${quien}?` : p.otro ? '¿Dejar de leer juntos?' : '¿Cancelar la invitación?'}</h2>
    <p class="meta">${p.otro ? `Se borran las notas de los dos y ${quien} ya no verá por dónde vas.${bloqueando ? ' Tampoco podrá volver a leer contigo. No le avisamos que lo hiciste, y lo puedes deshacer en Perfil.' : ''} No se puede recuperar.` : 'El enlace deja de servir.'} Tu avance en la obra sigue igual.</p>
    <p class="ferr" role="alert"></p><div class="row lfin"><button data-c>Volver</button><button class="pri" data-ok>${bloqueando ? 'Sí, bloquear' : p.otro ? 'Sí, salir' : 'Sí, cancelar'}</button></div>`);
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('[data-ok]').onclick = async e => {
    e.target.disabled = true;
    try { await fuera(p, bloqueando); closeModal(); toast(bloqueando ? `Bloqueaste a ${p.otro.nombre}` : 'Listo'); irse(p); }
    catch (x) { e.target.disabled = false; m.querySelector('.ferr').textContent = fallo(x); }
  };
}
const irse = p => { if (location.hash === '#/juntos/' + p.obra) location.replace('#/juntos'); };
async function fuera(p, bloqueando) {
  const b = await nube.rpc(bloqueando ? 'juntos_bloquear' : 'juntos_salir', { p_id: p.id, p_clave: p.clave });
  if (bloqueando && b) bloquear(b, p.otro.nombre, true);
  quitar(p.id);
}
export const desbloquear = id => nube.rpc('juntos_desbloquear', { p_bloqueo: id });
function reportar(p) {
  const m = openModal(`<h2>Reportar a ${esc(p.otro.nombre)}</h2><p class="meta">Nos llegan su nombre y las notas suyas que ya puedes leer. No le avisamos.</p>
    <form class="crform"><label>¿Qué pasó?<textarea name="t" rows="3" maxlength="1000" autofocus></textarea></label>
    <label class="crok"><input type="checkbox" name="b" checked> Bloquear también a ${esc(p.otro.nombre)}</label><p class="ferr" role="alert"></p>
    <div class="row lfin"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Enviar</button></div></form>`, { cls: 'opbox' });
  const f = m.querySelector('form'), ok = m.querySelector('[data-ok]'); let enviado = false;
  m.querySelector('[data-c]').onclick = closeModal;
  f.onsubmit = async e => {
    e.preventDefault(); if (ok.disabled) return; ok.disabled = true;
    try {
      if (!enviado) await nube.rpc('juntos_reportar', { p_id: p.id, p_clave: p.clave, p_texto: f.t.value }); enviado = true;
      if (f.b.checked) await fuera(p, true);
      closeModal(); toast('Gracias, lo vamos a revisar'); if (!con(p.obra)) irse(p);
    } catch (x) { ok.disabled = false; f.querySelector('.ferr').textContent = fallo(x); }
  };
}

/* El enlace que recibe la otra persona */
export async function vInvitacion(view, catalogo, codigo) {
  const aqui = location.hash, mia = todas().find(p => p.codigo && p.codigo === codigo);
  if (mia) { location.replace('#/juntos/' + mia.obra); return; }
  const mal = (t, d) => { view.innerHTML = `<div class="wrap soon">${dibujo('leechuza', { cls: 'pjg' })}<h1>${t}</h1><p>${d}</p><a href="#/explorar"><button class="pri">Ir a Explorar</button></a></div>`; };
  const vencio = () => mal('Este enlace ya no sirve', 'Venció, ya lo usó alguien o lo cancelaron. Pídele otro a quien te lo mandó.');
  if (!SECRETO.test(codigo)) return vencio();
  view.innerHTML = '<div class="wrap soon"><p class="meta" role="status">Abriendo la invitación…</p></div>';
  const claves = store.get('juntosClaves', {}), clave = claves[codigo] || secreto(); // si acepta y se corta la señal, al reintentar entra con la misma
  let i;
  try { i = await nube.rpc('juntos_invitacion', { p_codigo: codigo }); }
  catch { if (location.hash === aqui) { mal('No se pudo abrir', 'Revisa tu conexión e intenta otra vez.'); view.querySelector('button').textContent = 'Reintentar'; view.querySelector('a').onclick = e => { e.preventDefault(); vInvitacion(view, catalogo, codigo); }; } return; }
  if (location.hash !== aqui) return;
  if (!i && claves[codigo]) { try { const r = await nube.rpc('juntos_unirse', { p_codigo: codigo, p_clave: clave, p_nombre: store.get('juntosNombre', '') || 'Lector' }); if (r) return dentro(r); } catch {} }
  if (!i) return vencio();
  const o = catalogo.obras.find(x => x.id === i.obra);
  if (!o) return mal('No encontramos esa obra', 'Puede que ya no esté en el catálogo.');
  if (con(o.id)) { mal(`Ya lees «${esc(o.titulo)}» con alguien`, `Para leerla con ${esc(i.nombre)}, primero deja esa lectura.`); const a = view.querySelector('a'); a.href = '#/juntos/' + o.id; a.firstChild.textContent = 'Verla'; return; }
  view.innerHTML = `<div class="wrap jinv"><div class="cover"><img src="${esc(o.portada)}" alt="Portada de ${esc(o.titulo)}"></div><div><p class="kind">${esc(i.nombre)} te invita a leer juntos</p><h1>${esc(o.titulo)}</h1><p class="meta">${esc(o.autor)}. Gratis y sin registrarte.</p>
    <p>Cada quien lee a su ritmo. Verán por dónde va el otro y podrán dejarse notas al final de los capítulos.</p>
    <form class="crform">${campo()}<button class="pri" data-ok>Leer con ${esc(i.nombre)}</button>${legal}</form></div></div>`;
  const f = view.querySelector('form'), ok = f.querySelector('[data-ok]'), err = f.querySelector('.ferr');
  f.onsubmit = async e => {
    e.preventDefault(); const yo = nombrar(f.n.value); if (ok.disabled) return;
    if (yo.length < 2) { err.textContent = 'Escribe un nombre de al menos 2 letras'; f.n.focus(); return; }
    ok.disabled = true; err.textContent = ''; store.set('juntosNombre', yo); store.set('juntosClaves', { ...store.get('juntosClaves', {}), [codigo]: clave });
    try { const r = await nube.rpc('juntos_unirse', { p_codigo: codigo, p_clave: clave, p_nombre: yo }); r ? dentro(r) : vencio(); }
    catch (x) { err.textContent = fallo(x); ok.disabled = false; }
  };
  function dentro(r) {
    entrar({ id: r.id, clave, codigo, obra: r.estado.obra }, r.estado);
    const { [codigo]: _, ...resto } = store.get('juntosClaves', {}); store.set('juntosClaves', resto);
    store.set('tour', 1); toast(`¡Listo! Ya leen juntos`); if (location.hash === aqui) location.replace('#/juntos/' + r.estado.obra);
  }
}

/* «Borrar todos mis datos»: también lo que está en el servidor, si hay conexión */
export async function borrarTodo() { await Promise.race([Promise.allSettled(todas().map(p => nube.rpc('juntos_salir', { p_id: p.id, p_clave: p.clave }))), new Promise(r => setTimeout(r, 6000))]); }
