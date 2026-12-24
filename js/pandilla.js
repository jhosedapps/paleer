/* La pandilla de Pa'leer: quién es cada uno, qué obras son suyas y qué dice.
   Los dibujos son data/pandilla/<id>.svg y se ponen como fondo (.pj en app.css), no como <img>: así los lectores no los
   confunden con las páginas del cómic o las imágenes del libro. Los gestos de Leechuza salen de herramientas/pandilla.mjs.
   Reglas: nunca encima del texto mientras se lee, frases cortas en español neutro, y nadie regaña ni presiona. */
import { store, esc, mini } from './util.js';
import * as stats from './stats.js';

const tiene = (o, ...l) => (o.generos || []).some(g => l.includes(g));

/* cap: al terminar un capítulo · fin: al terminar la obra · reco: en Explorar · saludo y nuevo: el saludo del día, con {t} en
   lugar del título de lo que se está leyendo o de una obra nueva · toca: al tocarlo · elegido: al escogerlo de compañero ·
   amigo: las que suma en cada nivel de amistad.
   Sirven para cualquier obra: no cuentan la trama ni opinan de lo que pasó, porque el capítulo pudo ser triste o duro. */
export const PANDILLA = {
  leechuza: {
    nombre: 'Leechuza', gusto: 'Terror y escalofríos', lee: 'terror', picks: ['cuentos-poe-terror', 'dracula', 'llamada-de-cthulhu'],
    cap: ['Otra estrella en tu cielo. Qué linda se ve.', 'Qué buen momento para leer.', 'Me gusta leer contigo.', 'La luna y yo te guardamos el lugar.', 'Un capítulo más, una luz más.', 'Yo también me quedé con los ojos bien abiertos.', 'Aquí me quedo, por si quieres compañía.', 'Shh. Escucha qué tranquilo quedó todo.'],
    fin: ['Llegaste hasta el final. Tu cielo brilla más.', 'Qué viaje tan bonito hicimos.', 'Esta historia ya vive en tu cielo.', 'La voy a recordar cada noche.'],
    asoma: ['Tu cielo se ve más lindo.', 'Toca aquí y te lo muestro.', 'Así brilla más la noche.', 'Yo cuido que siga brillando.'],
    reco: ['Para leer con la luz bajita.', 'Esta la leo cuando sale la luna.', 'Da un poquito de miedo. Yo te acompaño.', 'Una de mis favoritas de la noche.'],
    saludo: ['{t} te está esperando.', 'Te guardé el lugar en {t}.', '¿Seguimos con {t}?'],
    nuevo: ['Hoy pensé en ti y te guardé {t}.', 'Encontré algo para ti: {t}.', 'La luna me recomendó {t}.'],
    toca: ['Puedo girar la cabeza. ¿Tú no?', '¿Uh? ¿Quién anda ahí?', 'Me haces cosquillas en las plumas.', 'Estaba contando estrellas. Voy por mil.', 'Mira lo que sé hacer.'],
    elegido: 'Qué alegría. Vamos a leer juntos muchas noches.',
    amigo: [['Ya reconozco tu manera de pasar las páginas.', 'Te guardé la rama más cómoda.', 'Cuando lees tú, la noche se siente tibia.'], ['Le puse tu nombre a una estrella. Es la que parpadea.', 'Las otras lechuzas ya me preguntan por ti.', 'Contigo ni la oscuridad asusta.'], ['Si algún día me quedo dormida, cuéntame tú el final.', 'De todas las ventanas con luz, la tuya es mi favorita.', 'Mi cielo era más chiquito antes de conocerte.']]
  },
  anteojo: {
    nombre: 'Anteojo', gusto: 'Novelas y clásicos', lee: 'novelas y clásicos', picks: ['isla-del-tesoro', 'don-quijote', 'romeo-y-julieta'],
    cap: ['¡Excelente capítulo! ¿Alguien ha visto mis gafas?', 'Iba a decir algo muy sabio, pero lo olvidé.', 'Tomé nota de todo. ¿Dónde dejé la nota?', 'Cada capítulo deja algo para pensar.', 'Lo leí tres veces. Dos fueron por accidente.', 'Mmm, interesante. Muy interesante.', 'Tanto pensar me dio hambre.', 'Los buenos libros se leen sin prisa.'],
    fin: ['¡Un clásico completo! Esto merece un aplauso.', 'Lo terminaste. Yo todavía busco mis gafas.', 'Un libro más en la memoria. Espero no perderlo.', 'Hoy sabemos algo que ayer no.'],
    reco: ['Un clásico que se deja querer.', 'Lo tengo subrayado casi entero.', 'Lo leí hace años. O fue ayer.', 'Para leer sin prisa.'],
    saludo: ['Dejé un separador en {t}. O eso creo.', '{t} sigue abierto donde ibas.', 'Estaba pensando en {t}. ¿Seguimos?'],
    nuevo: ['Buscando mis gafas encontré {t}.', 'Hoy toca {t}. Lo tengo anotado.', 'Si me preguntas a mí, {t}.'],
    toca: ['¡Mis gafas! ¿Dónde están mis gafas?', 'Ah, las tenía puestas.', 'Un momento, perdí la página.', 'Sin gafas todo parece un poema borroso.', '¿Nos conocemos? Espera, me pongo las gafas.'],
    elegido: '¡Un honor! Voy a anotarlo para no olvidarlo.',
    amigo: [['Tu nombre sí me lo aprendí. A la primera.', 'Contigo entiendo mejor los capítulos.', 'Te presto mi lápiz. Si lo encuentro.'], ['Le conté a mi abuelo que lees conmigo. Se emocionó.', 'Ya no busco las gafas. Te pregunto a ti.', 'Escribí algo sobre ti en el margen.'], ['Se me olvida todo, menos leer contigo.', 'El mejor capítulo es el que leemos juntos.', 'De todos mis libros, el tuyo es el que quiero leer.']]
  },
  tucuento: {
    nombre: 'Tucuento', gusto: 'Cuentos cortos', lee: 'cuentos', picks: ['cuentos-de-la-selva', 'cuentos-perrault', 'liga-de-los-pelirrojos'],
    cap: ['¡Y eso no es nada! Espera a que veas lo que sigue.', '¡Otro más para la mochila!', '¡Este lo cuento yo en voz alta!', '¡Qué bien se lee contigo!', '¡Me quedé con ganas de más!', '¡Mi mochila ya casi no cierra!', '¡Uno más y afino la voz!', '¡Vamos volando!'],
    fin: ['¡Lo terminaste! Este va directo a mi mochila.', '¡Final! Ahora te toca contarlo a ti.', '¡Bravo! Ya tienes algo nuevo que contar.', '¡Completo! ¿Cuál abrimos después?'],
    reco: ['¡Este lo cuento siempre!', '¡Pruébalo en voz alta!', '¡Lo llevo en la mochila!', '¡Tiene mucho que contar!'],
    saludo: ['¡{t} quedó en lo mejor!', '¡Llegaste! ¿Seguimos con {t}?', '¡Traigo {t} en la mochila!'],
    nuevo: ['¡Mira lo que traje hoy: {t}!', '¡Tienes que conocer {t}!', '¡Hoy se me antoja contar {t}!'],
    toca: ['¡Uy, se me volaron las letras!', '¡Agarra esa ñ, que se escapa!', '¡Otra vez, otra vez!', '¡Cuidado con la mochila!', '¡Había una vez un tucán con cosquillas!'],
    elegido: '¡Sí! ¡Me pido la mochila de los cuentos!',
    amigo: [['¡Te guardé un puesto en primera fila!', '¡Ya sé qué voz te gusta más!', '¡Tu risa sale en mis cuentos!'], ['¡Inventé un cuento y tú eres quien salva el día!', '¡En la selva ya todos saben quién eres!', '¡Te dejo cargar la mochila un rato!'], ['¡La mitad de mis cuentos ya son tuyos!', '¡Contigo hasta las comas suenan bien!', '¡Había una vez dos amigos que leían. Somos nosotros!']]
  },
  topoema: {
    nombre: 'Topoema', gusto: 'Poesía', lee: 'poesía', picks: ['romancero-gitano', 'silva-poesias', 'azul'],
    cap: ['Suspiro... qué bonito estuvo eso.', 'Hay palabras que abrigan como una bufanda.', 'Me quedé pensando en un verso.', 'Leer despacio también es un arte.', 'Se me empañaron los ojos. Es la bufanda, seguro.', 'Qué bien suenan las palabras juntas.', 'Déjame suspirar un momento.', 'Guardé una línea cerca del corazón.'],
    fin: ['Se acabó, y ya lo extraño.', 'Suspiro largo. Muy largo.', 'Hay finales que se quedan contigo.', 'Lo guardo aquí, junto al corazón.'],
    reco: ['Me hizo suspirar dos veces.', 'Léelo despacio.', 'Hay un verso aquí que es para ti.', 'Para un ratito tranquilo.'],
    saludo: ['{t} preguntó por ti.', 'Quedó un suspiro a medias en {t}.', 'Volvamos despacito a {t}.'],
    nuevo: ['Hoy es un buen día para {t}.', 'Te dejo {t} sobre la mesa.', 'Me acordé de ti con {t}.'],
    toca: ['Ay... qué suspiro me sacaste.', 'Cuidado, tengo el corazón blandito.', 'Me hiciste sonrojar.', 'Un abrazo de topo para ti.', 'Se me escapó un corazón. Dos.'],
    elegido: 'Suspiro... me elegiste a mí.',
    amigo: [['Te tejí un pedacito de bufanda.', 'Ya sé qué silencios te gustan.', 'Tu nombre rima con algo bonito. Lo estoy buscando.'], ['Encontré la rima. Es un secreto por ahora.', 'Guardo tus lecturas donde guardo las flores.', 'La bufanda alcanza para dos.'], ['Eres mi verso favorito.', 'Cavé un túnel hasta tu estante, por si te extraño.', 'Hay amistades que son un poema largo.']]
  },
  anonimono: {
    nombre: 'Anónimono', gusto: 'Cómics y manga', lee: 'cómics y manga', picks: ['pepper-carrot', 'korosuke', 'little-nemo'],
    cap: ['Yo ya sé qué pasa después. Pero no diré nada.', 'Dejé una pista por ahí. ¿La viste?', 'Nadie me vio leer este capítulo. Nadie.', 'Interesante... muy interesante.', 'Mi capa y yo aprobamos este capítulo.', 'Tengo una teoría. Es secreta.', 'Yo no estuve aquí. Tú tampoco.', 'Los detalles, siempre los detalles.'],
    fin: ['Caso cerrado. Por ahora.', 'Yo sabía el final. Desde el principio.', 'Terminaste. Tu secreto está a salvo conmigo.', 'Misión cumplida. Desaparezco.'],
    reco: ['No le digas a nadie que te lo dije.', 'Fíjate bien en los detalles.', 'Encontré esto. No preguntes dónde.', 'Es un secreto a voces.'],
    saludo: ['Alguien dejó {t} a medias. No diré quién.', 'Pssst. {t}. Donde ibas.', 'La pista sigue en {t}.'],
    nuevo: ['Pssst. {t}. Tú no me viste.', 'Mis fuentes dicen que {t} te va a gustar.', 'Alguien dejó esto para ti: {t}.'],
    toca: ['No me viste. Aquí no hay nadie.', '¿Cómo supiste que era yo?', 'Era una prueba. La pasaste.', 'Mi capa no es de adorno. Creo.', 'Shh. Me estoy escondiendo.'],
    elegido: 'Trato hecho. Nadie tiene que saberlo.',
    amigo: [['Te voy a dar un nombre clave. Pronto.', 'Confío en ti. Un poco.', 'Conoces mi escondite. Que quede entre nosotros.'], ['Tu nombre clave es Página Veloz.', 'Hay una capa de tu talla. No diré dónde.', 'Eres mi mejor agente. No se lo digas a los demás.'], ['A ti sí te diría quién soy. Algún día.', 'Con amigos así, ¿quién necesita antifaz?', 'Caso resuelto: la pista eras tú.']]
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

/* pose: '' o 'dormida' (solo Leechuza) · vivo: respira y parpadea, para cuando sale en grande · toca: reacciona al tocarlo (js/companero.js) */
export const dibujo = (id, { cls = '', pose = '', vivo = false, nombre = '', toca = false } = {}) =>
  `<i class="pj pj-${id}${pose ? ' ' + pose : ''}${vivo ? ' vivo' : ''}${cls ? ' ' + cls : ''}" ${toca ? `data-toca="${id}" role="button" tabindex="0" aria-label="Tocar a ${PANDILLA[id].nombre}"` : nombre ? `role="img" aria-label="${esc(nombre)}"` : 'aria-hidden="true"'}></i>`;

/* Cada uno se hace más amigo con el tiempo que la persona lee lo suyo. Cada nivel suma frases (`amigo`) al terminar capítulos. */
export const NIVELES = [[0, 'Se están conociendo'], [900, 'Se caen bien'], [3600, 'Son amigos'], [14400, 'Inseparables']]; // segundos leídos
let deQuien = {}; // id de la obra → personaje
export function conocer(obras) { deQuien = Object.fromEntries(obras.map(o => ['cat-' + o.id, dueno(o)])); }
/* Los archivos propios no tienen género: los cómics son de Anónimono y los libros de Leechuza */
const hablaDe = it => deQuien[it.id] || (it.tipo === 'comic' ? 'anonimono' : 'leechuza');
export function amistad(id) {
  const seg = Object.values(stats.datos().obras).filter(o => hablaDe(o) === id).reduce((a, o) => a + (o.seg || 0), 0);
  const n = NIVELES.filter(([s]) => seg >= s).length - 1;
  return { seg, n, nombre: NIVELES[n][1], falta: NIVELES[n + 1] ? NIVELES[n + 1][0] - seg : 0 };
}

/* El compañero elegido en Perfil (va en la copia de seguridad) y el interruptor para que no aparezcan (es de cada celular) */
export const companero = () => PANDILLA[stats.datos().compa] ? stats.datos().compa : null;
export const callados = () => store.get('pandillaCallada', false);

/* Una frase al azar que no sea de las últimas que dijo. Al subir de nivel, primero estrena una de las nuevas. */
export function frase(id, tipo) {
  const p = PANDILLA[id], n = tipo === 'cap' ? amistad(id).n : 0, l = [...p[tipo], ...p.amigo.slice(0, n).flat()];
  const usadas = store.get('frases', {}), k = id + tipo, ult = (usadas[k] || []).slice(-Math.floor(l.length * .6));
  const estrena = n > (usadas[id + 'nivel'] || 0); if (estrena) usadas[id + 'nivel'] = n;
  const libres = l.map((_, i) => i).filter(i => estrena ? i >= l.length - p.amigo[n - 1].length : !ult.includes(i)), i = libres[Math.floor(Math.random() * libres.length)];
  usadas[k] = [...ult, i]; store.set('frases', usadas);
  return l[i];
}

/* Al terminar un capítulo (los dos lectores) habla el personaje de ese género o, más de la mitad de las veces, el compañero.
   Al terminar la obra salen los cinco; el lector llama a celebrar() cuando la persona llega hasta ahí. */
let dicho = {}; // el lector vuelve a pintar el final al cambiar de modo: que no cambie la frase
export function finCapitulo(it, ch, ultimo, completa) {
  const cielo = completa && it.obra ? `<a class="pjcielo" href="#/cielo/${esc(it.obra)}"><b>Ver en tu cielo</b></a>` : '';
  if (callados()) return cielo;
  const clave = `${it.id}:${ch}:${ultimo}`, compa = companero();
  if (dicho.clave !== clave) { const id = compa && Math.random() < .6 ? compa : hablaDe(it); dicho = { clave, id, t: frase(id, ultimo || completa ? 'fin' : 'cap') }; }
  const { id, t } = dicho, globo = `<p aria-live="polite"><b>${PANDILLA[id].nombre}</b><span>${esc(t)}</span></p>`;
  if (!completa) return `<div class="pjfin">${dibujo(id, { toca: true })}${globo}</div>`;
  const otros = IDS.filter(x => x !== id), fila = [otros[0], otros[1], id, otros[2], otros[3]];
  return `<div class="pjfiesta"><div>${fila.map(x => dibujo(x, { toca: true, cls: x === id ? 'yo' : '' })).join('')}${'<u></u>'.repeat(12)}</div>${globo}</div>${cielo}`;
}
export function celebrar() { document.querySelector('.breader:not([hidden]) .pjfiesta,.reader:not([hidden]) .pjfiesta')?.classList.add('ya'); }

/* Explorar: una obra de cada uno, que cambia cada día. Primero lo que la persona no ha abierto. */
export function recomendados(obras, abierta, dia = Math.floor(Date.now() / 864e5)) {
  const gusto = companero() || store.get('gusto'), orden = [...IDS].sort((a, b) => (b === gusto) - (a === gusto));
  return orden.map((id, k) => {
    const suyas = obras.filter(o => dueno(o) === id), nuevas = suyas.filter(o => !abierta(o)), l = nuevas.length ? nuevas : suyas;
    return l.length && { id, o: l[(dia * 7 + k) % l.length], frase: PANDILLA[id].reco[(dia + k) % PANDILLA[id].reco.length] };
  }).filter(Boolean);
}
export const tarjetaReco = r => `<a class="pjreco pjc-${r.id}" href="#/obra/${esc(r.o.id)}">${dibujo(r.id)}<div><span><b>${PANDILLA[r.id].nombre}</b>${esc(r.frase)}</span>
  <div><img src="${esc(mini(r.o.portada))}" alt="" loading="lazy" width="52" height="78"><p><b>${esc(r.o.titulo)}</b><small>${esc(r.o.autor)}</small></p></div></div></a>`;

/* Bienvenida: las tres obras para cada respuesta */
export function tresPara(id, obras) {
  const l = PANDILLA[id].picks.map(x => obras.find(o => o.id === x)).filter(Boolean);
  return [...l, ...obras.filter(o => dueno(o) === id && !l.includes(o))].slice(0, 3);
}

/* Uno de ellos se asoma un momento, fuera del lector, y se va solo */
let quitar = 0;
export function asomar(id, titulo, texto, href) {
  esconder(); if (callados()) return;
  const a = document.createElement('a');
  a.className = 'pjasoma'; a.href = href; a.setAttribute('role', 'status');
  a.innerHTML = `${dibujo(id)}<span><b>${esc(titulo)}</b>${esc(texto)}</span>`;
  a.onclick = esconder;
  document.body.append(a); quitar = setTimeout(esconder, 7000);
}
export function esconder() { clearTimeout(quitar); document.querySelector('.pjasoma')?.remove(); }
