/* Diccionario sin conexión. Definiciones del Wikcionario (CC BY-SA 4.0) más entradas propias. */
import { esc } from './util.js';

let dp;
function cargar() {
  if (!dp) dp = fetch('data/diccionario-es.json').then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(d => {
    const m = new Map();
    for (const e of d.entradas) { const k = e.p.toLowerCase(); if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
    return { m, formas: d.formas, meta: d.meta };
  }).catch(e => { dp = null; throw e; });
  return dp;
}
export const precargar = () => cargar().catch(() => {});

const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function limpiarPalabra(s) { return (s || '').trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''); }

export async function buscar(palabra) {
  const d = await cargar();
  const w = limpiarPalabra(palabra).toLowerCase();
  if (!w) return { w, res: [] };
  const cands = [w];
  const f = d.formas[w]; if (f) cands.push(...(Array.isArray(f) ? f : [f]));
  // enclíticos comunes: dámelo → dar, mirándola → mirar
  const sinCl = w.replace(/(me|te|se|nos|os|lo|la|los|las|le|les)+$/, '');
  if (sinCl !== w && sinCl.length > 2) { cands.push(sinTildes(sinCl)); const f2 = d.formas[sinTildes(sinCl)]; if (f2) cands.push(...(Array.isArray(f2) ? f2 : [f2])); }
  if (w.endsWith('s')) cands.push(w.slice(0, -1), w.replace(/es$/, ''));
  const vistos = new Set(), res = [];
  for (const c of cands) { if (vistos.has(c)) continue; vistos.add(c); for (const e of d.m.get(c) || []) res.push(e); }
  if (!res.length) { const s = sinTildes(w); for (const [k, v] of d.m) if (sinTildes(k) === s) { res.push(...v); break; } }
  return { w, res };
}

export function html({ w, res }) {
  const wik = `https://es.wiktionary.org/wiki/${encodeURIComponent(w)}`;
  if (!res.length) return `<div class="dict"><div class="lema">${esc(w)}</div><p class="meta">No está en el diccionario sin conexión.</p><p><a href="${wik}" target="_blank" rel="noopener">Buscar «${esc(w)}» en el Wikcionario</a> (necesita internet)</p></div>`;
  const wikci = res.some(e => e.fuente.includes('wikcionario'));
  return `<div class="dict">${res.slice(0, 3).map(e => `
    <div class="lema">${esc(e.p)}</div>
    ${Object.entries(e.acepciones.reduce((g, a) => ((g[a.cat] ||= []).push(a), g), {})).map(([cat, as]) => `
      <div class="cat">${esc(cat)}</div>
      <ol>${as.slice(0, 5).map(a => `<li>${a.region ? `<small class="meta">${esc(a.region)}.</small> ` : ''}${a.uso ? `<small class="meta">${esc(a.uso)}.</small> ` : ''}${esc(a.def)}${a.ej ? `<div class="ej">${esc(a.ej)}</div>` : ''}</li>`).join('')}</ol>`).join('')}
    ${e.sinonimos?.length ? `<p class="meta" style="font-size:15px">Sinónimos: ${e.sinonimos.slice(0, 6).map(esc).join(', ')}</p>` : ''}`).join('')}
    <div class="cred">${wikci ? `Definiciones del <a href="${wik}" target="_blank" rel="noopener">Wikcionario</a>, autores del Wikcionario, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Textos recortados.` : 'Definición del diccionario de Pa\'leer (CC BY-SA 4.0).'}</div></div>`;
}
