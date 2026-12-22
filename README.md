# Pa'leer

Lector gratis de manga, manhwa, cómics y libros, de **Beltec Software**. Se publica en https://leer.beltec.me

- **Explorar**: clásicos de dominio público (Latinoamérica y España), listos para leer sin conexión.
- **Mi biblioteca**: abre tus archivos (PDF, EPUB, TXT, MOBI, AZW3, FB2, imágenes, carpetas, ZIP/CBZ). Se quedan en el dispositivo y nunca se suben.
- **Lector de libros**: diccionario sin conexión al seleccionar una palabra, subrayado con notas, marcadores y posición guardada sola.
- **Lector de manga**: por páginas (derecha a izquierda) o vertical para manhwa, filtros de noche y sepia.

## Cómo está hecho

HTML, CSS y JavaScript sin framework ni paso de compilación. Es una PWA (funciona sin conexión).
Se sirve tal cual desde GitHub Pages.

- `js/` código de la app · `css/app.css` estilos
- `data/catalogo.json` lista de obras · `data/libros/` textos · `data/portadas/` portadas SVG
- `data/diccionario-es.json` diccionario (Wikcionario, CC BY-SA 4.0)
- `vendor/` librerías fijadas: foliate-js (MIT), PDF.js (Apache 2.0), JSZip (MIT)
- `herramientas/` scripts para regenerar los clásicos desde Project Gutenberg y Wikisource (`convertir.py`, `wikisource.py`) y sumarlos al catálogo con su portada (`agregar.py`, con las fichas en `clasicos.json`)

Para probar en tu computador: `python3 -m http.server` en esta carpeta y abre http://localhost:8000

## Reglas del proyecto

- Nada de contenido con derechos de autor sin permiso. El catálogo es de dominio público o de creadores con permiso.
- Nunca se cobra por capítulos.
- Sin anuncios dentro del lector ni junto a archivos propios.

## Apoyar al autor

Una obra del catálogo puede llevar `apoyo` en `data/catalogo.json`. Si lo tiene, la ficha muestra el botón «Apoyar al autor»:

```json
"apoyo": { "llave": "@creador", "qr": "data/apoyo/creador.png", "enlace": "https://...", "nota": "Texto opcional" }
```

Todos los campos son opcionales. `llave` es una llave Bre-B, que se paga desde Nequi, Daviplata o cualquier banco. El aporte va directo al creador: Pa'leer no cobra comisión, no procesa pagos y no guarda saldos.

## Creadores

Los creadores van en `catalogo.creadores` (`id`, `nombre`, `pais`, `bio`, `foto`, `redes`, `apoyo`). Una obra se enlaza con `"creador": "<id>"` y `"origen": "creador"` para salir en la fila «Creadores latinos». Si la obra no tiene `apoyo`, usa el del creador. Página: `#/creador/<id>`.

## App de Android

La app de Android es la misma web empaquetada con Capacitor (`appId` me.beltec.paleer). `npm run android` copia la web a `www/` y sincroniza; `npm run apk` arma un APK de prueba (necesita Android SDK y JDK 21). En GitHub, la acción «APK de prueba (Android)» lo arma sola y deja el APK para descargar. La voz alta usa la voz nativa de Android vía `js/tts-nativo.js`. Todavía sin anuncios ni firma para Google Play.
