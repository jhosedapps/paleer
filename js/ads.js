/* Espacios de anuncios. Todavía no hay cuenta de AdSense/AdMob, así que no muestran nada.
   Reglas fijas del proyecto:
   - Anuncios nativos solo en Explorar y un banner en Mi biblioteca.
   - Nunca dentro de un capítulo ni dentro del lector, y nunca junto a archivos propios
     (AdMob y AdSense prohíben anuncios sobre contenido que puede infringir derechos).
   - Intersticial como máximo cada 3 capítulos del catálogo, y con recompensa siempre opcional. */
export const ANUNCIOS_ACTIVOS = false;
export function slot(lugar) {
  if (!ANUNCIOS_ACTIVOS) return '';
  if (lugar !== 'explorar' && lugar !== 'biblioteca') return '';
  return `<div class="adslot" data-ad="${lugar}"></div>`;
}
