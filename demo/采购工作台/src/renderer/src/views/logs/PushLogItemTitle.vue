<script setup>
import { computed } from 'vue'
import { NTooltip } from 'naive-ui'

const props = defineProps({
  title: { type: String, default: '' },
  itemId: { type: String, default: '' },
  compact: { type: Boolean, default: false }
})

const displayTitle = computed(() => {
  const title = String(props.title || '').trim()
  if (title) return title
  const itemId = String(props.itemId || '').trim()
  return itemId ? `商品 ${itemId}` : '—'
})

const isDash = computed(() => displayTitle.value === '—')

const contentStyle = {
  maxWidth: 'min(90vw, 28rem)',
  maxHeight: 'min(70vh, 24rem)',
  overflow: 'auto',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  textAlign: 'left',
  boxSizing: 'border-box'
}
</script>

<template>
  <n-tooltip
    class="push-log-item-title-tooltip"
    :disabled="isDash"
    trigger="hover"
    placement="bottom-start"
    :delay="200"
    :duration="120"
    scrollable
    show-arrow
    :z-index="3000"
    :content-style="contentStyle"
  >
    <template #trigger>
      <div class="push-log-item-title-trigger min-w-0 w-full">
        <div
          class="push-log-item-title-text push-log-item-title-text--inline"
          :class="{ 'push-log-item-title-text--compact': compact }"
        >
          {{ displayTitle }}
        </div>
      </div>
    </template>
    <div class="push-log-item-title-tooltip-body">{{ displayTitle }}</div>
  </n-tooltip>
</template>
