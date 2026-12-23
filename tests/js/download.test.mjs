// Files made for downloads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { blocksOf, makeDocx, makeEpub } from '../../site/assets/js/download.js';
import { crc32, zip } from '../../site/assets/js/zip.js';

const g = {
  id: 'demo', name_sa: 'ग्रन्थः', source_sa: 'आकरः, CC BY-SA', nodes: [{ path: ['अ१', 'सू१'] }, { path: ['अ१', 'सू२'] }, { path: ['अ२'] }],
};
const mula = { heading: 'मूलम्', rows: [[0, 'क[^1] <ख>\nग\n\nघ', ['टि & णी']], [2, 'ङ']] };
const tika = { heading: 'टीका', rows: [[0, 'व्याख्या']] };

/** Reads back what was written, from the list at the end of the file. */
async function unzip(blob) {
  const b = Buffer.from(await blob.arrayBuffer());
  const out = {};
  let at = b.readUInt32LE(b.length - 6);
  for (let n = b.readUInt16LE(b.length - 12); n > 0; n -= 1) {
    const [method, crc, size, len, local] = [b.readUInt16LE(at + 10), b.readUInt32LE(at + 16), b.readUInt32LE(at + 20), b.readUInt16LE(at + 28), b.readUInt32LE(at + 42)];
    const start = local + 30 + b.readUInt16LE(local + 26);
    const data = b.subarray(start, start + size);
    const raw = method ? inflateRawSync(data) : data;
    assert.equal(crc32(raw), crc);
    out[b.toString('utf8', at + 46, at + 46 + len)] = raw.toString('utf8');
    at += 46 + len;
  }
  return out;
}

test('only the chosen parts, each heading once, in the order of the text', () => {
  const heads = (parts) => blocksOf(g, parts).filter((b) => b.kind === 'h').map((b) => `${b.level} ${b.text}`);
  assert.deepEqual(heads([mula]), ['1 अ१', '2 सू१', '1 अ२']);
  assert.deepEqual(heads([mula, tika]), ['1 अ१', '2 सू१', '3 मूलम्', '3 टीका', '1 अ२', '2 मूलम्']);
  assert.ok(!JSON.stringify(blocksOf(g, [mula])).includes('व्याख्या'));
});

test('a ZIP file can be read back', async () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const files = await unzip(await zip([['a', 'अ', { store: true }], ['b/c', 'x'.repeat(5000)]], 'x'));
  assert.deepEqual(Object.keys(files), ['a', 'b/c']);
  assert.equal(files['b/c'].length, 5000);
});

test('EPUB and Word files hold the text, its notes, its source and licence', async () => {
  const how = { lang: 'sa', show: (s) => s, sourceTitle: 'आकरः' };
  const epub = await unzip(await makeEpub(g, blocksOf(g, [mula]), how));
  assert.equal(Object.keys(epub)[0], 'mimetype');
  assert.match(epub['OEBPS/c1.xhtml'], /<p>क<sup>१<\/sup> &lt;ख&gt;<br\/>ग<\/p>/);
  assert.match(epub['OEBPS/source.xhtml'], /CC BY-SA/);
  const docx = await unzip(await makeDocx(g, blocksOf(g, [mula]), how));
  assert.match(docx['word/document.xml'], /Heading2.*सू१/s);
  assert.match(docx['word/document.xml'], /टि &amp; णी.*CC BY-SA/s);
});
