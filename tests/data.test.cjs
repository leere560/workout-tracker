const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const { loadApp } = require('./load-app.cjs');
function setup() {
  const storage = new Map();
  const localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,String(v)), removeItem:k=>storage.delete(k), key:i=>[...storage.keys()][i], get length(){return storage.size;} };
  const context = vm.createContext({ console: {error(){}}, localStorage, document:{addEventListener(){}}, window:{}, Date, setTimeout, clearTimeout, setInterval, clearInterval, confirm:()=>true, alert:message=>{context.alertMessage=message;} });
  loadApp(context, { includeData: true });
  const app = Object.create(context.App.prototype);
  const keys = ['routine','history','machineSettings','exerciseNotes','lastWeights','exercisePreferences','routineRev','wakeLockEnabled','deloadActive','deloadStartDate','lastBackupTime','timerTargetEnd','timerTotalDuration'];
  app.storageKeys=Object.fromEntries(keys.map(key=>[key,key]));
  app.storageKeys.currentSessionPrefix='gym_session_'; app.storageKeys.legacyCurrentSession='legacy';
  app.history=[];app.lastWeights={};app.exercisePreferences={};app.machineSettings={};app.exerciseNotes={};app.deloadActive=false;app.deloadStartDate=0;app.activeDayIndex=0;app.routine=app.loadRoutine();app.session=null;
  app.showToast=()=>{};app.render=()=>{};app.restoreActiveTimer=()=>{};app.renderWorkout=()=>{};app.renderAnalytics=()=>{};
  return {app,localStorage,storage,context};
}
const clone = value => JSON.parse(JSON.stringify(value));
test('migration preserves custom exercises, reps, sets and ordering and is repeatable',()=>{
 const {app,localStorage}=setup();
 const custom=[{id:'mine',title:'My day',exercises:[{id:'custom',name:'Cable Lateral Raise',muscle:'Shoulders',sets:4,targetReps:'8–12',notes:'my note',rest:'90 sec',increment:2.5},{id:'other',name:'My press',sets:2,targetReps:'5–7',rest:'3 min'}]}];
 localStorage.setItem('routine',JSON.stringify(custom));localStorage.setItem('routineRev','1');
 const first=clone(app.loadRoutine()); const second=clone(app.loadRoutine());
 assert.equal(first[0].exercises[0].targetReps,'8–12');assert.equal(first[0].exercises[0].sets,4);assert.equal(first[0].exercises[0].notes,'my note');assert.equal(first[0].exercises[0].increment,2.5);
 assert.equal(first[0].exercises[0].restSeconds,120);assert.equal(first[0].exercises[1].restSeconds,180);assert.deepEqual(first,second);
});
test('pending edited session preserves values and removed sets without any completed set',()=>{
 const {app,localStorage}=setup();const day=app.routine[0]; const session={id:'s',dayId:day.id,deload:false,logs:{[day.exercises[0].id]:[{weight:127.5,reps:7,completed:false,rir:2}]},swaps:{}};
 localStorage.setItem(app.getSessionKey(day.id),JSON.stringify(session));app.deloadActive=true;
 assert.deepEqual(clone(app.loadSession()).logs,session.logs); assert.equal(app.loadSession().deload,false);
});
test('only provably untouched sessions rescale on deload mode changes',()=>{
 const {app,localStorage}=setup();const day=app.routine[0];const logs={a:[{weight:100,reps:8,completed:false}]};
 localStorage.setItem(app.getSessionKey(day.id),JSON.stringify({dayId:day.id,deload:false,logs,initialLogs:logs,swaps:{},startTime:null}));
 app.deloadActive=true;app.initNewSession=()=>({rescaled:true,deload:true});assert.equal(app.loadSession().rescaled,true);
});
test('volume separates actual completed work, shoulder heads and hip thrust glutes',()=>{
 const {app}=setup(); const result=app.calculateWeeklyVolume();
 assert.equal(result.completed.Chest.direct,0);assert.equal(result.planned['Side Delts'].direct,6);assert.equal(result.planned['Rear Delts'].direct,5);
 assert.ok(result.planned.Hamstrings.direct>0);assert.ok(result.planned.Glutes.direct>0);
 assert.deepEqual(clone(app.getExerciseMuscleCredits('Machine Hip Thrust / Glute Drive')), {direct:['Glutes'],indirect:{}});
});
test('completed volume includes active days and snapshots, excludes old sets and saved sessions',()=>{
 const {app,localStorage}=setup();const now=Date.now();const date=new Date(now-1000).toISOString();
 app.history=[{id:'w',sessionId:'saved',date,exercises:{'Machine Hip Thrust / Glute Drive':{sets:[{completed:true}]},'Unrecognized vintage lift':{sets:[{completed:true}]}}}];
 const day=app.routine[0];const id=day.exercises[0].id;
 app.session={id:'saved',dayId:day.id,startTime:date,logs:{[id]:[{completed:true,exerciseName:'Converging Machine Chest Press'}]}};
 localStorage.setItem(app.getSessionKey(app.routine[1].id),JSON.stringify({id:'active',dayId:app.routine[1].id,startTime:date,logs:{old:[{completed:true,exerciseName:'Cable Lateral Raise',muscle:'Shoulders',completedAt:date},{completed:true,exerciseName:'Cable Lateral Raise',completedAt:new Date(now-8*86400000).toISOString()}]}}));
 const totals=app.calculateWeeklyVolume(now);
 assert.equal(totals.completed.Glutes.direct,1);assert.equal(totals.completed.Glutes.indirect,0);assert.equal(totals.completed.Chest.direct,0);assert.equal(totals.completed['Side Delts'].direct,1);assert.deepEqual(clone(totals.unmapped),['Unrecognized vintage lift']);
});
test('invalid backup is rejected before any writes, valid backup restores pending sessions and timer',()=>{
 const {app,localStorage,storage,context}=setup();const before=[...storage.entries()];
 app.importData(JSON.stringify({history:[],routine:[{id:'broken'}]}));assert.deepEqual([...storage.entries()],before);assert.match(context.alertMessage,/routine/);
 const day=app.routine[0];app.session={id:'active',dayId:day.id,deload:false,logs:{[day.exercises[0].id]:[{weight:101,reps:7,completed:false}]},swaps:{}};
 app.exercisePreferences={'Cable Lateral Raise':{increment:2.5,loadConvention:'per-hand'}};
 localStorage.setItem(app.storageKeys.timerTargetEnd,String(Date.now()+120000));localStorage.setItem('gym_timer_minimum_v1','120');
 const backup=clone(app.createBackupData());app.session=null;app.exercisePreferences={};app.importData(JSON.stringify(backup));
 assert.equal(app.loadSession(0).logs[day.exercises[0].id][0].weight,101);assert.equal(app.exercisePreferences['Cable Lateral Raise'].increment,2.5);assert.equal(localStorage.getItem('gym_timer_minimum_v1'),'120');
});
test('legacy backup without sessions remains importable and duplicate workouts merge once',()=>{
 const {app}=setup();const workout={id:'old',date:new Date().toISOString(),exercises:{'Cable Lateral Raise':{sets:[{weight:10,reps:12}]}}};
 app.importData(JSON.stringify({version:'2.4',history:[workout,workout],lastWeights:{'Cable Lateral Raise':{sets:[null,{weight:10,reps:12}]}}}));assert.equal(app.history.length,1);
});
test('safe updates preserve every stored value and do not clear workout state',async()=>{
 const {app,context,storage}=setup();let checked=false,applied=false;context.window.workoutUpdates={check:async()=>{checked=true;},apply:async()=>{applied=true;return false;}};
 storage.set('important','keep');const before=[...storage.entries()];await app.forceAppUpdate();assert.deepEqual([...storage.entries()],before);assert.equal(checked,true);assert.equal(applied,true);
});
test('legacy last weights exclude recovery loads and rebuild normal baseline',()=>{
 const {app,localStorage}=setup();const normal={id:'normal',date:'2026-10-01',exercises:{Lift:{sets:[{weight:100,reps:8}]}}}; const recovery={id:'recovery',date:'2026-10-08',deload:true,exercises:{Lift:{sets:[{weight:90,reps:8}]}}};
 app.history=[normal,recovery];localStorage.setItem('lastWeights',JSON.stringify({Lift:{date:'2026-10-08',sets:[{weight:90,reps:8}]}}));assert.equal(app.loadLastWeights().Lift.sets[0].weight,100);
 app.history=[recovery];assert.equal(app.loadLastWeights().Lift.deload,true);
});
test('finishing a swapped session keeps completed identities separate and deload baseline intact',()=>{
 const {app,context}=setup();const ex=app.routine[0].exercises[0];
 app.session={id:'mixed',dayId:app.routine[0].id,deload:true,startTime:new Date().toISOString(),logs:{[ex.id]:[{weight:100,reps:8,completed:true,exerciseName:ex.name,muscle:'Chest'},{weight:35,reps:10,completed:true,exerciseName:'Dumbbell Bench Press',muscle:'Chest'}]},swaps:{[ex.id]:{name:'Dumbbell Bench Press',muscle:'Chest',targetReps:'8–12'}}};
 app.lastWeights={[ex.name]:{date:'2026-10-01',sets:[{weight:120,reps:8}]}};
 app.getPersonalRecord=()=>({maxWeight:0,bestReps:0});app.escapeHtml=v=>String(v);app.summaryContentEl={innerHTML:''};app.summaryModalEl={classList:{add(){}}};context.document.getElementById=()=>null;
 app.initNewSession=()=>({id:'new',dayId:app.routine[0].id,logs:{},swaps:{},deload:true});
 app.stopTimer=()=>{};app.finishSession();const result=app.history[0];
 assert.equal(result.exercises[ex.name].sets[0].weight,100);assert.equal(result.exercises['Dumbbell Bench Press'].sets[0].weight,35);assert.equal(result.sessionId,'mixed');assert.equal(result.deload,true);assert.equal(app.lastWeights[ex.name].sets[0].weight,120);assert.equal(result.totalVolume,1150);
});
test('imported history stays chronological and does not replace newer equipment baseline',()=>{
 const {app}=setup();const exercise={Lift:{sets:[{weight:100,reps:8}]}};
 app.history=[{id:'recent',date:'2026-10-15',exercises:exercise}];app.lastWeights={Lift:{date:'2026-10-15',sets:[{weight:120,reps:8}]}};
 app.importData(JSON.stringify({history:[{id:'older',date:'2026-10-01',exercises:exercise}],lastWeights:{Lift:{date:'2026-10-01',sets:[{weight:100,reps:8}]}}}));
 assert.deepEqual(clone(app.history.map(h=>h.id)),['older','recent']);assert.equal(app.lastWeights.Lift.sets[0].weight,120);
});
test('active set snapshots never inherit the muscle of a later swap',()=>{
 const {app}=setup();const ex=app.routine[0].exercises[0];app.session={id:'snapshot',dayId:app.routine[0].id,startTime:new Date(Date.now()-1000).toISOString(),swaps:{[ex.id]:{name:'Cable Lateral Raise',muscle:'Shoulders'}},logs:{[ex.id]:[{completed:true,exerciseName:ex.name}]}};
 const volume=app.calculateWeeklyVolume();assert.equal(volume.completed.Chest.direct,1);assert.equal(volume.completed['Side Delts'].direct,0);
});

test('history rebuild retains the newest normal baseline without stale extra sets',()=>{
 const {app}=setup();
 app.history=[{date:'2026-10-15',deload:true,exercises:{Lift:{sets:[{weight:70,reps:8}]}}},{date:'2026-10-10',exercises:{Lift:{sets:[{weight:110,reps:8}]}}},{date:'2026-10-01',exercises:{Lift:{sets:[{weight:100,reps:8},{weight:100,reps:8}]}}}];
 app.rebuildLastWeightsFromHistory();assert.equal(app.lastWeights.Lift.sets.length,1);assert.equal(app.lastWeights.Lift.sets[0].weight,110);
});

test('warmup uses the current equipment baseline rather than an earlier completed swap',()=>{
 const {app}=setup(); const ex=app.routine[0].exercises[0];
 app.session={logs:{[ex.id]:[{exerciseName:ex.name,weight:200,completed:true},{exerciseName:'New equipment',weight:null,completed:false}]},swaps:{[ex.id]:{name:'New equipment',targetReps:'10-12'}}};
 app.updateNowLiftingHUD=()=>{};app.revealWorkoutSet=()=>{};assert.equal(app.addWarmupSets(ex.id),false);assert.equal(app.getWarmupSets(ex.id).length,0);
 app.session.logs[ex.id][1].weight=50;assert.equal(app.addWarmupSets(ex.id),true);const rows=app.getWarmupSets(ex.id);assert.equal(rows.length,3);assert.ok(rows.every(row=>row.exerciseName==='New equipment' && row.weight<=50));assert.equal(rows[0].weight,Math.round(25/app.getExerciseIncrement(ex,'New equipment'))*app.getExerciseIncrement(ex,'New equipment'));
});

test('v50 counts the gym week once and credits either Sunday option, including legacy completions', () => {
  const { app } = setup();
  const [wed, fri, sat, sun, mon, home] = app.routine;
  assert.equal(home.alternateFor, sun.id);
  assert.deepEqual([wed, fri, sat, sun, mon, home].map(day => day.exercises.reduce((n, ex) => n + ex.sets, 0)), [21,19,20,16,19,15]);
  assert.equal(app.routineWeek(app.routine).sets, 95);
  const { planned } = app.calculateWeeklyVolume();
  assert.deepEqual(['Chest','Back / Lats','Side Delts','Rear Delts','Biceps','Triceps','Forearms'].map(m => planned[m].direct), [9,12,6,5,10,10,2]);
  const sunday = new Date(2026, 11, 20, 12);
  assert.equal(app.getSuggestedDayIndex(sunday), 3);
  for (const record of [{dayId: home.id}, {dayTitle: home.title}, {dayId: sun.id}, {dayId: 'combo', replacesDayIds: [home.id]}]) {
    app.history = [{ ...record, date: sunday.toISOString() }];
    assert.equal(app.getSuggestedDayIndex(sunday), 4);
    assert.equal(app.getSuggestedDayIndex(new Date(2026, 11, 27, 12)), 3);
  }
});

test('v50 alternates three rounds before the extra flye, then all Sunday pairs and reverse curls', () => {
  const {app} = setup();
  const sequence = index => {
    app.activeDayIndex = index;
    app.session = app.initNewSession(index);
    return Array.from(app.sessionSequence(), ({ ex }) => [ex.superset?.tag || ex.name, app.getRestSeconds(ex)]);
  };
  assert.deepEqual(sequence(2).slice(12), [
    ...Array(3).fill([['5A',60],['5B',60]]).flat(),
    ['Machine Reverse Pec Deck / Rear Delt',75], ['Machine Reverse Pec Deck / Rear Delt',75]
  ]);
  assert.deepEqual(sequence(3), [
    ...[[60,3],[75,2],[60,2]].flatMap(([rest,rounds],i) => Array(rounds).fill([[(i+1)+'A',rest],[(i+1)+'B',rest]]).flat()),
    ['EZ-Bar Reverse Curl',75], ['EZ-Bar Reverse Curl',75]
  ]);
  assert.ok(Object.values(app.session.logs).flat().every(row => row.weight === null && row.needsBaseline));
  for (const ex of [...app.routine[2].exercises.slice(-2), ...app.routine[3].exercises]) {
    const options = app.getSubstitutionsForExercise(ex.name, ex);
    assert.ok(options.length >= 2 && options.slice(0,2).every(o => o.videoUrl && o.notes && !o.name.includes('Alternative')));
    assert.ok(ex.notes && ex.videoUrl);
  }
  const dip = app.routine[3].exercises[2];
  assert.equal(app.getSubstitutionsForExercise(dip.name, dip)[0].name, 'V-Bar Pushdown');
  app.session.disabledSupersets[dip.superset.id] = true;
  assert.equal(app.getRestSeconds(dip),120);
});

test('v49 upgrade refreshes untouched targets, preserves edited Saturday and home logs, and respects later edits', () => {
  for (const active of [false, true]) {
    const {app,context,storage} = setup();
    app.routine = clone(vm.runInContext('V49_ROUTINE',context));
    const old = clone(app.routine);
    const drafts = [0,2,3].map(i => app.initNewSession(i));
    const [wed,sat,home] = drafts;
    if (active) for (const session of drafts) Object.values(session.logs)[0][0].weight = 137;
    storage.set('routine', JSON.stringify(old));
    storage.set('routineRev', '26');
    storage.set('gym_saved_draft_old',JSON.stringify(home));
    storage.set('history', JSON.stringify([{dayId:home.dayId, date:'2026-12-13', exercises:{}}]));
    for (const session of drafts) storage.set(app.getSessionKey(session.dayId),JSON.stringify(session));
    const history = storage.get('history');
    app.routine = app.loadRoutine();
    assert.equal(storage.get('routineRev'), '29');
    assert.equal(storage.get('history'), history);
    assert.equal(storage.get('gym_saved_draft_old'),JSON.stringify(home));
    assert.deepEqual(clone(app.routine[5].exercises), old[3].exercises);
    assert.deepEqual(clone(app.loadSession(5).logs), clone(home.logs));
    assert.equal(app.getWorkingSetCounts(app.loadSession(3)).total,16);
    for (const [i, draft] of [[0,wed],[2,sat]]) {
      app.activeDayIndex=i;
      app.session=app.loadSession(i);
      assert.equal(app.hasSessionProgress(app.session),active);
      if (active) {
        assert.deepEqual(clone(app.session.logs),clone(draft.logs));
        assert.deepEqual(clone(app.session.exerciseOrder),clone(draft.exerciseOrder));
        if (i===2) assert.equal(app.getRestSeconds(app.routine[2].exercises[4]),120);
      } else {
        assert.equal(app.getWorkingSetCounts().total, i === 0 ? 21 : 20);
        assert.deepEqual(clone(app.session.logs),clone(app.session.initialLogs));
      }
    }
    assert.equal(app.routineWeek(app.routine).sets,95);
    app.routine[2].exercises.pop();
    app.routine[0].exercises.at(-1).sets=2;
    app.saveRoutine();
    assert.deepEqual(clone(app.loadRoutine()),clone(app.routine));
  }
});

test('restoring a v49 program keeps the home draft separate from gym loads and round-trips the new plan', () => {
  const {app,context} = setup();
  const legacy = clone(vm.runInContext('V49_ROUTINE',context));
  const staged = Object.assign(Object.create(app), {routine:legacy});
  const home = staged.initNewSession(3), sat = staged.initNewSession(2);
  home.logs.sun___db_arms_ex3[0].weight = 35;
  const backup = {routine:legacy,routineRev:'26',history:[],sessions:[sat,home]};
  const plan=app.prepareBackupImport(backup,{restoreSettings:true});
  assert.equal(app.applyBackupImport(plan),true);
  assert.equal(app.loadSession(5).logs.sun___db_arms_ex3[0].weight,35);
  assert.equal(app.loadSession(3).logs.sun___arms_bayesian[0].weight,null);
  assert.equal(app.getWorkingSetCounts(app.loadSession(2)).total,20);
  const roundTrip=app.prepareBackupImport(clone(app.createBackupData()),{restoreSettings:true});
  assert.equal(roundTrip.nextState.routine.filter(day=>day.alternateFor).length,1);
  assert.equal(app.routineWeek(roundTrip.nextState.routine).sets,95);
});

test('v52 cleanly strips v51 off-day cardio slots and untouched cardio drafts while preserving lifting data', () => {
  const { app, storage } = setup();
  const v51Routine = [
    ...clone(app.routine),
    { id: 'tue___cardio', title: 'Tue - Cardio (Jog/Walk)', kind: 'cardio', exercises: [] },
    { id: 'thu___cardio', title: 'Thu - Cardio (Jog/Walk)', kind: 'cardio', exercises: [] }
  ];
  const wedDraft = app.initNewSession(0);
  wedDraft.logs[app.routine[0].exercises[0].id][0].weight = 145;
  storage.set('routine', JSON.stringify(v51Routine));
  storage.set('routineRev', '28');
  storage.set(app.getSessionKey(app.routine[0].id), JSON.stringify(wedDraft));
  storage.set(app.getSessionKey('tue___cardio'), JSON.stringify({ dayId: 'tue___cardio', kind: 'cardio', cardio: { reps: [{ completed: false }] } }));
  storage.set('gym_timer_meta_v1', JSON.stringify({ kind: 'cardio', phase: 'jog' }));

  const loaded = app.loadRoutine();
  assert.equal(loaded.length, 6);
  assert.ok(!loaded.some(d => d.id === 'tue___cardio' || d.id === 'thu___cardio'));
  assert.equal(storage.get('routineRev'), '29');
  assert.equal(storage.has(app.getSessionKey('tue___cardio')), false);
  assert.equal(storage.has('gym_timer_meta_v1'), false);
  assert.deepEqual(clone(app.loadSession(0).logs), clone(wedDraft.logs));
});

test('v53 upgrades v52 prescriptions safely without mutating history, lastWeights, progressed drafts, or recovery drafts', () => {
  const { app, context, storage } = setup();
  const v52Routine = clone(vm.runInContext('V49_ROUTINE', context));
  vm.runInContext('applyWeekendProgram', context)(v52Routine);
  const hist = [
    {
      id: 'w_fri_1',
      dayId: 'fri___lower_a',
      dayTitle: 'Fri - Lower A',
      date: '2026-12-04T18:00:00.000Z',
      exercises: {
        'Leg Extension': { sets: [1,2,3,4].map(n => ({ setNum: n, weight: 110, reps: 12, completed: true, targetReps: '8–12' })) },
        'Seated Leg Curl': { sets: [1,2,3,4].map(n => ({ setNum: n, weight: 135, reps: 12, completed: true, targetReps: '8–12' })) }
      }
    },
    {
      id: 'w_sat_1',
      dayId: 'sat___upper_b',
      dayTitle: 'Sat - Upper B',
      date: '2026-12-12T18:00:00.000Z',
      exercises: {
        'Seated Dumbbell Shoulder Press': { sets: [10,8,6].map((r, i) => ({ setNum: i+1, weight: 45, reps: r, completed: true, targetReps: '8–10' })) },
        'Machine Pec Deck Flye': { sets: [12,12,10,10].map((r, i) => ({ setNum: i+1, weight: 70, reps: r, completed: true, targetReps: '8–12' })) }
      }
    },
    {
      id: 'w_mon_1',
      dayId: 'mon__lower_b',
      dayTitle: 'Mon - Lower B',
      date: '2026-12-07T18:00:00.000Z',
      exercises: {
        'Machine Crunch': { sets: [12,12,12].map((r, i) => ({ setNum: i+1, weight: 65, reps: r, completed: true, targetReps: '10–12' })) }
      }
    }
  ];
  const lastWeights = app.buildLastWeightsFromHistory(hist);
  const histJson = JSON.stringify(hist);
  const lwJson = JSON.stringify(lastWeights);
  app.history = clone(hist);
  app.lastWeights = clone(lastWeights);

  const v52App = Object.assign(Object.create(app), { routine: v52Routine });
  const untouchedSessions = [0,1,2,3,4].map(i => v52App.initNewSession(i));
  const progressedFri = v52App.initNewSession(1);
  progressedFri.logs.fri___lower_a_ex2[0].completed = true;
  progressedFri.logs.fri___lower_a_ex2[0].weight = 115;
  progressedFri.lastInteractionAt = '2026-12-31T18:00:00.000Z';
  const recoveryDraft = v52App.initNewSession(2);
  recoveryDraft.id = 'recovery_sat_4set';

  storage.set('routine', JSON.stringify(v52Routine));
  storage.set('routineRev', '27');
  storage.set('history', histJson);
  storage.set('lastWeights', lwJson);
  for (const s of untouchedSessions) storage.set(app.getSessionKey(s.dayId), JSON.stringify(s));
  storage.set('gym_saved_draft_sat_old', JSON.stringify(recoveryDraft));

  // Verify untouched upgrade + immutable history/lastWeights/recovery draft
  app.routine = app.loadRoutine();
  assert.equal(storage.get('routineRev'), '29');
  assert.equal(storage.get('history'), histJson);
  assert.equal(storage.get('lastWeights'), lwJson);
  assert.equal(storage.get('gym_saved_draft_sat_old'), JSON.stringify(recoveryDraft));
  assert.deepEqual([0,1,2,3,4].map(i => app.getWorkingSetCounts(app.loadSession(i)).total), [21,19,20,16,19]);
  assert.ok([0,1,2,3,4].every(i => app.loadSession(i).v53PrescriptionVersion === 1));

  // Verify progression math across historical 4-set and narrow-rep records
  const fri = app.routine[1], sat = app.routine[2], mon = app.routine[4];
  const legExt = fri.exercises.find(e => e.id === 'fri___lower_a_ex2');
  const pecDeck = sat.exercises.find(e => e.id === 'sat___upper_b_ex4');
  const crunch = mon.exercises.find(e => e.id === 'mon__lower_b_ex6');
  const dbPress = sat.exercises.find(e => e.id === 'sat___upper_b_ex3');
  app.session = null;
  const extTarget = app.getSetTarget(legExt, 0, legExt.name);
  assert.equal(extTarget.isProgressionIncrease, true);
  assert.equal(extTarget.targetWeight, 115);
  assert.equal(extTarget.targetReps, 8);
  const pecSet3 = app.getSetTarget(pecDeck, 2, pecDeck.name);
  assert.equal(pecSet3.isProgressionIncrease, false);
  assert.equal(pecSet3.targetWeight, 70);
  assert.equal(pecSet3.targetReps, 11);
  const crunchTarget = app.getSetTarget(crunch, 0, crunch.name);
  assert.equal(crunchTarget.isProgressionIncrease, false);
  assert.equal(crunchTarget.targetWeight, 65);
  assert.equal(crunchTarget.targetReps, 13);
  assert.equal(dbPress.targetReps, '8–12');
  assert.equal(dbPress.restSeconds, 180);

  // Verify progressed Friday session stays untouched at 4-set Leg Extension
  storage.set(app.getSessionKey(fri.id), JSON.stringify(progressedFri));
  app.activeDayIndex = 1;
  const loadedFri = app.loadSession(1);
  assert.equal(loadedFri.logs.fri___lower_a_ex2.length, 4);
  assert.equal(loadedFri.logs.fri___lower_a_ex2[0].completed, true);
  assert.equal(loadedFri.logs.fri___lower_a_ex2[0].weight, 115);
  assert.equal(loadedFri.v53PrescriptionVersion, undefined);
});

test('v53 preserves prior custom overrides and post-upgrade routine editor edits across reload', () => {
  const { app, context, storage } = setup();
  const customV52 = clone(vm.runInContext('V49_ROUTINE', context));
  vm.runInContext('applyWeekendProgram', context)(customV52);
  const fri = customV52.find(d => d.id === 'fri___lower_a');
  const legExt = fri.exercises.find(e => e.id === 'fri___lower_a_ex2');
  const abd = fri.exercises.find(e => e.id === 'fri___lower_a_ex_abduction');
  legExt.sets = 5;
  abd.restSeconds = 150;
  abd.rest = '150 sec';
  storage.set('routine', JSON.stringify(customV52));
  storage.set('routineRev', '27');

  app.routine = app.loadRoutine();
  const upgradedFri = app.routine.find(d => d.id === 'fri___lower_a');
  assert.equal(upgradedFri.exercises.find(e => e.id === 'fri___lower_a_ex2').sets, 5);
  assert.equal(upgradedFri.exercises.find(e => e.id === 'fri___lower_a_ex_abduction').restSeconds, 150);
  // Post-upgrade deliberate edit back to 4 sets must survive reload
  upgradedFri.exercises.find(e => e.id === 'fri___lower_a_ex3').sets = 4;
  app.saveRoutine();
  assert.equal(app.loadRoutine().find(d => d.id === 'fri___lower_a').exercises.find(e => e.id === 'fri___lower_a_ex3').sets, 4);
});
