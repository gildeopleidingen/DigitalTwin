// Test van het meetlogboek: vraagt een draaiende meet-bridge op :9100 en de server op :8744.
// Gebruik: node tests/meetlog-test.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const uit = path.join(__dirname, '..', 'screenshots'); fs.mkdirSync(uit, { recursive: true });
  let fouten = 0;
  for (const [w, h, taal] of [[1440, 900, 'nl'], [760, 900, 'nl'], [1440, 900, 'en']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.on('pageerror', e => { fouten++; console.log('PAGEERROR', w, e.message); });
    await p.addInitScript(t => { try { localStorage.setItem('ur5twin_taal', t); localStorage.removeItem('robolab_meetlog_filter'); } catch (e) {} }, taal);
    await p.goto('http://localhost:8744/robolab-werkruimte.html'); await p.waitForTimeout(1200);
    await p.evaluate(() => { meetVerbind(); });
    await p.waitForTimeout(800);
    await p.evaluate(() => { selecteer(null, 'overzicht'); herhaalAlles(true); });
    await p.waitForTimeout(400);
    const blok = await p.locator('.blok', { hasText: taal === 'en' ? 'measurement log' : 'meetlogboek' }).first();
    await blok.scrollIntoViewIfNeeded();
    await p.screenshot({ path: path.join(uit, `meetlog-blok-${taal}-${w}.png`) });
    await p.evaluate(() => mlogNotitie('test notitie vanuit rooktest'));
    await p.evaluate(() => mlogOpen()); await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(uit, `meetlog-alles-${taal}-${w}.png`) });
    await p.selectOption('#mlogInhoud select >> nth=0', 'motor.stroom'); await p.waitForTimeout(800);
    const box = await p.locator('.mlog-svg').boundingBox();
    if (box) await p.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(uit, `meetlog-stroom-${taal}-${w}.png`) });
    const n = await p.evaluate(() => ({ rijen: mlog.rijen.length, gef: mlogGefilterd().length, status: mlog.status }));
    console.log(taal, w, JSON.stringify(n));
    await p.selectOption('#mlogInhoud select >> nth=1', 'echt'); await p.fill('#mlogInhoud input[type=search]', 'rem'); await p.waitForTimeout(700);
    console.log(' na filter echt+zoek rem:', await p.evaluate(() => mlogGefilterd().length));
    await p.close();
  }
  await b.close();
  console.log(fouten ? `${fouten} fout(en)` : 'geen fouten');
  process.exit(fouten ? 1 : 0);
})();
