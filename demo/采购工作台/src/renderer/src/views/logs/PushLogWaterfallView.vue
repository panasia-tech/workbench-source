<script setup>
import { nextTick, ref, watch } from 'vue'
import { NEmpty, NTag } from 'naive-ui'
import PushLogWaterfall from './PushLogWaterfall.vue'
import PushLogWaterfallCard from './PushLogWaterfallCard.vue'
import PushLogWaterfallSkeleton from './PushLogWaterfallSkeleton.vue'

const props = defineProps({
  cards: { type: Array, default: () => [] },
  pickedByLog: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  loadingMore: { type: Boolean, default: false }
})

const emit = defineEmits(['pick-change'])

const waterfallRef = ref(null)

function isPicked(rowId, itemId) {
  const picked = props.pickedByLog?.[String(rowId || '')]
  return !picked || typeof picked !== 'object' ? false : !!picked[String(itemId || '').trim()]
}

function handlePickChange(rowId, itemId, checked) {
  emit('pick-change', String(rowId || ''), String(itemId || '').trim(), !!checked)
}

function formatTime(value) {
  const text = String(value || '').trim()
  if (!text) return ''
  try {
    return new Date(text).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return text
  }
}

function getItemKey(card) {
  return String(card?.key || '')
}

function recalculate() {
  nextTick(() => {
    try {
      waterfallRef.value?.recalculate?.()
    } catch {}
  })
}

watch(() => [props.cards.length, props.loadingMore], () => {
  recalculate()
})
</script>

<template>
  <div class="push-log-waterfall w-full min-w-0 box-border pb-2">
    <PushLogWaterfallSkeleton v-if="loading" :count="10" />
    <template v-else-if="cards.length">
      <PushLogWaterfall
        ref="waterfallRef"
        :items="cards"
        :column-width="232"
        :gap="12"
        :get-item-key="getItemKey"
        :animate="false"
        :ssr-placeholder-height="360"
      >
        <template #default="{ item: card, index }">
          <div class="push-log-waterfall-card flex flex-col min-w-0 gap-1.5">
            <div class="flex flex-wrap items-center gap-1.5 px-0.5 min-w-0">
              <n-tag size="tiny" type="info" :bordered="false" class="max-w-full truncate">
                {{ String(card.row?.keyword || '').trim() || '—' }}
              </n-tag>
              <span v-if="formatTime(card.row?.at)" class="text-[11px] opacity-55 truncate min-w-0">
                {{ formatTime(card.row?.at) }}
              </span>
            </div>
            <PushLogWaterfallCard
              :item="card.item"
              :row="card.row"
              :index="typeof card.index === 'number' ? card.index : index"
              :checked="isPicked(card.row?.id, card.item?.itemId)"
              @update:checked="(checked) => handlePickChange(card.row?.id, card.item?.itemId, checked)"
              @image-load="recalculate"
            />
          </div>
        </template>
      </PushLogWaterfall>
      <PushLogWaterfallSkeleton
        v-if="loadingMore"
        class="push-log-waterfall-skeleton--more"
        :count="4"
      />
    </template>
    <n-empty v-else class="py-16" size="small" description="没有可展示的商品明细" />
  </div>
</template>
