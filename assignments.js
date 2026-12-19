/* ==========================================================================
   StudyPulse — Assignment Manager
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let filterStatus = 'all'; // all | pending | completed | overdue
  let sortBy = 'deadline_asc'; // deadline_asc | deadline_desc | priority
  let searchQuery = '';

  const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

  function render() {
    const container = document.getElementById('view-assignments');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();
    const todayISO = storage.toISODate(new Date());

    const counts = {
      all: state.assignments.length,
      pending: state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'pending').length,
      overdue: state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'overdue').length,
      completed: state.assignments.filter((a) => storage.getAssignmentStatus(a) === 'completed').length
    };

    const filtered = state.assignments
      .filter((a) => {
        const status = storage.getAssignmentStatus(a);
        if (filterStatus !== 'all' && status !== filterStatus) return false;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const sub = storage.getSubjectById(a.subjectId);
        return a.title.toLowerCase().includes(q)
          || (a.description && a.description.toLowerCase().includes(q))
          || (sub && sub.name.toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const diff = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
          return diff !== 0 ? diff : a.deadline.localeCompare(b.deadline);
        }
        if (sortBy === 'deadline_desc') return b.deadline.localeCompare(a.deadline);
        return a.deadline.localeCompare(b.deadline);
      });

    const upcomingSoon = state.assignments
      .filter((a) => !a.completed && a.deadline >= todayISO)
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 3);

    container.innerHTML = `
      <div class="view-toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="search" class="input" id="asgSearchInput" placeholder="Search assignments..." value="${ui.escapeHtml(searchQuery)}" />
          </div>
          <div class="pill-tabs" role="tablist" aria-label="Filter assignments">
            <button type="button" class="pill-tab ${filterStatus === 'all' ? 'active' : ''}" data-asg-filter="all">All (${counts.all})</button>
            <button type="button" class="pill-tab ${filterStatus === 'pending' ? 'active' : ''}" data-asg-filter="pending">Pending (${counts.pending})</button>
            <button type="button" class="pill-tab ${filterStatus === 'overdue' ? 'active' : ''}" data-asg-filter="overdue">Overdue (${counts.overdue})</button>
            <button type="button" class="pill-tab ${filterStatus === 'completed' ? 'active' : ''}" data-asg-filter="completed">Completed (${counts.completed})</button>
          </div>
        </div>

        <div class="toolbar-right">
          <select class="select" id="asgSortSelect" aria-label="Sort assignments" style="width:auto;">
            <option value="deadline_asc" ${sortBy === 'deadline_asc' ? 'selected' : ''}>Due Soonest</option>
            <option value="deadline_desc" ${sortBy === 'deadline_desc' ? 'selected' : ''}>Due Latest</option>
            <option value="priority" ${sortBy === 'priority' ? 'selected' : ''}>Highest Priority</option>
          </select>
          <button type="button" class="btn btn-primary" id="addAssignmentBtn">
            <i data-lucide="plus"></i>
            Add Assignment
          </button>
        </div>
      </div>

      ${upcomingSoon.length > 0 ? `
        <div class="card" style="margin-bottom:18px;padding:16px 20px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:0.86rem;font-weight:600;">
            <i data-lucide="calendar-clock" class="accent-icon" style="width:16px;height:16px;"></i>
            Upcoming Deadlines
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${upcomingSoon.map((item) => {
              const days = Math.max(0, Math.ceil((new Date(`${item.deadline}T23:59:59`) - new Date()) / 86400000));
              const sub = storage.getSubjectById(item.subjectId);
              return `
                <div style="display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:var(--radius-full);background:var(--bg-subtle);border:1px solid var(--border-color);font-size:0.8rem;">
                  <span class="subject-dot" style="background:${sub ? sub.color : '#8B5CF6'};"></span>
                  <strong>${ui.escapeHtml(item.title)}</strong>
                  <span class="muted">${days === 0 ? 'Due today' : `in ${days}d`}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="assignments-list">
        ${filtered.length === 0
          ? `<div class="card">${ui.renderEmptyState({
              icon: 'check-square',
              title: state.assignments.length === 0 ? 'No assignments yet' : 'No assignments match this filter',
              description: state.assignments.length === 0
                ? 'Track homework, lab reports, and project submissions with priorities and deadline alerts.'
                : 'Try switching tabs or clearing your search query.',
              actionHtml: state.assignments.length === 0
                ? `<button type="button" class="btn btn-primary btn-sm" id="emptyAddAsgBtn"><i data-lucide="plus"></i> Add Assignment</button>`
                : ''
            })}</div>`
          : filtered.map((a) => {
              const status = storage.getAssignmentStatus(a);
              const sub = storage.getSubjectById(a.subjectId);
              const color = sub ? sub.color : '#6366F1';
              return `
                <article class="card card-hover assignment-card ${status}">
                  <button type="button" class="check-btn ${a.completed ? 'checked' : ''}" style="margin-top:3px;" data-toggle-asg="${ui.escapeHtml(a.id)}" aria-label="Mark ${ui.escapeHtml(a.title)} completed">
                    ${a.completed ? '<i data-lucide="check"></i>' : ''}
                  </button>

                  <div class="assignment-body">
                    <div class="assignment-top">
                      <h3 class="assignment-title">${ui.escapeHtml(a.title)}</h3>
                      <span class="badge ${ui.priorityBadgeClass(a.priority)}">${ui.escapeHtml(a.priority)}</span>
                      ${status === 'overdue' ? '<span class="badge badge-danger">Overdue</span>' : ''}
                      ${status === 'completed' ? '<span class="badge badge-success">Completed</span>' : ''}
                    </div>
                    ${a.description ? `<p class="assignment-desc">${ui.escapeHtml(a.description)}</p>` : ''}
                    <div class="assignment-meta">
                      <span style="display:inline-flex;align-items:center;gap:6px;">
                        <span class="subject-dot" style="background:${color};"></span>
                        ${ui.escapeHtml(sub ? sub.name : 'General')}
                      </span>
                      <span style="display:inline-flex;align-items:center;gap:5px;${status === 'overdue' ? 'color:var(--danger);font-weight:600;' : ''}">
                        <i data-lucide="calendar" style="width:13px;height:13px;"></i>
                        Due ${ui.formatDateDisplay(a.deadline)}
                      </span>
                    </div>
                  </div>

                  <div class="assignment-actions">
                    <button type="button" class="icon-btn icon-btn-sm" data-edit-asg="${ui.escapeHtml(a.id)}" title="Edit assignment" aria-label="Edit assignment">
                      <i data-lucide="pencil"></i>
                    </button>
                    <button type="button" class="icon-btn icon-btn-sm" data-delete-asg="${ui.escapeHtml(a.id)}" title="Delete assignment" aria-label="Delete assignment">
                      <i data-lucide="trash-2"></i>
                    </button>
                  </div>
                </article>
              `;
            }).join('')}
      </div>
    `;

    bindEvents(container);
    ui.refreshIcons(container);
  }

  function bindEvents(container) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;

    const searchInput = container.querySelector('#asgSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const refreshed = document.getElementById('asgSearchInput');
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }

    container.querySelectorAll('[data-asg-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterStatus = btn.getAttribute('data-asg-filter');
        render();
      });
    });

    container.querySelector('#asgSortSelect').addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });

    container.querySelector('#addAssignmentBtn').addEventListener('click', () => openAssignmentModal());
    const emptyAdd = container.querySelector('#emptyAddAsgBtn');
    if (emptyAdd) emptyAdd.addEventListener('click', () => openAssignmentModal());

    container.querySelectorAll('[data-toggle-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = storage.getState().assignments.find((item) => item.id === btn.getAttribute('data-toggle-asg'));
        if (!a) return;
        a.completed = !a.completed;
        storage.save(true);
        ui.toast(a.completed ? `Completed "${a.title}"!` : 'Assignment reopened.', 'success');
      });
    });

    container.querySelectorAll('[data-edit-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = storage.getState().assignments.find((item) => item.id === btn.getAttribute('data-edit-asg'));
        if (a) openAssignmentModal(a);
      });
    });

    container.querySelectorAll('[data-delete-asg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-asg');
        const a = storage.getState().assignments.find((item) => item.id === id);
        if (!a) return;
        const ok = await ui.confirmDialog({
          title: 'Delete Assignment',
          message: `Permanently delete "${a.title}"?`,
          confirmText: 'Delete'
        });
        if (!ok) return;
        const st = storage.getState();
        st.assignments = st.assignments.filter((item) => item.id !== id);
        storage.save(true);
        ui.toast('Assignment deleted.', 'info');
      });
    });
  }

  function openAssignmentModal(existing) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const isEdit = Boolean(existing);
    const defaultDeadline = existing ? existing.deadline : storage.toISODate(storage.addDays(new Date(), 3));

    ui.openModal({
      title: isEdit ? 'Edit Assignment' : 'New Assignment',
      content: `
        <form id="assignmentForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="asgTitle">Title <span class="req">*</span></label>
            <input type="text" id="asgTitle" name="title" class="input" placeholder="e.g., Lab Report 3 — SQL Joins" value="${ui.escapeHtml(existing ? existing.title : '')}" maxlength="120" required />
            <span class="form-error hidden" id="asgTitleError"></span>
          </div>
          <div class="form-group full">
            <label class="form-label" for="asgDesc">Description</label>
            <textarea id="asgDesc" name="description" class="textarea" rows="3" placeholder="Add submission instructions, rubric details, or notes..." maxlength="600">${ui.escapeHtml(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="asgSubject">Related Subject</label>
            <select id="asgSubject" name="subjectId" class="select">
              ${ui.renderSubjectOptions(existing ? existing.subjectId : '', 'General / Unassigned')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="asgPriority">Priority</label>
            <select id="asgPriority" name="priority" class="select">
              ${['Low', 'Medium', 'High'].map((p) => `<option value="${p}" ${(existing ? existing.priority : 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="asgDeadline">Submission Deadline <span class="req">*</span></label>
            <input type="date" id="asgDeadline" name="deadline" class="input" value="${ui.escapeHtml(defaultDeadline)}" required />
            <span class="form-error hidden" id="asgDateError"></span>
          </div>
          <div class="form-group full modal-footer" style="padding:14px 0 0;border-top:1px solid var(--border-color);margin-top:4px;">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create Assignment'}</button>
          </div>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('[data-modal-cancel]').addEventListener('click', close);
        const form = body.querySelector('#assignmentForm');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const title = form.title.value.trim();
          const deadline = form.deadline.value;
          const titleErr = form.querySelector('#asgTitleError');
          const dateErr = form.querySelector('#asgDateError');

          let valid = true;
          if (!title) {
            titleErr.textContent = 'Assignment title is required.';
            titleErr.classList.remove('hidden');
            valid = false;
          } else {
            titleErr.classList.add('hidden');
          }
          if (!storage.isValidDateString(deadline)) {
            dateErr.textContent = 'Please select a valid deadline date.';
            dateErr.classList.remove('hidden');
            valid = false;
          } else {
            dateErr.classList.add('hidden');
          }
          if (!valid) return;

          const payload = {
            title,
            description: form.description.value.trim(),
            subjectId: form.subjectId.value,
            priority: form.priority.value,
            deadline
          };

          if (isEdit) {
            Object.assign(existing, payload);
            storage.save(true);
            ui.toast(`Updated "${title}".`, 'success');
          } else {
            storage.getState().assignments.push({
              id: storage.uid('asg'),
              ...payload,
              completed: false,
              createdAt: storage.toISODate(new Date())
            });
            storage.save(true);
            ui.toast(`Added assignment "${title}".`, 'success');
          }
          close();
        });
      }
    });
  }

  window.SSP.assignments = {
    render,
    openAssignmentModal
  };
})(window);
