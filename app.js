/* ==========================================================================
   StudyPulse — Application Bootstrap, Router & Global Chrome Sync
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  const VIEW_META = {
    dashboard: { title: 'Dashboard', subtitle: 'Your academic command center' },
    subjects: { title: 'My Subjects', subtitle: 'Manage courses, chapters, and completion progress' },
    timetable: { title: 'Study Timetable', subtitle: 'Plan daily and weekly sessions with drag-and-drop' },
    assignments: { title: 'Assignments', subtitle: 'Track deadlines, priorities, and submissions' },
    focus: { title: 'Focus Room', subtitle: 'Pomodoro deep-work timer linked to your subjects' },
    notes: { title: 'My Notes', subtitle: 'Organized, auto-saved study notes by subject' },
    exams: { title: 'Exam Planner', subtitle: 'Live exam countdowns and syllabus readiness' },
    analytics: { title: 'Study Analytics', subtitle: 'Real performance insights from your saved study data' },
    settings: { title: 'Settings', subtitle: 'Profile, theme, study targets, and local backups' }
  };

  let currentView = 'dashboard';

  function applyTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    window.SSP.ui.refreshIcons();
  }

  function setTheme(theme) {
    const st = window.SSP.storage.getState();
    st.settings.theme = theme === 'light' ? 'light' : 'dark';
    applyTheme(st.settings.theme);
    window.SSP.storage.save(true);
  }

  function toggleSidebar(open) {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const menuBtn = document.getElementById('mobileMenuBtn');
    const shouldOpen = typeof open === 'boolean' ? open : !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', shouldOpen);
    overlay.classList.toggle('active', shouldOpen);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(shouldOpen));
  }

  function openTipsDrawer() {
    window.SSP.recommendations.renderDrawer();
    document.getElementById('tipsDrawer')?.classList.remove('hidden');
    document.getElementById('tipsDrawerBackdrop')?.classList.remove('hidden');
  }

  function closeTipsDrawer() {
    document.getElementById('tipsDrawer')?.classList.add('hidden');
    document.getElementById('tipsDrawerBackdrop')?.classList.add('hidden');
  }

  function syncChrome() {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    // Badges
    const subBadge = document.getElementById('navSubjectsCount');
    if (subBadge) subBadge.textContent = String(state.subjects.length);

    const pendingAsg = state.assignments.filter((a) => !a.completed).length;
    const asgBadge = document.getElementById('navPendingAssignments');
    if (asgBadge) {
      asgBadge.textContent = String(pendingAsg);
      asgBadge.classList.toggle('hidden', pendingAsg === 0);
    }

    // Sidebar Daily Goal
    const todayMin = storage.getTodayStudyMinutes();
    const goalMin = state.settings.dailyGoalMinutes || 240;
    const pct = Math.min(100, Math.round((todayMin / goalMin) * 100));
    const goalText = document.getElementById('sidebarGoalText');
    const goalBar = document.getElementById('sidebarGoalBar');
    const streakText = document.getElementById('sidebarStreakText');

    if (goalText) goalText.textContent = `${ui.formatHoursDecimal(todayMin)} / ${ui.formatHoursDecimal(goalMin)}h`;
    if (goalBar) goalBar.style.width = `${pct}%`;
    if (streakText) {
      const streak = storage.getStudyStreak();
      streakText.textContent = `${streak} day streak`;
    }

    // Profile Chip
    const name = state.settings.studentName || 'Student';
    const topName = document.getElementById('topbarStudentName');
    const topAvatar = document.getElementById('topbarAvatar');
    if (topName) topName.textContent = name.split(' ')[0];
    if (topAvatar) topAvatar.textContent = name.charAt(0).toUpperCase();

    // Recommendations count + drawer
    window.SSP.recommendations.renderDrawer();
  }

  function renderView(viewId) {
    const module = window.SSP[viewId];
    if (module && typeof module.render === 'function') {
      module.render();
    }
  }

  function navigate(viewId, updateHash = true) {
    if (!VIEW_META[viewId]) viewId = 'dashboard';

    // Cleanup timers/charts of leaving views
    if (currentView === 'exams' && viewId !== 'exams') {
      window.SSP.exams?.stopTicker?.();
    }

    currentView = viewId;

    document.querySelectorAll('.view').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-view') === viewId);
    });

    document.querySelectorAll('.nav-item[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-nav') === viewId);
    });

    const meta = VIEW_META[viewId];
    const titleEl = document.getElementById('topbarTitle');
    const subEl = document.getElementById('topbarSubtitle');
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.subtitle;

    if (updateHash && window.location.hash !== `#${viewId}`) {
      history.replaceState(null, '', `#${viewId}`);
    }

    closeTipsDrawer();
    toggleSidebar(false);
    renderView(viewId);
    window.SSP.focus?.updateLiveDisplay?.();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function bindGlobalEvents() {
    // Delegated navigation clicks across sidebar, cards, drawers, and buttons
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-nav]');
      if (!target) return;
      const view = target.getAttribute('data-nav');
      if (view && VIEW_META[view]) {
        e.preventDefault();
        navigate(view);
      }
    });

    // Mobile Sidebar
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => toggleSidebar(true));
    document.getElementById('sidebarCloseBtn')?.addEventListener('click', () => toggleSidebar(false));
    document.getElementById('sidebarOverlay')?.addEventListener('click', () => toggleSidebar(false));

    // Theme toggle in top bar
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
      const current = window.SSP.storage.getState().settings.theme;
      setTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Tips drawer
    document.getElementById('tipsToggleBtn')?.addEventListener('click', openTipsDrawer);
    document.getElementById('tipsCloseBtn')?.addEventListener('click', closeTipsDrawer);
    document.getElementById('tipsDrawerBackdrop')?.addEventListener('click', closeTipsDrawer);

    // Mini timer banner pause button
    document.getElementById('miniTimerPauseBtn')?.addEventListener('click', () => {
      window.SSP.focus.pause();
    });

    // Import JSON file handler
    const importInput = document.getElementById('globalImportInput');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            window.SSP.storage.importJSON(String(reader.result));
            applyTheme(window.SSP.storage.getState().settings.theme);
            window.SSP.ui.toast('Backup imported successfully!', 'success');
          } catch (err) {
            window.SSP.ui.toast('Invalid backup JSON file.', 'error');
          }
        };
        reader.readAsText(file);
      });
    }

    // Hash routing
    window.addEventListener('hashchange', () => {
      const hashView = window.location.hash.replace('#', '');
      if (VIEW_META[hashView] && hashView !== currentView) {
        navigate(hashView, false);
      }
    });

    // Escape closes drawer/sidebar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeTipsDrawer();
        toggleSidebar(false);
      }
    });
  }

  function init() {
    const state = window.SSP.storage.load();
    applyTheme(state.settings.theme);
    window.SSP.ui.initGlobalDialogs();
    bindGlobalEvents();

    // Keep active view & chrome reactively synchronized whenever data changes
    window.SSP.storage.subscribe(() => {
      syncChrome();
      renderView(currentView);
    });

    syncChrome();

    const initialHash = window.location.hash.replace('#', '');
    navigate(VIEW_META[initialHash] ? initialHash : 'dashboard', false);
    window.SSP.ui.refreshIcons();
  }

  window.SSP.app = {
    navigate,
    setTheme,
    openTipsDrawer,
    closeTipsDrawer,
    init
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
