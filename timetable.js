/* ==========================================================================
   StudyPulse — Interactive Study Timetable (Daily/Weekly + Drag & Drop)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let viewMode = 'week'; // 'week' | 'day'
  let anchorDateISO = window.SSP.storage.toISODate(new Date());
  let draggedSessionId = null;

  function getStartOfWeek(isoDate) {
    const d = new Date(`${isoDate}T00:00:00`);
    const day = d.getDay(); // 0=Sun..6=Sat
    const diff = day === 0 ? -6 : 1 - day; // Monday start
    d.setDate(d.getDate() + diff);
    return d;
  }

  function hasConflict(session) {
    return window.SSP.storage.findOverlappingSessions(
      session.date,
      session.startTime,
      session.endTime,
      session.id
    ).length > 0;
  }

  function render() {
    const container = document.getElementById('view-timetable');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    const startOfWeek = getStartOfWeek(anchorDateISO);
    const endOfWeek = storage.addDays(startOfWeek, 6);
    const rangeLabel = viewMode === 'week'
      ? `${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
      : ui.formatDateDisplay(anchorDateISO, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

    const conflictCount = state.sessions.filter((s) => hasConflict(s)).length;

    container.innerHTML = `
      <div class="view-toolbar">
        <div class="toolbar-left">
          <div class="pill-tabs" role="tablist" aria-label="Timetable view mode">
            <button type="button" class="pill-tab ${viewMode === 'week' ? 'active' : ''}" data-tt-mode="week">Weekly</button>
            <button type="button" class="pill-tab ${viewMode === 'day' ? 'active' : ''}" data-tt-mode="day">Daily</button>
          </div>

          <div class="week-nav">
            <button type="button" class="icon-btn icon-btn-sm" id="ttPrevBtn" aria-label="Previous period">
              <i data-lucide="chevron-left"></i>
            </button>
            <span class="week-range-label">${ui.escapeHtml(rangeLabel)}</span>
            <button type="button" class="icon-btn icon-btn-sm" id="ttNextBtn" aria-label="Next period">
              <i data-lucide="chevron-right"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="ttTodayBtn">Today</button>
          </div>
        </div>

        <div class="toolbar-right">
          ${conflictCount > 0 ? `<span class="badge badge-danger"><i data-lucide="alert-triangle" style="width:12px;height:12px;"></i>${conflictCount} overlap conflict${conflictCount > 1 ? 's' : ''}</span>` : ''}
          <button type="button" class="btn btn-primary" id="ttAddSessionBtn">
            <i data-lucide="plus"></i>
            Add Session
          </button>
        </div>
      </div>

      ${viewMode === 'week' ? renderWeekView(startOfWeek) : renderDayView()}
    `;

    bindEvents(container);
    ui.refreshIcons(container);
  }

  function renderWeekView(startOfWeek) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();
    const todayISO = storage.toISODate(new Date());

    const cols = [];
    for (let i = 0; i < 7; i++) {
      const dateObj = storage.addDays(startOfWeek, i);
      const iso = storage.toISODate(dateObj);
      const isToday = iso === todayISO;
      const daySessions = state.sessions
        .filter((s) => s.date === iso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      cols.push(`
        <div class="day-column ${isToday ? 'today' : ''}" data-drop-date="${iso}">
          <div class="day-col-header">
            <div>
              <div class="day-col-name">${dateObj.toLocaleDateString('en-US', { weekday: 'short' })}</div>
              <div class="day-col-date">${dateObj.getDate()}</div>
            </div>
            <button type="button" class="icon-btn icon-btn-sm" data-quick-add-date="${iso}" title="Add session on ${iso}" aria-label="Add session on ${iso}">
              <i data-lucide="plus"></i>
            </button>
          </div>
          ${daySessions.length === 0
            ? `<div class="muted" style="font-size:0.74rem;text-align:center;margin-top:20px;opacity:0.7;">Drop or add session</div>`
            : daySessions.map((ses) => {
                const sub = storage.getSubjectById(ses.subjectId);
                const color = sub ? sub.color : '#8B5CF6';
                const conflict = hasConflict(ses);
                return `
                  <div class="session-card ${ses.completed ? 'completed' : ''} ${conflict ? 'conflict' : ''}"
                       draggable="true"
                       data-session-id="${ui.escapeHtml(ses.id)}"
                       style="border-left-color:${color};">
                    <div class="session-title">${ui.escapeHtml(ses.title)}</div>
                    <div class="session-time">${ui.formatTime12h(ses.startTime)} – ${ui.formatTime12h(ses.endTime)}</div>
                    <div style="font-size:0.72rem;color:var(--text-secondary);display:flex;align-items:center;gap:5px;">
                      <span class="subject-dot" style="background:${color};width:7px;height:7px;"></span>
                      ${ui.escapeHtml(sub ? sub.name : 'General')}
                    </div>
                    ${conflict ? `<span class="badge badge-danger" style="align-self:flex-start;">Overlap</span>` : ''}
                    <div class="session-footer">
                      <span class="badge ${ui.priorityBadgeClass(ses.priority)}" style="font-size:0.66rem;">${ui.escapeHtml(ses.priority)}</span>
                      <div class="session-actions">
                        <button type="button" class="icon-btn icon-btn-sm" style="width:24px;height:24px;" data-tt-toggle="${ui.escapeHtml(ses.id)}" title="${ses.completed ? 'Mark incomplete' : 'Mark completed'}">
                          <i data-lucide="${ses.completed ? 'rotate-ccw' : 'check'}"></i>
                        </button>
                        <button type="button" class="icon-btn icon-btn-sm" style="width:24px;height:24px;" data-tt-edit="${ui.escapeHtml(ses.id)}" title="Edit session">
                          <i data-lucide="pencil"></i>
                        </button>
                        <button type="button" class="icon-btn icon-btn-sm" style="width:24px;height:24px;" data-tt-delete="${ui.escapeHtml(ses.id)}" title="Delete session">
                          <i data-lucide="trash-2"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      `);
    }

    return `
      <p class="muted" style="font-size:0.8rem;margin-bottom:12px;">
        <i data-lucide="move" style="width:13px;height:13px;display:inline-block;vertical-align:-2px;margin-right:4px;"></i>
        Tip: Drag and drop any session card onto another day column to reschedule it.
      </p>
      <div class="timetable-week-grid">${cols.join('')}</div>
    `;
  }

  function renderDayView() {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const daySessions = storage.getState().sessions
      .filter((s) => s.date === anchorDateISO)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (daySessions.length === 0) {
      return `
        <div class="card">
          ${ui.renderEmptyState({
            icon: 'calendar-clock',
            title: 'No study sessions scheduled for this day',
            description: 'Add a time-blocked session with subject color and priority to structure your day.',
            actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="dayEmptyAddBtn"><i data-lucide="plus"></i> Add Session</button>`
          })}
        </div>
      `;
    }

    return `
      <div class="daily-schedule-list">
        ${daySessions.map((ses) => {
          const sub = storage.getSubjectById(ses.subjectId);
          const color = sub ? sub.color : '#8B5CF6';
          const dur = storage.getSessionDurationMinutes(ses);
          const conflict = hasConflict(ses);
          return `
            <div class="daily-session-row ${conflict ? 'conflict' : ''}" style="border-left-color:${color};">
              <div>
                <div class="daily-session-time">${ui.formatTime12h(ses.startTime)}</div>
                <div class="muted" style="font-size:0.78rem;">to ${ui.formatTime12h(ses.endTime)} (${ui.formatDuration(dur)})</div>
              </div>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  <button type="button" class="check-btn ${ses.completed ? 'checked' : ''}" data-tt-toggle="${ui.escapeHtml(ses.id)}" aria-label="Toggle completed">
                    ${ses.completed ? '<i data-lucide="check"></i>' : ''}
                  </button>
                  <strong style="font-size:1rem;${ses.completed ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${ui.escapeHtml(ses.title)}</strong>
                  <span class="badge ${ui.priorityBadgeClass(ses.priority)}">${ui.escapeHtml(ses.priority)}</span>
                  ${conflict ? `<span class="badge badge-danger">Overlapping Time</span>` : ''}
                </div>
                <div class="muted" style="font-size:0.82rem;display:flex;align-items:center;gap:6px;">
                  <span class="subject-dot" style="background:${color};"></span>
                  ${ui.escapeHtml(sub ? sub.name : 'General')}
                </div>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-secondary btn-sm" data-tt-edit="${ui.escapeHtml(ses.id)}">
                  <i data-lucide="pencil"></i> Edit
                </button>
                <button type="button" class="icon-btn icon-btn-sm" data-tt-delete="${ui.escapeHtml(ses.id)}" aria-label="Delete session">
                  <i data-lucide="trash-2"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function bindEvents(container) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;

    container.querySelectorAll('[data-tt-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewMode = btn.getAttribute('data-tt-mode');
        render();
      });
    });

    container.querySelector('#ttPrevBtn').addEventListener('click', () => {
      const step = viewMode === 'week' ? -7 : -1;
      anchorDateISO = storage.toISODate(storage.addDays(new Date(`${anchorDateISO}T00:00:00`), step));
      render();
    });

    container.querySelector('#ttNextBtn').addEventListener('click', () => {
      const step = viewMode === 'week' ? 7 : 1;
      anchorDateISO = storage.toISODate(storage.addDays(new Date(`${anchorDateISO}T00:00:00`), step));
      render();
    });

    container.querySelector('#ttTodayBtn').addEventListener('click', () => {
      anchorDateISO = storage.toISODate(new Date());
      render();
    });

    container.querySelector('#ttAddSessionBtn').addEventListener('click', () => openSessionModal(null, anchorDateISO));
    const dayEmptyAdd = container.querySelector('#dayEmptyAddBtn');
    if (dayEmptyAdd) dayEmptyAdd.addEventListener('click', () => openSessionModal(null, anchorDateISO));

    container.querySelectorAll('[data-quick-add-date]').forEach((btn) => {
      btn.addEventListener('click', () => openSessionModal(null, btn.getAttribute('data-quick-add-date')));
    });

    container.querySelectorAll('[data-tt-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ses = storage.getState().sessions.find((s) => s.id === btn.getAttribute('data-tt-toggle'));
        if (!ses) return;
        ses.completed = !ses.completed;
        storage.save(true);
        ui.toast(ses.completed ? 'Session completed — study hours updated!' : 'Session marked incomplete.', 'success');
      });
    });

    container.querySelectorAll('[data-tt-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ses = storage.getState().sessions.find((s) => s.id === btn.getAttribute('data-tt-edit'));
        if (ses) openSessionModal(ses);
      });
    });

    container.querySelectorAll('[data-tt-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-tt-delete');
        const ses = storage.getState().sessions.find((s) => s.id === id);
        if (!ses) return;
        const ok = await ui.confirmDialog({
          title: 'Delete Study Session',
          message: `Remove "${ses.title}" scheduled on ${ui.formatDateDisplay(ses.date)}?`,
          confirmText: 'Delete'
        });
        if (!ok) return;
        const st = storage.getState();
        st.sessions = st.sessions.filter((s) => s.id !== id);
        storage.save(true);
        ui.toast('Study session deleted.', 'info');
      });
    });

    // Drag and Drop in Weekly View
    container.querySelectorAll('.session-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        draggedSessionId = card.getAttribute('data-session-id');
        card.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', draggedSessionId);
        }
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        container.querySelectorAll('.day-column').forEach((col) => col.classList.remove('drag-over'));
        draggedSessionId = null;
      });
    });

    container.querySelectorAll('.day-column[data-drop-date]').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => {
        col.classList.remove('drag-over');
      });
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const id = draggedSessionId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
        const newDate = col.getAttribute('data-drop-date');
        const ses = storage.getState().sessions.find((s) => s.id === id);
        if (!ses || !newDate || ses.date === newDate) return;

        const overlaps = storage.findOverlappingSessions(newDate, ses.startTime, ses.endTime, ses.id);
        ses.date = newDate;
        storage.save(true);
        if (overlaps.length > 0) {
          ui.toast(`Moved to ${ui.formatDateDisplay(newDate)}, but it overlaps with "${overlaps[0].title}".`, 'warning', 4500);
        } else {
          ui.toast(`Rescheduled "${ses.title}" to ${ui.formatDateDisplay(newDate)}.`, 'success');
        }
      });
    });
  }

  function openSessionModal(existing, defaultDate) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const state = storage.getState();

    if (state.subjects.length === 0) {
      ui.toast('Add at least one subject before scheduling a session.', 'warning');
      window.SSP.subjects.openSubjectModal();
      return;
    }

    const isEdit = Boolean(existing);
    const dateVal = existing ? existing.date : (defaultDate || storage.toISODate(new Date()));

    ui.openModal({
      title: isEdit ? 'Edit Study Session' : 'Schedule Study Session',
      content: `
        <form id="sessionForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="sesTitle">Session Title <span class="req">*</span></label>
            <input type="text" id="sesTitle" name="title" class="input" placeholder="e.g., Revise Graph Traversal" value="${ui.escapeHtml(existing ? existing.title : '')}" maxlength="100" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="sesSubject">Subject <span class="req">*</span></label>
            <select id="sesSubject" name="subjectId" class="select" required>
              ${ui.renderSubjectOptions(existing ? existing.subjectId : state.subjects[0].id, '')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="sesPriority">Priority</label>
            <select id="sesPriority" name="priority" class="select">
              ${['Low', 'Medium', 'High'].map((p) => `<option value="${p}" ${(existing ? existing.priority : 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="sesDate">Date <span class="req">*</span></label>
            <input type="date" id="sesDate" name="date" class="input" value="${ui.escapeHtml(dateVal)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="sesStart">Start Time <span class="req">*</span></label>
            <input type="time" id="sesStart" name="startTime" class="input" value="${ui.escapeHtml(existing ? existing.startTime : '09:00')}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="sesEnd">End Time <span class="req">*</span></label>
            <input type="time" id="sesEnd" name="endTime" class="input" value="${ui.escapeHtml(existing ? existing.endTime : '10:30')}" required />
          </div>
          <div class="form-group full">
            <span class="form-error hidden" id="sesError"></span>
            <span class="form-hint hidden" id="sesOverlapWarn" style="color:var(--warning);font-weight:500;"></span>
          </div>
          <div class="form-group full modal-footer" style="padding:14px 0 0;border-top:1px solid var(--border-color);margin-top:4px;">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Session'}</button>
          </div>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('[data-modal-cancel]').addEventListener('click', close);
        const form = body.querySelector('#sessionForm');
        const errEl = form.querySelector('#sesError');
        const warnEl = form.querySelector('#sesOverlapWarn');

        const checkLiveOverlap = () => {
          const d = form.date.value;
          const st = form.startTime.value;
          const en = form.endTime.value;
          if (!d || !st || !en || storage.timeToMinutes(en) <= storage.timeToMinutes(st)) {
            warnEl.classList.add('hidden');
            return;
          }
          const overlaps = storage.findOverlappingSessions(d, st, en, existing ? existing.id : null);
          if (overlaps.length > 0) {
            warnEl.textContent = `Heads up: overlaps with "${overlaps[0].title}" (${ui.formatTime12h(overlaps[0].startTime)} – ${ui.formatTime12h(overlaps[0].endTime)}).`;
            warnEl.classList.remove('hidden');
          } else {
            warnEl.classList.add('hidden');
          }
        };

        ['date', 'startTime', 'endTime'].forEach((n) => form[n].addEventListener('change', checkLiveOverlap));
        checkLiveOverlap();

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const title = form.title.value.trim();
          const date = form.date.value;
          const startTime = form.startTime.value;
          const endTime = form.endTime.value;

          if (!title) {
            errEl.textContent = 'Please enter a session title.';
            errEl.classList.remove('hidden');
            return;
          }
          if (!storage.isValidDateString(date)) {
            errEl.textContent = 'Please pick a valid date.';
            errEl.classList.remove('hidden');
            return;
          }
          if (storage.timeToMinutes(endTime) <= storage.timeToMinutes(startTime)) {
            errEl.textContent = 'End time must be later than start time.';
            errEl.classList.remove('hidden');
            return;
          }
          errEl.classList.add('hidden');

          const overlaps = storage.findOverlappingSessions(date, startTime, endTime, existing ? existing.id : null);
          const payload = {
            title,
            subjectId: form.subjectId.value,
            date,
            startTime,
            endTime,
            priority: form.priority.value
          };

          if (isEdit) {
            Object.assign(existing, payload);
            storage.save(true);
            ui.toast(overlaps.length ? 'Session updated (overlapping slot detected).' : 'Study session updated!', overlaps.length ? 'warning' : 'success');
          } else {
            state.sessions.push({ id: storage.uid('ses'), ...payload, completed: false });
            storage.save(true);
            ui.toast(overlaps.length ? 'Session added with an overlap warning.' : 'Study session scheduled!', overlaps.length ? 'warning' : 'success');
          }
          close();
        });
      }
    });
  }

  window.SSP.timetable = {
    render,
    openSessionModal
  };
})(window);
