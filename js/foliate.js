/* Abre EPUB, MOBI, AZW3 y FB2 con foliate-js (MIT, copia fijada en vendor/foliate) */
const isZip = async f => { const a = new Uint8Array(await f.slice(0, 4).arrayBuffer()); return a[0] === 0x50 && a[1] === 0x4b && a[2] === 0x03 && a[3] === 0x04; };
async function zipLoader(file) {
  const { configure, ZipReader, BlobReader, TextWriter, BlobWriter } = await import('../vendor/foliate/zip.js');
  configure({ useWebWorkers: false });
  const reader = new ZipReader(new BlobReader(file));
  const entries = await reader.getEntries();
  const map = new Map(entries.map(e => [e.filename, e]));
  const load = f => (name, ...a) => map.has(name) ? f(map.get(name), ...a) : null;
  return {
    entries,
    loadText: load(e => e.getData(new TextWriter())),
    loadBlob: load((e, type) => e.getData(new BlobWriter(type))),
    getSize: name => map.get(name)?.uncompressedSize ?? 0
  };
}
export async function makeBook(file) {
  const name = file.name.toLowerCase();
  if (await isZip(file)) {
    const loader = await zipLoader(file);
    if (name.endsWith('.fbz') || name.endsWith('.fb2.zip')) {
      const { makeFB2 } = await import('../vendor/foliate/fb2.js');
      const e = loader.entries.find(e => e.filename.endsWith('.fb2')) ?? loader.entries[0];
      return makeFB2(await loader.loadBlob(e.filename));
    }
    const { EPUB } = await import('../vendor/foliate/epub.js');
    const book = await new EPUB(loader).init();
    book.loadBlob = book.loadBlob || loader.loadBlob;
    return book;
  }
  const { isMOBI, MOBI } = await import('../vendor/foliate/mobi.js');
  if (await isMOBI(file)) {
    const fflate = await import('../vendor/foliate/fflate.js');
    return new MOBI({ unzlib: fflate.unzlibSync }).open(file);
  }
  if (name.endsWith('.fb2')) {
    const { makeFB2 } = await import('../vendor/foliate/fb2.js');
    return makeFB2(file);
  }
  throw new Error('Este formato de libro no es compatible');
}
