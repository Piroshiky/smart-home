/* ============================================================
   流程数据：全站唯一数据源（本机 localStorage）
   阶段：照片 → 尺寸 → 空间评估 → 方案 → 预算
   ============================================================ */
(function () {
  const STORAGE_KEY = 'kuaida-pipeline-v2';
  const STEPS = [
    { key: 'photo', label: '上传照片' },
    { key: 'dimensions', label: '填写尺寸' },
    { key: 'spatial', label: '空间评估' },
    { key: 'plan', label: '改造方案' },
    { key: 'budget', label: '预算测算' }
  ];
  const KEYS = STEPS.map(function (s) { return s.key; });
  const DEFAULT_SETTINGS = {
    province: '浙江省',
    city: '杭州市',
    ageGroup: '60-79',
    houseType: '商品房',
    scope: '局部'
  };

  const PL = {
    photo: null,
    dimensions: null,
    spatial: null,
    plan: null,
    budget: null,
    settings: Object.assign({}, DEFAULT_SETTINGS),
    _listeners: new Set(),

    init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        KEYS.forEach((key) => {
          if (data && data[key]) this[key] = data[key];
        });
        if (data && data.settings) this.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings);
      } catch (err) {
        console.warn('[pipeline] restore failed:', err);
      }
    },

    persist() {
      const payload = { settings: this.settings };
      KEYS.forEach((key) => { payload[key] = this[key]; });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (err) {
        // 配额不足时移除体积最大的图片数据后重试
        try {
          const slim = JSON.parse(JSON.stringify(payload));
          if (slim.photo) { delete slim.photo.dataURL; delete slim.photo.objectURL; }
          if (slim.spatial) delete slim.spatial.featureURL;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
        } catch (err2) {
          console.warn('[pipeline] persist failed:', err2);
        }
      }
    },

    reset() {
      KEYS.forEach((key) => { this[key] = null; });
      this.persist();
      this.notify();
    },

    setSettings(patch) {
      this.settings = Object.assign({}, this.settings, patch || {});
      this.plan = null;
      this.budget = null;
      this.persist();
      this.notify();
    },

    setData(key, data) {
      const idx = KEYS.indexOf(key);
      if (idx < 0) return;
      for (let i = idx + 1; i < KEYS.length; i++) this[KEYS[i]] = null;
      this[key] = data;
      this.persist();
      this.notify();
      return data;
    },

    clearAfter(key) {
      const idx = KEYS.indexOf(key);
      if (idx < 0) return;
      for (let i = idx + 1; i < KEYS.length; i++) this[KEYS[i]] = null;
      this.persist();
      this.notify();
    },

    hasData(key) {
      return !!this[key];
    },

    hasMinimumAnalysis() {
      return !!(this.photo && this.dimensions && this.spatial);
    },

    isReachable(idx) {
      for (let i = 0; i < idx; i++) {
        if (!this[KEYS[i]]) return false;
      }
      return true;
    },

    _leadingComplete() {
      let count = 0;
      for (let i = 0; i < KEYS.length; i++) {
        if (this[KEYS[i]] && this.isReachable(i)) count++;
        else break;
      }
      return count;
    },

    renderProgress(targetId) {
      const target = document.getElementById(targetId || 'pipeline-progress');
      if (!target) return;
      const complete = this._leadingComplete();
      let html = '<ol class="pipeline-bar">';
      STEPS.forEach(function (step, i) {
        if (i > 0) html += '<span class="pipeline-connector" aria-hidden="true"></span>';
        const done = i < complete;
        const active = i === complete;
        html +=
          '<li class="pipeline-step' + (done ? ' is-done' : '') + (active ? ' is-active' : '') + '"' +
          (active ? ' aria-current="step"' : '') + '>' +
            '<span class="pipeline-step__num">' + String(i + 1).padStart(2, '0') + '</span>' +
            '<span>' + Utils.escapeHtml(step.label) + '</span>' +
          '</li>';
      });
      html += '</ol>';
      target.innerHTML = html;
    },

    onChange(fn) {
      if (typeof fn !== 'function') return function () {};
      this._listeners.add(fn);
      return () => this._listeners.delete(fn);
    },

    notify() {
      this.renderProgress('pipeline-progress');
      this._listeners.forEach(function (fn) {
        try { fn(); } catch (err) { console.error('[pipeline] listener failed:', err); }
      });
    },

    snapshot() {
      const out = { settings: Object.assign({}, this.settings) };
      KEYS.forEach((key) => { out[key] = this[key]; });
      return out;
    }
  };

  PL.init();
  window.Pipeline = PL;
  window.PipelineData = PL;
  window.PL = PL;
})();
