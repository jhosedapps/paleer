# Wuffle

Fuente: «Wuffle Collection HD.pdf», en archive.org (`piti-yindee-comics`). Cada libro (años 1, 2 y 3) trae impreso el aviso CC0 junto a los nombres de todos sus autores.

- **Año 1** (`leer.py`, `rotular.py`, `lectura.json`, `textos.json`, `ajustes.json`): cuatro viñetas por página, cortadas.
- **Años 2 y 3** (`leer_paginas.py`, `rotular_paginas.py`, `lectura2.json`, `textos2.txt`, `cuatro.json`): páginas completas, porque los personajes se salen de las viñetas. Las de `cuatro.json` sí se cortan. `sumar.py` arma los episodios.

**No usar** la galería de artistas invitados (páginas 384 a 402 y 528 a 549 del PDF): no es de los autores. Tampoco se incluyó el cuento en prosa del año 2 (309 a 366).

Para volver a rotular una página: saca el PDF a JPG de 875 × 1241 (`p-NNN.jpg`), cambia su línea en `textos2.txt` y corre `rotular_paginas.py` con ese número.
La fuente es Comic Neue (OFL).
