"""Agrega clásicos al catálogo sin tocar los que ya están: ficha, conteos y portada.
Uso: agregar.py herramientas/clasicos.json carpeta_imagenes fuente.ttf   (desde la raíz del repo)
Los libros ya deben estar en data/libros/ (los hace convertir.py)."""
import json, os, re, sys
from datetime import date
from PIL import Image
import portadas

fichas, imgs, portadas.TTF = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2], sys.argv[3]
CAT = 'data/catalogo.json'
cat = json.load(open(CAT, encoding='utf-8'))
for f in fichas:
    k, p = f['id'], f['portada']
    b = json.load(open(f'data/libros/{k}.json', encoding='utf-8'))
    o = dict(id=k, tipo='libro', origen='clasico', titulo=b['titulo'], autor=b['autor'],
             **{c: f[c] for c in ('anio', 'pais', 'region', 'generos', 'sinopsis')},
             capitulos=len(b['capitulos']),
             palabras=sum(len(re.sub('<[^>]+>', ' ', c['h']).split()) for c in b['capitulos']),
             portada=f'data/portadas/{k}.jpg', archivo=f'data/libros/{k}.json',
             licencia='Dominio público', fuente=f['fuente'],
             creditoPortada=dict(obra=p['obra'], autor=p['autor'], licencia='Dominio público', url=p['url'], fuente=p.get('fuente', 'Project Gutenberg')))
    if f.get('edicion'): o['edicion'] = f['edicion']   # subirla si cambia el texto de un libro ya publicado: la app lo vuelve a bajar
    if f.get('traduccion'): o['traduccion'] = f['traduccion']
    im = portadas.componer(Image.open(os.path.join(imgs, p['archivo'])), o, p.get('foco', (0.5, 0.35)), p.get('recorte'), p.get('tinte'))
    im.save(o['portada'], quality=84, progressive=True)
    i = next((i for i, x in enumerate(cat['obras']) if x['id'] == k), None)
    if i is None: cat['obras'].append(o)
    else: cat['obras'][i] = o
    print(k, o['capitulos'], o['palabras'])
cat['actualizado'] = date.today().isoformat()
json.dump(cat, open(CAT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('Falta: escribir herramientas/fichas.json y herramientas/resumenes.json, y correr python3 herramientas/fichas.py y python3 herramientas/paginas.py')
