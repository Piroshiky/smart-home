/* === DOM Helpers === */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

/* === Create element with attributes and children === */
function createEl(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className') el.className = val;
    else if (key === 'innerHTML') el.innerHTML = val;
    else if (key === 'textContent') el.textContent = val;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), val);
    else if (key === 'style' && typeof val === 'object') Object.assign(el.style, val);
    else el.setAttribute(key, val);
  }
  children.forEach(child => {
    if (typeof child === 'string') el.appendChild(document.createTextNode(child));
    else if (child instanceof Node) el.appendChild(child);
  });
  return el;
}

/* === Show modal === */
function showModal(title, contentHtml, options = {}) {
  const { closable = true } = options;
  const overlay = createEl('div', { className: 'modal-overlay' });
  const modal = createEl('div', { className: 'modal' });

  const header = createEl('div', { className: 'modal__header' },
    createEl('h3', { className: 'modal__title', textContent: title }),
    closable ? createEl('button', { className: 'modal__close', innerHTML: '&times;', onClick: () => close() }) : ''
  );
  const body = createEl('div', { className: 'modal__body', innerHTML: contentHtml });

  modal.appendChild(header);
  modal.appendChild(body);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  function close() {
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.2s ease';
    setTimeout(() => {
      overlay.remove();
      document.body.style.overflow = '';
    }, 200);
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && closable) close();
  });

  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', escHandler); }
  });

  return { close };
}

/* === Show toast === */
function showToast(message, type = 'info', duration = 3000) {
  let container = $('.toast-container');
  if (!container) {
    container = createEl('div', { className: 'toast-container' });
    document.body.appendChild(container);
  }

  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const toast = createEl('div', { className: `toast toast--${type}` },
    createEl('span', { className: 'toast__icon', textContent: icons[type] || icons.info }),
    createEl('span', { textContent: message })
  );

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* === Format currency (CNY) === */
function formatCurrency(amount) {
  return '¥' + amount.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/* === Format date === */
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/* === Debounce === */
function debounce(fn, delay = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/* === Insert page HTML into main content === */
function renderPageHTML(html) {
  const main = $('.main-content');
  if (!main) return;
  main.innerHTML = html;
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* === Load external script dynamically === */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    // Avoid duplicate loading
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

/* === IntersectionObserver helper === */
function observeReveal(selector = '.reveal') {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -30px 0px' });

  $$(selector).forEach(el => observer.observe(el));
  return observer;
}

/* === Animated counter === */
function animateCounter(el, target, duration = 2000) {
  const start = 0;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease-out curve
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);
    el.textContent = current.toLocaleString('zh-CN');
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = target.toLocaleString('zh-CN');
    }
  }

  requestAnimationFrame(update);
}
