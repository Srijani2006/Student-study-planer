/* ==========================================================================
   StudyPulse — Shared UI Helpers (Modals, Toasts, Confirm, Formatters)
   ========================================================================== */
(function (window) {
  'use strict';

  window.SSP = window.SSP || {};

  const SUBJECT_COLORS = [
    '#8B5CF6', '#6366F1', '#3B82F6', '#06B6D4',
    '#10B981', '#F59E0B', '#F97316', '#EF4444',
    '#EC4899', '#A855F7'
  ];

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try {
        if (root) {
          window.lucide.createIcons({ nameAttr: 'data-lucide', attrs: {}, root });
        } else {
          window.lucide.createIcons();
        }
      } catch (e) {
        // Fallback silently if Lucide throws on an unknown icon
        window.lucide.createIcons();
      }
    }
  }

  function formatDuration(minutes) {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    const hrs = Math.floor(m / 60);
    const rem = m % 60;
    if (hrs === 0) return `${rem}m`;
    if (rem === 0) return `${hrs}h`;
    return `${hrs}h ${rem}m`;
  }

  function formatHoursDecimal(minutes) {
    return ((Number(minutes) || 0) / 60).toFixed(1);
  }

  function formatDateDisplay(isoDate, options) {
    if (!isoDate) return '';
    const d = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('en-US', options || { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatDateTimeDisplay(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatTime12h(time24) {
    if (!time24 || !time24.includes(':')) return time24 || '';
    const [hStr, mStr] = time24.split(':');
    let h = Number(hStr);
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${mStr} ${suffix}`;
  }

  function priorityBadgeClass(priority) {
    if (priority === 'High') return 'badge-danger';
    if (priority === 'Medium') return 'badge-warning';
    return 'badge-info';
  }

  function renderEmptyState({ icon = 'inbox', title, description, actionHtml = '' }) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="${escapeHtml(icon)}"></i></div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(description)}</p>
        ${actionHtml}
      </div>
    `;
  }

  function renderSubjectOptions(selectedId, includeBlankLabel) {
    const subjects = window.SSP.storage.getState().subjects;
    let html = includeBlankLabel
      ? `<option value="">${escapeHtml(includeBlankLabel)}</option>`
      : '';
    html += subjects.map((s) => `
      <option value="${escapeHtml(s.id)}" ${s.id === selectedId ? 'selected' : ''}>
        ${escapeHtml(s.name)}${s.code ? ` (${escapeHtml(s.code)})` : ''}
      </option>
    `).join('');
    return html;
  }

  function renderColorSwatches(selectedColor, inputName = 'color') {
    return `
      <div class="color-swatches" data-swatch-group="${escapeHtml(inputName)}">
        ${SUBJECT_COLORS.map((hex) => `
          <button type="button" class="color-swatch ${hex.toLowerCase() === (selectedColor || '').toLowerCase() ? 'selected' : ''}"
            data-color="${hex}" style="background-color: ${hex};" aria-label="Select color ${hex}"></button>
        `).join('')}
      </div>
      <input type="hidden" name="${escapeHtml(inputName)}" value="${escapeHtml(selectedColor || SUBJECT_COLORS[0])}" />
    `;
  }

  function bindColorSwatches(container) {
    container.querySelectorAll('[data-swatch-group]').forEach((group) => {
      const name = group.getAttribute('data-swatch-group');
      const hidden = container.querySelector(`input[name="${name}"]`);
      group.querySelectorAll('.color-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          group.querySelectorAll('.color-swatch').forEach((b) => b.classList.remove('selected'));
          btn.classList.add('selected');
          if (hidden) hidden.value = btn.getAttribute('data-color');
        });
      });
    });
  }

  /* -------- Toast Notifications -------- */
  function toast(message, type = 'success', duration = 3400) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const iconMap = {
      success: 'check-circle-2',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `
      <i data-lucide="${iconMap[type] || 'info'}" class="toast-icon"></i>
      <div class="toast-content">${escapeHtml(message)}</div>
      <button type="button" class="toast-close" aria-label="Dismiss notification">
        <i data-lucide="x" style="width:15px;height:15px;"></i>
      </button>
    `;

    container.appendChild(el);
    refreshIcons(el);

    const dismiss = () => {
      if (el.classList.contains('leaving')) return;
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 200);
    };

    el.querySelector('.toast-close').addEventListener('click', dismiss);
    if (duration > 0) setTimeout(dismiss, duration);
  }

  /* -------- Modal Dialog -------- */
  let activeModalCloseCb = null;

  function openModal({ title, content, onMount, onClose, size }) {
    const backdrop = document.getElementById('modalBackdrop');
    const dialog = document.getElementById('modalDialog');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');
    if (!backdrop || !dialog || !titleEl || !bodyEl) return;

    titleEl.textContent = title || 'Dialog';
    dialog.classList.toggle('modal-sm', size === 'sm');
    bodyEl.innerHTML = content || '';
    backdrop.classList.remove('hidden');
    activeModalCloseCb = typeof onClose === 'function' ? onClose : null;

    refreshIcons(bodyEl);
    bindColorSwatches(bodyEl);

    if (typeof onMount === 'function') {
      onMount(bodyEl, closeModal);
    }

    const firstInput = bodyEl.querySelector('input:not([type="hidden"]), select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 60);
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    const bodyEl = document.getElementById('modalBody');
    if (!backdrop) return;
    backdrop.classList.add('hidden');
    if (bodyEl) bodyEl.innerHTML = '';
    if (activeModalCloseCb) {
      const cb = activeModalCloseCb;
      activeModalCloseCb = null;
      cb();
    }
  }

  /* -------- Confirmation Dialog -------- */
  let confirmResolver = null;

  function confirmDialog({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = true }) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById('confirmBackdrop');
      const titleEl = document.getElementById('confirmTitle');
      const msgEl = document.getElementById('confirmMessage');
      const okBtn = document.getElementById('confirmOkBtn');

      if (!backdrop || !titleEl || !msgEl || !okBtn) {
        resolve(window.confirm(message));
        return;
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = confirmText;
      okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';
      backdrop.classList.remove('hidden');
      confirmResolver = resolve;
      setTimeout(() => okBtn.focus(), 40);
    });
  }

  function resolveConfirm(result) {
    const backdrop = document.getElementById('confirmBackdrop');
    if (backdrop) backdrop.classList.add('hidden');
    if (confirmResolver) {
      const r = confirmResolver;
      confirmResolver = null;
      r(result);
    }
  }

  function initGlobalDialogs() {
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeModal();
      });
    }

    const confirmBackdrop = document.getElementById('confirmBackdrop');
    const confirmCloseBtn = document.getElementById('confirmCloseBtn');
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    const confirmOkBtn = document.getElementById('confirmOkBtn');

    if (confirmCloseBtn) confirmCloseBtn.addEventListener('click', () => resolveConfirm(false));
    if (confirmCancelBtn) confirmCancelBtn.addEventListener('click', () => resolveConfirm(false));
    if (confirmOkBtn) confirmOkBtn.addEventListener('click', () => resolveConfirm(true));
    if (confirmBackdrop) {
      confirmBackdrop.addEventListener('click', (e) => {
        if (e.target === confirmBackdrop) resolveConfirm(false);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (confirmBackdrop && !confirmBackdrop.classList.contains('hidden')) {
          resolveConfirm(false);
        } else if (modalBackdrop && !modalBackdrop.classList.contains('hidden')) {
          closeModal();
        }
      }
    });
  }

  /**
   * Play a gentle completion chime via Web Audio API (no external audio file needed).
   */
  function playCompletionChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    } catch (err) {
      // Ignore audio errors when autoplay is blocked
    }
  }

  window.SSP.ui = {
    SUBJECT_COLORS,
    escapeHtml,
    refreshIcons,
    formatDuration,
    formatHoursDecimal,
    formatDateDisplay,
    formatDateTimeDisplay,
    formatTime12h,
    priorityBadgeClass,
    renderEmptyState,
    renderSubjectOptions,
    renderColorSwatches,
    bindColorSwatches,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    initGlobalDialogs,
    playCompletionChime
  };
})(window);
