// Routine overview, in-app routine editor, one-time workout builder, settings, and reset flow.
(globalThis.WorkoutAppMixins ||= []).push({
  routineGroups(day) {
    const view = Object.assign(Object.create(this), { routine: [day], activeDayIndex: 0, session: null });
    return view.getExerciseGroups();
  },

  routineWeek(routine) {
    const direct = new Map(), unmapped = [];
    let sets = 0;
    for (const day of routine) {
      if (day.oneTime || day.alternateFor) continue;
      for (const ex of day.exercises) {
        if (ex.isOptional) continue;
        sets += ex.sets;
        const credits = this.getExerciseMuscleCredits(ex.name, ex.muscle);
        if (!credits) unmapped.push(ex.name);
        for (const muscle of credits?.direct || []) direct.set(muscle, (direct.get(muscle) || 0) + ex.sets);
      }
    }
    return { sets, direct, unmapped };
  },

  routineDayPreview(day) {
    const edited = this.routine.map(d => d.id === day.id ? day : d);
    const before = this.routineWeek(this.routine), after = this.routineWeek(edited);
    const muscles = new Set([...before.direct.keys(), ...after.direct.keys()]);
    const changes = [...muscles].filter(m => before.direct.get(m) !== after.direct.get(m));
    const omitted = [...new Set([...before.unmapped, ...after.unmapped])];
    const current = this.routine.find(d => d.id === day.id);
    const removed = current.exercises.filter(ex => !day.exercises.some(candidate => candidate.id === ex.id));
    return `<div class="rd-review">
      <h3>Review changes</h3>
      <p>${day.alternateFor ? 'Home option. Weekly plan unchanged.' : day.oneTime ? 'One-time workout. Weekly plan unchanged.' : `Weekly working sets <b>${before.sets} → ${after.sets}</b> · Standard week, excluding optional sets`}</p>
      ${changes.length ? `<h4>Direct sets per week</h4>${changes.map(m => `<div class="rd-line"><span>${this.escapeHtml(m)}</span><b>${before.direct.get(m) || 0} → ${after.direct.get(m) || 0}</b></div>`).join('')}` : '<p>Direct muscle totals unchanged.</p>'}
      ${omitted.length ? `<p>No muscle mapping for ${this.escapeHtml(omitted.join(', '))}.</p>` : ''}
      ${removed.length ? `<p>Removing ${this.escapeHtml(removed.map(ex => ex.name).join(', '))}.</p>` : ''}
      <p>Review the updated order below. If this workout is in progress, its previous version will be kept in Recovery drafts.</p>
    </div>`;
  },

  renderRoutineGroup(day, group, index, count, editing, reviewing) {
    const e = value => this.escapeHtml(String(value ?? ''));
    const paired = group.length > 1;
    const lead = this.getSupersetWorkingOrder(group);
    const rest = ex => this.formatRest(ex.superset ? this.parseRestSeconds(ex.superset.restSeconds || ex.superset.rest) : Math.max(this.straightRestMinimum(ex), this.parseRestSeconds(ex.restSeconds || ex.rest)));
    const sameRest = group.every(ex => rest(ex) === rest(group[0]));
    const view = Object.assign(Object.create(this), { routine: [day], session: null });
    const sled = lead.length === 2 && lead.some(ex => ex.name === '45° Leg Press') &&
      lead.some(ex => ex.name === 'Leg Press Calf Press');
    const letters = lead.map((ex, i) => sled ? (ex.name === '45° Leg Press' ? 'P' : 'C') : String.fromCharCode(65 + i));
    const rows = group.map(ex => {
      const mode = view.getWarmupPreference?.(ex.id)?.mode || 'ask';
      const warm = mode === 'always' ? 'Automatic' : mode === 'never' ? 'Manual only' : 'Ask';
      const first = paired && lead[0] === ex;
      const note = first ? 'Starts working sets' : paired && mode === 'always' ? (group[0] === ex ? 'Warm up first' : 'Automatic warm-ups') : '';
      const name = e(ex.name), id = e(ex.id);
      const text = `<span class="rd-prescription"><strong>${paired && !sled ? letters[lead.indexOf(ex)] + ' · ' : ''}${name}</strong><small>${e(ex.sets)} × ${e(ex.targetReps)}${paired && sameRest ? '' : ' · ' + rest(ex) + ' rest'}${note ? ' · ' + note : ''}${ex.isOptional ? ' · Optional' : ''}</small></span>`;
      if (editing) return `<div class="rd-editor-item">${text}<div class="routine-exercise-actions">
        <button class="secondary-btn edit-routine-ex-btn" type="button" data-dayid="${e(day.id)}" data-exid="${id}" aria-label="Edit ${name}">Edit</button>
        <button type="button" class="secondary-btn insight-danger delete-routine-ex-btn" data-dayid="${e(day.id)}" data-exid="${id}" aria-label="Remove ${name}" ${day.exercises.length <= 1 ? 'disabled' : ''}>Remove</button>
      </div></div>`;
      return `<details class="program-day rd-info" data-exid="${id}"><summary>${text}<span aria-hidden="true">›</span></summary>
        <div class="rd-detail"><small>${e(ex.muscle)} · ${e(ex.increment || 5)} lb step${paired ? ' · Straight rest ' + this.formatRest(Math.max(this.straightRestMinimum(ex), this.parseRestSeconds(ex.restSeconds || ex.rest))) : ''}</small>
        ${ex.notes ? `<p>${e(ex.notes)}</p>` : ''}
        ${reviewing ? '' : `<button type="button" class="secondary-btn rd-warm" data-exid="${id}" aria-label="Warm-up preferences for ${name}">Warm-ups · ${warm}</button>`}
        </div></details>`;
    }).join('');
    const sequence = [];
    if (paired) {
      for (let set = 1; set <= Math.max(...lead.map(ex => ex.sets)); set++) {
        lead.forEach((ex, i) => {
          if (set <= ex.sets) sequence.push(`<span aria-label="${e(ex.name)}, set ${set}" title="${e(ex.name)}">${letters[i]}${set}</span>`);
        });
      }
    }
    const title = group.map(ex => ex.name).join(' and ');
    return `<li class="rd-group${paired ? ' rd-pair' : ''}">
      ${editing ? `<div class="rd-line rd-moves"><small>${paired ? 'Move pair' : 'Move exercise'}</small>
      ${[-1, 1].map(dir => `<button type="button" class="secondary-btn move-routine-ex-btn" data-dir="${dir}" data-exid="${e(group[0].id)}" data-dayid="${e(day.id)}" aria-label="Move ${e(title)} ${dir < 0 ? 'up' : 'down'}" ${(dir < 0 ? !index : index === count - 1) ? 'disabled' : ''}>${dir < 0 ? '↑' : '↓'}</button>`).join('')}</div>` : ''}
      ${paired ? `<div class="rd-pair-head">Superset${sameRest ? ' · ' + rest(group[0]) + ' rest' : ''}</div>` : ''}
      ${rows}
      ${sequence.length ? `<div class="rd-sequence" aria-label="Working set order">${sequence.join('')}</div>` : ''}
    </li>`;
  },

  renderRoutineEditor() {
    const e = value => this.escapeHtml(String(value ?? ''));
    const permanentDays = this.routine.filter(day => !day.oneTime && !day.alternateFor);
    const liftingDays = permanentDays.filter(day => !this.isCardioDay?.(day));
    const cardioDays = permanentDays.filter(day => this.isCardioDay?.(day));
    const exercises = liftingDays.flatMap(day => day.exercises).filter(ex => !ex.isOptional);
    const normalSets = exercises.reduce((sum, ex) => sum + ex.sets, 0);
    const deloadSets = exercises.reduce((sum, ex) => sum + Math.max(2, Math.floor(ex.sets * .67)), 0);
    const buildLabel = typeof APP_BUILD_VERSION !== 'undefined' ? APP_BUILD_VERSION : 'Build v51';
    const reminder = this.getBackupReminderInfo?.() || { shouldRemind: false };
    const selected = this.routine.find(d => d.id === this.routineDayId) || this.routine[this.activeDayIndex] || this.routine[0];
    if (!selected) return;
    if (this.routineEdit && this.routineEdit.original !== JSON.stringify(selected)) {
      this.routineEdit = null;
      this.showToast('This day changed elsewhere. Reopen Edit day to make new changes.');
    }
    const day = this.routineEdit?.day || selected;
    const isCardio = Boolean(this.isCardioDay?.(day));
    const reviewing = Boolean(this.routineEdit?.review), editing = Boolean(this.routineEdit && !reviewing && !isCardio);
    const groups = isCardio ? [] : this.routineGroups(day);
    const daySets = day.exercises.reduce((sum, ex) => sum + (ex.isOptional ? 0 : ex.sets), 0);
    const title = String(day.title || day.id).replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s*[-–—]\s*/i, '');
    const settings = Boolean(this.routineSettingsOpen);
    const gear = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h5m5 0h6M4 17h10m5 0h1"/><circle cx="11.5" cy="7" r="2.5"/><circle cx="16.5" cy="17" r="2.5"/></svg>';
    const cardioStage = isCardio ? this.getCardioStage?.(this.cardioSettings?.currentStage || 1) : null;
    const programSummary = cardioDays.length
      ? `${liftingDays.length} lifting days · ${cardioDays.length} cardio days · ${normalSets} lifting sets${this.deloadActive ? ' · Deload active' : ''}`
      : `${permanentDays.length} training days · ${normalSets} planned sets${this.deloadActive ? ' · Deload active' : ''}`;
    this.routineEditorEl.innerHTML = `<div class="insights-page rd-shell">
      <section class="program-overview" aria-label="Your program" ${settings ? 'hidden' : ''}>
        <div class="rd-line"><h2 id="programOverviewHeading">Routine</h2>
        ${this.routineEdit ? '' : `<button type="button" id="routineSettingsBtn" aria-label="Settings & backup" title="Settings & backup">${gear}</button>`}</div>
        <small>${programSummary}</small>
        ${reminder.shouldRemind && !this.routineEdit ? '<button class="rd-reminder" type="button">Backup reminder · Open settings →</button>' : ''}
        ${this.routineEdit ? '' : `<div class="rd-days" role="group" aria-label="Training day">${this.routine.map((d, i) => {
          const shortName = String(d.title || d.id).split(/\s*[-–—]\s*/)[0];
          const dayCardio = Boolean(this.isCardioDay?.(d));
          const btnClass = d.oneTime || d.alternateFor ? 'rd-day-onetime' : dayCardio ? 'rd-day-cardio' : '';
          const btnLabel = d.alternateFor ? 'Home · ' + d.title.replace(/^Sun - /, '') : d.oneTime ? d.title : dayCardio ? `${shortName} · Cardio` : shortName;
          return `<button type="button" class="${btnClass}" data-day-index="${i}" aria-pressed="${d === selected}" aria-label="${e(d.title)}">${e(btnLabel)}</button>`;
        }).join('')}</div>`}
        <div class="rd-line rd-title"><h3>${e(title)}</h3>
          ${!this.routineEdit && !isCardio ? '<button type="button" id="editDayBtn"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16 17 3l4 4-13 13-5 1z M14 6l4 4"/></svg> Edit day</button>' : ''}
        </div>
        <small>${isCardio && cardioStage ? `Off-day cardio · ${e(cardioStage.weeks)} · ~${cardioStage.totalMinutes} min` : `${day.exercises.length} exercises · ${daySets} working sets${day.alternateFor ? ' · Home option, replaces Sunday' : day.oneTime ? ' · One-time' : ''}`}</small>
        ${reviewing ? this.routineDayPreview(day) : ''}
        ${this.routineEdit ? `<div class="rd-user-actions">
          <button type="button" class="secondary-btn" id="cancelDayBtn">${reviewing ? 'Back to editing' : 'Cancel'}</button>
          <button type="button" class="primary-btn" id="reviewDayBtn" ${this.routineEdit.original === JSON.stringify(day) ? 'disabled' : ''}>${reviewing ? 'Save changes' : 'Review changes'}</button>
        </div>` : ''}
        ${isCardio ? (this.renderRoutineCardioDay?.(day) || '') : `<ul class="routine-exercise-list">${groups.map((group, index) => this.renderRoutineGroup(day, group, index, groups.length, editing, reviewing)).join('')}</ul>`}
        ${editing ? `<button type="button" class="secondary-btn add-routine-ex-btn" data-dayid="${e(day.id)}">+ Add exercise</button>` : ''}
        ${this.routineEdit ? '' : `${day.oneTime ? `<button type="button" class="secondary-btn dismiss-onetime-btn" data-dayid="${e(day.id)}">Dismiss one-time workout</button>` : ''}
          <div class="routine-onetime-create"><button type="button" class="secondary-btn" id="createOneTimeWorkoutBtn">+ Create one-time workout</button></div>
          <button type="button" class="rd-open-settings">${gear} Settings & backup</button>`}
      </section>
      <section aria-labelledby="settingsBackupHeading" ${settings ? '' : 'hidden'}>
        <button id="routineBackBtn" type="button">‹ Routine</button>
        <h2 id="settingsBackupHeading">Settings & backup</h2>
        ${reminder.shouldRemind ? `<aside class="backup-reminder-banner insight-panel" aria-label="Backup reminder"><p><strong>Backup reminder:</strong> ${reminder.daysSinceBackup === null ? `${reminder.workoutsSinceBackup} workouts saved without a backup export.` : `${reminder.workoutsSinceBackup} new workouts since your export ${reminder.daysSinceBackup} days ago.`}</p></aside>` : ''}
        <div class="insight-panel"><div class="insight-section-heading"><h3>Backup</h3><span class="insight-meta">${this.escapeHtml(this.getBackupStatusText())}</span></div><p>Save a copy of your history, active workouts, program and preferences before changing phones.</p><div class="insight-actions"><button type="button" class="secondary-btn" id="exportDataBtn">Download backup</button><button type="button" class="secondary-btn" id="importBackupBtn">Restore backup</button><button type="button" class="secondary-btn" id="exportCsvBtn">Export CSV</button></div></div>
        ${settings ? this.renderHistoryCoverage() : ''}
        <details class="insight-details"><summary>Recovery drafts</summary>${this.renderRecoveryDrafts()}</details>
        <div class="insight-panel"><div class="insight-section-heading"><h3>App updates</h3><span class="insight-meta">${this.escapeHtml(buildLabel)}</span></div><p>Update the app while keeping your saved workouts and settings.</p><button type="button" class="secondary-btn" id="forceUpdateBtn">Check for update</button></div>
        <div class="setting-row insight-panel"><div><label id="deloadSettingLabel" for="deloadSettingToggle">7-day deload</label><p id="deloadSettingDescription">${normalSets} → ${deloadSets} planned sets (${normalSets ? Math.round((normalSets - deloadSets) / normalSets * 100) : 0}% fewer) and 10% lighter loads. Ends automatically after 7 days.${this.deloadActive ? ` ${this.getDeloadDaysLeft()} days remaining.` : ''}</p></div><label class="switch"><input type="checkbox" id="deloadSettingToggle" aria-labelledby="deloadSettingLabel" aria-describedby="deloadSettingDescription" ${this.deloadActive ? 'checked' : ''}><span class="slider"></span></label></div>
        <div class="setting-row insight-panel"><div><label id="wakeLockSettingLabel" for="wakeLockSettingToggle">Keep screen awake</label><p id="wakeLockSettingDescription">Keep the display on while logging a workout, when supported by your browser.</p></div><label class="switch"><input type="checkbox" id="wakeLockSettingToggle" aria-labelledby="wakeLockSettingLabel" aria-describedby="wakeLockSettingDescription" ${this.wakeLockEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
        <details class="insight-panel insight-details"><summary>Rest sound & vibration</summary><p>Test alerts with the page open. Background and locked-screen alerts may not fire on iPhone; reopening restores the countdown.</p><button type="button" class="secondary-btn" id="testChimeBtn">Test sound & vibration</button></details>
        <details class="insight-panel insight-details"><summary>Reset program</summary><p>Restore the original exercises, sets and rep ranges. Any active unfinished workout is saved under Recovery drafts; saved history is retained.</p><button type="button" class="secondary-btn insight-danger" id="resetRoutineBtn">Reset to original program</button></details>
      </section>
    </div>`;

    const navigate = selector => {
      this.renderRoutineEditor();
      document.querySelector?.(selector)?.focus();
      if (typeof window !== 'undefined') window.scrollTo(0, 0);
    };
    this.routineEditorEl.querySelectorAll?.('[data-day-index]').forEach(button => button.addEventListener('click', () => {
      this.routineDayId = this.routine[Number(button.dataset.dayIndex)].id;
      this.renderRoutineEditor();
      this.routineEditorEl.querySelector?.('[data-day-index][aria-pressed="true"]')?.focus();
    }));
    this.routineEditorEl.querySelectorAll?.('#routineSettingsBtn,.rd-open-settings,.rd-reminder').forEach(button => button.addEventListener('click', () => {
      this.routineSettingsOpen = true;
      navigate('#routineBackBtn');
    }));
    document.getElementById('routineBackBtn')?.addEventListener('click', () => {
      this.routineSettingsOpen = false;
      navigate('#routineSettingsBtn');
    });
    this.routineEditorEl.querySelectorAll?.('.rd-warm').forEach(button => button.addEventListener('click', () => {
      this.openWarmupPreferences(button.dataset.exid);
    }));
    document.getElementById('routineCardioStageSelect')?.addEventListener('change', e => {
      const stage = Number(e.target.value);
      if (this.setCardioDefaultStage?.(stage, { resetCount: true })) {
        const s = this.getCardioStage(stage);
        this.showToast(`Cardio stage set to ${s.weeks}.`);
        this.renderRoutineEditor();
      }
    });
    document.getElementById('editDayBtn')?.addEventListener('click', () => {
      this.beginRoutineEdit(day);
      navigate('#cancelDayBtn');
    });
    document.getElementById('cancelDayBtn')?.addEventListener('click', () => {
      if (reviewing) this.routineEdit.review = false;
      else this.routineEdit = null;
      navigate(reviewing ? '#reviewDayBtn' : '#editDayBtn');
    });
    document.getElementById('reviewDayBtn')?.addEventListener('click', () => {
      if (reviewing) {
        if (this.commitRoutineEdit()) navigate('#editDayBtn');
      } else {
        this.routineEdit.review = true;
        navigate('#cancelDayBtn');
      }
    });

    document.getElementById('deloadSettingToggle')?.addEventListener('change', e => {
      const enabled = e.target.checked, start = enabled ? Date.now() : 0;
      const staged = Object.assign(Object.create(this), { deloadActive: enabled, deloadStartDate: start });
      const session = this.hasSessionProgress(this.session) ? this.session : staged.initNewSession(this.activeDayIndex);
      try {
        this.writeStorageTransaction(new Map([
          [this.storageKeys.deloadActive, String(enabled)],
          [this.storageKeys.deloadStartDate, enabled ? String(start) : null],
          [this.getSessionKey(session.dayId), JSON.stringify(session)]
        ]));
      } catch (_) {
        e.target.checked = this.deloadActive;
        this.showToast('Could not save the deload setting. Your workout is unchanged.');
        return;
      }
      Object.assign(this, { deloadActive: enabled, deloadStartDate: start, session });
      this.showToast(enabled ? 'Deload enabled for new workouts for 7 days.' : 'New workouts will use full intensity.');
      this.render();
      this.renderRoutineEditor();
      document.getElementById('deloadSettingToggle')?.focus();
    });

    document.getElementById('wakeLockSettingToggle')?.addEventListener('change', e => {
      try { localStorage.setItem(this.storageKeys.wakeLockEnabled, String(e.target.checked)); }
      catch (_) {
        e.target.checked = this.wakeLockEnabled;
        this.showToast('Could not save the screen setting.');
        return;
      }
      this.wakeLockEnabled = e.target.checked;
      if (this.wakeLockEnabled && this.activeView === 'workout') {
        this.requestWakeLock();
      } else {
        this.releaseWakeLock();
      }
      this.showToast(this.wakeLockEnabled ? 'Screen wake lock enabled.' : 'Screen wake lock disabled.');
    });

    document.getElementById('testChimeBtn')?.addEventListener('click', () => {
      this.primeAudioContext();
      this.triggerHaptic([150, 80, 250]);
      this.playTimerAlarm();
    });

    document.getElementById('forceUpdateBtn')?.addEventListener('click', () => this.forceAppUpdate());
    document.getElementById('exportDataBtn')?.addEventListener('click', () => this.exportData());
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => this.exportHistoryCsv());
    document.getElementById('importBackupBtn')?.addEventListener('click', () => {
      document.getElementById('importFileInput')?.click();
    });
    document.getElementById('createOneTimeWorkoutBtn')?.addEventListener('click', () => this.openOneTimeBuilderModal());
    this.routineEditorEl.querySelectorAll?.('.recovery-restore-btn').forEach(button => button.addEventListener('click', () => {
      if (this.restoreSavedDraft(button.dataset.recoveryid)) {
        this.routineSettingsOpen = false;
        this.routineDayId = this.session.dayId;
        document.querySelector('[data-view="workout"]')?.click();
      }
    }));
    this.routineEditorEl.querySelectorAll?.('.dismiss-onetime-btn').forEach(button => button.addEventListener('click', () => {
      this.showConfirmDialog({
        title: 'Dismiss one-time workout?',
        message: 'This removes the day from your program. Any in-progress workout is retained in Recovery drafts.',
        confirmLabel: 'Dismiss workout',
        onConfirm: () => this.dismissOneTimeWorkout(button.dataset.dayid)
      });
    }));
    this.routineEditorEl.querySelectorAll?.('.move-routine-ex-btn').forEach(button => button.addEventListener('click', () => this.moveRoutineExercise(button.dataset.dayid, button.dataset.exid, Number(button.dataset.dir))));
    this.routineEditorEl.querySelectorAll?.('.edit-routine-ex-btn').forEach(button => button.addEventListener('click', () => this.openExerciseEditorModal(button.dataset.dayid, button.dataset.exid)));
    this.routineEditorEl.querySelectorAll?.('.add-routine-ex-btn').forEach(button => button.addEventListener('click', () => this.openExerciseEditorModal(button.dataset.dayid, null)));
    this.routineEditorEl.querySelectorAll?.('.delete-routine-ex-btn').forEach(button => button.addEventListener('click', () => this.deleteRoutineExercise(button.dataset.dayid, button.dataset.exid)));
    document.getElementById('resetRoutineBtn')?.addEventListener('click', () => this.resetRoutine());
  },

  beginRoutineEdit(day) {
    this.routineDayId = day.id;
    const original = JSON.stringify(day);
    this.routineEdit = { day: JSON.parse(original), original, review: false };
  },

  // A day edit stays in memory until the review is accepted. Do not replace any
  // other day's changes, or apply an old draft over a newer routine.
  commitRoutineEdit() {
    const draft = this.routineEdit;
    if (!draft?.review || !draft.day.exercises.length) return false;
    const { day, original } = draft;
    const previous = this.routine.find(d => d.id === day.id);
    if (JSON.stringify(previous) !== original) {
      this.showToast('The day changed while you were editing. Cancel and reopen Edit day.');
      return false;
    }
    const nextRoutine = this.routine.map(d => d.id === day.id ? day : d);
    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV]
    ]);
    const key = this.getSessionKey(day.id);
    const isActive = this.session?.dayId === day.id;
    let nextSession;
    try {
      const savedRoutine = localStorage.getItem(this.storageKeys.routine);
      if (savedRoutine && JSON.stringify(JSON.parse(savedRoutine)) !== JSON.stringify(this.routine)) {
        this.showToast('The saved program changed in another window. Reload before editing.');
        return false;
      }
      const current = isActive ? this.session : JSON.parse(localStorage.getItem(key));
      if (current && this.hasSessionProgress(current)) {
        const removed = previous.exercises.filter(ex => !day.exercises.some(next => next.id === ex.id));
        if (removed.some(ex => current.logs[ex.id]?.some(set => set.completed) || current.warmups?.[ex.id]?.some(set => set.completed))) {
          this.showToast('Finish this workout before removing a lift with completed sets.');
          return false;
        }
        this.retainSavedDraft(current, writes);
      }
      nextSession = this.syncRoutineSessionForDay(nextRoutine, day.id, writes, localStorage);
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not save this day. Your edits are still here. Try again.');
      return false;
    }
    this.routine = nextRoutine;
    if (isActive && nextSession) {
      this.session = nextSession;
      this.focusedExerciseId = null;
      this.editingCompletedSet = null;
      this.editingCompletedWarmup = null;
    }
    this.routineEdit = null;
    this.showToast('Routine saved.');
    return true;
  },

  stageRoutineDay(day) {
    this.routineEdit.day = day;
    this.renderRoutineEditor();
    return true;
  },

  syncRoutineSessionForDay(routine, dayId, writes, overlayStorage) {
    const dayIndex = routine.findIndex(d => d.id === dayId);
    if (dayIndex < 0) return;
    const day = routine[dayIndex];
    const key = this.getSessionKey(dayId);
    let session = null;
    if (this.session?.dayId === dayId) {
      session = JSON.parse(JSON.stringify(this.session));
    } else {
      try {
        const raw = overlayStorage.getItem(key);
        if (raw) session = JSON.parse(raw);
      } catch (_) {}
    }
    if (!session || !session.logs) return;
    const staged = Object.assign(Object.create(this), { routine, session, deloadActive: Boolean(session.deload) });
    if (session.initialLogs && !this.hasSessionProgress(session)) {
      const fresh = staged.initNewSession(dayIndex);
      writes.set(key, JSON.stringify(fresh));
      return fresh;
    }
    const previous = this.routine.find(d => d.id === dayId);
    day.exercises.forEach(ex => {
      const old = previous?.exercises.find(candidate => candidate.id === ex.id);
      if (old && old.name !== ex.name && !session.swaps?.[ex.id]) {
        // Keep a progressed session on its original equipment. Next time the new default applies.
        session.swaps ||= {};
        session.swaps[ex.id] = { ...this.getExerciseSnapshot(old), programSets: old.sets };
      }
      const existing = session.logs[ex.id];
      if (existing && old && old.sets === ex.sets && old.targetReps === ex.targetReps && old.muscle === ex.muscle) return;
      if (existing && session.swaps?.[ex.id]) return;
      const targetCount = session.deload ? Math.max(2, Math.floor(ex.sets * 0.67)) : ex.sets;
      if (!Array.isArray(existing)) {
        session.logs[ex.id] = Array.from({ length: targetCount }, (_, i) => {
          const target = staged.getSetTarget(ex, i, ex.name);
          return {
            setNum: i + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
            exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
          };
        });
      } else {
        existing.forEach(set => {
          if (!set.completed && !session.swaps?.[ex.id]) {
            set.exerciseName = ex.name;
            set.muscle = ex.muscle;
            set.targetReps = ex.targetReps;
          }
        });
        while (existing.length < targetCount) {
          const idx = existing.length;
          const target = staged.getSetTarget(ex, idx, ex.name);
          existing.push({
            setNum: idx + 1, weight: target.targetWeight, reps: target.targetReps, completed: false, rir: null,
            exerciseName: ex.name, muscle: ex.muscle, targetReps: ex.targetReps, needsBaseline: Boolean(target.needsBaseline)
          });
        }
        while (existing.length > targetCount && !existing[existing.length - 1].completed && !existing[existing.length - 1].skipped) {
          const last = existing.at(-1);
          const initial = session.initialLogs?.[ex.id]?.[existing.length - 1];
          if (!initial || last.weight !== initial.weight || last.reps !== initial.reps) break;
          existing.pop();
        }
      }
    });
    const validIds = new Set(day.exercises.map(ex => ex.id));
    Object.keys(session.logs).forEach(exId => {
      if (!validIds.has(exId) && !(session.logs[exId] || []).some(s => s.completed)) {
        delete session.logs[exId];
        if (session.warmups) delete session.warmups[exId];
        if (session.swaps) delete session.swaps[exId];
      }
    });
    session.exerciseOrder = [...new Set([...(session.exerciseOrder || []).filter(id => validIds.has(id)), ...day.exercises.map(ex => ex.id)])];
    writes.set(key, JSON.stringify(session));
    return session;
  },

  openExerciseEditorModal(dayId, exId = null) {
    const day = this.routineEdit?.day || this.routine.find(d => d.id === dayId);
    if (!day || !this.summaryContentEl) return;
    const existing = exId ? day.exercises.find(e => e.id === exId) : null;
    const isNew = !existing;
    const muscles = ['Chest', 'Back / Lats', 'Front Delts', 'Side Delts', 'Rear Delts', 'Biceps', 'Triceps', 'Forearms', 'Quads', 'Hamstrings', 'Hamstrings / Glutes', 'Glutes', 'Adductors', 'Calves', 'Abs / Core'];
    const currentMuscle = existing?.muscle || muscles[0];
    const muscleOptions = muscles.includes(currentMuscle) ? muscles : [currentMuscle, ...muscles];
    const otherExercises = day.exercises.filter(e => e.id !== exId);
    const currentPartner = existing?.superset
      ? otherExercises.find(e => e.superset?.id === existing.superset.id)?.id || ''
      : '';
    const currentSsRest = existing?.superset?.restSeconds || 60;
    const minRest = this.straightRestMinimum(existing);
    const currentRest = Math.max(minRest, existing?.restSeconds || 120);
    const currentIncrement = existing?.increment || 5;

    const titleEl = document.getElementById('summaryModalTitle');
    if (titleEl) titleEl.textContent = isNew ? `Add exercise · ${day.title}` : `Edit exercise · ${day.title}`;
    this.summaryContentEl.innerHTML = `
      <form id="routineExerciseForm" class="routine-editor-form">
        <div class="form-group">
          <label for="editExName">Exercise name</label>
          <input type="text" id="editExName" class="form-control" value="${this.escapeHtml(existing?.name || '')}" required placeholder="e.g., Machine Chest Press" autofocus>
        </div>
        <div class="form-group">
            <label for="editExMuscle">Muscle group</label>
            <select id="editExMuscle" class="form-control">${muscleOptions.map(m => `<option value="${this.escapeHtml(m)}" ${m === currentMuscle ? 'selected' : ''}>${this.escapeHtml(m)}</option>`).join('')}</select>
        </div>
        <div class="form-row-two">
          <div class="form-group">
            <label for="editExSets">Working sets</label>
            <input type="number" id="editExSets" class="form-control" min="1" max="10" step="1" value="${existing?.sets || 3}" required>
          </div>
          <div class="form-group">
            <label for="editExReps">Target rep range</label>
            <input type="text" id="editExReps" class="form-control" value="${this.escapeHtml(existing?.targetReps || '8–12')}" required placeholder="8–12">
          </div>
        </div>
        <div class="form-row-two">
          <div class="form-group">
            <label for="editExRest">Straight rest</label>
            <select id="editExRest" class="form-control">${[[75, '75 sec'], [90, '90 sec'], [120, '2 min'], [150, '2.5 min'], [180, '3 min'], [240, '4 min']].filter(([sec]) => sec >= minRest).map(([sec, label]) => `<option value="${sec}" ${currentRest === sec ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label for="editExIncrement">Weight step</label>
            <select id="editExIncrement" class="form-control">${[1, 2.5, 5, 10].map(inc => `<option value="${inc}" ${currentIncrement === inc ? 'selected' : ''}>${inc} lb</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-group">
            <label for="editExPartner">Superset partner</label>
            <select id="editExPartner" class="form-control">
              <option value="">Straight sets</option>
              ${otherExercises.map(other => `<option value="${this.escapeHtml(other.id)}" ${other.id === currentPartner ? 'selected' : ''}>${this.escapeHtml(other.name)}</option>`).join('')}
            </select>
        </div>
        <div id="editExSupersetRestWrap" ${currentPartner ? '' : 'hidden'}>
          <div class="form-group">
            <label for="editExSupersetRest">Superset rest</label>
            <select id="editExSupersetRest" class="form-control">${[60, 75, 90].map(sec => `<option value="${sec}" ${currentSsRest === sec ? 'selected' : ''}>${sec} sec</option>`).join('')}</select>
          </div>
          <label class="restore-settings-choice"><input type="checkbox" id="editExLeadWorking" ${existing?.superset?.leadWorking ? 'checked' : ''}> Start working sets with this exercise after warm-ups</label>
        </div>
        <label class="restore-settings-choice"><input type="checkbox" id="editExOptional" ${existing?.isOptional ? 'checked' : ''}> Mark as optional finisher</label>
        <div class="form-group">
          <label for="editExNotes">Setup & form notes</label>
          <textarea id="editExNotes" class="form-control" rows="2" placeholder="Optional technique cues">${this.escapeHtml(existing?.notes || '')}</textarea>
        </div>
        <div class="insight-actions">
          <button type="button" class="secondary-btn" id="cancelRoutineEditBtn">Cancel</button>
          <button type="submit" class="primary-btn">${isNew ? 'Add exercise' : 'Apply edit'}</button>
        </div>
      </form>`;
    this.openModal(this.summaryModalEl);
    const partnerSelect = document.getElementById('editExPartner');
    const ssWrap = document.getElementById('editExSupersetRestWrap');
    partnerSelect?.addEventListener('change', () => {
      if (ssWrap) ssWrap.hidden = !partnerSelect.value;
    });
    document.getElementById('cancelRoutineEditBtn')?.addEventListener('click', () => this.closeModal(this.summaryModalEl));
    document.getElementById('routineExerciseForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const saved = this.saveRoutineExercise(dayId, exId, {
        name: document.getElementById('editExName').value,
        muscle: document.getElementById('editExMuscle').value,
        sets: Number(document.getElementById('editExSets').value),
        targetReps: document.getElementById('editExReps').value,
        restSeconds: Number(document.getElementById('editExRest').value),
        increment: Number(document.getElementById('editExIncrement').value),
        isOptional: Boolean(document.getElementById('editExOptional').checked),
        partnerId: partnerSelect?.value || '',
        supersetRestSeconds: Number(document.getElementById('editExSupersetRest')?.value || 60),
        leadWorking: Boolean(document.getElementById('editExLeadWorking')?.checked),
        notes: document.getElementById('editExNotes').value
      });
      if (saved) {
        this.closeModal(this.summaryModalEl);
        const buttons = this.routineEditorEl.querySelectorAll('.edit-routine-ex-btn');
        const target = exId ? [...buttons].find(button => button.dataset.exid === exId) : [...buttons].at(-1);
        target?.focus();
      }
    });
  },

  saveRoutineExercise(dayId, exId, fields) {
    const name = String(fields?.name || '').trim();
    const sets = Number(fields?.sets);
    const targetReps = String(fields?.targetReps || '').trim();
    const increment = [1, 2.5, 5, 10].includes(Number(fields?.increment)) ? Number(fields.increment) : 5;
    if (!name || !Number.isInteger(sets) || sets < 1 || sets > 10 || !targetReps) {
      this.showToast('Enter a valid name, 1–10 sets, and a target rep range.');
      return false;
    }

    const nextRoutine = JSON.parse(JSON.stringify(this.routine.map(d => d.id === dayId && this.routineEdit ? this.routineEdit.day : d)));
    const day = nextRoutine.find(d => d.id === dayId);
    if (!day) return false;
    let ex = exId ? day.exercises.find(e => e.id === exId) : null;
    const isNew = !ex;
    const restSeconds = Math.max(this.straightRestMinimum(ex), Number(fields?.restSeconds) || 120);
    if (!ex) {
      ex = {
        id: `${dayId}_custom_${Date.now().toString(36)}`,
        name,
        muscle: fields.muscle || 'Chest',
        sets,
        targetReps,
        startingWeight: '',
        rest: this.formatRest(restSeconds),
        restSeconds,
        notes: String(fields.notes || '').trim(),
        videoUrl: '',
        isOptional: Boolean(fields.isOptional),
        superset: null,
        increment,
        needsBaseline: !this.getPreviousExercisePerformance(name)
      };
      day.exercises.push(ex);
    } else {
      const oldName = ex.name;
      Object.assign(ex, {
        name,
        muscle: fields.muscle || ex.muscle,
        sets,
        targetReps,
        restSeconds,
        rest: this.formatRest(restSeconds),
        increment,
        isOptional: Boolean(fields.isOptional),
        notes: String(fields.notes || '').trim()
      });
      if (oldName !== name) {
        ex.needsBaseline = !this.getPreviousExercisePerformance(name);
        ex.startingWeight = '';
        ex.videoUrl = '';
      }
    }

    // Update superset pairing if changed
    const oldSupersetId = ex.superset?.id;
    const partnerId = fields.partnerId || '';
    if (oldSupersetId) {
      const remainingSame = day.exercises.filter(e => e.id !== ex.id && e.superset?.id === oldSupersetId);
      if (remainingSame.length === 1 && partnerId !== remainingSame[0].id) {
        remainingSame[0].superset = null;
      }
    }
    if (partnerId && partnerId !== ex.id) {
      const partner = day.exercises.find(e => e.id === partnerId);
      if (partner) {
        const samePair = Boolean(oldSupersetId && partner.superset?.id === oldSupersetId);
        if (partner.superset?.id && partner.superset.id !== oldSupersetId) {
          day.exercises.forEach(e => {
            if (e.id !== partner.id && e.superset?.id === partner.superset.id) e.superset = null;
          });
        }
        const ssId = oldSupersetId || `ss_${dayId}_${Date.now().toString(36)}`;
        const ssRest = Number(fields.supersetRestSeconds) || 60;
        const pos = day.exercises.findIndex(e => e.id === ex.id) + 1;
        const prevExLead = samePair && Boolean(ex.superset?.leadWorking);
        const prevPartnerLead = samePair && Boolean(partner.superset?.leadWorking);
        const exLead = typeof fields.leadWorking === 'boolean' ? fields.leadWorking : prevExLead;
        const partnerLead = exLead ? false : prevPartnerLead;
        const leadChanged = exLead !== prevExLead || partnerLead !== prevPartnerLead;
        const leadEx = exLead ? ex : partnerLead ? partner : null;
        const warmupEx = leadEx ? (leadEx.id === ex.id ? partner : ex) : null;
        const generatedTip = leadEx
          ? `Do ${warmupEx.name} warm-ups first, then start working sets with ${leadEx.name} before alternating ${warmupEx.name} and ${leadEx.name}. Rest ${ssRest} seconds after each set.`
          : `Alternate ${ex.name} and ${partner.name}. Rest ${ssRest} seconds after each set.`;
        const renamed = this.routine.find(d => d.id === dayId)?.exercises.find(old => old.id === ex.id)?.name !== name;
        const existingTip = samePair && !leadChanged && !renamed ? (ex.superset?.tip || partner.superset?.tip) : '';
        const tip = existingTip ? existingTip.replace(/\b\d+\s*seconds?\b/i, `${ssRest} seconds`) : generatedTip;
        const ssName = samePair && !renamed && ex.superset?.name ? ex.superset.name : `${ex.name} + ${partner.name}`;
        const exTag = samePair && ex.superset?.tag ? ex.superset.tag : `${pos}A`;
        const partnerTag = samePair && partner.superset?.tag ? partner.superset.tag : `${pos}B`;
        ex.superset = { id: ssId, tag: exTag, name: ssName, tip, rest: `${ssRest} sec`, restSeconds: ssRest, ...(exLead ? { leadWorking: true } : {}) };
        partner.superset = { id: ssId, tag: partnerTag, name: ssName, tip, rest: `${ssRest} sec`, restSeconds: ssRest, ...(partnerLead ? { leadWorking: true } : {}) };
      }
    } else {
      ex.superset = null;
    }

    if (this.routineEdit) return this.stageRoutineDay(day);
    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV]
    ]);
    const syncedSession = this.syncRoutineSessionForDay(nextRoutine, dayId, writes, localStorage);
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not save routine changes. Device storage may be full.');
      return false;
    }
    this.routine = nextRoutine;
    if (syncedSession && this.session?.dayId === dayId) this.session = syncedSession;
    this.showToast(isNew ? `Added "${name}" to ${day.title}.` : `Updated "${name}".`);
    if (this.activeView === 'routine') this.renderRoutineEditor();
    if (this.activeView === 'workout') this.render();
    return true;
  },

  moveRoutineExercise(dayId, exId, direction) {
    const nextRoutine = JSON.parse(JSON.stringify(this.routine.map(d => d.id === dayId && this.routineEdit ? this.routineEdit.day : d)));
    const day = nextRoutine.find(d => d.id === dayId);
    if (!day) return false;
    if (this.routineEdit) {
      const groups = this.routineGroups(day);
      const index = groups.findIndex(group => group.some(ex => ex.id === exId));
      const destination = index + direction;
      if (index < 0 || destination < 0 || destination >= groups.length) return false;
      groups.splice(destination, 0, ...groups.splice(index, 1));
      day.exercises = groups.flat();
      this.stageRoutineDay(day);
      const moved = [...this.routineEditorEl.querySelectorAll('.move-routine-ex-btn')].filter(b => b.dataset.exid === exId);
      (moved.find(b => !b.disabled && Number(b.dataset.dir) === direction) || moved.find(b => !b.disabled))?.focus();
      return true;
    }
    const idx = day.exercises.findIndex(e => e.id === exId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= day.exercises.length) return false;
    const [moved] = day.exercises.splice(idx, 1);
    day.exercises.splice(targetIdx, 0, moved);

    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV]
    ]);
    let updatedSession = null;
    if (this.session?.dayId === dayId && this.session.initialLogs && !this.hasSessionProgress(this.session)) {
      const staged = Object.assign(Object.create(this), { routine: nextRoutine });
      updatedSession = staged.initNewSession(nextRoutine.findIndex(d => d.id === dayId));
      writes.set(this.getSessionKey(dayId), JSON.stringify(updatedSession));
    }
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not reorder exercise.');
      return false;
    }
    this.routine = nextRoutine;
    if (updatedSession) this.session = updatedSession;
    if (this.activeView === 'routine') this.renderRoutineEditor();
    return true;
  },

  deleteRoutineExercise(dayId, exId, { skipConfirm = false } = {}) {
    const day = this.routineEdit?.day || this.routine.find(d => d.id === dayId);
    const target = day?.exercises.find(e => e.id === exId);
    if (!day || !target || day.exercises.length <= 1) {
      this.showToast('Each workout day needs at least one exercise.');
      return false;
    }
    if (!skipConfirm && typeof this.showConfirmDialog === 'function') {
      this.showConfirmDialog({
        title: 'Remove exercise?',
        message: `Remove "${target.name}" from ${day.title}? Completed history is preserved.`,
        confirmLabel: 'Remove exercise',
        cancelLabel: 'Keep exercise',
        danger: true,
        onConfirm: () => this.deleteRoutineExercise(dayId, exId, { skipConfirm: true })
      });
      return false;
    }

    const nextRoutine = JSON.parse(JSON.stringify(this.routine.map(d => d.id === dayId && this.routineEdit ? this.routineEdit.day : d)));
    const nextDay = nextRoutine.find(d => d.id === dayId);
    const removed = nextDay.exercises.find(e => e.id === exId);
    nextDay.exercises = nextDay.exercises.filter(e => e.id !== exId);
    if (removed?.superset?.id) {
      const peers = nextDay.exercises.filter(e => e.superset?.id === removed.superset.id);
      if (peers.length === 1) peers[0].superset = null;
    }
    if (this.routineEdit) return this.stageRoutineDay(nextDay);
    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV]
    ]);
    const syncedSession = this.syncRoutineSessionForDay(nextRoutine, dayId, writes, localStorage);
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not remove exercise.');
      return false;
    }
    this.routine = nextRoutine;
    if (syncedSession && this.session?.dayId === dayId) this.session = syncedSession;
    this.showToast(`Removed "${target.name}".`);
    if (this.activeView === 'routine') this.renderRoutineEditor();
    if (this.activeView === 'workout') this.render();
    return true;
  },

  openOneTimeBuilderModal() {
    if (!this.summaryContentEl) return;
    const todayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
    const permanentDays = this.routine.filter(day => !day.oneTime && !day.alternateFor);
    const titleEl = document.getElementById('summaryModalTitle');
    if (titleEl) titleEl.textContent = 'Create one-time workout';
    this.summaryContentEl.innerHTML = `
      <form id="oneTimeBuilderForm" class="routine-editor-form">
        <div class="form-group">
          <label for="oneTimeTitleInput">Workout title</label>
          <input type="text" id="oneTimeTitleInput" class="form-control" value="${this.escapeHtml(`${todayName} - Custom Workout (One-Time)`)}" required autofocus>
        </div>
        <div class="form-group">
          <span class="insight-field-label">Replaces scheduled days this week (optional)</span>
          <div class="onetime-check-grid">
            ${permanentDays.map(day => `<label class="restore-settings-choice"><input type="checkbox" name="replaceDay" value="${this.escapeHtml(day.id)}"> ${this.escapeHtml(day.title)}</label>`).join('')}
          </div>
        </div>
        <div class="form-group">
          <span class="insight-field-label">Select exercises</span>
          <div class="onetime-exercise-picker">
            ${permanentDays.map(day => `<fieldset class="onetime-day-group"><legend>${this.escapeHtml(day.title)}</legend>
              ${day.exercises.map(ex => `<label class="restore-settings-choice"><input type="checkbox" name="pickExercise" value="${this.escapeHtml(ex.id)}"> <span>${this.escapeHtml(ex.name)} <small>(${ex.sets} × ${this.escapeHtml(ex.targetReps)})</small></span></label>`).join('')}
            </fieldset>`).join('')}
          </div>
        </div>
        <div class="insight-actions">
          <button type="button" class="secondary-btn" id="cancelOneTimeBtn">Cancel</button>
          <button type="submit" class="primary-btn">Create workout</button>
        </div>
      </form>`;
    this.openModal(this.summaryModalEl);
    document.getElementById('cancelOneTimeBtn')?.addEventListener('click', () => this.closeModal(this.summaryModalEl));
    document.getElementById('oneTimeBuilderForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('oneTimeTitleInput').value.trim();
      const replacesDayIds = Array.from(this.summaryContentEl.querySelectorAll('input[name="replaceDay"]:checked'), el => el.value);
      const pickedIds = Array.from(this.summaryContentEl.querySelectorAll('input[name="pickExercise"]:checked'), el => el.value);
      const exercises = pickedIds.map(id => this.findExerciseById(id)).filter(Boolean);
      if (!title || !exercises.length) {
        this.showToast('Enter a title and choose at least one exercise.');
        return;
      }
      if (this.createCustomOneTimeWorkout({ title, replacesDayIds, exercises })) {
        this.closeModal(this.summaryModalEl);
        document.querySelector('[data-view="workout"]')?.click();
      }
    });
  },

  createCustomOneTimeWorkout({ title, replacesDayIds = [], exercises = [] }) {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle || !Array.isArray(exercises) || !exercises.length) return false;
    const oneTimeId = `onetime_${Date.now().toString(36)}`;
    const dayExercises = exercises.map((source, idx) => {
      const copy = JSON.parse(JSON.stringify(source));
      copy.sourceExerciseId = source.id;
      copy.id = `${oneTimeId}_ex${idx + 1}`;
      copy.superset = null;
      copy.isOptional = Boolean(source.isOptional);
      return copy;
    });
    const oneTimeDay = {
      id: oneTimeId,
      title: cleanTitle,
      tag: 'One-Time',
      oneTime: true,
      replacesDayIds: [...replacesDayIds],
      exercises: dayExercises
    };
    const nextRoutine = [...JSON.parse(JSON.stringify(this.routine)), oneTimeDay];
    const nextDayIndex = nextRoutine.length - 1;
    const staged = Object.assign(Object.create(this), { routine: nextRoutine });
    const nextSession = staged.initNewSession(nextDayIndex);
    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV],
      [this.getSessionKey(oneTimeId), JSON.stringify(nextSession)],
      ['gym_last_active_day_v1', oneTimeId]
    ]);
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not create one-time workout.');
      return false;
    }
    this.routine = nextRoutine;
    this.routineDayId = oneTimeId;
    this.activeDayIndex = nextDayIndex;
    this.session = nextSession;
    this.selectionLocalDate = this.getLocalDateKey(new Date());
    this.focusedExerciseId = null;
    this.pendingRir = null;
    this.editingCompletedSet = null;
    this.editingCompletedWarmup = null;
    this.render();
    if (this.activeView === 'routine') this.renderRoutineEditor();
    this.showToast(`Created "${cleanTitle}".`);
    return true;
  },

  dismissOneTimeWorkout(dayId) {
    const day = this.routine.find(d => d.id === dayId);
    if (!day?.oneTime) return false;
    const nextRoutine = this.routine.filter(d => d.id !== dayId);
    if (!nextRoutine.length) return false;

    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV],
      [`gym_onetime_done_${dayId}`, '1'],
      [this.getSessionKey(dayId), null]
    ]);
    let activeOneTimeSession = this.session?.dayId === dayId ? this.session : null;
    if (!activeOneTimeSession) {
      try {
        const raw = localStorage.getItem(this.getSessionKey(dayId));
        if (raw) activeOneTimeSession = JSON.parse(raw);
      } catch (_) {}
    }
    if (activeOneTimeSession && this.hasSessionProgress(activeOneTimeSession)) {
      this.retainSavedDraft(activeOneTimeSession, writes);
    }
    const staged = Object.assign(Object.create(this), { routine: nextRoutine });
    const currentIndex = nextRoutine.findIndex(d => d.id === this.session?.dayId);
    const nextDayIndex = currentIndex >= 0 ? currentIndex : staged.getResumeDayIndex();
    const nextDay = nextRoutine[nextDayIndex] || nextRoutine[0];
    writes.set('gym_last_active_day_v1', nextDay.id);
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not dismiss one-time workout. Storage unchanged.');
      return false;
    }
    if (this.session?.dayId === dayId) this.stopTimer();
    this.routine = nextRoutine;
    this.activeDayIndex = nextDayIndex;
    this.routineDayId = nextDay.id;
    if (currentIndex < 0) this.session = this.loadSession(nextDayIndex);
    this.selectionLocalDate = this.getLocalDateKey(new Date());
    this.focusedExerciseId = null;
    this.pendingRir = null;
    this.editingCompletedSet = null;
    this.editingCompletedWarmup = null;
    this.render();
    if (this.activeView === 'routine') this.renderRoutineEditor();
    this.showToast(`Dismissed "${day.title}".`);
    return true;
  },

  async forceAppUpdate() {
    this.saveCurrentSession();
    try {
      if (window.workoutUpdates) {
        await window.workoutUpdates.check();
        if (await window.workoutUpdates.apply()) return;
      }
      this.showToast('App is up to date');
    } catch (e) {
      console.error(e);
      this.showToast('Could not check for updates. Your workout is saved.');
    }
  },

  resetRoutine({ skipConfirm = false } = {}) {
    if (!skipConfirm && typeof this.showConfirmDialog === 'function') {
      this.showConfirmDialog({
        title: 'Reset to original program?',
        message: 'Restore the original 5-day exercises, sets, and rep ranges. Any active unfinished workout will be saved under Recovery drafts, and your history is kept.',
        confirmLabel: 'Reset program',
        cancelLabel: 'Keep current program',
        danger: true,
        onConfirm: () => this.resetRoutine({ skipConfirm: true })
      });
      return false;
    }

    const nextRoutine = JSON.parse(JSON.stringify(DEFAULT_ROUTINE));
    const writes = new Map([
      [this.storageKeys.routine, JSON.stringify(nextRoutine)],
      [this.storageKeys.routineRev, this.CURRENT_ROUTINE_REV]
    ]);
    if (this.session && this.hasSessionProgress(this.session)) {
      this.retainSavedDraft(this.session, writes);
    }
    const currentIndex = nextRoutine.findIndex(day => day.id === this.session?.dayId);
    const nextDayIndex = currentIndex >= 0 ? currentIndex : nextRoutine.findLastIndex(day => !day.alternateFor && !this.isCardioDay?.(day));
    const staged = Object.assign(Object.create(this), { routine: nextRoutine });
    const nextSession = staged.initNewSession(nextDayIndex);
    writes.set(this.getSessionKey(nextSession.dayId), JSON.stringify(nextSession));
    writes.set('gym_last_active_day_v1', nextSession.dayId);
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not reset the program. Your current program and workouts are unchanged.');
      return false;
    }
    this.stopTimer();
    this.routine = nextRoutine;
    this.activeDayIndex = nextDayIndex;
    this.session = nextSession;
    this.selectionLocalDate = this.getLocalDateKey(new Date());
    this.pendingRir = null;
    this.editingCompletedSet = null;
    this.editingCompletedWarmup = null;
    this.focusedExerciseId = null;
    this.render();
    if (this.activeView === 'routine') this.renderRoutineEditor();
    this.showToast('Program restored to defaults.');
    return true;
  }
});
