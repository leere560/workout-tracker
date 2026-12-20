const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');

function setup() {
  const store = new Map();
  let failKey;
  const storage = {
    key: i => [...store.keys()][i],
    get length() { return store.size; },
    getItem: key => store.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey) { failKey = null; throw Error('quota'); }
      store.set(key, value);
    },
    removeItem: key => store.delete(key)
  };
  const context = vm.createContext({ localStorage: storage, document: { addEventListener() {}, getElementById() { return null; } }, Date, console });
  const App = loadApp(context, { includeData: true });
  const app = Object.assign(Object.create(App.prototype), {
    storageKeys: { routine: 'routine', routineRev: 'rev', currentSessionPrefix: 'session_' },
    routine: vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))', context),
    history: [], lastWeights: {}, activeDayIndex: 4, activeView: 'routine', exercisePreferences: {},
    routineEditorEl: { innerHTML: '', querySelectorAll: () => [] },
    showToast(message) { this.notice = message; }
  });
  app.session = app.initNewSession(4);
  app.saveRoutine();
  app.saveCurrentSession();
  return { app, store, failOnce(key) { failKey = key; } };
}

test('Routine shows paired rest and calf-first 4:3 working order, without workout-specific deferral or toggles', () => {
  const { app } = setup();
  app.session.disabledSupersets.lower_b_leg_press_calf = true;
  app.session.exerciseOrder.reverse();
  app.renderRoutineEditor();
  const html = app.routineEditorEl.innerHTML;
  assert.match(html, /Superset · 90 sec rest/);
  assert.match(html, /Warm up first/);
  assert.deepEqual([...html.matchAll(/>([CP]\d)<\/span>/g)].map(m => m[1]), ['C1','P1','C2','P2','C3','P3','C4']);
  assert.doesNotMatch(html, /delete-routine-ex-btn/);
  assert.match(html, /Warm-up preferences for 45° Leg Press/);
});

test('Editing exercises, moving pairs and previewing weekly impact do not save until review is accepted', () => {
  const { app, store } = setup();
  const mon = app.routine[4], [back, press, calf, curl] = mon.exercises;
  const before = [...store];
  app.beginRoutineEdit(mon);
  app.moveRoutineExercise(mon.id, press.id, 1);
  app.saveRoutineExercise(mon.id, curl.id, { ...curl, sets: 4 });
  const day = app.routineEdit.day;
  assert.deepEqual(Array.from(day.exercises.slice(0, 4), ex => ex.id), [back.id, curl.id, press.id, calf.id]);
  const html = app.routineDayPreview(day);
  assert.match(html, /104 → 105/);
  assert.match(html, /Hamstrings<\/span><b>10 → 11/);
  assert.equal(app.commitRoutineEdit(), false);
  assert.deepEqual([...store], before);
  assert.equal(app.routine[4].exercises[3].sets, 3);
  app.routineEdit.review = true;
  assert.equal(app.commitRoutineEdit(), true);
  assert.equal(JSON.parse(store.get('routine'))[4].exercises[1].sets, 4);
  assert.equal(app.session.logs[curl.id].length, 4);
  assert.equal(app.session.exerciseOrder[1], curl.id);
});

test('Failed review commit leaves the original session and edit intact, retry preserves its equipment and recovery copy', () => {
  const { app, store, failOnce } = setup();
  const mon = app.routine[4], [back] = mon.exercises;
  Object.assign(app.session.logs[back.id][0], { completed: true, weight: 35, reps: 10 });
  app.saveCurrentSession();
  const before = [...store], original = JSON.stringify(app.session);
  app.beginRoutineEdit(mon);
  app.saveRoutineExercise(mon.id, back.id, { ...back, name: 'Another machine' });
  app.routineEdit.review = true;
  failOnce(app.getSessionKey(mon.id));
  assert.equal(app.commitRoutineEdit(), false);
  assert.equal(JSON.stringify(app.session), original);
  assert.deepEqual([...store], before);
  assert.equal(app.commitRoutineEdit(), true);
  assert.equal(app.getEffectiveExerciseName(back.id, app.findExerciseById(back.id)), back.name);
  assert.equal(app.findExerciseById(back.id).name, 'Another machine');
  assert.equal(app.session.logs[back.id][0].weight, 35);
  assert.equal(app.getSavedDrafts(mon.id).length, 1);
  assert.equal(JSON.stringify(app.getSavedDrafts(mon.id)[0].session), original);
});

test('A lift with completed working sets cannot be removed out from under a live workout', () => {
  const { app, store } = setup();
  const mon = app.routine[4], back = mon.exercises[0];
  app.session.logs[back.id][0].completed = true;
  app.saveCurrentSession();
  const before = [...store];
  app.beginRoutineEdit(mon);
  app.deleteRoutineExercise(mon.id, back.id, {skipConfirm:true});
  app.routineEdit.review = true;
  assert.equal(app.commitRoutineEdit(), false);
  assert.match(app.notice, /Finish this workout/);
  assert.deepEqual([...store], before);
});
