// Routine normalization, one-time workout provisioning, and schema migrations.
(globalThis.WorkoutAppMixins ||= []).push({
  CURRENT_ROUTINE_REV: '29',

  normalizeRoutineData(input) {
    const routine = JSON.parse(JSON.stringify(input));
    // Add only missing metadata fields; user exercises, order, sets, reps, and notes stay authoritative.
    const defaultExercises = (typeof DEFAULT_ROUTINE !== 'undefined' ? DEFAULT_ROUTINE : []).flatMap(d => d.exercises || []);
    routine.forEach(day => day.exercises.forEach(ex => {
      const defaults = defaultExercises.find(e => e.id === ex.id || e.name === ex.name);
      const restText = String(ex.rest || '');
      const legacyRest = /min/i.test(restText) ? parseFloat(restText) * 60 : parseFloat(restText);
      if (!Number.isFinite(ex.restSeconds)) ex.restSeconds = Math.max(this.straightRestMinimum(ex), legacyRest || defaults?.restSeconds || 120);
      ex.restSeconds = Math.max(this.straightRestMinimum(ex), ex.restSeconds);
      ex.rest = ex.restSeconds % 60 === 0 ? `${ex.restSeconds / 60} min` : `${ex.restSeconds} sec`;
      if (ex.superset) {
        if (!Number.isFinite(ex.superset.restSeconds)) ex.superset.restSeconds = defaults?.superset?.restSeconds || (/seated leg curl/i.test(ex.name) ? 75 : 60);
        ex.superset.rest = `${ex.superset.restSeconds} sec`;
      }
      if (!Number.isFinite(ex.increment)) ex.increment = defaults?.increment || this.getExerciseIncrement(ex, ex.name);
    }));
    return routine;
  },

  prepareRoutineUpgrade(routine, storage = localStorage, options = {}) {
    const monday = this.prepareMondayRoutineUpgrade(routine, storage);
    const priorWrites = monday.writes;
    const back = this.prepareBackExtensionUpgrade(monday.routine, this.storageOverlay(priorWrites, storage));
    const stagedWrites = new Map([...priorWrites, ...back.writes]);
    const restored = this.prepareMondayRestoration(back.routine, this.storageOverlay(stagedWrites, storage), options);
    const restoredWrites = new Map([...stagedWrites, ...restored.writes]);
    const adduction = this.prepareMondayAdductionAndSuperset(restored.routine, this.storageOverlay(restoredWrites, storage), options);
    const adductionWrites = new Map([...restoredWrites, ...adduction.writes]);
    const legPressFlow = this.prepareMondayLegPressAndSupersetFlow(adduction.routine, this.storageOverlay(adductionWrites, storage), options);
    const legPressWrites = new Map([...adductionWrites, ...legPressFlow.writes]);
    const fridayHack = this.prepareFridayHackSquatClarification(legPressFlow.routine, this.storageOverlay(legPressWrites, storage), options);
    const fridayWrites = new Map([...legPressWrites, ...fridayHack.writes]);
    const combo = this.prepareOneTimeSundayCombo(fridayHack.routine, this.storageOverlay(fridayWrites, storage));
    const legacyWrites = new Map([...fridayWrites, ...combo.writes]);
    const defaults = this.prepareLiftLogDefaults(combo.routine, this.storageOverlay(legacyWrites, storage), options);
    const writes = new Map([...legacyWrites, ...defaults.writes]);
    this.prepareFridayHipWork(defaults.routine, this.storageOverlay(writes, storage), writes, options);
    if (!options.fastStartup && typeof applyWeekendProgram === 'function') applyWeekendProgram(defaults.routine);
    const finalRoutine = this.prepareCardioRollback(defaults.routine, this.storageOverlay(writes, storage), writes);
    this.prepareV53Prescriptions(finalRoutine, this.storageOverlay(writes, storage), writes, options);
    return { routine: finalRoutine, writes };
  },

  prepareV53Prescriptions(routine, storage, writes, options = {}) {
    const targetIds = ['wed___upper_a', 'fri___lower_a', 'sat___upper_b', 'sun___arms', 'mon__lower_b'];
    if (options.fastStartup && targetIds.every(id => {
      const day = routine.find(item => item.id === id);
      return !day || day.v53PrescriptionVersion === 1;
    })) return;
    const priorDays = new Map(routine.map(day => [day.id, JSON.parse(JSON.stringify(day))]));
    if (typeof applyV53Prescriptions === 'function') applyV53Prescriptions(routine);
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key !== this.storageKeys.legacyCurrentSession && !key.startsWith(this.storageKeys.currentSessionPrefix)) continue;
      let draft;
      try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
      const day = routine.find(item => item.id === draft?.dayId);
      if (!day?.v53PrescriptionVersion || draft?.v53PrescriptionVersion === day.v53PrescriptionVersion || !draft?.logs) continue;
      const before = JSON.stringify(draft);
      this.upgradeUnstartedV53(draft, day, priorDays.get(day.id));
      if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
    }
  },

  upgradeUnstartedV53(session, day, priorDay = null) {
    if (!day?.v53PrescriptionVersion || session?.v53PrescriptionVersion === day.v53PrescriptionVersion || !session?.initialLogs || !session?.logs) return;
    const priorView = Object.assign(Object.create(this), { routine: [priorDay || day] });
    if (priorView.hasSessionProgress(session)) return;
    const targets = Object.assign(Object.create(this), { routine: [day], session, deloadActive: Boolean(session.deload) });
    for (const ex of day.exercises) {
      const rows = session.logs[ex.id];
      if (!Array.isArray(rows) || rows.some(row => !this.isSetPending(row) || (row.exerciseName && row.exerciseName !== ex.name))) continue;
      const count = session.deload ? Math.max(2, Math.floor(ex.sets * 0.67)) : ex.sets;
      session.logs[ex.id] = Array.from({ length: count }, (_, index) => {
        const target = targets.getSetTarget(ex, index, ex.name);
        return {
          setNum: index + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
          exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
        };
      });
      session.initialLogs[ex.id] = JSON.parse(JSON.stringify(session.logs[ex.id]));
      if (session.warmups?.[ex.id]?.every(w => w.autoWarmup && !w.completed && !w.skipped)) delete session.warmups[ex.id];
    }
    session.v53PrescriptionVersion = day.v53PrescriptionVersion;
  },

  prepareCardioRollback(routine, storage, writes) {
    const cardioIds = new Set(['tue___cardio', 'thu___cardio']);
    const isLegacyCardio = day => day && cardioIds.has(day.id) && (day.kind === 'cardio' || (Array.isArray(day.exercises) && day.exercises.length === 0));
    if (!Array.isArray(routine) || !routine.some(isLegacyCardio)) return routine;
    const cleaned = routine.filter(day => !isLegacyCardio(day));
    if (!cleaned.length) return routine;
    cardioIds.forEach(id => {
      const key = typeof this.getSessionKey === 'function' ? this.getSessionKey(id) : `${this.storageKeys?.currentSessionPrefix || 'gym_session_'}${id}`;
      const raw = storage?.getItem?.(key);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        const hasDone = Boolean(parsed?.cardio?.reps?.some(r => r?.completed) || parsed?.cardio?.warmupCompleted || parsed?.cardio?.cooldownCompleted || parsed?.cardio?.briskCompleted);
        if (!hasDone) writes.set(key, null);
      } catch (_) {}
    });
    const metaRaw = storage?.getItem?.('gym_timer_meta_v1');
    if (metaRaw) {
      try {
        if (JSON.parse(metaRaw)?.kind === 'cardio') writes.set('gym_timer_meta_v1', null);
      } catch (_) {}
    }
    return cleaned;
  },

  // Only an untouched v49 workout should acquire additional sets. Active, edited,
  // reopened and recovery drafts keep their exact prescriptions until finished.
  upgradeUnstartedWeekend(session, day) {
    if (!day?.weekendVersion || session.weekendVersion || !session.initialLogs || !session.logs) return;
    const previous = typeof V49_ROUTINE !== 'undefined' && V49_ROUTINE.find(item => item.id === day.id);
    if (!previous) return;
    const priorView = Object.assign(Object.create(this), { routine: [previous] });
    if (priorView.hasSessionProgress(session)) return;
    const staged = Object.assign(Object.create(this), { routine: [day], deloadActive: Boolean(session.deload) });
    const fresh = staged.initNewSession(0);
    for (const ex of day.exercises) {
      const old = previous.exercises.find(item => item.id === ex.id);
      const rows = session.logs[ex.id];
      if (old && !(ex.id === 'wed___upper_a_opt_facepull' && rows?.length === 2 && ex.sets === 3)) continue;
      if (!old && (rows || !SATURDAY_DELTS.some(item => item.id === ex.id))) continue;
      session.logs[ex.id] = fresh.logs[ex.id];
      session.initialLogs[ex.id] = fresh.initialLogs[ex.id];
    }
    session.exerciseOrder = fresh.exerciseOrder;
    session.weekendVersion = day.weekendVersion;
  },

  prepareFridayHipWork(routine, storage, writes, options) {
    const day = routine.find(item => item.id === 'fri___lower_a');
    if (!day || (options.fastStartup && day.fridayHipVersion === 1)) return;
    addFridayHipExercises(day);
    this.stageHipMachineDrafts(routine, day, storage, writes);
  },

  isOneTimeWorkoutCompleted(dayId, storage = localStorage) {
    if (!dayId) return false;
    if (storage?.getItem?.(`gym_onetime_done_${dayId}`) === '1') return true;
    const hasMatch = list => Array.isArray(list) && list.some(record => record?.dayId === dayId || record?.sessionSnapshot?.dayId === dayId);
    if (hasMatch(this.history)) return true;
    try {
      const raw = storage?.getItem?.(this.storageKeys?.history || 'gym_history_v1');
      if (raw && hasMatch(JSON.parse(raw))) return true;
    } catch (_) {}
    return false;
  },

  buildOneTimeSundayComboDay(routine) {
    const combo = JSON.parse(JSON.stringify(ONE_TIME_SUNDAY_UPPER_B_ARMS_COMBO));
    const allExercises = (routine || []).flatMap(day => day.exercises || []);
    combo.exercises.forEach(ex => {
      if (!ex.sourceExerciseId) return;
      const source = allExercises.find(item => item.id === ex.sourceExerciseId);
      if (!source) return;
      ['name', 'muscle', 'increment', 'startingWeight', 'needsBaseline', 'notes', 'videoUrl', 'originalExercise', 'equipmentAlternatives']
        .forEach(key => { if (source[key] !== undefined) ex[key] = JSON.parse(JSON.stringify(source[key])); });
    });
    return combo;
  },

  prepareOneTimeSundayCombo(routine, storage = localStorage) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    if (typeof ONE_TIME_SUNDAY_UPPER_B_ARMS_COMBO === 'undefined') return { routine: updated, writes };
    const comboId = ONE_TIME_SUNDAY_UPPER_B_ARMS_COMBO.id;
    if (!updated.some(d => d.id === comboId)) return { routine: updated, writes };
    if (this.isOneTimeWorkoutCompleted(comboId, storage)) {
      return { routine: updated.filter(d => d.id !== comboId), writes };
    }
    // Retire unused legacy auto-provisioned combo days while keeping any in-progress or reopened session intact.
    let activeSession = null;
    try {
      const raw = storage?.getItem?.(this.getSessionKey(comboId));
      if (raw) activeSession = JSON.parse(raw);
    } catch (_) {}
    const staged = Object.assign(Object.create(this), { routine: updated });
    if (activeSession?.dayId === comboId && staged.hasSessionProgress(activeSession)) {
      return { routine: updated, writes };
    }
    writes.set(this.getSessionKey(comboId), null);
    return { routine: updated.filter(d => d.id !== comboId), writes };
  },

  prepareMondayRoutineUpgrade(routine, storage = localStorage) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(day => day.id === 'mon__lower_b');
    const defaults = (typeof DEFAULT_ROUTINE !== 'undefined' ? DEFAULT_ROUTINE : []).find(day => day.id === 'mon__lower_b');
    const retiredAbduction = typeof RETIRED_MONDAY_ABDUCTION !== 'undefined' ? RETIRED_MONDAY_ABDUCTION : null;
    if (!day) return { routine: updated, writes };
    day.exercises.forEach(ex => {
      const canonical = defaults?.exercises?.find(item => item.id === ex.id && item.previousExercise) ||
        (retiredAbduction && ex.id === retiredAbduction.id ? retiredAbduction : null);
      if (!canonical || ex.mondayRevision === 1) return;
      ex.mondayRevision = 1;
      const target = canonical.rdlVersion || canonical;
      const legacy = target.previousExercise;
      if (ex.name !== legacy.name) return; // Custom equipment and deliberate later defaults remain authoritative.
      const old = { ...this.getExerciseSnapshot(ex), programSets: ex.sets };
      ex.previousExercise = old;
      ex.equipmentAlternatives = [...(ex.equipmentAlternatives || []).filter(item => item?.name !== old.name), old];
      if (ex.sets === legacy.programSets) ex.sets = target.sets;
      if (ex.targetReps === legacy.targetReps) ex.targetReps = target.targetReps;
      if (ex.increment === legacy.increment) ex.increment = target.increment;
      ['name', 'muscle', 'startingWeight', 'needsBaseline', 'notes', 'videoUrl'].forEach(key => { ex[key] = target[key]; });
    });
    const staged = Object.assign(Object.create(this), { routine: updated });
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
      if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
      let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
      if (draft?.dayId !== day.id || !draft.logs) continue;
      const before = JSON.stringify(draft);
      staged.reconcileMondaySession(draft, day, { preserve: retained || !draft.initialLogs || staged.hasSessionProgress(draft) });
      if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
    }
    return { routine: updated, writes };
  },

  prepareBackExtensionUpgrade(routine, storage = localStorage) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'mon__lower_b');
    const ex = day?.exercises.find(item => item.id === 'mon__lower_b_ex_hip_thrust');
    const canonical = DEFAULT_ROUTINE.find(item => item.id === 'mon__lower_b')?.exercises.find(item => item.id === ex?.id);
    if (!ex || !canonical || ex.backExtensionRevision === 1) return { routine: updated, writes };
    ex.backExtensionRevision = 1;
    if (ex.name !== 'Barbell Romanian Deadlift') return { routine: updated, writes };
    const old = { ...this.getExerciseSnapshot(ex), programSets: ex.sets };
    ex.equipmentAlternatives = [...(ex.equipmentAlternatives || []).filter(item => item?.name !== old.name), old];
    if (ex.targetReps === canonical.rdlVersion.targetReps) ex.targetReps = canonical.targetReps;
    ['name', 'muscle', 'startingWeight', 'needsBaseline', 'notes', 'videoUrl'].forEach(key => { ex[key] = canonical[key]; });
    const staged = Object.assign(Object.create(this), { routine: updated });
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
      if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
      let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
      if (draft?.dayId !== day.id || !Array.isArray(draft.logs?.[ex.id])) continue;
      const before = JSON.stringify(draft), rows = draft.logs[ex.id];
      const untouched = !retained && draft.initialLogs && !staged.hasSessionProgress(draft) && !draft.swaps?.[ex.id];
      if (untouched) {
        const targets = Object.assign(Object.create(staged), { session: draft, deloadActive: Boolean(draft.deload) });
        draft.logs[ex.id] = rows.map((set, index) => {
          const target = targets.getSetTarget(ex, index, ex.name);
          return {
            setNum: index + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
            exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
          };
        });
        draft.initialLogs[ex.id] = JSON.parse(JSON.stringify(draft.logs[ex.id]));
      } else staged.reconcileSessionEquipmentIdentity(draft, ex, old);
      if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
    }
    return { routine: updated, writes };
  },

  prepareMondaySimplification(routine, storage = localStorage) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'mon__lower_b');
    const retiredAbduction = typeof RETIRED_MONDAY_ABDUCTION !== 'undefined' ? RETIRED_MONDAY_ABDUCTION : null;
    if (!day || !retiredAbduction) return { routine: updated, writes };
    const retired = day.exercises.find(ex => ex.id === retiredAbduction.id);
    day.exercises = day.exercises.filter(ex => ex.id !== retiredAbduction.id);
    day.exercises.forEach(ex => {
      if (['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id) && ex.superset?.id === 'lower_b_leg_press_calf') ex.superset = null;
    });
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
      if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
      let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
      if (draft?.dayId !== day.id || !draft.logs) continue;
      const before = JSON.stringify(draft), rows = draft.logs[retiredAbduction.id];
      // Keep removed rows in the snapshot and preserve identities for later history recording.
      if (Array.isArray(rows)) {
        const fallback = draft.mondayRevision === 1 ? (retired || retiredAbduction) : retiredAbduction.previousExercise;
        for (const row of rows) {
          row.exerciseName ||= fallback.name; row.muscle ||= fallback.muscle; row.targetReps ||= fallback.targetReps;
        }
      }
      if (Array.isArray(draft.exerciseOrder)) draft.exerciseOrder = draft.exerciseOrder.filter(id => id !== retiredAbduction.id);
      if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
    }
    return { routine: updated, writes };
  },

  prepareMondayRestoration(routine, storage = localStorage, options = {}) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'mon__lower_b');
    if (!day) return { routine: updated, writes };
    if (options.fastStartup && day.abductionRestoreVersion === 1) return { routine: updated, writes };
    if (day.adductionSupersetVersion !== 1) {
      day.exercises.forEach(ex => {
        if (['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id) && ex.superset?.id === 'lower_b_leg_press_calf') ex.superset = null;
      });
    }
    if (typeof RETIRED_MONDAY_ABDUCTION !== 'undefined' && day.abductionRestoreVersion !== 1 && !day.exercises.some(ex => ex.id === RETIRED_MONDAY_ABDUCTION.id)) {
      const crunchIndex = day.exercises.findIndex(ex => ex.id === 'mon__lower_b_ex6');
      day.exercises.splice(crunchIndex < 0 ? day.exercises.length : crunchIndex, 0, JSON.parse(JSON.stringify(RETIRED_MONDAY_ABDUCTION)));
    }
    day.abductionRestoreVersion = 1;
    this.stageHipMachineDrafts(updated, day, storage, writes);
    return { routine: updated, writes };
  },

  prepareMondayAdductionAndSuperset(routine, storage = localStorage, options = {}) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'mon__lower_b');
    if (!day) return { routine: updated, writes };
    if (options.fastStartup && day.adductionSupersetVersion === 1) return { routine: updated, writes };
    const defaults = (typeof DEFAULT_ROUTINE !== 'undefined' ? DEFAULT_ROUTINE : []).find(item => item.id === 'mon__lower_b');
    if (day.adductionSupersetVersion !== 1) {
      day.exercises.forEach(ex => {
        if (['mon__lower_b_ex2', 'mon__lower_b_ex5'].includes(ex.id)) {
          const canonical = defaults?.exercises.find(item => item.id === ex.id);
          if (canonical?.superset) ex.superset = JSON.parse(JSON.stringify(canonical.superset));
        }
      });
      if (typeof MONDAY_HIP_ADDUCTION !== 'undefined' && !day.exercises.some(ex => ex.id === MONDAY_HIP_ADDUCTION.id)) {
        const crunchIndex = day.exercises.findIndex(ex => ex.id === 'mon__lower_b_ex6');
        day.exercises.splice(crunchIndex < 0 ? day.exercises.length : crunchIndex, 0, JSON.parse(JSON.stringify(MONDAY_HIP_ADDUCTION)));
      }
      day.adductionSupersetVersion = 1;
    }
    this.stageHipMachineDrafts(updated, day, storage, writes);
    return { routine: updated, writes };
  },

  prepareMondayLegPressAndSupersetFlow(routine, storage = localStorage, options = {}) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'mon__lower_b');
    if (!day) return { routine: updated, writes };
    if (options.fastStartup && day.legPressSupersetFlowVersion === 1) return { routine: updated, writes };
    const defaults = (typeof DEFAULT_ROUTINE !== 'undefined' ? DEFAULT_ROUTINE : []).find(item => item.id === 'mon__lower_b');
    const canonicalPress = defaults?.exercises.find(item => item.id === 'mon__lower_b_ex2');
    const canonicalCalf = defaults?.exercises.find(item => item.id === 'mon__lower_b_ex5');
    let renamedPress = false;
    if (day.legPressSupersetFlowVersion !== 1) {
      const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
      const calf = day.exercises.find(ex => ex.id === 'mon__lower_b_ex5');
      if (press && canonicalPress) {
        if (press.name === 'Horizontal Leg Press') {
          press.name = canonicalPress.name;
          renamedPress = true;
          if (!press.notes || press.notes === 'Feet placed low-to-mid and shoulder-width on platform; maximize knee flexion depth to target quads while keeping hips glued to the pad.') {
            press.notes = canonicalPress.notes;
          }
          if (!press.videoUrl || press.videoUrl === 'https://www.youtube.com/results?search_query=Jeff+Nippard+leg+press+technique') {
            press.videoUrl = canonicalPress.videoUrl;
          }
        }
        if (press.superset?.id === 'lower_b_leg_press_calf' && canonicalPress.superset) {
          const restSeconds = Number.isFinite(press.superset.restSeconds) ? press.superset.restSeconds : canonicalPress.superset.restSeconds;
          press.superset = {
            ...JSON.parse(JSON.stringify(canonicalPress.superset)),
            restSeconds,
            rest: `${restSeconds} sec`
          };
        }
      }
      if (calf && canonicalCalf) {
        if (!calf.notes || calf.notes === 'Balls of feet on lower edge; achieve full ankle flexion stretch with a 2-second dead stop.') {
          calf.notes = canonicalCalf.notes;
        }
        if (calf.superset?.id === 'lower_b_leg_press_calf' && canonicalCalf.superset) {
          const restSeconds = Number.isFinite(calf.superset.restSeconds) ? calf.superset.restSeconds : canonicalCalf.superset.restSeconds;
          calf.superset = {
            ...JSON.parse(JSON.stringify(canonicalCalf.superset)),
            restSeconds,
            rest: `${restSeconds} sec`
          };
        }
      }
      day.legPressSupersetFlowVersion = 1;
    }
    const press = day.exercises.find(ex => ex.id === 'mon__lower_b_ex2');
    if (press && (renamedPress || press.name === '45° Leg Press')) {
      const staged = Object.assign(Object.create(this), { routine: updated });
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
        if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
        let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
        if (draft?.dayId !== day.id || !Array.isArray(draft.logs?.[press.id])) continue;
        const untouched = !retained && draft.initialLogs && !staged.hasSessionProgress(draft) && !draft.swaps?.[press.id];
        if (!untouched) continue;
        const before = JSON.stringify(draft);
        draft.logs[press.id].forEach(row => {
          if (!row.exerciseName || row.exerciseName === 'Horizontal Leg Press') row.exerciseName = press.name;
        });
        draft.initialLogs[press.id] = JSON.parse(JSON.stringify(draft.logs[press.id]));
        if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
      }
    }
    return { routine: updated, writes };
  },

  prepareFridayHackSquatClarification(routine, storage = localStorage, options = {}) {
    const updated = JSON.parse(JSON.stringify(routine)), writes = new Map();
    const day = updated.find(item => item.id === 'fri___lower_a');
    if (!day) return { routine: updated, writes };
    if (options.fastStartup && day.hackSquatClarifyVersion === 1) return { routine: updated, writes };
    const legacyNames = ['Hack Squat (or 45° Leg Press)', 'Hack Squat (or Leg Press)'];
    let renamed = false;
    if (day.hackSquatClarifyVersion !== 1) {
      const ex = day.exercises.find(item => item.id === 'fri___lower_a_ex1');
      if (ex && legacyNames.includes(ex.name)) {
        ex.name = 'Hack Squat';
        renamed = true;
      }
      day.hackSquatClarifyVersion = 1;
    }
    const ex = day.exercises.find(item => item.id === 'fri___lower_a_ex1');
    if (ex && (renamed || ex.name === 'Hack Squat')) {
      const staged = Object.assign(Object.create(this), { routine: updated });
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
        if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
        let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
        if (draft?.dayId !== day.id || !Array.isArray(draft.logs?.[ex.id])) continue;
        const untouched = !retained && draft.initialLogs && !staged.hasSessionProgress(draft) && !draft.swaps?.[ex.id];
        if (!untouched) continue;
        const before = JSON.stringify(draft);
        draft.logs[ex.id].forEach(row => {
          if (!row.exerciseName || legacyNames.includes(row.exerciseName)) row.exerciseName = ex.name;
        });
        draft.initialLogs[ex.id] = JSON.parse(JSON.stringify(draft.logs[ex.id]));
        if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
      }
    }
    return { routine: updated, writes };
  },

  stageHipMachineDrafts(updated, day, storage, writes) {
    const staged = Object.assign(Object.create(this), { routine: updated });
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i), retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
      if (!(retained || key === this.storageKeys.legacyCurrentSession || key.startsWith(this.storageKeys.currentSessionPrefix))) continue;
      let draft; try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
      if (draft?.dayId !== day.id || !draft.logs) continue;
      const before = JSON.stringify(draft);
      staged.ensureHipMachineRows(draft, day);
      if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
    }
  },

  ensureHipMachineRows(session, day) {
    const friday = day?.id === 'fri___lower_a';
    if ((!friday && day?.id !== 'mon__lower_b') || !session?.logs) return session;
    const slotIds = friday ? FRIDAY_HIP_EXERCISES.map(ex => ex.id) : [
      ...(typeof RETIRED_MONDAY_ABDUCTION !== 'undefined' ? [RETIRED_MONDAY_ABDUCTION.id] : []),
      ...(typeof MONDAY_HIP_ADDUCTION !== 'undefined' ? [MONDAY_HIP_ADDUCTION.id] : [])
    ];
    for (const slotId of slotIds) {
      const ex = day.exercises.find(item => item.id === slotId);
      if (!ex) continue;
      if (!Array.isArray(session.logs[ex.id])) {
        const targets = Object.assign(Object.create(this), { session, deloadActive: Boolean(session.deload) });
        const count = session.deload ? Math.max(2, Math.floor(ex.sets * .67)) : ex.sets;
        session.logs[ex.id] = Array.from({ length: count }, (_, index) => {
          const target = targets.getSetTarget(ex, index, ex.name);
          return {
            setNum: index + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
            exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
          };
        });
        if (session.initialLogs) session.initialLogs[ex.id] = JSON.parse(JSON.stringify(session.logs[ex.id]));
      }
      if (Array.isArray(session.exerciseOrder) && !session.exerciseOrder.includes(ex.id)) {
        const index = session.exerciseOrder.indexOf(friday ? 'fri___lower_a_ex5' : 'mon__lower_b_ex6');
        session.exerciseOrder.splice(index < 0 ? session.exerciseOrder.length : index, 0, ex.id);
      }
    }
    return session;
  },

  reconcileMondaySession(session, day, { preserve = true, recordedExercises = {} } = {}) {
    if (day?.id !== 'mon__lower_b' || !session?.logs) return session;
    const defaults = (typeof DEFAULT_ROUTINE !== 'undefined' ? DEFAULT_ROUTINE : []).find(candidate => candidate.id === day.id)?.exercises || [];
    const legacySession = session.mondayRevision !== 1;
    day.exercises.forEach(ex => {
      const canonical = defaults.find(item => item.id === ex.id);
      const previous = ex.previousExercise || (ex.name === canonical?.name ? canonical.previousExercise : null);
      const rows = session.logs[ex.id];
      if (!previous || !Array.isArray(rows)) return;
      const sourceName = session.swaps?.[ex.id]?.name || rows.find(set => set.exerciseName)?.exerciseName ||
        (session.mondayRevision === 1 ? ex.name : previous.name);
      if (preserve && legacySession) {
        rows.forEach(set => { set.programSets ||= previous.programSets; });
        if (session.swaps?.[ex.id]) session.swaps[ex.id].programSets ||= previous.programSets;
      }
      rows.forEach(set => { if (set.exerciseName === previous.name && previous.name !== ex.name) set.programSets ||= previous.programSets; });
      if (sourceName === ex.name) return;
      if (!preserve && !session.swaps?.[ex.id]) {
        const targets = Object.assign(Object.create(this), { session: { ...session, swaps: {} }, deloadActive: Boolean(session.deload) });
        const count = session.deload ? Math.max(2, Math.floor(ex.sets * .67)) : ex.sets;
        session.logs[ex.id] = Array.from({ length: count }, (_, index) => {
          const target = targets.getSetTarget(ex, index, ex.name);
          return {
            setNum: index + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
            exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
          };
        });
        session.initialLogs[ex.id] = JSON.parse(JSON.stringify(session.logs[ex.id]));
      } else {
        this.reconcileSessionEquipmentIdentity(session, ex, previous, recordedExercises);
        const swap = session.swaps?.[ex.id];
        if (swap?.name === previous.name) swap.programSets ||= previous.programSets;
      }
    });
    session.mondayRevision = 1;
    return session;
  },

  // Upgrade only the known program slots. Once revision 25 is stored, a later
  // deliberate switch back to the old equipment must remain the user's choice.
  prepareLiftLogDefaults(routine, storage, options) {
    const writes = new Map();
    if (!options.upgradeDefaults || typeof V45_ROUTINE === 'undefined') return { routine, writes };
    const updated = JSON.parse(JSON.stringify(routine));
    const staged = Object.assign(Object.create(this), { routine: updated });
    for (const day of updated) {
      const previous = V45_ROUTINE.find(d => d.id === day.id);
      const canonical = DEFAULT_ROUTINE.find(d => d.id === day.id);
      if (!previous || !canonical) continue;
      const slots = [];
      for (const ex of day.exercises) {
        const crunch = ex.id === 'mon__lower_b_ex6';
        if (!crunch && !Object.hasOwn(LIFTLOG_DEFAULTS, ex.id)) continue;
        const old = previous.exercises.find(item => item.id === ex.id);
        const target = canonical.exercises.find(item => item.id === ex.id);
        if (!old || !target) continue;
        const source = this.getExerciseSnapshot(ex);
        const legacy = crunch ? 'Kneeling Cable Crunch' : old.name;
        const recognized = ex.name === legacy ||
          (ex.id === 'sat___upper_b_ex3' && ex.name === 'Smith Machine Overhead Press');
        if (recognized && !ex.originalExercise && ex.name !== target.name) {
          const alternatives = Array.isArray(ex.equipmentAlternatives) ? ex.equipmentAlternatives : [];
          ex.equipmentAlternatives = [...alternatives.filter(item => item.name !== source.name), source];
          for (const key of ['name', 'muscle', 'startingWeight', 'needsBaseline']) ex[key] = target[key];
          if (ex.increment === old.increment) ex.increment = target.increment;
          for (const key of ['notes', 'videoUrl']) {
            if (!ex[key] || ex[key] === old[key] || crunch || source.name !== old.name) ex[key] = target[key];
          }
        }
        if (ex.name !== target.name) continue;
        if (ex.targetReps === old.targetReps) ex.targetReps = target.targetReps;
        slots.push({ ex, source });
      }
      if (!slots.length) continue;
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        const retained = key.startsWith('gym_saved_draft_') && !key.startsWith('gym_saved_draft_for_');
        if (!retained && key !== this.storageKeys.legacyCurrentSession && key !== this.getSessionKey(day.id)) continue;
        let draft;
        try { draft = JSON.parse(storage.getItem(key)); } catch (_) { continue; }
        if (draft?.dayId !== day.id || !draft.logs) continue;
        const before = JSON.stringify(draft);
        const targets = Object.assign(Object.create(staged), { session: draft, deloadActive: Boolean(draft.deload) });
        for (const { ex, source } of slots) {
          const rows = draft.logs[ex.id];
          if (!Array.isArray(rows)) continue;
          const changed = source.name !== ex.name || source.targetReps !== ex.targetReps ||
            rows.some(row => (row.exerciseName && row.exerciseName !== ex.name) ||
              (row.targetReps && row.targetReps !== ex.targetReps));
          if (!changed) continue;
          targets.reconcileProgramSlot(draft, ex, source, retained);
        }
        if (JSON.stringify(draft) !== before) writes.set(key, JSON.stringify(draft));
      }
    }
    return { routine: updated, writes };
  },

  // A different lift in the same workout can already be in progress. Only
  // replace a slot whose rows still match their untouched baseline.
  reconcileProgramSlot(session, ex, source, preserve = false) {
    const rows = session.logs[ex.id];
    if (!Array.isArray(rows)) return;
    const warmups = session.warmups?.[ex.id] || [];
    const untouched = !preserve && !session.swaps?.[ex.id] &&
      !warmups.some(row => !row.autoWarmup || row.completed || row.skipped) &&
      rows.every(row => !row.completed && !row.skipped) &&
      JSON.stringify(rows) === JSON.stringify(session.initialLogs?.[ex.id]);
    if (!untouched) {
      this.reconcileSessionEquipmentIdentity(session, ex, source);
      return;
    }
    if (warmups.length) delete session.warmups[ex.id];
    session.logs[ex.id] = rows.map((row, index) => {
      const target = this.getSetTarget(ex, index, ex.name);
      return {
        setNum: index + 1, weight: target.targetWeight, reps: target.targetReps,
        completed: false, rir: null, exerciseName: ex.name, muscle: ex.muscle,
        targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
      };
    });
    session.initialLogs[ex.id] = JSON.parse(JSON.stringify(session.logs[ex.id]));
  },

  reconcileSessionEquipmentIdentity(session, exercise, fallback = exercise, recordedExercises = {}) {
    const rows = session.logs?.[exercise.id];
    if (!Array.isArray(rows)) return;
    const warmups = Array.isArray(session.warmups?.[exercise.id]) ? session.warmups[exercise.id] : [];
    const named = set => typeof set?.exerciseName === 'string' && set.exerciseName.trim();
    const swap = session.swaps?.[exercise.id];
    const alternatives = this.getSubstitutionsForExercise(exercise.name, exercise);
    const descriptors = [swap, exercise, fallback, this.getOriginalExercise(exercise),
      ...(Array.isArray(exercise.equipmentAlternatives) ? exercise.equipmentAlternatives : []), ...alternatives];
    const familyNames = new Set(descriptors.filter(item => typeof item?.name === 'string').map(item => item.name));
    const recordedNames = Object.keys(recordedExercises || {}).filter(name => familyNames.has(name));
    const recordedName = recordedNames.length === 1 ? recordedNames[0] : null;
    const completed = [...rows, ...warmups].filter(set => set.completed && named(set));
    const completedNames = [...new Set(completed.map(set => set.exerciseName))];
    const completedName = completedNames.length === 1 ? completedNames[0] : null;
    const pending = rows.find(set => !set.completed && named(set)) || warmups.find(set => !set.completed && named(set));
    const activeName = (typeof swap?.name === 'string' && swap.name.trim() && swap.name) ||
      pending?.exerciseName || completedName || recordedName || fallback.name;
    const descriptor = name => {
      const known = descriptors.find(item => item?.name === name);
      const evidence = [...rows, ...warmups].find(set => set.exerciseName === name);
      return known ? this.getExerciseSnapshot(known) : {
        name, muscle: evidence?.muscle || fallback.muscle || exercise.muscle,
        targetReps: evidence?.targetReps || fallback.targetReps || exercise.targetReps
      };
    };
    const equipment = descriptor(activeName);
    if (!swap && activeName !== exercise.name) {
      session.swaps ||= {};
      session.swaps[exercise.id] = equipment;
    }
    // Completed rows retain their own equipment, including when pending sets use a newer swap.
    const completedEquipment = descriptor(completedName || recordedName || fallback.name);
    rows.forEach(set => {
      if (named(set)) {
        const programSets = descriptor(set.exerciseName).programSets;
        if (programSets) set.programSets ||= programSets;
        return;
      }
      const identity = set.completed ? completedEquipment : equipment;
      set.exerciseName ||= identity.name;
      set.muscle ||= identity.muscle || fallback.muscle;
      set.targetReps ||= identity.targetReps || fallback.targetReps;
      if (identity.programSets) set.programSets ||= identity.programSets;
    });
    warmups.forEach(set => {
      set.exerciseName ||= (set.completed ? completedEquipment : equipment).name;
    });
  }
});
