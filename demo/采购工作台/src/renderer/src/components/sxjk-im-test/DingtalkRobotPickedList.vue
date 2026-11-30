<script setup>
import { computed } from 'vue'
import { NIcon, NButton, NScrollbar } from 'naive-ui'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] }
})
const emit = defineEmits(["update:modelValue"])

const items = computed(() => {
  const u = Array.isArray(props.modelValue) ? props.modelValue : []
  const h = new Map((props.options || []).map(p => [p.value, p]))
  return u.map(p => {
    const A = h.get(p)
    const N = Math.floor(Number(p))
    return {
      value: p,
      label: String(A?.label || "").trim() || (Number.isFinite(N) && N >= 0 ? `机器人 ${N + 1}` : String(p)),
      unavailable: !!A?.disabled
    }
  })
})
function o(u) {
  const h = (Array.isArray(props.modelValue) ? props.modelValue : []).filter(p => p !== u)
  emit("update:modelValue", h)
}
</script>

<template>
  <div v-if="items.length" class="dingtalk-robot-picked">
    <n-scrollbar style="max-height: 132px">
      <div class="dingtalk-robot-picked__list">
        <div v-for="p in items" :key="String(p.value)" class="dingtalk-robot-picked__item">
          <span class="dingtalk-robot-picked__name truncate" :class="{ 'dingtalk-robot-picked__name--bad': p.unavailable }">{{ p.label }}</span>
          <n-button text size="tiny" class="dingtalk-robot-picked__del shrink-0" @click="o(p.value)">
            <template #icon>
              <n-icon :size="14">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </n-icon>
            </template>
          </n-button>
        </div>
      </div>
    </n-scrollbar>
  </div>
</template>
