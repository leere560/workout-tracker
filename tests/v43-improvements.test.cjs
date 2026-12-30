const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');

const clone = value => JSON.parse(JSON.stringify(value));

function createHarness() {
  let now = Date.parse('2026-12-07T18:00:00Z');
  let failKey = null;
  const values = new Map();
  const elements = new Map();
  const classList = { add() {}, remove() {}, contains() { return false; } };

  const makeEl = (tagName = 'div', id = '') => ({
    tagName: tagName.toUpperCase(),
    id,
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    className: '',
    classList,
    open: false,
    hidden: false,
    disabled: false,
    addEventListener() {},
    setAttribute() {},
    getAttribute() { return null; },
    appendChild(child) { return child; },
    contains() { return false; },
    focus() {},
    remove() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    click() {}
  });

  const getEl = id => {
    if (!elements.has(id)) elements.set(id, makeEl('div', id));
    return elements.get(id);
  };

  const localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey) {
        failKey = null;
        throw new Error('Quota exceeded');
      }
      values.set(key, String(value));
    },
    removeItem: key => values.delete(key),
    key: i => [...values.keys()][i],
    get length() { return values.size; }
  };

  const context = vm.createContext({
    console: { error() {}, log() {}, warn() {}, info() {} },
    localStorage,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    HTMLElement: function HTMLElement() {},
    document: {
      addEventListener() {},
      getElementById: getEl,
      querySelector() { return null; },
      querySelectorAll() { return []; },
      createElement: tag => makeEl(tag),
      activeElement: null,
      body: { classList, appendChild() {} }
    },
    window: { matchMedia: () => ({ matches: false }) },
    navigator: {},
    setInterval: () => 1,
    clearInterval() {},
    setTimeout: () => 1,
    clearTimeout() {},
    confirm: () => true,
    alert() {}
  });

  loadApp(context, { includeData: true });
  const app = Object.create(context.App.prototype);
  const keys = [
    'routine', 'history', 'lastWeights', 'routineRev', 'machineSettings',
    'equipmentSettings', 'exerciseNotes', 'exercisePreferences', 'wakeLockEnabled',
    'deloadActive', 'deloadStartDate', 'lastBackupTime', 'timerTargetEnd', 'timerTotalDuration'
  ];
  app.storageKeys = Object.fromEntries(keys.map(k => [k, k]));
  app.storageKeys.currentSessionPrefix = 'gym_session_';
  app.storageKeys.legacyCurrentSession = 'legacy';

  Object.assign(app, {
    routine: vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', context),
    history: [],
    lastWeights: {},
    machineSettings: {},
    equipmentSettings: {},
    exerciseNotes: {},
    exercisePreferences: {},
    deloadActive: false,
    deloadStartDate: 0,
    wakeLockEnabled: true,
    activeDayIndex: 4,
    activeView: 'workout',
    selectedProgressExercise: null,
    earlierWorkoutsLimit: 15,
    timer: { active: false, intervalId: null, totalDuration: 120, minimumDuration: 120, remaining: 0, startedAt: 0, targetEndTime: 0, source: null },
    timerDockEl: { classList },
    timerDisplayEl: getEl('timerDisplay'),
    timerProgressBarEl: { style: {} },
    exerciseListEl: getEl('exerciseList'),
    sessionInfoEl: getEl('sessionInfo'),
    analyticsContentEl: getEl('analyticsContent'),
    routineEditorEl: getEl('routineEditor'),
    summaryModalEl: getEl('summaryModal'),
    summaryContentEl: getEl('summaryContent'),
    swapModalEl: getEl('swapModal'),
    swapContentEl: getEl('swapContent'),
    quickHistoryModalEl: getEl('quickHistoryModal'),
    quickHistoryContentEl: getEl('quickHistoryContent'),
    swapModalTitleEl: getEl('swapModalTitle'),
    quickHistoryTitleEl: getEl('quickHistoryTitle'),
    showToast() {},
    requestWakeLock() {},
    releaseWakeLock() {},
    triggerHaptic() {},
    primeAudioContext() {},
    requestNotificationPermission() {},
    playTimerAlarm() {}
  });
  app.session = app.initNewSession(app.activeDayIndex);
  app.selectionLocalDate = app.getLocalDateKey(new context.Date());
  app.saveCurrentSession();

  return {
    app,
    context,
    values,
    getEl,
    failOnce: key => { failKey = key; },
    snapshot: () => [...values].sort(([a], [b]) => a.localeCompare(b))
  };
}

test('Progress lift dropdown deduplicates aliased exercise names to canonical entries', () => {
  const { app, getEl } = createHarness();
  app.history = [
    {
      id: 'h1',
      date: '2026-11-10T18:00:00Z',
      dayTitle: 'Mon - Lower B',
      totalCompletedSets: 3,
      totalVolume: 5400,
      exercises: {
        'Horizontal Leg Press': { sets: [{ setNum: 1, weight: 225, reps: 8, completed: true }] },
        'Machine Ab Crunch': { sets: [{ setNum: 1, weight: 70, reps: 12, completed: true }] }
      }
    },
    {
      id: 'h2',
      date: '2026-11-17T18:00:00Z',
      dayTitle: 'Fri - Lower A',
      totalCompletedSets: 3,
      totalVolume: 3600,
      exercises: {
        'Hack Squat (or 45° Leg Press)': { sets: [{ setNum: 1, weight: 180, reps: 8, completed: true }] }
      }
    }
  ];

  app.renderAnalytics();
  const html = getEl('analyticsContent').innerHTML;
  const selectMatch = html.match(/<select[^>]*id="progressExerciseSelect"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(selectMatch);
  const options = [...selectMatch[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);

  assert.equal(options.filter(o => o === '45° Leg Press').length, 1);
  assert.equal(options.includes('Horizontal Leg Press'), false);
  assert.equal(options.filter(o => o === 'Hack Squat').length, 1);
  assert.equal(options.includes('Hack Squat (or 45° Leg Press)'), false);
  assert.equal(options.filter(o => o === 'Machine Crunch').length, 1);
  assert.equal(options.includes('Machine Ab Crunch'), false);
  assert.equal(app.selectedProgressExercise, 'Hack Squat');
});

test('plate-loaded exercises default to plates-only with accurate per-side plate breakdowns on working and warm-up sets', () => {
  const { app } = createHarness();

  assert.equal(app.getLoadConvention('45° Leg Press'), 'plates-only');
  assert.equal(app.getLoadConvention('Leg Press Calf Press'), 'plates-only');
  assert.equal(app.getLoadConvention('Hack Squat'), 'plates-only');
  assert.equal(app.getLoadConvention('Smith Machine Incline Press (30°)'), 'plates-only');
  assert.equal(app.getLoadConvention('Leg Extension'), 'total');
  assert.equal(app.getLoadConvention('Standing Dumbbell Lateral Raise'), 'per-hand');
  assert.equal(app.getLoadConvention('Barbell Romanian Deadlift'), 'total');

  assert.equal(app.formatPlateBreakdown(270, 'plates-only'), '135/side · 3×45');
  assert.equal(app.formatPlateBreakdown(180, 'plates-only'), '90/side · 2×45');
  assert.equal(app.formatPlateBreakdown(140, 'plates-only'), '70/side · 45 + 25');
  assert.equal(app.formatPlateBreakdown(90, 'plates-only'), '45/side · 1×45');
  assert.equal(app.formatPlateBreakdown(155, 'plates-only'), '77.5/side · 45 + 25 + 5 + 2.5');
  assert.equal(app.formatPlateBreakdown(101, 'plates-only'), '50.5/side');
  assert.equal(app.formatPlateBreakdown(0, 'plates-only'), '');
  assert.equal(app.formatPlateBreakdown(null, 'plates-only'), '');
  assert.equal(app.formatPlateBreakdown(270, 'total'), '');

  // Monday 45° Leg Press defaults to 180 lb -> 90/side · 2×45 and renders plate breakdown on working + warm-up sets
  const press = app.findExerciseById('mon__lower_b_ex2');
  const cardHtml = app.renderExerciseCard(press, false);
  assert.match(cardHtml, /plates only; exclude sled \/ bar/);
  assert.match(cardHtml, /90\/side · 2×45/);

  app.revealWorkoutSet = () => {};
  app.addWarmupSets(press.id);
  const warmupHtml = app.renderWarmupSets(press);
  assert.match(warmupHtml, /45\/side · 1×45/); // 50% of 180 = 90 lb -> 45/side · 1×45

  // Live DOM update on updateSetWeight and updateWarmupSet
  const livePlate = { textContent: '', hidden: true };
  const liveWarmupPlate = { textContent: '', hidden: true };
  app.exerciseListEl.querySelector = sel => {
    if (sel.startsWith('.set-row')) return { querySelector: s => (s === '.plate-breakdown' ? livePlate : null) };
    if (sel.startsWith('.warmup-plate-breakdown')) return liveWarmupPlate;
    return null;
  };
  app.updateSetWeight(press.id, 0, 270);
  assert.equal(livePlate.textContent, '135/side · 3×45');
  assert.equal(livePlate.hidden, false);

  app.updateWarmupSet(press.id, 0, 'weight', 140);
  assert.equal(liveWarmupPlate.textContent, '70/side · 45 + 25');
  assert.equal(liveWarmupPlate.hidden, false);

  // Overriding convention to total hides breakdown
  app.exercisePreferences['45° Leg Press'] = { loadConvention: 'total' };
  const totalHtml = app.renderExerciseCard(press, false);
  assert.match(totalHtml, /Weight in lbs · total load/);
  assert.doesNotMatch(totalHtml, /135\/side/);
});

test('Routine Editor lets users toggle superset lead-off exercise cleanly', () => {
  const { app, getEl } = createHarness();
  const wedId = 'wed___upper_a';
  const tricep = app.routine[0].exercises.find(e => e.id === 'wed___upper_a_ex5');
  const bicep = app.routine[0].exercises.find(e => e.id === 'wed___upper_a_ex6');

  app.openExerciseEditorModal(wedId, bicep.id);
  assert.match(getEl('summaryContent').innerHTML, /id="editExLeadWorking"/);

  // Enable leadWorking on Cable Biceps Curl
  assert.equal(app.saveRoutineExercise(wedId, bicep.id, {
    name: bicep.name,
    muscle: bicep.muscle,
    sets: bicep.sets,
    targetReps: bicep.targetReps,
    restSeconds: bicep.restSeconds,
    increment: bicep.increment,
    isOptional: false,
    partnerId: tricep.id,
    supersetRestSeconds: 60,
    leadWorking: true,
    notes: bicep.notes
  }), true);
  assert.equal(app.findExerciseById(bicep.id).superset.leadWorking, true);
  assert.equal(app.findExerciseById(tricep.id).superset.leadWorking, undefined);
  assert.match(app.findExerciseById(bicep.id).superset.tip, /Triceps Rope Pushdown warm-ups first/);

  // Editing Triceps Rope Pushdown with leadWorking: false preserves leadWorking on Cable Biceps Curl
  assert.equal(app.saveRoutineExercise(wedId, tricep.id, {
    name: tricep.name,
    muscle: tricep.muscle,
    sets: tricep.sets,
    targetReps: tricep.targetReps,
    restSeconds: tricep.restSeconds,
    increment: tricep.increment,
    isOptional: false,
    partnerId: bicep.id,
    supersetRestSeconds: 75,
    leadWorking: false,
    notes: tricep.notes
  }), true);
  assert.equal(app.findExerciseById(bicep.id).superset.leadWorking, true);
  assert.equal(app.findExerciseById(bicep.id).superset.restSeconds, 75);

  // Unchecking leadWorking on Cable Biceps Curl itself clears it cleanly
  assert.equal(app.saveRoutineExercise(wedId, bicep.id, {
    name: bicep.name,
    muscle: bicep.muscle,
    sets: bicep.sets,
    targetReps: bicep.targetReps,
    restSeconds: bicep.restSeconds,
    increment: bicep.increment,
    isOptional: false,
    partnerId: tricep.id,
    supersetRestSeconds: 60,
    leadWorking: false,
    notes: bicep.notes
  }), true);
  assert.equal(app.findExerciseById(bicep.id).superset.leadWorking, undefined);
  assert.equal(app.findExerciseById(tricep.id).superset.leadWorking, undefined);
});

test('Friday Hack Squat clarifies name, preserves legacy history/setup, upgrades v42 routines atomically, and respects custom edits', () => {
  const { app, values, failOnce, snapshot } = createHarness();
  const friId = 'fri___lower_a';
  const friIdx = app.routine.findIndex(d => d.id === friId);

  // Verify default Friday routine & alias carryover
  const defaultHack = app.findExerciseById('fri___lower_a_ex1');
  assert.equal(defaultHack.name, 'Hack Squat');
  assert.equal(app.getCanonicalExerciseName('Hack Squat (or 45° Leg Press)'), 'Hack Squat');
  assert.ok(app.getSubstitutionsForExercise('Hack Squat', defaultHack).some(s => s.name === '45° Leg Press'));

  app.equipmentSettings = { 'Hack Squat (or 45° Leg Press)': 'Stop #2' };
  app.history = [{
    id: 'h_hack',
    date: '2026-11-20T18:00:00Z',
    dayId: friId,
    dayTitle: 'Fri - Lower A',
    exercises: { 'Hack Squat (or 45° Leg Press)': { sets: [{ setNum: 1, weight: 180, reps: 8, completed: true }] } }
  }];
  assert.equal(app.getEquipmentSetting('Hack Squat'), 'Stop #2');
  assert.equal(app.getPreviousExercisePerformance('Hack Squat').sets[0].weight, 180);

  // Simulate v42 routine + untouched & retained drafts
  const v42 = clone(app.routine);
  const v42Fri = v42.find(d => d.id === friId);
  v42Fri.exercises[0].name = 'Hack Squat (or 45° Leg Press)';
  delete v42Fri.hackSquatClarifyVersion;
  app.routine = clone(v42);
  const untouched = app.initNewSession(friIdx);
  const progressed = app.initNewSession(friIdx);
  progressed.id = 'retained-fri';
  Object.assign(progressed.logs.fri___lower_a_ex1[0], { weight: 190, reps: 8, completed: true });

  values.set('routine', JSON.stringify(v42));
  values.set('routineRev', '23');
  values.set(app.getSessionKey(friId), JSON.stringify(untouched));
  values.set('gym_saved_draft_fri', JSON.stringify(progressed));

  const before = snapshot();
  failOnce('routineRev');
  app.loadRoutine();
  assert.deepEqual(snapshot(), before);

  app.routine = app.loadRoutine();
  const upgradedFri = app.routine.find(d => d.id === friId);
  assert.equal(upgradedFri.exercises[0].name, 'Hack Squat');
  assert.equal(upgradedFri.hackSquatClarifyVersion, 1);

  const savedUntouched = JSON.parse(values.get(app.getSessionKey(friId)));
  assert.ok(savedUntouched.logs.fri___lower_a_ex1.every(r => r.exerciseName === 'Hack Squat'));
  assert.equal(app.hasSessionProgress(savedUntouched), false);

  const savedRetained = JSON.parse(values.get('gym_saved_draft_fri'));
  assert.equal(savedRetained.logs.fri___lower_a_ex1[0].weight, 190);
  assert.equal(savedRetained.logs.fri___lower_a_ex1[0].exerciseName, 'Hack Squat (or 45° Leg Press)');

  // Deliberate later edit is preserved across reloads
  const custom = clone(app.routine);
  custom.find(d => d.id === friId).exercises[0].name = 'Pendulum Squat';
  values.set('routine', JSON.stringify(custom));
  app.routine = app.loadRoutine();
  assert.equal(app.routine.find(d => d.id === friId).exercises[0].name, 'Pendulum Squat');
});

test('retired Sunday combo does not auto-provision, removes untouched legacy copy, and preserves active in-progress copy', () => {
  const { app, values } = createHarness();
  const comboId = 'sun__upper_b_arms_combo_onetime';

  // Clean load never auto-adds it
  values.delete('routine');
  const fresh = app.loadRoutine();
  assert.equal(fresh.some(d => d.id === comboId), false);
  assert.equal(fresh.filter(day => !day.alternateFor && !app.isCardioDay(day)).length, 5);
  assert.equal(fresh.length, 8);

  // Untouched legacy combo in saved routine gets cleaned up automatically
  const withUntouched = [...clone(fresh), app.buildOneTimeSundayComboDay(fresh)];
  values.set('routine', JSON.stringify(withUntouched));
  values.set('routineRev', '22');
  const cleaned = app.loadRoutine();
  assert.equal(cleaned.some(d => d.id === comboId), false);

  // In-progress combo session is preserved
  const withActive = [...clone(fresh), app.buildOneTimeSundayComboDay(fresh)];
  app.routine = clone(withActive);
  const activeSession = app.initNewSession(withActive.findIndex(day => day.id === comboId));
  activeSession.logs.combo_upper_b_arms_ex1[0].completed = true;
  values.set('routine', JSON.stringify(withActive));
  values.set('routineRev', '22');
  values.set(app.getSessionKey(comboId), JSON.stringify(activeSession));
  const kept = app.loadRoutine();
  assert.equal(kept.some(d => d.id === comboId), true);
});
