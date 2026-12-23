"""Pasa al catálogo la primera frase y las obras parecidas de cada ficha, que se escriben en fichas.json.
Uso: python3 herramientas/fichas.py   (después de agregar.py y antes de paginas.py)

fichas.json, por obra:
  frase      (opcional) `t` el texto tal cual está en el libro, `cap` el capítulo donde sale (desde 0) y `de` el título
             del cuento o poema, si la obra es una colección. Un salto de línea separa versos; «…» al final si se corta.
  similares  tres obras del catálogo, de la más parecida a la menos.
No guarda nada si una frase no está al comienzo de un párrafo de ese capítulo, o si una obra parecida no existe."""
import json, re, sys
from html import unescape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CAT = RAIZ / 'data/catalogo.json'
cat = json.loads(CAT.read_text(encoding='utf-8'))
fichas = json.loads((RAIZ / 'herramientas/fichas.json').read_text(encoding='utf-8'))
resumenes = json.loads((RAIZ / 'herramientas/resumenes.json').read_text(encoding='utf-8'))
ids, fallas = {o['id'] for o in cat['obras']}, []
plano = lambda s: re.sub(r'\s+', '', unescape(re.sub('<[^>]+>', '', s))).casefold()  # sin etiquetas, espacios ni mayúsculas


def revisar_frase(o, f):
    if len(f['t']) > 280: return 'es muy larga (máximo 280 letras)'
    if f['t'][-1] not in '.!?…': return 'debe terminar en punto o en «…»'
    caps = json.loads((RAIZ / o['archivo']).read_text(encoding='utf-8'))['capitulos']
    if not 0 <= f['cap'] < len(caps): return 'ese capítulo no existe'
    busca = plano(f['t'].removesuffix('…'))
    capital = resumenes.get(o['id'], {}).get('capital', '')  # letra que falta en el texto porque era un dibujo
    for p in re.findall(r'<p[^>]*>(.*?)</p>', caps[f['cap']]['h'], re.S):
        p = plano(p)
        if (plano(capital) + p).startswith(busca): return ''
        if 0 <= p.find(busca) <= 20: return ''   # antes puede ir el nombre de quien habla, una fecha o el número de la estrofa
    return 'no está al comienzo de un párrafo de ese capítulo'


for i in fichas.keys() - ids: fallas.append(f'{i}: no está en el catálogo')
for o in cat['obras']:
    f = fichas.get(o['id'])
    if not f: print(f'  ojo: {o["id"]} no tiene ficha en fichas.json'); continue
    s = f['similares']
    if len(set(s)) != 3 or o['id'] in s or set(s) - ids: fallas.append(f'{o["id"]}: deben ser tres obras distintas del catálogo: {s}')
    if f.get('frase') and (m := revisar_frase(o, f['frase'])): fallas.append(f'{o["id"]}: la frase {m}')
    for k in ('frase', 'similares'):
        if f.get(k): o[k] = f[k]
        else: o.pop(k, None)
if fallas: sys.exit('No se guardó nada:\n  ' + '\n  '.join(fallas))
CAT.write_text(json.dumps(cat, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(sum('frase' in o for o in cat['obras']), 'frases y', sum('similares' in o for o in cat['obras']), 'obras con parecidas')
