/* === AI Chat Page JS ===
 * Contextual assistant based on the latest Pipeline analysis. */

window.mount_chat = function () {
  const PL = window.Pipeline;
  const messagesContainer = document.getElementById('chat-messages');
  const quickRepliesContainer = document.getElementById('chat-quick');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.getElementById('chat-send');

  PL.renderProgress('pipeline-progress');
  updateContextCard();
  initChat();

  function initChat() {
    addMessage('ai', buildWelcomeMessage());
    buildQuickReplies().forEach(reply => {
      const chip = createEl('button', {
        className: 'chat-quick-chip',
        textContent: reply,
        onClick: () => sendMessage(reply)
      });
      quickRepliesContainer.appendChild(chip);
    });
  }

  function buildWelcomeMessage() {
    const dims = PL.dimensions;
    const issues = PL.spatial?.issues || [];
    if (!dims || issues.length === 0) {
      return '您好，我是快搭适老化改造助手小安。请先上传房间照片完成空间测量，我就能结合深度图、3D结构和适老化标准，为您生成专属改造建议。';
    }
    const topIssues = issues.slice(0, 3).map(i => i.area + '的' + i.type).join('、');
    return '您好，我已读取本次上传照片的分析结果：空间约 <strong>' + dims.area.toFixed(2) + 'm²</strong>，尺寸为 <strong>' + dims.width + '×' + dims.depth + '×' + dims.height + 'm</strong>。当前识别到 <strong>' + issues.length + '</strong> 个适老化问题，优先关注 ' + escapeHtml(topIssues) + '。您可以继续补充老人身体情况、预算范围或改造偏好，我会把这些需求合并进方案。';
  }

  function buildQuickReplies() {
    const issues = PL.spatial?.issues || [];
    if (issues.length === 0) return ['我该先上传什么照片？', '适老化改造看哪些指标？', '怎么生成报价？'];
    return ['按风险排序说明', '生成全屋改造建议', '预算控制在2万元内', '老人行动不便怎么改'];
  }

  function addMessage(type, text) {
    const now = new Date();
    const time = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    const msg = createEl('div', { className: 'chat-msg chat-msg--' + type });
    const avatar = createEl('div', { className: 'chat-msg__avatar', textContent: type === 'ai' ? '小安' : '我' });
    const bubble = createEl('div', { className: 'chat-msg__bubble', innerHTML: text });
    const timeEl = createEl('div', { className: 'chat-msg__time', textContent: time });
    msg.appendChild(avatar);
    const wrapper = createEl('div');
    wrapper.appendChild(bubble);
    wrapper.appendChild(timeEl);
    msg.appendChild(wrapper);
    messagesContainer.appendChild(msg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return msg;
  }

  function showTyping() {
    const typing = createEl('div', { className: 'chat-msg chat-msg--ai' });
    const avatar = createEl('div', { className: 'chat-msg__avatar', textContent: '小安' });
    const dots = createEl('div', { className: 'chat-msg__bubble' });
    const typingDots = createEl('div', { className: 'chat-typing' });
    for (let i = 0; i < 3; i++) typingDots.appendChild(createEl('span'));
    dots.appendChild(typingDots);
    typing.appendChild(avatar);
    typing.appendChild(dots);
    messagesContainer.appendChild(typing);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return typing;
  }

  function getAIResponse(userInput) {
    const input = userInput.toLowerCase();
    const dims = PL.dimensions;
    const issues = PL.spatial?.issues || [];
    const plan = PL.plan;
    const budget = PL.budget;

    if (!dims || issues.length === 0) {
      return '目前还没有空间分析结果。建议先到“上传测量”页面上传客厅、卫生间、过道等照片；系统会先生成深度图和3D模型，再提取过道宽度、门槛高差、卫浴布局、墙体承重条件和家具摆放等关键信息。';
    }

    if (includesAny(input, ['风险', '排序', '问题', '隐患'])) {
      return '本次识别的风险优先级如下：<br>' + issues.map((i, idx) =>
        (idx + 1) + '. <strong>' + escapeHtml(i.area) + ' · ' + escapeHtml(i.type) + '</strong>（' + severityName(i.severity) + '）：' +
        escapeHtml(i.measuredValue) + '，标准参考 ' + escapeHtml(i.standardValue) + '。建议措施：' + escapeHtml(i.fix) + '。'
      ).join('<br>');
    }

    if (includesAny(input, ['预算', '报价', '钱', '费用', '2万', '20000'])) {
      const total = budget?.totalCost || plan?.totalCost;
      const selfPay = budget?.selfPay || plan?.finalCost;
      if (total) {
        return '按当前方案估算，总报价约 <strong>' + formatCurrency(total) + '</strong>，补贴后自付约 <strong>' + formatCurrency(selfPay) + '</strong>。如果要控制在2万元内，建议优先保留门槛处理、卫浴无障碍、防滑和扶手，把智能设备与局部柜体优化放到第二阶段。';
      }
      const rough = issues.reduce((s, i) => s + (i.estimatedCost || 0), 0);
      return '根据已识别问题，直接改造项目粗估约 <strong>' + formatCurrency(rough) + '</strong>，生成“改造方案”后会自动叠加人工、设计、管理和补贴估算，形成完整报价。';
    }

    if (includesAny(input, ['全屋', '方案', '建议', '怎么改', '行动不便', '老人'])) {
      const high = issues.filter(i => i.severity === 'high');
      const medium = issues.filter(i => i.severity === 'medium');
      return '建议采用“安全刚需优先”的全屋策略：<br>' +
        '1. 先处理高风险项：' + (high.map(i => escapeHtml(i.fix)).join('、') || '暂无高风险项') + '。<br>' +
        '2. 再处理支撑与照护项：' + (medium.map(i => escapeHtml(i.fix)).join('、') || '按老人行动能力配置扶手和照明') + '。<br>' +
        '3. 结合老人习惯预留护理空间，特别是卫生间、床边到卫生间路径和客厅主要通道。当前空间尺寸为 ' + dims.width + '×' + dims.depth + 'm，方案页会把这些问题自动转成点位和材料清单。';
    }

    if (includesAny(input, ['扶手', '墙体', '承重'])) {
      const wall = issues.find(i => i.type.includes('墙体') || i.fix.includes('扶手'));
      return wall
        ? '关于扶手和墙体：系统识别结果为 <strong>' + escapeHtml(wall.measuredValue) + '</strong>。' + escapeHtml(wall.detail) + '施工前应复核墙体基层，优先固定在可靠构造层，必要时做加固后再安装扶手。'
        : '当前没有明显墙体承重风险，但扶手仍建议按老人行动路线布置，并在卫生间、过道、床边这些起身和转身点优先安装。';
    }

    return '我会基于当前上传案例回答：房间约 ' + dims.area.toFixed(2) + 'm²，已识别 ' + issues.length + ' 个适老化问题。您可以问我“风险排序”“预算怎么压缩”“卫生间怎么改”“扶手安装在哪里”等，我会直接引用本次测量结果。';
  }

  function sendMessage(text) {
    if (!text || !text.trim()) return;
    text = text.trim();
    quickRepliesContainer.innerHTML = '';
    addMessage('user', escapeHtml(text));
    const typing = showTyping();
    setTimeout(() => {
      typing.remove();
      addMessage('ai', getAIResponse(text));
    }, 600 + Math.random() * 500);
    chatInput.value = '';
    chatInput.style.height = 'auto';
  }

  chatSendBtn.addEventListener('click', () => sendMessage(chatInput.value));
  chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(this.value);
    }
  });
  chatInput.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 120) + 'px';
  });

  function updateContextCard() {
    const dims = PL.dimensions;
    const issues = PL.spatial?.issues || [];
    const typeEl = document.querySelector('.chat-context__room-type');
    const areaEl = document.querySelector('.chat-context__area');
    const dimsEl = document.querySelector('.chat-context__dims');
    const confEl = document.querySelector('.chat-context__confidence');
    const note = document.querySelector('.chat-context p');
    if (!dims) {
      if (typeEl) typeEl.textContent = '暂无测量数据';
      if (areaEl) areaEl.textContent = '--';
      if (dimsEl) dimsEl.textContent = '请先上传照片';
      if (confEl) confEl.textContent = '等待AI识别';
      if (note) note.textContent = '上传照片后，我会结合深度图、3D模型和适老化规范提供建议。';
      return;
    }
    if (typeEl) typeEl.textContent = '客厅 / 居家空间';
    if (areaEl) areaEl.textContent = dims.area.toFixed(2) + ' m²';
    if (dimsEl) dimsEl.textContent = dims.width + 'm × ' + dims.depth + 'm × ' + dims.height + 'm';
    if (confEl) confEl.textContent = 'AI识别置信度 ' + Math.round((PL.depth?.confidence || 0.93) * 100) + '% · 问题 ' + issues.length + ' 项';
    if (note) note.textContent = 'AI助手会结合本次空间数据、识别问题、国家适老化标准和您的主观需求生成建议。';
  }

  function includesAny(input, words) {
    return words.some(w => input.includes(w));
  }

  function severityName(severity) {
    return ({ high: '高风险', medium: '中风险', low: '低风险' })[severity] || '待评估';
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s]);
  }

  window._chatSendHandler = sendMessage;
};

window.unmount_chat = function () {
  window._chatSendHandler = null;
};
