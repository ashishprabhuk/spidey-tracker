const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function testThresholds() {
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
          
          // Let's print the colors of the X in rows 6 to 14
          // White X vs Red vs Black outline
          const N = 28;
          const startX = 93.5;
          const startY = 109.5;
          const step = 12.28; // 344 / 28 = 12.285
          
          let grid = [];
          for (let y = 0; y < 28; y++) {
            let row = [];
            for (let x = 0; x < 28; x++) {
              const px = Math.floor(startX + (x + 0.5) * step);
              const py = Math.floor(startY + (y + 0.5) * step);
              const idx = (py * img.width + px) * 4;
              const r = imgData[idx], g = imgData[idx+1], b = imgData[idx+2];
              
              // Determine category
              // Distance from center:
              const dx = x - 13.5;
              const dy = y - 13.5;
              const d = Math.sqrt(dx*dx + dy*dy);
              
              if (d > 14.2) {
                row.push('.');
              } else if (r < 70 && g < 70 && b < 70) {
                row.push('#'); // outline
              } else if (r > 210 && g > 210 && b > 210) {
                row.push('W'); // white cross
              } else if (r > 100 && g < 70 && b < 70) {
                // Check highlight / shade
                if (r > 220) row.push('L'); // lighter red
                else if (r < 180) row.push('D'); // darker red
                else row.push('R'); // red
              } else {
                row.push('?');
              }
            }
            grid.push(row.join(''));
          }
          grid.forEach(r => console.log("'" + r + "',"));
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

testThresholds().catch(console.error);
