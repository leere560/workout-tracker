// Warm-up templates live alongside load and increment preferences for the same equipment.
(globalThis.WorkoutAppMixins ||= []).push({
  isWarmupTemplate(pref) {
    const mode = value => ['always', 'ask', 'never'].includes(value);
    const seconds = value => Number.isInteger(value) && value >= 1 && value <= 3600;
    return Boolean(pref && mode(pref.mode) && (pref.pairedMode === undefined || mode(pref.pairedMode)) &&
      seconds(pref.rest) && pref.rest >= 90 && (pref.finalRest === null || seconds(pref.finalRest)) &&
      Array.isArray(pref.rows) && pref.rows.length >= 1 && pref.rows.length <= 12 &&
      pref.rows.every(row => row && ['percent', 'lb'].includes(row.unit) && Number.isFinite(row.load) &&
        row.load >= 0 && (row.unit !== 'percent' || (row.load > 0 && row.load <= 100)) &&
        Number.isInteger(row.reps) && row.reps > 0));
  },

  warmupContext(exId) {
    const day = this.routine.find(d => d.exercises.some(ex => ex.id === exId));
    const ex = day?.exercises.find(e => e.id === exId);
    if (!ex) return null;
    const current = day.id === this.session?.dayId && this.activeView !== 'routine';
    const name = current ? this.getEffectiveExerciseName(exId, ex) : ex.name;
    const paired = Boolean(ex.superset && (!current || this.isSupersetEnabled(ex)));
    const partner = paired && day.exercises.find(e => e.id !== exId && e.superset?.id === ex.superset.id);
    return { ex, name, current, partner };
  },

  getWarmupPreference(exId) {
    const { name, partner } = this.warmupContext(exId) || {};
    const saved = this.getExercisePreference(name).warmup;
    const pref = this.isWarmupTemplate(saved) ? saved : {
      mode: 'ask', rest: 90, finalRest: null,
      rows: [[50, 10], [70, 5], [85, 2]].map(([load, reps]) => ({ unit: 'percent', load, reps }))
    };
    const pairDefault = exId === 'mon__lower_b_ex2' && name === '45° Leg Press' ? 'always' :
      exId === 'mon__lower_b_ex5' && name === 'Leg Press Calf Press' ? 'never' : pref.mode;
    return { ...pref, mode: partner ? pref.pairedMode ?? pairDefault : pref.mode };
  },

  buildWarmupRamp(exId, pref, automatic = false) {
    const ex = this.findExerciseById(exId);
    const working = this.getWarmupWorkingSet(exId);
    if (!working || !ex || !this.isWarmupTemplate(pref)) return [];
    const name = this.getEffectiveExerciseName(exId, ex);
    const step = this.getExerciseIncrement(ex, name);
    const weight = Number(working.weight);
    return pref.rows.map(({ unit, load, reps }, index) => ({
      setNum: index + 1, type: 'warmup', exerciseName: name, completed: false, reps,
      weight: unit === 'lb' ? load : Math.min(weight, Math.round(weight * load / 100 / step) * step),
      rest: pref.rest, finalRest: pref.finalRest, ...(automatic ? { autoWarmup: true } : {})
    }));
  },

  getWarmupRest(exId, finalWarmup, set = null) {
    const ex = this.findExerciseById(exId);
    const row = set || this.getWarmupSets(exId).find(s => this.isSetPending(s));
    if (!finalWarmup) return Math.max(90, Number(row?.rest) || 90);
    return Math.max(this.isSupersetEnabled(ex) ? 0 : this.straightRestMinimum(ex), Number(row?.finalRest) || this.getRestSeconds(ex));
  },

  // Suggestions are passive. Rendering does not start the clock, save, or mark activity.
  // Once a user edits, skips, removes or completes a row, preserve the whole ramp.
  prepareAutomaticWarmups() {
    if (!this.session?.logs || this.activeView === 'routine') return false;
    const groups = this.getExerciseGroups().filter(items => this.isExerciseGroupUnfinished(items) &&
      !items.some(ex => this.session.logs[ex.id]?.some(set => set.completed)));
    let added = false;
    for (const ex of groups.flat()) {
      const name = this.getEffectiveExerciseName(ex.id, ex);
      const rows = this.getWarmupSets(ex.id);
      if (this.session.warmupOmissions?.[ex.id] === name ||
          rows.some(s => (!s.exerciseName || s.exerciseName === name) && (!s.autoWarmup || s.skipped || s.completed))) continue;
      const pref = this.getWarmupPreference(ex.id);
      const ramp = pref.mode === 'always' ? this.buildWarmupRamp(ex.id, pref, true) : [];
      const kept = rows.filter(s => s.exerciseName && s.exerciseName !== name);
      if (JSON.stringify([...kept, ...ramp]) === JSON.stringify(rows)) continue;
      this.session.warmups ||= {};
      this.session.warmups[ex.id] = [...kept, ...ramp];
      if (ramp.length) added = true;
    }
    return added;
  },

  addWarmupSets(exId, template = this.getWarmupPreference(exId), replaceSuggestion = false) {
    const rows = this.getWarmupSets(exId);
    const name = this.getEffectiveExerciseName(exId);
    const same = set => !set.exerciseName || set.exerciseName === name;
    if (this.hasWarmupRamp(exId) && (!replaceSuggestion || rows.some(s => same(s) && (!s.autoWarmup || s.completed || s.skipped)))) return false;
    const ramp = this.buildWarmupRamp(exId, template);
    if (!ramp.length) {
      this.showToast('Enter a working load greater than 0 lb for this equipment before adding warm-ups.');
      return false;
    }
    if (!this.saveSessionFlowChange(() => {
      this.session.warmups ||= {};
      this.session.warmups[exId] = [...rows.filter(s => !same(s)), ...ramp];
      if (this.session.warmupOmissions) delete this.session.warmupOmissions[exId];
    })) return false;
    this.focusedExerciseId = exId;
    this.renderWorkout();
    this.updateNowLiftingHUD();
    const first = this.getNextWarmup(exId);
    if (first) this.revealWorkoutSet(exId, first.setIdx, true, true, 'warmup');
    return true;
  },

  skipRemainingWarmups(exId) {
    const rows = this.getWarmupSets(exId).filter(s => this.isSetPending(s));
    if (!rows.length || !this.saveSessionFlowChange(() => {
      this.getWarmupSets(exId).forEach(row => { delete row.autoWarmup; });
      rows.forEach(row => { row.skipped = true; });
    }, false)) return false;
    this.afterSkipChange();
    return true;
  },

  saveWarmupPreferences(exId, template, partnerMode) {
    const ctx = this.warmupContext(exId);
    if (!ctx || !this.isWarmupTemplate(template)) return false;
    const prefs = { ...this.exercisePreferences };
    const update = (id, pref) => {
      const { name, partner } = this.warmupContext(id);
      const previous = this.getExercisePreference(name);
      const existing = this.isWarmupTemplate(previous.warmup) ? previous.warmup : {};
      const warmup = { ...existing, ...pref };
      if (partner) {
        warmup.pairedMode = pref.mode;
        warmup.mode = existing.mode || 'ask';
      }
      if (!this.isWarmupTemplate(warmup)) return false;
      prefs[name] = { ...previous, warmup };
      return true;
    };
    if (!update(exId, template)) return false;
    if (ctx.partner && partnerMode !== undefined) {
      const id = ctx.partner.id;
      if (ctx.name !== this.warmupContext(id).name && !update(id, { ...this.getWarmupPreference(id), mode: partnerMode })) return false;
    }
    try {
      this.writeStorageTransaction(new Map([[this.storageKeys.exercisePreferences, JSON.stringify(prefs)]]));
      this.exercisePreferences = prefs;
      return true;
    } catch (_) {
      this.showToast('Could not save warm-ups. Your previous settings are unchanged.');
      return false;
    }
  },

  openWarmupPreferences(exId) {
    const ctx = this.warmupContext(exId);
    if (!ctx || !this.summaryContentEl || !this.summaryModalEl) return;
    const { current, partner, name } = ctx;
    const minimum = partner ? 1 : this.straightRestMinimum(ctx.ex);
    const pref = this.getWarmupPreference(exId);
    const match = s => !s.exerciseName || s.exerciseName === name;
    const rows = current ? this.getWarmupSets(exId).filter(match) : [];
    const started = rows.some(s => !s.autoWarmup || s.completed || s.skipped);
    const weight = current && this.getWarmupWorkingSet(exId)?.weight;
    const modes = mode => ['always', 'ask', 'never'].map(value =>
      `<option value="${value}" ${value === mode ? 'selected' : ''}>${value[0].toUpperCase() + value.slice(1)}</option>`).join('');
    const label = document.getElementById('summaryModalTitle');
    if (label) label.textContent = 'Warm-ups';
    const partnerName = partner && this.warmupContext(partner.id).name;
    const pairedChoice = partner && partnerName !== name;
    this.summaryContentEl.innerHTML = `
      <form id="warmupEditor">
        <h4>${this.escapeHtml(name)}</h4>
        <label>${partner ? 'When paired' : 'Before working sets'}
          <select name="mode">${modes(pref.mode)}</select>
        </label>
        ${pairedChoice ? `<label>${this.escapeHtml(partnerName)} · when paired
          <select name="partnerMode">${modes(this.getWarmupPreference(partner.id).mode)}</select>
        </label>` : ''}
        <p>Always adds warm-ups automatically. Ask shows a shortcut. Never keeps warm-ups manual.</p>
        <div class="warmup-count-line"><b>Warm-up sets</b><label>Count
          <select name="count">${Array.from({ length: 12 }, (_, i) => `<option ${i + 1 === pref.rows.length ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
        </label></div>
        <div id="warmupTemplateRows"></div>
        <p>${weight ? `Percentages use your ${Number(weight)} lb working load, rounded to your weight step.` :
          'Percentages use the working load, rounded to your weight step.'} Fixed weights use the exact pounds entered.</p>
        <div class="warmup-rest-fields">
          <label>Between (sec)<input type="number" inputmode="numeric" name="rest" min="90" max="3600" required value="${pref.rest}"></label>
          <label>After last (sec)<input type="number" inputmode="numeric" name="finalRest" min="${minimum}" max="3600" value="${pref.finalRest === null ? '' : Math.max(minimum, pref.finalRest)}" placeholder="Default"></label>
        </div>
        <p>Rest at least 90 sec between warm-ups. Leave the last field blank to follow the exercise rest.${partner ? '' : ' Straight sets have a ' + minimum + ' sec minimum.'}</p>
        ${current && !weight && !started ? '<p>Enter a working load above 0 lb before adding warm-ups today.</p>' : ''}
        ${started ? '<p>Current warm-ups are preserved. Edit their values in the workout. Saved preferences apply next time.</p>' : ''}
        <p role="alert"></p>
        ${current && weight && !started ? '<button type="submit" class="primary-btn" value="today">Use for this workout only</button>' : ''}
        <button type="submit" class="${current && weight && !started ? 'secondary-btn' : 'primary-btn'}" value="save">Save preferences</button>
        ${rows.some(row => this.isSetPending(row)) ? '<button type="button" class="secondary-btn" id="skipWarmupRamp">Skip remaining warm-ups today</button>' : ''}
        <button type="button" class="secondary-btn" id="cancelWarmupEdit">Cancel</button>
      </form>`;
    const form = this.summaryContentEl.querySelector('#warmupEditor');
    const fields = form.elements;
    const container = form.querySelector('#warmupTemplateRows');
    const rowValues = pref.rows.map(row => ({ ...row }));
    const renderRows = () => {
      const count = Number(fields.count.value);
      while (rowValues.length < count) rowValues.push({ ...rowValues.at(-1) });
      container.innerHTML = rowValues.slice(0, count).map(({ unit, load, reps }, index) => `
        <div class="warmup-template-row">
          <span>${index + 1}</span>
          <label>Load<input aria-label="Warm-up ${index + 1} load" type="number" inputmode="decimal" min="${unit === 'percent' ? '0.01' : '0'}" ${unit === 'percent' ? 'max="100"' : ''} step="any" required data-key="load" value="${load}"></label>
          <label>Unit<select aria-label="Warm-up ${index + 1} unit" data-key="unit"><option value="percent" ${unit === 'percent' ? 'selected' : ''}>%</option><option value="lb" ${unit === 'lb' ? 'selected' : ''}>lb</option></select></label>
          <label>Reps<input aria-label="Warm-up ${index + 1} reps" type="number" inputmode="numeric" min="1" required data-key="reps" value="${reps}"></label>
        </div>`).join('');
    };
    const readRows = () => {
      Array.from(container.children).forEach((row, i) => {
        const field = key => row.querySelector(`[data-key="${key}"]`);
        const numberOrEmpty = key => field(key).value === '' ? '' : Number(field(key).value);
        rowValues[i] = { unit: field('unit').value, load: numberOrEmpty('load'), reps: numberOrEmpty('reps') };
      });
    };
    renderRows();
    fields.count.addEventListener('change', () => { readRows(); renderRows(); });
    container.addEventListener('change', e => {
      if (e.target.dataset.key !== 'unit') return;
      const load = e.target.closest('.warmup-template-row').querySelector('[data-key="load"]');
      load.min = e.target.value === 'percent' ? '0.01' : '0';
      load.max = e.target.value === 'percent' ? '100' : '';
    });
    const close = () => this.closeModal(this.summaryModalEl);
    const error = form.querySelector('[role="alert"]');
    form.querySelector('#cancelWarmupEdit').addEventListener('click', close);
    form.querySelector('#skipWarmupRamp')?.addEventListener('click', () => {
      if (this.skipRemainingWarmups(exId)) close();
      else error.textContent = 'Could not save this change. Try again.';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      readRows();
      const template = {
        mode: fields.mode.value, rows: rowValues.slice(0, Number(fields.count.value)),
        rest: Number(fields.rest.value), finalRest: fields.finalRest.value ? Number(fields.finalRest.value) : null
      };
      const today = event.submitter?.value === 'today';
      const saved = today ? this.addWarmupSets(exId, template, true) :
        this.saveWarmupPreferences(exId, template, fields.partnerMode?.value);
      if (!saved) {
        error.textContent = 'Could not save warm-ups. Check the values and device storage.';
        return;
      }
      close();
      if (today) return;
      if (current) {
        this.focusedExerciseId = null;
        this.renderWorkout();
        this.updateNowLiftingHUD();
      } else this.renderRoutineEditor();
      this.showToast('Warm-up preferences saved.');
    });
    this.openModal(this.summaryModalEl);
  }
});
