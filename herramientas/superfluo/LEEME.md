# Superfluo

Fuente: serie *Superfluous*, de Gee (Simon Giraudot), https://grisebouille.net/en/serie/superfluous (páginas `s01e01` a `s01e42`), licencia CC BY-SA 4.0.
La licencia deja traducir, adaptar y usar con anuncios si se nombra al autor, se enlaza su blog, se dice qué se cambió y **la versión nueva lleva la misma licencia**. Por eso nuestras imágenes también son CC BY-SA 4.0.

- `leer.py` ubica globos y viñetas (`lectura.json`), `textos.py` tiene el español y `rotular.py` borra, escribe y corta.
- **No se publica la página 4** («Batdude»): el protagonista sale con el traje de Batman.
- En la 16, el chiste intraducible se cambió por uno propio y hay una nota al pie.
- El autor explica en su blog que él no usa IA generativa y por qué. No prohíbe traducir su obra con ella, pero si pide retirar o cambiar algo, se hace.

Uso: guarda los originales como `01.png` … `42.png` y corre
`python3 leer.py originales lectura.json` y `python3 rotular.py originales lectura.json ComicNeue-Bold.woff salida [páginas]`.
La fuente es Comic Neue (OFL).
