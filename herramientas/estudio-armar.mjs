/* Arma el archivo de voz de un guion del Estudio y lo anota en data/voces.json, para publicarlo.

   node herramientas/estudio-armar.mjs <guion> <sesion.json>    baja las grabaciones elegidas de Supabase
   node herramientas/estudio-armar.mjs <guion> <carpeta>        usa <carpeta>/<id del pedazo>.<lo que sea> (para probar)

   sesion.json es { "access_token": "…" } de una cuenta que entró al panel. Va siempre fuera del repositorio.
   Solo se arma si el guion está completo y quien grabó lo marcó como listo. Necesita ffmpeg.
   SALIDA=<carpeta> escribe ahí en vez de en data/ (para probar sin tocar la app). */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { FONDO, HZ, NIVEL_FONDO, arreglar, preparar, unir } from '../js/sonido.js';

const raiz = new URL('..', import.meta.url).pathname, [, , id, de] = process.argv, salida = process.env.SALIDA || raiz + 'data';
const NUBE = 'https://tpiwmthfwnqkfskgedlp.supabase.co', CLAVE = readFileSync(raiz + 'js/nube.js', 'utf8').match(/sb_publishable_\w+/)[0];
const morir = m => { console.error(m); process.exit(1); };
const g = JSON.parse(readFileSync(raiz + 'data/estudio.json')).guiones.find(x => x.id === id);
if (!g || !de || !(g.obra || g.cuento)) morir('Uso: node herramientas/estudio-armar.mjs <guion> <sesion.json o carpeta>');

const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 2 ** 30 });
const leer = (origen, input) => { const b = ffmpeg(['-i', origen, '-ac', '1', '-ar', String(HZ), '-f', 'f32le', '-'], input); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

let ajustes = {}, traer;
if (statSync(de).isDirectory()) {
  const archivos = readdirSync(de), cual = l => archivos.find(a => a.startsWith(l.id + '.'));
  if (existsSync(de + '/ajustes.json')) ajustes = JSON.parse(readFileSync(de + '/ajustes.json'));
  const faltan = g.lineas.filter(l => !cual(l)); if (faltan.length) morir(`Faltan ${faltan.length} pedazos: ${faltan.map(l => l.id).join(', ')}`);
  traer = l => leer(`${de}/${cual(l)}`);
} else {
  const cabeceras = { apikey: CLAVE, Authorization: 'Bearer ' + JSON.parse(readFileSync(de)).access_token, 'Content-Type': 'application/json' };
  const rpc = async f => { const r = await fetch(`${NUBE}/rest/v1/rpc/${f}`, { method: 'POST', headers: cabeceras, body: '{}' }); if (!r.ok) morir(`${f}: ${await r.text()}`); return r.json(); };
  const [tomas, voces] = [await rpc('rev_tomas'), await rpc('rev_guiones_voz')], cual = l => tomas.find(t => t.linea === l.id && t.elegida);
  const faltan = g.lineas.filter(l => !cual(l)); if (faltan.length) morir(`Faltan ${faltan.length} pedazos por grabar`);
  if (!voces[id]?.lista) morir('Todavía no está marcado como listo en el Estudio');
  ajustes = voces[id].ajustes;
  traer = async l => { const r = await fetch(`${NUBE}/storage/v1/object/authenticated/estudio/${cual(l).archivo}`, { headers: cabeceras }); if (!r.ok) morir('No se pudo bajar ' + cual(l).archivo); return leer('pipe:0', Buffer.from(await r.arrayBuffer())); };
}

await preparar({ wasmBinary: readFileSync(raiz + 'vendor/rnnoise/rnnoise.wasm') });
const piezas = [];
for (const l of g.lineas) piezas.push({ l, x: await arreglar(await traer(l)) });
const fondo = g.obra && ajustes.fondo ? { x: leer(`${raiz}data/sonidos/${ajustes.fondo}.mp3`), dura: FONDO[ajustes.fondo], nivel: NIVEL_FONDO[ajustes.nivel || 'suave'] } : null;
const { x, marcas } = unir(piezas, { ritmo: ajustes.pausas, fondo }), s = v => Math.round(v * 100) / 100;

// El nombre lleva una huella: al publicar una versión nueva, nadie se queda oyendo la vieja
const crudo = Buffer.from(x.buffer), nombre = `${id}-${createHash('sha256').update(crudo).digest('hex').slice(0, 8)}.m4a`;
mkdirSync(salida + '/voces', { recursive: true });
ffmpeg(['-y', '-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', 'pipe:0', '-c:a', 'aac', '-b:a', '72k', '-movflags', '+faststart', '-metadata', `title=${g.t}`, `${salida}/voces/${nombre}`], crudo);

const ruta = salida + '/voces.json', voces = existsSync(ruta) ? JSON.parse(readFileSync(ruta)) : { cuentos: {}, libros: {} }, ficha = { a: 'data/voces/' + nombre };
if (g.cuento) { // p: de dónde a dónde suena cada pantalla
  ficha.p = [];
  g.lineas.forEach((l, i) => { const [a, b] = marcas[i]; ficha.p[l.p] = [ficha.p[l.p]?.[0] ?? s(Math.max(0, a - .05)), s(b + .1)]; });
  voces.cuentos[g.cuento] = ficha;
} else { // b: en qué segundo empieza cada párrafo. Si un pedazo cubre varios, se reparte según sus letras
  ficha.b = [];
  g.lineas.forEach((l, i) => { const [a, b] = marcas[i], total = l.b.reduce((t, [, n]) => t + n, 0); let van = 0; for (const [p, n] of l.b) { ficha.b[p] ??= s(a + (b - a) * van / total); van += n; } });
  (voces.libros[g.obra] ||= {})[g.cap] = ficha;
}
writeFileSync(ruta, JSON.stringify(voces) + '\n');
console.log(`${nombre}: ${Math.floor(x.length / HZ / 60)} min ${Math.round(x.length / HZ % 60)} s, ${(statSync(`${salida}/voces/${nombre}`).size / 1e6).toFixed(1)} MB`);
