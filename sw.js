/* Service worker: la app abre sin conexión y los libros ya descargados se leen offline. */
const VERSION = 'paleer-v76';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/main.js', 'js/util.js', 'js/db.js', 'js/ajustes.js', 'js/stats.js', 'js/importar.js', 'js/foliate.js',
  'js/manga.js', 'js/bajar.js', 'js/libro.js', 'js/dicc.js', 'js/ads.js', 'js/tts-nativo.js', 'js/traducir.js', 'js/ocr.js', 'js/nube.js', 'js/comentarios.js', 'js/bloqueados.js', 'js/iconos.js', 'js/traducir-web.js', 'js/antibloqueo.js', 'js/buscar.js', 'js/venta.js', 'js/copia.js', 'js/fundadores.js', 'js/cielo.js', 'js/figuras.js', 'js/pandilla.js', 'js/kids.js', 'js/sencillo.js', 'js/recuerdo.js', 'js/queleer.js', 'data/kids.json', 'data/cuentos/gafas.json', 'data/cuentos/gafas.svg', 'data/cuentos/estrella.json', 'data/cuentos/estrella.svg', 'data/cuentos/letras.json', 'data/cuentos/letras.svg', 'data/cuentos/miedo.json', 'data/cuentos/miedo.svg', 'data/cuentos/banano.json', 'data/cuentos/banano.svg', 'data/pandilla/leechuza.svg', 'data/pandilla/leechuza-dormida.svg', 'data/pandilla/leechuza-parpado.svg', 'data/pandilla/anteojo.svg', 'data/pandilla/tucuento.svg', 'data/pandilla/topoema.svg', 'data/pandilla/anonimono.svg', 'data/mundo.json', 'data/fundadores.json', 'data/catalogo.json', 'fonts/outfit-latin-wght-normal.woff2', 'fonts/literata-latin-opsz-normal.woff2',
  'js/historias.js', 'js/lecturas.js', 'js/escrito.js', 'js/escribir.js', 'js/revisar.js', 'js/companero.js', 'data/pandilla/leechuza-cuerpo.svg', 'data/pandilla/leechuza-cara.svg', 'data/pandilla/anteojo-sin.svg', 'data/pandilla/anteojo-gafas.svg', 'data/pandilla/tucuento-letras.svg', 'data/pandilla/topoema-corazones.svg',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'paleer-traductor' && k !== 'paleer-kids' && k.startsWith('paleer-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fuentes de Google: guardar en caché al primer uso
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') { e.respondWith(cacheFirst(req, 'paleer-fuentes')); return; }
  if (url.origin !== location.origin) return;
  // el catálogo, los Fundadores y el código: red primero (para recibir novedades), caché si no hay conexión
  if (/\/data\/(catalogo|fundadores|kids|cuentos\/\w+)\.json$/.test(url.pathname) || /\.(js|css|html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/')) { e.respondWith(networkFirst(req)); return; }
  // el traductor web se guarda aparte (js/traducir-web.js), para no perderlo al actualizar la app
  if (url.pathname.includes('/vendor/bergamot/modelos/')) return;
  // los libros del catálogo y sus resúmenes se guardan en IndexedDB al abrirlos: no duplicarlos aquí
  if (url.pathname.includes('/data/libros/') || url.pathname.includes('/data/recuerdos/') || url.pathname.includes('/data/comics/')) return;
  // diccionario, portadas, librerías: caché primero
  e.respondWith(cacheFirst(req, VERSION));
});
async function cacheFirst(req, name) {
  const hit = await caches.match(req); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') { const c = await caches.open(name); c.put(req, res.clone()); }
  return res;
}
async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res.ok) { const c = await caches.open(VERSION); c.put(req, res.clone()); }
    return res;
  } catch {
    const hit = await caches.match(req); if (hit) return hit;
    // páginas del catálogo (obra/<id>/) sin conexión: abrir la misma obra dentro de la app
    const p = new URL(req.url).pathname.match(/\/(obra|catalogo)\/(?:([^/]+)\/)?$/);
    if (p && req.mode === 'navigate') return Response.redirect(new URL(p[2] ? './#/obra/' + p[2] : './', self.registration.scope));
    return (await caches.match('index.html')) || Response.error();
  }
}
