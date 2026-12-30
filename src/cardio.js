// Off-day cardio (12-week conservative Jog/Walk ramp, brisk-walk fallback, and interval timer sheet).
(globalThis.WorkoutAppMixins ||= []).push({
  DEFAULT_CARDIO_STAGES: [
    { stage: 1, weeks: 'Weeks 1–2', jogSeconds: 30, walkSeconds: 120, reps: 8, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 30 },
    { stage: 2, weeks: 'Weeks 3–4', jogSeconds: 45, walkSeconds: 105, reps: 8, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 30 },
    { stage: 3, weeks: 'Weeks 5–6', jogSeconds: 60, walkSeconds: 90, reps: 8, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 30 },
    { stage: 4, weeks: 'Weeks 7–8', jogSeconds: 90, walkSeconds: 90, reps: 7, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 31 },
    { stage: 5, weeks: 'Weeks 9–10', jogSeconds: 120, walkSeconds: 90, reps: 6, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 31 },
    { stage: 6, weeks: 'Weeks 11–12', jogSeconds: 180, walkSeconds: 90, reps: 5, warmupSeconds: 300, cooldownSeconds: 300, totalMinutes: 32.5 }
  ],

  getCardioStages() {
    return typeof CARDIO_PROGRAM_STAGES !== 'undefined' && Array.isArray(CARDIO_PROGRAM_STAGES) && CARDIO_PROGRAM_STAGES.length
      ? CARDIO_PROGRAM_STAGES
      : this.DEFAULT_CARDIO_STAGES;
  },

  getCardioStage(stageNumber) {
    const stages = this.getCardioStages();
    const num = Math.max(1, Math.min(stages.length, parseInt(stageNumber, 10) || 1));
    return stages.find(s => s.stage === num) || stages[0];
  },

  isCardioDay(day = this.routine?.[this.activeDayIndex]) {
    return Boolean(day && (day.type === 'cardio' || day.cardioPlan));
  },

  isCardioSession(session = this.session) {
    return Boolean(session && (session.type === 'cardio' || session.cardio));
  },

  formatCardioClock(seconds) {
    const safe = Math.max(0, Math.round(Number(seconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  },

  formatCardioDuration(seconds) {
    const safe = Math.max(0, Math.round(Number(seconds) || 0));
    if (safe < 60) return `${safe} sec`;
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return secs === 0 ? `${mins} min` : `${mins}:${String(secs).padStart(2, '0')}`;
  },

  normalizeCardioSettings(raw) {
    const stages = this.getCardioStages();
    const stage = Math.max(1, Math.min(stages.length, parseInt(raw?.currentStage, 10) || 1));
    const sessionsAtStage = Number.isInteger(raw?.sessionsAtStage) && raw.sessionsAtStage >= 0 ? raw.sessionsAtStage : 0;
    return { currentStage: stage, sessionsAtStage };
  },

  loadCardioSettings(storage = localStorage) {
    const key = this.storageKeys?.cardioSettings || 'gym_cardio_settings_v1';
    try {
      const saved = storage?.getItem?.(key);
      if (saved) return this.normalizeCardioSettings(JSON.parse(saved));
    } catch (_) {}
    return { currentStage: 1, sessionsAtStage: 0 };
  },

  saveCardioSettings(settings = this.cardioSettings) {
    const key = this.storageKeys?.cardioSettings || 'gym_cardio_settings_v1';
    const normalized = this.normalizeCardioSettings(settings);
    this.cardioSettings = normalized;
    localStorage.setItem(key, JSON.stringify(normalized));
    return normalized;
  },

  createCardioState(day, stageNumber = this.cardioSettings?.currentStage || day?.defaultStage || 1) {
    const stageObj = this.getCardioStage(stageNumber);
    const briskMinutes = Number.isFinite(Number(day?.briskWalkMinutes)) && Number(day.briskWalkMinutes) >= 10
      ? Math.round(Number(day.briskWalkMinutes))
      : 30;
    return {
      mode: 'intervals',
      stage: stageObj.stage,
      warmup: { status: 'pending', seconds: stageObj.warmupSeconds || 300, completedAt: null },
      cooldown: { status: 'pending', seconds: stageObj.cooldownSeconds || 300, completedAt: null },
      briskWalk: { minutes: briskMinutes, status: 'pending', completedSeconds: 0, completedAt: null },
      intervals: Array.from({ length: stageObj.reps }, (_, idx) => ({
        rep: idx + 1,
        jogSeconds: stageObj.jogSeconds,
        walkSeconds: stageObj.walkSeconds,
        jogCompleted: false,
        walkCompleted: false,
        completed: false,
        completedAt: null
      }))
    };
  },

  initCardioSession(day) {
    const cardio = this.createCardioState(day);
    return {
      id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      dayId: day.id,
      dayTitle: day.title,
      type: 'cardio',
      startTime: null,
      lastInteractionAt: null,
      createdAt: new Date().toISOString(),
      logs: {},
      warmups: {},
      exerciseOrder: [],
      swaps: {},
      disabledSupersets: {},
      deload: false,
      cardio
    };
  },

  normalizeCardioSession(session, day) {
    if (!session) return session;
    session.type = 'cardio';
    session.logs ||= {};
    session.warmups ||= {};
    session.exerciseOrder ||= [];
    session.swaps ||= {};
    session.disabledSupersets ||= {};
    session.deload = false;
    const stageObj = this.getCardioStage(session.cardio?.stage || this.cardioSettings?.currentStage || day?.defaultStage || 1);
    const fresh = this.createCardioState(day, stageObj.stage);
    const c = session.cardio && typeof session.cardio === 'object' ? session.cardio : fresh;
    session.cardio = {
      mode: c.mode === 'brisk-walk' ? 'brisk-walk' : 'intervals',
      stage: stageObj.stage,
      warmup: {
        status: ['pending', 'completed', 'skipped'].includes(c.warmup?.status) ? c.warmup.status : 'pending',
        seconds: Number.isFinite(Number(c.warmup?.seconds)) && Number(c.warmup.seconds) > 0 ? Number(c.warmup.seconds) : fresh.warmup.seconds,
        completedAt: c.warmup?.completedAt || null
      },
      cooldown: {
        status: ['pending', 'completed', 'skipped'].includes(c.cooldown?.status) ? c.cooldown.status : 'pending',
        seconds: Number.isFinite(Number(c.cooldown?.seconds)) && Number(c.cooldown.seconds) > 0 ? Number(c.cooldown.seconds) : fresh.cooldown.seconds,
        completedAt: c.cooldown?.completedAt || null
      },
      briskWalk: {
        minutes: Math.max(10, Math.min(90, Math.round(Number(c.briskWalk?.minutes) || fresh.briskWalk.minutes))),
        status: ['pending', 'completed'].includes(c.briskWalk?.status) ? c.briskWalk.status : 'pending',
        completedSeconds: Math.max(0, Number(c.briskWalk?.completedSeconds) || 0),
        completedAt: c.briskWalk?.completedAt || null
      },
      intervals: Array.isArray(c.intervals) && c.intervals.length
        ? c.intervals.map((row, idx) => ({
            rep: idx + 1,
            jogSeconds: Number(row?.jogSeconds) > 0 ? Number(row.jogSeconds) : stageObj.jogSeconds,
            walkSeconds: Number(row?.walkSeconds) > 0 ? Number(row.walkSeconds) : stageObj.walkSeconds,
            jogCompleted: Boolean(row?.jogCompleted || row?.completed),
            walkCompleted: Boolean(row?.walkCompleted || row?.completed),
            completed: Boolean(row?.completed),
            completedAt: row?.completedAt || null
          }))
        : fresh.intervals
    };
    return session;
  },

  hasCardioSessionProgress(session = this.session) {
    const c = session?.cardio;
    if (!c) return false;
    return Boolean(
      session.startTime ||
      c.warmup?.status !== 'pending' ||
      c.cooldown?.status !== 'pending' ||
      c.briskWalk?.status !== 'pending' ||
      (Array.isArray(c.intervals) && c.intervals.some(r => r.jogCompleted || r.walkCompleted || r.completed))
    );
  },

  getCardioSessionCounts(session = this.session) {
    const c = session?.cardio;
    if (!c) {
      return {
        mode: 'intervals', total: 0, completed: 0, remaining: 0,
        completedReps: 0, totalReps: 0, warmupDone: false, cooldownDone: false,
        totalJogSeconds: 0, totalWalkSeconds: 0, hasAnyWork: false
      };
    }
    if (c.mode === 'brisk-walk') {
      const done = c.briskWalk?.status === 'completed';
      const walkSec = done ? (c.briskWalk.completedSeconds || c.briskWalk.minutes * 60) : 0;
      return {
        mode: 'brisk-walk',
        total: 1,
        completed: done ? 1 : 0,
        remaining: done ? 0 : 1,
        completedReps: 0,
        totalReps: 0,
        warmupDone: false,
        cooldownDone: false,
        totalJogSeconds: 0,
        totalWalkSeconds: walkSec,
        hasAnyWork: done
      };
    }
    const intervals = Array.isArray(c.intervals) ? c.intervals : [];
    const completedReps = intervals.filter(r => r.completed).length;
    const totalReps = intervals.length;
    const warmupDone = c.warmup?.status === 'completed';
    const cooldownDone = c.cooldown?.status === 'completed';
    const totalJogSeconds = intervals.reduce((sum, r) => sum + ((r.jogCompleted || r.completed) ? r.jogSeconds : 0), 0);
    const totalWalkSeconds = (warmupDone ? (c.warmup?.seconds || 300) : 0) +
      intervals.reduce((sum, r) => sum + ((r.walkCompleted || r.completed) ? r.walkSeconds : 0), 0) +
      (cooldownDone ? (c.cooldown?.seconds || 300) : 0);
    const hasAnyWork = completedReps > 0 || warmupDone || cooldownDone || intervals.some(r => r.jogCompleted);
    return {
      mode: 'intervals',
      total: totalReps,
      completed: completedReps,
      remaining: Math.max(0, totalReps - completedReps),
      completedReps,
      totalReps,
      warmupDone,
      cooldownDone,
      totalJogSeconds,
      totalWalkSeconds,
      hasAnyWork
    };
  },

  getNextCardioStep(session = this.session) {
    const c = session?.cardio;
    if (!c) return null;
    if (c.mode === 'brisk-walk') {
      if (c.briskWalk?.status === 'completed') return null;
      return { type: 'brisk-walk', seconds: (c.briskWalk?.minutes || 30) * 60 };
    }
    const intervals = c.intervals || [];
    const anyRepActivity = intervals.some(r => r.jogCompleted || r.walkCompleted || r.completed);
    if (c.warmup?.status === 'pending' && !anyRepActivity) {
      return { type: 'warmup', seconds: c.warmup.seconds || 300 };
    }
    const repIdx = intervals.findIndex(r => !r.completed);
    if (repIdx >= 0) {
      const row = intervals[repIdx];
      if (row.jogCompleted && !row.walkCompleted) {
        return { type: 'walk', repIdx, rep: row.rep, totalReps: intervals.length, seconds: row.walkSeconds, interval: row };
      }
      return { type: 'jog', repIdx, rep: row.rep, totalReps: intervals.length, seconds: row.jogSeconds, walkSeconds: row.walkSeconds, interval: row };
    }
    if (c.cooldown?.status === 'pending') {
      return { type: 'cooldown', seconds: c.cooldown.seconds || 300 };
    }
    return null;
  },

  isCardioTimerActiveForSession(sessionId = this.session?.id) {
    return Boolean(this.timer?.active && this.timer.cardio && (!sessionId || this.timer.cardio.sessionId === sessionId));
  },

  getCardioPhaseTitle(meta = this.timer?.cardio) {
    if (!meta) return 'Cardio';
    if (meta.phase === 'jog') return `Jog · Rep ${meta.repIdx + 1} of ${meta.totalReps}`;
    if (meta.phase === 'walk') return `Walk · Rep ${meta.repIdx + 1} of ${meta.totalReps}`;
    if (meta.phase === 'warmup') return 'Warm-up Walk';
    if (meta.phase === 'cooldown') return 'Cooldown Walk';
    if (meta.phase === 'brisk-walk') return 'Brisk Walk';
    return 'Cardio';
  },

  setCardioDefaultStage(stageNumber, { resetCount = true } = {}) {
    const stages = this.getCardioStages();
    const nextStage = Math.max(1, Math.min(stages.length, parseInt(stageNumber, 10) || 1));
    const current = this.cardioSettings || this.loadCardioSettings();
    const changed = current.currentStage !== nextStage;
    const nextSettings = {
      currentStage: nextStage,
      sessionsAtStage: changed && resetCount ? 0 : current.sessionsAtStage
    };
    const key = this.storageKeys?.cardioSettings || 'gym_cardio_settings_v1';
    const writes = new Map([[key, JSON.stringify(nextSettings)]]);
    let updatedSession = null;
    if (this.isCardioSession(this.session) && !this.hasCardioSessionProgress(this.session)) {
      const day = this.routine?.[this.activeDayIndex];
      updatedSession = JSON.parse(JSON.stringify(this.session));
      const mode = updatedSession.cardio?.mode || 'intervals';
      const briskMinutes = updatedSession.cardio?.briskWalk?.minutes;
      updatedSession.cardio = this.createCardioState(day, nextStage);
      updatedSession.cardio.mode = mode;
      if (briskMinutes) updatedSession.cardio.briskWalk.minutes = briskMinutes;
      updatedSession.updatedAt = new Date().toISOString();
      writes.set(this.getSessionKey(updatedSession.dayId), JSON.stringify(updatedSession));
    }
    try {
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.showToast('Could not save cardio stage. Storage unchanged.');
      return false;
    }
    this.cardioSettings = nextSettings;
    if (updatedSession) this.session = updatedSession;
    return true;
  },

  setCardioSessionStage(stageNumber) {
    if (!this.isCardioSession()) return false;
    const c = this.session.cardio;
    if (c.intervals.some(r => r.jogCompleted || r.walkCompleted || r.completed)) {
      this.showToast('Finish or start a new session in Overview before switching stages.');
      return false;
    }
    if (this.isCardioTimerActiveForSession()) this.stopTimer();
    const stageObj = this.getCardioStage(stageNumber);
    const nextSettings = {
      currentStage: stageObj.stage,
      sessionsAtStage: this.cardioSettings?.currentStage === stageObj.stage ? (this.cardioSettings.sessionsAtStage || 0) : 0
    };
    const beforeSettings = JSON.parse(JSON.stringify(this.cardioSettings || { currentStage: 1, sessionsAtStage: 0 }));
    const saved = this.saveSessionFlowChange(() => {
      const day = this.routine?.[this.activeDayIndex];
      const fresh = this.createCardioState(day, stageObj.stage);
      c.stage = stageObj.stage;
      c.intervals = fresh.intervals;
      if (c.warmup.status === 'pending') c.warmup.seconds = fresh.warmup.seconds;
      if (c.cooldown.status === 'pending') c.cooldown.seconds = fresh.cooldown.seconds;
    }, false);
    if (!saved) return false;
    try {
      this.saveCardioSettings(nextSettings);
    } catch (_) {
      this.cardioSettings = beforeSettings;
    }
    this.cardioReadyState = null;
    this.renderWorkout();
    this.showToast(`Set cardio plan to ${stageObj.weeks} (${this.formatCardioDuration(stageObj.jogSeconds)} jog / ${this.formatCardioDuration(stageObj.walkSeconds)} walk × ${stageObj.reps}).`);
    return true;
  },

  advanceCardioStage() {
    const current = this.cardioSettings?.currentStage || 1;
    const stages = this.getCardioStages();
    if (current >= stages.length) return false;
    const nextStage = this.getCardioStage(current + 1);
    if (!this.setCardioDefaultStage(nextStage.stage, { resetCount: true })) return false;
    this.showToast(`Advanced to ${nextStage.weeks} (${this.formatCardioDuration(nextStage.jogSeconds)} jog / ${this.formatCardioDuration(nextStage.walkSeconds)} walk × ${nextStage.reps}).`);
    if (this.activeView === 'workout') this.renderWorkout();
    if (this.activeView === 'routine') this.renderRoutineEditor();
    return true;
  },

  setCardioMode(mode) {
    if (!this.isCardioSession() || !['intervals', 'brisk-walk'].includes(mode)) return false;
    if (this.session.cardio.mode === mode) return true;
    if (this.isCardioTimerActiveForSession()) this.stopTimer();
    this.cardioReadyState = null;
    const started = this.hasCardioSessionProgress(this.session);
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.mode = mode;
    }, started)) return false;
    this.renderWorkout();
    return true;
  },

  adjustBriskWalkMinutes(delta) {
    if (!this.isCardioSession()) return false;
    const current = this.session.cardio.briskWalk.minutes || 30;
    const next = Math.max(10, Math.min(90, current + delta));
    if (next === current) return false;
    const started = this.hasCardioSessionProgress(this.session);
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.briskWalk.minutes = next;
    }, started)) return false;
    this.renderWorkout();
    return true;
  },

  skipCardioWarmup() {
    if (!this.isCardioSession()) return false;
    if (this.isCardioTimerActiveForSession() && this.timer.cardio.phase === 'warmup') this.stopTimer();
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.warmup.status = 'skipped';
      this.session.cardio.warmup.completedAt = null;
    }, false)) return false;
    this.renderWorkout();
    return true;
  },

  restoreCardioWarmup() {
    if (!this.isCardioSession()) return false;
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.warmup.status = 'pending';
      this.session.cardio.warmup.completedAt = null;
    }, false)) return false;
    this.renderWorkout();
    return true;
  },

  skipCardioCooldown() {
    if (!this.isCardioSession()) return false;
    if (this.isCardioTimerActiveForSession() && this.timer.cardio.phase === 'cooldown') this.stopTimer();
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.cooldown.status = 'skipped';
      this.session.cardio.cooldown.completedAt = null;
    }, false)) return false;
    this.renderWorkout();
    return true;
  },

  restoreCardioCooldown() {
    if (!this.isCardioSession()) return false;
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      this.session.cardio.cooldown.status = 'pending';
      this.session.cardio.cooldown.completedAt = null;
    }, false)) return false;
    this.renderWorkout();
    return true;
  },

  markCardioRepComplete(repIdx) {
    if (!this.isCardioSession()) return false;
    const row = this.session.cardio.intervals?.[repIdx];
    if (!row) return false;
    if (this.isCardioTimerActiveForSession() && this.timer.cardio.repIdx === repIdx && ['jog', 'walk'].includes(this.timer.cardio.phase)) {
      this.stopTimer();
    }
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      row.jogCompleted = true;
      row.walkCompleted = true;
      row.completed = true;
      row.completedAt = new Date().toISOString();
    }, true)) return false;
    this.renderWorkout();
    return true;
  },

  undoCardioStep(type, repIdx = -1) {
    if (!this.isCardioSession()) return false;
    const c = this.session.cardio;
    if (this.isCardioTimerActiveForSession()) {
      const m = this.timer.cardio;
      if ((type === 'rep' && ['jog', 'walk'].includes(m.phase) && m.repIdx === repIdx) || m.phase === type) {
        this.stopTimer();
      }
    }
    this.cardioReadyState = null;
    if (!this.saveSessionFlowChange(() => {
      if (type === 'warmup') {
        c.warmup.status = 'pending';
        c.warmup.completedAt = null;
      } else if (type === 'cooldown') {
        c.cooldown.status = 'pending';
        c.cooldown.completedAt = null;
      } else if (type === 'brisk-walk') {
        c.briskWalk.status = 'pending';
        c.briskWalk.completedSeconds = 0;
        c.briskWalk.completedAt = null;
      } else if (type === 'rep' && c.intervals[repIdx]) {
        c.intervals[repIdx].jogCompleted = false;
        c.intervals[repIdx].walkCompleted = false;
        c.intervals[repIdx].completed = false;
        c.intervals[repIdx].completedAt = null;
      }
    }, false)) return false;
    this.renderWorkout();
    return true;
  },

  startCardioTimer(phase, repIdx = 0) {
    if (!this.isCardioSession()) return false;
    const c = this.session.cardio;
    let duration = 0;
    let meta = null;
    if (phase === 'jog' || phase === 'walk') {
      const row = c.intervals?.[repIdx];
      if (!row) return false;
      duration = phase === 'jog' ? row.jogSeconds : row.walkSeconds;
      meta = {
        kind: 'cardio',
        sessionId: this.session.id,
        dayId: this.session.dayId,
        phase,
        repIdx,
        totalReps: c.intervals.length,
        jogSeconds: row.jogSeconds,
        walkSeconds: row.walkSeconds,
        paused: false,
        pausedRemaining: 0
      };
    } else if (phase === 'warmup') {
      duration = c.warmup.seconds || 300;
      meta = {
        kind: 'cardio',
        sessionId: this.session.id,
        dayId: this.session.dayId,
        phase: 'warmup',
        repIdx: -1,
        totalReps: c.intervals.length,
        jogSeconds: 0,
        walkSeconds: duration,
        paused: false,
        pausedRemaining: 0
      };
    } else if (phase === 'cooldown') {
      duration = c.cooldown.seconds || 300;
      meta = {
        kind: 'cardio',
        sessionId: this.session.id,
        dayId: this.session.dayId,
        phase: 'cooldown',
        repIdx: -1,
        totalReps: c.intervals.length,
        jogSeconds: 0,
        walkSeconds: duration,
        paused: false,
        pausedRemaining: 0
      };
    } else if (phase === 'brisk-walk') {
      duration = (c.briskWalk.minutes || 30) * 60;
      meta = {
        kind: 'cardio',
        sessionId: this.session.id,
        dayId: this.session.dayId,
        phase: 'brisk-walk',
        repIdx: -1,
        totalReps: 1,
        jogSeconds: 0,
        walkSeconds: duration,
        paused: false,
        pausedRemaining: 0
      };
    } else {
      return false;
    }

    if (!this.saveSessionFlowChange(() => {
      if (phase === 'jog' && c.warmup.status === 'pending' && !c.intervals.some(r => r.jogCompleted || r.completed)) {
        // Jumping straight into Rep 1 skips unstarted warm-up cleanly.
        c.warmup.status = 'skipped';
      }
    }, true)) return false;

    this.cardioReadyState = null;
    this.triggerHaptic([40]);
    this._pendingCardioMeta = meta;
    this._pendingTimerSource = { type: 'cardio', phase, repIdx };
    this.startTimer(duration, 0);
    this.renderWorkout();
    this.showRestView?.();
    return true;
  },

  togglePauseCardioTimer() {
    if (!this.timer?.active || !this.timer.cardio) return false;
    const meta = this.timer.cardio;
    if (!meta.paused) {
      const remaining = Math.max(1, Math.ceil((this.timer.targetEndTime - Date.now()) / 1000));
      if (this.timer.intervalId) {
        clearInterval(this.timer.intervalId);
        this.timer.intervalId = null;
      }
      meta.paused = true;
      meta.pausedRemaining = remaining;
      this.timer.remaining = remaining;
      localStorage.setItem('gym_timer_meta_v1', JSON.stringify(meta));
      this.updateTimerUI();
      this.announceCardioSheet('Timer paused.');
      return true;
    }
    const remaining = Math.max(1, meta.pausedRemaining || this.timer.remaining || 1);
    const now = Date.now();
    meta.paused = false;
    meta.pausedRemaining = 0;
    this.timer.targetEndTime = now + remaining * 1000;
    this.timer.startedAt = this.timer.targetEndTime - this.timer.totalDuration * 1000;
    this.timer.remaining = remaining;
    localStorage.setItem(this.storageKeys.timerTargetEnd, String(this.timer.targetEndTime));
    localStorage.setItem('gym_timer_started_at_v1', String(this.timer.startedAt));
    localStorage.setItem('gym_timer_meta_v1', JSON.stringify(meta));
    this.primeAudioContext?.();
    this.requestWakeLock?.();
    this.timer.intervalId = setInterval(() => this.tickTimer(), 1000);
    this.updateTimerUI();
    this.announceCardioSheet('Timer resumed.');
    return true;
  },

  finishCardioPhaseEarly() {
    if (!this.timer?.active || !this.timer.cardio) return false;
    return this.onCardioTimerFinished({ early: true });
  },

  playCardioPhaseChime(nextPhase = 'walk') {
    if (nextPhase === 'walk') {
      // Pleasant descending two-tone cue signaling jog complete -> switch to recovery walk.
      this.triggerHaptic([180, 90, 260]);
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          if (!this.audioCtx) this.audioCtx = new AudioContextClass();
          if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
          const ctx = this.audioCtx;
          const playTone = (freq, start, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
            gain.gain.setValueAtTime(0.45, ctx.currentTime + start);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + start);
            osc.stop(ctx.currentTime + start + duration);
          };
          playTone(880, 0, 0.22);      // A5
          playTone(587.33, 0.24, 0.4); // D5
        }
      } catch (e) {
        console.warn('Cardio transition chime error:', e);
      }
      this.triggerTimerNotification?.('Jog Complete — Walk Now', 'Switch to an easy recovery walk.');
      return;
    }
    this.playTimerAlarm?.();
  },

  announceCardioSheet(message) {
    const view = typeof document !== 'undefined' && document.getElementById?.('restView');
    if (view?.open) {
      const region = view.querySelector('#cardioSheetAnnouncer');
      if (region) {
        region.textContent = '';
        region.textContent = message;
        return;
      }
    }
    this.announceStatus?.(message, 'assertive');
  },

  resolveCardioTargetSession(meta) {
    if (!meta?.dayId) return null;
    if (this.session?.dayId === meta.dayId && this.isCardioSession(this.session)) {
      if (!meta.sessionId || this.session.id === meta.sessionId) return { session: this.session, active: true };
    }
    try {
      const raw = localStorage.getItem(this.getSessionKey(meta.dayId));
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && this.isCardioSession(parsed) && (!meta.sessionId || parsed.id === meta.sessionId)) {
        return { session: parsed, active: false };
      }
    } catch (_) {}
    return null;
  },

  persistCardioTargetSession(target, mutate) {
    if (!target?.session) return false;
    if (target.active) {
      return this.saveSessionFlowChange(mutate, true);
    }
    try {
      mutate();
      target.session.startTime ||= new Date().toISOString();
      target.session.lastInteractionAt = new Date().toISOString();
      target.session.updatedAt = new Date().toISOString();
      localStorage.setItem(this.getSessionKey(target.session.dayId), JSON.stringify(target.session));
      return true;
    } catch (_) {
      return false;
    }
  },

  onCardioTimerFinished({ early = false, elapsedMs = 0 } = {}) {
    const meta = this.timer?.cardio ? { ...this.timer.cardio } : null;
    if (!meta) return false;
    const view = typeof document !== 'undefined' && document.getElementById?.('restView');
    const wasSheetOpen = Boolean(view?.open);
    const target = this.resolveCardioTargetSession(meta);
    const nowIso = new Date().toISOString();

    if (meta.phase === 'jog') {
      const walkTotal = Math.max(1, Number(meta.walkSeconds) || 120);
      const overflowSec = early ? 0 : Math.max(0, Math.floor(elapsedMs / 1000));
      const walkRemaining = walkTotal - overflowSec;

      if (target) {
        this.persistCardioTargetSession(target, () => {
          const row = target.session.cardio.intervals?.[meta.repIdx];
          if (row) {
            row.jogCompleted = true;
            if (walkRemaining <= 0) {
              row.walkCompleted = true;
              row.completed = true;
              row.completedAt = nowIso;
            }
          }
        });
      }

      if (walkRemaining > 0) {
        // Automatically transition from Jog -> Walk!
        const nextMeta = { ...meta, phase: 'walk', paused: false, pausedRemaining: 0 };
        this._pendingCardioMeta = nextMeta;
        this._pendingTimerSource = { type: 'cardio', phase: 'walk', repIdx: meta.repIdx };
        this.startTimer(walkTotal, 0, { remainingOverride: walkRemaining, keepSheetOpen: wasSheetOpen });
        if (!early) this.playCardioPhaseChime('walk');
        else this.triggerHaptic([60]);
        if (target?.active && this.activeView === 'workout') this.renderWorkout();
        if (wasSheetOpen) {
          this.showRestView?.();
          this.announceCardioSheet(`Jog ${meta.repIdx + 1} complete. Walk for ${this.formatCardioDuration(walkTotal)}.`);
        } else {
          this.showRestCompleteBanner?.(`Jog ${meta.repIdx + 1} done — walk for ${this.formatCardioDuration(walkTotal)}`);
        }
        return true;
      }

      // Both jog and walk elapsed while backgrounded.
      this.stopTimer(true, { keepSheetOpen: wasSheetOpen });
      if (!early) this.playTimerAlarm?.();
      this.cardioReadyState = {
        completedPhase: 'walk',
        repIdx: meta.repIdx,
        totalReps: meta.totalReps,
        dayId: meta.dayId,
        sessionId: meta.sessionId
      };
      if (target?.active && this.activeView === 'workout') this.renderWorkout();
      if (wasSheetOpen && target?.active) {
        this.showRestView?.();
      } else {
        const nextLabel = meta.repIdx + 1 < meta.totalReps
          ? `Rep ${meta.repIdx + 1} complete — tap to start Rep ${meta.repIdx + 2} of ${meta.totalReps}`
          : `All ${meta.totalReps} reps complete!`;
        this.showRestCompleteBanner?.(nextLabel);
      }
      return true;
    }

    // Completing Walk, Warm-up, Cooldown, or Brisk Walk — ALWAYS stop & wait for user tap!
    if (target) {
      this.persistCardioTargetSession(target, () => {
        const c = target.session.cardio;
        if (meta.phase === 'walk' && c.intervals?.[meta.repIdx]) {
          c.intervals[meta.repIdx].jogCompleted = true;
          c.intervals[meta.repIdx].walkCompleted = true;
          c.intervals[meta.repIdx].completed = true;
          c.intervals[meta.repIdx].completedAt = nowIso;
        } else if (meta.phase === 'warmup') {
          c.warmup.status = 'completed';
          c.warmup.completedAt = nowIso;
        } else if (meta.phase === 'cooldown') {
          c.cooldown.status = 'completed';
          c.cooldown.completedAt = nowIso;
        } else if (meta.phase === 'brisk-walk') {
          c.briskWalk.status = 'completed';
          c.briskWalk.completedSeconds = (c.briskWalk.minutes || 30) * 60;
          c.briskWalk.completedAt = nowIso;
        }
      });
    }

    this.stopTimer(true, { keepSheetOpen: wasSheetOpen });
    if (!early) this.playTimerAlarm?.();
    else this.triggerHaptic([60]);

    this.cardioReadyState = {
      completedPhase: meta.phase,
      repIdx: meta.repIdx,
      totalReps: meta.totalReps,
      dayId: meta.dayId,
      sessionId: meta.sessionId
    };

    if (target?.active && this.activeView === 'workout') this.renderWorkout();

    const bannerText = meta.phase === 'walk'
      ? (meta.repIdx + 1 < meta.totalReps
          ? `Walk done — tap to start Rep ${meta.repIdx + 2} of ${meta.totalReps}`
          : `All ${meta.totalReps} reps complete!`)
      : meta.phase === 'warmup'
        ? 'Warm-up complete — tap to start Rep 1'
        : meta.phase === 'cooldown'
          ? 'Cooldown complete — ready to finish!'
          : 'Brisk walk complete — ready to finish!';

    if (wasSheetOpen && target?.active) {
      this.showRestView?.();
      this.announceCardioSheet(bannerText);
    } else {
      this.showRestCompleteBanner?.(bannerText);
    }
    return true;
  },

  renderCardioTimerSheet(view) {
    const e = value => this.escapeHtml(String(value ?? ''));
    const active = this.timer?.active && this.timer.cardio;
    const ready = !active && this.cardioReadyState && this.isCardioSession() && this.cardioReadyState.sessionId === this.session.id;

    if (!active && !ready) return false;

    if (active) {
      const meta = this.timer.cardio;
      const heading = this.getCardioPhaseTitle(meta);
      const isJog = meta.phase === 'jog';
      const isWalk = meta.phase === 'walk';
      const isWarmup = meta.phase === 'warmup';
      const isCooldown = meta.phase === 'cooldown';
      const isBrisk = meta.phase === 'brisk-walk';
      const ringTheme = isJog ? 'cardio-ring-jog' : isWarmup ? 'cardio-ring-warmup' : 'cardio-ring-walk';
      const subtitle = meta.paused
        ? 'Paused — tap Resume when ready'
        : isJog
          ? 'Easy conversational pace — not a sprint'
          : isWalk
            ? `Recovery walk · Rep ${meta.repIdx + 1} of ${meta.totalReps}`
            : isWarmup
              ? 'Brisk warm-up walk to loosen up'
              : isCooldown
                ? 'Easy cooldown walk to bring heart rate down'
                : 'Steady brisk walk (sore-legs swap)';
      const addDelta = isJog ? 15 : 30;
      const endLabel = isJog ? 'Start walk now' : isWalk ? 'Finish walk' : 'Complete walk';
      const upNextHtml = isJog
        ? `<small>AUTO-STARTS NEXT</small><h2>Walk · ${e(this.formatCardioDuration(meta.walkSeconds))}</h2><p>Recovery walk starts automatically when this jog ends.</p>`
        : isWalk
          ? (meta.repIdx + 1 < meta.totalReps
              ? `<small>UP NEXT · WAITS FOR YOUR TAP</small><h2>Jog · Rep ${meta.repIdx + 2} of ${meta.totalReps}</h2><p>${e(this.formatCardioDuration(meta.jogSeconds))} easy jog · Tap Start when you’re ready</p>`
              : `<small>UP NEXT</small><h2>5 min Cooldown Walk</h2><p>All ${meta.totalReps} reps will be complete.</p>`)
          : isWarmup
            ? `<small>UP NEXT · WAITS FOR YOUR TAP</small><h2>Jog · Rep 1 of ${meta.totalReps}</h2><p>Tap Start Jog once your warm-up finishes.</p>`
            : `<small>UP NEXT</small><h2>Review & finish</h2><p>Log this cardio session to Progress.</p>`;

      view.innerHTML = `<div class="modal-content cardio-sheet ${ringTheme}">
        <div class="rest-heading"><h2 id="restHeading">${e(heading)}</h2><button type="button" aria-label="Minimize cardio timer" class="rest-hide">⌄</button></div>
        <div class="rest-ring"><div><strong role="timer" aria-live="off"></strong><small></small></div></div>
        <div class="rest-controls">
          <button type="button" id="cardioPauseBtn">${meta.paused ? 'Resume' : 'Pause'}</button>
          <button type="button" data-delta="${addDelta}">+${addDelta} sec</button>
          <button type="button" id="cardioEndPhaseBtn">${e(endLabel)}</button>
        </div>
        <p class="rest-status" id="cardioTimerStatus">${e(subtitle)}</p>
        <div class="rest-next">${upNextHtml}</div>
        <button type="button" class="secondary-btn rest-hide cardio-sheet-min-btn">Minimize timer</button>
        <div id="cardioSheetAnnouncer" class="sr-only" role="status" aria-live="assertive" aria-atomic="true"></div>
      </div>`;

      view.onclick = event => {
        const btn = event.target.closest('button');
        if (!btn) return;
        if (btn.id === 'cardioPauseBtn') this.togglePauseCardioTimer();
        else if (btn.dataset.delta) this.adjustTimer(Number(btn.dataset.delta));
        else if (btn.id === 'cardioEndPhaseBtn') this.finishCardioPhaseEarly();
        else if (btn.matches('.rest-hide')) view.close();
      };
      this.openModal(view);
      this.updateRestView();
      return true;
    }

    // Ready state after Walk / Warm-up / Cooldown / Brisk Walk finishes — waits for user tap!
    const next = this.getNextCardioStep();
    const counts = this.getCardioSessionCounts();
    const doneTitle = this.cardioReadyState.completedPhase === 'walk'
      ? `Rep ${this.cardioReadyState.repIdx + 1} of ${this.cardioReadyState.totalReps} logged ✓`
      : this.cardioReadyState.completedPhase === 'warmup'
        ? 'Warm-up complete ✓'
        : this.cardioReadyState.completedPhase === 'cooldown'
          ? 'Cooldown complete ✓'
          : 'Brisk walk complete ✓';

    const actionHtml = next?.type === 'jog'
      ? `<div class="cardio-ready-next">
           <small>READY WHEN YOU ARE</small>
           <h3>Rep ${next.rep} of ${next.totalReps}</h3>
           <p>${e(this.formatCardioDuration(next.seconds))} easy jog → auto ${e(this.formatCardioDuration(next.walkSeconds))} walk</p>
         </div>
         <button type="button" class="primary-btn cardio-ready-start-btn" data-phase="jog" data-repidx="${next.repIdx}" autofocus>Start Jog · Rep ${next.rep} of ${next.totalReps} (${e(this.formatCardioClock(next.seconds))})</button>`
      : next?.type === 'cooldown'
        ? `<div class="cardio-ready-next">
             <small>ALL ${counts.totalReps} REPS COMPLETE</small>
             <h3>Optional 5:00 Cooldown Walk</h3>
             <p>${e(this.formatCardioClock(counts.totalJogSeconds))} jogged · ${e(this.formatCardioClock(counts.totalWalkSeconds))} walked so far</p>
           </div>
           <button type="button" class="primary-btn cardio-ready-start-btn" data-phase="cooldown" autofocus>Start 5:00 Cooldown Walk</button>
           <button type="button" class="secondary-btn cardio-ready-finish-btn">Skip cooldown & finish</button>`
        : `<div class="cardio-ready-next">
             <small>SESSION COMPLETE</small>
             <h3>Ready to save</h3>
             <p>${counts.mode === 'brisk-walk' ? `${this.session.cardio.briskWalk.minutes} min brisk walk completed` : `${counts.completedReps}/${counts.totalReps} reps · ${e(this.formatCardioClock(counts.totalJogSeconds))} jogged · ${e(this.formatCardioClock(counts.totalWalkSeconds))} walked`}</p>
           </div>
           <button type="button" class="primary-btn cardio-ready-finish-btn" autofocus>Review & finish workout</button>`;

    view.innerHTML = `<div class="modal-content cardio-sheet cardio-sheet-ready">
      <div class="rest-heading"><h2 id="restHeading">${e(doneTitle)}</h2><button type="button" aria-label="Close timer sheet" class="rest-hide">×</button></div>
      <div class="cardio-ready-badge" aria-hidden="true">✓</div>
      ${actionHtml}
      <button type="button" class="secondary-btn rest-hide cardio-sheet-min-btn">Back to workout</button>
      <div id="cardioSheetAnnouncer" class="sr-only" role="status" aria-live="assertive" aria-atomic="true"></div>
    </div>`;

    view.onclick = event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.matches('.cardio-ready-start-btn')) {
        const phase = btn.dataset.phase;
        const repIdx = Number(btn.dataset.repidx || 0);
        this.startCardioTimer(phase, repIdx);
      } else if (btn.matches('.cardio-ready-finish-btn')) {
        this.cardioReadyState = null;
        view.close();
        this.showWorkoutSummary();
      } else if (btn.matches('.rest-hide')) {
        this.cardioReadyState = null;
        view.close();
      }
    };
    this.openModal(view);
    return true;
  },

  renderCardioWorkout() {
    const day = this.routine?.[this.activeDayIndex];
    if (!day || !this.isCardioDay(day)) return;
    this.normalizeCardioSession(this.session, day);
    const e = value => this.escapeHtml(String(value ?? ''));
    const c = this.session.cardio;
    const stages = this.getCardioStages();
    const stageObj = this.getCardioStage(c.stage);
    const counts = this.getCardioSessionCounts();
    const next = this.getNextCardioStep();
    const resume = this.getSessionResumeInfo();
    const elapsedText = this.session?.startTime ? this.formatElapsedDuration(this.session.startTime) : '';
    const overviewOpen = this.sessionInfoEl?.querySelector?.('.workout-overview')?.open || false;
    const activeTimer = this.isCardioTimerActiveForSession();
    const hasIntervalProgress = c.intervals.some(r => r.jogCompleted || r.walkCompleted || r.completed);
    const cardioSettings = this.cardioSettings || this.loadCardioSettings();
    const readyToAdvance = c.mode === 'intervals' &&
      cardioSettings.currentStage === stageObj.stage &&
      cardioSettings.sessionsAtStage >= 4 &&
      stageObj.stage < stages.length &&
      !hasIntervalProgress;
    const nextStageObj = readyToAdvance ? this.getCardioStage(stageObj.stage + 1) : null;

    // 1. Session progress bar + Overview drawer
    if (this.sessionInfoEl) {
      const progressLabel = c.mode === 'brisk-walk'
        ? (counts.completed ? 'Brisk walk done' : `${c.briskWalk.minutes} min brisk walk`)
        : `<strong>${counts.completedReps} / ${counts.totalReps}</strong> reps`;
      const progressMax = Math.max(1, counts.total);
      const progressPct = counts.total ? (counts.completed / counts.total) * 100 : 0;

      this.sessionInfoEl.innerHTML = `<details class="workout-overview" ${overviewOpen ? 'open' : ''}>
        <summary>
          <span class="session-summary-line">
            <span class="session-completion">${progressLabel} <span id="sessionElapsed" class="session-elapsed" ${elapsedText ? '' : 'hidden'}>${e(elapsedText)}</span></span>
            <span class="session-overview-label">Overview</span>
          </span>
          <span class="workout-progress-track" role="progressbar" aria-label="Cardio progress" aria-valuemin="0" aria-valuemax="${progressMax}" aria-valuenow="${counts.completed}">
            <span class="workout-progress-fill" style="width:${progressPct}%"></span>
          </span>
        </summary>
        <div class="session-detail-summary">${c.mode === 'brisk-walk' ? `Sore-legs substitute · ${c.briskWalk.minutes} min brisk walk` : `${e(stageObj.weeks)} · ${e(this.formatCardioDuration(stageObj.jogSeconds))} jog / ${e(this.formatCardioDuration(stageObj.walkSeconds))} walk × ${stageObj.reps} · ~${stageObj.totalMinutes} min total`}</div>
        ${resume.inProgress ? `<div class="session-resume-info">In progress${resume.date ? ` · Started ${e(new Date(resume.date).toLocaleString())}` : ''}<button type="button" class="secondary-btn start-new-session-btn">Start new workout</button></div>` : ''}
        ${resume.savedDraftId ? '<button type="button" class="secondary-btn restore-draft-btn">Restore previous draft</button>' : ''}
        <div class="cardio-plan-table-wrap">
          <table class="cardio-plan-table">
            <caption>12-Week Jog/Walk Progression (5 min warm-up + 5 min cooldown)</caption>
            <thead><tr><th scope="col">Weeks</th><th scope="col">Jog</th><th scope="col">Walk</th><th scope="col">Reps</th><th scope="col">Total</th></tr></thead>
            <tbody>
              ${stages.map(s => `<tr class="${s.stage === stageObj.stage ? 'current-stage' : ''}">
                <th scope="row">${e(s.weeks)}</th>
                <td>${e(this.formatCardioDuration(s.jogSeconds))}</td>
                <td>${e(this.formatCardioDuration(s.walkSeconds))}</td>
                <td>${s.reps}×</td>
                <td>${s.totalMinutes}m</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </details>`;
    }

    // 2. Sequence strip for Jog/Walk mode
    const buildSequenceStrip = () => {
      const marks = [];
      const wuState = c.warmup.status === 'completed' ? 'done' : c.warmup.status === 'skipped' ? 'skipped' : next?.type === 'warmup' ? 'now' : '';
      marks.push(`<span class="${wuState}" ${wuState === 'now' ? 'aria-current="step"' : ''}>${c.warmup.status === 'completed' ? '✓' : c.warmup.status === 'skipped' ? '–' : ''}WU</span>`);
      c.intervals.forEach((row, idx) => {
        const isNow = (next?.type === 'jog' || next?.type === 'walk') && next.repIdx === idx;
        const state = row.completed ? 'done' : isNow ? 'now' : '';
        marks.push(`<span class="${state}" ${isNow ? 'aria-current="step"' : ''}>${row.completed ? '✓' : ''}${row.rep}</span>`);
      });
      const cdState = c.cooldown.status === 'completed' ? 'done' : c.cooldown.status === 'skipped' ? 'skipped' : next?.type === 'cooldown' ? 'now' : '';
      marks.push(`<span class="${cdState}" ${cdState === 'now' ? 'aria-current="step"' : ''}>${c.cooldown.status === 'completed' ? '✓' : c.cooldown.status === 'skipped' ? '–' : ''}CD</span>`);
      const stripLabel = !next
        ? 'All steps complete'
        : next.type === 'warmup'
          ? 'Warm-up walk'
          : next.type === 'cooldown'
            ? 'Cooldown walk'
            : `Rep ${next.rep} of ${next.totalReps}`;
      const stripWarming = next?.type === 'warmup' || next?.type === 'cooldown';
      return `<div class="set-sequence cardio-sequence ${stripWarming ? 'warming' : ''}">
        <div><strong>${e(stripLabel)}</strong><small>${e(this.formatCardioDuration(stageObj.jogSeconds))} jog · ${e(this.formatCardioDuration(stageObj.walkSeconds))} walk</small></div>
        <div class="sequence-marks">${marks.join('')}</div>
      </div>`;
    };

    // 3. Active timer banner (if user minimized the timer sheet)
    const activeTimerBanner = activeTimer
      ? `<aside class="cardio-running-banner" aria-label="Active cardio timer">
           <div><strong>${e(this.getCardioPhaseTitle())}</strong><span>${this.timer.cardio.paused ? 'Paused' : 'Timer running'} · ${e(this.formatCardioClock(this.timer.remaining))}</span></div>
           <button type="button" class="primary-btn cardio-open-sheet-btn">Open timer</button>
         </aside>`
      : '';

    // 4. Main focused cardio card
    const modeSwitchHtml = `<div class="cardio-mode-switch" role="group" aria-label="Cardio session mode">
      <button type="button" data-cardio-mode="intervals" aria-pressed="${c.mode === 'intervals'}">Jog / Walk</button>
      <button type="button" data-cardio-mode="brisk-walk" aria-pressed="${c.mode === 'brisk-walk'}">Brisk Walk (Sore legs)</button>
    </div>`;

    let bodyHtml = '';
    if (c.mode === 'brisk-walk') {
      const done = c.briskWalk.status === 'completed';
      bodyHtml = `
        <div class="cardio-hero-card">
          <div class="focus-card-eyebrow">SORE-LEGS SUBSTITUTE · LOW IMPACT</div>
          <h2 class="exercise-name">Brisk Walk</h2>
          <p class="focus-prescription">Keep moving without impact when legs are heavy from lifting.</p>
          <div class="cardio-brisk-stepper">
            <span id="briskDurationLabel">Duration</span>
            <div class="stepper-wrap" role="group" aria-labelledby="briskDurationLabel">
              <button type="button" class="cardio-brisk-delta" data-delta="-5" aria-label="Decrease walk duration by 5 minutes" ${done || c.briskWalk.minutes <= 10 ? 'disabled' : ''}>−</button>
              <div class="cardio-brisk-val">${c.briskWalk.minutes} min</div>
              <button type="button" class="cardio-brisk-delta" data-delta="5" aria-label="Increase walk duration by 5 minutes" ${done || c.briskWalk.minutes >= 90 ? 'disabled' : ''}>+</button>
            </div>
          </div>
          ${done
            ? `<div class="cardio-complete-callout"><strong>✓ ${c.briskWalk.minutes}-minute brisk walk complete</strong><button type="button" class="primary-btn review-finish-btn">Review & finish</button><button type="button" class="secondary-btn cardio-undo-btn" data-type="brisk-walk">Undo walk</button></div>`
            : `<button type="button" class="primary-btn cardio-start-btn" data-phase="brisk-walk">Start ${c.briskWalk.minutes}:00 Brisk Walk</button>`}
        </div>`;
    } else {
      const stageSelectHtml = `<div class="cardio-stage-row">
        <label for="cardioStageSelect">Program stage</label>
        <select id="cardioStageSelect" class="cardio-stage-select" ${hasIntervalProgress ? 'disabled' : ''}>
          ${stages.map(s => `<option value="${s.stage}" ${s.stage === stageObj.stage ? 'selected' : ''}>${e(s.weeks)} · ${e(this.formatCardioDuration(s.jogSeconds))} jog / ${e(this.formatCardioDuration(s.walkSeconds))} walk × ${s.reps}</option>`).join('')}
        </select>
        ${hasIntervalProgress ? '<small class="cardio-stage-hint">Stage locked while reps are logged. Use Overview → Start new workout to switch.</small>' : `<small class="cardio-stage-hint">Completed ${cardioSettings.currentStage === stageObj.stage ? cardioSettings.sessionsAtStage : 0} of 4 target sessions at ${e(stageObj.weeks)}. Repeat a stage anytime.</small>`}
      </div>`;

      const advanceCallout = readyToAdvance && nextStageObj
        ? `<div class="progression-callout cardio-advance-callout">
             <span><strong>Ready for ${e(nextStageObj.weeks)}</strong> — you’ve finished ${cardioSettings.sessionsAtStage} sessions at ${e(stageObj.weeks)} (${e(this.formatCardioDuration(nextStageObj.jogSeconds))} jog / ${e(this.formatCardioDuration(nextStageObj.walkSeconds))} walk × ${nextStageObj.reps}).</span>
             <button type="button" class="bump-weight-btn cardio-advance-btn">Advance to ${e(nextStageObj.weeks)}</button>
           </div>`
        : '';

      let focusedActionHtml = '';
      if (!next) {
        focusedActionHtml = `<div class="cardio-complete-callout">
          <strong>All ${counts.totalReps} reps complete</strong>
          <p>${e(this.formatCardioClock(counts.totalJogSeconds))} jogged · ${e(this.formatCardioClock(counts.totalWalkSeconds))} walked${counts.warmupDone ? ' · Warm-up ✓' : ''}${counts.cooldownDone ? ' · Cooldown ✓' : ''}</p>
          <button type="button" class="primary-btn review-finish-btn">Review & finish</button>
        </div>`;
      } else if (next.type === 'warmup') {
        focusedActionHtml = `<div class="cardio-step-panel warming">
          <div class="cardio-step-meta"><strong>Warm-up · ${e(this.formatCardioClock(next.seconds))} brisk walk</strong><span>Recommended before Rep 1</span></div>
          <button type="button" class="primary-btn cardio-start-btn cardio-warmup-btn" data-phase="warmup">Start ${e(this.formatCardioClock(next.seconds))} Warm-up Walk</button>
          <div class="cardio-step-secondary">
            <button type="button" class="secondary-btn cardio-skip-warmup-btn">Skip warm-up → Rep 1</button>
          </div>
        </div>`;
      } else if (next.type === 'jog') {
        focusedActionHtml = `<div class="cardio-step-panel">
          <div class="cardio-step-meta"><strong>Rep ${next.rep} of ${next.totalReps}</strong><span>${e(this.formatCardioDuration(next.seconds))} easy jog → auto ${e(this.formatCardioDuration(next.walkSeconds))} walk</span></div>
          <button type="button" class="primary-btn cardio-start-btn" data-phase="jog" data-repidx="${next.repIdx}">Start Jog · Rep ${next.rep} of ${next.totalReps} (${e(this.formatCardioClock(next.seconds))})</button>
          <div class="cardio-step-secondary">
            <button type="button" class="cardio-text-btn cardio-manual-rep-btn" data-repidx="${next.repIdx}">Mark Rep ${next.rep} done without timer</button>
          </div>
        </div>`;
      } else if (next.type === 'walk') {
        focusedActionHtml = `<div class="cardio-step-panel cardio-step-walk">
          <div class="cardio-step-meta"><strong>Walk · Rep ${next.rep} of ${next.totalReps}</strong><span>Jog logged ✓ · ${e(this.formatCardioDuration(next.seconds))} recovery walk remaining</span></div>
          <button type="button" class="primary-btn cardio-start-btn cardio-walk-btn" data-phase="walk" data-repidx="${next.repIdx}">Start Walk · Rep ${next.rep} (${e(this.formatCardioClock(next.seconds))})</button>
          <div class="cardio-step-secondary">
            <button type="button" class="cardio-text-btn cardio-manual-rep-btn" data-repidx="${next.repIdx}">Mark Rep ${next.rep} complete</button>
          </div>
        </div>`;
      } else if (next.type === 'cooldown') {
        focusedActionHtml = `<div class="cardio-step-panel warming">
          <div class="cardio-step-meta"><strong>All ${counts.totalReps} reps done! · Cooldown ${e(this.formatCardioClock(next.seconds))}</strong><span>${e(this.formatCardioClock(counts.totalJogSeconds))} jogged · ${e(this.formatCardioClock(counts.totalWalkSeconds))} walked</span></div>
          <button type="button" class="primary-btn cardio-start-btn cardio-warmup-btn" data-phase="cooldown">Start ${e(this.formatCardioClock(next.seconds))} Cooldown Walk</button>
          <div class="cardio-step-secondary">
            <button type="button" class="secondary-btn cardio-skip-cooldown-btn">Skip cooldown</button>
            <button type="button" class="secondary-btn review-finish-btn">Review & finish</button>
          </div>
        </div>`;
      }

      const allStepsHtml = `<details class="other-sets cardio-steps-list">
        <summary>All intervals (${counts.completedReps}/${counts.totalReps} reps)${c.warmup.status === 'skipped' || c.cooldown.status === 'skipped' ? ' · Restore skipped' : ''}</summary>
        <ul class="cardio-interval-rows">
          <li class="cardio-interval-row ${c.warmup.status}">
            <span><strong>Warm-up Walk</strong><small>${e(this.formatCardioDuration(c.warmup.seconds))} · ${c.warmup.status === 'completed' ? 'Completed' : c.warmup.status === 'skipped' ? 'Skipped' : 'Pending'}</small></span>
            ${c.warmup.status === 'completed' ? '<button type="button" class="secondary-btn cardio-undo-btn" data-type="warmup">Undo</button>' : c.warmup.status === 'skipped' ? '<button type="button" class="secondary-btn cardio-restore-warmup-btn">Restore</button>' : '<button type="button" class="secondary-btn cardio-start-btn" data-phase="warmup">Start</button>'}
          </li>
          ${c.intervals.map((row, idx) => `<li class="cardio-interval-row ${row.completed ? 'completed' : row.jogCompleted ? 'in-progress' : 'pending'}">
            <span><strong>${row.completed ? '✓ ' : ''}Rep ${row.rep}</strong><small>${e(this.formatCardioDuration(row.jogSeconds))} jog → ${e(this.formatCardioDuration(row.walkSeconds))} walk${row.completed ? ' · Completed' : row.jogCompleted ? ' · Jog done, walk pending' : ''}</small></span>
            ${row.completed || row.jogCompleted
              ? `<button type="button" class="secondary-btn cardio-undo-btn" data-type="rep" data-repidx="${idx}" aria-label="Undo rep ${row.rep}">Undo</button>`
              : `<button type="button" class="secondary-btn cardio-start-btn" data-phase="jog" data-repidx="${idx}" aria-label="Start jog rep ${row.rep}">Start</button>`}
          </li>`).join('')}
          <li class="cardio-interval-row ${c.cooldown.status}">
            <span><strong>Cooldown Walk</strong><small>${e(this.formatCardioDuration(c.cooldown.seconds))} · ${c.cooldown.status === 'completed' ? 'Completed' : c.cooldown.status === 'skipped' ? 'Skipped' : 'Pending'}</small></span>
            ${c.cooldown.status === 'completed' ? '<button type="button" class="secondary-btn cardio-undo-btn" data-type="cooldown">Undo</button>' : c.cooldown.status === 'skipped' ? '<button type="button" class="secondary-btn cardio-restore-cooldown-btn">Restore</button>' : '<button type="button" class="secondary-btn cardio-start-btn" data-phase="cooldown">Start</button>'}
          </li>
        </ul>
      </details>`;

      bodyHtml = `
        <article class="exercise-card focused-card cardio-card">
          <div class="card-header">
            <div class="focus-card-eyebrow">OFF-DAY CARDIO · EASY CONVERSATIONAL PACE</div>
            <h2 class="exercise-name">${e(stageObj.weeks)} · Jog / Walk</h2>
            <p class="focus-prescription">${e(this.formatCardioDuration(stageObj.jogSeconds))} jog · ${e(this.formatCardioDuration(stageObj.walkSeconds))} walk · ${stageObj.reps} reps (~${stageObj.totalMinutes} min w/ 5m walks)</p>
            ${advanceCallout}
            ${buildSequenceStrip()}
          </div>
          ${focusedActionHtml}
          ${stageSelectHtml}
          ${allStepsHtml}
          ${day.notes ? `<p class="cardio-coach-note">${e(day.notes)}</p>` : ''}
        </article>`;
    }

    this.exerciseListEl.innerHTML = `${activeTimerBanner}${modeSwitchHtml}${bodyHtml}`;
    this.bindCardioEvents();
    this.startElapsedClock?.();
  },

  bindCardioEvents() {
    const root = this.exerciseListEl;
    if (!root) return;
    this.sessionInfoEl?.querySelector?.('.start-new-session-btn')?.addEventListener('click', () => this.startNewSession(this.session.id));
    this.sessionInfoEl?.querySelector?.('.restore-draft-btn')?.addEventListener('click', () => {
      const id = this.getSessionResumeInfo().savedDraftId;
      if (id) this.restoreSavedDraft(id);
    });
    const overview = this.sessionInfoEl?.querySelector?.('.workout-overview');
    if (overview) {
      overview.ontoggle = () => {
        if (overview.open) overview.scrollIntoView?.({ block: 'start' });
      };
    }

    root.querySelectorAll('[data-cardio-mode]').forEach(btn => btn.addEventListener('click', () => {
      this.setCardioMode(btn.dataset.cardioMode);
    }));
    root.querySelector('#cardioStageSelect')?.addEventListener('change', e => {
      this.setCardioSessionStage(Number(e.target.value));
    });
    root.querySelector('.cardio-advance-btn')?.addEventListener('click', () => this.advanceCardioStage());
    root.querySelectorAll('.cardio-brisk-delta').forEach(btn => btn.addEventListener('click', () => {
      this.adjustBriskWalkMinutes(Number(btn.dataset.delta));
    }));
    root.querySelectorAll('.cardio-start-btn').forEach(btn => btn.addEventListener('click', () => {
      this.startCardioTimer(btn.dataset.phase, Number(btn.dataset.repidx || 0));
    }));
    root.querySelector('.cardio-open-sheet-btn')?.addEventListener('click', () => this.showRestView?.());
    root.querySelector('.cardio-skip-warmup-btn')?.addEventListener('click', () => this.skipCardioWarmup());
    root.querySelector('.cardio-restore-warmup-btn')?.addEventListener('click', () => this.restoreCardioWarmup());
    root.querySelector('.cardio-skip-cooldown-btn')?.addEventListener('click', () => this.skipCardioCooldown());
    root.querySelector('.cardio-restore-cooldown-btn')?.addEventListener('click', () => this.restoreCardioCooldown());
    root.querySelectorAll('.cardio-manual-rep-btn').forEach(btn => btn.addEventListener('click', () => {
      this.markCardioRepComplete(Number(btn.dataset.repidx));
    }));
    root.querySelectorAll('.cardio-undo-btn').forEach(btn => btn.addEventListener('click', () => {
      this.undoCardioStep(btn.dataset.type, btn.dataset.repidx != null ? Number(btn.dataset.repidx) : -1);
    }));
    root.querySelectorAll('.review-finish-btn').forEach(btn => btn.addEventListener('click', () => this.showWorkoutSummary()));
    const expand = document.getElementById('expandRest');
    if (expand) expand.onclick = () => this.showRestView();
  },

  showCardioWorkoutSummary() {
    const counts = this.getCardioSessionCounts();
    if (!counts.hasAnyWork) {
      this.showToast('Complete at least one interval or walk before finishing.');
      return;
    }
    const c = this.session.cardio;
    const stageObj = this.getCardioStage(c.stage);
    const sessionId = this.session.id;
    const title = document.getElementById('summaryModalTitle');
    if (title) title.textContent = 'Review cardio';
    const summaryLine = c.mode === 'brisk-walk'
      ? `Brisk Walk · ${c.briskWalk.minutes} min completed`
      : `${stageObj.weeks} · ${counts.completedReps} of ${counts.totalReps} reps · ${this.formatCardioClock(counts.totalJogSeconds)} jogged · ${this.formatCardioClock(counts.totalWalkSeconds)} walked`;
    const isEarly = counts.remaining > 0;
    this.summaryContentEl.innerHTML = `<p>${this.escapeHtml(this.session.dayTitle)}</p>
      <p><strong>${this.escapeHtml(summaryLine)}</strong></p>
      <p>Your session stays open until you confirm.</p>
      <button type="button" class="primary-btn" id="keepTrainingBtn" autofocus>Keep going</button>
      <button type="button" class="secondary-btn" id="confirmFinishBtn">${isEarly ? 'Finish early' : 'Finish cardio'}</button>`;
    this.openModal(this.summaryModalEl);
    document.getElementById('keepTrainingBtn')?.addEventListener('click', () => {
      this.selectionLocalDate = this.getLocalDateKey(new Date());
      this.closeModal(this.summaryModalEl);
    });
    document.getElementById('confirmFinishBtn')?.addEventListener('click', () => this.finishSession(sessionId));
  },

  finishCardioSession(expectedId = this.session?.id) {
    if (!this.session || expectedId !== this.session.id || this.history.some(w => w.sessionId === expectedId)) return false;
    const currentDay = this.routine[this.activeDayIndex];
    if (!currentDay || !this.isCardioDay(currentDay)) return false;
    const counts = this.getCardioSessionCounts();
    if (!counts.hasAnyWork) {
      this.showToast('Complete at least one interval or walk before finishing.');
      return false;
    }

    const c = this.session.cardio;
    const stageObj = this.getCardioStage(c.stage);
    const startMs = Date.parse(this.session.startTime);
    const elapsedSeconds = Number.isFinite(startMs) ? Math.max(0, Math.floor((Date.now() - startMs) / 1000)) : null;
    const recordedTotalSeconds = counts.totalJogSeconds + counts.totalWalkSeconds;
    const durationSeconds = elapsedSeconds !== null ? Math.max(elapsedSeconds, recordedTotalSeconds) : recordedTotalSeconds;
    const durationMins = Math.floor(durationSeconds / 60);
    const durationLabel = durationSeconds < 60 ? '<1 min' : `${durationMins} min`;

    const sessionSnapshot = JSON.parse(JSON.stringify(this.session));
    const workoutRecord = {
      id: 'w_' + this.session.id,
      sessionId: this.session.id,
      dayId: currentDay.id,
      date: new Date().toISOString(),
      dayTitle: currentDay.title,
      type: 'cardio',
      deload: false,
      totalVolume: 0,
      totalCompletedSets: 0,
      durationMins,
      durationSeconds,
      durationLabel,
      cardio: {
        mode: c.mode,
        stage: stageObj.stage,
        weeks: stageObj.weeks,
        jogSeconds: stageObj.jogSeconds,
        walkSeconds: stageObj.walkSeconds,
        targetReps: c.intervals.length,
        completedReps: counts.completedReps,
        warmupDone: counts.warmupDone,
        cooldownDone: counts.cooldownDone,
        totalJogSeconds: counts.totalJogSeconds,
        totalWalkSeconds: counts.totalWalkSeconds,
        briskWalkMinutes: c.mode === 'brisk-walk' ? c.briskWalk.minutes : 0
      },
      sessionSnapshot,
      exercises: {}
    };

    const previousHistory = this.history;
    const previousSession = this.session;
    const previousSettings = JSON.parse(JSON.stringify(this.cardioSettings || { currentStage: 1, sessionsAtStage: 0 }));
    const nextSettings = { ...previousSettings };
    const countsTowardStage = c.mode === 'intervals' && counts.completedReps >= c.intervals.length && stageObj.stage === nextSettings.currentStage;
    if (countsTowardStage) nextSettings.sessionsAtStage = (nextSettings.sessionsAtStage || 0) + 1;

    this.history = [...this.history, workoutRecord];
    this.cardioSettings = nextSettings;
    const nextSession = this.initNewSession(this.activeDayIndex);
    try {
      const writes = new Map([
        [this.storageKeys.history, JSON.stringify(this.history)],
        [this.storageKeys.cardioSettings || 'gym_cardio_settings_v1', JSON.stringify(nextSettings)],
        [this.getSessionKey(nextSession.dayId), JSON.stringify(nextSession)],
        ['gym_last_active_day_v1', nextSession.dayId]
      ]);
      this.writeStorageTransaction(writes);
    } catch (_) {
      this.history = previousHistory;
      this.session = previousSession;
      this.cardioSettings = previousSettings;
      this.showToast('Could not save the cardio session. Your session is still open; try again or download a backup.');
      return false;
    }

    this.stopTimer();
    this.stopElapsedClock?.();
    this.cardioReadyState = null;
    this.session = nextSession;

    const stages = this.getCardioStages();
    const canAdvance = countsTowardStage && nextSettings.sessionsAtStage >= 4 && nextSettings.currentStage < stages.length;
    const nextStageObj = canAdvance ? this.getCardioStage(nextSettings.currentStage + 1) : null;

    this.summaryContentEl.innerHTML = `
      <div class="summary-hero">
        <h2>Cardio Complete</h2>
        <p>${this.escapeHtml(currentDay.title)} · ${c.mode === 'brisk-walk' ? 'Brisk Walk' : this.escapeHtml(stageObj.weeks)}</p>
      </div>
      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-val">${c.mode === 'brisk-walk' ? `${c.briskWalk.minutes}m` : `${counts.completedReps}/${counts.totalReps}`}</div>
          <div class="stat-label">${c.mode === 'brisk-walk' ? 'Brisk Walk' : 'Reps Done'}</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${this.escapeHtml(this.formatCardioClock(counts.totalJogSeconds))}</div>
          <div class="stat-label">Jog Time</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${this.escapeHtml(durationLabel)}</div>
          <div class="stat-label">Duration</div>
        </div>
      </div>
      ${c.mode === 'intervals' ? `<p class="insight-meta">Walk time: ${this.escapeHtml(this.formatCardioClock(counts.totalWalkSeconds))}${counts.warmupDone ? ' · Warm-up ✓' : ''}${counts.cooldownDone ? ' · Cooldown ✓' : ''}</p>` : ''}
      ${canAdvance && nextStageObj ? `
        <div class="summary-progression-box">
          <h4>Ready for ${this.escapeHtml(nextStageObj.weeks)}!</h4>
          <p>You’ve completed ${nextSettings.sessionsAtStage} sessions at ${this.escapeHtml(stageObj.weeks)}. Advance to ${this.escapeHtml(this.formatCardioDuration(nextStageObj.jogSeconds))} jog / ${this.escapeHtml(this.formatCardioDuration(nextStageObj.walkSeconds))} walk × ${nextStageObj.reps}, or stay here another week.</p>
          <button type="button" class="secondary-btn" id="summaryAdvanceCardioBtn">Advance to ${this.escapeHtml(nextStageObj.weeks)}</button>
        </div>` : ''}
      <button type="button" class="primary-btn" id="finishSummaryBtn" autofocus>Done & View Progress</button>
      <button type="button" class="secondary-btn" id="reopenSummaryBtn">Reopen this session</button>
    `;

    const title = document.getElementById('summaryModalTitle');
    if (title) title.textContent = 'Cardio saved';
    this.openModal(this.summaryModalEl);

    document.getElementById('summaryAdvanceCardioBtn')?.addEventListener('click', e => {
      if (this.advanceCardioStage()) {
        e.currentTarget.disabled = true;
        e.currentTarget.textContent = `Advanced to ${nextStageObj.weeks} ✓`;
      }
    });
    document.getElementById('reopenSummaryBtn')?.addEventListener('click', () => this.reopenWorkout(workoutRecord.id));
    document.getElementById('finishSummaryBtn')?.addEventListener('click', () => {
      this.closeModal(this.summaryModalEl);
      this.progressTab = 'history';
      this.historyQuery = this.historyDay = this.historyDate = this.historyMonth = '';
      this.historyRecordsOnly = false;
      document.querySelector('[data-view="analytics"]')?.click();
    });

    this.selectDefaultWorkout();
    return true;
  },

  renderRoutineCardioDay(day) {
    const e = value => this.escapeHtml(String(value ?? ''));
    const stages = this.getCardioStages();
    const settings = this.cardioSettings || this.loadCardioSettings();
    const current = this.getCardioStage(settings.currentStage);
    return `
      <div class="rd-cardio-panel insight-panel">
        <div class="rd-line">
          <strong>12-Week Jog / Walk Progression</strong>
          <span class="insight-meta">Active: ${e(current.weeks)}</span>
        </div>
        <p>${e(day.notes || 'Easy conversational jog intervals with 5-minute warm-up and cooldown walks. Switch to Brisk Walk anytime your legs feel sore.')}</p>
        <div class="cardio-stage-row">
          <label for="routineCardioStageSelect">Current active stage</label>
          <select id="routineCardioStageSelect" class="cardio-stage-select">
            ${stages.map(s => `<option value="${s.stage}" ${s.stage === current.stage ? 'selected' : ''}>${e(s.weeks)} · ${e(this.formatCardioDuration(s.jogSeconds))} jog / ${e(this.formatCardioDuration(s.walkSeconds))} walk × ${s.reps}</option>`).join('')}
          </select>
          <small class="cardio-stage-hint">${settings.sessionsAtStage} of 4 target sessions logged at ${e(current.weeks)} · Shared across Tue & Thu</small>
        </div>
        <div class="cardio-plan-table-wrap">
          <table class="cardio-plan-table">
            <caption>Every session starts with a 5-min brisk walk and ends with a 5-min cooldown walk.</caption>
            <thead><tr><th scope="col">Weeks</th><th scope="col">Jog</th><th scope="col">Walk</th><th scope="col">Reps</th><th scope="col">Total</th></tr></thead>
            <tbody>
              ${stages.map(s => `<tr class="${s.stage === current.stage ? 'current-stage' : ''}">
                <th scope="row">${e(s.weeks)}</th>
                <td>${e(this.formatCardioDuration(s.jogSeconds))}</td>
                <td>${e(this.formatCardioDuration(s.walkSeconds))}</td>
                <td>${s.reps}×</td>
                <td>${s.totalMinutes}m</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }
});
