/**
 * Renders the PWA icon set as PNGs from the same 16x16 emblem sprite the app
 * draws on screen, so the installed icon can never drift from the brand mark.
 *
 * Chrome will not offer "Install" unless the manifest carries a raster icon of
 * at least 192px, which is why these exist alongside the SVGs.
 *
 * Run with: pnpm --filter @tn-spider-tracker/web icons
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emblemCells, PIXEL, SPRITE_SIZE, type Cell } from '../src/lib/pixelArt';

// Takes the destination as an argument so the script works the same whether it
// runs from source or from a bundle written somewhere else.
const OUT_DIR =
  process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

type RGBA = [number, number, number, number];

function hexToRgba(hex: string): RGBA {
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
    for (let i = 0; i < 8; i++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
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
function encodePng(width: number, height: number, pixels: Uint8Array): Buffer {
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

interface IconSpec {
  file: string;
  size: number;
  /** Fraction of the canvas the sprite occupies; the rest is padding. */
  inset: number;
  background: string | null;
}

/**
 * Nearest-neighbour by construction: every sprite cell maps to a whole block
 * of output pixels, so the result stays hard-edged pixel art with no blur.
 */
function render({ size, inset, background }: IconSpec, cells: Cell[]): Buffer {
  const pixels = new Uint8Array(size * size * 4);

  if (background) {
    const [r, g, b, a] = hexToRgba(background);
    for (let i = 0; i < size * size; i++) {
      pixels.set([r, g, b, a], i * 4);
    }
  }

  // Snap the sprite block to whole pixels so no cell is a fraction wide.
  const cell = Math.max(1, Math.floor((size * inset) / SPRITE_SIZE));
  const drawn = cell * SPRITE_SIZE;
  const offset = Math.floor((size - drawn) / 2);

  for (const { x, y, fill } of cells) {
    const [r, g, b, a] = hexToRgba(fill);
    for (let dy = 0; dy < cell; dy++) {
      const py = offset + y * cell + dy;
      if (py < 0 || py >= size) continue;
      for (let dx = 0; dx < cell; dx++) {
        const px = offset + x * cell + dx;
        if (px < 0 || px >= size) continue;
        pixels.set([r, g, b, a], (py * size + px) * 4);
      }
    }
  }

  return encodePng(size, size, pixels);
}

const ICONS: IconSpec[] = [
  // Transparent, full-bleed: the launcher draws its own backdrop.
  { file: 'pwa-192x192.png', size: 192, inset: 1, background: null },
  { file: 'pwa-512x512.png', size: 512, inset: 1, background: null },
  // Maskable icons get cropped to a circle or squircle, so the mark is held
  // inside the 80% safe zone on an opaque plate.
  { file: 'pwa-maskable-192x192.png', size: 192, inset: 0.7, background: PIXEL.navy },
  { file: 'pwa-maskable-512x512.png', size: 512, inset: 0.7, background: PIXEL.navy },
  // iOS ignores transparency and does its own rounding.
  { file: 'apple-touch-icon.png', size: 180, inset: 0.84, background: PIXEL.navy },
  { file: 'favicon-32x32.png', size: 32, inset: 1, background: null },
];

mkdirSync(OUT_DIR, { recursive: true });

const cells = emblemCells();
for (const spec of ICONS) {
  const png = render(spec, cells);
  writeFileSync(join(OUT_DIR, spec.file), png);
  console.log(`${spec.file.padEnd(28)} ${spec.size}x${spec.size}  ${png.length} bytes`);
}
