# Korosuke (manga, dominio público)
Fotos de https://dl.ndl.go.jp/pid/1169003 (una descarga cada 25 s o la biblioteca responde 429).
1. `python -I cortar.py fotos/ vinetas/` separa cada doble página en viñetas derechas.
2. Se escribe la traducción en `textos.json` (el formato está en `rotular.py`).
3. `python -I rotular.py vinetas/ PatrickHandSC.woff data/comics/korosuke/`.
Orden de lectura: página derecha (`d`) y luego izquierda (`i`). La foto 16i ya es la portada del capítulo 2.
