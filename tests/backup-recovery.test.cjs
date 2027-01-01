const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const clone = value => JSON.parse(JSON.stringify(value));
const root = path.join(__dirname, '..');
const { loadApp } = require('./load-app.cjs');

function setup() {
  let now = Date.parse('2026-10-28T17:00:00Z');
  let failKey, failDownload = false, mutations = 0, capturedBlob;
  const values = new Map(), handlers = new Map(), elements = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey) { failKey = undefined; throw Error('Quota exceeded'); }
      mutations++; values.set(key, String(value));
    },
    removeItem(key) {
      if (key === failKey) { failKey = undefined; throw Error('Quota exceeded'); }
      mutations++; values.delete(key);
    },
    key: index => [...values.keys()][index],
    get length() { return values.size; }
  };
  const classes = new Set();
  const classList = {add: name => classes.add(name), remove: name => classes.delete(name)};
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      innerHTML: '', textContent: '', style: {}, classList,
      addEventListener: (name, handler) => handlers.set(`${id}:${name}`, handler),
      querySelectorAll: () => [], click() {}
    });
    return elements.get(id);
  };
  const context = vm.createContext({
    console: {error() {}, info() {}, log() {}}, localStorage: storage,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    document: {
      addEventListener() {}, getElementById: element,
      querySelector: () => ({click() {}}), body: {classList},
      createElement: () => ({click() {if (failDownload) throw Error('Download unavailable');}})
    },
    window: {}, Blob: class {constructor(parts) {this.parts = parts;}},
    URL: {createObjectURL(blob) {capturedBlob = blob; return 'blob:backup';}, revokeObjectURL() {}},
    setTimeout: callback => {callback(); return 1;}, clearTimeout() {},
    setInterval: () => 1, clearInterval() {}, confirm: () => true,
    alert: message => {context.alertMessage = message;}
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'routine-data.js'), 'utf8'), context);
  loadApp(context);
  const app = Object.create(context.App.prototype);
  const keys = ['routine', 'history', 'lastWeights', 'routineRev', 'machineSettings', 'equipmentSettings',
    'exerciseNotes', 'exercisePreferences', 'wakeLockEnabled', 'deloadActive', 'deloadStartDate',
    'lastBackupTime', 'timerTargetEnd', 'timerTotalDuration'];
  app.storageKeys = Object.fromEntries(keys.map(key => [key, key]));
  app.storageKeys.currentSessionPrefix = 'gym_session_';
  app.storageKeys.legacyCurrentSession = 'legacy';
  Object.assign(app, {
    history: [], lastWeights: {}, machineSettings: {}, equipmentSettings: {}, exerciseNotes: {},
    exercisePreferences: {}, deloadActive: false, deloadStartDate: 0, wakeLockEnabled: true,
    activeDayIndex: 0, activeView: 'workout', collapsedCards: new Set(),
    timer: {active: false, intervalId: null}, timerDockEl: {classList},
    summaryContentEl: element('summaryContent'), summaryModalEl: element('summaryModal'),
    routineEditorEl: element('routineEditor'), exerciseListEl: {querySelector: () => null}
  });
  for (const name of ['render', 'renderWorkout', 'renderAnalytics', 'renderRoutineEditor',
    'updateNowLiftingHUD', 'jumpToActiveExercise', 'releaseWakeLock', 'restoreActiveTimer']) app[name] = () => {};
  app.showToast = message => {app.toast = message;};
  app.routine = app.loadRoutine();
  app.session = app.initNewSession(0);
  app.session.id = 'local-current';
  app.selectionLocalDate = app.getLocalDateKey(new context.Date());
  app.saveCurrentSession();
  const snapshot = () => ({storage: [...values].sort(([a], [b]) => a.localeCompare(b)),
    state: app.backupImportStateSignature(), timer: clone(app.timer)});
  const draft = (id = 'incoming', dayIndex = 0, weight = 105) => {
    const session = app.initNewSession(dayIndex);
    session.id = id;
    session.startTime = '2026-10-21T17:00:00.000Z';
    session.lastInteractionAt = session.startTime;
    session.updatedAt = session.startTime;
    const ex = app.routine[dayIndex].exercises[0];
    Object.assign(session.logs[ex.id][0], {weight, reps: 8, completed: true});
    return session;
  };
  const activate = session => {
    app.session = session;
    app.activeDayIndex = app.routine.findIndex(day => day.id === session.dayId);
    app.saveCurrentSession();
  };
  const archive = (session, id = `w_${session.id}`) => ({
    id, sessionId: session.id, dayId: session.dayId, date: '2026-10-21T18:00:00.000Z',
    dayTitle: session.dayTitle, sessionSnapshot: clone(session), exercises: {}, totalCompletedSets: 1
  });
  return {app, values, storage, handlers, snapshot, draft, activate, archive,
    mutationCount: () => mutations, failOnce: key => {failKey = key;},
    failDownload: () => {failDownload = true;}, advance: ms => {now += ms;},
    exported: () => JSON.parse(capturedBlob.parts.join(''))};
}

test('previewing, toggling settings, and cancelling a restore never write or change workout state', () => {
  const {app, snapshot, draft, handlers, mutationCount} = setup();
  const data = {history: [], sessions: [draft()], routine: clone(app.routine), exportedAt: '2026-10-21T19:00:00Z'};
  const before = snapshot(), count = mutationCount(), original = clone(data);
  const plan = app.prepareBackupImport(data);
  assert.equal(plan.summary.retained, 0);
  assert.deepEqual(clone(data), original);
  assert.deepEqual(snapshot(), before);
  app.previewBackupImport(JSON.stringify(data));
  handlers.get('restoreBackupSettings:change')({target: {checked: true}});
  handlers.get('cancelBackupRestore:click')();
  assert.deepEqual(snapshot(), before);
  assert.equal(mutationCount(), count);
});

test('older and newer same-ID imports keep current work and timer, retaining both differing versions', () => {
  const {app, draft, activate, values} = setup();
  const current = draft('same', 0, 125); activate(current);
  app.timer = {active: true, targetEndTime: 123456, minimumDuration: 120};
  values.set('timerTargetEnd', '123456');
  const timer = clone(app.timer), original = clone(app.session);
  for (const [stamp, weight] of [['2026-10-01T12:00:00Z', 95], ['2026-11-01T12:00:00Z', 140]]) {
    const incoming = draft('same', 0, weight);
    incoming.updatedAt = stamp; incoming.lastInteractionAt = stamp;
    assert.equal(app.importData(JSON.stringify({history: [], sessions: [incoming], timer: {targetEnd: '999'}})), true);
    assert.deepEqual(clone(app.session), original);
    assert.deepEqual(clone(app.timer), timer);
    assert.equal(values.get('timerTargetEnd'), '123456');
  }
  assert.equal(app.getSavedDrafts().length, 2);
  assert.equal(new Set(app.getSavedDrafts().map(item => item.recoveryId)).size, 2);
  assert.ok(app.getSavedDrafts().every(item => item.session.id === 'same'));
});

test('repeat import deduplicates recovery drafts despite object order and passive save timestamps', () => {
  const {app, draft, activate} = setup();
  activate(draft('active', 0, 125));
  const incoming = draft('incoming', 0, 95), data = {history: [], sessions: [incoming]};
  assert.equal(app.importData(JSON.stringify(data)), true);
  const changedOrder = Object.fromEntries(Object.entries(incoming).reverse());
  changedOrder.updatedAt = '2026-10-28T16:00:00Z';
  assert.equal(app.importData(JSON.stringify({history: [], sessions: [changedOrder]})), true);
  assert.equal(app.getSavedDrafts().length, 1);
});

test('anonymous legacy draft imports have stable identities and do not accumulate recovery copies', () => {
  for (const protectCurrent of [false, true]) {
    const {app, draft, activate} = setup();
    if (protectCurrent) activate(draft('active', 0, 125));
    const incoming = draft('legacy', 0, 95); delete incoming.id;
    const data = JSON.stringify({version: '2.4', sessions: [incoming]});
    assert.equal(app.importData(data), true);
    const count = app.getSavedDrafts().length;
    assert.equal(app.importData(data), true);
    assert.equal(app.getSavedDrafts().length, count);
  }
});

test('all recovery variants remain accessible and restoring one preserves the active draft', () => {
  const {app, draft, activate, values} = setup();
  activate(draft('current', 0, 130));
  const original = clone(app.session), writes = new Map();
  for (const [id, weight] of [['old-a', 90], ['old-b', 100], ['old-c', 110]]) app.retainSavedDraft(draft(id, 0, weight), writes);
  app.writeStorageTransaction(writes);
  values.delete(`gym_saved_draft_for_${app.session.dayId}`);
  assert.equal(app.getSavedDrafts().length, 3);
  const selected = app.getSavedDrafts().find(item => item.session.id === 'old-b');
  assert.equal(app.restoreSavedDraft(selected.recoveryId), true);
  assert.equal(app.session.id, 'old-b');
  const remaining = app.getSavedDrafts();
  assert.deepEqual(clone(remaining.map(item => item.session.id).sort()), ['current', 'old-a', 'old-c']);
  assert.deepEqual(clone(remaining.find(item => item.session.id === 'current').session), original);
  const exported = clone(app.createBackupData());
  assert.equal(exported.savedDrafts.length, 3);
  assert.ok(exported.savedDrafts.every(item => item.recoveryId));
  const fresh = setup();
  assert.equal(fresh.app.importData(JSON.stringify(exported)), true);
  assert.deepEqual(clone(fresh.app.getSavedDrafts().map(item => item.session.id).sort()), ['current', 'old-a', 'old-c']);
});

test('failed recovery restore preserves every version, selected workout, and timer', () => {
  const {app, draft, activate, snapshot, failOnce} = setup();
  activate(draft('current', 0, 130));
  const writes = new Map(), retained = app.retainSavedDraft(draft('old'), writes);
  app.writeStorageTransaction(writes);
  app.timer = {active: true, targetEndTime: 123456};
  const before = snapshot();
  failOnce(`gym_saved_draft_${retained.recoveryId}`);
  assert.equal(app.restoreSavedDraft(retained.recoveryId), false);
  assert.deepEqual(snapshot(), before);
});

test('imported archived overlaps cannot invalidate active work, including snapshot-only identities', () => {
  for (const snapshotOnly of [false, true]) {
    const {app, draft, activate, archive} = setup();
    activate(draft('active', 0, 125));
    const incoming = archive(app.session);
    if (snapshotOnly) delete incoming.sessionId;
    const plan = app.prepareBackupImport({history: [incoming]});
    assert.equal(plan.summary.overlapping, 1);
    assert.equal(app.applyBackupImport(plan), true);
    assert.equal(app.history.length, 0);
    assert.equal(app.session.id, 'active');
    assert.equal(app.loadSession().id, 'active');
  }
});

test('duplicate archive IDs keep local records and drafts already archived cannot double-count', () => {
  const {app, draft, archive} = setup();
  const session = draft('archived'), record = archive(session);
  app.history = [record];
  const changed = {...clone(record), dayTitle: 'Conflicting imported title'};
  const plan = app.prepareBackupImport({history: [changed], sessions: [session]});
  assert.equal(plan.summary.duplicates, 1);
  assert.equal(app.applyBackupImport(plan), true);
  assert.equal(app.history[0].dayTitle, record.dayTitle);
  const retained = app.getSavedDrafts().find(item => item.session.id === 'archived');
  assert.ok(retained);
  assert.equal(app.restoreSavedDraft(retained.recoveryId), false);
  assert.equal(app.history.length, 1);
  assert.match(app.renderRecoveryDrafts(), /already saved in Progress/);
});

test('unknown imported days remain listed and exported for later recovery', () => {
  const {app, draft} = setup();
  const incoming = draft('unknown'); incoming.dayId = 'custom-program-day';
  assert.equal(app.importData(JSON.stringify({history: [], sessions: [incoming]})), true);
  const retained = app.getSavedDrafts().find(item => item.session.id === 'unknown');
  assert.ok(retained);
  assert.equal(app.restoreSavedDraft(retained.recoveryId), false);
  assert.match(app.renderRecoveryDrafts(), /Restore this draft’s program/);
  assert.equal(app.createBackupData().savedDrafts[0].dayId, 'custom-program-day');
});

test('replacing the program retains active local days absent from the imported program', () => {
  const {app, draft, activate} = setup();
  activate(draft('local-removed-day', 0, 125));
  const original = clone(app.session);
  const routine = clone(app.routine.slice(1));
  assert.equal(app.importData(JSON.stringify({history: [], routine}), {restoreSettings: true}), true);
  const retained = app.getSavedDrafts().find(item => item.session.id === original.id);
  assert.ok(retained, 'the removed day must be visible in Recovery drafts');
  assert.deepEqual(clone(retained.session), original);
  assert.match(app.renderRecoveryDrafts(), /Restore this draft’s program/);
});

test('routine repair is staged with the import and a late failure rolls all keys back', () => {
  const {app, draft, snapshot, failOnce} = setup();
  const routine = clone(app.routine), exercise = routine[2].exercises[0];
  exercise.name = 'Smith Machine Incline Press (30°)';
  delete exercise.equipmentRepairVersion;
  const imported = draft('legacy-db', 2, 40), rows = imported.logs[exercise.id];
  rows.forEach(row => {delete row.exerciseName; row.weight = 40;});
  const before = snapshot();
  const plan = app.prepareBackupImport({routine, history: [], sessions: [imported]}, {restoreSettings: true});
  assert.deepEqual(snapshot(), before);
  const staged = JSON.parse(plan.writes.get(app.getSessionKey(imported.dayId)));
  assert.equal(staged.logs[exercise.id][0].exerciseName, exercise.name);
  assert.equal(staged.logs[exercise.id][0].weight, 40);
  failOnce(app.storageKeys.routineRev);
  assert.equal(app.applyBackupImport(plan), false);
  assert.deepEqual(snapshot(), before);
  assert.equal(app.applyBackupImport(plan), true);
  assert.equal(app.routine[2].exercises[0].name, 'Incline Dumbbell Bench Press');
  assert.equal(app.loadSession(2).logs[exercise.id][0].exerciseName, exercise.name);
});

test('stale previews reject both browser storage and in-memory changes without overwriting them', () => {
  for (const changeMemory of [false, true]) {
    const {app, values, draft, snapshot} = setup();
    const plan = app.prepareBackupImport({history: [], sessions: [draft()]});
    if (changeMemory) app.session.logs[app.routine[0].exercises[0].id][0].weight = 999;
    else values.set('external-change', 'keep');
    const changed = snapshot();
    assert.equal(app.applyBackupImport(plan), false);
    assert.deepEqual(snapshot(), changed);
    assert.match(app.toast, /Preview the backup again/);
  }
});

test('backup settings keep local matches by default and replace only after explicit selection', () => {
  const {app} = setup();
  app.exerciseNotes = {Lift: 'Local note'};
  app.wakeLockEnabled = false;
  const data = {history: [], exerciseNotes: {Lift: 'Backup note', New: 'New note'}, wakeLockEnabled: true};
  assert.equal(app.importData(JSON.stringify(data)), true);
  assert.equal(app.exerciseNotes.Lift, 'Local note');
  assert.equal(app.exerciseNotes.New, 'New note');
  assert.equal(app.wakeLockEnabled, false);
  assert.equal(app.importData(JSON.stringify(data), {restoreSettings: true}), true);
  assert.equal(app.exerciseNotes.Lift, 'Backup note');
  assert.equal(app.wakeLockEnabled, true);
});

test('export includes unsaved current edits even when local storage is full and uses honest wording', () => {
  const {app, values, failOnce, exported} = setup();
  const ex = app.routine[0].exercises[0];
  app.session.logs[ex.id][0].weight = 147.5;
  failOnce(app.storageKeys.lastBackupTime);
  assert.equal(app.exportData(), true);
  assert.equal(exported().sessions.find(session => session.id === app.session.id).logs[ex.id][0].weight, 147.5);
  assert.equal(values.has(app.storageKeys.lastBackupTime), false);
  assert.match(app.toast, /Download requested/);
  assert.doesNotMatch(app.toast, /successfully|backed up/i);
});

test('failed download leaves export timestamp unchanged and import never claims a new export', () => {
  const {app, values, failDownload} = setup();
  values.set(app.storageKeys.lastBackupTime, '12345');
  failDownload();
  assert.equal(app.exportData(), false);
  assert.equal(values.get(app.storageKeys.lastBackupTime), '12345');
  assert.match(app.toast, /Could not request/);
  assert.equal(app.importData(JSON.stringify({version: '2.4', history: []})), true);
  assert.equal(values.get(app.storageKeys.lastBackupTime), '12345');
  assert.match(app.getBackupStatusText(), /Last export requested/);
});

test('reserved recovery IDs stay visible and repeat imports remain deduplicated', () => {
  const {app, draft} = setup();
  const incoming = {...draft('for_workout'), recoveryId: 'for_slot'};
  assert.equal(app.importData(JSON.stringify({history: [], savedDrafts: [incoming]})), true);
  assert.equal(app.getSavedDrafts().length, 1);
  assert.equal(app.getSavedDrafts()[0].session.id, 'for_workout');
  assert.equal(app.importData(JSON.stringify({history: [], savedDrafts: [incoming]})), true);
  assert.equal(app.getSavedDrafts().length, 1);
});

test('separate dated anonymous legacy workouts keep distinct logical identities after finishing one', () => {
  const {app, draft, activate} = setup(); activate(draft('current'));
  const one=draft(undefined), two=draft(undefined);
  delete one.id; delete two.id;
  one.startTime=one.createdAt='2026-10-01T17:00:00Z';
  two.startTime=two.createdAt='2026-10-08T17:00:00Z';
  const data={history: [], sessions:[one,two]};
  assert.equal(app.importData(JSON.stringify(data)),true);
  const recovered=app.getSavedDrafts(); assert.equal(recovered.length,2);
  assert.notEqual(recovered[0].session.id,recovered[1].session.id);
  assert.equal(app.importData(JSON.stringify(data)),true);assert.equal(app.getSavedDrafts().length,2);
  assert.equal(app.restoreSavedDraft(recovered[0].recoveryId),true);
  assert.equal(app.finishSession(),true);
  assert.equal(app.restoreSavedDraft(recovered[1].recoveryId),true);
});

test('imported recovery loads never replace an available normal progression baseline', () => {
  const {app}=setup(); const name=app.routine[0].exercises[0].name;
  app.lastWeights={[name]:{date:'2026-10-01',sets:[{weight:100,reps:8}]}};
  const recovery={date:'2026-10-20',deload:true,sets:[{weight:80,reps:8}]};
  assert.equal(app.importData(JSON.stringify({history:[],lastWeights:{[name]:recovery}})),true);
  assert.equal(app.lastWeights[name].sets[0].weight,100);
  assert.equal(app.importData(JSON.stringify({history:[{id:'recovery',date:'2026-10-20',deload:true,exercises:{[name]:{sets:recovery.sets}}}],lastWeights:{[name]:{...recovery,deload:false}}})),true);
  assert.equal(app.lastWeights[name].sets[0].weight,100);
});

test('older imported equipment is reconciled before it can show a new machine label or setup', () => {
  const {app,draft}=setup();const routine=clone(app.routine), ex=routine[2].exercises[0];
  ex.name='Smith Machine Incline Press (30°)';
  const incoming=draft('old-equipment',2,40);
  incoming.logs[ex.id].forEach(set=>{set.exerciseName=ex.name;set.weight=40;});
  assert.equal(app.importData(JSON.stringify({routine,history:[],sessions:[incoming]})),true);
  const restored=app.loadSession(2),view=Object.assign(Object.create(app),{session:restored});
  assert.equal(view.getEffectiveExerciseName(ex.id,app.routine[2].exercises[0]),ex.name);
  assert.equal(restored.logs[ex.id][0].weight,40);
  const count=app.getSavedDrafts().length;
  assert.equal(app.importData(JSON.stringify({routine,history:[],sessions:[incoming]})),true);
  assert.equal(app.getSavedDrafts().length,count);
});

test('deliberate routine replacement preserves the original equipment of active and retained drafts', () => {
  const {app,draft,activate}=setup();const current=draft('smith-active',2,90);activate(current);
  const routine=clone(app.routine), ex=routine[2].exercises[0],original=ex.name;
  ex.name='Flat Dumbbell Bench Press';
  assert.equal(app.importData(JSON.stringify({routine,history:[]}),{restoreSettings:true}),true);
  assert.equal(app.routine[2].exercises[0].name,ex.name);
  assert.equal(app.getEffectiveExerciseName(ex.id,app.routine[2].exercises[0]),original);
  assert.equal(app.session.logs[ex.id][0].weight,90);
});

test('malformed skipped metadata is rejected before any storage mutation', () => {
  const {app,draft,snapshot}=setup();
  for(const flag of [true,'yes']) {
    const incoming=draft('invalid');const set=Object.values(incoming.logs)[0][0];set.skipped=flag;
    const before=snapshot();assert.throws(()=>app.prepareBackupImport({sessions:[incoming]}),/sessions/);assert.deepEqual(snapshot(),before);
  }
});

test('replacing the program persists corrected weights even when the normalized drafts compare equal', () => {
  const { app, values, activate, snapshot, failOnce } = setup();
  const routine = clone(app.routine), ex = routine[2].exercises[0];
  const old = app.routine[2].exercises[0];
  Object.assign(old, {name: 'Smith Machine Incline Press (30°)', increment: 10, startingWeight: '110', needsBaseline: false});
  const machine = app.initNewSession(2);
  activate(machine);
  const history = [{id: 'db', date: '2026-01-01', exercises: {
    [ex.name]: {sets: [1, 2, 3].map(setNum => ({setNum, weight: 30, reps: 8, completed: true}))}
  }}];
  const imported = clone(machine);
  for (const collection of [imported.logs, imported.initialLogs]) {
    collection[ex.id].forEach(row => Object.assign(row, {exerciseName: ex.name, weight: 35, reps: 6}));
  }
  const backup = {routine, routineRev: '25', history, sessions: [imported]};
  const restore = () => app.prepareBackupImport(backup, {restoreSettings: true});
  const before = snapshot(), plan = restore();
  assert.deepEqual(snapshot(), before);
  const key = app.getSessionKey(machine.dayId);
  const staged = JSON.parse(plan.writes.get(key));
  assert.deepEqual(staged.logs[ex.id], imported.logs[ex.id]);
  assert.deepEqual(staged.initialLogs, staged.logs);
  failOnce(app.storageKeys.routineRev);
  assert.equal(app.applyBackupImport(plan), false);
  assert.deepEqual(snapshot(), before);
  assert.equal(app.applyBackupImport(restore()), true);
  assert.equal(app.applyBackupImport(restore()), true);
  assert.deepEqual(JSON.parse(values.get(key)).logs[ex.id], imported.logs[ex.id]);
  assert.equal(app.getSavedDrafts().length, 0);
  assert.equal(app.history.length, 1);
});

test('a legacy recovery with inferred equipment and rep labels deduplicates, but an edited version survives', () => {
  const {app, values} = setup();
  const session = app.initNewSession(2), ex = app.routine[2].exercises[0];
  const incoming = clone(session);
  incoming.recoveryId = 'keep';
  delete incoming.logs[ex.id][0].targetReps;
  session.logs[ex.id][0].targetReps = '5–7';
  session.swaps[ex.id] = app.getExerciseSnapshot(ex);
  values.set('gym_saved_draft_keep', JSON.stringify(session));
  const plan = () => app.prepareBackupImport({history: [], savedDrafts: [incoming], routineRev: '24'});
  assert.equal(plan().summary.retained, 0);
  incoming.logs[ex.id][0].weight = 125;
  assert.equal(plan().summary.retained, 1);
});

test('a second restore does not attach the previous machine load to a dumbbell plan', () => {
  const {app, activate} = setup();
  const original = app.initNewSession(2), ex = app.routine[2].exercises[2];
  for (const rows of [original.logs, original.initialLogs]) {
    rows[ex.id].forEach(row => Object.assign(row, {exerciseName: 'Machine Overhead Shoulder Press', weight: 155}));
  }
  activate(original);
  const data = {routine: clone(app.routine), history: [], sessions: [clone(original)]};
  assert.equal(app.importData(JSON.stringify(data), {restoreSettings:true}), true);
  const repaired = app.loadSession(2);
  assert.ok(repaired.logs[ex.id].every(row => row.exerciseName === ex.name && row.weight === null && row.needsBaseline));
  assert.equal(app.hasSessionProgress(repaired), false);
});

function beforeFridayHipWork() {
  const fixture = setup();
  const {app, values} = fixture;
  const friday = app.routine[1];
  delete friday.fridayHipVersion;
  delete friday.v53PrescriptionVersion;
  friday.exercises.splice(4, 2);
  values.set('routine', JSON.stringify(app.routine));
  values.set('routineRev', '25');
  return fixture;
}

test('Friday hip work upgrades live and recovery drafts atomically without touching prior sets', () => {
  const {app, values, draft, snapshot, failOnce} = beforeFridayHipWork();
  const current = draft('active-friday', 1, 180);
  current.logs.fri___lower_a_ex4[0].skipped = true;
  const entries = [[app.getSessionKey(current.dayId), current], ['gym_saved_draft_old', draft('old', 1, 160)]];
  for (const [key, session] of entries) values.set(key, JSON.stringify(session));
  const before = snapshot();
  failOnce('routineRev');
  assert.equal(app.loadRoutine()[1].exercises.length, 5);
  assert.deepEqual(snapshot(), before);
  app.routine = app.loadRoutine();
  const friday = app.routine[1], monday = app.routine[4];
  assert.equal(app.getWorkingSetCounts(app.initNewSession(4)).total, 19);
  assert.deepEqual(Array.from(friday.exercises.slice(4), ex => ex.name),
    ['Seated Hip Abduction', 'Seated Hip Adduction', 'Kneeling Cable Crunch']);
  for (const ex of friday.exercises.slice(4, 6)) {
    const other = monday.exercises.find(item => item.name === ex.name);
    assert.notEqual(ex.id, other.id);
    assert.equal(ex.sets + other.sets, 4);
    assert.deepEqual([ex.sets, ex.targetReps, ex.restSeconds, ex.superset], [2, '12–20', 75, null]);
    assert.equal(ex.previousExercise, undefined);
  }
  for (const [key, prior] of entries) {
    const upgraded = JSON.parse(values.get(key));
    assert.equal(app.getWorkingSetCounts(upgraded).total, 19);
    assert.deepEqual(upgraded.exerciseOrder, Array.from(friday.exercises, ex => ex.id));
    assert.equal(upgraded.id, prior.id);
    for (const id of Object.keys(prior.logs)) assert.deepEqual(upgraded.logs[id], clone(prior.logs[id]));
    for (const ex of friday.exercises.slice(4, 6)) assert.deepEqual(upgraded.logs[ex.id], upgraded.initialLogs[ex.id]);
  }
  const saved = snapshot();
  app.loadRoutine();
  assert.deepEqual(snapshot(), saved);
});

test('reimporting a pre-v48 Friday backup adds both machines once and keeps a single draft', () => {
  const {app, draft} = beforeFridayHipWork();
  const data = JSON.stringify({routine: app.routine, routineRev: '25', history: [], sessions: [draft('friday', 1)]});
  for (let i = 0; i < 2; i++) {
    assert.equal(app.importData(data, {restoreSettings: true}), true);
    assert.equal(app.routine[1].exercises.length, 7);
    assert.equal(app.getWorkingSetCounts(app.loadSession(1)).total, 19);
    assert.equal(app.getSavedDrafts(app.routine[1].id).length, 0);
  }
});

test('Friday respects an existing custom machine and later intentional removal', () => {
  const {app} = beforeFridayHipWork();
  const day = app.routine[1];
  day.exercises.splice(4, 0, {...app.routine[4].exercises.find(ex => ex.name === 'Seated Hip Abduction'), id: 'custom', sets: 3});
  app.saveRoutine();
  app.routine = app.loadRoutine();
  assert.equal(app.routine[1].exercises.length, 7);
  assert.equal(app.routine[1].exercises[4].sets, 3);
  app.routine[1].exercises.splice(5, 1);
  app.saveRoutine();
  assert.equal(app.loadRoutine()[1].exercises.length, 6);
});

test('untouched leg days use newer loads from the other day while edited drafts stay intact', () => {
  for (const index of [1, 4]) {
    const {app, values} = setup();
    const session = app.initNewSession(index);
    const key = app.getSessionKey(session.dayId);
    const machines = app.routine[index].exercises.filter(ex => ex.name.startsWith('Seated Hip '));
    assert.equal(machines.length, 2);
    values.set(key, JSON.stringify(session));
    app.history = [{date: '2026-10-29T10:00:00Z', dayId: app.routine[index === 1 ? 4 : 1].id,
      exercises: Object.fromEntries(machines.map((ex, i) => [ex.name, {sets: [1, 2].map(setNum =>
        ({setNum, weight: 70 + i * 10, reps: 14, completed: true}))}]))}];
    const refreshed = app.loadSession(index);
    assert.deepEqual(Array.from(machines, ex => refreshed.logs[ex.id][0].weight), [70, 80]);
    assert.equal(app.hasSessionProgress(refreshed), false);
    session.logs[machines[0].id][0].weight = 45;
    values.set(key, JSON.stringify(session));
    assert.deepEqual(clone(app.loadSession(index).logs), clone(session.logs));
  }
});

function pastLift(name, weight, reps = 7, id = 'prior', date = '2026-10-20') {
  return { id, date, exercises: { [name]: { sets: [1, 2, 3].map(setNum =>
    ({ setNum, weight, reps, completed: true })) } } };
}

test('restored history repairs untouched blank and default targets on every day even if cached later', () => {
  for (const mode of ['historyOnly', 'legacy', 'full']) {
    const {app, values} = setup();
    const sessions = app.routine.map((day, index) => app.initNewSession(index));
    for (const session of sessions) values.set(app.getSessionKey(session.dayId), JSON.stringify(session));
    const history = app.routine.flatMap(day => day.exercises.map((ex, i) =>
      pastLift(ex.name, 30 + i, 7, ex.id)));
    assert.equal(app.importData(JSON.stringify({history, sessions: mode === 'full' ? sessions : []}),
      {historyOnly: mode === 'historyOnly'}), true);
    assert.equal(app.historyCoverage().missing.length, 0);
    app.routine.forEach((day, i) => {
      const loaded = app.loadSession(i);
      assert.equal(app.hasSessionProgress(loaded), false);
      assert.deepEqual(clone(loaded.logs), clone(app.initNewSession(i).logs));
      for (const ex of day.exercises) {
        assert.equal(loaded.logs[ex.id][0].needsBaseline, false);
        assert.ok(loaded.logs[ex.id][0].weight > 0);
      }
    });
    assert.deepEqual(clone(app.session.logs), clone(app.initNewSession(app.activeDayIndex).logs));
  }
});

test('history-only merge is previewable, rollback-safe, idempotent and keeps newer work and settings', () => {
  const {app, values, draft, activate, snapshot, failOnce, mutationCount} = setup();
  const [ex, other] = app.routine[0].exercises;
  const current = draft('in-progress', 0, 137.5);
  current.logs[other.id][1].skipped = true;
  activate(current);
  app.timer = {active: true, targetEndTime: 123456};
  values.set('timerTargetEnd', '123456');
  values.set('gym_saved_draft_recovery', JSON.stringify(draft('keep', 1)));
  app.history = [pastLift(ex.name, 115, 7, 'recent', '2026-10-26')];
  app.saveHistory();
  const incoming = {history: [pastLift(ex.name, 110), pastLift(other.name, 77, 9, 'other'),
    pastLift(ex.name, 999, 10, 'recent'), {...pastLift(ex.name, 900, 10, 'overlap'), sessionId: current.id}],
    sessions: [draft('ignore')], savedDrafts: [draft('ignored')], timer: {targetEnd: 1}, routine: [app.routine[1]],
    machineSettings: {other: 'ignored'}, exercisePreferences: {[ex.name]:{increment: 1}},
    lastWeights: {[ex.name]:{date:'2026-11-19', sets:[{weight:999, reps:8}]}}};
  const before = snapshot(), local = clone(app.session);
  const plan = () => app.prepareBackupImport(incoming, {historyOnly:true});
  const staged = plan();
  assert.deepEqual([staged.summary.added, staged.summary.duplicates, staged.summary.overlapping], [2,1,1]);
  assert.equal(staged.summary.coverage.matched, 2);
  assert.deepEqual([...staged.writes.keys()], ['history','lastWeights']);
  assert.deepEqual(snapshot(), before);
  failOnce('lastWeights');
  assert.equal(app.applyBackupImport(staged), false);
  assert.deepEqual(snapshot(), before);
  assert.equal(app.applyBackupImport(plan()), true);
  assert.deepEqual(clone(app.session), local);
  assert.deepEqual(clone(app.loadSession()), local);
  assert.deepEqual(clone(app.timer), before.timer);
  assert.equal(app.activeDayIndex, 0);
  assert.equal(app.getPreviousExercisePerformance(ex.name).sets[0].weight, 115);
  assert.equal(app.getPersonalRecord(ex.name).maxWeight, 115);
  assert.equal(app.getPreviousExercisePerformance(other.name).sets[0].weight, 77);
  assert.equal(app.history.length, 3);
  for (const [key, value] of before.storage) if (key !== 'history') assert.equal(values.get(key), value);
  const count = mutationCount();
  assert.equal(app.applyBackupImport(plan()), true);
  assert.equal(mutationCount(), count);
  assert.equal(app.history.length, 3);
});

test('partial imports leave edited, swapped, skipped, legacy and warm-up drafts alone', () => {
  const {app, values} = setup();
  const [ex] = app.routine[2].exercises;
  app.history = [pastLift(ex.name, 47.5)];
  for (const edit of [
    s => s.logs[ex.id][0].weight = 32,
    s => s.logs[ex.id][1].skipped = true,
    s => s.logs[ex.id][2].completed = true,
    s => s.swaps[ex.id] = {name: 'Another press'},
    s => s.warmups[ex.id] = [{weight: 15, reps: 10}],
    s => delete s.initialLogs,
    s => s.startTime = '2026-10-28T17:00:00Z'
  ]) {
    const saved = app.initNewSession(2);
    for (const logs of [saved.logs, saved.initialLogs]) logs[ex.id][0].weight = 27;
    edit(saved);
    values.set(app.getSessionKey(saved.dayId), JSON.stringify(saved));
    assert.deepEqual(clone(app.loadSession(2)), clone(saved));
  }
});

test('dated previous sets keep original positions, aliases and numeric legacy progression without mixing equipment', () => {
  const {app} = setup();
  const [ex] = app.routine[1].exercises;
  const recent = pastLift('Hack Squat Machine', '145', '8', 'latest', '2026-10-24');
  app.history = [recent, pastLift(ex.name, 120),
    {...pastLift(ex.name, 90, 6, 'recovery','2026-10-25'), deload:true},
    pastLift('45° Leg Press', 330, 12, 'sled', '2026-10-26')];
  assert.equal(app.getSetTarget(ex, 0).targetWeight, 155);
  assert.equal(app.previousSetsSummary(ex.name), 'Oct 24 · 145 lb × 8 / 8 / 8');
  const sets = recent.exercises['Hack Squat Machine'].sets;
  sets[1].completed = false;
  sets[2].weight = 135;
  assert.equal(app.previousSetsSummary(ex.name), 'Oct 24 · S1 145 lb × 8 · S3 135 lb × 8');
  assert.equal(app.getSetTarget(ex, 0).isProgressionIncrease, false);
  assert.equal(sets[0].weight, '145');
  assert.equal(app.getPreviousExercisePerformance('Other press'), null);
});

test('one tap fills only blank pending rows with matching equipment and set numbers, never edited reps', () => {
  const {app, activate, draft, snapshot, failOnce} = setup();
  const [ex, other, third] = app.routine[2].exercises;
  const session = draft('active', 2, 50);
  const [first, second, thirdSet] = session.logs[ex.id];
  Object.assign(second, {weight: null, reps: 11, needsBaseline: true});
  Object.assign(thirdSet, {weight: null, skipped: true});
  const rows = session.logs[other.id];
  rows[0].weight = 0;
  rows[1].weight = '';
  rows[2].weight = null;
  rows[2].exerciseName = 'Different machine';
  session.swaps[third.id] = {name:'Different press'};
  activate(session);
  const last = pastLift(ex.name, 45);
  last.exercises[ex.name].sets[1].weight = 42.5;
  last.exercises[other.name] = {sets: [{weight:80, reps:8, setNum:1}, {weight:75, reps:8, setNum:3}]};
  last.exercises[third.name] = {sets: [{weight:100, reps:9}]};
  app.history = [last];
  const expected = clone(session);
  Object.assign(expected.logs[ex.id][1], {weight:42.5, needsBaseline:false});
  const before = snapshot();
  failOnce(app.getSessionKey(session.dayId));
  assert.equal(app.fillMissingWorkoutLoads(), false);
  assert.deepEqual(snapshot(), before);
  assert.equal(app.fillMissingWorkoutLoads(), true);
  assert.equal(app.fillMissingWorkoutLoads(), false);
  assert.deepEqual(clone(app.session.logs), expected.logs);
  assert.deepEqual(clone(app.loadSession(2).logs), expected.logs);
  assert.equal(app.session.startTime, expected.startTime);
  assert.equal(first.weight, 50);
});
