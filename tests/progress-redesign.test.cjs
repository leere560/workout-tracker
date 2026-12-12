const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');

function setup() {
  const context = vm.createContext({ document: { addEventListener() {} }, localStorage: { length: 0 }, console, Date });
  const App = loadApp(context, { includeData: true });
  return Object.assign(Object.create(App.prototype), {
    routine: vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', context),
    history: [], lastWeights: {}, exercisePreferences: {}, deloadActive: false
  });
}

const lift = '45° Leg Press';
const sets = (...reps) => reps.map((reps, i) => ({ completed: true, setNum: i + 1, weight: 270, reps }));
function record(id, date, rows, name = lift) {
  return { id, date, dayTitle: 'Mon - Lower B', exercises: { [name]: { sets: rows } } };
}

test('a gain on set three counts at the same load, even when the top set stays flat', () => {
  const app = setup();
  app.history = [record('a', '2026-11-30', sets(8, 7, 6), 'Horizontal Leg Press'), record('b', '2026-12-07', sets(8, 7, 7))];
  const history = app.getExerciseHistoryOverTime(lift);
  assert.deepEqual(JSON.parse(JSON.stringify(app.getLiftHighlights(app.history[1]))),
    [{ name: lift, weight: 270, reps: [8, 7, 7], gain: 1 }]);
  const html = app.renderLiftProgress(history, lift);
  assert.match(html, /\+1 rep</);
  assert.match(html, /22<\/b> reps/);
  assert.match(html, /Next target · 9 \/ 8 \/ 8/);
  assert.match(html, /270 lb/);
  assert.match(html, /Nov 30: 21 reps, Dec 7: 22 reps/);
  app.history.push(record('c', '2026-12-14', sets(12, 12, 12)));
  assert.match(app.renderLiftTarget(lift), /280 lb · Weight increase unlocked/);
});

test('mixed loads, different set positions, partial sets and deloads cannot claim a matched rep gain', () => {
  const app = setup();
  const previous = { sets: sets(7, 6) };
  for (const latest of [
    { sets: sets(8, 8, 8) },
    { sets: sets(8, 8).map(s => ({ ...s, weight: 260 })) },
    { sets: [sets(8)[0], { ...sets(8, 8)[1], weight: 260 }] },
    { sets: [sets(8)[0], sets(8, 8, 8)[2]] },
    { sets: sets(8, 8), deload: true }
  ]) assert.equal(app.getRepSeries([previous, latest]).delta, null);
  const latest = { sets: [...sets(8, 7), { reps: 9, skipped: true }, { type: 'warmup', reps: 20 }, { completed: false, reps: 8 }] };
  assert.equal(app.getRepSeries([previous, latest]).delta, 2);
});

test('weekly drill-down reconciles with direct and indirect totals across active and saved sets', () => {
  const app = setup();
  const now = Date.parse('2026-12-11T12:00:00Z');
  app.history = [record('saved', '2026-12-07', sets(8, 7, 7)), record('old', '2026-12-01', sets(7, 7, 6))];
  app.history[0].sessionId = 'done';
  app.getStoredSessions = () => ['done', 'active'].map(id => ({
    id, dayId: 'fri___lower_a', startTime: now - 500, logs: { test: [
      { exerciseName: 'Hack Squat', completed: true }, { exerciseName: 'Hack Squat', completed: true, type: 'warmup' }
    ] }
  }));
  const { volume, contributions } = app.getVolumeDetail(now);
  assert.equal(contributions.get('Quads').get(lift).completed.direct, 3);
  assert.equal(contributions.get('Glutes').get(lift).completed.indirect, 1.5);
  assert.equal(volume.completed.Quads.direct, 4);
  for (const kind of ['completed', 'planned']) for (const [muscle, totals] of Object.entries(volume[kind])) {
    for (const type of ['direct', 'indirect']) assert.equal(
      [...contributions.get(muscle).values()].reduce((n, entry) => n + entry[kind][type], 0), totals[type]);
  }
});

test('history honors local calendar days, aliases, day filters and escaped search results', () => {
  const app = setup();
  const history = [record('first', '2026-12-07', sets(8), 'Horizontal Leg Press'), record('next', '2026-12-08', sets(7))];
  history[0].dayTitle = 'Monday <test>';
  app.historyQuery = '45° Leg Press';
  app.historyDate = '2026-12-07';
  assert.match(app.renderHistoryResults(history), /Monday &lt;test&gt;/);
  assert.match(app.renderHistoryCalendar(history), /data-history-date="2026-12-07" aria-pressed="true"/);
  app.historyDay = 'Mon - Lower B';
  assert.match(app.renderHistoryResults(history), /No matching workouts/);
});

test('record filter compares all earlier history before narrowing dates, ignoring warm-ups and old aliases', () => {
  const app = setup();
  const history = [
    record('new', '2026-12-07', [{ weight: 280, reps: 8 }]),
    record('old', '2026-11-30', [...sets(7, 7, 6), { weight: 300, reps: 1, type: 'warmup' }], 'Horizontal Leg Press')
  ];
  app.historyRecordsOnly = true;
  app.historyDate = '2026-12-07';
  assert.match(app.renderHistoryResults(history), /45° Leg Press · 280 lb/);
  app.historyDate = '2026-11-30';
  assert.match(app.renderHistoryResults(history), /No matching/);
});
