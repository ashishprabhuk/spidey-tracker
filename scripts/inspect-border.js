const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function inspectBorder() {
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
          
          const startX = 93.5;
          const startY = 109.5;
          const step = 12.285;
          
          for (let y = 0; y < 28; y++) {
            let row = '';
            for (let x = 0; x < 28; x++) {
              const px = Math.floor(startX + (x + 0.5) * step);
              const py = Math.floor(startY + (y + 0.5) * step);
              const idx = (py * img.width + px) * 4;
              const r = imgData[idx], g = imgData[idx+1], b = imgData[idx+2];
              if (r < 60 && g < 60 && b < 60) row += 'B';
              else if (r > 200 && g > 200 && b > 200) row += 'W';
              else if (r > 130 && r < 180 && g < 60 && b < 60) row += 'D'; // dark red border shade
              else if (r >= 180 && g < 80 && b < 80) row += 'R'; // red
              else row += '.';
            }
            console.log(String(y).padStart(2, '0') + ': ' + row);
          }
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

inspectBorder().catch(console.error);
