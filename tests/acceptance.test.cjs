const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('the program is preserved except the explicitly approved revisions', () => {
  const routine = vm.runInNewContext(read('routine-data.js') + '; DEFAULT_ROUTINE;');
  const actual = routine.map(d => ({ id: d.id, title: d.title, exercises: d.exercises.map(e => ({
    id: e.id, name: e.name, sets: e.sets, targetReps: e.targetReps
  })) }));
  const expected = JSON.parse(read('tests/fixtures/original-program.json'));
  const changes = {
    fri___lower_a_ex1: {name: 'Hack Squat'},
    mon__lower_b_ex_hip_thrust: {name: '45-Degree Back Extension', sets: 3, targetReps: '10–12'},
    wed___upper_a_opt_facepull: {name: 'Machine Reverse Pec Deck / Rear Delt', sets: 3},
    sat___upper_b_ex1: {name: 'Incline Dumbbell Bench Press'},
    sat___upper_b_ex3: {name: 'Seated Dumbbell Shoulder Press'},
    sun___db_arms_ex2: {name: 'Leaning Dumbbell Lateral Raise', targetReps: '10–12'},
    mon__lower_b_ex2: {name: '45° Leg Press', targetReps: '8–12'},
    mon__lower_b_ex_back_ext: {name: 'Seated Hip Abduction', sets: 2, targetReps: '12–20'},
    mon__lower_b_ex6: {name: 'Machine Crunch', sets: 3, targetReps: '10–12'}
  };
  expected.forEach(day => day.exercises.forEach(ex => Object.assign(ex, changes[ex.id] || {})));
  const friday = expected.find(day => day.id === 'fri___lower_a');
  friday.exercises.splice(4, 0,
    {id: 'fri___lower_a_ex_abduction', name: 'Seated Hip Abduction', sets: 2, targetReps: '12–20'},
    {id: 'fri___lower_a_ex_adduction', name: 'Seated Hip Adduction', sets: 2, targetReps: '12–20'});
  const monday = expected.find(day => day.id === 'mon__lower_b');
  monday.exercises.splice(5, 0, {id: 'mon__lower_b_ex_adduction', name: 'Seated Hip Adduction', sets: 2, targetReps: '12–20'});
  expected[2].exercises.push(
    {id: 'sat___upper_b_lateral', name: 'Machine Lateral Raise', sets: 3, targetReps: '10–15'},
    {id: 'sat___upper_b_rear', name: 'Machine Reverse Pec Deck / Rear Delt', sets: 2, targetReps: '10–15'});
  const [home] = expected.splice(3, 1, {id: 'sun___arms', title: 'Sun - Arms', exercises: [
    {id: 'sun___arms_overhead', name: 'Overhead Cable Triceps Extension', sets: 3, targetReps: '10–15'},
    {id: 'sun___arms_bayesian', name: 'Bayesian Cable Curl', sets: 3, targetReps: '10–15'},
    {id: 'sun___arms_dip', name: 'Seated Triceps Dip Machine', sets: 3, targetReps: '8–12'},
    {id: 'sun___arms_preacher', name: 'Machine Preacher Curl', sets: 3, targetReps: '8–12'},
    {id: 'sun___arms_crossbody', name: 'Single-Arm Crossbody Cable Triceps Extension', sets: 3, targetReps: '10–15'},
    {id: 'sun___arms_hammer', name: 'Cable Rope Hammer Curl', sets: 3, targetReps: '10–15'},
    {id: 'sun___arms_reverse', name: 'EZ-Bar Reverse Curl', sets: 2, targetReps: '10–15'}
  ]});
  expected.push(
    home,
    { id: 'tue___cardio', title: 'Tue - Cardio (Jog/Walk)', exercises: [] },
    { id: 'thu___cardio', title: 'Thu - Cardio (Jog/Walk)', exercises: [] }
  );
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
});

test('all published release assets exist and the script versions match the worker', () => {
  const handlers = {};
  const assets = vm.runInNewContext(read('sw.js') + '; ASSETS_TO_CACHE;', {
    self: { addEventListener: (name, fn) => { handlers[name] = fn; } }
  });
  for (const asset of assets) {
    const filename = asset === './' ? 'index.html' : asset.replace('./', '').split('?')[0];
    assert.ok(fs.existsSync(path.join(root, filename)), filename);
  }
  const html = read('index.html');
  const scripts = [...html.matchAll(/(?:src|href)="([^" ]+\.(?:js|css)\?v=\d+)"/g)].map(m => './' + m[1]);
  for (const script of scripts) assert.ok(assets.includes(script), script + ' must be precached');
  const version = /const CACHE_NAME = 'workout-tracker-v(\d+)'/.exec(read('sw.js'))[1];
  assert.ok(read('app.js').includes(`Build v${version}`), 'Settings must display the installed release version');
  for (const mod of ['migrations', 'storage', 'progression', 'timer', 'view-workout', 'view-insights', 'view-routine', 'cardio']) {
    const expected = `./src/${mod}.js?v=${version}`;
    assert.ok(assets.includes(expected), `${expected} must be precached in sw.js`);
    assert.ok(scripts.includes(expected), `${expected} must be loaded by index.html`);
  }
  assert.ok(assets.includes(`./cardio.css?v=${version}`), `cardio.css?v=${version} must be precached in sw.js`);
  assert.ok(scripts.includes(`./cardio.css?v=${version}`), `cardio.css?v=${version} must be loaded by index.html`);
  const updater = read('update-manager.js');
  assert.match(updater, /register\('\.\/sw\.js',\s*\{\s*updateViaCache:\s*'none'\s*\}\)/);
});

test('service worker waits for explicit update and preserves unrelated caches', async () => {
  const currentCache = /const CACHE_NAME = '([^']+)'/.exec(read('sw.js'))[1];
  const handlers = {};
  const deleted = [];
  let skips = 0;
  let claimed = 0;
  const context = {
    self: {
      addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: () => { skips++; }, clients: { claim: async () => { claimed++; } }
    },
    caches: {
      open: async () => ({ addAll: async () => {} }),
      keys: async () => ['unrelated-cache', 'workout-tracker-old', currentCache],
      delete: async key => { deleted.push(key); }
    }
  };
  vm.runInNewContext(read('sw.js'), context);
  let completion;
  handlers.install({ waitUntil: promise => { completion = promise; } });
  await completion;
  assert.equal(skips, 0);
  handlers.message({ data: { type: 'APPLY_UPDATE' } });
  assert.equal(skips, 1);
  handlers.activate({ waitUntil: promise => { completion = promise; } });
  await completion;
  assert.deepEqual(deleted, ['workout-tracker-old']);
  assert.equal(claimed, 1);
});

test('offline navigation returns the installed release shell', async () => {
  const handlers = {};
  const shell = { html: 'installed release' };
  let requested;
  vm.runInNewContext(read('sw.js'), {
    URL,
    self: { location: { origin: 'https://example.test' }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: { open: async () => ({ match: async request => request === './index.html' ? shell : undefined }) },
    fetch: async () => { throw Error('offline'); }
  });
  handlers.fetch({ request: { method: 'GET', mode: 'navigate', url: 'https://example.test/?launch=1' }, respondWith: p => { requested = p; } });
  assert.equal(await requested, shell);
});

test('LiftLog keeps the installed path and caches correctly sized Home Screen artwork', () => {
  const html = read('index.html');
  const assets = vm.runInNewContext(read('sw.js') + '; ASSETS_TO_CACHE;', {
    self: { addEventListener() {} }
  });
  const link = rel => html.match(new RegExp('<link rel="' + rel + '"[^>]*href="([^"]+)"'))[1];
  const manifest = JSON.parse(read(link('manifest').split('?')[0]));
  assert.ok(assets.includes('./' + link('manifest')));
  assert.equal(manifest.name, 'LiftLog');
  assert.equal(manifest.short_name, manifest.name);
  assert.equal(manifest.start_url, './index.html');
  assert.equal(manifest.scope, './');
  assert.match(html, /name="apple-mobile-web-app-title" content="LiftLog"/);
  for (const { src, sizes } of [...manifest.icons, { src: link('apple-touch-icon'), sizes: '180x180' }]) {
    assert.ok(assets.includes('./' + src), src);
    const png = fs.readFileSync(path.join(root, src.split('?')[0]));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes);
  }
});
