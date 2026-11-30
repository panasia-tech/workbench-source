<template>
  <div v-if="ui.video" class="mask" @click.self="close">
    <div class="sheet">
      <div class="top">
        <div class="tl">
          <h3>{{ ui.video.title }}</h3>
          <span v-if="ui.video.timecode" class="tag grn">{{ ui.video.timecode }} 起播</span>
          <span v-if="ui.video.human_review_status === 'pending'" class="tag amb">待人工复核</span>
          <span v-if="ui.video.unreviewed" class="tag red">此内容未经过审查</span>
        </div>
        <button class="x" @click="close"><Icon name="close" /></button>
      </div>
      <div v-if="ui.video.unreviewed" class="warn-strip">
        ⚠ 第三方外部参考提示：<b>「此内容未经过审查」</b>，仅作线索对照，严禁未经核实直接复用。
      </div>
      <div class="player-wrap">
        <video v-if="!failed" :src="ui.video.src" controls autoplay playsinline @error="failed = true" @ended="done"></video>
        <div v-if="!failed && ui.video.unreviewed" class="wm-overlay">此内容未经过审查</div>
      </div>
      <div v-if="failed" class="miss">
        <p><b>当前离线或静态包未内嵌该大体积 MP4（<code>{{ ui.video.src }}</code>）。</b></p>
        <p>请通过本机演示服务播放本文件，或直接点击下方按钮前往钉钉 Wiki 观看字节回读认证过的本节点独立成片（<code>00:00</code> 起播）：</p>
        <div class="miss-acts">
          <a v-if="ui.video.video_wiki_url" :href="ui.video.video_wiki_url" target="_blank" rel="noopener" class="btn pri sm">打开钉钉 Wiki 独立成片（00:00）↗</a>
          <a v-if="ui.video.wiki_url" :href="ui.video.wiki_url" target="_blank" rel="noopener" class="btn sm">打开本节点专属 Wiki 子页 ↗</a>
        </div>
      </div>
      <p v-if="ui.video.note" class="note">{{ ui.video.note }}</p>
      <div class="foot">
        <button class="btn" @click="done">我看完了</button>
        <a v-if="ui.video.video_wiki_url" :href="ui.video.video_wiki_url" target="_blank" rel="noopener" class="btn sm">钉钉 Wiki 独立播放 ↗</a>
        <a v-if="ui.video.source_wiki_url" :href="ui.video.source_wiki_url" target="_blank" rel="noopener" class="btn sm">下载可编辑源码包 ↗</a>
        <span class="muted">看完会记进「学」里的进度</span>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, watch } from 'vue'
import Icon from './Icon.vue'
import { ui, toast } from './ui.js'
import { post } from './api.js'
const failed = ref(false)
watch(() => ui.video, () => (failed.value = false))
const close = () => (ui.video = null)
async function done() {
  if (ui.video?.key) { try { await post('/demo/watched', { key: ui.video.key }); toast('已记进学习进度') } catch { /* 记不上也不挡着看 */ } }
  close()
}
</script>
<style scoped>
.mask { position: fixed; inset: 0; background: rgba(8, 12, 22, .66); z-index: 80; display: flex; align-items: center; justify-content: center; padding: 28px; backdrop-filter: blur(4px); }
.sheet { background: var(--panel); border-radius: 26px; padding: 22px 24px; width: min(980px, 100%); box-shadow: var(--sh-up); }
.top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 12px; }
.tl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.top h3 { font-size: 18px; margin: 0; }
.x { width: 34px; height: 34px; border-radius: 50%; background: var(--soft); display: flex; align-items: center; justify-content: center; flex: none; } .x svg { width: 18px; height: 18px; }
.warn-strip { background: #fef2f2; color: #991b1b; border: 1px solid #fca5a5; border-radius: 10px; padding: 8px 12px; margin-bottom: 10px; font-size: 13px; }
.player-wrap { position: relative; }
.wm-overlay { position: absolute; top: 14px; right: 16px; background: rgba(185, 28, 28, 0.88); color: #fff; font-weight: 800; font-size: 13px; padding: 4px 10px; border-radius: 999px; pointer-events: none; }
video { width: 100%; max-height: 62vh; border-radius: 16px; background: #000; display: block; }
.miss { background: var(--amb-soft); color: var(--amb-ink); border-radius: 16px; padding: 22px 24px; line-height: 1.6; } .miss code { font-size: 12px; word-break: break-all; }
.miss-acts { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.note { margin-top: 10px; font-size: 13px; color: var(--amb-ink); background: var(--amb-soft); border-radius: 10px; padding: 7px 12px; }
.foot { display: flex; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
</style>
