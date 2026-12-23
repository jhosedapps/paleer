/* Fundadores: amigos que ayudan a probar la app. Un código activa la insignia y quita los anuncios para siempre.
   El repositorio es público: en data/fundadores.json solo está la huella de cada código (PBKDF2), nunca el código.
   Los códigos se crean con herramientas/fundadores.py. Sin cuentas ni servidor: la activación queda en el dispositivo. */
import { store, hoy } from './util.js';

const SAL = 'paleer-fundadores', VUELTAS = 200000; // iguales en herramientas/fundadores.py
const WEB = window.Capacitor?.isNativePlatform?.() ? 'https://leer.beltec.me/' : '';

/* En Android se lee primero la lista de la web, para que códigos y nombres nuevos sirvan sin actualizar la app */
async function lista() {
  for (const u of new Set([WEB + 'data/fundadores.json', 'data/fundadores.json'])) {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch {}
  }
  throw new Error('No se pudo revisar el código. Conéctate a internet e intenta otra vez');
}
const limpio = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^PALEER/, '');
async function huella(codigo) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(codigo), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(SAL), iterations: VUELTAS }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/* { codigo, desde } o null */
export const fundador = () => store.get('fundador', null);
/* true si el código vale. `desde` llega al recuperar una copia de seguridad */
export async function activar(codigo, desde) {
  const c = limpio(codigo);
  if (c.length !== 12) return false;
  if (!(await lista()).codigos.includes(await huella(c))) return false;
  const antes = fundador()?.desde, fechas = [antes, desde || hoy()].filter(Boolean).sort();
  store.set('fundador', { codigo: c, desde: fechas[0] });
  return true;
}
export const nombres = async () => (await lista()).nombres;
