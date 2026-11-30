<script setup>
import { computed } from 'vue'
import { NButton, NDropdown } from 'naive-ui'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  itemId: { type: String, required: true },
  plainSellerId: { type: String, default: '' },
  prefSellerKey: { type: String, default: '' },
  listingNick: { type: String, default: '' },
  listingAvatar: { type: String, default: '' },
  keyword: { type: String, default: '' },
  title: { type: String, default: '' },
  price: { type: String, default: '' },
  city: { type: String, default: '' },
  pic: { type: String, default: '' },
  buttonType: { type: String, default: 'warning' }
})

const ctx = usePushLogContext()

const itemId = computed(() => String(props.itemId || '').trim())
const locking = computed(() => !!ctx.lockInProgress.value)
const disabled = computed(() => !itemId.value || locking.value)
const canUseAccounts = computed(() => ctx.lockOrderAvailable.value)
const options = computed(() => ctx.lockOrderOptions.value)
const menuProps = { maxHeight: 'min(52vh, 360px)' }

const buttonTitle = computed(() =>
  locking.value
    ? '已有锁单在进行'
    : disabled.value
      ? '缺少商品 ID'
      : '先选账号：先查卖家库（或拉一次详情写入库），再通过接口尝试锁单（与任务秒拍相同）'
)

function handleSelect(key) {
  ctx.lockOrder(itemId.value, key, {
    plainSellerId: props.plainSellerId,
    prefSellerKey: props.prefSellerKey,
    listingNick: props.listingNick,
    listingAvatar: props.listingAvatar,
    keyword: props.keyword,
    title: props.title,
    price: props.price,
    city: props.city,
    pic: props.pic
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
    <n-button size="tiny" :type="buttonType" ghost :disabled="disabled" :title="buttonTitle">锁单</n-button>
  </n-dropdown>
  <n-button
    v-else
    size="tiny"
    :type="buttonType"
    ghost
    disabled
    title="请先在「账号管理」登录账号后再使用锁单"
  >
    锁单
  </n-button>
</template>
