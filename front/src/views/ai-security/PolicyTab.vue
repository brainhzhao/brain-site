<template>
  <div class="ai-tab">
    <section class="ai-section-head">
      <div>
        <h3>防护策略</h3>
        <p>统一配置输入检测、输出过滤与内容合规策略，变更立即生效。</p>
      </div>
      <t-button theme="primary" @click="savePolicy">保存策略</t-button>
    </section>

    <div class="ai-policy-grid">
      <section v-for="group in policyGroups" :key="group.name" class="ai-panel">
        <div class="ai-panel__head">
          <h4>{{ group.name }}</h4>
          <span class="ai-mini-text">{{ group.policies.length }} 项策略</span>
        </div>
        <div class="ai-policy-list">
          <div v-for="policy in group.policies" :key="policy.key" class="ai-policy">
            <div class="ai-policy__title">
              <div>
                <strong>{{ policy.label }}</strong>
                <t-tag :theme="levelTheme(policy.level)" size="small" variant="light">
                  {{ policy.level }}
                </t-tag>
              </div>
              <t-switch
                :value="policyState[policy.key]"
                :label="['开启', '关闭']"
                @change="value => updatePolicy(policy.key, value)"
              />
            </div>
            <p>{{ policy.desc }}</p>
          </div>
        </div>
      </section>
    </div>

    <section class="ai-panel">
      <div class="ai-panel__head">
        <h4>攻击面发现</h4>
        <t-button size="small" variant="outline">重新扫描</t-button>
      </div>
      <div class="ai-finding-list">
        <div v-for="finding in attackFindings" :key="finding.id" class="ai-finding">
          <div class="ai-finding__main">
            <strong>{{ finding.name }}</strong>
            <span class="ai-mono">{{ finding.id }}</span>
          </div>
          <div class="ai-finding__meta">
            <t-tag :theme="finding.risk === '高危' ? 'danger' : 'warning'" variant="light">
              {{ finding.risk }}
            </t-tag>
            <span>{{ finding.vector }}</span>
          </div>
          <p>{{ finding.suggestion }}</p>
          <t-button size="small" variant="outline">生成修复方案</t-button>
        </div>
      </div>
    </section>

    <section class="ai-panel">
      <div class="ai-panel__head">
        <h4>操作审计</h4>
        <t-button size="small" variant="outline">导出日志</t-button>
      </div>
      <t-table row-key="time" :columns="auditColumns" :data="auditLogs" hover stripe :table-layout="'fixed'" />
    </section>
  </div>
</template>

<script setup>
import { h, reactive } from 'vue'
import { Button, Switch, Table, Tag } from 'tdesign-vue-next'
import { policyGroups, attackFindings, auditLogs } from './demoData.js'

const TButton = Button
const TSwitch = Switch
const TTable = Table
const TTag = Tag

const policyState = reactive({
  promptInjection: true,
  jailbreak: true,
  piiInput: true,
  piiOutput: true,
  compliance: true,
  hallucination: false
})

const levelTheme = level => ({ 严格: 'danger', 均衡: 'warning', 提醒: 'primary' })[level] || 'default'

const updatePolicy = (key, value) => {
  policyState[key] = value
}

const savePolicy = () => {
  window.alert('演示环境：策略已保存。')
}

const auditColumns = [
  { colKey: 'time', title: '时间', width: 170, cell: row => h('span', { class: 'ai-mono' }, row.time) },
  { colKey: 'operator', title: '操作人', width: 150 },
  { colKey: 'action', title: '操作', minWidth: 180 },
  { colKey: 'target', title: '对象', width: 170, ellipsis: true },
  {
    colKey: 'result',
    title: '结果',
    width: 100,
    cell: row =>
      h(Tag, { theme: row.result === '成功' ? 'success' : 'warning', variant: 'light' }, () => row.result)
  }
]
</script>
