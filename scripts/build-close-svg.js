const fs = require('fs');
const path = require('path');

// 28x28 pixel grid representation
// '.' = transparent
// '#' = black outline (#000000)
// 'R' = red face (#EB2731)
// 'D' = dark red bevel (#BA121E)
// 'W' = white cross (#FFFFFF)

const ROWS = [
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
  '..........########..........'
];

let rects = [];
for (let y = 0; y < ROWS.length; y++) {
  const row = ROWS[y];
  for (let x = 0; x < row.length; x++) {
    const ch = row[x];
    if (ch === '.') continue;
    let fill = '#000000';
    if (ch === 'R') fill = '#EB2731';
    else if (ch === 'D') fill = '#BA121E';
    else if (ch === 'W') fill = '#FFFFFF';
    rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28" shape-rendering="crispEdges">
${rects.join('\n')}
</svg>`;

const outPath = path.resolve(__dirname, '../apps/web/public/close-x.svg');
fs.writeFileSync(outPath, svg);
console.log('Saved close-x.svg (' + svg.length + ' bytes) with transparent background!');
