/* ==========================================================================
   StudyPulse — Exam Planner (Live Countdowns & Syllabus Tracking)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let countdownTimer = null;

  function getCountdownParts(dateISO, time24) {
    const target = new Date(`${dateISO}T${time24 || '09:00'}:00`).getTime();
    const diff = target - Date.now();
    if (diff <= 0) {
      return { passed: true, days: 0, hours: 0, minutes: 0 };
    }
    const totalMin = Math.floor(diff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const minutes = totalMin % 60;
    return { passed: false, days, hours, minutes };
  }

  function updateCountdowns() {
    const view = document.getElementById('view-exams');
    if (!view || !view.classList.contains('active')) return;
    view.querySelectorAll('[data-exam-countdown]').forEach((el) => {
      const [date, time] = el.getAttribute('data-exam-countdown').split('|');
      const parts = getCountdownParts(date, time);
      const dEl = el.querySelector('[data-cd="d"]');
      const hEl = el.querySelector('[data-cd="h"]');
      const mEl = el.querySelector('[data-cd="m"]');
      if (dEl) dEl.textContent = String(parts.days);
      if (hEl) hEl.textContent = String(parts.hours).padStart(2, '0');
      if (mEl) mEl.textContent = String(parts.minutes).padStart(2, '0');
    });
  }

  function startTicker() {
    stopTicker();
    countdownTimer = setInterval(updateCountdowns, 30000);
  }

  function stopTicker() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function render() {
    const container = document.getElementById('view-exams');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const sorted = [...storage.getState().exams]
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

    container.innerHTML = `
      <div class="view-toolbar">
        <div class="toolbar-left">
          <span class="badge badge-purple">${sorted.length} exam${sorted.length === 1 ? '' : 's'} scheduled</span>
        </div>
        <div class="toolbar-right">
          <button type="button" class="btn btn-primary" id="addExamBtn">
            <i data-lucide="plus"></i>
            Add Exam
          </button>
        </div>
      </div>

      ${sorted.length === 0
        ? `<div class="card">${ui.renderEmptyState({
            icon: 'graduation-cap',
            title: 'No examinations scheduled',
            description: 'Add your upcoming tests and finals to track live countdowns and syllabus readiness.',
            actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="emptyAddExamBtn"><i data-lucide="plus"></i> Add Exam</button>`
          })}</div>`
        : `<div class="exams-grid">
            ${sorted.map((exam) => {
              const sub = storage.getSubjectById(exam.subjectId);
              const color = sub ? sub.color : '#8B5CF6';
              const cd = getCountdownParts(exam.date, exam.time);
              const total = Math.max(1, exam.syllabusTotal || 1);
              const done = Math.min(total, exam.syllabusDone || 0);
              const pct = Math.round((done / total) * 100);
              return `
                <article class="card card-hover exam-card">
                  <div class="subject-card-accent" style="background:${color};"></div>

                  <div class="subject-head">
                    <div style="min-width:0;">
                      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
                        <span class="subject-dot" style="background:${color};"></span>
                        <span class="muted" style="font-size:0.78rem;font-weight:500;">${ui.escapeHtml(sub ? sub.name : 'General')}</span>
                      </div>
                      <h3 class="subject-title">${ui.escapeHtml(exam.title)}</h3>
                      <p class="subject-meta">
                        ${ui.formatDateDisplay(exam.date)} • ${ui.formatTime12h(exam.time)}
                        ${exam.location ? ` • ${ui.escapeHtml(exam.location)}` : ''}
                      </p>
                    </div>
                    <div class="subject-actions">
                      <button type="button" class="icon-btn icon-btn-sm" data-edit-exam="${ui.escapeHtml(exam.id)}" aria-label="Edit exam">
                        <i data-lucide="pencil"></i>
                      </button>
                      <button type="button" class="icon-btn icon-btn-sm" data-delete-exam="${ui.escapeHtml(exam.id)}" aria-label="Delete exam">
                        <i data-lucide="trash-2"></i>
                      </button>
                    </div>
                  </div>

                  ${cd.passed
                    ? `<div class="badge badge-neutral" style="align-self:flex-start;">Exam date has passed</div>`
                    : `<div class="exam-countdown" data-exam-countdown="${ui.escapeHtml(exam.date)}|${ui.escapeHtml(exam.time)}">
                        <div>
                          <div class="countdown-val" data-cd="d">${cd.days}</div>
                          <div class="countdown-label">Days</div>
                        </div>
                        <div>
                          <div class="countdown-val" data-cd="h">${String(cd.hours).padStart(2, '0')}</div>
                          <div class="countdown-label">Hours</div>
                        </div>
                        <div>
                          <div class="countdown-val" data-cd="m">${String(cd.minutes).padStart(2, '0')}</div>
                          <div class="countdown-label">Minutes</div>
                        </div>
                      </div>`}

                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;font-size:0.82rem;">
                      <span class="secondary">Syllabus Completed (${done}/${total} units)</span>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" class="icon-btn icon-btn-sm" style="width:24px;height:24px;" data-syl-dec="${ui.escapeHtml(exam.id)}" aria-label="Decrease completed units">
                          <i data-lucide="minus"></i>
                        </button>
                        <strong class="tabular" style="min-width:34px;text-align:center;color:${color};">${pct}%</strong>
                        <button type="button" class="icon-btn icon-btn-sm" style="width:24px;height:24px;" data-syl-inc="${ui.escapeHtml(exam.id)}" aria-label="Increase completed units">
                          <i data-lucide="plus"></i>
                        </button>
                      </div>
                    </div>
                    <div class="progress-track progress-track-lg">
                      <div class="progress-fill" style="width:${pct}%;background:${color};"></div>
                    </div>
                  </div>

                  ${exam.notes ? `<div class="exam-notes-box">${ui.escapeHtml(exam.notes)}</div>` : ''}
                </article>
              `;
            }).join('')}
          </div>`}
    `;

    bindEvents(container);
    ui.refreshIcons(container);
    startTicker();
  }

  function bindEvents(container) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;

    container.querySelector('#addExamBtn').addEventListener('click', () => openExamModal());
    const emptyAdd = container.querySelector('#emptyAddExamBtn');
    if (emptyAdd) emptyAdd.addEventListener('click', () => openExamModal());

    container.querySelectorAll('[data-edit-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exam = storage.getState().exams.find((e) => e.id === btn.getAttribute('data-edit-exam'));
        if (exam) openExamModal(exam);
      });
    });

    container.querySelectorAll('[data-delete-exam]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-exam');
        const exam = storage.getState().exams.find((e) => e.id === id);
        if (!exam) return;
        const ok = await ui.confirmDialog({
          title: 'Delete Exam',
          message: `Remove "${exam.title}" from your Exam Planner?`,
          confirmText: 'Delete'
        });
        if (!ok) return;
        const st = storage.getState();
        st.exams = st.exams.filter((e) => e.id !== id);
        storage.save(true);
        ui.toast('Exam deleted.', 'info');
      });
    });

    container.querySelectorAll('[data-syl-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exam = storage.getState().exams.find((e) => e.id === btn.getAttribute('data-syl-inc'));
        if (!exam || exam.syllabusDone >= exam.syllabusTotal) return;
        exam.syllabusDone += 1;
        storage.save(true);
      });
    });

    container.querySelectorAll('[data-syl-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exam = storage.getState().exams.find((e) => e.id === btn.getAttribute('data-syl-dec'));
        if (!exam || exam.syllabusDone <= 0) return;
        exam.syllabusDone -= 1;
        storage.save(true);
      });
    });
  }

  function openExamModal(existing) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const isEdit = Boolean(existing);
    const defaultDate = existing ? existing.date : storage.toISODate(storage.addDays(new Date(), 10));

    ui.openModal({
      title: isEdit ? 'Edit Exam' : 'Add Upcoming Exam',
      content: `
        <form id="examForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="exTitle">Exam Title <span class="req">*</span></label>
            <input type="text" id="exTitle" name="title" class="input" placeholder="e.g., Data Structures Midterm" value="${ui.escapeHtml(existing ? existing.title : '')}" maxlength="100" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="exSubject">Subject</label>
            <select id="exSubject" name="subjectId" class="select">
              ${ui.renderSubjectOptions(existing ? existing.subjectId : '', 'General')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="exLocation">Room / Location</label>
            <input type="text" id="exLocation" name="location" class="input" placeholder="e.g., Hall A-204" value="${ui.escapeHtml(existing ? existing.location : '')}" maxlength="80" />
          </div>
          <div class="form-group">
            <label class="form-label" for="exDate">Exam Date <span class="req">*</span></label>
            <input type="date" id="exDate" name="date" class="input" value="${ui.escapeHtml(defaultDate)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="exTime">Exam Time <span class="req">*</span></label>
            <input type="time" id="exTime" name="time" class="input" value="${ui.escapeHtml(existing ? existing.time : '09:30')}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="exSylDone">Units Completed</label>
            <input type="number" id="exSylDone" name="syllabusDone" class="input tabular" min="0" max="100" value="${existing ? existing.syllabusDone : 0}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="exSylTotal">Total Units</label>
            <input type="number" id="exSylTotal" name="syllabusTotal" class="input tabular" min="1" max="100" value="${existing ? existing.syllabusTotal : 5}" />
          </div>
          <div class="form-group full">
            <label class="form-label" for="exNotes">Preparation Notes</label>
            <textarea id="exNotes" name="notes" class="textarea" rows="3" placeholder="Topics to prioritize, allowed materials, reminders..." maxlength="500">${ui.escapeHtml(existing ? existing.notes : '')}</textarea>
          </div>
          <div class="form-group full"><span class="form-error hidden" id="exError"></span></div>
          <div class="form-group full modal-footer" style="padding:14px 0 0;border-top:1px solid var(--border-color);margin-top:4px;">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Exam'}</button>
          </div>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('[data-modal-cancel]').addEventListener('click', close);
        const form = body.querySelector('#examForm');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const errEl = form.querySelector('#exError');
          const title = form.title.value.trim();
          const date = form.date.value;
          const time = form.time.value;
          const total = Math.max(1, Number(form.syllabusTotal.value) || 1);
          const done = Math.min(total, Math.max(0, Number(form.syllabusDone.value) || 0));

          if (!title || !storage.isValidDateString(date) || !storage.isValidTimeString(time)) {
            errEl.textContent = 'Please provide a valid title, date, and exam time.';
            errEl.classList.remove('hidden');
            return;
          }
          errEl.classList.add('hidden');

          const payload = {
            title,
            subjectId: form.subjectId.value,
            location: form.location.value.trim(),
            date,
            time,
            syllabusDone: Math.round(done),
            syllabusTotal: Math.round(total),
            notes: form.notes.value.trim()
          };

          if (isEdit) {
            Object.assign(existing, payload);
            storage.save(true);
            ui.toast(`Updated "${title}".`, 'success');
          } else {
            storage.getState().exams.push({ id: storage.uid('exm'), ...payload });
            storage.save(true);
            ui.toast(`Added "${title}" to Exam Planner.`, 'success');
          }
          close();
        });
      }
    });
  }

  window.SSP.exams = {
    render,
    openExamModal,
    stopTicker
  };
})(window);
