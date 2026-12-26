/* Pa'leer Kids: una sección cerrada para 3 a 12 años: Exploradores (7 a 12, `obras`) y Peques (3 a 6, `peques`).
   Reglas:
   - Solo se muestra lo que está en data/kids.json, revisado leyendo el texto o las viñetas. Si el título de un capítulo
     no coincide con el del catálogo, no se muestra: ante la duda, fuera.
   - Adentro no hay anuncios, comentarios, buscador, enlaces ni nada que lleve al resto de la app. Mientras está activa,
     guardia() devuelve aquí cualquier otra ruta, también al recargar o con el botón de atrás.
   - No se envía ningún dato: este archivo no importa nube.js, ads.js ni stats.js. Lo leído queda en este dispositivo
     y no cuenta para la racha, las insignias ni Tu cielo.
   - Al entrar se pregunta el año de nacimiento, sin decir qué edad sirve. No se guarda y no se vuelve a preguntar.
   - Para volver a la app normal se mantiene presionado «Volver a Pa'leer» dos segundos: así un toque sin querer no saca
     al niño, y al papá no se le pregunta nada. No es un candado: un niño que lea el aviso puede hacerlo. */
import { esc, store, toast, openModal, closeModal, mini } from './util.js';
import { icono } from './iconos.js';
import { dibujo, PANDILLA } from './pandilla.js';
import { bajarPagina } from './bajar.js';

const WEB = window.Capacitor?.isNativePlatform?.() ? 'https://leer.beltec.me/' : '';
const GUIAS = [['tucuento', 'Cuentos'], ['anonimono', 'Cómics'], ['topoema', 'Poemas'], ['anteojo', 'Un libro largo']];
const FIN = {
  tucuento: ['¡Qué bien leíste!', '¡Otro cuento para mi mochila!', '¡Ahora cuéntalo tú!'],
  anonimono: ['Caso resuelto.', '¿Viste todos los detalles?', 'Mi capa y yo aplaudimos.'],
  topoema: ['Qué lindo suena.', 'Léelo otra vez, despacito.', 'Me hizo suspirar.'],
  anteojo: ['¡Excelente! ¿Y mis gafas?', 'Hoy sabemos algo nuevo.', 'Qué buen capítulo.']
};

/* ---------- estar adentro ---------- */
let activo = store.get('kids', false) === true;
export const enKids = () => activo;
function marcar(si) {
  activo = si; store.set('kids', si); vestir();
}
function vestir() {
  document.body.classList.toggle('kids', activo);
  document.querySelector('meta[name="theme-color"]').content = activo ? '#f1ecff' : '#0a0a0f';
}
vestir();
export function entrarKids() { preguntarAnio(() => { closeModal(); marcar(true); location.hash = '#/kids'; }); }
/* Devuelve la ruta que toca mostrar. `inicio`: es la primera pantalla (alguien abrió el enlace de Kids). */
export function guardia(ruta, inicio) {
  if (ruta === 'kids' && !activo) { if (inicio) marcar(true); else { history.replaceState(null, '', '#/explorar'); return 'explorar'; } }
  if (ruta !== 'kids' && activo) { history.replaceState(null, '', '#/kids'); return 'kids'; }
  return ruta;
}

/* ---------- datos ---------- */
let obras = null, peques = [];
async function cargar(catalogo) {
  if (obras) return obras;
  const d = await traer('data/kids.json');
  peques = d.peques || [];
  return obras = d.obras.map(o => {
    const c = catalogo.obras.find(x => x.id === o.obra); if (!c) return null;
    const comic = c.tipo === 'comic', caps = comic ? o.caps.filter(([i, t]) => c.episodios[i]?.t === t) : o.caps;
    return caps.length ? { ...o, caps, comic, cat: c } : null;
  }).filter(Boolean);
}
/* Red primero y copia guardada si no hay conexión. sw.js conserva 'paleer-kids' al actualizar la app. */
async function traer(url) {
  const caja = 'caches' in window ? await caches.open('paleer-kids').catch(() => null) : null;
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    await caja?.put(url, r.clone()).catch(() => {});
    return await r.json();
  } catch (e) { const r = await caja?.match(url); if (r) return r.json(); throw e; }
}
const leidos = () => store.get('kidsLeido', []);
const clave = (o, n) => `${o.id}:${o.caps[n][0]}`;
function apuntar(k) { const l = leidos(); if (!l.includes(k)) store.set('kidsLeido', [...l, k]); }

/* ---------- pantallas ---------- */
let turno = 0;
export async function vKids(view, catalogo, [pag, id, num]) {
  voz.parar(); const mio = ++turno;
  let os;
  try { os = await cargar(catalogo); if (!os.length) throw new Error('sin obras'); }
  catch { if (mio === turno) { view.innerHTML = marco(sinRed()); conectar(view); } return; }
  if (mio !== turno) return;
  const cu = pag === 'cuento' && peques.find(x => x.id === id);
  if (cu) { await vCuento(view, cu, mio); return; }
  const o = id && os.find(x => x.id === id);
  if (pag === 'leer' && o?.caps[num]) { await vLeer(view, o, +num, mio); return; }
  if (pag === 'ver' && o) view.innerHTML = marco(partes(o), { titulo: o.t, atras: '#/kids/' + o.quien });
  else if (pag === 'peques' && peques.length) view.innerHTML = marco(estantePeques(), { titulo: 'Cuentos con dibujos', atras: '#/kids' });
  else if (GUIAS.some(g => g[0] === pag)) view.innerHTML = marco(estante(pag, os), { titulo: GUIAS.find(g => g[0] === pag)[1], atras: '#/kids' });
  else view.innerHTML = marco(inicio());
  conectar(view);
}
/* Dice «Volver a Pa'leer» y no «Salir», que sonaba a cerrar la app. */
const botonSalir = () => `<button class="kbtn ksale" data-k="salir">${icono('casa')}<b>Volver a <span>Pa'leer</span></b><small>Mantén presionado</small></button>`;
const marco = (html, { titulo = '', atras = '' } = {}) => `<div class="kd">
  <header class="kbar">${atras ? `<a class="kbtn" href="${atras}" aria-label="Volver">${icono('atras')}</a>` : ''}
    <${titulo ? 'h1' : 'b'} class="kt">${titulo ? esc(titulo) : "Pa'leer Kids"}</${titulo ? 'h1' : 'b'}>
    ${botonSalir()}</header>
  ${html}</div>`;
const sinRed = () => `<div class="kvac">${dibujo('leechuza', { pose: 'dormida' })}<h1>No hay internet</h1><button class="kgr" data-k="otra">${icono('otravez')} Probar otra vez</button></div>`;
const inicio = () => `<h1 class="khola">¿Qué leemos hoy?</h1>
  <nav class="kguias" aria-label="Elige con quién leer">
  ${peques.length ? `<a class="kguia kpeq" href="${peques.length > 1 ? '#/kids/peques' : '#/kids/cuento/' + peques[0].id}"><img src="data/cuentos/${peques[0].id}.svg" alt=""><span><b>Cuentos con dibujos</b><small>De 3 a 6 años</small></span></a>` : ''}
  ${GUIAS.map(([g, t]) => `<a class="kguia pjc-${g}" href="#/kids/${g}">${dibujo(g, { vivo: true })}<b>${t}</b><small>${PANDILLA[g].nombre}</small></a>`).join('')}
  <button class="kguia ancha pjc-leechuza" data-k="sorpresa">${dibujo('leechuza', { vivo: true })}<span><b>¡Sorpresa!</b><small>Leechuza elige por ti</small></span></button></nav>`;
const hecho = si => si ? `<i class="kok" role="img" aria-label="Leído">${icono('check')}</i>` : '';
const abrir = o => o.caps.length > 1 ? `#/kids/ver/${o.id}` : `#/kids/leer/${o.id}/0`;
function estante(g, os) {
  const l = leidos();
  return `<div class="kest pjc-${g}">${os.filter(o => o.quien === g).map(o => `<a class="kob" href="${abrir(o)}"><span class="kdib${o.comic ? ' foto' : ''}">${o.comic ? `<img src="${esc(mini(o.cat.portada))}" alt="">` : icono(o.ico)}${hecho(o.caps.every((_, n) => l.includes(clave(o, n))))}</span><b>${esc(o.t)}</b></a>`).join('')}</div>`;
}
const estantePeques = () => `<div class="kest pjc-leechuza">${peques.map(o => `<a class="kob" href="#/kids/cuento/${o.id}"><span class="kdib foto"><img src="data/cuentos/${o.id}.svg" alt="">${hecho(leidos().includes('cuento:' + o.id))}</span><b>${esc(o.t)}</b></a>`).join('')}</div>`;
const corto = t => t.replace(/^(Episodio )?\d+[.:]\s*/, '');
function partes(o) {
  const l = leidos();
  return `<ol class="kpar pjc-${o.quien}">${o.caps.map(([i, t], n) => `<li><a href="#/kids/leer/${o.id}/${n}">${o.comic ? `<img src="${WEB_DE(o, i)}${esc(muestra(o, i))}" alt="" loading="lazy">` : `<span class="knum">${n + 1}</span>`}<b>${esc(corto(t))}</b>${hecho(l.includes(clave(o, n)))}</a></li>`).join('')}</ol>`;
}
const WEB_DE = (o, i) => o.cat.episodios[i].web ? WEB : '';
const muestra = (o, i) => { const p = o.cat.episodios[i].paginas; return p[Math.min(2, p.length - 1)]; };

/* ---------- cuentos de Peques ----------
   Un dibujo y una frase por pantalla. Se pasa tocando el dibujo, deslizando o con las flechas. Todo pasa sin cambiar
   de ruta: así el primer toque deja sonar la voz en iPhone. Los arma herramientas/cuentos/<id>.mjs. */
async function vCuento(view, o, mio) {
  let c;
  try { c = await traer(`data/cuentos/${o.id}.json`); } catch {}
  const g = await traer('data/voces.json').then(v => v.cuentos[o.id]).catch(() => null);
  if (mio !== turno) return;
  if (!c) { view.innerHTML = marco(sinRed(), { atras: '#/kids' }); conectar(view); return; }
  const hayVoz = voz.ok || !!g; voz.grabada(g);
  const n = c.paginas.length, atras = peques.length > 1 ? '#/kids/peques' : '#/kids';
  let i = 0, oir = false, x0 = null; // i: 0 portada · 1..n pantallas · n + 1 final
  view.innerHTML = `<div class="kd kq"><a class="kbtn" href="${atras}" aria-label="Volver">${icono('atras')}</a>${botonSalir()}
    <div class="kqd" aria-hidden="true"></div><section class="kqt" aria-live="polite"></section></div>`;
  const kd = view.firstElementChild, dib = kd.querySelector('.kqd'), pie = kd.querySelector('.kqt');
  const ir = k => {
    if (k < 0 || k > n + 1) return;
    voz.parar();
    if (k <= n) { dib.innerHTML = k ? c.paginas[k - 1].d : c.portada; dib.className = 'kqd ' + (k < i ? 'vuelve' : 'pasa'); void dib.offsetWidth; dib.classList.add('ya'); }
    i = k; kd.classList.toggle('leyendo', i > 0 && i <= n); // «Volver a Pa'leer» se esconde entre pantallas: ahí un toque sin querer cortaría el cuento
    if (!i) pie.innerHTML = `<h1>${esc(c.titulo)}</h1>${hayVoz ? `<button class="kleer pjc-tucuento" data-k="oir">${dibujo('tucuento')}<span>${icono('voz')}<b>Léemelo</b></span></button>` : ''}
      <button class="kgr suave" data-k="ver">${hayVoz ? 'Leer sin voz' : 'Empezar'}</button>`;
    else if (i > n) {
      apuntar('cuento:' + o.id);
      pie.innerHTML = `<h2>¡Fin!</h2><button class="kgr" data-k="portada">${icono('otravez')} Otra vez</button><a class="kgr suave" href="${atras}">Elegir otro</a>`;
    } else {
      pie.innerHTML = `<div class="ktx"><p>${esc(c.paginas[i - 1].t)}</p></div>
        <div class="kqb"><button class="kbtn" data-k="ant" aria-label="Pantalla anterior">${icono('atras')}</button>${hayVoz ? `<button class="kleer pjc-tucuento" data-k="voz" aria-pressed="false">${dibujo('tucuento')}<span>${icono('voz')}<b>Léeme</b></span></button>` : ''}<button class="kbtn sig" data-k="sig" aria-label="Pantalla siguiente">${icono('siguiente')}</button></div>`;
      if (oir) voz.empezar(kd, i - 1);
    }
  };
  // cada cuento tiene algo escondido que salta al tocarlo (las gafas, la cáscara, las letras): quien ya lo vio puede señalarlo
  const saltar = g => {
    g.classList.remove('salta'); void g.getBoundingClientRect(); g.classList.add('salta');
    if (oir && !voz.on) voz.suelta(g.dataset.di || '¡Sí! ¡Ahí están!');
  };
  sostener(kd.querySelector('.ksale'));
  dib.onpointerdown = e => { x0 = e.clientX; };
  dib.onclick = e => {
    const dx = x0 === null ? 0 : e.clientX - x0, g = e.target.closest('.gafas,.toca'); x0 = null;
    if (Math.abs(dx) > 40) ir(i + (dx < 0 ? 1 : -1));
    else if (g) saltar(g);
    else if (i) ir(Math.min(i + 1, n + 1));
    else { oir = hayVoz; ir(1); }
  };
  pie.onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k === 'oir' || k === 'ver') { oir = k === 'oir'; ir(1); }
    else if (k === 'ant') ir(i - 1);
    else if (k === 'sig') ir(i + 1);
    else if (k === 'portada') ir(0);
    else if (k === 'voz') { oir = !voz.on; oir ? voz.empezar(kd, i - 1) : voz.parar(); }
    if (k) (pie.querySelector(`[data-k="${k}"]`) || pie.querySelector('.sig,button')).focus({ preventScroll: true });
  };
  ir(0);
}

/* ---------- leer ---------- */
async function vLeer(view, o, n, mio) {
  voz.grabada(null);
  const [i, t] = o.caps[n], atras = o.caps.length > 1 ? `#/kids/ver/${o.id}` : `#/kids/${o.quien}`;
  let dentro;
  if (o.comic) {
    const e = o.cat.episodios[i], ps = o.sinCreditos?.includes(i) ? e.paginas.slice(0, -1) : e.paginas;
    dentro = `${o.aviso ? `<p class="kaviso">${esc(o.aviso)}</p>` : ''}<div class="kcomic">${ps.map((p, k) => `<img class="baja" data-u="${e.web ? WEB : ''}${esc(p)}" alt="Página ${k + 1}">`).join('')}</div>`;
  } else {
    let cap;
    try { cap = (await traer(o.cat.archivo)).capitulos[i]; } catch {}
    if (mio !== turno) return;
    if (!cap) { view.innerHTML = marco(sinRed(), { atras }); conectar(view); return; }
    if (cap.t !== t) { location.replace('#/kids'); return; }
    dentro = `<article class="ktx">${cap.h}</article>`;
  }
  const sig = n + 1 < o.caps.length, f = FIN[o.quien], c = o.cat;
  view.innerHTML = marco(`${dentro}
    <section class="kfin pjc-${o.quien}">${dibujo(o.quien)}<b>${f[Math.floor(Math.random() * f.length)]}</b>
      ${sig ? `<a class="kgr" href="#/kids/leer/${o.id}/${n + 1}">Seguir ${icono('siguiente')}</a>` : ''}
      <a class="kgr${sig ? ' suave' : ''}" href="#/kids/${o.quien}">Elegir otro</a>
      <details><summary>Créditos</summary><p>${esc(o.comic ? `${c.credito} ${o.nota || ''}` : `${c.titulo}, de ${c.autor}. ${c.traduccion ? `Traducción: ${c.traduccion}. ` : ''}${c.licencia}. Fuente: ${c.fuente}.`)}</p></details></section>
    ${o.comic ? '' : `<div class="kvoz">${voz.ok ? `<button class="kleer pjc-tucuento" data-k="voz" aria-pressed="false">${dibujo('tucuento')}<span>${icono('voz')}<b>Léeme</b></span></button>` : ''}<button class="kbtn" data-k="menos" aria-label="Letra más pequeña">A</button><button class="kbtn mas" data-k="mas" aria-label="Letra más grande">A</button></div>`}`,
  { titulo: corto(t), atras });
  const kd = view.firstElementChild;
  kd.classList.add(o.comic ? 'enc' : 'ent');
  if (!o.comic) {
    const tx = kd.querySelector('.ktx'), pr = tx.firstElementChild, norm = x => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (pr && /^H\d$/.test(pr.tagName) && norm(pr.textContent) === norm(t)) pr.remove(); // el título ya está arriba
    tx.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes));
    letra(kd, 0);
    tx.onclick = e => { const b = voz.on && e.target.closest('.ktx > *'); if (b) voz.desde(b); };
  } else paginasComic(kd.querySelector('.kcomic'));
  // se marca como leído tras quedarse un momento en el final (un poema corto cabe entero en la pantalla)
  const fin = kd.querySelector('.kfin'); let espera = 0;
  const ob = new IntersectionObserver(es => {
    clearTimeout(espera);
    if (!fin.isConnected) ob.disconnect();
    else if (es.at(-1).isIntersecting) espera = setTimeout(() => { if (mio === turno) { apuntar(clave(o, n)); ob.disconnect(); } }, 1500);
  }, { threshold: .3 });
  ob.observe(fin);
  conectar(view, kd);
}
/* Cada página se baja al acercarse, con reintentos. Si no se pudo, queda un botón en su lugar y, al volver el internet, sigue sola. */
function paginasComic(caja) {
  const cerca = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { cerca.unobserve(x.target); poner(x.target); } }), { rootMargin: '1000px 0px' });
  const poner = async im => {
    let b; try { b = await bajarPagina(im.dataset.u); } catch {}
    if (!im.isConnected) return;
    if (b) { im.onload = () => { im.classList.remove('baja'); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(b); return; }
    const d = document.createElement('div'); d.className = 'kaviso kfalta';
    d.innerHTML = `<p>Esta página necesita internet.</p><button class="kgr">${icono('otravez')} Probar otra vez</button>`;
    const otra = () => { removeEventListener('online', otra); if (d.isConnected) { d.replaceWith(im); poner(im); } };
    d.otra = otra; addEventListener('online', otra);
    d.querySelector('button').onclick = () => caja.querySelectorAll('.kfalta').forEach(x => x.otra()); // un toque reintenta todas
    im.replaceWith(d);
  };
  caja.querySelectorAll('img').forEach(im => cerca.observe(im));
}
function letra(kd, d) {
  const n = Math.min(34, Math.max(18, store.get('kidsLetra', 22) + d));
  store.set('kidsLetra', n); kd.style.setProperty('--kl', n + 'px');
}
function conectar(view, kd = view.firstElementChild) {
  sostener(kd.querySelector('.ksale'));
  kd.onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'otra') dispatchEvent(new Event('hashchange'));
    else if (k === 'sorpresa') sorpresa();
    else if (k === 'voz') voz.on ? voz.parar() : voz.empezar(kd);
    else if (k === 'mas' || k === 'menos') letra(kd, k === 'mas' ? 2 : -2);
  };
}
function sorpresa() {
  const l = leidos(), todo = obras.flatMap(o => o.id === 'alicia' ? [] : o.caps.map((_, n) => ({ o, n }))); // un capítulo suelto de Alicia no se entiende
  const nuevos = todo.filter(x => !l.includes(clave(x.o, x.n))), de = nuevos.length ? nuevos : todo, x = de[Math.floor(Math.random() * de.length)];
  location.hash = `#/kids/leer/${x.o.id}/${x.n}`;
}

/* ---------- entrar y volver ----------
   La pregunta es neutral a propósito: no dice que hay que ser adulto ni qué edad sirve. */
function preguntarAnio(listo) {
  const b = openModal(`<form class="ksal"><h2 id="ksT">¿En qué año naciste?</h2>
    <input inputmode="numeric" maxlength="4" autocomplete="off" aria-labelledby="ksT" autofocus>
    <p role="alert"></p><div class="row"><button type="button" data-c>Cancelar</button><button class="pri">Listo</button></div></form>`, { cls: 'kbox' });
  const campo = b.querySelector('input'), msg = b.querySelector('p');
  campo.oninput = () => { campo.value = campo.value.replace(/\D/g, ''); msg.textContent = ''; };
  b.querySelector('[data-c]').onclick = closeModal;
  b.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const edad = new Date().getFullYear() - +campo.value;
    if (campo.value.length < 4 || edad < 0 || edad > 120) { msg.textContent = 'Escribe los cuatro números del año.'; return; }
    listo();
  };
}
/* «Volver a Pa'leer» se llena mientras se sostiene, con el dedo, el ratón o el teclado (Enter o espacio). */
const SOSTENER = 2000;
function sostener(b) {
  let t = 0;
  const soltar = aviso => {
    if (!t) return;
    clearTimeout(t); t = 0; b.classList.remove('sost');
    if (aviso) toast("Mantén presionado 2 segundos para volver a Pa'leer");
  };
  const empezar = () => {
    if (t) return;
    b.classList.add('sost');
    t = setTimeout(() => { t = 0; if (b.isConnected) volver(); }, SOSTENER);
  };
  b.onpointerdown = e => { if (e.button === 0) empezar(); };
  b.onpointerup = () => soltar(true);
  b.onpointerleave = b.onpointercancel = b.onblur = () => soltar(false);
  b.oncontextmenu = e => e.preventDefault(); // en Android, sostener abre un menú
  b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); empezar(); } };
  b.onkeyup = e => { if (e.key === 'Enter' || e.key === ' ') soltar(true); };
}
function volver() { voz.parar(); marcar(false); location.replace('#/explorar'); }

/* ---------- Tucuento lee en voz alta ----------
   Se lee por frases. Si la voz del dispositivo avisa por dónde va (onboundary), se resalta la palabra;
   si no, queda resaltada la frase completa. */
const voz = {
  on: false, tok: 0, ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  /* Algunos cuentos tienen una voz grabada (data/voces.json, la arma herramientas/estudio-armar.mjs): un solo archivo, y g.p dice
     dónde empieza y termina cada pantalla. Se baja al abrir el cuento, y queda guardada para oírla sin internet. */
  grabada(g) {
    clearInterval(this.reloj); this.au?.pause(); if (this.au?.src.startsWith('blob:')) URL.revokeObjectURL(this.au.src); this.au = null; this.g = g; if (!g) return;
    const a = this.au = new Audio(g.a); a.preload = 'none';
    (async () => {
      const caja = 'caches' in window ? await caches.open('paleer-kids').catch(() => null) : null; let r = await caja?.match(g.a);
      if (!r) { r = await fetch(g.a); if (!r.ok) return; await caja?.put(g.a, r.clone()).catch(() => {}); }
      const b = await r.blob(); if (this.au === a && a.paused) a.src = URL.createObjectURL(b);
    })().catch(() => {});
  },
  sonar(n, tok) {
    const a = this.au, [ini, fin] = this.g.p[n];
    this.limpiar(); frases(this.kd.querySelector('.ktx > *')).forEach(f => f.p.forEach(p => p.el.classList.add('kf')));
    clearInterval(this.reloj); a.currentTime = ini;
    a.play().then(() => { this.reloj = setInterval(() => { if (tok === this.tok && (a.currentTime >= fin || a.ended)) this.parar(); }, 40); })
      .catch(e => { if (tok !== this.tok || e.name === 'AbortError') return; this.g = null; if (this.ok) this.empezar(this.kd); else { this.parar(); toast('No se pudo bajar la voz. Revisa tu conexión'); } });
  },
  async empezar(kd, pantalla) {
    const tok = ++this.tok; this.on = true; this.kd = kd; this.fallos = 0; this.boton();
    if (this.g && pantalla != null) { this.sonar(pantalla, tok); return; }
    const s = speechSynthesis;
    if (!s.getVoices().length) await new Promise(r => { s.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1200); });
    if (tok !== this.tok) return;
    const vs = s.getVoices(), es = vs.filter(v => /^es([-_]|$)/i.test(v.lang));
    if (!es.length) { this.parar(); toast('Este dispositivo no tiene una voz en español'); return; }
    const guard = store.get('aj-libro', null)?.voz;
    this.v = es.find(v => v.voiceURI === guard) || es.find(v => /es[-_](CO|MX|US|419|AR)/i.test(v.lang)) || es[0];
    this.bl = [...kd.querySelectorAll('.ktx > *')].filter(x => x.textContent.trim());
    const i = this.bl.findIndex(x => x.getBoundingClientRect().bottom > 90);
    this.leer(i < 0 ? 0 : i);
  },
  /* una exclamación suelta, sin resaltar nada */
  suelta(t) {
    if (!this.v) return;
    const u = new SpeechSynthesisUtterance(t); try { u.voice = this.v; } catch {}
    u.lang = this.v.lang; u.rate = .9; this.u = u; speechSynthesis.cancel(); speechSynthesis.speak(u);
  },
  desde(b) { const i = this.bl?.indexOf(b); if (i >= 0) this.leer(i); },
  parar() {
    if (!this.on) { if (this.u) { this.u = null; speechSynthesis.cancel(); } return; }
    this.on = false; this.tok++; clearInterval(this.reloj); this.au?.pause(); if (this.ok) speechSynthesis.cancel(); this.limpiar(); this.boton();
  },
  limpiar() { this.kd?.querySelectorAll('.kf').forEach(x => x.classList.remove('kf', 'kp')); },
  boton() {
    const b = this.kd?.querySelector('[data-k="voz"]'); if (!b) return;
    b.setAttribute('aria-pressed', this.on); b.querySelector('span').innerHTML = this.on ? `${icono('pausa')}<b>Parar</b>` : `${icono('voz')}<b>Léeme</b>`;
  },
  leer(i) {
    this.tok++; speechSynthesis.cancel();
    if (i >= this.bl.length) { this.parar(); return; }
    this.i = i; this.fr = frases(this.bl[i]); this.decir(0, this.tok);
  },
  decir(k, tok) {
    this.limpiar();
    if (k >= this.fr.length) { this.leer(this.i + 1); return; }
    const f = this.fr[k], u = new SpeechSynthesisUtterance(f.t);
    f.p.forEach(p => p.el.classList.add('kf'));
    aLaVista(f.p[0].el);
    try { u.voice = this.v; } catch {}
    u.lang = this.v.lang; u.rate = this.kd.matches('.kq') ? .8 : .9; // a los más chiquitos, más despacio
    const sigue = () => tok === this.tok && this.on;
    let ya = null;
    u.onboundary = e => {
      if (!sigue() || (e.name && e.name !== 'word')) return;
      const p = f.p.findLast(x => x.a <= e.charIndex); if (!p || p === ya) return;
      ya?.el.classList.remove('kp'); p.el.classList.add('kp'); ya = p; aLaVista(p.el);
    };
    u.onend = () => { if (sigue()) this.decir(k + 1, tok); };
    u.onerror = e => {
      if (!sigue() || e.error === 'interrupted' || e.error === 'canceled') return;
      if (++this.fallos >= 3) { this.parar(); toast('No se pudo usar la voz de este dispositivo'); return; }
      this.decir(k + 1, tok);
    };
    this.u = u; // Chrome pierde los avisos si nadie guarda la frase
    speechSynthesis.speak(u);
  }
};
addEventListener('pagehide', () => voz.parar());
function aLaVista(el) {
  if (el.closest('.kq')) return; // en los cuentos todo cabe en la pantalla
  const r = el.getBoundingClientRect();
  if (r.top < 90 || r.bottom > innerHeight - 130) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
/* Envuelve cada palabra del bloque en un <span> (una sola vez) y las junta en frases: { t: texto, p: [{ el, a: posición }] } */
function frases(bl) {
  if (bl._frases) return bl._frases;
  const nodos = [], w = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) nodos.push(w.currentNode);
  const ps = []; let pegada = false; // «<i>tú</i>?» es una sola palabra aunque esté en dos nodos
  for (const nd of nodos) {
    if (nd.nodeType === 1) { if (nd.tagName === 'BR') pegada = false; continue; }
    const fr = document.createDocumentFragment();
    for (const x of nd.data.split(/(\s+)/)) {
      if (!x) continue;
      if (/^\s/.test(x)) { fr.append(x); pegada = false; continue; }
      const el = document.createElement('span'); el.textContent = x; fr.append(el);
      ps.push({ el, x, pegada }); pegada = true;
    }
    nd.replaceWith(fr);
  }
  const out = []; let f = null;
  ps.forEach((p, i) => {
    if (!f) out.push(f = { t: '', p: [] });
    else if (!p.pegada) f.t += ' ';
    f.p.push({ el: p.el, a: f.t.length }); f.t += p.x;
    if (!ps[i + 1]?.pegada && (/[.!?…:;][»"”')\]]*$/.test(p.x) || (f.t.length > 140 && /,$/.test(p.x)) || f.t.length > 220)) f = null;
  });
  return bl._frases = out.filter(x => /[\p{L}\p{N}]/u.test(x.t));
}
