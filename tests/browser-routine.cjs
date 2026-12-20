// Synthetic-data smoke test. Run with PLAYWRIGHT_MODULE set to a local Playwright installation.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    for (const width of [375, 402, 430]) {
      const context = await browser.newContext({ viewport: { width, height: 874 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await context.newPage();
      page.setDefaultTimeout(3000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()); });
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        const file = url.pathname.slice(1);
        if (url.origin !== 'http://localhost' || !/^(src\/)?[a-z0-9.-]+$/.test(file)) return route.abort();
        if (file === 'update-manager.js') return route.fulfill({ body: '' });
        return route.fulfill({ path: path.join(root, file) });
      });
      await page.goto('http://localhost/index.html');
      const click = selector => page.locator(selector).click();
      const capture = async name => {
        const issues = await page.evaluate(() => {
          const scope = document.querySelector('dialog[open]') || document.querySelector('#routineEditor');
          return [...scope.querySelectorAll('button, summary, input:not([type=checkbox]), select')].filter(el => {
            const box = el.getBoundingClientRect();
            return box.width && box.height && (box.height < 43.5 || box.width < 43.5 || box.right > innerWidth + 1 || box.left < -1);
          }).map(el => el.id || el.innerText || el.className);
        });
        assert.deepEqual(issues, [], name + ' ' + JSON.stringify(issues));
        if (width === 402 && process.env.ROUTINE_CAPTURE) await page.screenshot({ path: path.join(process.env.ROUTINE_CAPTURE, name + '.png') });
      };
      await click('[data-view="routine"]');
      await click('[data-day-index="4"]');
      await capture('routine');
      await click('.rd-info[data-exid="mon__lower_b_ex2"] summary');
      await click('.rd-warm[data-exid="mon__lower_b_ex2"]');
      await page.locator('#summaryModal[open]').waitFor();
      await page.keyboard.press('Escape');
      const state = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
      const original = await state();
      const editCurl = async () => {
        await click('#editDayBtn');
        await click('.edit-routine-ex-btn[data-exid="mon__lower_b_ex3"]');
        await page.locator('#editExSets').fill('4');
        await capture('routine-edit');
        await click('#routineExerciseForm [type=submit]');
        await click('#reviewDayBtn');
        await page.getByText('104 → 105', {exact:true}).waitFor();
        await capture('routine-review');
      };
      await editCurl();
      await click('#cancelDayBtn');
      await click('#cancelDayBtn');
      assert.equal(await state(), original);
      await editCurl();
      await click('#reviewDayBtn');
      await page.reload();
      await click('[data-view="routine"]');
      assert.equal(await page.evaluate(() => app.routine[4].exercises[3].sets), 4);
      await click('#routineSettingsBtn');
      await capture('routine-settings');
      await page.locator('#importBackupBtn').waitFor();
      await click('#routineBackBtn');
      await click('#createOneTimeWorkoutBtn');
      await page.locator('#oneTimeBuilderForm').waitFor();
      await click('#cancelOneTimeBtn');
      assert.deepEqual(errors, []);
      await context.close();
      console.log(width + 'px: warm-up editor, preview, cancel, save/reload, backup controls and one-time builder passed.');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
