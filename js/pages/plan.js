/* === Renovation Plan Page JS ===
 * Generates a personalized plan only from Pipeline.spatial. */

window.mount_plan = function () {
  const PL = window.Pipeline;
  PL.renderProgress('pipeline-progress');
  PL.goTo(4);

  if (!PL.spatial || !Array.isArray(PL.spatial.issues)) {
    renderPlanEmptyState();
    return;
  }

  const issues = PL.spatial.issues;
  const plan = buildPlanFromIssues(issues, PL.dimensions || window.MockData.room.dimensions);
  PL.setData('plan', plan);
  renderPlan(plan, issues);
};

function buildPlanFromIssues(issues, dims) {
  const priceTable = {
    '门宽拓展/过道拓宽': { spec: '门洞拓宽至900mm，调整通行路径，预留轮椅与助行器通行空间', unitPrice: 3200, materialRatio: 0.42 },
    '门槛去除/坡道改造': { spec: '去除门槛或铺设1:12坡面调节，衔接处防滑收口', unitPrice: 1500, materialRatio: 0.5 },
    '卫生间无障碍改造': { spec: '湿区防滑、坐便器优化、淋浴区无高差、台盆容膝空间调整', unitPrice: 8200, materialRatio: 0.48 },
    '墙体加固与扶手安装': { spec: '基层承重核验，必要时加固，安装304不锈钢扶手', unitPrice: 2600, materialRatio: 0.38 },
    '安全扶手安装': { spec: 'L型+一字型组合扶手，承重≥1000N，颜色与墙面对比明显', unitPrice: 2200, materialRatio: 0.35 },
    '家具重新布局/无障碍通行优化': { spec: '调整沙发、茶几、柜体位置，保留≥900mm主要通行宽度', unitPrice: 1000, materialRatio: 0.12 },
    '照明改善/感应灯安装': { spec: '过道/床边/卫生间入口增加LED感应灯，大面板双控开关', unitPrice: 1600, materialRatio: 0.62 }
  };
  const colorMap = { high: '#EF4444', medium: '#F97316', low: '#3B82F6' };
  const zoneMap = {};

  issues.forEach(issue => {
    const zoneName = issue.area || zoneNameForIssue(issue.type);
    if (!zoneMap[zoneName]) zoneMap[zoneName] = [];
    zoneMap[zoneName].push(issue);
  });

  const zones = Object.entries(zoneMap).map(([zoneName, zoneIssues], zoneIdx) => {
    const items = zoneIssues.map(issue => {
      const price = priceTable[issue.fix] || { spec: '按现场情况定制施工', unitPrice: issue.estimatedCost || 2000, materialRatio: 0.45 };
      const unitPrice = issue.estimatedCost || price.unitPrice;
      return {
        name: issue.fix,
        spec: price.spec,
        quantity: 1,
        unitPrice,
        subtotal: unitPrice,
        priority: issue.severity,
        desc: issue.detail,
        ref: issue.ref,
        measuredValue: issue.measuredValue,
        standardValue: issue.standardValue,
        materialRatio: price.materialRatio
      };
    });
    const highestPrio = zoneIssues.some(i => i.severity === 'high') ? 'high'
      : zoneIssues.some(i => i.severity === 'medium') ? 'medium' : 'low';
    const totalCost = items.reduce((s, item) => s + item.subtotal, 0);
    return {
      id: 'zone-' + zoneIdx,
      name: zoneName,
      priority: highestPrio,
      color: colorMap[highestPrio],
      items,
      totalCost
    };
  });

  const itemTotal = zones.reduce((s, z) => s + z.totalCost, 0);
  const materialsCost = Math.round(zones.reduce((s, z) => s + z.items.reduce((ss, i) => ss + i.subtotal * i.materialRatio, 0), 0));
  const laborCost = Math.round(itemTotal * 0.34);
  const designCost = Math.round(Math.max(1200, itemTotal * 0.12));
  const managementCost = Math.round(itemTotal * 0.06);
  const otherCost = Math.round(itemTotal * 0.05);
  const totalCost = itemTotal + laborCost + designCost + managementCost + otherCost;
  const subsidyEstimate = Math.min(Math.round(totalCost * 0.5), 20000);

  return {
    planId: 'PL-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.max(1, zones.length),
    generatedDate: new Date().toLocaleString('zh-CN'),
    roomDimensions: dims,
    overallScore: Math.max(60, 100 - issues.reduce((score, issue) => score + ({ high: 8, medium: 5, low: 3 }[issue.severity] || 4), 0)),
    zones,
    materialsCost,
    laborCost,
    designCost,
    managementCost,
    otherCost,
    totalCost,
    subsidyEstimate,
    finalCost: totalCost - subsidyEstimate,
    marketAvgCost: Math.round(totalCost * 1.28),
    timeline: [
      { step: 1, name: '方案确认', days: 1 },
      { step: 2, name: '材料采购', days: Math.max(2, Math.ceil(zones.length * 1.1)) },
      { step: 3, name: '施工准备', days: 1 },
      { step: 4, name: '改造施工', days: Math.max(5, zones.length * 2 + issues.filter(i => i.severity === 'high').length) },
      { step: 5, name: '验收交付', days: 1 }
    ]
  };
}

function renderPlan(plan, issues) {
  clearDynamicPlan();
  renderHeader(plan);
  renderIssueSummary(issues);
  renderPlanItems(plan);
  renderEquipment(plan);
  renderCostDonut(plan);
  renderCostText(plan);
  renderTimeline(plan);
}

function renderHeader(plan) {
  const scoreCircle = document.querySelector('.plan-header__score circle:nth-child(2)');
  const scoreText = document.querySelector('.plan-header__score text:first-of-type');
  if (scoreCircle) {
    const pct = plan.overallScore / 100;
    const circ = 2 * Math.PI * 35;
    scoreCircle.setAttribute('stroke-dasharray', (pct * circ) + ' ' + circ);
  }
  if (scoreText) scoreText.textContent = plan.overallScore;
  const dateP = document.querySelector('.plan-header__info p');
  if (dateP) dateP.textContent = '方案编号: ' + plan.planId + ' | 生成日期: ' + plan.generatedDate;
}

function renderIssueSummary(issues) {
  const planItems = document.getElementById('plan-items');
  if (!planItems) return;
  const issuesSummary = document.createElement('div');
  issuesSummary.className = 'plan-issues-summary';
  issuesSummary.dataset.dynamic = 'true';
  issuesSummary.innerHTML = '<h3>检测到的适老化问题 (' + issues.length + '个)</h3>' +
    issues.map(i => '<div class="plan-issue-item plan-issue--' + i.severity + '">' +
      '<span class="badge badge--' + badgeType(i.severity) + '">' + severityName(i.severity) + '</span> ' +
      '<strong>' + escapeHtml(i.area) + ' · ' + escapeHtml(i.type) + '</strong>: ' + escapeHtml(i.detail) +
      ' <span class="text-muted text-sm">[' + escapeHtml(i.ref || '') + ']</span>' +
      '</div>').join('');
  planItems.parentNode.insertBefore(issuesSummary, planItems);
}

function renderPlanItems(plan) {
  const planItems = document.getElementById('plan-items');
  if (!planItems) return;
  plan.zones.forEach((zone, zoneIdx) => {
    const accordion = document.createElement('div');
    accordion.className = 'accordion__item';
    accordion.dataset.dynamic = 'true';
    const trigger = document.createElement('button');
    trigger.className = 'accordion__trigger';
    trigger.innerHTML = '<span>' + escapeHtml(zone.name) + '改造 · ' + zone.items.length + '项 · ¥' + zone.totalCost.toLocaleString() + '</span><span class="accordion__arrow">▾</span>';
    const content = document.createElement('div');
    content.className = 'accordion__content';
    const inner = document.createElement('div');
    inner.className = 'accordion__content-inner';

    zone.items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'plan-generated-item';
      div.innerHTML = '<div class="plan-generated-item__top">' +
        '<span><strong>' + escapeHtml(item.name) + '</strong><small>' + escapeHtml(item.measuredValue || '') + ' / ' + escapeHtml(item.standardValue || '') + '</small></span>' +
        '<span><span class="badge badge--' + badgeType(item.priority) + '">' + severityName(item.priority) + '</span> <strong class="text-primary">¥' + item.subtotal.toLocaleString() + '</strong></span></div>' +
        '<div class="text-sm text-muted">' + escapeHtml(item.spec) + '</div>' +
        '<div class="plan-generated-item__desc">' + escapeHtml(item.desc) + '</div>' +
        '<div class="text-sm text-muted">依据：' + escapeHtml(item.ref || '适老化改造通用要求') + '</div>';
      inner.appendChild(div);
    });

    content.appendChild(inner);
    accordion.appendChild(trigger);
    accordion.appendChild(content);
    trigger.addEventListener('click', () => {
      accordion.classList.toggle('open');
      content.style.maxHeight = accordion.classList.contains('open') ? inner.scrollHeight + 'px' : '0';
    });
    planItems.appendChild(accordion);
    if (zoneIdx === 0) trigger.click();
  });
}

function renderEquipment(plan) {
  const eqDiv = document.getElementById('plan-equipment');
  if (!eqDiv) return;
  const tc = document.createElement('div');
  tc.className = 'table-container';
  tc.dataset.dynamic = 'true';
  const tbl = document.createElement('table');
  tbl.className = 'table';
  tbl.innerHTML = '<thead><tr><th>区域</th><th>项目名称</th><th>规格型号</th><th>数量</th><th>单价</th><th>小计</th></tr></thead>';
  const tbody = document.createElement('tbody');
  plan.zones.forEach(z => z.items.forEach(item => {
    const row = document.createElement('tr');
    row.innerHTML = '<td>' + escapeHtml(z.name) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(item.spec) + '</td><td>' + item.quantity + '</td><td>¥' + item.unitPrice.toLocaleString() + '</td><td>¥' + item.subtotal.toLocaleString() + '</td>';
    tbody.appendChild(row);
  }));
  const tr = document.createElement('tr');
  tr.className = 'table__total';
  tr.innerHTML = '<td colspan="5">合计</td><td>¥' + plan.zones.reduce((s, z) => s + z.totalCost, 0).toLocaleString() + '</td>';
  tbody.appendChild(tr);
  tbl.appendChild(tbody);
  tc.appendChild(tbl);
  eqDiv.appendChild(tc);
}

function renderCostDonut(plan) {
  const donut = document.getElementById('cost-donut');
  if (!donut) return;
  donut.innerHTML = '';
  const segs = [
    { label: '材料费', value: plan.materialsCost, color: '#2563EB' },
    { label: '人工费', value: plan.laborCost, color: '#F59E0B' },
    { label: '设计费', value: plan.designCost, color: '#10B981' },
    { label: '管理/其他', value: plan.managementCost + plan.otherCost, color: '#94A3B8' }
  ];
  appendDonut(donut, segs, plan.totalCost);
}

function renderCostText(plan) {
  const total = document.getElementById('plan-total');
  const final = document.getElementById('plan-final');
  if (total) total.textContent = '¥' + plan.totalCost.toLocaleString();
  if (final) final.textContent = '¥' + plan.finalCost.toLocaleString();
}

function renderTimeline(plan) {
  const timeline = document.getElementById('plan-timeline');
  if (!timeline) return;
  timeline.innerHTML = plan.timeline.map(t => '<div class="timeline-step"><div class="timeline-step__dot">' + t.step + '</div><div class="timeline-step__name">' + escapeHtml(t.name) + '</div><div class="timeline-step__days">' + t.days + '天</div></div>').join('');
  const note = timeline.parentNode.querySelector('p');
  if (note) note.innerHTML = '预计总工期 <strong>' + plan.timeline.reduce((s, t) => s + t.days, 0) + '个工作日</strong>';
}

function appendDonut(container, segs, total) {
  const circ = 2 * Math.PI * 70;
  let offset = 0;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('width', '200');
  svg.setAttribute('height', '200');
  segs.forEach(seg => {
    const pct = seg.value / Math.max(total, 1);
    const dash = pct * circ;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', '100'); c.setAttribute('cy', '100'); c.setAttribute('r', '70');
    c.setAttribute('fill', 'none'); c.setAttribute('stroke', seg.color); c.setAttribute('stroke-width', '30');
    c.setAttribute('stroke-dasharray', dash + ' ' + circ);
    c.setAttribute('stroke-dashoffset', -offset);
    c.setAttribute('transform', 'rotate(-90 100 100)');
    svg.appendChild(c);
    offset += dash;
  });
  const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  txt.setAttribute('x', '100'); txt.setAttribute('y', '96'); txt.setAttribute('text-anchor', 'middle');
  txt.setAttribute('font-size', '14'); txt.setAttribute('font-weight', '700'); txt.setAttribute('fill', '#1E293B');
  txt.textContent = '¥' + (total / 10000).toFixed(1) + '万';
  svg.appendChild(txt);
  container.appendChild(svg);
  const legend = document.createElement('div');
  legend.className = 'donut-legend';
  legend.innerHTML = segs.map(s => '<span><i style="background:' + s.color + '"></i>' + s.label + ' ' + Math.round(s.value / Math.max(total, 1) * 100) + '%</span>').join('');
  container.appendChild(legend);
}

function renderPlanEmptyState() {
  const container = document.querySelector('#plan-items')?.parentNode || document.querySelector('.container');
  if (!container) return;
  clearDynamicPlan();
  const empty = document.createElement('div');
  empty.className = 'flow-empty-state';
  empty.dataset.dynamic = 'true';
  empty.innerHTML = '<h3>请先上传照片完成空间测量</h3><p>方案页会根据深度图、3D结构和适老化关键信息自动生成个性化改造方案。</p><a href="#/upload" class="btn btn--primary">去上传测量</a>';
  container.insertBefore(empty, container.firstElementChild?.nextSibling || container.firstChild);
}

function clearDynamicPlan() {
  document.querySelectorAll('[data-dynamic="true"]').forEach(el => el.remove());
  const planItems = document.getElementById('plan-items');
  if (planItems) Array.from(planItems.querySelectorAll('.accordion__item')).forEach(el => el.remove());
  const eq = document.getElementById('plan-equipment');
  if (eq) Array.from(eq.querySelectorAll('.table-container')).forEach(el => el.remove());
}

function zoneNameForIssue(type) {
  return ({
    '过道过窄': '公共通道',
    '门槛高差': '房间连接节点',
    '卫浴布局不佳': '卫生间',
    '墙体承重待核验': '卫生间/过道墙面',
    '缺少扶手': '卫生间/过道',
    '家具摆放障碍': '客厅',
    '照明不足': '过道/起居室'
  })[type] || '全屋';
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

window.unmount_plan = function () {};
