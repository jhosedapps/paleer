"""Convierte textos de Project Gutenberg (HTML o TXT) en JSON de capítulos para Pa'leer."""
import sys, re, json, html
from bs4 import BeautifulSoup, NavigableString, Tag

KEEP = {'p','em','i','b','strong','br','blockquote','h3','h4','sup','sub','small'}

def clean_inline(node):
    out = []
    for c in node.children:
        if isinstance(c, NavigableString):
            if c.__class__.__name__ in ('Comment','Doctype'): continue
            out.append(html.escape(str(c), quote=False))
        elif isinstance(c, Tag):
            n = c.name
            if n in ('script','style','img'): continue
            if n == 'span' and 'pagenum' in (c.get('class') or []): continue
            if n == 'a' and c.get('href','').startswith('#') and re.fullmatch(r'\[?\d+\]?', c.get_text(strip=True) or ''):
                continue
            inner = clean_inline(c)
            if n == 'br': out.append('<br>')
            elif n in ('em','i'): out.append(f'<em>{inner}</em>')
            elif n in ('b','strong'): out.append(f'<strong>{inner}</strong>')
            elif n in ('sup','sub','small'): out.append(f'<{n}>{inner}</{n}>')
            else: out.append(inner)
    return ''.join(out)

def norm(s):
    s = re.sub(r'[ \t\r\n]+', ' ', s).strip()
    s = re.sub(r'\s*<br>\s*', '<br>', s)
    return s

def blocks_from_html(body, split):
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
            elif n == 'p':
                t = norm(clean_inline(c))
                if t and not re.fullmatch(r'(&nbsp;|\s)*', t): res.append(('p', t))
            elif n == 'pre':
                for para in re.split(r'\n\s*\n', c.get_text()):
                    t = '<br>'.join(html.escape(l.strip(), quote=False) for l in para.strip().splitlines() if l.strip())
                    if t: res.append(('p', t))
            elif n == 'div' and ('stanza' in cls or 'poem' in cls) and not c.find(['p','div']):
                t = norm(clean_inline(c).replace('\n','<br>'))
                if t: res.append(('p', t))
            elif n == 'table':
                for tr in c.find_all('tr'):
                    t = norm(' — '.join(clean_inline(td) for td in tr.find_all(['td','th'])))
                    if t: res.append(('p', t))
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
            if re.fullmatch(r'[ivxlc]+', core or '-') and len(core) <= 6 and core not in ('vil','civil','mil','lid'): out.append(w.upper())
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
            bl = blocks_from_html(body, set(b['split']))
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
        else:
            bl = blocks_from_txt(text, b.get('pat'))
        bl = [x for x in bl if not re.search(r'^(E-text prepared|Produced by|\(This file was produced)', re.sub('<[^>]+>','',x[1]).strip(), re.I)]
        bl = [(k, re.sub(r'\{[ivxlc\d]+\}\s*', '', v)) for k, v in bl]
        bl = [x for x in bl if re.sub(r'<[^>]+>|\s','',x[1])]
        skip = b.get('skip', 0)
        chs = chapters(bl, b.get('minlen', 400), b.get('sin_inicio', False))[skip:]
        for c in chs:
            if c['t'] == 'Inicio': c['t'] = b.get('primero', 'Presentación')
        for i, t in b.get('renombrar', {}).items(): chs[int(i)]['t'] = t
        book = {'id': b['id'], 'titulo': b['titulo'], 'autor': b['autor'], 'capitulos': chs}
        json.dump(book, open(f"{outdir}/{b['id']}.json", 'w', encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
        words = sum(len(re.sub('<[^>]+>',' ',c['h']).split()) for c in chs)
        print(f"{b['id']}: {len(chs)} caps, {words} palabras | " + ' / '.join(c['t'][:30] for c in chs[:4]) + ' ... ' + chs[-1]['t'][:30])
        index.append({'id': b['id'], 'capitulos': len(chs), 'palabras': words})
    json.dump(index, open(f"{outdir}/_stats.json",'w'), ensure_ascii=False)

main()
