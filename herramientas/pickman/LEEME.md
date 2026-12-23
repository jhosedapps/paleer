# El modelo de Pickman

Fuente: *Pickman's Model*, de Kim Holm (2012), https://archive.org/details/PickmansModel, licencia CC BY 3.0 impresa en la página 4 del libro. El cuento de Lovecraft es de 1926 (publicado en 1927), dominio público.
La licencia deja traducir, adaptar y usar con anuncios si se nombra al autor, se enlaza la licencia y se dice qué se cambió. El autor pide que le avisen cuando alguien usa la obra.

- `leer.py` ubica los textos (`lectura.json`), `textos.py` tiene el español, `rotular.py` borra y escribe, y `cortar.py` corta en viñetas (`cortes.json` son los cortes a mano).
- No se usa la portada original (fotomontaje de Robert Høyem): la nuestra sale de un dibujo del libro.
- En la página 32 se quitó un insulto a los inmigrantes italianos que venía del cuento.
- Va fuera de Kids por ser terror.

Uso: páginas del PDF en gris como `001.jpg` … `114.jpg` (unos 1600 px de ancho) y corre
`python3 rotular.py paginas lectura.json PatrickHandSC.woff rotuladas` y `python3 cortar.py rotuladas salida`.
La fuente es Patrick Hand SC (OFL).
