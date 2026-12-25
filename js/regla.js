/* Regla de lectura: deja encendida la línea que se lee y apaga un poco lo demás. Se activa en Aa (aj.libro.regla).
   Se baja línea por línea con los botones o las flechas, o se toca otra línea para llevarla ahí.
   Solo se dibuja encima: no toca el texto, así que subrayar, buscar palabras y las notas siguen igual. */
import { aj } from './ajustes.js';
import { icono } from './iconos.js';

export function crearRegla({ bk, sc, tx, pag, pasar, callada }) {
  const caja = document.createElement('div'); caja.className = 'regla'; caja.hidden = true; caja.innerHTML = '<i></i><b></b><i></i>';
  const botones = document.createElement('div'); botones.className = 'reglab'; botones.hidden = true;
  botones.innerHTML = `<button data-r="-1" aria-label="Línea anterior">${icono('arriba')}</button><button data-r="1" class="pri" aria-label="Línea siguiente">${icono('abajo')}</button>`;
  bk.append(caja, botones);
  let y = 0, espera = 0, quiere = ''; // y: centro de la línea encendida · quiere: dónde queda al cambiar de página

  const activa = () => aj.libro.regla && !callada();
  /* Las líneas de texto que se ven, de arriba a abajo: [centro, alto] */
  function lineas() {
    const r = sc.getBoundingClientRect(), arriba = r.top + (pag() ? 0 : 60), abajo = r.bottom - (pag() ? 0 : 60), l = [];
    for (const el of tx.children) {
      if (el.matches('[data-fin]')) continue;
      const c = el.getBoundingClientRect(); if (c.bottom < arriba || c.top > abajo || c.right < r.left || c.left > r.right) continue;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rango = document.createRange();
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.data.trim()) continue;
        rango.selectNodeContents(n);
        const alto = parseFloat(getComputedStyle(n.parentNode).lineHeight) || 30;
        for (const q of rango.getClientRects()) {
          const m = q.top + q.height / 2;
          if (q.width > 1 && m > arriba && m < abajo && q.left >= r.left - 1 && q.left < r.right - 1) l.push([m, Math.max(alto, q.height)]);
        }
      }
    }
    l.sort((a, b) => a[0] - b[0]);
    return l.filter((a, i) => { if (i && a[0] - l[i - 1][0] < a[1] * .4) { l[i] = l[i - 1]; return false; } return true; }); // negritas y notas de la misma línea
  }
  function poner(linea) {
    caja.hidden = !linea; if (!linea) return;
    y = linea[0];
    const t = bk.getBoundingClientRect().top;
    caja.style.setProperty('--ry', y - linea[1] / 2 - t + 'px'); caja.style.setProperty('--rh', linea[1] + 'px');
  }
  const cerca = (l, v) => l.reduce((a, b) => !a || Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a, null);
  function pintar() {
    clearTimeout(espera);
    const si = activa(); botones.hidden = !si; if (!si) { caja.hidden = true; return; }
    const l = lineas(), v = quiere; quiere = '';
    poner(v === 'primera' ? l[0] : v === 'ultima' ? l.at(-1) : cerca(l, y || sc.getBoundingClientRect().top + sc.clientHeight * .3));
  }
  /* Mientras el texto se mueve la regla se queda quieta; al parar se acomoda en la línea más cercana */
  const luego = () => { if (!activa()) return; clearTimeout(espera); espera = setTimeout(pintar, 140); };
  function mover(d) {
    const l = lineas(), sig = d > 0 ? l.find(x => x[0] > y + 4) : l.findLast(x => x[0] < y - 4);
    if (pag()) { if (sig) poner(sig); else { quiere = d > 0 ? 'primera' : 'ultima'; pasar(d); luego(); } return; }
    if (!sig) { sc.scrollBy({ top: d * sc.clientHeight * .5, behavior: 'instant' }); return; }
    const r = sc.getBoundingClientRect(), alto = (sig[0] - r.top) / sc.clientHeight, antes = sc.scrollTop;
    if (d > 0 ? alto > .5 : alto < .25) sc.scrollBy({ top: sig[0] - y, behavior: 'instant' }); // el texto sube y la regla no
    poner([sig[0] - (sc.scrollTop - antes), sig[1]]);
  }
  /* Al tocar el texto: true si llevó la regla a otra línea; en la línea encendida, el toque hace lo de siempre */
  function tocar(e) {
    if (!activa() || e.target.closest('[data-fin]')) return false;
    const s = cerca(lineas(), e.clientY); if (!s || Math.abs(s[0] - y) < 4 || Math.abs(s[0] - e.clientY) > s[1]) return false;
    poner(s); return true;
  }
  botones.onclick = e => { const b = e.target.closest('[data-r]'); if (b) mover(+b.dataset.r); };
  return { pintar, luego, mover, tocar, activa, desdeCero() { y = 0; quiere = 'primera'; } };
}
