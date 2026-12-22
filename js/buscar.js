/* Búsqueda en el dispositivo: sin tildes, mayúsculas ni signos, y por comienzo de palabra. */
export const normal = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const VACIAS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'un', 'una', 'por', 'para']);

function puntos(q, palabras, { titulo, autor, extra = [] }) {
  const t = normal(titulo), a = normal(autor);
  const enTitulo = t.split(' '), todas = [...enTitulo, ...a.split(' '), ...normal(extra.join(' ')).split(' ')];
  if (t === q) return 5;
  if (t.startsWith(q)) return 4;
  const empieza = (lista, p) => lista.some(x => x.startsWith(p));
  if (palabras.every(p => empieza(enTitulo, p))) return 3;
  if (palabras.every(p => empieza(todas, p))) return a.includes(q) ? 2 : 1;
  // «peppercarrot» o «donquijote», escrito todo junto
  const junto = q.replace(/ /g, '');
  return junto.length > 3 && (t.replace(/ /g, '').includes(junto) || a.replace(/ /g, '').includes(junto)) ? 1 : 0;
}

/* `campos(x)` devuelve { titulo, autor, extra } de cada elemento. Ordena por parecido y respeta el orden original en los empates. */
export function buscar(lista, texto, campos) {
  const q = normal(texto); if (!q) return [];
  const todas = q.split(' '), utiles = todas.filter(p => !VACIAS.has(p));
  // «novelas» también encuentra «novela»
  const palabras = (utiles.length ? utiles : todas).map(p => p.length > 3 ? p.replace(/s$/, '') : p);
  return lista.map(x => [puntos(q, palabras, campos(x)), x]).filter(r => r[0]).sort((a, b) => b[0] - a[0]).map(r => r[1]);
}
