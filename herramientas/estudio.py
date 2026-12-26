#!/usr/bin/env python3
"""Arma data/estudio.json, los guiones del Estudio de grabación (#/revisar/estudio), desde estudio/guiones.txt.

Revisa que lo que se va a grabar sea, palabra por palabra, lo que dice la obra publicada. El id de cada pedazo sale de su
texto: si el texto cambia, cambia el id, y así una grabación vieja nunca queda pegada a palabras nuevas."""
import hashlib, html, json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VOCES = {
    'narrador': ('Narrador', 'Tu voz natural, cálida y clara.'),
    'leechuza': ('Leechuza', 'Suave y soñadora, con mucho aire.'),
    'anteojo': ('Anteojo', 'Abuelo distraído, grave y sin prisa.'),
    'tucuento': ('Tucuento', 'Agudo, rápido y con mucha energía.'),
    'topoema': ('Topoema', 'Bajito, tímido y con suspiros.'),
    'anonimono': ('Anónimono', 'Casi en secreto, como un detective.'),
    'nervioso': ('El que cuenta', 'Tu voz, pero tensa: insiste en que está cuerdo.'),
    'viejo': ('El viejo', 'Anciano, ronco y asustado.'),
}
RITMOS = ('lento', 'normal', 'rapido')


def sin_marcas(t):
    return re.sub(r'\s+', ' ', t.replace('*', '').replace(' / ', ' ')).strip()


def leer(ruta):
    guiones, actual = [], None
    for n, l in enumerate(ruta.read_text(encoding='utf-8').splitlines(), 1):
        if not l.strip() or l.startswith('#'):
            continue
        if l.startswith('== '):
            gid, titulo, fuente, intro = (x.strip() for x in l[3:].split('|'))
            guiones.append({'id': gid, 't': titulo, 'fuente': fuente, 'intro': intro, 'lineas': []})
        elif l.startswith('> '):
            m = re.fullmatch(r'> (\w+) \((\w+)\): (.+)', l)
            if not m or m[1] not in VOCES or m[2] not in RITMOS:
                sys.exit(f'Línea {n}: indicación mal escrita: {l}')
            actual = {'q': m[1], 'r': m[2], 'c': m[3]}
        else:
            if not actual:
                sys.exit(f'Línea {n}: texto sin indicación')
            guiones[-1]['lineas'].append({**actual, 't': l.strip()})
            actual = None
    return guiones


def del_libro(g):
    """Los pedazos de un libro: cada uno va desde su comienzo hasta el comienzo del siguiente."""
    _, obra, cap = g['fuente'].split(':')
    h = json.loads((RAIZ / f'data/libros/{obra}.json').read_text(encoding='utf-8'))['capitulos'][int(cap)]['h']
    cortes = []
    for l in g['lineas']:
        if h.count(l['t']) != 1:
            sys.exit(f"{g['id']}: «{l['t']}» sale {h.count(l['t'])} veces en el libro")
        cortes.append(h.index(l['t']))
    if cortes != sorted(cortes) or h[:cortes[0]] != '<p>':
        sys.exit(f"{g['id']}: los comienzos no van en orden o falta el principio")
    parrafos = [(m.start(), m.end(), re.sub(r'<[^>]+>', '', m[1])) for m in re.finditer(r'<p[^>]*>(.*?)</p>', h, re.S)]
    if re.sub(r'<p[^>]*>.*?</p>', '', h, flags=re.S).strip():
        sys.exit(f"{g['id']}: el capítulo trae algo más que párrafos")
    for l, a, b in zip(g['lineas'], cortes, cortes[1:] + [len(h)]):
        # b: qué párrafos cubre y cuántas letras de cada uno, para seguir la voz en el lector (js/libro.js)
        letras = [(i, len(re.sub(r'<[^>]*>?|^[^<]*>', '', h[max(a, x):min(b, y)]))) for i, (x, y, _) in enumerate(parrafos) if x < b and y > a]
        l['b'] = [[i, n] for i, n in letras if n]
        t = re.sub(r'</?i>', '*', h[a:b])
        l['t'] = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()
        if l['t'].count('*') % 2:
            sys.exit(f"{g['id']}: un corte parte una cursiva en «{l['t'][:40]}»")


def main():
    guiones, vistos = leer(RAIZ / 'herramientas/estudio/guiones.txt'), set()
    for g in guiones:
        if g['fuente'].startswith('libro:'):
            del_libro(g)
        elif g['fuente'] == 'cuento':
            paginas = json.loads((RAIZ / f"data/cuentos/{g['id']}.json").read_text(encoding='utf-8'))['paginas']
            suyo, nuestro = ' '.join(p['t'] for p in paginas), ' '.join(sin_marcas(l['t']) for l in g['lineas'])
            faltan = [len(p['t'].split()) for p in paginas]
            for l in g['lineas']:  # p: en qué pantalla del cuento va (js/kids.js)
                l['p'] = next((i for i, n in enumerate(faltan) if n), 0)
                faltan[l['p']] -= len(sin_marcas(l['t']).split())
            if suyo != nuestro or any(faltan):
                sys.exit(f"{g['id']}: el guion no dice lo mismo que el cuento\n  cuento: {suyo}\n  guion:  {nuestro}")
        for l in g['lineas']:
            l['id'] = g['id'] + '-' + hashlib.sha256(f"{l['q']}|{sin_marcas(l['t'])}".encode()).hexdigest()[:8]
            if l['id'] in vistos:
                sys.exit(f"{g['id']}: pedazo repetido: {l['t']}")
            vistos.add(l['id'])
        largos = [len(sin_marcas(l['t']).split()) for l in g['lineas']]
        print(f"{g['id']}: {len(largos)} pedazos, {sum(largos)} palabras, el más largo de {max(largos)}")
        if g['fuente'].startswith('libro:'):
            _, g['obra'], cap = g['fuente'].split(':')
            g['cap'] = int(cap)
        elif g['fuente'] == 'cuento':
            g['cuento'] = g['id']
        del g['fuente']
    datos = {'voces': {k: {'n': n, 'c': c} for k, (n, c) in VOCES.items()}, 'guiones': guiones}
    (RAIZ / 'data/estudio.json').write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
