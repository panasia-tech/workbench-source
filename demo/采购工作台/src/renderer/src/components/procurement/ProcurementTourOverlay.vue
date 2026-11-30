<template>
  <Teleport to="body">
    <n-card
      v-if="procurement.tourState.active && currentStep"
      size="small"
      :bordered="true"
      class="procurement-tour-card"
      style="
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 2600;
        width: 390px;
        max-width: calc(100vw - 32px);
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42);
        border: 2px solid var(--theme-primary-color, #f0a020);
      "
    >
      <div class="flex items-center justify-between gap-2 mb-2">
        <n-tag size="small" type="warning" :bordered="false">
          🧭 交互引导 第 {{ procurement.tourState.stepIndex + 1 }} / {{ steps.length }} 步
        </n-tag>
        <n-button size="tiny" tertiary @click="closeTour">结束引导</n-button>
      </div>
      <div class="font-semibold text-sm mb-1">{{ currentStep.title }}</div>
      <div class="text-xs opacity-80 leading-relaxed mb-3">{{ currentStep.text }}</div>
      <div class="flex items-center justify-between">
        <n-button size="small" :disabled="procurement.tourState.stepIndex === 0" @click="procurement.stepTour(-1)">
          上一步
        </n-button>
        <n-button
          v-if="procurement.tourState.stepIndex < steps.length - 1"
          size="small"
          type="primary"
          @click="procurement.stepTour(1)"
        >
          下一步 →
        </n-button>
        <n-button v-else size="small" type="primary" @click="closeTour">✓ 我学会了</n-button>
      </div>
    </n-card>
  </Teleport>
</template>

<script setup>
import { computed, onUnmounted, watch } from 'vue'
import { NButton, NCard, NTag } from 'naive-ui'
import { useProcurementStore } from '@/stores/procurement.js'
import { PAGE_TOURS } from '@/data/tutorials.js'

const procurement = useProcurementStore()

const steps = computed(() => PAGE_TOURS[procurement.tourState.pageKey] || PAGE_TOURS.home)
const currentStep = computed(() => steps.value[procurement.tourState.stepIndex] || null)

function clearHighlights() {
  if (typeof document === 'undefined') return
  document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'))
}

function applyHighlight() {
  clearHighlights()
  if (!procurement.tourState.active || !currentStep.value || typeof document === 'undefined') return
  const el = document.querySelector(`[data-tour="${currentStep.value.target}"]`)
  if (el) {
    el.classList.add('tour-spotlight')
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

function closeTour() {
  clearHighlights()
  procurement.endTour()
}

watch(
  () => [procurement.tourState.active, procurement.tourState.pageKey, procurement.tourState.stepIndex],
  () => setTimeout(applyHighlight, 80),
  { immediate: true }
)

onUnmounted(clearHighlights)
</script>

<style>
.tour-spotlight {
  position: relative;
  outline: 2px solid var(--theme-primary-color, #f0a020) !important;
  outline-offset: 3px;
  border-radius: 8px;
  box-shadow: 0 0 0 4px rgba(240, 160, 32, 0.22);
  transition: box-shadow 0.25s ease;
}
</style>
