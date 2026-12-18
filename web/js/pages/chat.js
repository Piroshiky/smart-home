/* 方案答疑页：基于当前流程数据的规则问答（不调用大模型） */
(function () {
  const STORAGE_KEY = 'kuaida-chat-v1';
  let replyTimer = null;
  let sending = false;
  let messages = [];

  function loadMessages() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return null;
      return data.filter((m) => m && (m.role === 'user' || m.role === 'ai') && typeof m.text === 'string').slice(-40);
    } catch (err) {
      return null;
    }
  }
  function saveMessages() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch (err) { /* ignore quota */ }
  }

  function currentPlan() {
    if (!PL.spatial || !PL.spatial.issues || !PL.spatial.issues.length) return null;
    return PL.plan || Rules.buildPlan(PL.spatial, PL.settings, PL.dimensions);
  }

  function welcomeText() {
    if (!PL.spatial) {
      return '你好，我是规则问答助手（不调用 AI 模型）。当前还没有空间评估数据。请先到“上传与测量”页选择示例照片或上传照片，填写尺寸并开始规则评估；完成后我可以围绕问题清单、改造方案和预算回答问题。';
    }
    const dims = PL.dimensions || {};
    const count = (PL.spatial.issues || []).length;
    return '你好，已读取当前流程数据：房间 ' + (dims.width || '—') + ' × ' + (dims.depth || '—') + ' m（约 ' + (PL.spatial.area || '—') + ' m²），规则评估给出 ' + count + ' 项提示问题，补贴条件为 ' + Subsidy.settingsLabel(PL.settings) + '。你可以问我补贴后自付、优先改造项、费用构成、3D 户型说明等。';
  }

  function answerQuestion(raw) {
    const q = String(raw || '').trim();
    const text = q.toLowerCase();
    const has = (words) => words.some((w) => text.indexOf(w) >= 0);
    const plan = currentPlan();

    if (has(['你好', '您好', 'hi', 'hello'])) {
      return '你好。我会根据当前上传与测量页的数据回答；如果还没评估，请先去上传页完成一次规则评估。';
    }
    if (has(['谢谢', '感谢', '明白', '知道了'])) {
      return '不客气。所有结果都是规则估算或演示示例，实际改造与补贴请以现场复核和当地审核为准。';
    }
    if (has(['3d', '三维', '户型', '模型', '平面图'])) {
      return '3D 户型页使用预置的三套示例户型模板（两室一厅、两室两厅、一室一厅），用于展示平面图转 3D 的效果，与当前上传的评估数据相互独立。上传 2D 户型图只用于并排对照，不会自动生成新的三维模型。';
    }
    if (has(['照片', '识别', 'ai', '深度', '图像', '真实'])) {
      return '当前版本不调用真实 AI 或深度估计模型。照片只用于计算明暗与边缘特征的示意图；房间类型、尺寸、面积由你填写，问题项由通行宽度、高差、净空、照度等规则公式生成，属于校赛演示。';
    }
    if (has(['数据', '隐私', '服务器', '上传', '保存', '清除', 'localstorage'])) {
      return '不会上传服务器。照片、尺寸、问题、方案和预算只保存在当前浏览器的 localStorage 中；在上传页可以一键清空流程数据，在政策页可以重置对话。';
    }

    if (!plan) {
      if (has(['补贴', '政策', '申请', '条件', '年龄'])) {
        const rule = Subsidy.getRule(PL.settings.city);
        return '当前还没有空间评估，但可以先看条件估算：' + Subsidy.settingsLabel(PL.settings) + '，所属城市示例规则为 ' + ((rule && rule.note) || '—') + ' 可以在“政策查询”页按总费用计算补贴。';
      }
      return '当前还没有空间评估数据。请先到“上传与测量”页选择示例照片或上传照片，填写房间宽、深、层高并点击“开始规则评估”，之后我才能结合问题清单、方案和预算回答。';
    }

    const budget = PL.budget || Rules.buildBudget(plan);
    const settings = plan.settings || PL.settings;

    if (has(['补贴', '政策', '申请', '比例', '条件', '年龄'])) {
      return '按当前条件（' + Subsidy.settingsLabel(settings) + '）的示例规则，总费用 ' + Utils.formatCurrency(budget.total) + ' 预计补贴 ' + Utils.formatCurrency(budget.subsidyAmount) + '，预计自付 ' + Utils.formatCurrency(budget.selfPay) + '。' + ((budget.subsidy && budget.subsidy.ruleNote) || '') + ' 政策页可以查看演示条目与更多地区规则，实际以当地审核为准。';
    }
    if (has(['预算', '报价', '费用', '钱', '自付', '付款', '总价', '多少'])) {
      return '当前方案总费用 ' + Utils.formatCurrency(budget.total) + '，其中项目施工（含材料）' + Utils.formatCurrency(plan.itemsTotal) + '、人工费 ' + Utils.formatCurrency(plan.laborCost) + '、设计服务费 ' + Utils.formatCurrency(plan.designCost) + '、项目管理费 ' + Utils.formatCurrency(plan.managementCost) + '、预备费 ' + Utils.formatCurrency(plan.otherCost) + '。按示例规则预计补贴 ' + Utils.formatCurrency(budget.subsidyAmount) + '，预计自付 ' + Utils.formatCurrency(budget.selfPay) + '。可在“预算报价”页查看明细与付款节点。';
    }
    if (has(['先改', '优先', '顺序', '先做', '哪一项', '从哪'])) {
      const sorted = plan.issues.slice().sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]));
      const top = sorted.slice(0, 3).map((it, i) => (i + 1) + '. [' + (it.severityLabel || it.severity) + '] ' + it.title + '（' + it.area + '）：' + it.fixName + '，约 ' + Utils.formatCurrency(it.estimatedCost)).join('\n');
      return '建议优先处理高风险项，再处理中低风险项。当前排在前面的项目：\n' + top;
    }
    if (has(['问题', '风险', '隐患', '哪里', '缺陷', '检查'])) {
      const list = plan.issues.map((it, i) => (i + 1) + '. [' + (it.severityLabel || it.severity) + '] ' + it.title + '（' + (it.area || '') + '）：实测/估算 ' + (it.measured || '—') + '，参考 ' + (it.standard || '—')).join('\n');
      return '规则评估共识别 ' + plan.issues.length + ' 项提示：\n' + list + '\n如需更细说明，可以继续问其中某一项。';
    }
    if (has(['方案', '改造', '怎么改', '建议', '清单', '做什么'])) {
      const zones = plan.zones.map((z) => z.name + '：' + z.items.map((it) => it.title).join('、') + '（小计 ' + Utils.formatCurrency(z.subtotal) + '）').join('\n');
      return '当前改造方案按区域汇总：\n' + zones + '\n共计 ' + Utils.formatCurrency(plan.totalCost) + '，施工周期约 ' + plan.timeline.reduce((s, t) => s + t.days, 0) + ' 天（示例工期）。可在“改造方案”页查看完整清单并导出摘要。';
    }

    const issueKeywords = ['扶手', '门槛', '高差', '过道', '照明', '灯光', '净空', '承重', '墙体', '防滑', '淋浴'];
    const hit = issueKeywords.find((k) => text.indexOf(k) >= 0);
    if (hit) {
      const matched = plan.issues.filter((it) => (it.title + it.fixName + (it.spec || '') + (it.area || '')).indexOf(hit) >= 0);
      if (matched.length) {
        return matched.map((it) => '[' + (it.severityLabel || it.severity) + '] ' + it.title + '（' + it.area + '）：实测/估算 ' + (it.measured || '—') + '，参考标准 ' + (it.standard || '—') + '。建议改造：' + it.fixName + '，示例费用 ' + Utils.formatCurrency(it.estimatedCost) + '。' + (it.spec || '')).join('\n');
      }
      return '当前规则评估的问题清单里没有直接匹配“' + hit + '”的项目；可以问我“主要问题有哪些”查看全部提示。';
    }

    if (has(['房间', '尺寸', '面积', '多大'])) {
      const m = PL.spatial.metrics || {};
      return '当前房间按你填写的尺寸为 ' + (PL.dimensions.width || '—') + ' × ' + (PL.dimensions.depth || '—') + ' × ' + (PL.dimensions.height || '—') + ' m，面积约 ' + (PL.spatial.area || '—') + ' m²。规则估算过道宽 ' + (m.corridorWidth != null ? m.corridorWidth.toFixed(2) + ' m' : '—') + '、卫浴净空 ' + (m.bathroomClearance != null ? m.bathroomClearance.toFixed(2) + ' m' : '—') + '。';
    }
    return '我可以基于当前数据回答这些问题：补贴后自付多少、主要问题与优先级、方案里改了什么、某一项改造费用、3D 户型怎么用、照片如何评估。你也可以直接问“主要问题有哪些”或“先改哪一项”。';
  }

  function renderMessages(list) {
    list.innerHTML = messages.map((m) => {
      const role = m.role === 'user' ? '你' : '规则助手';
      return '<div class="chat-msg chat-msg--' + (m.role === 'user' ? 'user' : 'ai') + '">' +
        '<span class="chat-msg__role">' + role + '</span>' +
        '<div class="chat-msg__bubble">' + Utils.escapeHtml(m.text).replace(/\n/g, '<br>') + '</div>' +
      '</div>';
    }).join('');
    list.scrollTop = list.scrollHeight;
  }

  function renderContext() {
    const el = Utils.$('#chat-context-list');
    const plan = PL.plan;
    const spatial = PL.spatial;
    const rows = [];
    rows.push(['评估状态', spatial ? '已完成（规则估算）' : '尚未评估']);
    if (spatial) {
      rows.push(['房间尺寸', (PL.dimensions.width || '—') + ' × ' + (PL.dimensions.depth || '—') + ' m']);
      rows.push(['使用面积', (spatial.area != null ? spatial.area + ' m²' : '—')]);
      rows.push(['问题数量', ((spatial.issues || []).length) + ' 项']);
    }
    rows.push(['补贴条件', Subsidy.settingsLabel(PL.settings)]);
    if (plan) {
      rows.push(['方案总费用', Utils.formatCurrency(plan.totalCost || 0)]);
      rows.push(['预计补贴', Utils.formatCurrency(plan.subsidyEstimate || 0)]);
      rows.push(['预计自付', Utils.formatCurrency(plan.selfPay || 0)]);
    }
    el.innerHTML = rows.map((r) => '<div><dt>' + Utils.escapeHtml(r[0]) + '</dt><dd>' + Utils.escapeHtml(r[1]) + '</dd></div>').join('');
  }

  window.mount_chat = function () {
    PL.renderProgress('pipeline-progress');
    const $ = Utils.$;
    const messagesEl = $('#chat-messages');
    const form = $('#chat-form');
    const input = $('#chat-input');
    const sendBtn = $('#chat-send');
    const quickEl = $('#chat-quick');
    const resetBtn = $('#chat-reset');

    renderContext();

    const stored = loadMessages();
    messages = stored && stored.length ? stored : [{ role: 'ai', text: welcomeText() }];
    if (!stored || !stored.length) saveMessages();
    renderMessages(messagesEl);

    const chips = ['补贴后要付多少？', '主要问题有哪些？', '先改哪一项？', '3D 户型怎么用？'];
    quickEl.innerHTML = chips.map((c) => '<button type="button" class="chat-chip" data-chip="' + Utils.escapeHtml(c) + '">' + Utils.escapeHtml(c) + '</button>').join('');

    const appendAndReply = (text) => {
      const value = String(text || '').trim();
      if (!value || sending) return;
      sending = true;
      sendBtn.disabled = true;
      messages.push({ role: 'user', text: value });
      saveMessages();
      renderMessages(messagesEl);
      replyTimer = setTimeout(() => {
        replyTimer = null;
        messages.push({ role: 'ai', text: answerQuestion(value) });
        saveMessages();
        renderMessages(messagesEl);
        sending = false;
        sendBtn.disabled = false;
        input.focus();
      }, 320);
    };

    const onSubmit = (e) => {
      e.preventDefault();
      appendAndReply(input.value);
      input.value = '';
    };
    form.addEventListener('submit', onSubmit);

    const onKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit ? form.requestSubmit() : onSubmit(new Event('submit', { cancelable: true }));
      }
    };
    input.addEventListener('keydown', onKeyDown);

    const onQuickClick = (e) => {
      const chip = e.target.closest('[data-chip]');
      if (chip) appendAndReply(chip.dataset.chip);
    };
    quickEl.addEventListener('click', onQuickClick);

    const onReset = () => {
      if (replyTimer) { clearTimeout(replyTimer); replyTimer = null; }
      sending = false;
      sendBtn.disabled = false;
      messages = [{ role: 'ai', text: welcomeText() }];
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
      saveMessages();
      renderMessages(messagesEl);
      showToast('对话已重置');
    };
    resetBtn.addEventListener('click', onReset);
  };

  window.unmount_chat = function () {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    sending = false;
  };
})();
