"""Pasa al catálogo el ánimo de cada obra y los cuentos sueltos para ratos cortos, que se escriben en animos.json.
Uso: python3 herramientas/animos.py   (después de agregar.py y antes de paginas.py)

animos.json, por obra:
  animos  de uno a tres, del más claro al menos: reir, amor, miedo, aventura, misterio, sonar, pensar, calma.
  cortos  (opcional) capítulos que se entienden solos y se leen en 12 minutos o menos: [capítulo desde 0, ánimos, título].
          En los cómics el título sale del episodio. No pongas capítulos de una novela: no se entienden sueltos.
  seg     solo cómics: segundos que toma cada imagen (una viñeta, unos 8; una página entera, unos 25).
Los minutos los calcula este script. No guarda nada si un dato está mal o si alguna mezcla de tiempo y ánimo queda con
menos de tres opciones."""
import json, re, sys
from html import unescape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CAT = RAIZ / 'data/catalogo.json'
ANIMOS = ['reir', 'amor', 'miedo', 'aventura', 'misterio', 'sonar', 'pensar', 'calma']
CORTO, TARDE = 12, 180   # los mismos límites de js/queleer.js
cat = json.loads(CAT.read_text(encoding='utf-8'))
fichas = json.loads((RAIZ / 'herramientas/animos.json').read_text(encoding='utf-8'))
fallas = [f'{i}: no está en el catálogo' for i in fichas.keys() - {o['id'] for o in cat['obras']}]
cuenta = {(t, a): 0 for t in ('10 minutos', 'una tarde', 'varios días') for a in ANIMOS}
minutos = lambda n: max(1, round(n / 230))


def revisar(o, l):
    if not 1 <= len(l) <= 3 or len(set(l)) != len(l) or set(l) - set(ANIMOS): fallas.append(f'{o["id"]}: ánimos mal escritos: {l}')


for o in cat['obras']:
    for k in ('animos', 'cortos', 'minutos'): o.pop(k, None)
    f = fichas.get(o['id'])
    if not f: print(f'  ojo: {o["id"]} no está en animos.json y no saldrá en «¿Qué leemos hoy?»'); continue
    comic = o['tipo'] == 'comic'
    if comic:
        caps = [(e['t'], max(1, round(len(e['paginas']) * f['seg'] / 60))) for e in o['episodios']]
        total = round(sum(len(e['paginas']) for e in o['episodios']) * f['seg'] / 60)
    else:
        libro = json.loads((RAIZ / o['archivo']).read_text(encoding='utf-8'))['capitulos']
        caps = [(c['t'], minutos(len(unescape(re.sub('<[^>]+>', ' ', c['h'])).split()))) for c in libro]
        total = minutos(o['palabras'])
    revisar(o, f['animos'])
    o['animos'], o['minutos'] = f['animos'], total
    cortos = []
    for c, animos, *t in f.get('cortos', []):
        revisar(o, animos)
        if not 0 <= c < len(caps): fallas.append(f'{o["id"]}: no existe el capítulo {c}'); continue
        if caps[c][1] > CORTO: fallas.append(f'{o["id"]}: «{caps[c][0]}» toma {caps[c][1]} minutos')
        if not comic and not t: fallas.append(f'{o["id"]}: al capítulo {c} le falta el título'); continue
        cortos.append({'c': c, 't': re.sub(r'^Episodio \d+: ', '', t[0] if t else caps[c][0]), 'm': caps[c][1], 'a': animos})
        for a in animos: cuenta['10 minutos', a] += 1
    if cortos: o['cortos'] = cortos
    tiempo = '10 minutos' if total <= CORTO else 'una tarde' if total <= TARDE else 'varios días'
    if tiempo != '10 minutos' or not cortos:
        for a in f['animos']: cuenta[tiempo, a] += 1
fallas += [f'{t} + {a}: solo {n} opciones' for (t, a), n in cuenta.items() if n < 3]
if fallas: sys.exit('No se guardó nada:\n  ' + '\n  '.join(fallas))
CAT.write_text(json.dumps(cat, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
for t in ('10 minutos', 'una tarde', 'varios días'): print(f'{t}:', ', '.join(f'{a} {cuenta[t, a]}' for a in ANIMOS))
