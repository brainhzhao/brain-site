<template>
  <t-layout class="ai-shell">
    <t-header class="ai-header">
      <div class="ai-header__top">
        <div class="ai-brand">
            <span class="ai-brand__logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <defs>
                  <linearGradient id="ai-logo-gradient" x1="1" y1="1" x2="23" y2="22" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#20a0ff" />
                    <stop offset="1" stop-color="#006eff" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 2.5c3.1 0 5.7 2.1 6.4 5 2.4.4 4.1 2.4 4.1 4.8 0 2.8-2.3 5-5.1 5H6.6c-3.1 0-5.6-2.4-5.6-5.4 0-2.7 2-5 4.7-5.3.7-2.5 3.2-4.1 6.3-4.1Z"
                  fill="url(#ai-logo-gradient)"
                />
                <path
                  d="M8.4 15.3c0-3 2.5-5.4 5.6-5.4 2.4 0 4.4 1.4 5.2 3.4"
                  stroke="#fff"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  fill="none"
                />
              </svg>
            </span>
            <span>
              <strong>腾讯云</strong>
              <small>控制台</small>
            </span>
          </div>

          <t-menu class="ai-cloud-nav" theme="light">
            <t-menu-item value="console">控制台</t-menu-item>
            <t-menu-item value="products">云产品</t-menu-item>
            <t-menu-item value="cost">费用</t-menu-item>
          </t-menu>

          <t-input
            v-model="keyword"
            class="ai-header__search"
            clearable
            placeholder="搜索产品、文档、资源"
          >
            <template #prefix-icon>
              <search-icon />
            </template>
            <template #suffix>
              <span class="ai-search__hotkey">⌘K</span>
            </template>
          </t-input>

          <div class="ai-header__actions">
            <t-button variant="text" size="small">
              <template #icon><help-circle-icon /></template>
              文档
            </t-button>
            <t-badge :count="7" size="small">
              <t-button variant="text" size="small" shape="square">
                <template #icon><notification-icon /></template>
              </t-button>
            </t-badge>
            <t-button variant="text" size="small">费用</t-button>
            <t-button variant="text" size="small">工单</t-button>
            <t-avatar size="small">B</t-avatar>
          </div>
        </div>

      <div class="ai-header__sub">
        <div class="ai-breadcrumb">
            <a href="javascript:void(0)">云产品</a>
            <chevron-right-icon />
            <a href="javascript:void(0)">安全</a>
            <chevron-right-icon />
            <strong>AI 安全中心</strong>
          </div>
        <div class="ai-sub-actions">
          <span class="ai-region">
              <location-icon />
              <span>地域：</span>
              <t-select v-model="region" size="small" :borderless="true" class="ai-region__select">
              <t-option label="华东 - 上海" value="shanghai" />
              <t-option label="华北 - 北京" value="beijing" />
              <t-option label="华南 - 广州" value="guangzhou" />
              </t-select>
          </span>
          <span class="ai-sub-divider" />
          <span>资源级：1200009288</span>
          <span class="ai-sub-divider" />
          <span>资源实例：AI-SEC-DEFAULT</span>
        </div>
      </div>
    </t-header>

    <t-layout class="ai-body">
      <t-aside class="ai-aside" width="216px">
        <div class="ai-aside__title">AI 安全中心</div>
        <t-menu v-model="activeTab" theme="light" class="ai-menu" @change="onMenuChange">
          <t-menu-item value="overview">
            <template #icon><dashboard-icon /></template>
            安全总览
          </t-menu-item>
          <t-menu-item value="policy">
            <template #icon><secured-icon /></template>
            防护策略
          </t-menu-item>
          <t-menu-item value="purchase">
            <template #icon><shop-icon /></template>
            购买与续费
          </t-menu-item>
        </t-menu>

        <div class="ai-aside__promo">
          <strong>红蓝对抗演练</strong>
          <p>使用攻击回放验证策略有效性</p>
          <t-button size="small" block @click="activeTab = 'policy'">立即体验</t-button>
        </div>
      </t-aside>

      <t-content class="ai-content">
        <overview-tab v-if="activeTab === 'overview'" />
        <policy-tab v-else-if="activeTab === 'policy'" />
        <purchase-tab v-else />
      </t-content>
    </t-layout>
  </t-layout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import {
  Layout,
  Header,
  Aside,
  Content,
  Input,
  Button,
  Badge,
  Avatar,
  Select,
  Option,
  Menu,
  MenuItem
} from 'tdesign-vue-next'
import {
  SearchIcon,
  HelpCircleIcon,
  ChevronRightIcon,
  LocationIcon,
  NotificationIcon,
  DashboardIcon,
  SecuredIcon,
  ShopIcon
} from 'tdesign-icons-vue-next'
import OverviewTab from './ai-security/OverviewTab.vue'
import PolicyTab from './ai-security/PolicyTab.vue'
import PurchaseTab from './ai-security/PurchaseTab.vue'
import './ai-security/ai-security.css'

const TLayout = Layout
const THeader = Header
const TAside = Aside
const TContent = Content
const TInput = Input
const TButton = Button
const TBadge = Badge
const TAvatar = Avatar
const TSelect = Select
const TOption = Option
const TMenu = Menu
const TMenuItem = MenuItem

const keyword = ref('')
const region = ref('shanghai')
const activeTab = ref('overview')

const onMenuChange = value => {
  activeTab.value = value
}

onMounted(() => {
  document.title = 'AI 安全中心 - 腾讯云控制台风格'
})
</script>
