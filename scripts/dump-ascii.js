const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function dumpAscii() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const imgPath = 'C:/Users/ashishprabhuk/.gemini/antigravity/brain/39757d15-3a1b-4abf-bba4-0b2b8aa8fd4c/.user_uploaded/media_1795978975761_b45b9533.jpg';
  const buffer = fs.readFileSync(imgPath);
  const base64 = buffer.toString('base64');
  
  page.on('console', msg => console.log(msg.text()));

  await page.setContent(`
    <!DOCTYPE html>
    <html><body>
      <canvas id="c"></canvas>
      <script>
        const img = new Image();
        img.onload = () => {
          const c = document.getElementById('c');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          
          const imgData = ctx.getImageData(0, 0, img.width, img.height).data;
          
          // Cell size is 12px.
          // X starts at 93, Y starts at 109.
          // Total cells: 345 / 12 = 28.75 ~ 29 cells.
          // Let's test grid 28 or 29 or 30
          // Let's sample centers of cells for N=28, 29, 30
          for (let N of [28, 29]) {
            console.log('--- GRID N=' + N + ' ---');
            const cellSize = 345 / N;
            let rows = [];
            for (let r = 0; r < N; r++) {
              let line = '';
              const y = 109 + (r + 0.5) * cellSize;
              for (let col = 0; col < N; col++) {
                const x = 93 + (col + 0.5) * cellSize;
                const idx = (Math.floor(y) * img.width + Math.floor(x)) * 4;
                const red = imgData[idx], grn = imgData[idx+1], blu = imgData[idx+2];
                if (red < 80 && grn < 80 && blu < 80) line += '#'; // border/black
                else if (red > 200 && grn > 200 && blu > 200) line += 'W'; // white X
                else if (red > 160 && grn < 80 && blu < 80) line += 'R'; // red
                else if (red > 130 && red < 180 && grn > 130 && grn < 180) line += 'S'; // shadow
                else line += '.'; // bg
              }
              rows.push(line);
            }
            rows.forEach((l, idx) => console.log(String(idx).padStart(2, '0') + ': ' + l));
          }
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

dumpAscii().catch(console.error);
