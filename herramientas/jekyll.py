"""Arma data/libros/doctor-jekyll.json con la traducción propia (herramientas/jekyll-es.txt).
Es una traducción de Pa'leer hecha con IA directamente del original en inglés de 1886 (Project Gutenberg n.º 43),
sin usar otras traducciones. En el texto, «# » abre capítulo, cada línea es un párrafo del original
y « ¶ » lo divide en español. Si se corrige algo ya publicado, subir `edicion` en clasicos.json.
Uso: python3 herramientas/jekyll.py   (desde la raíz del repo)"""
import json

caps = []
for linea in open('herramientas/jekyll-es.txt', encoding='utf-8').read().split('\n'):
    if linea.startswith('# '): caps.append({'t': linea[2:], 'h': ''})
    elif linea: caps[-1]['h'] += ''.join(f'<p>{p}</p>' for p in linea.split(' ¶ '))
libro = {'id': 'doctor-jekyll', 'titulo': 'El extraño caso del doctor Jekyll y el señor Hyde', 'autor': 'Robert Louis Stevenson', 'capitulos': caps}
json.dump(libro, open('data/libros/doctor-jekyll.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(caps), 'capítulos')
