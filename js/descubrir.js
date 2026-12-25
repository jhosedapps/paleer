/* «Descubrir» (#/descubrir): una obra por pantalla, con su primera frase, y se pasa deslizando hacia arriba.
   Todo sale del catálogo: la frase de la ficha (los cómics, su portada y la sinopsis). No descarga ningún libro.
   El orden cambia cada día y pone antes lo que la persona no ha abierto; mientras la app sigue abierta no se mueve. */
import { esc, mini } from './util.js';
import { icono } from './iconos.js';
import * as guard from './guardadas.js';

let orden = [], delDia = 0, voy = 0;
function ordenar(obras, abierta) {
  const dia = Math.floor(Date.now() / 864e5);
  if (delDia !== dia) { // siempre distinto, igual todo el día
    let s = dia * 2654435761 >>> 0; const azar = () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 2 ** 32);
    orden = obras.map(o => [abierta(o) ? 1 : 0, azar(), o.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); delDia = dia; voy = 0;
  }
  const de = new Map(obras.map(o => [o.id, o]));
  for (const o of obras) if (!orden.includes(o.id)) orden.push(o.id); // las de creadores llegan después
  return orden.map(id => de.get(id)).filter(Boolean);
}
const boton = id => { const si = guard.guardada(id); return `<button data-g aria-pressed="${si}">${icono('guardar')}<span>${si ? 'Guardada' : 'Guardar'}</span></button>`; };

export function vDescubrir(view, catalogo, { abierta, dur, compartir, guardada }) {
  const obras = ordenar(catalogo.obras, abierta);
  const tarjeta = (o, i) => {
    const f = o.tipo === 'libro' && o.frase, t = f ? f.t : o.sinopsis, img = esc(mini(o.portada)), ficha = '#/obra/' + esc(o.id);
    return `<article class="dcar" data-id="${esc(o.id)}" aria-label="${esc(o.titulo)}">
      <img class="dfon" src="${img}" alt="" loading="${i - voy > 1 || i < voy ? 'lazy' : 'eager'}">
      <div class="dtex">${f ? '' : `<a href="${ficha}" class="dcov" tabindex="-1" aria-hidden="true"><img src="${img}" alt="" loading="lazy"></a>`}
        <${f ? 'blockquote' : 'p'} class="${t.length > 170 ? 'l' : t.length < 70 ? 'c' : ''}">${esc(t)}</${f ? 'blockquote' : 'p'}></div>
      <div class="dpie"><a href="${ficha}" class="dobra">${f ? `<img src="${img}" alt="" loading="lazy">` : ''}<span><b>${esc(o.titulo)}</b><small>${f?.de ? `Así empieza «${esc(f.de)}». ` : ''}${esc(o.autor)}${dur(o)}</small></span></a>
        <div class="dbot"><a class="btn pri" href="#/leer/${esc(o.id)}${f?.de && !abierta(o) ? '/' + f.cap : ''}">Leer gratis</a>${boton(o.id)}<button data-c>${icono('compartir')}<span>Compartir</span></button></div></div>
      ${i === 0 ? `<span class="dbaja">${icono('arriba')} Desliza para ver otra</span>` : ''}</article>`;
  };
  view.innerHTML = `<h1 class="sr">Descubrir</h1><div class="cielo desc" tabindex="0" role="region" aria-label="Obras para descubrir, una por pantalla">${obras.map(tarjeta).join('')}
    <article class="dcar dfin"><div class="dtex"><h2>Ya las viste todas</h2><p>Mañana salen en otro orden.</p><a class="btn pri" href="#/catalogo">Ver el catálogo</a></div></article></div>`;
  const caja = view.querySelector('.desc'), alto = () => caja.clientHeight || 1;
  const ir = (n, suave) => caja.scrollTo({ top: n * alto(), behavior: suave && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
  ir(voy); let de = innerHeight;
  caja.onscroll = () => { if (innerHeight === de) voy = Math.round(caja.scrollTop / alto()); };
  const girar = () => { if (!caja.isConnected) { removeEventListener('resize', girar); return; } ir(voy); de = innerHeight; };
  addEventListener('resize', girar);
  caja.onkeydown = e => { const d = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d && !(e.key === ' ' && e.target !== caja)) { e.preventDefault(); ir(Math.max(0, Math.min(obras.length, voy + d)), true); } };
  caja.onclick = e => {
    const b = e.target.closest('button'), id = b?.closest('[data-id]').dataset.id; if (!b) return;
    if (b.dataset.c !== undefined) { compartir(obras.find(o => o.id === id)); return; }
    const si = !guard.guardada(id); guard.guardar(id, si); b.outerHTML = boton(id); caja.querySelector(`[data-id="${CSS.escape(id)}"] [data-g]`).focus({ preventScroll: true }); guardada(si);
  };
}
