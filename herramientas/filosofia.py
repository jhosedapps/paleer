"""Arma los HTML de los libros de filosofía que salen de Wikisource, con un <h2> por capítulo, para convertir.py.
Uso: filosofia.py carpeta_salida   (baja las páginas con las funciones de wikisource.py)

wikisource.py no alcanza aquí: la Apología es un solo bloque que hay que partir, el Oráculo manual lleva los
aforismos de 25 en 25 y Séneca trae sus capítulos como títulos de la misma página."""
import html, re, sys
from bs4 import BeautifulSoup
from wikisource import bajar, limpiar

DISCURSO = ['Primera parte: la defensa', 'Segunda parte: ¿qué pena merezco?', 'Tercera parte: después de la sentencia']
PERSONAJES = {'SÓCRATES', 'CRITÓN', 'MELITO'}
# Fallos de la copia (letras mal leídas, palabras partidas) y nombres griegos como se escriben hoy
ERRATAS_PLATON = {
    'naďa': 'nada', 'draema': 'dracma', 'otra partel Pero': 'otra parte! Pero', 'Patrocio. tu amigo': 'Patroclo, tu amigo', 'tu morirás': 'tú morirás',
    'şabio': 'sabio', 'și me': 'si me', '&amp; las cosas': 'á las cosas', 'de liecho esen ya': 'de hecho están ya', 'acostumbreinos': 'acostumbremos',
    'rocompensa': 'recompensa', 'slno': 'sino', 'Phtîa': 'Ptía', 'Sunmias': 'Simmias', 'estaş': 'estas', 'res pecto': 'respecto', 'tę dañarás': 'te dañarás',
    'sigasa, pues': 'sigas, pues', 'å trastornar': 'á trastornar', 'atenien ses': 'atenienses', 'proponias': 'proponías', 'corrompia': 'corrompía',
    'absolvian': 'absolvían', 'Persuadete': 'Persuádete', 'desengañate': 'desengáñate', 'Estame': 'Estáme', ' tí': ' ti', 'à': 'á', 'áun': 'aún',
    'Eartodoro': 'Ayantodoro', 'Afax': 'Áyax', 'Patrocio': 'Patroclo', 'Fhetis': 'Tetis', 'Querefon': 'Querefón', 'Pythia': 'Pitia', 'Hippias de Elea': 'Hipias de Elea',
    'Prodico': 'Pródico', 'Aristofanes': 'Aristófanes', 'Anaxagoras': 'Anaxágoras', 'Clazomenes': 'Clazómenes', 'Criton': 'Critón', 'CRITON': 'CRITÓN',
    'Platon': 'Platón', 'Ariston ': 'Aristón ', 'Hesiodo': 'Hesíodo', 'Hector': 'Héctor', 'Anfipolis': 'Anfípolis', 'Telamon': 'Telamón', 'Callias': 'Calias',
    'Thesalia': 'Tesalia', 'sustraido': 'sustraído', 'rehuso': 'rehúso',
}
ERRATAS_GRACIAN = {
    'seconsigue': 'se consigue', 'hundenlas cosas': 'hunden las cosas', 'lo neco ': 'lo necio ', 'sobresalientedesaire': 'sobresaliente desaire',
    'Aviendo': 'Habiendo', 'no ay ': 'no hay ', 'embiado': 'enviado', 'avían ': 'habían ', 'discreta Fabula': 'discreta Fábula',
}


def corregir(h, erratas):
    for de, a in erratas.items(): h = h.replace(de, a)
    h = re.sub(r'([a-záéíóú])- ([a-záéíóú])', r'\1\2', h)      # «opi- niones»
    return re.sub(r'(^|[\s>])\)(?=\w)', r'\1¿', h)               # «)quién será?»


def parrafos(titulo, erratas):
    """Párrafos y rótulos de una página, en orden y sin números de página ni llamadas de nota."""
    sopa = BeautifulSoup(limpiar(bajar(titulo)), 'lxml')
    for x in sopa.select('.reference, .mw-empty-elt'): x.decompose()
    for x in sopa.find_all(['p', 'h3', 'div']):
        if x.find(['p', 'h3', 'div']) or not x.get_text(strip=True): continue
        for y in x.find_all(['span', 'a']): y.unwrap()
        yield x.name, corregir(re.sub(r'\s+', ' ', re.sub(r'^(\s*<br[^>]*>)+', '', x.decode_contents().strip())).strip(), erratas), corregir(re.sub(r'\s+', ' ', x.get_text()).strip(), erratas)


def platon():
    """Apología y Critón, sin los «Argumentos» de Azcárate, que cuentan el final antes de empezar."""
    out = []
    for titulo, inicio, cortes in (('Apología de Sócrates (de Azcárate tr.)', 'APOLOGÍA DE SÓCRATES', ['', '(Terminada la defensa', '(Habiéndose Sócrates condenado']),
                                   ('Critón', 'CRITÓN Ó EL DEBER', [''])):
        dentro, faltan = False, list(cortes)
        for tag, h, t in parrafos(titulo, ERRATAS_PLATON):
            if t.startswith(inicio): dentro = True; faltan.pop(0); out.append(f'<h2>{"Apología. " + DISCURSO[0] if len(cortes) > 1 else "Critón, o el deber"}</h2>'); continue
            if not dentro or t.startswith('SÓCRATES.—CRITÓN'): continue
            if faltan and t.startswith(faltan[0]): out.append(f'<h2>Apología. {DISCURSO[len(cortes) - len(faltan)]}</h2>'); faltan.pop(0); out.append(f'<p><em>{h}</em></p>'); continue
            quien = t.rstrip('.')
            out.append(f'<p>{quien}.</p>' if quien in PERSONAJES else f'<p>{h}</p>')
        if faltan: raise SystemExit(f'{titulo}: no encontré {faltan}')
    return out


def seneca():
    out = []
    for titulo, corto in (('De la brevedad de la vida', 'De la brevedad'), ('De la tranquilidad del ánimo', 'De la tranquilidad')):
        sopa = BeautifulSoup(limpiar(bajar(titulo)), 'lxml')
        for h in sopa.find_all('h3'):
            if not (m := re.match(r'Capítulo ([IVXL]+)$', h.get_text(strip=True))): continue
            out.append(f'<h2>{corto}, {m[1]}</h2>')
            out += [f'<p>{p.decode_contents()}</p>' for p in h.find_parent('section').find_all('p') if p.get_text(strip=True)]
    return out


def gracian():
    out = ['<h2>Al lector</h2>'] + [f'<p>{h}</p>' for tag, h, t in parrafos('Oráculo manual y arte de prudencia/Al lector', ERRATAS_GRACIAN) if tag == 'p' and t.startswith('Ni al justo')]
    numero = 0
    for a in range(1, 300, 25):
        out.append(f'<h2>Aforismos {a} a {a + 24}</h2>')
        for tag, h, t in parrafos(f'Oráculo manual y arte de prudencia/Aforismos ({a}-{a + 24})', ERRATAS_GRACIAN):
            if tag != 'p' or re.search(r'→|←', t): continue
            m = re.match(r'(\d+)\.\s', t)
            if m and int(m[1]) == numero + 1:
                numero += 1
                h = re.sub(r'^(\d+\.\s*)<i[^>]*>(.*?)</i>', r'<b>\1\2</b>', h)
                out.append(f'<p>{h}</p>')
            else: out[-1] = out[-1][:-4] + ' ' + h + '</p>'   # párrafo partido por un salto de línea del original
    if numero != 300: raise SystemExit(f'Oráculo manual: van {numero} aforismos y son 300')
    return out


if __name__ == '__main__':
    for id, arma in (('apologia-de-socrates', platon), ('brevedad-de-la-vida', seneca), ('arte-de-prudencia', gracian)):
        cuerpo = '\n'.join(arma())
        open(f'{sys.argv[1]}/{id}.html', 'w', encoding='utf-8').write(f'<html><head><meta charset="utf-8"></head><body>{cuerpo}</body></html>')
        print(id, len(cuerpo), flush=True)
