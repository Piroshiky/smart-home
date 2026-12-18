/* ============================================================
   应用入口：路由表与移动端导航
   ============================================================ */
const App = {
  config: {
    home: { title: '首页', script: 'js/pages/home.js' },
    upload: { title: '上传与测量', script: 'js/pages/upload.js' },
    '3d': { title: '3D 户型', script: 'js/pages/floor3d.js' },
    chat: { title: '方案答疑', script: 'js/pages/chat.js' },
    plan: { title: '改造方案', script: 'js/pages/plan.js' },
    budget: { title: '预算报价', script: 'js/pages/budget.js' },
    policy: { title: '政策查询', script: 'js/pages/policy.js' }
  },
  _mobileOpen: false,

  init() {
    document.documentElement.lang = 'zh-CN';
    this._bindMobileNav();
    Router.init(this.config);
  },

  _bindMobileNav() {
    const toggle = document.getElementById('nav-toggle');
    const mobile = document.getElementById('mobile-nav');
    if (!toggle || !mobile) return;
    toggle.addEventListener('click', () => this.setMobileNav(!this._mobileOpen));
    mobile.addEventListener('click', (e) => {
      if (e.target.closest('a')) this.setMobileNav(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this._mobileOpen) this.setMobileNav(false);
    });
  },

  setMobileNav(open) {
    const toggle = document.getElementById('nav-toggle');
    const mobile = document.getElementById('mobile-nav');
    if (!toggle || !mobile) return;
    this._mobileOpen = !!open;
    mobile.hidden = !this._mobileOpen;
    toggle.setAttribute('aria-expanded', this._mobileOpen ? 'true' : 'false');
    document.body.classList.toggle('no-scroll', this._mobileOpen);
  },

  closeMobileNav() {
    if (this._mobileOpen) this.setMobileNav(false);
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
window.App = App;
