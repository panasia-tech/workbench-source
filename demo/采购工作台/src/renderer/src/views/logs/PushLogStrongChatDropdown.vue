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

const canUseAccounts = computed(() => ctx.strongChatAvailable.value)
const options = computed(() => ctx.strongChatOptions.value)
const itemId = computed(() => String(props.itemId || '').trim())
const disabled = computed(() => !itemId.value)
const menuProps = { maxHeight: 'min(52vh, 360px)' }

const buttonTitle = computed(() =>
  disabled.value
    ? '缺少商品 ID'
    : '选账号或游客：将用 user.page.head 解析卖家 id，再打开网页聊天'
)

function handleSelect(key) {
  ctx.openStrongChat(itemId.value, key, {
    plainSellerId: props.plainSellerId,
    prefSellerKey: props.prefSellerKey,
    listingNick: props.listingNick,
    listingAvatar: props.listingAvatar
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
    <n-button size="tiny" type="success" ghost :disabled="disabled" :title="buttonTitle">强聊</n-button>
  </n-dropdown>
  <n-button
    v-else
    size="tiny"
    type="success"
    ghost
    disabled
    title="请先在全域监听完成游客授权，或在「账号管理」登录账号后再使用强聊"
  >
    强聊
  </n-button>
</template>
