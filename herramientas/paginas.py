"""Arma una página por obra (obra/<id>/), el índice (catalogo/), sitemap.xml y robots.txt para que Google
encuentre el catálogo. Solo usa lo que hay en data/catalogo.json; los textos largos van en resumenes.json.
Uso: python3 herramientas/paginas.py   (correrlo cada vez que cambie el catálogo)"""
import json, re, shutil
from datetime import date
from html import escape, unescape
from pathlib import Path
import miniaturas

RAIZ = Path(__file__).resolve().parent.parent
WEB = 'https://leer.beltec.me'
CC = {'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.es',
      'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/deed.es',
      'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.es',
      'CC0 1.0 (dominio público)': 'https://creativecommons.org/publicdomain/zero/1.0/deed.es'}
cat = json.loads((RAIZ / 'data/catalogo.json').read_text(encoding='utf-8'))
resumenes = json.loads((RAIZ / 'herramientas/resumenes.json').read_text(encoding='utf-8'))
e = lambda s: escape(str(s), quote=True)
plural = lambda n, s: f'{n} {s}' + ('' if n == 1 else 's')
texto = lambda h: re.sub(r'\s+', ' ', unescape(re.sub('<[^>]+>', ' ', h))).strip()


def marco(titulo, desc, ruta, cuerpo, datos, imagen='icons/icon-512.png'):
    ld = json.dumps(datos, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{WEB}/{ruta}">
<meta property="og:site_name" content="Pa'leer">
<meta property="og:locale" content="es_LA">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{WEB}/{ruta}">
<meta property="og:image" content="{WEB}/{imagen}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0a0a0f">
<link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/icons/icon-192.png">
<link rel="preload" href="/fonts/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/app.css">
<link rel="stylesheet" href="/css/pagina.css">
<script type="application/ld+json">{ld}</script>
</head>
<body class="pagina">
<header class="top"><a class="logo" href="/" aria-label="Pa'leer, inicio">Pa'leer<span>.</span></a><a class="btn" href="/catalogo/">Catálogo</a></header>
<main>
{cuerpo}
</main>
<footer class="wrap pie"><p>Pa'leer es un lector gratis de libros, manga y cómics, de Beltec Software. Todo el catálogo es de dominio público, tiene licencia libre o es propio.</p>
<p><a href="/">Abrir Pa'leer</a> · <a href="/catalogo/">Todo el catálogo</a> · <a href="https://beltec.me/paleer/privacidad.html">Privacidad</a> · <a href="https://beltec.me/paleer/terminos.html">Términos</a> · <a href="mailto:contacto@beltec.me">contacto@beltec.me</a></p></footer>
</body>
</html>
'''


def migas(*pasos):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': n, 'item': f'{WEB}/{r}'} for i, (n, r) in enumerate(pasos, 1)]}


def tarjeta(o):
    return (f'<a class="card" href="/obra/{e(o["id"])}/"><div class="cover"><img src="/{e(o["portada"])}" alt="Portada de {e(o["titulo"])}" '
            f'width="600" height="900" loading="lazy"></div><b>{e(o["titulo"])}</b><small>{e(o["autor"])}</small></a>')


def inicio_libro(libro, r):
    """Primeros párrafos del texto (dominio público), hasta unos 900 caracteres. En resumenes.json: `desde` es el
    capítulo donde arranca la historia, `inicio` el párrafo y `capital` la letra que falta si era un dibujo."""
    partes, largo, inicio = [], 0, r.get('inicio')
    for p in re.findall(r'<p[^>]*>(.*?)</p>', libro['capitulos'][r.get('desde', 0)]['h'], re.S):
        lineas = [texto(x) for x in re.split(r'<br\s*/?>', p)]
        t = re.sub(r' ([,.;:])', r'\1', '\n'.join(x for x in lineas if x))
        if not partes:
            if inicio and not t.startswith(inicio): continue
            t = r.get('capital', '') + t
            t = re.sub(r'^([A-ZÁÉÍÓÚÑ]) ([A-ZÁÉÍÓÚÑ]{2,})', r'\1\2', t)  # letra capital separada
            if not inicio and '\n' not in t and (len(t) < 20 or len(t) < 60 and t[-1] not in '.!?…'): continue  # títulos y epígrafes sueltos
        if not t: continue
        if largo + len(t) > 1100:
            if not partes:  # un solo párrafo muy largo: cortar en una frase
                t = t[:1000]; t = t[:max(t.rfind('. '), t.rfind('; '), 400) + 1]
                partes.append(t + ' […]')
            break
        partes.append(t); largo += len(t)
        if largo > 700: break
    return ''.join(f'<p>{e(p).replace(chr(10), "<br>")}</p>' for p in partes)


def lista_capitulos(titulos):
    generico = r'(cap[ií]tulo|parte|tomo|libro)?\s*[—–-]*\s*([ivxlc]+|\d+|primer[oa]?|segunda|tercera)?\s*[—–.-]*'
    if len(titulos) < 2 or sum(bool(re.fullmatch(generico, t.strip(), re.I)) for t in titulos) > len(titulos) * .4: return ''
    lista = '<ol class="indice">' + ''.join(f'<li>{e(t)}</li>' for t in titulos) + '</ol>'
    return lista if len(titulos) <= 30 else f'<details><summary class="btn">Ver los {len(titulos)} capítulos</summary>{lista}</details>'


def parecidas(o):
    def puntos(x):
        return (3 * (x['autor'] == o['autor']) + 2 * (x['tipo'] == o['tipo']) + len(set(x['generos']) & set(o['generos'])) + (x['region'] == o['region']))
    propias = o.get('similares', [])  # primero las elegidas a mano en fichas.json
    return sorted((x for x in cat['obras'] if x['id'] != o['id']), key=lambda x: (propias.index(x['id']) if x['id'] in propias else 9, -puntos(x)))[:6]


def pagina(o):
    r = resumenes.get(o['id'])
    if not r: print(f'  ojo: {o["id"]} no tiene resumen en resumenes.json, se usa la sinopsis')
    r = r or {'texto': [o['sinopsis']]}
    comic = o['tipo'] == 'comic'
    ruta, leer = f'obra/{o["id"]}/', f'/#/leer/{o["id"]}'
    if comic:
        titulos = [x['t'] for x in o['episodios']]
        dura = plural(o['capitulos'], 'episodio')
        muestra = ''.join(f'<img src="/{e(p)}" alt="{e(o["titulo"])}, {e(titulos[0])}, imagen {i}" loading="lazy">' for i, p in enumerate(o['episodios'][0]['paginas'][:3], 1))
        empieza = f'<div class="muestra">{muestra}</div>'
        credito = e(o['credito']) + (' ' + e(o['versiones']['en']['credito']) if o.get('versiones', {}).get('en') else '')
        if o['licencia'] in CC: credito += f'<br>Licencia: <a href="{CC[o["licencia"]]}" rel="noopener license">{e(o["licencia"])}</a>.'
        if o['licencia'].startswith('CC BY'): credito += f' Original en <a href="https://{e(o["fuente"])}" rel="noopener">{e(o["fuente"])}</a>. {e(o["autor"])} no patrocina ni respalda a Pa\'leer.'
    else:
        libro = json.loads((RAIZ / o['archivo']).read_text(encoding='utf-8'))
        titulos = [x['t'] for x in libro['capitulos']]
        m = o['palabras'] / 230
        dura = f'{round(m)} min de lectura' if m < 60 else f'≈ {round(m / 60)} h de lectura'
        empieza = f'<blockquote class="empieza">{inicio_libro(libro, r)}</blockquote>'
        credito = f'{e(o["licencia"])}. Texto de {e(o["fuente"])}' + (f', traducción de {e(o["traduccion"])}' if o.get('traduccion') else '') + ', adaptado para leer en pantalla.'
    cp = o.get('creditoPortada')
    if cp: credito += f'<br>Portada: <a href="{e(cp["url"])}" rel="noopener">{e(cp["obra"])}</a>' + (f', de {e(cp["autor"])}' if cp.get('autor') else '') + f' ({e(cp["licencia"])}, {e(cp.get("fuente", "Wikimedia Commons"))}).'
    indice = lista_capitulos(titulos)
    otras = parecidas(o)
    cuerpo = f'''<article class="det"><div class="dbg" style="background-image:url('/{e(o["portada"])}')"></div><div class="wrap">
<nav class="migas" aria-label="Estás en"><a href="/catalogo/">Catálogo</a> › {e(o["titulo"])}</nav>
<div class="dh"><div class="cover"><img src="/{e(o["portada"])}" alt="Portada de {e(o["titulo"])}, de {e(o["autor"])}" width="600" height="900"></div><div>
<span class="kind">{o.get("clase", "Cómic") + (" original" if o.get("propia") else " libre") if comic else "Clásico"} · {e(o["pais"])} · {o["anio"]}</span>
<h1>{e(o["titulo"])}</h1>
<p class="meta de">{e(o["autor"])}</p>
<div class="chips">{"".join(f'<span class="chip">{e(g)}</span>' for g in o["generos"])}<span class="chip">{dura}</span></div>
<a class="btn pri" href="{leer}">Leer gratis</a>
</div></div>
<p class="nota">Gratis, en español y sin registro. Se abre aquí mismo, en tu navegador.</p>
<section><h2>De qué trata</h2>{"".join(f"<p>{e(p)}</p>" for p in r["texto"])}</section>
<section><h2>Así empieza</h2>{empieza}<a class="btn pri" href="{leer}">Seguir leyendo</a></section>
{f'<section><h2>{"Episodios" if comic else "Contenido"}</h2>{indice}</section>' if indice else ''}
<section><h2>También te puede gustar</h2><div class="grid">{"".join(map(tarjeta, otras))}</div></section>
<p class="lic">{credito}</p>
</div></article>'''
    datos = {'@type': 'ComicSeries' if comic else 'Book', 'name': o['titulo'], 'url': f'{WEB}/{ruta}', 'image': f'{WEB}/{o["portada"]}',
             'description': o['sinopsis'], 'inLanguage': 'es', 'genre': o['generos'], 'isAccessibleForFree': True}
    if isinstance(o['anio'], int): datos['datePublished'] = str(o['anio'])   # la Odisea dice «Siglo VIII a. C.»
    if o['autor'] != 'Anónimo': datos['author'] = {'@type': 'Person', 'name': o['autor']}
    if o.get('traduccion'): datos['translator'] = {'@type': 'Organization', 'name': "Pa'leer"} if o['traduccion'].startswith("Pa'leer") else {'@type': 'Person', 'name': o['traduccion']}
    if o['licencia'] in CC: datos['license'] = CC[o['licencia']]
    if not comic: datos['bookFormat'] = 'https://schema.org/EBook'
    grafo = {'@context': 'https://schema.org', '@graph': [datos, migas(('Catálogo', 'catalogo/'), (o['titulo'], ruta))]}
    img = o['portada'] if not o['portada'].endswith('.svg') else 'icons/icon-512.png'
    autor = '' if o['autor'] == 'Anónimo' else f', de {o["autor"]}'
    return ruta, marco(f'{o["titulo"]}{autor}: leer gratis en español | Pa\'leer', f'{o["sinopsis"]} Lee gratis y sin registro.', ruta, cuerpo, grafo, img)


def indice_general():
    grupos = [('Manga y cómics', lambda o: o['tipo'] == 'comic'), ('Clásicos latinoamericanos', lambda o: o['tipo'] != 'comic' and o['region'] == 'latam'),
              ('Clásicos de España', lambda o: o['tipo'] != 'comic' and o['region'] == 'espana'),
              ('Clásicos del mundo', lambda o: o['tipo'] != 'comic' and o['region'] not in ('latam', 'espana'))]
    secciones = ''.join(f'<section><h2>{t}</h2><div class="grid">{"".join(map(tarjeta, g))}</div></section>'
                        for t, f in grupos if (g := [o for o in cat['obras'] if f(o)]))
    n = len(cat['obras'])
    cuerpo = f'<div class="wrap lista"><h1>Libros y cómics para leer gratis</h1><p class="syn">{n} obras completas o por episodios, en español, legales y sin registro. Elige una y empieza a leer en tu navegador.</p>{secciones}</div>'
    datos = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': "Catálogo de Pa'leer", 'url': f'{WEB}/catalogo/', 'inLanguage': 'es'}
    return 'catalogo/', marco("Libros y cómics para leer gratis en español | Pa'leer",
                              f'{n} libros clásicos y cómics libres para leer gratis en español: Don Quijote, María, La vorágine, Krazy Kat y más. Legal y sin registro.', 'catalogo/', cuerpo, datos)


# la fecha del sitemap solo cambia si cambió la página
mapa = RAIZ / 'sitemap.xml'
fechas = dict(re.findall(r'<loc>(.*?)</loc><lastmod>(.*?)</lastmod>', mapa.read_text())) if mapa.exists() else {}
hoy, urls = date.today().isoformat(), []
paginas = [indice_general()] + [pagina(o) for o in cat['obras']]
for ruta, html in paginas:
    f, url = RAIZ / ruta / 'index.html', f'{WEB}/{ruta}'
    igual = f.exists() and f.read_text(encoding='utf-8') == html
    f.parent.mkdir(parents=True, exist_ok=True); f.write_text(html, encoding='utf-8')
    urls.append((url, fechas.get(url, hoy) if igual else hoy))
for d in (RAIZ / 'obra').iterdir():  # obras que ya no están en el catálogo
    if d.name not in {o['id'] for o in cat['obras']}: shutil.rmtree(d)
mapa.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                f'<url><loc>{WEB}/</loc></url>\n' + ''.join(f'<url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n' for u, d in urls) + '</urlset>\n')
(RAIZ / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {WEB}/sitemap.xml\n')
print(f'{len(paginas)} páginas listas')
miniaturas.armar()
