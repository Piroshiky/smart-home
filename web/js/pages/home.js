/* 首页：轻量入场展示 */
let _homeObserver = null;

function mount_home() {
  const targets = $$('.flow-list li, .cap-card, .scenario-item');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  _homeObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        _homeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  targets.forEach((el) => {
    el.classList.add('reveal');
    _homeObserver.observe(el);
  });
}

function unmount_home() {
  if (_homeObserver) {
    _homeObserver.disconnect();
    _homeObserver = null;
  }
}
