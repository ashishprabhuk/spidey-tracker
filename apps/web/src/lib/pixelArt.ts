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

export const SPIDER_GLYPH = GLYPHS.OTHER;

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
  const c = (SPRITE_SIZE - 1) / 2;

  for (let y = 0; y < SPRITE_SIZE; y++) {
    for (let x = 0; x < SPRITE_SIZE; x++) {
      const dx = x - c;
      const dy = y - c;
      const d = Math.sqrt(dx * dx + dy * dy);

      if (d > 8.0) continue;

      if (d > 6.2) {
        cells.push({ x, y, fill: outline });
      } else if (d > 4.5 && dx + dy < -3.5) {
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
  return [...circleCells(body, accent, PIXEL.ink), ...glyphCells(SPIDER_GLYPH, PIXEL.ink)];
}

export function emblemSvg(size = 28, body = PIXEL.red, accent = PIXEL.coral): string {
  const cells = emblemCells(body, accent);
  return [
    `<svg class="pixel-art" xmlns="http://www.w3.org/2000/svg"`,
    ` width="${size}" height="${size}" viewBox="0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}"`,
    ` shape-rendering="crispEdges" aria-hidden="true">`,
    cellsToRects(cells),
    `</svg>`,
  ].join('');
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
