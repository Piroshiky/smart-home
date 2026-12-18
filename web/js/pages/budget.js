/* 预算报价页：与方案共用明细与补贴，支持导出与复制摘要 */
(function () {
  function renderBudgetChart(container, breakdown, total) {
    const sum = breakdown.reduce((s, b) => s + (b.value || 0), 0) || 1;
    const r = 54;
    const C = 2 * Math.PI * r;
    let offset = 0;
    const circles = breakdown.map((b) => {
      const len = ((b.value || 0) / sum) * C;
      const circle = '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + b.color + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 80 80)"></circle>';
      offset += len;
      return circle;
    }).join('');
    const legend = breakdown.map((b) => (
      '<div class="cost-row"><span><i class="legend-swatch" style="background:' + b.color + '"></i> ' + Utils.escapeHtml(b.label) + '</span><span>' + Utils.formatCurrency(b.value || 0) + '</span></div>'
    )).join('');
    container.innerHTML =
      '<div class="donut-wrap">' +
        '<svg viewBox="0 0 160 160" role="img" aria-label="预算构成环形图">' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="#E7E2D7" stroke-width="18"></circle>' +
          circles +
          '<text x="80" y="72" text-anchor="middle" font-size="10" fill="#5C6B66">总费用</text>' +
          '<text x="80" y="92" text-anchor="middle" font-size="15" font-weight="700" fill="#17313A">' + Utils.formatCurrency(total || 0) + '</text>' +
        '</svg>' +
        '<div class="donut-legend">' + legend + '</div>' +
      '</div>';
  }

  window.mount_budget = function () {
    PL.renderProgress('pipeline-progress');
    const actions = Utils.$('#budget-actions');
    const empty = Utils.$('#budget-empty');
    const content = Utils.$('#budget-content');
    const plan = PL.plan;

    if (!plan || !plan.zones || !plan.zones.length) {
      actions.innerHTML = '';
      empty.hidden = false;
      content.hidden = true;
      empty.innerHTML =
        '<div class="empty-state">' +
          '<h2>还没有可报价的方案</h2>' +
          '<p>预算报价与改造方案共用同一份明细。请先完成空间评估并生成改造方案。</p>' +
          '<a class="btn btn--primary" href="#/upload">去上传与测量</a>' +
        '</div>';
      return;
    }

    const budget = PL.budget || Rules.buildBudget(plan);
    if (!PL.budget) PL.setData('budget', budget);

    empty.hidden = true;
    content.hidden = false;

    actions.innerHTML =
      '<button type="button" class="btn btn--secondary btn--sm" id="budget-export-json">导出项目 JSON</button>' +
      '<button type="button" class="btn btn--secondary btn--sm" id="budget-copy-summary">复制摘要</button>' +
      '<button type="button" class="btn btn--primary btn--sm" id="budget-print">打印 / 存为 PDF</button>';

    Utils.$('#budget-export-json', actions).addEventListener('click', () => { Export.downloadJSON(); });
    Utils.$('#budget-copy-summary', actions).addEventListener('click', () => { Export.copySummary(); });
    Utils.$('#budget-print', actions).addEventListener('click', () => { Export.print(); });

    const settings = budget.settings || plan.settings;
    Utils.$('#quote-summary').innerHTML =
      '<div class="quote-card quote-card--total">' +
        '<p class="quote-card__label">改造总费用</p>' +
        '<p class="quote-card__amount">' + Utils.formatCurrency(budget.total) + '</p>' +
        '<p class="quote-card__note">方案编号 ' + Utils.escapeHtml(budget.planId || '—') + ' · ' + Utils.escapeHtml(Subsidy.settingsLabel(settings)) + '</p>' +
      '</div>' +
      '<div class="quote-card quote-card--subsidy">' +
        '<p class="quote-card__label">预计补贴（示例规则）</p>' +
        '<p class="quote-card__amount">− ' + Utils.formatCurrency(budget.subsidyAmount) + '</p>' +
        '<p class="quote-card__note">' + Utils.escapeHtml((budget.subsidy && budget.subsidy.ruleNote) || '') + '</p>' +
      '</div>' +
      '<div class="quote-card quote-card--selfpay">' +
        '<p class="quote-card__label">预计自付</p>' +
        '<p class="quote-card__amount">' + Utils.formatCurrency(budget.selfPay) + '</p>' +
        '<p class="quote-card__note">补贴以当地审核结果为准</p>' +
      '</div>';

    Utils.$('#budget-basis').textContent = Subsidy.settingsLabel(settings) + ' · 示例测算';

    let zoneRows = '';
    (budget.zones || []).forEach((zone) => {
      zoneRows += '<tr class="zone-row"><td>' + Utils.escapeHtml(zone.name) + '（' + zone.items.length + ' 项）</td><td class="r">小计</td><td class="r">' + Utils.formatCurrency(zone.subtotal || 0) + '</td></tr>';
      zone.items.forEach((it) => {
        zoneRows += '<tr><td>' + Utils.escapeHtml(it.name) + '：' + Utils.escapeHtml(it.title || '') + '</td><td class="r">1 项</td><td class="r">' + Utils.formatCurrency(it.subtotal || it.unitPrice || 0) + '</td></tr>';
      });
    });
    const bd = budget.breakdown || [];
    const itemSum = (budget.zones || []).reduce((s, z) => s + (z.subtotal || 0), 0);
    const feeRows = bd.filter((b) => b.key !== 'items').map((b) => {
      const label = b.key === 'labor' ? '人工费' : (b.key === 'design' ? '设计服务费' : (b.key === 'management' ? '项目管理费' : '预备费'));
      return '<tr><td>' + label + '</td><td class="r">—</td><td class="r">' + Utils.formatCurrency(b.value || 0) + '</td></tr>';
    }).join('');
    Utils.$('#budget-table').innerHTML =
      '<table class="data-table">' +
        '<thead><tr><th>项目</th><th class="r">数量</th><th class="r">金额</th></tr></thead>' +
        '<tbody>' +
          zoneRows +
          '<tr class="total-row"><td>项目施工小计</td><td class="r"></td><td class="r">' + Utils.formatCurrency(itemSum) + '</td></tr>' +
          feeRows +
          '<tr class="total-row"><td>合计</td><td class="r"></td><td class="r">' + Utils.formatCurrency(budget.total) + '</td></tr>' +
          '<tr class="sub-row"><td>预计补贴（示例规则）</td><td class="r"></td><td class="r">− ' + Utils.formatCurrency(budget.subsidyAmount) + '</td></tr>' +
          '<tr class="total-row"><td>预计自付</td><td class="r"></td><td class="r">' + Utils.formatCurrency(budget.selfPay) + '</td></tr>' +
        '</tbody>' +
      '</table>';

    renderBudgetChart(Utils.$('#budget-chart'), budget.breakdown || [], budget.total || 0);

    const maxRef = Math.max(budget.marketAvg || 0, budget.total || 0, 1);
    const userPct = Math.min(100, Math.round((budget.total / maxRef) * 100));
    const refPct = Math.min(100, Math.round((budget.marketAvg / maxRef) * 100));
    Utils.$('#budget-market').innerHTML =
      '<div class="market-compare">' +
        '<p class="muted">当前方案估算价</p>' +
        '<div class="market-bar"><i style="width:' + userPct + '%"></i></div>' +
        '<p class="market-price">' + Utils.formatCurrency(budget.total) + '</p>' +
        '<p class="muted">同类改造市场参考价（演示假设为方案价的 1.28 倍）</p>' +
        '<div class="market-bar market-bar--ref"><i style="width:' + refPct + '%"></i></div>' +
        '<p class="market-price">' + Utils.formatCurrency(budget.marketAvg) + '</p>' +
        '<p class="form-hint">参考价仅用于演示对比，不代表真实市场报价。</p>' +
      '</div>';

    Utils.$('#budget-payment').innerHTML = (budget.payments || []).map((p) => (
      '<div class="payment-row">' +
        '<div><div class="payment-row__name">' + Utils.escapeHtml(p.name) + '</div><div class="payment-row__meta">' + Utils.escapeHtml(p.note || '') + ' · 约 ' + Math.round((p.ratio || 0) * 100) + '%</div></div>' +
        '<span class="payment-row__amount">' + Utils.formatCurrency(p.amount || 0) + '</span>' +
      '</div>'
    )).join('');
  };

  window.unmount_budget = function () {};
})();
