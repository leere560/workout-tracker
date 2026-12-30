// Progress, workout history, lift comparison, progression charts, and weekly muscle volume.
(globalThis.WorkoutAppMixins ||= []).push({
  generateSVGProgressionChart(exHistory, exerciseName) {
    if (!exHistory || exHistory.length === 0) {
      return `
        <div class="chart-empty-state">
          <span>Complete sets for this lift to view your progress chart.</span>
        </div>
      `;
    }

    const hasAnyWeighted = exHistory.some(session => (session.sets || []).some(s => s && s.weight > 0));
    const isBodyweight = !hasAnyWeighted;

    const points = [];
    exHistory.forEach((session, sIdx) => {
      let metricVal = 0;
      let topWeight = 0;
      let topReps = 0;
      (session.sets || []).forEach(s => {
        if (!s) return;
        if (!isBodyweight && s.weight > 0) {
          const reps = s.reps || 1;
          const e1rm = reps <= 1 ? Math.round(s.weight) : Math.round(s.weight * (1 + reps / 30));
          if (e1rm > metricVal) {
            metricVal = e1rm;
            topWeight = s.weight;
            topReps = reps;
          }
        } else if (isBodyweight && s.reps > 0) {
          if (s.reps > metricVal) {
            metricVal = s.reps;
            topWeight = 0;
            topReps = s.reps;
          }
        }
      });
      if (metricVal > 0) {
        const d = this.progressDate(session.date);
        points.push({
          idx: sIdx,
          date: d,
          fullDate: this.progressDate(session.date, true),
          dayTitle: session.dayTitle || 'Workout',
          e1rm: metricVal,
          weight: topWeight,
          reps: topReps,
          isBodyweight
        });
      }
    });

    if (points.length === 0) {
      return `
        <div class="chart-empty-state">
          <span>Complete sets for this lift to view your progress chart.</span>
        </div>
      `;
    }

    const firstPoint = points[0];
    const latestPoint = points[points.length - 1];
    const diff = latestPoint.e1rm - firstPoint.e1rm;
    const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
    const diffPct = firstPoint.e1rm > 0 ? Math.round((diff / firstPoint.e1rm) * 100) : 0;
    const allTimeBest = Math.max(...points.map(p => p.e1rm));
    const chartTitle = isBodyweight ? 'Rep Progression Trend (Bodyweight)' : 'Estimated 1-Rep Max Trend';
    const unitLabel = isBodyweight ? 'reps' : 'lb';
    const trendClass = diff > 0 ? 'trend-up' : diff < 0 ? 'trend-down' : 'trend-flat';

    const svgW = 340;
    const svgH = 150;
    const padLeft = 38;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 30;
    const plotW = svgW - padLeft - padRight;
    const plotH = svgH - padTop - padBottom;

    let minVal = Math.min(...points.map(p => p.e1rm));
    let maxVal = Math.max(...points.map(p => p.e1rm));
    if (minVal === maxVal) {
      minVal = Math.max(0, minVal - 10);
      maxVal = maxVal + 10;
    } else {
      const pad = Math.max(5, (maxVal - minVal) * 0.15);
      minVal = Math.max(0, Math.floor((minVal - pad) / 5) * 5);
      maxVal = Math.ceil((maxVal + pad) / 5) * 5;
    }

    const midVal = Math.round((minVal + maxVal) / 2);
    const getX = i => padLeft + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
    const getY = val => padTop + (1 - (val - minVal) / (maxVal - minVal)) * plotH;

    const coords = points.map((p, i) => ({ x: getX(i), y: getY(p.e1rm), ...p }));
    const polylinePts = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = `M ${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} ` +
      coords.map(c => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
      ` L ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

    const midY = getY(midVal);
    const maxY = getY(maxVal);
    const minY = getY(minVal);
    const labelStep = coords.length > 6 ? Math.ceil((coords.length - 1) / 4) : 1;
    const showLabelAt = i => coords.length <= 6 || i === 0 || i === coords.length - 1 ||
      (i % labelStep === 0 && (coords.length - 1 - i) >= Math.ceil(labelStep / 2));
    const chartSummary = `${chartTitle} for ${exerciseName || 'selected lift'}: ${points.length} sessions, peak ${allTimeBest} ${unitLabel}, overall change ${diffSign} ${unitLabel}.`;

    return `
      <div class="svg-chart-wrapper">
        <div class="chart-headline-banner">
          <div>
            <div class="chart-headline-title">${chartTitle}</div>
            <div class="chart-headline-sub">${points.length} session${points.length > 1 ? 's' : ''} logged · Peak: <strong class="chart-peak-val">${allTimeBest} ${unitLabel}</strong></div>
          </div>
          <div class="chart-trend-col">
            ${points.length > 1 ? `
              <span class="trend-badge ${trendClass}">
                ${diffSign} ${unitLabel} (${diffPct > 0 ? '+' : ''}${diffPct}%)
              </span>
            ` : '<span class="trend-badge trend-flat">Baseline session</span>'}
          </div>
        </div>

        <svg class="svg-chart-stage" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${this.escapeHtml(chartSummary)}">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.35" />
              <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.0" />
            </linearGradient>
          </defs>

          <line x1="${padLeft}" y1="${maxY.toFixed(1)}" x2="${svgW - padRight}" y2="${maxY.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,3" />
          <line x1="${padLeft}" y1="${midY.toFixed(1)}" x2="${svgW - padRight}" y2="${midY.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,3" />
          <line x1="${padLeft}" y1="${minY.toFixed(1)}" x2="${svgW - padRight}" y2="${minY.toFixed(1)}" stroke="rgba(255,255,255,0.12)" />

          <text x="${padLeft - 6}" y="${(maxY + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="9" font-weight="600">${maxVal}</text>
          <text x="${padLeft - 6}" y="${(midY + 3).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="9">${midVal}</text>
          <text x="${padLeft - 6}" y="${(minY + 3).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="9">${minVal}</text>

          <path d="${areaPath}" fill="url(#chartGradient)" />
          <polyline points="${polylinePts}" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

          ${coords.map((c, i) => {
            const desc = this.escapeHtml(`${c.fullDate}, ${c.dayTitle}: ${c.isBodyweight ? 'Bodyweight' : `${c.weight} lb`} × ${c.reps}; estimated maximum ${c.e1rm} ${unitLabel}`);
            return `
            <g class="chart-point-group" tabindex="0" role="button" aria-label="${desc}" data-description="${desc}">
              <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="14" fill="transparent" />
              <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#1e293b" stroke="#38bdf8" stroke-width="2.2" class="chart-data-dot" />
            </g>
            ${showLabelAt(i) ? `<text x="${c.x.toFixed(1)}" y="${(padTop + plotH + 18).toFixed(1)}" text-anchor="${i === 0 && coords.length > 2 ? 'start' : i === coords.length - 1 && coords.length > 2 ? 'end' : 'middle'}" fill="#94a3b8" font-size="8.5">${this.escapeHtml(c.date)}</text>` : ''}
          `;
          }).join('')}
        </svg>

        <div class="chart-tooltip-box" id="chartTooltipBox" aria-live="polite">
          Tap or select any point on the chart to inspect that session.
        </div>
      </div>
    `;
  },

  progressDate(date, year = false) {
    return this.getScheduleDate(date)?.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {})
    }) || 'Unknown date';
  },

  getVolumeDetail(now = Date.now()) {
    const contributions = new Map();
    const volume = this.calculateWeeklyVolume(now, (kind, name, mapping, count) => {
      const add = (muscle, type, amount) => {
        if (!contributions.has(muscle)) contributions.set(muscle, new Map());
        const lifts = contributions.get(muscle);
        const label = this.getCanonicalExerciseName(name);
        if (!lifts.has(label)) lifts.set(label, {
          planned: { direct: 0, indirect: 0 }, completed: { direct: 0, indirect: 0 }
        });
        lifts.get(label)[kind][type] += amount;
      };
      mapping.direct.forEach(muscle => add(muscle, 'direct', count));
      Object.entries(mapping.indirect).forEach(([muscle, factor]) => add(muscle, 'indirect', factor * count));
    });
    return { volume, contributions };
  },

  renderMuscleProgress() {
    const now = Date.now();
    const { volume, contributions } = this.getVolumeDetail(now);
    const lower = new Set(['Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Calves', 'Abs / Core']);
    const groups = ['Lower body', 'Upper body'];
    const active = this.progressGroup || groups[0];
    const meters = Object.keys(volume.planned).map(muscle => {
      const group = groups[lower.has(muscle) ? 0 : 1];
      const planned = volume.planned[muscle];
      const done = volume.completed[muscle];
      const pct = planned.direct ? Math.min(100, done.direct * 100 / planned.direct) : done.direct ? 100 : 0;
      const row = (name, counts) => `<li><span>${this.escapeHtml(name)}</span><b>${counts.completed} / ${counts.planned}</b></li>`;
      const list = type => [...(contributions.get(muscle) || [])].map(([name, entry]) =>
        entry.completed[type] || entry.planned[type] ? row(name, { completed: entry.completed[type], planned: entry.planned[type] }) : '').join('');
      return `<details class="muscle-line" data-region="${group}" ${group !== active ? 'hidden' : ''}>
        <summary><span>${muscle}</span><b>${done.direct} <span>/ ${planned.direct}</span></b>
          <span class="muscle-track"><span style="width:${pct}%" class="${pct === 100 ? 'on-plan' : ''}"></span></span>
        </summary>
        <div class="muscle-breakdown">
          <h4>Direct sets · Logged / planned</h4>
          ${done.direct > planned.direct ? `<p>${done.direct - planned.direct} above plan</p>` : ''}
          <ul>${list('direct') || '<li>No direct lifts this week</li>'}</ul>
          ${done.indirect || planned.indirect ? `<h4>Estimated indirect sets · ${done.indirect} / ${planned.indirect}</h4><ul>${list('indirect')}</ul>` : ''}
        </div></details>`;
    }).join('');
    return `<div class="insight-section-heading"><h2>Last 7 days</h2><span class="insight-meta">Since ${this.progressDate(now - 7 * 86400000)}</span></div>
      <p>Direct sets vs. your weekly plan${this.deloadActive ? ' · Deload' : ''}</p>
      <div class="progress-switch" role="group" aria-label="Muscle regions">
        ${groups.map(group => `<button type="button" data-muscle-group="${group}" aria-pressed="${active === group}">${group}</button>`).join('')}
      </div>
      ${meters}
      <p class="progress-note">Includes active workouts. Open a muscle for lift details and estimated indirect work.</p>
      <details id="weeklyVolumeDetails" class="insight-details"><summary>Weekly muscle volume</summary>${this.generateWeeklyVolumeLandmarksHTML(volume)}</details>`;
  },

  // Set numbers are part of the comparison: skipping set 2 must not move set 3 into its place.
  getRepSeries(history) {
    const rows = history.map(session => {
      const sets = session.sets.filter(s => s && !s.skipped && s.completed !== false && s.type !== 'warmup')
        .map((s, i) => ({
          setNum: Number.isInteger(s.setNum) && s.setNum > 0 ? s.setNum : i + 1,
          weight: Number(s.weight), reps: Number(s.reps)
        }));
      const weight = sets[0]?.weight;
      const positions = sets.map(s => s.setNum);
      const comparable = sets.length > 0 && Number.isFinite(weight) && !session.deload &&
        new Set(positions).size === sets.length && sets.every(s => s.weight === weight && Number.isFinite(s.reps));
      const key = comparable ? JSON.stringify([weight, positions]) : null;
      return { ...session, sets, weight, key, total: sets.reduce((n, s) => n + s.reps, 0) };
    }).filter(row => row.sets.length);
    const latest = rows.at(-1);
    const previous = rows.at(-2);
    const matches = latest?.key ? rows.filter(row => row.key === latest.key) : [];
    const delta = latest?.key && previous?.key === latest.key ? latest.total - previous.total : null;
    return { latest, previous, matches, delta };
  },

  getLiftHighlights(workout) {
    if (!workout || workout.deload || workout.isDeload || workout.deloadActive) return [];
    const highlights = [];
    const names = new Set(Object.keys(workout.exercises || {}).map(name => this.getCanonicalExerciseName(name)));
    for (const name of names) {
      const history = this.getExerciseHistoryOverTime(name);
      const { latest, delta } = this.getRepSeries(history);
      if (latest?.date === workout.date && delta > 0) {
        highlights.push({ name, weight: latest.weight, reps: latest.sets.map(s => s.reps), gain: delta });
      }
    }
    return highlights;
  },

  renderRepChart(points) {
    const totals = points.map(p => p.total);
    const min = Math.max(0, Math.min(...totals) - 1);
    const max = Math.max(...totals) + 1;
    const x = i => 32 + 264 * i / (points.length - 1);
    const y = v => 116 - 102 * (v - min) / (max - min);
    const coords = points.map((p, i) => `${x(i)},${y(p.total)}`).join(' ');
    const title = points.map(p => `${this.progressDate(p.date)}: ${p.total} reps`).join(', ');
    return `<svg class="rep-chart" role="img" viewBox="0 0 320 152" aria-label="${this.escapeHtml(title)}">
      <defs><linearGradient id="repShade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      ${[max, Math.round((max + min) / 2), min].map(n => `<text x="0" y="${y(n) + 4}">${n}</text><path d="M30 ${y(n)}H304" stroke="#484d51" stroke-dasharray="3 3"/>`).join('')}
      <polygon points="32,116 ${coords} 296,116" fill="url(#repShade)"/>
      <polyline points="${coords}" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/>
      ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.total)}" r="${i === points.length - 1 ? 5 : 3.5}" fill="currentColor"/>`).join('')}
      ${[...new Set([0, Math.floor(points.length / 2), points.length - 1])].map(i => `<text x="${x(i)}" y="141" text-anchor="middle">${this.progressDate(points[i].date)}</text>`).join('')}
    </svg>`;
  },

  renderLiftTarget(name) {
    const exercise = this.routine.flatMap(day => day.exercises).find(ex => this.getCanonicalExerciseName(ex.name) === name);
    if (!exercise || !this.getPreviousExercisePerformance(name)) return '';
    const count = this.deloadActive ? Math.max(2, Math.floor(exercise.sets * .67)) : exercise.sets;
    // Match a fresh workout. Today's swaps and added sets are not changes to the next session.
    const program = Object.assign(Object.create(this), { session: null });
    const targets = Array.from({ length: count }, (_, i) => program.getSetTarget(exercise, i, name));
    const first = targets[0];
    if (!first || targets.some(t => t.needsBaseline)) return '';
    const singleWeight = targets.every(t => t.targetWeight === first.targetWeight);
    const load = t => t.targetWeight ? `${t.targetWeight} lb` : 'Bodyweight';
    const reps = targets.map(t => singleWeight ? t.targetReps : `${load(t)} × ${t.targetReps}`).join(' / ');
    const description = first.isProgressionIncrease ? 'Weight increase unlocked.' :
      !this.deloadActive && first.targetWeight && singleWeight ? `Hit ${this.getMaxTargetReps(exercise.targetReps)} on all ${count} sets at this load to unlock the next increase.` : '';
    return `<div class="lift-next"><strong>${this.deloadActive ? 'Deload target' : 'Next target'} · ${reps}</strong>
      <small>${singleWeight ? load(first) : 'Weight × reps by set'}${description ? ' · ' + description : ''}</small></div>`;
  },

  renderLiftProgress(history, name) {
    const { latest, previous, delta, matches } = this.getRepSeries(history);
    if (!latest) return this.getLiftComparisonHTML([]);
    const points = matches.slice(-6);
    const convention = { 'plates-only': 'Plates only', 'total': 'Total load', 'per-hand': 'Per hand', 'including-bar': 'Includes sled or bar' }[this.getLoadConvention(name)];
    const label = latest.weight === 0 ? 'bodyweight' : `${latest.weight} lb`;
    const repDelta = delta === null ? '' : `<span class="rep-delta ${delta < 0 ? 'lower' : ''}">${delta > 0 ? '+' : ''}${delta} rep${Math.abs(delta) === 1 ? '' : 's'}</span>`;
    const overview = !latest.key ? `<p>${latest.deload ? 'Deload · ' : ''}${latest.sets.map(s => `${s.weight === 0 ? 'Bodyweight' : s.weight + ' lb'} × ${s.reps}`).join(' · ')}</p>` :
      `<div class="rep-head"><strong>Total reps at ${label}</strong>${repDelta}</div>
        <div class="rep-number"><b>${latest.total}</b> reps <small>${latest.sets.length} working set${latest.sets.length === 1 ? '' : 's'}</small></div>
        ${points.length > 1 ? this.renderRepChart(points) : ''}
        <small>${points.length > 1 ? `${points.length} matched sessions` : 'Baseline at this load'}${latest.weight && convention ? ' · ' + convention : ''}</small>`;
    const positions = latest.sets.map(s => s.setNum);
    const compare = delta === null ? this.getLiftComparisonHTML([previous, latest].filter(Boolean)) :
      `<div class="rep-table-wrap"><table class="rep-table"><caption>Reps by set</caption>
       <thead><tr><th scope="col">Session</th>${positions.map(n => `<th scope="col">Set ${n}</th>`).join('')}</tr></thead>
       <tbody>${[latest, previous].map((p, i) => `<tr><th scope="row">${this.progressDate(p.date)}</th>${p.sets.map((s, idx) => `<td class="${!i && s.reps > previous.sets[idx].reps ? 'rep-gain' : ''}">${s.reps}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<div class="rep-panel">${overview}</div>${compare}${this.renderLiftTarget(name)}`;
  },

  generateWeeklyVolumeLandmarksHTML(volume = this.calculateWeeklyVolume()) {
    const format = value => Math.round(value * 10) / 10;
    const rows = Object.keys(volume.planned).map(muscle => `<tr><th scope="row">${muscle}</th><td>${format(volume.planned[muscle].direct)} <small>+ ${format(volume.planned[muscle].indirect)} indirect</small></td><td>${format(volume.completed[muscle].direct)} <small>+ ${format(volume.completed[muscle].indirect)} indirect</small></td></tr>`).join('');
    return `<section class="volume-landmarks-box"><h3>Weekly training volume</h3><p class="volume-explanation">Planned sets for your current week${this.deloadActive ? ' (deload)' : ''} and completed sets over the last 7 days, including workouts in progress. Indirect contributions are estimates; useful volume varies with effort and recovery.</p><table class="volume-comparison"><caption class="sr-only">Weekly planned and completed sets by muscle group</caption><thead><tr><th scope="col">Muscle</th><th scope="col">Planned</th><th scope="col">Completed</th></tr></thead><tbody>${rows}</tbody></table>${volume.unmapped.length ? `<p class="volume-unmapped">Unmapped exercises (excluded): ${volume.unmapped.map(n => this.escapeHtml(n)).join(', ')}</p>` : ''}</section>`;
  },

  renderRecordedSets(sets) {
    return `<ul>${sets.filter(s => s && !s.skipped && s.type !== 'warmup' && s.completed !== false).map((set, i) =>
      `<li>Set ${Number(set.setNum) || i + 1}: ${set.weight === 0 ? 'Bodyweight' : Number(set.weight) + ' lb'} × ${Number(set.reps)}${typeof set.rir === 'number' ? ` · ${set.rir === 3 ? '3+' : set.rir} RIR` : ''}</li>`).join('')}</ul>`;
  },

  getHistoryRecords(newestFirst) {
    // Match the finish summary. Establish a baseline before calling anything a record.
    const best = new Map();
    const records = new Map();
    for (const workout of [...newestFirst].reverse()) {
      const highlights = [];
      for (const [name, entry] of Object.entries(workout.exercises || {})) {
        const lift = this.getCanonicalExerciseName(name);
        const sets = (entry.sets || []).filter(s => s && s.completed !== false && !s.skipped && s.type !== 'warmup');
        if (!sets.length) continue;
        const weight = Math.max(...sets.map(s => Number(s.weight)));
        const reps = Math.max(...sets.filter(s => Number(s.weight) === weight).map(s => Number(s.reps)));
        const prior = best.get(lift);
        if (prior && weight > prior.weight && prior.weight > 0) highlights.push(`${name} · ${weight} lb`);
        else if (prior && weight === 0 && prior.weight === 0 && reps > prior.reps) highlights.push(`${name} · ${reps} reps`);
        if (!prior || weight > prior.weight || (weight === prior.weight && reps > prior.reps)) best.set(lift, { weight, reps });
      }
      if (highlights.length) records.set(workout.id, highlights);
    }
    return records;
  },

  renderHistoryCard(workout, records = []) {
    const title = this.escapeHtml(workout.dayTitle || 'Workout');
    const date = this.progressDate(workout.date, true);
    const id = this.escapeHtml(workout.id);
    const duration = workout.durationLabel || (Number.isFinite(workout.durationMins) ? `${workout.durationMins} min` : 'Duration unavailable');
    if (workout.type === 'cardio' || workout.cardio) {
      const c = workout.cardio || {};
      const isBrisk = c.mode === 'brisk-walk';
      const metaSummary = isBrisk
        ? `Brisk Walk · ${c.briskWalkMinutes || workout.durationMins || 30} min`
        : `${Number(c.completedReps) || 0}/${Number(c.targetReps) || 0} reps · ${this.escapeHtml(c.weeks || 'Jog/Walk')} · ${this.escapeHtml(duration)}`;
      const jogText = this.formatCardioClock ? this.formatCardioClock(c.totalJogSeconds || 0) : `${c.totalJogSeconds || 0}s`;
      const walkText = this.formatCardioClock ? this.formatCardioClock(c.totalWalkSeconds || 0) : `${c.totalWalkSeconds || 0}s`;
      const detailsHtml = isBrisk
        ? `<p class="cardio-history-meta">Brisk walk substitute (sore legs) · ${Number(c.briskWalkMinutes) || 30} min</p>`
        : `<p class="cardio-history-meta"><strong>${this.escapeHtml(c.weeks || 'Jog/Walk')}</strong> · ${Number(c.completedReps) || 0} of ${Number(c.targetReps) || 0} reps completed</p>
           <p class="cardio-history-meta">Jog time: ${this.escapeHtml(jogText)} · Walk time: ${this.escapeHtml(walkText)}${c.warmupDone ? ' · Warm-up ✓' : ''}${c.cooldownDone ? ' · Cooldown ✓' : ''}</p>`;
      return `<article class="history-item insight-history">
        <details class="history-details">
          <summary>
            <span class="insight-history-heading"><strong>${title}</strong><time datetime="${this.escapeHtml(workout.date)}">${date}</time></span>
            <span class="insight-meta">${metaSummary}</span>
          </summary>
          ${detailsHtml}
          <div class="insight-actions">${workout.sessionSnapshot ? `<button type="button" class="secondary-btn history-reopen-btn" data-wid="${id}" aria-label="Reopen ${title}, ${date}">Reopen session</button>` : ''}<button type="button" class="history-delete-btn" data-wid="${id}" aria-label="Delete ${title}, ${date}">Delete</button></div>
        </details>
      </article>`;
    }
    const skipped = this.getWorkingSetCounts(workout.sessionSnapshot || null).skipped;
    return `<article class="history-item insight-history">
      <details class="history-details">
        <summary>
          <span class="insight-history-heading"><strong>${title}</strong><time datetime="${this.escapeHtml(workout.date)}">${date}</time></span>
          <span class="insight-meta">${Number(workout.totalCompletedSets) || 0} sets${skipped ? ` · ${skipped} skipped` : ''} · ${this.escapeHtml(duration)}${workout.deload ? ' · Deload' : ''}</span>
        </summary>
        ${records.length ? `<div class="history-records"><h4>New records</h4>${records.map(record => `<p>${this.escapeHtml(record)}</p>`).join('')}</div>` : ''}
        ${Object.entries(workout.exercises || {}).map(([name, entry]) => `<div class="insight-set-list"><h4>${this.escapeHtml(name)}</h4>${this.renderRecordedSets(entry.sets || [])}</div>`).join('')}
        ${skipped ? `<div class="insight-set-list"><h4>Skipped for this workout</h4><ul>${Object.entries(workout.sessionSnapshot.logs).flatMap(([exId, sets]) => sets.flatMap((set, index) => set.skipped && !set.completed ? `<li>${this.escapeHtml(set.exerciseName || this.findExerciseById(exId)?.name || 'Exercise')} · Set ${index + 1}</li>` : [])).join('')}</ul></div>` : ''}
        <p class="insight-meta">Recorded volume: ${Number(workout.totalVolume || 0).toLocaleString()} lb</p>
        <div class="insight-actions">${workout.sessionSnapshot ? `<button type="button" class="secondary-btn history-reopen-btn" data-wid="${id}" aria-label="Reopen ${title}, ${date}">Reopen workout</button>` : ''}<button type="button" class="history-delete-btn" data-wid="${id}" aria-label="Delete ${title}, ${date}">Delete</button></div>
      </details>
    </article>`;
  },

  getLiftComparisonHTML(exHistory) {
    if (!exHistory.length) return '<p class="insight-empty">No saved sets for this lift yet. Finish a workout to start comparing sessions.</p>';
    const best = session => session.sets.filter(s => s && s.completed !== false).slice().sort((a, b) => (b.weight || 0) - (a.weight || 0) || (b.reps || 0) - (a.reps || 0))[0];
    const latest = exHistory[exHistory.length - 1];
    const previous = exHistory.length > 1 ? exHistory[exHistory.length - 2] : null;
    const formatDate = date => this.progressDate(date);
    const format = set => set ? `${set.weight === 0 ? 'Bodyweight' : `${set.weight} lb`} × ${set.reps}` : 'No completed sets';
    const lastBest = best(latest);
    const priorBest = previous ? best(previous) : null;
    const signed = value => value > 0 ? `+${value}` : String(value);
    const delta = priorBest && lastBest ? `${signed(Math.round(((lastBest.weight || 0) - (priorBest.weight || 0)) * 100) / 100)} lb and ${signed((lastBest.reps || 0) - (priorBest.reps || 0))} reps at the heaviest set` : '';
    return `<div class="lift-comparison"><div><span class="insight-meta">Latest · ${formatDate(latest.date)}${latest.deload ? ' · Deload' : ''}</span><strong>${format(lastBest)}</strong><span class="insight-meta">${latest.sets.filter(Boolean).length} sets recorded</span></div><div><span class="insight-meta">${previous ? `Previous · ${formatDate(previous.date)}${previous.deload ? ' · Deload' : ''}` : 'Previous session'}</span><strong>${previous ? format(priorBest) : 'First session'}</strong><span class="insight-meta">${previous ? `${previous.sets.filter(Boolean).length} sets recorded` : 'Your starting point'}</span></div></div>${delta ? `<p class="lift-comparison-note">${delta}. Compare reps and load together.</p>` : ''}`;
  },

  renderHistoryResults(history, records = this.getHistoryRecords(history)) {
    const query = (this.historyQuery || '').trim().toLowerCase();
    const items = history.filter(w => (!this.historyRecordsOnly || records.has(w.id)) &&
      (!this.historyDay || this.historyDay === w.dayTitle) &&
      (!this.historyDate || this.getLocalDateKey(w.date) === this.historyDate) &&
      (!query || [w.dayTitle, this.progressDate(w.date, true),
        ...(w.cardio ? ['cardio', 'jog', 'walk', w.cardio.mode === 'brisk-walk' ? 'brisk walk' : 'intervals', w.cardio.weeks] : []),
        ...Object.keys(w.exercises || {}).flatMap(name =>
        [name, this.getCanonicalExerciseName(name)])].some(s => String(s || '').toLowerCase().includes(query))));
    if (!items.length) return `<p role="status" class="insight-empty">${history.length ?
      'No matching workouts. Try a different day or lift.' : 'Finish a workout to see it here.'}</p>`;
    const limit = this.earlierWorkoutsLimit || 15;
    return `<div class="insight-section-heading"><h2>Recent workouts</h2><span class="insight-meta" role="status">${items.length} ${items.length === history.length ? 'saved' : 'matching'}</span></div>
      ${this.renderHistoryCard(items[0], records.get(items[0].id))}
      ${items.length > 1 ? `<h3 class="history-earlier">Earlier workouts (${items.length - 1})</h3>
        ${items.slice(1, limit + 1).map(workout => this.renderHistoryCard(workout, records.get(workout.id))).join('')}
        ${items.length > limit + 1 ? `<button type="button" class="secondary-btn show-more-workouts-btn">Show more workouts (${items.length - limit - 1} remaining)</button>` : ''}` : ''}`;
  },

  renderHistoryCalendar(history) {
    const month = this.getScheduleDate(this.historyMonth || this.historyDate || history[0]?.date) || new Date();
    const year = month.getFullYear();
    const index = month.getMonth();
    const monthName = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const counts = new Map();
    for (const w of history) {
      const day = this.getLocalDateKey(w.date);
      if (day) counts.set(day, (counts.get(day) || 0) + 1);
    }
    const offset = new Date(year, index, 1).getDay();
    const days = new Date(year, index + 1, 0).getDate();
    const monthControl = step => `<button type="button" data-history-month="${this.getLocalDateKey(new Date(year, index + step, 1))}" aria-label="${step === 1 ? 'Next' : 'Previous'} month">${step === 1 ? '›' : '‹'}</button>`;
    return `<div class="history-month">${monthControl(-1)}<h3 aria-live="polite">${monthName}</h3>${monthControl(1)}</div>
      <div class="history-days">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => `<span>${d}</span>`).join('')}
      ${'<span></span>'.repeat(offset)}
      ${Array.from({ length: days }, (_, i) => {
        const date = this.getLocalDateKey(new Date(year, index, i + 1));
        const count = counts.get(date);
        return count ? `<button type="button" data-history-date="${date}" aria-pressed="${this.historyDate === date}" aria-label="${this.progressDate(date, true)}, ${count} workout${count > 1 ? 's' : ''}">${i + 1}</button>` : `<span>${i + 1}</span>`;
      }).join('')}</div>`;
  },

  renderProgressHistory(sorted, totalsOpen, calendarOpen, records) {
    const days = [...new Set(sorted.map(h => h.dayTitle).filter(Boolean))];
    if (!days.includes(this.historyDay)) this.historyDay = '';
    const liftingSorted = sorted.filter(w => w.type !== 'cardio' && !w.cardio);
    const cardioSorted = sorted.filter(w => w.type === 'cardio' || Boolean(w.cardio));
    const recent = liftingSorted.slice(0, 7).reverse();
    const maxVolume = Math.max(1, ...recent.map(w => w.totalVolume || 0));
    const cardioStage = this.getCardioStage?.(this.cardioSettings?.currentStage || 1);
    const cardioNote = cardioSorted.length && cardioStage
      ? `<div class="cardio-history-summary"><strong>Cardio:</strong> ${cardioSorted.length} session${cardioSorted.length === 1 ? '' : 's'} logged · Active stage: ${this.escapeHtml(cardioStage.weeks)} (${this.cardioSettings?.sessionsAtStage || 0}/4 sessions)</div>`
      : '';
    return `<div class="history-filters">
        <input type="search" aria-label="Search workouts" id="historyQuery" placeholder="Search workouts or lifts" value="${this.escapeHtml(this.historyQuery || '')}">
        <select aria-label="Filter by workout day" id="historyDay"><option value="">All workout days</option>
          ${days.map(day => `<option value="${this.escapeHtml(day)}" ${day === this.historyDay ? 'selected' : ''}>${this.escapeHtml(day)}</option>`).join('')}</select>
        <button type="button" id="historyRecordsOnly" aria-pressed="${!!this.historyRecordsOnly}">Personal records only</button>
        <div class="history-controls"><details id="historyCalendar" class="insight-details" ${calendarOpen ? 'open' : ''}>
          <summary>Calendar${this.historyDate ? ' · ' + this.progressDate(this.historyDate, true) : ''}</summary>
          <div class="history-calendar">${this.renderHistoryCalendar(sorted)}</div>
        </details><button type="button" id="historyClear" class="history-clear">Clear filters</button></div>
      </div>
      ${cardioNote}
      <div id="historyResults">${this.renderHistoryResults(sorted, records)}</div>
      <details id="volumeTotalsDetails" class="insight-panel insight-details" ${totalsOpen ? 'open' : ''}><summary>Workout totals & volume trend</summary>
        <p>${liftingSorted.length} lifting workouts${cardioSorted.length ? ` · ${cardioSorted.length} cardio sessions` : ''} · ${liftingSorted.reduce((sum, h) => sum + (h.totalVolume || 0), 0).toLocaleString()} lb recorded total volume</p>
        <p class="insight-meta">Volume varies with exercise selection and set count. Compare the same lift for a clearer view of progress.</p>
        ${recent.length ? `<div class="volume-chart-container"><h3>Last ${recent.length} workouts</h3><div class="chart-bars">${recent.map(workout => `<div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(2, Math.round((workout.totalVolume || 0) / maxVolume * 100))}%"><span class="chart-bar-val">${Math.round(workout.totalVolume || 0).toLocaleString()}</span></div><span class="chart-bar-label">${this.progressDate(workout.date)}</span></div>`).join('')}</div></div>` : '<p class="insight-empty">Finish a workout to see volume history.</p>'}
      </details>`;
  },

  bindHistoryControls(sorted, records) {
    const root = this.analyticsContentEl;
    const results = root.querySelector?.('#historyResults');
    const update = (reset = true) => {
      if (!results) return;
      if (reset) this.earlierWorkoutsLimit = 15;
      results.innerHTML = this.renderHistoryResults(sorted, records);
      bindCards();
    };
    const bindCards = () => {
      root.querySelectorAll('.history-delete-btn').forEach(button => button.addEventListener('click', () => this.deleteWorkoutFromHistory(button.dataset.wid)));
      root.querySelectorAll('.history-reopen-btn').forEach(button => button.addEventListener('click', () => this.reopenWorkout(button.dataset.wid)));
      root.querySelector?.('.show-more-workouts-btn')?.addEventListener('click', () => {
        const count = results.querySelectorAll('.history-item').length;
        this.earlierWorkoutsLimit = (this.earlierWorkoutsLimit || 15) + 15;
        update(false);
        results.querySelectorAll('.history-item summary')[count]?.focus();
      });
    };
    bindCards();
    root.querySelector?.('#historyQuery')?.addEventListener('input', e => {
      this.historyQuery = e.target.value;
      update();
    });
    root.querySelector?.('#historyDay')?.addEventListener('change', e => {
      this.historyDay = e.target.value;
      update();
    });
    root.querySelector?.('#historyRecordsOnly')?.addEventListener('click', e => {
      this.historyRecordsOnly = !this.historyRecordsOnly;
      e.currentTarget.setAttribute('aria-pressed', String(this.historyRecordsOnly));
      update();
    });
    root.querySelector?.('#historyClear')?.addEventListener('click', () => {
      this.historyQuery = this.historyDay = this.historyDate = this.historyMonth = '';
      this.historyRecordsOnly = false;
      this.earlierWorkoutsLimit = 15;
      this.renderAnalytics();
      root.querySelector('#historyQuery').focus({ preventScroll: true });
    });
    const calendar = root.querySelector?.('#historyCalendar');
    calendar?.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.historyMonth) {
        this.historyMonth = button.dataset.historyMonth;
        const index = [...calendar.querySelectorAll('[data-history-month]')].indexOf(button);
        calendar.querySelector('.history-calendar').innerHTML = this.renderHistoryCalendar(sorted);
        calendar.querySelectorAll('[data-history-month]')[index].focus({ preventScroll: true });
      } else if (button.dataset.historyDate) {
        this.historyDate = this.historyDate === button.dataset.historyDate ? '' : button.dataset.historyDate;
        const summary = calendar.querySelector('summary');
        summary.textContent = 'Calendar' + (this.historyDate ? ' · ' + this.progressDate(this.historyDate, true) : '');
        calendar.open = false;
        calendar.querySelectorAll('[data-history-date]').forEach(day => day.setAttribute('aria-pressed', String(day.dataset.historyDate === this.historyDate)));
        update();
        summary.focus({ preventScroll: true });
      }
    });
  },

  renderAnalytics() {
    const openState = {
      liftTrend: Boolean(this.analyticsContentEl.querySelector?.('#liftTrendDetails')?.open),
      volume: Boolean(this.analyticsContentEl.querySelector?.('#weeklyVolumeDetails')?.open),
      totals: Boolean(this.analyticsContentEl.querySelector?.('#volumeTotalsDetails')?.open)
    };
    const canonicalize = name => typeof this.getCanonicalExerciseName === 'function' ? this.getCanonicalExerciseName(name) : name;
    const sortedHistory = [...this.history].sort((a, b) => this.getScheduleDate(b.date) - this.getScheduleDate(a.date));
    const names = [...new Set([
      ...this.getAllUniqueExercises().map(ex => canonicalize(ex.name)),
      ...sortedHistory.flatMap(h => Object.keys(h.exercises || {}).map(canonicalize))
    ])];
    if (this.selectedProgressExercise) this.selectedProgressExercise = canonicalize(this.selectedProgressExercise);
    if (!this.selectedProgressExercise || !names.includes(this.selectedProgressExercise)) {
      const latestLift = sortedHistory.find(h => Object.keys(h.exercises || {}).length > 0);
      const latestFirst = Object.keys(latestLift?.exercises || {})[0];
      this.selectedProgressExercise = (latestFirst && canonicalize(latestFirst)) || names[0] || null;
    }
    const exHistory = this.selectedProgressExercise ? this.getExerciseHistoryOverTime(this.selectedProgressExercise) : [];
    const pr = this.selectedProgressExercise ? this.getPersonalRecord(this.selectedProgressExercise) : { maxWeight: 0, max1RM: 0 };
    const reminder = typeof this.getBackupReminderInfo === 'function' ? this.getBackupReminderInfo() : { shouldRemind: false };
    const reminderBanner = reminder.shouldRemind ? `<aside class="backup-reminder-banner insight-panel" aria-label="Backup reminder"><p><strong>Backup reminder:</strong> ${reminder.daysSinceBackup === null ? `${reminder.workoutsSinceBackup} workouts saved without a backup export.` : `${reminder.workoutsSinceBackup} new workouts since your export ${reminder.daysSinceBackup} days ago.`}</p><button type="button" class="secondary-btn analytics-backup-btn">Download backup</button></aside>` : '';

    const tab = this.progressTab || 'lifts';
    const tabs = { lifts: 'Lifts', muscles: 'Muscles', history: 'History' };
    const panel = key => `id="progress-${key}" aria-label="${tabs[key]}" ${tab === key ? '' : 'hidden'}`;
    const calendarOpen = this.analyticsContentEl.querySelector?.('#historyCalendar')?.open;
    const records = this.getHistoryRecords(sortedHistory);
    this.analyticsContentEl.innerHTML = `<div class="insights-page progress-page">
      <h2 class="progress-title">Progress</h2>
      <div class="progress-switch" role="group" aria-label="Progress views">
        ${Object.entries(tabs).map(([key, label]) => `<button type="button" data-progress-tab="${key}" aria-controls="progress-${key}" aria-pressed="${key === tab}">${label}</button>`).join('')}
      </div>
      <section ${panel('history')}>${this.renderProgressHistory(sortedHistory, openState.totals, calendarOpen, records)}</section>
      <section ${panel('lifts')}>
        <h2 class="sr-only">Lift progress</h2>
        <label class="sr-only" for="progressExerciseSelect">Compare a lift</label>
        <select class="exercise-select" id="progressExerciseSelect">${names.map(name => `<option value="${this.escapeHtml(name)}" ${name === this.selectedProgressExercise ? 'selected' : ''}>${this.escapeHtml(name)}</option>`).join('')}</select>
        ${this.renderLiftProgress(exHistory, this.selectedProgressExercise)}
        <details id="liftTrendDetails" class="insight-details" ${openState.liftTrend ? 'open' : ''}><summary>Records, trend & recorded sets</summary>
          ${pr.maxWeight ? `<p>Best recorded weight: ${pr.maxWeight} lb · Estimated 1-rep max: ${pr.max1RM} lb</p>` : pr.bestReps ? `<p>Most bodyweight reps: ${pr.bestReps}</p>` : ''}
          ${this.generateSVGProgressionChart(exHistory, this.selectedProgressExercise)}
          <div class="progress-session-list">${[...exHistory].reverse().map(session => `<article class="insight-set-list"><h3>${this.progressDate(session.date, true)} · ${this.escapeHtml(session.dayTitle || 'Saved session')}${session.deload ? ' · Deload' : ''}</h3>${this.renderRecordedSets(session.sets)}</article>`).join('')}</div>
        </details>
      </section>
      <section ${panel('muscles')}>${this.renderMuscleProgress()}</section>
      ${reminderBanner}
    </div>`;
    const root = this.analyticsContentEl;
    root.querySelectorAll('[data-progress-tab]').forEach(button => button.addEventListener('click', () => {
      this.progressTab = button.dataset.progressTab;
      root.querySelectorAll('[data-progress-tab]').forEach(other => {
        const active = other === button;
        other.setAttribute('aria-pressed', String(active));
        root.querySelector('#progress-' + other.dataset.progressTab).hidden = !active;
      });
    }));
    root.querySelectorAll('[data-muscle-group]').forEach(button => button.addEventListener('click', () => {
      this.progressGroup = button.dataset.muscleGroup;
      root.querySelectorAll('[data-muscle-group]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      root.querySelectorAll('[data-region]').forEach(muscle => { muscle.hidden = muscle.dataset.region !== this.progressGroup; });
    }));
    this.bindHistoryControls(sortedHistory, records);
    if (openState.volume) root.querySelector('#weeklyVolumeDetails').open = true;
    document.getElementById('progressExerciseSelect')?.addEventListener('change', event => {
      this.selectedProgressExercise = event.target.value;
      this.renderAnalytics();
      document.getElementById('progressExerciseSelect')?.focus({ preventScroll: true });
    });
    root.querySelector?.('.analytics-backup-btn')?.addEventListener('click', () => this.exportData());
    this.analyticsContentEl.querySelectorAll('.chart-point-group').forEach(point => {
      const description = point.dataset.description || '';
      const showTip = () => {
        const tip = document.getElementById('chartTooltipBox');
        if (tip) tip.textContent = description;
      };
      point.addEventListener('click', showTip);
      point.addEventListener('mouseenter', showTip);
      point.addEventListener('focus', showTip);
      point.addEventListener('keydown', e => {
        if (e.key === 'Enter') showTip();
        if (e.key === ' ') e.preventDefault();
      });
      point.addEventListener('keyup', e => {
        if (e.key === ' ') showTip();
      });
    });
  },

  deleteWorkoutFromHistory(workoutId, { skipConfirm = false } = {}) {
    const target = this.history.find(h => h.id === workoutId);
    if (!target) return false;
    if (!skipConfirm && typeof this.showConfirmDialog === 'function') {
      const dateStr = new Date(target.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      this.showConfirmDialog({
        title: 'Delete workout?',
        message: `Remove "${target.dayTitle || 'Workout'}" from ${dateStr}? This updates your exercise baselines and cannot be undone.`,
        confirmLabel: 'Delete workout',
        cancelLabel: 'Keep workout',
        danger: true,
        onConfirm: () => this.deleteWorkoutFromHistory(workoutId, { skipConfirm: true })
      });
      return false;
    }

    const previousHistory = this.history;
    const previousWeights = this.lastWeights;
    const nextHistory = this.history.filter(h => h.id !== workoutId);
    const nextWeights = this.buildLastWeightsFromHistory(nextHistory);
    try {
      this.writeStorageTransaction(new Map([
        [this.storageKeys.history, JSON.stringify(nextHistory)],
        [this.storageKeys.lastWeights, JSON.stringify(nextWeights)]
      ]));
    } catch (_) {
      this.history = previousHistory;
      this.lastWeights = previousWeights;
      this.showToast('Could not delete this workout. Storage is unchanged.');
      return false;
    }
    this.history = nextHistory;
    this.lastWeights = nextWeights;
    if (this.session?.initialLogs && !this.hasSessionProgress(this.session) && Number.isInteger(this.activeDayIndex) && this.routine?.[this.activeDayIndex]) {
      try {
        this.session = this.initNewSession(this.activeDayIndex);
        this.saveCurrentSession();
      } catch (_) {}
    }
    this.showToast('Workout deleted from history.');
    if (this.activeView === 'analytics') this.renderAnalytics();
    return true;
  }
});
