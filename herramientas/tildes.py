"""Actualiza la ortografía de ediciones antiguas («habia», «corazon», «á», «fué») sin tocar el resto del texto.
Compara con los libros que ya están en el catálogo: solo cambia una palabra si allí casi siempre lleva otra tilde."""
import glob, json, re, unicodedata
from collections import Counter

SUELTAS = {'á': 'a', 'é': 'e', 'ó': 'o', 'ú': 'u', 'fué': 'fue', 'fuí': 'fui', 'vió': 'vio', 'dió': 'dio', 'dí': 'di', 'ví': 'vi',
           'hácia': 'hacia', 'contínuo': 'continuo', 'sábia': 'sabia', 'régia': 'regia', 'vénia': 'venia'}
VIEJAS = {'dia': 'día', 'mia': 'mía', 'mio': 'mío', 'tia': 'tía', 'tio': 'tío', 'rio': 'río', 'seria': 'sería', 'asi': 'así', 'ahi': 'ahí', 'aqui': 'aquí', 'alli': 'allí',
          'oir': 'oír', 'reir': 'reír', 'pais': 'país'}
# podrían ser otra palabra o un nombre propio: se dejan como están
DUDOSAS = {'páris', 'cuándo', 'óyese', 'fuése', 'véras', 'medium', 'maximum', 'practica', 'termino', 'maquina'}
PALABRA = re.compile(r'(<[^>]+>|&\w+;)|([^\W\d_]+)')

def sin(p): return ''.join(c for c in unicodedata.normalize('NFD', p) if c != '\u0301').replace('n\u0303', 'ñ').replace('u\u0308', 'ü')

def aprender(carpeta, omitir):
    n = Counter()
    for f in glob.glob(f'{carpeta}/*.json'):
        b = json.load(open(f, encoding='utf-8'))
        if b['id'] in omitir: continue
        for c in b['capitulos']: n.update(m[2].lower() for m in PALABRA.finditer(c['h']) if m[2])
    mejor = {}
    for p, k in n.items():
        s = sin(p)
        if len(p) > 3 and k > n[mejor.get(s, '')]: mejor[s] = p
    return n, mejor

def modernizar(h, saber=None):
    cambios = Counter()
    def una(m):
        p = m[2]
        if not p: return m[0]
        b = p.lower(); q = SUELTAS.get(b) or (saber and VIEJAS.get(b))
        if q is None and saber and len(b) > 3 and b not in DUDOSAS and not re.search(r'[áéíóú]n?$', b):
            n, mejor = saber; v = mejor.get(sin(b))
            if v and v != b and n[v] >= 3 and n[b] <= n[v] * .05 and v[-1] not in 'éó': q = v   # «apago» y «apagó» son palabras distintas
        if q is None and saber and len(b) > 5:   # formas regulares que no estén en otros libros: «olvideis», «opcion»
            verbo = re.match(r'(.+[aei]r)ia(s|n|mos|is)?$', b)
            q = re.sub(r'([ae])is$', lambda x: {'a': 'áis', 'e': 'éis'}[x[1]], re.sub(r'([cs])ion$', r'\1ión', b)) if b == sin(b) and not re.search(r'\w{3}[ai]steis$|[ij]eseis$', b) else None   # «empeñasteis» y «dijeseis» no llevan
            if verbo and saber[0][verbo[1]] and not saber[0][b]: q = verbo[1] + 'ía' + (verbo[2] or '')
        if not q or q == b: return p
        cambios[f'{b}>{q}'] += 1
        return q.upper() if p.isupper() and len(p) > 1 else q[0].upper() + q[1:] if p[0].isupper() else q
    return PALABRA.sub(una, h), cambios
