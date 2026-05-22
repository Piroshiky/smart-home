/* === 3D Visualization Page JS ===
 * GLB model direct display with room switching. */

window.mount_3d = function () {
  const PL = window.Pipeline;
  const loader = document.getElementById('three-loader');
  const statusEl = document.getElementById('vis-build-status');
  const container = document.getElementById('three-canvas');
  if (!container) return;

  PL.renderProgress('pipeline-progress');
  PL.goTo(2);

  const timers = [];
  window._visTimers = timers;

  if (!window.THREE || !window.OrbitControls || !window.GLTFLoader) {
    const startedAt = Date.now();
    const checkInterval = setInterval(() => {
      if (window.THREE && window.OrbitControls && window.GLTFLoader) {
        clearInterval(checkInterval);
        hideLoader();
        initGLBViewer();
      } else if (Date.now() - startedAt > 4500) {
        clearInterval(checkInterval);
        if (loader) loader.style.display = 'none';
        container.innerHTML = '<div class="vis-fallback" style="display:flex;align-items:center;justify-content:center;height:100%;">' +
          '<div class="vis-fallback__panel"><strong>3D引擎加载超时</strong><span>请检查网络连接后刷新页面</span></div></div>';
      }
    }, 200);
    timers.push(() => clearInterval(checkInterval));
    return;
  }

  hideLoader();
  initGLBViewer();

  function hideLoader() {
    if (loader) loader.style.display = 'none';
  }

  function setStatus(text) {
    if (!statusEl) return;
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text;
  }

  function initGLBViewer() {
    const TM = window.ThreeManager;
    try {
      setStatus('加载3D模型中...');
      TM._onGlbLoading = function (loading) {
        setStatus(loading ? '加载3D模型中...' : '');
      };
      TM._onStepChange = function (step, name) {
        setStatus(name);
      };
      // Initialize scene without procedural room
      TM.init('three-canvas', { skipRoom: true });
      // Load default before-renovation model
      TM.loadGLB('assets/models/未改造厕所.glb');
    } catch (err) {
      console.warn('GLB viewer init failed:', err);
      if (loader) loader.style.display = 'none';
      container.innerHTML = '<div class="vis-fallback" style="display:flex;align-items:center;justify-content:center;height:100%;">' +
        '<div class="vis-fallback__panel"><strong>模型加载失败</strong><span>' + err.message + '</span></div></div>';
      return;
    }

    // View preset buttons
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', function () {
        TM.setView(this.dataset.view);
      });
    });

    // Zoom controls
    document.getElementById('vis-zoomin')?.addEventListener('click', () => {
      if (TM.camera) TM.camera.position.multiplyScalar(0.85);
    });
    document.getElementById('vis-zoomout')?.addEventListener('click', () => {
      if (TM.camera) TM.camera.position.multiplyScalar(1.15);
    });
    document.getElementById('vis-reset')?.addEventListener('click', () => {
      TM.setView('corner');
    });

    // Walk mode toggle
    const walkBtn = document.getElementById('vis-walk');
    TM._onWalkChange = function (walking) {
      if (walkBtn) walkBtn.textContent = walking ? '退出漫游 (ESC)' : '漫游模式';
      if (walkBtn) walkBtn.classList.toggle('btn--accent', !walking);
      if (walkBtn && walking) walkBtn.classList.add('btn--primary');
      if (walkBtn && !walking) walkBtn.classList.remove('btn--primary');
    };
    walkBtn?.addEventListener('click', () => {
      if (TM._wasWalkMode) {
        TM.disableWalkMode();
      } else {
        TM.enableWalkMode();
      }
    });

    // Room switch buttons
    document.querySelectorAll('[data-room]').forEach(btn => {
      btn.addEventListener('click', function () {
        setStatus('切换模型中...');
        // Highlight active button
        document.querySelectorAll('[data-room]').forEach(b => {
          b.classList.remove('btn--primary');
          b.classList.add('btn--ghost');
        });
        this.classList.remove('btn--ghost');
        this.classList.add('btn--primary');
        TM.switchRoom(this.dataset.room);
      });
    });

    // Update sidebar with GLB info
    updateSidebar();
  }

  function updateSidebar() {
    const srcPhoto = document.getElementById('vis-source-photo');
    const srcDepth = document.getElementById('vis-source-depth');
    if (srcPhoto) srcPhoto.style.display = 'none';
    if (srcDepth) srcDepth.style.display = 'none';

    const rows = document.querySelectorAll('.vis-info__row span:last-child');
    if (rows[0]) rows[0].textContent = '卫生间';
    if (rows[1]) rows[1].textContent = '5.0 m²';
    if (rows[2]) rows[2].textContent = '2.0 × 2.5 × 2.6 m';
  }
};

window.unmount_3d = function () {
  if (window._visTimers) {
    window._visTimers.forEach(clear => typeof clear === 'function' && clear());
    window._visTimers = null;
  }
  if (window.ThreeManager) window.ThreeManager.dispose();
};
