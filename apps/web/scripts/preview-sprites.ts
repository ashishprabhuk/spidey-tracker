/** Renders sprites to PNGs so the artwork can be eyeballed without the app. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  emblemCells,
  closeIconCells,
  pinCells,
  markerSpriteCells,

  PIXEL,
} from '../src/lib/pixelArt';
import { encodeCellsPng } from './png';

const OUT = process.argv[2] ?? '.';

const shots: [string, Buffer][] = [
  ['preview-emblem.png', encodeCellsPng(emblemCells(), 264, PIXEL.navy, 1)],
  [
    'preview-emblem-green.png',
    encodeCellsPng(emblemCells(PIXEL.green, PIXEL.mint), 264, PIXEL.navy, 1),
  ],
  ['preview-close.png', encodeCellsPng(closeIconCells(PIXEL.cream), 256, PIXEL.red)],
  ['preview-pin.png', encodeCellsPng(pinCells(PIXEL.red), 256, PIXEL.map)],
  [
    'preview-marker.png',
    encodeCellsPng(
      markerSpriteCells({ categoryId: 'OTHER', body: PIXEL.red, highlight: PIXEL.coral }),
      256,
      PIXEL.map
    ),
  ],
];

for (const [name, png] of shots) writeFileSync(join(OUT, name), png);
console.log('wrote', shots.length, 'sprite previews to', OUT);
