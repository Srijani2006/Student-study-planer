/* ==========================================================================
   StudyPulse — Settings (Profile, Theme, Goals, Notifications, Data)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  function render() {
    const container = document.getElementById('view-settings');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const s = storage.getState().settings;
    const st = storage.getState();

    const dataSummary = `${st.subjects.length} subjects • ${st.sessions.length} sessions • ${st.assignments.length} assignments • ${st.notes.length} notes • ${st.exams.length} exams`;

    container.innerHTML = `
      <div class="settings-grid">
        <!-- Student Profile -->
        <section class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Student Profile</h3>
              <p class="card-subtitle">Personalize your StudyPulse workspace</p>
            </div>
          </div>
          <form id="profileForm" class="form-grid" novalidate>
            <div class="form-group full">
              <label class="form-label" for="setStudentName">Student Name <span class="req">*</span></label>
              <input type="text" id="setStudentName" class="input" value="${ui.escapeHtml(s.studentName)}" maxlength="60" required />
            </div>
            <div class="form-group full">
              <label class="form-label" for="setProgram">Major / Program</label>
              <input type="text" id="setProgram" class="input" placeholder="e.g., Computer Science" value="${ui.escapeHtml(s.program || '')}" maxlength="80" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="setEmail">Contact Email (local profile only)</label>
              <input type="email" id="setEmail" class="input" placeholder="you@university.edu" value="${ui.escapeHtml(s.email || '')}" maxlength="120" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="setDailyGoal">Daily Study Goal (hours)</label>
              <input type="number" id="setDailyGoal" class="input tabular" min="0.5" max="12" step="0.5" value="${(s.dailyGoalMinutes / 60).toFixed(1)}" required />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-primary">
                <i data-lucide="save"></i>
                Save Profile & Goal
              </button>
            </div>
          </form>
        </section>

        <!-- Appearance & Notifications -->
        <div style="display:flex;flex-direction:column;gap:18px;">
          <section class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Preferences</h3>
                <p class="card-subtitle">Appearance and study alerts</p>
              </div>
            </div>

            <div class="setting-row">
              <div>
                <div class="setting-title">Light Mode</div>
                <div class="setting-desc">Switch between premium dark navy and crisp light appearance.</div>
              </div>
              <label class="switch">
                <input type="checkbox" id="setThemeToggle" ${s.theme === 'light' ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </label>
            </div>

            <div class="setting-row">
              <div>
                <div class="setting-title">Timer Completion Sound</div>
                <div class="setting-desc">Play a gentle chime when a Pomodoro session ends.</div>
              </div>
              <label class="switch">
                <input type="checkbox" id="setSoundToggle" ${s.soundNotifications ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </label>
            </div>

            <div class="setting-row">
              <div>
                <div class="setting-title">Browser Notifications</div>
                <div class="setting-desc">Show desktop alerts when Focus Room sessions finish.</div>
              </div>
              <label class="switch">
                <input type="checkbox" id="setBrowserNotifToggle" ${s.browserNotifications ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </label>
            </div>
          </section>

          <!-- Data Management -->
          <section class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Local Data & Backup</h3>
                <p class="card-subtitle">Stored strictly in your browser’s LocalStorage</p>
              </div>
            </div>
            <p class="muted" style="font-size:0.82rem;margin-bottom:10px;">
              Current library: ${ui.escapeHtml(dataSummary)}
            </p>
            <p class="form-hint" style="margin-bottom:14px;">
              StudyPulse runs entirely offline with no backend server. Export a JSON backup regularly to keep your data safe or transfer it between browsers.
            </p>
            <div class="data-actions-row">
              <button type="button" class="btn btn-secondary btn-sm" id="exportDataBtn">
                <i data-lucide="download"></i>
                Export JSON
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="importDataBtn">
                <i data-lucide="upload"></i>
                Import JSON
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="restoreDemoBtn">
                <i data-lucide="refresh-cw"></i>
                Load Demo Data
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" id="clearDataBtn">
                <i data-lucide="trash-2"></i>
                Clear All Data
              </button>
            </div>
          </section>
        </div>
      </div>
    `;

    bindEvents(container);
    ui.refreshIcons(container);
  }

  function bindEvents(container) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const s = storage.getState().settings;

    container.querySelector('#profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#setStudentName').value.trim();
      const hours = Number(container.querySelector('#setDailyGoal').value);
      if (!name) {
        ui.toast('Student name cannot be empty.', 'warning');
        return;
      }
      if (!Number.isFinite(hours) || hours < 0.5 || hours > 12) {
        ui.toast('Daily study goal must be between 0.5 and 12 hours.', 'warning');
        return;
      }
      s.studentName = name;
      s.program = container.querySelector('#setProgram').value.trim();
      s.email = container.querySelector('#setEmail').value.trim();
      s.dailyGoalMinutes = Math.round(hours * 60);
      storage.save(true);
      ui.toast('Profile and daily goal saved!', 'success');
    });

    container.querySelector('#setThemeToggle').addEventListener('change', (e) => {
      window.SSP.app.setTheme(e.target.checked ? 'light' : 'dark');
    });

    container.querySelector('#setSoundToggle').addEventListener('change', (e) => {
      s.soundNotifications = e.target.checked;
      storage.save(false);
      ui.toast(s.soundNotifications ? 'Completion sound enabled.' : 'Completion sound muted.', 'info');
    });

    container.querySelector('#setBrowserNotifToggle').addEventListener('change', async (e) => {
      if (e.target.checked) {
        if (!('Notification' in window)) {
          ui.toast('Browser notifications are not supported in this browser.', 'warning');
          e.target.checked = false;
          return;
        }
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          s.browserNotifications = true;
          storage.save(false);
          ui.toast('Browser notifications enabled!', 'success');
        } else {
          e.target.checked = false;
          s.browserNotifications = false;
          storage.save(false);
          ui.toast('Notification permission was denied.', 'warning');
        }
      } else {
        s.browserNotifications = false;
        storage.save(false);
        ui.toast('Browser notifications disabled.', 'info');
      }
    });

    container.querySelector('#exportDataBtn').addEventListener('click', () => {
      storage.exportJSON();
      ui.toast('Backup JSON downloaded!', 'success');
    });

    container.querySelector('#importDataBtn').addEventListener('click', () => {
      const input = document.getElementById('globalImportInput');
      if (input) {
        input.value = '';
        input.click();
      }
    });

    container.querySelector('#restoreDemoBtn').addEventListener('click', async () => {
      const ok = await ui.confirmDialog({
        title: 'Load Demo Data',
        message: 'Replace your current planner data with realistic sample subjects, schedules, assignments, notes, and exams?',
        confirmText: 'Load Demo',
        danger: false
      });
      if (!ok) return;
      storage.restoreDemoData();
      ui.toast('Sample demo data loaded!', 'success');
    });

    container.querySelector('#clearDataBtn').addEventListener('click', async () => {
      const ok = await ui.confirmDialog({
        title: 'Clear All Application Data',
        message: 'This will permanently erase all subjects, timetable sessions, assignments, focus logs, notes, and exams stored in this browser. Export a backup first if needed.',
        confirmText: 'Clear Everything',
        danger: true
      });
      if (!ok) return;
      storage.clearAllData();
      ui.toast('All planner data has been cleared.', 'info');
    });
  }

  window.SSP.settings = {
    render
  };
})(window);
