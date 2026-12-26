/* «¿Qué leemos hoy?», en Explorar: la persona dice cuánto tiempo tiene y qué quiere sentir, y salen obras que cumplen.
   Con «10 minutos» salen cuentos y episodios sueltos, que abren directo en el lector. Los ánimos y los minutos vienen
   del catálogo (herramientas/animos.py). */
import { esc, mini } from './util.js';
import { icono } from './iconos.js';
import { dibujo } from './pandilla.js';

const TIEMPOS = [['corto', '10 minutos'], ['tarde', 'Una tarde'], ['dias', 'Varios días']];
const ANIMOS = [['reir', 'Reír'], ['amor', 'Suspirar'], ['miedo', 'Asustarme'], ['aventura', 'Una aventura'], ['misterio', 'Un misterio'], ['sonar', 'Soñar'], ['pensar', 'Pensar'], ['calma', 'Algo tranquilo']];
const CORTO = 12, TARDE = 180; // minutos; los mismos límites de herramientas/animos.py
const TANDA = 8;
let tiempo = '', animo = '', tanda = 0; // se quedan puestos al volver de una ficha

const cuanto = m => m < 60 ? `${m} min` : `${Math.round(m / 60)} h`;
const tiempoDe = o => o.minutos <= CORTO ? 'corto' : o.minutos <= TARDE ? 'tarde' : 'dias';

/* `leido(obra, capítulo)` devuelve 0 si no la ha abierto, 1 si la empezó y 2 si ya la leyó (sin capítulo, la obra entera).
   Primero va lo nuevo, y dentro de eso cambia cada día. Una misma obra no repite cuento hasta que salgan las demás. */
export function opciones(obras, { tiempo, animo }, leido, dia = Math.floor(Date.now() / 864e5)) {
  const va = l => !animo || l.includes(animo), l = [];
  obras.filter(o => o.animos).forEach((o, k) => {
    const giro = n => (k * 31 + dia * 17) % 97 + n * 97; // n: vuelta en la que sale
    if (tiempo === 'corto' && o.cortos) {
      const c = o.cortos.filter(c => va(c.a)).map(c => ({ o, c, visto: leido(o, c.c) })).sort((a, b) => (a.visto === 2) - (b.visto === 2));
      c.forEach((x, i) => l.push({ ...x, orden: giro((i + dia) % c.length) }));
    } else if (va(o.animos) && (!tiempo || tiempoDe(o) === tiempo)) l.push({ o, visto: leido(o), orden: giro(0) });
  });
  return l.sort((a, b) => a.visto - b.visto || a.orden - b.orden);
}

const tarjeta = ({ o, c, visto }) => `<a class="card" href="#/${c ? 'leer' : 'obra'}/${esc(o.id)}${c ? '/' + c.c : ''}"><div class="cover"><img src="${esc(mini(o.portada))}" alt="${c ? '' : esc(o.titulo)}" loading="lazy"><span class="tag">${visto === 2 ? 'Leído' : cuanto(c ? c.m : o.minutos)}</span></div>${c ? `<b>${esc(c.t)}</b>` : ''}<small>${esc(c ? o.titulo : o.autor)}</small></a>`;
const botones = (l, k, puesto) => l.map(([id, t]) => `<button data-${k}="${id}" aria-pressed="${id === puesto}">${t}</button>`).join('');

export const seccionQueLeer = obras => obras.some(o => o.animos) ? `<section class="ql" id="ql" aria-labelledby="qlT">
  <div class="qlh">${dibujo('leechuza')}<div><h2 id="qlT">¿Qué leemos hoy?</h2><p>Dime cuánto tiempo tienes, qué quieres sentir, o las dos cosas.</p></div></div>
  <h3 id="qlA">Tengo</h3><div class="qlt" role="group" aria-labelledby="qlA">${botones(TIEMPOS, 't', tiempo)}</div>
  <button class="qlm" data-mas aria-expanded="${!!animo}" aria-controls="qlQ">${animo ? 'Menos opciones' : 'Más opciones'}</button>
  <div id="qlQ"${animo ? '' : ' hidden'}><h3 id="qlB">Quiero</h3><div class="qla" role="group" aria-labelledby="qlB">${botones(ANIMOS, 'a', animo)}</div></div>
  <div class="qlr" aria-live="polite"></div></section>` : '';

export function conectarQueLeer(obras, leido) {
  const sec = document.getElementById('ql'); if (!sec) return;
  const res = sec.querySelector('.qlr');
  const pintar = () => {
    sec.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t ? b.dataset.t === tiempo : b.dataset.a === animo));
    if (!tiempo && !animo) { res.innerHTML = ''; return; }
    const l = opciones(obras, { tiempo, animo }, leido), n = Math.ceil(l.length / TANDA), i = n ? tanda % n : 0;
    res.innerHTML = l.length ? `<div class="rowc">${l.slice(i * TANDA, (i + 1) * TANDA).map(tarjeta).join('')}</div>${n > 1 ? `<button data-otras>${icono('otravez')} Ver otras</button>` : ''}`
      : '<p>Todavía no tenemos algo así. Prueba con otro tiempo.</p>';
  };
  sec.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('otras' in b.dataset) { tanda++; pintar(); res.querySelector('[data-otras]').focus({ preventScroll: true }); return; }
    if ('mas' in b.dataset) {
      const q = sec.querySelector('#qlQ'); q.hidden = !q.hidden;
      b.setAttribute('aria-expanded', !q.hidden); b.textContent = q.hidden ? 'Más opciones' : 'Menos opciones'; return;
    }
    if (b.dataset.t) tiempo = tiempo === b.dataset.t ? '' : b.dataset.t;
    else animo = animo === b.dataset.a ? '' : b.dataset.a;
    tanda = 0; pintar();
  };
  pintar();
}
