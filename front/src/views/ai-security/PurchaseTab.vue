<template>
  <div class="ai-tab">
    <section class="ai-section-head">
      <div>
        <h3>购买 AI 安全中心</h3>
        <p>以下价格为演示价格，仅用于展示计费交互，不会发起真实扣款。</p>
      </div>
      <t-radio-group v-model="cycle" variant="default-filled">
        <t-radio-button value="monthly">包月</t-radio-button>
        <t-radio-button value="yearly">包年（省 2 个月）</t-radio-button>
        <t-radio-button value="trial">试用</t-radio-button>
      </t-radio-group>
    </section>

    <div class="ai-plan-grid">
      <section
        v-for="plan in purchasePlans"
        :key="plan.id"
        :class="['ai-plan', { 'is-selected': selectedPlan.id === plan.id, 'is-hot': plan.hot }]"
        @click="state.plan = plan.id"
      >
        <div class="ai-plan__head">
          <div>
            <h4>{{ plan.name }}</h4>
            <p>{{ plan.subtitle }}</p>
          </div>
          <t-tag v-if="plan.hot" theme="warning" variant="light">最受欢迎</t-tag>
        </div>

        <div class="ai-plan__price">
          <template v-if="cycle === 'trial'">
            <strong>¥0</strong>
            <span>7 天试用</span>
          </template>
          <template v-else>
            <strong>¥{{ cyclePrice(plan).toLocaleString() }}</strong>
            <span>/{{ cycle === 'yearly' ? '年' : '月' }}</span>
          </template>
        </div>
        <p class="ai-plan__desc">{{ plan.desc }}</p>
        <ul>
          <li v-for="quota in plan.quotas" :key="quota">{{ quota }}</li>
        </ul>
        <t-button
          block
          :theme="state.plan === plan.id ? 'primary' : 'default'"
          :variant="state.plan === plan.id ? 'base' : 'outline'"
          @click.stop="state.plan = plan.id"
        >
          {{ state.plan === plan.id ? '已选择' : '选择该版本' }}
        </t-button>
      </section>
    </div>

    <div class="ai-purchase-layout">
      <section class="ai-panel">
        <div class="ai-panel__head">
          <h4>增值资源包</h4>
          <span class="ai-mini-text">超出套餐额度后自动抵扣</span>
        </div>
        <div class="ai-option-row">
          <span>检测调用资源包</span>
          <div class="ai-quota">
            <t-button size="small" variant="outline" @click="state.quota = Math.max(0, state.quota - 10)">-</t-button>
            <t-slider
              v-model="state.quota"
              class="ai-quota__slider"
              :min="0"
              :max="500"
              :step="10"
              :label="false"
              :tooltip-props="{ content: state.quota + ' 万次' }"
            />
            <t-button size="small" variant="outline" @click="state.quota = Math.min(500, state.quota + 10)">+</t-button>
            <strong>{{ state.quota }} 万次</strong>
          </div>
        </div>
        <div class="ai-option-row">
          <span>购买时长</span>
          <t-radio-group v-model="state.months" size="small" variant="default-filled">
            <t-radio-button :value="3">3 个月</t-radio-button>
            <t-radio-button :value="6">6 个月</t-radio-button>
            <t-radio-button :value="12">12 个月</t-radio-button>
          </t-radio-group>
        </div>
        <t-checkbox v-model="state.autoRenew" class="ai-option-check">
          到期自动续费，续费时可保留策略与审计数据
        </t-checkbox>
      </section>

      <aside class="ai-panel ai-order">
        <div class="ai-panel__head">
          <h4>订单确认</h4>
          <t-tag theme="success" variant="light">演示环境</t-tag>
        </div>
        <div class="ai-order__lines">
          <div>
            <span>{{ cycle === 'trial' ? '试用版本' : selectedPlan.name }}</span>
            <strong>{{ cycle === 'trial' ? '¥0' : `¥${cyclePrice(selectedPlan).toLocaleString()}` }}</strong>
          </div>
          <div>
            <span>检测资源包 {{ state.quota }} 万次</span>
            <strong>¥{{ quotaPrice.toLocaleString() }}</strong>
          </div>
          <div>
            <span>购买时长</span>
            <strong>{{ cycle === 'trial' ? '7 天' : `${state.months} 个月` }}</strong>
          </div>
        </div>
        <div class="ai-order__total">
          <span>预计费用</span>
          <strong>¥{{ total.toLocaleString() }}</strong>
        </div>
        <t-checkbox v-model="state.agreement" class="ai-option-check">
          我已阅读并同意《AI 安全中心服务协议（演示）》
        </t-checkbox>
        <t-button class="ai-order__button" block theme="primary" @click="createOrder">立即购买</t-button>
        <p class="ai-order__tip">支持对公转账、线上支付与代金券抵扣；演示页面不会发起真实支付。</p>
      </aside>
    </div>

    <section class="ai-panel">
      <div class="ai-panel__head">
        <h4>历史订单</h4>
        <t-button size="small" variant="outline">导出账单</t-button>
      </div>
      <t-table row-key="id" :columns="orderColumns" :data="orderRecords" hover stripe :table-layout="'fixed'" />
    </section>
  </div>
</template>

<script setup>
import { computed, h, reactive } from 'vue'
import { Button, Checkbox, RadioButton, RadioGroup, Slider, Table, Tag } from 'tdesign-vue-next'
import { purchasePlans, orderRecords } from './demoData.js'

const TButton = Button
const TCheckbox = Checkbox
const TRadioGroup = RadioGroup
const TRadioButton = RadioButton
const TSlider = Slider
const TTable = Table
const TTag = Tag

const state = reactive({
  cycle: 'yearly',
  plan: 'pro',
  autoRenew: true,
  quota: 100,
  months: 12,
  agreement: true
})

const cycle = computed({
  get: () => state.cycle,
  set: value => {
    state.cycle = value
  }
})

const selectedPlan = computed(() => purchasePlans.find(item => item.id === state.plan) || purchasePlans[1])
const quotaPrice = computed(() => Math.round(state.quota * 2.6))
const total = computed(() => {
  if (state.cycle === 'trial') return 0
  return cyclePrice(selectedPlan.value) + quotaPrice.value
})

function cyclePrice(plan) {
  if (state.cycle === 'trial') return 0
  return state.cycle === 'yearly' ? plan.yearly : plan.monthly
}

function createOrder() {
  window.alert('演示环境：已生成订单，不会真实扣款。')
}

const orderColumns = [
  { colKey: 'id', title: '订单号', width: 190, cell: row => h('span', { class: 'ai-mono' }, row.id) },
  { colKey: 'plan', title: '商品', width: 130, cell: row => h('span', { class: 'ai-table-strong' }, row.plan) },
  { colKey: 'cycle', title: '计费模式', width: 120 },
  { colKey: 'amount', title: '金额', width: 110, cell: row => `¥${row.amount.toLocaleString()}` },
  {
    colKey: 'status',
    title: '状态',
    width: 100,
    cell: row => h(Tag, { theme: 'success', variant: 'light' }, () => row.status)
  },
  { colKey: 'time', title: '创建时间', width: 160 }
]
</script>
