/* Anuncios. Reglas fijas del proyecto:
   - Solo en Explorar y en Mi biblioteca. Nunca dentro de un capítulo ni del lector,
     ni en la ficha de un archivo propio (AdMob prohíbe anuncios sobre contenido que puede infringir derechos).
   - Intersticial como máximo cada 3 capítulos del catálogo, y con recompensa siempre opcional.
   En la web (leer.beltec.me) no hay anuncios por ahora. En la app de Android: banner de AdMob
   (@capacitor-community/admob). El plugin no tiene anuncios nativos; el ID nativo queda guardado para después. */
export const ANUNCIOS_ACTIVOS = false; // espacios dentro de la página (web)
const PRUEBA = true; // anuncios de prueba de Google hasta que la app esté en Google Play
const IDS = {
  app: 'ca-app-pub-6906422397815531~7714357843',
  banner: 'ca-app-pub-6906422397815531/3088717123', // Biblioteca banner
  nativo: 'ca-app-pub-6906422397815531/3653346415' // Explorar (pendiente: el plugin no soporta nativos)
};
const RUTAS = ['explorar', 'biblioteca'];

export function slot(lugar) {
  if (!ANUNCIOS_ACTIVOS) return '';
  if (lugar !== 'explorar' && lugar !== 'biblioteca') return '';
  return `<div class="adslot" data-ad="${lugar}"></div>`;
}

const C = window.Capacitor, A = C?.isNativePlatform?.() ? C.Plugins.AdMob : null;
let listo = null, visible = false, ruta = '', lector = false;

async function iniciar() {
  if (!A) return false;
  try {
    await A.initialize({ initializeForTesting: PRUEBA });
    try {
      const c = await A.requestConsentInfo();
      if (c.isConsentFormAvailable && c.status === 'REQUIRED') await A.showConsentForm();
    } catch {}
    return true;
  } catch { return false; }
}

async function actualizar() {
  if (!A) return;
  const quiero = RUTAS.includes(ruta) && !lector && !document.hidden;
  if (quiero === visible) return;
  listo = listo || iniciar();
  if (!(await listo)) return;
  visible = quiero;
  document.body.classList.toggle('con-banner', quiero);
  try {
    if (quiero) {
      const tabs = document.querySelector('#tabs');
      const margen = tabs && getComputedStyle(tabs).position === 'fixed' ? Math.round(tabs.getBoundingClientRect().height) : 0;
      await A.showBanner({ adId: IDS.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: margen, isTesting: PRUEBA });
    } else await A.hideBanner();
  } catch { visible = false; document.body.classList.remove('con-banner'); }
}

export function enRuta(r) { ruta = r; actualizar(); }
addEventListener('paleer:lector', e => { lector = e.detail; actualizar(); });
document.addEventListener('visibilitychange', actualizar);
