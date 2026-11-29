/**
 * Renders the PWA icon set as PNGs from the same emblem sprite the app draws
 * on screen, so the installed icon can never drift from the brand mark.
 *
 * Chrome will not offer "Install" unless the manifest carries a raster icon of
 * at least 192px, which is why these exist alongside the SVGs.
 *
 * Run with: pnpm --filter @tn-spider-tracker/web icons
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emblemCells, PIXEL } from '../src/lib/pixelArt';
import { encodeCellsPng } from './png';

// Takes the destination as an argument so the script works the same whether it
// runs from source or from a bundle written somewhere else.
const OUT_DIR =
  process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

interface IconSpec {
  file: string;
  size: number;
  /** Fraction of the canvas the sprite occupies; the rest is padding. */
  inset: number;
  background: string | null;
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
  const png = encodeCellsPng(cells, spec.size, spec.background, spec.inset);
  writeFileSync(join(OUT_DIR, spec.file), png);
  console.log(`${spec.file.padEnd(28)} ${spec.size}x${spec.size}  ${png.length} bytes`);
}
