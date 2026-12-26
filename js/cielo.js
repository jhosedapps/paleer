/* Tu cielo (Perfil): cada capítulo leído prende estrellas sobre el país de la obra; al terminarla se unen en su figura.
   Las figuras están en js/figuras.js, lo leído en js/stats.js y el mapa en data/mundo.json (lo arma herramientas/mundo.mjs).
   Para celulares sencillos: el globo se redibuja solo cuando gira, y las constelaciones se arman cuando su página está cerca. */
import { $$, esc, plural, toast, hoy } from './util.js';
import * as stats from './stats.js';
import { icono } from './iconos.js';
import { figura, SECRETAS, azar } from './figuras.js';
import { dibujo as personaje } from './pandilla.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const RAD = Math.PI / 180, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const dia = f => { const [a, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]}${f.slice(0, 4) === hoy().slice(0, 4) ? '' : ' de ' + a}`; };
const dePais = p => p === 'Reino Unido' ? 'del Reino Unido' : /^(Estados Unidos|Países Bajos)$/.test(p) ? 'de los ' + p : 'de ' + p;

/* ---------- qué hay en el cielo ---------- */
function reunir(cat) {
  const c = stats.cielo(), obras = [];
  let sueltas = 0;
  for (const [id, e] of Object.entries(c.obras)) {
    if (!id.startsWith('cat-')) { sueltas += e.l; continue; }
    const o = cat.obras.find(x => 'cat-' + x.id === id); if (!o) continue;
    const t = o.episodios?.length || o.capitulos || 1, l = e.ok ? t : Math.min(e.l, t), fig = figura(o.id, t), n = fig.p.length;
    // en las largas varios capítulos prenden una estrella y en las cortas uno prende varias; la última espera al final
    const lit = e.ok ? n : lim(Math.floor(l / t * n), 1, n - 1);
    obras.push({ id: o.id, clave: id, o, fig, n, lit, l, t, ok: !!e.ok, fin: e.fin, visto: e.v || 0, con: e.ok && e.con || '', pais: o.pais, titulo: o.titulo, ultimo: c.ultimo(id) });
  }
  const listas = obras.filter(x => x.ok);
  const secretas = SECRETAS.filter(s => c.secretas[s.id] || listas.filter(x => s.es(x.o)).length >= 5)
    .map(s => ({ id: s.id, secreta: s, fig: s, n: s.p.length, lit: s.p.length, ok: true, fin: c.secretas[s.id], visto: c.secretas[s.id] ? s.p.length : 0, titulo: s.nombre }));
  return { obras, secretas, sueltas, completas: listas.length, estrellas: sueltas + obras.reduce((a, x) => a + x.lit, 0) };
}
const cuenta = d => d.obras.length ? [d.completas && plural(d.completas, 'obra completa', 'obras completas'), d.obras.length - d.completas && `${d.obras.length - d.completas} en camino`].filter(Boolean).join(', ') : 'Cada capítulo prende una luz';
export const cuentaCielo = cat => { const { estrellas, completas } = reunir(cat); return { estrellas, completas }; };
const lugar = x => x.secreta ? 'Constelación secreta' : `${x.pais} · ${x.ok ? 'completa' : `${x.l} de ${x.t}`}`;

/* ---------- dibujos ---------- */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="chal"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".16" stop-color="#d9ccff" stop-opacity=".6"/><stop offset=".45" stop-color="#8a6bff" stop-opacity=".22"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient><radialGradient id="dor"><stop offset="0" stop-color="#fff3cf" stop-opacity=".9"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs></svg>`;
/* Constelación en w×h píxeles. `anima`: dibuja lo que se prendió desde la última visita. */
function dibujo(x, w, h, { r = 8.5, anima = false, brillos = false } = {}) {
  const { p, l, caja } = x.fig, m = r + 1;
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  const [x0, y0, bw, bh] = caja || [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const k = Math.min((w - 2 * m) / bw, (h - 2 * m) / bh), dx = (w - bw * k) / 2 - x0 * k, dy = (h - bh * k) / 2 - y0 * k;
  const P = p.map(q => [+(q[0] * k + dx).toFixed(1), +(q[1] * k + dy).toFixed(1)]), d = l.map(t => 'M' + t.map(i => P[i].join(' ')).join('L')).join('');
  const nueva = anima && x.ok && x.visto < x.n;
  const lineas = !d ? '' : x.ok ? `<path class="cl2" d="${d}"/><path class="cl" pathLength="1" d="${d}"/>` : `<path class="cl0" d="${d}"/>`;
  const est = P.map(([a, b], i) => i < x.lit
    ? `<g${anima && i >= x.visto ? ` class="cn" style="animation-delay:${((i - x.visto) * .07).toFixed(2)}s"` : ''}><circle cx="${a}" cy="${b}" r="${r}" fill="url(#chal)"/><circle cx="${a}" cy="${b}" r="${(r * .21).toFixed(1)}" fill="#fff"/></g>`
    : `<circle class="cx" cx="${a}" cy="${b}" r="${(r * .26).toFixed(1)}"/>`).join('');
  const img = caja ? `<image href="data/pandilla/${x.id}.svg" x="${x0 * k + dx}" y="${y0 * k + dy}" width="${bw * k}" height="${bh * k}"/>` : '';
  // la estrella que se gana leyendo juntos: dos luces doradas, arriba a la derecha de la figura
  const par = x.con ? `<g class="cpar${anima ? ' cn' : ''}"><circle cx="${w - r * 2.4}" cy="${r * 1.9}" r="${r * 1.7}" fill="url(#dor)"/><path d="M${w - r * 2.9} ${r * 1.9}L${w - r * 1.9} ${r * 1.6}"/><circle cx="${w - r * 2.9}" cy="${r * 1.9}" r="${(r * .3).toFixed(1)}"/><circle cx="${w - r * 1.9}" cy="${r * 1.6}" r="${(r * .24).toFixed(1)}"/></g>` : '';
  // titilan unas pocas, con opacidad y sin repintar
  const tw = brillos ? P.slice(0, x.lit).filter((_, i) => i % Math.ceil(x.lit / 4) === 1 % x.lit).map(([a, b], i) => `<i class="ctw" style="left:${a}px;top:${b}px;animation-delay:${-i * 1.3}s"></i>`).join('') : '';
  return `<span class="cfig${nueva ? ' cnueva' : ''}" style="width:${w}px;height:${h}px"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${img}${lineas}${est}${par}</svg>${tw}</span>`;
}

/* La luna de esta noche. Fórmula corta de Meeus: acierta la fase con un error de minutos a pocas horas. */
export function luna(f = new Date()) {
  const d = (f - Date.UTC(2000, 0, 1, 12)) / 864e5, s = g => Math.sin(g * RAD);
  const D = 297.850 + 12.190749 * d, M = 357.529 + .98560028 * d, N = 134.963 + 13.064993 * d;
  const e = ((D + 6.289 * s(N) - 2.1 * s(M) + 1.274 * s(2 * D - N) + .658 * s(2 * D) + .214 * s(2 * N) + .11 * s(D)) % 360 + 360) % 360;
  const nombre = e < 6 || e > 354 ? 'Luna nueva' : e < 84 ? 'Luna creciente' : e <= 96 ? 'Cuarto creciente' : e < 174 ? 'Luna gibosa creciente' : e <= 186 ? 'Luna llena' : e < 264 ? 'Luna gibosa menguante' : e <= 276 ? 'Cuarto menguante' : 'Luna menguante';
  return { e, luz: (1 - Math.cos(e * RAD)) / 2, nombre };
}
function dibujoLuna() {
  const { e, nombre } = luna(), crece = e < 180, a = crece ? e : 360 - e, r = 17;
  // en el sur se ve al revés que en el norte
  let sur = false; try { sur = /Buenos_Aires|Argentina|Santiago|Punta_Arenas|Montevideo|Asuncion|Sao_Paulo|La_Paz|Lima/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch {}
  const luzD = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${(r * Math.abs(Math.cos(a * RAD))).toFixed(2)} ${r} 0 0 ${a < 90 ? 0 : 1} 0 ${-r}Z`;
  return `<button class="cluna" aria-label="${nombre}, como la de esta noche" data-luna="${nombre}"><svg viewBox="-28 -28 56 56" aria-hidden="true"><defs><radialGradient id="clh"><stop offset=".5" stop-color="#d9ccff" stop-opacity="${(.4 * (1 - Math.cos(a * RAD)) / 2).toFixed(2)}"/><stop offset="1" stop-color="#d9ccff" stop-opacity="0"/></radialGradient><clipPath id="clc"><path d="${luzD}"/></clipPath></defs>
    <circle r="28" fill="url(#clh)"/><g transform="scale(${crece !== sur ? 1 : -1} 1)"><circle r="${r}" fill="#1b1831" stroke="#3a3462" stroke-width=".6"/><g clip-path="url(#clc)"><circle r="${r}" fill="#f1ecff"/><g fill="#cfc4ee"><circle cx="-5" cy="-6" r="4.2"/><circle cx="5" cy="-2" r="2.6"/><circle cx="-3" cy="6" r="3.2"/><circle cx="7" cy="7" r="2"/><circle cx="-11" cy="2" r="1.8"/><circle cx="4" cy="-11" r="1.6"/></g></g></g></svg></button>`;
}

/* ---------- el globo ---------- */
let mundo = null;
async function cargarMundo() {
  if (mundo) return mundo;
  const d = await (await fetch('data/mundo.json')).json();
  const vec = (lo, la) => [Math.cos(la * RAD) * Math.cos(lo * RAD), Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD)];
  const paises = {};
  for (const [n, rs] of Object.entries(d.paises)) paises[n] = rs.map(a => {
    const v = new Float32Array(a.length / 2 * 3); let x = 0, y = 0;
    for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; v.set(vec(x / 10, y / 10), i / 2 * 3); }
    return v;
  });
  const red = [];
  for (let lo = -180; lo < 180; lo += 15) { const v = []; for (let la = -80; la <= 80; la += 5) v.push(...vec(lo, la)); red.push(v); }
  for (let la = -75; la <= 75; la += 15) { const v = []; for (let lo = -180; lo <= 180; lo += 5) v.push(...vec(lo, la)); red.push(v); }
  return mundo = { lugares: d.lugares, paises, red, vec };
}
const donde = p => mundo?.lugares[p];

/* ---------- la vista ---------- */
export async function vCielo(view, cat, elegida) {
  const d = reunir(cat);
  try { await cargarMundo(); } catch {} // sin el mapa igual se ven las constelaciones
  if (!location.hash.startsWith('#/cielo')) return; // la persona ya se fue a otra parte
  view.innerHTML = `${DEFS}<section class="cielo" aria-label="Tu cielo">
    <canvas class="cbg" aria-hidden="true"></canvas><canvas class="cglobo" aria-hidden="true"></canvas>
    <header><a class="cback" href="#/perfil" aria-label="Volver a Perfil">${icono('atras')}</a><div><h1>Tu cielo</h1><p>${cuenta(d)}</p></div>
      <div class="cder">${dibujoLuna()}${d.estrellas ? `<span class="cpill">${plural(d.estrellas, 'estrella')}</span>` : ''}</div></header>
    <div class="cpags" tabindex="-1"></div>
    ${d.obras.length ? '' : `<div class="cvacio">${personaje('leechuza', { vivo: true })}<h2>Aquí empieza tu cielo</h2><p>${d.sueltas ? 'Las estrellas que ves son capítulos de tus archivos. Con las obras de Explorar se forman constelaciones.' : 'Termina un capítulo y se prende tu primera estrella. Al terminar la obra, todas se unen en su figura.'}</p><a href="#/explorar"><button class="pri">Buscar qué leer</button></a></div>`}
    <div class="cgiro" aria-hidden="true"></div>
    <nav class="cnav" aria-label="Moverse por tu cielo" ${d.obras.length ? '' : 'hidden'}><button data-ir="-1" aria-label="Anteriores">${icono('atras')}</button><span aria-live="polite"></span><button data-ir="1" aria-label="Siguientes">${icono('siguiente')}</button><a href="#/cielo/todo">Ver todo</a></nav>
    <div class="csello" role="dialog" aria-label="Sello" tabindex="-1" hidden></div>
  </section>`;
  const raiz = view.querySelector('.cielo'), q = s => raiz.querySelector(s);
  const pags = q('.cpags'), globo = q('.cglobo'), sello = q('.csello'), gx = globo.getContext('2d');
  let W = 0, H = 0, R = 0, cy = 0, cieloY = 0, cieloH = 0, paginas = [], act = 0, sel = null, base = [-40, 12], fuera = [0, 0], raf = 0, fondo = null, arrastra = false, vel = [0, 0], entrada = 0, listo = false;

  /* Páginas del cielo, de oeste a este: pasar de una a otra es darle la vuelta al mundo. Las secretas van al final. */
  function repartir() {
    const por = W >= 900 ? 5 : W >= 640 ? 4 : cieloH < 210 ? 2 : 3;
    // dentro de cada país, las que ya tienen figura se reparten entre las que no, para que casi todas las páginas luzcan
    const lugares = new Map(), grupo = x => { const k = x.pais + !x.fig.suelta; if (!lugares.has(k)) lugares.set(k, []); return lugares.get(k); };
    for (const x of [...d.obras].sort((a, b) => b.lit / b.n - a.lit / a.n)) grupo(x).push(x);
    const orden = d.obras.map(x => ({ x, l: donde(x.pais) || [0, 20], k: (grupo(x).indexOf(x) + .5) / grupo(x).length })).sort((a, b) => a.l[0] - b.l[0] || a.l[1] - b.l[1] || a.k - b.k);
    const out = []; let p = null;
    for (const { x, l } of orden) { if (!p || p.xs.length >= por || l[0] - p.ls[0][0] > 95) out.push(p = { xs: [], ls: [] }); p.xs.push(x); p.ls.push(l); }
    for (const g of out) {
      const lo = (Math.min(...g.ls.map(l => l[0])) + Math.max(...g.ls.map(l => l[0]))) / 2, las = g.ls.map(l => l[1]), la = Math.max(las.reduce((a, l) => a + l, 0) / las.length - 24, Math.max(...las) - 46);
      g.c = [lo, lim(la, -52, 30)]; // el país queda en la parte alta del globo, que es la que se ve
      if (por === 3) g.xs.sort((a, b) => b.lit / b.n - a.lit / a.n || !!a.fig.suelta - !!b.fig.suelta || b.n - a.n); // la más completa va en grande
    }
    for (const s of d.secretas) out.push({ xs: [s], ls: [], c: out.at(-1)?.c || base });
    return out;
  }
  function puestos(n, i) { // centro x, centro y, ancho y alto de cada constelación, en fracciones del cielo
    if (n === 1) return [[.5, .5, .7, 1]];
    if (n === 2) return [[.26, .56, .48, .86], [.74, .44, .48, .86]];
    if (n === 3) { const p = [[.7, .5, .57, 1], [.21, .24, .41, .48], [.21, .77, .41, .46]]; return i % 2 ? p.map(([x, ...r]) => [1 - x, ...r]) : p; }
    return Array.from({ length: n }, (_, k) => [(k + .5) / n, k % 2 ? .6 : .42, .94 / n, .8]);
  }
  function llenar(i) {
    const p = paginas[i], el = pags.children[i]; if (!p || !el || p.lista) return; p.lista = true;
    const m = 12, w = W - 2 * m; p.pos = puestos(p.xs.length, i).map(([x, y, a, b]) => ({ x: m + x * w, y: cieloY + y * cieloH, w: a * w, h: b * cieloH }));
    el.innerHTML = p.xs.map((x, k) => {
      const s = p.pos[k], g = s.w > W * .5 && W < 640;
      return `<button class="ccon${g ? ' g' : ''}${x.secreta ? ' sec' : ''}" data-id="${esc(x.id)}" style="left:${s.x - s.w / 2}px;top:${s.y - s.h / 2}px;width:${s.w}px;height:${s.h}px" aria-label="${esc(x.titulo)}. ${esc(lugar(x))}. Ver su sello">${dibujo(x, Math.floor(s.w), Math.floor(Math.max(40, s.h - (g ? 46 : 42))), { r: g ? 8.5 : 7, anima: true, brillos: true })}<b>${esc(x.titulo)}</b><small>${esc(lugar(x))}</small></button>`;
    }).join('');
  }
  function activar(i) {
    act = i; for (const k of [i, i - 1, i + 1]) llenar(k);
    [...pags.children].forEach((e, k) => { e.classList.toggle('act', k === i); e.inert = k !== i; });
    q('.cnav span').textContent = `${i + 1} de ${paginas.length}`;
    $$('[data-ir]', raiz).forEach(b => { b.hidden = paginas.length < 2; b.disabled = +b.dataset.ir < 0 ? !i : i >= paginas.length - 1; });
    q('.cnav span').hidden = paginas.length < 2;
    for (const x of paginas[i]?.xs || []) x.secreta ? stats.descubrir(x.id) : stats.cieloVisto(x.clave, x.lit);
  }
  const ir = (i, suave = true) => pags.scrollTo({ left: i * W, behavior: suave && !quieto() ? 'smooth' : 'instant' });

  /* ----- pintar ----- */
  const iluminados = new Map(); // país del mapa → 1 en camino, 2 con una obra completa
  for (const x of d.obras) for (const n of donde(x.pais)?.slice(2) || []) iluminados.set(n, Math.max(iluminados.get(n) || 0, x.ok ? 2 : 1));
  const pedir = () => { if (!raf) raf = requestAnimationFrame(cuadro); };
  function cuadro(t) {
    raf = 0; if (!raiz.isConnected || !W) return;
    const n = paginas.length, f = n ? lim(pags.scrollLeft / W, 0, n - 1) : 0, a = Math.floor(f), b = Math.min(n - 1, a + 1), u = f - a;
    if (n) base = [0, 1].map(k => paginas[a].c[k] * (1 - u) + paginas[b].c[k] * u);
    let sigue = false;
    if (!arrastra && (Math.abs(vel[0]) > .05 || Math.abs(vel[1]) > .05)) { fuera[0] += vel[0]; fuera[1] += vel[1]; vel = vel.map(v => v * .93); sigue = true; if (Math.abs(vel[0]) <= .05 && Math.abs(vel[1]) <= .05) buscarPagina(); }
    else if (!arrastra && volver) { fuera = fuera.map(v => Math.abs(v) < .15 ? 0 : v * .88); sigue = !!(fuera[0] || fuera[1]); volver = sigue; }
    let gira = 0;
    if (entrada) { const z = Math.min(1, (t - entrada) / 1300); if (z < 0) sigue = true; else { gira = -70 * (1 - z) ** 3; if (z < 1) sigue = true; else entrada = 0; } }
    const aqui = [base[0] + fuera[0] + gira, lim(base[1] + fuera[1], -70, 70), f], fina = Math.min(2, devicePixelRatio || 1);
    clearTimeout(quietud);
    if (sigue || arrastra || f !== a) { resolucion(1); quietud = setTimeout(() => { if (!raf && W) { resolucion(fina); pintar(...aqui); } }, 140); } else resolucion(fina);
    pintar(...aqui);
    if (sigue) pedir();
  }
  let volver = false, nitidez = 0, quietud = 0;
  /* Mientras se mueve se pinta con menos resolución; al detenerse, nítido */
  function resolucion(k) { if (k === nitidez) return; nitidez = k; globo.width = W * k; globo.height = H * k; gx.setTransform(k, 0, 0, k, 0, 0); }
  function pintar(lo, la, f) {
    const cx = W / 2, c0 = Math.cos(lo * RAD), s0 = Math.sin(lo * RAD), c1 = Math.cos(la * RAD), s1 = Math.sin(la * RAD);
    gx.clearRect(0, 0, W, H); if (!mundo) return;
    gx.drawImage(fondo, cx - R / .8, cy - R / .8, 2 * R / .8, 2 * R / .8);
    const pt = (v, i) => { const a = v[i] * c0 + v[i + 1] * s0, x = v[i + 1] * c0 - v[i] * s0; return [x, c1 * v[i + 2] - s1 * a, s1 * v[i + 2] + c1 * a]; };
    // para rellenar, lo que queda detrás del horizonte se pega al borde; las fronteras solo se trazan donde se ven
    const anillo = v => {
      let ve = false; const xy = [];
      for (let i = 0; i < v.length; i += 3) { let [x, y, z] = pt(v, i); if (z > .06) ve = true; if (z < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } xy.push(cx + x * R, cy - y * R); }
      if (!ve) return; gx.moveTo(xy[0], xy[1]); for (let i = 2; i < xy.length; i += 2) gx.lineTo(xy[i], xy[i + 1]); gx.closePath();
    };
    const borde = v => { let sube = true; for (let i = 0; i < v.length; i += 3) { const [x, y, z] = pt(v, i); if (z < 0) { sube = true; continue; } gx[sube ? 'moveTo' : 'lineTo'](cx + x * R, cy - y * R); sube = false; } };
    gx.beginPath();
    mundo.red.forEach(borde);
    gx.strokeStyle = 'rgba(138,120,255,.09)'; gx.lineWidth = 1; gx.stroke();
    gx.lineJoin = 'round'; gx.beginPath(); for (const n in mundo.paises) if (!iluminados.has(n)) mundo.paises[n].forEach(anillo);
    gx.fillStyle = '#2b2752'; gx.fill(); gx.beginPath(); for (const n in mundo.paises) if (!iluminados.has(n)) mundo.paises[n].forEach(borde);
    gx.strokeStyle = '#4a4386'; gx.lineWidth = .5; gx.stroke();
    const foco = new Set((sel ? [sel] : paginas[Math.round(f)]?.xs || []).flatMap(x => donde(x.pais)?.slice(2) || []));
    for (const [n, k] of iluminados) {
      const on = foco.has(n), traza = f => { gx.beginPath(); mundo.paises[n].forEach(f); };
      traza(borde);
      if (k > 1 || on) { gx.strokeStyle = `rgba(140,107,255,${on ? .28 : .16})`; gx.lineWidth = 9; gx.stroke(); gx.lineWidth = 5; gx.stroke(); }
      traza(anillo); gx.fillStyle = k > 1 ? (on ? '#a78dff' : '#7a5cf0') : on ? '#6a50d6' : '#4d3da0'; gx.fill();
      traza(borde); gx.strokeStyle = k > 1 || on ? '#d9ccff' : '#7d6cc4'; gx.lineWidth = .7; gx.stroke();
    }
    // la luz que baja de cada constelación a su país
    for (let i = Math.floor(f); i <= Math.ceil(f); i++) {
      const p = paginas[i]; if (!p?.pos) continue; const cerca = 1 - Math.min(1, Math.abs(f - i) * 1.6);
      p.xs.forEach((x, k) => {
        const l = donde(x.pais); if (!l || cerca <= 0) return; const [X, Y, Z] = pt(mundo.vec(l[0], l[1]), 0); if (Z < .05) return;
        const s = p.pos[k], x1 = s.x + (i - f) * W, y1 = s.y + s.h / 2 - 4, x2 = cx + X * R, y2 = cy - Y * R; if (y2 < y1 + 12) return;
        const g = gx.createLinearGradient(0, y1, 0, y2); g.addColorStop(0, 'rgba(164,141,255,0)'); g.addColorStop(1, 'rgba(201,184,255,.75)');
        gx.globalAlpha = cerca * Math.min(1, Z * 3) * (sel ? sel === x ? .8 : .12 : x.ok ? .55 : .3); gx.fillStyle = g;
        gx.beginPath(); gx.moveTo(x1 - 18, y1); gx.lineTo(x1 + 18, y1); gx.lineTo(x2 + 1, y2); gx.lineTo(x2 - 1, y2); gx.fill();
        gx.drawImage(halo, x2 - 13, y2 - 13, 26, 26); gx.globalAlpha = 1;
      });
    }
  }
  /* Lo que no cambia se pinta una sola vez */
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const radial = (g, x, y, r, st) => { const a = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, c]) => a.addColorStop(o, c)); g.fillStyle = a; };
  const HALO = [[0, 'rgba(255,255,255,.95)'], [.16, 'rgba(217,204,255,.6)'], [.45, 'rgba(138,107,255,.22)'], [1, 'rgba(124,92,255,0)']];
  const halo = lienzo(52, 52); { const g = halo.getContext('2d'); radial(g, 26, 26, 26, HALO); g.fillRect(0, 0, 52, 52); }
  function pintarFondo(dpr) {
    const c = q('.cbg'), g = c.getContext('2d'); c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr);
    g.fillStyle = '#0a0a0f'; g.fillRect(0, 0, W, H);
    const nube = (x, y, a, b, st) => { g.save(); g.translate(x, y); g.scale(1, b / a); radial(g, 0, 0, a, st); g.fillRect(-a, -a, 2 * a, 2 * a); g.restore(); };
    nube(W * .66, H * .28, Math.max(300, W * .5), 240, [[0, 'rgba(106,72,255,.36)'], [.55, 'rgba(59,42,154,.13)'], [1, 'rgba(10,10,15,0)']]);
    nube(W * .12, H * .44, Math.max(230, W * .3), 190, [[0, 'rgba(47,107,216,.25)'], [1, 'rgba(10,10,15,0)']]);
    const r = azar('cielo');
    for (let i = 0, n = Math.min(520, W * H / 1500); i < n; i++) { g.globalAlpha = .15 + r() * .55; g.fillStyle = r() > .7 ? '#cfc2ff' : '#fff'; g.beginPath(); g.arc(r() * W, r() * H, .35 + r() * r() * 1.2, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // estrellas sueltas: los capítulos de los archivos propios (se dibujan hasta 90)
    for (let i = 0, s = azar('sueltas'); i < Math.min(90, d.sueltas); i++) { const x = 10 + s() * (W - 20), y = cieloY + s() * cieloH * 1.05, k = 3.5 + s() * 2; g.drawImage(halo, x - k, y - k, 2 * k, 2 * k); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, .9, 0, 7); g.fill(); }
    const D = Math.ceil(2 * R / .8 * dpr), e = fondo = lienzo(D, D), h = e.getContext('2d'), m = D / 2, rr = m * .8;
    radial(h, m, m, m, [[.76, 'rgba(124,92,255,0)'], [.8, 'rgba(140,112,255,.6)'], [.87, 'rgba(124,92,255,.2)'], [1, 'rgba(124,92,255,0)']]); h.fillRect(0, 0, D, D);
    const sea = h.createRadialGradient(m, m - rr * .6, 0, m, m - rr * .6, rr * 1.7); sea.addColorStop(0, '#1f1b45'); sea.addColorStop(.7, '#120f2b'); sea.addColorStop(1, '#0b0a18');
    h.fillStyle = sea; h.beginPath(); h.arc(m, m, rr, 0, 7); h.fill();
  }

  function medir() {
    const w = raiz.clientWidth, h = raiz.clientHeight; if (!raiz.isConnected || !w || (w === W && h === H)) return;
    const ancla = paginas[act]?.xs[0], dpr = Math.min(2, devicePixelRatio || 1); W = w; H = h;
    R = Math.min(W * .48, H * .4); const arriba = H * .515; cy = arriba + R;
    cieloY = q('header').offsetHeight + 4; cieloH = Math.max(120, arriba + 4 - cieloY);
    nitidez = 0;
    q('.cgiro').style.top = cieloY + cieloH + 'px';
    pintarFondo(dpr);
    if (!paginas.length || listo) paginas = repartir();
    pags.innerHTML = paginas.map(() => '<div class="cpag"></div>').join('');
    let i;
    if (listo) i = Math.max(0, paginas.findIndex(p => p.xs.includes(ancla)));
    else { // empieza por lo nuevo: una secreta recién descubierta, una obra recién terminada o lo último que se leyó
      const rec = [...d.obras].sort((a, b) => b.ultimo > a.ultimo ? 1 : b.ultimo < a.ultimo ? -1 : 0);
      const x = d.obras.find(y => y.id === elegida) || d.secretas.find(y => y.id === elegida) || d.secretas.find(y => !y.visto) || rec.find(y => y.ok && y.visto < y.n) || rec[0];
      i = Math.max(0, paginas.findIndex(p => p.xs.includes(x)));
    }
    if (paginas.length) { ir(i, false); activar(i); }
    listo = true; pedir();
  }
  const ro = new ResizeObserver(() => raiz.isConnected ? medir() : ro.disconnect()); ro.observe(raiz);
  medir(); if (!quieto()) { entrada = performance.now() + 60; pedir(); }

  /* ----- toques ----- */
  pags.addEventListener('scroll', () => {
    const i = lim(Math.round(pags.scrollLeft / W), 0, paginas.length - 1);
    if (i !== act) { activar(i); if (sel) cerrar(); }
    if (fuera[0] || fuera[1]) volver = true;
    pedir();
  }, { passive: true });
  /* Después de girar el globo, el cielo se va a la página de esa parte del mundo */
  function buscarPagina() {
    if (!paginas.length) return;
    const lo = base[0] + fuera[0], la = base[1] + fuera[1], lejos = p => Math.abs(((p.c[0] - lo + 540) % 360) - 180) + Math.abs(p.c[1] - la) * .5;
    let m = act; paginas.forEach((p, i) => { if (!p.xs[0].secreta && lejos(p) < lejos(paginas[m]) - 12) m = i; });
    if (m !== act) ir(m);
  }
  const giro = q('.cgiro'); let px = 0, py = 0, movido = false;
  giro.addEventListener('pointerdown', e => { arrastra = true; movido = false; volver = false; entrada = 0; vel = [0, 0]; px = e.clientX; py = e.clientY; giro.setPointerCapture(e.pointerId); });
  giro.addEventListener('pointermove', e => {
    if (!arrastra) return; const x = e.clientX - px, y = e.clientY - py; px = e.clientX; py = e.clientY; if (Math.abs(x) + Math.abs(y) > 2) movido = true;
    vel = [-x / R / RAD * .8, y / R / RAD * .8]; fuera[0] += vel[0]; fuera[1] = lim(fuera[1] + vel[1], -70 - base[1], 70 - base[1]); pedir();
  });
  const soltar = () => { if (!arrastra) return; arrastra = false; if (!movido) { if (sel) cerrar(); return; } if (quieto() || Math.abs(vel[0]) + Math.abs(vel[1]) < .3) { vel = [0, 0]; buscarPagina(); } pedir(); };
  giro.addEventListener('pointerup', soltar); giro.addEventListener('pointercancel', soltar);

  function abrir(id) {
    const x = paginas[act].xs.find(y => y.id === id); if (!x) return; sel = x;
    $$('.ccon', raiz).forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    sello.innerHTML = htmlSello(x); sello.hidden = false; sello.focus({ preventScroll: true }); pedir();
  }
  function cerrar(foco) { const id = sel?.id; sel = null; sello.hidden = true; $$('.ccon', raiz).forEach(b => b.classList.remove('sel')); if (foco) $$('.ccon', raiz).find(b => b.dataset.id === id)?.focus({ preventScroll: true }); pedir(); }
  raiz.addEventListener('click', e => {
    const c = e.target.closest('.ccon'), b = e.target.closest('[data-ir]'), l = e.target.closest('[data-luna]');
    if (c) sel?.id === c.dataset.id ? cerrar() : abrir(c.dataset.id);
    else if (b) ir(lim(act + +b.dataset.ir, 0, paginas.length - 1));
    else if (l) toast(`${l.dataset.luna}, la misma que hay esta noche afuera`);
    else if (e.target.closest('[data-x]')) cerrar(true);
    else if (sel && !e.target.closest('.csello')) cerrar();
  });
  raiz.addEventListener('keydown', e => { if (e.key === 'Escape' && sel) cerrar(true); });
  if (elegida && paginas[act]?.xs.some(x => x.id === elegida)) abrir(elegida);
}

function htmlSello(x) {
  const cerrar = `<button class="cx2" data-x aria-label="Cerrar">${icono('cerrar')}</button>`;
  if (x.secreta) return `<img src="data/pandilla/${x.id}.svg" alt="" class="cper"><div><small>CONSTELACIÓN SECRETA</small><h2>${x.titulo}</h2><p>Apareció porque terminaste 5 obras de ${x.secreta.de}.<br>Descubierta el ${dia(x.fin || hoy())}</p></div>${cerrar}`;
  const falta = x.t - x.l;
  return `<img src="${esc(x.o.portada)}" alt="Portada de ${esc(x.titulo)}"><div><small>${x.ok ? 'SELLO ' + esc(dePais(x.pais)).toUpperCase() : 'EN CAMINO'}</small><h2>${esc(x.titulo)}</h2>
    <p>${x.ok ? `${plural(x.t, 'capítulo')}, ${plural(x.n, 'estrella')}.<br>${x.fin ? `Terminada el ${dia(x.fin)}` : 'La terminaste antes de estrenar Tu cielo'}${x.con ? `<br><em class="csel2">La leíste con ${esc(x.con)}</em>` : ''}` : `${x.l} de ${plural(x.t, 'capítulo')}, ${plural(x.lit, 'estrella')}.<br>${falta === 1 ? 'Te falta 1 capítulo' : `Te faltan ${falta} capítulos`} para ${x.fig.suelta ? 'completarla' : 'ver su figura'}`}</p>
    <a href="#/obra/${esc(x.id)}">${x.ok ? 'Ver la obra' : 'Seguir leyendo'}</a></div>${cerrar}`;
}

/* ---------- Ver todo ---------- */
export function vCieloTodo(view, cat) {
  const d = reunir(cat), xs = [...d.obras].sort((a, b) => b.ok - a.ok || b.lit / b.n - a.lit / a.n || a.titulo.localeCompare(b.titulo));
  const una = x => `<a class="cmini" href="#/cielo/${esc(x.id)}">${dibujo(x, 100, 84, { r: 5 })}<b>${esc(x.titulo)}</b><small>${esc(x.secreta ? 'Secreta' : lugar(x))}</small></a>`;
  view.innerHTML = `${DEFS}<section class="wrap ctodo"><header><a class="cback" href="#/cielo" aria-label="Volver a Tu cielo">${icono('atras')}</a><div><h1>Todo tu cielo</h1><p>${cuenta(d)}</p></div></header>
    ${xs.length ? `<div class="cgrid">${[...xs, ...d.secretas].map(una).join('')}</div>` : personaje('leechuza', { pose: 'dormida', cls: 'pjg' }) + '<p class="meta" style="text-align:center">Todavía no hay constelaciones. Termina un capítulo de una obra de Explorar y aparece la primera.</p>'}
    ${d.sueltas ? `<p class="meta">Además tienes ${plural(d.sueltas, 'estrella suelta', 'estrellas sueltas')}: son los capítulos de tus propios archivos.</p>` : ''}</section>`;
}

/* ---------- Tarjeta en Perfil ---------- */
export function tarjetaCielo(cat) {
  const d = reunir(cat), x = [...d.obras].sort((a, b) => b.ok - a.ok || (b.ultimo > a.ultimo ? 1 : -1))[0];
  const muestra = x || { fig: figura('dracula'), n: 27, lit: 0, visto: 0 };
  return `${DEFS}<a class="ctar" href="#/cielo"><span><b>Tu cielo</b><small>${d.obras.length ? cuenta(d) : 'Lee y prende tus primeras estrellas'}</small><em>${d.estrellas ? plural(d.estrellas, 'estrella') : 'Ver mi cielo'}</em></span>${dibujo(muestra, 132, 104, { r: 6 })}</a>`;
}
