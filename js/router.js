/* === Hash-based SPA Router === */
const Router = {
  currentPage: null,
  routes: {},
  pageScripts: {},
  _listening: false,

  /* Register a route */
  register(hash, config) {
    this.routes[hash] = config;
    if (config.script) {
      this.pageScripts[hash] = config.script;
    }
  },

  /* Navigate to a hash */
  navigate(hash) {
    window.location.hash = hash;
  },

  /* Start listening for hash changes */
  start() {
    if (this._listening) return;
    this._listening = true;
    window.addEventListener('hashchange', () => this._resolve());
    window.addEventListener('DOMContentLoaded', () => this._resolve());
    // Fire once immediately
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      this._resolve();
    }
  },

  /* Resolve current hash and render the matching page */
  async _resolve() {
    const hash = window.location.hash.replace(/^#\/?/, '') || 'home';
    const config = this.routes[hash] || this.routes['home'];
    const pageName = config.name || hash;

    // Don't re-render the same page
    if (this.currentPage === pageName) return;

    // 1. Unmount current page
    if (this.currentPage && typeof window[`unmount_${this.currentPage}`] === 'function') {
      window[`unmount_${this.currentPage}`]();
    }

    // 2. Update active nav link
    $$('.navbar__link').forEach(link => {
      const linkHash = link.getAttribute('href').replace(/^#\/?/, '');
      link.classList.toggle('active', linkHash === hash);
    });

    // 3. Render the page HTML from the template
    const main = $('.main-content');
    const template = document.getElementById(`page-${pageName}`);
    if (template) {
      // Transition: fade out current content
      if (main.children.length > 0) {
        main.style.opacity = '0';
        main.style.transform = 'translateY(10px)';
        main.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        await new Promise(r => setTimeout(r, 250));
      }

      // Clone template content
      main.innerHTML = '';
      const content = template.content.cloneNode(true);
      main.appendChild(content);

      // Fade in
      main.style.opacity = '1';
      main.style.transform = 'translateY(0)';

      this.currentPage = pageName;
      document.title = config.title || 'AI适老化改造系统';

      // 4. Load page-specific JS (lazy)
      if (config.script && !window[`mounted_${pageName}`]) {
        await this._loadPageScript(pageName, config.script);
      }

      // 5. Mount new page
      if (typeof window[`mount_${pageName}`] === 'function') {
        window[`mount_${pageName}`]();
      }
      window[`mounted_${pageName}`] = true;
    }
  },

  /* Lazy-load a page-specific script */
  async _loadPageScript(pageName, scriptPath) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = scriptPath;
      script.onload = resolve;
      script.onerror = () => {
        console.warn(`Failed to load script for ${pageName}: ${scriptPath}`);
        resolve(); // Don't block navigation on script failure
      };
      document.body.appendChild(script);
    });
  }
};
