/* === App Entry Point === */
(function () {
  'use strict';

  // Import data (already loaded via script tag, attached to window)
  const MD = window.MockData;

  /* Register all routes */
  Router.register('home', {
    name: 'home',
    title: 'AI适老化改造系统 - 首页',
    script: 'js/pages/home.js'
  });
  Router.register('upload', {
    name: 'upload',
    title: '上传测量 - AI适老化改造系统',
    script: 'js/pages/upload.js'
  });
  Router.register('3d', {
    name: '3d',
    title: '3D可视化 - AI适老化改造系统',
    script: 'js/pages/visualization.js'
  });
  Router.register('chat', {
    name: 'chat',
    title: 'AI对话 - AI适老化改造系统',
    script: 'js/pages/chat.js'
  });
  Router.register('plan', {
    name: 'plan',
    title: '改造方案 - AI适老化改造系统',
    script: 'js/pages/plan.js'
  });
  Router.register('budget', {
    name: 'budget',
    title: '预算报价 - AI适老化改造系统',
    script: 'js/pages/budget.js'
  });
  Router.register('policy', {
    name: 'policy',
    title: '政策查询 - AI适老化改造系统',
    script: 'js/pages/policy.js'
  });

  /* Navbar scroll effect */
  window.addEventListener('scroll', () => {
    const nav = document.querySelector('.navbar');
    if (!nav) return;
    if (window.scrollY > 80) {
      nav.classList.add('navbar--scrolled');
    } else {
      nav.classList.remove('navbar--scrolled');
    }
  }, { passive: true });

  /* Mobile hamburger */
  document.addEventListener('click', (e) => {
    const hamburger = e.target.closest('.navbar__hamburger');
    if (hamburger) {
      const overlay = document.querySelector('.mobile-nav-overlay');
      if (overlay) overlay.classList.toggle('open');
    }
    // Close on mobile nav link click
    const mobileLink = e.target.closest('.mobile-nav-overlay a');
    if (mobileLink) {
      const overlay = document.querySelector('.mobile-nav-overlay');
      if (overlay) overlay.classList.remove('open');
    }
  });

  /* Start the router */
  Router.start();
})();
