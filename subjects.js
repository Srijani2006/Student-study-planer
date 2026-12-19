/* ==========================================================================
   StudyPulse — Subject & Chapter Management (Full CRUD)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let searchQuery = '';
  let statusFilter = 'all';

  function render() {
    const container = document.getElementById('view-subjects');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    const filtered = state.subjects.filter((sub) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q
        || sub.name.toLowerCase().includes(q)
        || (sub.code && sub.code.toLowerCase().includes(q))
        || (sub.instructor && sub.instructor.toLowerCase().includes(q))
        || sub.chapters.some((c) => c.title.toLowerCase().includes(q));

      if (!matchesSearch) return false;
      const prog = storage.getSubjectProgress(sub);
      if (statusFilter === 'completed') return prog.total > 0 && prog.percent === 100;
      if (statusFilter === 'in_progress') return prog.percent > 0 && prog.percent < 100;
      if (statusFilter === 'not_started') return prog.percent === 0;
      return true;
    });

    const totalChapters = state.subjects.reduce((sum, s) => sum + s.chapters.length, 0);
    const doneChapters = state.subjects.reduce((sum, s) => sum + s.chapters.filter((c) => c.completed).length, 0);

    container.innerHTML = `
      <div class="view-toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="search" class="input" id="subjectSearchInput" placeholder="Search subjects or chapters..." value="${ui.escapeHtml(searchQuery)}" />
          </div>
          <div class="pill-tabs" role="tablist" aria-label="Filter subjects">
            <button type="button" class="pill-tab ${statusFilter === 'all' ? 'active' : ''}" data-sub-filter="all">All (${state.subjects.length})</button>
            <button type="button" class="pill-tab ${statusFilter === 'in_progress' ? 'active' : ''}" data-sub-filter="in_progress">In Progress</button>
            <button type="button" class="pill-tab ${statusFilter === 'completed' ? 'active' : ''}" data-sub-filter="completed">Completed</button>
            <button type="button" class="pill-tab ${statusFilter === 'not_started' ? 'active' : ''}" data-sub-filter="not_started">Not Started</button>
          </div>
        </div>
        <div class="toolbar-right">
          <span class="badge badge-purple">${doneChapters}/${totalChapters} chapters done</span>
          <button type="button" class="btn btn-primary" id="addSubjectBtn">
            <i data-lucide="plus"></i>
            Add Subject
          </button>
        </div>
      </div>

      ${filtered.length === 0
        ? `<div class="card">${ui.renderEmptyState({
            icon: 'book-open',
            title: state.subjects.length === 0 ? 'No subjects added yet' : 'No matching subjects',
            description: state.subjects.length === 0
              ? 'Create your first subject to organize chapters, track progress, and link assignments.'
              : 'Try adjusting your search or filter criteria.',
            actionHtml: state.subjects.length === 0
              ? `<button type="button" class="btn btn-primary btn-sm" id="emptyAddSubjectBtn"><i data-lucide="plus"></i> Add Subject</button>`
              : ''
          })}</div>`
        : `<div class="subjects-grid">
            ${filtered.map((sub) => renderSubjectCard(sub)).join('')}
          </div>`}
    `;

    bindEvents(container);
    ui.refreshIcons(container);
  }

  function renderSubjectCard(sub) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const prog = storage.getSubjectProgress(sub);
    const initials = sub.name.slice(0, 2).toUpperCase();

    return `
      <article class="card card-hover subject-card" data-subject-id="${ui.escapeHtml(sub.id)}">
        <div class="subject-card-accent" style="background:${sub.color};"></div>

        <div class="subject-head">
          <div class="subject-identity">
            <div class="subject-icon-badge" style="background:${sub.color};">${ui.escapeHtml(initials)}</div>
            <div style="min-width:0;">
              <h3 class="subject-title">${ui.escapeHtml(sub.name)}</h3>
              <p class="subject-meta">
                ${sub.code ? `${ui.escapeHtml(sub.code)}` : 'Course'}
                ${sub.instructor ? ` • ${ui.escapeHtml(sub.instructor)}` : ''}
              </p>
            </div>
          </div>
          <div class="subject-actions">
            <button type="button" class="icon-btn icon-btn-sm" data-edit-subject="${ui.escapeHtml(sub.id)}" title="Edit subject" aria-label="Edit ${ui.escapeHtml(sub.name)}">
              <i data-lucide="pencil"></i>
            </button>
            <button type="button" class="icon-btn icon-btn-sm" data-delete-subject="${ui.escapeHtml(sub.id)}" title="Delete subject" aria-label="Delete ${ui.escapeHtml(sub.name)}">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;font-size:0.82rem;">
            <span class="secondary">${prog.completed} of ${prog.total} chapters completed</span>
            <strong class="tabular" style="color:${sub.color};">${prog.percent}%</strong>
          </div>
          <div class="progress-track progress-track-lg">
            <div class="progress-fill" style="width:${prog.percent}%;background:${sub.color};"></div>
          </div>
        </div>

        <div class="chapter-list">
          ${sub.chapters.length === 0
            ? `<div class="muted" style="font-size:0.8rem;padding:6px 2px;">No chapters yet. Add your first topic below.</div>`
            : sub.chapters.map((ch) => `
              <div class="chapter-item ${ch.completed ? 'completed' : ''}">
                <button type="button" class="check-btn ${ch.completed ? 'checked' : ''}" data-toggle-chapter="${ui.escapeHtml(ch.id)}" data-parent-sub="${ui.escapeHtml(sub.id)}" aria-label="Toggle ${ui.escapeHtml(ch.title)}">
                  ${ch.completed ? '<i data-lucide="check"></i>' : ''}
                </button>
                <span class="chapter-title">${ui.escapeHtml(ch.title)}</span>
                <button type="button" class="icon-btn icon-btn-sm" data-delete-chapter="${ui.escapeHtml(ch.id)}" data-parent-sub="${ui.escapeHtml(sub.id)}" aria-label="Remove chapter" title="Remove chapter">
                  <i data-lucide="x"></i>
                </button>
              </div>
            `).join('')}
        </div>

        <form class="chapter-add-row" data-add-chapter-form="${ui.escapeHtml(sub.id)}">
          <input type="text" class="input" name="chapterTitle" placeholder="Add chapter or topic..." maxlength="120" required />
          <button type="submit" class="btn btn-secondary btn-sm" aria-label="Add chapter">
            <i data-lucide="plus"></i>
          </button>
        </form>
      </article>
    `;
  }

  function bindEvents(container) {
    const searchInput = container.querySelector('#subjectSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const refreshed = document.getElementById('subjectSearchInput');
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }

    container.querySelectorAll('[data-sub-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.getAttribute('data-sub-filter');
        render();
      });
    });

    const addBtn = container.querySelector('#addSubjectBtn');
    const emptyAddBtn = container.querySelector('#emptyAddSubjectBtn');
    if (addBtn) addBtn.addEventListener('click', () => openSubjectModal());
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', () => openSubjectModal());

    container.querySelectorAll('[data-edit-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = window.SSP.storage.getSubjectById(btn.getAttribute('data-edit-subject'));
        if (sub) openSubjectModal(sub);
      });
    });

    container.querySelectorAll('[data-delete-subject]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sub = window.SSP.storage.getSubjectById(btn.getAttribute('data-delete-subject'));
        if (!sub) return;
        const ok = await window.SSP.ui.confirmDialog({
          title: 'Delete Subject',
          message: `Delete "${sub.name}" and all its chapters and timetable sessions? Related assignments, notes, and exams will be unlinked.`,
          confirmText: 'Delete Subject',
          danger: true
        });
        if (!ok) return;
        window.SSP.storage.deleteSubjectCascade(sub.id);
        window.SSP.ui.toast(`Deleted "${sub.name}".`, 'info');
      });
    });

    container.querySelectorAll('[data-toggle-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = window.SSP.storage.getSubjectById(btn.getAttribute('data-parent-sub'));
        if (!sub) return;
        const ch = sub.chapters.find((c) => c.id === btn.getAttribute('data-toggle-chapter'));
        if (!ch) return;
        ch.completed = !ch.completed;
        window.SSP.storage.save(true);
      });
    });

    container.querySelectorAll('[data-delete-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = window.SSP.storage.getSubjectById(btn.getAttribute('data-parent-sub'));
        if (!sub) return;
        const chId = btn.getAttribute('data-delete-chapter');
        sub.chapters = sub.chapters.filter((c) => c.id !== chId);
        window.SSP.storage.save(true);
        window.SSP.ui.toast('Chapter removed.', 'info');
      });
    });

    container.querySelectorAll('[data-add-chapter-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const subId = form.getAttribute('data-add-chapter-form');
        const sub = window.SSP.storage.getSubjectById(subId);
        if (!sub) return;
        const title = form.chapterTitle.value.trim();
        if (!title) {
          window.SSP.ui.toast('Please enter a chapter title.', 'warning');
          return;
        }
        sub.chapters.push({ id: window.SSP.storage.uid('ch'), title, completed: false });
        window.SSP.storage.save(true);
        window.SSP.ui.toast(`Added chapter "${title}".`, 'success');
      });
    });
  }

  function openSubjectModal(existing) {
    const ui = window.SSP.ui;
    const isEdit = Boolean(existing);
    const defaultColor = existing ? existing.color : ui.SUBJECT_COLORS[window.SSP.storage.getState().subjects.length % ui.SUBJECT_COLORS.length];

    ui.openModal({
      title: isEdit ? 'Edit Subject' : 'Add New Subject',
      content: `
        <form id="subjectForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="subNameInput">Subject Name <span class="req">*</span></label>
            <input type="text" id="subNameInput" name="name" class="input" placeholder="e.g., Data Structures & Algorithms" value="${ui.escapeHtml(existing ? existing.name : '')}" maxlength="80" required />
            <span class="form-error hidden" id="subNameError"></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="subCodeInput">Course Code</label>
            <input type="text" id="subCodeInput" name="code" class="input" placeholder="e.g., CS201" value="${ui.escapeHtml(existing ? existing.code : '')}" maxlength="20" />
          </div>
          <div class="form-group">
            <label class="form-label" for="subInstructorInput">Instructor</label>
            <input type="text" id="subInstructorInput" name="instructor" class="input" placeholder="e.g., Dr. Mehta" value="${ui.escapeHtml(existing ? existing.instructor : '')}" maxlength="60" />
          </div>
          <div class="form-group full">
            <label class="form-label">Subject Color</label>
            ${ui.renderColorSwatches(defaultColor, 'color')}
          </div>
          <div class="form-group full modal-footer" style="padding:14px 0 0;border-top:1px solid var(--border-color);margin-top:6px;">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create Subject'}</button>
          </div>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('[data-modal-cancel]').addEventListener('click', close);
        const form = body.querySelector('#subjectForm');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const name = form.name.value.trim();
          const errEl = form.querySelector('#subNameError');
          if (!name) {
            errEl.textContent = 'Subject name is required.';
            errEl.classList.remove('hidden');
            return;
          }
          errEl.classList.add('hidden');

          const state = window.SSP.storage.getState();
          const payload = {
            name,
            code: form.code.value.trim(),
            instructor: form.instructor.value.trim(),
            color: form.color.value || '#8B5CF6'
          };

          if (isEdit) {
            Object.assign(existing, payload);
            window.SSP.storage.save(true);
            ui.toast(`Updated "${name}".`, 'success');
          } else {
            state.subjects.push({
              id: window.SSP.storage.uid('sub'),
              ...payload,
              chapters: []
            });
            window.SSP.storage.save(true);
            ui.toast(`Added "${name}".`, 'success');
          }
          close();
        });
      }
    });
  }

  window.SSP.subjects = {
    render,
    openSubjectModal
  };
})(window);
