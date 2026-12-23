/* Anuncios. Reglas fijas del proyecto:
   - Solo en Explorar y en Mi biblioteca. Nunca dentro de un capítulo ni del lector,
     ni en la ficha de un archivo propio (AdMob prohíbe anuncios sobre contenido que puede infringir derechos).
   - Los Fundadores (js/fundadores.js) no ven ningún anuncio.
   - Intersticial como máximo cada 3 capítulos del catálogo, y con recompensa siempre opcional.
   - El de traducir sale antes, en una pantalla aparte que tapa el cómic.
   En la web (leer.beltec.me) no hay anuncios por ahora. En la app de Android: banner de AdMob
   (@capacitor-community/admob). El plugin no tiene anuncios nativos; el ID nativo queda guardado para después. */
import { store } from './util.js';
import * as nube from './nube.js';
import { fundador } from './fundadores.js';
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
  if (!ANUNCIOS_ACTIVOS || fundador()) return '';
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
  const quiero = RUTAS.includes(ruta) && !lector && !document.hidden && !fundador() && !(store.get('sinBanner', 0) > Date.now());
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
  if (!A || fundador() || item?.origen !== 'catalogo' || !item.obra) return;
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

/* Anuncio con recompensa (siempre opcional). Devuelve:
   'premio' (lo vio), 'cancelado' (lo cerró antes) o 'sin-anuncio' (no cargó o no se pudo mostrar).
   sigue() permite desistir mientras carga. */
const ESPERA = 12000; // si no carga en este tiempo, se sigue sin anuncio
const conLimite = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), ms))]);
async function recompensa(alPremio, sigue = () => true) {
  if (!A || !navigator.onLine) return 'sin-anuncio';
  try {
    await conLimite((async () => {
      if (!(await (listo = listo || iniciar()))) throw new Error('admob');
      await A.prepareRewardVideoAd({ adId: IDS.bonificado, isTesting: PRUEBA });
    })(), ESPERA);
  } catch { return 'sin-anuncio'; }
  if (!sigue()) return 'cancelado';
  // el plugin responde al ganar el premio, con el anuncio aún en pantalla: hay que esperar a que se cierre
  let cerrado; const cierre = new Promise(r => { cerrado = r; });
  const h = await A.addListener('onRewardedVideoAdDismissed', () => cerrado());
  try {
    await A.showRewardVideoAd({ adId: IDS.bonificado });
    alPremio(); // se entrega apenas se gana, aunque cierren la app
    registrar('general', null, 'bonificado');
    await cierre;
    return 'premio';
  } catch (e) { return e?.code === 'REWARDED_AD_CANCELLED' ? 'cancelado' : 'sin-anuncio'; }
  finally { h?.remove?.(); }
}
const DIA = 24 * 3600 * 1000;

/* Un día sin banners (Perfil). */
export const hayBonificado = () => !!A && !fundador();
export async function verBonificado() {
  if (await recompensa(() => store.set('sinBanner', Date.now() + DIA)) !== 'premio') return false;
  await actualizar();
  return true;
}

/* Traducir páginas de cómic: la primera es gratis; después, un anuncio opcional da 24 horas.
   Solo Android. Si el anuncio no carga, se traduce igual. La oferta va en una pantalla aparte (js/manga.js).
   APAGADO: casi todo lo que se traduce son archivos propios, que pueden tener derechos de autor, y las
   políticas de Google no aclaran ese caso. Encender solo con el visto bueno de Google o de Jhosed. */
const ANUNCIO_TRADUCIR = false;
export const pideAnuncioTraducir = () => ANUNCIO_TRADUCIR && !!A && !fundador() && store.get('trGratis', false) && !(store.get('trHasta', 0) > Date.now());
export const primeraTraduccionUsada = () => { if (ANUNCIO_TRADUCIR && A) store.set('trGratis', true); };
export const verAnuncioTraducir = sigue => recompensa(() => store.set('trHasta', Date.now() + DIA), sigue);

/* Impresiones por obra y creador: base para repartir ganancias con los creadores.
   Solo obras del catálogo; nunca se envía nada de archivos propios. */
function registrar(obra, creador, tipo) { if (PRUEBA) return; /* los de prueba no pagan: no cuentan */ nube.impresion(obra, creador || null, tipo).catch(() => {}); }
