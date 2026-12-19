/* ==========================================================================
   StudyPulse — Centralized Data Storage, Validation & Demo Seed Data
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  const STORAGE_KEY = 'studypulse_planner_v1';
  const SCHEMA_VERSION = 1;

  const ALLOWED_THEMES = ['dark', 'light'];
  const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High'];

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function addDays(base, offset) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    return d;
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function isValidDateString(str) {
    return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str) && !Number.isNaN(new Date(`${str}T00:00:00`).getTime());
  }

  function isValidTimeString(str) {
    return typeof str === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(str);
  }

  function timeToMinutes(t) {
    if (!isValidTimeString(t)) return 0;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  function getSessionDurationMinutes(session) {
    const diff = timeToMinutes(session.endTime) - timeToMinutes(session.startTime);
    return diff > 0 ? diff : 0;
  }

  function createEmptyState() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        studentName: 'Student',
        email: '',
        program: 'Computer Science',
        theme: 'dark',
        dailyGoalMinutes: 240,
        focusDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        soundNotifications: true,
        browserNotifications: false,
        showTipsBanner: true
      },
      subjects: [],
      sessions: [],
      assignments: [],
      focusLogs: [],
      notes: [],
      exams: []
    };
  }

  /**
   * Builds realistic demo data anchored relative to today so charts,
   * schedules, overdue badges, and exam countdowns are immediately useful.
   */
  function createDemoData() {
    const now = new Date();
    const today = toISODate(now);
    const d = (offset) => toISODate(addDays(now, offset));

    const subjects = [
      {
        id: 'sub_dsa',
        name: 'Data Structures',
        code: 'CS201',
        instructor: 'Dr. Mehta',
        color: '#8B5CF6',
        chapters: [
          { id: 'ch_1', title: 'Arrays & Complexity Analysis', completed: true },
          { id: 'ch_2', title: 'Linked Lists & Stacks', completed: true },
          { id: 'ch_3', title: 'Trees & Binary Search Trees', completed: true },
          { id: 'ch_4', title: 'Graphs, BFS & DFS', completed: false },
          { id: 'ch_5', title: 'Dynamic Programming', completed: false }
        ]
      },
      {
        id: 'sub_math',
        name: 'Linear Algebra',
        code: 'MA104',
        instructor: 'Prof. Nair',
        color: '#3B82F6',
        chapters: [
          { id: 'ch_6', title: 'Matrices & Gaussian Elimination', completed: true },
          { id: 'ch_7', title: 'Vector Spaces & Subspaces', completed: true },
          { id: 'ch_8', title: 'Eigenvalues & Eigenvectors', completed: false },
          { id: 'ch_9', title: 'Orthogonality & Projections', completed: false }
        ]
      },
      {
        id: 'sub_dbms',
        name: 'Database Systems',
        code: 'CS208',
        instructor: 'Dr. Patel',
        color: '#10B981',
        chapters: [
          { id: 'ch_10', title: 'ER Modeling & Relational Schema', completed: true },
          { id: 'ch_11', title: 'SQL Joins & Subqueries', completed: true },
          { id: 'ch_12', title: 'Normalization (1NF–BCNF)', completed: true },
          { id: 'ch_13', title: 'Transactions & Concurrency Control', completed: false }
        ]
      },
      {
        id: 'sub_os',
        name: 'Operating Systems',
        code: 'CS212',
        instructor: 'Prof. Rao',
        color: '#F59E0B',
        chapters: [
          { id: 'ch_14', title: 'Processes & CPU Scheduling', completed: true },
          { id: 'ch_15', title: 'Deadlocks & Synchronization', completed: false },
          { id: 'ch_16', title: 'Virtual Memory & Paging', completed: false },
          { id: 'ch_17', title: 'File Systems & I/O', completed: false }
        ]
      },
      {
        id: 'sub_ui',
        name: 'Web Engineering',
        code: 'CS220',
        instructor: 'Ms. Verma',
        color: '#EC4899',
        chapters: [
          { id: 'ch_18', title: 'Semantic HTML5 & Accessibility', completed: true },
          { id: 'ch_19', title: 'Modern CSS Grid & Flexbox', completed: true },
          { id: 'ch_20', title: 'Async JavaScript & Storage APIs', completed: true },
          { id: 'ch_21', title: 'Performance & Progressive UX', completed: false }
        ]
      }
    ];

    const sessions = [
      { id: 'ses_1', subjectId: 'sub_dsa', title: 'Graph Traversal Practice', date: today, startTime: '09:00', endTime: '10:30', priority: 'High', completed: true },
      { id: 'ses_2', subjectId: 'sub_math', title: 'Eigenvalues Problem Set', date: today, startTime: '11:30', endTime: '13:00', priority: 'High', completed: false },
      { id: 'ses_3', subjectId: 'sub_os', title: 'Mutex & Semaphore Revision', date: today, startTime: '16:00', endTime: '17:15', priority: 'Medium', completed: false },
      { id: 'ses_4', subjectId: 'sub_dbms', title: 'SQL Indexing Deep Dive', date: d(1), startTime: '10:00', endTime: '11:30', priority: 'Medium', completed: false },
      { id: 'ses_5', subjectId: 'sub_ui', title: 'Accessibility Audit Lab', date: d(1), startTime: '14:00', endTime: '15:30', priority: 'Low', completed: false },
      { id: 'ses_6', subjectId: 'sub_dsa', title: 'Dynamic Programming Memoization', date: d(2), startTime: '09:30', endTime: '11:00', priority: 'High', completed: false },
      { id: 'ses_7', subjectId: 'sub_os', title: 'Paging Simulation Notes', date: d(3), startTime: '15:00', endTime: '16:30', priority: 'Medium', completed: false },
      { id: 'ses_8', subjectId: 'sub_math', title: 'Orthogonal Basis Review', date: d(-1), startTime: '10:00', endTime: '11:30', priority: 'Medium', completed: true },
      { id: 'ses_9', subjectId: 'sub_dbms', title: 'Normalization Worksheet', date: d(-2), startTime: '14:00', endTime: '15:30', priority: 'High', completed: true },
      { id: 'ses_10', subjectId: 'sub_ui', title: 'Responsive Grid Refactor', date: d(-3), startTime: '11:00', endTime: '12:30', priority: 'Medium', completed: true }
    ];

    const assignments = [
      {
        id: 'asg_1',
        title: 'Implement Dijkstra Shortest Path',
        description: 'Submit C++/JS implementation with time complexity write-up and sample graphs.',
        subjectId: 'sub_dsa',
        deadline: d(2),
        priority: 'High',
        completed: false,
        createdAt: d(-5)
      },
      {
        id: 'asg_2',
        title: 'Eigenvalue Decomposition Worksheet',
        description: 'Complete exercises 4.1 through 4.12 showing all intermediate steps.',
        subjectId: 'sub_math',
        deadline: d(4),
        priority: 'High',
        completed: false,
        createdAt: d(-4)
      },
      {
        id: 'asg_3',
        title: 'Normalize Library Database Schema',
        description: 'Convert the unnormalized library table into BCNF with ER diagram.',
        subjectId: 'sub_dbms',
        deadline: d(-1),
        priority: 'High',
        completed: false,
        createdAt: d(-7)
      },
      {
        id: 'asg_4',
        title: 'Producer-Consumer Case Study',
        description: 'Compare semaphore and monitor approaches with pseudocode examples.',
        subjectId: 'sub_os',
        deadline: d(6),
        priority: 'Medium',
        completed: false,
        createdAt: d(-2)
      },
      {
        id: 'asg_5',
        title: 'Build Accessible Form Component',
        description: 'Create keyboard-navigable form controls with ARIA live error announcements.',
        subjectId: 'sub_ui',
        deadline: d(-2),
        priority: 'Medium',
        completed: true,
        createdAt: d(-8)
      },
      {
        id: 'asg_6',
        title: 'BST Traversal Report',
        description: 'Compare recursive vs iterative inorder, preorder, and postorder traversals.',
        subjectId: 'sub_dsa',
        deadline: d(-4),
        priority: 'Low',
        completed: true,
        createdAt: d(-10)
      }
    ];

    const focusLogs = [
      { id: 'fl_1', subjectId: 'sub_dsa', minutes: 50, date: today, completedAt: new Date(now.getTime() - 2 * 3600000).toISOString(), mode: 'focus' },
      { id: 'fl_2', subjectId: 'sub_math', minutes: 25, date: today, completedAt: new Date(now.getTime() - 3600000).toISOString(), mode: 'focus' },
      { id: 'fl_3', subjectId: 'sub_dbms', minutes: 75, date: d(-1), completedAt: addDays(now, -1).toISOString(), mode: 'focus' },
      { id: 'fl_4', subjectId: 'sub_dsa', minutes: 50, date: d(-2), completedAt: addDays(now, -2).toISOString(), mode: 'focus' },
      { id: 'fl_5', subjectId: 'sub_ui', minutes: 60, date: d(-2), completedAt: addDays(now, -2).toISOString(), mode: 'focus' },
      { id: 'fl_6', subjectId: 'sub_os', minutes: 45, date: d(-3), completedAt: addDays(now, -3).toISOString(), mode: 'focus' },
      { id: 'fl_7', subjectId: 'sub_math', minutes: 90, date: d(-4), completedAt: addDays(now, -4).toISOString(), mode: 'focus' },
      { id: 'fl_8', subjectId: 'sub_dsa', minutes: 75, date: d(-5), completedAt: addDays(now, -5).toISOString(), mode: 'focus' },
      { id: 'fl_9', subjectId: 'sub_dbms', minutes: 50, date: d(-6), completedAt: addDays(now, -6).toISOString(), mode: 'focus' },
      { id: 'fl_10', subjectId: 'sub_ui', minutes: 50, date: d(-9), completedAt: addDays(now, -9).toISOString(), mode: 'focus' },
      { id: 'fl_11', subjectId: 'sub_math', minutes: 75, date: d(-12), completedAt: addDays(now, -12).toISOString(), mode: 'focus' },
      { id: 'fl_12', subjectId: 'sub_dsa', minutes: 100, date: d(-15), completedAt: addDays(now, -15).toISOString(), mode: 'focus' }
    ];

    const notes = [
      {
        id: 'note_1',
        title: 'Graph Algorithms Quick Cheat Sheet',
        subjectId: 'sub_dsa',
        content: 'BFS uses a Queue (FIFO) and finds shortest paths in unweighted graphs.\nDFS uses a Stack/recursion and is great for topological sort and cycle detection.\n\nDijkstra works for non-negative edge weights using a min-priority queue: O((V + E) log V).\nBellman-Ford handles negative weights in O(VE).',
        pinned: true,
        createdAt: addDays(now, -4).toISOString(),
        updatedAt: addDays(now, -1).toISOString()
      },
      {
        id: 'note_2',
        title: 'Normalization Rules Summary (1NF to BCNF)',
        subjectId: 'sub_dbms',
        content: '1NF: Atomic values, no repeating groups.\n2NF: 1NF + no partial dependency on composite primary key.\n3NF: 2NF + no transitive dependency between non-key attributes.\nBCNF: For every functional dependency X -> Y, X must be a superkey.',
        pinned: true,
        createdAt: addDays(now, -6).toISOString(),
        updatedAt: addDays(now, -2).toISOString()
      },
      {
        id: 'note_3',
        title: 'Eigenvalues & Diagonalization Steps',
        subjectId: 'sub_math',
        content: '1. Solve characteristic equation det(A - λI) = 0 for eigenvalues λ.\n2. For each λ, solve (A - λI)v = 0 to find eigenvectors.\n3. If n linearly independent eigenvectors exist, A = PDP⁻¹ where D is diagonal.',
        pinned: false,
        createdAt: addDays(now, -3).toISOString(),
        updatedAt: addDays(now, -3).toISOString()
      },
      {
        id: 'note_4',
        title: 'Coffman Deadlock Conditions',
        subjectId: 'sub_os',
        content: 'All 4 must hold simultaneously for a deadlock:\n- Mutual Exclusion\n- Hold and Wait\n- No Preemption\n- Circular Wait\n\nBreak any one condition to prevent deadlocks.',
        pinned: false,
        createdAt: addDays(now, -2).toISOString(),
        updatedAt: addDays(now, -1).toISOString()
      }
    ];

    const exams = [
      {
        id: 'exm_1',
        title: 'DSA Midterm Exam',
        subjectId: 'sub_dsa',
        date: d(8),
        time: '09:30',
        location: 'Hall A-204',
        notes: 'Focus heavily on trees, graph traversals, and greedy/DP patterns. Bring graph paper.',
        syllabusTotal: 5,
        syllabusDone: 3
      },
      {
        id: 'exm_2',
        title: 'Linear Algebra Quiz 2',
        subjectId: 'sub_math',
        date: d(12),
        time: '14:00',
        location: 'Room B-112',
        notes: 'Covers eigenvalues, diagonalization, and orthogonal projections.',
        syllabusTotal: 4,
        syllabusDone: 2
      },
      {
        id: 'exm_3',
        title: 'Operating Systems Unit Test',
        subjectId: 'sub_os',
        date: d(18),
        time: '10:00',
        location: 'Lab Block C-301',
        notes: 'Revise Banker’s algorithm, scheduling Gantt charts, and page replacement algorithms.',
        syllabusTotal: 4,
        syllabusDone: 1
      }
    ];

    return {
      version: SCHEMA_VERSION,
      settings: {
        studentName: 'Alex Morgan',
        email: 'alex.morgan@university.edu',
        program: 'B.Sc. Computer Science',
        theme: 'dark',
        dailyGoalMinutes: 240,
        focusDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        soundNotifications: true,
        browserNotifications: false,
        showTipsBanner: true
      },
      subjects,
      sessions,
      assignments,
      focusLogs,
      notes,
      exams
    };
  }

  /**
   * Sanitizes and validates incoming state from LocalStorage or JSON import.
   */
  function validateAndNormalize(raw) {
    const base = createEmptyState();
    if (!raw || typeof raw !== 'object') return base;

    const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    base.settings = {
      studentName: typeof s.studentName === 'string' && s.studentName.trim() ? s.studentName.trim().slice(0, 60) : 'Student',
      email: typeof s.email === 'string' ? s.email.trim().slice(0, 120) : '',
      program: typeof s.program === 'string' ? s.program.trim().slice(0, 80) : '',
      theme: ALLOWED_THEMES.includes(s.theme) ? s.theme : 'dark',
      dailyGoalMinutes: clampInt(s.dailyGoalMinutes, 30, 720, 240),
      focusDuration: clampInt(s.focusDuration, 1, 120, 25),
      shortBreakDuration: clampInt(s.shortBreakDuration, 1, 30, 5),
      longBreakDuration: clampInt(s.longBreakDuration, 5, 60, 15),
      soundNotifications: typeof s.soundNotifications === 'boolean' ? s.soundNotifications : true,
      browserNotifications: typeof s.browserNotifications === 'boolean' ? s.browserNotifications : false,
      showTipsBanner: typeof s.showTipsBanner === 'boolean' ? s.showTipsBanner : true
    };

    const rawSubjects = Array.isArray(raw.subjects) ? raw.subjects : [];
    base.subjects = rawSubjects
      .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim())
      .map((item) => ({
        id: item.id,
        name: item.name.trim().slice(0, 80),
        code: typeof item.code === 'string' ? item.code.trim().slice(0, 20) : '',
        instructor: typeof item.instructor === 'string' ? item.instructor.trim().slice(0, 60) : '',
        color: typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : '#8B5CF6',
        chapters: Array.isArray(item.chapters)
          ? item.chapters
              .filter((c) => c && typeof c.title === 'string' && c.title.trim())
              .map((c) => ({
                id: typeof c.id === 'string' ? c.id : uid('ch'),
                title: c.title.trim().slice(0, 120),
                completed: Boolean(c.completed)
              }))
          : []
      }));

    const subjectIds = new Set(base.subjects.map((sub) => sub.id));

    base.sessions = (Array.isArray(raw.sessions) ? raw.sessions : [])
      .filter((item) => item && typeof item.title === 'string' && isValidDateString(item.date) && isValidTimeString(item.startTime) && isValidTimeString(item.endTime))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : uid('ses'),
        subjectId: subjectIds.has(item.subjectId) ? item.subjectId : (base.subjects[0] ? base.subjects[0].id : ''),
        title: item.title.trim().slice(0, 100),
        date: item.date,
        startTime: item.startTime,
        endTime: item.endTime,
        priority: ALLOWED_PRIORITIES.includes(item.priority) ? item.priority : 'Medium',
        completed: Boolean(item.completed)
      }))
      .filter((item) => timeToMinutes(item.endTime) > timeToMinutes(item.startTime));

    base.assignments = (Array.isArray(raw.assignments) ? raw.assignments : [])
      .filter((item) => item && typeof item.title === 'string' && item.title.trim() && isValidDateString(item.deadline))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : uid('asg'),
        title: item.title.trim().slice(0, 120),
        description: typeof item.description === 'string' ? item.description.trim().slice(0, 600) : '',
        subjectId: subjectIds.has(item.subjectId) ? item.subjectId : '',
        deadline: item.deadline,
        priority: ALLOWED_PRIORITIES.includes(item.priority) ? item.priority : 'Medium',
        completed: Boolean(item.completed),
        createdAt: isValidDateString(item.createdAt) ? item.createdAt : toISODate(new Date())
      }));

    base.focusLogs = (Array.isArray(raw.focusLogs) ? raw.focusLogs : [])
      .filter((item) => item && Number.isFinite(Number(item.minutes)) && Number(item.minutes) > 0 && isValidDateString(item.date))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : uid('fl'),
        subjectId: subjectIds.has(item.subjectId) ? item.subjectId : '',
        minutes: Math.round(Number(item.minutes)),
        date: item.date,
        completedAt: typeof item.completedAt === 'string' ? item.completedAt : new Date().toISOString(),
        mode: item.mode === 'shortBreak' || item.mode === 'longBreak' ? item.mode : 'focus'
      }));

    base.notes = (Array.isArray(raw.notes) ? raw.notes : [])
      .filter((item) => item && typeof item.title === 'string')
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : uid('note'),
        title: item.title.trim().slice(0, 140) || 'Untitled Note',
        subjectId: subjectIds.has(item.subjectId) ? item.subjectId : '',
        content: typeof item.content === 'string' ? item.content : '',
        pinned: Boolean(item.pinned),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString()
      }));

    base.exams = (Array.isArray(raw.exams) ? raw.exams : [])
      .filter((item) => item && typeof item.title === 'string' && isValidDateString(item.date) && isValidTimeString(item.time || '09:00'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : uid('exm'),
        title: item.title.trim().slice(0, 100),
        subjectId: subjectIds.has(item.subjectId) ? item.subjectId : '',
        date: item.date,
        time: isValidTimeString(item.time) ? item.time : '09:00',
        location: typeof item.location === 'string' ? item.location.trim().slice(0, 80) : '',
        notes: typeof item.notes === 'string' ? item.notes.trim().slice(0, 500) : '',
        syllabusTotal: clampInt(item.syllabusTotal, 1, 100, 10),
        syllabusDone: clampInt(item.syllabusDone, 0, 100, 0)
      }));

    return base;
  }

  function clampInt(val, min, max, fallback) {
    const num = Math.round(Number(val));
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  let state = null;
  let listeners = [];

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = createDemoData();
        save(false);
        return state;
      }
      const parsed = JSON.parse(raw);
      state = validateAndNormalize(parsed);
      return state;
    } catch (err) {
      console.warn('StudyPulse storage recovery triggered:', err);
      state = createDemoData();
      save(false);
      return state;
    }
  }

  function save(notify = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (notify) emit();
      return true;
    } catch (err) {
      console.error('Failed to save data to LocalStorage:', err);
      if (window.SSP.ui && window.SSP.ui.toast) {
        window.SSP.ui.toast('Could not save data. Storage quota may be full.', 'error');
      }
      return false;
    }
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (err) { console.error('Subscriber error:', err); }
    });
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function getSubjectById(id) {
    return getState().subjects.find((s) => s.id === id) || null;
  }

  function getSubjectProgress(subject) {
    if (!subject || !Array.isArray(subject.chapters) || subject.chapters.length === 0) {
      return { completed: 0, total: 0, percent: 0 };
    }
    const completed = subject.chapters.filter((c) => c.completed).length;
    const total = subject.chapters.length;
    return { completed, total, percent: Math.round((completed / total) * 100) };
  }

  function getAssignmentStatus(assignment) {
    if (assignment.completed) return 'completed';
    const today = toISODate(new Date());
    if (assignment.deadline < today) return 'overdue';
    return 'pending';
  }

  /**
   * Computes total study minutes per ISO date from BOTH completed sessions and focus logs.
   */
  function getDailyMinutesMap() {
    const st = getState();
    const map = {};
    st.focusLogs.forEach((log) => {
      if (log.mode === 'focus') {
        map[log.date] = (map[log.date] || 0) + Number(log.minutes || 0);
      }
    });
    st.sessions.forEach((ses) => {
      if (ses.completed) {
        map[ses.date] = (map[ses.date] || 0) + getSessionDurationMinutes(ses);
      }
    });
    return map;
  }

  function getTodayStudyMinutes() {
    const today = toISODate(new Date());
    return getDailyMinutesMap()[today] || 0;
  }

  function getTotalStudyMinutes() {
    const map = getDailyMinutesMap();
    return Object.values(map).reduce((sum, m) => sum + m, 0);
  }

  function getStudyMinutesBySubject() {
    const st = getState();
    const totals = {};
    st.subjects.forEach((s) => { totals[s.id] = 0; });

    st.focusLogs.forEach((log) => {
      if (log.mode === 'focus' && log.subjectId) {
        totals[log.subjectId] = (totals[log.subjectId] || 0) + Number(log.minutes || 0);
      }
    });
    st.sessions.forEach((ses) => {
      if (ses.completed && ses.subjectId) {
        totals[ses.subjectId] = (totals[ses.subjectId] || 0) + getSessionDurationMinutes(ses);
      }
    });
    return totals;
  }

  /**
   * Calculates consecutive study streak ending today (or yesterday if not studied yet today).
   */
  function getStudyStreak() {
    const map = getDailyMinutesMap();
    const now = new Date();
    let streak = 0;
    let cursor = new Date(now);
    const todayKey = toISODate(now);

    if (!map[todayKey] || map[todayKey] <= 0) {
      cursor = addDays(now, -1);
    }

    while (true) {
      const key = toISODate(cursor);
      if (map[key] && map[key] > 0) {
        streak += 1;
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }
    return streak;
  }

  function exportJSON() {
    const payload = JSON.stringify(getState(), null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studypulse-backup-${toISODate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importJSON(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid JSON structure.');
    }
    state = validateAndNormalize(parsed);
    save(true);
    return state;
  }

  function clearAllData() {
    const keepTheme = getState().settings.theme;
    state = createEmptyState();
    state.settings.theme = keepTheme;
    save(true);
  }

  function restoreDemoData() {
    const keepTheme = getState().settings.theme;
    state = createDemoData();
    state.settings.theme = keepTheme;
    save(true);
  }

  /**
   * Remove orphaned references when a subject is deleted.
   */
  function deleteSubjectCascade(subjectId) {
    const st = getState();
    st.subjects = st.subjects.filter((s) => s.id !== subjectId);
    st.sessions = st.sessions.filter((ses) => ses.subjectId !== subjectId);
    st.assignments.forEach((a) => { if (a.subjectId === subjectId) a.subjectId = ''; });
    st.notes.forEach((n) => { if (n.subjectId === subjectId) n.subjectId = ''; });
    st.exams.forEach((e) => { if (e.subjectId === subjectId) e.subjectId = ''; });
    st.focusLogs.forEach((f) => { if (f.subjectId === subjectId) f.subjectId = ''; });
    save(true);
  }

  /**
   * Detects time overlap between sessions on the same date.
   */
  function findOverlappingSessions(date, startTime, endTime, excludeId) {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    return getState().sessions.filter((ses) => {
      if (ses.id === excludeId || ses.date !== date) return false;
      const s = timeToMinutes(ses.startTime);
      const e = timeToMinutes(ses.endTime);
      return startMin < e && endMin > s;
    });
  }

  window.SSP.storage = {
    STORAGE_KEY,
    toISODate,
    addDays,
    uid,
    isValidDateString,
    isValidTimeString,
    timeToMinutes,
    getSessionDurationMinutes,
    load,
    save,
    subscribe,
    emit,
    getState,
    getSubjectById,
    getSubjectProgress,
    getAssignmentStatus,
    getDailyMinutesMap,
    getTodayStudyMinutes,
    getTotalStudyMinutes,
    getStudyMinutesBySubject,
    getStudyStreak,
    exportJSON,
    importJSON,
    clearAllData,
    restoreDemoData,
    deleteSubjectCascade,
    findOverlappingSessions
  };
})(window);
