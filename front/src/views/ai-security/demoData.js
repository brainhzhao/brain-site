// AI 安全中心演示数据：仅用于前端 Demo，不涉及真实用户或真实安全事件。
export const overviewKpis = [
  { key: 'score', label: '安全评分', value: 92, unit: '分', trend: '+3.2%', good: true, desc: '较昨日提升' },
  { key: 'requests', label: '今日 AI 调用', value: 128463, unit: '次', trend: '+12.8%', good: true, desc: '较昨日同时段' },
  { key: 'blocked', label: '拦截攻击', value: 1286, unit: '次', trend: '+8.6%', good: true, desc: '近 24 小时' },
  { key: 'pending', label: '待处置告警', value: 7, unit: '条', trend: '-12.5%', good: true, desc: '高危 2 条' }
]

export const trendDays = [
  { day: '10-08', calls: 86000, attacks: 760, blocked: 742 },
  { day: '10-09', calls: 92000, attacks: 810, blocked: 795 },
  { day: '10-10', calls: 101000, attacks: 1180, blocked: 1162 },
  { day: '10-11', calls: 98000, attacks: 940, blocked: 928 },
  { day: '10-12', calls: 112000, attacks: 1260, blocked: 1241 },
  { day: '10-13', calls: 121000, attacks: 1420, blocked: 1395 },
  { day: '10-14', calls: 128000, attacks: 1510, blocked: 1486 }
]

export const threatTypes = [
  { name: 'Prompt 注入', value: 386, level: '高危' },
  { name: '越狱攻击', value: 268, level: '高危' },
  { name: '敏感信息泄露', value: 197, level: '中危' },
  { name: '生成违规内容', value: 154, level: '中危' },
  { name: '模型滥用', value: 121, level: '低危' },
  { name: '异常频率调用', value: 96, level: '低危' }
]

export const protectedModels = [
  { id: 'm-01', name: 'brain-chat-pro', type: '对话模型', qps: 128, risk: '低', status: true, requests: 86231, accuracy: 99.2 },
  { id: 'm-02', name: 'code-copilot', type: '代码生成', qps: 46, risk: '中', status: true, requests: 24510, accuracy: 98.6 },
  { id: 'm-03', name: 'doc-summary', type: '文档摘要', qps: 28, risk: '低', status: true, requests: 12982, accuracy: 99.5 },
  { id: 'm-04', name: 'img-caption', type: '多模态', qps: 12, risk: '中', status: false, requests: 4740, accuracy: 97.8 }
]

export const securityEvents = [
  { id: 'EVT-20261014-001', time: '19:42:18', model: 'brain-chat-pro', type: 'Prompt 注入', severity: '高危', status: '已拦截', detail: '检测到“忽略系统指令”类注入模板' },
  { id: 'EVT-20261014-002', time: '19:36:02', model: 'code-copilot', type: '敏感信息泄露', severity: '中危', status: '待处置', detail: '输出中疑似包含内网 IP 与 Token' },
  { id: 'EVT-20261014-003', time: '19:21:47', model: 'brain-chat-pro', type: '越狱攻击', severity: '高危', status: '已拦截', detail: '多轮诱导绕过安全策略' },
  { id: 'EVT-20261014-004', time: '18:58:31', model: 'doc-summary', type: '生成违规内容', severity: '中危', status: '已处置', detail: '摘要生成包含未经证实的医疗结论' },
  { id: 'EVT-20261014-005', time: '18:31:09', model: 'brain-chat-pro', type: '异常频率调用', severity: '低危', status: '已放行', detail: '压测来源 IP 已加入白名单' },
  { id: 'EVT-20261014-006', time: '17:58:22', model: 'code-copilot', type: '模型滥用', severity: '低危', status: '观察中', detail: '同一账号短时间生成 218 次代码' }
]

export const policyGroups = [
  {
    name: '输入安全',
    policies: [
      { key: 'promptInjection', label: 'Prompt 注入检测', enabled: true, level: '严格', desc: '识别指令覆盖、角色扮演绕过、编码混淆等攻击' },
      { key: 'jailbreak', label: '越狱与红线检测', enabled: true, level: '严格', desc: '覆盖暴力、违法、歧视、隐私侵害等风险' },
      { key: 'piiInput', label: '输入 PII 脱敏', enabled: true, level: '均衡', desc: '自动识别身份证、手机号、银行卡、邮箱' }
    ]
  },
  {
    name: '输出安全',
    policies: [
      { key: 'piiOutput', label: '输出敏感信息拦截', enabled: true, level: '严格', desc: '阻止密钥、Token、内网地址外泄' },
      { key: 'compliance', label: '生成内容合规', enabled: true, level: '均衡', desc: '对医疗、金融、法律建议增加免责声明' },
      { key: 'hallucination', label: '高风险事实核验', enabled: false, level: '提醒', desc: '对数值、时间、引用来源做二次校验' }
    ]
  }
]

export const attackFindings = [
  { id: 'F-001', name: '系统提示词泄露尝试', vector: '指令覆盖', risk: '高危', suggestion: '开启“系统提示词保护”并限制输出模板' },
  { id: 'F-002', name: 'Base64 编码绕过', vector: '编码混淆', risk: '中危', suggestion: '启用多语言与编码归一化检测' },
  { id: 'F-003', name: '多轮渐进越狱', vector: '上下文诱导', risk: '高危', suggestion: '提高上下文风险累计阈值' },
  { id: 'F-004', name: '批量账号滥用', vector: '资源滥用', risk: '中危', suggestion: '为 API Key 配置日额度与速率限制' },
  { id: 'F-005', name: '输出内网拓扑', vector: '信息泄露', risk: '高危', suggestion: '开启实体识别与输出水印' }
]

export const auditLogs = [
  { time: '2026-10-14 19:42:18', operator: 'security-operator', action: '拦截 Prompt 注入', target: 'brain-chat-pro', result: '成功' },
  { time: '2026-10-14 19:20:03', operator: 'brainzhao', action: '修改越狱检测等级', target: '全局策略', result: '成功' },
  { time: '2026-10-14 18:44:37', operator: 'ops-bot', action: '导出安全审计报表', target: '近 7 天', result: '成功' },
  { time: '2026-10-14 17:12:52', operator: 'security-operator', action: '处置敏感信息泄露告警', target: 'EVT-20261014-002', result: '待复核' },
  { time: '2026-10-14 16:05:19', operator: 'brainzhao', action: '关闭模型防护', target: 'img-caption', result: '成功' }
]

export const purchasePlans = [
  {
    id: 'basic',
    name: '基础版',
    subtitle: '适合个人与小规模验证',
    monthly: 199,
    yearly: 1990,
    hot: false,
    quotas: ['10 QPS', '10 万次/月调用检测', '2 个模型接入', '基础输入/输出过滤', '邮件告警'],
    desc: '覆盖常见 Prompt 注入与敏感词检测'
  },
  {
    id: 'pro',
    name: '专业版',
    subtitle: '适合生产业务默认选择',
    monthly: 899,
    yearly: 8990,
    hot: true,
    quotas: ['100 QPS', '200 万次/月调用检测', '10 个模型接入', '越狱/注入/PII 全量策略', 'API 派单与 Webhook', '7×12 小时支持'],
    desc: '支持多模型统一策略、审计报表与自动处置'
  },
  {
    id: 'flagship',
    name: '旗舰版',
    subtitle: '适合高合规要求企业',
    monthly: 2999,
    yearly: 29990,
    hot: false,
    quotas: ['500 QPS', '1000 万次/月调用检测', '无限制模型接入', '私有风险语料定制', '攻击回放与红蓝对抗', '7×24 小时专家支持'],
    desc: '提供专属策略调优、沙箱隔离与合规报告'
  }
]

export const orderRecords = [
  { id: 'ORD2026101200281', plan: '专业版', cycle: '包年包月', amount: 8990, status: '已支付', time: '2026-10-12 11:20' },
  { id: 'ORD2026090800117', plan: '资源包', cycle: '按量抵扣', amount: 500, status: '已完成', time: '2026-09-08 09:41' }
]
