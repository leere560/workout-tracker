const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');

const clone = value => JSON.parse(JSON.stringify(value));

function createCardioHarness(isoNow = '2026-10-20T14:00:00Z') {
  let now = Date.parse(isoNow);
  const values = new Map();
  const elements = new Map();
  const handlers = new Map();
  const sounds = [];
  const banners = [];
  let failKey = null;

  const localStorage = {
    getItem: k => values.get(k) ?? null,
    setItem(k, v) {
      if (k === failKey) { failKey = null; throw new Error('QuotaExceededError'); }
      values.set(k, String(v));
    },
    removeItem: k => values.delete(k),
    key: i => [...values.keys()][i],
    get length() { return values.size; }
  };

  const makeEl = id => {
    const classSet = new Set();
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      value: '',
      disabled: false,
      hidden: false,
      open: false,
      style: { setProperty(k, v) { this[k] = v; } },
      dataset: {},
      classList: {
        add: (...cls) => cls.forEach(c => classSet.add(c)),
        remove: (...cls) => cls.forEach(c => classSet.delete(c)),
        contains: c => classSet.has(c)
      },
      showModal() { this.open = true; },
      close() { this.open = false; },
      querySelector(sel) {
        if (sel === '.rest-ring') {
          return {
            style: { setProperty(k, v) { this[k] = v; } },
            querySelector(sub) { return elements.get(`${id}:${sub}`) || (elements.set(`${id}:${sub}`, makeEl(`${id}:${sub}`)), elements.get(`${id}:${sub}`)); }
          };
        }
        return elements.get(`${id}:${sel}`) || null;
      },
      querySelectorAll: () => [],
      addEventListener: (name, fn) => handlers.set(`${id}:${name}`, fn),
      setAttribute() {},
      removeAttribute() {},
      focus() {}
    };
    return el;
  };

  const getEl = id => {
    if (!elements.has(id)) elements.set(id, makeEl(id));
    return elements.get(id);
  };

  const FakeDate = class extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  };

  const context = vm.createContext({
    console,
    Blob,
    localStorage,
    Date: FakeDate,
    setInterval: () => 42,
    clearInterval() {},
    setTimeout,
    clearTimeout,
    window: { scrollTo() {} },
    document: {
      addEventListener() {},
      getElementById: getEl,
      querySelector: () => null,
      body: { classList: makeEl('body').classList }
    }
  });

  loadApp(context, { includeData: true });
  const app = Object.create(context.App.prototype);
  const keys = [
    'routine', 'history', 'lastWeights', 'routineRev', 'machineSettings', 'equipmentSettings',
    'exerciseNotes', 'exercisePreferences', 'cardioSettings', 'wakeLockEnabled', 'deloadActive',
    'deloadStartDate', 'lastBackupTime', 'timerTargetEnd', 'timerTotalDuration'
  ];
  app.storageKeys = Object.fromEntries(keys.map(k => [k, `gym_${k}`]));
  app.storageKeys.currentSessionPrefix = 'gym_session_';
  app.storageKeys.legacyCurrentSession = 'gym_legacy';

  Object.assign(app, {
    routine: vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', context),
    history: [],
    lastWeights: {},
    machineSettings: {},
    equipmentSettings: {},
    exerciseNotes: {},
    exercisePreferences: {},
    cardioSettings: { currentStage: 1, sessionsAtStage: 0 },
    deloadActive: false,
    deloadStartDate: 0,
    wakeLockEnabled: true,
    activeView: 'workout',
    activeDayIndex: 6, // Tue - Cardio
    timer: { totalDuration: 120, remaining: 0, targetEndTime: 0, intervalId: null, active: false, source: null, cardio: null },
    cardioReadyState: null,
    timerDockEl: getEl('timerDock'),
    timerDisplayEl: getEl('timerDisplay'),
    timerProgressBarEl: getEl('timerProgressBar'),
    sessionInfoEl: getEl('sessionInfo'),
    exerciseListEl: getEl('exerciseList'),
    daySelectorEl: getEl('daySelector'),
    summaryModalEl: getEl('summaryModal'),
    summaryContentEl: getEl('summaryContent'),
    analyticsContentEl: getEl('analyticsContent'),
    routineEditorEl: getEl('routineEditor')
  });

  app.toasts = [];
  app.showToast = msg => app.toasts.push(msg);
  app.primeAudioContext = () => {};
  app.requestWakeLock = () => {};
  app.releaseWakeLock = () => {};
  app.requestNotificationPermission = () => {};
  app.triggerHaptic = () => {};
  app.triggerTimerNotification = () => {};
  app.playTimerAlarm = () => sounds.push('alarm');
  const origPhaseChime = app.playCardioPhaseChime;
  app.playCardioPhaseChime = phase => {
    sounds.push(`phase:${phase}`);
    if (phase !== 'walk') origPhaseChime.call(app, phase);
  };
  app.showRestCompleteBanner = msg => banners.push(msg);
  app.session = app.initNewSession(6);
  app.selectionLocalDate = app.getLocalDateKey(new FakeDate());
  app.saveCurrentSession();

  return {
    app,
    context,
    values,
    elements,
    getEl,
    sounds,
    banners,
    advance: ms => { now += ms; },
    failOnce: key => { failKey = key; }
  };
}

test('12-week cardio stages match exact Jog/Walk progression and total durations', () => {
  const { app } = createCardioHarness();
  const stages = app.getCardioStages();
  assert.equal(stages.length, 6);
  const expected = [
    [1, 'Weeks 1–2', 30, 120, 8, 30],
    [2, 'Weeks 3–4', 45, 105, 8, 30],
    [3, 'Weeks 5–6', 60, 90, 8, 30],
    [4, 'Weeks 7–8', 90, 90, 7, 31],
    [5, 'Weeks 9–10', 120, 90, 6, 31],
    [6, 'Weeks 11–12', 180, 90, 5, 32.5]
  ];
  stages.forEach((s, idx) => {
    const [stage, weeks, jog, walk, reps, totalMinutes] = expected[idx];
    assert.equal(s.stage, stage);
    assert.equal(s.weeks, weeks);
    assert.equal(s.jogSeconds, jog);
    assert.equal(s.walkSeconds, walk);
    assert.equal(s.reps, reps);
    assert.equal(s.warmupSeconds, 300);
    assert.equal(s.cooldownSeconds, 300);
    assert.equal(s.totalMinutes, totalMinutes);
    assert.equal((s.warmupSeconds + s.cooldownSeconds + reps * (jog + walk)) / 60, totalMinutes);
  });
});

test('v50 routine upgrades atomically to v51 cardio off-days without affecting lifting volume or coverage', () => {
  const { app, values, context } = createCardioHarness();
  const v50Routine = vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE.slice(0, 6)))', context);
  assert.equal(v50Routine.length, 6);
  values.set(app.storageKeys.routine, JSON.stringify(v50Routine));
  values.set(app.storageKeys.routineRev, '27');

  const upgraded = app.loadRoutine();
  assert.equal(upgraded.length, 8);
  assert.equal(upgraded[6].id, 'tue___cardio');
  assert.equal(upgraded[7].id, 'thu___cardio');
  assert.equal(values.get(app.storageKeys.routineRev), '28');

  app.routine = upgraded;
  const vol = app.calculateWeeklyVolume();
  assert.equal(vol.unmapped.length, 0);
  const plannedSets = app.routineWeek(upgraded).sets;
  assert.equal(plannedSets, 104);
  assert.equal(app.historyCoverage().total, new Set(v50Routine.filter(d => !d.alternateFor).flatMap(d => d.exercises.map(ex => app.getCanonicalExerciseName(ex.name)))).size);
});

test('Jog timer auto-transitions to Walk timer and Walk always waits for user tap before next Jog', () => {
  const { app, getEl, sounds, advance } = createCardioHarness();
  const restView = getEl('restView');

  // Optional warm-up can be skipped cleanly to land on Rep 1
  assert.equal(app.getNextCardioStep().type, 'warmup');
  assert.equal(app.skipCardioWarmup(), true);
  assert.equal(app.getNextCardioStep().type, 'jog');
  assert.equal(app.getNextCardioStep().rep, 1);

  // Tap Start Jog -> Rep 1 (30s) opens big ring sheet
  assert.equal(app.startCardioTimer('jog', 0), true);
  assert.equal(app.timer.active, true);
  assert.equal(app.timer.cardio.phase, 'jog');
  assert.equal(app.timer.remaining, 30);
  assert.equal(restView.open, true);
  assert.match(restView.innerHTML, /Jog · Rep 1 of 8/);
  assert.match(restView.innerHTML, /AUTO-STARTS NEXT/);

  // Advance 30s -> tickTimer finishes Jog and auto-starts Walk (120s)
  advance(30000);
  app.tickTimer();
  assert.equal(app.session.cardio.intervals[0].jogCompleted, true);
  assert.equal(app.session.cardio.intervals[0].completed, false);
  assert.equal(app.timer.active, true);
  assert.equal(app.timer.cardio.phase, 'walk');
  assert.equal(app.timer.remaining, 120);
  assert.equal(restView.open, true);
  assert.match(restView.innerHTML, /Walk · Rep 1 of 8/);
  assert.match(restView.innerHTML, /WAITS FOR YOUR TAP/);
  assert.ok(sounds.includes('phase:walk'));

  // Advance 120s -> Walk completes, Rep 1 logged, timer stops & waits for user tap!
  advance(120000);
  app.tickTimer();
  assert.equal(app.session.cardio.intervals[0].completed, true);
  assert.equal(app.timer.active, false);
  assert.equal(app.cardioReadyState.completedPhase, 'walk');
  assert.equal(restView.open, true);
  assert.match(restView.innerHTML, /Rep 1 of 8 logged/);
  assert.match(restView.innerHTML, /cardio-go-circle/);
  assert.match(restView.innerHTML, /Start Jog/);
  assert.match(restView.innerHTML, /Rep 2 of 8/);
  assert.equal(app.getNextCardioStep().type, 'jog');
  assert.equal(app.getNextCardioStep().rep, 2);
});

test('background recovery transitions Jog -> Walk accurately when app was suspended across boundary', () => {
  const { app, advance } = createCardioHarness();
  app.skipCardioWarmup();
  app.startCardioTimer('jog', 0); // 30s jog + 120s walk

  // Phone sleeps for 45s -> 15s into the 2:00 Walk!
  advance(45000);
  app.syncTimerFromBackground();
  assert.equal(app.session.cardio.intervals[0].jogCompleted, true);
  assert.equal(app.session.cardio.intervals[0].completed, false);
  assert.equal(app.timer.active, true);
  assert.equal(app.timer.cardio.phase, 'walk');
  assert.equal(app.timer.remaining, 105);

  // Pause & resume preserves exact paused remaining seconds across sync
  assert.equal(app.togglePauseCardioTimer(), true);
  assert.equal(app.timer.cardio.paused, true);
  advance(20000);
  app.syncTimerFromBackground();
  assert.equal(app.timer.cardio.paused, true);
  assert.equal(app.timer.remaining, 105);

  assert.equal(app.togglePauseCardioTimer(), true);
  assert.equal(app.timer.cardio.paused, false);
  advance(105000);
  app.syncTimerFromBackground();
  assert.equal(app.session.cardio.intervals[0].completed, true);
  assert.equal(app.timer.active, false);
  assert.equal(app.getNextCardioStep().rep, 2);
});

test('early finish and background overshoot past both Jog and Walk complete rep cleanly', () => {
  const { app, advance } = createCardioHarness();
  app.skipCardioWarmup();
  app.startCardioTimer('jog', 0);

  // End jog early -> jumps directly into full Walk timer
  assert.equal(app.finishCardioPhaseEarly(), true);
  assert.equal(app.timer.active, true);
  assert.equal(app.timer.cardio.phase, 'walk');
  assert.equal(app.timer.remaining, 120);

  // End walk early -> marks Rep 1 complete and stops timer
  assert.equal(app.finishCardioPhaseEarly(), true);
  assert.equal(app.session.cardio.intervals[0].completed, true);
  assert.equal(app.timer.active, false);

  // Rep 2: phone sleeps for 3 full minutes (past 30s jog + 120s walk)
  app.startCardioTimer('jog', 1);
  advance(180000);
  app.syncTimerFromBackground();
  assert.equal(app.session.cardio.intervals[1].jogCompleted, true);
  assert.equal(app.session.cardio.intervals[1].completed, true);
  assert.equal(app.timer.active, false);
  assert.equal(app.getNextCardioStep().rep, 3);
});

test('brisk-walk sore-legs swap logs to history without advancing jog/walk stage or polluting lifting PRs', () => {
  const { app, advance } = createCardioHarness();
  assert.equal(app.setCardioMode('brisk-walk'), true);
  assert.equal(app.adjustBriskWalkMinutes(5), true);
  assert.equal(app.session.cardio.briskWalk.minutes, 35);

  assert.equal(app.startCardioTimer('brisk-walk'), true);
  advance(35 * 60 * 1000);
  app.tickTimer();
  assert.equal(app.session.cardio.briskWalk.status, 'completed');
  assert.equal(app.timer.active, false);

  assert.equal(app.finishSession(), true);
  assert.equal(app.history.length, 1);
  const record = app.history[0];
  assert.equal(record.type, 'cardio');
  assert.equal(record.cardio.mode, 'brisk-walk');
  assert.equal(record.cardio.briskWalkMinutes, 35);
  assert.equal(record.totalVolume, 0);
  assert.deepEqual(clone(record.exercises), {});
  assert.equal(app.cardioSettings.sessionsAtStage, 0);
  assert.equal(Object.keys(app.lastWeights).length, 0);

  // History card renders cardio summary cleanly
  const cardHtml = app.renderHistoryCard(record);
  assert.match(cardHtml, /Brisk Walk · 35 min/);
});

test('4 full Jog/Walk sessions track stage readiness, reopen reverses stage count, and backups round-trip cardio', () => {
  const { app, advance } = createCardioHarness();

  for (let sessionNum = 1; sessionNum <= 4; sessionNum++) {
    app.activeDayIndex = sessionNum % 2 === 1 ? 6 : 7;
    app.session = app.initNewSession(app.activeDayIndex);
    app.startCardioTimer('warmup');
    app.finishCardioPhaseEarly();
    for (let i = 0; i < 8; i++) {
      app.markCardioRepComplete(i);
    }
    app.startCardioTimer('cooldown');
    app.finishCardioPhaseEarly();
    advance(60000);
    assert.equal(app.finishSession(), true);
  }

  assert.equal(app.cardioSettings.currentStage, 1);
  assert.equal(app.cardioSettings.sessionsAtStage, 4);
  assert.match(app.summaryContentEl.innerHTML, /Ready for Weeks 3–4/);

  // Reopening the 4th session decrements sessionsAtStage cleanly so re-finishing stays at 4
  const fourthId = app.history[3].id;
  assert.equal(app.reopenWorkout(fourthId), true);
  assert.equal(app.cardioSettings.sessionsAtStage, 3);
  assert.equal(app.finishSession(), true);
  assert.equal(app.cardioSettings.sessionsAtStage, 4);

  // Advancing moves to Weeks 3–4 (45s jog / 1:45 walk x 8) and resets count
  assert.equal(app.advanceCardioStage(), true);
  assert.equal(app.cardioSettings.currentStage, 2);
  assert.equal(app.cardioSettings.sessionsAtStage, 0);
  const freshStage2 = app.initNewSession(6);
  assert.equal(freshStage2.cardio.stage, 2);
  assert.equal(freshStage2.cardio.intervals[0].jogSeconds, 45);
  assert.equal(freshStage2.cardio.intervals[0].walkSeconds, 105);

  // Backup export/validate/import preserves cardio settings & history, rejects invalid cardioSettings
  const backup = clone(app.createBackupData());
  assert.equal(backup.version, '3.6');
  assert.deepEqual(backup.cardioSettings, { currentStage: 2, sessionsAtStage: 0 });
  assert.doesNotThrow(() => app.validateBackup(backup));

  const badBackup = clone(backup);
  badBackup.cardioSettings = { currentStage: 99, sessionsAtStage: -1 };
  assert.throws(() => app.validateBackup(badBackup), /Invalid cardio settings/);

  // CSV export includes cardio rows cleanly
  app.triggerFileDownload = () => true;
  const csv = app.exportHistoryCsv();
  assert.match(csv, /Cardio — Weeks 1–2 \(8\/8 reps\)/);
});
