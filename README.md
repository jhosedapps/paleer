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
- `herramientas/` scripts para regenerar los clásicos desde Project Gutenberg

Para probar en tu computador: `python3 -m http.server` en esta carpeta y abre http://localhost:8000

## Reglas del proyecto

- Nada de contenido con derechos de autor sin permiso. El catálogo es de dominio público o de creadores con permiso.
- Nunca se cobra por capítulos.
- Sin anuncios dentro del lector ni junto a archivos propios.
