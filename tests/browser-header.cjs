const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true });
  try {
    for (const width of [375, 402, 430]) {
      const context = await browser.newContext({ viewport: { width, height: 874 }, hasTouch: true, reducedMotion: 'reduce' });
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(7000);
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
      await page.clock.setFixedTime(new Date(2026, 11, 12, 6, 20));
      await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:8864/index.html');
      const picker = page.getByRole('combobox', { name: 'Workout day' });
      const finish = page.getByRole('button', { name: 'Finish workout', exact: true });
      const overview = page.locator('.workout-overview > summary');
      const label = page.locator('.day-picker-title');
      const check = async () => {
        const [day, end, details] = await Promise.all([picker, finish, overview].map(el => el.boundingBox()));
        for (const box of [day, end, details]) assert.ok(box.height >= 44 && box.width >= 44);
        assert.ok(end.x - day.x - day.width >= 15);
        assert.ok(details.y - end.y - end.height >= 5);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert.equal(await label.innerText(), await picker.evaluate(el => el.selectedOptions[0].text));
      };
      await picker.selectOption('1');
      await picker.focus();
      await page.keyboard.press('ArrowDown');
      assert.equal(await picker.inputValue(), '2');
      assert.ok(await picker.evaluate(el => el === document.activeElement));
      assert.match(await label.innerText(), /Upper B .* Today$/);
      assert.equal(await finish.innerText(), 'Finish');
      await page.keyboard.press('Tab');
      assert.ok(await finish.evaluate(el => el === document.activeElement));
      await page.evaluate(() => {
        for (const set of Object.values(app.session.logs).flat().slice(0, 5)) {
          Object.assign(set, { weight: 35, reps: 8, completed: true, rirAnswered: true, needsBaseline: false });
        }
        app.session.startTime = new Date(Date.now() - 1680000).toISOString();
        app.renderWorkout();
        document.activeElement.blur();
      });
      await check();
      assert.match(await overview.innerText(), /5 \/ 16/);
      assert.match(await overview.innerText(), /28m/);
      await page.screenshot({ path: path.join(os.tmpdir(), 'liftlog-header-' + width + '.png'), clip: { x:0, y:0, width, height:190 } });
      await overview.tap();
      assert.ok(await page.locator('.overview-list').isVisible());
      await overview.tap();
      await finish.tap();
      await page.locator('#keepTrainingBtn').tap();
      assert.equal(await page.evaluate(() => app.getWorkingSetCounts().completed), 5);
      await page.evaluate(() => {
        app.routine[2].title = 'Sat - Upper B with a very long custom title for the workout day picker';
        app.renderDaySelector();
      });
      await check();
      assert.ok(await label.evaluate(el => el.scrollWidth > el.clientWidth));
      await picker.selectOption('4');
      await check();
      assert.deepEqual(errors, []);
      console.log(width, 'header spacing, long title, focus, switching days, overview, finish/cancel passed');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
