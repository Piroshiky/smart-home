/* === Pipeline Data Store ===
 * Unified data object flowing through all 6 stages:
 * Photo -> Depth -> 3D -> Spatial Metrics -> Renovation Plan -> Budget Quote
 * Each stage reads previous output + writes its own results. */

(function () {
  const STORAGE_KEY = 'kuaida-pipeline-v1';
  const DATA_KEYS = ['photo', 'dimensions', 'depth', '3d', 'spatial', 'plan', 'budget'];

  window.PipelineData = {
    _currentStep: 0,
    _storageKey: STORAGE_KEY,
    _steps: [
      { key: 'photo',   label: '上传照片', icon: '📷' },
      { key: 'depth',   label: '深度估计', icon: '🔍' },
      { key: '3d',      label: '3D重建', icon: '🧊' },
      { key: 'spatial', label: '关键信息', icon: '📐' },
      { key: 'plan',    label: '改造方案', icon: '📋' },
      { key: 'budget',  label: '预算报价', icon: '💰' }
    ],

    photo: null,
    dimensions: null,
    depth: null,
    '3d': null,
    spatial: null,
    plan: null,
    budget: null,

    get step() { return this._currentStep; },
    get totalSteps() { return this._steps.length; },
    get completedSteps() { return this._steps.filter(s => this.hasData(s.key)); },

    init() {
      this.restore();
      this._notify();
    },

    restore() {
      try {
        const raw = window.localStorage && localStorage.getItem(this._storageKey);
        if (!raw) return false;
        const saved = JSON.parse(raw);
        DATA_KEYS.forEach(key => {
          if (Object.prototype.hasOwnProperty.call(saved, key)) this[key] = saved[key];
        });
        this._currentStep = Number.isFinite(saved._currentStep) ? saved._currentStep : this._inferStep();
        this._syncMockDimensions();
        this._syncDepthAnalysis();
        return true;
      } catch (err) {
        console.warn('Pipeline restore failed:', err);
        return false;
      }
    },

    persist() {
      try {
        if (!window.localStorage) return;
        const payload = { _currentStep: this._currentStep };
        DATA_KEYS.forEach(key => { payload[key] = this[key]; });
        localStorage.setItem(this._storageKey, JSON.stringify(payload));
      } catch (err) {
        // Large uploaded photos can exceed localStorage. Keep the live flow usable.
        try {
          const compact = { _currentStep: this._currentStep };
          DATA_KEYS.forEach(key => { compact[key] = this[key]; });
          if (compact.photo && compact.photo.dataURL) compact.photo = { ...compact.photo, dataURL: null, persistedPreview: false };
          if (compact.depth && compact.depth.depthMapURL) compact.depth = { ...compact.depth, depthMapURL: null };
          localStorage.setItem(this._storageKey, JSON.stringify(compact));
        } catch (innerErr) {
          console.warn('Pipeline persist failed:', innerErr);
        }
      }
    },

    reset() {
      DATA_KEYS.forEach(key => { this[key] = null; });
      this._currentStep = 0;
      try { localStorage.removeItem(this._storageKey); } catch (err) {}
      this._notify();
    },

    clearAfter(stepKey) {
      const idx = this._steps.findIndex(s => s.key === stepKey);
      if (idx < 0) return;
      for (let i = idx + 1; i < this._steps.length; i++) this[this._steps[i].key] = null;
      this._currentStep = Math.min(this._currentStep, idx);
      this.persist();
      this._notify();
    },

    advance() {
      if (this._currentStep < this._steps.length - 1) this._currentStep++;
      this.persist();
      this._notify();
    },

    goTo(n) {
      const capped = Math.max(0, Math.min(this._steps.length - 1, n));
      this._currentStep = Math.min(capped, this._maxReachableStep());
      this.persist();
      this._notify();
    },

    setData(stepKey, data) {
      this[stepKey] = data;
      const next = this._maxReachableStep();
      if (next > this._currentStep) this._currentStep = next;
      this._syncMockDimensions();
      this._syncDepthAnalysis();
      this.persist();
      this._notify();
    },

    getData(stepKey) {
      return this[stepKey];
    },

    hasData(stepKey) {
      return this[stepKey] !== null && this[stepKey] !== undefined;
    },

    hasMinimumAnalysis() {
      return this.hasData('photo') && this.hasData('depth') && this.hasData('spatial');
    },

    getStepLabel(n) { return this._steps[n]?.label || ''; },
    getStepIcon(n) { return this._steps[n]?.icon || ''; },

    renderProgress(containerId) {
      const el = document.getElementById(containerId);
      if (!el) return;
      let html = '<div class="pipeline-bar">';
      for (let i = 0; i < this._steps.length; i++) {
        const s = this._steps[i];
        const done = this._isStepDone(i);
        const active = i === this._currentStep;
        const cls = done ? 'pipeline-step--done' : active ? 'pipeline-step--active' : '';
        html += '<span class="pipeline-step ' + cls + '" title="' + s.label + '">';
        html += '<span class="pipeline-step__dot">' + (done ? '✓' : s.icon) + '</span>';
        html += '<span class="pipeline-step__label">' + s.label + '</span>';
        html += '</span>';
        if (i < this._steps.length - 1) html += '<span class="pipeline-connector' + (done ? ' pipeline-connector--done' : '') + '"></span>';
      }
      html += '</div>';
      el.innerHTML = html;
    },

    _onChange: null,
    onChange(fn) { this._onChange = fn; },

    _notify() {
      const el = document.getElementById('pipeline-progress');
      if (el) this.renderProgress('pipeline-progress');
      if (this._onChange) this._onChange(this._currentStep);
    },

    _inferStep() {
      return this._maxReachableStep();
    },

    _isStepDone(idx) {
      for (let i = 0; i <= idx; i++) {
        if (!this.hasData(this._steps[i].key)) return false;
      }
      return true;
    },

    _maxReachableStep() {
      for (let i = 0; i < this._steps.length; i++) {
        if (!this.hasData(this._steps[i].key)) return i;
      }
      return this._steps.length - 1;
    },

    _syncMockDimensions() {
      if (!window.MockData || !this.dimensions) return;
      window.MockData.room.dimensions = { ...this.dimensions };
    },

    _syncDepthAnalysis() {
      if (!this.depth && !this.spatial) return;
      window.DepthAnalysis = {
        ...(window.DepthAnalysis || {}),
        ...(this.depth || {}),
        dimensions: this.dimensions,
        spatialMetrics: this.spatial?.metrics || this.spatial
      };
    }
  };

  window.Pipeline = window.PipelineData;
  window.Pipeline.init();
})();
