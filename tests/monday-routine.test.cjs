const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const clone = value => JSON.parse(JSON.stringify(value));
const root = path.join(__dirname, '..');
const { loadApp } = require('./load-app.cjs');
const dayId = 'mon__lower_b';
const revisions = [
  {id: 'mon__lower_b_ex_hip_thrust', oldName: 'Machine Hip Thrust / Glute Drive', oldMuscle: 'Glutes', oldReps: '6–8', oldWeight: 'Light (find weight)', name: '45-Degree Back Extension', sets: 3, targetReps: '10–12', restSeconds: 180},
  {id: 'mon__lower_b_ex_back_ext', oldName: '45-Degree Back Extension', oldMuscle: 'Glutes / Hamstrings', oldReps: '8–12', oldWeight: 'Bodyweight', name: 'Seated Hip Abduction', sets: 2, targetReps: '12–20', restSeconds: 120},
  {id: 'mon__lower_b_ex6', oldName: "Captain's Chair Knee Raise", oldMuscle: 'Abs / Core', oldReps: '10–12', oldWeight: 'Bodyweight', name: 'Machine Crunch', sets: 3, targetReps: '10–12', restSeconds: 120}
];

function legacyRoutine(defaults) {
  const routine = clone(defaults), monday = routine.find(day => day.id === dayId);
  routine.find(day => day.id === 'sat___upper_b').exercises.forEach(ex => {
    if (['sat___upper_b_ex1', 'sat___upper_b_ex3'].includes(ex.id)) ex.equipmentRepairVersion = 1;
  });
  delete monday.mondayRevision;
  revisions.forEach(change => {
    const ex = monday.exercises.find(item => item.id === change.id);
    Object.assign(ex, {name: change.oldName, muscle: change.oldMuscle, sets: 3, targetReps: change.oldReps,
      startingWeight: change.oldWeight, rest: change.restSeconds === 180 ? '3 min' : '2 min', restSeconds: change.restSeconds,
      notes: `Legacy setup for ${change.oldName}`, increment: change.id.includes('hip_thrust') ? 10 : 5});
    for (const key of ['mondayRevision', 'previousExercise', 'equipmentAlternatives', 'originalExercise', 'needsBaseline', 'backExtensionRevision']) delete ex[key];
  });
  return routine;
}

// Exercise the earlier v34-v38 repair stages against their historical program fixtures, or full v42 when v42=true.
function setup({simplify = false, real = false, v38 = false, v42 = false} = {}) {
  const values = new Map(), elements = new Map();
  let failKey;
  const storage = {getItem: key => values.get(key) ?? null,
    setItem(key, value) {if (key === failKey) {failKey = undefined; throw Error('Quota exceeded');} values.set(key, String(value));},
    removeItem: key => values.delete(key), key: index => [...values.keys()][index], get length() {return values.size;}};
  const classList = {add() {}, remove() {}};
  const element = id => {
    if (!elements.has(id)) elements.set(id, {innerHTML: '', textContent: '', style: {}, classList, addEventListener() {}, click() {}, querySelectorAll: () => []});
    return elements.get(id);
  };
  const context = vm.createContext({localStorage: storage, console: {error() {}, log() {}, warn() {}}, Date,
    document: {addEventListener() {}, getElementById: element, querySelector: () => ({click() {}}), body: {classList}},
    window: {}, setInterval: () => 1, clearInterval() {}, confirm: () => true, alert() {}});
  vm.runInContext(fs.readFileSync(path.join(root, 'routine-data.js'), 'utf8'), context);
  vm.runInContext('DEFAULT_ROUTINE.splice(0, DEFAULT_ROUTINE.length, ...V45_ROUTINE)', context);
  if (!v42) vm.runInContext(`{ const m = DEFAULT_ROUTINE.find(d => d.id === 'mon__lower_b'); const p = m.exercises.find(e => e.id === 'mon__lower_b_ex2'); const c = m.exercises.find(e => e.id === 'mon__lower_b_ex5'); if (p) p.name = 'Horizontal Leg Press'; if (c?.superset) delete c.superset.leadWorking; delete m.legPressSupersetFlowVersion; const f = DEFAULT_ROUTINE.find(d => d.id === 'fri___lower_a'); const h = f?.exercises.find(e => e.id === 'fri___lower_a_ex1'); if (h) h.name = 'Hack Squat (or 45° Leg Press)'; delete f?.hackSquatClarifyVersion; }`, context);
  if (!v38 && !v42) vm.runInContext(`{ const m = DEFAULT_ROUTINE.find(d => d.id === 'mon__lower_b'); m.exercises = m.exercises.filter(e => e.id !== MONDAY_HIP_ADDUCTION.id); delete m.adductionSupersetVersion; }`, context);
  if (!simplify && !real && !v38 && !v42) vm.runInContext(`{ const m = DEFAULT_ROUTINE.find(d => d.id === 'mon__lower_b'); m.exercises.filter(e => ['mon__lower_b_ex2','mon__lower_b_ex5'].includes(e.id)).forEach((e,i) => {e.superset={id:'lower_b_leg_press_calf', tag:i?'2B':'2A', rest:'60 sec',restSeconds:60};}); }`, context);
  if ((simplify || real) && !v38 && !v42) vm.runInContext(`{ const m = DEFAULT_ROUTINE.find(d => d.id === 'mon__lower_b'); m.exercises.filter(e => ['mon__lower_b_ex2','mon__lower_b_ex5'].includes(e.id)).forEach(e => {e.superset = null;}); }`, context);
  if (simplify) vm.runInContext(`{ const m = DEFAULT_ROUTINE.find(d => d.id === 'mon__lower_b'); m.exercises = m.exercises.filter(e => e.id !== RETIRED_MONDAY_ABDUCTION.id); }`, context);
  loadApp(context);
  const defaults = vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', context);
  const app = Object.create(context.App.prototype);
  // These fixtures predate the v46, v48 and v50 program updates.
  vm.runInContext("applyWeekendProgram = () => {}", context);
  vm.runInContext("applyV53Prescriptions = () => {}", context);
  app.prepareFridayHipWork = () => {};
  app.prepareLiftLogDefaults = routine => ({routine, writes: new Map()});
  // Keep historical v36/v37/v38 regressions on their respective stages.
  if (simplify) app.prepareMondayRestoration = app.prepareMondaySimplification;
  if (!v38 && !v42) app.prepareMondayAdductionAndSuperset = routine => ({routine, writes: new Map()});
  if (!v42) app.prepareMondayLegPressAndSupersetFlow = routine => ({routine, writes: new Map()});
  if (!v42) app.prepareFridayHackSquatClarification = routine => ({routine, writes: new Map()});
  const keys = ['routine', 'routineRev', 'history', 'lastWeights', 'machineSettings', 'equipmentSettings', 'exerciseNotes',
    'exercisePreferences', 'wakeLockEnabled', 'deloadActive', 'deloadStartDate', 'lastBackupTime', 'timerTargetEnd', 'timerTotalDuration'];
  app.storageKeys = Object.fromEntries(keys.map(key => [key, key]));
  app.storageKeys.currentSessionPrefix = 'gym_session_'; app.storageKeys.legacyCurrentSession = 'legacy';
  const legacyDefaults = clone(defaults);
  if (simplify) legacyDefaults.find(day => day.id === dayId).exercises.splice(4, 0, vm.runInContext('JSON.parse(JSON.stringify(RETIRED_MONDAY_ABDUCTION))', context));
  Object.assign(app, {routine: legacyRoutine(legacyDefaults), history: [], lastWeights: {}, machineSettings: {}, equipmentSettings: {},
    exerciseNotes: {}, exercisePreferences: {}, activeDayIndex: defaults.findIndex(day => day.id === dayId),
    deloadActive: false, deloadStartDate: 0, wakeLockEnabled: true, activeView: 'workout', collapsedCards: new Set(),
    timer: {active: false, intervalId: null}, timerDockEl: {classList}, summaryModalEl: element('summaryModal'),
    summaryContentEl: element('summaryContent'), exerciseListEl: {querySelector: () => null}});
  for (const name of ['render', 'renderWorkout', 'renderAnalytics', 'jumpToActiveExercise', 'updateNowLiftingHUD',
    'releaseWakeLock', 'restoreActiveTimer']) app[name] = () => {};
  app.showToast = message => {app.toast = message;};
  values.set('routine', JSON.stringify(app.routine)); values.set('routineRev', '16');
  const oldSession = (id = 'legacy-monday', progressed = false, unnamed = false) => {
    const session = app.initNewSession(app.routine.findIndex(day => day.id === dayId));
    session.id = id; delete session.mondayRevision;
    if (progressed) {
      session.startTime = '2026-10-26T17:00:00.000Z'; session.lastInteractionAt = session.startTime;
      revisions.forEach((change, index) => {
        Object.assign(session.logs[change.id][0], {weight: 50 + index * 10, reps: 8 + index, completed: true, completedAt: session.startTime});
        session.logs[change.id][1].weight = 55 + index * 10;
      });
    }
    if (unnamed) for (const change of revisions) {
      session.logs[change.id].forEach(set => {delete set.exerciseName; delete set.muscle; delete set.targetReps;});
      if (!progressed) session.initialLogs[change.id] = clone(session.logs[change.id]);
    }
    return session;
  };
  const save = (session, key = app.getSessionKey(dayId)) => values.set(key, JSON.stringify(session));
  const upgrade = () => {app.routine = app.loadRoutine(); return app.routine.find(day => day.id === dayId);};
  const stored = key => JSON.parse(values.get(key));
  const snapshot = () => [...values].sort(([a], [b]) => a.localeCompare(b));
  return {app, values, defaults, retired: vm.runInContext('JSON.parse(JSON.stringify(RETIRED_MONDAY_ABDUCTION))', context), oldSession, save, upgrade, stored, snapshot, failOnce: key => {failKey = key;}};
}

test('the published program changes only the three authorized Monday prescriptions', () => {
  const {defaults} = setup();
  const original = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/original-program.json'), 'utf8'));
  const expected = clone(original);
  revisions.forEach(change => Object.assign(expected.find(day => day.id === dayId).exercises.find(ex => ex.id === change.id),
    {name: change.name, sets: change.sets, targetReps: change.targetReps}));
  const actual = clone(defaults).map(day => ({id: day.id, title: day.title,
    exercises: day.exercises.map(({id, name, sets, targetReps}) => ({id, name, sets, targetReps}))}));
  assert.deepEqual(actual, expected);
  const monday = defaults.find(day => day.id === dayId);
  for (const change of revisions) {
    const ex = monday.exercises.find(item => item.id === change.id);
    assert.equal(ex.restSeconds, change.restSeconds);
    assert.equal(ex.needsBaseline, true);
  }
  assert.equal(monday.exercises.find(ex => ex.name === 'Horizontal Leg Press').superset.id,
    monday.exercises.find(ex => ex.name === 'Leg Press Calf Press').superset.id);
});

test('saved original Monday defaults upgrade once while unrelated prescriptions remain unchanged', () => {
  const {app, values, upgrade} = setup();
  const before = clone(app.routine), monday = upgrade();
  for (const change of revisions) {
    const ex = monday.exercises.find(item => item.id === change.id);
    assert.equal(ex.name, change.name); assert.equal(ex.sets, change.sets); assert.equal(ex.targetReps, change.targetReps);
    assert.equal(ex.restSeconds, change.restSeconds); assert.equal(ex.needsBaseline, true);
    assert.ok(app.getSubstitutionsForExercise(ex.name, ex).some(option => option.name === change.oldName));
  }
  for (const day of before) {
    if (day.id !== dayId) assert.deepEqual(clone(app.routine.find(item => item.id === day.id)), day);
    else for (const ex of day.exercises.filter(ex => !revisions.some(change => change.id === ex.id)))
      assert.deepEqual(clone(monday.exercises.find(item => item.id === ex.id)), ['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id) ? {...ex, superset: null} : ex);
  }
  assert.equal(values.get('routineRev'), app.CURRENT_ROUTINE_REV);
  const first = JSON.stringify(app.routine); upgrade(); assert.equal(JSON.stringify(app.routine), first);
});

test('custom replacements and deliberate later returns to legacy equipment are preserved', () => {
  const {app, values, upgrade} = setup();
  const ex = app.routine.find(day => day.id === dayId).exercises.find(item => item.id === revisions[0].id);
  Object.assign(ex, {name: 'My custom hinge', sets: 4, targetReps: '5–7', restSeconds: 240, rest: '4 min', notes: 'My custom cue'});
  values.set('routine', JSON.stringify(app.routine)); const monday = upgrade();
  assert.deepEqual(clone(monday.exercises.find(item => item.id === ex.id)), {...clone(ex), mondayRevision: 1, backExtensionRevision: 1});
  const changed = monday.exercises.find(item => item.id === revisions[1].id);
  changed.name = revisions[1].oldName; changed.sets = 4; changed.targetReps = '6–9';
  values.set('routine', JSON.stringify(app.routine)); upgrade();
  assert.equal(app.routine.find(day => day.id === dayId).exercises.find(item => item.id === changed.id).name, revisions[1].oldName);
  assert.equal(app.routine.find(day => day.id === dayId).exercises.find(item => item.id === changed.id).sets, 4);
});

test('untouched drafts regenerate exact new counts and never reuse old-equipment working loads', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  revisions.forEach(change => {app.lastWeights[change.oldName] = {date: '2026-10-20', sets: [{weight: 200, reps: 10, completed: true}]};});
  const old = oldSession(); save(old); const monday = upgrade();
  const updated = stored(app.getSessionKey(dayId));
  for (const change of revisions) {
    assert.equal(updated.logs[change.id].length, change.sets);
    assert.ok(updated.logs[change.id].every(set => set.exerciseName === change.name));
    if (change.id === revisions[0].id) assert.equal(updated.logs[change.id][0].weight, 200); // Same-named prior back extensions.
    else assert.ok(updated.logs[change.id].every(set => set.weight === null && set.needsBaseline));
  }
  assert.deepEqual(updated.logs, updated.initialLogs);
  assert.equal(app.hasSessionProgress(updated), false);
  app.session = updated;
  const fresh = app.initNewSession(app.activeDayIndex);
  assert.equal(fresh.mondayRevision, 1);
  assert.equal(fresh.logs[revisions[1].id].length, monday.exercises.find(ex => ex.id === revisions[1].id).sets);
});

test('recognized legacy equipment retains customized prescriptions while receiving its new default equipment', () => {
  const {app, values, oldSession, save, upgrade, stored} = setup();
  const ex = app.routine.find(day => day.id === dayId).exercises.find(item => item.id === revisions[1].id);
  Object.assign(ex, {sets: 4, targetReps: '5–9', restSeconds: 240, rest: '4 min', increment: 2.5});
  values.set('routine', JSON.stringify(app.routine)); save(oldSession());
  const monday = upgrade(), updated = monday.exercises.find(item => item.id === ex.id);
  assert.equal(updated.name, revisions[1].name);
  assert.equal(updated.sets, 4); assert.equal(updated.targetReps, '5–9');
  assert.equal(updated.restSeconds, 240); assert.equal(updated.increment, 2.5);
  assert.equal(stored(app.getSessionKey(dayId)).logs[ex.id].length, 4);
});

test('new equipment uses only its own history when one already exists', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  app.history = [{id: 'prior-rdl', date: '2026-10-20', exercises: {
    '45-Degree Back Extension': {sets: [{weight: 95, reps: 8, completed: true}]},
    'Machine Hip Thrust / Glute Drive': {sets: [{weight: 250, reps: 8, completed: true}]}
  }}];
  save(oldSession()); upgrade();
  const updated = stored(app.getSessionKey(dayId));
  assert.equal(updated.logs[revisions[0].id][0].weight, 95);
  assert.equal(updated.logs[revisions[1].id][0].weight, null);
  assert.equal(updated.logs[revisions[2].id][0].weight, null);
});

test('progressed current and legacy drafts retain old identities, rows, skips, warmups, and timestamps', () => {
  for (const key of ['gym_session_' + dayId, 'legacy']) {
    const {app, oldSession, save, upgrade, stored} = setup();
    const session = oldSession('progressed', true, true);
    session.logs[revisions[1].id][2].skipped = true;
    session.warmups[revisions[0].id] = [{setNum: 1, weight: 25, reps: 5, completed: true}];
    const before = clone(session); save(session, key); upgrade();
    const updated = stored(key);
    for (const change of revisions) {
      assert.equal(updated.logs[change.id].length, 3);
      assert.ok(updated.logs[change.id].every(set => set.exerciseName === change.oldName));
      assert.deepEqual(updated.logs[change.id].map(set => [set.weight, set.reps, set.completed, set.skipped]),
        before.logs[change.id].map(set => [set.weight, set.reps, set.completed, set.skipped]));
      assert.equal(updated.swaps[change.id].name, change.oldName);
      assert.equal(updated.swaps[change.id].programSets, 3);
    }
    assert.equal(updated.warmups[revisions[0].id][0].exerciseName, revisions[0].oldName);
    assert.equal(updated.lastInteractionAt, before.lastInteractionAt);
    assert.equal(updated.startTime, before.startTime);
    assert.deepEqual(updated.exerciseOrder, before.exerciseOrder);
  }
});

test('activity elsewhere in Monday keeps unstarted affected slots on the original equipment', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession();
  session.logs.mon__lower_b_ex2[0].completed = true;
  session.startTime = '2026-10-26T17:00:00Z';
  save(session); upgrade();
  const updated = stored(app.getSessionKey(dayId));
  for (const change of revisions) assert.equal(updated.swaps[change.id].name, change.oldName);
  assert.equal(updated.logs[revisions[1].id].length, 3);
});

test('retained drafts are preserved even when their rows are untouched, and later recovery keeps equipment', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession('saved-untouched', false, true), key = 'gym_saved_draft_saved-untouched';
  save(session, key); upgrade();
  const updated = stored(key);
  for (const change of revisions) {
    assert.equal(updated.logs[change.id].length, 3);
    assert.equal(updated.swaps[change.id].name, change.oldName);
  }
  app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
  assert.equal(app.restoreSavedDraft('saved-untouched'), true);
  for (const change of revisions) assert.equal(app.getEffectiveExerciseName(change.id, app.findExerciseById(change.id)), change.oldName);
});

test('late discovered old drafts reconcile even after the routine has already upgraded', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession('late', true, true); upgrade();
  save(session); upgrade();
  const updated = stored(app.getSessionKey(dayId));
  for (const change of revisions) assert.equal(updated.swaps[change.id].name, change.oldName);
});

test('migration failures roll back routine, revision, current, and retained drafts together', () => {
  for (const failedKey of ['routine', 'routineRev', 'gym_session_' + dayId, 'gym_saved_draft_saved']) {
    const {app, oldSession, save, upgrade, snapshot, failOnce} = setup();
    save(oldSession('active', true, true)); save(oldSession('saved', false, true), 'gym_saved_draft_saved');
    const before = snapshot(); failOnce(failedKey); upgrade();
    assert.deepEqual(snapshot(), before);
    assert.equal(app.routine.find(day => day.id === dayId).exercises[0].name, revisions[0].oldName);
  }
});

test('reopening old unnamed Monday history restores legacy equipment on a clone', () => {
  const {app, oldSession, upgrade} = setup();
  const session = oldSession('archived', true, true);
  const record = {id: 'w_archived', sessionId: session.id, dayId, dayTitle: 'Mon - Lower B', date: '2026-10-26T18:00:00Z',
    sessionSnapshot: clone(session), exercises: Object.fromEntries(revisions.map((change, index) => [change.oldName,
      {sets: [{setNum: 1, weight: 50 + index * 10, reps: 8 + index, completed: true}]}]))};
  app.history = [record]; const original = clone(record); upgrade();
  app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
  assert.equal(app.reopenWorkout(record.id), true);
  assert.deepEqual(record, original);
  for (const change of revisions) {
    assert.equal(app.session.swaps[change.id].name, change.oldName);
    assert.equal(app.session.logs[change.id].length, 3);
    assert.ok(app.session.logs[change.id].every(set => set.exerciseName === change.oldName));
  }
});

test('old back-extension drafts retain the three-set progression threshold', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession('old-back-extension');
  session.startTime = '2026-10-26T17:00:00Z';
  const rows = session.logs[revisions[1].id];
  Object.assign(rows[0], {weight: 25, reps: 12, completed: true});
  Object.assign(rows[1], {weight: 25, reps: 12, completed: true}); rows[2].skipped = true;
  save(session); upgrade(); app.session = stored(app.getSessionKey(dayId));
  const ex = app.findExerciseById(revisions[1].id);
  assert.equal(app.getPrescribedSetCount(ex, revisions[1].oldName), 3);
  assert.equal(app.finishSession(), true);
  assert.doesNotMatch(app.summaryContentEl.innerHTML, /Weight Increases Unlocked/);
  assert.equal(app.history[0].exercises[revisions[1].oldName].sets.length, 2);
  assert.ok(app.history[0].exercises[revisions[1].oldName].sets.every(set => set.programSets === 3));
});

test('changing migrated equipment resets only pending prescription metadata', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  save(oldSession('switch-after-migration', true)); upgrade();
  app.session = stored(app.getSessionKey(dayId));
  const ex = app.findExerciseById(revisions[1].id), rows = app.session.logs[ex.id];
  assert.equal(rows[0].programSets, 3); assert.equal(rows[1].programSets, 3);
  app.applyExerciseSwap(ex.id, app.getExerciseSnapshot(ex), 'temporary');
  assert.equal(rows[0].exerciseName, revisions[1].oldName);
  assert.equal(rows[0].programSets, 3);
  assert.equal(rows[1].exerciseName, revisions[1].name);
  assert.notEqual(rows[1].programSets, 3, 'new equipment must not inherit the old three-set prescription');
});

test('selecting legacy equipment in a fresh workout keeps the current two-set prescription', () => {
  const {app, upgrade} = setup();
  upgrade(); app.session = app.initNewSession(app.activeDayIndex);
  const ex = app.findExerciseById(revisions[1].id);
  const alternative = app.getSubstitutionsForExercise(ex.name, ex).find(item => item.name === revisions[1].oldName);
  assert.ok(alternative);
  assert.equal(app.session.logs[ex.id].length, 2);
  app.applyExerciseSwap(ex.id, alternative, 'temporary');
  assert.equal(app.getEffectiveExerciseName(ex.id, ex), revisions[1].oldName);
  assert.equal(app.getPrescribedSetCount(ex, revisions[1].oldName), 2);
  assert.equal(app.session.logs[ex.id].length, 2);
  assert.ok(app.session.logs[ex.id].every(set => !set.completed && !set.skipped));
});

test('mixed old and new equipment rows keep the old prescription even when new equipment is pending', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession('mixed-equipment'), rows = session.logs[revisions[1].id];
  session.startTime = '2026-10-26T17:00:00Z';
  rows.slice(0, 2).forEach(row => Object.assign(row, {weight: 25, reps: 12, completed: true}));
  Object.assign(rows[2], {exerciseName: revisions[1].name, weight: null, needsBaseline: true, targetReps: revisions[1].targetReps});
  save(session); upgrade(); app.session = stored(app.getSessionKey(dayId));
  assert.ok(app.session.logs[revisions[1].id].slice(0, 2).every(row => row.programSets === 3));
  assert.equal(app.finishSession(), true);
  assert.doesNotMatch(app.summaryContentEl.innerHTML, /Weight Increases Unlocked/);
});

test('temporary custom equipment in a legacy draft retains its original slot prescription', () => {
  const {app, oldSession, save, upgrade, stored} = setup();
  const session = oldSession('temporary-custom'), id = revisions[1].id;
  const name = 'Custom temporary hinge';
  session.startTime = '2026-10-26T17:00:00Z';
  session.swaps[id] = {name, muscle: 'Glutes / Hamstrings', targetReps: '8–12'};
  session.logs[id].forEach(set => Object.assign(set, {exerciseName: name, weight: 25, reps: 12}));
  session.logs[id][0].completed = true; session.logs[id][1].completed = true; session.logs[id][2].skipped = true;
  save(session); upgrade(); app.session = stored(app.getSessionKey(dayId));
  assert.equal(app.getPrescribedSetCount(app.findExerciseById(id), name), 3);
  assert.equal(app.finishSession(), true);
  assert.doesNotMatch(app.summaryContentEl.innerHTML, /Weight Increases Unlocked/);
});

test('legacy backups preserve equipment in both keep-program and replace-program modes without duplicate recovery', () => {
  for (const restoreSettings of [false, true]) {
    const {app, oldSession, upgrade} = setup();
    const routine = clone(app.routine), incoming = oldSession('incoming-old', true, true);
    const retained = oldSession('retained-old', false, true);
    upgrade(); app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
    const data = {version: '3.4', routine, history: [], sessions: [incoming], savedDrafts: [retained]};
    const plan = app.prepareBackupImport(data, {restoreSettings});
    assert.equal(app.applyBackupImport(plan), true);
    const imported = app.loadSession(app.routine.findIndex(day => day.id === dayId));
    for (const change of revisions) {
      assert.equal(app.routine.find(day => day.id === dayId).exercises.find(ex => ex.id === change.id).name, change.name);
      assert.equal(imported.swaps[change.id].name, change.oldName);
    }
    const count = app.getSavedDrafts().length;
    assert.equal(app.importData(JSON.stringify(data), {restoreSettings}), true);
    assert.equal(app.getSavedDrafts().length, count);
    const backup = app.createBackupData();
    assert.ok(backup.savedDrafts.some(draft => draft.id === retained.id && draft.logs[revisions[1].id].length === 3));
  }
});

test('backup migration previews stay read-only and late failures roll back staged Monday repairs', () => {
  const {app, oldSession, upgrade, snapshot, failOnce} = setup();
  const data = {routine: clone(app.routine), history: [], sessions: [oldSession('backup-old', true, true)]};
  upgrade(); app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
  const before = snapshot(), routine = clone(app.routine), session = clone(app.session);
  const plan = app.prepareBackupImport(data, {restoreSettings: true});
  assert.deepEqual(snapshot(), before);
  failOnce('routineRev');
  assert.equal(app.applyBackupImport(plan), false);
  assert.deepEqual(snapshot(), before); assert.deepEqual(clone(app.routine), routine); assert.deepEqual(clone(app.session), session);
});

test('v34 RDL upgrade preserves progressed drafts and retains the old equipment as an option', () => {
  const {app, values, defaults, upgrade, stored} = setup();
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  const index = day.exercises.findIndex(item => item.id === revisions[0].id);
  day.exercises[index] = clone(day.exercises[index].rdlVersion);
  app.routine = routine;
  const draft = app.initNewSession(app.activeDayIndex), id = revisions[0].id;
  Object.assign(draft.logs[id][0], {weight: 95, reps: 8, completed: true});
  draft.lastInteractionAt = '2026-10-31T17:00:00.000Z';
  values.set('routine', JSON.stringify(routine)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  values.set('gym_saved_draft_test', JSON.stringify({...clone(draft), id: 'retained'}));
  const updated = upgrade(), ex = updated.exercises[index];
  assert.equal(ex.name, '45-Degree Back Extension'); assert.equal(ex.targetReps, '10–12');
  assert.ok(ex.equipmentAlternatives.some(item => item.name === 'Barbell Romanian Deadlift'));
  for (const key of [app.getSessionKey(dayId), 'gym_saved_draft_test']) {
    const result = stored(key); assert.equal(result.logs[id][0].weight, 95);
    assert.equal(result.logs[id][0].exerciseName, 'Barbell Romanian Deadlift');
    assert.equal(result.swaps[id].name, 'Barbell Romanian Deadlift');
    assert.equal(result.lastInteractionAt, draft.lastInteractionAt);
  }
});

test('v34 untouched RDL draft upgrades and storage failure rolls the entire upgrade back', () => {
  const {app, values, defaults, upgrade, stored, snapshot, failOnce} = setup();
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  const index = day.exercises.findIndex(item => item.id === revisions[0].id);
  day.exercises[index] = clone(day.exercises[index].rdlVersion); app.routine = routine;
  const draft = app.initNewSession(app.activeDayIndex), id = revisions[0].id;
  values.set('routine', JSON.stringify(routine)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  const before = snapshot(); failOnce('routineRev'); upgrade(); assert.deepEqual(snapshot(), before);
  upgrade(); const result = stored(app.getSessionKey(dayId));
  assert.equal(result.logs[id].length, 3); assert.ok(result.logs[id].every(row => row.exerciseName === '45-Degree Back Extension'));
  assert.equal(result.logs[id][0].weight, null); assert.equal(result.logs[id][0].targetReps, '10–12');
});

test('v34 backup imports retain progressed RDLs with either program choice', () => {
  for (const restoreSettings of [false, true]) {
    const {app, defaults, upgrade} = setup();
    const oldRoutine = clone(defaults), day = oldRoutine.find(item => item.id === dayId);
    const index = day.exercises.findIndex(item => item.id === revisions[0].id);
    day.exercises[index] = clone(day.exercises[index].rdlVersion); app.routine = oldRoutine;
    const incoming = app.initNewSession(app.activeDayIndex), id = revisions[0].id;
    Object.assign(incoming.logs[id][0], {weight: 95, reps: 8, completed: true});
    app.routine = clone(defaults); upgrade(); app.routine = clone(defaults);
    app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
    const plan = app.prepareBackupImport({version: '3.4', routine: oldRoutine, history: [], sessions: [incoming]}, {restoreSettings});
    assert.equal(app.applyBackupImport(plan), true);
    assert.equal(app.routine.find(item => item.id === dayId).exercises[index].name, '45-Degree Back Extension');
    const imported = app.loadSession(app.routine.findIndex(day => day.id === dayId));
    assert.equal(imported.logs[id][0].exerciseName, 'Barbell Romanian Deadlift');
    assert.equal(imported.logs[id][0].weight, 95); assert.equal(imported.swaps[id].name, 'Barbell Romanian Deadlift');
  }
});

function oldV35Routine(defaults, retired) {
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  day.exercises.splice(4, 0, clone(retired));
  day.exercises.filter(ex => ['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id))
    .forEach((ex, index) => {ex.superset = {id: 'lower_b_leg_press_calf', tag: index ? '2B' : '2A', rest: '60 sec', restSeconds: 60};});
  return routine;
}

test('v36 Monday defaults omit abduction and use independent leg press and calf rest', () => {
  const {app, defaults} = setup({simplify: true});
  app.routine = clone(defaults); const monday = app.routine.find(day => day.id === dayId);
  assert.equal(monday.exercises.some(ex => ex.id === 'mon__lower_b_ex_back_ext'), false);
  assert.equal(monday.exercises.reduce((n, ex) => n + ex.sets, 0), 16);
  const press = monday.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
  const calf = monday.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
  assert.equal(press.superset, null); assert.equal(calf.superset, null);
  app.session = app.initNewSession(app.activeDayIndex);
  assert.equal(app.getRestSeconds(press), 180); assert.equal(app.getRestSeconds(calf), 120);
  app.session.logs.mon__lower_b_ex_hip_thrust.forEach(row => {row.completed = true;});
  app.session.logs[press.id][0].completed = true;
  assert.equal(app.getNextSet().ex.id, press.id); assert.equal(app.getNextSet().setIdx, 1);
});

test('v35 Monday drafts upgrade atomically and completed retired sets remain in history', () => {
  const {app, values, defaults, retired, upgrade, stored, snapshot, failOnce} = setup({simplify: true});
  const routine = oldV35Routine(defaults, retired); app.routine = routine;
  const draft = app.initNewSession(app.activeDayIndex), id = retired.id;
  Object.assign(draft.logs[id][0], {weight: 40, reps: 15, completed: true, needsBaseline: false});
  draft.lastInteractionAt = '2026-11-02T17:00:00.000Z';
  values.set('routine', JSON.stringify(routine)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  values.set('gym_saved_draft_test', JSON.stringify({...clone(draft), id: 'retained'}));
  const before = snapshot(); failOnce('routineRev'); upgrade(); assert.deepEqual(snapshot(), before);
  const day = upgrade(); assert.equal(day.exercises.some(ex => ex.id === id), false);
  assert.ok(day.exercises.filter(ex => ['mon__lower_b_ex2','mon__lower_b_ex5'].includes(ex.id)).every(ex => !ex.superset));
  for (const key of [app.getSessionKey(dayId), 'gym_saved_draft_test']) {
    const saved = stored(key); assert.equal(saved.logs[id][0].weight, 40); assert.equal(saved.logs[id][0].completed, true);
    assert.equal(saved.lastInteractionAt, draft.lastInteractionAt); assert.ok(!saved.exerciseOrder.includes(id));
  }
  app.session = stored(app.getSessionKey(dayId));
  assert.deepEqual(clone(app.getWorkingSetCounts()), {total: 17, completed: 1, skipped: 0, remaining: 16});
  assert.equal(app.finishSession(), true);
  assert.equal(app.history.at(-1).exercises['Seated Hip Abduction'].sets[0].weight, 40);
  assert.equal(app.history.at(-1).totalCompletedSets, 1);
});

test('v35 backup restore keeps retired completed sets and applies new Monday routine', () => {
  for (const restoreSettings of [false, true]) {
    const {app, values, defaults, retired, upgrade} = setup({simplify: true});
    const routine = oldV35Routine(defaults, retired); app.routine = routine;
    const incoming = app.initNewSession(app.activeDayIndex);
    Object.assign(incoming.logs[retired.id][0], {weight: 30, reps: 12, completed: true, needsBaseline: false});
    values.set('routine', JSON.stringify(defaults)); upgrade(); app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
    const plan = app.prepareBackupImport({version: '3.4', routine, history: [], sessions: [incoming]}, {restoreSettings});
    assert.equal(app.applyBackupImport(plan), true);
    const day = app.routine.find(item => item.id === dayId);
    assert.ok(!day.exercises.some(ex => ex.id === retired.id));
    const imported = app.loadSession(app.routine.findIndex(item => item.id === dayId));
    assert.equal(imported.logs[retired.id][0].weight, 30);
  }
});

function v36Routine(defaults) {
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  day.exercises = day.exercises.filter(item => item.id !== 'mon__lower_b_ex_back_ext');
  delete day.abductionRestoreVersion; return routine;
}

test('v37 restores two abduction sets and keeps Monday leg press and calves separate', () => {
  const {app, defaults} = setup({real: true}); app.routine = clone(defaults);
  const day = app.routine.find(item => item.id === dayId), abduction = day.exercises.find(ex => ex.id === 'mon__lower_b_ex_back_ext');
  assert.equal(abduction.name, 'Seated Hip Abduction'); assert.equal(abduction.sets, 2); assert.equal(abduction.targetReps, '12–20');
  assert.equal(day.exercises.reduce((n, ex) => n + ex.sets, 0), 18);
  assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex2').superset, null);
  assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex5').superset, null);
});

test('v36 active and recovery drafts gain abduction without losing progress or timestamps', () => {
  const {app, values, defaults, upgrade, stored, snapshot, failOnce} = setup({real: true});
  const old = v36Routine(defaults); app.routine = old;
  const id = 'mon__lower_b_ex_back_ext', draft = app.initNewSession(app.activeDayIndex);
  Object.assign(draft.logs.mon__lower_b_ex2[0], {weight: 180, reps: 8, completed: true});
  draft.lastInteractionAt = '2026-11-08T17:00:00.000Z';
  values.set('routine', JSON.stringify(old)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  values.set('gym_saved_draft_test', JSON.stringify({...clone(draft), id: 'retained'}));
  const before = snapshot(); failOnce('routineRev'); upgrade(); assert.deepEqual(snapshot(), before);
  const day = upgrade(); assert.equal(day.exercises.find(ex => ex.id === id).sets, 2);
  for (const key of [app.getSessionKey(dayId), 'gym_saved_draft_test']) {
    const result = stored(key); assert.equal(result.logs[id].length, 2);
    assert.equal(result.logs.mon__lower_b_ex2[0].weight, 180); assert.equal(result.logs.mon__lower_b_ex2[0].completed, true);
    assert.equal(result.lastInteractionAt, draft.lastInteractionAt); assert.ok(result.exerciseOrder.includes(id));
  }
  const once = snapshot(); upgrade(); assert.deepEqual(snapshot(), once);
});

test('returning abduction preserves existing hidden rows, swaps, settings and history', () => {
  const {app, values, defaults, upgrade, stored} = setup({real: true});
  const old = v36Routine(defaults); app.routine = old; const draft = app.initNewSession(app.activeDayIndex), id = 'mon__lower_b_ex_back_ext';
  const rows = [{setNum: 1, exerciseName: 'Seated Hip Abduction', muscle: 'Glutes', targetReps: '12–20', weight: 40, reps: 15, completed: true}];
  draft.logs[id] = clone(rows); draft.swaps[id] = {name: 'Seated Hip Abduction', targetReps: '12–20'};
  values.set('routine', JSON.stringify(old)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  app.history = [{id: 'old', exercises: {'Seated Hip Abduction': {sets: clone(rows)}}}];
  app.equipmentSettings = {'Seated Hip Abduction': 'Seat 3'}; upgrade();
  const saved = stored(app.getSessionKey(dayId)); assert.deepEqual(saved.logs[id], rows);
  assert.equal(saved.swaps[id].name, 'Seated Hip Abduction'); assert.equal(app.history[0].exercises['Seated Hip Abduction'].sets[0].weight, 40);
  assert.equal(app.equipmentSettings['Seated Hip Abduction'], 'Seat 3');
});

test('v36 backup restores add abduction for both program choices without losing drafts', () => {
  for (const restoreSettings of [false, true]) {
    const {app, values, defaults, upgrade} = setup({real: true});
    const old = v36Routine(defaults); app.routine = old;
    const incoming = app.initNewSession(app.activeDayIndex);
    Object.assign(incoming.logs.mon__lower_b_ex2[0], {weight: 180, reps: 8, completed: true});
    values.set('routine', JSON.stringify(defaults)); upgrade(); app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
    const plan = app.prepareBackupImport({version: '3.4', routine: old, history: [], sessions: [incoming]}, {restoreSettings});
    assert.equal(app.applyBackupImport(plan), true);
    const day = app.routine.find(item => item.id === dayId), imported = app.loadSession(app.routine.findIndex(item => item.id === dayId));
    assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex_back_ext').sets, 2);
    assert.equal(imported.logs.mon__lower_b_ex2[0].weight, 180); assert.equal(imported.logs.mon__lower_b_ex_back_ext.length, 2);
  }
});

test('a later deliberate removal is not reversed on routine reload', () => {
  const {app, values, defaults, upgrade} = setup({real: true});
  const later = clone(defaults), day = later.find(item => item.id === dayId);
  day.exercises = day.exercises.filter(ex => ex.id !== 'mon__lower_b_ex_back_ext');
  values.set('routine', JSON.stringify(later)); upgrade();
  assert.ok(!app.routine.find(item => item.id === dayId).exercises.some(ex => ex.id === 'mon__lower_b_ex_back_ext'));
});

function v37Routine(defaults) {
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  day.exercises = day.exercises.filter(item => item.id !== 'mon__lower_b_ex_adduction');
  day.exercises.filter(ex => ['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id)).forEach(ex => {ex.superset = null;});
  delete day.adductionSupersetVersion;
  return routine;
}

test('v38 adds two adduction sets and restores 90-second leg press and calf superset', () => {
  const {app, defaults} = setup({v38: true}); app.routine = clone(defaults);
  const day = app.routine.find(item => item.id === dayId);
  const abduction = day.exercises.find(ex => ex.id === 'mon__lower_b_ex_back_ext');
  const adduction = day.exercises.find(ex => ex.id === 'mon__lower_b_ex_adduction');
  const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
  const calf = day.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
  assert.equal(abduction.name, 'Seated Hip Abduction'); assert.equal(abduction.sets, 2); assert.equal(abduction.targetReps, '12–20');
  assert.equal(adduction.name, 'Seated Hip Adduction'); assert.equal(adduction.sets, 2); assert.equal(adduction.targetReps, '12–20');
  assert.equal(day.exercises.reduce((n, ex) => n + ex.sets, 0), 20);
  assert.equal(press.superset.id, 'lower_b_leg_press_calf'); assert.equal(press.superset.restSeconds, 90);
  assert.equal(calf.superset.id, 'lower_b_leg_press_calf'); assert.equal(calf.superset.restSeconds, 90);
  app.session = app.initNewSession(app.activeDayIndex);
  assert.equal(app.getRestSeconds(press), 90); assert.equal(app.getRestSeconds(calf), 90);
});

test('v37 active and recovery drafts gain adduction and 90s superset without losing progress or timestamps', () => {
  const {app, values, defaults, upgrade, stored, snapshot, failOnce} = setup({v38: true});
  const old = v37Routine(defaults); app.routine = old;
  const id = 'mon__lower_b_ex_adduction', draft = app.initNewSession(app.activeDayIndex);
  Object.assign(draft.logs.mon__lower_b_ex2[0], {weight: 185, reps: 8, completed: true});
  draft.lastInteractionAt = '2026-11-09T17:00:00.000Z';
  values.set('routine', JSON.stringify(old)); values.set(app.getSessionKey(dayId), JSON.stringify(draft));
  values.set('gym_saved_draft_test', JSON.stringify({...clone(draft), id: 'retained'}));
  const before = snapshot(); failOnce('routineRev'); upgrade(); assert.deepEqual(snapshot(), before);
  const day = upgrade();
  assert.equal(day.exercises.find(ex => ex.id === id).sets, 2);
  assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex2').superset.restSeconds, 90);
  assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex5').superset.restSeconds, 90);
  for (const key of [app.getSessionKey(dayId), 'gym_saved_draft_test']) {
    const result = stored(key); assert.equal(result.logs[id].length, 2);
    assert.equal(result.logs.mon__lower_b_ex2[0].weight, 185); assert.equal(result.logs.mon__lower_b_ex2[0].completed, true);
    assert.equal(result.lastInteractionAt, draft.lastInteractionAt); assert.ok(result.exerciseOrder.includes(id));
  }
  const once = snapshot(); upgrade(); assert.deepEqual(snapshot(), once);
});

test('v37 backup restores add adduction and 90s superset for both program choices without losing drafts', () => {
  for (const restoreSettings of [false, true]) {
    const {app, values, defaults, upgrade} = setup({v38: true});
    const old = v37Routine(defaults); app.routine = old;
    const incoming = app.initNewSession(app.activeDayIndex);
    Object.assign(incoming.logs.mon__lower_b_ex2[0], {weight: 185, reps: 8, completed: true});
    values.set('routine', JSON.stringify(defaults)); upgrade(); app.session = app.initNewSession(app.activeDayIndex); app.saveCurrentSession();
    const plan = app.prepareBackupImport({version: '3.4', routine: old, history: [], sessions: [incoming]}, {restoreSettings});
    assert.equal(app.applyBackupImport(plan), true);
    const day = app.routine.find(item => item.id === dayId), imported = app.loadSession(app.routine.findIndex(item => item.id === dayId));
    assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex_adduction').sets, 2);
    assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex2').superset.restSeconds, 90);
    assert.equal(imported.logs.mon__lower_b_ex2[0].weight, 185); assert.equal(imported.logs.mon__lower_b_ex_adduction.length, 2);
  }
});

test('a later deliberate adduction removal is not reversed on routine reload', () => {
  const {app, values, defaults, upgrade} = setup({v38: true});
  const later = clone(defaults), day = later.find(item => item.id === dayId);
  day.exercises = day.exercises.filter(ex => ex.id !== 'mon__lower_b_ex_adduction');
  values.set('routine', JSON.stringify(later)); upgrade();
  assert.ok(!app.routine.find(item => item.id === dayId).exercises.some(ex => ex.id === 'mon__lower_b_ex_adduction'));
});

function v41Routine(defaults) {
  const routine = clone(defaults), day = routine.find(item => item.id === dayId);
  const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
  const calf = day.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
  press.name = 'Horizontal Leg Press';
  press.notes = 'Feet placed low-to-mid and shoulder-width on platform; maximize knee flexion depth to target quads while keeping hips glued to the pad.';
  press.videoUrl = 'https://www.youtube.com/results?search_query=Jeff+Nippard+leg+press+technique';
  press.superset = { id: 'lower_b_leg_press_calf', tag: '2A', name: 'Same-Machine Superset (Quads + Calves)', tip: 'Alternate one set of each exercise. Rest 90 seconds after each set.', rest: '90 sec', restSeconds: 90 };
  calf.notes = 'Balls of feet on lower edge; achieve full ankle flexion stretch with a 2-second dead stop.';
  calf.superset = { id: 'lower_b_leg_press_calf', tag: '2B', name: 'Same-Machine Superset (Quads + Calves)', tip: 'Alternate one set of each exercise. Rest 90 seconds after each set.', rest: '90 sec', restSeconds: 90 };
  delete day.legPressSupersetFlowVersion;
  return routine;
}

test('v42 Monday defaults clarify 45° Leg Press and run leg press warm-ups before calf-first alternating cadence', () => {
  const {app, defaults} = setup({v42: true});
  app.routine = clone(defaults);
  const day = app.routine.find(item => item.id === dayId);
  const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
  const calf = day.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
  assert.equal(press.name, '45° Leg Press');
  assert.equal(press.sets, 3);
  assert.equal(calf.name, 'Leg Press Calf Press');
  assert.equal(calf.sets, 4);
  assert.equal(calf.superset.leadWorking, true);
  assert.equal(press.superset.leadWorking, undefined);
  assert.equal(day.exercises.reduce((n, ex) => n + ex.sets, 0), 20);
  assert.equal(app.getCanonicalExerciseName('Horizontal Leg Press'), '45° Leg Press');
  assert.ok(app.getSubstitutionsForExercise(press.name, press).some(item => item.name === 'Horizontal Leg Press'));

  app.session = app.initNewSession(app.activeDayIndex);
  // Complete Exercise 1 so the leg press / calf superset is active
  app.session.logs.mon__lower_b_ex_hip_thrust.forEach(row => { row.completed = true; row.rirAnswered = true; });
  assert.equal(app.getNextSet().ex.id, calf.id);
  assert.equal(app.getNextSet().setIdx, 0);

  // Add 45° Leg Press warm-ups: warm-ups must run first, then Calf 1 -> Leg Press 1 -> ... -> Calf 4
  app.revealWorkoutSet = () => {};
  assert.equal(app.addWarmupSets(press.id), true);
  const finalWarmupHtml = (() => {
    const warmups = app.getWarmupSets(press.id);
    warmups[0].completed = true;
    warmups[1].completed = true;
    const html = app.renderWarmupSets(press);
    warmups[0].completed = false;
    warmups[1].completed = false;
    return html;
  })();
  assert.match(finalWarmupHtml, /Rest 90 sec before Leg Press Calf Press Set 1/);

  const sequence = [];
  while (true) {
    const next = app.getNextSet();
    if (!next || ![press.id, calf.id].includes(next.ex.id)) break;
    sequence.push(`${next.ex.id === press.id ? 'LP' : 'Calf'}:${next.type}:${next.setIdx}`);
    if (next.type === 'warmup') app.session.warmups[next.ex.id][next.setIdx].completed = true;
    else app.session.logs[next.ex.id][next.setIdx].completed = true;
  }
  assert.deepEqual(sequence, [
    'LP:warmup:0', 'LP:warmup:1', 'LP:warmup:2',
    'Calf:working:0', 'LP:working:0',
    'Calf:working:1', 'LP:working:1',
    'Calf:working:2', 'LP:working:2',
    'Calf:working:3'
  ]);
  assert.equal(app.getNextSet().ex.id, 'mon__lower_b_ex3');
});

test('v42 disabling Monday superset returns to 45° Leg Press straight sets first and skipping keeps alternation clean', () => {
  const {app, defaults} = setup({v42: true});
  app.routine = clone(defaults);
  app.session = app.initNewSession(app.activeDayIndex);
  const press = app.findExerciseById('mon__lower_b_ex2');
  const calf = app.findExerciseById('mon__lower_b_ex5');
  app.session.logs.mon__lower_b_ex_hip_thrust.forEach(row => { row.completed = true; row.rirAnswered = true; });

  // Skipping Calf Set 1 goes directly to 45° Leg Press Set 1, then Calf Set 2
  app.session.logs[calf.id][0].skipped = true;
  assert.equal(app.getNextSet().ex.id, press.id);
  assert.equal(app.getNextSet().setIdx, 0);
  app.session.logs[press.id][0].completed = true;
  assert.equal(app.getNextSet().ex.id, calf.id);
  assert.equal(app.getNextSet().setIdx, 1);

  // Toggling superset off restores straight-set order (45° Leg Press first with 180s rest, then Calves with 120s rest)
  app.session = app.initNewSession(app.activeDayIndex);
  app.session.logs.mon__lower_b_ex_hip_thrust.forEach(row => { row.completed = true; row.rirAnswered = true; });
  app.session.disabledSupersets.lower_b_leg_press_calf = true;
  assert.equal(app.getRestSeconds(press), 180);
  assert.equal(app.getRestSeconds(calf), 120);
  assert.equal(app.getNextSet().ex.id, press.id);
  assert.equal(app.getNextSet().setIdx, 0);
  app.revealWorkoutSet = () => {};
  app.addWarmupSets(press.id);
  app.getWarmupSets(press.id).slice(0, 2).forEach(w => { w.completed = true; });
  assert.match(app.renderWarmupSets(press), /Rest 3 min before working sets/);
});

test('v42 alias preserves Horizontal Leg Press history, setup, notes, and preferences for 45° Leg Press', () => {
  const {app, defaults} = setup({v42: true});
  app.routine = clone(defaults);
  app.equipmentSettings = { 'Horizontal Leg Press': 'Seat #3, pin #2' };
  app.exerciseNotes = { 'Horizontal Leg Press': 'Low foot placement' };
  app.exercisePreferences = { 'Horizontal Leg Press': { increment: 5 } };
  app.history = [{
    id: 'h_hlp',
    date: '2026-11-16T18:00:00Z',
    dayId,
    dayTitle: 'Mon - Lower B',
    exercises: {
      'Horizontal Leg Press': {
        sets: [
          { setNum: 1, weight: 270, reps: 8, completed: true },
          { setNum: 2, weight: 270, reps: 8, completed: true },
          { setNum: 3, weight: 270, reps: 8, completed: true }
        ]
      }
    }
  }];
  const press = app.findExerciseById('mon__lower_b_ex2');
  assert.equal(app.getEquipmentSetting('45° Leg Press'), 'Seat #3, pin #2');
  assert.equal(app.getExerciseNote('45° Leg Press'), 'Low foot placement');
  assert.equal(app.getExerciseIncrement(press, '45° Leg Press'), 5);
  assert.equal(app.getPreviousExercisePerformance('45° Leg Press').sets[0].weight, 270);
  assert.equal(app.getPersonalRecord('45° Leg Press').maxWeight, 270);
  const target = app.getSetTarget(press, 0, '45° Leg Press');
  assert.equal(target.targetWeight, 275);
  assert.equal(target.isProgressionIncrease, true);
  assert.equal(app.getExerciseMuscleCredits('45° Leg Press').direct[0], 'Quads');
});

test('v42 upgrades v41 routines and untouched drafts atomically, preserves progressed drafts, and rolls back on failure', () => {
  const {app, values, defaults, upgrade, stored, snapshot, failOnce} = setup({v42: true});
  const old = v41Routine(defaults);
  app.routine = clone(old);
  const untouched = app.initNewSession(app.activeDayIndex);
  const progressed = app.initNewSession(app.activeDayIndex);
  progressed.id = 'retained-progressed';
  Object.assign(progressed.logs.mon__lower_b_ex2[0], { weight: 225, reps: 8, completed: true });
  progressed.lastInteractionAt = '2026-11-18T17:00:00.000Z';

  values.set('routine', JSON.stringify(old));
  values.set('routineRev', '22');
  values.set(app.getSessionKey(dayId), JSON.stringify(untouched));
  values.set('gym_saved_draft_retained', JSON.stringify(progressed));

  const before = snapshot();
  failOnce('routineRev');
  upgrade();
  assert.deepEqual(snapshot(), before);

  const day = upgrade();
  const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
  const calf = day.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
  assert.equal(press.name, '45° Leg Press');
  assert.equal(calf.superset.leadWorking, true);
  assert.equal(day.legPressSupersetFlowVersion, 1);

  const updatedUntouched = stored(app.getSessionKey(dayId));
  assert.ok(updatedUntouched.logs.mon__lower_b_ex2.every(row => row.exerciseName === '45° Leg Press'));
  assert.equal(app.hasSessionProgress(updatedUntouched), false);

  const retained = stored('gym_saved_draft_retained');
  assert.equal(retained.logs.mon__lower_b_ex2[0].weight, 225);
  assert.equal(retained.logs.mon__lower_b_ex2[0].exerciseName, 'Horizontal Leg Press');
  assert.equal(retained.lastInteractionAt, progressed.lastInteractionAt);

  // Idempotent on repeat load and respects deliberate later edits
  const once = snapshot();
  upgrade();
  assert.deepEqual(snapshot(), once);

  const edited = clone(app.routine);
  edited.find(item => item.id === dayId).exercises.find(ex => ex.id === 'mon__lower_b_ex2').name = 'Horizontal Leg Press';
  values.set('routine', JSON.stringify(edited));
  upgrade();
  assert.equal(app.routine.find(item => item.id === dayId).exercises.find(ex => ex.id === 'mon__lower_b_ex2').name, 'Horizontal Leg Press');
});

test('v42 backup restores upgrade v41 routines and preserve progressed Monday drafts', () => {
  for (const restoreSettings of [false, true]) {
    const {app, values, defaults, upgrade} = setup({v42: true});
    const old = v41Routine(defaults);
    app.routine = clone(old);
    const incoming = app.initNewSession(app.activeDayIndex);
    Object.assign(incoming.logs.mon__lower_b_ex2[0], { weight: 230, reps: 8, completed: true });
    values.set('routine', JSON.stringify(defaults));
    upgrade();
    app.session = app.initNewSession(app.activeDayIndex);
    app.saveCurrentSession();
    const plan = app.prepareBackupImport({ version: '3.5', routine: old, history: [], sessions: [incoming] }, { restoreSettings });
    assert.equal(app.applyBackupImport(plan), true);
    const day = app.routine.find(item => item.id === dayId);
    assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex2').name, '45° Leg Press');
    assert.equal(day.exercises.find(ex => ex.id === 'mon__lower_b_ex5').superset.leadWorking, true);
    const imported = app.loadSession(app.routine.findIndex(item => item.id === dayId));
    assert.equal(imported.logs.mon__lower_b_ex2[0].weight, 230);
    assert.equal(imported.logs.mon__lower_b_ex2[0].completed, true);
  }
});

test('v42 workout cards show superset cadence guidance and partner warm-up shortcut, and Routine Editor preserves leadWorking', () => {
  const {app, defaults} = setup({v42: true});
  app.routine = clone(defaults);
  app.session = app.initNewSession(app.activeDayIndex);
  const press = app.findExerciseById('mon__lower_b_ex2');
  const calf = app.findExerciseById('mon__lower_b_ex5');

  const pressHtml = app.renderExerciseCard(press, false);
  const calfHtml = app.renderExerciseCard(calf, false);
  assert.match(pressHtml, /45° Leg Press/);
  assert.match(pressHtml, /Superset flow:/);
  assert.match(calfHtml, /Starts working sets/);
  assert.match(calfHtml, /superset-partner-warmup-btn" data-exid="mon__lower_b_ex2">Add 45° Leg Press warm-ups<\/button>/);

  // Once 45° Leg Press warm-ups are added, the partner shortcut is replaced by the "After warm-ups" cue
  app.revealWorkoutSet = () => {};
  app.addWarmupSets(press.id);
  const calfAfterWarmupAdd = app.renderExerciseCard(calf, false);
  assert.doesNotMatch(calfAfterWarmupAdd, /superset-partner-warmup-btn/);
  assert.match(calfAfterWarmupAdd, /After warm-ups:/);

  // Editing 45° Leg Press in Routine Editor while keeping the same partner preserves leadWorking on Calf Press
  assert.equal(app.saveRoutineExercise(dayId, press.id, {
    name: press.name,
    muscle: press.muscle,
    sets: press.sets,
    targetReps: press.targetReps,
    restSeconds: press.restSeconds,
    increment: press.increment,
    isOptional: false,
    partnerId: calf.id,
    supersetRestSeconds: 90,
    notes: press.notes
  }), true);
  assert.equal(app.findExerciseById(calf.id).superset.leadWorking, true);
  assert.equal(app.findExerciseById(press.id).superset.leadWorking, undefined);
});
