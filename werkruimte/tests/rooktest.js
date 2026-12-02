// Rooktest: laadt de app, opent de voorbeeldkamer, controleert fouten, maakt screenshots.
// Gebruik:  npm i playwright   (eenmalig)   daarna:  node tests/rooktest.js
// Start eerst een server:  cd dist && python3 -m http.server 8744   (in een apart venster)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const uit = path.join(__dirname, '..', 'screenshots'); fs.mkdirSync(uit, { recursive: true });
  const tag = process.argv[2] || 'nu';
  const voorbeeld = fs.readFileSync(path.join(__dirname, '..', 'voorbeeld', 'robolab-voorbeeldkamer.json'), 'utf8');
  let fouten = 0;
  for (const w of [1440, 1024, 760]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } });
    p.on('pageerror', e => { fouten++; console.log('PAGEERROR', w, e.message); });
    await p.goto('http://localhost:8744/robolab-werkruimte.html'); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(uit, `${tag}-leeg-${w}.png`) });
    await p.evaluate(async t => { await laadWerkruimte(t); selecteer(alleRobots()[0].id, 'bediening'); }, voorbeeld);
    await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(uit, `${tag}-voorbeeld-${w}.png`) });
    await p.close();
  }
  await b.close();
  console.log(fouten ? `${fouten} fout(en)` : 'geen fouten');
  process.exit(fouten ? 1 : 0);
})();
