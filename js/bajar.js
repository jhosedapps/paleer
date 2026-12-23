/* Baja las páginas de un episodio aguantando una señal mala: si una falla o se queda pegada, se intenta
   otra vez sola. Lo que ya bajó se conserva, para que «Reintentar» siga donde iba. */
const A_LA_VEZ = 5;
const PAUSAS = [1000, 2500, 5000];  // espera antes de cada nuevo intento
const QUIETA = 12000;               // sin que llegue nada de ninguna página: la señal se cayó
const PEGADA = 40000;               // esta página no recibe nada, aunque las demás sí
const guardadas = new Map();        // id del episodio → páginas que ya bajaron
let pulso = 0;                      // última vez que llegó algo, de cualquier página

const esperar = (ms, señal) => new Promise((res, rej) => {
  const fuera = () => { clearTimeout(t); rej(new Error('red')); };
  const t = setTimeout(() => { señal.removeEventListener('abort', fuera); res(); }, ms);
  if (señal.aborted) fuera(); else señal.addEventListener('abort', fuera, { once: true });
});

async function pagina(url, señal, headers) {
  const corte = new AbortController(), cortar = () => corte.abort();
  let mio = pulso = Date.now();
  const llego = () => { mio = pulso = Date.now(); };
  const reloj = setInterval(() => { const ya = Date.now(); if (ya - pulso > QUIETA || ya - mio > PEGADA) cortar(); }, 1000);
  señal.addEventListener('abort', cortar);
  try {
    if (señal.aborted) throw new Error('red');
    const r = await fetch(url, { signal: corte.signal, headers });
    if (!r.ok) throw Object.assign(new Error('red'), { definitivo: r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429 });
    llego();
    const partes = [], lector = r.body.getReader();
    for (let x; !(x = await lector.read()).done;) { partes.push(x.value); llego(); }
    return new Blob(partes, { type: r.headers.get('content-type') || '' });
  } finally { clearInterval(reloj); señal.removeEventListener('abort', cortar); }
}

/* Una página, con sus reintentos. alFallar() se llama antes de cada nuevo intento. */
export async function bajarPagina(url, { señal = new AbortController().signal, alFallar, cabeceras } = {}) {
  for (let n = 0; ; n++) {
    try { return await pagina(url, señal, cabeceras || undefined); }
    catch (e) {
      if (e.definitivo || n >= PAUSAS.length || señal.aborted) throw e;
      alFallar?.();
      await esperar(PAUSAS[n], señal);
    }
  }
}
/* avisar(fracción, reintentando). Lanza un error solo cuando una página falló en todos los intentos. */
export async function bajarPaginas(id, urls, avisar, cabeceras) {
  const blobs = guardadas.get(id) || []; guardadas.set(id, blobs);
  const todo = new AbortController(), fallando = new Set();
  const contar = () => avisar(blobs.filter(Boolean).length / urls.length, fallando.size > 0);
  const faltan = urls.map((_, k) => k).filter(k => !blobs[k]);
  contar();
  const obrero = async () => {
    for (let k; (k = faltan.shift()) !== undefined;) {
      blobs[k] = await bajarPagina(urls[k], { cabeceras, señal: todo.signal, alFallar: () => { fallando.add(k); contar(); } });
      fallando.delete(k); contar();
    }
  };
  try { await Promise.all(Array.from({ length: A_LA_VEZ }, obrero)); }
  catch (e) { todo.abort(); throw e; }
  return blobs;
}
export const soltarPaginas = id => guardadas.delete(id);
