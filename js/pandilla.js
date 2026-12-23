/* La pandilla de Pa'leer: quién es cada uno, qué obras son suyas y qué dice.
   Los dibujos son data/pandilla/<id>.svg y se ponen como fondo (.pj en app.css), no como <img>: así los lectores no los
   confunden con las páginas del cómic o las imágenes del libro. Los gestos de Leechuza salen de herramientas/pandilla.mjs.
   Reglas: nunca encima del texto mientras se lee, frases cortas en español neutro, y nadie regaña ni presiona. */
import { store, esc } from './util.js';

const tiene = (o, ...l) => (o.generos || []).some(g => l.includes(g));

/* cap: al terminar un capítulo · fin: al terminar la obra · reco: en Explorar.
   Sirven para cualquier obra: no cuentan la trama ni opinan de lo que pasó, porque el capítulo pudo ser triste o duro. */
export const PANDILLA = {
  leechuza: {
    nombre: 'Leechuza', gusto: 'Terror y escalofríos', picks: ['cuentos-poe-terror', 'dracula', 'llamada-de-cthulhu'],
    cap: ['Otra estrella en tu cielo. Qué linda se ve.', 'Qué buen momento para leer.', 'Me gusta leer contigo.', 'La luna y yo te guardamos el lugar.', 'Un capítulo más, una luz más.', 'Yo también me quedé con los ojos bien abiertos.', 'Aquí me quedo, por si quieres compañía.', 'Shh. Escucha qué tranquilo quedó todo.'],
    fin: ['Llegaste hasta el final. Tu cielo brilla más.', 'Qué viaje tan bonito hicimos.', 'Esta historia ya vive en tu cielo.', 'La voy a recordar cada noche.'],
    asoma: ['Tu cielo se ve más lindo.', 'Toca aquí y te lo muestro.', 'Así brilla más la noche.', 'Yo cuido que siga brillando.'],
    reco: ['Para leer con la luz bajita.', 'Esta la leo cuando sale la luna.', 'Da un poquito de miedo. Yo te acompaño.', 'Una de mis favoritas de la noche.']
  },
  anteojo: {
    nombre: 'Anteojo', gusto: 'Novelas y clásicos', picks: ['isla-del-tesoro', 'don-quijote', 'romeo-y-julieta'],
    cap: ['¡Excelente capítulo! ¿Alguien ha visto mis gafas?', 'Iba a decir algo muy sabio, pero lo olvidé.', 'Tomé nota de todo. ¿Dónde dejé la nota?', 'Cada capítulo deja algo para pensar.', 'Lo leí tres veces. Dos fueron por accidente.', 'Mmm, interesante. Muy interesante.', 'Tanto pensar me dio hambre.', 'Los buenos libros se leen sin prisa.'],
    fin: ['¡Un clásico completo! Esto merece un aplauso.', 'Lo terminaste. Yo todavía busco mis gafas.', 'Un libro más en la memoria. Espero no perderlo.', 'Hoy sabemos algo que ayer no.'],
    reco: ['Un clásico que se deja querer.', 'Lo tengo subrayado casi entero.', 'Lo leí hace años. O fue ayer.', 'Para leer sin prisa.']
  },
  tucuento: {
    nombre: 'Tucuento', gusto: 'Cuentos cortos', picks: ['cuentos-de-la-selva', 'cuentos-perrault', 'liga-de-los-pelirrojos'],
    cap: ['¡Y eso no es nada! Espera a que veas lo que sigue.', '¡Otro más para la mochila!', '¡Este lo cuento yo en voz alta!', '¡Qué bien se lee contigo!', '¡Me quedé con ganas de más!', '¡Mi mochila ya casi no cierra!', '¡Uno más y afino la voz!', '¡Vamos volando!'],
    fin: ['¡Lo terminaste! Este va directo a mi mochila.', '¡Final! Ahora te toca contarlo a ti.', '¡Bravo! Ya tienes algo nuevo que contar.', '¡Completo! ¿Cuál abrimos después?'],
    reco: ['¡Este lo cuento siempre!', '¡Pruébalo en voz alta!', '¡Lo llevo en la mochila!', '¡Tiene mucho que contar!']
  },
  topoema: {
    nombre: 'Topoema', gusto: 'Poesía', picks: ['romancero-gitano', 'silva-poesias', 'azul'],
    cap: ['Suspiro... qué bonito estuvo eso.', 'Hay palabras que abrigan como una bufanda.', 'Me quedé pensando en un verso.', 'Leer despacio también es un arte.', 'Se me empañaron los ojos. Es la bufanda, seguro.', 'Qué bien suenan las palabras juntas.', 'Déjame suspirar un momento.', 'Guardé una línea cerca del corazón.'],
    fin: ['Se acabó, y ya lo extraño.', 'Suspiro largo. Muy largo.', 'Hay finales que se quedan contigo.', 'Lo guardo aquí, junto al corazón.'],
    reco: ['Me hizo suspirar dos veces.', 'Léelo despacio.', 'Hay un verso aquí que es para ti.', 'Para un ratito tranquilo.']
  },
  anonimono: {
    nombre: 'Anónimono', gusto: 'Cómics y manga', picks: ['pepper-carrot', 'korosuke', 'little-nemo'],
    cap: ['Yo ya sé qué pasa después. Pero no diré nada.', 'Dejé una pista por ahí. ¿La viste?', 'Nadie me vio leer este capítulo. Nadie.', 'Interesante... muy interesante.', 'Mi capa y yo aprobamos este capítulo.', 'Tengo una teoría. Es secreta.', 'Yo no estuve aquí. Tú tampoco.', 'Los detalles, siempre los detalles.'],
    fin: ['Caso cerrado. Por ahora.', 'Yo sabía el final. Desde el principio.', 'Terminaste. Tu secreto está a salvo conmigo.', 'Misión cumplida. Desaparezco.'],
    reco: ['No le digas a nadie que te lo dije.', 'Fíjate bien en los detalles.', 'Encontré esto. No preguntes dónde.', 'Es un secreto a voces.']
  }
};
export const IDS = Object.keys(PANDILLA);

/* De quién es una obra del catálogo. El orden importa: gana la primera regla que se cumple. */
export function dueno(o) {
  if (o.tipo === 'comic') return 'anonimono';
  if (tiene(o, 'Terror')) return 'leechuza';
  if ((o.generos || []).slice(0, 2).includes('Poesía')) return 'topoema';
  if (tiene(o, 'Misterio') && !tiene(o, 'Novela', 'Teatro')) return 'anonimono';
  if (tiene(o, 'Cuentos', 'Relatos', 'Infantil') && !tiene(o, 'Historia')) return 'tucuento';
  return 'anteojo';
}

/* pose: '' o 'dormida' (solo Leechuza) · vivo: respira y parpadea, para cuando sale en grande */
export const dibujo = (id, { cls = '', pose = '', vivo = false, nombre = '' } = {}) =>
  `<i class="pj pj-${id}${pose ? ' ' + pose : ''}${vivo ? ' vivo' : ''}${cls ? ' ' + cls : ''}" ${nombre ? `role="img" aria-label="${esc(nombre)}"` : 'aria-hidden="true"'}></i>`;

/* Una frase al azar que no sea de las últimas que dijo */
export function frase(id, tipo) {
  const l = PANDILLA[id][tipo], usadas = store.get('frases', {}), k = id + tipo, ult = (usadas[k] || []).slice(-Math.floor(l.length * .6));
  const libres = l.map((_, i) => i).filter(i => !ult.includes(i)), i = libres[Math.floor(Math.random() * libres.length)];
  usadas[k] = [...ult, i]; store.set('frases', usadas);
  return l[i];
}

/* Al terminar un capítulo (los dos lectores). `it.dueno` lo pone main.js con la obra del catálogo; los archivos propios
   no tienen género: los cómics son de Anónimono y los libros de Leechuza. */
let dicho = {}; // el lector vuelve a pintar el final al cambiar de modo: que no cambie la frase
export function finCapitulo(it, ch, ultimo, completa) {
  const id = it.dueno || (it.tipo === 'comic' ? 'anonimono' : 'leechuza'), clave = `${it.id}:${ch}`;
  if (dicho.clave !== clave) dicho = { clave, t: frase(id, ultimo ? 'fin' : 'cap'), l: completa && id !== 'leechuza' ? frase('leechuza', 'fin') : '' };
  return `<div class="pjfin">${dibujo(id)}<p><b>${PANDILLA[id].nombre}</b>${esc(dicho.t)}</p></div>
    ${completa && it.obra ? `<a class="pjcielo" href="#/cielo/${esc(it.obra)}">${dicho.l ? dibujo('leechuza') : ''}<span>${esc(dicho.l)}<b>Ver en tu cielo</b></span></a>` : ''}`;
}

/* Explorar: una obra de cada uno, que cambia cada día. Primero lo que la persona no ha abierto. */
export function recomendados(obras, abierta, dia = Math.floor(Date.now() / 864e5)) {
  const gusto = store.get('gusto'), orden = [...IDS].sort((a, b) => (b === gusto) - (a === gusto));
  return orden.map((id, k) => {
    const suyas = obras.filter(o => dueno(o) === id), nuevas = suyas.filter(o => !abierta(o)), l = nuevas.length ? nuevas : suyas;
    return l.length && { id, o: l[(dia * 7 + k) % l.length], frase: PANDILLA[id].reco[(dia + k) % PANDILLA[id].reco.length] };
  }).filter(Boolean);
}
export const tarjetaReco = r => `<a class="pjreco pjc-${r.id}" href="#/obra/${esc(r.o.id)}">${dibujo(r.id)}<div><span><b>${PANDILLA[r.id].nombre}</b>${esc(r.frase)}</span>
  <div><img src="${esc(r.o.portada)}" alt="" loading="lazy" width="52" height="78"><p><b>${esc(r.o.titulo)}</b><small>${esc(r.o.autor)}</small></p></div></div></a>`;

/* Bienvenida: las tres obras para cada respuesta */
export function tresPara(id, obras) {
  const l = PANDILLA[id].picks.map(x => obras.find(o => o.id === x)).filter(Boolean);
  return [...l, ...obras.filter(o => dueno(o) === id && !l.includes(o))].slice(0, 3);
}

/* Leechuza se asoma un momento, fuera del lector, cuando lo leído prendió estrellas */
let quitar = 0;
export function asomar(titulo, texto, href) {
  esconder();
  const a = document.createElement('a');
  a.className = 'pjasoma'; a.href = href; a.setAttribute('role', 'status');
  a.innerHTML = `${dibujo('leechuza')}<span><b>${esc(titulo)}</b>${esc(texto)}</span>`;
  a.onclick = esconder;
  document.body.append(a); quitar = setTimeout(esconder, 6000);
}
export function esconder() { clearTimeout(quitar); document.querySelector('.pjasoma')?.remove(); }
