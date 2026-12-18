/* 政策查询页：合并展示全国+属地政策，补贴测算与项目条件共用示例规则 */
(function () {
  window.mount_policy = function () {
    PL.renderProgress('pipeline-progress');

    const $ = Utils.$;
    const $$ = Utils.$$;
    const provinceSel = $('#policy-province');
    const citySel = $('#policy-city');
    const grid = $('#policy-grid');
    const countTitle = $('#policy-count-title');
    const regionLabel = $('#policy-region-label');
    const ageSel = $('#calc-age');
    const houseSel = $('#calc-house');
    const scopeSel = $('#calc-scope');
    const costInput = $('#calc-cost');
    const calcResult = $('#calc-result');
    const calcNote = $('#calc-rule-note');
    const applyBtn = $('#calc-apply');
    const filterTabs = $$('.filter-tab');
    const processEl = $('#process-timeline');
    const faqEl = $('#faq-list');

    let state = {
      province: PL.settings.province || '浙江省',
      city: PL.settings.city || '杭州市',
      filter: 'all'
    };
    const provinces = Object.keys(MockData.citiesByProvince);
    if (provinces.indexOf(state.province) < 0) state.province = '浙江省';
    const provCities = MockData.citiesByProvince[state.province] || [];
    if (provCities.indexOf(state.city) < 0) state.city = provCities[0] || '杭州市';

    // 初始化省份、城市下拉
    provinceSel.innerHTML = provinces.map((p) => '<option value="' + Utils.escapeHtml(p) + '">' + Utils.escapeHtml(p) + '</option>').join('');
    provinceSel.value = state.province;

    const fillCities = (province, preferred) => {
      const list = MockData.citiesByProvince[province] || [];
      citySel.innerHTML = list.map((c) => '<option value="' + Utils.escapeHtml(c) + '">' + Utils.escapeHtml(c) + '</option>').join('');
      const pick = list.indexOf(preferred) >= 0 ? preferred : (list[0] || '');
      citySel.value = pick;
      state.city = pick;
    };
    fillCities(state.province, state.city);

    const currentPolicies = () => {
      const national = MockData.policies.filter((p) => p.city === '全国');
      const local = MockData.policies.filter((p) => p.city === state.city);
      const merged = local.concat(national);
      return merged.filter((p) => state.filter === 'all' || p.type === state.filter);
    };

    const renderPolicies = () => {
      const list = currentPolicies();
      const typeLabel = (t) => (MockData.policyTypes[t] && MockData.policyTypes[t].label) || t;
      const badgeClass = (t) => (MockData.policyTypes[t] && MockData.policyTypes[t].badgeClass) || 'badge--outline';
      countTitle.textContent = '政策条目（' + list.length + ' 条）';
      regionLabel.textContent = state.province + ' · ' + state.city + '（含全国通用条目）';
      if (!list.length) {
        grid.innerHTML = '<div class="empty-state"><h3>没有符合条件的条目</h3><p>当前筛选下暂无演示政策，请切换类型或地区。</p></div>';
        return;
      }
      grid.innerHTML = list.map((p) => (
        '<article class="policy-card policy-card--' + Utils.escapeHtml(p.type) + '" data-policy-id="' + Utils.escapeHtml(p.id) + '" tabindex="0" role="button">' +
          '<div class="policy-card__tags">' +
            '<span class="badge ' + badgeClass(p.type) + '">' + Utils.escapeHtml(typeLabel(p.type)) + '</span>' +
            (p.tags || []).map((t) => '<span class="badge badge--outline">' + Utils.escapeHtml(t) + '</span>').join('') +
          '</div>' +
          '<h3>' + Utils.escapeHtml(p.title) + '</h3>' +
          '<p class="policy-card__meta">' + Utils.escapeHtml(p.authority || '') + ' · 发布 ' + Utils.escapeHtml(p.publishDate || '—') + ' · 施行 ' + Utils.escapeHtml(p.effectiveDate || '—') + '</p>' +
          '<p class="policy-card__summary">' + Utils.escapeHtml(p.summary || '') + '</p>' +
        '</article>'
      )).join('');
    };

    const openPolicy = (id) => {
      const p = MockData.policies.find((item) => item.id === id);
      if (!p) return;
      const html =
        '<p class="muted">' + Utils.escapeHtml(p.authority || '') + ' · 发布 ' + Utils.escapeHtml(p.publishDate || '—') + ' · 施行 ' + Utils.escapeHtml(p.effectiveDate || '—') + '</p>' +
        '<p>' + Utils.escapeHtml(p.summary || '') + '</p>' +
        (p.fullText || '');
      Utils.openModal(p.title, html);
    };

    grid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-policy-id]');
      if (card) openPolicy(card.dataset.policyId);
    });
    grid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('[data-policy-id]');
      if (card) { e.preventDefault(); openPolicy(card.dataset.policyId); }
    });

    const updateCalc = () => {
      const rule = Subsidy.getRule(state.city);
      const cost = Math.max(0, Number(costInput.value) || 0);
      const settings = {
        province: state.province,
        city: state.city,
        ageGroup: ageSel.value,
        houseType: houseSel.value,
        scope: scopeSel.value
      };
      const est = Subsidy.estimate(cost, settings);
      calcResult.innerHTML =
        '<p class="calc-result__label">预计可补贴（示例规则，' + Utils.escapeHtml(state.city) + '）</p>' +
        '<p class="calc-result__amount">' + Utils.formatCurrency(est.amount) + '</p>' +
        '<div class="calc-result__row"><span>改造总费用</span><b>' + Utils.formatCurrency(cost) + '</b></div>' +
        '<div class="calc-result__row"><span>综合补贴比例</span><b>' + Math.round((est.rate || 0) * 100) + '%（基准 ' + Math.round((est.baseRatio || 0) * 100) + '%）</b></div>' +
        '<div class="calc-result__row"><span>封顶金额</span><b>' + Utils.formatCurrency(est.cap || 0) + '</b></div>' +
        '<div class="calc-result__row"><span>预计自付</span><b>' + Utils.formatCurrency(est.selfPay) + '</b></div>';
      calcNote.textContent = (rule && rule.note ? rule.note : '当前城市示例规则') + ' ' + (est.ruleNote || '');
    };

    const syncCalcFromStore = () => {
      ageSel.value = PL.settings.ageGroup === '80+' ? '80+' : '60-79';
      houseSel.value = PL.settings.houseType === '公房' ? '公房' : '商品房';
      scopeSel.value = PL.settings.scope === '整体' ? '整体' : '局部';
      costInput.value = PL.plan && PL.plan.totalCost ? PL.plan.totalCost : (Number(costInput.value) || 20000);
      updateCalc();
    };

    const onProvinceChange = () => {
      state.province = provinceSel.value;
      fillCities(state.province, PL.settings.province === state.province ? PL.settings.city : '');
      renderPolicies();
      updateCalc();
    };
    const onCityChange = () => {
      state.city = citySel.value;
      renderPolicies();
      updateCalc();
    };
    provinceSel.addEventListener('change', onProvinceChange);
    citySel.addEventListener('change', onCityChange);

    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.filter = tab.dataset.filter || 'all';
        filterTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        renderPolicies();
      });
    });

    [ageSel, houseSel, scopeSel, costInput].forEach((el) => el.addEventListener('input', updateCalc));
    [ageSel, houseSel, scopeSel].forEach((el) => el.addEventListener('change', updateCalc));

    applyBtn.addEventListener('click', () => {
      const settings = {
        province: state.province,
        city: state.city,
        ageGroup: ageSel.value,
        houseType: houseSel.value,
        scope: scopeSel.value
      };
      PL.setSettings(settings);
      showToast('已应用补贴条件，方案与预算将在进入对应页面时按新条件计算');
    });

    // 申请流程
    processEl.innerHTML = (MockData.applicationSteps || []).map((step) => (
      '<li>' +
        '<div>' +
          '<p class="timeline__name">' + Utils.escapeHtml(step.name) + '</p>' +
          '<p class="timeline__desc">' + Utils.escapeHtml(step.desc || '') + '</p>' +
        '</div>' +
        '<span class="timeline__days">示例</span>' +
      '</li>'
    )).join('');

    // FAQ
    faqEl.innerHTML = (MockData.faqs || []).map((f) => (
      '<details class="faq">' +
        '<summary>' + Utils.escapeHtml(f.q) + '</summary>' +
        '<div class="faq-body">' + Utils.escapeHtml(f.a) + '</div>' +
      '</details>'
    )).join('');

    syncCalcFromStore();
    renderPolicies();
  };

  window.unmount_policy = function () {};
})();
