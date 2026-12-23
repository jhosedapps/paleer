/* Almacenamiento local (IndexedDB). Los archivos propios nunca salen del dispositivo.
   items:  obras (cómic o libro, propias o del catálogo)
   blobs:  páginas de cómic, capítulos de libro, portadas y archivo original
   notas:  subrayados y notas de los libros                                    */
import { toast } from './util.js';

const mem = { items: new Map(), blobs: new Map(), notas: new Map() };
let useMem = false, dbp;

function idb() {
  if (!dbp) dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('paleer', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('items', { keyPath: 'id' });
        d.createObjectStore('blobs');
        const n = d.createObjectStore('notas', { keyPath: 'id' });
        n.createIndex('libro', 'libro');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbp;
}
async function run(store, mode, fn) {
  const d = await idb();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); let out;
    const q = fn(t.objectStore(store));
    if (q) q.onsuccess = () => { out = q.result; };
    t.oncomplete = () => res(out);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
function memMode() {
  if (!useMem) { useMem = true; toast('Este navegador no deja guardar: lo que abras dura hasta que cierres la página'); }
}

export const DB = {
  async items() { if (useMem) return [...mem.items.values()]; try { return (await run('items', 'readonly', s => s.getAll())) || []; } catch { memMode(); return []; } },
  async item(id) { if (useMem) return mem.items.get(id); try { return await run('items', 'readonly', s => s.get(id)); } catch { return mem.items.get(id); } },
  async put(x) { if (x.prueba) return; mem.items.set(x.id, x); if (useMem) return; try { await run('items', 'readwrite', s => s.put(x)); } catch (e) { if (e?.name === 'QuotaExceededError') throw e; memMode(); } },
  async del(id) { mem.items.delete(id); if (useMem) return; try { await run('items', 'readwrite', s => s.delete(id)); } catch {} },
  async putBlobs(list) {
    if (!useMem) { try { await run('blobs', 'readwrite', s => { list.forEach(([k, b]) => s.put(b, k)); }); return; } catch (e) { if (e?.name === 'QuotaExceededError') throw e; memMode(); } }
    list.forEach(([k, b]) => mem.blobs.set(k, b));
  },
  /* Vista previa de una historia sin publicar (js/escribir.js, js/revisar.js): los lectores la abren como cualquier obra,
     pero vive solo en memoria. Su ficha lleva `prueba: true` y no se guarda, y sus notas tampoco. */
  prestar(list) { list.forEach(([k, b]) => mem.blobs.set(k, b)); },
  devolver(prefix) { for (const k of [...mem.blobs.keys()]) if (k.startsWith(prefix)) mem.blobs.delete(k); },
  async blob(k) { if (mem.blobs.has(k)) return mem.blobs.get(k); if (useMem) return null; try { return await run('blobs', 'readonly', s => s.get(k)); } catch { return null; } },
  async delPrefix(prefix) {
    for (const k of [...mem.blobs.keys()]) if (k.startsWith(prefix)) mem.blobs.delete(k);
    if (useMem) return;
    try { await run('blobs', 'readwrite', s => s.delete(IDBKeyRange.bound(prefix, prefix + '\uffff'))); } catch {}
  },
  async notas(libro) {
    if (useMem) return [...mem.notas.values()].filter(n => n.libro === libro);
    try { return (await run('notas', 'readonly', s => s.index('libro').getAll(libro))) || []; } catch { return []; }
  },
  async todasNotas() {
    if (useMem) return [...mem.notas.values()];
    try { return (await run('notas', 'readonly', s => s.getAll())) || []; } catch { return []; }
  },
  async putNota(n) { if (n.libro === 'prueba') return; mem.notas.set(n.id, n); if (useMem) return; try { await run('notas', 'readwrite', s => s.put(n)); } catch {} },
  async delNota(id) { mem.notas.delete(id); if (useMem) return; try { await run('notas', 'readwrite', s => s.delete(id)); } catch {} },
  async borrarTodo() {
    mem.items.clear(); mem.blobs.clear(); mem.notas.clear();
    try { const d = await idb(); d.close(); } catch {}
    dbp = null;
    await new Promise(r => { const q = indexedDB.deleteDatabase('paleer'); q.onsuccess = q.onerror = q.onblocked = () => r(); });
  }
};

/* Pide al navegador que no borre los datos por falta de espacio */
export async function persistir() { try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch {} }
