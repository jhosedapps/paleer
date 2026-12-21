/* Leer el texto de una página de cómic (OCR), en el dispositivo.
   - App de Android: ML Kit (latino, japonés, coreano y chino).
   - Web: Tesseract.js copiado en vendor/tesseract (solo inglés por ahora). */
const C = window.Capacitor, P = C?.isNativePlatform?.() ? C.Plugins : null;
const SCRIPT = { ja: 'JAPANESE', ko: 'KOREAN', zh: 'CHINESE' };

export function motor() { return P?.TextRecognition && P?.Filesystem ? 'android' : (typeof WebAssembly === 'object' ? 'web' : null); }
export function idiomas() {
  return motor() === 'android' ? ['en', 'ja', 'ko', 'zh', 'pt', 'fr', 'it', 'de'] : ['en'];
}

const b64 = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = mal; r.readAsDataURL(blob); });

let worker = null;
/* Devuelve bloques {x, y, w, h, texto} en píxeles de la imagen original. */
export async function leer(blob, idioma, alProgreso) {
  if (motor() === 'android') {
    const { uri } = await P.Filesystem.writeFile({ path: 'paleer-ocr.jpg', data: await b64(blob), directory: 'CACHE' });
    const r = await P.TextRecognition.processImage({ path: uri, script: SCRIPT[idioma] || 'LATIN' });
    return (r.blocks || []).map(b => ({ x: b.boundingBox.left, y: b.boundingBox.top, w: b.boundingBox.right - b.boundingBox.left, h: b.boundingBox.bottom - b.boundingBox.top, texto: (b.lines || []).map(l => l.text).join(' ') || b.text }));
  }
  if (!worker) {
    const m = await import('../vendor/tesseract/tesseract.esm.min.js'); const createWorker = m.createWorker || m.default?.createWorker;
    const base = new URL('../vendor/tesseract/', import.meta.url).href;
    worker = await createWorker('eng', 1, {
      workerPath: base + 'worker.min.js', corePath: base, langPath: base + 'lang', workerBlobURL: false,
      logger: m => m.status === 'loading language traineddata' || m.status === 'recognizing text' ? alProgreso?.(m.status, m.progress) : null
    });
  }
  const { data } = await worker.recognize(blob, {}, { blocks: true });
  // Tesseract junta globos cercanos en un solo bloque: se reagrupan las líneas por cercanía.
  const lineas = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const texto = l.text.replace(/\s+/g, ' ').trim();
    if (texto.length >= 2 && l.confidence >= 40) lineas.push({ x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1, texto });
  }
  const grupos = [];
  for (const l of lineas) {
    const alto = l.y1 - l.y0;
    const g = grupos.find(g => l.y0 - g.y1 < alto * 0.9 && l.y0 >= g.y0 && Math.min(l.x1, g.x1) - Math.max(l.x0, g.x0) > -alto);
    if (g) { g.x0 = Math.min(g.x0, l.x0); g.x1 = Math.max(g.x1, l.x1); g.y1 = Math.max(g.y1, l.y1); g.texto += ' ' + l.texto; }
    else grupos.push({ ...l });
  }
  const out = grupos.map(g => ({ x: g.x0, y: g.y0, w: g.x1 - g.x0, h: g.y1 - g.y0, texto: g.texto }));
  return out;
}
