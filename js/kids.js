/* Pa'leer Kids: una sección cerrada para 7 a 12 años (Exploradores).
   Reglas:
   - Solo se muestra lo que está en data/kids.json, revisado leyendo el texto o las viñetas. Si el título de un capítulo
     no coincide con el del catálogo, no se muestra: ante la duda, fuera.
   - Adentro no hay anuncios, comentarios, buscador, enlaces ni nada que lleve al resto de la app. Mientras está activa,
     guardia() devuelve aquí cualquier otra ruta, también al recargar o con el botón de atrás.
   - No se envía ningún dato: este archivo no importa nube.js, ads.js ni stats.js. Lo leído queda en este dispositivo
     y no cuenta para la racha, las insignias ni Tu cielo.
   - Para salir se pregunta el año de nacimiento, sin decir qué edad sirve. No se guarda. */
import { esc, store, toast, openModal, closeModal } from './util.js';
import { icono } from './iconos.js';
import { dibujo, PANDILLA } from './pandilla.js';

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
export function entrarKids() { marcar(true); location.hash = '#/kids'; }
/* Devuelve la ruta que toca mostrar. `inicio`: es la primera pantalla (alguien abrió el enlace de Kids). */
export function guardia(ruta, inicio) {
  if (ruta === 'kids' && !activo) { if (inicio) marcar(true); else { history.replaceState(null, '', '#/explorar'); return 'explorar'; } }
  if (ruta !== 'kids' && activo) { history.replaceState(null, '', '#/kids'); return 'kids'; }
  return ruta;
}

/* ---------- datos ---------- */
let obras = null;
async function cargar(catalogo) {
  if (obras) return obras;
  const d = await traer('data/kids.json');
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
function apuntar(o, n) { const l = leidos(), k = clave(o, n); if (!l.includes(k)) store.set('kidsLeido', [...l, k]); }

/* ---------- pantallas ---------- */
let turno = 0;
export async function vKids(view, catalogo, [pag, id, num]) {
  voz.parar(); const mio = ++turno;
  let os;
  try { os = await cargar(catalogo); if (!os.length) throw new Error('sin obras'); }
  catch { if (mio === turno) { view.innerHTML = marco(sinRed()); conectar(view); } return; }
  if (mio !== turno) return;
  const o = id && os.find(x => x.id === id);
  if (pag === 'leer' && o?.caps[num]) { await vLeer(view, o, +num, mio); return; }
  if (pag === 'ver' && o) view.innerHTML = marco(partes(o), { titulo: o.t, atras: '#/kids/' + o.quien });
  else if (GUIAS.some(g => g[0] === pag)) view.innerHTML = marco(estante(pag, os), { titulo: GUIAS.find(g => g[0] === pag)[1], atras: '#/kids' });
  else view.innerHTML = marco(inicio());
  conectar(view);
}
const marco = (html, { titulo = '', atras = '' } = {}) => `<div class="kd">
  <header class="kbar">${atras ? `<a class="kbtn" href="${atras}" aria-label="Volver">${icono('atras')}</a>` : ''}
    <${titulo ? 'h1' : 'b'} class="kt">${titulo ? esc(titulo) : "Pa'leer Kids"}</${titulo ? 'h1' : 'b'}>
    <button class="kbtn" data-k="salir" aria-label="Salir de Kids">${icono('puerta')}</button></header>
  ${html}</div>`;
const sinRed = () => `<div class="kvac">${dibujo('leechuza', { pose: 'dormida' })}<h1>No hay internet</h1><button class="kgr" data-k="otra">${icono('otravez')} Probar otra vez</button></div>`;
const inicio = () => `<h1 class="khola">¿Qué leemos hoy?</h1>
  <nav class="kguias" aria-label="Elige con quién leer">${GUIAS.map(([g, t]) => `<a class="kguia pjc-${g}" href="#/kids/${g}">${dibujo(g, { vivo: true })}<b>${t}</b><small>${PANDILLA[g].nombre}</small></a>`).join('')}
  <button class="kguia ancha pjc-leechuza" data-k="sorpresa">${dibujo('leechuza', { vivo: true })}<span><b>¡Sorpresa!</b><small>Leechuza elige por ti</small></span></button></nav>`;
const hecho = si => si ? `<i class="kok" role="img" aria-label="Leído">${icono('check')}</i>` : '';
const abrir = o => o.caps.length > 1 ? `#/kids/ver/${o.id}` : `#/kids/leer/${o.id}/0`;
function estante(g, os) {
  const l = leidos();
  return `<div class="kest pjc-${g}">${os.filter(o => o.quien === g).map(o => `<a class="kob" href="${abrir(o)}"><span class="kdib${o.comic ? ' foto' : ''}">${o.comic ? `<img src="${esc(o.cat.portada)}" alt="">` : icono(o.ico)}${hecho(o.caps.every((_, n) => l.includes(clave(o, n))))}</span><b>${esc(o.t)}</b></a>`).join('')}</div>`;
}
const corto = t => t.replace(/^(Episodio )?\d+[.:]\s*/, '');
function partes(o) {
  const l = leidos();
  return `<ol class="kpar pjc-${o.quien}">${o.caps.map(([i, t], n) => `<li><a href="#/kids/leer/${o.id}/${n}">${o.comic ? `<img src="${WEB_DE(o, i)}${esc(muestra(o, i))}" alt="" loading="lazy">` : `<span class="knum">${n + 1}</span>`}<b>${esc(corto(t))}</b>${hecho(l.includes(clave(o, n)))}</a></li>`).join('')}</ol>`;
}
const WEB_DE = (o, i) => o.cat.episodios[i].web ? WEB : '';
const muestra = (o, i) => { const p = o.cat.episodios[i].paginas; return p[Math.min(2, p.length - 1)]; };

/* ---------- leer ---------- */
async function vLeer(view, o, n, mio) {
  const [i, t] = o.caps[n], atras = o.caps.length > 1 ? `#/kids/ver/${o.id}` : `#/kids/${o.quien}`;
  let dentro;
  if (o.comic) {
    const e = o.cat.episodios[i], ps = o.sinCreditos?.includes(i) ? e.paginas.slice(0, -1) : e.paginas;
    dentro = `${o.aviso ? `<p class="kaviso">${esc(o.aviso)}</p>` : ''}<div class="kcomic">${ps.map((p, k) => `<img src="${e.web ? WEB : ''}${esc(p)}" alt="Página ${k + 1}" ${k > 2 ? 'loading="lazy"' : ''}>`).join('')}</div>`;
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
  } else kd.querySelectorAll('.kcomic img').forEach(im => { im.onerror = () => { const d = document.createElement('p'); d.className = 'kaviso'; d.textContent = 'Esta página necesita internet.'; im.replaceWith(d); }; });
  // se marca como leído tras quedarse un momento en el final (un poema corto cabe entero en la pantalla)
  const fin = kd.querySelector('.kfin'); let espera = 0;
  const ob = new IntersectionObserver(es => {
    clearTimeout(espera);
    if (!fin.isConnected) ob.disconnect();
    else if (es.at(-1).isIntersecting) espera = setTimeout(() => { if (mio === turno) { apuntar(o, n); ob.disconnect(); } }, 1500);
  }, { threshold: .3 });
  ob.observe(fin);
  conectar(view, kd);
}
function letra(kd, d) {
  const n = Math.min(34, Math.max(18, store.get('kidsLetra', 22) + d));
  store.set('kidsLetra', n); kd.style.setProperty('--kl', n + 'px');
}
function conectar(view, kd = view.firstElementChild) {
  kd.onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'salir') { voz.parar(); salir(); }
    else if (k === 'otra') dispatchEvent(new Event('hashchange'));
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

/* ---------- salir ----------
   La pregunta es neutral a propósito: no dice que hay que ser adulto ni qué edad sirve. */
function salir() {
  const b = openModal(`<form class="ksal"><h2 id="ksT">¿En qué año naciste?</h2>
    <input inputmode="numeric" maxlength="4" autocomplete="off" aria-labelledby="ksT" autofocus>
    <p role="alert"></p><div class="row"><button type="button" data-c>Volver</button><button class="pri">Listo</button></div></form>`, { cls: 'kbox' });
  const campo = b.querySelector('input'), msg = b.querySelector('p');
  campo.oninput = () => { campo.value = campo.value.replace(/\D/g, ''); msg.textContent = ''; };
  b.querySelector('[data-c]').onclick = closeModal;
  b.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const esp = store.get('kidsEspera', { hasta: 0, n: 0 }), anio = +campo.value, edad = new Date().getFullYear() - anio;
    if (campo.value.length < 4 || edad < 0 || edad > 120) { msg.textContent = 'Escribe los cuatro números del año.'; return; }
    campo.value = '';
    if (esp.hasta > Date.now() || edad <= 18) { // <= 18: quien los cumple este año quizá aún no los tiene
      if (esp.hasta <= Date.now()) store.set('kidsEspera', { hasta: Date.now() + Math.min(600, 30 * 2 ** esp.n) * 1000, n: esp.n + 1 });
      msg.textContent = 'Ahora no se puede salir. Prueba más tarde.'; return;
    }
    store.set('kidsEspera', { hasta: 0, n: 0 });
    closeModal(); marcar(false); location.replace('#/explorar');
  };
}

/* ---------- Tucuento lee en voz alta ----------
   Se lee por frases. Si la voz del dispositivo avisa por dónde va (onboundary), se resalta la palabra;
   si no, queda resaltada la frase completa. */
const voz = {
  on: false, tok: 0, ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  async empezar(kd) {
    const tok = ++this.tok; this.on = true; this.kd = kd; this.fallos = 0; this.boton();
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
  desde(b) { const i = this.bl?.indexOf(b); if (i >= 0) this.leer(i); },
  parar() {
    if (!this.on) return;
    this.on = false; this.tok++; speechSynthesis.cancel(); this.limpiar(); this.boton();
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
    u.lang = this.v.lang; u.rate = .9;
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
