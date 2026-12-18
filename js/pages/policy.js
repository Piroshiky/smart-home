/* === Policy Query Page JS === */

window.mount_policy = function () {
  const MD = window.MockData;
  let currentProvince = '浙江省';
  let currentCity = '杭州市';
  let currentFilter = 'all';

  // Populate province select
  const provinceSelect = document.getElementById('policy-province');
  const citySelect = document.getElementById('policy-city');

  if (provinceSelect) {
    Object.keys(MD.citiesByProvince).forEach(prov => {
      const opt = createEl('option', { value: prov, textContent: prov });
      if (prov === currentProvince) opt.selected = true;
      provinceSelect.appendChild(opt);
    });

    provinceSelect.addEventListener('change', function () {
      currentProvince = this.value;
      updateCities();
      renderPolicies();
    });
  }

  function updateCities() {
    if (!citySelect) return;
    citySelect.innerHTML = '';
    const cities = MD.citiesByProvince[currentProvince] || [];
    cities.forEach(city => {
      const opt = createEl('option', { value: city, textContent: city });
      if (city === cities[0]) { opt.selected = true; currentCity = city; }
      citySelect.appendChild(opt);
    });
  }

  if (citySelect) {
    updateCities();
    citySelect.addEventListener('change', function () {
      currentCity = this.value;
      renderPolicies();
    });
  }

  // Filter tabs
  document.querySelectorAll('#policy-filter-tabs .tab').forEach(tab => {
    tab.addEventListener('click', function () {
      document.querySelectorAll('#policy-filter-tabs .tab').forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.dataset.filter;
      renderPolicies();
    });
  });

  // Render policy cards
  function renderPolicies() {
    const grid = document.getElementById('policy-grid');
    grid.innerHTML = '';

    let filtered = MD.policies.filter(p => p.region === currentProvince && p.city === currentCity);
    if (currentFilter !== 'all') {
      filtered = filtered.filter(p => p.type === currentFilter);
    }

    if (filtered.length === 0) {
      grid.innerHTML = '<p class="text-center text-muted" style="grid-column:1/-1;padding:var(--space-12)">该地区暂无匹配政策</p>';
      return;
    }

    filtered.forEach(policy => {
      const typeClass = 'policy-card--' + policy.type;
      const card = createEl('div', { className: 'policy-card ' + typeClass });

      const tags = createEl('div', { className: 'policy-card__tags' });
      policy.tags.forEach(tag => {
        tags.appendChild(createEl('span', { className: 'badge badge--primary', textContent: tag }));
      });

      const title = createEl('h4', { className: 'policy-card__title', textContent: policy.title });
      const meta = createEl('div', { className: 'policy-card__meta' },
        createEl('span', {}, '发布机构: ' + policy.authority),
        createEl('span', {}, '有效期: ' + policy.effectiveDate + ' ~ ' + policy.expiryDate)
      );

      card.appendChild(tags);
      card.appendChild(title);
      card.appendChild(meta);

      if (policy.subsidyAmount && policy.subsidyAmount !== '—') {
        const subsidy = createEl('div', { className: 'policy-card__subsidy', textContent: policy.subsidyAmount });
        card.appendChild(subsidy);
      }

      card.addEventListener('click', () => {
        showModal(policy.title, policy.fullText);
      });

      grid.appendChild(card);
    });
  }

  // Subsidy calculator
  function updateCalculator() {
    const age = document.getElementById('calc-age').value;
    const house = document.getElementById('calc-house').value;
    const scope = document.getElementById('calc-scope').value;

    const baseAmount = { '局部改造': 8000, '整体改造': 20000 };
    const ageMultiplier = { '60-69岁': 1.0, '70-79岁': 1.3, '80岁以上': 1.6 };
    const houseMultiplier = { '商品房': 1.0, '经济适用房': 1.2, '公房': 1.5 };

    const base = baseAmount[scope];
    const min = Math.round(base * ageMultiplier[age] * houseMultiplier[house] * 0.8);
    const max = Math.round(base * ageMultiplier[age] * houseMultiplier[house]);

    document.getElementById('calc-amount').textContent = formatCurrency(min) + ' - ' + formatCurrency(max);
  }

  document.getElementById('calc-age').addEventListener('change', updateCalculator);
  document.getElementById('calc-house').addEventListener('change', updateCalculator);
  document.getElementById('calc-scope').addEventListener('change', updateCalculator);
  updateCalculator();

  // Application process timeline
  const processTimeline = document.getElementById('process-timeline');
  if (processTimeline) {
    MD.applicationSteps.forEach(step => {
      const stepEl = createEl('div', { className: 'process-step' },
        createEl('div', { className: 'process-step__num', textContent: String(step.step) }),
        createEl('div', { className: 'process-step__name', textContent: step.name }),
        createEl('div', { className: 'process-step__desc', textContent: step.desc })
      );
      processTimeline.appendChild(stepEl);
    });
  }

  // FAQ accordion
  const faqList = document.getElementById('faq-list');
  if (faqList) {
    MD.faqs.forEach(faq => {
      const item = createEl('div', { className: 'accordion__item' });
      const trigger = createEl('button', { className: 'accordion__trigger' },
        createEl('span', {}, faq.q),
        createEl('span', { className: 'accordion__arrow' }, '▾')
      );
      const content = createEl('div', { className: 'accordion__content' });
      const inner = createEl('div', { className: 'accordion__content-inner' },
        createEl('p', { style: { color: 'var(--color-text-secondary)', lineHeight: '1.7' } }, faq.a)
      );
      content.appendChild(inner);
      item.appendChild(trigger);
      item.appendChild(content);

      trigger.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        item.classList.toggle('open');
        if (item.classList.contains('open')) {
          content.style.maxHeight = inner.scrollHeight + 'px';
        } else {
          content.style.maxHeight = '0';
        }
      });

      faqList.appendChild(item);
    });
  }

  // Initial render
  renderPolicies();
};

window.unmount_policy = function () {};
