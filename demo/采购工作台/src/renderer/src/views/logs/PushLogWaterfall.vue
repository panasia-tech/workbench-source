<script setup>
import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  columnWidth: { type: Number, default: 250 },
  columns: { default: undefined },
  gap: { type: Number, default: 16 },
  getItemSize: { type: Function, default: undefined },
  getItemKey: { type: Function, default: (item, index) => index },
  animate: { type: Boolean, default: true },
  animationDuration: { default: 300 },
  ssrPlaceholderHeight: { default: 200 },
  virtual: { type: Boolean, default: false },
  virtualBuffer: { default: 500 }
})

const containerRef = ref(null)
const positions = ref([])
const containerWidth = ref(0)
const measuredSizes = ref(new Map())
const isClient = ref(false)

const itemsRef = toRef(props, 'items')
const columnWidthRef = toRef(props, 'columnWidth')
const columnsRef = toRef(props, 'columns')
const gapRef = toRef(props, 'gap')
const virtualRef = toRef(props, 'virtual')
const virtualBufferRef = toRef(props, 'virtualBuffer')

const breakpoints = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 }

function resolveColumnsByBreakpoint(columns, width) {
  let count = columns.default ?? 2
  if (width >= breakpoints.sm && columns.sm !== undefined) count = columns.sm
  if (width >= breakpoints.md && columns.md !== undefined) count = columns.md
  if (width >= breakpoints.lg && columns.lg !== undefined) count = columns.lg
  if (width >= breakpoints.xl && columns.xl !== undefined) count = columns.xl
  if (width >= breakpoints['2xl'] && columns['2xl'] !== undefined) count = columns['2xl']
  return count
}

const columnCount = computed(() => {
  const columns = columnsRef.value
  const width = containerWidth.value
  if (width === 0) return 1
  if (typeof columns === 'number') return Math.max(1, columns)
  if (typeof columns === 'object' && columns !== null) return resolveColumnsByBreakpoint(columns, width)
  const widthPerColumn = columnWidthRef.value
  const gap = gapRef.value
  const count = Math.floor((width + gap) / (widthPerColumn + gap))
  return Math.max(1, count)
})

const actualColumnWidth = computed(() => {
  const count = columnCount.value
  const gap = gapRef.value
  const width = containerWidth.value
  return width === 0 ? columnWidthRef.value : (width - (count - 1) * gap) / count
})

const containerHeight = computed(() => {
  if (positions.value.length === 0) return 0
  return Math.max(...positions.value.map((position) => position.y + position.height))
})

function calculatePositions() {
  const count = columnCount.value
  const columnWidth = actualColumnWidth.value
  const gap = gapRef.value
  const items = itemsRef.value
  if (count === 0 || items.length === 0) return []
  const columnHeights = Array.from({ length: count }, () => 0)
  const result = []
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
    const key = props.getItemKey(item, index)
    let height
    const measured = measuredSizes.value.get(key)
    if (measured !== undefined) {
      height = measured
    } else if (props.getItemSize) {
      const size = props.getItemSize(item, index)
      if (size && size.width > 0 && size.height > 0) height = (size.height / size.width) * columnWidth
      else height = props.ssrPlaceholderHeight
    } else {
      height = props.ssrPlaceholderHeight
    }
    const column = columnHeights.indexOf(Math.min(...columnHeights))
    const x = column * (columnWidth + gap)
    const y = columnHeights[column]
    result.push({ x, y, width: columnWidth, height, column })
    columnHeights[column] = y + height + gap
  }
  return result
}

let recalcTimer = null
function scheduleRecalculate() {
  if (recalcTimer) clearTimeout(recalcTimer)
  recalcTimer = setTimeout(() => {
    positions.value = calculatePositions()
    recalcTimer = null
  }, 16)
}

function recalculate() {
  if (recalcTimer) {
    clearTimeout(recalcTimer)
    recalcTimer = null
  }
  positions.value = calculatePositions()
}

function updateItemHeight(key, height) {
  const previous = measuredSizes.value.get(key)
  if (previous === undefined || Math.abs(previous - height) > 1) {
    const next = new Map(measuredSizes.value)
    next.set(key, height)
    measuredSizes.value = next
    scheduleRecalculate()
  }
}

let resizeObserver = null
function observeContainer() {
  if (!containerRef.value || typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0]
    if (!entry) return
    const width = entry.contentRect.width
    if (width !== containerWidth.value) containerWidth.value = width
  })
  resizeObserver.observe(containerRef.value)
  containerWidth.value = containerRef.value.offsetWidth
}

function disconnectContainer() {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
}

watch([itemsRef, columnCount, actualColumnWidth, gapRef], () => {
  recalculate()
}, { immediate: true })

watch(containerWidth, () => {
  recalculate()
})

const scrollTop = ref(0)
const viewportHeight = ref(0)
let scrollContainer = null
let scrollFrame = null

function readScroll() {
  if (scrollFrame !== null) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null
    if (scrollContainer === window) {
      scrollTop.value = window.scrollY
      viewportHeight.value = window.innerHeight
    } else if (scrollContainer instanceof HTMLElement) {
      scrollTop.value = scrollContainer.scrollTop
      viewportHeight.value = scrollContainer.clientHeight
    }
  })
}

function findScrollParent(element) {
  let parent = element.parentElement
  while (parent) {
    const overflowY = getComputedStyle(parent).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll') return parent
    parent = parent.parentElement
  }
  return window
}

function attachScroll() {
  if (!containerRef.value || !virtualRef.value) return
  scrollContainer = findScrollParent(containerRef.value)
  scrollContainer.addEventListener('scroll', readScroll, { passive: true })
  readScroll()
}

function detachScroll() {
  if (scrollContainer) {
    scrollContainer.removeEventListener('scroll', readScroll)
    scrollContainer = null
  }
  if (scrollFrame !== null) {
    cancelAnimationFrame(scrollFrame)
    scrollFrame = null
  }
}

const visibleItems = computed(() => {
  if (!virtualRef.value || positions.value.length === 0) {
    return itemsRef.value.map((item, index) => ({
      item,
      index,
      position: positions.value[index] || { x: 0, y: 0, width: actualColumnWidth.value, height: props.ssrPlaceholderHeight, column: 0 }
    }))
  }
  const buffer = virtualBufferRef.value
  let containerTop = 0
  if (containerRef.value) {
    if (scrollContainer === window) containerTop = containerRef.value.getBoundingClientRect().top + window.scrollY
    else if (scrollContainer instanceof HTMLElement) containerTop = containerRef.value.offsetTop - scrollContainer.offsetTop
  }
  const start = scrollTop.value - containerTop - buffer
  const end = scrollTop.value - containerTop + viewportHeight.value + buffer
  const result = []
  for (let index = 0; index < positions.value.length; index += 1) {
    const position = positions.value[index]
    if (position.y + position.height >= start && position.y <= end) {
      result.push({ item: itemsRef.value[index], index, position })
    }
  }
  return result
})

function itemStyle(position) {
  const style = {
    position: 'absolute',
    left: '0',
    top: '0',
    width: `${position.width}px`,
    transform: `translate3d(${position.x}px, ${position.y}px, 0)`
  }
  if (props.animate && isClient.value) {
    style.transition = `transform ${props.animationDuration}ms ease-out, opacity ${props.animationDuration}ms ease-out`
    style.willChange = 'transform'
  }
  return style
}

const containerStyle = computed(() => ({
  position: 'relative',
  width: '100%',
  height: `${containerHeight.value}px`
}))

const itemObservers = new Map()
function bindItemResize(item, index, element) {
  if (!element) return
  const key = props.getItemKey(item, index)
  const previous = itemObservers.get(key)
  if (previous) previous.disconnect()
  const observer = new ResizeObserver((entries) => {
    const entry = entries[0]
    if (entry) updateItemHeight(key, entry.contentRect.height)
  })
  observer.observe(element)
  itemObservers.set(key, observer)
}

function cleanupItemObservers() {
  if (!props.virtual) return
  const keys = new Set(visibleItems.value.map((entry) => props.getItemKey(entry.item, entry.index)))
  for (const [key, observer] of itemObservers) {
    if (!keys.has(key)) {
      observer.disconnect()
      itemObservers.delete(key)
    }
  }
}

watch(visibleItems, () => {
  cleanupItemObservers()
})

onMounted(() => {
  isClient.value = true
  observeContainer()
  attachScroll()
  recalculate()
})

onBeforeUnmount(() => {
  disconnectContainer()
  detachScroll()
  for (const observer of itemObservers.values()) observer.disconnect()
  itemObservers.clear()
})

watch(virtualRef, (value) => {
  detachScroll()
  if (value) attachScroll()
})

defineExpose({
  recalculate,
  getColumnCount: () => columnCount.value,
  getContainerHeight: () => containerHeight.value
})
</script>

<template>
  <div ref="containerRef" class="waterfall-container" :style="containerStyle">
    <div
      v-for="entry in visibleItems"
      :key="getItemKey(entry.item, entry.index)"
      :ref="(el) => bindItemResize(entry.item, entry.index, el)"
      class="waterfall-item"
      :style="itemStyle(entry.position)"
    >
      <slot
        :item="entry.item"
        :index="entry.index"
        :position="entry.position"
        :column-width="actualColumnWidth"
      />
    </div>
  </div>
</template>
