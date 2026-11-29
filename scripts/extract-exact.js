const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function extractExact() {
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
          
          // Pixel block size is 12.28px.
          // Center of the 28x28 circle:
          // X0 = 93.5, Y0 = 109.5
          // Step = 12.28
          const N = 28;
          const stepX = (437 - 93) / (N - 1);
          const stepY = (453 - 109) / (N - 1);
          console.log('StepX:', stepX, 'StepY:', stepY);
          
          let grid = [];
          for (let y = 0; y < N; y++) {
            let row = [];
            for (let x = 0; x < N; x++) {
              const px = Math.round(93 + x * stepX);
              const py = Math.round(109 + y * stepY);
              const idx = (py * img.width + px) * 4;
              const r = imgData[idx], g = imgData[idx+1], b = imgData[idx+2];
              
              // Colors:
              // Black outline: r<60, g<60, b<60 -> 'B'
              // White X: r>220, g>220, b>220 -> 'W'
              // Red fill: r>180, g<60, b<60 -> 'R'
              // Dark red shade (top highlight or bottom shade):
              // Background: outside circle -> '.'
              let ch = '.';
              if (r < 75 && g < 75 && b < 75) ch = 'B';
              else if (r > 200 && g > 200 && b > 200) ch = 'W';
              else if (r > 160 && g < 70 && b < 70) ch = 'R';
              else if (r > 130 && r <= 160 && g < 70) ch = 'D'; // dark red
              else if (r > 200 && g < 100 && b < 100) ch = 'H'; // light red
              row.push(ch);
            }
            grid.push(row.join(''));
          }
          console.log('EXTRACTED_GRID:');
          grid.forEach((r, i) => console.log(r));
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

extractExact().catch(console.error);
