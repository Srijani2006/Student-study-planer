/* ==========================================================================
   StudyPulse — Study Analytics (Live Data + Chart.js)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let chartInstances = [];

  function destroyCharts() {
    chartInstances.forEach((c) => {
      try { c.destroy(); } catch (e) { /* Ignore */ }
    });
    chartInstances = [];
  }

  function render() {
    destroyCharts();
    const container = document.getElementById('view-analytics');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    const dailyMap = storage.getDailyMinutesMap();
    const todayMin = storage.getTodayStudyMinutes();
    const streak = storage.getStudyStreak();

    let weekMin = 0;
    for (let i = 0; i < 7; i++) {
      weekMin += dailyMap[storage.toISODate(storage.addDays(new Date(), -i))] || 0;
    }

    let monthMin = 0;
    for (let i = 0; i < 30; i++) {
      monthMin += dailyMap[storage.toISODate(storage.addDays(new Date(), -i))] || 0;
    }

    const focusSessionsCount = state.focusLogs.filter((f) => f.mode === 'focus').length;
    const completedAssignments = state.assignments.filter((a) => a.completed).length;

    container.innerHTML = `
      <!-- KPI Summary -->
      <section class="stats-grid">
        <div class="card stat-card">
          <div class="stat-top">
            <span class="stat-label">Today’s Study Time</span>
            <div class="stat-icon purple"><i data-lucide="sun"></i></div>
          </div>
          <div class="stat-value">${ui.formatDuration(todayMin)}</div>
          <div class="stat-meta">Target: ${ui.formatDuration(state.settings.dailyGoalMinutes)}</div>
        </div>

        <div class="card stat-card">
          <div class="stat-top">
            <span class="stat-label">Last 7 Days</span>
            <div class="stat-icon blue"><i data-lucide="calendar-range"></i></div>
          </div>
          <div class="stat-value">${ui.formatHoursDecimal(weekMin)}h</div>
          <div class="stat-meta">Avg ${(weekMin / 7 / 60).toFixed(1)}h / day</div>
        </div>

        <div class="card stat-card">
          <div class="stat-top">
            <span class="stat-label">Last 30 Days</span>
            <div class="stat-icon cyan"><i data-lucide="trending-up"></i></div>
          </div>
          <div class="stat-value">${ui.formatHoursDecimal(monthMin)}h</div>
          <div class="stat-meta">${focusSessionsCount} Pomodoro sessions logged</div>
        </div>

        <div class="card stat-card">
          <div class="stat-top">
            <span class="stat-label">Study Streak</span>
            <div class="stat-icon green"><i data-lucide="flame"></i></div>
          </div>
          <div class="stat-value">${streak} ${streak === 1 ? 'day' : 'days'}</div>
          <div class="stat-meta">${completedAssignments} assignments completed</div>
        </div>
      </section>

      <!-- Charts Row 1 -->
      <section class="analytics-charts-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Weekly Study Hours</h3>
              <p class="card-subtitle">Completed sessions + focus timer logs</p>
            </div>
          </div>
          <div class="chart-box chart-box-lg" id="anWeeklyWrap"><canvas id="anWeeklyChart"></canvas></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Subject-Wise Distribution</h3>
              <p class="card-subtitle">Share of total focused study minutes</p>
            </div>
          </div>
          <div class="chart-box chart-box-lg" id="anSubjectWrap"><canvas id="anSubjectChart"></canvas></div>
        </div>
      </section>

      <!-- Charts Row 2 -->
      <section class="analytics-charts-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">30-Day Productivity Trend</h3>
              <p class="card-subtitle">Daily hours studied over the past month</p>
            </div>
          </div>
          <div class="chart-box chart-box-lg" id="anMonthlyWrap"><canvas id="anMonthlyChart"></canvas></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Assignments Breakdown</h3>
              <p class="card-subtitle">Completed vs pending vs overdue tasks</p>
            </div>
          </div>
          <div class="chart-box chart-box-lg" id="anAssignmentWrap"><canvas id="anAssignmentChart"></canvas></div>
        </div>
      </section>
    `;

    ui.refreshIcons(container);
    renderCharts();
  }

  function renderCharts() {
    if (typeof window.Chart === 'undefined') {
      ['anWeeklyWrap', 'anSubjectWrap', 'anMonthlyWrap', 'anAssignmentWrap'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = `<div class="chart-fallback">Chart.js is unavailable. Connect to the internet to render interactive analytics charts.</div>`;
      });
      return;
    }

    const storage = window.SSP.storage;
    const state = storage.getState();
    const dailyMap = storage.getDailyMinutesMap();
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const tickColor = isLight ? '#64748B' : '#94A3B8';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(148, 163, 184, 0.09)';

    const commonTooltip = {
      backgroundColor: isLight ? '#0F172A' : '#1E293B',
      titleColor: '#F8FAFC',
      bodyColor: '#CBD5E1',
      padding: 10,
      cornerRadius: 8
    };

    // 1. Weekly Bar Chart
    const wLabels = [];
    const wData = [];
    for (let i = 6; i >= 0; i--) {
      const d = storage.addDays(new Date(), -i);
      wLabels.push(d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }));
      wData.push(Math.round(((dailyMap[storage.toISODate(d)] || 0) / 60) * 100) / 100);
    }

    const weeklyCtx = document.getElementById('anWeeklyChart').getContext('2d');
    const barGrad = weeklyCtx.createLinearGradient(0, 0, 0, 280);
    barGrad.addColorStop(0, '#8B5CF6');
    barGrad.addColorStop(1, '#3B82F6');

    chartInstances.push(new window.Chart(weeklyCtx, {
      type: 'bar',
      data: {
        labels: wLabels,
        datasets: [{
          label: 'Hours',
          data: wData,
          backgroundColor: barGrad,
          borderRadius: 8,
          maxBarThickness: 44
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...commonTooltip,
            callbacks: { label: (ctx) => `${ctx.parsed.y} hrs` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: tickColor } },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: tickColor, callback: (v) => `${v}h` }
          }
        }
      }
    }));

    // 2. Subject-Wise Distribution Doughnut
    const bySub = storage.getStudyMinutesBySubject();
    const activeSubjects = state.subjects.filter((s) => (bySub[s.id] || 0) > 0);
    const subWrap = document.getElementById('anSubjectWrap');

    if (activeSubjects.length === 0) {
      subWrap.innerHTML = `<div class="chart-fallback">Complete study sessions or focus blocks linked to a subject to see distribution.</div>`;
    } else {
      chartInstances.push(new window.Chart(document.getElementById('anSubjectChart').getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: activeSubjects.map((s) => s.name),
          datasets: [{
            data: activeSubjects.map((s) => Math.round((bySub[s.id] / 60) * 10) / 10),
            backgroundColor: activeSubjects.map((s) => s.color),
            borderColor: isLight ? '#FFFFFF' : '#151D30',
            borderWidth: 3,
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: tickColor, padding: 14, usePointStyle: true, boxWidth: 8 }
            },
            tooltip: {
              ...commonTooltip,
              callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed} hrs` }
            }
          }
        }
      }));
    }

    // 3. 30-Day Trend Line Chart
    const mLabels = [];
    const mData = [];
    for (let i = 29; i >= 0; i--) {
      const d = storage.addDays(new Date(), -i);
      mLabels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      mData.push(Math.round(((dailyMap[storage.toISODate(d)] || 0) / 60) * 100) / 100);
    }

    const lineCtx = document.getElementById('anMonthlyChart').getContext('2d');
    const areaGrad = lineCtx.createLinearGradient(0, 0, 0, 280);
    areaGrad.addColorStop(0, 'rgba(99, 102, 241, 0.38)');
    areaGrad.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    chartInstances.push(new window.Chart(lineCtx, {
      type: 'line',
      data: {
        labels: mLabels,
        datasets: [{
          label: 'Study Hours',
          data: mData,
          borderColor: '#6366F1',
          backgroundColor: areaGrad,
          fill: true,
          tension: 0.36,
          pointRadius: 2.5,
          pointHoverRadius: 5,
          borderWidth: 2.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...commonTooltip,
            callbacks: { label: (ctx) => `${ctx.parsed.y} hrs` }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxTicksLimit: 8 }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: tickColor, callback: (v) => `${v}h` }
          }
        }
      }
    }));

    // 4. Assignments Status Chart
    const completed = state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'completed').length;
    const pending = state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'pending').length;
    const overdue = state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'overdue').length;

    chartInstances.push(new window.Chart(document.getElementById('anAssignmentChart').getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Completed', 'Pending', 'Overdue'],
        datasets: [{
          label: 'Assignments',
          data: [completed, pending, overdue],
          backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
          borderRadius: 10,
          maxBarThickness: 64
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: commonTooltip
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: tickColor } },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: tickColor, precision: 0 }
          }
        }
      }
    }));
  }

  window.SSP.analytics = {
    render,
    destroyCharts
  };
})(window);
