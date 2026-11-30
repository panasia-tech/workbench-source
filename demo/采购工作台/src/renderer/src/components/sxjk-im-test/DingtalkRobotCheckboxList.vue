<script setup>
import { NScrollbar, NCheckboxGroup, NCheckbox, NTooltip, NButton, NIcon } from 'naive-ui'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] },
  reloading: { type: Boolean, default: !1 }
})
const emit = defineEmits(["update:modelValue", "add", "reload"])

function k(l) {
  emit("update:modelValue", Array.isArray(l) ? l : [])
}
</script>

<template>
  <div class="dingtalk-robot-checks w-full min-w-0">
    <div class="dingtalk-robot-checks__box">
      <n-scrollbar style="max-height: 168px">
        <n-checkbox-group :value="modelValue" class="dingtalk-robot-checks__group" @update:value="k">
          <template v-for="u in options" :key="String(u.value)">
            <n-tooltip
              v-if="u.disabled && u.disableReason"
              placement="top-start"
              :show-arrow="true"
              :style="{ maxWidth: 'min(400px, 92vw)' }"
            >
              <template #trigger>
                <n-checkbox :value="u.value" disabled>
                  <span class="dingtalk-robot-checks__label dingtalk-robot-checks__label--bad">{{ u.label }} <span class="dingtalk-robot-checks__badge">不可选</span></span>
                </n-checkbox>
              </template>
              <div class="text-xs leading-relaxed whitespace-pre-wrap">{{ u.disableReason }}</div>
            </n-tooltip>
            <n-checkbox v-else :value="u.value" :disabled="!!u.disabled">
              <span class="dingtalk-robot-checks__label">{{ u.label }}</span>
            </n-checkbox>
          </template>
        </n-checkbox-group>
        <p v-if="!options.length" class="text-xs opacity-70 m-0 px-1 py-1 leading-snug"> 还没有机器人，请先添加 </p>
      </n-scrollbar>
    </div>
    <div class="dingtalk-robot-checks__actions">
      <n-button text type="primary" size="tiny" class="!justify-start" @click="emit('add')">
        <template #icon>
          <n-icon :size="14">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
            </svg>
          </n-icon>
        </template>
        添加机器人
      </n-button>
      <n-tooltip placement="top">
        <template #trigger>
          <n-button text type="primary" size="tiny" :loading="reloading" class="!justify-start" @click="emit('reload')">
            <template #icon>
              <n-icon :size="14">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.65 6.35A7.95 7.95 0 0 0 12 4V1L7 6l5 5V7c2.76 0 5 2.24 5 5a5 5 0 0 1-8.9 3.1L6.24 17.9A7 7 0 0 0 19 13c0-3.87-3.13-7-7-7zM6.35 17.65A7.95 7.95 0 0 0 12 20v3l5-5-5-5v3a5 5 0 0 1-5-5c0-1.07.34-2.06.92-2.88L6.11 8.24A7.96 7.96 0 0 0 4 13c0 3.87 3.13 7 7 7 .17 0 .33 0 .5-.02a8 8 0 0 1-5.15-2.33z" />
                </svg>
              </n-icon>
            </template>
            重新加载
          </n-button>
        </template>
        重新拉取最新钉钉机器人
      </n-tooltip>
    </div>
  </div>
</template>
