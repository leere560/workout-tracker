// Focused logging and the rest handoff are views of the same session.
(globalThis.WorkoutAppMixins ||= []).push({
  overviewCue(ex, next) {
    const name = this.getEffectiveExerciseName(ex.id, ex);
    const cues = [];
    if (next?.ex.id === ex.id) cues.push(next.type === 'warmup' ? 'Warm up next' : 'Up next');
    if (this.isSupersetEnabled(ex)) cues.push(`Pair ${this.escapeHtml(ex.superset.tag || '')} · ${this.formatRest(this.getRestSeconds(ex))} rest`);
    if (/hip abduction/i.test(name)) cues.push('Knees apart');
    if (/hip adduction/i.test(name)) cues.push('Knees together');
    return cues.length ? `<small>${cues.join(' · ')}</small>` : '';
  },

  sequenceStrip(group, ex) {
    const sequence = [...this.sessionSequence([group])];
    const pending = sequence.find(step => this.isSetPending(step.row));
    const warming = pending?.type === 'warmup' && pending.ex.id === ex.id;
    const steps = sequence.filter(step => warming ? step.type === 'warmup' && step.ex.id === ex.id : step.type === 'working');
    if (!steps.length) return '';
    const pair = this.getSupersetWorkingOrder(group);
    const isSled = pair.length === 2 && pair.every(item => !this.session.swaps?.[item.id]) &&
      pair.some(item => item.name === 'Leg Press Calf Press') && pair.some(item => item.name === '45° Leg Press');
    const letter = item => isSled ? (item.name === 'Leg Press Calf Press' ? 'C' : 'P') : String.fromCharCode(65 + pair.indexOf(item));
    const legend = warming ? 'Warm-ups' : group.length === 1 ? 'Working sets' : isSled ? 'C = Calf · P = Press' :
      pair.map(item => letter(item) + ' = ' + this.escapeHtml(this.getEffectiveExerciseName(item.id, item))).join(' · ');
    const current = steps.findIndex(step => this.isSetPending(step.row));
    const label = current < 0 ? 'Reviewed' : warming ? `Warm-up ${current + 1} of ${steps.length}` : group.length > 1 ? 'Superset' : `Set ${current + 1} of ${steps.length}`;
    const marks = steps.map(({ row, ex: item, setIdx }, i) => {
      const id = (warming ? 'W' : pair.length > 1 ? letter(item) : '') + (setIdx + 1);
      const state = row.completed ? 'done' : row.skipped ? 'skipped' : i === current ? 'now' : '';
      return `<span class="${state}" ${state === 'now' ? 'aria-current="step"' : ''}>${row.completed ? '✓ ' : row.skipped ? '– ' : ''}${id}</span>`;
    }).join('');
    return `<div class="set-sequence ${warming ? 'warming' : ''}"><div><strong>${label}</strong><small>${legend}</small></div><div class="sequence-marks">${marks}</div></div>`;
  },

  focusEditors(ex, workingRows, warmupRows) {
    const entries = [...this.sessionSequence([[ex]])];
    const editing = this.editingCompletedWarmup || this.editingCompletedSet;
    const current = entries.find(item => editing?.exId === ex.id && editing.setIdx === item.setIdx &&
      item.type === (this.editingCompletedWarmup ? 'warmup' : 'working')) || entries.find(item => this.isSetPending(item.row));
    const markup = item => (item.type === 'warmup' ? warmupRows : workingRows)[item.setIdx];
    const warm = current?.type === 'warmup';
    const next = [...this.sessionSequence()].find(item => this.isSetPending(item.row) && item.row !== current?.row);
    const nextLabel = next ? `${this.escapeHtml(this.getEffectiveExerciseName(next.ex.id, next.ex))} · ${next.type === 'warmup' ? 'Warm-up' : 'Set'} ${next.setIdx + 1}` : 'Review workout';
    const warmControls = warm && !current.row.completed ? `<div class="warm-skip"><button class="skip-one-warm">Skip warm-up</button><button class="skip-all-warm">Skip remaining warm-ups</button></div>` : '';
    const others = entries.filter(item => item !== current);
    const earlier = others.some(item => item.row.skipped);
    return `<div class="focus-editor ${warm ? 'warming' : ''}">
      ${current ? markup(current) : ''}
      <div class="focus-tools">
        <button class="warm-prefs">${this.getWarmupPreference?.(ex.id)?.mode === 'ask' && !warmupRows.length ? 'Add warm-ups' : 'Warm-ups'}</button>
        <button class="machine-menu-btn">Machine busy</button>
        <button class="setup-open">Setup</button>
      </div>
      ${current ? `<div class="upcoming">Next in workout → &nbsp; ${nextLabel}</div>` : ''}
      ${warmControls}
    </div>
    ${others.length ? `<details class="other-sets" ${!current || earlier && this.focusedExerciseId === ex.id ? 'open' : ''}><summary>All sets · ${this.escapeHtml(this.getEffectiveExerciseName(ex.id, ex))}${earlier ? ' · Restore skips' : ''}</summary>${others.map(markup).join('')}</details>` : ''}`;
  },

  refreshLogLabels() {
    this.exerciseListEl?.querySelectorAll?.('.set-block:not(.completed) .set-check-btn, .warmup-complete-btn[aria-pressed="false"]').forEach(button => {
      const { exid, setidx, warmupidx } = button.dataset;
      const warm = warmupidx != null;
      const row = warm ? this.getWarmupSets(exid)[Number(warmupidx)] : this.session.logs[exid]?.[Number(setidx)];
      if (!row || row.completed) return;
      const valid = !this.getSetValidationError(row);
      button.textContent = valid ? `${warm ? 'Log warm-up' : 'Log'} · ${row.weight === 0 ? 'BW' : row.weight + ' lb'} × ${row.reps}` : 'Enter weight and reps';
      button.disabled = !valid;
    });
  },

  bindFocusControls() {
    const root = this.exerciseListEl;
    const card = root.querySelector?.('.focused-card');
    if (!card?.querySelector) return;
    const id = card.dataset.exid;
    const setup = card.querySelector('.exercise-details');
    const showSetup = () => {
      setup.open = true;
      setup.querySelector('summary').focus();
      setup.scrollIntoView({ block: 'start' });
    };
    card.querySelector('.setup-open').onclick = showSetup;
    card.querySelector('.warm-prefs').onclick = () => this.openWarmupPreferences(id);
    card.querySelector('.machine-menu-btn').onclick = () => this.showEquipmentMenu(id, showSetup);
    card.querySelector('.skip-one-warm')?.addEventListener('click', () => {
      const next = this.getNextWarmup(id);
      if (next) this.setSetSkipped(id, next.setIdx, true, 'warmup');
    });
    card.querySelector('.skip-all-warm')?.addEventListener('click', () => this.skipRemainingWarmups(id));
    const expand = document.getElementById('expandRest');
    if (expand) expand.onclick = () => this.showRestView();
    this.refreshLogLabels();
    card.addEventListener('input', () => this.refreshLogLabels());
    card.addEventListener('click', e => {
      if (e.target.closest('.stepper-btn,.warmup-stepper-btn')) this.refreshLogLabels();
    });
    const overview = this.sessionInfoEl.querySelector('.workout-overview');
    overview.ontoggle = () => {
      if (overview.open) overview.scrollIntoView({ block: 'start' });
    };
  },

  showEquipmentMenu(id, showSetup) {
    const ex = this.findExerciseById(id);
    const menu = document.getElementById('equipmentMenu');
    const dest = this.getDeferTargetGroup(id);
    const name = this.getEffectiveExerciseName(id, ex);
    const target = dest?.map(e => this.getEffectiveExerciseName(e.id, e)).join(' + ');
    const paired = this.isSupersetEnabled(ex);
    const hasPending = this.isExerciseGroupUnfinished([ex]);
    menu.innerHTML = `<div class="modal-content"><div class="modal-header"><h2 id="equipmentHeading">${this.escapeHtml(name)}</h2><button aria-label="Close" data-action="cancel">×</button></div>
      <p>For this workout</p>
      <button data-action="defer" ${dest ? '' : 'disabled'}>${target ? 'Do ' + this.escapeHtml(target) + ' first' : 'No other unfinished exercise'}<small>${paired ? 'Move the pair together.' : 'Return to this lift afterward.'}</small></button>
      <button data-action="swap">Swap equipment<small>Choose an alternative for this exercise.</small></button>
      ${hasPending ? `<button data-action="skip">Skip remaining exercise<small>${paired ? 'Keep the partner in the queue.' : 'Keep completed work.'} You can restore skipped sets.</small></button>` : ''}
      <button data-action="setup">Saved setup & notes<small>${this.escapeHtml(this.getEquipmentSetting(name) || 'Equipment settings')}</small></button>
      <button data-action="cancel" class="secondary-btn">Cancel</button></div>`;
    menu.onclick = event => {
      const action = event.target.closest('button')?.dataset.action;
      if (!action) return;
      menu.close();
      if (action === 'setup') showSetup();
      if (action === 'swap') this.openSwapModal(id, ex.name);
      if (action === 'defer') this.deferExercise(id);
      if (action === 'skip') this.setExerciseSkipped(id, true);
    };
    this.openModal(menu);
  },


  plateChange(source, next) {
    if (!source || !next || this.timer.sessionId !== this.session.id) return '';
    const previous = (source.type === 'warmup' ? this.getWarmupSets(source.exId) : this.session.logs[source.exId])?.[source.setIdx];
    const oldName = previous?.exerciseName;
    const name = this.getEffectiveExerciseName(next.ex.id, next.ex);
    if (!previous?.completed || !oldName || this.getLoadConvention(oldName) !== 'plates-only' || this.getLoadConvention(name) !== 'plates-only') return '';
    const sameSled = new Set([name, oldName]);
    if (name !== oldName && !(sameSled.has('45° Leg Press') && sameSled.has('Leg Press Calf Press') &&
      this.isSupersetEnabled(next.ex) && next.ex.superset.id === 'lower_b_leg_press_calf' && !this.session.swaps?.[source.exId] && !this.session.swaps?.[next.ex.id])) return '';
    if (!Number.isFinite(next.row.weight) || !Number.isFinite(previous.weight)) return '';
    const delta = (next.row.weight - previous.weight) / 2;
    if (!delta) return 'Keep the same plates.';
    return `${delta > 0 ? 'Add' : 'Remove'} ${Math.abs(delta)} lb per side.`;
  },

  presentRestIfNeeded() {
    if (!this.restRequested || this.activeView !== 'workout' || !this.timer?.active) return;
    this.restRequested = false;
    this.showRestView();
  },

  showRestView() {
    const view = document.getElementById('restView');
    if (!view) return;
    if ((this.timer?.active && this.timer.cardio) || (!this.timer?.active && this.cardioReadyState)) {
      if (this.renderCardioTimerSheet?.(view)) return;
    }
    if (!this.timer?.active) return;
    const source = this.timer.source;
    const local = this.timer.sessionId === this.session.id && source?.type === 'working';
    const last = local && this.session.logs[source.exId]?.[source.setIdx];
    const next = [...this.sessionSequence()].find(item => this.isSetPending(item.row));
    const name = next && this.getEffectiveExerciseName(next.ex.id, next.ex);
    const hint = next && this.formatPlateBreakdown(next.row.weight, this.getLoadConvention(name));
    const effort = last?.completed ? `<div class="rest-effort"><strong>${this.escapeHtml(last.exerciseName)} · Set ${source.setIdx + 1}</strong>
      <p>${last.weight === 0 ? 'BW' : last.weight + ' lb'} × ${last.reps} <button class="rest-undo">Undo set</button></p>
      ${this.renderEffortPrompt(source.exId, source.setIdx, last)}</div>` : '';
    view.innerHTML = `<div class="modal-content">
      <div class="rest-heading"><h2 id="restHeading">Rest</h2><button aria-label="Minimize rest timer" class="rest-hide">⌄</button></div>
      <div class="rest-ring"><div><strong role="timer" aria-live="off"></strong><small></small></div></div>
      <div class="rest-controls"><button data-delta="-30">−30 sec</button><button data-delta="30">+30 sec</button><button id="endRest">End rest</button></div>
      <p class="rest-status"></p>${effort}
      <div class="rest-next">${next ? `<small>UP NEXT &nbsp; / &nbsp; ${next.type === 'warmup' ? 'WARM-UP' : 'SET'} ${next.setIdx + 1}</small>
        <h2>${this.escapeHtml(name)}</h2>
        <p>${Number.isFinite(next.row.weight) ? next.row.weight + ' lb' : 'Enter load'} · ${this.escapeHtml(String(next.type === 'warmup' ? next.row.reps : next.row.targetReps || next.ex.targetReps))} reps</p>
        ${hint ? `<strong>${this.escapeHtml(hint)}</strong><p>${this.escapeHtml(this.plateChange(source, next))}</p>` : ''}` : '<h2>Workout ready to review</h2>'}</div>
      <button class="primary-btn rest-hide">${next ? 'View next set →' : 'Review workout'}</button>
    </div>`;
    view.onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.delta) this.adjustTimer(Number(btn.dataset.delta));
      if (btn.id === 'endRest') this.skipTimer();
      if (btn.matches('.rest-hide')) {
        view.close();
        if (next) this.jumpToActiveExercise();
        else if (btn.matches('.primary-btn')) this.showWorkoutSummary();
      }
      if (btn.matches('.rest-undo')) {
        view.close();
        if (this.session.logs[source.exId]?.[source.setIdx]?.completed) this.toggleSetCompletion(source.exId, source.setIdx);
      }
      if (btn.matches('.rir-chip')) {
        this.setSetRIR(source.exId, source.setIdx, btn.dataset.rir === 'skip' ? null : Number(btn.dataset.rir));
        const saved = this.session.logs[source.exId]?.[source.setIdx];
        view.querySelectorAll('.rir-chip').forEach(chip => {
          const on = saved?.rirAnswered && String(saved.rir ?? 'skip') === chip.dataset.rir;
          chip.setAttribute('aria-pressed', String(!!on));
          chip.classList.toggle('active', !!on);
        });
      }
    };
    this.openModal(view);
    this.updateRestView();
  },

  updateRestView() {
    const view = typeof document !== 'undefined' && document.getElementById?.('restView');
    if (!view?.open || !view.querySelector) return;
    const ring = view.querySelector('.rest-ring');
    if (!ring) return;
    const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    const pct = this.timer.totalDuration ? (this.timer.remaining / this.timer.totalDuration * 100) : 0;
    ring.style.setProperty('--left', Math.max(0, Math.min(100, pct)) + '%');
    ring.querySelector('strong').textContent = clock(this.timer.remaining);
    ring.querySelector('small').textContent = 'of ' + clock(this.timer.totalDuration);
    if (this.timer.cardio) {
      const pauseBtn = view.querySelector('#cardioPauseBtn');
      if (pauseBtn) pauseBtn.textContent = this.timer.cardio.paused ? 'Resume' : 'Pause';
      const status = view.querySelector('#cardioTimerStatus');
      if (status && this.timer.cardio.paused) status.textContent = 'Paused — tap Resume when ready';
      return;
    }
    const status = view.querySelector('.rest-status');
    if (status) status.textContent = this.getMinimumRestLabel();
    const endRest = view.querySelector('#endRest');
    if (endRest) endRest.disabled = Boolean(document.getElementById('timerSkipBtn')?.disabled);
    const minus = view.querySelector('[data-delta="-30"]');
    if (minus) minus.disabled = Boolean(document.getElementById('timerMinus30Btn')?.disabled);
  },

  sessionHighlights(record) {
    const counts = this.getWorkingSetCounts(record.sessionSnapshot);
    const skipped = Object.entries(record.sessionSnapshot.logs).flatMap(([id, rows]) => rows.flatMap((row, i) =>
      row.skipped && !row.completed ? [`${this.escapeHtml(row.exerciseName || this.findExerciseById(id)?.name || 'Exercise')} · Set ${i + 1}`] : []));
    const gains = this.getLiftHighlights?.(record) || [];
    return `<div class="finish-counts">${['completed','skipped','remaining'].map(k => `<div><b>${counts[k]}</b>${k}</div>`).join('')}</div>
      ${gains.length ? `<h3>More reps at the same weight</h3>${gains.map(g => `<p>${this.escapeHtml(g.name)} · ${g.weight === 0 ? 'Bodyweight' : g.weight + ' lb'} · +${g.gain} ${g.gain === 1 ? 'rep' : 'reps'}</p>`).join('')}` : ''}
      ${skipped.length ? `<h3>Skipped today</h3>${skipped.map(s => `<p>${s}</p>`).join('')}` : ''}`;
  }
});
