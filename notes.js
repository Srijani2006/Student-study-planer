/* ==========================================================================
   StudyPulse — Notes Manager (Auto-save, Pin, Search, Subject Filter)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  let activeNoteId = null;
  let searchQuery = '';
  let subjectFilter = '';
  let saveTimer = null;

  function getFilteredNotes() {
    const state = window.SSP.storage.getState();
    const q = searchQuery.trim().toLowerCase();
    return state.notes
      .filter((n) => {
        if (subjectFilter && n.subjectId !== subjectFilter) return false;
        if (!q) return true;
        return (n.title || '').toLowerCase().includes(q)
          || (n.content || '').toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }

  function createNewNote() {
    const storage = window.SSP.storage;
    const state = storage.getState();
    const nowIso = new Date().toISOString();
    const note = {
      id: storage.uid('note'),
      title: 'Untitled Note',
      subjectId: subjectFilter || (state.subjects[0] ? state.subjects[0].id : ''),
      content: '',
      pinned: false,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    state.notes.unshift(note);
    activeNoteId = note.id;
    storage.save(true);
    window.SSP.ui.toast('New note created.', 'success');
    const titleEl = document.getElementById('noteTitleInput');
    if (titleEl) {
      titleEl.focus();
      titleEl.select();
    }
  }

  function render() {
    const container = document.getElementById('view-notes');
    if (!container) return;

    const storage = window.SSP.storage;
    const ui = window.SSP.ui;
    const filtered = getFilteredNotes();

    if (!activeNoteId || !storage.getState().notes.some((n) => n.id === activeNoteId)) {
      activeNoteId = filtered[0] ? filtered[0].id : null;
    }

    const activeNote = activeNoteId
      ? storage.getState().notes.find((n) => n.id === activeNoteId) || null
      : null;

    container.innerHTML = `
      <div class="notes-layout">
        <!-- Sidebar List -->
        <aside class="card notes-sidebar-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <h3 class="card-title">All Notes (${filtered.length})</h3>
            <button type="button" class="btn btn-primary btn-sm" id="newNoteBtn">
              <i data-lucide="plus"></i> New
            </button>
          </div>

          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="search" class="input" id="noteSearchInput" placeholder="Search notes..." value="${ui.escapeHtml(searchQuery)}" style="min-width:0;" />
          </div>

          <select class="select" id="noteSubjectFilter" aria-label="Filter notes by subject">
            ${ui.renderSubjectOptions(subjectFilter, 'All Subjects')}
          </select>

          <div class="notes-list" id="notesListEl">
            ${filtered.length === 0
              ? `<div class="muted" style="font-size:0.84rem;text-align:center;padding:28px 12px;">No notes found. Create one to start capturing study summaries!</div>`
              : filtered.map((n) => {
                  const sub = storage.getSubjectById(n.subjectId);
                  return `
                    <button type="button" class="note-list-item ${n.id === activeNoteId ? 'active' : ''}" data-select-note="${ui.escapeHtml(n.id)}">
                      <div class="note-item-head">
                        <span class="note-item-title">${ui.escapeHtml(n.title || 'Untitled Note')}</span>
                        ${n.pinned ? `<i data-lucide="pin" style="width:13px;height:13px;color:var(--accent-purple);flex-shrink:0;"></i>` : ''}
                      </div>
                      <span class="note-item-preview">${ui.escapeHtml(n.content || 'Empty note...')}</span>
                      <div class="note-item-meta">
                        <span style="display:inline-flex;align-items:center;gap:5px;">
                          <span class="subject-dot" style="background:${sub ? sub.color : '#64748B'};width:7px;height:7px;"></span>
                          ${ui.escapeHtml(sub ? sub.name : 'General')}
                        </span>
                        <span>${ui.formatDateDisplay(n.updatedAt.slice(0, 10), { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </button>
                  `;
                }).join('')}
          </div>
        </aside>

        <!-- Editor -->
        <section class="card note-editor-card">
          ${activeNote ? `
            <div class="note-editor-toolbar">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <select class="select" id="noteSubjectSelect" aria-label="Note subject" style="width:auto;min-width:170px;">
                  ${ui.renderSubjectOptions(activeNote.subjectId, 'General')}
                </select>
                <span class="badge badge-neutral" id="noteSaveStatus">Saved</span>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn ${activeNote.pinned ? 'btn-primary' : 'btn-secondary'} btn-sm" id="notePinBtn">
                  <i data-lucide="pin"></i>
                  ${activeNote.pinned ? 'Pinned' : 'Pin'}
                </button>
                <button type="button" class="btn btn-danger-outline btn-sm" id="noteDeleteBtn">
                  <i data-lucide="trash-2"></i>
                  Delete
                </button>
              </div>
            </div>

            <input type="text" id="noteTitleInput" class="note-title-input" value="${ui.escapeHtml(activeNote.title)}" placeholder="Note title..." maxlength="140" />
            <textarea id="noteContentArea" class="note-content-area" placeholder="Write key formulas, lecture takeaways, summaries, or exam cues...">${ui.escapeHtml(activeNote.content)}</textarea>

            <div class="note-editor-footer">
              <span id="noteCreatedMeta">Created: ${ui.formatDateTimeDisplay(activeNote.createdAt)}</span>
              <span id="noteUpdatedMeta">Updated: ${ui.formatDateTimeDisplay(activeNote.updatedAt)}</span>
              <span id="noteWordCount">${countWords(activeNote.content)} words</span>
            </div>
          ` : ui.renderEmptyState({
            icon: 'notebook-pen',
            title: 'Select or create a note',
            description: 'Notes auto-save as you type and stay neatly organized by subject.',
            actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="emptyNewNoteBtn"><i data-lucide="plus"></i> Create Note</button>`
          })}
        </section>
      </div>
    `;

    bindEvents(container, activeNote);
    ui.refreshIcons(container);
  }

  function countWords(text) {
    const t = (text || '').trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function scheduleAutosave(note) {
    const statusEl = document.getElementById('noteSaveStatus');
    const wordEl = document.getElementById('noteWordCount');
    if (statusEl) statusEl.textContent = 'Saving...';
    if (wordEl) wordEl.textContent = `${countWords(note.content)} words`;

    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      note.updatedAt = new Date().toISOString();
      window.SSP.storage.save(false); // Don't rebuild editor while user is typing
      if (statusEl) statusEl.textContent = 'Saved';
      const updatedEl = document.getElementById('noteUpdatedMeta');
      if (updatedEl) updatedEl.textContent = `Updated: ${window.SSP.ui.formatDateTimeDisplay(note.updatedAt)}`;
      // Update sidebar preview smoothly
      const activeItem = document.querySelector(`.note-list-item[data-select-note="${CSS.escape(note.id)}"]`);
      if (activeItem) {
        const titleNode = activeItem.querySelector('.note-item-title');
        const previewNode = activeItem.querySelector('.note-item-preview');
        if (titleNode) titleNode.textContent = note.title || 'Untitled Note';
        if (previewNode) previewNode.textContent = note.content || 'Empty note...';
      }
    }, 350);
  }

  function bindEvents(container, activeNote) {
    const storage = window.SSP.storage;
    const ui = window.SSP.ui;

    const newBtn = container.querySelector('#newNoteBtn');
    const emptyNewBtn = container.querySelector('#emptyNewNoteBtn');
    if (newBtn) newBtn.addEventListener('click', createNewNote);
    if (emptyNewBtn) emptyNewBtn.addEventListener('click', createNewNote);

    const searchInput = container.querySelector('#noteSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const refreshed = document.getElementById('noteSearchInput');
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }

    const subFilter = container.querySelector('#noteSubjectFilter');
    if (subFilter) {
      subFilter.addEventListener('change', (e) => {
        subjectFilter = e.target.value;
        render();
      });
    }

    container.querySelectorAll('[data-select-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeNoteId = btn.getAttribute('data-select-note');
        render();
      });
    });

    if (!activeNote) return;

    const titleInput = container.querySelector('#noteTitleInput');
    const contentArea = container.querySelector('#noteContentArea');
    const subjectSelect = container.querySelector('#noteSubjectSelect');
    const pinBtn = container.querySelector('#notePinBtn');
    const delBtn = container.querySelector('#noteDeleteBtn');

    titleInput.addEventListener('input', (e) => {
      activeNote.title = e.target.value;
      scheduleAutosave(activeNote);
    });

    contentArea.addEventListener('input', (e) => {
      activeNote.content = e.target.value;
      scheduleAutosave(activeNote);
    });

    subjectSelect.addEventListener('change', (e) => {
      activeNote.subjectId = e.target.value;
      activeNote.updatedAt = new Date().toISOString();
      storage.save(true);
    });

    pinBtn.addEventListener('click', () => {
      activeNote.pinned = !activeNote.pinned;
      activeNote.updatedAt = new Date().toISOString();
      storage.save(true);
      ui.toast(activeNote.pinned ? 'Note pinned to top.' : 'Note unpinned.', 'info');
    });

    delBtn.addEventListener('click', async () => {
      const ok = await ui.confirmDialog({
        title: 'Delete Note',
        message: `Delete "${activeNote.title || 'Untitled Note'}" permanently?`,
        confirmText: 'Delete Note'
      });
      if (!ok) return;
      const st = storage.getState();
      st.notes = st.notes.filter((n) => n.id !== activeNote.id);
      activeNoteId = null;
      storage.save(true);
      ui.toast('Note deleted.', 'info');
    });
  }

  window.SSP.notes = {
    render,
    createNewNote
  };
})(window);
