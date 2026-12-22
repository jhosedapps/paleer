/* Conexión con Supabase (comunidad). Solo para obras del catálogo:
   los archivos propios y lo que lees en Mi biblioteca nunca se envían.
   Cuenta anónima por dispositivo, sin correo ni contraseña. */
import { store } from './util.js';

export const URL_NUBE = 'https://tpiwmthfwnqkfskgedlp.supabase.co';
const KEY = 'sb_publishable_3TKOeFY4hkuc0yuUEOtZjQ_oHaHoVQa'; // clave pública, hecha para ir en la app

async function pedir(ruta, { metodo = 'GET', cuerpo, token, prefer } = {}) {
  const h = { apikey: KEY, 'Content-Type': 'application/json' };
  if (token) h.Authorization = 'Bearer ' + token;
  if (prefer) h.Prefer = prefer;
  const r = await fetch(URL_NUBE + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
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

/* Opiniones de los lectores: solo se envían, nadie más puede leerlas */
export const VERSION_APP = '1.0.1';
export const opinar = ({ tipo, estrellas, texto, contacto }) =>
  conToken('/rest/v1/opiniones', { metodo: 'POST', cuerpo: {
    tipo, estrellas: estrellas || null, texto, contacto: contacto || null, version: VERSION_APP,
    plataforma: window.Capacitor?.isNativePlatform?.() ? 'android' : 'web'
  } });
