const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true });
  try {
    for (const width of [402, 375, 430]) {
      const context = await browser.newContext({ viewport: {width, height:874}, reducedMotion:'reduce' });
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(4000);
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (['error','warning'].includes(m.type())) errors.push(m.text()); });
      const shot = async name => {
        if (width === 402) await page.screenshot({path:path.join(os.tmpdir(), 'mm44-' + name + '.png')});
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      };
      await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:8864/index.html');
      await page.selectOption('#workoutDayPicker','4');
      await shot('start');
      await page.evaluate(() => {
        const [back,press,calf] = app.routine[4].exercises;
        for (const ex of [back,press,calf]) for (const s of app.session.logs[ex.id])
          Object.assign(s, { weight: ex === press ? 270 : ex === calf ? 180 : 25, reps: ex === press ? 8 : 10,
            completed: ex === back, rirAnswered: ex === back, needsBaseline: false });
        app.session.startTime = new Date(Date.now()-1020000).toISOString();
        app.renderWorkout();
      });
      const order = ['W1','W2','W3','C1','P1','C2','P2','C3','P3','C4'];
      for (const step of order) {
        const actual = await page.evaluate(() => {
          const s = app.getNextSet();
          return (s.type === 'warmup' ? 'W' : s.ex.name === 'Leg Press Calf Press' ? 'C' : 'P') + (s.setIdx + 1);
        });
        assert.equal(actual,step);
        if (step === 'W1' || step === 'C1') await shot(step);
        const button = page.locator('.focus-editor .active-next-set :is(.set-check-btn,.warmup-complete-btn)');
        const box = await button.boundingBox();
        assert.ok(box && box.y + box.height <= 800, JSON.stringify({width,step,box}));
        await button.click();
        await page.waitForSelector('#restView[open]');
        if (step === 'W3') assert.match(await page.locator('.rest-next').innerText(),/Leg Press Calf Press/);
        if (step === 'C1') {
          await shot('rest');
          assert.match(await page.locator('.rest-next').innerText(), /Add 45 lb per side/);
        }
        if (step.startsWith('W')) assert.equal(await page.locator('#restView .rir-chip').count(),0);
        else {
          if (step === 'C1') {
            await page.evaluate(() => {
              const original = Storage.prototype.setItem;
              Storage.prototype.setItem = function (key, value) {
                Storage.prototype.setItem = original;
                throw new Error('Injected storage failure');
              };
            });
            await page.click('#restView [data-rir="2"]');
            assert.equal(await page.locator('#restView [data-rir="2"]').getAttribute('aria-pressed'), 'false');
            assert.equal(await page.evaluate(() => app.session.logs.mon__lower_b_ex5[0].rirAnswered), undefined);
          }
          await page.click('#restView [data-rir="2"]');
          assert.equal(await page.locator('#restView [data-rir="2"]').getAttribute('aria-pressed'), 'true');
        }
        assert.equal(await page.evaluate(()=>app.timer.totalDuration),90);
        if (['W1','W2'].includes(step)) {
          assert.equal(await page.locator('#endRest').isDisabled(),true);
          await page.evaluate(()=>{app.timer.targetEndTime=Date.now()-1;localStorage.setItem(app.storageKeys.timerTargetEnd,String(app.timer.targetEndTime));app.tickTimer()});
          await page.evaluate(()=>document.querySelectorAll('.timer-complete-toast,.timer-complete-flash').forEach(e=>e.remove()));
        } else await page.click('#endRest');
      }
      assert.equal(await page.evaluate(()=>app.getWorkingSetCounts().completed),10);
      assert.equal(await page.evaluate(()=>app.getNextSet().ex.name),'Lying Leg Curl');
      await page.click('.machine-menu-btn');await shot('equipment');await page.click('#equipmentMenu [data-action="defer"]');
      assert.equal(await page.evaluate(()=>app.getNextSet().ex.name),'Seated Hip Abduction');
      await page.click('.workout-overview summary');await shot('overview');
      await page.click('.workout-overview summary');
      await page.click('#finishWorkoutBtn');await page.click('#confirmFinishBtn');
      await page.waitForSelector('#reopenSummaryBtn');await shot('finish');
      await page.click('#reopenSummaryBtn');
      assert.equal(await page.evaluate(()=>app.getWorkingSetCounts().completed),10);
      await page.evaluate(async()=>{await navigator.serviceWorker.ready});
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector('.focus-editor');
      assert.equal(await page.evaluate(()=>app.getWorkingSetCounts().completed),10);
      assert.deepEqual(errors,[]);
      console.log(width,'Monday ramp, seven paired working sets, rest controls, effort, defer, finish, reopen and offline reload passed');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
