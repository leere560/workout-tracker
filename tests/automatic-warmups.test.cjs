const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');

function setup(day = 4) {
  const values = new Map();
  let fail = false;
  const localStorage = {
    getItem: k => values.get(k) ?? null,
    setItem(k, v) { if (fail) { fail = false; throw new Error('quota'); } values.set(k, v); },
    removeItem: k => values.delete(k),
    key: i => Array.from(values.keys())[i],
    get length() { return values.size; }
  };
  const c = vm.createContext({ document: {addEventListener() {}}, localStorage, Date, console });
  const app = Object.create(loadApp(c, {includeData:true}).prototype);
  Object.assign(app, {
    routine: vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', c),
    activeDayIndex: day, activeView: 'workout', history: [], lastWeights: {}, exercisePreferences: {},
    storageKeys: { currentSessionPrefix: 'gym_session_', exercisePreferences: 'prefs', legacyCurrentSession: 'legacy' },
    deloadActive: false, timer: {}, times: [], startTimer(...args) { this.times.push(args); },
    showToast(message) { this.message = message; }, renderWorkout() {}, updateNowLiftingHUD() {}, jumpToActiveExercise() {},
    revealWorkoutSet() {}, triggerHaptic() {}, primeAudioContext() {}
  });
  app.session = app.initNewSession(day);
  const [back, press, calf] = app.routine[4].exercises;
  const first = app.routine[day].exercises[0];
  return { app, first, back, press, calf, values, failNext() { fail = true; } };
}

test('Monday automatically prepares only the leg press before calf-first work, and never inserts a second ramp', () => {
  const { app, back, press, calf } = setup();
  assert.equal(app.prepareAutomaticWarmups(), true);
  assert.equal(app.getNextSet().ex.id, back.id);
  assert.equal(app.hasSessionProgress(app.session), false);
  app.session.logs[back.id].forEach(set => { set.completed = true; });
  app.session.logs[press.id][0].weight = 270;
  assert.equal(app.prepareAutomaticWarmups(), true);
  assert.equal(app.prepareAutomaticWarmups(), false);
  assert.equal(app.getWarmupSets(calf.id).length, 0);
  assert.deepEqual(Array.from(app.getWarmupSets(press.id), s => [s.weight, s.reps]), [[140,10],[190,5],[230,2]]);
  const order = [];
  for (let i=0; i<10; i++) {
    const next = app.getNextSet();
    order.push((next.type === 'warmup' ? 'W' : (next.ex.id === calf.id ? 'C' : 'P')) + (next.setIdx+1));
    if (next.type === 'warmup') app.toggleWarmupCompletion(next.ex.id, next.setIdx);
    else app.toggleSetCompletion(next.ex.id, next.setIdx);
    assert.equal(app.prepareAutomaticWarmups(), false);
  }
  assert.deepEqual(order, ['W1','W2','W3','C1','P1','C2','P2','C3','P3','C4']);
  assert.deepEqual(app.times.slice(0,3), [[90,90],[90,90],[90,0]]);
  assert.equal(app.getWorkingSetCounts().completed, 10);
});

test('skipping and restoring an automatic warm-up keeps its values after a working load changes and reload', () => {
  const {app, press} = setup();
  app.prepareAutomaticWarmups();
  const original = Array.from(app.getWarmupSets(press.id), row => row.weight);
  app.setSetSkipped(press.id, 0, true, 'warmup');
  app.setSetSkipped(press.id, 0, false, 'warmup');
  app.updateSetWeight(press.id, 0, 270);
  app.prepareAutomaticWarmups();
  assert.deepEqual(Array.from(app.getWarmupSets(press.id), row => row.weight), original);
  app.session = app.loadSession();
  app.prepareAutomaticWarmups();
  assert.deepEqual(Array.from(app.getWarmupSets(press.id), row => row.weight), original);
});

test('a saved pair selection does not change straight-set choices; never and both work independently', () => {
  const {app, back, press, calf} = setup();
  app.session.logs[back.id].forEach(row => row.completed = true);
  const template = app.getWarmupPreference(press.id);
  assert.equal(app.saveWarmupPreferences(press.id, { ...template, mode:'never' }, 'never'), true);
  assert.equal(app.prepareAutomaticWarmups(), false);
  assert.equal(app.getNextSet().ex.id, calf.id);
  app.saveWarmupPreferences(press.id, template, 'always');
  assert.equal(app.prepareAutomaticWarmups(), true);
  assert.equal(app.getWarmupSets(calf.id).length, 3);
  app.skipRemainingWarmups(press.id);
  assert.equal(app.getNextSet().ex.id, calf.id);
  assert.equal(app.getNextSet().type, 'warmup');
  app.session.disabledSupersets[press.superset.id] = true;
  assert.equal(app.getWarmupPreference(press.id).mode, 'ask');
  assert.equal(app.getWarmupPreference(calf.id).mode, 'ask');
});

test('automatic suggestions do not create drafts; explicit edits survive save, reload, changed defaults and skips', () => {
  const {app, first, values} = setup(1);
  const pref = { ...app.getWarmupPreference(first.id), mode:'always' };
  app.saveWarmupPreferences(first.id, pref);
  app.exercisePreferences = app.loadExercisePreferences();
  app.prepareAutomaticWarmups();
  assert.equal(app.hasSessionProgress(app.session), false);
  assert.equal(app.session.lastInteractionAt, null);
  assert.equal(values.size, 1);
  app.updateWarmupSet(first.id, 1, 'weight', 67.5);
  app.saveWarmupPreferences(first.id, { ...pref, mode:'never' });
  app.session = app.loadSession();
  app.prepareAutomaticWarmups();
  assert.equal(app.hasSessionProgress(app.session), true);
  assert.equal(app.getWarmupSets(first.id)[1].weight, 67.5);
  app.skipRemainingWarmups(first.id);
  assert.equal(app.getNextSet().type, 'working');
  assert.equal(app.getWorkingSetCounts().skipped, 0);
  app.session = app.loadSession();
  app.setSetSkipped(first.id, 1, false, 'warmup');
  assert.equal(app.getNextSet().type, 'warmup');
  assert.equal(app.getNextSet().setIdx, 1);
  assert.equal(app.getWarmupSets(first.id)[1].weight, 67.5);
});

test('mixed fixed and rounded percentage templates retain custom rest and reject corrupt backups and failed writes', () => {
  const {app, first, failNext} = setup(1);
  const template = {mode:'always',rest:105,finalRest:165,rows:[{unit:'lb',load:32.5,reps:10},{unit:'percent',load:75,reps:4}]};
  app.exercisePreferences[first.name] = { increment:5, loadConvention:'plates-only' };
  app.saveWarmupPreferences(first.id, template);
  app.session.logs[first.id][0].weight = 180;
  app.prepareAutomaticWarmups();
  assert.deepEqual(Array.from(app.getWarmupSets(first.id), s => s.weight), [32.5,135]);
  app.toggleWarmupCompletion(first.id, 0);
  app.toggleWarmupCompletion(first.id, 1);
  assert.deepEqual(app.times, [[105,90],[165,120]]);
  const backup = JSON.parse(JSON.stringify(app.createBackupData()));
  assert.equal(app.validateBackup(backup).exercisePreferences[first.name].warmup.rest, 105);
  backup.exercisePreferences[first.name].warmup.rows[0].reps = -1;
  assert.throws(() => app.validateBackup(backup), /preferences/);
  failNext();
  assert.equal(app.saveWarmupPreferences(first.id, {...template, mode:'never'}), false);
  assert.equal(app.getWarmupPreference(first.id).mode, 'always');
  assert.equal(app.getExercisePreference(first.name).loadConvention,'plates-only');
  assert.equal(app.loadExercisePreferences()[first.name].warmup.mode, 'always');
});

test('removing the last automatic warm-up or starting a working set prevents regeneration', () => {
  const {app, first} = setup(1);
  const pref = { ...app.getWarmupPreference(first.id), mode:'always' };
  app.saveWarmupPreferences(first.id, pref);
  app.prepareAutomaticWarmups();
  for (const i of [2,1,0]) app.removeWarmupSet(first.id, i);
  app.session = app.loadSession();
  assert.equal(app.prepareAutomaticWarmups(), false);
  app.session = app.initNewSession(1);
  app.session.logs[first.id][0].completed = true;
  assert.equal(app.prepareAutomaticWarmups(), false);
  assert.equal(app.getNextSet().setIdx, 1);
});
