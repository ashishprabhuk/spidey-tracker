const path = require('path');
const { chromium } = require(path.join(__dirname, '../apps/web/node_modules/@playwright/test'));
const fs = require('fs');

async function testGrid() {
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
          
          // Let's test grid counts N from 16 to 36
          // Width is ~344px, X is [93, 437]
          // Let's look at transitions along the center line Y=281 from X=90 to 440
          let transitions = [];
          let lastType = -1;
          for (let x = 85; x <= 445; x++) {
            const idx = (281 * img.width + x) * 4;
            const r = imgData[idx], g = imgData[idx+1], b = imgData[idx+2];
            let type = 'gray';
            if (r < 60 && g < 60 && b < 60) type = 'black';
            else if (r > 180 && g < 80 && b < 80) type = 'red';
            else if (r > 200 && g > 200 && b > 200) type = 'white';
            else if (r > 130 && r < 180 && g > 130 && g < 180) type = 'shadow';
            
            transitions.push({x, type, r, g, b});
          }
          
          // Print runs
          let runs = [];
          let cur = { type: transitions[0].type, start: transitions[0].x, count: 1 };
          for (let i = 1; i < transitions.length; i++) {
            if (transitions[i].type === cur.type) {
              cur.count++;
            } else {
              runs.push(cur);
              cur = { type: transitions[i].type, start: transitions[i].x, count: 1 };
            }
          }
          runs.push(cur);
          console.log('Center horizontal runs:');
          runs.forEach(r => console.log(r.type + ': width=' + r.count + ' at x=' + r.start));
        };
        img.src = 'data:image/jpeg;base64,${base64}';
      </script>
    </body></html>
  `);

  await page.waitForTimeout(1000);
  await browser.close();
}

testGrid().catch(console.error);
