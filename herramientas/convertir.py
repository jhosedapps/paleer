"""Convierte textos de Project Gutenberg (HTML o TXT) en JSON de capítulos para Pa'leer."""
import os, sys, re, json, html
from bs4 import BeautifulSoup, NavigableString, Tag
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tildes import aprender, modernizar, sin

KEEP = {'p','em','i','b','strong','br','blockquote','h3','h4','sup','sub','small'}

def clean_inline(node):
    out = []
    for c in node.children:
        if isinstance(c, NavigableString):
            if c.__class__.__name__ in ('Comment','Doctype'): continue
            out.append(html.escape(str(c), quote=False))
        elif isinstance(c, Tag):
            n = c.name
            if n == 'img' and re.fullmatch(r'[A-ZÁÉÍÓÚÑ¡¿]{1,2}', c.get('alt') or ''): out.append(c['alt']); continue   # letra capital dibujada
            if n in ('script','style','img'): continue
            if n == 'span' and 'pagenum' in (c.get('class') or []): continue
            if n == 'a' and c.get('href','').startswith('#') and re.fullmatch(r'\[?\d+\]?', c.get_text(strip=True) or ''):
                continue
            inner = clean_inline(c)
            if n == 'span' and len(inner.strip()) == 1: inner = inner.strip()   # letra capital
            if n == 'br': out.append('<br>')
            elif n in ('em','i'): out.append(f'<em>{inner}</em>')
            elif n in ('b','strong'): out.append(f'<strong>{inner}</strong>')
            elif n in ('sup','sub','small'): out.append(f'<{n}>{inner}</{n}>')
            else: out.append(inner)
    return ''.join(out)

def norm(s):
    s = re.sub(r'[ \t\r\n]+', ' ', s).strip()
    s = re.sub(r'\s*<br>\s*', '<br>', s)
    return re.sub(r'^(<br>)+|(<br>)+$', '', s)

def estrofas(t):
    """Wikisource a veces dobla los saltos: deja un <br> por verso y un párrafo por estrofa."""
    if '<br><br>' not in t: return [t]
    solo_dobles = not re.search(r'(?<!<br>)<br>(?!<br>)', t)
    partes = re.split(r'(?:<br>){3,}' if solo_dobles else r'(?:<br>){2,}', t)
    return [x for x in (norm(re.sub(r'(<br>)+', '<br>', x)) for x in partes) if x]

def dialogos(bl):
    """Teatro con el nombre en su propio párrafo («ROMEO.»): lo une con lo que dice."""
    es_nombre = lambda x: x[0] == 'p' and re.fullmatch(r"[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ ,y']+( \d\.ª|(\s*\(.*\))?\.)", x[1])
    out = []
    acto = next(i for i, x in enumerate(bl) if x[0] == 'H')   # antes está la lista de personajes
    for i, (k, v) in enumerate(bl):
        nombre = out and out[-1][0] == 'n'
        if i > acto and es_nombre((k, v)) and i + 1 < len(bl) and bl[i+1][0] == 'p' and not es_nombre(bl[i+1]) and not nombre: out.append(('n', v))
        elif nombre and k == 'p': out[-1] = ('p', f'<strong>{out[-1][1]}</strong> {v}')
        else: out.append((k, v))
    return [('p' if k == 'n' else k, v) for k, v in out]

BLOQUES = ['p','div','h1','h2','h3','h4','h5','h6','pre','table','ul','ol','dl','li','dd','dt','blockquote','section']

def preparar(body, b):
    """Quita números de página y notas al pie; une la letra capital con su palabra."""
    for x in body.select('.pagenum, .toc, .tnote, .transnote, .mw-default-size.ws-pagenum'): x.decompose()
    if b.get('sin_notas'):
        for x in body.select('.footnote, .footnotes, .fnanchor, .reference'): x.decompose()
        for a in body.select('a[href^="#Footnote"], a[href^="#Nota"], a[href^="#fn"]'): a.decompose()
    if b.get('quitar_css'):
        for x in body.select(b['quitar_css']): x.decompose()
    for x in body.select(b['corte_css']) if b.get('corte_css') else []:   # capítulos sin título: empiezan en estos párrafos
        h = BeautifulSoup('<h2>Capítulo</h2>', 'lxml').h2.extract(); x.insert_before(h)

def blocks_from_html(body, split, versos=False):
    """Devuelve lista de (tipo, contenido) en orden de documento."""
    res = []
    def walk(el):
        for c in el.children:
            if not isinstance(c, Tag): continue
            n = c.name
            cls = ' '.join(c.get('class') or [])
            if c.get('id') in ('pg-header','pg-footer') or 'pg-boilerplate' in cls: continue
            if n in ('script','style','table') and n!='table': continue
            if n in split:
                t = norm(c.get_text(' '))
                if t: res.append(('H', t))
            elif n in ('h1','h2','h3','h4','h5','h6'):
                t = norm(clean_inline(c))
                if t: res.append(('h', t))
            elif n == 'p' and versos and '\n' in c.get_text().strip():
                t = '<br>'.join(v for v in (norm(l) for l in clean_inline(c).split('\n')) if not re.fullmatch(r'\d+', v))
                res.extend(('p', x) for x in estrofas(norm(t)))
            elif n == 'p':
                t = norm(clean_inline(c))
                if t and not re.fullmatch(r'(&nbsp;|\s)*', t): res.append(('p', t))
            elif n == 'pre':
                for para in re.split(r'\n\s*\n', c.get_text()):
                    t = '<br>'.join(html.escape(l.strip(), quote=False) for l in para.strip().splitlines() if l.strip())
                    if t: res.append(('p', t))
            elif n == 'div' and ('estrofa' in cls or 'stanza' in cls) and c.find(['p', 'div'], recursive=False):
                # poema con un <p> o <div> por verso: una estrofa, un párrafo
                t = '<br>'.join(v for v in (norm(clean_inline(x)) for x in c.find_all(['p', 'div'], recursive=False)) if v)
                if t: res.append(('p', t))
            elif n == 'div' and ('stanza' in cls or 'poem' in cls) and not c.find(['p','div']):
                t = norm(clean_inline(c).replace('\n','<br>'))
                if t: res.append(('p', t))
            elif n == 'table':
                for tr in c.find_all('tr'):
                    t = norm(' — '.join(clean_inline(td) for td in tr.find_all(['td','th'])))
                    if t: res.append(('p', t))
            elif n not in ('ul','ol','dl','section','figure') and not c.find(BLOQUES) and norm(c.get_text()):
                res.append(('p', norm(clean_inline(c))))   # texto suelto en un div, dd o li
            else:
                walk(c)
    walk(body)
    return res

def strip_pg_txt(t):
    m = re.search(r'\*\*\* ?START OF[^\n]*\n', t, re.I)
    if m: t = t[m.end():]
    m = re.search(r'\*\*\* ?END OF', t, re.I)
    if m: t = t[:m.start()]
    m = re.search(r'\n\s*End of (the )?Project Gutenberg', t, re.I)
    if m: t = t[:m.start()]
    return t

def blocks_from_txt(t, pat):
    t = strip_pg_txt(t).replace('\r','')
    res = []
    for para in re.split(r'\n\s*\n', t):
        lines = [l.strip() for l in para.strip().split('\n') if l.strip()]
        if not lines: continue
        first = lines[0]
        if re.fullmatch(r'\d+\.?', first) and len(lines) == 1: continue
        if re.fullmatch(r'#[^#]+#', first) and len(lines) == 1:
            inner = first.strip('#')
            res.append(('H' if pat and re.match(pat, inner) else 'h', html.escape(inner, quote=False))); continue
        if pat and re.match(pat, first) and len(lines) <= 3 and len(' '.join(lines)) < 120:
            res.append(('H', ' '.join(lines))); continue
        verse = sum(len(l) < 60 for l in lines) > 0.7*len(lines) and len(lines) > 1
        joiner = '<br>' if verse else ' '
        txt = joiner.join(html.escape(l, quote=False) for l in lines)
        txt = re.sub(r'_([^_]+)_', r'<em>\1</em>', txt)
        res.append(('p', txt))
    return res

def chapters(blocks, minlen=400, sin_inicio=False):
    chs = []
    cur = {'t': 'Inicio', 'b': []}
    for k, v in blocks:
        if k == 'H':
            if cur['b']: chs.append(cur)
            cur = {'t': html.unescape(re.sub('<[^>]+>','',v)), 'b': []}
        elif k == 'h':
            cur['b'].append(f'<h3>{v}</h3>')
        else:
            cur['b'].append(f'<p>{v}</p>')
    if cur['b']: chs.append(cur)
    # une capítulos diminutos (títulos sueltos) con el siguiente
    chs = [c for c in chs if not re.fullmatch(r'(Í|I)NDICE\.?|ABBREVIATIONS|INDEX', c['t'].strip(), re.I)]
    if sin_inicio and chs and chs[0]['t'] == 'Inicio': chs = chs[1:]
    if chs and chs[0]['t'] == 'Inicio' and sum(len(x) for x in chs[0]['b']) < minlen and len(chs) > 1:
        chs = chs[1:]
    out = []
    carry = None
    for c in chs:
        size = sum(len(x) for x in c['b'])
        if carry:
            c = {'t': carry['t'] if c['t']=='Inicio' else c['t'], 'b': carry['b'] + c['b']}
            carry = None
        if size < minlen and c is not chs[-1]:
            carry = c; continue
        out.append(c)
    if carry: out.append(carry)
    out = [c for c in out if not re.fullmatch(r'(Í|I)NDICE\.?|ABBREVIATIONS|INDEX', c['t'].strip(), re.I)]
    MENORES = {'de','del','la','las','el','los','y','e','o','u','en','a','al','con','por','para','que','un','una','su','sus','se','lo'}
    def bonito(t):
        letras = re.sub(r'[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]', '', t)
        if not letras or letras != letras.upper() or len(letras) < 4: return t
        out = []
        for i, w in enumerate(t.lower().split(' ')):
            core = re.sub(r'[^a-záéíóúñü]', '', w)
            if re.fullmatch(r'[ivxlc]+', core or '-') and len(core) <= 8 and core not in ('vil','civil','mil','lid'): out.append(w.upper())
            elif i > 0 and core in MENORES: out.append(w)
            else:
                m = re.search(r'[a-záéíóúñü]', w)
                out.append(w[:m.start()] + w[m.start()].upper() + w[m.start()+1:] if m else w)
        return ' '.join(out)
    return [{'t': bonito(c['t'].strip())[:120], 'h': ''.join(c['b'])} for c in out]

def main():
    cfg = json.load(open(sys.argv[1], encoding='utf-8'))
    src, outdir = sys.argv[2], sys.argv[3]
    index = []
    for b in cfg:
        path = f"{src}/{b['src']}"
        raw = open(path, 'rb').read()
        enc = b.get('enc', 'utf-8')
        text = raw.decode(enc, errors='replace')
        if path.endswith(('.htm','.html')):
            import warnings; warnings.filterwarnings('ignore')
            soup = BeautifulSoup(raw, 'lxml')
            # recorta cabecera/pie de Gutenberg
            body = soup.body
            preparar(body, b)
            bl = blocks_from_html(body, set(b['split']), b.get('versos', False))
            # quita bloques de licencia
            def bad(x): return re.search(r'Project Gutenberg|gutenberg\.org|\*\*\*', x[1], re.I)
            s = 0
            for i, x in enumerate(bl):
                if re.search(r'START OF (THE|THIS) PROJECT GUTENBERG', x[1], re.I): s = i+1
            bl = bl[s:]
            for i, x in enumerate(bl):
                if re.search(r'END OF (THE|THIS) PROJECT GUTENBERG|End of (the )?Project Gutenberg', x[1], re.I):
                    bl = bl[:i]; break
            bl = [x for x in bl if not bad(x)]
            plano = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', x[1]))).strip()
            if b.get('pat'): bl = [('H', plano(x)) if x[0] != 'H' and re.match(b['pat'], plano(x)) else x for x in bl]
            if b.get('desde'):
                i = next(i for i, x in enumerate(bl) if x[0] in 'Hh' and re.search(b['desde'], plano(x))); bl = bl[i:]
            if b.get('desde_texto'): bl = bl[next(i for i, x in enumerate(bl) if re.search(b['desde_texto'], plano(x))):]
            if b.get('hasta'):
                i = next(i for i, x in enumerate(bl) if i and re.search(b['hasta'], plano(x))); bl = bl[:i]
            if b.get('sin_notas'):   # notas sueltas en el texto: «[1]» y «[Footnote 1: …]»
                bl = [(k, re.sub(r'\[\d+\]', '', v)) for k, v in bl if not re.match(r'\[Footnote', plano((k, v)))]
            if b.get('dialogos'): bl = dialogos(bl)
            bl = [x for x in bl if not re.fullmatch(r'[—–\-_ ]+|FIN\.?|ÍNDICE', plano(x))]
            if b.get('quitar_p'): bl = [x for x in bl if x[0] == 'H' or not re.search(b['quitar_p'], plano(x))]
            if b.get('quitar_re'): bl = [(k, re.sub(b['quitar_re'], '', v)) for k, v in bl]
            # título repetido justo debajo del capítulo
            bl = [x for i, x in enumerate(bl) if not (i and x[0] == 'h' and bl[i-1][0] == 'H' and plano(x).lower().strip('. ') == plano(bl[i-1]).lower().strip('. '))]
            igual = lambda x: re.sub(r'\W', '', sin(plano(x).lower()))
            bl = [x for i, x in enumerate(bl) if not (i and x[0] != 'H' and bl[i-1][0] == 'H' and '<br>' not in x[1] and igual(x) == igual(bl[i-1]))]
            bl = [x for i, x in enumerate(bl) if not (i + 1 < len(bl) and bl[i+1][0] == 'H' and x[0] != 'H' and plano(x).lower() == plano(bl[i+1]).lower())]
        else:
            bl = blocks_from_txt(text, b.get('pat'))
        bl = [x for x in bl if not re.search(r'^(E-text prepared|Produced by|\(This file was produced)', re.sub('<[^>]+>','',x[1]).strip(), re.I)]
        bl = [(k, re.sub(r'\{[ivxlc\d]+\}\s*', '', v)) for k, v in bl]
        bl = [x for x in bl if re.sub(r'<[^>]+>|\s','',x[1])]
        skip = b.get('skip', 0)
        chs = chapters(bl, b.get('minlen', 400), b.get('sin_inicio', False))[skip:]
        if b.get('quitar'): chs = [c for c in chs if not re.search(b['quitar'], c['t'])]
        for c in chs:
            if b.get('titulo_re'): c['t'] = re.sub(b['titulo_re'][0], b['titulo_re'][1], c['t'])
            if b.get('frase'): c['t'] = c['t'].strip()[:1].upper() + c['t'].strip()[1:].lower()
            for de, a in b.get('titulo_sub', []): c['t'] = re.sub(de, a, c['t']).strip()
            if c['t'] == 'Inicio': c['t'] = b.get('primero', 'Presentación')
        if b.get('titulos'):
            if len(b['titulos']) != len(chs): raise SystemExit(f"{b['id']}: {len(chs)} capítulos y {len(b['titulos'])} títulos: {[c['t'] for c in chs]}")
            for c, t in zip(chs, b['titulos']): c['t'] = t
        for i, t in b.get('renombrar', {}).items(): chs[int(i)]['t'] = t
        if b.get('sumar'):   # capítulos que vienen de otra fuente: {archivo: {título: html}, orden: [títulos]}
            otros = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), b['sumar']['archivo']), encoding='utf-8'))
            todos = {c['t']: c for c in chs + [{'t': t, 'h': h} for t, h in otros.items()]}
            if sorted(todos) != sorted(b['sumar']['orden']): raise SystemExit(f"{b['id']}: no cuadran {set(todos) ^ set(b['sumar']['orden'])}")
            chs = [todos[t] for t in b['sumar']['orden']]
        if b.get('tildes'):   # «signos»: solo á, ó, fué…; «todo»: también habia, corazon…
            saber = aprender(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data/libros'), {x['id'] for x in cfg if x.get('tildes')}) if b['tildes'] == 'todo' else None
            for c in chs: c['h'], c['t'] = modernizar(c['h'], saber)[0], modernizar(c['t'], saber)[0]
        for de, por in b.get('cambios', []):   # ortografía vieja o erratas de esa edición: [expresión, reemplazo]
            for c in chs: c['h'] = re.sub(de, por, c['h'])
        book = {'id': b['id'], 'titulo': b['titulo'], 'autor': b['autor'], 'capitulos': chs}
        json.dump(book, open(f"{outdir}/{b['id']}.json", 'w', encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
        words = sum(len(re.sub('<[^>]+>',' ',c['h']).split()) for c in chs)
        print(f"{b['id']}: {len(chs)} caps, {words} palabras | " + ' / '.join(c['t'][:30] for c in chs[:4]) + ' ... ' + chs[-1]['t'][:30])
        index.append({'id': b['id'], 'capitulos': len(chs), 'palabras': words})
    json.dump(index, open(f"{outdir}/_stats.json",'w'), ensure_ascii=False)

main()
