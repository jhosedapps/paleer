/* Conexión con Supabase (comunidad). Solo para obras del catálogo:
   los archivos propios y lo que lees en Mi biblioteca nunca se envían.
   Una historia de creador se envía solo cuando su autor toca «Enviar» (abajo).
   Cuenta anónima por dispositivo, sin correo ni contraseña. */
import { store } from './util.js';

export const URL_NUBE = 'https://tpiwmthfwnqkfskgedlp.supabase.co';
const KEY = 'sb_publishable_3TKOeFY4hkuc0yuUEOtZjQ_oHaHoVQa'; // clave pública, hecha para ir en la app

async function pedir(ruta, { metodo = 'GET', cuerpo, token, prefer, señal } = {}) {
  const h = { apikey: KEY, 'Content-Type': 'application/json' };
  if (token) h.Authorization = 'Bearer ' + token;
  if (prefer) h.Prefer = prefer;
  const r = await fetch(URL_NUBE + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: señal });
  const txt = await r.text(); let d = null; try { d = txt ? JSON.parse(txt) : null; } catch {}
  if (!r.ok) { const e = new Error(d?.message || d?.msg || d?.error_description || 'Error ' + r.status); e.status = r.status; throw e; }
  return d;
}

let enCurso = null;
export async function sesion() {
  let s = store.get('nube', null);
  if (s && s.expires_at * 1000 > Date.now() + 60000) return s;
  if (enCurso) return enCurso;
  enCurso = (async () => {
    try {
      if (s?.refresh_token) {
        try { s = await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: s.refresh_token } }); }
        catch { s = null; }
      }
      if (!s) s = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { data: {} } });
      if (!s?.access_token) throw new Error('sin sesión');
      if (!s.expires_at) s.expires_at = Math.floor(Date.now() / 1000) + (s.expires_in || 3600);
      store.set('nube', { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at, uid: s.user?.id || store.get('nube', {})?.uid });
      return store.get('nube');
    } finally { enCurso = null; }
  })();
  return enCurso;
}
const conToken = async (ruta, o = {}) => pedir(ruta, { ...o, token: (await sesion()).access_token });

/* Comentarios */
export const comentarios = (obra, cap) =>
  pedir(`/rest/v1/comentarios?select=id,autor,apodo,texto,spoiler,creado&obra=eq.${encodeURIComponent(obra)}&cap=eq.${+cap}&order=creado.desc&limit=100`);
/* Los últimos de toda la obra, para su ficha. Sin sesión: solo lee lo que ya es público (los ocultos no llegan). */
export const comentariosDeObra = obra =>
  pedir(`/rest/v1/comentarios?select=id,autor,apodo,texto,spoiler,creado,cap&obra=eq.${encodeURIComponent(obra)}&order=creado.desc&limit=40`);
export const contar = async (obra, cap) => (await pedir(`/rest/v1/comentarios?select=id&obra=eq.${encodeURIComponent(obra)}&cap=eq.${+cap}&limit=101`)).length;
export const comentar = (obra, cap, apodo, texto, spoiler) =>
  conToken('/rest/v1/comentarios', { metodo: 'POST', cuerpo: { obra, cap: +cap, apodo, texto, spoiler }, prefer: 'return=representation' });
export const borrar = id => conToken(`/rest/v1/comentarios?id=eq.${+id}`, { metodo: 'DELETE' });
export const reportar = id => conToken('/rest/v1/reportes', { metodo: 'POST', cuerpo: { comentario: +id } });
export const miId = () => store.get('nube', null)?.uid || null;

/* Votaciones */
export const encuestas = () => pedir('/rest/v1/encuestas?select=id,pregunta,opciones,abierta&abierta=eq.true&order=creada.desc');
export const resultados = id => pedir('/rest/v1/rpc/resultados', { metodo: 'POST', cuerpo: { e: id } });
export async function miVoto(id) {
  if (!store.get('nube', null)) return null;
  const r = await conToken(`/rest/v1/votos?select=opcion&encuesta=eq.${encodeURIComponent(id)}`);
  return r[0]?.opcion ?? null;
}
export const votar = (id, opcion) =>
  conToken('/rest/v1/votos?on_conflict=encuesta,autor', { metodo: 'POST', cuerpo: { encuesta: id, opcion }, prefer: 'resolution=merge-duplicates' });

/* Impresiones de anuncios por obra/creador (para repartir ganancias) */
export const impresion = (obra, creador, tipo) =>
  conToken('/rest/v1/impresiones', { metodo: 'POST', cuerpo: { obra, creador, tipo } });


/* Historias de creadores (herramientas/creadores.sql). Aquí sí sale algo del dispositivo, y solo cuando la persona toca «Enviar». */
export const rpc = (f, cuerpo = {}) => conToken('/rest/v1/rpc/' + f, { metodo: 'POST', cuerpo });
/* Lo publicado se lee sin cuenta: no crea una sesión a quien solo mira Explorar */
export const publicadas = señal => pedir('/rest/v1/publicadas?select=obra,historia,autor_pub,edicion,datos,creada&order=creada.desc', { señal });
export const textosDe = obra => pedir(`/rest/v1/publicadas_textos?select=n,t,texto&obra=eq.${encodeURIComponent(obra)}&order=n`);
export const acuerdo = async () => { const [a] = await pedir('/rest/v1/acuerdos_textos?select=version,texto&order=version.desc&limit=1'); if (!a) throw new Error('red'); return a; };
export const urlPortada = n => `${URL_NUBE}/storage/v1/object/public/portadas/${encodeURIComponent(n)}`;
export const urlPagina = (historia, n) => `${URL_NUBE}/storage/v1/object/authenticated/historias/${historia}/${encodeURIComponent(n)}`;
export const cabeceras = async () => ({ apikey: KEY, Authorization: 'Bearer ' + (await sesion()).access_token });
export async function subirImagen(cubo, nombre, blob) {
  const r = await fetch(`${URL_NUBE}/storage/v1/object/${cubo}/${nombre}`, { method: 'POST', headers: { ...await cabeceras(), 'Content-Type': blob.type, 'Cache-Control': 'max-age=31536000' }, body: blob });
  if (r.ok) return;
  const d = await r.json().catch(() => ({})), e = new Error(d.message || 'Error ' + r.status);
  if (r.status === 409 || /exist|duplicate/i.test(d.message || '') || d.statusCode === '409') return; // ya estaba arriba
  throw e;
}
export const borrarImagenes = async (cubo, nombres) => {
  if (!nombres.length) return;
  const r = await fetch(`${URL_NUBE}/storage/v1/object/${cubo}`, { method: 'DELETE', headers: { ...await cabeceras(), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: nombres }) });
  if (!r.ok) throw new Error('Error ' + r.status);
};
/* Un archivo de un espacio privado: el servidor decide si esta cuenta lo puede bajar */
export async function bajarArchivo(cubo, nombre) {
  const r = await fetch(`${URL_NUBE}/storage/v1/object/authenticated/${cubo}/${encodeURIComponent(nombre)}`, { headers: await cabeceras() });
  if (!r.ok) throw new Error('red');
  return r.blob();
}
/* Una imagen de una historia, publicada o por revisar: el servidor decide si esta cuenta la puede ver */
export async function bajarImagen(historia, n) {
  const r = await fetch(urlPagina(historia, n), { headers: await cabeceras() });
  if (!r.ok) throw new Error('red');
  return r.blob();
}
