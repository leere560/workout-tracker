const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp } = require('./load-app.cjs');
const clone = x => JSON.parse(JSON.stringify(x));
function setup() {
 let now = Date.parse('2026-10-20T17:00:00Z');
 const values = new Map(), handlers = new Map(), elements = new Map();
 let failKey = null, modalOpen = false;
 const localStorage = {getItem:k=>values.get(k) ?? null,setItem(k,v){if(k===failKey){failKey=null;throw Error('Quota exceeded');}values.set(k,String(v));},removeItem:k=>values.delete(k),key:i=>[...values.keys()][i],get length(){return values.size;}};
 const classList={add(){},remove(){}};
 const element=id=>{if(!elements.has(id)) elements.set(id,{innerHTML:'',textContent:'',style:{},classList,addEventListener:(name,fn)=>handlers.set(id+':'+name,fn),click(){}});return elements.get(id);};
 const context=vm.createContext({console,localStorage,Date:class extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},document:{addEventListener(){},getElementById:element,querySelector:selector=>(selector.includes('dialog[open]') || selector.includes('.modal-backdrop.open')) ? (modalOpen ? {} : null) : {click(){}},body:{classList}},window:{},setInterval:()=>1,clearInterval(){},confirm:()=>true,alert(){}});
 loadApp(context, { includeData: true });
 const app=Object.create(context.App.prototype);
 const keys=['routine','history','lastWeights','routineRev','machineSettings','exerciseNotes','exercisePreferences','wakeLockEnabled','deloadActive','deloadStartDate','lastBackupTime','timerTargetEnd','timerTotalDuration'];
 app.storageKeys=Object.fromEntries(keys.map(k=>[k,k]));app.storageKeys.currentSessionPrefix='gym_session_';app.storageKeys.legacyCurrentSession='legacy';
 Object.assign(app,{routine:vm.runInContext('JSON.parse(JSON.stringify(DEFAULT_ROUTINE))',context),activeDayIndex:0,history:[],lastWeights:{},machineSettings:{},exerciseNotes:{},exercisePreferences:{},deloadActive:false,deloadStartDate:0,wakeLockEnabled:true,activeView:'workout',collapsedCards:new Set(),timer:{active:false,intervalId:null},timerDockEl:{classList},summaryContentEl:element('summaryContent'),summaryModalEl:element('summaryModal'),exerciseListEl:{querySelector:()=>null}});
 for(const method of ['renderWorkout','render','renderAnalytics','updateNowLiftingHUD','triggerHaptic','primeAudioContext','playTimerAlarm','showRestCompleteBanner','requestWakeLock','releaseWakeLock','restoreActiveTimer','jumpToActiveExercise']) app[method]=()=>{};
 app.showToast=message=>{app.toast=message;};app.session=app.initNewSession(0);app.selectionLocalDate=app.getLocalDateKey(new context.Date());app.saveCurrentSession();
 const first=()=>app.session.logs[app.routine[app.activeDayIndex].exercises[0].id][0];
 const complete=()=>{Object.assign(first(),{weight:100,reps:8,completed:true});app.session.startTime=new context.Date(now-42000).toISOString();app.saveCurrentSession();};
 return {app,values,handlers,first,complete,localStorage,advance:ms=>{now+=ms;},failOnce:key=>{failKey=key;},setModal:open=>{modalOpen=open;}};
}

test('finish review and Keep training do not archive or reset entries',()=>{
 const {app,complete,handlers}=setup();complete();const before=clone(app.session);app.showWorkoutSummary();
 assert.match(app.summaryContentEl.innerHTML,/1 sets completed/);assert.match(app.summaryContentEl.innerHTML,/Finish early/);assert.equal(app.history.length,0);assert.deepEqual(clone(app.session),before);
 handlers.get('keepTrainingBtn:click')();assert.deepEqual(clone(app.session),before);assert.equal(app.history.length,0);
});

test('finishing advances the picker default, and reopening selects the restored workout today',()=>{
 const {app,complete}=setup();complete();const finishedDay=app.session.dayId;
 assert.equal(app.finishSession(),true);assert.equal(app.activeDayIndex,6);assert.equal(app.session.dayId,app.routine[6].id);assert.equal(app.getResumeDayIndex(),6);
 assert.equal(app.loadSession(0).dayId,finishedDay);assert.equal(app.hasSessionProgress(app.loadSession(0)),false);
 assert.equal(app.reopenWorkout(app.history[0].id),true);assert.equal(app.activeDayIndex,0);assert.equal(app.getResumeDayIndex(),0);assert.ok(app.session.lastInteractionAt);
});

test('same-date manual selection survives foreground refresh; a new date follows the schedule',()=>{
 const {app,advance,values}=setup();app.activeDayIndex=4;app.session=app.initNewSession(4);
 const ex=app.routine[4].exercises[0];app.updateSetWeight(ex.id,0,135);const saved=clone(app.session);
 app.timer.active=true;assert.equal(app.refreshWorkoutSelectionForDate(),false);assert.equal(app.activeDayIndex,4);
 advance(86400000);assert.equal(app.refreshWorkoutSelectionForDate(),true);assert.equal(app.activeDayIndex,0);assert.equal(app.session.dayId,app.routine[0].id);assert.equal(app.timer.active,true);
 assert.deepEqual(JSON.parse(values.get(app.getSessionKey(saved.dayId))).logs,saved.logs);assert.equal(app.refreshWorkoutSelectionForDate(),false);
});

test('new-date selection waits for an open dialog and preserves state if saving fails',()=>{
 const {app,advance,setModal,failOnce}=setup();app.activeDayIndex=4;app.session=app.initNewSession(4);app.saveCurrentSession();const key=app.selectionLocalDate;
 advance(86400000);setModal(true);assert.equal(app.refreshWorkoutSelectionForDate(),false);assert.equal(app.activeDayIndex,4);assert.equal(app.selectionLocalDate,key);
 setModal(false);failOnce(app.getSessionKey(app.session.dayId));assert.equal(app.refreshWorkoutSelectionForDate(),false);assert.equal(app.activeDayIndex,4);assert.equal(app.selectionLocalDate,key);
 assert.equal(app.refreshWorkoutSelectionForDate(),true);assert.equal(app.activeDayIndex,0);
});

test('explicit Resume and Keep training across midnight preserve the chosen workout for today',()=>{
 const {app,complete,advance,handlers}=setup();complete();app.showWorkoutSummary();advance(86400000);
 handlers.get('keepTrainingBtn:click')();assert.equal(app.activeDayIndex,0);assert.equal(app.refreshWorkoutSelectionForDate(),false);
 advance(86400000);app.showSessionResumePrompt();handlers.get('resumeDraftBtn:click')();assert.equal(app.activeDayIndex,0);assert.equal(app.refreshWorkoutSelectionForDate(),false);
});

test('snapshot-only archived identities cannot revive completed drafts in the next week',()=>{
 const {app,values,complete,advance}=setup();complete();const old=clone(app.session);
 app.history=[{id:'legacy-snapshot',date:old.updatedAt,dayId:old.dayId,sessionSnapshot:old,exercises:{}}];
 values.set(app.getSessionKey(old.dayId),JSON.stringify(old));advance(7*86400000);
 assert.equal(app.getResumeDayIndex(),6);const fresh=app.loadSession(0);assert.notEqual(fresh.id,old.id);assert.equal(app.hasSessionProgress(fresh),false);
});

test('backup restores actual activity without passive import making old workouts active today',()=>{
 const {app,advance}=setup();app.activeDayIndex=4;app.session=app.initNewSession(4);app.updateSetWeight(app.routine[4].exercises[0].id,0,135);
 const time=app.session.lastInteractionAt,backup=clone(app.createBackupData());assert.doesNotThrow(()=>app.validateBackup(backup));
 app.importData(JSON.stringify(backup));assert.equal(app.activeDayIndex,4);assert.equal(app.session.lastInteractionAt,time);
 advance(86400000);app.importData(JSON.stringify(backup));assert.equal(app.activeDayIndex,4);assert.equal(app.loadSession(4).lastInteractionAt,time);
 // Import preserves the selected progressed workout; foreground schedule refresh remains responsible for a date change.
 app.selectionLocalDate='2026-10-20';app.refreshWorkoutSelectionForDate();assert.equal(app.activeDayIndex,0);
});

test('warmup-only and reordered drafts resume and survive deload changes',()=>{
 const {app,values}=setup();app.activeDayIndex=1;app.session=app.initNewSession(1);
 const day=app.routine[1],ex=day.exercises[0];
 app.saveSessionFlowChange(()=>{app.session.warmups[ex.id]=[{weight:50,reps:10,completed:false,exerciseName:ex.name}];});
 assert.equal(app.hasSessionProgress(app.session),true);assert.equal(app.getResumeDayIndex(),1);
 app.deloadActive=true;assert.equal(app.loadSession(1).warmups[ex.id].length,1);
 app.session.warmups={};app.session.exerciseOrder.reverse();app.saveCurrentSession();
 assert.equal(app.hasSessionProgress(app.session),true);assert.deepEqual(clone(app.loadSession(1).exerciseOrder),clone(app.session.exerciseOrder));
 assert.equal(app.startNewSession(),true);assert.deepEqual(clone(app.session.warmups),{});assert.deepEqual(clone(app.session.exerciseOrder),clone(day.exercises.map(ex=>ex.id)));
 const id=app.getSessionResumeInfo().savedDraftId;assert.ok(values.has('gym_saved_draft_'+id));
 assert.equal(app.restoreSavedDraft(id),true);assert.deepEqual(clone(app.session.exerciseOrder),clone(day.exercises.map(ex=>ex.id).reverse()));
});

test('finish/reopen and backup retain warmups and order without affecting working totals',()=>{
 const {app,complete,first}=setup();const day=app.routine[0],ex=day.exercises[0];complete();
 app.session.warmups[ex.id]=[{weight:50,reps:10,completed:true,exerciseName:ex.name},{weight:'',reps:'',completed:false,exerciseName:ex.name}];
 app.session.exerciseOrder.reverse();app.saveCurrentSession();const original=clone(app.session);
 assert.equal(app.finishSession(),true);const record=app.history[0];
 assert.equal(record.totalVolume,800);assert.equal(record.exercises[ex.name].sets.length,1);
 const freshFinished=app.loadSession(0);assert.deepEqual(clone(freshFinished.warmups),{});assert.deepEqual(clone(freshFinished.exerciseOrder),clone(day.exercises.map(ex=>ex.id)));
 const backup=clone(app.createBackupData());assert.doesNotThrow(()=>app.validateBackup(backup));
 assert.deepEqual(backup.history[0].sessionSnapshot.warmups,original.warmups);
 assert.equal(app.reopenWorkout(record.id),true);assert.deepEqual(clone(app.session.warmups),original.warmups);assert.deepEqual(clone(app.session.exerciseOrder),original.exerciseOrder);assert.equal(first().weight,100);
 const activeBackup=clone(app.createBackupData());app.session.warmups={};app.importData(JSON.stringify(activeBackup));assert.deepEqual(clone(app.session.warmups),{});
 const recovery=app.getSavedDrafts().find(item=>Object.keys(item.session.warmups).length);assert.ok(recovery);assert.equal(app.restoreSavedDraft(recovery.recoveryId),true);assert.deepEqual(clone(app.session.warmups),original.warmups);
});

test('invalid flow metadata in backups is rejected before changing saved values',()=>{
 const {app,values}=setup();const before=[...values.entries()];
 for(const flow of [{exerciseOrder:['same','same']},{exerciseOrder:'bad'},{warmups:[]},{warmups:{ex:[null]}},{warmups:{ex:[{weight:10,reps:2,completed:'yes'}]}},{warmups:{ex:[{weight:10,reps:2,setNum:'<img src=x onerror=alert(1)>'}]}}]) {
  const data=clone(app.createBackupData());Object.assign(data.sessions[0],flow);assert.throws(()=>app.validateBackup(data));assert.deepEqual([...values.entries()],before);
 }
 const old=clone(app.createBackupData());delete old.sessions[0].warmups;delete old.sessions[0].exerciseOrder;assert.doesNotThrow(()=>app.validateBackup(old));
});

test('machine deferral storage failure preserves order, data, focus and the running timer',()=>{
 const {app,values,failOnce}=setup();const ex=app.routine[0].exercises[0];app.timer.active=true;app.focusedExerciseId=ex.id;
 const session=clone(app.session),stored=[...values.entries()],timer=clone(app.timer);failOnce('gym_last_active_day_v1');
 assert.equal(app.deferExercise(ex.id),false);assert.deepEqual(clone(app.session),session);assert.deepEqual([...values.entries()],stored);assert.deepEqual(clone(app.timer),timer);assert.equal(app.focusedExerciseId,ex.id);
});

test('equipment swap retains completed warmups and restore resets pending equipment metadata',()=>{
 const {app,handlers}=setup();const ex=app.routine[0].exercises[0];
 app.session.warmups[ex.id]=[{setNum:1,weight:50,reps:10,completed:true,exerciseName:ex.name},{setNum:2,weight:70,reps:5,completed:false,exerciseName:ex.name}];
 const original=clone(app.session.warmups[ex.id][0]);
 app.applyExerciseSwap(ex.id,{name:'Test replacement',muscle:'Chest',targetReps:'8–12'},'today');
 assert.deepEqual(clone(app.session.warmups[ex.id]),[original]);assert.equal(app.getWarmupWorkingSet(ex.id),null);
 app.updateSetWeight(ex.id,0,40);assert.equal(app.addWarmupSets(ex.id),true);
 app.swapContentEl={innerHTML:'',querySelectorAll:()=>[]};app.swapModalEl={classList:{add(){},remove(){}}};app.openSwapModal(ex.id,ex.name);
 handlers.get('restoreSwapBtn:click')();
 const pending=app.session.logs[ex.id][0];assert.equal(pending.exerciseName,ex.name);assert.equal(pending.muscle,ex.muscle);assert.equal(pending.targetReps,ex.targetReps);assert.equal(pending.needsBaseline,false);
 assert.deepEqual(clone(app.session.warmups[ex.id]),[original]);assert.equal(app.getWarmupWorkingSet(ex.id).weight,pending.weight);
});

test('confirm saves exactly once, retains draft snapshot and reports actual short duration',()=>{
 const {app,complete}=setup();complete();app.timer.active=true;const id=app.session.id;const exId=app.routine[0].exercises[0].id;
 assert.equal(app.finishSession(id),true);assert.equal(app.history.length,1);assert.equal(app.history[0].durationSeconds,42);assert.equal(app.history[0].durationLabel,'<1 min');assert.equal(app.history[0].sessionSnapshot.id,id);assert.equal(app.timer.active,false);assert.notEqual(app.session.id,id);assert.equal(app.loadSession(0).logs[exId][0].completed,false);
 assert.equal(app.finishSession(id),false);assert.equal(app.history.length,1);
});

test('failed finish rolls back history and baseline without closing the draft or timer',()=>{
 const {app,complete,values,failOnce}=setup();complete();app.timer.active=true;const before=[...values.entries()],id=app.session.id;failOnce('lastWeights');
 assert.equal(app.finishSession(id),false);assert.equal(app.history.length,0);assert.equal(app.session.id,id);assert.equal(app.timer.active,true);assert.deepEqual([...values.entries()],before);assert.deepEqual(clone(app.lastWeights),{});
});

test('reopen recovers pending entries without double counting history or overwriting a newer draft',()=>{
 const {app,complete}=setup();complete();const ex=app.routine[0].exercises[0];app.session.logs[ex.id][1].reps='';const original=clone(app.session);app.finishSession();const record=app.history[0];
 assert.equal(app.reopenWorkout(record.id),true);assert.equal(app.history.length,0);assert.deepEqual(clone(app.session.logs),original.logs);assert.equal(app.lastWeights[ex.name],undefined);
 app.session.logs[ex.id][1].reps=6;app.finishSession();const newRecord=app.history[0];app.activeDayIndex=0;app.session=app.loadSession(0);app.updateSetWeight(ex.id,0,125);const progressed=clone(app.session);
 assert.equal(app.reopenWorkout(newRecord.id),false);assert.equal(app.history.length,1);assert.deepEqual(clone(app.session),progressed);
});

test('reopen storage failure preserves archived record and existing active draft',()=>{
 const {app,complete,failOnce,values}=setup();complete();app.finishSession();const id=app.session.id,before=clone(app.history),storage=[...values.entries()];failOnce('lastWeights');
 assert.equal(app.reopenWorkout(before[0].id),false);assert.equal(app.session.id,id);assert.deepEqual(clone(app.history),before);assert.deepEqual([...values.entries()],storage);
});

test('resume restores today active off-schedule draft while undated legacy drafts stay accessible',()=>{
 const {app,values}=setup();app.activeDayIndex=1;app.session=app.initNewSession(1);const ex=app.routine[1].exercises[0];app.updateSetWeight(ex.id,0,145);app.saveCurrentSession();
 assert.equal(app.getResumeDayIndex(),1);assert.equal(app.loadSession(1).logs[ex.id][0].weight,145);
 values.set(app.getSessionKey(app.routine[1].id),JSON.stringify({dayId:app.routine[1].id,logs:{[ex.id]:[{weight:145,reps:7,completed:false}]}}));app.history=[{id:'old',exercises:{},date:'2026-10-01'}];
 assert.equal(app.getResumeDayIndex(),6);assert.equal(app.loadSession(1).logs[ex.id][0].weight,145);
});

test('Start new preserves and backs up a stale draft including blank or invalid pending edits',()=>{
 const {app,advance,first,values}=setup();app.updateSetReps(app.routine[0].exercises[0].id,0,'');first().weight=-2;const original=clone(app.session);advance(86400000);
 assert.equal(app.getSessionResumeInfo().stale,true);assert.equal(app.startNewSession(),true);assert.equal(app.getSessionResumeInfo().savedDraftId,original.id);
 const backup=clone(app.createBackupData());assert.equal(backup.savedDrafts.length,1);assert.equal(backup.savedDrafts[0].logs[app.routine[0].exercises[0].id][0].reps,'');assert.doesNotThrow(()=>app.validateBackup(backup));
 values.delete('gym_saved_draft_'+original.id);values.delete('gym_saved_draft_for_'+original.dayId);app.importData(JSON.stringify(backup));assert.equal(app.getSessionResumeInfo().savedDraftId,original.id);
 assert.equal(app.restoreSavedDraft(original.id),true);assert.deepEqual(clone(app.session.logs),original.logs);assert.equal(values.has('gym_saved_draft_'+original.id),false);
});

test('working set completion requires positive whole reps and valid load while preserving edit text',()=>{
 const {app,first}=setup();const ex=app.routine[0].exercises[0];app.startTimer=()=>{};
 for(const value of ['',0,-1,2.5]) {app.updateSetReps(ex.id,0,value);app.toggleSetCompletion(ex.id,0);assert.equal(first().completed,false);assert.equal(first().reps,value);}
 app.updateSetReps(ex.id,0,'8');app.updateSetWeight(ex.id,0,-5);app.toggleSetCompletion(ex.id,0);assert.equal(first().completed,false);assert.equal(first().weight,-5);
 app.updateSetWeight(ex.id,0,0);app.toggleSetCompletion(ex.id,0);assert.equal(first().completed,true);
});

test('retired one-time Sunday combo is not auto-provisioned, but existing/reopened combo sessions still complete and reopen cleanly',()=>{
 const {app,values,advance}=setup();
 advance(5 * 86400000); // 2026-10-20 -> Sunday 2026-10-25
 const baselineVolume = app.calculateWeeklyVolume().planned;
 app.routine = app.loadRoutine();
 assert.equal(app.routine.some(d => d.id === 'sun__upper_b_arms_combo_onetime'), false);

 // Manually stage an active one-time Sunday combo (e.g., reopened or pre-existing active session)
 const comboDay = app.buildOneTimeSundayComboDay(app.routine);
 app.routine.push(comboDay);
 const comboIndex = app.routine.findIndex(d => d.id === 'sun__upper_b_arms_combo_onetime');
 assert.equal(comboIndex, 8);
 const combo = app.routine[comboIndex];
 assert.equal(combo.oneTime, true);
 assert.equal(combo.exercises.filter(e => !e.isOptional).length, 7);
 assert.equal(combo.exercises.filter(e => e.isOptional).length, 2);
 assert.equal(app.getSuggestedDayIndex(), comboIndex);
 assert.equal(app.getResumeDayIndex(), comboIndex);
 assert.deepEqual(app.calculateWeeklyVolume().planned, baselineVolume);

 app.activeDayIndex = comboIndex;
 app.session = app.initNewSession(comboIndex);
 assert.deepEqual(clone(app.getWorkingSetCounts()), { total: 21, completed: 0, skipped: 0, remaining: 21 });

 combo.exercises.filter(e => !e.isOptional).forEach(ex => {
  const maxReps = app.getMaxTargetReps(ex.targetReps);
  app.session.logs[ex.id].forEach(s => Object.assign(s, { weight: 100, reps: maxReps, completed: true, needsBaseline: false }));
 });
 assert.deepEqual(clone(app.getWorkingSetCounts()), { total: 21, completed: 21, skipped: 0, remaining: 0 });
 app.session.startTime = new Date(Date.parse('2026-10-25T16:15:00Z')).toISOString();

 assert.equal(app.finishSession(), true);
 const record = app.history[0];
 assert.equal(record.dayId, 'sun__upper_b_arms_combo_onetime');
 assert.equal(record.oneTime, true);
 assert.deepEqual(clone(record.replacesDayIds), ['sat___upper_b', 'sun___db_arms']);
 assert.equal(record.totalCompletedSets, 21);
 assert.equal(record.exercises['Machine Pec Deck Flye'].sets.length, 3);
 assert.equal(record.exercises['Machine Pec Deck Flye'].sets[0].programSets, 3);
 assert.equal(app.lastWeights['Machine Pec Deck Flye'].sets[0].programSets, 3);
 assert.equal(app.routine.some(d => d.id === 'sun__upper_b_arms_combo_onetime'), false);
 assert.equal(JSON.parse(values.get(app.storageKeys.routine)).some(d => d.id === 'sun__upper_b_arms_combo_onetime'), false);
 assert.equal(values.get('gym_onetime_done_sun__upper_b_arms_combo_onetime'), '1');
 assert.equal(app.activeDayIndex, 4);
 assert.equal(app.session.dayId, 'mon__lower_b');
 assert.equal(app.loadRoutine().some(d => d.id === 'sun__upper_b_arms_combo_onetime'), false);

 const satPecDeck = app.routine.find(d => d.id === 'sat___upper_b').exercises.find(e => e.name === 'Machine Pec Deck Flye');
 const pecTarget = app.getSetTarget(satPecDeck, 0, satPecDeck.name);
 assert.equal(pecTarget.targetWeight, 100 + app.getExerciseIncrement(satPecDeck, satPecDeck.name));

 assert.equal(app.reopenWorkout(record.id), true);
 assert.equal(app.routine[app.activeDayIndex].id, 'sun__upper_b_arms_combo_onetime');
 assert.equal(values.has('gym_onetime_done_sun__upper_b_arms_combo_onetime'), false);
});
