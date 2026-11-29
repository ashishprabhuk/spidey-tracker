const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function inspectEdges() {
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
          
          // Let's inspect the exact pixel art steps by finding the black outline pixels
          // The outline is 1 pixel thick in retro art.
          // Let's count how many pixels wide the horizontal runs of black outline are:
          // Top edge: row y=109 has black pixels.
          // Let's find black pixels on rows y=108, 109, 110...
          console.log('Top rows black segments:');
          for (let y = 108; y <= 160; y += 4) {
            let blackXs = [];
            for (let x = 90; x <= 450; x++) {
              const idx = (y * img.width + x) * 4;
              if (ctx.getImageData(x, y, 1, 1).data[0] < 50) blackXs.push(x);
            }
            if (blackXs.length > 0) {
              console.log('y=' + y + ': Xs from ' + blackXs[0] + ' to ' + blackXs[blackXs.length-1] + ', span=' + (blackXs[blackXs.length-1]-blackXs[0]+1));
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

inspectEdges().catch(console.error);
