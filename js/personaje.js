/* «¿Qué personaje eres?»: cuatro preguntas y un personaje de los clásicos, con su libro para leer.
   Es también la pregunta de la bienvenida. Se pinta igual en el diálogo de la entrada y en su página (#/personaje).
   El resultado queda en el dispositivo (stats.js) y en la copia de seguridad.
   Los textos no dicen si quien juega es hombre o mujer, y no cuentan qué pasa en el libro. */
import { esc, mini, store } from './util.js';
import { icono } from './iconos.js';
import { dibujo, dueno } from './pandilla.js';
import { compartirEnlace } from './compartir.js';
import * as stats from './stats.js';

/* n: cómo se dice en «Eres…» · o: su obra en el catálogo */
export const PERSONAJES = {
  quijote: { n: 'Don Quijote', o: 'don-quijote', d: 'Ves aventuras donde otros ven molinos. Puede que se rían, pero nadie sueña tan en grande como tú.' },
  sherlock: { n: 'Sherlock Holmes', o: 'banda-de-lunares', d: 'Te fijas en lo que nadie más ve. Contigo no sirven las excusas: ya notaste el barro en los zapatos.' },
  alicia: { n: 'Alicia', o: 'alicia', d: 'Si ves un conejo con reloj, vas detrás. Tu curiosidad te mete en líos y siempre te deja algo que contar.' },
  odiseo: { n: 'Odiseo', o: 'la-odisea', d: 'Cuando la fuerza no alcanza, usas la cabeza. Y por largo que sea el viaje, nunca olvidas a dónde vuelves.' },
  dracula: { n: 'Drácula', o: 'dracula', d: 'La noche es tu hora. Tienes misterio, buenos modales y cero ganas de madrugar.' },
  julieta: { n: 'Julieta', o: 'romeo-y-julieta', d: 'Sientes en mayúsculas. Cuando quieres a alguien, no hay muro ni apellido que te frene.' },
  jim: { n: 'Jim Hawkins', o: 'isla-del-tesoro', d: 'Primero dices que sí y después preguntas a dónde van. Con un mapa en la mano, no hay quien te pare.' },
  dorothy: { n: 'Dorothy', o: 'mago-de-oz', d: 'Haces equipo por donde pasas. Contigo hasta los más miedosos se animan a seguir el camino.' },
  mowgli: { n: 'Mowgli', o: 'libro-de-la-selva', d: 'Respiras mejor afuera que entre paredes. Aprendes las reglas de cada lugar y haces familia donde llegas.' },
  lupin: { n: 'Arsène Lupin', o: 'arsene-lupin', d: 'Encanto, ingenio y siempre un plan B. Cuando los demás se dan cuenta, tú ya saliste por la otra puerta.' },
  hamlet: { n: 'Hamlet', o: 'hamlet', d: 'Le das mil vueltas a todo. Haces las preguntas que nadie se atreve a hacer, y mejor si es de madrugada.' },
  lazaro: { n: 'Lázaro de Tormes', o: 'lazarillo', d: 'Con poco te las arreglas. Tienes chispa, calle y un hambre de vivir que no se te quita.' },
};
/* Cada respuesta suma 3, 2 y 1 puntos. Con este orden los doce salen: entre 11 y 30 de las 256 combinaciones cada uno.
   Si cambias una respuesta, vuelve a contarlas. */
export const PREGUNTAS = [
  { q: 'Tienes una tarde libre. ¿Qué haces?', r: [['Salgo sin plan, a ver qué pasa', 'alicia mowgli jim'], ['Me quedo en casa, con la luz bajita', 'dracula hamlet sherlock'], ['Busco a mi gente', 'dorothy julieta lazaro'], ['Empiezo un proyecto enorme', 'lupin quijote odiseo']] },
  { q: 'Te encuentras una puerta cerrada', r: [['La abro. Ya veré qué hay', 'jim alicia quijote'], ['Primero busco pistas', 'hamlet sherlock odiseo'], ['Consigo la llave. No preguntes cómo', 'lupin dracula lazaro'], ['Llamo a mis amigos y entramos en grupo', 'julieta mowgli dorothy']] },
  { q: '¿Qué te saca una sonrisa?', r: [['Una buena conversación de noche', 'dracula julieta hamlet'], ['Salirme con la mía', 'lazaro odiseo lupin'], ['Algo raro que nadie sabe explicar', 'sherlock alicia quijote'], ['Estar al aire libre', 'dorothy jim mowgli']] },
  { q: 'Quienes te conocen dicen que…', r: [['Nunca te rindes', 'quijote odiseo dorothy'], ['Siempre encuentras la salida', 'lazaro sherlock lupin'], ['Todo lo sientes muy fuerte', 'hamlet julieta dracula'], ['Te animas a todo', 'mowgli alicia jim']] },
];
export function resultado(respuestas) {
  const p = {};
  respuestas.forEach((r, i) => PREGUNTAS[i].r[r][1].split(' ').forEach((x, k) => { p[x] = (p[x] || 0) + 3 - k; }));
  const max = Math.max(...Object.values(p));
  return Object.keys(p).filter(x => p[x] === max).at(-1);
}
export const miPersonaje = () => PERSONAJES[stats.datos().personaje] ? { id: stats.datos().personaje, ...PERSONAJES[stats.datos().personaje] } : null;

/* catalogo: para las portadas · pie: el HTML de los botones de abajo, distinto en la entrada y en la página */
export function jugar(caja, catalogo, { pie = () => '', repetir = false } = {}) {
  const dadas = [];
  const poner = (html, foco) => { caja.innerHTML = `<div class="bv">${html}</div>`; caja.parentElement.scrollTop = 0; if (foco) caja.querySelector('h2')?.focus({ preventScroll: true }); };
  function pregunta(foco = true) {
    const i = dadas.length, { q, r } = PREGUNTAS[i];
    poner(`${dibujo('leechuza', { vivo: true })}<small class="jpaso">¿Qué personaje eres? · ${i + 1} de ${PREGUNTAS.length}</small><h2 tabindex="-1" autofocus>${q}</h2>
      <div class="jres">${r.map(([t], k) => `<button data-r="${k}">${t}</button>`).join('')}</div>
      <div class="row bvpie">${i ? '<button class="ghost" data-volver>Atrás</button>' : ''}${pie('pregunta')}</div>`, foco);
  }
  function final(foco = true) {
    const { n, o, d } = miPersonaje(), obra = catalogo.obras.find(x => x.id === o);
    const otras = (obra?.similares || []).map(id => catalogo.obras.find(x => x.id === id)).filter(Boolean).slice(0, 2);
    poner(`<small class="jpaso">Tu personaje</small>${obra ? `<a class="jcov" href="#/obra/${esc(o)}" tabindex="-1" aria-hidden="true"><img src="${esc(mini(obra.portada))}" alt=""></a>` : ''}<h2 tabindex="-1" autofocus>Eres ${esc(n)}</h2><p>${d}</p>
      ${obra ? `<div class="jacc"><a class="btn pri" href="#/obra/${esc(o)}">Leer ${esc(obra.titulo.replace(/^.*: /, ''))}</a><button data-comp>${icono('compartir')} Compartir</button></div>` : ''}
      ${otras.length ? `<p class="jmas">También te pueden gustar ${otras.map(x => `<a href="#/obra/${esc(x.id)}">${esc(x.titulo)}</a>`).join(' y ')}.</p>` : ''}
      <div class="row bvpie"><button class="ghost" data-otra>Repetir el test</button>${pie('final')}</div>`, foco);
  }
  caja.onclick = e => {
    const r = e.target.closest('[data-r]');
    if (r) {
      dadas.push(+r.dataset.r); if (dadas.length < PREGUNTAS.length) { pregunta(); return; }
      const id = resultado(dadas), o = catalogo.obras.find(x => x.id === PERSONAJES[id].o);
      stats.guardarPersonaje(id); if (o) store.set('gusto', dueno(o)); final(); // Explorar empieza por lo de su personaje
    } else if (e.target.closest('[data-volver]')) { dadas.pop(); pregunta(); }
    else if (e.target.closest('[data-otra]')) { dadas.length = 0; pregunta(); }
    else if (e.target.closest('[data-comp]')) compartirEnlace({ title: '¿Qué personaje eres?', text: `Soy ${miPersonaje().n}. ¿Y tú, qué personaje de los clásicos eres?`, url: 'https://leer.beltec.me/#/personaje', menu: 'Compartir resultado', conTexto: true });
  };
  if (miPersonaje() && !repetir) final(false); else pregunta(false);
}
export function vPersonaje(view, catalogo) {
  view.innerHTML = '<div class="wrap jpag"><div class="bvbox"></div></div>';
  jugar(view.querySelector('.bvbox'), catalogo, { pie: x => `<a class="btn ghost" href="#/${x === 'final' ? 'comunidad' : 'explorar'}">${x === 'final' ? 'Volver' : 'Salir'}</a>` });
}
