<script setup>
import { NSkeleton } from 'naive-ui'

const props = defineProps({
  count: { type: Number, default: 10 }
})

const mediaHeights = [176, 198, 164, 188, 172, 204, 168, 192, 180, 200]

function mediaHeight(index) {
  return mediaHeights[(index - 1) % mediaHeights.length]
}

const items = Array.from({ length: props.count }, (_, index) => index + 1)
</script>

<template>
  <div class="push-log-waterfall-skeleton" aria-busy="true" aria-label="加载中">
    <div v-for="item in items" :key="item" class="push-log-wf-skel">
      <div class="push-log-wf-skel__head">
        <n-skeleton :height="'18px'" :width="'52px'" :sharp="false" />
        <n-skeleton :height="'11px'" :width="'118px'" />
      </div>
      <div class="push-log-wf-skel__card">
        <div class="push-log-wf-skel__media" :style="{ height: `${mediaHeight(item)}px` }">
          <n-skeleton :height="'100%'" :width="'100%'" sharp />
          <span class="push-log-wf-skel__check" />
          <span class="push-log-wf-skel__seller" />
        </div>
        <div class="push-log-wf-skel__body">
          <n-skeleton :height="'13px'" :width="'94%'" />
          <n-skeleton :height="'13px'" :width="'72%'" />
          <n-skeleton :height="'16px'" :width="'44px'" class="push-log-wf-skel__price" />
          <n-skeleton :height="'11px'" :width="'82%'" />
          <n-skeleton :height="'11px'" :width="'58%'" />
          <div class="push-log-wf-skel__btns">
            <n-skeleton
              v-for="button in 5"
              :key="button"
              :height="'22px'"
              :width="button === 5 ? '64px' : '40px'"
              :sharp="false"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
