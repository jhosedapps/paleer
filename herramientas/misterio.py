"""Arma data/misterio.json: las pistas de «El libro misterioso del día» (js/misterio.js).
Uso: python3 herramientas/misterio.py   (después de agregar.py; suma al final del orden los libros nuevos)

Las cinco palabras de cada libro se escogen a mano en misterio.json. Tienen que salir en el primer cuarto del texto (o en
sus primeras 2.500 palabras) y no pueden delatar el final, un nombre propio ni el título. La frase es la de la ficha, con
el título, el autor y lo que diga `tapar` escondidos. El orden queda fijo: si se cambia, la gente que juega el mismo día
no tendría el mismo libro."""
import collections, json, random, re, sys, unicodedata
from html import unescape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALE = RAIZ / 'data/misterio.json'
ficha = json.loads((RAIZ / 'herramientas/misterio.json').read_text(encoding='utf-8'))
obras = {o['id']: o for o in json.loads((RAIZ / 'data/catalogo.json').read_text(encoding='utf-8'))['obras'] if o['tipo'] == 'libro'}
sin = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
fallas, libros = [], {}
for i, palabras in ficha['palabras'].items():
    o = obras.get(i)
    if not o or not o.get('frase'): fallas.append(f'{i}: no está en el catálogo o no tiene frase'); continue
    texto = ' '.join(unescape(re.sub('<[^>]+>', ' ', c['h'])) for c in json.loads((RAIZ / o['archivo']).read_text(encoding='utf-8'))['capitulos'])
    todas = re.findall(r'[^\W\d_]+', texto); hay = {x.lower() for x in todas[:max(len(todas) // 4, 2500)]}
    delata = [x for x in re.findall(r'\w+', sin(o['titulo'] + ' ' + o['autor'])) if len(x) > 3] + [sin(x) for x in ficha['tapar'].get(i, [])]
    es = lambda x: any(sin(x) == d or len(d) > 5 and len(x) > 5 and sin(x)[:6] == d[:6] for d in delata)
    if len(palabras) != 5: fallas.append(f'{i}: van cinco palabras')
    for p in palabras:
        if p not in hay: fallas.append(f'{i}: «{p}» no sale al comienzo del libro')
        if es(p): fallas.append(f'{i}: «{p}» delata el título')
    libros[i] = {'p': palabras, 'f': re.sub(r'[^\W\d_]+', lambda m: '_____' if es(m[0]) else m[0], o['frase']['t'])}
if fallas: sys.exit('No se guardó nada:\n  ' + '\n  '.join(fallas))
antes = json.loads(SALE.read_text(encoding='utf-8'))['orden'] if SALE.exists() else []
nuevos = sorted(set(libros) - set(antes)); random.Random(2026).shuffle(nuevos)
SALE.write_text(json.dumps({'orden': [i for i in antes if i in libros] + nuevos, 'libros': libros}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(libros), 'libros,', len(nuevos), 'nuevos. Sin pistas:', ', '.join(set(obras) - set(libros)) or 'ninguno')
for i, l in libros.items():
    if '_____' in l['f']: print(' ', i, '→', l['f'][:150].replace('\n', ' / '))
