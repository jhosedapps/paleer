/* El texto que escribe un creador. Se guarda tal como lo escribe, con dos marcas (*cursiva* y **negrita**), y se vuelve
   HTML solo al mostrarlo. Todo lo demás se escapa: una historia no puede meter código en la app. */
import { JSZipLib, textoDeLibro } from './importar.js';

const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const marcas = s => esc(s).replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '<strong>$1</strong>').replace(/\*(?=[^\s*])([^*]*[^\s*])\*/g, '<em>$1</em>');
const PAUSA = /^(\*\s*){3,}$|^-{3,}$/;

/* Cada renglón es un párrafo, así se escribe en un celular. «* * *» separa escenas y «# » es un subtítulo. */
export const aHtml = texto => String(texto || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  .map(l => PAUSA.test(l) ? '<p style="text-align:center">* * *</p>' : /^#+\s+\S/.test(l) ? `<h3>${marcas(l.replace(/^#+\s+/, ''))}</h3>` : `<p>${marcas(l)}</p>`).join('');
export const palabras = texto => (String(texto || '').match(/\S+/g) || []).length;

/* De un libro ya leído (HTML limpio de importar.js) al texto con marcas */
function aTexto(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const linea = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return c.data.replace(/\s+/g, ' ');
    const t = c.localName, d = linea(c), m = t === 'em' ? '*' : t === 'strong' ? '**' : '';
    return t === 'br' ? '\n' : m && d.trim() ? d.replace(/^(\s*)([^]*?)(\s*)$/, `$1${m}$2${m}$3`) : d;
  }).join('');
  return [...doc.body.children].map(e => (e.localName === 'h3' ? '# ' : '') + linea(e).trim()).filter(x => x && x !== '#').join('\n\n');
}

/* Word (.docx): un ZIP con el texto en word/document.xml */
const TITULO = /^(cap[ií]tulo|parte|pr[oó]logo|ep[ií]logo|acto|episodio)(\s|\d|$)/i;
async function docx(file) {
  const z = await (await JSZipLib()).loadAsync(file), x = z.file('word/document.xml');
  if (!x) throw new Error('Ese archivo de Word no se pudo leer');
  const doc = new DOMParser().parseFromString(await x.async('string'), 'application/xml');
  const hijo = (e, n) => [...e?.children || []].find(c => c.localName === n), activo = e => e && !/^(0|false|none)$/.test(e.getAttribute('w:val') || '');
  const parrafos = [...doc.getElementsByTagName('w:p')].map(p => {
    const estilo = hijo(hijo(p, 'pPr'), 'pStyle')?.getAttribute('w:val') || '';
    const trozos = [];
    for (const r of p.getElementsByTagName('w:r')) {
      const pr = hijo(r, 'rPr'), m = activo(hijo(pr, 'b')) ? '**' : activo(hijo(pr, 'i')) ? '*' : '';
      const t = [...r.children].map(c => c.localName === 't' ? c.textContent : c.localName === 'tab' ? ' ' : c.localName === 'br' && c.getAttribute('w:type') !== 'page' ? '\n' : '').join('');
      if (!t) continue;
      const u = trozos.at(-1); if (u && u.m === m) u.t += t; else trozos.push({ t, m });
    }
    const plano = trozos.map(x => x.t).join('').trim();
    return { plano, titulo: /^(heading|t[ií]?tulo|ttulo)\s*[1-3]?$/i.test(estilo) || plano.length < 80 && TITULO.test(plano),
      t: trozos.map(({ t, m }) => m && t.trim() ? t.replace(/^(\s*)([^]*?)(\s*)$/, `$1${m}$2${m}$3`) : t).join('').trim() };
  }).filter(p => p.plano);
  const caps = [];
  for (const p of parrafos) {
    if (p.titulo) { caps.push({ t: p.plano.replace(/\s+/g, ' ').slice(0, 120), l: [] }); continue; }
    if (!caps.length) caps.push({ t: '', l: [] });
    caps.at(-1).l.push(p.t);
  }
  return caps.map(c => ({ t: c.t, texto: c.l.join('\n\n') }));
}

export const ACEPTA_TEXTO = '.docx,.txt,.epub,.pdf,.mobi,.azw3,.fb2,text/plain,application/pdf,application/epub+zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/* Archivo → capítulos {t, texto}. No guarda nada en la biblioteca. */
export async function deArchivo(file, prog) {
  if (/\.(doc|odt|rtf)$/i.test(file.name)) throw new Error('Guarda ese archivo como .docx o PDF y vuelve a intentarlo');
  const caps = /\.docx$/i.test(file.name) ? await docx(file) : (await textoDeLibro(file, prog)).map(c => ({ t: c.t, texto: aTexto(c.h) }));
  return caps.filter(c => c.texto.trim());
}
