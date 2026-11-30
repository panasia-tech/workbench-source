<template>
  <n-modal
    :show="procurement.lightbox.open"
    preset="card"
    :title="procurement.lightbox.title || '商品冻结快照原图'"
    style="width: min(900px, 92vw)"
    :bordered="false"
    segmented
    @update:show="(val) => !val && procurement.closeLightbox()"
  >
    <div class="flex flex-col gap-3">
      <div v-if="procurement.lightbox.meta" class="text-xs opacity-75">
        {{ procurement.lightbox.meta }}
      </div>
      <n-image-group>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
          <n-image
            v-for="(imgUrl, idx) in procurement.lightbox.images"
            :key="`${imgUrl}-${idx}`"
            :src="imgUrl"
            object-fit="cover"
            class="w-full rounded border"
            style="height: 180px; border-color: var(--n-border-color)"
          />
        </div>
      </n-image-group>
    </div>
  </n-modal>
</template>

<script setup>
import { NImage, NImageGroup, NModal } from 'naive-ui'
import { useProcurementStore } from '@/stores/procurement.js'

const procurement = useProcurementStore()
</script>
