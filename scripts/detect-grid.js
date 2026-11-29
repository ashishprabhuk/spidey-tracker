const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function extract() {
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
          
          // Let's find pixel boundaries of the black border circle
          const imgData = ctx.getImageData(0, 0, img.width, img.height).data;
          
          // Find bounding box of the circular icon (black border pixels)
          let minX = 9999, maxX = 0, minY = 9999, maxY = 0;
          for (let y = 0; y < img.height; y++) {
            for (let x = 0; x < img.width; x++) {
              const idx = (y * img.width + x) * 4;
              const r = imgData[idx], g = imgData[idx+1], b = imgData[idx+2];
              // Black outline pixel
              if (r < 50 && g < 50 && b < 50) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          console.log('Icon bounding box: X: [' + minX + ', ' + maxX + '], Y: [' + minY + ', ' + maxY + ']');
          const w = maxX - minX + 1;
          const h = maxY - minY + 1;
          console.log('Width: ' + w + ', Height: ' + h);
          
          // Let's measure the pixel grid resolution
          // Look at the top black outline edge
          // Sample horizontal line across top edge
          let runLengths = [];
          // Count pixels across the diameter or steps
          console.log('Center:', (minX + maxX)/2, (minY + maxY)/2);
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

extract().catch(console.error);
