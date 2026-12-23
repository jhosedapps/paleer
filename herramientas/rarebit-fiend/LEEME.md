# Pesadillas de queso (Dreams of the Rarebit Fiend, dominio público)
Fuente: libro de 1905 (Frederick A. Stokes), https://archive.org/details/DreamsOfTheRarebitFiend_201804. La imagen NN del escaneo es la página NN.
1. `python -I cortar.py carpeta_jp2 vinetas/` separa cada página en viñetas `<página>v<nn>.png`.
2. La traducción va en `textos.json` (formato en `../korosuke/rotular.py`).
3. `python -I rotular.py vinetas/ PatrickHandSC.woff data/comics/rarebit-fiend/`.
Publicadas: 04, 05, 06, 08, 12, 14, 16, 20, 23, 25, 26, 28, 34, 39, 40, 41, 42, 56, 57, 60 y 61. No publicar 03 ni 43 (caricaturas racistas); revisar antes 13, 22 y 62.
No usar la introducción del libro ni el escaneo del DVD de Ulrich Merkl.
