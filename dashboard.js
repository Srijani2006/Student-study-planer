/* ==========================================================================
   StudyPulse — Dashboard Overview View
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let weeklyChart = null;

  function destroyChart() {
    if (weeklyChart) {
      weeklyChart.destroy();
      weeklyChart = null;
    }
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function render() {
    const container = document.getElementById('view-dashboard');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    const now = new Date();
    const todayISO = storage.toISODate(now);
    const fullDateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    const totalSubjects = state.subjects.length;
    const totalStudyMinutes = storage.getTotalStudyMinutes();
    const todayStudyMinutes = storage.getTodayStudyMinutes();
    const goalMinutes = state.settings.dailyGoalMinutes || 240;
    const goalPct = Math.min(100, Math.round((todayStudyMinutes / goalMinutes) * 100));

    const completedAssignments = state.assignments.filter((a) => a.completed).length;
    const pendingAssignments = state.assignments.filter((a) => !a.completed).length;
    const overdueCount = state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'overdue').length;
    const streak = storage.getStudyStreak();

    const todaySessions = state.sessions
      .filter((s) => s.date === todayISO)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const upcomingExams = state.exams
      .filter((e) => e.date >= todayISO)
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
      .slice(0, 3);

    const recs = window.SSP.recommendations.generate().slice(0, 3);

    container.innerHTML = `
      <!-- Hero Welcome Banner -->
      <section class="hero-banner">
        <div class="hero-copy">
          <div class="hero-date">
            <i data-lucide="calendar" style="width:15px;height:15px;"></i>
            ${ui.escapeHtml(fullDateStr)}
          </div>
          <h2 class="hero-title">${getGreeting()}, ${ui.escapeHtml(state.settings.studentName)}!</h2>
          <p class="hero-subtitle">
            You’ve studied <strong>${ui.formatDuration(todayStudyMinutes)}</strong> today (${goalPct}% of your daily goal) with a
            <strong>${streak}-day streak</strong>. Keep going strong!
          </p>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" data-nav="focus">
            <i data-lucide="timer"></i>
            Start Focus
          </button>
          <button type="button" class="btn btn-secondary" id="dashQuickSessionBtn">
            <i data-lucide="calendar-plus"></i>
            Add Session
          </button>
        </div>
      </section>

      <!-- KPI Stats Grid -->
      <section class="stats-grid" aria-label="Key academic metrics">
        <div class="card card-hover stat-card">
          <div class="stat-top">
            <span class="stat-label">Total Subjects</span>
            <div class="stat-icon purple"><i data-lucide="book-open"></i></div>
          </div>
          <div class="stat-value">${totalSubjects}</div>
          <div class="stat-meta">
            <span>${state.subjects.reduce((acc, s) => acc + s.chapters.filter((c) => c.completed).length, 0)} chapters completed</span>
          </div>
        </div>

        <div class="card card-hover stat-card">
          <div class="stat-top">
            <span class="stat-label">Total Study Hours</span>
            <div class="stat-icon blue"><i data-lucide="clock"></i></div>
          </div>
          <div class="stat-value">${ui.formatHoursDecimal(totalStudyMinutes)}h</div>
          <div class="stat-meta">
            <span>Today: ${ui.formatDuration(todayStudyMinutes)} / ${ui.formatDuration(goalMinutes)}</span>
          </div>
        </div>

        <div class="card card-hover stat-card">
          <div class="stat-top">
            <span class="stat-label">Completed Tasks</span>
            <div class="stat-icon green"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="stat-value">${completedAssignments}</div>
          <div class="stat-meta">
            <span>${state.assignments.length > 0 ? Math.round((completedAssignments / state.assignments.length) * 100) : 0}% assignment completion</span>
          </div>
        </div>

        <div class="card card-hover stat-card">
          <div class="stat-top">
            <span class="stat-label">Pending Assignments</span>
            <div class="stat-icon amber"><i data-lucide="clipboard-list"></i></div>
          </div>
          <div class="stat-value">${pendingAssignments}</div>
          <div class="stat-meta">
            ${overdueCount > 0
              ? `<span class="badge badge-danger">${overdueCount} overdue</span>`
              : `<span>All deadlines on track</span>`}
          </div>
        </div>
      </section>

      <!-- Main Analytics & Today's Schedule -->
      <section class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <div class="card-title-wrap">
              <div>
                <h3 class="card-title">Weekly Study Activity</h3>
                <p class="card-subtitle">Actual minutes studied across the last 7 days</p>
              </div>
            </div>
            <button type="button" class="text-link-btn" data-nav="analytics">Full Analytics →</button>
          </div>
          <div class="chart-box" id="dashWeeklyChartWrap">
            <canvas id="dashWeeklyChart"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Today’s Study Schedule</h3>
              <p class="card-subtitle">${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'} planned today</p>
            </div>
            <button type="button" class="text-link-btn" data-nav="timetable">Timetable →</button>
          </div>
          <div class="mini-list">
            ${todaySessions.length === 0
              ? ui.renderEmptyState({
                  icon: 'calendar-off',
                  title: 'No sessions today',
                  description: 'Plan a focused study block to stay on top of your goals.',
                  actionHtml: `<button type="button" class="btn btn-secondary btn-sm" id="dashEmptyAddSession">Schedule Session</button>`
                })
              : todaySessions.map((ses) => {
                  const sub = storage.getSubjectById(ses.subjectId);
                  const color = sub ? sub.color : '#8B5CF6';
                  return `
                    <div class="mini-row">
                      <span class="color-stripe" style="background:${color};"></span>
                      <button type="button" class="check-btn ${ses.completed ? 'checked' : ''}" data-toggle-session="${ui.escapeHtml(ses.id)}" aria-label="Toggle session complete">
                        ${ses.completed ? '<i data-lucide="check"></i>' : ''}
                      </button>
                      <div class="mini-row-content">
                        <div class="mini-row-title ${ses.completed ? 'done' : ''}">${ui.escapeHtml(ses.title)}</div>
                        <div class="mini-row-sub">
                          <span>${ui.formatTime12h(ses.startTime)} – ${ui.formatTime12h(ses.endTime)}</span>
                          <span>•</span>
                          <span>${ui.escapeHtml(sub ? sub.name : 'General')}</span>
                        </div>
                      </div>
                      <span class="badge ${ui.priorityBadgeClass(ses.priority)}">${ui.escapeHtml(ses.priority)}</span>
                    </div>
                  `;
                }).join('')}
          </div>
        </div>
      </section>

      <!-- Bottom Row: Subject Progress, Upcoming Exams, Quick Actions & Tips -->
      <section class="dashboard-grid-3">
        <!-- Subject Progress -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Subject Progress</h3>
              <p class="card-subtitle">Chapter completion by course</p>
            </div>
            <button type="button" class="text-link-btn" data-nav="subjects">Manage →</button>
          </div>
          ${state.subjects.length === 0
            ? ui.renderEmptyState({
                icon: 'book-open',
                title: 'No subjects yet',
                description: 'Add your first course to track chapter progress.'
              })
            : state.subjects.slice(0, 5).map((sub) => {
                const prog = storage.getSubjectProgress(sub);
                return `
                  <div class="subject-progress-row">
                    <div class="subject-progress-head">
                      <span class="subject-progress-name">
                        <span class="subject-dot" style="background:${sub.color};"></span>
                        ${ui.escapeHtml(sub.name)}
                      </span>
                      <span class="muted tabular" style="font-size:0.8rem;">${prog.percent}%</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${prog.percent}%;background:${sub.color};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>

        <!-- Upcoming Exams -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Upcoming Exams</h3>
              <p class="card-subtitle">Next scheduled assessments</p>
            </div>
            <button type="button" class="text-link-btn" data-nav="exams">Exam Planner →</button>
          </div>
          <div class="mini-list">
            ${upcomingExams.length === 0
              ? ui.renderEmptyState({
                  icon: 'graduation-cap',
                  title: 'No upcoming exams',
                  description: 'Add exam dates to track live countdowns.'
                })
              : upcomingExams.map((exam) => {
                  const sub = storage.getSubjectById(exam.subjectId);
                  const diffMs = new Date(`${exam.date}T${exam.time || '09:00'}:00`) - now;
                  const daysLeft = Math.max(0, Math.ceil(diffMs / 86400000));
                  return `
                    <div class="mini-row">
                      <span class="color-stripe" style="background:${sub ? sub.color : '#6366F1'};"></span>
                      <div class="mini-row-content">
                        <div class="mini-row-title">${ui.escapeHtml(exam.title)}</div>
                        <div class="mini-row-sub">
                          <span>${ui.formatDateDisplay(exam.date)}</span>
                          <span>•</span>
                          <span>${ui.formatTime12h(exam.time)}</span>
                        </div>
                      </div>
                      <span class="badge ${daysLeft <= 7 ? 'badge-danger' : 'badge-purple'}">${daysLeft}d left</span>
                    </div>
                  `;
                }).join('')}
          </div>
        </div>

        <!-- Quick Actions & Streak -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Quick Actions</h3>
              <p class="card-subtitle">Jump straight into your workflow</p>
            </div>
            <span class="badge badge-success">
              <i data-lucide="flame" style="width:12px;height:12px;"></i>
              ${streak}d streak
            </span>
          </div>
          <div class="quick-actions-grid" style="margin-bottom:16px;">
            <button type="button" class="quick-action-tile" id="dashAddSubjectBtn">
              <i data-lucide="book-plus"></i>
              <span>Add Subject</span>
            </button>
            <button type="button" class="quick-action-tile" id="dashAddAssignmentBtn">
              <i data-lucide="file-plus-2"></i>
              <span>New Assignment</span>
            </button>
            <button type="button" class="quick-action-tile" id="dashAddNoteBtn">
              <i data-lucide="notebook-pen"></i>
              <span>Quick Note</span>
            </button>
            <button type="button" class="quick-action-tile" id="dashAddExamBtn">
              <i data-lucide="graduation-cap"></i>
              <span>Add Exam</span>
            </button>
          </div>
          ${recs.length > 0 ? `
            <div style="border-top:1px solid var(--border-color);padding-top:12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:0.78rem;font-weight:600;color:var(--text-secondary);">Smart Tip</span>
                <button type="button" class="text-link-btn" id="dashOpenAllTips">See all (${window.SSP.recommendations.generate().length})</button>
              </div>
              <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.45;">
                <strong style="color:var(--text-primary);">${ui.escapeHtml(recs[0].title)}:</strong>
                ${ui.escapeHtml(recs[0].description)}
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    `;

    bindEvents(container);
    ui.refreshIcons(container);
    renderWeeklyChart();
  }

  function bindEvents(container) {
    const addSessionBtn = container.querySelector('#dashQuickSessionBtn');
    const emptyAddSession = container.querySelector('#dashEmptyAddSession');
    if (addSessionBtn) addSessionBtn.addEventListener('click', () => window.SSP.timetable.openSessionModal());
    if (emptyAddSession) emptyAddSession.addEventListener('click', () => window.SSP.timetable.openSessionModal());

    const addSubjectBtn = container.querySelector('#dashAddSubjectBtn');
    if (addSubjectBtn) addSubjectBtn.addEventListener('click', () => window.SSP.subjects.openSubjectModal());

    const addAssignmentBtn = container.querySelector('#dashAddAssignmentBtn');
    if (addAssignmentBtn) addAssignmentBtn.addEventListener('click', () => window.SSP.assignments.openAssignmentModal());

    const addNoteBtn = container.querySelector('#dashAddNoteBtn');
    if (addNoteBtn) {
      addNoteBtn.addEventListener('click', () => {
        window.SSP.app.navigate('notes');
        window.SSP.notes.createNewNote();
      });
    }

    const addExamBtn = container.querySelector('#dashAddExamBtn');
    if (addExamBtn) addExamBtn.addEventListener('click', () => window.SSP.exams.openExamModal());

    const openTips = container.querySelector('#dashOpenAllTips');
    if (openTips) openTips.addEventListener('click', () => window.SSP.app.openTipsDrawer());

    container.querySelectorAll('[data-toggle-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-session');
        const st = window.SSP.storage.getState();
        const ses = st.sessions.find((s) => s.id === id);
        if (!ses) return;
        ses.completed = !ses.completed;
        window.SSP.storage.save(true);
        window.SSP.ui.toast(ses.completed ? 'Study session marked completed!' : 'Session marked incomplete.', 'success');
      });
    });
  }

  function renderWeeklyChart() {
    destroyChart();
    const wrap = document.getElementById('dashWeeklyChartWrap');
    const canvas = document.getElementById('dashWeeklyChart');
    if (!canvas || !wrap) return;

    if (typeof window.Chart === 'undefined') {
      wrap.innerHTML = `<div class="chart-fallback">Charts require Chart.js. Connect to the internet or load Chart.js locally to view interactive graphs.</div>`;
      return;
    }

    const storage = window.SSP.storage;
    const map = storage.getDailyMinutesMap();
    const labels = [];
    const data = [];

    for (let i = 6; i >= 0; i--) {
      const dateObj = storage.addDays(new Date(), -i);
      const iso = storage.toISODate(dateObj);
      labels.push(dateObj.toLocaleDateString('en-US', { weekday: 'short' }));
      data.push(Math.round(((map[iso] || 0) / 60) * 10) / 10);
    }

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const tickColor = isLight ? '#64748B' : '#94A3B8';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(148, 163, 184, 0.09)';

    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, 'rgba(139, 92, 246, 0.92)');
    grad.addColorStop(1, 'rgba(59, 130, 246, 0.55)');

    weeklyChart = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Study Hours',
          data,
          backgroundColor: grad,
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 42
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isLight ? '#0F172A' : '#1E293B',
            titleColor: '#F8FAFC',
            bodyColor: '#CBD5E1',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctxItem) => `${ctxItem.parsed.y} hrs studied`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, font: { family: 'Inter', size: 12 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: 'Inter', size: 11 },
              callback: (v) => `${v}h`
            }
          }
        }
      }
    });
  }

  window.SSP.dashboard = {
    render,
    destroyChart
  };
})(window);
