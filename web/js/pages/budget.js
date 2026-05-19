/* === Budget & Quotation Page JS ===
 * Builds quotation only from Pipeline.plan. */

window.mount_budget = function () {
  const PL = window.Pipeline;
  PL.renderProgress('pipeline-progress');
  PL.goTo(5);

  if (!PL.plan) {
    renderBudgetEmptyState();
    return;
  }

  const budget = buildBudget(PL.plan);
  PL.setData('budget', budget);
  renderBudget(budget);
};

function buildBudget(plan) {
  const areaItems = plan.zones.map(z => ({
    area: z.name,
    items: z.items.map(i => ({
      name: i.name,
      spec: i.spec,
      qty: i.quantity || 1,
      price: i.unitPrice,
      subtotal: i.subtotal,
      priority: i.priority
    })),
    subtotal: z.totalCost
  }));

  const itemsTotal = areaItems.reduce((s, area) => s + area.subtotal, 0);
  const totalCost = plan.totalCost || (itemsTotal + plan.laborCost + plan.designCost + plan.managementCost + plan.otherCost);
  const subsidyEstimate = plan.subsidyEstimate || Math.min(Math.round(totalCost * 0.5), 20000);
  const selfPay = totalCost - subsidyEstimate;
  const marketAvg = plan.marketAvgCost || Math.round(totalCost * 1.28);

  return {
    id: 'BUDGET-' + plan.planId,
    generatedDate: new Date().toLocaleString('zh-CN'),
    sourcePlanId: plan.planId,
    areaItems,
    itemsTotal,
    totalCost,
    subsidyEstimate,
    selfPay,
    marketAvg,
    savings: marketAvg - totalCost,
    savingsPercent: Math.max(0, Math.round((marketAvg - totalCost) / Math.max(marketAvg, 1) * 100)),
    materialsCost: plan.materialsCost,
    laborCost: plan.laborCost,
    designCost: plan.designCost,
    managementCost: plan.managementCost,
    otherCost: plan.otherCost,
    paymentSchedule: [
      { phase: '签约', percent: 30, amount: Math.round(totalCost * 0.3), status: 'pending' },
      { phase: '材料进场', percent: 40, amount: Math.round(totalCost * 0.4), status: 'pending' },
      { phase: '验收合格', percent: 30, amount: totalCost - Math.round(totalCost * 0.3) - Math.round(totalCost * 0.4), status: 'pending' }
    ]
  };
}

function renderBudget(budget) {
  clearBudgetDynamic();
  document.getElementById('quote-total').textContent = formatCurrency(budget.totalCost);
  document.getElementById('quote-subsidy').textContent = '-' + formatCurrency(budget.subsidyEstimate);
  document.getElementById('quote-selfpay').textContent = formatCurrency(budget.selfPay);

  const tabs = document.getElementById('budget-tabs');
  const desc = document.getElementById('budget-tier-desc');
  if (tabs) tabs.style.display = 'none';
  if (desc) desc.textContent = '基于当前照片识别问题、改造方案和杭州适老化补贴规则生成的个性化报价';

  renderTable(budget);
  renderBudgetDonut(budget);
  renderMarketComparison(budget);
  renderPayment(budget);
  renderBudgetComparison(budget);
}

function renderTable(budget) {
  const tableDiv = document.getElementById('budget-table');
  if (!tableDiv) return;
  const tc = document.createElement('div');
  tc.className = 'table-container';
  tc.dataset.dynamic = 'true';
  const tbl = document.createElement('table');
  tbl.className = 'table';
  tbl.innerHTML = '<thead><tr><th>序号</th><th>区域</th><th>项目名称</th><th>规格型号</th><th>数量</th><th>单价</th><th>小计</th></tr></thead>';
  const tbody = document.createElement('tbody');
  let seq = 0;

  budget.areaItems.forEach(area => {
    const ar = document.createElement('tr');
    ar.innerHTML = '<td colspan="7" style="background:#F8FAFC;font-weight:700;cursor:pointer">' +
      escapeHtml(area.area) + ' · 小计 ' + formatCurrency(area.subtotal) + ' <span style="float:right">▾</span></td>';
    tbody.appendChild(ar);
    const rows = [];
    area.items.forEach(item => {
      seq++;
      const r = document.createElement('tr');
      r.innerHTML = '<td>' + seq + '</td><td>' + escapeHtml(area.area) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(item.spec) + '</td><td>' + item.qty + '</td><td>' + formatCurrency(item.price) + '</td><td>' + formatCurrency(item.subtotal) + '</td>';
      rows.push(r);
      tbody.appendChild(r);
    });
    ar.addEventListener('click', () => {
      rows.forEach(r => r.style.display = r.style.display === 'none' ? '' : 'none');
      const arrow = ar.querySelector('span:last-child');
      if (arrow) arrow.textContent = rows[0] && rows[0].style.display === 'none' ? '▸' : '▾';
    });
  });

  const feeRows = [
    ['项目施工与人工费', budget.laborCost],
    ['方案设计与现场复核费', budget.designCost],
    ['项目管理费', budget.managementCost],
    ['辅材、运输及其他', budget.otherCost]
  ];
  feeRows.forEach(([name, amount]) => {
    const r = document.createElement('tr');
    r.innerHTML = '<td></td><td>综合费用</td><td>' + name + '</td><td>按方案规模测算</td><td>1</td><td>' + formatCurrency(amount) + '</td><td>' + formatCurrency(amount) + '</td>';
    tbody.appendChild(r);
  });

  const tr = document.createElement('tr');
  tr.className = 'table__total';
  tr.innerHTML = '<td colspan="6" style="text-align:right">报价合计</td><td>' + formatCurrency(budget.totalCost) + '</td>';
  tbody.appendChild(tr);
  tbl.appendChild(tbody);
  tc.appendChild(tbl);
  tableDiv.appendChild(tc);
}

function renderBudgetDonut(budget) {
  const donutContainer = document.getElementById('budget-donut-chart');
  if (!donutContainer) return;
  donutContainer.innerHTML = '';
  const segs = [
    { label: '材料费', value: budget.materialsCost, color: '#2563EB' },
    { label: '人工费', value: budget.laborCost, color: '#F59E0B' },
    { label: '设计费', value: budget.designCost, color: '#10B981' },
    { label: '管理费', value: budget.managementCost, color: '#8B5CF6' },
    { label: '其他', value: budget.otherCost, color: '#94A3B8' }
  ];
  appendDonut(donutContainer, segs, budget.totalCost);
}

function renderMarketComparison(budget) {
  const marketBar = document.querySelector('.bar-fill--market span');
  if (marketBar) marketBar.textContent = formatCurrency(budget.marketAvg);
  const ourBar = document.querySelector('.bar-fill--ours');
  if (ourBar) {
    ourBar.style.width = Math.round(budget.totalCost / Math.max(budget.marketAvg, 1) * 100) + '%';
    const span = ourBar.querySelector('span');
    if (span) span.textContent = formatCurrency(budget.totalCost);
  }
  const savingsEl = document.querySelector('.budget-savings strong');
  if (savingsEl) savingsEl.textContent = budget.savingsPercent + '%';
}

function renderPayment(budget) {
  budget.paymentSchedule.forEach((p, i) => {
    const el = document.getElementById('pay-' + (i + 1));
    if (el) el.textContent = formatCurrency(p.amount);
  });
}

function renderBudgetComparison(budget) {
  const body = document.getElementById('budget-comp-body');
  if (!body) return;
  body.innerHTML = '';
  budget.areaItems.forEach(area => {
    const userBudget = Math.round(area.subtotal * 1.15);
    const diff = userBudget - area.subtotal;
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>' + escapeHtml(area.area) + '</td><td>' + formatCurrency(userBudget) + '</td><td>' + formatCurrency(area.subtotal) + '</td><td class="text-success">节省 ' + formatCurrency(diff) + '</td>';
    body.appendChild(tr);
  });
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
  txt.setAttribute('x', '100'); txt.setAttribute('y', '95'); txt.setAttribute('text-anchor', 'middle');
  txt.setAttribute('fill', '#1E293B'); txt.setAttribute('font-size', '14'); txt.setAttribute('font-weight', '700');
  txt.textContent = '¥' + (total / 10000).toFixed(2) + '万';
  svg.appendChild(txt);
  container.appendChild(svg);

  const legend = document.createElement('div');
  legend.className = 'donut-legend';
  legend.innerHTML = segs.map(s => '<span><i style="background:' + s.color + '"></i>' + s.label + ' ' + Math.round(s.value / Math.max(total, 1) * 100) + '%</span>').join('');
  container.appendChild(legend);
}

function renderBudgetEmptyState() {
  const container = document.querySelector('#budget-table')?.parentNode || document.querySelector('.container');
  if (!container) return;
  clearBudgetDynamic();
  const empty = document.createElement('div');
  empty.className = 'flow-empty-state';
  empty.dataset.dynamic = 'true';
  empty.innerHTML = '<h3>请先生成改造方案</h3><p>报价会根据方案中的改造项目、材料费、人工费和补贴估算自动生成。</p><a href="#/upload" class="btn btn--primary">从上传测量开始</a>';
  container.insertBefore(empty, container.firstChild);
}

function clearBudgetDynamic() {
  document.querySelectorAll('[data-dynamic="true"]').forEach(el => el.remove());
  const table = document.getElementById('budget-table');
  if (table) Array.from(table.querySelectorAll('.table-container')).forEach(el => el.remove());
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s]);
}

window.unmount_budget = function () {};
