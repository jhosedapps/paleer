/* «Escribir mi historia»: el espacio del creador. Rutas: #/escribir (mis historias), #/escribir/<id> (ficha y capítulos)
   y #/escribir/<id>/<capítulo> (el editor). Los datos y el envío están en js/historias.js.
   Todo se guarda solo mientras escribe. Nada sale del celular hasta tocar «Enviar», y nada se publica sin aprobación. */
import { $, $$, esc, plural, toast, openModal, closeModal } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';
import * as H from './historias.js';
import { palabras, deArchivo, ACEPTA_TEXTO } from './escrito.js';
import { pintarNumeros } from './lecturas.js';
import { guardarArchivo } from './copia.js';
import { separar, aCapitulos, paginasPDF } from './importar.js';

const { esComic } = H;
let view, lectores, urls = [], pendiente = null, vez = 0;
export const usarLectores = l => { lectores = l; };
const ir = h => { location.hash = h; };
const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
const fallo = e => toast(e?.name === 'QuotaExceededError' ? 'No hay espacio suficiente en el celular' : e?.message && !/fetch|network|load failed/i.test(e.message) ? e.message : 'No se pudo. Revisa tu conexión');

/* Lo que se está escribiendo se guarda al rato, y de una vez al salir de la pantalla o de la app */
let reloj;
function luego(h) {
  pendiente = h; clearTimeout(reloj); reloj = setTimeout(ya, 500);
  const g = $('#guardado'); if (g) g.textContent = 'Guardando…';
}
async function ya() {
  clearTimeout(reloj); const h = pendiente; if (!h) return; pendiente = null;
  try { await H.guardar(h); const g = $('#guardado'); if (g) g.textContent = 'Guardado'; }
  catch (e) { const g = $('#guardado'); if (g) g.textContent = 'Sin guardar'; pendiente ||= h; fallo(e); }
}
addEventListener('pagehide', ya); document.addEventListener('visibilitychange', () => { if (document.hidden) ya(); });

export async function vEscribir(v, [id, cap] = []) {
  view = v; const yo = ++vez;
  await ya(); urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
  let h; try { h = id && await H.una(id); if (yo !== vez) return; if (!id) return await vMias(yo); }
  catch { view.innerHTML = `<div class="wrap soon">${dibujo('leechuza', { cls: 'pjg' })}<h1>Este navegador no deja guardar</h1><p>Para escribir aquí, abre Pa'leer sin el modo privado o de incógnito.</p></div>`; return; }
  if (!h) { location.replace('#/escribir'); return; }
  const n = h.caps.findIndex(c => c.id === cap);
  if (cap && n < 0) { location.replace('#/escribir/' + id); return; }
  if (!cap) return vHistoria(h);
  return esComic(h) ? vPaginas(h, n) : vTexto(h, n);
}

/* ---------- mis historias ---------- */
const ESTADO = { subiendo: ['A medio enviar', 'ojo'], pendiente: ['En revisión', 'ojo'], cambios: ['Pide cambios', 'mal'], aprobada: ['Publicada', 'ok'], rechazada: ['No aprobada', 'mal'], retirada: ['Retirada', ''] };
const chip = h => { const [t, c] = h.envio ? ESTADO[h.envio.estado] || ['Enviada', ''] : ['Borrador', '']; return `<span class="est ${c}">${t}</span>`; };
const cuantos = h => esComic(h) ? `${plural(h.caps.length, 'capítulo')} · ${plural(h.caps.reduce((a, c) => a + c.paginas.length, 0), 'página')}` : `${plural(h.caps.length, 'capítulo')} · ${plural(h.caps.reduce((a, c) => a + palabras(c.texto), 0), 'palabra')}`;
async function vMias(yo) {
  const l = await H.lista(); if (yo !== vez) return;
  view.innerHTML = `<div class="wrap esc"><button class="back" data-volver>← Volver</button>
    <div class="esch">${dibujo('tucuento', { vivo: true })}<div><h1>Escribir mi historia</h1><p class="meta">Escribe tu novela o sube tu cómic. La revisamos y sale en Pa'leer, gratis para leer.</p></div></div>
    <div class="escn"><button data-nueva="libro">${icono('lapiz')}<span><b>Novela</b><small>Escríbela aquí o sube un Word, PDF o EPUB</small></span></button>
      <button data-nueva="comic">${icono('imagen')}<span><b>Cómic, manga o manhwa</b><small>Sube las páginas en imágenes, PDF o CBZ</small></span></button></div>
    ${l.length ? `<h2>Mis historias</h2><div class="escl">${l.map(h => `<a class="escf" href="#/escribir/${h.id}"><i class="cover" data-cov="${h.id}"><span class="ph">${esc((h.titulo || '?')[0])}</span></i><span><b>${esc(h.titulo || 'Sin título')}</b><small>${esc(h.clase)} · ${cuantos(h)}</small>${chip(h)}</span>${icono('siguiente')}</a>`).join('')}</div>` : ''}
    <section class="setsec"><h3>Cómo funciona</h3><ul class="crreq">
      <li><b>Es tuya.</b> Solo historias propias o con permiso de todos sus autores. Puedes retirarla cuando quieras. <button class="enl" data-acuerdo>Leer el acuerdo</button></li>
      <li><b>Se revisa antes de salir.</b> Leemos cada envío. Si falta algo, te decimos qué cambiar.</li>
      <li><b>Siempre gratis para leer.</b> Tus lectores te pueden apoyar con tu llave Bre-B, y el 100% es para ti.</li>
      <li><b>Tus borradores son privados.</b> Están solo en este celular. Guarda una copia desde tu <a href="#/perfil">Perfil</a> para no perderlos.</li></ul>
      <p class="meta" style="margin:0">¿Dudas? Escríbenos a <a href="mailto:contacto@beltec.me">contacto@beltec.me</a>.</p></section></div>`;
  view.querySelector('[data-volver]').onclick = () => ir('#/explorar');
  view.querySelector('[data-acuerdo]').onclick = async () => { try { const a = await H.acuerdo(); openModal(`<div class="acu solo">${acuerdoHtml(a.texto)}</div><div class="row" style="justify-content:flex-end"><button class="pri" data-c>Cerrar</button></div>`, { cls: 'opbox' }).querySelector('[data-c]').onclick = closeModal; } catch (e) { fallo(e); } };
  $$('[data-nueva]', view).forEach(b => b.onclick = async () => { b.disabled = true; try { ir('#/escribir/' + (await H.crear(b.dataset.nueva)).id); } catch (e) { b.disabled = false; fallo(e); } });
  for (const h of l) if (h.portada) { const b = await H.imagen(h, h.portada).catch(() => null), c = view.querySelector(`[data-cov="${h.id}"]`); if (b && c) c.innerHTML = `<img src="${url(b)}" alt="">`; }
  if (await H.actualizar(l).catch(() => false) && yo === vez && location.hash === '#/escribir') vMias(yo);
}

/* ---------- una historia ---------- */
function aviso(h) {
  const e = h.envio; if (!e) return '';
  const sinEnviar = h.updated > (e.cuando || 0) + 1000, nota = e.nota ? `<blockquote>${esc(e.nota)}</blockquote>` : '';
  const ver = e.publicada && e.obra ? `<a href="#/obra/${esc(e.obra)}"><button>Verla en Pa'leer</button></a>` : '';
  const t = {
    subiendo: ['El envío quedó a medias', 'Toca «Enviar a revisión» para terminarlo. Sigue donde iba.'],
    pendiente: ['La estamos revisando', sinEnviar ? 'Hiciste cambios después de enviarla. Si quieres que cuenten, envíala otra vez.' : 'Vuelve en unos días. Aquí verás la respuesta.'],
    cambios: ['Falta un detalle para publicarla', 'Haz los cambios y envíala otra vez.'],
    aprobada: ['¡Tu historia está publicada!', sinEnviar ? 'Tienes cambios sin enviar. Lo publicado sigue igual hasta que los aprobemos.' : 'Cuando tengas otro capítulo, agrégalo aquí y envíalo.'],
    rechazada: e.publicada ? ['Estos cambios no se pueden publicar', 'Lo que ya estaba publicado sigue igual.'] : ['Esta historia no se puede publicar', ''],
    retirada: ['Esta historia no está publicada', 'Si quieres que salga, envíala otra vez.'] }[e.estado];
  return t ? `<section class="escav ${e.estado}"><b>${t[0]}</b>${nota}${t[1] ? `<p>${t[1]}</p>` : ''}${ver}</section>` : '';
}
const enviada = h => h.envio && (h.envio.publicada || !['retirada', 'rechazada'].includes(h.envio.estado)); // hay algo suyo en el servidor
async function vHistoria(h) {
  const comic = esComic(h);
  view.innerHTML = `<div class="wrap esc"><div class="escb"><button class="back" data-volver>← Mis historias</button><small id="guardado" role="status"></small></div>
    <div id="av">${aviso(h)}</div>
    <section class="setsec numeros" id="hNu" hidden></section>
    <div class="escd"><div><label class="cover escp" tabindex="0">${`<span class="ph">${icono('imagen')}<em>Poner portada</em></span>`}<input type="file" accept="image/*" id="fPort" class="sr"></label></div>
    <div class="escc">
      <label>Título<input id="hTit" maxlength="120" value="${esc(h.titulo)}" placeholder="Cómo se llama tu historia"></label>
      ${comic ? `<fieldset><legend>Es un</legend><div class="filt" data-op="clase">${['Cómic', 'Manga', 'Manhwa'].map(t => `<button data-v="${t}" aria-pressed="${t === h.clase}">${t}</button>`).join('')}</div>
        <small class="meta" id="hLee"></small><label class="crok" id="hDirC"><input type="checkbox" id="hDir" ${h.dir === 'rtl' ? 'checked' : ''}> Se lee de derecha a izquierda</label></fieldset>` : ''}
      <label>De qué trata<textarea id="hSin" rows="4" maxlength="1200" placeholder="En una o dos frases, sin contar el final">${esc(h.sinopsis)}</textarea></label>
      <fieldset><legend>Géneros <small class="meta">hasta 3</small></legend><div class="filt" data-op="generos">${H.GENEROS.map(g => `<button data-v="${g}" aria-pressed="${h.generos.includes(g)}">${g}</button>`).join('')}</div></fieldset>
      <fieldset><legend>Para quién es</legend><div class="filt" data-op="publico"><button data-v="todos" aria-pressed="${h.publico !== '13'}">Todo público</button><button data-v="13" aria-pressed="${h.publico === '13'}">Mayores de 13</button></div></fieldset>
    </div></div>
    <div class="sh"><h2>Capítulos</h2><small class="meta" id="hCu"></small></div>
    <ul class="esccaps" id="caps"></ul>
    <div class="row"><button data-mas>${icono('mas')} Agregar capítulo</button><label class="bot">${icono('archivo')} ${comic ? 'Subir CBZ, PDF o carpeta en ZIP' : 'Subir Word, PDF o EPUB'}<input type="file" id="fArch" class="sr" ${comic ? 'multiple accept=".zip,.cbz,.pdf,image/*,application/pdf"' : `accept="${ACEPTA_TEXTO}"`}></label></div>
    <div class="escfin"><button data-previa>${icono('ojo')} Ver cómo queda</button><button class="pri" data-enviar>${icono('enviar')} Enviar a revisión</button></div>
    <div class="row escz">${enviada(h) ? '<button class="ghost" data-retirar>Retirar de Pa\'leer</button>' : ''}${h.envio?.acuerdo ? '<button class="ghost" data-copia>Mi copia del acuerdo</button>' : ''}<button class="del" data-borrar>Borrar este borrador</button></div></div>`;
  const port = view.querySelector('.escp'), pintarPort = async () => { const b = h.portada && !h.portadaAuto && await H.imagen(h, h.portada); if (b) { port.querySelector('img,.ph').outerHTML = `<img src="${url(b)}" alt="Portada. Toca para cambiarla">`; } };
  const pintarCaps = () => {
    $('#hCu').textContent = cuantos(h);
    $('#caps').innerHTML = h.caps.map((c, i) => `<li data-c="${c.id}"><a href="#/escribir/${h.id}/${c.id}"><b>${esc(c.t || 'Capítulo ' + (i + 1))}</b><small>${comic ? plural(c.paginas.length, 'página') : plural(palabras(c.texto), 'palabra')}</small></a>
      <button data-m="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${icono('arriba')}</button><button data-m="1" aria-label="Bajar" ${i < h.caps.length - 1 ? '' : 'disabled'}>${icono('abajo')}</button><button data-m="x" aria-label="Borrar capítulo">${icono('basura')}</button></li>`).join('') || `<li class="meta">Todavía no hay capítulos.</li>`;
  };
  const pintarLee = () => { if (!comic) return; $('#hLee').textContent = h.clase === 'Manga' ? 'Se lee página por página.' : 'Se lee bajando con el dedo.'; $('#hDirC').hidden = h.clase !== 'Manga'; };
  pintarCaps(); pintarLee(); pintarPort().catch(() => {});
  view.querySelector('[data-volver]').onclick = () => ir('#/escribir');
  $('#hTit').oninput = e => { h.titulo = e.target.value; luego(h); };
  $('#hSin').oninput = e => { h.sinopsis = e.target.value; luego(h); };
  if (comic) $('#hDir').onchange = e => { h.dir = e.target.checked ? 'rtl' : 'ltr'; luego(h); };
  $$('[data-op]', view).forEach(g => g.onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return; const k = g.dataset.op, v = b.dataset.v;
    if (k === 'generos') { if (h.generos.includes(v)) h.generos = h.generos.filter(x => x !== v); else if (h.generos.length < 3) h.generos.push(v); else { toast('Máximo 3 géneros'); return; } }
    else h[k] = v;
    if (k === 'clase' && v === 'Manga') { h.dir = 'rtl'; $('#hDir').checked = true; }
    $$('[data-v]', g).forEach(x => x.setAttribute('aria-pressed', k === 'generos' ? h.generos.includes(x.dataset.v) : x === b)); pintarLee(); luego(h);
  });
  $('#fPort').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await H.ponerPortada(h, f); await pintarPort(); } catch (x) { fallo(x); } };
  $('#caps').onclick = async e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const i = h.caps.findIndex(c => c.id === b.closest('li').dataset.c), c = h.caps[i];
    if (b.dataset.m === 'x') {
      if ((comic ? c.paginas.length : c.texto.trim()) && !await seguro(`¿Borrar «${c.t || 'este capítulo'}»?`, 'Se borra de este celular y no se puede recuperar.', 'Sí, borrar')) return;
      h.caps.splice(h.caps.indexOf(c), 1); if (comic) H.quitarImagenes(h, c.paginas).catch(() => {});
    } else { const j = i + +b.dataset.m; [h.caps[i], h.caps[j]] = [h.caps[j], h.caps[i]]; }
    pintarCaps(); luego(h);
  };
  view.querySelector('[data-mas]').onclick = async () => { const c = H.capNuevo(h); h.caps.push(c); try { await H.guardar(h); ir(`#/escribir/${h.id}/${c.id}`); } catch (e) { fallo(e); } };
  $('#fArch').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try {
      if (comic) await conBarra('Preparando las páginas…', async (p, sigue) => {
        const caps = await comicDe(fs, p); let n = 0; const t = caps.reduce((a, c) => a + c.l.length, 0); if (!t) throw new Error('No encontré imágenes en ese archivo');
        for (const x of caps) { const c = { ...H.capNuevo(h), ...(x.t && { t: x.t }) }; for (const b of x.l) { if (!sigue()) return; c.paginas.push(await H.ponerPagina(h, b)); p(.3 + .7 * ++n / t); } quitarVacio(h); h.caps.push(c); await H.guardar(h); }
      });
      else await conBarra('Leyendo tu archivo…', async p => {
        const caps = await deArchivo(fs[0], p); if (!caps.length) throw new Error('No encontré texto en ese archivo');
        quitarVacio(h); for (const x of caps) { const c = H.capNuevo(h); h.caps.push({ ...c, t: x.t.slice(0, 120) || c.t, texto: x.texto }); }
        await H.guardar(h); toast(`Listo: ${plural(caps.length, 'capítulo')}. Revísalos antes de enviar`);
      });
    } catch (x) { fallo(x); }
    if (location.hash === '#/escribir/' + h.id) pintarCaps();
  };
  view.querySelector('[data-previa]').onclick = () => { const n = h.caps.findIndex(c => comic ? c.paginas.length : c.texto.trim()); n < 0 ? toast('Primero agrega un capítulo') : verPrevia(h, n); };
  view.querySelector('[data-enviar]').onclick = () => mandar(h);
  view.querySelector('[data-retirar]')?.addEventListener('click', async () => {
    if (!await seguro("¿Retirar de Pa'leer?", 'Deja de aparecer en la app y borramos lo que nos enviaste. Tu borrador se queda en este celular.', 'Sí, retirar')) return;
    try { await H.retirar(h); toast('Listo, ya no está publicada'); dispatchEvent(new Event('paleer:publicadas')); vHistoria(h); } catch (e) { fallo(e); }
  });
  view.querySelector('[data-copia]')?.addEventListener('click', async () => {
    try { const a = await H.miAcuerdo(h); await guardarArchivo('acuerdo-paleer.txt', copiaAcuerdo(h, a), 'text/plain;charset=utf-8', '¿Dónde guardas tu acuerdo?'); } catch (e) { fallo(e); }
  });
  view.querySelector('[data-borrar]').onclick = async () => {
    if (enviada(h)) { toast("Primero retírala de Pa'leer"); return; }
    if (!await seguro('¿Borrar este borrador?', 'Se borra de este celular con todos sus capítulos. No se puede recuperar.', 'Sí, borrar')) return;
    pendiente = null; clearTimeout(reloj); try { await H.borrar(h); ir('#/escribir'); } catch (e) { fallo(e); }
  };
  if (h.envio?.obra) H.misNumeros(h).then(n => pintarNumeros($('#hNu'), n)).catch(() => {}); // sin conexión no sale
  if (await H.actualizar([h]).catch(() => false) && location.hash === '#/escribir/' + h.id) { const a = $('#av'); if (a) a.innerHTML = aviso(h); }
}
const quitarVacio = h => { if (h.caps.length === 1 && !(esComic(h) ? h.caps[0].paginas.length : h.caps[0].texto.trim())) h.caps = []; };
const verPrevia = (h, n) => ya().then(() => H.previa(h, n, p => H.imagen(h, p), lectores)).catch(fallo);
/* Imágenes sueltas (un capítulo), ZIP/CBZ (uno por carpeta) o PDF (uno cada uno) */
async function comicDe(fs, p) {
  const l = (await aCapitulos(separar(fs).comics)).map(c => ({ t: c.name === 'Capítulo' ? '' : c.name.split(' / ').pop().slice(0, 120), l: c.pages.map(x => x.blob) }));
  for (const f of fs) if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') l.push({ t: f.name.replace(/\.pdf$/i, '').slice(0, 120), l: await paginasPDF(f, x => p(x * .3)) });
  return l;
}

/* ---------- editor de texto ---------- */
function cabeza(h, n) {
  return `<div class="escb"><button class="back" data-volver>← Capítulos</button><small id="guardado" role="status">Guardado</small><button data-previa>${icono('ojo')} Ver</button></div>
    <input class="esct" id="cTit" maxlength="120" value="${esc(h.caps[n].t)}" placeholder="Título del capítulo" aria-label="Título del capítulo">`;
}
function conCabeza(h, n) {
  view.querySelector('[data-volver]').onclick = () => ir('#/escribir/' + h.id);
  view.querySelector('[data-previa]').onclick = () => verPrevia(h, n);
  $('#cTit').oninput = e => { h.caps[n].t = e.target.value; luego(h); };
}
function vTexto(h, n) {
  const c = h.caps[n];
  view.innerHTML = `<div class="wrap esc escx">${cabeza(h, n)}
    <textarea id="cTex" placeholder="Había una vez…" aria-label="Texto del capítulo" spellcheck="true" autocapitalize="sentences">${esc(c.texto)}</textarea>
    <div class="escba" role="toolbar" aria-label="Formato"><button data-f="**" aria-label="Negrita"><b>N</b></button><button data-f="*" aria-label="Cursiva"><i>C</i></button><button data-f="—" aria-label="Raya de diálogo">—</button><button data-f="esc" aria-label="Separar escena">* * *</button><small id="cPal"></small></div></div>`;
  conCabeza(h, n);
  const t = $('#cTex'), alto = () => { const y = scrollY; t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; scrollTo(0, y); }, contar = () => { const p = palabras(t.value); $('#cPal').textContent = `${plural(p, 'palabra')} · ${Math.max(1, Math.round(p / 230))} min`; };
  const cambio = () => { c.texto = t.value; contar(); alto(); luego(h); };
  t.oninput = cambio; contar(); alto();
  view.querySelector('.escba').onpointerdown = e => e.preventDefault(); // que no se cierre el teclado
  view.querySelector('.escba').onclick = e => {
    const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return;
    const a = t.selectionStart, b = t.selectionEnd, s = t.value.slice(a, b), antes = t.value.slice(0, a);
    t.focus();
    const pone = (x, i, j = i) => { if (!document.execCommand?.('insertText', false, x)) t.setRangeText(x, a, b, 'end'); t.setSelectionRange(a + i, a + j); cambio(); }; // así funciona deshacer
    if (f === '—') pone('—' + s, 1 + s.length);
    else if (f === 'esc') { const x = (/\n\n$|^$/.test(antes) ? '' : antes.endsWith('\n') ? '\n' : '\n\n') + '* * *\n\n'; pone(x, x.length); }
    else { const k = f.length, m = s.match(/^(\s*)([^]*?)(\s*)$/); pone(m[1] + f + m[2] + f + m[3], m[1].length + k, m[1].length + k + m[2].length); }
  };
}

/* ---------- páginas de un capítulo de cómic ---------- */
function vPaginas(h, n) {
  const c = h.caps[n]; let sel = null;
  view.innerHTML = `<div class="wrap esc">${cabeza(h, n)}
    <div class="row"><label class="bot pri">${icono('mas')} Agregar páginas<input type="file" id="fPag" class="sr" multiple accept="image/*,.zip,.cbz,.pdf,application/pdf"></label><small class="meta" id="cPag"></small></div>
    <p class="meta" id="cAy"></p><div class="escpg" id="pags"></div>
    <div class="escba" id="acc" role="toolbar" aria-label="Página elegida" hidden><button data-a="-1">${icono('atras')} Antes</button><button data-a="1">Después ${icono('siguiente')}</button><button data-a="x">${icono('basura')} Quitar</button></div></div>`;
  conCabeza(h, n);
  const vistas = new Map();
  const pintar = async () => {
    $('#cPag').textContent = plural(c.paginas.length, 'página'); $('#cAy').textContent = c.paginas.length ? 'Toca una página para moverla o quitarla.' : 'Elige varias imágenes a la vez. Se ordenan por su nombre: 01, 02, 03…';
    $('#acc').hidden = !sel;
    $('#pags').innerHTML = c.paginas.map((p, i) => `<button data-p="${p}" aria-pressed="${p === sel}" aria-label="Página ${i + 1}"><img alt="" ${vistas.has(p) ? `src="${vistas.get(p)}"` : ''}><span>${i + 1}</span></button>`).join('');
    for (const p of c.paginas) if (!vistas.has(p)) { const b = await H.imagen(h, p).catch(() => null); if (b) { vistas.set(p, url(b)); const im = view.querySelector(`[data-p="${p}"] img`); if (im) im.src = vistas.get(p); } }
  };
  pintar();
  $('#pags').onclick = e => { const p = e.target.closest('[data-p]')?.dataset.p; if (p) { sel = sel === p ? null : p; pintar(); } };
  $('#acc').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a || !sel) return; const i = c.paginas.indexOf(sel);
    if (a === 'x') { c.paginas.splice(i, 1); H.quitarImagenes(h, [sel]).catch(() => {}); sel = c.paginas[i] || c.paginas[i - 1] || null; }
    else { const j = i + +a; if (j < 0 || j >= c.paginas.length) return; [c.paginas[i], c.paginas[j]] = [c.paginas[j], c.paginas[i]]; }
    pintar(); luego(h);
  };
  $('#fPag').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try {
      await conBarra('Preparando las páginas…', async (p, sigue) => {
        const l = (await comicDe(fs, p)).flatMap(x => x.l); if (!l.length) throw new Error('No encontré imágenes en ese archivo');
        if (c.paginas.length + l.length > 200) throw new Error('Un capítulo puede tener hasta 200 páginas');
        for (const [i, b] of l.entries()) { if (!sigue()) break; c.paginas.push(await H.ponerPagina(h, b)); p(.3 + .7 * (i + 1) / l.length); }
      });
    } catch (x) { fallo(x); }
    await H.guardar(h).catch(fallo); if ($('#pags')) pintar();
  };
}

/* ---------- enviar ---------- */
function mandar(h) {
  const f = H.revisar(h);
  if (f.length) { const m = openModal(`<h2>Ya casi está</h2><p class="meta">Antes de enviarla:</p><ul class="crreq">${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row" style="justify-content:flex-end"><button class="pri" data-c>Entendido</button></div>`); m.querySelector('[data-c]').onclick = closeModal; return; }
  const a = H.autor();
  const m = openModal(`<h2>Enviar a revisión</h2><p class="meta">Dinos quién la firma. Se llena una sola vez.</p><form class="crform" novalidate>
      <label>Tu nombre o seudónimo<input id="aNom" maxlength="80" value="${esc(a.nombre)}" autocomplete="off"></label>
      <label>País<select id="aPais"><option value="">Elige tu país</option>${H.PAISES.map(p => `<option ${p === a.pais ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>Tu correo<input id="aCor" type="email" maxlength="160" value="${esc(a.contacto)}" autocomplete="email"><small class="meta">Solo lo vemos nosotros, por si hay que escribirte. No se publica.</small></label>
      <details ${a.bio || a.enlace || a.llave ? 'open' : ''}><summary>Más sobre ti (opcional)</summary>
        <label>Sobre ti<textarea id="aBio" rows="2" maxlength="400">${esc(a.bio)}</textarea></label>
        <label>Tus redes<input id="aEnl" type="url" inputmode="url" maxlength="255" value="${esc(a.enlace)}" placeholder="https://instagram.com/…"></label>
        <label>Llave Bre-B, para que te apoyen<input id="aLla" maxlength="80" value="${esc(a.llave)}" placeholder="@tullave" autocapitalize="off"><small class="meta">Esto sí se publica. Mejor una llave que empiece con @ que tu cédula o celular.</small></label></details>
      <p class="ferr" role="alert"></p><div class="pbar" hidden><i></i></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Seguir</button></div></form>`, { cls: 'opbox' });
  const err = m.querySelector('.ferr'), ok = m.querySelector('[data-ok]');
  m.querySelector('form').oninput = () => { err.textContent = ''; };
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault(); if (ok.disabled) return;
    const v = id => m.querySelector(id).value.trim(), enl = v('#aEnl');
    const d = { nombre: v('#aNom'), pais: v('#aPais'), contacto: v('#aCor'), bio: v('#aBio'), enlace: enl && !/^https?:\/\//i.test(enl) ? 'https://' + enl.replace(/^\/+/, '') : enl.replace(/^http:/i, 'https:'), llave: v('#aLla') };
    H.ponerAutor(d);
    err.textContent = !d.nombre ? 'Escribe tu nombre o seudónimo' : !d.pais ? 'Elige tu país' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contacto) ? 'Revisa tu correo' : d.llave && !/^[@A-Za-z0-9._+-]{3,80}$/.test(d.llave) ? 'Revisa tu llave Bre-B: va sin espacios'
      : '';
    if (err.textContent) return;
    ok.disabled = true; ok.textContent = 'Un momento…';
    let ac; try { ac = await H.acuerdo(); } catch { err.textContent = 'No se pudo. Revisa tu conexión e intenta otra vez.'; ok.disabled = false; ok.textContent = 'Seguir'; return; }
    if (!m.contains(ok)) return;
    if (H.faltaAcuerdo(h, ac.version)) firmar(h, ac); else subir(h, m, null);
  };
}
const RESUMEN = ['<b>Tu obra sigue siendo tuya.</b> Nos das permiso de publicarla, sin exclusividad.', '<b>Es tuya o tienes permiso</b> de todos sus autores, y cumple las reglas de contenido.', '<b>La retiras cuando quieras.</b> Nosotros también podemos rechazarla o quitarla.',
  '<b>Siempre es gratis de leer.</b> Los apoyos y ventas son 100% tuyos.', '<b>Anuncios: mitad para ti, mitad para nosotros,</b> de los que salgan entre tus capítulos. Hoy todavía no hay anuncios que paguen.'];
/* El texto guardado: el primer bloque es el título; los demás empiezan con su número y su nombre */
const acuerdoHtml = t => t.split(/\n\n+/).map((b, i) => { const [a, ...r] = b.split('\n'); return i && r.length ? `<h3>${esc(a)}</h3>${r.map(x => `<p>${esc(x)}</p>`).join('')}` : i ? `<p>${esc(b)}</p>` : `<h2>${esc(a)}</h2>${r.map(x => `<p class="meta">${esc(x)}</p>`).join('')}`; }).join('');
const copiaAcuerdo = (h, a) => `${a.texto}\n\n${'-'.repeat(40)}\nObra: ${a.titulo}\nAceptado por: ${a.nombre} (firma como ${a.firma})\nCorreo: ${a.correo}\nFecha: ${new Date(a.aceptado).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' })}, hora de Colombia\nVersión del acuerdo: ${a.version}\nReferencia: ${h.id}\n${a.terminado ? 'Este acuerdo ya terminó.\n' : ''}`;
function firmar(h, ac) {
  const m = openModal(`<h2>El acuerdo</h2><ul class="crreq acur">${RESUMEN.map(x => `<li>${x}</li>`).join('')}</ul>
    <form class="crform" novalidate><details><summary autofocus>Leer el acuerdo completo</summary><div class="acu">${acuerdoHtml(ac.texto)}</div></details>
      <label>Tu nombre y apellido reales<input id="aRea" maxlength="120" value="${esc(H.autor().real)}" autocomplete="name"><small class="meta">Es tu firma. Solo lo vemos nosotros: los lectores ven «${esc(H.autor().nombre)}».</small></label>
      <label class="crok"><input type="checkbox" id="k1"><span>Tengo 18 años o más, leí el acuerdo y lo acepto. Pueden guardar mi nombre y mi correo como constancia.</span></label>
      <p class="ferr" role="alert"></p><div class="pbar" hidden><i></i></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" data-c>Cancelar</button><button class="pri" data-ok>Acepto y envío</button></div></form>`, { cls: 'opbox' });
  const err = m.querySelector('.ferr'), ok = m.querySelector('[data-ok]');
  m.querySelector('form').oninput = () => { err.textContent = ''; };
  m.querySelector('[data-c]').onclick = closeModal;
  m.querySelector('form').onsubmit = e => {
    e.preventDefault(); if (ok.disabled) return; const real = m.querySelector('#aRea').value.trim();
    err.textContent = !/^\S{2,}(\s+\S+)+$/.test(real) ? 'Escribe tu nombre y tu apellido' : !m.querySelector('#k1').checked ? 'Marca la casilla para aceptar' : '';
    if (err.textContent) return;
    H.ponerAutor({ real }); subir(h, m, { version: ac.version, nombre: real });
  };
}
async function subir(h, m, firma) {
  const err = m.querySelector('.ferr'), ok = m.querySelector('[data-ok]'), barra = m.querySelector('.pbar'), antes = firma ? 'Acepto y envío' : 'Seguir';
  ok.disabled = true; ok.textContent = 'Enviando…'; barra.hidden = false;
  try {
    await ya(); await H.enviar(h, x => { barra.firstElementChild.style.width = Math.round(x * 100) + '%'; }, firma);
    if (!m.contains(ok)) { toast('¡Enviada! Te avisamos aquí'); return; }
    const g = openModal(`<div class="bv">${dibujo('tucuento', { vivo: true })}<h2>¡La recibimos!</h2><p>La leemos y te respondemos aquí mismo, en «Mis historias». Mientras tanto puedes seguir escribiendo.</p><div class="row bvpie"><button class="pri" data-c>Listo</button></div></div>`, { cls: 'bvbox' });
    g.querySelector('[data-c]').onclick = closeModal; if (location.hash === '#/escribir/' + h.id) { vHistoria(h); scrollTo(0, 0); }
  } catch (x) { if (!m.contains(ok)) { fallo(x); return; } err.textContent = x.status || !/fetch|network|load failed|abort/i.test(x.message) ? x.message : 'Se cortó la conexión. Toca otra vez y sigue donde iba.'; ok.disabled = false; ok.textContent = antes; }
}

/* ---------- piezas ---------- */
export const seguro = (t, d, si) => new Promise(r => {
  let v = false; const m = openModal(`<h2>${esc(t)}</h2><p class="meta">${esc(d)}</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button data-c>Cancelar</button><button class="pri" data-ok>${esc(si)}</button></div>`, { onClose: () => r(v) });
  m.querySelector('[data-c]').onclick = closeModal; m.querySelector('[data-ok]').onclick = () => { v = true; closeModal(); };
});
async function conBarra(t, f) {
  let vivo = true; const m = openModal(`<h2>${t}</h2><div class="pbar"><i></i></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="ghost" data-c>Detener</button></div>`, { onClose: () => { vivo = false; } }), i = m.querySelector('i');
  m.querySelector('[data-c]').onclick = closeModal;
  try { await f(x => { i.style.width = Math.round(x * 100) + '%'; }, () => vivo); } finally { if (vivo) closeModal(); }
}
