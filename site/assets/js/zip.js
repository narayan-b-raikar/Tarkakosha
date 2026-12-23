// A small ZIP writer: EPUB and Word files are ZIP files.
const enc = new TextEncoder();

let table;
export function crc32(bytes) {
  table ||= Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  let c = 0xffffffff;
  for (const b of bytes) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** files: [[name, text, { store }]]; the first file of an EPUB must be stored. */
export async function zip(files, type) {
  const out = [];
  const central = [];
  let at = 0;
  for (const [name, text, { store = false } = {}] of files) {
    const raw = enc.encode(text);
    const data = store || typeof CompressionStream === 'undefined' ? raw : await deflate(raw);
    const id = enc.encode(name);
    const common = [
      [20, 2], [0x0800, 2], [data === raw ? 0 : 8, 2], [0, 2], [0x21, 2], [crc32(raw), 4], [data.length, 4], [raw.length, 4], [id.length, 2], [0, 2]];
    const local = fields([[0x04034b50, 4], ...common]);
    out.push(local, id, data);
    central.push(fields([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), id);
    at += local.length + id.length + data.length;
  }
  const size = central.reduce((n, x) => n + x.length, 0);
  const end = fields([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]]);
  return new Blob([...out, ...central, end], { type });
}

function fields(list) {
  const bytes = new Uint8Array(list.reduce((n, [, w]) => n + w, 0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (const [v, w] of list) {
    if (w === 2) view.setUint16(at, v, true); else view.setUint32(at, v, true);
    at += w;
  }
  return bytes;
}
