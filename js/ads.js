/* Anuncios. Reglas fijas del proyecto:
   - Solo en Explorar y en Mi biblioteca. Nunca dentro de un capítulo ni del lector,
     ni en la ficha de un archivo propio (AdMob prohíbe anuncios sobre contenido que puede infringir derechos).
   - Intersticial como máximo cada 3 capítulos del catálogo, y con recompensa siempre opcional.
   En la web (leer.beltec.me) no hay anuncios por ahora. En la app de Android: banner de AdMob
   (@capacitor-community/admob). El plugin no tiene anuncios nativos; el ID nativo queda guardado para después. */
import { store } from './util.js';
import * as nube from './nube.js';
export const ANUNCIOS_ACTIVOS = false; // espacios dentro de la página (web)
const PRUEBA = true; // anuncios de prueba de Google hasta que la app esté en Google Play
const IDS = {
  app: 'ca-app-pub-6906422397815531~7714357843',
  banner: 'ca-app-pub-6906422397815531/3088717123', // Biblioteca banner
  nativo: 'ca-app-pub-6906422397815531/3653346415', // Explorar (pendiente: el plugin no soporta nativos)
  intersticial: 'ca-app-pub-6906422397815531/1600375635', // Entre capítulos
  bonificado: 'ca-app-pub-6906422397815531/6375199322' // Recompensa premios
};
const CADA = 3; // intersticial como máximo cada 3 capítulos del catálogo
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
  const quiero = RUTAS.includes(ruta) && !lector && !document.hidden && !(store.get('sinBanner', 0) > Date.now());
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

/* Intersticial entre capítulos: solo obras del catálogo, nunca dentro de un capítulo
   ni con archivos propios. Se llama al tocar «Siguiente capítulo». */
let preparado = false;
async function preparar() {
  if (preparado || !(await (listo = listo || iniciar()))) return;
  try { await A.prepareInterstitial({ adId: IDS.intersticial, isTesting: PRUEBA }); preparado = true; } catch {}
}
export async function entreCapitulos(item) {
  if (!A || item?.origen !== 'catalogo' || !item.obra) return;
  const n = store.get('adsCaps', 0) + 1;
  store.set('adsCaps', n);
  if (n === CADA - 1) preparar();
  if (n < CADA) return;
  if (!preparado) { preparar(); return; }
  preparado = false;
  try {
    await A.showInterstitial();
    store.set('adsCaps', 0);
    registrar(item.obra, item.creador, 'intersticial');
  } catch {}
}

/* Bonificado (siempre opcional): un día sin banners. */
export const hayBonificado = () => !!A;
export async function verBonificado() {
  if (!A || !(await (listo = listo || iniciar()))) return false;
  let premio = false;
  const h = await A.addListener('onRewardedVideoAdReward', () => { premio = true; });
  try {
    await A.prepareRewardVideoAd({ adId: IDS.bonificado, isTesting: PRUEBA });
    await A.showRewardVideoAd();
  } catch {}
  h?.remove?.();
  if (premio) {
    store.set('sinBanner', Date.now() + 24 * 3600 * 1000);
    registrar('general', null, 'bonificado');
    await actualizar();
    return true;
  }
  return false;
}

/* Impresiones por obra y creador: base para repartir ganancias con los creadores.
   Solo obras del catálogo; nunca se envía nada de archivos propios. */
function registrar(obra, creador, tipo) { nube.impresion(obra, creador || null, tipo).catch(() => {}); }
