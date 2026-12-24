/* Modo sencillo: letra grande, pocos botones y palabras claras, para quien se enreda con el celular.
   Se elige en «¿Quién va a leer?» (bienvenida y Perfil, en main.js); el modo y sus ajustes viven en ajustes.js.
   Aquí están Inicio, los estantes, Mis libros, Perfil y la ayuda. La ficha, el buscador y los lectores son los de siempre:
   lo que sobra se esconde en app.css, bajo «Modo sencillo».
   Reglas: una cosa por renglón, botones con palabras (no solo íconos) y nada importante escondido en un gesto. */
import { $$, esc, plural, openModal, closeModal, TERMINOS, PRIVACIDAD, mini } from './util.js';
import { icono } from './iconos.js';
import { PANDILLA, dibujo, dueno, recomendados } from './pandilla.js';
import { aj, guardar, cambiarLetra } from './ajustes.js';
import * as stats from './stats.js';

const ESTANTES = ['tucuento', 'anteojo', 'topoema', 'anonimono', 'leechuza'];
const filaObra = (c, o) => `<a class="sfila" href="#/obra/${esc(o.id)}"><img src="${esc(mini(o.portada))}" alt="" loading="lazy" width="76" height="114"><span><b>${esc(o.titulo)}</b><small>${esc(o.autor)}</small><small>${c.dur(o).slice(3)}</small></span>${icono('siguiente')}</a>`;
const filaItem = (c, it) => `<button class="sfila" data-abre="${esc(it.id)}"><i class="scv"><img data-cv="${esc(it.id)}" alt="" hidden><span class="ph">${esc(it.titulo[0] || '')}</span></i><span><b>${esc(it.titulo)}</b><small>${esc(c.progreso(it).txt)}</small></span>${icono('siguiente')}</button>`;
function conectar(view, c) {
  $$('[data-abre]', view).forEach(b => b.onclick = () => c.abrirItem(c.items.find(i => i.id === b.dataset.abre)));
  c.pintarPortadas(view);
}

export function vInicio(view, c) {
  const leyendo = c.items.filter(i => c.progreso(i).leyendo), [ult, ...otros] = leyendo;
  const abierta = o => c.items.some(i => i.id === 'cat-' + o.id);
  const reco = recomendados(c.catalogo.obras, abierta).filter(r => ['tucuento', 'anteojo', 'topoema'].includes(r.id));
  view.innerHTML = `<div class="wrap sin">
    <h1>¿Qué leemos hoy?</h1>
    ${ult ? `<section class="sult"><i class="scv"><img data-cv="${esc(ult.id)}" alt="" hidden><span class="ph">${esc(ult.titulo[0] || '')}</span></i><div><b>${esc(ult.titulo)}</b><small>${esc(c.progreso(ult).txt)}</small></div>
      <button class="pri" data-abre="${esc(ult.id)}">Seguir leyendo</button></section>` : ''}
    ${otros.length ? `<h2>También empezaste</h2>${otros.slice(0, 2).map(i => filaItem(c, i)).join('')}` : ''}
    <h2>Para hoy</h2>${reco.map(r => filaObra(c, r.o)).join('')}
    <h2>Busca por tema</h2>${ESTANTES.map(id => `<a class="sfila stema pjc-${id}" href="#/estante/${id}">${dibujo(id)}<span><b>${PANDILLA[id].gusto}</b></span>${icono('siguiente')}</a>`).join('')}
    <p class="lic">Todo aquí se lee gratis. Son obras de dominio público, con licencia libre o publicadas por su propio autor.</p></div>`;
  conectar(view, c);
}

/* Cada obra está en un solo estante, el de su personaje. Primero las más leídas. */
export function vEstante(view, c, id) {
  if (!PANDILLA[id]) { location.replace('#/explorar'); return; }
  const top = c.catalogo.masLeidos || [], pos = o => (top.indexOf(o.id) + 1) || 999;
  const l = c.catalogo.obras.filter(o => dueno(o) === id).sort((a, b) => pos(a) - pos(b));
  view.innerHTML = `<div class="wrap sin"><a class="svolver" href="#/explorar">${icono('atras')} Volver</a>
    <h1>${PANDILLA[id].gusto}</h1>${l.map(o => filaObra(c, o)).join('')}</div>`;
}

export function vMios(view, c) {
  view.innerHTML = `<div class="wrap sin"><h1>Mis libros</h1>
    ${c.items.length ? c.items.map(i => filaItem(c, i)).join('') : `<div class="nada">${dibujo('leechuza', { pose: 'dormida', cls: 'pjg' })}<p>Aquí aparece lo que vas leyendo.</p><a class="sbot pri" href="#/explorar">Buscar qué leer</a></div>`}
    <button class="sbot" data-add>Abrir un archivo mío</button></div>`;
  view.querySelector('[data-add]').onclick = () => c.abrirImportar();
  conectar(view, c);
}

export function vPerfil(view, c) {
  const ra = stats.rachas();
  view.innerHTML = `<div class="wrap sin"><h1>Perfil</h1>
    ${ra.racha ? `<section class="scaja sracha">${dibujo('leechuza', { pose: ra.leyoHoy ? '' : 'dormida', vivo: true })}<b>${ra.racha === 1 ? '1 día leyendo' : plural(ra.racha, 'día') + ' seguidos leyendo'}</b></section>` : ''}
    <section class="scaja"><h2>Tamaño de la letra</h2><p class="smuestra">Había una vez un libro que se leía sin esfuerzo.</p>
      <div class="sdos"><button data-l="-2" aria-label="Letra más pequeña">A−</button><button data-l="2" aria-label="Letra más grande">A+</button></div></section>
    <section class="scaja"><h2>Fondo al leer</h2><div class="sdos sfondo"><button data-f="claro">Claro</button><button data-f="oscuro">Oscuro</button></div></section>
    <button class="sbot" data-a="ayuda">Cómo usar Pa'leer</button>
    <button class="sbot" data-a="problema">Contar un problema</button>
    <button class="sbot" data-a="opinar">Enviar comentarios</button>
    <section class="scaja"><h2>¿Quién va a leer?</h2><p>Ahora está todo más grande. Si cambias a «Yo», vuelven las demás opciones: insignias, tu cielo, notas y copia de seguridad.</p><button class="sbot" data-a="quien">Cambiar</button></section>
    <p class="lic"><a href="${PRIVACIDAD}" target="_blank" rel="noopener">Política de privacidad</a><a href="${TERMINOS}" target="_blank" rel="noopener">Términos de uso</a><button data-a="creditos">Créditos y licencias</button></p></div>`;
  const m = view.querySelector('.smuestra');
  const pintar = () => { m.style.fontSize = aj.libro.tam + 'px'; m.dataset.f = aj.libro.tema; $$('[data-f]', view.querySelector('.sfondo')).forEach(b => { const si = b.dataset.f === aj.libro.tema; b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); }); };
  pintar();
  view.firstElementChild.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) { cambiarLetra(+b.dataset.l); pintar(); }
    else if (b.dataset.f) { aj.libro.tema = b.dataset.f; guardar('libro'); pintar(); }
    else ({ ayuda, quien: () => c.quienLee(), creditos: c.creditos, problema: () => c.contarProblema(), opinar: c.enviarOpinion })[b.dataset.a]?.();
  };
}

export function ayuda() {
  const b = openModal(`<h2>Cómo usar Pa'leer</h2><div class="help"><ol>
    <li><b>Elige</b><span>Toca una portada y luego «Leer gratis».</span></li>
    <li><b>Lee</b><span>Desliza el dedo hacia arriba para seguir leyendo.</span></li>
    <li><b>Agranda la letra</b><span>Mientras lees, toca «A+» abajo.</span></li>
    <li><b>Escucha</b><span>Toca «Escuchar» y el celular te lee en voz alta.</span></li>
    <li><b>¿Una palabra rara?</b><span>Déjala presionada y toca «¿Qué significa?».</span></li>
    <li><b>Sal cuando quieras</b><span>Toca «Salir». Pa'leer recuerda dónde ibas.</span></li></ol></div>
    <button class="pri sbot" data-ok>Entendido</button>`);
  b.querySelector('[data-ok]').onclick = closeModal;
}
