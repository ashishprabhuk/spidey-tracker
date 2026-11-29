const fs = require('fs');
const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));

const svgCode = fs.readFileSync(path.join(__dirname, '../assets/logoo.svg'), 'utf8');

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const html = '<!DOCTYPE html><html><head><style>html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: transparent; overflow: hidden; display: flex; align-items: center; justify-content: center; } svg { width: 100%; height: 100%; object-fit: contain; } </style></head><body>' + svgCode + '</body></html>';
  await page.setContent(html);

  const outDir = path.resolve(__dirname, '../apps/web/public');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  // Also write SVG versions
  fs.writeFileSync(path.join(outDir, 'favicon.svg'), svgCode);
  fs.writeFileSync(path.join(outDir, 'pwa-192x192.svg'), svgCode);
  fs.writeFileSync(path.join(outDir, 'pwa-512x512.svg'), svgCode);
  fs.writeFileSync(path.join(outDir, 'logo.svg'), svgCode);

  const sizes = [
    { name: 'pwa-192x192.png', size: 192 },
    { name: 'pwa-512x512.png', size: 512 },
    { name: 'pwa-maskable-192x192.png', size: 192 },
    { name: 'pwa-maskable-512x512.png', size: 512 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'favicon-32x32.png', size: 32 }
  ];

  for (const s of sizes) {
    await page.setViewportSize({ width: s.size, height: s.size });
    const buffer = await page.screenshot({ omitBackground: true, type: 'png' });
    fs.writeFileSync(path.join(outDir, s.name), buffer);
    console.log('Saved ' + s.name + ' (' + s.size + 'x' + s.size + ', ' + buffer.length + ' bytes)');
  }

  await browser.close();
  console.log('All icons generated successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
