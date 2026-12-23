/* Aviso para quien bloquea anuncios en la WEB (Brave, extensiones, VPN con bloqueador…).
   Detecta el bloqueo, no el navegador ni el VPN. No aplica a la app de Android.
   APAGADO hasta que la web tenga anuncios: para encenderlo, cambia ACTIVO a true
   (y sube VERSION en sw.js). Si no se puede confirmar el bloqueo (sin internet, por ejemplo), no se muestra. */
import { fundador } from './fundadores.js';
export const ACTIVO = false;
const NATIVO = !!window.Capacitor?.isNativePlatform?.();
const SCRIPT_ANUNCIOS = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

// 1) un elemento «cebo» con clases que los bloqueadores esconden
function cebo() {
  const d = document.createElement('div');
  d.className = 'adsbox ad-banner adsbygoogle pub_300x250 text-ad';
  d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none';
  d.innerHTML = '&nbsp;';
  document.body.appendChild(d);
  return new Promise(r => setTimeout(() => {
    const cs = getComputedStyle(d), oculto = d.offsetHeight === 0 || cs.display === 'none' || cs.visibility === 'hidden';
    d.remove(); r(oculto);
  }, 400));
}
// 2) ¿carga el script de anuncios de Google? Solo cuenta si nuestra propia página sí responde
async function scriptBloqueado() {
  const ok = async (url, opts) => { try { await fetch(url, { cache: 'no-store', ...opts }); return true; } catch { return false; } };
  if (!navigator.onLine || !(await ok(location.origin + '/manifest.webmanifest', { method: 'HEAD' }))) return false;
  return !(await ok(SCRIPT_ANUNCIOS, { mode: 'no-cors' }));
}
export async function bloqueaAnuncios() {
  const [a, b] = await Promise.all([cebo(), scriptBloqueado()]);
  return a || b;
}
function aviso() {
  if (document.querySelector('.antibloqueo')) return;
  const m = document.createElement('div'); m.className = 'antibloqueo'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="abcaja"><h2>Pa'leer es gratis gracias a los anuncios</h2>
    <p>Parece que tienes un bloqueador de anuncios (puede venir con el navegador, una extensión o tu VPN).</p>
    <p>Desactívalo para leer.beltec.me y vuelve a cargar la página. En Brave: toca el ícono del león y apaga los escudos para este sitio.</p>
    <button class="pri" data-r>Ya lo desactivé</button>
    <p class="meta" style="font-size:13px;margin-top:14px">¿Prefieres la app? En Android, Pa'leer está en Google Play.</p></div>`;
  m.querySelector('[data-r]').onclick = () => location.reload();
  document.body.appendChild(m);
}
export async function revisar({ forzar = false } = {}) {
  if (NATIVO || fundador() || (!ACTIVO && !forzar)) return false;
  const si = await bloqueaAnuncios();
  if (si) aviso();
  return si;
}
