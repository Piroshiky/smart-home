/* ============================================================
   快搭 · 通用工具
   ============================================================ */
(function () {
  const Utils = {};

  Utils.$ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  Utils.$$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };
  Utils.escapeHtml = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  Utils.formatCurrency = function (value) {
    const n = Number(value) || 0;
    return '¥' + Math.round(n).toLocaleString('zh-CN');
  };
  Utils.formatNumber = function (value, digits) {
    const n = Number(value) || 0;
    return n.toLocaleString('zh-CN', { maximumFractionDigits: digits == null ? 2 : digits });
  };
  Utils.formatDate = function (value) {
    const d = value ? new Date(value) : new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  Utils.debounce = function (fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      const ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, wait || 150);
    };
  };

  Utils.showToast = function (message, ms) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(Utils._toastTimer);
    Utils._toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2400);
  };

  let currentModal = null;
  Utils.closeModal = function () {
    if (currentModal) {
      document.removeEventListener('keydown', currentModal.onKey);
      if (currentModal.overlay.parentNode) currentModal.overlay.parentNode.removeChild(currentModal.overlay);
      document.body.classList.remove('no-scroll');
      const restore = currentModal.restoreFocus;
      currentModal = null;
      if (restore && typeof restore.focus === 'function') restore.focus();
    }
  };
  Utils.openModal = function (title, html) {
    Utils.closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + Utils.escapeHtml(title) + '">' +
        '<div class="modal__head">' +
          '<h3>' + Utils.escapeHtml(title) + '</h3>' +
          '<button type="button" class="modal__close" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="modal__body">' + html + '</div>' +
      '</div>';
    const onKey = function (e) {
      if (e.key === 'Escape') Utils.closeModal();
    };
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('.modal__close')) Utils.closeModal();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');
    currentModal = { overlay: overlay, onKey: onKey, restoreFocus: document.activeElement };
    const closeBtn = overlay.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
    return overlay;
  };

  Utils.downloadBlob = function (filename, content, type) {
    const blob = new Blob([content], { type: type || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  Utils.copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  };

  Utils.severityLabel = { high: '高风险', medium: '中风险', low: '低风险' };
  Utils.severityClass = { high: 'high', medium: 'medium', low: 'low' };

  window.Utils = Utils;
  window.$ = Utils.$;
  window.$$ = Utils.$$;
  window.escapeHtml = Utils.escapeHtml;
  window.showToast = Utils.showToast;
})();
