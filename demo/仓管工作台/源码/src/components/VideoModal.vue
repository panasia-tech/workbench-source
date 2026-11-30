<template>
  <div v-if="store.videoModal" class="mask" @click.self="store.videoModal = null">
    <div class="modal big">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <h3 style="margin:0"><Icon name="play" style="vertical-align:-4px;margin-right:6px;color:var(--acc)" />{{ store.videoModal.title }}</h3>
          <span class="tag acc mono">00:00 独立节点成片</span>
          <span class="tag amb">{{ store.videoModal.humanReviewStatus || '待人工复核' }}</span>
        </div>
        <button class="btn sm" @click="store.videoModal = null">关闭</button>
      </div>

      <div v-if="store.videoModal.unreviewedExternal" class="warn-ext">
        <b>此内容未经过审查：</b>当前条目关联外部参考素材，请按页面标识谨慎核对，勿直接当作本仓已审批口径。
      </div>

      <div class="vid-stage">
        <video
          v-if="store.videoModal.videoSrc"
          :key="store.videoModal.videoSrc"
          :src="store.videoModal.videoSrc"
          controls
          autoplay
          playsinline
          preload="metadata"
          style="width:100%;max-height:62vh;border-radius:8px;background:#111"
        >
          <track
            v-if="store.videoModal.srtSrc"
            :src="store.videoModal.srtSrc"
            kind="subtitles"
            srclang="zh"
            label="中文字幕"
          />
        </video>
        <div v-else class="vid-empty">
          <b>{{ store.videoModal.title }}</b>
          <p class="muted" style="margin:6px 0 0">本节点独立成片已上传钉钉知识库，可点击下方「钉钉看独立 MP4 (00:00) ↗」直接打开播放。</p>
        </div>
      </div>

      <div v-if="store.videoModal.wikiUrl || store.videoModal.videoUrl || store.videoModal.sourceArchiveUrl" class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">
        <a
          v-if="store.videoModal.wikiUrl"
          :href="store.videoModal.wikiUrl"
          target="_blank"
          rel="noopener"
          class="btn sm pri"
          style="text-decoration:none"
        >打开专属 Wiki 子页 ↗</a>
        <a
          v-if="store.videoModal.videoUrl"
          :href="store.videoModal.videoUrl"
          target="_blank"
          rel="noopener"
          class="btn sm"
          style="text-decoration:none"
        >钉钉看独立 MP4 (00:00) ↗</a>
        <a
          v-if="store.videoModal.sourceArchiveUrl"
          :href="store.videoModal.sourceArchiveUrl"
          target="_blank"
          rel="noopener"
          class="btn sm"
          style="text-decoration:none"
        >下载可编辑源码 (.tar.gz) ↗</a>
      </div>

      <p class="muted" style="font-size:13px;margin:6px 0 0">{{ store.videoModal.note || '按本节点真实流程与 Serena 官方预设音色独立录制：从 00:00 起播，禁止旧合并长片跳时间码。' }}</p>
    </div>
  </div>
</template>
<script setup>
import Icon from './Icon.vue'
import { store } from '../store/warehouseStore.js'
</script>
<style scoped>
.warn-ext {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #FEF3C7;
  border: 1.5px solid #D97706;
  color: #92400E;
  font-size: 13px;
}
.vid-empty {
  padding: 28px 20px;
  border-radius: 10px;
  border: 1.5px dashed var(--line);
  text-align: center;
}
</style>
