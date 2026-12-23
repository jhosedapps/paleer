"""Suma al catálogo los episodios de los años 2 y 3 (las imágenes ya deben estar en data/comics/wuffle/).
Uso: python3 herramientas/wuffle/sumar.py   (después: fichas.py, animos.py y paginas.py)"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
# título y páginas del PDF, de la primera a la última
EPISODIOS = [('Siete historias cortas', 131, 137), ('El overol nuevo', 139, 149), ('Los waffles de Wuffle', 151, 157), ('Foxxo se vuelve granjero', 159, 171),
             ('Fiesta de bienvenida', 173, 187), ('La tortuga y el libro', 189, 200), ('Los papás de Puipui', 202, 223), ('La hermana de Wuffle', 225, 239),
             ('Paciente por un día', 241, 256), ('Pesadilla en la calle Jengibre', 259, 279), ('Robin Wuff', 281, 308), ('La panadería de Foxxo', 436, 446),
             ('El traje nuevo', 448, 459), ('Calor, juegos y pesca', 460, 475), ('Caperucita Roja', 476, 494), ('A cazar zanahorias', 495, 518)]
cat = RAIZ / 'data/catalogo.json'; c = json.loads(cat.read_text(encoding='utf-8'))
o = next(x for x in c['obras'] if x['id'] == 'wuffle')
o['episodios'] = o['episodios'][:10]
for t, a, b in EPISODIOS:
    pags = sorted(str(p.relative_to(RAIZ)) for n in range(a, b + 1) for p in (RAIZ / 'data/comics/wuffle').glob(f'w{n}*.webp'))
    assert len({p.split('/w')[-1][:3] for p in pags}) == b - a + 1, t
    o['episodios'].append({'t': t, 'paginas': pags, 'web': True})
o['capitulos'] = len(o['episodios']); o['paginas'] = sum(len(e['paginas']) for e in o['episodios'])
o['credito'] = ("Wuffle, the Big Nice Wolf (años 1, 2 y 3), de Piti Yindee, con guion de Gus Rodsavas y Leonard Kirke y fondos a la acuarela de Mik en el año 3. "
                "Sus autores lo liberaron al dominio público con CC0 1.0, según el aviso impreso en cada libro. Páginas tomadas de Internet Archive. "
                "La traducción al español y el rotulado los hizo Pa'leer con ayuda de IA, a partir del inglés; las páginas de cuatro viñetas se cortaron para leerlas en el celular. "
                "Los autores no patrocinan ni respaldan a Pa'leer.")
cat.write_text(json.dumps(c, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); print(o['capitulos'], o['paginas'])
