/* === Homepage JS === */

window.mount_home = function () {
  const MD = window.MockData;

  // Hero cards sequential appear animation
  setTimeout(() => {
    document.querySelectorAll('.hero__hero-card').forEach((card, i) => {
      setTimeout(() => card.classList.add('visible'), i * 250);
    });
  }, 300);

  // Floating metrics appear after cards animation
  setTimeout(() => {
    const metrics = document.querySelector('.hero__floating-metrics');
    if (metrics) metrics.classList.add('visible');
  }, 1200);

  // IntersectionObserver for scroll reveals
  window._homeObserver = observeReveal('.reveal');

  // Animate stat counters when visible
  const statSection = document.querySelector('.stats-section');
  if (statSection) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const counters = document.querySelectorAll('.stat-counter');
          counters.forEach(counter => {
            const target = parseInt(counter.dataset.target);
            if (target) animateCounter(counter, target, 2000);
          });
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    counterObserver.observe(statSection);
    window._homeCounterObserver = counterObserver;
  }

  // Scenario tab switching
  const tabs = document.querySelectorAll('.scenario-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', function () {
      tabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');

      const targetTab = this.dataset.tab;
      document.querySelectorAll('.scenario-panel').forEach(p => p.classList.remove('active'));
      const panel = document.getElementById('panel-' + targetTab);
      if (panel) panel.classList.add('active');
    });
  });

  // Hero "了解更多" smooth scroll
  const heroScrollLink = document.querySelector('.hero-scroll-link');
  if (heroScrollLink) {
    heroScrollLink.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.getElementById('home-features');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  }
};

window.unmount_home = function () {
  if (window._homeObserver) window._homeObserver.disconnect();
  if (window._homeCounterObserver) window._homeCounterObserver.disconnect();
};
