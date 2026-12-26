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
export function terminado(id) { if (!S.terminados.includes(id)) { S.terminados.push(id); const c = enCielo(id); c.ok = 1; c.fin = hoy(); save(); } }

/* Velocidad de lectura de esta persona, en palabras por minuto: la usa el lector para decir cuántos minutos quedan.
   S.ritmo: palabras (p) y segundos (s) medidos. Arranca en 230 y se acerca a la suya a medida que lee; lo de hace mucho
   pesa cada vez menos, y un tramo imposible (pasó de largo o dejó el libro abierto) no cuenta. */
const PPM = 230, BASE = 1500, MEMORIA = 20000;
export const ritmo = () => { const { p = 0, s = 0 } = S.ritmo || {}; return (p + BASE) / (s / 60 + BASE / PPM); };
export function sumarRitmo(p, s) {
  const v = p / (s / 60); if (!(v >= 60 && v <= 700)) return;
  const r = S.ritmo || { p: 0, s: 0 }, k = Math.min(1, MEMORIA / (r.p + p));
  S.ritmo = { p: Math.round((r.p + p) * k), s: Math.round((r.s + s) * k) }; save();
}

/* Tu cielo (js/cielo.js): lo leído de cada obra, aparte de la biblioteca para que no se apague si se elimina la obra.
   l: capítulos leídos · con: con quién la terminó · ok: terminada · fin: día en que se terminó (falta si fue antes de que existiera Tu cielo) · v: estrellas que la persona ya vio prenderse.
   S.secretas: constelaciones secretas descubiertas y su fecha. */
const enCielo = id => (S.cielo = S.cielo || {})[id] || (S.cielo[id] = { l: 0 });
export function sincronizarCielo(items) {
  const antes = JSON.stringify(S.cielo);
  for (const it of items) {
    const caps = it.tipo === 'comic' ? it.chapters : it.caps, l = (caps || []).filter(c => c.read || c.leido).length;
    const ok = it.terminado || (l > 0 && l === caps.length);
    if (!l && !ok) continue;
    const c = enCielo(it.id); c.l = Math.max(c.l, l); if (ok) c.ok = 1;
  }
  for (const id of S.terminados) enCielo(id).ok = 1;
  if (JSON.stringify(S.cielo) !== antes) save();
}
/* `con`: con quién la leyó, si los dos la terminaron en «Leer juntos». Queda aunque después dejen de leer juntos. */
export function compartida(id, nombre) { const c = enCielo(id); if (!c.con) { c.con = nombre; save(); } }
export const cielo = () => ({ obras: S.cielo || {}, secretas: S.secretas || {}, ultimo: id => S.obras[id]?.ultimo || '' });
export function cieloVisto(id, estrellas) { const c = enCielo(id); if ((c.v || 0) < estrellas) { c.v = estrellas; save(); } }
export function descubrir(id) { S.secretas = S.secretas || {}; if (!S.secretas[id]) { S.secretas[id] = hoy(); save(); } }

const MINIMO = 120; // segundos de lectura para que el día cuente en la racha
const cuenta = k => (S.dias[k] || 0) >= MINIMO;
/* Racha: días seguidos con lectura. Si hoy aún no se ha leído, sigue viva hasta la medianoche. */
export function rachas() {
  let racha = 0; const d = new Date(), leyoHoy = cuenta(hoy(d));
  if (!leyoHoy) d.setDate(d.getDate() - 1);
  while (cuenta(hoy(d))) { racha++; d.setDate(d.getDate() - 1); }
  let mejor = 0, n = 0, espera = '';
  for (const k of Object.keys(S.dias).filter(cuenta).sort()) {
    n = k === espera ? n + 1 : 1; mejor = Math.max(mejor, n);
    const s = new Date(k + 'T12:00'); s.setDate(s.getDate() + 1); espera = hoy(s);
  }
  // la semana actual, de lunes a domingo
  const lunes = new Date(); lunes.setHours(12, 0, 0, 0); lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7);
  const semana = [...'LMMJVSD'].map((l, i) => { const x = new Date(lunes); x.setDate(x.getDate() + i); const k = hoy(x); return { l, k, leido: cuenta(k), hoy: k === hoy(), futuro: k > hoy() }; });
  // conHoy: la racha contando hoy, para el fin de capítulo (el tiempo de hoy puede no estar guardado todavía)
  return { racha, mejor, leyoHoy, dias: Object.keys(S.dias).length, semana, conHoy: racha + (leyoHoy ? 0 : 1) };
}

export function resumen(anio = new Date().getFullYear()) {
  const dias = Object.entries(S.dias).filter(([d]) => d.startsWith(anio + ''));
  const seg = dias.reduce((a, [, s]) => a + s, 0);
  const obras = Object.values(S.obras).filter(o => (o.ultimo || '').startsWith(anio + '')).sort((a, b) => b.seg - a.seg);
  const total = Object.values(S.dias).reduce((a, s) => a + s, 0);
  const { racha } = rachas();
  const porMes = Array(12).fill(0); dias.forEach(([k, s]) => porMes[+k.slice(5, 7) - 1] += s);
  const mejorMes = porMes.indexOf(Math.max(...porMes));
  return { seg, total, obras, racha, diasLeidos: dias.length, caps: S.caps, terminados: S.terminados.length, mejorMes: seg ? mejorMes : -1,
    libros: obras.filter(o => o.tipo === 'libro').length, comics: obras.filter(o => o.tipo === 'comic').length };
}
export const fmtTiempo = s => s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(s < 36000 ? 1 : 0).replace('.0', '').replace('.', ',')} h`;

/* Retos del mes: se calculan en el dispositivo, sin cuentas. */
let paises = {}; // id de la obra → país, solo clásicos latinoamericanos
export function usarCatalogo(obras) { paises = Object.fromEntries(obras.filter(o => o.region === 'latam').map(o => ['cat-' + o.id, o.pais])); }
export function retos() {
  const m = hoy().slice(0, 7);
  const dias = Object.entries(S.dias).filter(([d]) => d.startsWith(m));
  const seg = dias.reduce((a, [, s]) => a + s, 0);
  const delMes = Object.values(S.obras).filter(o => (o.ultimo || '').startsWith(m) && o.origen === 'catalogo');
  const { racha } = resumen();
  const leidos = dias.filter(([d]) => cuenta(d)).length;
  return [
    { ico: 'calendario', t: '10 días', d: 'Lee 10 días distintos este mes', v: leidos, meta: 10 },
    { ico: 'libro', t: '15 capítulos', d: 'Termina 15 capítulos', v: (S.capsMes || {})[m] || 0, meta: 15 },
    { ico: 'reloj', t: '3 horas', d: 'Suma 3 horas de lectura', v: Math.floor(seg / 60), meta: 180, fmt: v => fmtTiempo(v * 60) },
    { ico: 'llama', t: 'Racha de 7', d: 'Lee 7 días seguidos', v: racha, meta: 7 },
    { ico: 'mundo', t: 'Clásico latino', d: 'Lee un clásico latinoamericano', v: delMes.some(o => paises[o.id]) ? 1 : 0, meta: 1 },
    { ico: 'paleta', t: 'Cómic libre', d: 'Lee un cómic libre', v: delMes.some(o => o.tipo === 'comic') ? 1 : 0, meta: 1 }
  ].map(r => ({ ...r, v: Math.min(r.v, r.meta), hecho: r.v >= r.meta }));
}

/* Insignias: también en el dispositivo. Una vez ganadas no se pierden (S.insignias guarda la fecha). */
export function insignias() {
  const obras = Object.values(S.obras).filter(o => o.seg >= 60), { mejor } = rachas(), mis = rachaMisterio();
  const total = Object.values(S.dias).reduce((a, s) => a + s, 0), fin = S.terminados.length;
  const latinas = obras.map(o => paises[o.id]).filter(Boolean);
  const comics = obras.filter(o => o.tipo === 'comic' && o.origen === 'catalogo').length;
  const h = v => fmtTiempo(v);
  return [
    { id: 'cap1', ico: 'libro', t: 'Primer capítulo', d: 'Termina un capítulo', v: S.caps, meta: 1 },
    { id: 'cap25', ico: 'libro', t: 'Buen ritmo', d: 'Termina 25 capítulos', v: S.caps, meta: 25 },
    { id: 'cap100', ico: 'libro', t: 'Centenario', d: 'Termina 100 capítulos', v: S.caps, meta: 100 },
    { id: 'racha3', ico: 'llama', t: 'Racha de 3', d: 'Lee 3 días seguidos', v: mejor, meta: 3 },
    { id: 'racha7', ico: 'llama', t: 'Una semana', d: 'Lee 7 días seguidos', v: mejor, meta: 7 },
    { id: 'racha30', ico: 'llama', t: 'Un mes entero', d: 'Lee 30 días seguidos', v: mejor, meta: 30 },
    { id: 'racha100', ico: 'llama', t: 'Imparable', d: 'Lee 100 días seguidos', v: mejor, meta: 100 },
    { id: 'hora1', ico: 'reloj', t: 'Primera hora', d: 'Suma 1 hora de lectura', v: total, meta: 3600, fmt: h },
    { id: 'hora10', ico: 'reloj', t: '10 horas', d: 'Suma 10 horas de lectura', v: total, meta: 36000, fmt: h },
    { id: 'hora50', ico: 'reloj', t: '50 horas', d: 'Suma 50 horas de lectura', v: total, meta: 180000, fmt: h },
    { id: 'fin1', ico: 'bandera', t: 'Hasta el final', d: 'Termina una obra', v: fin, meta: 1 },
    { id: 'fin5', ico: 'trofeo', t: 'Cinco finales', d: 'Termina 5 obras', v: fin, meta: 5 },
    { id: 'obras5', ico: 'biblioteca', t: 'Curioso', d: 'Lee 5 obras distintas', v: obras.length, meta: 5 },
    { id: 'latam1', ico: 'mundo', t: 'Explorador latino', d: 'Lee un clásico latinoamericano', v: latinas.length, meta: 1 },
    { id: 'latam5', ico: 'mundo', t: 'Vuelta a Latinoamérica', d: 'Lee clásicos de 5 países latinos', v: new Set(latinas).size, meta: 5 },
    { id: 'comic3', ico: 'paleta', t: 'Fan del cómic', d: 'Lee 3 cómics libres', v: comics, meta: 3 },
    { id: 'olfato', ico: 'lupa', t: 'Buen olfato', d: 'Adivina un libro misterioso', v: mis.total, meta: 1 },
    { id: 'detective', ico: 'lupa', t: 'Detective', d: 'Adivina el libro misterioso 7 días seguidos', v: mis.mejor, meta: 7 }
  ].map(b => { const fecha = S.insignias?.[b.id]; return { ...b, fecha, hecho: !!fecha || b.v >= b.meta, v: Math.min(b.v, b.meta) }; });
}
/* Guarda las recién ganadas y las devuelve para avisar. La primera vez no avisa: son logros de antes. */
export function insigniasNuevas() {
  const primera = !S.insignias, nuevas = insignias().filter(b => b.hecho && !b.fecha);
  if (primera || nuevas.length) { S.insignias = S.insignias || {}; nuevas.forEach(b => S.insignias[b.id] = hoy()); save(); }
  return primera ? [] : nuevas;
}

/* ---------- Copia de seguridad (js/copia.js) ---------- */
export const datos = () => S;
/* El libro misterioso (js/misterio.js). S.misterio: día → o: el libro · i: lo que intentó ('' es pedir pista) · ok: lo adivinó · h: lo jugó ese mismo día */
export const misterio = () => S.misterio || {};
export function guardarMisterio(dia, j) { (S.misterio = S.misterio || {})[dia] = j; save(); }
export function rachaMisterio() { // solo cuentan los que adivinó el mismo día; si hoy no ha jugado, sigue viva
  const bien = k => { const j = S.misterio?.[k]; return !!(j?.ok && j.h); }, d = new Date(); d.setHours(12);
  let racha = 0, mejor = 0, n = 0, espera = '';
  if (!bien(hoy(d)) && !(S.misterio?.[hoy(d)]?.i.length >= 6)) d.setDate(d.getDate() - 1);
  while (bien(hoy(d))) { racha++; d.setDate(d.getDate() - 1); }
  for (const k of Object.keys(S.misterio || {}).filter(bien).sort()) { n = k === espera ? n + 1 : 1; mejor = Math.max(mejor, n); const s = new Date(k + 'T12:00'); s.setDate(s.getDate() + 1); espera = hoy(s); }
  return { racha, mejor, total: Object.values(S.misterio || {}).filter(j => j.ok).length };
}
export function guardarPersonaje(id) { S.personaje = id; save(); } // «¿Qué personaje eres?» (js/personaje.js)
export function elegirCompanero(id) { S.compa = id; save(); } // el personaje que acompaña (js/companero.js)
const DIA = /^\d{4}-\d\d-\d\d$/, MES = /^\d{4}-\d\d$/;
const num = (v, max) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.round(v)) : 0;
const mapa = (o, clave, valor) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => clave.test(k) && k !== '__proto__').map(([k, v]) => [k, valor(v)]).filter(([, v]) => v));
const fecha = v => DIA.test(v) ? v : '';
const limpiarRitmo = r => { const p = num(r?.p, MEMORIA), s = num(r?.s, MEMORIA), v = p / (s / 60); return v >= 60 && v <= 700 ? { p, s } : null; };
const limpiarMisterio = j => { const i = Array.isArray(j?.i) ? j.i.slice(0, 6).map(v => /^[\w-]{1,60}$/.test(v) ? v : '') : [], o = /^[\w-]{1,60}$/.test(j?.o) ? j.o : ''; return i.length && o ? { o, i, ...(i.includes(o) && { ok: 1 }), ...(j.h && { h: 1 }) } : null; };
/* Deja pasar solo lo conocido: el archivo de la copia pudo dañarse o venir de otra persona */
export function limpiar(x) {
  const t = v => typeof v === 'string' ? v.slice(0, 300) : '';
  return {
    dias: mapa(x?.dias, DIA, v => num(v, 86400)), capsMes: mapa(x?.capsMes, MES, v => num(v, 1e6)), caps: num(x?.caps, 1e6),
    obras: mapa(x?.obras, /^.{1,120}$/, o => o && typeof o === 'object' && { id: t(o.id), titulo: t(o.titulo), autor: t(o.autor), tipo: o.tipo === 'comic' ? 'comic' : 'libro', origen: o.origen === 'catalogo' ? 'catalogo' : 'propio', seg: num(o.seg, 1e9), primero: fecha(o.primero), ultimo: fecha(o.ultimo) }),
    terminados: Array.isArray(x?.terminados) ? x.terminados.filter(i => typeof i === 'string').map(t) : [],
    personaje: /^\w{1,20}$/.test(x?.personaje) ? x.personaje : '', misterio: mapa(x?.misterio, DIA, limpiarMisterio), ritmo: limpiarRitmo(x?.ritmo),
    compa: /^\w{1,20}$/.test(x?.compa) ? x.compa : '',
    insignias: mapa(x?.insignias, /^\w{1,30}$/, fecha), secretas: mapa(x?.secretas, /^\w{1,30}$/, fecha),
    cielo: mapa(x?.cielo, /^.{1,120}$/, c => c && typeof c === 'object' && { l: num(c.l, 1e5), ...(c.ok && { ok: 1 }), ...(fecha(c.fin) && { fin: c.fin }), ...(num(c.v, 27) && { v: num(c.v, 27) }), ...(t(c.con) && { con: t(c.con).slice(0, 24) }) })
  };
}
const menor = (a, b) => a && b ? (a < b ? a : b) : a || b, mayor = (a, b) => (a || '') > (b || '') ? a : b;
const juntarCielo = (a, b) => { const fin = menor(a?.fin, b.fin), v = Math.max(a?.v || 0, b.v || 0); return { l: Math.max(a?.l || 0, b.l), ...((a?.ok || b.ok) && { ok: 1 }), ...(fin && { fin }), ...(v && { v }), ...((a?.con || b.con) && { con: a?.con || b.con }) }; };
const juntarObra = (a, b) => a ? { ...a, seg: Math.max(a.seg, b.seg), primero: menor(a.primero, b.primero), ultimo: mayor(a.ultimo, b.ultimo) } : { ...b };
/* Junta con lo de este dispositivo. Se queda con el mayor, no suma: recuperar dos veces la misma copia no infla nada. */
export function unir(c) {
  const max = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = Math.max(a[k] || 0, v); return a; };
  max(S.dias, c.dias); S.capsMes = max(S.capsMes || {}, c.capsMes); S.caps = Math.max(S.caps, c.caps);
  for (const [k, o] of Object.entries(c.obras)) S.obras[k] = juntarObra(S.obras[k], o);
  S.terminados = [...new Set([...S.terminados, ...c.terminados])];
  S.compa = S.compa || c.compa; S.personaje = S.personaje || c.personaje;
  S.misterio = S.misterio || {};
  for (const [k, j] of Object.entries(c.misterio)) if (!S.misterio[k]?.ok && (j.ok || j.i.length > (S.misterio[k]?.i.length || 0))) S.misterio[k] = j;
  if (c.ritmo && c.ritmo.p > (S.ritmo?.p || 0)) S.ritmo = c.ritmo;
  S.insignias = S.insignias || {};
  for (const [k, f] of Object.entries(c.insignias)) S.insignias[k] = menor(S.insignias[k], f);
  S.cielo = S.cielo || {}; S.secretas = S.secretas || {};
  for (const [k, x] of Object.entries(c.cielo)) S.cielo[k] = juntarCielo(S.cielo[k], x);
  for (const [k, f] of Object.entries(c.secretas)) S.secretas[k] = menor(S.secretas[k], f);
  save();
}
/* Un archivo propio que se volvió a abrir tiene otro id: sus estadísticas pasan al nuevo */
export function cambiarId(de, a) {
  if (S.obras[de]) { S.obras[a] = { ...juntarObra(S.obras[a], S.obras[de]), id: a }; delete S.obras[de]; }
  if (S.cielo?.[de]) { S.cielo[a] = juntarCielo(S.cielo[a], S.cielo[de]); delete S.cielo[de]; }
  S.terminados = [...new Set(S.terminados.map(i => i === de ? a : i))];
  save();
}
