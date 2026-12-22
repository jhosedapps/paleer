"""Baja obras de Wikisource (es) y arma un HTML por libro, con un <h2> por capítulo, para convertir.py.
Uso: wikisource.py wikisource.json carpeta_salida"""
import json, os, re, sys, time, html, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup

UA = {'User-Agent': 'text-reader/1.0'}

def bajar(titulo):
    u = 'https://es.wikisource.org/w/index.php?' + urllib.parse.urlencode({'title': titulo, 'action': 'render'})
    for i in range(10):
        try:
            s = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode('utf-8')
            time.sleep(.5)
            return s
        except urllib.error.HTTPError as e:
            if e.code == 404: raise SystemExit(f'No existe: {titulo}')
            time.sleep(min(int(e.headers.get('retry-after') or 2), 60) + i)   # Wikimedia limita: esperar lo que pide
        except OSError: time.sleep(3)
    raise SystemExit(f'No se pudo bajar: {titulo}')

def limpiar(s):
    sopa = BeautifulSoup(s, 'lxml')
    raiz = sopa.select_one('.mw-parser-output') or sopa.body
    for x in raiz.select('style, script, .mw-editsection, .noprint, .ws-noexport, #headertemplate, .headertemplate, .encabezado, .pagenum, .ws-pagenum, .mw-references-wrap, sup.reference, .references, .catlinks, .licenseContainer, .licensetpl, .interwiki-extra, [style*="display:none"]'):
        x.decompose()
    for x in raiz.select('h1, h2'): x.name = 'h3'   # el <h2> queda solo para los capítulos
    return raiz.decode_contents()

if __name__ == '__main__':
    cfg, salida = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2]
    for libro in cfg:
        destino = f"{salida}/{libro['id']}.html"
        if os.path.exists(destino): continue
        with ThreadPoolExecutor(2) as ex: paginas = list(ex.map(bajar, [p for p, _ in libro['paginas']]))
        cuerpo = ''.join(f'<h2>{html.escape(t)}</h2>{limpiar(s)}' for (_, t), s in zip(libro['paginas'], paginas))
        open(destino, 'w', encoding='utf-8').write(f'<html><head><meta charset="utf-8"></head><body>{cuerpo}</body></html>')
        print(libro['id'], len(paginas), len(cuerpo), flush=True)
