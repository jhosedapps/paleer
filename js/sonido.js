/* Arreglar y unir las grabaciones del Estudio. Es el mismo código en la página (js/estudio.js, para oír cómo queda) y en
   herramientas/estudio-armar.mjs (para el archivo que se publica): lo que se oye antes es lo que sale.
   Todo va en Float32Array, un solo canal, a 48.000 muestras por segundo, que es lo que pide RNNoise. */
import crearRNNoise from '../vendor/rnnoise/rnnoise.js';

export const HZ = 48000;
const VOZ = -18, TECHO = -1.5, TROZO = 480; // volumen al que quedan todas (dB), lo más fuerte que llegan y muestras por paso de RNNoise
const db = v => 10 ** (v / 20);

let modulo;
/* opciones: solo para usarlo fuera del navegador, donde el .wasm se lee del disco */
const cargar = (opciones = {}) => modulo ||= crearRNNoise({ locateFile: f => new URL('../vendor/rnnoise/' + f, import.meta.url).href, ...opciones }).catch(e => { modulo = null; throw e; });
export const preparar = cargar;

/* Filtro de segundo orden (fórmulas de Robert Bristow-Johnson) */
function filtro(x, tipo, hz, q, gana = 0) {
  const w = 2 * Math.PI * hz / HZ, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (gana / 40); let b0, b1, b2, a0, a1, a2;
  if (tipo === 'graves') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
async function sinRuido(x) {
  const m = await cargar(), st = m._rnnoise_create(), p = m._malloc(TROZO * 4), y = new Float32Array(x.length), en = p >> 2;
  // RNNoise trabaja con valores de 16 bits y entrega un paso tarde; el primer paso sale vacío
  for (let i = 0; i < x.length + TROZO; i += TROZO) {
    for (let j = 0; j < TROZO; j++) m.HEAPF32[en + j] = (x[i + j] || 0) * 32768;
    m._rnnoise_process_frame(st, p, p);
    for (let j = 0; j < TROZO; j++) { const k = i - TROZO + j; if (k >= 0 && k < y.length) y[k] = m.HEAPF32[en + j] / 32768; }
  }
  m._rnnoise_destroy(st); m._free(p);
  for (let i = 0; i < y.length; i++) y[i] = y[i] * .94 + x[i] * .06; // un poquito del original, para que no suene a robot
  return y;
}
const energia = x => { const n = HZ / 50, r = []; for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += x[j] * x[j]; r.push(10 * Math.log10(s / n + 1e-10)); } return r; };

/* Una grabación: quita ruido y golpes graves, empareja el volumen y recorta el silencio de las puntas */
export async function arreglar(x) {
  let y = await sinRuido(filtro(x, 'graves', 75, .71));
  const e = energia(y), alto = [...e].sort((a, b) => a - b)[Math.floor(e.length * .95)] ?? -90, con = e.map((d, i) => d > Math.max(-55, alto - 30) ? i : -1).filter(i => i >= 0);
  if (!con.length) return y;
  const n = HZ / 50, a = Math.max(0, con[0] * n - HZ * .08), b = Math.min(y.length, (con.at(-1) + 1) * n + HZ * .16);
  y = filtro(filtro(y.slice(a, b), 'medio', 260, 1, -2), 'medio', 3400, .9, 2); // menos encierro y más claridad
  // compresor suave: baja lo muy fuerte para que un susurro y un grito se oigan bien en el mismo parlante
  const voz = 10 * Math.log10(con.reduce((s, i) => s + 10 ** (e[i] / 10), 0) / con.length), umbral = voz + 2, sube = Math.exp(-1 / (HZ * .008)), baja = Math.exp(-1 / (HZ * .16)); let s = 0;
  for (let i = 0; i < y.length; i++) { const v = y[i] * y[i]; s = v > s ? sube * s + (1 - sube) * v : baja * s + (1 - baja) * v; const d = 10 * Math.log10(s + 1e-12) - umbral; if (d > 0) y[i] *= db(-d * .55); }
  const e2 = energia(y).filter(d => d > alto - 30), nivel = 10 * Math.log10(e2.reduce((t, d) => t + 10 ** (d / 10), 0) / (e2.length || 1) + 1e-10), g = db(Math.min(30, VOZ - nivel)), techo = db(TECHO), codo = techo * .7;
  for (let i = 0; i < y.length; i++) { const v = y[i] * g, m = Math.abs(v); y[i] = m <= codo ? v : Math.sign(v) * (codo + (techo - codo) * Math.tanh((m - codo) / (techo - codo))); } // tope sin raspar
  const f = Math.min(HZ * .02, y.length / 2); for (let i = 0; i < f; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f; }
  return y;
}

export const PAUSAS = { corta: .6, normal: 1, larga: 1.6 };
/* Segundos de silencio entre un pedazo y el siguiente. p: pantalla del cuento · b: párrafos del libro [[párrafo, letras], …] */
export function pausa(l, sig, ritmo = 'normal') {
  if (!sig) return 0;
  const mismo = l.b ? l.b.at(-1)[0] === sig.b[0][0] : l.p === sig.p;
  return (l.b ? (mismo ? .4 : .75) : mismo ? .15 : .9) * (PAUSAS[ritmo] || 1);
}
/* El fondo suena bajito y se repite sin que se note: los archivos de data/sonidos traen MARGEN de sobra en cada punta (js/ambiente.js) */
export const FONDO = { lluvia: 37, bosque: 43, fuego: 35 }, MARGEN = .25, NIVEL_FONDO = { suave: .1, medio: .2 };

/* Une todo. piezas: [{ x, l }] ya arregladas, en orden · fondo: { x, dura, nivel }. Devuelve el sonido y dónde va cada pedazo. */
export function unir(piezas, { ritmo, fondo } = {}) {
  const marcas = []; let t = fondo ? 1.5 : .15;
  piezas.forEach(({ x, l }, i) => { marcas.push([t, t + x.length / HZ]); t += x.length / HZ + pausa(l, piezas[i + 1]?.l, ritmo); });
  t += fondo ? 2.5 : .3;
  const y = new Float32Array(Math.ceil(t * HZ));
  piezas.forEach(({ x }, i) => y.set(x, Math.round(marcas[i][0] * HZ)));
  if (fondo) {
    const a = MARGEN * HZ, n = Math.round(fondo.dura * HZ), entra = 1.5 * HZ, sale = 2.5 * HZ;
    for (let i = 0; i < y.length; i++) y[i] = Math.max(-1, Math.min(1, y[i] + (fondo.x[a + i % n] || 0) * fondo.nivel * Math.min(1, i / entra, (y.length - i) / sale)));
  }
  return { x: y, marcas };
}
