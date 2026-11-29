const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function analyze() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const imgPath = 'C:/Users/ashishprabhuk/.gemini/antigravity/brain/39757d15-3a1b-4abf-bba4-0b2b8aa8fd4c/.user_uploaded/media_1795978975761_b45b9533.jpg';
  const buffer = fs.readFileSync(imgPath);
  const base64 = buffer.toString('base64');
  
  page.on('console', msg => console.log('PAGE:', msg.text()));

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
          console.log('Image dimensions: ' + img.width + 'x' + img.height);
          
          // Let's sample horizontal slice across the center
          const midY = Math.floor(img.height / 2);
          const row = ctx.getImageData(0, midY, img.width, 1).data;
          console.log('Mid row sample points:');
          for (let x = 0; x < img.width; x += 10) {
            const r = row[x*4], g = row[x*4+1], b = row[x*4+2];
            if (r > 100 && g < 50 && b < 50) {
              // red pixel
            }
          }
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

analyze().catch(console.error);
