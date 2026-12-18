/* 上传与测量页：文件校验、规则评估、滑块对比 */
(function () {
  let cleanupFns = [];
  let runToken = 0;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function mountUpload() {
    const $ = Utils.$;
    const $$ = Utils.$$;
    cleanupFns = [];

    const els = {
      zone: $('#upload-zone'),
      input: $('#upload-input'),
      useSample: $('#use-sample'),
      preview: $('#upload-preview'),
      previewImg: $('#upload-preview-img'),
      fileName: $('#upload-file-name'),
      uploadClear: $('#upload-clear'),
      error: $('#upload-error'),
      resetBtn: $('#upload-reset'),
      startBtn: $('#start-analysis'),
      hint: $('#analysis-hint'),
      processing: $('#processing-panel'),
      procBar: $('#proc-bar'),
      procStatus: $('#proc-status'),
      procDetail: $('#proc-detail'),
      results: $('#results-panel'),
      comp: $('#comparison-slider'),
      compSide: $('#comp-depth-side'),
      compOriginal: $('#comp-original'),
      compDepth: $('#comp-depth'),
      compDivider: $('#comp-divider'),
      issueList: $('#issue-list'),
      spatialMetrics: $('#spatial-metrics'),
      dimType: $('#dim-room-type'),
      dimText: $('#dimension-card-text'),
      dimArea: $('#dim-area'),
      dimConfidence: $('#dim-confidence'),
      city: $('#dim-city'),
      age: $('#dim-age'),
      house: $('#dim-house'),
      scope: $('#dim-scope'),
      width: $('#dim-width-input'),
      depth: $('#dim-depth-input'),
      height: $('#dim-height-input')
    };

    let currentPhoto = PL.photo && PL.photo.dataURL ? { name: PL.photo.name || '照片', dataURL: PL.photo.dataURL } : null;
    let lastFeatures = null;

    const showError = (msg) => {
      els.error.textContent = msg || '';
      els.error.hidden = !msg;
    };

    const cityList = () => Utils.$$('option', els.city).map((o) => o.value);
    const ruleProvince = (city) => {
      const rule = Subsidy.getRule(city);
      return (rule && rule.province) || PL.settings.province || '浙江省';
    };

    // 初始化表单
    const cities = Object.keys(MockData.citiesByProvince).reduce((acc, prov) => {
      (MockData.citiesByProvince[prov] || []).forEach((c) => { if (c !== '全国' && acc.indexOf(c) < 0) acc.push(c); });
      return acc;
    }, []);
    if (!cities.length) cities.push('杭州市');
    els.city.innerHTML = cities.map((c) => '<option value="' + Utils.escapeHtml(c) + '">' + Utils.escapeHtml(c) + '</option>').join('');
    let initialCity = PL.settings.city && cities.indexOf(PL.settings.city) >= 0 ? PL.settings.city : '杭州市';
    els.city.value = initialCity;
    els.age.value = PL.settings.ageGroup === '80+' ? '80+' : '60-79';
    els.house.value = PL.settings.houseType === '公房' ? '公房' : '商品房';
    els.scope.value = PL.settings.scope === '整体' ? '整体' : '局部';

    const dims = PL.dimensions || { width: 2.0, depth: 2.5, height: 2.6 };
    els.width.value = dims.width;
    els.depth.value = dims.depth;
    els.height.value = dims.height;

    const readSettings = () => ({
      province: ruleProvince(els.city.value),
      city: els.city.value,
      ageGroup: els.age.value,
      houseType: els.house.value,
      scope: els.scope.value
    });

    const readDims = () => {
      const width = parseFloat(els.width.value);
      const depth = parseFloat(els.depth.value);
      const height = parseFloat(els.height.value);
      if (!isFinite(width) || width < 1 || width > 20) return { error: '房间宽请输入 1–20 m 之间的数值' };
      if (!isFinite(depth) || depth < 1 || depth > 20) return { error: '房间深请输入 1–20 m 之间的数值' };
      if (!isFinite(height) || height < 2 || height > 5) return { error: '层高请输入 2–5 m 之间的数值' };
      return { width: Math.round(width * 100) / 100, depth: Math.round(depth * 100) / 100, height: Math.round(height * 100) / 100, area: Math.round(width * depth * 100) / 100 };
    };

    const setStartState = () => {
      const ready = !!currentPhoto;
      els.startBtn.disabled = !ready;
      els.hint.textContent = ready ? '点击开始规则评估' : '请先选择照片';
    };

    const setPreview = (src, name) => {
      if (!src) {
        els.preview.hidden = true;
        els.previewImg.removeAttribute('src');
        els.fileName.textContent = '';
        return;
      }
      els.preview.hidden = false;
      els.previewImg.src = src;
      els.fileName.textContent = name || '';
    };

    const setProcessingStep = (step, pct, status, detail) => {
      $$('.proc-steps li').forEach((li) => {
        const n = Number(li.dataset.proc);
        li.classList.toggle('is-done', n < step);
        li.classList.toggle('is-active', n === step);
      });
      els.procBar.style.width = pct + '%';
      els.procStatus.textContent = status || '';
      els.procDetail.textContent = detail || '';
    };

    const initSlider = () => {
      const comp = els.comp;
      const side = els.compSide;
      const divider = els.compDivider;
      if (!comp || !side || !divider) return;

      const setPct = (pct) => {
        const p = Math.max(0, Math.min(100, pct));
        side.style.width = p + '%';
        divider.style.left = p + '%';
        divider.setAttribute('aria-valuenow', String(Math.round(p)));
        const rect = comp.getBoundingClientRect();
        if (rect.width) side.style.setProperty('--comp-w', rect.width + 'px');
      };

      const point = (e) => {
        const rect = comp.getBoundingClientRect();
        if (!rect.width) return;
        setPct(((e.clientX - rect.left) / rect.width) * 100);
      };

      let dragging = false;
      const onDown = (e) => {
        dragging = true;
        if (comp.setPointerCapture && e.pointerId != null) {
          try { comp.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
        point(e);
        e.preventDefault();
      };
      const onMove = (e) => { if (dragging) point(e); };
      const onUp = () => { dragging = false; };
      const onKey = (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const now = parseFloat(divider.getAttribute('aria-valuenow')) || 50;
        setPct(now + (e.key === 'ArrowLeft' ? -5 : 5));
        e.preventDefault();
      };
      const onResize = () => {
        const p = parseFloat(divider.getAttribute('aria-valuenow')) || 50;
        setPct(p);
      };

      comp.addEventListener('pointerdown', onDown);
      comp.addEventListener('pointermove', onMove);
      comp.addEventListener('pointerup', onUp);
      comp.addEventListener('pointercancel', onUp);
      divider.addEventListener('keydown', onKey);
      window.addEventListener('resize', onResize);
      cleanupFns.push(() => window.removeEventListener('resize', onResize));

      setPct(50);
      const refresh = () => onResize();
      if (els.compOriginal) els.compOriginal.addEventListener('load', refresh);
      if (els.compDepth) els.compDepth.addEventListener('load', refresh);
    };

    const populateResults = () => {
      const spatial = PL.spatial;
      const dimensions = PL.dimensions;
      const photo = PL.photo;
      if (!spatial || !dimensions || !photo) return;

      els.compOriginal.src = photo.dataURL || '';
      els.compDepth.src = spatial.featureURL || photo.dataURL || '';
      els.dimText.textContent = dimensions.width + ' m × ' + dimensions.depth + ' m × ' + dimensions.height + ' m';
      els.dimArea.textContent = '约 ' + (spatial.area != null ? spatial.area : dimensions.area) + ' m²';
      els.dimConfidence.textContent = (spatial.metrics && spatial.metrics.avgBrightness != null ? spatial.metrics.avgBrightness + ' lx' : '—') + '（图像明暗估算）';
      if (els.dimType) els.dimType.textContent = photo.source === 'sample' ? '当前房间（卫生间示例）' : '当前房间（照片评估）';

      const m = spatial.metrics || {};
      const metricRows = [
        ['过道估算宽度', m.corridorWidth != null ? m.corridorWidth.toFixed(2) + ' m' : '—'],
        ['门槛高差', m.thresholdHeight != null ? m.thresholdHeight + ' mm' : '—'],
        ['卫浴转身净空', m.bathroomClearance != null ? m.bathroomClearance.toFixed(2) + ' m' : '—'],
        ['主要通道净宽', m.furnitureClearance != null ? m.furnitureClearance.toFixed(2) + ' m' : '—'],
        ['照明估算', m.avgBrightness != null ? m.avgBrightness + ' lx' : '—'],
        ['墙体条件', m.wallBearingCondition || '—']
      ];
      els.spatialMetrics.innerHTML = metricRows.map((row) =>
        '<div><dt>' + Utils.escapeHtml(row[0]) + '</dt><dd>' + Utils.escapeHtml(row[1]) + '</dd></div>'
      ).join('');

      const issues = spatial.issues || [];
      els.issueList.innerHTML = issues.length ? issues.map((issue) => {
        const cls = Utils.severityClass[issue.severity] || 'low';
        return (
          '<div class="issue-card issue-card--' + cls + '">' +
            '<div class="issue-card__head">' +
              '<span class="issue-card__title">' + Utils.escapeHtml(issue.title) + '</span>' +
              '<span class="badge badge--' + cls + '">' + Utils.escapeHtml(issue.severityLabel || '') + '</span>' +
            '</div>' +
            '<div class="issue-card__meta">' + Utils.escapeHtml(issue.area || '') + ' · 实测/估算 <b>' + Utils.escapeHtml(issue.measured || '—') + '</b> · 参考 <b>' + Utils.escapeHtml(issue.standard || '—') + '</b></div>' +
          '</div>'
        );
      }).join('') : '<p class="muted">未触发规则问题，可继续查看方案页面。</p>';

      els.processing.hidden = true;
      els.results.hidden = false;
      initSlider();
    };

    const runAnalysis = async (src, name) => {
      const token = ++runToken;
      const dims = readDims();
      if (dims.error) { showError(dims.error); return; }
      showError('');
      PL.setSettings(readSettings());
      PL.setData('photo', { name: name || '当前照片', dataURL: src, source: src.indexOf('assets/') === 0 ? 'sample' : 'upload' });

      els.results.hidden = true;
      els.processing.hidden = false;
      els.startBtn.disabled = true;
      els.hint.textContent = '正在评估…';

      try {
        setProcessingStep(1, 18, '读取照片', '正在读取本地图片…');
        const img = await Rules.loadImage(src);
        if (token !== runToken) return;
        await sleep(180);
        if (token !== runToken) return;

        PL.setData('dimensions', dims);
        setProcessingStep(2, 42, '检查尺寸与图像特征', '正在计算明暗与边缘特征（非 AI 识别）…');
        const features = Rules.analyzeImage(img);
        lastFeatures = features;
        if (token !== runToken) return;
        await sleep(200);
        if (token !== runToken) return;

        setProcessingStep(3, 68, '生成问题清单与指标', '正在按规则比对通行、高差、净空与照度…');
        const spatial = Rules.analyze(dims, features);
        if (token !== runToken) return;
        await sleep(200);
        if (token !== runToken) return;

        setProcessingStep(4, 90, '保存到当前浏览器', '正在保存到 localStorage…');
        PL.setData('spatial', spatial);
        if (token !== runToken) return;
        await sleep(160);
        if (token !== runToken) return;

        setProcessingStep(4, 100, '评估完成', '已生成问题清单与空间指标。');
        populateResults();
        setStartState();
        els.hint.textContent = '评估完成，可继续查看方案';
        showToast('评估完成');
      } catch (err) {
        if (token !== runToken) return;
        console.error('[upload] analysis failed:', err);
        els.processing.hidden = true;
        els.results.hidden = true;
        els.startBtn.disabled = !currentPhoto;
        els.hint.textContent = '评估失败，请重试';
        showError(err && err.message ? err.message : '图片处理失败，请更换图片重试');
      }
    };

    const handleFile = (file) => {
      if (!file) return;
      showError('');
      if (!file.type || !file.type.startsWith('image/')) {
        showError('请选择图片文件（JPG / PNG / WebP）');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showError('图片不能超过 10MB，请压缩后重试');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        currentPhoto = { name: file.name || '照片', dataURL: reader.result };
        PL.setData('photo', currentPhoto);
        setPreview(reader.result, file.name || '照片');
        els.results.hidden = true;
        els.processing.hidden = true;
        setStartState();
        els.hint.textContent = '已选择照片，点击开始规则评估';
        showToast('照片已载入');
      };
      reader.onerror = () => showError('读取图片失败，请重试');
      reader.readAsDataURL(file);
    };

    const clearAll = () => {
      runToken++;
      currentPhoto = null;
      lastFeatures = null;
      PL.reset();
      setPreview(null, '');
      els.results.hidden = true;
      els.processing.hidden = true;
      if (els.compOriginal) els.compOriginal.removeAttribute('src');
      if (els.compDepth) els.compDepth.removeAttribute('src');
      showError('');
      setStartState();
      showToast('已清空流程数据');
    };

    // ---------- 事件绑定 ----------
    const onZoneClick = () => els.input.click();
    const onZoneKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.input.click(); }
    };
    const onZoneDragOver = (e) => { e.preventDefault(); els.zone.classList.add('is-dragover'); };
    const onZoneDragLeave = () => els.zone.classList.remove('is-dragover');
    const onZoneDrop = (e) => {
      e.preventDefault();
      els.zone.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFile(file);
    };
    const onInputChange = () => {
      const file = els.input.files && els.input.files[0];
      if (file) handleFile(file);
      els.input.value = '';
    };
    const onPaste = (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image') === 0) {
          const file = items[i].getAsFile();
          if (file) { handleFile(file); e.preventDefault(); }
          break;
        }
      }
    };
    const onUseSample = () => {
      els.width.value = '2.0';
      els.depth.value = '2.5';
      els.height.value = '2.6';
      const src = 'assets/images/wc.jpg';
      currentPhoto = { name: 'wc.jpg（示例卫生间）', dataURL: src };
      PL.setData('photo', currentPhoto);
      setPreview(src, currentPhoto.name);
      runAnalysis(src, currentPhoto.name);
    };
    const onStart = () => {
      if (!currentPhoto) { showError('请先选择一张照片'); return; }
      runAnalysis(currentPhoto.dataURL, currentPhoto.name);
    };
    const onUploadClear = () => {
      runToken++;
      currentPhoto = null;
      PL.reset();
      setPreview(null, '');
      els.results.hidden = true;
      els.processing.hidden = true;
      setStartState();
      showError('');
      showToast('已移除照片');
    };
    const onReset = clearAll;
    const onConfigChange = () => { PL.setSettings(readSettings()); };
    const onDimsChange = () => {
      const dims = readDims();
      showError('');
      if (!dims.error) {
        // 尺寸变化后清除旧的空间评估及后续方案/预算，避免下游使用过期结果
        PL.setData('dimensions', dims);
        els.results.hidden = true;
        setStartState();
      }
    };

    els.zone.addEventListener('click', onZoneClick);
    els.zone.addEventListener('keydown', onZoneKey);
    els.zone.addEventListener('dragover', onZoneDragOver);
    els.zone.addEventListener('dragleave', onZoneDragLeave);
    els.zone.addEventListener('drop', onZoneDrop);
    els.input.addEventListener('change', onInputChange);
    els.useSample.addEventListener('click', onUseSample);
    els.uploadClear.addEventListener('click', onUploadClear);
    els.resetBtn.addEventListener('click', onReset);
    els.startBtn.addEventListener('click', onStart);
    document.addEventListener('paste', onPaste);
    [els.city, els.age, els.house, els.scope].forEach((el) => el.addEventListener('change', onConfigChange));
    [els.width, els.depth, els.height].forEach((el) => el.addEventListener('change', onDimsChange));
    cleanupFns.push(() => document.removeEventListener('paste', onPaste));

    PL.renderProgress('pipeline-progress');

    // 恢复上次状态
    if (currentPhoto) {
      setPreview(currentPhoto.dataURL, currentPhoto.name);
      setStartState();
      if (PL.hasMinimumAnalysis()) {
        const dimsSaved = PL.dimensions || dims;
        els.width.value = dimsSaved.width;
        els.depth.value = dimsSaved.depth;
        els.height.value = dimsSaved.height;
        populateResults();
        els.hint.textContent = '已恢复上次评估结果';
      }
    } else {
      setStartState();
    }
  }

  window.mount_upload = function () {
    try {
      mountUpload();
    } catch (err) {
      console.error('[upload] mount failed:', err);
      showToast('上传页面初始化失败');
    }
  };

  window.unmount_upload = function () {
    runToken++;
    cleanupFns.forEach((fn) => { try { fn(); } catch (err) { /* ignore */ } });
    cleanupFns = [];
  };
})();
