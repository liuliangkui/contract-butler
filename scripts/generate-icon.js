/**
 * Generate a placeholder app icon for AI管家.
 *
 * Creates a 1024x1024 brand-blue PNG that electron-builder
 * will convert to ICNS for the macOS .app bundle.
 *
 * Usage: node scripts/generate-icon.js
 *
 * For a proper icon, replace assets/icon.png with a real 1024x1024 design.
 */

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const SIZE = 128; // 128x128 is sufficient for a placeholder
const R = 51, G = 112, B = 255; // brand blue #3370FF

const OUTPUT = path.resolve('assets/icon.png');

// ─── CRC32 ────────────────────────────────────────────────────────────────
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (crc >>> 0);
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crcInput = Buffer.concat([t, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput));
  return Buffer.concat([len, t, data, crcBuf]);
}

// ─── Build minimal PNG ────────────────────────────────────────────────────
const rawScanlines = [];
for (let y = 0; y < SIZE; y++) {
  rawScanlines.push(0); // filter byte: None
  for (let x = 0; x < SIZE; x++) {
    rawScanlines.push(R, G, B); // RGB pixel
  }
}
const rawData = Buffer.from(rawScanlines);
const compressed = zlib.deflateSync(rawData);

const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8;  // bit depth
ihdr[9] = 2;  // color type: RGB
ihdr[10] = 0; // compression
ihdr[11] = 0; // filter
ihdr[12] = 0; // interlace

const png = Buffer.concat([
  sig,
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', compressed),
  pngChunk('IEND', Buffer.alloc(0)),
]);

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, png);
console.log(`✅ Placeholder icon created: ${OUTPUT}`);
console.log(`   Size: ${SIZE}x${SIZE}, Color: #3370FF (brand blue)`);
console.log('');
console.log('For production: replace assets/icon.png with a real 1024x1024 icon.');
