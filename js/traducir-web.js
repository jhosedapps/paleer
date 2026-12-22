/* Traductor que corre dentro del navegador (WebAssembly), para Firefox, Brave y otros
   sin traductor integrado. Usa Bergamot, el mismo motor de las traducciones de Firefox.
   El modelo (~36 MB) se baja de Pa'leer solo la primera vez que el lector lo pide y queda
   guardado; el texto nunca sale del dispositivo. */
const BASE = new URL('../vendor/bergamot/', import.meta.url);
const CACHE = 'paleer-traductor';
export const PARES = { en: 'enes' };
export const disponible = () => typeof WebAssembly === 'object' && typeof Worker === 'function';

async function bajar(par, alProgreso) {
  const man = await (await fetch(new URL(`modelos/${par}/manifest.json`, BASE))).json();
  const cache = await caches.open(CACHE);
  const total = Object.values(man.files).reduce((s, f) => s + f.size, 0);
  let listo = 0;
  const out = {};
  for (const [tipo, f] of Object.entries(man.files)) {
    const partes = [];
    for (const p of f.parts) {
      const url = new URL(`modelos/${par}/${p.path}`, BASE).href;
      let res = await cache.match(url);
      if (!res) {
        res = await fetch(url, { integrity: 'sha256-' + btoa(p.sha256.match(/\w{2}/g).map(h => String.fromCharCode(parseInt(h, 16))).join('')) });
        if (!res.ok) throw new Error('descarga');
        await cache.put(url, res.clone());
      }
      partes.push(await res.arrayBuffer());
      listo += p.size; alProgreso?.(listo / total);
    }
    const buf = new Uint8Array(f.size); let o = 0;
    for (const b of partes) { buf.set(new Uint8Array(b), o); o += b.byteLength; }
    out[tipo] = buf.buffer;
  }
  return out;
}
export async function yaBajado(de) {
  const par = PARES[de]; if (!par) return false;
  try {
    const man = await (await fetch(new URL(`modelos/${par}/manifest.json`, BASE))).json();
    const cache = await caches.open(CACHE);
    for (const f of Object.values(man.files)) for (const p of f.parts) if (!await cache.match(new URL(`modelos/${par}/${p.path}`, BASE).href)) return false;
    return true;
  } catch { return false; }
}

let traductor = null, progreso = null;
async function crear() {
  const { LatencyOptimisedTranslator, TranslatorBacking } = await import(new URL('translator.js', BASE).href);
  class Backing extends TranslatorBacking {
    async loadModelRegistery() { return Object.entries(PARES).map(([de, par]) => ({ from: de, to: 'es', files: { par } })); }
    async loadTranslationModel({ from, to }) {
      const b = await bajar(PARES[from], p => progreso?.(p));
      return { model: b.model, shortlist: b.lex, vocabs: [b.vocab], config: {} };
    }
  }
  return new LatencyOptimisedTranslator({ pivotLanguage: null, downloadTimeout: 0 }, new Backing({ pivotLanguage: null, downloadTimeout: 0 }));
}
export async function traducir(texto, de, alProgreso) {
  if (!PARES[de]) throw new Error('idioma');
  progreso = alProgreso;
  traductor ||= crear();
  const t = await traductor;
  const r = await t.translate({ from: de, to: 'es', text: texto, html: false });
  return r.target.text;
}
