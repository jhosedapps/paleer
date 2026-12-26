# Pa'leer

Lector gratis de manga, manhwa, cómics y libros, de **Beltec Software**. Se publica en https://leer.beltec.me

- **Explorar**: clásicos de dominio público (Latinoamérica y España), listos para leer sin conexión.
- **Mi biblioteca**: abre tus archivos (PDF, EPUB, TXT, MOBI, AZW3, FB2, imágenes, carpetas, ZIP/CBZ). Se quedan en el dispositivo y nunca se suben.
- **Lector de libros**: diccionario sin conexión al seleccionar una palabra, subrayado con notas, marcadores y posición guardada sola.
- **Lector de manga**: por páginas (derecha a izquierda) o vertical para manhwa, filtros de noche y sepia.

## Cómo está hecho

HTML, CSS y JavaScript sin framework ni paso de compilación. Es una PWA (funciona sin conexión).
Se sirve tal cual desde GitHub Pages.

- `js/` código de la app · `css/app.css` estilos
- `data/catalogo.json` lista de obras · `data/libros/` textos · `data/portadas/` portadas SVG
- `data/diccionario-es.json` diccionario (Wikcionario, CC BY-SA 4.0)
- `vendor/` librerías fijadas: foliate-js (MIT), PDF.js (Apache 2.0), JSZip (MIT)
- `herramientas/` scripts para regenerar los clásicos desde Project Gutenberg y Wikisource (`convertir.py`, `wikisource.py`; `filosofia.py` para Platón, Séneca y Gracián; `traducir_clasicos.py` para las traducciones propias y para lo copiado de libros escaneados, en `transcripciones/`) y sumarlos al catálogo con su portada (`agregar.py`, con las fichas en `clasicos.json`)

## La ficha de cada obra

Además del resumen, la ficha muestra cómo empieza la obra, tres parecidas y los últimos comentarios.

- La frase y las parecidas se escriben en `herramientas/fichas.json` y pasan al catálogo con `python3 herramientas/fichas.py`. **Cada obra nueva lleva las suyas.** El script no guarda nada si la frase no está tal cual en el libro.
- Si el comienzo no se entiende solo (un diálogo suelto, por ejemplo) o es un cómic, la obra va sin `frase`.
- Los comentarios solo se leen ahí; se escriben al terminar cada capítulo. Los que hablan de un capítulo que la persona no ha leído salen tapados. En los archivos propios no hay comentarios.
- Cada comentario ajeno tiene «Reportar» y «Bloquear». Bloquear (`js/bloqueados.js`) esconde todo lo de esa cuenta en este dispositivo; la lista no sale de él, salvo en la copia de seguridad, y se deshace en Perfil → «Personas bloqueadas».

## Juegos

En una sola tarjeta, arriba en Comunidad. No salen en Kids ni en el modo sencillo.

- **El libro misterioso** (`js/misterio.js`, `#/misterio`): un libro por día, el mismo para todos, con seis pistas. Se pueden jugar los seis días anteriores, pero no suman racha. Las palabras se escogen a mano en `herramientas/misterio.json` y `python3 herramientas/misterio.py` arma `data/misterio.json`. **Al sumar un libro, agrégale sus cinco palabras**: que no delaten el final.
- **¿Qué personaje eres?** (`js/personaje.js`, `#/personaje`): cuatro preguntas y uno de doce personajes de los clásicos, con su libro. También es la pregunta de la bienvenida. Los textos no dicen si quien juega es hombre o mujer ni cuentan qué pasa en el libro. Si cambias una respuesta, revisa que los doce sigan saliendo.

## Guardar, compartir y quitar

En la ficha de cada obra. No salen en el modo sencillo ni en Kids.

- **Guardar** (`js/guardadas.js`): la obra queda en Mi biblioteca, en «Para leer después», hasta que se empieza. Es solo una lista en el dispositivo (va en la copia de seguridad) y no descarga nada.
- **Compartir**: manda el enlace de `obra/<id>/`, que muestra la portada en WhatsApp y redes. Las obras de creadores no tienen esa página y van con el enlace de la app.
- **Quitar**: solo si la obra está en la biblioteca. Borra la descarga, el avance, los marcadores y las notas, y antes dice cuáles hay. La racha, las insignias y Tu cielo no cambian.

## El lector de libros

- **Mis listas** (`js/listas.js`, `#/listas`, desde Mi biblioteca y con «A una lista» en la ficha): listas de obras del catálogo con nombre propio. Viven en el dispositivo y en la copia de seguridad. Compartir no usa servidor: el enlace `#/compartida/<nombre>/<obra~obra>` lleva la lista adentro, así que no cambia si su dueño la edita después. Los archivos propios no entran.
- **Minutos que quedan:** `stats.ritmo()` da la velocidad de esa persona. `medirRitmo()` (en `js/libro.js`) la aprende mientras lee: arranca en 230 palabras por minuto y no cuenta los saltos, la voz ni el libro abierto sin leer. Queda en el dispositivo y va en la copia de seguridad.
- **Letra para dislexia:** en Aa. Es OpenDyslexic (licencia OFL) con la «ó» arreglada, que traía la tilde corrida. Como está cambiada no puede llevar ese nombre: se llama «Paleer Dislexia» y se arma con `herramientas/letra-dislexia.py`.
- **Regla de lectura** (`js/regla.js`): también en Aa. Deja encendida la línea que se lee; se mueve con los botones, las flechas o tocando otra línea. Se esconde mientras suena la voz, y con ella la hoja no se dobla al pasar.
- **Ambiente** (`js/ambiente.js`): lluvia, bosque o fuego, en el menú ⋮ del libro y en los controles del cómic. No empieza solo, baja mientras suena la voz y se apaga al cerrar. Los sonidos se arman con `herramientas/sonidos.py`: solo dominio público, CC0 o CC BY.
- **Modo dormir** (`js/dormir.js`): 15 o 30 minutos, en el mismo menú. La pantalla se pone cálida poco a poco, el sonido baja en el último minuto y al final se apagan la voz (al terminar la frase) y el ambiente.
- **Mi cuaderno** (`js/cuaderno.js`, `#/cuaderno`, desde Mi biblioteca): frases subrayadas, notas y palabras buscadas de todos los libros. Las palabras se guardan solas al ver su significado (`js/palabras.js`, solo en el dispositivo y en la copia). Abrir una frase no mueve por dónde iba la persona.

## Compartir como imagen

Una frase seleccionada o subrayada, o la viñeta que se está viendo, sale como imagen vertical para historias y TikTok (`js/compartir.js`). Se dibuja en el dispositivo y no se envía nada.

- Solo obras de `data/catalogo.json`. Los archivos propios pueden tener dueño, y el acuerdo de los creadores no da permiso para usar sus obras así: para sumarlas hace falta una versión nueva del acuerdo.
- La viñeta va entera y sin retoques, sin la pandilla encima, con obra, autor, licencia y la dirección de `obra/<id>/`. Esa página tiene que llevar los créditos completos y los cambios que hicimos.
- Las frases dicen quién tradujo, también cuando fue Pa'leer con ayuda de IA.
- No sale en Kids ni en el modo sencillo.

## Filas de Explorar

`FILAS`, en `js/main.js`. Cada una muestra 10 obras que cambian cada día y ninguna obra sale en dos filas el mismo día. «Ver todas» abre la fila completa (`#/catalogo/<clave>`) y `#/catalogo` es la lista entera por género. Una obra nueva entra sola en su fila por su región y su tipo.

## Temporadas

En ciertas fechas, la portada grande de Explorar y una fila salen de una lista escogida a mano (`js/temporadas.js`): Año Nuevo (27 dic a 15 ene), amor (febrero), terror (octubre) y Navidad (1 a 26 dic). La portada cambia cada día en el orden de la lista. Mientras dura, la fila reemplaza a «Para leer en un rato». El resto del año Explorar queda como siempre; Kids y el modo sencillo no cambian.

Para sumar una temporada o una obra basta con esa lista. Si dos temporadas se cruzan, gana la que esté primero.

## Portada viva

La carátula del destacado de Explorar flota, le pasa un brillo y el fondo se mueve apenas. Es solo CSS («Portada viva», en `css/app.css`). El botón de pausa la deja quieta y se recuerda en el dispositivo (`paleer-portadaQuieta`; no va en la copia de seguridad). También se detiene fuera de la pantalla y al leer, y no se mueve si el celular pide menos movimiento. Kids y el modo sencillo no la usan.

## Descubrir

Una obra por pantalla con su primera frase, para pasar deslizando (`js/descubrir.js`, `#/descubrir`). Entra desde Explorar, al lado de Kids. Usa la `frase` de cada ficha; los cómics salen con portada y sinopsis. El orden cambia cada día y no hay banners.

## ¿Qué leemos hoy?

En Explorar (`js/queleer.js`), la persona elige cuánto tiempo tiene y qué quiere sentir. Con «10 minutos» salen cuentos y episodios sueltos, que abren directo en el lector (`#/leer/<obra>/<capítulo>`).

- Los ánimos y los cuentos sueltos se escriben en `herramientas/animos.json` y pasan al catálogo con `python3 herramientas/animos.py`, que calcula los minutos. **Cada obra nueva lleva los suyos**; sin ellos no sale aquí.
- Un cuento suelto debe entenderse solo y leerse en 12 minutos o menos. Lee el texto antes de sumarlo: sale recomendado sin pasar por la ficha, así que nada de contenido sexual, suicidio ni burlas a personas con discapacidad.
- «Una tarde» llega hasta 3 horas. Si cambias los límites, cámbialos en los dos archivos.

## Páginas para Google

Cada obra tiene su página fija en `obra/<id>/`, con resumen, comienzo del texto y botón para leer, y todas salen en `catalogo/` y `sitemap.xml`. **Cada vez que cambie `data/catalogo.json`**, escribe el resumen de la obra nueva en `herramientas/resumenes.json` y corre `python3 herramientas/paginas.py`. No edites esos HTML a mano. Van solo en la web, no en la app de Android.

Ese mismo comando arma la copia pequeña de las portadas nuevas (`data/portadas/mini/`, con `herramientas/miniaturas.py`). Las tarjetas y listas usan esa, con `mini()` de `js/util.js`, para que la app abra rápido con datos lentos. Si falta, sale la grande.

Para probar en tu computador: `python3 -m http.server` en esta carpeta y abre http://localhost:8000

## Reglas del proyecto

- Nada de contenido con derechos de autor sin permiso. El catálogo es de dominio público o de creadores con permiso.
- Nunca se cobra por capítulos.
- Sin anuncios dentro del lector ni junto a archivos propios.

## Apoyar al autor

Una obra del catálogo puede llevar `apoyo` en `data/catalogo.json`. Si lo tiene, la ficha muestra el botón «Apoyar al autor»:

```json
"apoyo": { "llave": "@creador", "qr": "data/apoyo/creador.png", "enlace": "https://...", "nota": "Texto opcional" }
```

Todos los campos son opcionales. `llave` es una llave Bre-B, que se paga desde Nequi, Daviplata o cualquier banco. El aporte va directo al creador: Pa'leer no cobra comisión, no procesa pagos y no guarda saldos.

## Invítanos un tinto

El apoyo voluntario a Pa'leer: un botón en Perfil que muestra una llave Bre-B (`js/tinto.js`). Es aparte de «Apoyar al autor», que va completo para el creador. No desbloquea nada, no sale solo y no aparece en Android, en Kids ni en el modo sencillo. La llave va en `LLAVE`; si está vacía, el botón no sale. **Como este repositorio es público, usa el correo público de Beltec o una llave alfanumérica, nunca un celular ni una cédula.**

## Comprar los cómics

Si un autor vende sus cómics por su cuenta, su ficha en `catalogo.creadores` puede llevar `venta`. El botón sale en su página y al terminar cada capítulo de sus cómics:

```json
"venta": { "enlace": "https://wa.me/57...", "tipo": "fisico", "nota": "Texto opcional" }
```

- `enlace` (obligatorio, con `https://`): Instagram, WhatsApp o la tienda del autor. Se abre fuera de la app: Pa'leer no cobra, no procesa el pago ni recibe comisión.
- `tipo`: `"fisico"` si lo que vende ahí son cómics impresos, `"digital"` si vende PDF u otros archivos. **En Android solo sale con `"fisico"`**: la [política de pagos de Google Play](https://support.google.com/googleplay/android-developer/answer/9858738) no deja enlazar a compras digitales por fuera. Si el enlace vende las dos cosas, usa `"digital"`. En la web salen ambos.
- Una obra puede tener su propio `venta`, que en el fin de capítulo reemplaza al del autor.

## Creadores

Los creadores van en `catalogo.creadores` (`id`, `nombre`, `pais`, `bio`, `foto`, `redes`, `apoyo`, `venta`). Una obra se enlaza con `"creador": "<id>"` y `"origen": "creador"` para salir en la fila «Creadores latinos». Si la obra no tiene `apoyo`, usa el del creador. Página: `#/creador/<id>`.

## Escribir mi historia y panel de administrador

Cualquiera puede escribir una novela o subir un cómic en `#/escribir`. Nada sale publicado hasta que se aprueba en `#/revisar`.

- `js/escribir.js` son las pantallas del creador, `js/revisar.js` el panel, `js/historias.js` los borradores, el envío y las obras publicadas, y `js/escrito.js` convierte el texto (y los Word). La base y los permisos están en `herramientas/creadores.sql`.
- **Borradores:** solo en el celular (IndexedDB `paleer-escribir`). Las novelas van en la copia de seguridad; de los cómics va la ficha y su clave, no las páginas.
- **Seguridad:** esconder el panel no protege nada, porque este repositorio es público. Quien manda es la base: sin la clave, sus funciones no devuelven ni cambian nada. **Ni la clave ni su huella van aquí.** Se guarda en `privado.clave_revisor`; las instrucciones están al comienzo del SQL.
- **Aprobar** publica solo la versión que se revisó. Si el autor cambia algo después, lo publicado sigue igual hasta la próxima aprobación.
- **El texto de un creador nunca se inserta como HTML:** pasa siempre por `aHtml()`.
- Las obras aprobadas se leen directo de Supabase y se suman al catálogo al abrir la app (`origen: 'creador'`, `nube`). No llevan ánimos, constelación, resúmenes ni página para Google. En Kids no se piden.
- **Acuerdo:** antes de enviar, el creador lee y firma el acuerdo con su nombre real. El texto está en `herramientas/creadores.sql` (`acuerdos_textos`). **Para cambiarlo agrega una versión nueva y no edites una vieja:** es lo que cada quien aceptó. La base no deja enviar sin la versión vigente.
- **Lectores por obra:** `js/lecturas.js` avisa cuando alguien lleva 10 segundos en un capítulo y cuando lo termina, solo en obras de creadores. La base guarda una huella distinta por obra, no la cuenta. El panel (`#/revisar/lectores`) y el autor ven los mismos números. Los anuncios de prueba no cuentan.
- **Límites del plan gratis:** 1 GB guardado y 5 GB de descargas al mes. El panel muestra el espacio y borra solo las imágenes que ya nadie usa. Si se queda corto, toca mover los cómics a otro lugar.
- `prueba: true` marca la obra de una vista previa: los lectores la abren, pero no se guarda ni cuenta para estadísticas.

## Leer juntos

Dos personas leen la misma obra del catálogo (`js/juntos.js`, `#/juntos`). Una invita desde la ficha y manda el enlace `#/invitacion/<código>`; la otra lo abre, pone un nombre y ya. La base está en `herramientas/juntos.sql`.

- **Notas, no chat:** una por persona y capítulo, al terminarlo. El texto no sale de la base hasta que la otra persona termina ese capítulo; antes solo se le dice que hay una.
- **Se sincroniza** al abrir la app, la ficha o un capítulo y al terminarlo (`juntos_al_dia`). Lo leído solo se suma. Una nota escrita sin internet espera en `porEnviar`.
- **Privado:** el enlace sirve para una persona y vence a los 7 días. Cada quien entra con una clave de su dispositivo (va en la copia de seguridad) y la base solo guarda su huella. Salir o bloquear borra todo lo de los dos; sin movimiento, se borra a los 6 meses.
- **Reportar** manda al panel (`#/revisar/juntos`) las notas que quien reporta ya podía leer. Desde ahí se le puede quitar «Leer juntos» a una cuenta.
- **Estrella compartida:** si los dos terminan la obra, su figura en Tu cielo lleva una estrella doble dorada (`con` en `S.cielo`). Queda aunque dejen de leer juntos.
- No está en Kids ni con archivos propios. En el modo sencillo no se ofrece invitar, pero quien acepta una invitación lo usa completo.
- Las notas van por número de capítulo: si una edición nueva de un libro mueve los capítulos, las de antes quedan en el número viejo.
- Si se guarda un dato más en la base, tiene que salir en la política de privacidad.

## Contar un problema

El botón está en Perfil (dentro de «Escríbenos»), en la ayuda, en el menú del lector de libros y en los controles del lector de cómics (`js/problema.js`). El aviso llega al panel, en `#/revisar/problemas`. La base está en `herramientas/problemas.sql`.

- Antes de enviar, «Qué más se envía» muestra todos los datos que van. **Si agregas uno, tiene que salir ahí y en la política de privacidad.**
- De los archivos propios nunca va el título. En Kids no existe el botón.
- Sin internet, el aviso queda en el dispositivo y se envía solo cuando vuelve la señal.
- Los resueltos se borran a los 90 días y todos al año.

## Estudio de grabación

En el panel, `#/revisar/estudio` (`js/estudio.js`, que solo se baja al abrirlo). Sirve para grabar los cuentos con voz propia, de a un pedazo: grabar, oír, repetir, borrar y guardar. Nada sale al público. La base y el espacio privado de los audios están en `herramientas/estudio.sql`.

- Los guiones y las indicaciones de voz se escriben en `herramientas/estudio/guiones.txt`, y `python3 herramientas/estudio.py` arma `data/estudio.json`. El script revisa que se grabe lo mismo que dice la obra. **Si cambia el texto de un pedazo, cambia su id y toca grabarlo otra vez.**
- Se graba sin los filtros del navegador y se guarda el original; la limpieza va después.
- Lo que no se ha guardado queda en el dispositivo (IndexedDB `paleer-estudio`) y no entra en la copia de seguridad.
- Los avisos miden volumen, ruido, velocidad y cortes (`medir` y `consejos`). No opinan de la actuación.
- **Limpiar y unir** (`js/sonido.js`): quita el ruido con RNNoise (`vendor/rnnoise`), empareja el volumen y pone las pausas. «Oír limpio» y «Oír completo» arreglan al vuelo; el original nunca se toca. El fondo (lluvia, bosque o fuego) es solo para libros.
- **Publicar una voz:** cuando el guion está completo y marcado como listo, `node herramientas/estudio-armar.mjs <guion> <sesion.json>` arma `data/voces/<guion>-<huella>.m4a` con el mismo código y lo anota en `data/voces.json`. Borra la versión anterior si la había. Desde ahí suena sola: en Peques al tocar «Léemelo» (`js/kids.js`) y en el libro con los audífonos (`js/libro.js`), donde se puede cambiar por la del dispositivo. Los archivos van en el repositorio y no en Supabase: así no gastan sus descargas y Kids sigue sin conectarse a nada más.
- Las voces de los cuentos quedan guardadas para oírlas sin internet. Las de los libros necesitan señal; sin ella lee la voz del dispositivo.
- Ocupa cerca de 1,2 MB por minuto y cuenta en el espacio gratis del panel. En la app de Android no graba: falta el permiso del micrófono.

## Fundadores

Quien ayuda a probar la app recibe un código. En Perfil, «Tengo un código de Fundador» activa la insignia y quita los anuncios para siempre (`js/fundadores.js`). No hay cuentas ni servidor.

- `data/fundadores.json` guarda en `codigos` solo la huella de cada código. **Los códigos nunca van en este repositorio, que es público.**
- Para crear más: `python3 herramientas/fundadores.py <cantidad> <archivo fuera del repo>`.
- Para anular uno, borra su huella: no se podrá volver a activar, pero quien ya lo activó lo conserva.
- Para sacar a alguien en los créditos, con su permiso, agrega su nombre en `nombres`.
- Un código no sabe cuántas personas lo usan: si alguien lo comparte, sirve también para otros.

## Tu cielo

En Perfil (`#/cielo`, `js/cielo.js`). Cada capítulo leído del catálogo prende estrellas sobre el país de la obra; al terminarla se unen en su figura. Los archivos propios salen como estrellas sueltas.

- **Cada obra nueva lleva su constelación** en `js/figuras.js`. Mientras no la tenga, sus estrellas salen sin figura. Para sumarla:
  1. Elige algo reconocible de la obra, que se entienda en chiquito y que no tenga ya otra. Obras hermanas pueden compartirla (las dos de Holmes usan la lupa).
  2. Agrega una línea `'id-de-la-obra': f('x,y x,y ...', '0-1-2 2-3')` con un comentario que diga qué es: primero los puntos, en el orden en que se prenden, y después las líneas entre ellos por número. La escala da igual, y la `y` crece hacia abajo.
  3. Los puntos van de 7 a 27 y **nunca menos que los capítulos de la obra** (tope 27). Así, quien ya la venía leyendo sin figura no pierde estrellas. Por lo mismo, al cambiar una figura no le bajes los puntos.
  4. Corre `node herramientas/figuras.mjs figuras.svg id-de-la-obra`: revisa las reglas y dibuja la figura para mirarla. Sin el id, las dibuja todas.
- El país de la obra debe estar en `lugares`, en `data/mundo.json`. Si falta, agrégalo en `herramientas/mundo.mjs` y vuelve a correrlo.
- Lo leído se guarda aparte de la biblioteca (`stats.js`, `S.cielo`): eliminar una obra no apaga sus estrellas. Va en la copia de seguridad.
- `SECRETAS` (en `js/figuras.js`) aparecen al terminar 5 obras de su género, sin anunciarse en la app.

## La pandilla

Leechuza, Anteojo, Tucuento, Topoema y Anónimono (`js/pandilla.js`, dibujos en `data/pandilla/`). Salen en la bienvenida, en Explorar, al terminar un capítulo, en la racha y en las pantallas vacías.

- `dueno(obra)` decide de quién es cada obra según sus géneros: ese personaje la recomienda y habla al terminar sus capítulos.
- Para sumar frases, agrégalas en `cap`, `fin`, `reco` o `asoma`. Español neutro, cortas, sin regañar ni presionar, sin contar la trama ni opinar de ella: tienen que servir también si el capítulo fue triste.
- `js/companero.js`: el saludo del día (una vez al día, en Explorar o Mi biblioteca, y nunca a quien llega por primera vez), lo que hacen al tocarlos y la tarjeta de Perfil para escoger compañero o apagarlos.
- Amistad: cuenta el tiempo leído de las obras de cada uno (`NIVELES`). Cada nivel suma las frases de `amigo` al terminar un capítulo.
- Al terminar una obra salen los cinco (`celebrar()`).
- Nunca van encima del texto mientras se lee.
- Los dibujos se ponen con `dibujo()` y no con `<img>`. Los gestos (Leechuza dormida, el parpadeo y las capas que se mueven al tocarlos) los arma `herramientas/pandilla.mjs` desde los dibujos base.

## La historieta: «El ladrón de finales»

Cómic propio de la pandilla (`ladron-de-finales` en el catálogo, con `propia: true`). En cada episodio entran en un clásico del catálogo a recuperar su última página.

- Se dibuja con código en `herramientas/historieta/`: `personajes.mjs` (gestos de la pandilla, Drácula y Borrador, el ladrón), `invitados.mjs` (los personajes de cada clásico), `lugares.mjs`, `utileria.mjs`, `piezas.mjs` (luz, globos y viñetas) y un archivo por episodio. `node herramientas/historieta/ep1.mjs salida` pinta las viñetas (`… salida 7,8` solo esas) y `python3 herramientas/historieta/subir.py salida 1` las pasa a WebP y anota el episodio en el catálogo. Después corre `fichas.py`, `animos.py` y `paginas.py`.
- Los personajes de otros libros llevan diseño propio, sacado de la descripción del libro y nunca de una película.
- **Nunca se cuenta el final real del libro.** `clasico` en el episodio pone al terminar el botón «Lee … completo», y `final: 'escribir'` en el último pone «Escribe tu historia»; en Kids no salen.
- Letras de los globos: Baloo 2, Bangers y Patrick Hand (OFL), en `herramientas/historieta/letras/`.

## ¿En qué iba?

Quien vuelve a un libro después de 3 días o más ve primero un recordatorio (`js/recuerdo.js`). También está en la ficha y en el menú del lector.

- Todos los libros muestran lo último que leyó la persona, sacado del texto guardado. En los archivos propios nada sale del dispositivo.
- Las novelas y obras de teatro del catálogo traen además un resumen por capítulo en `data/recuerdos/<id>.json`: una entrada por capítulo, vacía en prólogos y en el último. **Cada obra nueva con historia lleva los suyos**; las colecciones de cuentos y la poesía no.
- Nunca adelanta: solo salen capítulos anteriores al actual y ya leídos. Cada resumen cuenta solo lo que pasó en su capítulo, sin insinuar lo que viene.
- `python3 herramientas/recuerdos.py` revisa que los capítulos cuadren y que ningún resumen nombre a alguien que todavía no ha salido, y los anota en el catálogo. Lo que marca con «?» hay que compararlo con el libro.

## Pa'leer Kids

Sección cerrada para 3 a 12 años (`js/kids.js`, ruta `#/kids`). Se entra desde Explorar. No usa los lectores normales: tiene uno propio, sin menús ni enlaces.

- **Qué se muestra:** solo lo que está en `obras` de `data/kids.json`. Cada capítulo se revisa leyendo el texto o viendo las viñetas, no por fama. Ante la duda, fuera, y se anota el motivo en `fuera`. Cada capítulo lleva su título: si no coincide con el del catálogo, no se muestra.
- **Peques (3 a 6):** cuentos propios de la pandilla, en `peques` de `data/kids.json`. Un dibujo y una frase corta por pantalla. Cada cuento se arma con `node herramientas/cuentos/<id>.mjs`, que escribe `data/cuentos/<id>.json` (frases y dibujos) y `<id>.svg` (portada); no edites esos dos a mano. Las piezas para dibujar a la pandilla están en `herramientas/cuentos/dibujos.mjs`. Al sumar uno, agrégalo también a `sw.js`. Cada cuento tiene algo que salta al tocarlo (`toca()`, y Tucuento dice su frase): las gafas en la cabeza de Anteojo, la estrella, las letras, la lombriz y la cáscara en la cola de Anónimono. Tiene que verse en todas las pantallas donde el cuento lo pide.
- **Cerrada:** mientras está activa, `guardia()` devuelve a Kids cualquier otra ruta, también al recargar o con el botón de atrás. No se ponen enlaces externos ni al resto de la app. En el navegador, la barra de direcciones y las otras páginas del sitio quedan fuera de su alcance.
- **Sin datos ni anuncios:** `js/kids.js` no debe importar `nube.js`, `ads.js` ni `stats.js`. Lo leído queda en el dispositivo (`paleer-kidsLeido`), no entra en la copia de seguridad ni cuenta para racha, insignias o Tu cielo.
- **Entrar y volver:** al entrar se pregunta el año de nacimiento sin insinuar qué edad sirve (así lo pide Google para las preguntas de edad); cualquier año deja entrar, no se guarda y no se vuelve a preguntar. Para volver a la app normal se mantiene presionado «Volver a Pa'leer» dos segundos, haya entrado quien haya entrado; con un toque corto solo sale el aviso. Evita salidas sin querer, pero no es un candado. El botón no dice «Salir» porque sonaba a cerrar la app. En los cuentos de Peques solo está en la portada y al final.
- **Voz:** se lee por frases. Si la voz del dispositivo avisa por dónde va, se resalta la palabra; si no, la frase.
- **Sin conexión:** los libros abiertos quedan en la caché `paleer-kids`. Los cómics necesitan internet.

## Modo sencillo

Letra grande, pocos botones y palabras claras (`js/sencillo.js`). Se elige en «¿Quién va a leer?», que sale en la bienvenida y se cambia en Perfil: un niño (Kids), «Yo» (todo) o «Alguien que prefiere todo más grande» (este modo).

- `sencillo()` y `ponerModo()` están en `js/ajustes.js`. El modo tiene su propia letra y fondo para libros (`aj-sencillo`), así que al volver a «Yo» todo queda como estaba.
- Inicio, estantes, Mis libros, Perfil y ayuda son pantallas propias. La ficha, el buscador y los lectores son los mismos, con lo que sobra escondido en `css/app.css`, bajo «Modo sencillo». **Si agregas un botón o una sección a esas pantallas, decide si también va ahí.**
- Una cosa por renglón, botones con palabras y nada importante escondido en un gesto. No salen avisos de insignias ni de estrellas, pero se guardan igual.
- La ficha, el buscador y los paneles se agrandan con `zoom`. Los lectores no, porque miden posiciones en la pantalla.

## Copia de seguridad

`js/copia.js` guarda el progreso en un archivo JSON y lo recupera (botones en Perfil). Recuperar junta, nunca borra. Los archivos propios no van: se guarda su avance y se aplica cuando la persona los vuelve a abrir (se reconocen por título y capítulos). **Si guardas un dato nuevo en una obra, nota o estadística, agrégalo también en `resumir` o `limpiarNota` (`js/copia.js`) o en `limpiar` y `unir` (`js/stats.js`)**: lo que no está ahí no entra en la copia. Un cambio que las versiones viejas no puedan leer sube `FORMATO`.

## App de Android

La app de Android es la misma web empaquetada con Capacitor (`appId` me.beltec.paleer). `npm run android` copia la web a `www/` y sincroniza; `npm run apk` arma un APK de prueba (necesita Android SDK y JDK 21). En GitHub, la acción «APK de prueba (Android)» lo arma sola y deja el APK para descargar. La voz alta usa la voz nativa de Android vía `js/tts-nativo.js`. Todavía sin anuncios ni firma para Google Play.
