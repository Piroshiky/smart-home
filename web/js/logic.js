/* ============================================================
   规则引擎：空间评估 / 改造方案 / 预算 / 补贴估算 / 导出
   全部为确定性规则与示例数据，不接入真实 AI 或后端。
   ============================================================ */
(function () {
  const SEVERITY = { high: '高风险', medium: '中风险', low: '低风险' };
  const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };
  const HOUSE_FACTOR = { '商品房': 1.0, '公房': 1.15 };
  const SCOPE_FACTOR = { '局部': 1.0, '整体': 1.05 };

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function round2(v) { return Math.round(Number(v) * 100) / 100; }

  const Rules = {};

  Rules.loadImage = function (src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('图片加载失败，请更换图片重试')); };
      img.src = src;
    });
  };

  // 基于明暗与边缘的启发式图像分析（非 AI）
  Rules.analyzeImage = function (img) {
    const W = 96, H = 72;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    let data;
    try {
      data = ctx.getImageData(0, 0, W, H).data;
    } catch (err) {
      return { brightness: 100, brightnessRaw: 196, featureURL: '', note: '无法读取图像像素，使用默认照度估算' };
    }
    const lum = new Float32Array(W * H);
    let sum = 0;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      lum[p] = l;
      sum += l;
    }
    const avg = sum / (W * H);
    const brightness = Math.round(clamp((avg / 255) * 130, 20, 150));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = W;
    outCanvas.height = H;
    const outCtx = outCanvas.getContext('2d');
    const out = outCtx.createImageData(W, H);
    const od = out.data;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        const l = lum[p];
        const right = lum[y * W + Math.min(W - 1, x + 1)];
        const down = lum[Math.min(H - 1, y + 1) * W + x];
        const edge = Math.min(255, Math.abs(l - right) + Math.abs(l - down));
        // 将明暗与边缘压缩成便于对照的灰阶/青绿示意
        const v = clamp((l - 70) * 1.35 + edge * 0.9, 0, 255);
        od[p * 4] = Math.round(v * 0.82 + 30);
        od[p * 4 + 1] = Math.round(v * 0.95 + 24);
        od[p * 4 + 2] = Math.round(v * 0.86 + 22);
        od[p * 4 + 3] = 255;
      }
    }
    outCtx.putImageData(out, 0, 0);
    const display = document.createElement('canvas');
    display.width = 480;
    display.height = 360;
    const dctx = display.getContext('2d');
    dctx.imageSmoothingEnabled = true;
    dctx.drawImage(outCanvas, 0, 0, display.width, display.height);
    return {
      brightness: brightness,
      brightnessRaw: Math.round(avg),
      featureURL: display.toDataURL('image/jpeg', 0.82),
      note: '基于图像明暗与边缘的启发式示意，非 AI 深度估计'
    };
  };

  function makeIssue(o) {
    return {
      id: o.key,
      key: o.key,
      area: o.area,
      title: o.title,
      severity: o.severity,
      severityLabel: SEVERITY[o.severity],
      measured: o.measured,
      standard: o.standard,
      estimatedCost: o.estimatedCost,
      fixName: o.fixName,
      spec: o.spec,
      ref: o.ref || '示例规则'
    };
  }

  Rules.analyze = function (dims, features) {
    const width = Number(dims && dims.width) || 2.0;
    const depth = Number(dims && dims.depth) || 2.5;
    const height = Number(dims && dims.height) || 2.6;
    const area = Math.round(width * depth * 100) / 100;
    const feat = features || {};
    const metrics = {
      corridorWidth: round2(width * 0.35),
      thresholdHeight: width < 4 ? 24 : 18,
      bathroomClearance: round2(Math.min(width * 0.28, depth * 0.22)),
      furnitureClearance: round2(Math.max(0.62, width * 0.22)),
      wallBearingCondition: width > 4.8 ? '需现场复核' : '可安装轻型扶手',
      avgBrightness: feat.brightness != null ? Math.round(feat.brightness) : (depth > 5.2 ? 82 : 108)
    };
    const issues = [];

    if (metrics.corridorWidth < 1.2) {
      issues.push(makeIssue({
        key: 'corridor', area: '过道', title: '过道通行宽度偏窄',
        severity: metrics.corridorWidth < 1.05 ? 'high' : 'medium',
        measured: metrics.corridorWidth.toFixed(2) + ' m', standard: '≥ 1.20 m',
        estimatedCost: 3200, fixName: '过道拓宽改造',
        spec: '调整可拆隔断或门洞位置，保证主要通行净宽不小于 1.20 m，方便助行器与轮椅通过。',
        ref: 'GB/T 43155—2023（适老化通行净宽示例）'
      }));
    }

    if (metrics.thresholdHeight > 15) {
      issues.push(makeIssue({
        key: 'threshold', area: '入户与卫浴', title: '门槛存在高差',
        severity: metrics.thresholdHeight > 20 ? 'high' : 'medium',
        measured: metrics.thresholdHeight + ' mm', standard: '≤ 15 mm',
        estimatedCost: 1500, fixName: '门槛去除与坡道处理',
        spec: '去除或降低门槛高差，必要时设置缓坡，过渡处保证助行器与轮椅平稳通过。',
        ref: 'MZ/T 218—2024（示例条目）'
      }));
    }

    if (metrics.bathroomClearance < 1.15) {
      issues.push(makeIssue({
        key: 'bathroom', area: '卫生间', title: '卫浴转身净空不足',
        severity: metrics.bathroomClearance < 0.95 ? 'high' : 'medium',
        measured: metrics.bathroomClearance.toFixed(2) + ' m', standard: '≥ 1.15 m',
        estimatedCost: 8200, fixName: '卫生间无障碍改造',
        spec: '调整洁具与隔断布局，保证转身/轮椅回转空间，并做干湿分区与防滑处理。',
        ref: 'GB/T 43155—2023（卫浴净空示例）'
      }));
    }

    issues.push(makeIssue({
      key: 'armrest', area: '卫生间', title: '卫浴缺少连续扶手',
      severity: metrics.bathroomClearance < 1.0 ? 'high' : 'medium',
      measured: '未设置', standard: '建议设置连续扶手',
      estimatedCost: 1800, fixName: '安全扶手安装',
      spec: '马桶旁与淋浴区设置连续扶手，安装高度约 700–750 mm，承重不低于 1000 N。',
      ref: 'MZ/T 218—2024（示例条目）'
    }));

    if (metrics.wallBearingCondition === '需现场复核') {
      issues.push(makeIssue({
        key: 'wall', area: '卫生间', title: '墙体承重条件待复核',
        severity: 'high', measured: '待复核', standard: '先鉴定后施工',
        estimatedCost: 2600, fixName: '墙体复核与扶手加固',
        spec: '由专业人员进行结构复核；承重墙不得开槽削弱，扶手固定点应做加固处理。',
        ref: '示例结构安全规则'
      }));
    }

    if (metrics.furnitureClearance < 0.9) {
      issues.push(makeIssue({
        key: 'furniture', area: '客厅与卧室', title: '主要通道净空不足',
        severity: metrics.furnitureClearance < 0.75 ? 'high' : 'medium',
        measured: metrics.furnitureClearance.toFixed(2) + ' m', standard: '≥ 0.90 m',
        estimatedCost: 1000, fixName: '家具布局调整',
        spec: '调整家具摆位与开门方向，保持主要通道净宽不小于 0.90 m。',
        ref: '示例通行净宽规则'
      }));
    }

    if (metrics.avgBrightness < 100) {
      issues.push(makeIssue({
        key: 'lighting', area: '过道与卫浴', title: '照明照度不足',
        severity: metrics.avgBrightness < 70 ? 'high' : 'low',
        measured: metrics.avgBrightness + ' lx（图像明暗估算）', standard: '活动区 ≥ 100 lx',
        estimatedCost: 1200, fixName: '照明改善',
        spec: '增加感应夜灯与操作区局部照明，活动区和夜间通行路径照度不低于 100 lx。',
        ref: '示例照明规则'
      }));
    }

    issues.sort(function (a, b) { return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]; });

    return {
      dims: { width: width, depth: depth, height: height, area: area },
      area: area,
      metrics: metrics,
      issues: issues,
      featureNote: feat.note || '基于图像明暗与边缘的启发式示意，非 AI 深度估计',
      brightnessRaw: feat.brightnessRaw != null ? feat.brightnessRaw : null,
      featureURL: feat.featureURL || ''
    };
  };

  const Subsidy = {
    getRule(city) {
      const rules = window.MockData && window.MockData.subsidyRules ? window.MockData.subsidyRules : {};
      return rules[city] || rules['全国'];
    },
    estimate(cost, settings) {
      const s = settings || {};
      const total = Math.max(0, Number(cost) || 0);
      const rule = this.getRule(s.city || '杭州市');
      const age = s.ageGroup === '80+' ? '80+' : '60-79';
      const baseRatio = (rule.ratio && (rule.ratio[age] != null ? rule.ratio[age] : rule.ratio['60-79'])) || 0;
      const houseFactor = HOUSE_FACTOR[s.houseType] != null ? HOUSE_FACTOR[s.houseType] : 1.0;
      const scopeFactor = SCOPE_FACTOR[s.scope] != null ? SCOPE_FACTOR[s.scope] : 1.0;
      const raw = total * baseRatio * houseFactor * scopeFactor;
      const amount = Math.round(Math.min(raw, rule.cap || 0, total));
      const regionLabel = rule.province === '全国' ? '全国示例规则' : (rule.province + ' · ' + (s.city || ''));
      return {
        eligible: amount > 0,
        amount: amount,
        cap: rule.cap || 0,
        baseRatio: baseRatio,
        houseFactor: houseFactor,
        scopeFactor: scopeFactor,
        rate: baseRatio * houseFactor * scopeFactor,
        ruleNote: rule.note || '',
        regionLabel: regionLabel,
        selfPay: Math.max(0, total - amount),
        cost: total
      };
    },
    settingsLabel(settings) {
      const s = settings || {};
      const age = s.ageGroup === '80+' ? '80 岁及以上' : '60–79 岁';
      return (s.province || '') + ' ' + (s.city || '') + ' · ' + age + ' · ' + (s.houseType || '') + ' · ' + (s.scope || '') + '改造';
    },
    cityNames() {
      const out = [];
      const map = (window.MockData && window.MockData.citiesByProvince) || {};
      Object.keys(map).forEach(function (province) {
        (map[province] || []).forEach(function (city) {
          if (out.indexOf(city) < 0) out.push(city);
        });
      });
      return out;
    }
  };

  Rules.buildPlan = function (spatial, settings, dims) {
    const issues = (spatial && spatial.issues) ? spatial.issues.slice() : [];
    const zoneMap = new Map();
    issues.forEach(function (issue) {
      const zone = issue.area || '其他空间';
      if (!zoneMap.has(zone)) zoneMap.set(zone, []);
      zoneMap.get(zone).push({
        name: issue.fixName,
        spec: issue.spec,
        quantity: 1,
        unitPrice: issue.estimatedCost,
        subtotal: issue.estimatedCost,
        area: zone,
        priority: issue.severity,
        priorityLabel: issue.severityLabel,
        title: issue.title,
        measured: issue.measured,
        standard: issue.standard,
        ref: issue.ref
      });
    });
    const zones = Array.from(zoneMap.entries()).map(function (entry) {
      const name = entry[0];
      const items = entry[1];
      items.sort(function (a, b) { return SEVERITY_RANK[a.priority] - SEVERITY_RANK[b.priority]; });
      return { name: name, items: items, subtotal: items.reduce(function (s, i) { return s + i.subtotal; }, 0) };
    });
    zones.sort(function (a, b) {
      const ra = Math.min.apply(null, a.items.map(function (i) { return SEVERITY_RANK[i.priority]; }));
      const rb = Math.min.apply(null, b.items.map(function (i) { return SEVERITY_RANK[i.priority]; }));
      return ra - rb;
    });

    const itemsTotal = zones.reduce(function (s, z) { return s + z.subtotal; }, 0);
    const laborCost = Math.round(itemsTotal * 0.34);
    const designCost = Math.max(1200, Math.round(itemsTotal * 0.12));
    const managementCost = Math.round(itemsTotal * 0.06);
    const otherCost = Math.round(itemsTotal * 0.05);
    const totalCost = itemsTotal + laborCost + designCost + managementCost + otherCost;
    const settingsSafe = Object.assign({}, PL.settings, settings || {});
    const subsidy = Subsidy.estimate(totalCost, settingsSafe);
    const highCount = issues.filter(function (i) { return i.severity === 'high'; }).length;
    const mediumCount = issues.filter(function (i) { return i.severity === 'medium'; }).length;
    const lowCount = issues.filter(function (i) { return i.severity === 'low'; }).length;
    const score = clamp(95 - highCount * 8 - mediumCount * 5 - lowCount * 3, 60, 96);
    const scoreLabel = score >= 85 ? '整体风险较低，可按计划推进' : (score >= 70 ? '存在需要优先处理的改造项' : '建议先处理高风险项再施工');

    const timeline = [
      { name: '方案确认', desc: '确认改造项目、材料与施工范围', days: 1 },
      { name: '材料采购', desc: '按 ' + zones.length + ' 个区域准备材料与扶手配件', days: Math.max(2, Math.ceil(zones.length * 1.2)) },
      { name: '施工准备', desc: '现场保护、放线与尺寸复核', days: 1 },
      { name: '改造施工', desc: '完成 ' + issues.length + ' 项改造内容', days: Math.max(5, zones.length * 2 + highCount) },
      { name: '验收交付', desc: '检查扶手牢固度、高差与照明效果', days: 1 }
    ];

    const breakdown = [
      { key: 'items', label: '项目施工（含材料）', value: itemsTotal, color: '#1F5E4D' },
      { key: 'labor', label: '人工费', value: laborCost, color: '#17313A' },
      { key: 'design', label: '设计服务费', value: designCost, color: '#B7791F' },
      { key: 'management', label: '项目管理费', value: managementCost, color: '#7C8F88' },
      { key: 'other', label: '预备费', value: otherCost, color: '#C9C2B3' }
    ];

    const date = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const dateStr = date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate());
    const dimsObj = dims || (spatial && spatial.dims) || (PL.dimensions || {});

    return {
      planId: 'PL-' + dateStr + '-' + String(issues.length).padStart(2, '0'),
      createdAt: date.toISOString(),
      settings: settingsSafe,
      dims: dimsObj,
      area: dimsObj.area != null ? dimsObj.area : (spatial && spatial.area) || 0,
      issues: issues,
      issueCounts: { total: issues.length, high: highCount, medium: mediumCount, low: lowCount },
      zones: zones,
      itemsTotal: itemsTotal,
      laborCost: laborCost,
      designCost: designCost,
      managementCost: managementCost,
      otherCost: otherCost,
      totalCost: totalCost,
      subsidyEstimate: subsidy.amount,
      selfPay: subsidy.selfPay,
      subsidy: subsidy,
      marketAvgCost: Math.round(totalCost * 1.28),
      score: score,
      scoreLabel: scoreLabel,
      timeline: timeline,
      breakdown: breakdown,
      cost: {
        itemsTotal: itemsTotal,
        labor: laborCost,
        design: designCost,
        management: managementCost,
        other: otherCost,
        total: totalCost,
        subsidy: subsidy.amount,
        selfPay: subsidy.selfPay,
        breakdown: breakdown
      }
    };
  };

  Rules.buildBudget = function (plan) {
    const p = plan || {};
    const cost = p.cost || {};
    const total = Number(cost.total || p.totalCost || 0);
    const settings = p.settings || PL.settings;
    const subsidy = p.subsidy || Subsidy.estimate(total, settings);
    const selfPay = Math.max(0, total - subsidy.amount);
    const marketAvg = Number(p.marketAvgCost || Math.round(total * 1.28));
    const first = Math.round(selfPay * 0.3);
    const second = Math.round(selfPay * 0.4);
    const last = Math.max(0, selfPay - first - second);
    const savings = Math.max(0, marketAvg - total);
    return {
      planId: p.planId || '',
      total: total,
      subsidyAmount: subsidy.amount,
      selfPay: selfPay,
      subsidy: subsidy,
      marketAvg: marketAvg,
      savings: savings,
      savingsPercent: marketAvg > 0 ? Math.round((savings / marketAvg) * 100) : 0,
      settings: settings,
      zones: p.zones || [],
      breakdown: p.breakdown || cost.breakdown || [],
      payments: [
        { name: '预付款', ratio: 0.3, note: '方案确认后支付', amount: first },
        { name: '进度款', ratio: 0.4, note: '主体施工完成', amount: second },
        { name: '验收尾款', ratio: 0.3, note: '验收合格后支付', amount: last }
      ],
      createdAt: new Date().toISOString()
    };
  };

  const Export = {
    project() {
      const photo = PL.photo ? { name: PL.photo.name, dataURL: PL.photo.dataURL || null } : null;
      const spatial = PL.spatial ? {
        dims: PL.spatial.dims,
        area: PL.spatial.area,
        metrics: PL.spatial.metrics,
        issues: PL.spatial.issues,
        featureNote: PL.spatial.featureNote,
        brightnessRaw: PL.spatial.brightnessRaw
      } : null;
      return {
        app: '快搭 · 居家适老化改造（校赛演示原型）',
        exportedAt: new Date().toISOString(),
        settings: PL.settings,
        photo: photo,
        dimensions: PL.dimensions,
        spatial: spatial,
        plan: PL.plan,
        budget: PL.budget
      };
    },
    downloadJSON() {
      const data = this.project();
      const filename = 'kuaida-project-' + Utils.formatDate() + '.json';
      Utils.downloadBlob(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
      Utils.showToast('项目 JSON 已导出');
    },
    summaryText() {
      if (!PL.plan) return '暂无方案，请先完成上传与空间评估。';
      const p = PL.plan;
      const b = PL.budget || Rules.buildBudget(p);
      const lines = [];
      lines.push('快搭 · 居家适老化改造方案摘要');
      lines.push('导出日期：' + Utils.formatDate());
      lines.push('方案编号：' + p.planId);
      lines.push('房间尺寸：' + (p.dims.width || '-') + ' m × ' + (p.dims.depth || '-') + ' m × ' + (p.dims.height || '-') + ' m，面积约 ' + p.area + ' m²');
      lines.push('补贴条件：' + Subsidy.settingsLabel(p.settings));
      lines.push('');
      lines.push('问题清单（' + p.issues.length + ' 项）：');
      p.issues.forEach(function (issue, i) {
        lines.push((i + 1) + '. [' + issue.severityLabel + '] ' + issue.title + '（' + issue.area + '）：' + issue.fixName + '，参考费用 ' + Utils.formatCurrency(issue.estimatedCost));
      });
      lines.push('');
      lines.push('改造项目明细：');
      p.zones.forEach(function (zone) {
        lines.push('【' + zone.name + '】');
        zone.items.forEach(function (item) {
          lines.push('- ' + item.name + '：' + Utils.formatCurrency(item.subtotal));
        });
      });
      lines.push('');
      lines.push('费用汇总：项目施工 ' + Utils.formatCurrency(p.itemsTotal) + '，人工费 ' + Utils.formatCurrency(p.laborCost) + '，设计费 ' + Utils.formatCurrency(p.designCost) + '，管理费 ' + Utils.formatCurrency(p.managementCost) + '，预备费 ' + Utils.formatCurrency(p.otherCost));
      lines.push('总费用：' + Utils.formatCurrency(b.total));
      lines.push('示例补贴：' + Utils.formatCurrency(b.subsidyAmount) + '（' + b.subsidy.ruleNote + '）');
      lines.push('预计自付：' + Utils.formatCurrency(b.selfPay));
      lines.push('');
      lines.push('说明：本方案为校赛演示原型输出，价格、补贴与政策均为示例数据。');
      return lines.join('\n');
    },
    copySummary() {
      Utils.copyText(this.summaryText()).then(function () {
        Utils.showToast('方案摘要已复制');
      }).catch(function () {
        Utils.showToast('复制失败，请稍后重试');
      });
    },
    print() {
      window.print();
    }
  };

  window.Rules = Rules;
  window.Subsidy = Subsidy;
  window.Export = Export;
})();
