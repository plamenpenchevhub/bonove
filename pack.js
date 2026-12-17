/* CSV опис и ZIP архив без външни библиотеки. CSV list and an uncompressed ZIP, no libraries. */
function csvCell(v) {
  v = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; // a spreadsheet must not run text as a formula
  return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
const toCsv = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(u) { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }

// files: [{name, data: Uint8Array}] -> array of byte chunks
function zip(files) {
  const enc = new TextEncoder(), out = [], dir = [];
  let at = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), n = f.data.length;
    const common = v => { v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(4, 0, true); v.setUint16(6, 0, true); v.setUint16(8, 0x21, true); v.setUint32(10, crc, true); v.setUint32(14, n, true); v.setUint32(18, n, true); v.setUint16(22, name.length, true); };
    const h = new Uint8Array(30), hv = new DataView(h.buffer);
    hv.setUint32(0, 0x04034b50, true); common(new DataView(h.buffer, 4));
    const c = new Uint8Array(46), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); common(new DataView(c.buffer, 6)); cv.setUint32(42, at, true);
    out.push(h, name, f.data); dir.push(c, name); at += 30 + name.length + n;
  }
  const size = dir.reduce((s, d) => s + d.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, size, true); ev.setUint32(16, at, true);
  return [...out, ...dir, e];
}

if (typeof module !== 'undefined') module.exports = { csvCell, toCsv, zip };
