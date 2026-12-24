"""Pasa las viñetas a WebP, arma la portada y anota el episodio en el catálogo.
   node herramientas/historieta/ep1.mjs salida && python3 herramientas/historieta/subir.py salida 1"""
import json, os, sys
from PIL import Image
raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
salida, n = sys.argv[1], int(sys.argv[2])
ID = 'ladron-de-finales'
EPISODIOS = {1: ('La página que falta', 'dracula')}
FICHA = {
    'id': ID, 'tipo': 'comic', 'origen': 'libre', 'propia': True, 'titulo': 'El ladrón de finales', 'autor': "La pandilla de Pa'leer", 'anio': 2026,
    'pais': 'Colombia', 'region': 'latam', 'generos': ['Cómic', 'Misterio', 'Aventura', 'Humor'],
    'sinopsis': 'La pandilla cuida de noche una biblioteca donde las historias están vivas. Alguien se está robando la última página de los libros, y toca meterse en cada uno para recuperar su final.',
    'capitulos': 0, 'paginas': 0, 'portada': f'data/portadas/{ID}.jpg', 'episodios': [], 'licencia': '© 2026 Beltec Software', 'fuente': "Pa'leer",
    'credito': "Historieta original de Pa'leer, de Beltec Software, hecha con ayuda de IA. © 2026 Beltec Software. Se lee gratis aquí; no se puede copiar ni volver a subir sin permiso. El episodio 1 visita Drácula, de Bram Stoker (1897), de dominio público, con un diseño propio del conde.",
}
carpeta = f'data/comics/{ID}'
os.makedirs(f'{raiz}/{carpeta}', exist_ok=True)
paginas = []
for f in sorted(x for x in os.listdir(salida) if x.startswith('v') and x.endswith('.png')):
    r = f'{carpeta}/e{n:02d}{f[:-4]}.webp'
    Image.open(f'{salida}/{f}').convert('RGB').save(f'{raiz}/{r}', quality=86, method=6)
    paginas.append(r)
if n == 1: Image.open(f'{salida}/portada.png').convert('RGB').resize((600, 900), Image.LANCZOS).save(f'{raiz}/{FICHA["portada"]}', quality=88)
ruta = f'{raiz}/data/catalogo.json'
c = json.load(open(ruta, encoding='utf-8'))
o = next((x for x in c['obras'] if x['id'] == ID), None)
if not o: o = FICHA; c['obras'].insert(0, o)
titulo, clasico = EPISODIOS[n]
o['episodios'][n - 1:n] = [{'t': titulo, 'paginas': paginas, 'web': True, 'clasico': clasico}]
o['capitulos'] = len(o['episodios']); o['paginas'] = sum(len(e['paginas']) for e in o['episodios'])
json.dump(c, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(paginas), 'viñetas', sum(os.path.getsize(f'{raiz}/{p}') for p in paginas) // 1024, 'KB')
