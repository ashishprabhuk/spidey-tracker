/**
 * Original pixel-art sprite system.
 *
 * Sprites are authored as 16x16 character grids and rendered as SVG rects with
 * crisp edges, so they stay sharp at any size without shipping raster assets.
 * All artwork here is drawn from scratch for this project.
 */

export const SPRITE_SIZE = 16;

export const PIXEL = {
  void: '#050B1B',
  map: '#10265A',
  navy: '#173C78',
  blue: '#247DD8',
  cyan: '#49C7F2',
  ice: '#8BE5F5',
  green: '#58B77B',
  mint: '#9AD5A3',
  red: '#F04E49',
  coral: '#FFC4BE',
  orange: '#FFAC43',
  cream: '#FFF1CF',
  ink: '#171914',
} as const;

/** 'X' marks an inked pixel; any other character is empty. */
type Glyph = string[];

/**
 * Category glyphs. Deliberately bold and low-detail so they stay legible
 * inside a 16px marker at low zoom.
 */
const GLYPHS: Record<string, Glyph> = {
  // Queue of stopped vehicles.
  TRAFFIC_CONGESTION: [
    '................',
    '................',
    '................',
    '................',
    '....XXXXXXXX....',
    '....X......X....',
    '................',
    '....XXXXXXXX....',
    '....X......X....',
    '................',
    '....XXXXXXXX....',
    '....X......X....',
    '................',
    '................',
    '................',
    '................',
  ],
  // Octagonal stop sign.
  POLICE_CHECKPOINT: [
    '................',
    '................',
    '................',
    '......XXXX......',
    '.....XXXXXX.....',
    '....XXXXXXXX....',
    '....XXXXXXXX....',
    '....XX....XX....',
    '....XX....XX....',
    '....XXXXXXXX....',
    '....XXXXXXXX....',
    '.....XXXXXX.....',
    '......XXXX......',
    '................',
    '................',
    '................',
  ],
  // Impact burst.
  ROAD_ACCIDENT: [
    '................',
    '................',
    '................',
    '...X..X..X..X...',
    '....X.X..X.X....',
    '.....XXXXXX.....',
    '..XXXXXXXXXXXX..',
    '.....XXXXXX.....',
    '.....XXXXXX.....',
    '..XXXXXXXXXXXX..',
    '.....XXXXXX.....',
    '....X.X..X.X....',
    '...X..X..X..X...',
    '................',
    '................',
    '................',
  ],
  // Barricade with diagonal stripes.
  ROAD_CLOSURE: [
    '................',
    '................',
    '................',
    '...XXXXXXXXXX...',
    '...X..XX..XX.X..',
    '...X.XX..XX..X..',
    '...XXX..XX..XX..',
    '...XXXXXXXXXX...',
    '................',
    '......X..X......',
    '......X..X......',
    '......X..X......',
    '....XXXXXXXX....',
    '................',
    '................',
    '................',
  ],
  // Warning triangle.
  ROAD_HAZARD: [
    '................',
    '................',
    '................',
    '.......XX.......',
    '......XXXX......',
    '......XXXX......',
    '.....XX..XX.....',
    '.....XX..XX.....',
    '....XX.XX.XX....',
    '....XX.XX.XX....',
    '...XX......XX...',
    '...XXXXXXXXXX...',
    '..XXXXXXXXXXXX..',
    '................',
    '................',
    '................',
  ],
  // Water waves.
  WATERLOGGING: [
    '................',
    '................',
    '................',
    '................',
    '..XX..XXXX..XX..',
    '.X..XX....XX..X.',
    '................',
    '..XX..XXXX..XX..',
    '.X..XX....XX..X.',
    '................',
    '..XX..XXXX..XX..',
    '.X..XX....XX..X.',
    '................',
    '................',
    '................',
    '................',
  ],
  // Crowd of figures.
  PUBLIC_EVENT: [
    '................',
    '................',
    '................',
    '...XX......XX...',
    '...XX......XX...',
    '.......XX.......',
    '..XXXX.XX.XXXX..',
    '..XXXX....XXXX..',
    '..XXXXXXXXXXXX..',
    '..XX.XXXXXX.XX..',
    '.....XXXXXX.....',
    '.....XX..XX.....',
    '.....XX..XX.....',
    '................',
    '................',
    '................',
  ],
  // Generic spider, the product motif.
  // Spider, doubling as the brand emblem. Kept deliberately thin-legged: at
  // 16px inside the circular token, a chunkier body merges with the rim and
  // the whole mark reads as a blob.
  OTHER: [
    '................',
    '................',
    '.....X....X.....',
    '..X...X..X...X..',
    '...X..X..X..X...',
    '....X.XXXX.X....',
    '.....XXXXXX.....',
    '..XXXXXXXXXXXX..',
    '.....XXXXXX.....',
    '....X.XXXX.X....',
    '...X..X..X..X...',
    '..X...X..X...X..',
    '.....X....X.....',
    '................',
    '................',
    '................',
  ],
};


function glyphFor(categoryId: string): Glyph {
  return GLYPHS[categoryId] ?? GLYPHS.OTHER;
}

export interface Cell {
  x: number;
  y: number;
  fill: string;
}

/**
 * Builds the circular token: thick ink outline, flat body, and a highlight
 * along the upper-left arc. Computed rather than hand-plotted so the circle
 * stays perfectly symmetrical.
 */
function circleCells(body: string, highlight: string, outline: string): Cell[] {
  const cells: Cell[] = [];
  const grid = SPRITE_SIZE;
  const c = (grid - 1) / 2;
  const rOuter = grid / 2;
  const rInner = rOuter * 0.775;
  const rHighlight = rOuter * 0.5625;

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const dx = x - c;
      const dy = y - c;
      const d = Math.sqrt(dx * dx + dy * dy);

      if (d > rOuter) continue;

      if (d > rInner) {
        cells.push({ x, y, fill: outline });
      } else if (d > rHighlight && dx + dy < -rOuter * 0.4375) {
        cells.push({ x, y, fill: highlight });
      } else {
        cells.push({ x, y, fill: body });
      }
    }
  }

  return cells;
}

function glyphCells(glyph: Glyph, fill: string): Cell[] {
  const cells: Cell[] = [];
  glyph.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === 'X') cells.push({ x, y, fill });
    }
  });
  return cells;
}

/**
 * Grows a one-cell ink border around a glyph, so a flat shape keeps its edge
 * against whatever is behind it. Computed from the glyph rather than drawn by
 * hand, so editing the artwork cannot leave a stale outline behind.
 */
function outlineCells(glyph: Glyph, fill: string): Cell[] {
  const filled = new Set<string>();
  glyph.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === 'X') filled.add(`${x},${y}`);
  });

  const cells: Cell[] = [];
  const seen = new Set<string>();
  for (const key of filled) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      const nk = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= SPRITE_SIZE || ny >= SPRITE_SIZE) continue;
      if (filled.has(nk) || seen.has(nk)) continue;
      seen.add(nk);
      cells.push({ x: nx, y: ny, fill });
    }
  }
  return cells;
}

/** Wraps cells in the standard crisp-edged sprite SVG. */
function spriteSvg(cells: Cell[], size: number): string {
  return [
    `<svg class="pixel-art" xmlns="http://www.w3.org/2000/svg"`,
    ` width="${size}" height="${size}" viewBox="0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}"`,
    ` shape-rendering="crispEdges" aria-hidden="true">`,
    cellsToRects(cells),
    `</svg>`,
  ].join('');
}

function cellsToRects(cells: Cell[]): string {
  return cells
    .map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="${cell.fill}"/>`)
    .join('');
}

export interface MarkerSpriteOptions {
  categoryId: string;
  /** Body colour; encodes report state, not category. */
  body: string;
  highlight: string;
  /** Thicker cream outline marks the selected marker. */
  selected?: boolean;
  size?: number;
}

/** Returns a standalone SVG string, for MapLibre markers built from raw HTML. */
export function markerSpriteSvg({
  categoryId,
  body,
  highlight,
  selected = false,
  size = 34,
}: MarkerSpriteOptions): string {
  const outline = selected ? PIXEL.cream : PIXEL.ink;
  const cells = [
    ...circleCells(body, highlight, outline),
    ...glyphCells(glyphFor(categoryId), PIXEL.ink),
  ];

  return [
    `<svg class="pixel-art" xmlns="http://www.w3.org/2000/svg"`,
    ` width="${size}" height="${size}" viewBox="0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}"`,
    ` shape-rendering="crispEdges" aria-hidden="true">`,
    cellsToRects(cells),
    `</svg>`,
  ].join('');
}

/** Cell data for the React sprite component. */
export function markerSpriteCells(options: Omit<MarkerSpriteOptions, 'size'>): Cell[] {
  const outline = options.selected ? PIXEL.cream : PIXEL.ink;
  return [
    ...circleCells(options.body, options.highlight, outline),
    ...glyphCells(glyphFor(options.categoryId), PIXEL.ink),
  ];
}

/** Standalone glyph cells, for legends and category pickers. */
export function glyphOnlyCells(categoryId: string, fill: string): Cell[] {
  return glyphCells(glyphFor(categoryId), fill);
}

/**
 * The product emblem: a spider inside a rounded badge. Original artwork — it
 * deliberately avoids any masked-character likeness.
 */
export function emblemCells(body = PIXEL.red, accent = PIXEL.coral): Cell[] {
  return [...circleCells(body, accent, PIXEL.ink), ...glyphCells(GLYPHS.OTHER, PIXEL.ink)];
}

export function emblemSvg(size = 28, body = PIXEL.red, accent = PIXEL.coral): string {
  return spriteSvg(emblemCells(body, accent), size);
}

/**
 * Pixelated red round close 'X' button token with white cross and dark bevel,
 * matching the custom emblem art.
 */
const CLOSE_ROWS: string[] = [
  '..........########..........',
  '.......###RRRRRRRR###.......',
  '......#DDDRRRRRRRRRRR#......',
  '.....#DDRRRRRRRRRRRRRR#.....',
  '....#DDRRRRRRRRRRRRRRRR#....',
  '...#DDRRRRRRRRRRRRRRRRRR#...',
  '..#DDRRRRWRRRRRRRRRRWRRRR#..',
  '..#DDRRRWWWRRRRRRRRWWWRRR#..',
  '.#DDRRRWWWWWRRRRRRWWWWWRRR#.',
  '.#DDRRRRWWWWWRRRRWWWWWRRRR#.',
  '#DDRRRRRRWWWWWRRWWWWWRRRRRR#',
  '#DDRRRRRRRWWWWWWWWWWRRRRRRR#',
  '#DDRRRRRRRRWWWWWWWWRRRRRRRR#',
  '#DDRRRRRRRRRWWWWWWRRRRRRRRR#',
  '#DDRRRRRRRRRWWWWWWRRRRRRRRR#',
  '#DDRRRRRRRRWWWWWWWWRRRRRRRR#',
  '#DDRRRRRRRWWWWWWWWWWRRRRRRR#',
  '#DDRRRRRRWWWWWRRWWWWWRRRRRR#',
  '.#DDRRRRWWWWWRRRRWWWWWRRRR#.',
  '.#DDRRRWWWWWRRRRRRWWWWWRRR#.',
  '..#DDRRRWWWRRRRRRRRWWWRRR#..',
  '..#DDRRRRWRRRRRRRRRRWRRRR#..',
  '...#DDRRRRRRRRRRRRRRRRRR#...',
  '....#DDRRRRRRRRRRRRRRRR#....',
  '.....#DDRRRRRRRRRRRRRR#.....',
  '......#DDDRRRRRRRRRRR#......',
  '.......###DDDDDDDD###.......',
  '..........########..........',
];

export function closeButtonCells(): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < CLOSE_ROWS.length; y++) {
    const row = CLOSE_ROWS[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      let fill: string = PIXEL.ink;
      if (ch === 'R') fill = '#EB2731';
      else if (ch === 'D') fill = '#BA121E';
      else if (ch === 'W') fill = '#FFFFFF';
      cells.push({ x, y, fill });
    }
  }
  return cells;
}

export function closeIconSvg(size = 28): string {
  const cells = closeButtonCells();
  return [
    `<svg class="pixel-art" xmlns="http://www.w3.org/2000/svg"`,
    ` width="${size}" height="${size}" viewBox="0 0 28 28"`,
    ` shape-rendering="crispEdges" aria-hidden="true">`,
    cellsToRects(cells),
    `</svg>`,
  ].join('');
}

export function closeIconCells(): Cell[] {
  return closeButtonCells();
}

/**
 * Location pin: a hollow-centred teardrop. Used for the spot being chosen for
 * a report, where "this exact point" is the whole message — map markers stay
 * circular tokens because they carry a category glyph inside.
 */
// Rows 0 and 15 stay empty so the computed ink outline has somewhere to go
// instead of being clipped at the sprite's edge.
const PIN_GLYPH: Glyph = [
  '................',
  '......XXXX......',
  '....XXXXXXXX....',
  '...XXXXXXXXXX...',
  '..XXXX....XXXX..',
  '..XXX......XXX..',
  '.XXX........XXX.',
  '.XXX........XXX.',
  '..XXX......XXX..',
  '..XXXX....XXXX..',
  '...XXXXXXXXXX...',
  '....XXXXXXXX....',
  '.....XXXXXX.....',
  '......XXXX......',
  '.......XX.......',
  '................',
];

/** Outline cells sit behind the body so the pin stays legible on any map. */
export function pinCells(body = PIXEL.red): Cell[] {
  return [...outlineCells(PIN_GLYPH, PIXEL.ink), ...glyphCells(PIN_GLYPH, body)];
}

export function pinSvg(size = 30, body = PIXEL.red): string {
  return spriteSvg(pinCells(body), size);
}

/** Pulsing ring drawn under a brand-new marker. */
export function userDotSvg(size = 22): string {
  const cells = circleCells(PIXEL.ice, PIXEL.cream, PIXEL.ink);
  return [
    `<svg class="pixel-art" xmlns="http://www.w3.org/2000/svg"`,
    ` width="${size}" height="${size}" viewBox="0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}"`,
    ` shape-rendering="crispEdges" aria-hidden="true">`,
    cellsToRects(cells),
    `</svg>`,
  ].join('');
}
