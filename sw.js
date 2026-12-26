/* Service worker: la app abre sin conexión y los libros ya descargados se leen offline. */
const VERSION = 'paleer-v116';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/main.js', 'js/personaje.js', 'js/misterio.js', 'js/descubrir.js', 'data/misterio.json', 'js/util.js', 'js/db.js', 'js/ajustes.js', 'js/stats.js', 'js/importar.js', 'js/foliate.js',
  'js/manga.js', 'js/bajar.js', 'js/libro.js', 'js/regla.js', 'js/ambiente.js', 'js/dormir.js', 'js/palabras.js', 'js/cuaderno.js', 'js/dicc.js', 'js/ads.js', 'js/tts-nativo.js', 'js/traducir.js', 'js/ocr.js', 'js/nube.js', 'js/comentarios.js', 'js/bloqueados.js', 'js/guardadas.js', 'js/listas.js', 'js/juntos.js', 'js/iconos.js', 'js/traducir-web.js', 'js/antibloqueo.js', 'js/buscar.js', 'js/venta.js', 'js/tinto.js', 'js/copia.js', 'js/fundadores.js', 'js/cielo.js', 'js/figuras.js', 'js/pandilla.js', 'js/kids.js', 'js/sencillo.js', 'js/recuerdo.js', 'js/queleer.js', 'js/temporadas.js', 'data/kids.json', 'data/cuentos/gafas.json', 'data/cuentos/gafas.svg', 'data/cuentos/estrella.json', 'data/cuentos/estrella.svg', 'data/cuentos/letras.json', 'data/cuentos/letras.svg', 'data/cuentos/miedo.json', 'data/cuentos/miedo.svg', 'data/cuentos/banano.json', 'data/cuentos/banano.svg', 'data/pandilla/leechuza.svg', 'data/pandilla/leechuza-dormida.svg', 'data/pandilla/leechuza-parpado.svg', 'data/pandilla/anteojo.svg', 'data/pandilla/tucuento.svg', 'data/pandilla/topoema.svg', 'data/pandilla/anonimono.svg', 'data/mundo.json', 'data/fundadores.json', 'data/catalogo.json', 'fonts/outfit-latin-wght-normal.woff2', 'fonts/literata-latin-opsz-normal.woff2',
  'js/historias.js', 'js/lecturas.js', 'js/escrito.js', 'js/escribir.js', 'js/revisar.js', 'js/problema.js', 'js/companero.js', 'js/compartir.js', 'data/pandilla/leechuza-cuerpo.svg', 'data/pandilla/leechuza-cara.svg', 'data/pandilla/anteojo-sin.svg', 'data/pandilla/anteojo-gafas.svg', 'data/pandilla/tucuento-letras.svg', 'data/pandilla/topoema-corazones.svg',
];
/* Al actualizar la app no se pierde lo que ya funcionaba sin internet (portadas, diccionario, librerías): pasa a ANTES,
   y de ahí se sigue usando mientras se renueva. */
const ANTES = 'paleer-antes';
// 'no-cache': que no entre a la versión nueva un archivo viejo que el navegador tenía guardado
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(actualizar().then(() => self.clients.claim())); });
async function actualizar() {
  const viejas = (await caches.keys()).filter(k => k !== VERSION && k !== ANTES && k !== 'paleer-traductor' && k !== 'paleer-kids' && k.startsWith('paleer-'));
  const shell = new Set(SHELL.map(u => new URL(u, self.registration.scope).href));
  for (const k of viejas) {
    try {
      const c = await caches.open(k), a = await caches.open(ANTES);
      for (const r of await c.keys()) if (!shell.has(r.url)) await a.put(r, await c.match(r));
    } catch {} // sin espacio: se vuelve a bajar cuando haga falta
    await caches.delete(k);
  }
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fuentes de Google: guardar en caché al primer uso
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') { e.respondWith(cacheFirst(req, 'paleer-fuentes')); return; }
  if (url.origin !== location.origin) return;
  // el catálogo, los Fundadores y el código: red primero (para recibir novedades), caché si no hay conexión
  if (/\/data\/(catalogo|fundadores|misterio|kids|voces|cuentos\/\w+)\.json$/.test(url.pathname) || /\.(js|css|html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/')) { e.respondWith(networkFirst(req, e)); return; }
  // las voces grabadas de los libros se oyen mientras bajan, por partes: así no se pueden guardar aquí
  if (url.pathname.includes('/data/voces/')) return;
  // el traductor web se guarda aparte (js/traducir-web.js), para no perderlo al actualizar la app
  if (url.pathname.includes('/vendor/bergamot/modelos/')) return;
  // los libros del catálogo y sus resúmenes se guardan en IndexedDB al abrirlos: no duplicarlos aquí
  if (url.pathname.includes('/data/libros/') || url.pathname.includes('/data/recuerdos/') || url.pathname.includes('/data/comics/')) return;
  // diccionario, portadas, librerías: caché primero
  e.respondWith(cacheFirst(req, VERSION, e));
});
async function cacheFirst(req, name, e) {
  const c = await caches.open(name), hit = await c.match(req); if (hit) return hit;
  const bajar = async () => {
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') await c.put(req, res.clone()).catch(() => {});
    return res;
  };
  const antes = e && await (await caches.open(ANTES)).match(req);
  if (!antes) return bajar();
  e.waitUntil(bajar().then(async r => { if (r.ok) await (await caches.open(ANTES)).delete(req); }).catch(() => {}));
  return antes;
}
/* Con la señal pegada (hay rayitas pero no llega nada) no se espera para siempre. Lo decide la página al abrir: si tarda
   más de ESPERA, toda la app sale de lo guardado, sin mezclar archivos de dos versiones. Lo nuevo queda para la próxima. */
const ESPERA = 3000, PEGADA = 15000;
const lentos = new Set(); // pestañas que abrieron con lo guardado
const guardado = async req => (await (await caches.open(VERSION)).match(req)) || (await caches.match(req))
  || (req.mode === 'navigate' && new URL(req.url).pathname === new URL(self.registration.scope).pathname ? caches.match('index.html') : undefined); // la portada con ?algo en la dirección
async function networkFirst(req, e) {
  const navega = req.mode === 'navigate';
  if (!navega && lentos.has(e.clientId)) { const hit = await guardado(req); if (hit) return hit; }
  let reloj;
  try {
    const red = fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)).catch(() => {}); }
      return res;
    });
    const tarde = new Promise(ok => { reloj = setTimeout(async () => { const hit = await guardado(req); if (hit) ok(hit); }, navega ? ESPERA : PEGADA); });
    const res = await Promise.race([red, tarde.then(hit => { if (navega) lentos.add(e.resultingClientId); red.catch(() => {}); return hit; })]);
    clearTimeout(reloj);
    return res;
  } catch {
    clearTimeout(reloj);
    const hit = await guardado(req); if (hit) return hit;
    // páginas del catálogo (obra/<id>/) sin conexión: abrir la misma obra dentro de la app
    const p = new URL(req.url).pathname.match(/\/(obra|catalogo)\/(?:([^/]+)\/)?$/);
    if (p && req.mode === 'navigate') return Response.redirect(new URL(p[2] ? './#/obra/' + p[2] : './', self.registration.scope));
    return (await caches.match('index.html')) || Response.error();
  }
}
