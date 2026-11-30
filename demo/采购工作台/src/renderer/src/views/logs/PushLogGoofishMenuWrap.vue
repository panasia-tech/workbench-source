<script setup>
import { computed } from 'vue'
import { NDropdown } from 'naive-ui'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  url: { type: String, required: true },
  failKind: { type: String, required: true }
})

const ctx = usePushLogContext()

const canUseAccounts = computed(() => ctx.menuAvailable.value)
const options = computed(() => ctx.menuOptions.value)
const menuProps = { maxHeight: 'min(52vh, 360px)' }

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
    placement="bottom-end"
    scrollable
    to="body"
    :z-index="4000"
    :show-arrow="false"
    :menu-props="menuProps"
    :options="options"
    @select="handleSelect"
    @update:show="handleUpdateShow"
  >
    <slot />
  </n-dropdown>
  <div
    v-else
    title="未检测到可用账号或游客，将直接打开（不注入 Cookie）"
    @click="ctx.openInSession(props.url, '', props.failKind)"
  >
    <slot />
  </div>
</template>
