<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { NButton, NDrawer, NDrawerContent, NSpace, NSpin, NTag } from 'naive-ui'
import RenderVnode from '@/components/RenderVnode.vue'
import PushLogExpandItemCard from './PushLogExpandItemCard.vue'
import PushLogVirtualList from './PushLogVirtualList.vue'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  show: { type: Boolean, default: false },
  meta: {
    type: Object,
    default: () => ({ keyword: '—', itemCount: 0, filterSummary: '' })
  },
  row: { type: Object, default: null },
  pickedMap: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:show', 'pick-change', 'repush-ding'])

const ctx = usePushLogContext()
const virtualListRef = ref(null)
const chunksReady = ref(false)
const chunks = ref([])

const ITEM_ROW_SIZE = 2
const VIRTUAL_ITEM_SIZE = 292

const keyword = computed(() => String(props.meta?.keyword || '').trim() || '—')
const itemCount = computed(() => {
  const count = Number(props.meta?.itemCount)
  if (Number.isFinite(count) && count >= 0) return Math.floor(count)
  const items = props.row?.pushItems
  return Array.isArray(items) ? items.length : 0
})
const filterSummary = computed(() => String(props.meta?.filterSummary || '').trim())
const pickedCount = computed(() => {
  const picked = props.pickedMap
  if (!picked || typeof picked !== 'object') return 0
  return Object.keys(picked).filter((key) => picked[key]).length
})
const drawerWidth = computed(() =>
  Math.min(880, typeof window !== 'undefined' ? Math.floor(window.innerWidth * 0.92) : 880)
)

function buildChunks(row) {
  const items = Array.isArray(row?.pushItems) ? row.pushItems : []
  const result = []
  for (let index = 0; index < items.length; index += ITEM_ROW_SIZE) {
    const chunkItems = items.slice(index, index + ITEM_ROW_SIZE)
    result.push({
      key: String(chunkItems[0]?.itemId ?? `row-${index}`),
      items: chunkItems,
      startIndex: index
    })
  }
  return result
}

function prepareChunks(row) {
  chunksReady.value = false
  chunks.value = []
  nextTick(() => {
    requestAnimationFrame(() => {
      if (!props.show || props.row !== row) return
      chunks.value = buildChunks(row)
      chunksReady.value = true
      nextTick(() => {
        try {
          virtualListRef.value?.scrollTo?.(0)
        } catch {}
      })
    })
  })
}

function resetChunks() {
  chunksReady.value = false
  chunks.value = []
}

watch(
  () => props.show,
  (show) => {
    if (!show) resetChunks()
  }
)

watch(
  () => props.row,
  (row) => {
    if (!props.show || !row) {
      resetChunks()
      return
    }
    prepareChunks(row)
  }
)

function close() {
  emit('update:show', false)
}

function isPicked(itemId) {
  const key = String(itemId || '').trim()
  return !!(key && props.pickedMap && props.pickedMap[key])
}

function handlePickChange(itemId, checked) {
  emit('pick-change', itemId, checked)
}

function handleRepushDing() {
  emit('repush-ding')
}
</script>

<template>
  <n-drawer
    :show="show"
    :width="drawerWidth"
    placement="right"
    @update:show="(value) => emit('update:show', value)"
  >
    <n-drawer-content
      closable
      class="push-log-items-drawer-content"
      :native-scrollbar="false"
      :body-content-style="{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
        padding: '12px 16px 16px'
      }"
      @close="close"
    >
      <template #header>
        <div class="min-w-0">
          <div class="font-medium text-base">推送明细</div>
          <div class="text-xs opacity-70 mt-0.5 truncate" :title="keyword">关键词：{{ keyword }}</div>
        </div>
      </template>

      <div
        v-if="filterSummary"
        class="push-log-expand-filter-summary mb-3 min-w-0 max-w-full flex-shrink-0"
      >
        <div class="push-log-expand-filter-summary__label">过滤汇总</div>
        <RenderVnode :render="() => ctx.renderFilterSummaryCell(filterSummary, { variant: 'tags' })" />
      </div>

      <div class="flex items-center justify-between gap-2 mb-3 flex-wrap flex-shrink-0">
        <n-tag size="small" :bordered="false" type="primary">{{ itemCount }} 条商品</n-tag>
        <n-space size="small">
          <span v-if="pickedCount > 0" class="text-xs opacity-75">已选 {{ pickedCount }} 条</span>
          <n-button
            v-if="pickedCount > 0"
            size="small"
            type="primary"
            secondary
            @click="handleRepushDing"
          >
            推送钉钉（{{ pickedCount }}）
          </n-button>
        </n-space>
      </div>

      <div v-if="itemCount" class="push-log-drawer-list-shell flex-1 min-h-0">
        <PushLogVirtualList
          v-if="chunksReady"
          ref="virtualListRef"
          :items="chunks"
          :item-size="VIRTUAL_ITEM_SIZE"
          key-field="key"
          class="push-log-drawer-virtual-list h-full"
          :padding-top="4"
          :padding-bottom="8"
        >
          <template #default="{ item: chunk }">
            <div class="push-log-drawer-virtual-row grid grid-cols-2 gap-2 w-full box-border">
              <PushLogExpandItemCard
                v-for="(item, itemIndex) in chunk.items"
                :key="item.itemId || `${chunk.startIndex}-${itemIndex}`"
                :item="item"
                :row="row"
                :index="chunk.startIndex + itemIndex"
                :checked="isPicked(item.itemId)"
                disable-animation
                @update:checked="(checked) => handlePickChange(item.itemId, checked)"
              />
            </div>
          </template>
        </PushLogVirtualList>
        <n-spin v-else class="push-log-drawer-loading" description="加载商品列表…" />
      </div>
      <div v-else class="text-sm opacity-60 py-8 text-center flex-shrink-0">暂无商品明细</div>
    </n-drawer-content>
  </n-drawer>
</template>
