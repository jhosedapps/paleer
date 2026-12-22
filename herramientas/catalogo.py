"""Genera data/catalogo.json y las portadas SVG de los clásicos."""
import json, sys, html
libros_dir, out = sys.argv[1], sys.argv[2]
META = {
 "cuentos-quiroga": dict(anio=1917, pais="Uruguay", region="latam", generos=["Cuentos","Terror"], colores=["#0f5c4a","#08201b"], sinopsis="Dieciocho cuentos de la selva misionera y de la ciudad, donde el amor, la locura y la muerte se cruzan. Incluye «El almohadón de pluma» y «A la deriva»."),
 "martin-fierro": dict(anio=1872, pais="Argentina", region="latam", generos=["Poesía","Aventura"], colores=["#8a6a1d","#2a1f08"], sinopsis="Un gaucho canta su historia: la leva forzada, la frontera, la injusticia y la huida. El gran poema nacional argentino."),
 "tradiciones-peruanas": dict(anio=1872, pais="Perú", region="latam", generos=["Relatos","Historia"], colores=["#1d4f8a","#0a1a2e"], sinopsis="Relatos cortos, pícaros y llenos de humor sobre la Lima de virreyes, santos y bribones, contados por Ricardo Palma."),
 "azul": dict(anio=1888, pais="Nicaragua", region="latam", generos=["Cuentos","Poesía"], colores=["#2b56c9","#0c1640"], sinopsis="El libro que inició el modernismo: cuentos y poemas en prosa llenos de color, música y fantasía."),
 "edad-de-oro": dict(anio=1889, pais="Cuba", region="latam", generos=["Infantil","Relatos"], colores=["#b8860b","#3a2a05"], sinopsis="La revista que José Martí escribió para los niños de América: cuentos, poemas e historias de héroes."),
 "facundo": dict(anio=1845, pais="Argentina", region="latam", generos=["Ensayo","Historia"], colores=["#4a5a6a","#141a20"], sinopsis="Civilización o barbarie: Sarmiento retrata al caudillo Facundo Quiroga y la Argentina de su tiempo."),
 "sab": dict(anio=1841, pais="Cuba", region="latam", generos=["Novela","Romance"], colores=["#5a2d82","#1a0d26"], sinopsis="Sab, un esclavo mulato, ama en silencio a Carlota. Una de las primeras novelas antiesclavistas de América."),
 "don-quijote": dict(anio=1605, pais="España", region="espana", generos=["Novela","Aventura","Humor"], colores=["#7c5cff","#1d1442"], sinopsis="Un hidalgo enloquece leyendo libros de caballerías y sale a deshacer entuertos con su escudero Sancho Panza."),
 "lazarillo": dict(anio=1554, pais="España", region="espana", generos=["Novela","Humor"], colores=["#9a7b4f","#2a2014"], sinopsis="Lázaro cuenta cómo sobrevivió sirviendo a un ciego, un clérigo y un escudero. La primera novela picaresca."),
 "marianela": dict(anio=1878, pais="España", region="espana", generos=["Novela","Romance"], colores=["#3d7a8c","#0e2329"], sinopsis="Marianela, una muchacha pobre y poco agraciada, guía a Pablo, un joven ciego. Todo cambia cuando él puede volver a ver."),
 "niebla": dict(anio=1914, pais="España", region="espana", generos=["Novela"], colores=["#6b7a8f","#1a1e24"], sinopsis="Augusto Pérez se enamora, duda y termina enfrentándose a su propio autor. La «nivola» más famosa de Unamuno."),
 "pepita-jimenez": dict(anio=1874, pais="España", region="espana", generos=["Novela","Romance"], colores=["#2f7d5b","#0b2419"], sinopsis="Un joven seminarista escribe cartas a su tío y, sin quererlo, se enamora de Pepita, la viuda prometida a su padre."),
 "la-regenta": dict(anio=1884, pais="España", region="espana", generos=["Novela"], colores=["#4b3a8f","#140f2b"], sinopsis="Ana Ozores se ahoga en la vida de Vetusta, entre un magistral que la desea y un seductor que la persigue."),
}
cat = {"version": 1, "actualizado": "2026-12-21", "obras": [], "masLeidos": [], "creadores": []}
def wrap(t, n):
    words, lines, cur = t.split(), [], ''
    for w in words:
        if len(cur) + len(w) + 1 > n and cur: lines.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    if cur: lines.append(cur)
    return lines
for bid, m in META.items():
    b = json.load(open(f"{libros_dir}/{bid}.json", encoding='utf-8'))
    import re
    words = sum(len(re.sub('<[^>]+>', ' ', c['h']).split()) for c in b['capitulos'])
    cat["obras"].append(dict(id=bid, tipo="libro", origen="clasico", titulo=b['titulo'], autor=b['autor'], anio=m['anio'], pais=m['pais'], region=m['region'], generos=m['generos'], sinopsis=m['sinopsis'], capitulos=len(b['capitulos']), palabras=words, portada=f"data/portadas/{bid}.svg", archivo=f"data/libros/{bid}.json", licencia="Dominio público", fuente="Project Gutenberg"))
    c1, c2 = m['colores']
    t = b['titulo']; size = 64 if len(t) < 12 else 52 if len(t) < 20 else 42
    lines = wrap(t, 12 if size >= 52 else 16)
    ty = 330 - (len(lines)-1) * size * 0.55
    tl = ''.join(f'<text x="40" y="{ty + i*size*1.08:.0f}" font-size="{size}" font-weight="800" fill="#fff" letter-spacing="-1">{html.escape(l)}</text>' for i, l in enumerate(lines))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient><radialGradient id="r" cx=".85" cy=".1" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="400" height="600" fill="url(#g)"/><rect width="400" height="600" fill="url(#r)"/><circle cx="330" cy="120" r="150" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/><circle cx="330" cy="120" r="100" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2"/><g font-family="Outfit,system-ui,sans-serif"><text x="40" y="70" font-size="20" font-weight="600" fill="#fff" fill-opacity=".75" letter-spacing="3">CLÁSICO · {m['anio']}</text>{tl}<rect x="40" y="{ty + len(lines)*size*1.08 - size*0.4:.0f}" width="60" height="5" rx="2.5" fill="#fff" fill-opacity=".85"/><text x="40" y="{ty + len(lines)*size*1.08 + 30:.0f}" font-size="24" font-weight="500" fill="#fff" fill-opacity=".9">{html.escape(b['autor'])}</text><text x="40" y="560" font-size="18" font-weight="700" fill="#fff" fill-opacity=".6">Pa'leer</text></g></svg>'''
    open(f"{out}/portadas/{bid}.svg", 'w', encoding='utf-8').write(svg)
# Cómics libres
eps = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else []
TIT = ['La poción de vuelo', 'Las pociones arcoíris', 'Los ingredientes secretos', 'Un golpe de genio', 'Especial de fiestas', 'El concurso de pociones', 'El deseo', 'La fiesta de cumpleaños de Pepper', 'El remedio', 'Especial de verano', 'Las brujas de Chaosah', 'Limpieza de otoño']
if eps:
    cat["obras"].insert(0, dict(id="pepper-carrot", tipo="comic", origen="libre", titulo="Pepper&Carrot", autor="David Revoy", anio=2014, pais="Francia", region="mundo", generos=["Cómic", "Fantasía", "Humor"],
        sinopsis="Pepper es una joven bruja que aprende magia con su gato Carrot en un mundo lleno de pociones, dragones y caos. Un webcomic libre y en español.",
        capitulos=len(eps), paginas=sum(len(e['paginas']) for e in eps), portada="data/comics/pepper-carrot/portada.jpg",
        episodios=[dict(t=f"Episodio {e['n']}: {e.get('t') or TIT[e['n']-1]}", paginas=[f"data/comics/pepper-carrot/{p}" for p in e['paginas']], **({'web': True} if e.get('web') else {})) for e in eps],
        versiones=dict(en=dict(nombre="English", episodios=[[f"data/comics/pepper-carrot/en/{p}" for p in e['paginas']] for e in eps],
            credito="Versión en inglés: Pepper&Carrot, de David Revoy (www.peppercarrot.com), licencia CC BY 4.0. Imágenes reducidas para leer en el celular.")),
        licencia="CC BY 4.0", fuente="peppercarrot.com",
        credito="Pepper&Carrot, de David Revoy (www.peppercarrot.com), licencia CC BY 4.0. Traducción al español de la comunidad de Pepper&Carrot: R J Quiralta, Juanjo Faico y Giovanni Alfredo Garciliano Díaz (episodios 1 a 38, español de México) y Raúl García (episodio 39, español de España). Imágenes reducidas para leer en el celular. El autor prohíbe crear obras derivadas con IA.",
        creador="david-revoy"))
    cat["creadores"].append(dict(id="david-revoy", nombre="David Revoy", pais="Francia",
        bio="Ilustrador francés. Publica Pepper&Carrot libre y gratis desde 2014, y vive de los aportes de sus lectores.",
        redes=dict(web="https://www.peppercarrot.com/es/"),
        apoyo=dict(enlace="https://www.peppercarrot.com/es/support/index.html", nota="David Revoy vive de los aportes de sus lectores. Su cómic es libre gracias a ellos.")))
json.dump(cat, open(f"{out}/catalogo.json", 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(cat['obras']), 'obras')
