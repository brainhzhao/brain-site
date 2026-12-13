<template>
  <div class="ai-tab">
    <section class="ai-section-head">
      <div>
        <h3>安全总览</h3>
        <p>展示近 24 小时 AI 调用与攻击防护核心指标，以下数据为演示数据。</p>
      </div>
      <t-button variant="outline" @click="refreshing = true">
        <template #icon><refresh-icon /></template>
        刷新数据
      </t-button>
    </section>

    <div class="ai-kpi-grid">
      <div v-for="item in cards" :key="item.key" class="ai-metric">
        <div class="ai-metric__top">
          <span>{{ item.label }}</span>
          <span :class="['ai-trend', item.good ? 'is-up' : 'is-down']">{{ item.trend }}</span>
        </div>
        <div class="ai-metric__value">
          {{ item.value.toLocaleString() }}
          <em>{{ item.unit }}</em>
        </div>
        <div class="ai-metric__desc">{{ item.desc }}</div>
        <svg
          class="ai-sparkline"
          :viewBox="'0 0 100 ' + sparkHeight"
          :preserveAspectRatio="'none'"
          aria-hidden="true"
        >
          <path :d="areaPath(item.spark)" :fill="item.color" opacity="0.1" />
          <path
            :d="linePath(item.spark)"
            fill="none"
            :stroke="item.color"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </div>

    <div class="ai-panel-grid ai-panel-grid--two">
      <section class="ai-panel">
        <div class="ai-panel__head">
          <h4>AI 调用与攻击趋势</h4>
          <div class="ai-legend">
            <span><i class="ai-dot ai-dot--calls" />调用量</span>
            <span><i class="ai-dot ai-dot--attacks" />攻击量</span>
            <span><i class="ai-dot ai-dot--blocked" />拦截率</span>
          </div>
        </div>
        <div class="ai-bar-chart">
          <div
            v-for="day in bars"
            :key="day.day"
            class="ai-bar-group"
            :title="`${day.day}：调用 ${day.calls.toLocaleString()}，攻击 ${day.attacks}，拦截率 ${day.rate}%`"
          >
            <div class="ai-bars">
              <div class="ai-bar ai-bar--calls" :style="{ height: day.callsHeight + '%' }" />
              <div class="ai-bar ai-bar--attacks" :style="{ height: day.attacksHeight + '%' }" />
            </div>
            <span class="ai-bar__rate">{{ day.rate }}%</span>
            <span>{{ day.day }}</span>
          </div>
        </div>
      </section>

      <section class="ai-panel">
        <div class="ai-panel__head">
          <h4>威胁类型分布</h4>
          <span class="ai-mini-text">共 {{ totalThreats.toLocaleString() }} 次</span>
        </div>
        <div class="ai-donut">
          <div class="ai-donut__chart">
            <div class="ai-donut__inner">
              <strong>{{ totalThreats.toLocaleString() }}</strong>
              <span>威胁识别</span>
            </div>
          </div>
          <div class="ai-donut__list">
            <div v-for="(item, index) in threatTypes" :key="item.name" class="ai-donut__row">
              <span>
                <i :class="['ai-dot', `ai-dot--color-${index}`]" />
                {{ item.name }}
              </span>
              <span>
                {{ item.value }}
                <em>{{ item.level }}</em>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <section class="ai-panel">
      <div class="ai-panel__head">
        <h4>受保护模型</h4>
        <t-button size="small" variant="outline">接入模型</t-button>
      </div>
      <t-table
        row-key="id"
        :columns="modelColumns"
        :data="protectedModels"
        :loading="refreshing"
        hover
        stripe
        :table-layout="'fixed'"
      />
    </section>

    <section class="ai-panel">
      <div class="ai-panel__head">
        <h4>最新安全事件</h4>
        <div class="ai-filters">
          <t-tag
            v-for="item in eventFilters"
            :key="item"
            :theme="eventFilter === item ? 'primary' : 'default'"
            :variant="'light'"
            style="cursor: pointer"
            @change="selectEventFilter(item)"
          >
            {{ item }}
          </t-tag>
        </div>
      </div>
      <t-table row-key="id" :columns="eventColumns" :data="filteredEvents" hover stripe :table-layout="'fixed'" />
    </section>
  </div>
</template>

<script setup>
import { computed, h, ref } from 'vue'
import { Button, Table, Tag } from 'tdesign-vue-next'
import { RefreshIcon } from 'tdesign-icons-vue-next'
import {
  overviewKpis,
  trendDays,
  threatTypes,
  protectedModels,
  securityEvents
} from './demoData.js'

const TButton = Button
const TTable = Table
const TTag = Tag

const refreshing = ref(false)
const eventFilter = ref('全部')
const eventFilters = ['全部', '高危', '待处置']
const sparkHeight = 100

const cards = computed(() =>
  overviewKpis.map(item => ({
    ...item,
    color: item.key === 'pending' ? '#ff9d00' : '#006eff',
    spark:
      item.key === 'score'
        ? [85, 86, 88, 87, 90, 91, 92]
        : item.key === 'requests'
          ? trendDays.map(day => day.calls)
          : item.key === 'blocked'
            ? trendDays.map(day => day.blocked)
            : [12, 11, 10, 9, 8, 8, 7]
  }))
)

const maxCalls = Math.max(...trendDays.map(day => day.calls))
const maxAttacks = Math.max(...trendDays.map(day => day.attacks))
const totalThreats = threatTypes.reduce((sum, item) => sum + item.value, 0)

const bars = computed(() =>
  trendDays.map(day => ({
    ...day,
    callsHeight: (day.calls / maxCalls) * 100,
    attacksHeight: (day.attacks / maxAttacks) * 100,
    rate: ((day.blocked / day.attacks) * 100).toFixed(1)
  }))
)

const filteredEvents = computed(() => {
  if (eventFilter.value === '全部') return securityEvents
  if (eventFilter.value === '高危') return securityEvents.filter(item => item.severity === '高危')
  return securityEvents.filter(item => item.status === '待处置')
})

const selectEventFilter = item => {
  eventFilter.value = item
}

const linePath = values => {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  return values
    .map((value, index) => {
      const x = index === values.length - 1 ? 100 : (index / (values.length - 1)) * 100
      const y = 100 - ((value - min) / range) * 86 - 7
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
}

const areaPath = values => `${linePath(values)} L100,100 L0,100 Z`

const riskTheme = risk => (risk === '低' ? 'success' : 'warning')
const severityTheme = severity =>
  ({ 高危: 'danger', 中危: 'warning', 低危: 'primary' })[severity] || 'default'
const statusTheme = status =>
  ({
    已拦截: 'success',
    已处置: 'success',
    待处置: 'warning',
    观察中: 'primary',
    已放行: 'default'
  })[status] || 'default'

const modelColumns = [
  { colKey: 'name', title: '模型名称', cell: row => h('span', { class: 'ai-table-strong' }, row.name) },
  { colKey: 'type', title: '类型', width: 110 },
  { colKey: 'qps', title: 'QPS', width: 80 },
  {
    colKey: 'requests',
    title: '今日调用',
    width: 130,
    cell: row => row.requests.toLocaleString()
  },
  {
    colKey: 'risk',
    title: '风险',
    width: 100,
    cell: row => h(Tag, { theme: riskTheme(row.risk), variant: 'light' }, () => `${row.risk}风险`)
  },
  {
    colKey: 'status',
    title: '防护状态',
    width: 110,
    cell: row =>
      h(Tag, { theme: row.status ? 'success' : 'default', variant: 'light' }, () =>
        row.status ? '已开启' : '已关闭'
      )
  }
]

const eventColumns = [
  { colKey: 'id', title: '事件 ID', width: 170, cell: row => h('span', { class: 'ai-mono' }, row.id) },
  { colKey: 'time', title: '时间', width: 100 },
  { colKey: 'model', title: '模型', width: 140 },
  { colKey: 'type', title: '威胁类型', width: 120 },
  {
    colKey: 'severity',
    title: '风险等级',
    width: 100,
    cell: row => h(Tag, { theme: severityTheme(row.severity), variant: 'light' }, () => row.severity)
  },
  {
    colKey: 'status',
    title: '状态',
    width: 100,
    cell: row => h(Tag, { theme: statusTheme(row.status), variant: 'light' }, () => row.status)
  },
  { colKey: 'detail', title: '详情', minWidth: 260, ellipsis: true }
]

function refreshData() {
  refreshing.value = true
  window.setTimeout(() => {
    refreshing.value = false
  }, 700)
}
</script>
