/* ==========================================================================
   StudyPulse — Rule-Based Smart Study Recommendations Engine
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  function generate() {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();
    const today = storage.toISODate(new Date());
    const now = new Date();
    const recs = [];

    // 1. Daily study goal check
    const todayMin = storage.getTodayStudyMinutes();
    const goalMin = state.settings.dailyGoalMinutes || 240;
    const remaining = goalMin - todayMin;

    if (remaining > 0) {
      recs.push({
        id: 'rec_goal',
        severity: 'info',
        icon: 'target',
        colorBg: 'rgba(56, 189, 248, 0.16)',
        colorFg: '#38BDF8',
        title: `${ui.formatDuration(remaining)} left to reach today’s goal`,
        description: `You’ve logged ${ui.formatDuration(todayMin)} of your ${ui.formatDuration(goalMin)} daily target. One focused Pomodoro can build momentum.`,
        actionLabel: 'Start Focus Session',
        actionNav: 'focus'
      });
    } else {
      recs.push({
        id: 'rec_goal_done',
        severity: 'success',
        icon: 'award',
        colorBg: 'rgba(16, 185, 129, 0.16)',
        colorFg: '#34D399',
        title: 'Daily study target achieved!',
        description: `Amazing work — you completed ${ui.formatDuration(todayMin)} today. Consider a light review or rest.`,
        actionLabel: 'View Analytics',
        actionNav: 'analytics'
      });
    }

    // 2. Overdue assignments
    const overdue = state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'overdue');
    if (overdue.length > 0) {
      const oldest = overdue.sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
      recs.push({
        id: 'rec_overdue',
        severity: 'danger',
        icon: 'alert-octagon',
        colorBg: 'rgba(239, 68, 68, 0.16)',
        colorFg: '#F87171',
        title: `${overdue.length} overdue assignment${overdue.length > 1 ? 's' : ''}`,
        description: `“${oldest.title}” was due ${ui.formatDateDisplay(oldest.deadline)}. Prioritize clearing overdue tasks first.`,
        actionLabel: 'Open Assignments',
        actionNav: 'assignments'
      });
    }

    // 3. Approaching assignment deadlines (within 3 days)
    const approaching = state.assignments
      .filter((a) => !a.completed && a.deadline >= today)
      .map((a) => {
        const diffDays = Math.ceil((new Date(`${a.deadline}T23:59:59`) - now) / 86400000);
        return { ...a, diffDays };
      })
      .filter((a) => a.diffDays <= 3)
      .sort((a, b) => a.diffDays - b.diffDays);

    if (approaching.length > 0) {
      const next = approaching[0];
      recs.push({
        id: 'rec_deadline',
        severity: 'warning',
        icon: 'clock-alert',
        colorBg: 'rgba(245, 158, 11, 0.16)',
        colorFg: '#FBBF24',
        title: `Deadline soon: ${next.title}`,
        description: `Due ${next.diffDays <= 0 ? 'today' : `in ${next.diffDays} day${next.diffDays === 1 ? '' : 's'}`} (${ui.formatDateDisplay(next.deadline)}). Block a session to finish comfortably.`,
        actionLabel: 'Review Assignments',
        actionNav: 'assignments'
      });
    }

    // 4. Upcoming exams within 14 days
    const upcomingExams = state.exams
      .map((e) => {
        const target = new Date(`${e.date}T${e.time || '09:00'}:00`);
        const daysLeft = Math.ceil((target - now) / 86400000);
        return { ...e, daysLeft };
      })
      .filter((e) => e.daysLeft >= 0 && e.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (upcomingExams.length > 0) {
      const exam = upcomingExams[0];
      const pct = Math.round(((exam.syllabusDone || 0) / Math.max(1, exam.syllabusTotal || 1)) * 100);
      recs.push({
        id: 'rec_exam',
        severity: 'warning',
        icon: 'graduation-cap',
        colorBg: 'rgba(139, 92, 246, 0.18)',
        colorFg: '#A78BFA',
        title: `Revise for ${exam.title} (${exam.daysLeft}d left)`,
        description: `Syllabus progress is currently at ${pct}%. Schedule dedicated active-recall revision sessions.`,
        actionLabel: 'Open Exam Planner',
        actionNav: 'exams'
      });
    }

    // 5. Lowest chapter completion subject
    const subjectsWithChapters = state.subjects
      .map((s) => ({ subject: s, progress: storage.getSubjectProgress(s) }))
      .filter((item) => item.progress.total > 0 && item.progress.percent < 100)
      .sort((a, b) => a.progress.percent - b.progress.percent);

    if (subjectsWithChapters.length > 0) {
      const low = subjectsWithChapters[0];
      recs.push({
        id: 'rec_low_chapter',
        severity: 'info',
        icon: 'book-marked',
        colorBg: 'rgba(99, 102, 241, 0.18)',
        colorFg: '#818CF8',
        title: `Focus on ${low.subject.name} (${low.progress.percent}% done)`,
        description: `${low.progress.total - low.progress.completed} of ${low.progress.total} chapters remaining. Completing one chapter boosts your overall readiness.`,
        actionLabel: 'View Subjects',
        actionNav: 'subjects'
      });
    }

    // 6. Least studied subject
    if (state.subjects.length >= 2) {
      const minutesBySub = storage.getStudyMinutesBySubject();
      const sorted = [...state.subjects].sort((a, b) => (minutesBySub[a.id] || 0) - (minutesBySub[b.id] || 0));
      const least = sorted[0];
      const leastMin = minutesBySub[least.id] || 0;
      const mostMin = minutesBySub[sorted[sorted.length - 1].id] || 0;

      if (mostMin - leastMin >= 30) {
        recs.push({
          id: 'rec_balance',
          severity: 'info',
          icon: 'scale',
          colorBg: 'rgba(236, 72, 153, 0.16)',
          colorFg: '#F472B6',
          title: `Balance your time with ${least.name}`,
          description: `${least.name} has ${ui.formatDuration(leastMin)} logged compared to ${ui.formatDuration(mostMin)} for ${sorted[sorted.length - 1].name}.`,
          actionLabel: 'Schedule Session',
          actionNav: 'timetable'
        });
      }
    }

    // Fallback when app has no data yet
    if (state.subjects.length === 0) {
      recs.push({
        id: 'rec_start',
        severity: 'info',
        icon: 'sparkles',
        colorBg: 'rgba(139, 92, 246, 0.18)',
        colorFg: '#A78BFA',
        title: 'Add your first subject',
        description: 'Start by adding your academic courses and chapters so StudyPulse can tailor recommendations for you.',
        actionLabel: 'Add Subject',
        actionNav: 'subjects'
      });
    }

    return recs;
  }

  function renderList(recs) {
    const ui = window.SSP.ui;
    const list = recs || generate();
    if (list.length === 0) {
      return ui.renderEmptyState({
        icon: 'check-circle',
        title: 'Everything is on track',
        description: 'You have no urgent recommendations right now. Keep up the steady momentum!'
      });
    }
    return list.map((rec) => `
      <div class="rec-item">
        <div class="rec-icon" style="background:${rec.colorBg};color:${rec.colorFg};">
          <i data-lucide="${ui.escapeHtml(rec.icon)}"></i>
        </div>
        <div class="rec-body">
          <div class="rec-title">${ui.escapeHtml(rec.title)}</div>
          <div class="rec-desc">${ui.escapeHtml(rec.description)}</div>
          <button type="button" class="text-link-btn" data-nav="${ui.escapeHtml(rec.actionNav)}">
            ${ui.escapeHtml(rec.actionLabel)} →
          </button>
        </div>
      </div>
    `).join('');
  }

  function renderDrawer() {
    const body = document.getElementById('tipsDrawerBody');
    const countEl = document.getElementById('topbarTipsCount');
    const recs = generate();
    if (countEl) {
      countEl.textContent = String(recs.length);
      countEl.classList.toggle('hidden', recs.length === 0);
    }
    if (body) {
      body.innerHTML = renderList(recs);
      window.SSP.ui.refreshIcons(body);
    }
  }

  window.SSP.recommendations = {
    generate,
    renderList,
    renderDrawer
  };
})(window);
