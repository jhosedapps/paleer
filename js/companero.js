/* La pandilla acompaña: el saludo del día, lo que hacen al tocarlos y la tarjeta de Perfil para escoger compañero.
   Quiénes son y qué dicen está en js/pandilla.js. Nada de esto sale mientras se lee, ni en Kids, ni en el modo sencillo. */
import { store, esc, hoy, $ } from './util.js';
import * as stats from './stats.js';
import { PANDILLA, IDS, NIVELES, dibujo, dueno, frase, amistad, companero, callados, recomendados, asomar, esconder } from './pandilla.js';

/* ---------- saludo del día ----------
   Una vez al día, en Explorar o Mi biblioteca, y nunca el día en que la persona llega por primera vez. */
const corto = t => t.length > 42 ? t.slice(0, 40).trimEnd() + '…' : t;
export function saludar(obras, leyendo, abierta, hora = new Date().getHours()) {
  if (callados() || store.get('saludo') === hoy()) return;
  const it = leyendo[0], o = it?.obra && obras.find(x => x.id === it.obra), compa = companero();
  const suyo = it && (o ? dueno(o) : it.tipo === 'comic' ? 'anonimono' : 'leechuza');
  const id = compa || suyo || (hora < 5 || hora >= 19 ? 'leechuza' : IDS[Math.floor(Date.now() / 864e5) % IDS.length]);
  const nueva = !it && recomendados(obras, abierta).find(r => r.id === id)?.o; if (!it && !nueva) return;
  store.set('saludo', hoy());
  const hola = hora < 5 || hora >= 19 ? 'Buenas noches' : hora < 12 ? 'Buenos días' : 'Buenas tardes';
  asomar(id, hola, frase(id, it ? 'saludo' : 'nuevo').replace('{t}', () => corto((it || nueva).titulo)), it && !o ? '#/item/' + it.id : '#/obra/' + (o || nueva).id);
}

/* ---------- tocarlos ---------- */
const DURA = 1900;
let globo = 0;
function reaccionar(el, id) {
  if (el.classList.contains('toca')) return;
  el.classList.remove('dormida'); // si dormía, se despierta
  el.classList.add('toca'); setTimeout(() => el.classList.remove('toca'), DURA);
  const t = frase(id, 'toca'), p = el.closest('.pjfin,.pjfiesta')?.querySelector('p');
  if (p) { p.innerHTML = `<b>${PANDILLA[id].nombre}</b><span>${esc(t)}</span>`; return; }
  decir(el, t);
}
function decir(el, t) {
  $('.pjdice')?.remove(); clearTimeout(globo);
  const d = document.createElement('div'), r = el.getBoundingClientRect();
  d.className = 'pjdice'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d);
  const w = d.offsetWidth, h = d.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), arriba = r.top - h - 10 > 64;
  d.classList.toggle('abajo', !arriba);
  d.style.cssText = `left:${x + scrollX}px;top:${(arriba ? r.top - h - 10 : r.bottom + 10) + scrollY}px;--px:${Math.max(18, Math.min(w - 18, r.left + r.width / 2 - x))}px`;
  globo = setTimeout(() => d.remove(), 2800);
}
/* Los que van dentro de un botón o enlace hacen lo de ese botón. La excepción son las tarjetas de «La pandilla recomienda». */
function tocado(e) {
  const el = e.target.closest?.('.pj'); if (!el || el.closest('body.kids')) return;
  const dentro = el.closest('a,button'); if (dentro && !dentro.matches('.pjreco')) return;
  const id = IDS.find(x => el.classList.contains('pj-' + x)); if (!id) return;
  e.preventDefault(); e.stopPropagation(); reaccionar(el, id); // que el lector no lo tome como pasar la página
}
document.addEventListener('click', tocado, true);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.pj[data-toca]')) tocado(e); }, true);
addEventListener('hashchange', () => { $('.pjdice')?.remove(); });
/* Las capas que se mueven, listas antes del primer toque */
export function precargar() { for (const c of ['leechuza-cuerpo', 'leechuza-cara', 'anteojo-sin', 'anteojo-gafas', 'tucuento-letras', 'topoema-corazones']) new Image().src = `data/pandilla/${c}.svg`; }

/* ---------- Perfil ---------- */
export function tarjetaCompanero(dice) {
  const c = companero(), id = c || 'leechuza', a = amistad(id), no = callados();
  return `<section class="pjcasa pjc-${id}"><h2>${c ? 'Te acompaña ' + PANDILLA[id].nombre : 'Escoge quién te acompaña'}</h2>
    <div class="pjfin">${dibujo(id, { vivo: true, toca: true })}<p aria-live="polite"><b>${PANDILLA[id].nombre}</b><span>${esc(dice || (c ? frase(id, 'toca') : '¿Con quién quieres leer? Tócanos.'))}</span></p></div>
    <div class="pjsel" role="radiogroup" aria-label="Quién te acompaña">${IDS.map(x => { const n = amistad(x); return `<button role="radio" aria-checked="${x === c}" class="${x === c ? 'on' : ''}" data-compa="${x}">${dibujo(x)}<b>${PANDILLA[x].nombre}</b><em role="img" aria-label="${n.nombre}">${NIVELES.slice(1).map((_, i) => `<i class="${i < n.n ? 'ok' : ''}"></i>`).join('')}</em></button>`; }).join('')}</div>
    ${c ? `<p class="meta"><b>${a.nombre}.</b> ${a.falta ? `Mientras más lees ${PANDILLA[id].lee}, más frases nuevas te dice.` : 'Ya te dice todas sus frases.'}</p>` : '<p class="meta">Te saluda cada día y te espera al final de los capítulos. Puedes cambiar cuando quieras.</p>'}
    <label class="pjoff"><input type="checkbox" data-pjcalla ${no ? '' : 'checked'}><span>Que la pandilla me acompañe<small>${no ? 'Ahora no saludan, no celebran ni hablan al terminar un capítulo.' : 'Saludan, celebran y hablan al terminar un capítulo.'}</small></span></label></section>`;
}
const repintar = (dice, foco) => { const s = $('.pjcasa'); s.outerHTML = tarjetaCompanero(dice); $(`.pjcasa ${foco}`)?.focus({ preventScroll: true }); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-compa]'); if (!b) return;
  stats.elegirCompanero(b.dataset.compa); repintar(PANDILLA[b.dataset.compa].elegido, `[data-compa="${b.dataset.compa}"]`);
});
document.addEventListener('change', e => {
  if (!e.target.matches('[data-pjcalla]')) return;
  store.set('pandillaCallada', !e.target.checked); esconder(); repintar(e.target.checked ? '¡Aquí estamos otra vez!' : 'Entendido. Aquí estaremos si nos buscas.', '[data-pjcalla]');
});
