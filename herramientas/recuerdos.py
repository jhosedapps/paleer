"""Revisa los resúmenes de «¿En qué iba?» (data/recuerdos/<id>.json) y, si todos están bien, anota en el catálogo qué obras los traen.
Uso: python3 herramientas/recuerdos.py   (después de agregar.py)

Cada archivo es {"caps": [...]} con un texto por capítulo de la obra, en el mismo orden: «» si no hay nada que contar
(prólogos, personajes, vocabularios) y también en el último, porque quien llega ahí ya terminó.
Falla si no cuadra el número de capítulos, si un resumen es muy largo, si el último cuenta el final o si aparece un nombre
que el libro todavía no ha dicho en ese capítulo: así se cuela un adelanto o un error.
Avisa, sin fallar, si un resumen se parece más al capítulo de al lado que al suyo: puede estar corrido."""
import hashlib, json, math, re, sys, unicodedata
from html import unescape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LARGO = 330
# Palabras con mayúscula que no están así en el libro, pero no adelantan nada
PERMITIDAS = {
    'isla-del-tesoro': {'Hawkins'},
    'navidad-en-las-montanas': {'Navidades'},
    'carmilla': {'Laura'},   # narra en primera persona y su nombre sale tarde
}
CAT = RAIZ / 'data/catalogo.json'
cat = json.loads(CAT.read_text(encoding='utf-8'))
obras = {o['id']: o for o in cat['obras']}
plano = lambda s: unicodedata.normalize('NFD', s.replace('’', "'")).encode('ascii', 'ignore').decode().lower()
raices = lambda s: {p[:6] for p in re.findall(r'[a-z]{5,}', plano(s))}


def nombres(t):
    """Palabras con mayúscula que no empiezan frase."""
    return re.findall(r'(?<![.!?:«¡¿…] )(?<![«¡¿])(?<!^)\b[A-ZÁÉÍÓÚÑ][\wáéíóúñü’\']+', t)


def revisar(id):
    fallas, avisos = [], []
    if id not in obras: return ['no está en el catálogo'], []
    caps = json.loads((RAIZ / obras[id]['archivo']).read_text(encoding='utf-8'))['capitulos']
    res = json.loads((RAIZ / f'data/recuerdos/{id}.json').read_text(encoding='utf-8'))['caps']
    if len(res) != len(caps): return [f'tiene {len(res)} resúmenes y la obra {len(caps)} capítulos'], []
    if not any(res): fallas.append('está vacío')
    textos = [c['t'] + ' ' + unescape(re.sub('<[^>]+>', ' ', c['h'])) for c in caps]
    grupos = [raices(t) for t in textos]
    peso = lambda r: math.log(len(caps) / sum(r in g for g in grupos)) if any(r in g for g in grupos) else 0
    visto = ''
    for i, r in enumerate(res):
        visto += ' ' + plano(textos[i])
        if not r: continue
        if len(r) > LARGO: fallas.append(f'{i}: {len(r)} letras (máximo {LARGO})')
        if r[-1] not in '.!?»': fallas.append(f'{i}: no termina en punto')
        for n in nombres(r):
            if n not in PERMITIDAS.get(id, ()) and not re.search(rf'\b{re.escape(plano(n))}', visto):
                fallas.append(f'{i}: «{n}» no ha salido todavía en el libro')
        puntos = {j: sum(peso(x) for x in raices(r) & grupos[j]) for j in (i - 1, i, i + 1) if 0 <= j < len(caps)}
        mejor = max(puntos, key=puntos.get)
        if puntos[mejor] > puntos[i] * 1.25 + .5: avisos.append(f'{i}: se parece más al {mejor} ({puntos[i]:.1f} < {puntos[mejor]:.1f})')
    if res[-1]: fallas.append('el último capítulo no lleva resumen')
    return fallas, avisos


archivos, mal = {p.stem: p for p in sorted((RAIZ / 'data/recuerdos').glob('*.json'))}, False
for id in archivos:
    fallas, avisos = revisar(id)
    mal |= bool(fallas)
    for x in fallas: print(f'✗ {id} {x}')
    for x in avisos: print(f'? {id} {x}')
if mal: sys.exit('No se guardó nada')
for id, o in obras.items():  # la versión cambia con el texto: así la app sabe cuándo volver a bajarlos
    if id in archivos: o['recuerdos'] = hashlib.sha1(archivos[id].read_bytes()).hexdigest()[:8]
    else: o.pop('recuerdos', None)
CAT.write_text(json.dumps(cat, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'{len(archivos)} obras con resúmenes')
