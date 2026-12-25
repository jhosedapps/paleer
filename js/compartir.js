/* Compartir una frase o una viñeta como imagen vertical (1080×1920, para historias y TikTok).
   Solo obras del catálogo que arma Pa'leer: ni archivos propios (pueden tener dueño) ni obras de creadores (su acuerdo no
   da ese permiso). Todo se dibuja en el dispositivo y no se envía nada.
   La viñeta va entera y sin retocar, y siempre con obra, autor, licencia y la dirección donde están los créditos completos. */
import { esc, store, toast, openSheet, closeSheet, openModal, closeModal } from './util.js';
import { icono } from './iconos.js';
import { dueno } from './pandilla.js';

const W = 1080, H = 1920, MARGEN = 110;
const ARRIBA = 230, ABAJO = 1330; // entre estas alturas va el contenido: más afuera lo tapan los botones de TikTok e Instagram
export const MAX_FRASE = 450;
const NATIVO = !!window.Capacitor?.isNativePlatform?.();
const SERIF = 'Literata, Georgia, serif', SANS = 'Outfit, system-ui, sans-serif';

const FONDOS = {
  noche: { nombre: 'Noche', tinta: '#f6f2ff', suave: '#b9b2d3', acento: '#a995ff', muestra: 'linear-gradient(160deg,#1d1440,#0a0a0f)' },
  morado: { nombre: 'Morado', tinta: '#ffffff', suave: '#e4dcff', acento: '#ffe08a', muestra: 'linear-gradient(160deg,#8f6dff,#4a31b8)' },
  papel: { nombre: 'Papel', tinta: '#2b2433', suave: '#6d6377', acento: '#6a48f0', muestra: '#f5eedf' },
  portada: { nombre: 'Portada', tinta: '#ffffff', suave: '#d8d4e2', acento: '#c9bbff', muestra: '' },
};

/* Compartir un enlace con el menú del celular; si no hay menú, se copia. conTexto: al copiar va también el texto. */
export async function compartirEnlace({ title, text, url, menu, conTexto }) {
  const d = { title, text, url }, copia = conTexto ? `${text} ${url}` : url;
  try {
    if (NATIVO) { await window.Capacitor.Plugins.Share.share({ ...d, dialogTitle: menu }); return; }
    if (navigator.share) { await navigator.share(d); return; }
  } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message || '')) return; } // si el menú falla, se copia
  try { await navigator.clipboard.writeText(copia); toast(conTexto ? 'Copiado para compartir' : 'Enlace copiado'); }
  catch {
    const m = openModal(`<h2>${esc(menu)}</h2><p class="meta">Copia esto:</p><input readonly value="${esc(copia)}" style="width:100%" aria-label="Para compartir"><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="pri" data-ok>Listo</button></div>`);
    m.querySelector('input').onfocus = e => e.target.select(); m.querySelector('[data-ok]').onclick = closeModal;
  }
}

/* ---------- qué se puede compartir ---------- */
let catalogo = null;
/* La ficha de la obra si se puede compartir, o null */
export async function compartible(it) {
  if (it?.origen !== 'catalogo' || !it.obra || it.prueba) return null;
  catalogo ||= fetch('data/catalogo.json').then(r => { if (!r.ok) throw new Error('red'); return r.json(); });
  try { return (await catalogo).obras.find(o => o.id === it.obra && o.origen !== 'creador') || null; }
  catch { catalogo = null; return null; }
}
/* Texto de una selección, con los saltos de los versos y los párrafos, sin llamadas de notas */
export function textoDeRango(r) {
  const d = document.createElement('div'); d.append(r.cloneContents());
  d.querySelectorAll('sup,[data-fin]').forEach(e => e.remove());
  d.querySelectorAll('br').forEach(e => e.replaceWith('\n'));
  d.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,div').forEach(e => e.append('\n'));
  return d.textContent.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

/* ---------- dibujo ---------- */
const cargar = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('imagen')); i.src = src; });
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* Parte el texto en renglones que quepan en `ancho` con la letra que ya tiene `g` */
function renglones(g, texto, ancho) {
  const out = [];
  for (const parrafo of texto.split('\n')) {
    let l = '';
    for (let p of parrafo.split(' ')) {
      const junto = l ? l + ' ' + p : p;
      if (g.measureText(junto).width <= ancho) { l = junto; continue; }
      if (l) out.push(l);
      while (g.measureText(p).width > ancho) { let n = p.length - 1; while (n > 1 && g.measureText(p.slice(0, n)).width > ancho) n--; out.push(p.slice(0, n)); p = p.slice(n); }
      l = p;
    }
    out.push(l);
  }
  return out;
}
function escribir(g, lineas, x, y, alto) { lineas.forEach((l, i) => g.fillText(l, x, y + i * alto)); return y + lineas.length * alto; }
function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function pintarFondo(g, id, portada) {
  const lineal = (...cs) => { const d = g.createLinearGradient(0, 0, W * .5, H); cs.forEach((c, i) => d.addColorStop(i / (cs.length - 1), c)); return d; };
  const luz = (x, y, r, c) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, c); d.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = d; g.fillRect(0, 0, W, H); };
  if (id === 'papel') { g.fillStyle = '#f5eedf'; g.fillRect(0, 0, W, H); luz(W, H, 1300, 'rgba(124,92,255,.13)'); return; }
  if (id === 'morado') { g.fillStyle = lineal('#8f6dff', '#6a48f0', '#3f2aa0'); g.fillRect(0, 0, W, H); luz(W, 0, 1000, 'rgba(255,255,255,.16)'); return; }
  if (id === 'portada' && portada) { // se encoge mucho y se vuelve a estirar por pasos: queda difuminada sin usar filtros, que Safari no trae
    const e = Math.max(W / portada.width, H / portada.height), w = W / e, h = H / e;
    let c = lienzo(18, 32); c.getContext('2d').drawImage(portada, (portada.width - w) / 2, (portada.height - h) / 2, w, h, 0, 0, 18, 32);
    for (const n of [3, 9]) { const m = lienzo(18 * n, 32 * n), mg = m.getContext('2d'); mg.imageSmoothingQuality = 'high'; mg.drawImage(c, 0, 0, m.width, m.height); c = m; }
    g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, W, H);
    g.fillStyle = 'rgba(10,10,15,.66)'; g.fillRect(0, 0, W, H); return;
  }
  g.fillStyle = lineal('#17112e', '#0d0b18', '#0a0a0f'); g.fillRect(0, 0, W, H);
  luz(W * .85, 180, 900, 'rgba(124,92,255,.42)'); luz(0, H, 900, 'rgba(124,92,255,.2)');
  let s = 7; const azar = () => (s = s * 16807 % 2147483647) / 2147483647; // siempre las mismas estrellas
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${(.15 + azar() * .55).toFixed(2)})`; g.beginPath(); g.arc(azar() * W, azar() * H, .8 + azar() * 2.2, 0, 7); g.fill(); }
}
/* Abajo: dónde leerla. Con `amigo` lo acompaña quien recomienda la obra (solo en frases: en el dibujo de otro autor no se pone nada) */
function pintarPie(g, f, x, amigo) {
  const y = 1410;
  if (amigo) { const h = 190, w = h * amigo.width / amigo.height; g.drawImage(amigo, x - 12, y - 20, w, h); x += w + 18; }
  g.textBaseline = 'alphabetic'; g.fillStyle = f.suave; g.font = `400 34px ${SANS}`; g.fillText('Léelo gratis en', x, y + 24);
  g.font = `800 66px ${SANS}`; g.fillStyle = f.tinta; g.fillText("Pa'leer", x, y + 90);
  const w = g.measureText("Pa'leer").width; g.fillStyle = f.acento; g.fillText('.', x + w, y + 90);
  g.fillStyle = f.suave; g.font = `500 34px ${SANS}`; g.fillText('leer.beltec.me', x, y + 140);
}
const traductor = t => !t ? '' : /^Pa'leer/.test(t) ? "Traducción de Pa'leer, con ayuda de IA" : 'Traducción de ' + t;

async function dibujarFrase(o, texto, id) {
  const c = lienzo(W, H), g = c.getContext('2d'), f = FONDOS[id];
  const [portada, amigo] = await Promise.all([cargar(o.portada).catch(() => null), cargar(`data/pandilla/${dueno(o)}.svg`).catch(() => null)]);
  pintarFondo(g, id, portada);
  const ancho = W - MARGEN * 2, xt = portada ? MARGEN + 172 : MARGEN;
  // la ficha de la obra, debajo de la frase
  g.font = `700 44px ${SANS}`; const titulo = renglones(g, o.titulo, W - MARGEN - xt);
  g.font = `400 34px ${SANS}`; const autor = renglones(g, o.autor, W - MARGEN - xt);
  g.font = `400 27px ${SANS}`; const trad = o.traduccion ? renglones(g, traductor(o.traduccion), W - MARGEN - xt) : [];
  const altoTxt = titulo.length * 52 + autor.length * 44 + trad.length * 36, altoFicha = Math.max(portada ? 210 : 0, altoTxt);
  // la letra más grande con la que cabe
  const tope = ABAJO - ARRIBA - altoFicha - 190;
  let t = 92, lineas;
  const cabe = () => { g.font = `500 ${t}px ${SERIF}`; lineas = renglones(g, texto, ancho); return lineas.length * t * 1.34 <= tope; };
  while (!cabe() && t > 30) t -= 2;
  // en los versos se achica un poco más si así ninguno se parte
  const versos = texto.split('\n').length, antes = t;
  if (versos > 1) { while (lineas.length > versos && t > 46) { t -= 2; cabe(); } if (lineas.length > versos) { t = antes; cabe(); } }
  const alto = t * 1.34, total = 110 + lineas.length * alto + 80 + altoFicha;
  let y = ARRIBA + (ABAJO - ARRIBA - total) / 2;
  g.textBaseline = 'alphabetic'; g.fillStyle = f.acento; g.font = `700 210px ${SERIF}`; g.fillText('“', MARGEN - 10, y + 150);
  y += 110; g.fillStyle = f.tinta; g.font = `500 ${t}px ${SERIF}`;
  y = escribir(g, lineas, MARGEN, y + t, alto) - t + 80;
  if (portada) { const w = 140, h = 210; g.save(); redondo(g, MARGEN, y, w, h, 12); g.clip(); const e = Math.max(w / portada.width, h / portada.height); g.drawImage(portada, MARGEN + (w - portada.width * e) / 2, y + (h - portada.height * e) / 2, portada.width * e, portada.height * e); g.restore(); }
  y += (altoFicha - altoTxt) / 2;
  g.fillStyle = f.tinta; g.font = `700 44px ${SANS}`; y = escribir(g, titulo, xt, y + 40, 52) - 40;
  g.fillStyle = f.suave; g.font = `400 34px ${SANS}`; y = escribir(g, autor, xt, y + 34, 44) - 34;
  g.font = `400 27px ${SANS}`; escribir(g, trad, xt, y + 30, 36);
  pintarPie(g, f, MARGEN, amigo);
  return c;
}
async function dibujarVineta(o, src, id) {
  const c = lienzo(W, H), g = c.getContext('2d'), f = FONDOS[id], im = await cargar(src);
  pintarFondo(g, id);
  const ancho = W - 140;
  g.font = `700 42px ${SANS}`; const titulo = renglones(g, `${o.titulo}, de ${o.autor}`, ancho);
  g.font = `400 32px ${SANS}`; const cred = [...renglones(g, 'Licencia: ' + o.licencia, ancho), ...renglones(g, `Créditos y cambios: leer.beltec.me/obra/${o.id}`, ancho)];
  const altoTxt = 44 + titulo.length * 52 + cred.length * 43;
  const e = Math.min(ancho / im.width, (ABAJO - ARRIBA + 60 - altoTxt) / im.height, 1.6), w = im.width * e, h = im.height * e;
  let y = ARRIBA - 60 + (ABAJO - ARRIBA + 60 - altoTxt - h) / 2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 18; g.fillStyle = '#fff'; g.fillRect((W - w) / 2, y, w, h); g.restore();
  g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - w) / 2, y, w, h);
  y += h + 44; g.textBaseline = 'alphabetic';
  g.fillStyle = f.tinta; g.font = `700 42px ${SANS}`; y = escribir(g, titulo, 70, y + 38, 52) - 38;
  g.fillStyle = f.suave; g.font = `400 32px ${SANS}`; escribir(g, cred, 70, y + 34, 43);
  pintarPie(g, f, 70);
  return c;
}

/* ---------- guardar y compartir ---------- */
const enBase64 = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
function descargar(file) {
  const a = document.createElement('a'), u = URL.createObjectURL(file);
  a.href = u; a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000); toast('Imagen guardada');
}
async function mandar(file) {
  try {
    if (NATIVO) {
      const { Filesystem, Share } = window.Capacitor.Plugins;
      const { uri } = await Filesystem.writeFile({ path: file.name, data: await enBase64(file), directory: 'CACHE' });
      await Share.share({ files: [uri], dialogTitle: 'Compartir imagen' });
    } else await navigator.share({ files: [file] });
  } catch (e) { if (e?.name !== 'AbortError' && !/cancel/i.test(e?.message || '')) { console.warn('compartir', e); toast('No se pudo compartir la imagen'); } }
}
const puedeMandar = file => { try { return NATIVO || !!navigator.canShare?.({ files: [file] }); } catch { return false; } };

/* ---------- panel ---------- */
/* `dibujar(fondo)` devuelve el lienzo. Con `mover(d)`, que devuelve false si no hay más, salen los botones para cambiar de viñeta */
function panel(o, titulo, fondos, clave, dibujar, mover) {
  let fondo = store.get(clave), file = null, url = '', vez = 0;
  if (!fondos.includes(fondo)) fondo = fondos[0];
  const box = openSheet(`<h3>${titulo}</h3><div class="cimg">
    <div class="cprev">${mover ? `<button data-mv="-1" aria-label="Viñeta anterior">${icono('atras')}</button>` : ''}<img alt="Así queda la imagen">${mover ? `<button data-mv="1" aria-label="Viñeta siguiente">${icono('siguiente')}</button>` : ''}</div>
    <div class="cfon" role="group" aria-label="Fondo">${fondos.map(k => `<button data-f="${k}" aria-pressed="false"><i style="background:${k === 'portada' ? `center/cover url('${esc(o.portada)}')` : FONDOS[k].muestra}"></i>${FONDOS[k].nombre}</button>`).join('')}</div>
    <div class="row cacc"><button data-ok="guardar">${icono('descargar')} Guardar</button><button class="pri" data-ok="mandar">${icono('compartir')} Compartir</button></div></div>`,
    { onClose: () => { vez = -1; URL.revokeObjectURL(url); } });
  const img = box.querySelector('.cprev img'), ok = box.querySelectorAll('[data-ok]');
  const pintar = async () => {
    const yo = ++vez; file = null; ok.forEach(b => b.disabled = true);
    box.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === fondo));
    if (mover) box.querySelectorAll('[data-mv]').forEach(b => b.disabled = !mover(+b.dataset.mv, true));
    try {
      await Promise.all([`500 60px Literata`, `700 60px Literata`, `400 34px Outfit`, `800 66px Outfit`].map(x => document.fonts.load(x))).catch(() => {});
      const c = await dibujar(fondo);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93));
      if (yo !== vez) return;
      if (!b) throw new Error('sin imagen');
      file = new File([b], `paleer-${o.id}.jpg`, { type: 'image/jpeg' });
      URL.revokeObjectURL(url); img.src = url = URL.createObjectURL(b);
      box.querySelector('[data-ok="mandar"]').hidden = !puedeMandar(file);
      box.querySelector('[data-ok="guardar"]').hidden = NATIVO; // el WebView no descarga: se guarda desde el menú de compartir
      ok.forEach(x => x.disabled = false);
    } catch (e) { if (yo === vez) { console.warn('imagen', e); toast('No se pudo armar la imagen'); } }
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { fondo = b.dataset.f; store.set(clave, fondo); pintar(); }
    else if (b.dataset.mv) { if (mover(+b.dataset.mv)) pintar(); }
    else if (file && b.dataset.ok === 'mandar') mandar(file);
    else if (file && b.dataset.ok === 'guardar') descargar(file);
  };
  pintar();
}
export function compartirFrase(o, texto) {
  texto = texto.trim().replace(/^[«“"]([^«»“”"]*)[»”"]$/, '$1');
  if (texto.length > MAX_FRASE) { toast('Esa frase es muy larga para una imagen. Elige una parte más corta.'); return; }
  panel(o, 'Compartir frase', ['noche', 'morado', 'papel', 'portada'], 'imgFrase', f => dibujarFrase(o, texto, f));
}
/* `urls`: las imágenes del capítulo abierto; `i`: la que se está viendo */
export function compartirVineta(o, urls, i) {
  const tam = new Map(); // las tiras delgadas que solo separan páginas no se ofrecen
  const sirve = k => urls[k] && !(tam.get(k) < .12);
  const buscar = (k, d) => { while (k >= 0 && k < urls.length && !sirve(k)) k += d; return k >= 0 && k < urls.length ? k : -1; };
  Promise.all(urls.map((u, k) => u && cargar(u).then(im => tam.set(k, im.height / im.width)).catch(() => {}))).then(() => {
    i = [buscar(i, 1), buscar(i, -1)].find(k => k >= 0) ?? -1;
    if (i < 0) { toast('No se pudo abrir esta viñeta'); return; }
    panel(o, 'Compartir viñeta', ['noche', 'morado', 'papel'], 'imgVineta', f => dibujarVineta(o, urls[i], f), (d, soloVer) => {
      const k = buscar(i + d, d); if (k < 0) return false;
      if (!soloVer) i = k; return true;
    });
  });
}
