/* ============================================================
   Hash 路由：模板渲染 + 页面脚本懒加载 + 生命周期
   ============================================================ */
const Router = {
  routes: {},
  currentPage: null,
  _token: 0,
  _scriptCache: new Map(),

  init(routes) {
    this.routes = routes;
    window.addEventListener('hashchange', () => this.resolve());
    this.resolve();
  },

  _parse() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '').split('?')[0];
    const name = raw || 'home';
    return Object.prototype.hasOwnProperty.call(this.routes, name) ? name : 'home';
  },

  async resolve() {
    const name = this._parse();
    if (!Object.prototype.hasOwnProperty.call(this.routes, name)) {
      location.replace('#/home');
      return;
    }
    if (name === this.currentPage) {
      this._syncNav(name, this.routes[name].title);
      this._closeMobileNav();
      return;
    }

    const token = ++this._token;
    const prev = this.currentPage;
    if (prev && typeof window['unmount_' + prev] === 'function') {
      try { window['unmount_' + prev](); } catch (err) { console.error('[router] unmount failed:', err); }
    }

    const config = this.routes[name];
    const tpl = document.getElementById('page-' + name);
    const main = document.getElementById('main-content');
    if (!tpl || !main) return;

    main.innerHTML = '';
    main.appendChild(tpl.content.cloneNode(true));
    this.currentPage = name;
    document.body.dataset.page = name;
    this._syncNav(name, config.title);
    this._closeMobileNav();

    try {
      await this._loadScript(config.script);
    } catch (err) {
      console.error('[router] script load failed:', err);
      if (token === this._token) showToast('页面资源加载失败，请刷新重试');
      return;
    }
    if (token !== this._token) return;

    const mount = window['mount_' + name];
    if (typeof mount === 'function') {
      try {
        mount();
      } catch (err) {
        console.error('[router] mount failed:', err);
        showToast('页面初始化失败，请刷新重试');
      }
    }
    const page = main.firstElementChild;
    if (page) page.classList.add('page-enter');
    window.scrollTo(0, 0);
  },

  _loadScript(src) {
    if (!src) return Promise.resolve();
    if (this._scriptCache.has(src)) return this._scriptCache.get(src);
    const p = new Promise((resolve, reject) => {
      if (document.querySelector('script[data-page-script="' + src + '"]')) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.dataset.pageScript = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.body.appendChild(s);
    });
    this._scriptCache.set(src, p);
    return p;
  },

  _syncNav(name, title) {
    document.title = title + ' · 快搭';
    if (title) document.title = title + ' · 快搭居家适老化改造';
    document.querySelectorAll('[data-route]').forEach((a) => {
      const active = a.dataset.route === name;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  },

  _closeMobileNav() {
    if (window.App && typeof window.App.closeMobileNav === 'function') window.App.closeMobileNav();
  }
};
