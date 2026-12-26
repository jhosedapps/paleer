/* Panel de administrador (#/revisar): leer lo que mandan los creadores y aprobarlo, pedir cambios o rechazarlo.
   La página no protege nada, y no hace falta: todo lo comprueba el servidor (herramientas/creadores.sql). Sin haber entrado
   con la clave en este celular, sus funciones no devuelven ni cambian nada. */
import { $, $$, esc, plural, toast, store, openModal, closeModal } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import * as nube from './nube.js';
import { previa } from './historias.js';
import { mesDe, mil, pintarNumeros } from './lecturas.js';

let view, lectores, mes = null, datos = null, problemas = null, parejas = null, resueltos = false, filtro = 'pendiente', urls = [], vez = 0;
export const usarLectores = l => { lectores = l; };
export const revisa = () => store.get('revisor', false);
const ESPACIO = 1e9;
const fecha = f => f ? new Date(f).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const fallo = e => toast(e?.status ? e.message : 'No se pudo. Revisa tu conexión');
const foto = async (h, n) => { const u = URL.createObjectURL(await nube.bajarImagen(h, n)); urls.push(u); return u; };
const MOTIVO = { copia: 'Derechos de autor', indebido: 'Contenido indebido', otro: 'Otro motivo' };

export async function vRevisar(v, [id, ...mas] = []) {
  view = v; const yo = ++vez; urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
  if (!revisa()) return vEntrar();
  if (!view.querySelector('.est1')) view.innerHTML = `<div class="wrap esc"><p class="meta" style="padding:40px 0">Cargando…</p></div>`;
  try {
    if (id === 'estudio') { const m = await import('./estudio.js'); if (yo === vez) await m.vEstudio(v, mas); return; }
    if (id === 'lectores') { const n = await nube.rpc('rev_numeros', { p_mes: mes }); if (yo === vez) vNumeros(n); }
    else if (id === 'problemas') { problemas = await nube.rpc('rev_problemas'); if (yo === vez) vProblemas(); }
    else if (id === 'juntos') { parejas = await nube.rpc('rev_juntos'); if (yo === vez) vParejas(); }
    else if (id) { const h = await nube.rpc('rev_historia', { p_id: id }); if (yo === vez) h ? await vFicha(h, yo) : location.replace('#/revisar'); }
    else { [datos, problemas, parejas] = await Promise.all([nube.rpc('rev_lista'), nube.rpc('rev_problemas'), nube.rpc('rev_juntos')]); if (yo === vez) { vLista(); limpiar(); } }
  } catch (e) {
    if (yo !== vez) return; console.error(e);
    if (e.status === 401 || e.status === 403) { store.set('revisor', false); return vEntrar(); } // la cuenta de este celular cambió
    view.innerHTML = `<div class="wrap soon">${dibujo('leechuza', { cls: 'pjg' })}<h1>No se pudo cargar</h1><p>Revisa tu conexión.</p><button class="pri" data-r>Reintentar</button></div>`;
    view.querySelector('[data-r]').onclick = () => vRevisar(v, [id, ...mas]);
  }
}
function vEntrar() {
  view.innerHTML = `<div class="wrap esc escen">${icono('escudo')}<h1>Panel de administrador</h1><p class="meta">Escribe tu clave. Solo la pide una vez en cada celular.</p>
    <form><input id="rCla" type="password" autocomplete="current-password" autocapitalize="characters" spellcheck="false" aria-label="Clave" maxlength="80"><p class="ferr" role="alert"></p><button class="pri">Entrar</button></form></div>`;
  view.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const b = view.querySelector('button.pri'), err = view.querySelector('.ferr'); if (b.disabled) return; b.disabled = true; err.textContent = '';
    try {
      if (await nube.rpc('entrar_revisor', { p_clave: $('#rCla').value.toUpperCase().replace(/[^A-Z0-9]/g, '') })) { store.set('revisor', true); vRevisar(view); return; }
      err.textContent = 'Esa clave no es. Revísala e intenta otra vez.';
    } catch { err.textContent = 'No se pudo entrar. Revisa tu conexión.'; }
    b.disabled = false;
  };
}

/* ---------- lo que llegó ---------- */
const FILTROS = [['pendiente', 'Por revisar'], ['publicada', 'Publicadas'], ['otras', 'Otras']];
const grupo = h => h.estado === 'pendiente' ? 'pendiente' : h.publicada ? 'publicada' : 'otras';
const ESTADO = { subiendo: 'La está cambiando', pendiente: 'Por revisar', cambios: 'Esperando cambios', aprobada: 'Publicada', rechazada: 'Rechazada', retirada: 'Retirada' };
function vLista() {
  const de = f => datos.historias.filter(h => grupo(h) === f), l = de(filtro), mb = datos.espacio / 1e6, pct = Math.min(100, datos.espacio / ESPACIO * 100);
  if (filtro !== 'pendiente') l.reverse();
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Perfil</button><h1>Panel de administrador</h1>
    ${datos.reportes.length ? `<section class="escav cambios"><b>${plural(datos.reportes.length, 'reporte')} de lectores</b>${datos.reportes.map(r => `<div class="revr" data-r="${r.id}"><p><a href="#/obra/${esc(r.obra)}">${esc(r.titulo)}</a>: ${MOTIVO[r.motivo]}${r.texto ? `. «${esc(r.texto)}»` : ''}</p><div class="row"><button data-ver="${esc(r.historia)}">Abrir</button><button class="ghost" data-listo>Ya lo revisé</button></div></div>`).join('')}</section>` : ''}
    <a class="escf revn" href="#/revisar/problemas">${icono('aviso')}<span><b>Problemas que contaron</b><small>${abiertos().length ? abiertos().length + ' por resolver' : 'Nada por resolver'}</small></span>${icono('siguiente')}</a>
    ${parejas.length ? `<a class="escf revn" href="#/revisar/juntos">${icono('dos')}<span><b>Reportes de «Leer juntos»</b><small>${parejas.some(p => !p.resuelto) ? parejas.filter(p => !p.resuelto).length + ' por revisar' : 'Nada por revisar'}</small></span>${icono('siguiente')}</a>` : ''}
    <a class="escf revn" href="#/revisar/lectores">${icono('ojo')}<span><b>Lectores por obra</b><small>Personas, capítulos leídos y anuncios</small></span>${icono('siguiente')}</a>
    <a class="escf revn" href="#/revisar/estudio">${icono('micro')}<span><b>Estudio de grabación</b><small>Graba los cuentos con tu voz</small></span>${icono('siguiente')}</a>
    <div class="filt" id="rf">${FILTROS.map(([k, t]) => `<button data-f="${k}" class="${k === filtro ? 'on' : ''}">${t} · ${de(k).length}</button>`).join('')}</div>
    ${l.length ? `<div class="escl">${l.map(h => { const d = h.datos; return `<a class="escf" href="#/revisar/${h.id}"><i class="cover" data-cov="${h.id}"><span class="ph">${esc((d.titulo || '?')[0])}</span></i><span><b>${esc(d.titulo)}</b><small>${esc(d.nombre || '')}${d.clase ? ' · ' + esc(d.clase) : ''}${h.caps ? ' · ' + plural(h.caps, 'capítulo') : ''}</small><small>${h.estado === 'pendiente' ? `Llegó el ${fecha(h.enviada)}${h.publicada ? ' · <em>actualización</em>' : ''}` : ESTADO[h.estado]}</small></span>${icono('siguiente')}</a>`; }).join('')}</div>`
      : `<div class="nada">${dibujo('leechuza', { pose: filtro === 'pendiente' ? 'dormida' : '', cls: 'pjg' })}<p class="meta">${filtro === 'pendiente' ? 'No hay nada por revisar.' : 'Nada por aquí todavía.'}</p></div>`}
    <section class="setsec"><h3>Espacio gratis</h3><div class="pbar"><i style="width:${Math.max(1, pct)}%"></i></div><p class="meta" style="margin:10px 0 0">${mb < 10 ? mb.toFixed(1).replace('.', ',') : Math.round(mb)} MB de 1.000 MB.${pct > 75 ? ' Queda poco: conviene mover los cómics a otro lugar antes de aprobar más.' : ''}</p></section>
    <button class="ghost" data-salir>Salir del panel en este celular</button></div>`;
  view.querySelector('[data-volver]').onclick = () => { location.hash = '#/perfil'; };
  $('#rf').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; vLista(); } };
  view.querySelector('[data-salir]').onclick = async () => { try { await nube.rpc('salir_revisor'); store.set('revisor', false); location.hash = '#/perfil'; } catch (e) { fallo(e); } };
  $$('.revr', view).forEach(r => {
    r.querySelector('[data-ver]').onclick = e => { location.hash = '#/revisar/' + e.target.dataset.ver; };
    r.querySelector('[data-listo]').onclick = async () => { try { await nube.rpc('rev_cerrar_reporte', { p_id: +r.dataset.r }); datos.reportes = datos.reportes.filter(x => x.id !== +r.dataset.r); vLista(); } catch (e) { fallo(e); } };
  });
  for (const h of l) if (h.datos.portada || h.fichaPub) poner(view.querySelector(`[data-cov="${h.id}"]`), h);
}
async function poner(c, h) {
  const im = document.createElement('img'); im.alt = '';
  try { im.src = h.datos.portada ? await foto(h.id, h.datos.portada) : nube.urlPortada(h.fichaPub.portada); await im.decode(); c?.replaceChildren(im); } catch {}
}
/* Borra las imágenes que ya no usa ninguna historia, para no llenar el espacio gratis */
async function limpiar() {
  try { const s = await nube.rpc('rev_sobrantes'); await nube.borrarImagenes('historias', s.historias); await nube.borrarImagenes('portadas', s.portadas); } catch (e) { console.warn('limpiar', e); }
}

/* ---------- una historia ---------- */
const dur = c => c.paginas ? plural(c.paginas.length, 'página') : plural((c.texto.match(/\S+/g) || []).length, 'palabra');
async function vFicha(h, yo) {
  const d = h.datos, pend = h.estado === 'pendiente', visto = store.get('rev-' + h.id, null), leidos = new Set(visto?.v === h.version ? visto.l : []);
  const publica = datos?.historias.find(x => x.id === h.id)?.publicada ?? (h.estado === 'aprobada' ? h.version : null);
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Panel</button>
    <div class="escd"><div><i class="cover escp" data-cov><span class="ph">${esc(d.titulo)}</span></i></div><div class="escc">
      <span class="est ${pend ? 'ojo' : h.estado === 'aprobada' ? 'ok' : ''}">${ESTADO[h.estado]}</span><h1>${esc(d.titulo)}</h1>
      <p class="meta" style="margin:0">${[d.clase, d.publico === '13' ? 'Mayores de 13' : d.publico && 'Todo público', ...(d.generos || [])].filter(Boolean).map(esc).join(' · ')}</p>
      ${d.sinopsis ? `<p style="margin:0">${esc(d.sinopsis)}</p>` : ''}
      <dl class="revd"><dt>Firma</dt><dd>${esc(d.nombre)}${d.pais ? ', ' + esc(d.pais) : ''}</dd>${d.contacto ? `<dt>Correo</dt><dd><a href="mailto:${esc(d.contacto)}">${esc(d.contacto)}</a></dd>` : ''}${d.bio ? `<dt>Sobre su autor</dt><dd>${esc(d.bio)}</dd>` : ''}${d.enlace ? `<dt>Redes</dt><dd><a href="${esc(d.enlace)}" target="_blank" rel="noopener noreferrer">${esc(d.enlace)}</a></dd>` : ''}${d.llave ? `<dt>Llave Bre-B</dt><dd>${esc(d.llave)}</dd>` : ''}<dt>Llegó</dt><dd>${fecha(h.enviada)}</dd>${h.acuerdo ? `<dt>Acuerdo</dt><dd>${h.acuerdo.terminado ? 'Terminado. Lo había aceptado' : 'Aceptado por'} <b>${esc(h.acuerdo.nombre)}</b> (${esc(h.acuerdo.correo)}) el ${fecha(h.acuerdo.aceptado)}, versión ${h.acuerdo.version}</dd>` : ''}</dl></div></div>
    ${h.obra ? '<section class="setsec numeros" id="rNu" hidden></section>' : ''}
    ${h.nota ? `<section class="escav"><b>Lo último que le dijiste</b><blockquote>${esc(h.nota)}</blockquote></section>` : ''}
    ${h.capitulos.length ? `<div class="sh"><h2>Léela</h2><small class="meta" id="rLe"></small></div><ul class="esccaps" id="rc">${h.capitulos.map((c, i) => `<li><button data-i="${i}" class="revc"><b>${esc(c.t)}</b><small>${dur(c)}</small></button></li>`).join('')}</ul>` : ''}
    ${pend ? `<details class="setsec"><summary><b>Antes de aprobar, mira que…</b></summary><ul class="crreq"><li>Busca el título o una frase en Google: no debe ser copia de otra obra.</li><li>Si es cómic, que los dibujos sean suyos y no un escaneo ni un manga conocido.</li><li>Nada que sexualice a menores, sin excepción, ni romances entre menores y adultos. Sin sexo explícito.</li><li>Que la edad que eligió tenga sentido.</li></ul></details>
      <div class="escfin rev3"><button data-d="cambios">${icono('lapiz')} Pedir cambios</button><button data-d="rechazada">${icono('cerrar')} Rechazar</button><button class="pri" data-d="aprobada">${icono('check')} Aprobar y publicar</button></div>` : ''}
    ${publica ? `<div class="row escz"><a href="#/obra/${esc(h.obra)}"><button>Verla publicada</button></a><button class="del" data-d="retirada">Quitar de Pa'leer</button></div>` : ''}</div>`;
  const marcar = () => { if ($('#rLe')) $('#rLe').textContent = `Abriste ${leidos.size} de ${h.capitulos.length}`; $$('.revc', view).forEach((b, i) => b.classList.toggle('rd', leidos.has(i))); };
  marcar();
  view.querySelector('[data-volver]').onclick = () => { location.hash = '#/revisar'; };
  $('#rc')?.addEventListener('click', async e => {
    const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i;
    try { await previa({ ...d, caps: h.capitulos }, i, n => nube.bajarImagen(h.id, n), lectores); leidos.add(i); store.set('rev-' + h.id, { v: h.version, l: [...leidos] }); marcar(); } catch (x) { fallo(x); }
  });
  $$('[data-d]', view).forEach(b => b.onclick = () => decidir(h, b.dataset.d, leidos));
  if (d.portada) { const c = view.querySelector('[data-cov]'); poner(c, h); }
  if (h.obra) nube.rpc('rev_obra', { p_obra: h.obra }).then(n => { if (yo === vez) pintarNumeros($('#rNu'), n); }).catch(e => console.warn('lectores', e));
}

/* ---------- lectores (js/lecturas.js avisa y la base cuenta) ---------- */
const COMO = `<details class="setsec"><summary><b>Qué se cuenta</b></summary><ul class="crreq"><li><b>Lectores:</b> celulares o navegadores distintos que pasaron 10 segundos o más en un capítulo.</li><li><b>Capítulos leídos:</b> los que alguien leyó hasta el final. Cada persona cuenta una vez por capítulo al mes.</li><li><b>Anuncios:</b> los que salieron al pasar de un capítulo a otro. Solo salen en la app de Android.</li><li>No cuentan las lecturas del autor desde el celular con que la envió, ni las tuyas. Si alguien lee en dos celulares, cuenta como dos.</li></ul></details>`;
function vNumeros(n) {
  const l = n.obras;
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Panel</button><h1>Lectores por obra</h1>
    <label class="revm">Mes <select>${n.meses.map(m => `<option value="${m}" ${m === n.mes ? 'selected' : ''}>${mesDe(m)}</option>`).join('')}</select></label>
    ${l.length ? `<div class="escl">${l.map(o => `<a class="escf revo" href="#/revisar/${o.historia}"><span><b>${esc(o.titulo)}</b><small>${esc(o.autor)}${o.publicada ? '' : ' · retirada'}</small></span>${icono('siguiente')}
        <dl>${[['Lectores', o.lectores, o.lectoresTotal], ['Capítulos leídos', o.leidos, o.leidosTotal], ['Anuncios', o.anuncios, o.anunciosTotal]].map(([t, a, b]) => `<div><dt>${t}</dt><dd>${mil(a)}</dd><small>${mil(b)} en total</small></div>`).join('')}</dl></a>`).join('')}</div>`
      : `<div class="nada">${dibujo('leechuza', { pose: 'dormida', cls: 'pjg' })}<p class="meta">Aquí salen las obras de creadores cuando publiques la primera.</p></div>`}${COMO}</div>`;
  view.querySelector('[data-volver]').onclick = () => { location.hash = '#/revisar'; };
  view.querySelector('select').onchange = e => { mes = e.target.value; vRevisar(view, ['lectores']); };
}

/* ---------- «Contar un problema» (js/problema.js) ---------- */
const abiertos = () => (problemas || []).filter(p => !p.resuelto);
function vProblemas() {
  const l = resueltos ? problemas.filter(p => p.resuelto) : abiertos(), correo = c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Panel</button><h1>Problemas que contaron</h1>
    <div class="filt">${[[false, 'Por resolver', abiertos().length], [true, 'Resueltos', problemas.length - abiertos().length]].map(([k, t, n]) => `<button data-f="${k ? 1 : ''}" class="${k === resueltos ? 'on' : ''}">${t} · ${n}</button>`).join('')}</div>
    ${l.length ? l.map(p => `<section class="setsec prob" data-id="${esc(p.id)}"><small class="meta">${fecha(p.creado)}</small><p>${esc(p.texto)}</p>
        ${p.contacto ? `<p class="meta">De: ${correo(p.contacto) ? `<a href="mailto:${esc(encodeURIComponent(p.contacto))}">${esc(p.contacto)}</a>` : esc(p.contacto)}</p>` : ''}
        <dl class="prd">${p.datos['Dónde'] ? `<dt>Dónde</dt><dd>${esc(p.datos['Dónde'])}</dd>` : ''}</dl>
        <details><summary>Datos del celular</summary><dl class="prd">${Object.entries(p.datos).filter(([k]) => k !== 'Dónde').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
        <div class="row"><button class="${p.resuelto ? '' : 'pri'}" data-q="${p.resuelto ? 'abierto' : 'resuelto'}">${p.resuelto ? 'Volver a abrir' : 'Ya quedó'}</button><button class="ghost" data-q="borrar">Borrar</button></div></section>`).join('')
      : `<div class="nada">${dibujo('leechuza', { pose: 'dormida', cls: 'pjg' })}<p class="meta">${resueltos ? 'Aquí quedan los que marques como resueltos, durante 90 días.' : 'Nadie ha contado problemas. Todo tranquilo.'}</p></div>`}</div>`;
  view.querySelector('[data-volver]').onclick = () => { location.hash = '#/revisar'; };
  view.querySelector('.filt').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { resueltos = !!b.dataset.f; vProblemas(); } };
  $$('.prob', view).forEach(s => s.querySelector('.row').onclick = async e => {
    const b = e.target.closest('[data-q]'), id = s.dataset.id, q = b?.dataset.q; if (!b) return;
    if (q === 'borrar' && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Borrar para siempre?'; return; }
    b.disabled = true;
    try {
      await nube.rpc('rev_problema', { p_id: id, p_que: q });
      problemas = q === 'borrar' ? problemas.filter(p => p.id !== id) : problemas.map(p => p.id === id ? { ...p, resuelto: q === 'resuelto' ? new Date().toISOString() : null } : p);
      vProblemas();
    } catch (x) { b.disabled = false; fallo(x); }
  });
}
/* ---------- reportes de «Leer juntos» (js/juntos.js). Solo llegan las notas que quien reportó ya podía leer ---------- */
function vParejas() {
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Panel</button><h1>Reportes de «Leer juntos»</h1>
    ${parejas.map(p => `<section class="setsec prob" data-id="${+p.id}"><small class="meta">${fecha(p.creado)}${p.resuelto ? ' · revisado' : ''}${p.vetado ? ' · ya no puede usar Leer juntos' : ''}</small><p><b>${esc(p.nombre)}</b>, en ${esc(p.obra)}</p>${p.texto ? `<p>${esc(p.texto)}</p>` : ''}
      ${p.notas.length ? `<details><summary>Sus notas (${p.notas.length})</summary>${p.notas.map(n => `<p><small class="meta">Capítulo ${n.cap + 1}</small><br>${esc(n.texto)}</p>`).join('')}</details>` : '<p class="meta">No había notas suyas.</p>'}
      <div class="row">${p.resuelto ? '' : '<button class="pri" data-q="resuelto">Ya lo revisé</button>'}<button data-q="${p.vetado ? 'permitir' : 'vetar'}">${p.vetado ? 'Dejar que vuelva' : 'No dejar que use Leer juntos'}</button><button class="ghost" data-q="borrar">Borrar</button></div></section>`).join('') || '<p class="meta">No hay reportes.</p>'}</div>`;
  view.querySelector('[data-volver]').onclick = () => { location.hash = '#/revisar'; };
  $$('.prob', view).forEach(s => s.querySelector('.row').onclick = async e => {
    const b = e.target.closest('[data-q]'), q = b?.dataset.q; if (!b) return;
    if (/borrar|vetar/.test(q) && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = q === 'borrar' ? '¿Borrar para siempre?' : '¿Seguro? Se cierran sus lecturas'; return; }
    b.disabled = true;
    try { await nube.rpc('rev_juntos_decidir', { p_id: +s.dataset.id, p_que: q }); parejas = await nube.rpc('rev_juntos'); vParejas(); } catch (x) { b.disabled = false; fallo(x); }
  });
}
const TEXTO = {
  aprobada: ['¿Publicar esta historia?', 'Sale en Explorar de una vez, para todos.', 'Un mensaje para su autor (opcional)', 'Publicar'],
  cambios: ['¿Qué debe cambiar?', 'Tu mensaje le aparece en la app. No se publica nada.', 'Ej: el capítulo 2 está cortado al final', 'Enviar'],
  rechazada: ['¿Rechazar esta historia?', 'No se publica y se borran sus imágenes del servidor. Dile por qué.', 'Ej: es una copia de otra obra', 'Rechazar'],
  retirada: ["¿Quitarla de Pa'leer?", 'Deja de aparecer para todos.', 'Dile por qué', 'Quitar'] };
function decidir(h, que, leidos) {
  const [t, d, ph, si] = TEXTO[que], faltan = h.capitulos.length - leidos.size, obliga = que !== 'aprobada';
  const m = openModal(`<h2>${t}</h2><p class="meta">${d}</p>${que === 'aprobada' && faltan ? `<p class="escojo">Te ${faltan === 1 ? 'falta 1 capítulo' : `faltan ${faltan} capítulos`} por abrir.</p>` : ''}
    <form><textarea id="rNo" rows="3" maxlength="1000" placeholder="${ph}" aria-label="Mensaje para su autor"></textarea><p class="ferr" role="alert"></p>
    <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>${si}</button></div></form>`, { cls: 'opbox' });
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const ok = m.querySelector('[data-ok]'), err = m.querySelector('.ferr'), nota = m.querySelector('#rNo').value.trim(); if (ok.disabled) return;
    if (obliga && !nota) { err.textContent = 'Escríbele una línea a su autor'; return; }
    ok.disabled = true; err.textContent = '';
    try {
      let p = null;
      if (que === 'aprobada') { // la portada pasa al cubo público; las páginas se leen de donde están
        const b = await nube.bajarImagen(h.id, h.datos.portada); p = `${h.id}-${h.version}.${b.type === 'image/jpeg' ? 'jpg' : 'webp'}`; await nube.subirImagen('portadas', p, b);
      }
      await nube.rpc('rev_decidir', { p_id: h.id, p_version: h.version, p_estado: que, p_nota: nota, p_portada: p });
      store.set('rev-' + h.id, null); dispatchEvent(new Event('paleer:publicadas'));
      closeModal(); toast({ aprobada: '¡Publicada! Ya sale en Explorar', cambios: 'Listo, su autor verá tu mensaje', rechazada: 'Rechazada', retirada: 'Ya no está en Pa\'leer' }[que]); location.hash = '#/revisar';
    } catch (x) { err.textContent = x.status ? x.message : 'No se pudo. Revisa tu conexión e intenta otra vez.'; ok.disabled = false; }
  };
}
/* Para Perfil: cuántas esperan. Solo pregunta en el celular de quien revisa. */
export async function porRevisar() { try { const [d, p, j] = await Promise.all([nube.rpc('rev_lista'), nube.rpc('rev_problemas'), nube.rpc('rev_juntos')]); return d.historias.filter(h => h.estado === 'pendiente').length + d.reportes.length + [...p, ...j].filter(x => !x.resuelto).length; } catch { return 0; } }

/* ---------- «Reportar» en la ficha de una obra de creador (lo toca cualquier lector) ---------- */
export function reportar(o) {
  const m = openModal(`<h2>Reportar «${esc(o.titulo)}»</h2><p class="meta">Lo revisamos nosotros. Su autor no sabrá quién lo reportó.</p>
    <form class="crform"><div class="filt" id="rMo">${[['copia', 'Derechos de autor'], ['indebido', 'Contenido indebido'], ['otro', 'Otra cosa']].map(([k, t], i) => `<button type="button" data-k="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
    <textarea id="rTx" rows="3" maxlength="1000" placeholder="Cuéntanos qué pasa. Si es una copia, dinos de qué obra y déjanos un correo para responderte." aria-label="Qué pasa"></textarea>
    <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Enviar</button></div></form>`, { cls: 'opbox' });
  let k = 'copia'; m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('#rMo').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; k = b.dataset.k; $$('[data-k]', m).forEach(x => x.classList.toggle('on', x === b)); };
  m.querySelector('form').onsubmit = async e => { e.preventDefault(); const ok = m.querySelector('[data-ok]'); if (ok.disabled) return; ok.disabled = true; try { await nube.rpc('reportar_obra', { p_obra: o.id, p_motivo: k, p_texto: m.querySelector('#rTx').value }); closeModal(); toast('Gracias, lo vamos a revisar'); } catch (x) { ok.disabled = false; fallo(x); } };
}
