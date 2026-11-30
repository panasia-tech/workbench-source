<script setup>
import { ref } from 'vue'
import { NScrollbar, NVirtualList } from 'naive-ui'

const props = defineProps({
  scrollbarProps: { type: Object, default: undefined },
  items: { type: Array, default: () => [] },
  itemSize: { type: Number, default: undefined },
  itemResizable: { type: Boolean, default: undefined },
  itemsStyle: { default: undefined },
  visibleItemsTag: { default: undefined },
  visibleItemsProps: { default: undefined },
  ignoreItemResize: { type: Boolean, default: undefined },
  keyField: { type: String, default: 'key' },
  defaultScrollKey: { type: [Number, String], default: undefined },
  defaultScrollIndex: { type: Number, default: undefined },
  paddingTop: { type: [Number, String], default: 0 },
  paddingBottom: { type: [Number, String], default: 0 },
  onScroll: { type: Function, default: undefined },
  onResize: { type: Function, default: undefined },
  onWheel: { type: Function, default: undefined }
})

const scrollbarInstRef = ref(null)
const virtualListInstRef = ref(null)

function sync() {
  scrollbarInstRef.value?.sync()
}

function handleScroll(event) {
  sync()
  props.onScroll?.(event)
}

function handleResize(event) {
  sync()
  props.onResize?.(event)
}

function handleWheel(event) {
  props.onWheel?.(event)
}

function scrollTo(index, offset) {
  if (typeof index === 'number') virtualListInstRef.value?.scrollTo(index, offset ?? 0)
  else virtualListInstRef.value?.scrollTo(index)
}

function getScrollContainer() {
  return virtualListInstRef.value?.listElRef
}

function getScrollContent() {
  return virtualListInstRef.value?.itemsElRef
}

defineExpose({
  scrollTo,
  scrollbarInstRef,
  virtualListInstRef,
  getScrollContainer,
  getScrollContent
})
</script>

<template>
  <n-scrollbar
    ref="scrollbarInstRef"
    v-bind="scrollbarProps"
    :container="getScrollContainer"
    :content="getScrollContent"
  >
    <n-virtual-list
      ref="virtualListInstRef"
      :show-scrollbar="false"
      :items="items"
      :item-size="itemSize"
      :item-resizable="itemResizable"
      :items-style="itemsStyle"
      :visible-items-tag="visibleItemsTag"
      :visible-items-props="visibleItemsProps"
      :ignore-item-resize="ignoreItemResize"
      :key-field="keyField"
      :default-scroll-key="defaultScrollKey"
      :default-scroll-index="defaultScrollIndex"
      :padding-top="paddingTop"
      :padding-bottom="paddingBottom"
      @scroll="handleScroll"
      @resize="handleResize"
      @wheel="handleWheel"
    >
      <template #default="{ item, index }">
        <slot :item="item" :index="index" />
      </template>
    </n-virtual-list>
  </n-scrollbar>
</template>
