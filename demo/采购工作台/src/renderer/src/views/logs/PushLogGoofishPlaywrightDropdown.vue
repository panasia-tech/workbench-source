<script setup>
import { computed } from 'vue'
import { NButton, NDropdown } from 'naive-ui'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  url: { type: String, required: true },
  failKind: { type: String, required: true },
  buttonText: { type: String, default: '详情' },
  buttonType: { type: String, default: 'primary' }
})

const ctx = usePushLogContext()

const canUseAccounts = computed(() => ctx.menuAvailable.value)
const options = computed(() => ctx.menuOptions.value)
const menuProps = { maxHeight: 'min(52vh, 360px)' }

const buttonTitle = computed(() =>
  props.failKind === 'order'
    ? '选择账号，在本软件窗口打开下单页并注入该账号 Cookie'
    : '选择账号，在本软件窗口打开商品页并注入该账号 Cookie'
)

function handleSelect(key) {
  ctx.openWithAccount(key, props.url, props.failKind)
}

function handleUpdateShow(show) {
  if (show) ctx.refreshAccounts()
}
</script>

<template>
  <n-dropdown
    v-if="canUseAccounts"
    trigger="click"
    placement="bottom-start"
    scrollable
    to="body"
    :z-index="4000"
    :show-arrow="false"
    :menu-props="menuProps"
    :options="options"
    @select="handleSelect"
    @update:show="handleUpdateShow"
  >
    <n-button size="tiny" :type="buttonType" ghost :title="buttonTitle">{{ buttonText }}</n-button>
  </n-dropdown>
  <n-button
    v-else
    size="tiny"
    :type="buttonType"
    ghost
    title="未检测到可用账号或游客，将直接打开（不注入 Cookie）"
    @click="ctx.openInSession(props.url, '', props.failKind)"
  >
    {{ buttonText }}
  </n-button>
</template>
