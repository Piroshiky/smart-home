/* === All Mock Data for the Application === */
window.MockData = {

  // ==== Room Measurement Data ====
  room: {
    roomId: 'RM-2024-001',
    roomType: '客厅',
    captureDate: '2024-06-15 14:30',
    dimensions: { width: 4.2, depth: 5.4, height: 2.8, area: 22.68 },
    confidence: 0.97,
    detectedFeatures: [
      { type: 'door', count: 2, positions: ['东墙', '南墙'] },
      { type: 'window', count: 1, positions: ['北墙'] },
      { type: 'furniture', count: 3, items: ['沙发', '茶几', '电视柜'] }
    ],
    depthQuality: 'excellent',
    images: { original: 'assets/images/room_sample.png', depthMap: 'assets/images/room_sample_depth_prior_style.png' }
  },

  // ==== Pain Points ====
  painPoints: [
    { icon: '⚠', title: '跌倒风险', desc: '65岁以上老人中，每年有1/3发生跌倒，其中超过50%发生在家中。', stat: '1/3' },
    { icon: '🚿', title: '浴室隐患', desc: '家庭意外伤害中，约45%发生在卫生间，湿滑地面是主要风险因素。', stat: '45%' },
    { icon: '🚪', title: '空间障碍', desc: '80%以上的老旧住宅存在门槛过高、通道狭窄等通行障碍问题。', stat: '80%' }
  ],

  // ==== Homepage Stats ====
  stats: [
    { label: '空间测量精度', value: 98, suffix: '%', icon: '🎯' },
    { label: '服务覆盖城市', value: 50, suffix: '+', icon: '📍' },
    { label: '已服务家庭', value: 10000, suffix: '+', icon: '👥' },
    { label: '平均节约成本', value: 30, suffix: '%', icon: '💰' }
  ],

  // ==== Features ====
  features: [
    { icon: '📷', title: 'AI深度估计', desc: '基于Prior Depth Anything算法，手机拍照即可实时生成高精度深度图，精确还原房间三维空间。' },
    { icon: '🧊', title: '3D空间重建', desc: '自动生成可交互的3D房间模型，支持旋转、缩放、测量标注，直观查看空间结构。' },
    { icon: '🤖', title: '智能方案推荐', desc: 'AI大模型结合适老化标准规范，根据用户需求自动生成个性化改造方案。' },
    { icon: '📊', title: '精准成本估算', desc: '智能计算材料费、人工费、设计费等分项成本，提供透明详细的预算报价。' },
    { icon: '📋', title: '政策智能匹配', desc: '内置全国适老化改造补贴政策库，自动匹配用户所在地区的最新补贴标准。' },
    { icon: '📄', title: '一键生成报告', desc: '自动生成专业改造方案报告，包含平面图、材料清单、费用明细和施工计划。' }
  ],

  // ==== Renovation Plan ====
  plan: {
    planId: 'PL-2024-001',
    generatedDate: '2024-06-15 15:45',
    overallScore: 92,
    zones: [
      {
        id: 'zone-bathroom', name: '卫生间', priority: 'high', color: '#EF4444', area: 4.5,
        items: [
          { name: '地面防滑处理', spec: '600x600mm防滑地砖 摩擦系数≥0.6', quantity: 1, unitPrice: 3500, subtotal: 3500, priority: 'high', desc: '铺设专业防滑地砖，摩擦系数达0.6以上，有效防止老人滑倒。' },
          { name: 'L型扶手安装', spec: '304不锈钢 L型扶手 承重150kg', quantity: 2, unitPrice: 600, subtotal: 1200, priority: 'high', desc: '在马桶旁和淋浴区安装不锈钢L型扶手，方便老人起身和站立。' },
          { name: '折叠淋浴椅', spec: '铝合金折叠淋浴椅 承重200kg', quantity: 1, unitPrice: 1200, subtotal: 1200, priority: 'medium', desc: '安装可折叠淋浴椅，方便老人坐姿洗浴。' },
          { name: '无高差淋浴区', spec: '无障碍淋浴房改造', quantity: 1, unitPrice: 8000, subtotal: 8000, priority: 'high', desc: '拆除原有挡水条，改为无高差设计，方便轮椅进出。' }
        ]
      },
      {
        id: 'zone-kitchen', name: '厨房', priority: 'medium', color: '#F97316', area: 6.8,
        items: [
          { name: '操作台高度调整', spec: '定制降低操作台 高度80cm', quantity: 1, unitPrice: 5000, subtotal: 5000, priority: 'medium', desc: '降低操作台高度至80cm，使老人可以坐着操作。' },
          { name: '感应水龙头', spec: '红外感应水龙头', quantity: 1, unitPrice: 800, subtotal: 800, priority: 'low', desc: '红外感应开关，减少老人操作难度。' }
        ]
      },
      {
        id: 'zone-livingroom', name: '客厅', priority: 'low', color: '#3B82F6', area: 22.68,
        items: [
          { name: '智能照明系统', spec: '人体感应LED灯', quantity: 3, unitPrice: 350, subtotal: 1050, priority: 'low', desc: '人体感应LED灯，夜间自动亮起，防止老人摸黑行走。' },
          { name: '地面平整处理', spec: '地面找平及防滑涂层', quantity: 1, unitPrice: 4500, subtotal: 4500, priority: 'medium', desc: '地面找平处理，消除高低差，增加防滑涂层。' }
        ]
      },
      {
        id: 'zone-bedroom', name: '卧室', priority: 'medium', color: '#8B5CF6', area: 15.0,
        items: [
          { name: '床边扶手', spec: '可折叠床边扶手 承重120kg', quantity: 1, unitPrice: 800, subtotal: 800, priority: 'medium', desc: '安装可折叠床边扶手，辅助老人上下床。' },
          { name: '智能夜灯', spec: '光感+人体感应夜灯', quantity: 2, unitPrice: 150, subtotal: 300, priority: 'low', desc: '在通往卫生间的路径安装感应夜灯。' }
        ]
      }
    ],
    materialsCost: 11350,
    laborCost: 10800,
    designCost: 4500,
    managementCost: 2000,
    otherCost: 1800,
    totalCost: 30450,
    subsidyEstimate: 12000,
    finalCost: 18450,
    marketAvgCost: 39000,
    timeline: [
      { step: 1, name: '方案确认', days: 1 },
      { step: 2, name: '材料采购', days: 3 },
      { step: 3, name: '施工准备', days: 1 },
      { step: 4, name: '改造施工', days: 7 },
      { step: 5, name: '验收交付', days: 1 }
    ],
    beforeImage: 'assets/images/before-renovation.jpg',
    afterImage: 'assets/images/after-renovation.jpg'
  },

  // ==== Budget / Quotation Plans (3 tiers) ====
  budgetPlans: {
    economy: {
      id: 'BUDGET-ECO',
      name: '经济型',
      desc: '满足基础安全需求，适合预算有限的家庭',
      targetUser: '预算敏感型家庭',
      totalCost: 18450,
      subsidy: 8000,
      selfPay: 10450,
      marketAvg: 25000,
      savings: 6550,
      savingsPercent: 26,
      materialsCost: 7000,
      laborCost: 6500,
      designCost: 2000,
      managementCost: 1200,
      otherCost: 750,
      items: [
        { area: '卫生间', items: [
          { name: '地面防滑处理', spec: '经济型防滑地砖 600x600mm', qty: 1, price: 2000, subtotal: 2000 },
          { name: 'L型扶手', spec: '304不锈钢 承重120kg', qty: 1, price: 500, subtotal: 500 },
          { name: '淋浴椅', spec: '固定式淋浴椅', qty: 1, price: 800, subtotal: 800 }
        ], subtotal: 3300 },
        { area: '厨房', items: [
          { name: '感应水龙头', spec: '基础款红外感应', qty: 1, price: 600, subtotal: 600 }
        ], subtotal: 600 },
        { area: '客厅', items: [
          { name: '地面平整', spec: '局部找平+防滑涂层', qty: 1, price: 2500, subtotal: 2500 }
        ], subtotal: 2500 },
        { area: '卧室', items: [
          { name: '床边扶手', spec: '固定式床边扶手', qty: 1, price: 500, subtotal: 500 }
        ], subtotal: 500 }
      ],
      paymentSchedule: [
        { phase: '签约', percent: 30, amount: 5535, status: 'paid' },
        { phase: '材料进场', percent: 40, amount: 7380, status: 'pending' },
        { phase: '验收合格', percent: 30, amount: 5535, status: 'pending' }
      ],
      brands: {
        '防滑地砖': [
          { name: '马可波罗', model: 'MKB-600A', price: 120, warranty: '5年', recommended: true },
          { name: '东鹏', model: 'DP-FH01', price: 95, warranty: '3年', recommended: false }
        ],
        '扶手': [
          { name: '九牧', model: 'JM-FS304', price: 500, warranty: '10年', recommended: true },
          { name: '恒洁', model: 'HJ-FS201', price: 380, warranty: '5年', recommended: false }
        ]
      }
    },
    standard: {
      id: 'BUDGET-STD',
      name: '标准型',
      desc: '推荐方案，性价比最优，覆盖全面',
      targetUser: '大多数家庭',
      totalCost: 30450,
      subsidy: 12000,
      selfPay: 18450,
      marketAvg: 39000,
      savings: 8550,
      savingsPercent: 22,
      materialsCost: 11350,
      laborCost: 10800,
      designCost: 4500,
      managementCost: 2000,
      otherCost: 1800,
      items: [
        { area: '卫生间', items: [
          { name: '地面防滑处理', spec: '600x600mm防滑地砖 摩擦系数≥0.6', qty: 1, price: 3500, subtotal: 3500 },
          { name: 'L型扶手安装', spec: '304不锈钢 承重150kg', qty: 2, price: 600, subtotal: 1200 },
          { name: '折叠淋浴椅', spec: '铝合金折叠 承重200kg', qty: 1, price: 1200, subtotal: 1200 },
          { name: '无高差淋浴区', spec: '无障碍淋浴房改造', qty: 1, price: 8000, subtotal: 8000 }
        ], subtotal: 13900 },
        { area: '厨房', items: [
          { name: '操作台高度调整', spec: '定制降低操作台 高度80cm', qty: 1, price: 5000, subtotal: 5000 },
          { name: '感应水龙头', spec: '红外感应水龙头', qty: 1, price: 800, subtotal: 800 }
        ], subtotal: 5800 },
        { area: '客厅', items: [
          { name: '智能照明系统', spec: '人体感应LED灯', qty: 3, price: 350, subtotal: 1050 },
          { name: '地面平整处理', spec: '地面找平及防滑涂层', qty: 1, price: 4500, subtotal: 4500 }
        ], subtotal: 5550 },
        { area: '卧室', items: [
          { name: '床边扶手', spec: '可折叠床边扶手 承重120kg', qty: 1, price: 800, subtotal: 800 },
          { name: '智能夜灯', spec: '光感+人体感应夜灯', qty: 2, price: 150, subtotal: 300 }
        ], subtotal: 1100 }
      ],
      paymentSchedule: [
        { phase: '签约', percent: 30, amount: 9135, status: 'paid' },
        { phase: '材料进场', percent: 40, amount: 12180, status: 'pending' },
        { phase: '验收合格', percent: 30, amount: 9135, status: 'pending' }
      ],
      brands: {
        '防滑地砖': [
          { name: '马可波罗', model: 'MKB-600A', price: 120, warranty: '5年', recommended: true },
          { name: '诺贝尔', model: 'NBL-FH02', price: 150, warranty: '8年', recommended: false },
          { name: '东鹏', model: 'DP-FH01', price: 95, warranty: '3年', recommended: false }
        ],
        '扶手': [
          { name: '九牧', model: 'JM-FS304', price: 600, warranty: '10年', recommended: true },
          { name: '摩恩', model: 'ME-FS01', price: 750, warranty: '15年', recommended: false }
        ],
        '淋浴椅': [
          { name: '恒洁', model: 'HJ-LY01', price: 1200, warranty: '5年', recommended: true },
          { name: '松下', model: 'PS-XF20', price: 1800, warranty: '8年', recommended: false }
        ],
        '感应灯': [
          { name: '欧普', model: 'OP-GY01', price: 350, warranty: '3年', recommended: true },
          { name: '飞利浦', model: 'PH-SL10', price: 480, warranty: '5年', recommended: false }
        ]
      }
    },
    luxury: {
      id: 'BUDGET-LUX',
      name: '豪华型',
      desc: '全方位高端改造，采用顶级材料与智能设备',
      targetUser: '追求品质的家庭',
      totalCost: 52000,
      subsidy: 15000,
      selfPay: 37000,
      marketAvg: 65000,
      savings: 13000,
      savingsPercent: 20,
      materialsCost: 21000,
      laborCost: 18000,
      designCost: 6500,
      managementCost: 3500,
      otherCost: 3000,
      items: [
        { area: '卫生间', items: [
          { name: '进口防滑地砖', spec: '意大利进口 800x800mm', qty: 1, price: 6500, subtotal: 6500 },
          { name: '智能马桶', spec: '全自动智能马桶 带扶手', qty: 1, price: 8000, subtotal: 8000 },
          { name: '豪华淋浴系统', spec: '恒温淋浴+蒸汽功能+无障碍设计', qty: 1, price: 12000, subtotal: 12000 }
        ], subtotal: 26500 },
        { area: '厨房', items: [
          { name: '智能升降操作台', spec: '电动升降 70-90cm', qty: 1, price: 8000, subtotal: 8000 },
          { name: '智能水龙头', spec: '语音控制+红外感应', qty: 1, price: 2000, subtotal: 2000 }
        ], subtotal: 10000 },
        { area: '客厅', items: [
          { name: '全屋智能照明', spec: '全屋智能调光系统', qty: 1, price: 6000, subtotal: 6000 },
          { name: '智能窗帘', spec: '电动智能窗帘系统', qty: 2, price: 1500, subtotal: 3000 }
        ], subtotal: 9000 },
        { area: '卧室', items: [
          { name: '智能护理床', spec: '电动升降护理床', qty: 1, price: 5000, subtotal: 5000 },
          { name: '智能呼救系统', spec: '一键呼救+跌倒检测', qty: 1, price: 1500, subtotal: 1500 }
        ], subtotal: 6500 }
      ],
      paymentSchedule: [
        { phase: '签约', percent: 30, amount: 15600, status: 'paid' },
        { phase: '材料进场', percent: 40, amount: 20800, status: 'pending' },
        { phase: '验收合格', percent: 30, amount: 15600, status: 'pending' }
      ],
      brands: {
        '防滑地砖': [
          { name: '意大利IMOLA', model: 'IM-X800', price: 280, warranty: '15年', recommended: true },
          { name: '西班牙PORCELANOSA', model: 'PR-X800', price: 320, warranty: '20年', recommended: false }
        ],
        '扶手': [
          { name: '德国唯宝', model: 'VB-FS01', price: 1200, warranty: '20年', recommended: true },
          { name: '日本TOTO', model: 'TT-FS304', price: 980, warranty: '15年', recommended: false }
        ],
        '淋浴系统': [
          { name: '德国汉斯格雅', model: 'HG-RS01', price: 8000, warranty: '10年', recommended: true },
          { name: '日本TOTO', model: 'TT-SS20', price: 6500, warranty: '8年', recommended: false }
        ]
      }
    }
  },

  // ==== User Budget (for comparison) ====
  userBudget: {
    totalBudget: 35000,
    items: [
      { category: '卫生间改造', budget: 15000, actual: 13900, diff: 1100 },
      { category: '厨房改造', budget: 8000, actual: 5800, diff: 2200 },
      { category: '客厅改造', budget: 7000, actual: 5550, diff: 1450 },
      { category: '卧室改造', budget: 5000, actual: 1100, diff: 3900 }
    ]
  },

  // ==== Policies (2026 Latest Versions) ====
  policies: [
    // ===== 全国 — 国家标准 =====
    {
      id: 'P000', region: '全国', city: '全国', type: 'regulation',
      title: 'GB/T 43155—2023 居家适老化改造基本规范',
      authority: '国家市场监督管理总局 国家标准化管理委员会',
      effectiveDate: '2023-09-01', expiryDate: '2028-09-01',
      subsidyAmount: '—',
      tags: ['国家标准', '强制性', '适老化'],
      fullText: '<p><strong>标准号：</strong>GB/T 43155—2023</p>' +
        '<p><strong>发布机构：</strong>国家市场监督管理总局、国家标准化管理委员会</p>' +
        '<p><strong>实施日期：</strong>2023年9月1日 <strong>状态：</strong>现行有效</p>' +
        '<p><strong>适用范围：</strong>城镇和农村老年人居住的住宅、住宅单元及住宅内公共区域的适老化改造。</p>' +
        '<hr>' +
        '<h4>基本要求（4项原则）</h4>' +
        '<ul><li><strong>安全性优先：</strong>优先消除跌倒、滑倒、碰撞、火灾、燃气泄漏等安全隐患</li>' +
        '<li><strong>实用性原则：</strong>结合身体状况和生活习惯，避免过度改造</li>' +
        '<li><strong>通用性设计：</strong>兼顾不同身体状况老年人和家庭成员</li>' +
        '<li><strong>可扩展性：</strong>预留后续升级空间，适应身体机能变化</li></ul>' +
        '<hr>' +
        '<h4>改造内容（8大类）</h4>' +
        '<table border="1" cellpadding="6" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:0.8125rem">' +
        '<tr><td>5.1 地面</td><td>防滑等级≥R10；高差≤5mm，超限设坡道(≤1:12)；去除门槛台阶</td></tr>' +
        '<tr><td>5.2 门窗</td><td>入户门净宽≥900mm；室内门≥800mm；杠杆式把手(900-1000mm)；安全玻璃+警示标识</td></tr>' +
        '<tr><td>5.3 扶手与抓杆</td><td>卫生间扶手高700-750mm；楼梯走廊扶手高850-900mm；承重≥1000N</td></tr>' +
        '<tr><td>5.4 卫生间</td><td>坐便器高400-450mm(轮椅450-500mm)；淋浴区≥1.2m×1.2m；紧急呼叫按钮高400-500mm</td></tr>' +
        '<tr><td>5.5 厨房</td><td>操作台高750-800mm；吊柜高≤1500mm；燃气泄漏+CO报警器联动紧急呼叫</td></tr>' +
        '<tr><td>5.6 卧室</td><td>床高400-450mm；两侧通行≥600mm(轮椅≥900mm)；夜间暖色调照明</td></tr>' +
        '<tr><td>5.7 照明</td><td>活动区≥100lx，阅读区≥300lx；色温2700-3500K；大面板开关(1200-1300mm)</td></tr>' +
        '<tr><td>5.8 紧急呼叫</td><td>覆盖卧室床头+卫生间+客厅；按钮高400-500mm；支持语音通话+多方接收</td></tr>' +
        '</table>'
    },
    {
      id: 'P001', region: '全国', city: '全国', type: 'regulation',
      title: 'MZ/T 218—2024 老年人居家环境适老化改造通用要求',
      authority: '中华人民共和国民政部',
      effectiveDate: '2024-08-01', expiryDate: '2029-08-01',
      subsidyAmount: '—',
      tags: ['行业标准', '民政部', '适老化'],
      fullText: '<p><strong>标准号：</strong>MZ/T 218—2024</p>' +
        '<p><strong>发布机构：</strong>中华人民共和国民政部</p>' +
        '<p><strong>实施日期：</strong>2024年8月1日 <strong>状态：</strong>现行有效</p>' +
        '<p><strong>适用范围：</strong>评估结果为能力完好、轻度失能、中度失能的老年人居家环境适老化改造。</p>' +
        '<hr><h4>第4章 改造评估与方案（6项评估）</h4>' +
        '<ol><li>老年人能力评估：自理能力、基础运动能力、精神状态、感知觉与社会参与</li>' +
        '<li>家庭情况评估：年龄、性别、经济条件、照护者状况、生活习惯</li>' +
        '<li>居家环境评估：无障碍通行、电气照明、通风采光、各居住空间</li>' +
        '<li>器具与智能产品配置评估：家具、康复辅助器具、智能产品</li>' +
        '<li>改造需求评估：整体需求、改造意愿、经济承受能力</li>' +
        '<li>评估时留存房屋现状图片或视频</li></ol>' +
        '<hr><h4>第5章 改造内容与要求（12类空间+器具智能）</h4>' +
        '<p>5.1.1地面 | 5.1.2楼梯过道 | 5.1.3门窗 | 5.1.4照明 | 5.1.5电气插座开关 | 5.1.6安全扶手 | ' +
        '5.1.7门厅 | 5.1.8起居室 | 5.1.9卧室 | 5.1.10厨房 | 5.1.11卫生间 | 5.1.12阳台</p>' +
        '<p>5.2 器具与智能产品：家具圆角处理、康复辅助器具、紧急呼叫+电气安全监测+跌倒监测+防走失定位</p>' +
        '<hr><h4>第6章 改造验收（5步流程）</h4>' +
        '<ol><li>根据改造方案制定验收方案</li><li>备齐改造前后居家环境评估资料</li>' +
        '<li>收集检测改造后居家环境情况</li><li>对改造效果进行评价</li><li>撰写验收报告或出具验收意见</li></ol>'
    },
    {
      id: 'P002', region: '全国', city: '全国', type: 'regulation',
      title: '民发〔2020〕86号 关于加快实施老年人居家适老化改造工程的指导意见',
      authority: '民政部 发改委 财政部 住建部 卫健委 银保监会 扶贫办 中国残联 全国老龄办',
      effectiveDate: '2020-07-10', expiryDate: '2030-07-10',
      subsidyAmount: '全国每户3000-5000元',
      tags: ['国家政策', '九部门', '补贴'],
      fullText: '<p><strong>发文字号：</strong>民发〔2020〕86号 <strong>发布日期：</strong>2020年7月10日</p>' +
        '<p><strong>发布机构：</strong>民政部、国家发展改革委、财政部、住房和城乡建设部、国家卫生健康委、银保监会、国务院扶贫办、中国残联、全国老龄办（九部门联合发文）</p>' +
        '<p><strong>状态：</strong>现行有效</p><hr>' +
        '<h4>一、改造对象</h4>' +
        '<p>低保、特困、低收入、计划生育特殊家庭、高龄(80+)、失能、独居、空巢老年人家庭。</p>' +
        '<h4>二、改造内容（8项基础类）</h4>' +
        '<ol><li>地面防滑处理</li><li>高差处理、门槛去除</li><li>安装扶手、抓杆</li>' +
        '<li>卫生间改造（坐便器、淋浴座椅）</li><li>厨房安全改造（燃气报警器）</li>' +
        '<li>照明改善（大面板开关、感应灯）</li><li>紧急呼叫系统</li><li>老年用品配置</li></ol>' +
        '<h4>三、补贴标准</h4>' +
        '<p>全国统一指导：每户<strong>3,000-5,000元</strong>；经济发达地区可达<strong>10,000元以上</strong>；特殊困难家庭可<strong>全额补贴</strong>。</p>' +
        '<h4>四、实施流程</h4>' +
        '<p>申请→评估→制定方案→施工→验收→补贴拨付</p>' +
        '<h4>五、禁止事项</h4>' +
        '<p>严禁拆改承重结构、燃气管道、消防设施、电力主干线路；不得改变房屋使用性质。</p>'
    },

    // ===== 浙江省 / 杭州市 — 补贴政策 =====
    {
      id: 'P010', region: '浙江省', city: '杭州市', type: 'subsidy',
      title: '杭州市居家适老化改造补贴实施细则（2026最新版）',
      authority: '杭州市民政局 杭州市财政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '最高20,000元/户',
      tags: ['补贴', '杭州市', '2026最新'],
      fullText: '<p><strong>发布机构：</strong>杭州市民政局、杭州市财政局</p>' +
        '<p><strong>实施日期：</strong>2026年1月1日 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>一、补贴对象</h4>' +
        '<p>杭州市户籍<strong>60周岁及以上</strong>老年人家庭。优先保障：低保、特困、低收入、计划生育特殊家庭、80岁以上高龄、失能、独居、空巢老人。</p>' +
        '<h4>二、补贴标准（按年龄段）</h4>' +
        '<ul><li><strong>60-79周岁：</strong>按购置成交价的<strong>50%</strong>补贴</li>' +
        '<li><strong>80周岁及以上：</strong>按购置成交价的<strong>60%</strong>补贴</li>' +
        '<li><strong>每户补贴上限：20,000元</strong></li>' +
        '<li>困难老年人家庭（低保/特困/低边）：基础补贴<strong>3,000元</strong>，最高<strong>8,000元</strong></li></ul>' +
        '<h4>三、补贴范围</h4>' +
        '<p><strong>基础类（必须改造）：</strong>卫生间防滑、扶手安装、高差处理、紧急呼叫系统</p>' +
        '<p><strong>可选类：</strong>卧室床边扶手、入户扶手、淋浴座椅、感应夜灯、门宽拓展、坐便器加高、烟感/燃气报警</p>' +
        '<h4>四、申请材料</h4>' +
        '<p>身份证、户口本、低保/特困/低收入证明、残疾证(失能老人)、房产证或租赁合同、改造申请书、上门评估表</p>' +
        '<h4>五、禁止改造项目</h4>' +
        '<p>严禁：拆改承重墙/剪力墙、改动燃气立管/表具、改动消防设施、违规破墙开窗、使用不合格建材、影响外立面</p>'
    },
    {
      id: 'P011', region: '浙江省', city: '杭州市', type: 'subsidy',
      title: '杭州市各区县适老化改造补贴差异化标准（2026版）',
      authority: '杭州市各区县民政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '按区县差异化',
      tags: ['补贴', '区县', '杭州市'],
      fullText: '<h4>杭州市各区县补贴标准</h4>' +
        '<table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:0.875rem">' +
        '<tr style="background:#F8FAFC"><td><strong>区县</strong></td><td><strong>补贴上限</strong></td><td><strong>特殊政策</strong></td></tr>' +
        '<tr><td>上城区、拱墅区、西湖区</td><td><strong>8,000元</strong></td><td>优先失能半失能；智能设备纳入补贴</td></tr>' +
        '<tr><td>滨江区、钱塘区</td><td><strong>10,000元</strong></td><td>支持"改造+服务"打包；鼓励社区批量统一改造</td></tr>' +
        '<tr><td>萧山区、余杭区、临平区</td><td><strong>全额补贴</strong>(低保/特困)</td><td>"评估—施工—验收—兑付"一站式服务</td></tr>' +
        '<tr><td>富阳区、临安区、桐庐县、淳安县、建德市</td><td>补贴上浮<strong>更高比例</strong></td><td>山区农村老人优先；简化申请流程</td></tr>' +
        '</table>' +
        '<p style="margin-top:12px">同一房屋不可同时享受居家适老化改造和旧房装修(厨卫局部改造)两类补贴，可从高选择。</p>' +
        '<p>改造类物品材料最低消费<strong>1,000元</strong>方可享受补贴。人工费不补贴，水泥黄沙涂料等辅材可补贴。</p>'
    },
    {
      id: 'P012', region: '浙江省', city: '杭州市', type: 'regulation',
      title: '浙江省适老化改造补贴通用规则（2026版）',
      authority: '浙江省民政厅',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '3,000-10,000元/户',
      tags: ['省级', '补贴', '浙江省'],
      fullText: '<p><strong>发布机构：</strong>浙江省民政厅</p>' +
        '<p><strong>实施日期：</strong>2026年 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>一、补贴对象</h4>' +
        '<p>低保、特困、低保边缘、计划生育特殊家庭、80岁以上高龄、失能独居老年人家庭。</p>' +
        '<h4>二、补贴标准</h4>' +
        '<p>每户<strong>3,000-10,000元</strong>。特殊困难家庭可提高补贴比例，最高给予全额补贴。</p>' +
        '<h4>三、实施流程</h4>' +
        '<p>申请→审核→评估→施工→验收→兑付（6步标准化流程）</p>' +
        '<h4>四、改造项目分类</h4>' +
        '<p><strong>基础类（政府补贴）：</strong>地面防滑、高差处理、扶手安装、坐便器改造、紧急呼叫</p>' +
        '<p><strong>可选类（自主付费）：</strong>淋浴座椅、感应夜灯、门宽拓展、智能设备</p>' +
        '<h4>五、禁止项</h4>' +
        '<p>严禁拆改承重结构、改动燃气消防设施、违规搭建、使用不合格材料</p>'
    },

    // ===== 浙江省其他城市 =====
    {
      id: 'P020', region: '浙江省', city: '宁波市', type: 'subsidy',
      title: '宁波市居家适老化改造补贴实施细则（2026最新版）',
      authority: '宁波市民政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '最高15,000元/户',
      tags: ['补贴', '宁波市', '2026最新'],
      fullText: '<p><strong>发布机构：</strong>宁波市民政局</p>' +
        '<p><strong>实施日期：</strong>2026年 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>补贴标准</h4><p>每户最高<strong>15,000元</strong>。特殊困难老年人家庭可享受更高补贴比例。</p>' +
        '<h4>改造内容</h4><p>地面防滑、扶手安装、卫生间改造、厨房安全、照明改善、紧急呼叫系统。</p>' +
        '<h4>申请流程</h4><p>社区申请→街道审核→区民政局审批→施工→验收→拨款。</p>'
    },

    // ===== 江苏省 =====
    {
      id: 'P030', region: '江苏省', city: '南京市', type: 'subsidy',
      title: '南京市老年人家庭适老化改造补贴办法（2026最新版）',
      authority: '南京市民政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '最高18,000元/户',
      tags: ['补贴', '南京市', '2026最新'],
      fullText: '<p><strong>发布机构：</strong>南京市民政局</p>' +
        '<p><strong>实施日期：</strong>2026年 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>补贴标准</h4><p>每户最高<strong>18,000元</strong>。低保、特困家庭可享受全额补贴。</p>' +
        '<h4>改造内容</h4><p>参照民发〔2020〕86号八项基础类+地方补充可选类项目。</p>' +
        '<h4>申请流程</h4><p>社区申请→街道审核→区民政局审批→施工→验收→拨款。</p>'
    },
    {
      id: 'P031', region: '江苏省', city: '苏州市', type: 'guide',
      title: '苏州市适老化改造申请指南（2026最新版）',
      authority: '苏州市民政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '参照省级标准',
      tags: ['申请指南', '苏州市', '2026最新'],
      fullText: '<p><strong>发布机构：</strong>苏州市民政局</p>' +
        '<p><strong>实施日期：</strong>2026年 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>申请条件</h4><p>苏州市户籍60周岁及以上老年人；房屋为自有或长期租赁；未纳入拆迁规划。</p>' +
        '<h4>申请材料</h4><p>身份证、户口本、房产证/租赁合同、改造申请表。</p>' +
        '<h4>办理流程</h4><p>社区受理→上门评估→制定方案→审批→施工→验收→补贴到账。</p>'
    },

    // ===== 上海市 =====
    {
      id: 'P040', region: '上海市', city: '上海市', type: 'subsidy',
      title: '上海市老年人居家适老化改造补贴政策（2026最新版）',
      authority: '上海市民政局',
      effectiveDate: '2026-01-01', expiryDate: '2028-12-31',
      subsidyAmount: '最高20,000元/户',
      tags: ['补贴', '上海市', '2026最新'],
      fullText: '<p><strong>发布机构：</strong>上海市民政局</p>' +
        '<p><strong>实施日期：</strong>2026年 <strong>状态：</strong>现行有效</p><hr>' +
        '<h4>补贴标准</h4><p>每户最高<strong>20,000元</strong>。特殊困难家庭可享受更高补贴比例或全额补贴。</p>' +
        '<h4>改造内容</h4><p>参照国家标准GB/T 43155-2023及民发〔2020〕86号执行，涵盖地面防滑、扶手安装、卫生间改造、紧急呼叫等8大类。</p>' +
        '<h4>申请流程</h4><p>社区受理→街镇审核→区民政局审批→专业机构施工→联合验收→补贴拨付。</p>'
    }
  ],

  citiesByProvince: {
    '全国': ['全国'],
    '浙江省': ['杭州市', '宁波市'],
    '江苏省': ['南京市', '苏州市'],
    '上海市': ['上海市']
  },

  // ==== Chat Data ====
  chatWelcome: {
    message: '您好！我是适老化改造助手小安。我已经分析了您上传的客厅数据（22.68m²）。请问您想了解哪些方面的改造方案？',
    quickReplies: ['浴室适老化改造', '地面防滑处理', '扶手安装建议', '智能设备推荐', '全屋改造方案']
  },

  chatResponses: [
    {
      keywords: ['浴室', '卫生间', '厕所', '淋浴', '马桶'],
      response: '针对<strong>浴室适老化改造</strong>，我建议以下几个重点：<br><br>1. <strong>地面防滑处理</strong>：铺设防滑地砖或防滑涂层，摩擦系数应≥0.6。预算约2,000-4,000元。<br><br>2. <strong>扶手安装</strong>：在马桶旁和淋浴区安装L型扶手和不锈钢扶手，承重需≥150kg。预算约1,500-3,000元。<br><br>3. <strong>淋浴区改造</strong>：建议改为无高差设计，安装折叠淋浴椅。预算约5,000-8,000元。<br><br>整体浴室改造预算约<strong>15,000-25,000元</strong>，施工周期7-10天。'
    },
    {
      keywords: ['地面', '防滑', '地板', '地砖'],
      response: '关于<strong>地面防滑处理</strong>，推荐以下几种方案：<br><br>1. <strong>防滑地砖</strong>：推荐600x600mm规格，摩擦系数≥0.6。品牌推荐马可波罗、诺贝尔，单价约120-150元/m²。<br><br>2. <strong>防滑涂层</strong>：适用于不愿更换地砖的家庭，施工简单，2天内可完成，单价约80-120元/m²。<br><br>3. <strong>地面找平</strong>：消除地面高低差，确保轮椅和助行器通行无阻，预算约2,500-4,500元。<br><br>建议优先处理<strong>卫生间和厨房</strong>地面，这两处是跌倒高发区域。'
    },
    {
      keywords: ['扶手', '护栏', '支撑'],
      response: '关于<strong>扶手安装</strong>，建议如下：<br><br>1. <strong>L型扶手</strong>：安装在马桶旁和淋浴区，304不锈钢材质，承重≥150kg。推荐品牌：九牧、摩恩，单价约500-800元。<br><br>2. <strong>一字型扶手</strong>：安装在走廊、卧室床边，承重≥120kg，单价约300-500元。<br><br>3. <strong>安装高度</strong>：马桶旁扶手距地面70-80cm，淋浴区扶手距地面80-90cm。<br><br>4. <strong>承重要求</strong>：所有扶手必须固定在墙体龙骨或使用膨胀螺栓加固，严禁仅固定于瓷砖表面。'
    },
    {
      keywords: ['智能', '设备', '感应', '报警', '呼叫'],
      response: '关于<strong>智能设备推荐</strong>：<br><br>1. <strong>人体感应灯</strong>：安装在卧室到卫生间的通道，夜间自动亮起。推荐品牌：欧普、飞利浦，单价约300-500元。<br><br>2. <strong>一键呼叫器</strong>：安装在床头、卫生间等关键位置，紧急情况一键呼叫。带跌倒检测功能，单价约800-1,500元。<br><br>3. <strong>智能门锁</strong>：指纹+密码+远程开锁，方便子女远程管理，单价约1,500-3,000元。<br><br>4. <strong>智能窗帘</strong>：电动遥控，免去拉窗帘的体力劳动，单价约1,500元/套。<br><br>建议优先配置<strong>感应灯和呼叫器</strong>，这两项直接关系安全。'
    },
    {
      keywords: ['全屋', '整体', '全部', '整屋', '改造'],
      response: '关于<strong>全屋适老化改造方案</strong>，基于您客厅的数据，整体建议如下：<br><br><strong>卫生间（重点改造）：</strong>地面防滑(R10级)+L型扶手(700-750mm)+淋浴座椅+无高差设计+紧急呼叫按钮，约14,000元<br><strong>厨房：</strong>操作台高度调整(750-800mm)+感应水龙头+燃气泄漏报警器，约5,800元<br><strong>客厅：</strong>地面平整(高差≤5mm)+智能感应照明(≥100lx)，约5,500元<br><strong>卧室：</strong>床边扶手+智能夜灯(暖色调2700-3500K)，约1,100元<br><br><strong>全屋改造总预算：约30,450元</strong><br>杭州市补贴（按2026最新标准）：60-79岁补贴50%→<strong>约15,225元补贴</strong>；80岁以上补贴60%→<strong>约18,270元补贴</strong>（上限20,000元/户）<br>施工周期：约13天<br><br>所有改造项目均参照<strong>GB/T 43155-2023</strong>和<strong>MZ/T 218-2024</strong>国家标准执行。如需查看详细方案，请前往<strong>"改造方案"和"预算报价"</strong>页面。'
    }
  ],

  // ==== Policy FAQ ====
  faqs: [
    { q: '适老化改造包含哪些内容？', a: '根据民政部 MZ/T218—2024 行业标准，适老化改造涵盖三大类：<br><br>1. <strong>室内空间改造（12项）</strong>：地面防滑、楼梯过道、门窗、照明、电气插座开关、安全扶手、门厅、起居室、卧室、厨房、卫生间、阳台。<br><br>2. <strong>器具与智能产品配置</strong>：家具圆角处理、康复辅助器具选配、紧急呼叫装置、电气安全监测、跌倒行为异常监测、防走失定位等。<br><br>3. <strong>资料留存与验收</strong>：改造全过程资料归档，按5步验收流程出具验收报告。' },
    { q: '哪些老人可以申请补贴？', a: '一般要求：1.年满60周岁；2.具有当地户籍；3.房屋为自有或长期居住；4.改造项目符合 MZ/T218—2024 适老化标准。具体条件因地区政策略有差异，建议查询当地民政部门最新文件。' },
    { q: '补贴金额是多少？（2026最新）', a: '<strong>杭州市：</strong>60-79岁补贴<strong>50%</strong>，80岁以上补贴<strong>60%</strong>，每户最高<strong>20,000元</strong>。困难家庭基础补贴3,000元、最高8,000元。<br><br><strong>各区差异：</strong>上城/拱墅/西湖最高8,000元；滨江/钱塘最高10,000元；萧山/余杭/临平低保特困全额补贴。<br><br><strong>全国：</strong>每户3,000-5,000元基础标准，经济发达地区可达10,000元以上。' },
    { q: '需要准备哪些材料？', a: '通常需要：1.身份证；2.户口本；3.房产证或租赁合同；4.改造方案；5.申请表。部分城市还需要收入证明或低保证明。' },
    { q: '改造验收的标准是什么？', a: '根据 MZ/T218—2024 第6章规定，改造验收分5步：<br>① 根据改造方案制定验收方案；<br>② 备齐改造前后居家环境评估资料；<br>③ 收集检测改造后的居家环境情况；<br>④ 对改造效果进行评价；<br>⑤ 撰写验收报告或出具验收意见。<br>有国家或行业标准的技术改造项目按标准验收，无明确标准的由委托方、服务方、验收方共同制定标准。' }
  ],

  // ==== Application Process ====
  applicationSteps: [
    { step: 1, name: '改造评估', desc: '按 MZ/T218—2024 第4.1条进行6项评估：老年人能力、家庭情况、居家环境、器具配置、改造需求、经济承受能力' },
    { step: 2, name: '方案设计', desc: '根据评估结果制定改造方案，以降低通行障碍、操作障碍及信息感知障碍为目标，经三方确认' },
    { step: 3, name: '提交申请', desc: '携带相关证件和改造方案到所在社区（村）提交补贴申请' },
    { step: 4, name: '审核评估', desc: '街道（乡镇）初审，区县民政局复审评估' },
    { step: 5, name: '改造施工', desc: '审批通过后，由具备资质的施工单位按照 MZ/T218—2024 第5章技术要求进行改造' },
    { step: 6, name: '改造验收', desc: '按 MZ/T218—2024 第6章5步验收流程：制定方案→备齐资料→检测环境→评价效果→出具报告' }
  ]
};
