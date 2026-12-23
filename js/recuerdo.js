/* «¿En qué iba?»: al volver a un libro después de varios días recuerda lo que pasó, sin adelantar nada.
   - Obras del catálogo con historia: un resumen corto por capítulo, escrito a mano (data/recuerdos/<id>.json). Solo se
     muestran los capítulos anteriores al actual que la persona ya leyó.
   - Cualquier libro, también los archivos propios: lo último que leyó, sacado de su propio texto. No sale del dispositivo. */
import { $$, esc, openSheet, closeSheet } from './util.js';
import { DB } from './db.js';
import { PANDILLA, dibujo } from './pandilla.js';

const DIAS = 3, ULTIMOS = 3;
const FRASES = {
  leechuza: 'Te guardé el lugar. Ibas por aquí.',
  anteojo: 'Tomé nota de todo. ¡Y esta vez la encontré!',
  tucuento: '¡Yo te lo cuento! Ibas en lo mejor.',
  topoema: 'Volvamos despacio a donde lo dejaste.',
  anonimono: 'Reuní las pistas. Solo las que ya conoces.'
};
const vistos = new Set(); // una vez por libro mientras la app esté abierta

/* ¿Hay algo que recordar? No al puro comienzo, ni si ya llegó al final. */
export function hayRecuerdo(it, pos = it?.progress) {
  if (it?.tipo !== 'libro' || !it.progress?.started || !pos) return false;
  if (it.terminado && pos.ch >= it.caps.length - 1) return false;
  return pos.ch > 0 || pos.p > 2;
}
export const tocaRecordar = (it, ultima) => !!ultima && Date.now() - ultima >= DIAS * 864e5 && !vistos.has(it.id) && hayRecuerdo(it);

/* Los resúmenes se guardan con el libro, para tenerlos sin conexión. `it.recuerdos` es la versión que trae el catálogo. */
export async function traerResumenes(it, espera = 4000) {
  if (!it.obra || !it.recuerdos) return [];
  const k = `${it.id}:recuerdos`, g = await DB.blob(k);
  if (g?.v === it.recuerdos) return g.caps;
  try {
    const r = await fetch(`data/recuerdos/${it.obra}.json?v=${it.recuerdos}`, { signal: AbortSignal.timeout(espera) });
    if (!r.ok) throw new Error('red');
    const { caps } = await r.json();
    await DB.putBlobs([[k, { v: it.recuerdos, caps }]]);
    return caps;
  } catch { return g?.caps || []; }
}

/* Los párrafos de un capítulo, contados igual que en el lector (data-i): el 0 es el título. Sin los números de estrofa. */
async function parrafos(it, ch) {
  const d = new DOMParser().parseFromString(await DB.blob(`${it.id}:c:${ch}`) || '', 'text/html').body;
  const plano = x => (x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const els = [...d.children];
  if (els[0] && /^H[1-4]$/.test(els[0].tagName) && plano(els[0].textContent) === plano(it.caps[ch].t)) els.shift();
  $$('br', d).forEach(b => b.replaceWith('\n'));
  return els.map(e => /^H[1-6]$/.test(e.tagName) ? '' : e.textContent.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/^\s*\d+[.ªº]?\s*$/gm, '').trim());
}
/* Lo que quedó justo antes de donde va. Si apenas empieza el capítulo, el final del anterior. */
async function ultimoLeido(it, { ch, p }) {
  let l = (await parrafos(it, ch)).slice(0, Math.max(0, p - 1)).filter(Boolean);
  if (!l.length && ch > 0 && it.caps[ch - 1].leido) l = (await parrafos(it, ch - 1)).filter(Boolean);
  let t = '';
  while (l.length && t.length < 180) t = l.pop() + (t && '\n' + t);
  if (t.length <= 420) return t;
  const fin = t.slice(-400), corte = fin.search(/[.!?…»]\s+(?=[«¿¡—A-ZÁÉÍÓÚÑ])/);
  return '… ' + (corte >= 0 && corte < 250 ? fin.slice(corte + 1) : fin.slice(fin.indexOf(' '))).trim();
}

/* Abre la hoja. `pos` es donde va ahora; `seguir`, lo que hace el botón. Devuelve false si no había nada que mostrar. */
export async function abrirRecuerdo(it, { pos = it.progress, seguir = null, espera, vigente = () => true } = {}) {
  const [res, ultimo] = await Promise.all([traerResumenes(it, espera), ultimoLeido(it, pos)]);
  // si el libro guardado es otra edición, los capítulos no coinciden
  const antes = res.length === it.caps.length ? it.caps.flatMap((c, i) => i < pos.ch && c.leido && res[i] ? [{ t: c.t, r: res[i] }] : []) : [];
  if (!vigente() || !antes.length && !ultimo) return false;
  vistos.add(it.id);
  const quien = it.dueno || 'leechuza', ocultos = Math.max(0, antes.length - ULTIMOS);
  const box = openSheet(`<div class="rec"><h3>¿En qué iba?</h3>
    <div class="pjfin">${dibujo(quien)}<p><b>${PANDILLA[quien].nombre}</b>${esc(FRASES[quien])}</p></div>
    ${antes.length ? `${ocultos ? '<button class="ghost" data-todo>Ver todo desde el principio</button>' : ''}<ol>${antes.map((x, i) => `<li${i < ocultos ? ' hidden' : ''}><b>${esc(x.t)}</b>${esc(x.r)}</li>`).join('')}</ol>` : ''}
    ${ultimo ? `<h4>Lo último que leíste</h4><blockquote>${esc(ultimo)}</blockquote>` : ''}
    <div class="recok"><button class="pri" data-ok>Seguir leyendo</button></div></div>`);
  box.scrollTop = 0;
  box.onclick = e => {
    if (e.target.closest('[data-todo]')) { $$('li[hidden]', box).forEach(li => li.hidden = false); e.target.remove(); box.scrollTop = 0; }
    else if (e.target.closest('[data-ok]')) { closeSheet(); seguir?.(); }
  };
  return true;
}
