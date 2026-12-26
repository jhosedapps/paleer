/* Temporadas: en ciertas fechas, la portada grande de Explorar y una fila salen de una lista escogida a mano.
   La fila entra en el lugar de otra (QUITA), para que Explorar no crezca. Fuera de estas fechas todo queda como siempre.
   `desde` y `hasta` son mes-día, los dos incluidos y con la hora del dispositivo; una temporada puede pasar de un año a otro.
   La portada sigue el orden de `obras`, una por día, y al terminar la lista vuelve a empezar.
   `suelto` (opcional) es un capítulo que va de primero en la fila y abre directo en el lector. */
export const QUITA = 'un-rato'; // clave de FILAS, en main.js
export const TEMPORADAS = [
  { id: 'ano-nuevo', desde: '12-27', hasta: '01-15', lema: 'Empieza el año con un libro corto', fila: 'Cortos para empezar el año',
    suelto: { o: 'wuffle', c: 9, t: 'Año Nuevo y mucha nieve' },
    obras: ['tren-nocturno', 'liga-de-los-pelirrojos', 'alicia', 'tao-te-ching', 'lazarillo', 'manual-de-vida', 'cuentos-de-la-selva', 'ladron-de-finales', 'novela-en-el-tranvia', 'brevedad-de-la-vida', 'el-clavo'] },
  { id: 'amor', desde: '02-01', hasta: '02-29', lema: 'Febrero, mes del amor', fila: 'Historias de amor',
    obras: ['romeo-y-julieta', 'maria', 'orgullo-y-prejuicio', 'silva-poesias', 'pepita-jimenez', 'imre', 'cumbres-borrascosas', 'don-juan-tenorio', 'marianela', 'cuentos-de-amor', 'sab'] },
  { id: 'terror', desde: '10-01', hasta: '10-31', lema: 'Octubre de terror', fila: 'Para leer con la luz prendida',
    obras: ['cuentos-poe-terror', 'frankenstein', 'cuentos-quiroga', 'pickman', 'carmilla', 'llamada-de-cthulhu', 'doctor-jekyll', 'leyendas-becquer', 'dracula', 'casa-usher', 'fantasma-de-la-opera'] },
  { id: 'navidad', desde: '12-01', hasta: '12-26', lema: 'Historias para esta Navidad', fila: 'Para leer en familia',
    obras: ['raton-perez', 'navidad-en-las-montanas', 'edad-de-oro', 'wuffle', 'alicia', 'mago-de-oz', 'cuentos-de-la-selva', 'pinocho', 'pombo-cuentos', 'korosuke', 'cuentos-perrault'] }
];

const DIA = 864e5;
const mesDia = d => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* La temporada de esa fecha con sus obras del catálogo: `dest` va en la portada y `resto` en la fila. null si no hay. */
export function temporada(catalogo, hoy = new Date()) {
  const md = mesDia(hoy), t = TEMPORADAS.find(t => t.desde <= t.hasta ? md >= t.desde && md <= t.hasta : md >= t.desde || md <= t.hasta);
  if (!t) return null;
  const obra = id => catalogo.find(o => o.id === id), obras = t.obras.map(obra).filter(Boolean); // una obra retirada no deja hueco
  if (!obras.length) return null;
  const [mes, dia] = t.desde.split('-').map(Number), anio = hoy.getFullYear() - (md < t.desde ? 1 : 0);
  const n = Math.round((Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(anio, mes - 1, dia)) / DIA) % obras.length;
  const so = t.suelto && obra(t.suelto.o);
  return { ...t, dest: obras[n], resto: [...obras.slice(n + 1), ...obras.slice(0, n)], suelto: so ? { ...t.suelto, o: so } : null };
}
