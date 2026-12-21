/* Estadísticas de lectura guardadas en el dispositivo.
   Sirven para el Perfil y el resumen anual. Los "más leídos" públicos solo
   contarán obras del catálogo (origen 'catalogo'); los archivos propios nunca se envían. */
import { store, hoy } from './util.js';

const S = store.get('stats', { dias: {}, obras: {}, caps: 0, terminados: [] });
let t0 = 0, actual = null, tick;

function save() { store.set('stats', S); }

export function empezar(item) {
  parar();
  actual = { id: item.id, titulo: item.titulo, tipo: item.tipo, origen: item.origen, autor: item.autor || '' };
  t0 = Date.now();
  tick = setInterval(acumular, 15000);
}
function acumular() {
  if (!actual || document.hidden) { t0 = Date.now(); return; }
  const s = Math.min(60, Math.round((Date.now() - t0) / 1000)); t0 = Date.now();
  if (s <= 0) return;
  const d = hoy();
  S.dias[d] = (S.dias[d] || 0) + s;
  const o = S.obras[actual.id] || (S.obras[actual.id] = { ...actual, seg: 0, primero: d });
  o.seg += s; o.ultimo = d; o.titulo = actual.titulo;
  save();
}
export function parar() { if (actual) acumular(); clearInterval(tick); actual = null; }
document.addEventListener('visibilitychange', () => { if (document.hidden) acumular(); else t0 = Date.now(); });

export function capituloLeido() { S.caps++; const m = hoy().slice(0, 7); S.capsMes = S.capsMes || {}; S.capsMes[m] = (S.capsMes[m] || 0) + 1; save(); }
export function terminado(id) { if (!S.terminados.includes(id)) { S.terminados.push(id); save(); } }

export function resumen(anio = new Date().getFullYear()) {
  const dias = Object.entries(S.dias).filter(([d]) => d.startsWith(anio + ''));
  const seg = dias.reduce((a, [, s]) => a + s, 0);
  const obras = Object.values(S.obras).filter(o => (o.ultimo || '').startsWith(anio + '')).sort((a, b) => b.seg - a.seg);
  const total = Object.values(S.dias).reduce((a, s) => a + s, 0);
  // racha de días seguidos hasta hoy
  let racha = 0; const d = new Date();
  if (!S.dias[hoy(d)]) d.setDate(d.getDate() - 1);
  while (S.dias[hoy(d)]) { racha++; d.setDate(d.getDate() - 1); }
  const porMes = Array(12).fill(0); dias.forEach(([k, s]) => porMes[+k.slice(5, 7) - 1] += s);
  const mejorMes = porMes.indexOf(Math.max(...porMes));
  return { seg, total, obras, racha, diasLeidos: dias.length, caps: S.caps, terminados: S.terminados.length, mejorMes: seg ? mejorMes : -1,
    libros: obras.filter(o => o.tipo === 'libro').length, comics: obras.filter(o => o.tipo === 'comic').length };
}
export const fmtTiempo = s => s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(s < 36000 ? 1 : 0).replace('.0', '').replace('.', ',')} h`;

/* Retos del mes: se calculan en el dispositivo, sin cuentas. */
const LATAM = ['cuentos-quiroga', 'martin-fierro', 'tradiciones-peruanas', 'azul', 'edad-de-oro', 'facundo', 'sab'];
export function retos() {
  const m = hoy().slice(0, 7);
  const dias = Object.entries(S.dias).filter(([d]) => d.startsWith(m));
  const seg = dias.reduce((a, [, s]) => a + s, 0);
  const delMes = Object.values(S.obras).filter(o => (o.ultimo || '').startsWith(m) && o.origen === 'catalogo');
  const { racha } = resumen();
  return [
    { ico: 'calendario', t: '10 días', d: 'Lee 10 días distintos este mes', v: dias.length, meta: 10 },
    { ico: 'libro', t: '15 capítulos', d: 'Termina 15 capítulos', v: (S.capsMes || {})[m] || 0, meta: 15 },
    { ico: 'reloj', t: '3 horas', d: 'Suma 3 horas de lectura', v: Math.floor(seg / 60), meta: 180, fmt: v => fmtTiempo(v * 60) },
    { ico: 'llama', t: 'Racha de 7', d: 'Lee 7 días seguidos', v: racha, meta: 7 },
    { ico: 'mundo', t: 'Clásico latino', d: 'Lee un clásico latinoamericano', v: delMes.some(o => LATAM.includes((o.id || '').replace('cat-', ''))) ? 1 : 0, meta: 1 },
    { ico: 'paleta', t: 'Cómic libre', d: 'Lee un cómic libre', v: delMes.some(o => o.tipo === 'comic') ? 1 : 0, meta: 1 }
  ].map(r => ({ ...r, v: Math.min(r.v, r.meta), hecho: r.v >= r.meta }));
}
