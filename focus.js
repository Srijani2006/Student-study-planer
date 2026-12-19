/* ==========================================================================
   StudyPulse — Focus Room (Pomodoro Timer with Visibility Sync)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  const RING_RADIUS = 122;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const MODE_LABELS = {
    focus: 'Focus Session',
    shortBreak: 'Short Break',
    longBreak: 'Long Break'
  };

  let mode = 'focus';
  let totalSeconds = 25 * 60;
  let remainingSeconds = 25 * 60;
  let isRunning = false;
  let endTimestamp = null; // Accurate wall-clock target for visibility resilience
  let intervalId = null;
  let selectedSubjectId = '';
  let initialized = false;

  function getConfiguredMinutes(m) {
    const s = window.SSP.storage.getState().settings;
    if (m === 'shortBreak') return s.shortBreakDuration || 5;
    if (m === 'longBreak') return s.longBreakDuration || 15;
    return s.focusDuration || 25;
  }

  function ensureInit() {
    if (initialized) return;
    initialized = true;
    const state = window.SSP.storage.getState();
    selectedSubjectId = state.subjects[0] ? state.subjects[0].id : '';
    totalSeconds = getConfiguredMinutes(mode) * 60;
    remainingSeconds = totalSeconds;

    document.addEventListener('visibilitychange', () => {
      if (isRunning && endTimestamp) {
        syncTick();
      }
    });
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function syncTick() {
    if (!isRunning || !endTimestamp) return;
    const left = Math.max(0, Math.round((endTimestamp - Date.now()) / 1000));
    remainingSeconds = left;
    updateLiveDisplay();
    if (left <= 0) {
      completeSession();
    }
  }

  function start() {
    ensureInit();
    if (isRunning) return;
    if (remainingSeconds <= 0) {
      remainingSeconds = getConfiguredMinutes(mode) * 60;
      totalSeconds = remainingSeconds;
    }
    isRunning = true;
    endTimestamp = Date.now() + remainingSeconds * 1000;
    intervalId = setInterval(syncTick, 250);
    updateLiveDisplay();
  }

  function pause() {
    if (!isRunning) return;
    syncTick();
    isRunning = false;
    endTimestamp = null;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    updateLiveDisplay();
  }

  function toggle() {
    if (isRunning) pause();
    else start();
  }

  function reset() {
    pause();
    totalSeconds = getConfiguredMinutes(mode) * 60;
    remainingSeconds = totalSeconds;
    updateLiveDisplay();
  }

  function switchMode(newMode) {
    pause();
    mode = newMode;
    totalSeconds = getConfiguredMinutes(mode) * 60;
    remainingSeconds = totalSeconds;
    render();
  }

  function completeSession() {
    pause();
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();
    const durationMin = Math.max(1, Math.round(totalSeconds / 60));

    if (mode === 'focus') {
      state.focusLogs.push({
        id: storage.uid('fl'),
        subjectId: selectedSubjectId,
        minutes: durationMin,
        date: storage.toISODate(new Date()),
        completedAt: new Date().toISOString(),
        mode: 'focus'
      });
      storage.save(true);
    }

    if (state.settings.soundNotifications) {
      ui.playCompletionChime();
    }

    const msg = mode === 'focus'
      ? `Focus session complete! Logged ${durationMin} focused minutes.`
      : `${MODE_LABELS[mode]} finished — ready for your next focus session!`;

    ui.toast(msg, 'success', 5000);

    if (state.settings.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('StudyPulse Timer', { body: msg });
      } catch (e) { /* Ignore */ }
    }

    // Auto-reset timer ready for next round
    remainingSeconds = getConfiguredMinutes(mode) * 60;
    totalSeconds = remainingSeconds;
    if (document.getElementById('view-focus')?.classList.contains('active')) {
      render();
    } else {
      updateLiveDisplay();
    }
  }

  function updateLiveDisplay() {
    const formatted = formatMMSS(remainingSeconds);
    const displayEl = document.getElementById('focusTimerDisplay');
    const ringEl = document.getElementById('focusRingProgress');
    const startBtnText = document.getElementById('focusStartLabel');
    const startBtnIcon = document.getElementById('focusStartIcon');

    if (displayEl) displayEl.textContent = formatted;
    if (ringEl) {
      const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
      const offset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));
      ringEl.style.strokeDashoffset = String(offset);
    }
    if (startBtnText) startBtnText.textContent = isRunning ? 'Pause' : (remainingSeconds < totalSeconds ? 'Resume' : 'Start Focus');
    if (startBtnIcon) {
      startBtnIcon.setAttribute('data-lucide', isRunning ? 'pause' : 'play');
      window.SSP.ui.refreshIcons(startBtnIcon.parentElement);
    }

    // Update topbar, sidebar dot, and mini banner
    const navDot = document.getElementById('navFocusDot');
    const topLabel = document.getElementById('topbarFocusLabel');
    const banner = document.getElementById('miniTimerBanner');
    const bannerCountdown = document.getElementById('miniTimerCountdown');
    const bannerMode = document.getElementById('miniTimerMode');
    const bannerSub = document.getElementById('miniTimerSubject');
    const isOnFocusView = document.getElementById('view-focus')?.classList.contains('active');

    if (navDot) navDot.classList.toggle('hidden', !isRunning);
    if (topLabel) topLabel.textContent = isRunning ? formatted : 'Focus';
    if (banner) {
      banner.classList.toggle('hidden', !isRunning || isOnFocusView);
      if (bannerCountdown) bannerCountdown.textContent = formatted;
      if (bannerMode) bannerMode.textContent = MODE_LABELS[mode];
      if (bannerSub) {
        const sub = window.SSP.storage.getSubjectById(selectedSubjectId);
        bannerSub.textContent = sub ? `• ${sub.name}` : '';
      }
    }
    document.title = isRunning ? `${formatted} — StudyPulse` : 'StudyPulse — Smart Student Study Planner';
  }

  function render() {
    ensureInit();
    const container = document.getElementById('view-focus');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();
    const todayISO = storage.toISODate(new Date());

    // Keep selected subject valid if subject was deleted
    if (selectedSubjectId && !storage.getSubjectById(selectedSubjectId)) {
      selectedSubjectId = state.subjects[0] ? state.subjects[0].id : '';
    }

    const activeSubject = storage.getSubjectById(selectedSubjectId);
    const todayFocusLogs = state.focusLogs
      .filter((f) => f.mode === 'focus' && f.date === todayISO)
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

    const todayFocusMinutes = todayFocusLogs.reduce((s, f) => s + f.minutes, 0);
    const totalFocusMinutes = state.focusLogs
      .filter((f) => f.mode === 'focus')
      .reduce((s, f) => s + f.minutes, 0);
    const totalFocusSessions = state.focusLogs.filter((f) => f.mode === 'focus').length;

    const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
    const dashOffset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));

    container.innerHTML = `
      <div class="focus-layout">
        <div class="card focus-card">
          <div class="pill-tabs" role="tablist" aria-label="Timer mode">
            <button type="button" class="pill-tab ${mode === 'focus' ? 'active' : ''}" data-timer-mode="focus">Focus (${state.settings.focusDuration}m)</button>
            <button type="button" class="pill-tab ${mode === 'shortBreak' ? 'active' : ''}" data-timer-mode="shortBreak">Short Break (${state.settings.shortBreakDuration}m)</button>
            <button type="button" class="pill-tab ${mode === 'longBreak' ? 'active' : ''}" data-timer-mode="longBreak">Long Break (${state.settings.longBreakDuration}m)</button>
          </div>

          <div class="timer-ring-wrap">
            <svg class="timer-svg" viewBox="0 0 280 280" aria-hidden="true">
              <defs>
                <linearGradient id="focusTimerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#8B5CF6" />
                  <stop offset="100%" stop-color="#3B82F6" />
                </linearGradient>
              </defs>
              <circle class="timer-track" cx="140" cy="140" r="${RING_RADIUS}" />
              <circle
                class="timer-progress"
                id="focusRingProgress"
                cx="140"
                cy="140"
                r="${RING_RADIUS}"
                stroke-dasharray="${RING_CIRCUMFERENCE}"
                stroke-dashoffset="${dashOffset}"
              />
            </svg>
            <div class="timer-center">
              <span class="timer-mode-label">${MODE_LABELS[mode]}</span>
              <span class="timer-display" id="focusTimerDisplay">${formatMMSS(remainingSeconds)}</span>
              <span class="timer-subject-pill">
                ${activeSubject ? `<span class="subject-dot" style="background:${activeSubject.color};"></span> ${ui.escapeHtml(activeSubject.name)}` : 'General Study'}
              </span>
            </div>
          </div>

          <div class="timer-subject-select">
            <label class="form-label" for="focusSubjectSelect" style="margin-bottom:6px;display:block;text-align:left;">Studying Subject</label>
            <select class="select" id="focusSubjectSelect">
              ${ui.renderSubjectOptions(selectedSubjectId, 'General Study')}
            </select>
          </div>

          <div class="timer-controls">
            <button type="button" class="btn btn-primary btn-lg" id="focusStartPauseBtn">
              <i data-lucide="${isRunning ? 'pause' : 'play'}" id="focusStartIcon"></i>
              <span id="focusStartLabel">${isRunning ? 'Pause' : (remainingSeconds < totalSeconds ? 'Resume' : 'Start Focus')}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-lg" id="focusResetBtn">
              <i data-lucide="rotate-ccw"></i>
              Reset
            </button>
            <button type="button" class="btn btn-ghost btn-lg" id="focusCompleteNowBtn" title="Log current session early">
              <i data-lucide="check-check"></i>
              Log Now
            </button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px;">
          <!-- Focus Stats -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Focus Summary</h3>
              <span class="badge badge-purple">${totalFocusSessions} total sessions</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
              <div style="padding:14px;border-radius:var(--radius-md);background:var(--bg-subtle);">
                <div class="muted" style="font-size:0.78rem;margin-bottom:4px;">Focused Today</div>
                <div style="font-family:var(--font-display);font-size:1.45rem;font-weight:700;">${ui.formatDuration(todayFocusMinutes)}</div>
              </div>
              <div style="padding:14px;border-radius:var(--radius-md);background:var(--bg-subtle);">
                <div class="muted" style="font-size:0.78rem;margin-bottom:4px;">All-Time Focus</div>
                <div style="font-family:var(--font-display);font-size:1.45rem;font-weight:700;">${ui.formatDuration(totalFocusMinutes)}</div>
              </div>
            </div>
          </div>

          <!-- Custom Timer Durations -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Customize Durations</h3>
              <span class="card-subtitle">Minutes</span>
            </div>
            <form id="customDurationForm">
              <div class="duration-grid" style="margin-bottom:14px;">
                <div class="form-group">
                  <label class="form-label" for="durFocus">Focus</label>
                  <input type="number" id="durFocus" class="input tabular" min="1" max="120" value="${state.settings.focusDuration}" required />
                </div>
                <div class="form-group">
                  <label class="form-label" for="durShort">Short Break</label>
                  <input type="number" id="durShort" class="input tabular" min="1" max="30" value="${state.settings.shortBreakDuration}" required />
                </div>
                <div class="form-group">
                  <label class="form-label" for="durLong">Long Break</label>
                  <input type="number" id="durLong" class="input tabular" min="5" max="60" value="${state.settings.longBreakDuration}" required />
                </div>
              </div>
              <button type="submit" class="btn btn-secondary btn-sm" style="width:100%;">Save Timer Presets</button>
            </form>
          </div>

          <!-- Recent Sessions Today -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Today’s Focus Log</h3>
              <span class="card-subtitle">${todayFocusLogs.length} completed</span>
            </div>
            <div class="mini-list" style="max-height:220px;overflow-y:auto;">
              ${todayFocusLogs.length === 0
                ? `<div class="muted" style="font-size:0.84rem;text-align:center;padding:18px 8px;">No completed focus sessions today yet.</div>`
                : todayFocusLogs.map((log) => {
                    const sub = storage.getSubjectById(log.subjectId);
                    return `
                      <div class="mini-row">
                        <span class="color-stripe" style="background:${sub ? sub.color : '#8B5CF6'};"></span>
                        <div class="mini-row-content">
                          <div class="mini-row-title">${ui.escapeHtml(sub ? sub.name : 'General Study')}</div>
                          <div class="mini-row-sub">${ui.formatDateTimeDisplay(log.completedAt)}</div>
                        </div>
                        <span class="badge badge-success">${log.minutes}m</span>
                      </div>
                    `;
                  }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents(container);
    ui.refreshIcons(container);
    updateLiveDisplay();
  }

  function bindEvents(container) {
    const ui = window.SSP.ui;
    const storage = window.SSP.storage;

    container.querySelectorAll('[data-timer-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.getAttribute('data-timer-mode')));
    });

    container.querySelector('#focusSubjectSelect').addEventListener('change', (e) => {
      selectedSubjectId = e.target.value;
      render();
    });

    container.querySelector('#focusStartPauseBtn').addEventListener('click', toggle);
    container.querySelector('#focusResetBtn').addEventListener('click', reset);

    container.querySelector('#focusCompleteNowBtn').addEventListener('click', async () => {
      if (mode !== 'focus') {
        switchMode('focus');
        return;
      }
      const elapsedMin = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
      const ok = await ui.confirmDialog({
        title: 'Log Focus Session',
        message: remainingSeconds === totalSeconds
          ? `Log a completed ${Math.round(totalSeconds / 60)}-minute session for the selected subject?`
          : `Finish early and log ${elapsedMin} focused minute${elapsedMin > 1 ? 's' : ''}?`,
        confirmText: 'Log Session',
        danger: false
      });
      if (!ok) return;
      const minsToLog = remainingSeconds === totalSeconds ? Math.round(totalSeconds / 60) : elapsedMin;
      pause();
      storage.getState().focusLogs.push({
        id: storage.uid('fl'),
        subjectId: selectedSubjectId,
        minutes: minsToLog,
        date: storage.toISODate(new Date()),
        completedAt: new Date().toISOString(),
        mode: 'focus'
      });
      storage.save(true);
      remainingSeconds = getConfiguredMinutes(mode) * 60;
      totalSeconds = remainingSeconds;
      ui.toast(`Logged ${minsToLog} focused minutes!`, 'success');
      render();
    });

    container.querySelector('#customDurationForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const s = storage.getState().settings;
      const f = Number(container.querySelector('#durFocus').value);
      const sh = Number(container.querySelector('#durShort').value);
      const lg = Number(container.querySelector('#durLong').value);
      if (f < 1 || f > 120 || sh < 1 || sh > 30 || lg < 5 || lg > 60) {
        ui.toast('Please enter valid durations (Focus 1–120, Short 1–30, Long 5–60).', 'warning');
        return;
      }
      s.focusDuration = Math.round(f);
      s.shortBreakDuration = Math.round(sh);
      s.longBreakDuration = Math.round(lg);
      storage.save(true);
      if (!isRunning) {
        totalSeconds = getConfiguredMinutes(mode) * 60;
        remainingSeconds = totalSeconds;
      }
      ui.toast('Timer presets updated!', 'success');
      render();
    });
  }

  window.SSP.focus = {
    render,
    pause,
    toggle,
    updateLiveDisplay
  };
})(window);
