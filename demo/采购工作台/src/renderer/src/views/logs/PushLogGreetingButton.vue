<script setup>
import { computed } from 'vue'
import { NButton, NDropdown } from 'naive-ui'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  itemId: { type: String, required: true },
  plainSellerId: { type: String, default: '' },
  prefSellerKey: { type: String, default: '' },
  listingNick: { type: String, default: '' },
  listingAvatar: { type: String, default: '' }
})

const ctx = usePushLogContext()

const itemId = computed(() => String(props.itemId || '').trim())
const canUseAccounts = computed(() => ctx.menuAvailable.value)
const options = computed(() => ctx.menuOptions.value)
const disabled = computed(() => !itemId.value || ctx.greetingSending.value)
const menuProps = { maxHeight: 'min(52vh, 360px)' }

const buttonTitle = computed(() =>
  disabled.value ? '缺少商品 ID' : '先选发送账号，再在弹窗里勾选话术发送'
)

function handleSelect(key) {
  ctx.openGreeting({
    itemId: itemId.value,
    plainSellerId: props.plainSellerId,
    prefSellerKey: props.prefSellerKey,
    listingNick: props.listingNick,
    listingAvatar: props.listingAvatar,
    accountId: String(key || '').trim()
  })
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
    :disabled="disabled"
    @select="handleSelect"
    @update:show="handleUpdateShow"
  >
    <n-button size="tiny" type="info" ghost :disabled="disabled" :title="buttonTitle">打招呼</n-button>
  </n-dropdown>
  <n-button
    v-else
    size="tiny"
    type="info"
    ghost
    disabled
    title="请先在全域监听完成游客授权，或在「账号管理」登录账号后再使用打招呼"
  >
    打招呼
  </n-button>
</template>
