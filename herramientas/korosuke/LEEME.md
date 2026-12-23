# Korosuke (manga, dominio público)
Fotos de https://dl.ndl.go.jp/pid/1169003 (una descarga cada 25 s o la biblioteca responde 429).
1. `python -I cortar.py fotos/ vinetas/` separa cada doble página en viñetas derechas.
2. Se escribe la traducción en `textos.json` (el formato está en `rotular.py`).
3. `python -I rotular.py vinetas/ PatrickHandSC.woff data/comics/korosuke/`.
Orden de lectura: página derecha (`d`) y luego izquierda (`i`). Está el libro completo (fotos 05 a 63; las 64 a 66 son guardas).
Portadas de capítulo: 05d, 16i, 24i, 32i, 40i, 48i y 56i. En las fotos 62 y 63 el marco se da a mano en `MARCOS`.
Los textos se ajustaron a los cortes publicados: si se vuelve a cortar una foto, hay que revisar sus viñetas.
