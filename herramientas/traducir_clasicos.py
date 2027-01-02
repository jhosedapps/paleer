"""Arma data/libros/<id>.json con las traducciones propias de herramientas/traducciones/<id>.txt.
Son traducciones de Pa'leer hechas con IA directamente del original, sin usar otras traducciones. En el texto,
«# » abre capítulo, cada línea es un párrafo del original y « ¶ » lo divide en español; un «<h3>» queda como subtítulo.
Los que ya estaban en español y se copiaron de un libro escaneado están en herramientas/transcripciones/, con el mismo formato.
Si se corrige algo ya publicado, subir `edicion` en clasicos.json.
Uso: python3 herramientas/traducir_clasicos.py [id ...]   (desde la raíz del repo; sin id los arma todos)"""
import json, os, sys

LIBROS = {   # id: (título, autor); original usado
    'doctor-jekyll': ('El extraño caso del doctor Jekyll y el señor Hyde', 'Robert Louis Stevenson'),   # Project Gutenberg 43
    'cuentos-poe-terror': ('El corazón delator y otros cuentos', 'Edgar Allan Poe'),                    # Project Gutenberg 2148
    'banda-de-lunares': ('Sherlock Holmes: La banda de lunares', 'Arthur Conan Doyle'),                 # Project Gutenberg 1661
    'rashomon': ('Rashomon', 'Ryunosuke Akutagawa'),                                                   # Project Gutenberg 1982, en japonés
    # Project Gutenberg 68283. Sin el epígrafe: es una cita de Algernon Blackwood (murió en 1951), que sigue protegido.
    'llamada-de-cthulhu': ('La llamada de Cthulhu', 'H. P. Lovecraft'),
    'la-metamorfosis': ('La metamorfosis', 'Franz Kafka'),                                             # Project Gutenberg 22367, en alemán
    'casa-usher': ('La caída de la casa Usher y El pozo y el péndulo', 'Edgar Allan Poe'),             # Project Gutenberg 932 y 2148
    'liga-de-los-pelirrojos': ('Sherlock Holmes: La liga de los pelirrojos', 'Arthur Conan Doyle'),    # Project Gutenberg 1661
    'restaurante-de-los-pedidos': ('El restaurante de los muchos pedidos', 'Kenji Miyazawa'),          # Aozora Bunko 43754, en japonés
    'dracula': ('Drácula', 'Bram Stoker'),                                                              # Project Gutenberg 345
    'frankenstein': ('Frankenstein', 'Mary Shelley'),                                                   # Project Gutenberg 84
    'alicia': ('Alicia en el país de las maravillas', 'Lewis Carroll'),                                 # Project Gutenberg 11 y 28885
    'carmilla': ('Carmilla', 'Sheridan Le Fanu'),                                                       # Project Gutenberg 10007
    # Project Gutenberg 66390. Firmado como Xavier Mayne; el autor murió en 1942. Las citas en verso también las tradujo Pa'leer.
    # Suavizado a propósito: la adolescencia de Oswald (parte II, 4) se cuenta sin alusiones físicas y el «cadet» del escándalo (I, 6) es «otro militar».
    'imre': ('Imre: un memorando', 'Edward Prime-Stevenson'),
    'manual-de-vida': ('Manual de vida', 'Epicteto'),                                                   # Edición griega de Schenkl (Teubner, 1916), en archive.org: ldpd_10922736_000
    'arte-de-la-guerra': ('El arte de la guerra', 'Sun Tzu'),                                          # Project Gutenberg 23864, en chino
    'tao-te-ching': ('Tao Te Ching', 'Lao Tse'),                                                       # Project Gutenberg 7337, en chino
    # Project Gutenberg 4650, en francés. Sin el prefacio ni las notas del editor (Beuchot).
    # Suavizado a propósito: el relato de la vieja (XI y XII), que entonces era muy joven, va sin detalle sexual ni descripciones racistas.
    'candido': ('Cándido, o el optimismo', 'Voltaire'),
    # Project Gutenberg 55, en inglés. Sin la dedicatoria.
    'mago-de-oz': ('El maravilloso mago de Oz', 'L. Frank Baum'),
    # Project Gutenberg 52484, en italiano.
    'pinocho': ('Las aventuras de Pinocho', 'Carlo Collodi'),
    # Project Gutenberg 236, en inglés.
    'libro-de-la-selva': ('El libro de la selva', 'Rudyard Kipling'),
    # Project Gutenberg 32854, en francés (sin el prefacio de Jules Claretie).
    'arsene-lupin': ('Arsène Lupin, caballero ladrón', 'Maurice Leblanc'),
    # Project Gutenberg 2852, en inglés (sin la dedicatoria).
    'sabueso-baskerville': ('El sabueso de los Baskerville', 'Arthur Conan Doyle'),
    # Project Gutenberg 4791, en francés.
    'viaje-al-centro-de-la-tierra': ('Viaje al centro de la Tierra', 'Julio Verne'),
    # Project Gutenberg 910, en inglés.
    'colmillo-blanco': ('Colmillo Blanco', 'Jack London'),
    # Project Gutenberg 174, en inglés.
    'dorian-gray': ('El retrato de Dorian Gray', 'Oscar Wilde'),
    # Project Gutenberg 7205, en alemán.
    'zaratustra': ('Así habló Zaratustra', 'Friedrich Nietzsche'),
    # Project Gutenberg 62215, en francés.
    'fantasma-de-la-opera': ('El fantasma de la ópera', 'Gaston Leroux'),
    # Project Gutenberg 205, en inglés, sin «Civil Disobedience».
    'walden': ('Walden', 'Henry David Thoreau'),
    # Transcripción: archive.org antelosbrbaros00varg (Barcelona, Ramón Palacio Viso, 1930), prefacio del mismo autor incluido.
    # Texto completo. Se corrigieron erratas de imprenta y la tilde de «fué», «vió» y parecidas; la puntuación es la suya.
    'ante-los-barbaros': ('Ante los bárbaros', 'José María Vargas Vila'),
    # Project Gutenberg 768, en inglés.
    'cumbres-borrascosas': ('Cumbres borrascosas', 'Emily Brontë'),
    # Project Gutenberg 1342, en inglés.
    'orgullo-y-prejuicio': ('Orgullo y prejuicio', 'Jane Austen'),
    # Aozora Bunko 92, 42, 179, 43015, 43017, 43016 y 60, en japonés.
    'hilo-de-arana': ('El hilo de araña y otros cuentos', 'Ryunosuke Akutagawa'),
    # Aozora Bunko 456, 473, 46605, 43752 y 470, en japonés.
    'tren-nocturno': ('El tren nocturno de la Vía Láctea y otros cuentos', 'Kenji Miyazawa'),
    # Wikisource en griego (Τα εις εαυτόν), los doce libros.
    'meditaciones': ('Meditaciones', 'Marco Aurelio'),
    # Wikisource en italiano, edición de 1814, completa.
    'el-principe': ('El príncipe', 'Nicolás Maquiavelo'),
    # Wikisource en ruso, completa.
    'noches-blancas': ('Noches blancas', 'Fiódor Dostoievski'),
    # Wikisource en danés; selección de quince cuentos completos.
    'cuentos-andersen': ('La sirenita y otros cuentos', 'Hans Christian Andersen'),
    # Project Gutenberg 17989 a 17992, completa.
    'montecristo': ('El conde de Montecristo', 'Alexandre Dumas'),
    # Project Gutenberg 53552 («Obras escogidas»), sin el prólogo de los hermanos Álvarez Quintero.
    'rimas-becquer': ('Rimas', 'Gustavo Adolfo Bécquer'),
    # Wikisource, cotejado con la primera edición de 1922 (archive.org, trilce), sin el prólogo de Antenor Orrego.
    'trilce': ('Trilce', 'César Vallejo'),
    # Wikisource (edición de Insel-Verlag, Leipzig, sin la nota biográfica), puntuación cotejada con impresos de 1897, 1905 y 1928.
    'la-vida-es-sueno': ('La vida es sueño', 'Pedro Calderón de la Barca'),
    # Project Gutenberg 55206 (1902), solo el texto de Samaniego: sin la biografía, las notas ni los dibujos de esa edición.
    'fabulas-samaniego': ('Fábulas', 'Félix María Samaniego'),
    # Edición original de 1877 (Bogotá, Imprenta de Borda), archive.org cantospopulares00obesgoog, con sus erratas corregidas. Al escaneo le faltan las páginas 8 a 11: «Lo palomos» se cotejó con La lira nueva (1886) y el final de la advertencia, con una reproducción posterior del texto de 1877.
    'cantos-populares-de-mi-tierra': ('Cantos populares de mi tierra', 'Candelario Obeso'),
    # Selección nuestra de siete textos completos de Martí (m. 1895), de es.wikisource; La conferencia monetaria se cotejó en parte con lo que cita R. Garrigó, América (La Habana, 1911).
    'marti-nuestra-america': ('Nuestra América y otros textos', 'José Martí'),
    # Edición de Manila, 1900 (PG 14722), en español; ortografía puesta al día y erratas corregidas. La carta de Wheeler, en inglés en el original, va en traducción nuestra.
    'mabini-contestaciones': ('Contestaciones y consideraciones', 'Apolinario Mabini'),
    # Edición original de México, 1848 (escaneos de archive.org, comparados entre tres copias), sin nada de las reediciones modernas; ortografía puesta al día. Falta el cuadro de fuerzas del cap. V (ilegible en las copias) y una nota al pie cortada.
    'apuntes-guerra-1848': ('Apuntes para la historia de la guerra entre México y los Estados Unidos', 'Ramón Alcaraz, Guillermo Prieto y otros'),
    # Traducción propia del inglés: To the Person Sitting in Darkness (North American Review, febrero de 1901). El folleto de PG 62636 omite el comienzo; se tomó de la revista (archive.org jstor-25105120).
    'persona-en-la-oscuridad': ('A la persona que está sentada en la oscuridad', 'Mark Twain'),
    # Traducción propia del inglés: Self-Determining Haiti (Nueva York, The Nation, 1920; PG 35025). Los cuatro artículos completos; sin el prólogo sin firma ni los documentos del apéndice, que no son de Johnson.
    'haiti-autodeterminacion': ('Haití y su autodeterminación', 'James Weldon Johnson'),
    # Der Sandmann (Nachtstücke), en alemán, de de.wikisource (transcripción de la edición de Aufbau, 1994; solo el texto de Hoffmann).
    'hombre-de-arena': ('El hombre de arena', 'E. T. A. Hoffmann'),
    # Robert Louis Stevenson, 'The Body-Snatcher' (1884): edición de 1905 de 'Tales and Fantasies', Gutenberg 426.
    'ladron-de-cadaveres': ('El ladrón de cadáveres', 'Robert Louis Stevenson'),
    # H. P. Lovecraft, 'The Rats in the Walls': texto de Weird Tales, marzo de 1924 (Wikisource). El gato se llama 'Negrito' para no repetir el insulto racista del original.
    'ratas-en-las-paredes': ('Las ratas en las paredes', 'H. P. Lovecraft'),
    # H. P. Lovecraft, 'The Colour Out of Space': texto de Amazing Stories, septiembre de 1927 (Wikisource).
    'color-del-cielo': ('El color que cayó del cielo', 'H. P. Lovecraft'),
    # Washington Irving, 'The Legend of Sleepy Hollow' (1820): texto de Project Gutenberg, ebook 41.
    'sleepy-hollow': ('La leyenda de Sleepy Hollow', 'Washington Irving'),
    # H. P. Lovecraft (1890-1937), «The Dunwich Horror», Weird Tales, abril de 1929. Traducción propia.
    'horror-de-dunwich': ('El horror de Dunwich', 'H. P. Lovecraft'),
    # Henry James (1843-1916), «The Turn of the Screw», 1898. Texto de Project Gutenberg n.º 209. Traducción propia.
    'otra-vuelta-de-tuerca': ('Otra vuelta de tuerca', 'Henry James'),
    # Saki, H. H. Munro (1870-1916), «Sredni Vashtar», en The Chronicles of Clovis, 1911. Texto de Project Gutenberg n.º 3688, sin el prólogo de A. A. Milne. Traducción propia.
    'sredni-vashtar': ('Sredni Vashtar', 'Saki'),
    # W. W. Jacobs (1863-1943), «The Monkey's Paw», 1902, en The Lady of the Barge. Texto de Project Gutenberg n.º 12122, sin ilustraciones. Traducción propia.
    'pata-de-mono': ('La pata de mono', 'W. W. Jacobs'),
    # Charlotte Perkins Gilman (1860-1935), «The Yellow Wallpaper», 1892. Texto de Project Gutenberg n.º 1952. Traducción propia.
    'papel-pintado-amarillo': ('El papel pintado amarillo', 'Charlotte Perkins Gilman'),
    # Beatrix Potter (1866-1943), «The Tale of Peter Rabbit», 1902. Texto de Project Gutenberg n.º 14838. Traducción propia.
    'pedro-el-conejo': ('Pedro el conejo', 'Beatrix Potter'),
    # G. K. Chesterton (1874-1936), «The Blue Cross», en The Innocence of Father Brown (1911). Texto de Project Gutenberg n.º 204. Traducción propia.
    'la-cruz-azul': ('La cruz azul', 'G. K. Chesterton'),
    # Jacques Futrelle (1875-1912), «The Problem of Cell 13», 1905. Texto de Project Gutenberg n.º 57669. Traducción propia.
    'celda-13': ('El problema de la celda 13', 'Jacques Futrelle'),
    # Oscar Wilde (1854-1900), «The Happy Prince and Other Tales», 1888. Texto de Project Gutenberg n.º 902. Traducción propia.
    'cuentos-wilde': ('El príncipe feliz y otros cuentos', 'Oscar Wilde'),
    # Charles Dickens (1812-1870), «The Signal-Man», 1866. Texto de Project Gutenberg n.º 1289. Traducción propia.
    'el-guardavia': ('El guardavía', 'Charles Dickens'),
    # E. F. Benson (1867-1940), «The Room in the Tower», 1912. Texto de Project Gutenberg n.º 72421. Traducción propia.
    'habitacion-en-la-torre': ('La habitación en la torre', 'E. F. Benson'),
    # Arthur Conan Doyle (1859-1930), «Lot No. 249», 1892. Texto de Project Gutenberg n.º 423. Traducción propia.
    'lote-249': ('Lote 249', 'Arthur Conan Doyle'),
    # F. Marion Crawford (1854-1909), «The Screaming Skull», 1908. Texto de Project Gutenberg n.º 40386 (Wandering Ghosts, 1911). Traducción propia.
    'calavera-que-grita': ('La calavera que grita', 'F. Marion Crawford'),
}
for k in sys.argv[1:] or LIBROS:
    caps = []
    texto = next(f for c in ('traducciones', 'transcripciones') if os.path.exists(f := f'herramientas/{c}/{k}.txt'))
    for linea in open(texto, encoding='utf-8').read().split('\n'):
        if linea.startswith('# '): caps.append({'t': linea[2:], 'h': ''})
        elif linea: caps[-1]['h'] += ''.join(p if p.startswith('<h3>') else f'<p>{p}</p>' for p in linea.split(' ¶ '))
    libro = {'id': k, 'titulo': LIBROS[k][0], 'autor': LIBROS[k][1], 'capitulos': caps}
    json.dump(libro, open(f'data/libros/{k}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(k, len(caps), 'capítulos')
