<template>
  <n-modal
    :show="procurement.videoModal.open"
    preset="card"
    :title="`${currentNode?.nodeId || ''} · ${currentNode?.shortTitle || '实操短片'}`"
    style="width: min(860px, 92vw)"
    :bordered="false"
    segmented
    @update:show="(val) => !val && procurement.closeVideoTutorial()"
  >
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
        <span>所属阶段：{{ currentNode?.businessStage }} · 适用岗位：{{ currentNode?.targetRole }}</span>
        <span>时长：{{ currentNode?.duration }} · 从 00:00 起播</span>
      </div>

      <div v-if="videoError" class="rounded overflow-hidden border" style="border-color: var(--n-border-color); background: #141418">
        <img
          v-if="currentNode?.thumbUrl"
          :src="currentNode.thumbUrl"
          :alt="currentNode?.shortTitle"
          style="width: 100%; max-height: 44vh; object-fit: contain; display: block"
        />
        <n-alert type="info" :bordered="false" title="本节 16:9 实操短片正在后台合成中（Serena 配音 + 屏幕圈注）">
          可先对照封面图与下方要点，或回本页点开「操作说明 / 使用教程」；合成完毕刷新即可从 00:00 播放。
        </n-alert>
      </div>
      <video
        v-else
        ref="videoRef"
        :key="currentNode?.nodeId"
        :src="currentNode?.localVideoPath"
        :poster="currentNode?.thumbUrl"
        controls
        autoplay
        playsinline
        preload="auto"
        style="width: 100%; max-height: 58vh; border-radius: 6px; background: #000"
        @loadedmetadata="onLoadedMeta"
        @error="onVideoError"
      />

      <div class="text-xs leading-relaxed opacity-85">
        {{ currentNode?.summary }}
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <n-button size="small" :disabled="currentIdx <= 0" @click="stepNode(-1)">上一节</n-button>
          <n-button size="small" :disabled="currentIdx >= NODE_TUTORIALS.length - 1" @click="stepNode(1)">
            下一节
          </n-button>
        </div>
        <div class="flex items-center gap-2">
          <n-button
            v-if="currentNode?.wikiUrl"
            size="small"
            secondary
            tag="a"
            :href="currentNode.wikiUrl"
            target="_blank"
            rel="noreferrer"
          >
            打开钉钉 Wiki ↗
          </n-button>
          <n-button size="small" type="primary" @click="procurement.closeVideoTutorial()">关闭</n-button>
        </div>
      </div>
    </div>
  </n-modal>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { NAlert, NButton, NModal } from 'naive-ui'
import { useProcurementStore } from '@/stores/procurement.js'
import { NODE_MAP, NODE_TUTORIALS } from '@/data/tutorials.js'

const procurement = useProcurementStore()
const videoRef = ref(null)
const videoError = ref(false)

const currentNode = computed(() => NODE_MAP[procurement.videoModal.nodeId] || NODE_TUTORIALS[0])
const currentIdx = computed(() =>
  NODE_TUTORIALS.findIndex((n) => n.nodeId === currentNode.value?.nodeId)
)

function onLoadedMeta() {
  videoError.value = false
  if (videoRef.value) {
    try {
      videoRef.value.currentTime = 0
    } catch {}
  }
}

function onVideoError() {
  videoError.value = true
}

function stepNode(delta) {
  const next = NODE_TUTORIALS[currentIdx.value + delta]
  if (next) procurement.openVideoTutorial(next.nodeId)
}

watch(
  () => [procurement.videoModal.open, procurement.videoModal.nodeId],
  async ([open]) => {
    if (open) {
      videoError.value = false
      await nextTick()
      if (videoRef.value) {
        try {
          videoRef.value.currentTime = 0
        } catch {}
      }
    }
  }
)
</script>
