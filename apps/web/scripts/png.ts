/**
 * Minimal PNG encoder for the pixel sprites. Keeps the icon pipeline free of
 * an image dependency, and renders cells as whole blocks so the output stays
 * hard-edged pixel art with no resampling blur.
 */
import { deflateSync } from 'node:zlib';
import { SPRITE_SIZE, type Cell } from '../src/lib/pixelArt';

export type RGBA = [number, number, number, number];

export function hexToRgba(hex: string): RGBA {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  ];
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Encodes straight RGBA pixels as a non-interlaced 8-bit PNG. */
export function encodePng(width: number, height: number, pixels: Uint8Array): Buffer {
  const stride = width * 4;
  // One filter byte (0 = None) per scanline, as the PNG spec requires.
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: truecolour with alpha
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Nearest-neighbour by construction: every sprite cell maps to a whole block
 * of output pixels. `inset` is the fraction of the canvas the sprite fills.
 */
export function encodeCellsPng(
  cells: Cell[],
  size: number,
  background: string | null = null,
  inset = 1,
  grid: number = SPRITE_SIZE
): Buffer {
  const pixels = new Uint8Array(size * size * 4);

  if (background) {
    const rgba = hexToRgba(background);
    for (let i = 0; i < size * size; i++) pixels.set(rgba, i * 4);
  }

  // Snap to whole pixels so no cell is a fraction wide.
  const cell = Math.max(1, Math.floor((size * inset) / grid));
  const offset = Math.floor((size - cell * grid) / 2);

  for (const { x, y, fill } of cells) {
    const rgba = hexToRgba(fill);
    for (let dy = 0; dy < cell; dy++) {
      const py = offset + y * cell + dy;
      if (py < 0 || py >= size) continue;
      for (let dx = 0; dx < cell; dx++) {
        const px = offset + x * cell + dx;
        if (px < 0 || px >= size) continue;
        pixels.set(rgba, (py * size + px) * 4);
      }
    }
  }

  return encodePng(size, size, pixels);
}
