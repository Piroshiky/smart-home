/* 改造方案页：由问题清单生成方案，统一费用与补贴口径 */
(function () {
  function renderDonut(container, breakdown, total) {
    const sum = breakdown.reduce((s, b) => s + (b.value || 0), 0) || 1;
    const r = 54;
    const C = 2 * Math.PI * r;
    let offset = 0;
    let startFrac = 0;
    const circles = breakdown.map((b) => {
      const frac = (b.value || 0) / sum;
      const len = frac * C;
      const circle = '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + b.color + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 80 80)"></circle>';
      offset += len;
      startFrac += frac;
      return circle;
    }).join('');
    const legend = breakdown.map((b) => (
      '<div class="cost-row"><span><i class="legend-swatch" style="background:' + b.color + '"></i> ' + Utils.escapeHtml(b.label) + '</span><span>' + Utils.formatCurrency(b.value || 0) + '</span></div>'
    )).join('');
    container.innerHTML =
      '<div class="donut-wrap">' +
        '<svg viewBox="0 0 160 160" role="img" aria-label="费用构成环形图">' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="#E7E2D7" stroke-width="18"></circle>' +
          circles +
          '<text x="80" y="72" text-anchor="middle" font-size="10" fill="#5C6B66">总费用</text>' +
          '<text x="80" y="92" text-anchor="middle" font-size="15" font-weight="700" fill="#17313A">' + Utils.formatCurrency(total || 0) + '</text>' +
        '</svg>' +
        '<div class="donut-legend">' + legend + '</div>' +
      '</div>';
  }

  function priorityColor(p) {
    return p === 'high' ? '#B42318' : (p === 'medium' ? '#B7791F' : '#1F5E4D');
  }
  function priorityFill(p) {
    return p === 'high' ? '#F7E3E0' : (p === 'medium' ? '#F8EEDC' : '#E7F0EC');
  }

  function renderDiagram(container, plan) {
    const zones = plan.zones || [];
    const cols = zones.length <= 1 ? 1 : 2;
    const rows = Math.max(1, Math.ceil(zones.length / cols));
    const pad = 18;
    const top = 50;
    const W = 420, H = 300;
    const cellW = (W - pad * (cols + 1)) / cols;
    const cellH = (H - top - pad * (rows + 1)) / rows;

    let blocks = '';
    zones.forEach((zone, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = pad + col * (cellW + pad);
      const y = top + pad + row * (cellH + pad);
      const topPriority = zone.items.reduce((best, it) => {
        const rank = { high: 0, medium: 1, low: 2 };
        return rank[it.priority] < rank[best] ? it.priority : best;
      }, 'low');
      const stroke = priorityColor(topPriority);
      const fill = priorityFill(topPriority);
      const label = zone.name.length > 6 ? zone.name.slice(0, 6) + '…' : zone.name;
      const cx = x + cellW / 2;
      const cy = y + cellH / 2;
      blocks +=
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + cellW.toFixed(1) + '" height="' + cellH.toFixed(1) + '" rx="4" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"></rect>' +
        '<text x="' + cx.toFixed(1) + '" y="' + (cy - 4).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#17313A">' + Utils.escapeHtml(label) + '</text>' +
        '<text x="' + cx.toFixed(1) + '" y="' + (cy + 14).toFixed(1) + '" text-anchor="middle" font-size="10" fill="#5C6B66">' + zone.items.length + ' 项改造</text>';
    });

    container.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="改造区域示意">' +
        '<defs><pattern id="plan-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#E7E2D7" stroke-width="0.6"></path></pattern></defs>' +
        '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#F7F5F0"></rect>' +
        '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#plan-grid)"></rect>' +
        '<text x="' + pad + '" y="24" font-size="11" font-weight="600" fill="#17313A">改造项分布示意（房间内分区）</text>' +
        '<text x="' + pad + '" y="40" font-size="9.5" fill="#5C6B66">仅示意问题分布，不代表现场测绘户型</text>' +
        blocks +
      '</svg>' +
      '<div class="plan-diagram__legend">' +
        '<span class="legend-item"><i class="legend-swatch" style="background:#B42318"></i>高风险</span>' +
        '<span class="legend-item"><i class="legend-swatch" style="background:#B7791F"></i>中风险</span>' +
        '<span class="legend-item"><i class="legend-swatch" style="background:#1F5E4D"></i>低风险</span>' +
      '</div>';
  }

  window.mount_plan = function () {
    PL.renderProgress('pipeline-progress');
    const actions = Utils.$('#plan-actions');
    const empty = Utils.$('#plan-empty');
    const content = Utils.$('#plan-content');
    const spatial = PL.spatial;

    if (!spatial || !spatial.issues || !spatial.issues.length) {
      actions.innerHTML = '';
      empty.hidden = false;
      content.hidden = true;
      empty.innerHTML =
        '<div class="empty-state">' +
          '<h2>还没有可用的空间评估</h2>' +
          '<p>改造方案由上传与测量页生成的问题清单自动推算。请先完成一次规则评估。</p>' +
          '<a class="btn btn--primary" href="#/upload">去上传与测量</a>' +
        '</div>';
      return;
    }

    const plan = PL.plan || Rules.buildPlan(spatial, PL.settings, PL.dimensions);
    if (!PL.plan) PL.setData('plan', plan);

    empty.hidden = true;
    content.hidden = false;

    actions.innerHTML =
      '<button type="button" class="btn btn--secondary btn--sm" id="plan-export-json">导出项目 JSON</button>' +
      '<button type="button" class="btn btn--secondary btn--sm" id="plan-copy-summary">复制摘要</button>' +
      '<button type="button" class="btn btn--primary btn--sm" id="plan-print">打印 / 存为 PDF</button>';

    Utils.$('#plan-export-json', actions).addEventListener('click', () => { Export.downloadJSON(); });
    Utils.$('#plan-copy-summary', actions).addEventListener('click', () => { Export.copySummary(); });
    Utils.$('#plan-print', actions).addEventListener('click', () => { Export.print(); });

    const issueCounts = plan.issueCounts || { total: plan.issues.length, high: 0, medium: 0, low: 0 };
    const dims = plan.dims || PL.dimensions || {};
    Utils.$('#plan-title').textContent = '适老化改造方案 · ' + plan.planId;
    Utils.$('#plan-meta').textContent =
      '生成日期 ' + Utils.formatDate(plan.createdAt) + ' · 条件：' + Subsidy.settingsLabel(plan.settings);

    Utils.$('#plan-score').innerHTML =
      '<span class="score__num">' + plan.score + '</span>' +
      '<span class="score__label">改造优先级得分</span>' +
      '<span class="score__note">' + Utils.escapeHtml(plan.scoreLabel || '') + '</span>';

    Utils.$('#plan-metrics').innerHTML = [
      ['问题总数', issueCounts.total + ' 项'],
      ['高风险', issueCounts.high + ' 项'],
      ['中/低风险', (issueCounts.medium + issueCounts.low) + ' 项'],
      ['房间尺寸', (dims.width != null ? dims.width + ' × ' + dims.depth + ' m' : '—')],
      ['使用面积', (plan.area != null ? plan.area + ' m²' : '—')],
      ['补贴条件', (plan.settings && plan.settings.city) || '—']
    ].map((row) => '<div><dt>' + Utils.escapeHtml(row[0]) + '</dt><dd>' + Utils.escapeHtml(row[1]) + '</dd></div>').join('');

    Utils.$('#plan-room-note').textContent = (PL.photo && PL.photo.source === 'sample')
      ? '当前改造区域为卫生间示例，按问题所在区域示意'
      : '当前改造区域依据所填尺寸与规则评估结果示意';
    renderDiagram(Utils.$('#plan-diagram'), plan);

    Utils.$('#plan-issue-summary').innerHTML = plan.issues.map((issue) => {
      const cls = Utils.severityClass[issue.severity] || 'low';
      return (
        '<div class="issue-row">' +
          '<div class="issue-row__head">' +
            '<span class="badge badge--' + cls + '">' + Utils.escapeHtml(issue.severityLabel || '') + '</span>' +
            '<span class="issue-row__title">' + Utils.escapeHtml(issue.title) + '</span>' +
          '</div>' +
          '<p class="issue-row__spec">' + Utils.escapeHtml(issue.area || '') + ' · ' + Utils.escapeHtml(issue.fixName || '') + ' · 参考 ' + Utils.formatCurrency(issue.estimatedCost || 0) + '</p>' +
          '<div class="issue-row__numbers">' +
            '<span>实测/估算 <b>' + Utils.escapeHtml(issue.measured || '—') + '</b></span>' +
            '<span>参考标准 <b>' + Utils.escapeHtml(issue.standard || '—') + '</b></span>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    Utils.$('#plan-items').innerHTML = (plan.zones || []).map((zone) => {
      const items = zone.items.map((it) => {
        const cls = Utils.severityClass[it.priority] || 'low';
        return (
          '<div class="plan-item">' +
            '<div>' +
              '<p class="plan-item__name">' + Utils.escapeHtml(it.name) + '</p>' +
              '<p class="plan-item__spec">' + Utils.escapeHtml(it.spec || '') + ' · ' + Utils.escapeHtml(it.title || '') + '</p>' +
            '</div>' +
            '<span class="badge badge--' + cls + '">' + Utils.escapeHtml(it.priorityLabel || '') + '</span>' +
            '<span class="plan-item__price">' + Utils.formatCurrency(it.subtotal || it.unitPrice || 0) + '</span>' +
          '</div>'
        );
      }).join('');
      return (
        '<div class="zone-group">' +
          '<div class="zone-group__head">' +
            '<span class="zone-group__name">' + Utils.escapeHtml(zone.name) + '</span>' +
            '<span class="zone-group__sum">小计 ' + Utils.formatCurrency(zone.subtotal || 0) + '</span>' +
          '</div>' +
          '<div class="zone-group__body">' + items + '</div>' +
        '</div>'
      );
    }).join('');

    renderDonut(Utils.$('#plan-cost-chart'), plan.breakdown || [], plan.totalCost || 0);

    Utils.$('#plan-subsidy-basis').textContent = Subsidy.settingsLabel(plan.settings) + ' · 示例估算';
    const costRows = [
      ['项目施工（含材料）', plan.itemsTotal],
      ['人工费', plan.laborCost],
      ['设计服务费', plan.designCost],
      ['项目管理费', plan.managementCost],
      ['预备费', plan.otherCost]
    ].map((r) => '<div class="cost-row"><span>' + Utils.escapeHtml(r[0]) + '</span><span>' + Utils.formatCurrency(r[1] || 0) + '</span></div>').join('');
    Utils.$('#plan-cost-summary').innerHTML =
      costRows +
      '<div class="cost-row cost-row--total"><span>改造总费用</span><span>' + Utils.formatCurrency(plan.totalCost || 0) + '</span></div>' +
      '<div class="cost-row cost-row--subsidy"><span>预计补贴（示例规则）</span><span>− ' + Utils.formatCurrency(plan.subsidyEstimate || 0) + '</span></div>' +
      '<div class="cost-row cost-row--selfpay"><span>预计自付</span><span>' + Utils.formatCurrency(plan.selfPay || 0) + '</span></div>' +
      '<p class="form-hint">' + Utils.escapeHtml((plan.subsidy && plan.subsidy.ruleNote) || '补贴按示例规则估算，以当地审核为准。') + '</p>';

    const totalDays = (plan.timeline || []).reduce((s, t) => s + (t.days || 0), 0);
    Utils.$('#plan-timeline-note').textContent = '共约 ' + totalDays + ' 天（示例工期）';
    Utils.$('#plan-timeline').innerHTML = (plan.timeline || []).map((t) => (
      '<li>' +
        '<div>' +
          '<p class="timeline__name">' + Utils.escapeHtml(t.name) + '</p>' +
          '<p class="timeline__desc">' + Utils.escapeHtml(t.desc || '') + '</p>' +
        '</div>' +
        '<span class="timeline__days">约 ' + (t.days || 0) + ' 天</span>' +
      '</li>'
    )).join('');
  };

  window.unmount_plan = function () {};
})();
