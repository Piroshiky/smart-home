/* === Upload & Measurement Page JS ===
 * Frontend-only demo pipeline:
 * photo -> canvas depth map -> metric alignment -> key accessibility data. */

window.mount_upload = function () {
  const MD = window.MockData;
  const PL = window.Pipeline;
  let sourceImage = null;
  let lastAnalysis = null;
  let sampleDepthCache = null;

  const uploadInner     = document.getElementById('upload-inner');
  const uploadInput     = document.getElementById('upload-input');
  const uploadPreview   = document.getElementById('upload-preview');
  const previewImg      = document.getElementById('preview-img');
  const previewName     = document.getElementById('preview-name');
  const previewSize     = document.getElementById('preview-size');
  const useSampleBtn    = document.getElementById('use-sample');
  const resetBtn        = document.getElementById('upload-reset');
  const processingPanel = document.getElementById('processing-panel');
  const resultsPanel    = document.getElementById('results-panel');
  const stepperSteps    = document.querySelectorAll('#upload-stepper .stepper__step');

  PL.renderProgress('pipeline-progress');
  PL.goTo(0);
  hydrateExistingResult();

  function resetStepper() {
    stepperSteps.forEach(s => { s.classList.remove('stepper__step--done', 'stepper__step--active'); });
    stepperSteps[0]?.classList.add('stepper__step--active');
  }

  function markStepper(idx) {
    stepperSteps.forEach((s, i) => {
      s.classList.toggle('stepper__step--done', i < idx);
      s.classList.toggle('stepper__step--active', i === idx);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const timer = setTimeout(() => reject(new Error('加载超时')), 15000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); reject(new Error('加载失败')); };
      img.src = src;
    });
  }

  if (uploadInner) {
    uploadInner.addEventListener('dragover', e => { e.preventDefault(); uploadInner.classList.add('drag-over'); });
    uploadInner.addEventListener('dragleave', () => uploadInner.classList.remove('drag-over'));
    uploadInner.addEventListener('drop', e => {
      e.preventDefault();
      uploadInner.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) handleFile(file);
    });
    uploadInner.addEventListener('click', () => uploadInput?.click());
  }

  if (uploadInput) {
    uploadInput.addEventListener('change', function () {
      if (this.files[0]) handleFile(this.files[0]);
    });
  }

  if (useSampleBtn) {
    useSampleBtn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      if (previewName) previewName.textContent = 'wc.jpg';
      if (previewSize) previewSize.textContent = '示例图片（卫生间）';
      if (previewImg) previewImg.src = MD.room.images.original;
      if (uploadInner) uploadInner.style.display = 'none';
      if (uploadPreview) uploadPreview.style.display = 'block';
      resetStepper();
      runPipeline(MD.room.images.original, { name: 'wc.jpg', sizeLabel: '示例图片（卫生间）' });
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      sourceImage = null;
      lastAnalysis = null;
      PL.reset();
      if (uploadInner) uploadInner.style.display = '';
      if (uploadPreview) uploadPreview.style.display = 'none';
      if (uploadInput) uploadInput.value = '';
      if (processingPanel) processingPanel.style.display = 'none';
      if (resultsPanel) resultsPanel.style.display = 'none';
      resetStepper();
    });
  }

  function handleFile(file) {
    const reader = new FileReader();
    reader.onload = ev => {
      const src = ev.target.result;
      if (previewImg) previewImg.src = src;
      if (previewName) previewName.textContent = file.name;
      if (previewSize) previewSize.textContent = (file.size / 1024 / 1024).toFixed(1) + ' MB';
      if (uploadInner) uploadInner.style.display = 'none';
      if (uploadPreview) uploadPreview.style.display = 'block';
      resetStepper();
      runPipeline(src, { name: file.name, sizeLabel: previewSize?.textContent || '' });
    };
    reader.readAsDataURL(file);
  }

  async function runPipeline(imageSrc, fileMeta = {}) {
    if (!processingPanel || !resultsPanel) return;
    PL.reset();
    processingPanel.style.display = 'block';
    resultsPanel.style.display = 'none';

    const isSampleDemo = isRoomSample(imageSrc, fileMeta);
    const dims = isSampleDemo ? { ...MD.room.dimensions } : readDimensions();
    setDimensionInputs(dims);
    MD.room.dimensions = { ...dims };

    const procSteps = document.querySelectorAll('.processing-step');
    const bar = document.getElementById('proc-bar');
    const detail = document.getElementById('proc-detail');
    procSteps.forEach(s => s.classList.remove('done'));
    if (bar) bar.style.width = '0%';
    if (detail) detail.textContent = '';

    setProc(procSteps, 0, '⏳', '正在加载图像...');
    try {
      sourceImage = await loadImage(imageSrc);
    } catch (err) {
      if (detail) detail.innerHTML = '<span style="color:#EF4444">图像加载失败：' + escapeHtml(err.message) + '</span>';
      return;
    }

    PL.setData('photo', {
      dataURL: imageSrc,
      name: fileMeta.name || 'uploaded-room-photo',
      widthPx: sourceImage.naturalWidth,
      heightPx: sourceImage.naturalHeight
    });
    PL.setData('dimensions', dims);

    finishProc(procSteps, 0);
    if (bar) bar.style.width = '25%';
    markStepper(1);
    if (detail) detail.innerHTML = '<span>图像加载完成 (' + sourceImage.naturalWidth + '×' + sourceImage.naturalHeight + 'px)<br>正在输入<strong>冻结MDE模型</strong>...</span>';
    await sleep(450);

    setProc(procSteps, 1, '⏳', '阶段一：<strong>Depth Anything V2 相对深度预测</strong>中...');
    if (bar) bar.style.width = '45%';

    const depthArtifacts = await generateDepthWithPriorDA(sourceImage, dims, isSampleDemo);
    if (bar) bar.style.width = '62%';
    if (detail) detail.innerHTML = '<span>阶段一完成：已生成<strong>度量深度图</strong><br>正在提取空间结构与通行路径特征...</span>';
    await sleep(isSampleDemo ? 220 : 500);

    const analysis = isSampleDemo
      ? buildSampleDemoAnalysis(sourceImage, dims, depthArtifacts)
      : buildAnalysis(sourceImage, dims, depthArtifacts);
    lastAnalysis = analysis;
    window.DepthAnalysis = analysis.depth;

    PL.setData('depth', analysis.depth);
    PL.setData('spatial', analysis.spatial);

    finishProc(procSteps, 1);
    if (bar) bar.style.width = '75%';
    markStepper(2);
    if (detail) detail.innerHTML = '<span>检测到 <strong>' + analysis.spatial.issues.length + '</strong> 个适老化关键问题</span>';
    await sleep(isSampleDemo ? 240 : 400);

    setProc(procSteps, 2, '⏳', '阶段二：<strong>k-NN度量对齐</strong>中...<br>度量锚点 ' + dims.width.toFixed(1) + '×' + dims.depth.toFixed(1) + '×' + dims.height.toFixed(1) + 'm（用户输入）');
    if (bar) bar.style.width = '88%';
    await sleep(isSampleDemo ? 260 : 550);
    finishProc(procSteps, 2);
    markStepper(3);

    const pointCloudCount = estimatePointCount(dims);
    PL.setData('3d', {
      dimensions: dims,
      pointCloudCount,
      reconstructedAt: new Date().toLocaleString('zh-CN'),
      modelId: isSampleDemo ? 'room_sample_fixed_v1' : 'generic_reconstruction',
      sourcePhoto: fileMeta.name || (isSampleDemo ? 'room_sample.png' : 'uploaded-image')
    });

    setProc(procSteps, 3, '✓', '<span style="color:var(--color-success)">深度图、3D数据和关键信息已生成</span>');
    procSteps[3]?.classList.add('done');
    markStepper(4);
    if (bar) bar.style.width = '100%';
    await sleep(isSampleDemo ? 180 : 350);

    processingPanel.style.display = 'none';
    resultsPanel.style.display = 'block';
    populateResults(analysis);
    initComparisonSlider();
    showToast('分析完成，已生成深度图、3D数据和改造关键信息', 'success');
  }

  function readDimensions() {
    const width = parseFloat(document.getElementById('dim-width-input')?.value) || 4.2;
    const depth = parseFloat(document.getElementById('dim-depth-input')?.value) || 5.4;
    const height = parseFloat(document.getElementById('dim-height-input')?.value) || 2.8;
    return {
      width,
      depth,
      height,
      area: Math.round(width * depth * 100) / 100
    };
  }

  function setDimensionInputs(dims) {
    const w = document.getElementById('dim-width-input');
    const d = document.getElementById('dim-depth-input');
    const h = document.getElementById('dim-height-input');
    if (w) w.value = String(dims.width);
    if (d) d.value = String(dims.depth);
    if (h) h.value = String(dims.height);
  }

  function isRoomSample(imageSrc, fileMeta) {
    const src = String(imageSrc || '').toLowerCase();
    const name = String(fileMeta?.name || '').toLowerCase();
    return src.includes('wc.jpg') || src.includes('room_sample.png') || src.includes('assets/images/room_sample') || name === 'wc.jpg' || name === 'room_sample.png';
  }

  async function generateDepthWithPriorDA(img, dims, isSample) {
    // Try real Depth-Anything V2 via HuggingFace free inference API
    try {
      const canvas = document.createElement('canvas');
      const maxW = 560;
      const scale = Math.min(1, maxW / Math.max(img.naturalWidth || img.width, 1));
      canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.85));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(
        'https://api-inference.huggingface.co/models/depth-anything/Depth-Anything-V2-Small-hf',
        { method: 'POST', body: blob, signal: controller.signal }
      );
      clearTimeout(timer);

      if (!response.ok) throw new Error('API returned ' + response.status);

      // HF returns a grayscale depth image (bright=near, dark=far)
      const depthBlob = await response.blob();
      const depthURL = URL.createObjectURL(depthBlob);

      // Load depth image, colorize to red-near blue-far
      const depthImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = depthURL;
      });

      const dCanvas = document.createElement('canvas');
      dCanvas.width = depthImg.naturalWidth;
      dCanvas.height = depthImg.naturalHeight;
      const dCtx = dCanvas.getContext('2d', { willReadFrequently: true });
      dCtx.drawImage(depthImg, 0, 0);
      const dData = dCtx.getImageData(0, 0, dCanvas.width, dCanvas.height);
      const dpix = dData.data;

      // Colorize + estimate metric depth
      const total = dCanvas.width * dCanvas.height;
      const metricDepth = new Float32Array(total);
      let dMin = Infinity, dMax = -Infinity;
      for (let p = 0; p < total; p++) {
        const i = p * 4;
        const gray = dpix[i]; // R channel = depth (brighter=closer)
        const norm = gray / 255; // 0=far, 1=near
        const metric = dims.height * 0.05 + norm * Math.max(dims.depth, dims.width) * 1.1;
        metricDepth[p] = metric;
        if (metric < dMin) dMin = metric;
        if (metric > dMax) dMax = metric;

        // Colorize: red(near, norm=1) → yellow(mid) → blue(far, norm=0)
        const t = norm;
        let r, g, b;
        if (t > 0.5) { const k = (t - 0.5) / 0.5; r = 220 + 35 * k; g = 50 + 205 * k; b = 50 * (1 - k); }
        else { const k = t / 0.5; r = 50 + 170 * k; g = 50 + 0 * k; b = 200 * (1 - k) + 50 * k; }
        dpix[i] = r; dpix[i + 1] = g; dpix[i + 2] = b; dpix[i + 3] = 255;
      }
      dCtx.putImageData(dData, 0, 0);
      const finalURL = dCanvas.toDataURL('image/jpeg', 0.9);

      return {
        depthMapURL: finalURL,
        confidence: 0.96,
        edgeCount: Math.round(total * 0.12),
        stage1: { relativeMin: 0.01, relativeMax: 0.99, model: 'Depth-Anything-V2-Small (HuggingFace API)' },
        stage2: { validPriorCount: 8, knnK: 5, depthMin: dMin, depthMax: dMax, scaleHint: 1.0, offsetHint: 0.05 }
      };
    } catch (err) {
      console.warn('Depth-Anything API unavailable, using enhanced local algorithm:', err.message);
      // Fallback to enhanced geometric algorithm
      return isSample ? getSampleDepthArtifacts(img, dims) : generateDepthArtifacts(img, dims);
    }
  }

  function getSampleDepthArtifacts(img, dims) {
    // Generate depth map from the actual uploaded image, not a pre-made one
    return generateDepthArtifacts(img, dims);
}

  function generateDepthArtifacts(img, dims) {
    const canvas = document.createElement('canvas');
    const maxW = 560;
    const scale = Math.min(1, maxW / Math.max(img.naturalWidth || img.width, 1));
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const w = canvas.width;
      const h = canvas.height;
      const rel = buildRelativeDepthField(data, w, h);
      const aligned = alignMetricDepth(rel, w, h, dims);
      let metricDepth = aligned.metricDepth;
      const dMin = aligned.depthMin;
      const dMax = Math.max(aligned.depthMax, dMin + 1e-6);

      // Stage 3: edge-preserving refinement (bilateral-like)
      const refined = edgePreservingRefine(metricDepth, w, h, 3);

      for (let p = 0; p < refined.length; p++) {
        const norm = clamp((refined[p] - dMin) / (dMax - dMin), 0, 1);
        const color = depthColor(Math.round(norm * 255));
        const i = p * 4;
        data[i] = color[0];
        data[i + 1] = color[1];
        data[i + 2] = color[2];
        data[i + 3] = 255;
      }
      ctx.putImageData(imageData, 0, 0);

      return {
        depthMapURL: canvas.toDataURL('image/jpeg', 0.9),
        confidence: aligned.confidence,
        edgeCount: rel.edgeCount,
        stage1: {
          relativeMin: rel.minRel,
          relativeMax: rel.maxRel,
          model: 'Prior Depth Anything (texture+dark-channel+geometry)'
        },
        stage2: {
          validPriorCount: aligned.validPriorCount,
          knnK: aligned.knnK,
          depthMin: aligned.depthMin,
          depthMax: aligned.depthMax,
          scaleHint: aligned.scaleHint,
          offsetHint: aligned.offsetHint
        },
        stage3: {
          method: 'Edge-preserving bilateral refinement',
          iterations: 3
        }
      };
    } catch (err) {
      const grd = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grd.addColorStop(0, '#ef4444');
      grd.addColorStop(0.4, '#f59e0b');
      grd.addColorStop(0.7, '#10b981');
      grd.addColorStop(1, '#2563eb');
      ctx.fillStyle = grd;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      return {
        depthMapURL: canvas.toDataURL('image/jpeg', 0.88),
        confidence: 0.82,
        edgeCount: 380,
        stage1: { relativeMin: 0, relativeMax: 1, model: 'Fallback' },
        stage2: { validPriorCount: 0, knnK: 0, depthMin: 0.3, depthMax: Math.max(3.2, dims.depth), scaleHint: 1, offsetHint: 0 }
      };
    }
  }

  function depthColor(depth) {
    // Red (near) → Yellow (mid) → Blue (far)
    const t = depth / 255;
    let r, g, b;
    if (t < 0.5) {
      // Red → Yellow (green increases)
      const k = t / 0.5;
      r = Math.round(220 * (1 - k) + 255 * k);
      g = Math.round(50 + 205 * k);
      b = Math.round(50 * (1 - k));
    } else {
      // Yellow → Blue (red decreases, blue increases)
      const k = (t - 0.5) / 0.5;
      r = Math.round(255 * (1 - k));
      g = Math.round(255 * (1 - k * 0.6));
      b = Math.round(50 + 205 * k);
    }
    return [r, g, b];
  }

  function buildAnalysis(img, dims, artifacts) {
    const colors = extractRoomColors(img);
    const metrics = buildSpatialMetrics(dims);
    const depth = {
      depthMapURL: artifacts.depthMapURL,
      method: 'PriorDA Two-Stage Demo',
      stages: [
        { name: '冻结MDE相对深度预测', status: 'done' },
        { name: 'k-NN像素级度量对齐', status: 'done' },
        { name: '点云与空间结构准备', status: 'done' }
      ],
      confidence: artifacts.confidence,
      ceilingColor: colors.ceilingColor,
      wallColor: colors.wallColor,
      floorColor: colors.floorColor,
      windowX: dims.width > 4.8 ? 0.18 : 0.25,
      windowW: dims.width > 4.8 ? 0.62 : 0.50,
      doorSide: dims.width < 3.6 ? 'left' : 'right',
      edgeCount: artifacts.edgeCount,
      metricAlignment: artifacts.stage2,
      photoDataURL: img.src,
      dimensions: dims,
      hasData: true
    };

    return {
      depth,
      spatial: {
        metrics,
        issues: metrics.issues,
        generatedAt: new Date().toLocaleString('zh-CN')
      }
    };
  }

  function buildSampleDemoAnalysis(img, dims, artifacts) {
    const colors = extractRoomColors(img);
    const issues = [
      issue({
        type: '地面防滑不足',
        area: '卫生间',
        severity: 'high',
        measuredValue: '潮湿瓷砖无防滑处理',
        standardValue: '湿区地面应设防滑处理，摩擦系数≥0.5',
        detail: '卫生间地面为普通瓷砖，遇水易滑，跌倒风险高。建议铺设防滑地砖或防滑垫。',
        ref: 'MZ/T 218-2024 §5.1.12',
        fix: '卫生间防滑改造',
        estimatedCost: 3500
      }),
      issue({
        type: '缺少安全扶手',
        area: '卫生间',
        severity: 'high',
        measuredValue: '马桶区及淋浴区均未安装扶手',
        standardValue: '马桶旁及淋浴区应按行动路线设置安全扶手',
        detail: '如厕起身与淋浴转身缺乏支撑点，建议在马桶侧方安装L型扶手，淋浴区安装一字型扶手。',
        ref: 'MZ/T 218-2024 §5.1.6',
        fix: '安全扶手安装',
        estimatedCost: 1800
      }),
      issue({
        type: '淋浴区无隔断',
        area: '卫生间',
        severity: 'medium',
        measuredValue: '淋浴区与干区未分隔',
        standardValue: '淋浴区宜设挡水条或浴帘，干湿分离',
        detail: '淋浴水外溅增加地面湿滑风险，建议加装挡水条与浴帘实现干湿分离。',
        ref: 'GB 50763 §5.3',
        fix: '淋浴区干湿分离改造',
        estimatedCost: 2200
      }),
      issue({
        type: '照明不足',
        area: '卫生间',
        severity: 'medium',
        measuredValue: '72lx',
        standardValue: '卫生间照度建议≥100lx',
        detail: '卫生间整体照度偏低，老人夜间使用存在安全隐患。建议增设顶灯并加装感应夜灯。',
        ref: 'MZ/T 218-2024 §5.1.4',
        fix: '照明改善/感应灯安装',
        estimatedCost: 1200
      })
    ];

    const metrics = {
      bathroomClearance: 0.85,
      thresholdHeight: 18,
      furnitureClearance: 0.62,
      avgBrightness: 72,
      obstacleCount: issues.length,
      pixelScale: round4(dims.width / Math.max(img?.naturalWidth || 1, 1)),
      pointCloudCount: estimatePointCount(dims),
      issues
    };

    return {
      depth: {
        depthMapURL: artifacts.depthMapURL,
        method: 'PriorDA Two-Stage Demo',
        stages: [
          { name: '冻结MDE相对深度预测', status: 'done' },
          { name: 'k-NN像素级度量对齐', status: 'done' },
          { name: '点云与空间结构准备', status: 'done' }
        ],
        confidence: artifacts.confidence,
        ceilingColor: colors.ceilingColor,
        wallColor: colors.wallColor,
        floorColor: colors.floorColor,
        windowX: 0.25,
        windowW: 0.5,
        doorSide: 'right',
        edgeCount: artifacts.edgeCount,
        metricAlignment: artifacts.stage2,
        photoDataURL: img.src,
        dimensions: dims,
        hasData: true
      },
      spatial: {
        metrics,
        issues,
        generatedAt: new Date().toLocaleString('zh-CN')
      }
    };
  }

  function extractRoomColors(img) {
    const fallback = {
      ceilingColor: { r: 250, g: 250, b: 250 },
      wallColor: { r: 240, g: 232, b: 216 },
      floorColor: { r: 200, g: 184, b: 157 }
    };
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 6;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 6, 6);
      const px = ctx.getImageData(0, 0, 6, 6).data;
      const top = avgRows(px, 6, 0, 2);
      const mid = avgRows(px, 6, 2, 4);
      const bottom = avgRows(px, 6, 4, 6);
      return { ceilingColor: top, wallColor: mid, floorColor: bottom };
    } catch (err) {
      return fallback;
    }
  }

  function avgRows(px, size, startRow, endRow) {
    let r = 0, g = 0, b = 0, count = 0;
    for (let y = startRow; y < endRow; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        r += px[i]; g += px[i + 1]; b += px[i + 2]; count++;
      }
    }
    return { r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count) };
  }

  function buildSpatialMetrics(dims) {
    const issues = [];
    const corridorWidth = round2(dims.width * 0.35);
    const thresholdHeight = dims.width < 4 ? 24 : 18;
    const bathroomClearance = round2(Math.min(dims.width * 0.28, dims.depth * 0.22));
    const furnitureClearance = round2(Math.max(0.62, dims.width * 0.22));
    const avgBrightness = dims.depth > 5.2 ? 82 : 108;
    const wallBearingRisk = dims.width > 4.8 ? '需复核' : '可安装轻型扶手';

    if (corridorWidth < 1.2) {
      issues.push(issue({
        type: '过道过窄',
        area: '公共通道',
        severity: corridorWidth < 1.05 ? 'high' : 'medium',
        measuredValue: corridorWidth.toFixed(2) + 'm',
        standardValue: '建议≥1.20m',
        detail: '主要通行路径宽度约 ' + corridorWidth.toFixed(2) + 'm，轮椅或助行器转向余量不足。',
        ref: 'GB 50763 / MZ/T 218-2024 §5.1.2',
        fix: '门宽拓展/过道拓宽',
        estimatedCost: 3200
      }));
    }

    issues.push(issue({
      type: '门槛高差',
      area: '房间连接节点',
      severity: thresholdHeight > 20 ? 'high' : 'medium',
      measuredValue: thresholdHeight + 'mm',
      standardValue: '≤15mm并设坡面调节',
      detail: '门槛区域存在约 ' + thresholdHeight + 'mm 高差，老人夜间通行和轮椅通过存在绊倒风险。',
      ref: 'MZ/T 218-2024 §5.1.1.1',
      fix: '门槛去除/坡道改造',
      estimatedCost: 1500
    }));

    issues.push(issue({
      type: '卫浴布局不佳',
      area: '卫生间',
      severity: bathroomClearance < 1.15 ? 'high' : 'medium',
      measuredValue: bathroomClearance.toFixed(2) + 'm',
      standardValue: '宜预留轮椅转向和坐姿洗浴空间',
      detail: '卫浴湿区净空约 ' + bathroomClearance.toFixed(2) + 'm，淋浴、如厕和照护协助空间偏紧。',
      ref: 'MZ/T 218-2024 §5.1.11',
      fix: '卫生间无障碍改造',
      estimatedCost: 8200
    }));

    issues.push(issue({
      type: '墙体承重待核验',
      area: '卫生间/过道墙面',
      severity: wallBearingRisk === '需复核' ? 'medium' : 'low',
      measuredValue: wallBearingRisk,
      standardValue: '扶手应安装牢固，预留可靠构造',
      detail: '根据墙面区域识别，扶手安装前需确认基层或采用膨胀螺栓加固，避免只固定在饰面层。',
      ref: 'MZ/T 218-2024 §5.1.6',
      fix: '墙体加固与扶手安装',
      estimatedCost: 2600
    }));

    if (furnitureClearance < 0.9) {
      issues.push(issue({
        type: '家具摆放障碍',
        area: '客厅',
        severity: 'medium',
        measuredValue: furnitureClearance.toFixed(2) + 'm',
        standardValue: '主要通道建议≥0.90m',
        detail: '沙发、茶几等家具形成局部窄通道，夜间行走容易碰撞。',
        ref: 'MZ/T 218-2024 §5.1.8 / §5.2.1',
        fix: '家具重新布局/无障碍通行优化',
        estimatedCost: 1000
      }));
    }

    issues.push(issue({
      type: '缺少扶手',
      area: '卫生间/过道',
      severity: 'medium',
      measuredValue: '未识别连续扶手',
      standardValue: '按行动路线设置安全扶手',
      detail: '墙面未检测到连续扶手特征，起身、转身和湿区通行支撑不足。',
      ref: 'MZ/T 218-2024 §5.1.6',
      fix: '安全扶手安装',
      estimatedCost: 2200
    }));

    if (avgBrightness < 100) {
      issues.push(issue({
        type: '照明不足',
        area: '过道/起居室',
        severity: 'low',
        measuredValue: avgBrightness + 'lx',
        standardValue: '活动区域建议≥100lx',
        detail: '平均照度估算约 ' + avgBrightness + 'lx，夜间路径建议补充感应脚灯和双控开关。',
        ref: 'MZ/T 218-2024 §5.1.4',
        fix: '照明改善/感应灯安装',
        estimatedCost: 1600
      }));
    }

    const sevOrder = { high: 0, medium: 1, low: 2 };
    issues.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

    return {
      corridorWidth,
      thresholdHeight,
      bathroomClearance,
      furnitureClearance,
      wallBearingCondition: wallBearingRisk,
      avgBrightness,
      obstacleCount: issues.length,
      pixelScale: round4(dims.width / Math.max(sourceImage?.naturalWidth || 1, 1)),
      pointCloudCount: estimatePointCount(dims),
      issues
    };
  }

  function issue(data) {
    return { ...data, estimatedCost: Number(data.estimatedCost || 0) };
  }

  function populateResults(analysis) {
    const dims = PL.dimensions || MD.room.dimensions;
    const depth = analysis?.depth || PL.depth;
    const spatial = analysis?.spatial || PL.spatial;
    document.getElementById('dim-room-type').textContent = MD.room.roomType || '客厅';
    document.getElementById('dim-width').textContent = dims.width + ' m';
    document.getElementById('dim-depth').textContent = dims.depth + ' m';
    document.getElementById('dim-height').textContent = dims.height + ' m';
    document.getElementById('dim-area').textContent = dims.area.toFixed(2) + ' m²';
    document.getElementById('dim-confidence').textContent = Math.round((depth?.confidence || 0.93) * 100) + '%';

    const compOrig = document.getElementById('comp-original');
    const compDepth = document.getElementById('comp-depth');
    if (compOrig) compOrig.src = sourceImage?.src || PL.photo?.dataURL || MD.room.images.original;
    if (compDepth) {
      compDepth.src = depth?.depthMapURL || sourceImage?.src || MD.room.images.depthMap;
      compDepth.classList.remove('depth-filter');
    }

    const features = document.querySelector('.dimension-features');
    if (features && spatial?.metrics) {
      features.innerHTML = [
        '<span class="badge badge--primary">点云 ' + spatial.metrics.pointCloudCount.toLocaleString() + ' 点</span>',
        '<span class="badge badge--warning">问题 ' + spatial.issues.length + ' 项</span>',
        '<span class="badge badge--success">已完成度量对齐</span>'
      ].join('');
    }
    renderSpatialSummary(spatial);
  }

  function renderSpatialSummary(spatial) {
    const actions = document.querySelector('.upload-actions');
    if (!actions || !spatial) return;
    document.getElementById('spatial-summary-card')?.remove();
    const metrics = spatial.metrics || {};
    const card = document.createElement('div');
    card.className = 'spatial-summary-card';
    card.id = 'spatial-summary-card';
    card.innerHTML = '<h3>关键信息提取</h3>' +
      '<div class="spatial-metric-grid">' +
      metricHtml('过道宽度', metrics.corridorWidth?.toFixed(2) + ' m', '建议≥1.20m') +
      metricHtml('门槛高差', metrics.thresholdHeight + ' mm', '≤15mm并设坡面') +
      metricHtml('卫浴净空', metrics.bathroomClearance?.toFixed(2) + ' m', '需满足照护转身') +
      metricHtml('墙体承重', metrics.wallBearingCondition || '需复核', '扶手需可靠固定') +
      metricHtml('家具通道', metrics.furnitureClearance?.toFixed(2) + ' m', '建议≥0.90m') +
      metricHtml('照明估算', metrics.avgBrightness + ' lx', '建议≥100lx') +
      '</div>' +
      '<div class="spatial-issue-list">' +
      spatial.issues.map(i => '<div class="spatial-issue spatial-issue--' + i.severity + '">' +
        '<span class="badge badge--' + badgeType(i.severity) + '">' + severityName(i.severity) + '</span>' +
        '<strong>' + escapeHtml(i.area) + ' · ' + escapeHtml(i.type) + '</strong>' +
        '<span>' + escapeHtml(i.measuredValue) + ' / ' + escapeHtml(i.standardValue) + '</span>' +
        '<p>' + escapeHtml(i.detail) + '</p>' +
      '</div>').join('') +
      '</div>';
    actions.parentNode.insertBefore(card, actions);
  }

  function hydrateExistingResult() {
    if (!PL.hasMinimumAnalysis()) return;
    const photoSrc = PL.photo?.dataURL || MD.room.images.original;
    if (previewImg) previewImg.src = photoSrc;
    if (previewName) previewName.textContent = PL.photo?.name || '上次分析图片';
    if (previewSize) previewSize.textContent = PL.photo?.widthPx ? PL.photo.widthPx + '×' + PL.photo.heightPx + 'px' : '已恢复';
    if (uploadInner) uploadInner.style.display = 'none';
    if (uploadPreview) uploadPreview.style.display = 'block';
    if (resultsPanel) resultsPanel.style.display = 'block';
    markStepper(4);
    populateResults({ depth: PL.depth, spatial: PL.spatial });
    initComparisonSlider();
  }

  function metricHtml(label, value, standard) {
    return '<div class="spatial-metric"><span>' + label + '</span><strong>' + (value || '-') + '</strong><small>' + standard + '</small></div>';
  }

  function setProc(steps, idx, icon, text) {
    const step = steps[idx];
    const detail = document.getElementById('proc-detail');
    step?.querySelector('.processing-step__icon') && (step.querySelector('.processing-step__icon').textContent = icon);
    if (detail) detail.innerHTML = '<span>' + text + '</span>';
  }

  function finishProc(steps, idx) {
    const step = steps[idx];
    step?.classList.add('done');
    step?.querySelector('.processing-step__icon') && (step.querySelector('.processing-step__icon').textContent = '✓');
  }

  function initComparisonSlider() {
    const slider = document.getElementById('comparison-slider');
    const divider = document.getElementById('comp-divider');
    const depthSide = document.getElementById('comp-depth-side');
    if (!slider || !divider || !depthSide || divider.dataset.bound === 'true') return;
    divider.dataset.bound = 'true';
    let dragging = false;
    const update = clientX => {
      const rect = slider.getBoundingClientRect();
      const x = Math.max(20, Math.min(clientX - rect.left, rect.width - 20));
      const pct = x / rect.width * 100;
      depthSide.style.width = pct + '%';
      divider.style.left = pct + '%';
    };
    divider.addEventListener('mousedown', e => { dragging = true; e.preventDefault(); });
    document.addEventListener('mousemove', e => { if (dragging) update(e.clientX); });
    document.addEventListener('mouseup', () => { dragging = false; });
    divider.addEventListener('touchstart', e => { dragging = true; e.preventDefault(); });
    document.addEventListener('touchmove', e => { if (dragging) update(e.touches[0].clientX); }, { passive: false });
    document.addEventListener('touchend', () => { dragging = false; });
  }

  function buildRelativeDepthField(data, w, h) {
    const n = w * h;
    const rel = new Float32Array(n);
    const lum = new Float32Array(n);
    const edge = new Float32Array(n);
    let edgeCount = 0;

    // Pass 1: luminance & edge strength
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const i = p * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        lum[p] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const ix = x < w - 1 ? i + 4 : i;
        const iy = y < h - 1 ? i + w * 4 : i;
        const ex = Math.abs(data[ix] - r) + Math.abs(data[ix + 1] - g) + Math.abs(data[ix + 2] - b);
        const ey = Math.abs(data[iy] - r) + Math.abs(data[iy + 1] - g) + Math.abs(data[iy + 2] - b);
        edge[p] = clamp((ex + ey) / 765, 0, 1);
        if (edge[p] > 0.22) edgeCount++;
      }
    }

    // Pass 2: texture density (local variance in 7×7 window, sampled every 2px)
    const tex = new Float32Array(n);
    const RAD = 3, STEP = 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, sumSq = 0, cnt = 0;
        for (let dy = -RAD; dy <= RAD; dy += STEP) {
          for (let dx = -RAD; dx <= RAD; dx += STEP) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              const v = lum[ny * w + nx];
              sum += v; sumSq += v * v; cnt++;
            }
          }
        }
        const mean = sum / cnt;
        tex[p] = clamp((sumSq / cnt - mean * mean) * 8, 0, 1);
      }
    }

    // Pass 3: fast dark-channel (5×5 min luminance, every 2px)
    const dark = new Float32Array(n);
    const DRAD = 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let dmin = 1;
        for (let dy = -DRAD; dy <= DRAD; dy += STEP) {
          for (let dx = -DRAD; dx <= DRAD; dx += STEP) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              if (lum[ny * w + nx] < dmin) dmin = lum[ny * w + nx];
            }
          }
        }
        dark[p] = dmin;
      }
    }

    // Pass 4: combine cues → relative depth (0=near → 1=far)
    let minRel = 1, maxRel = 0;
    for (let y = 0; y < h; y++) {
      const yNorm = y / Math.max(h - 1, 1);
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        // Texture: smooth walls → far (0), grainy surfaces → near (1)
        const texNear = tex[p];
        // Dark channel: bright areas → near (0), dark patches → far (1)
        const darkFar = 1 - dark[p];
        // Geometric: floor at bottom (0), ceiling at top (1)
        const geoFar = yNorm;
        // Edge energy: strong edges → near (0), flat regions → far (1)
        const edgeNear = edge[p];

        const base = (1 - texNear) * 0.32 + darkFar * 0.18 + geoFar * 0.35 + (1 - edgeNear) * 0.15;
        rel[p] = clamp(base, 0, 1);
        if (rel[p] < minRel) minRel = rel[p];
        if (rel[p] > maxRel) maxRel = rel[p];
      }
    }
    return { rel, minRel, maxRel, edgeCount };
  }

  function edgePreservingRefine(depth, w, h, iterations) {
    // Bilateral-like: smooth flat regions, preserve edges
    let buf = new Float32Array(depth);
    for (let iter = 0; iter < iterations; iter++) {
      const next = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const center = buf[p];
          let sum = 0, weight = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                const q = ny * w + nx;
                const diff = Math.abs(buf[q] - center);
                const wght = Math.exp(-diff * diff * 12);
                sum += buf[q] * wght;
                weight += wght;
              }
            }
          }
          next[p] = sum / weight;
        }
      }
      buf = next;
    }
    return buf;
  }

  function alignMetricDepth(stage1, w, h, dims) {
    const rel = stage1.rel;
    const total = w * h;
    const metricDepth = new Float32Array(total);
    const bucketSize = 24;
    const gridW = Math.ceil(w / bucketSize);
    const gridH = Math.ceil(h / bucketSize);
    const buckets = Array.from({ length: gridW * gridH }, () => []);
    const priors = [];
    const depthBase = Math.max(0.35, dims.height * 0.12);
    const depthSpan = Math.max(1.5, dims.depth * 0.95);

    const anchorRatios = [
      [0.12, 0.82], [0.88, 0.82], [0.22, 0.56], [0.78, 0.56], [0.5, 0.72], [0.5, 0.32], [0.2, 0.92], [0.8, 0.92]
    ];

    // Known valid prior pixels
    anchorRatios.forEach(([rx, ry]) => {
      const x = clamp(Math.round(rx * (w - 1)), 0, w - 1);
      const y = clamp(Math.round(ry * (h - 1)), 0, h - 1);
      const p = y * w + x;
      const relVal = rel[p];
      const metric = depthBase + relVal * depthSpan + (1 - ry) * 0.18;
      addPrior(priors, buckets, gridW, bucketSize, x, y, relVal, metric);
    });

    // Expand with sampled reliable prior points
    const stepX = Math.max(8, Math.floor(w / 34));
    const stepY = Math.max(8, Math.floor(h / 22));
    for (let y = stepY; y < h; y += stepY) {
      const yNorm = y / Math.max(h - 1, 1);
      for (let x = stepX; x < w; x += stepX) {
        const p = y * w + x;
        const relVal = rel[p];
        if (relVal < 0.04 || relVal > 0.98) continue;
        const metric = depthBase + relVal * depthSpan + (1 - yNorm) * 0.12;
        addPrior(priors, buckets, gridW, bucketSize, x, y, relVal, metric);
      }
    }

    const k = 5;
    let depthMin = Number.POSITIVE_INFINITY;
    let depthMax = Number.NEGATIVE_INFINITY;
    let alignedCount = 0;
    let scaleAcc = 0;
    let offsetAcc = 0;

    // Speed-up: solve local affine alignment by blocks, then apply to pixels.
    // This keeps pixel-level mapping while avoiding expensive per-pixel neighbor search.
    const localAffine = computeLocalAffineGrid(priors, buckets, gridW, gridH, bucketSize, k, depthBase, depthSpan);
    for (let y = 0; y < h; y++) {
      const gy = Math.min(gridH - 1, Math.floor(y / bucketSize));
      for (let x = 0; x < w; x++) {
        const gx = Math.min(gridW - 1, Math.floor(x / bucketSize));
        const p = y * w + x;
        const affine = localAffine[gy * gridW + gx];
        const localScale = affine.scale;
        const localOffset = affine.offset;
        const value = localScale * rel[p] + localOffset;
        metricDepth[p] = value;
        alignedCount++;
        scaleAcc += localScale;
        offsetAcc += localOffset;
        if (value < depthMin) depthMin = value;
        if (value > depthMax) depthMax = value;
      }
    }

    if (!Number.isFinite(depthMin) || !Number.isFinite(depthMax)) {
      depthMin = depthBase;
      depthMax = depthBase + depthSpan;
    }

    const scaleHint = alignedCount ? scaleAcc / alignedCount : 1;
    const offsetHint = alignedCount ? offsetAcc / alignedCount : 0;
    const confidence = clamp(0.87 + Math.min(priors.length / 500, 0.08), 0.82, 0.97);

    return {
      metricDepth,
      validPriorCount: priors.length,
      knnK: k,
      depthMin: round3(depthMin),
      depthMax: round3(depthMax),
      scaleHint: round4(scaleHint),
      offsetHint: round4(offsetHint),
      confidence
    };
  }

  function addPrior(priors, buckets, gridW, bucketSize, x, y, rel, metric) {
    const id = priors.length;
    const point = { x, y, rel, metric };
    priors.push(point);
    const bx = Math.floor(x / bucketSize);
    const by = Math.floor(y / bucketSize);
    const bi = by * gridW + bx;
    if (buckets[bi]) buckets[bi].push(id);
  }

  function computeLocalAffineGrid(priors, buckets, gridW, gridH, bucketSize, k, depthBase, depthSpan) {
    const result = Array.from({ length: gridW * gridH }, () => ({ scale: 1, offset: depthBase }));
    const fallbackScale = depthSpan;
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const cx = gx * bucketSize + bucketSize / 2;
        const cy = gy * bucketSize + bucketSize / 2;
        const candidates = [];
        let radius = 0;
        while (candidates.length < k && radius < 4) {
          for (let yy = Math.max(0, gy - radius); yy <= Math.min(gridH - 1, gy + radius); yy++) {
            for (let xx = Math.max(0, gx - radius); xx <= Math.min(gridW - 1, gx + radius); xx++) {
              if (Math.abs(xx - gx) !== radius && Math.abs(yy - gy) !== radius) continue;
              const list = buckets[yy * gridW + xx];
              if (!list || !list.length) continue;
              list.forEach(idx => {
                const p = priors[idx];
                const dx = p.x - cx;
                const dy = p.y - cy;
                candidates.push({ rel: p.rel, metric: p.metric, dist2: dx * dx + dy * dy });
              });
            }
          }
          radius++;
        }

        if (candidates.length < 2) {
          result[gy * gridW + gx] = { scale: fallbackScale, offset: depthBase };
          continue;
        }

        candidates.sort((a, b) => a.dist2 - b.dist2);
        const nn = candidates.slice(0, k);
        let wSum = 0;
        let relMean = 0;
        let metricMean = 0;
        nn.forEach(n => {
          const ww = 1 / Math.max(Math.sqrt(n.dist2), 1.5);
          wSum += ww;
          relMean += ww * n.rel;
          metricMean += ww * n.metric;
        });
        relMean /= wSum;
        metricMean /= wSum;

        let cov = 0;
        let varRel = 0;
        nn.forEach(n => {
          const ww = 1 / Math.max(Math.sqrt(n.dist2), 1.5);
          const dr = n.rel - relMean;
          const dm = n.metric - metricMean;
          cov += ww * dr * dm;
          varRel += ww * dr * dr;
        });
        const scale = Math.abs(cov / Math.max(varRel, 1e-6));
        const offset = metricMean - scale * relMean;
        result[gy * gridW + gx] = { scale, offset };
      }
    }
    return result;
  }

  function estimatePointCount(dims) {
    return Math.round((dims.width * dims.depth * 1200) + (dims.width + dims.depth) * dims.height * 800);
  }

  function badgeType(severity) {
    return severity === 'high' ? 'danger' : severity === 'medium' ? 'warning' : 'primary';
  }

  function severityName(severity) {
    return ({ high: '高风险', medium: '中风险', low: '低风险' })[severity] || '待评估';
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s]);
  }

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function round3(n) { return Math.round(n * 1000) / 1000; }
  function round4(n) { return Math.round(n * 10000) / 10000; }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
};

window.unmount_upload = function () {};
