<template>
  <div class="page">
    <header class="head">
      <div><p class="eyebrow">{{ me.dept }} · {{ me.post }}</p><h1>学</h1><p class="sub">{{ me.practice_done ? '练习都做完了，真实任务已开放。随时可以回来重看各节点独立短片。' : '第一次来：先做完 3 个练习，真实任务才会打开。全是假数据，不会发到平台。' }}</p></div>
      <div class="acts"><button class="btn" @click="openHelp('learn')"><Icon name="help" />怎么用</button></div>
    </header>

    <section class="prac">
      <div v-for="p in PR" :key="p.k" class="pc card">
        <div class="ph"><span class="tag acc">{{ p.tag }}</span><span v-if="(me.practice?.[p.k] || 0) >= 3" class="tag grn">做完了</span><span v-else class="tag" :class="me.practice?.[p.k] ? 'amb' : 'red'">{{ me.practice?.[p.k] ? '做了 ' + me.practice[p.k] + '/3' : '还没做' }}</span></div>
        <h3>{{ p.title }}<Q k="learn-practice" /></h3><p class="muted">{{ p.desc }}</p>
        <div class="bar" style="margin: 12px 0"><i :style="{ width: ((me.practice?.[p.k] || 0) / 3) * 100 + '%', background: 'var(--grn)' }"></i></div>
        <button class="btn pri" @click="ui.practice = p.k">{{ (me.practice?.[p.k] || 0) >= 3 ? '再练一遍' : me.practice?.[p.k] ? '接着做' : '开始练习' }}</button>
      </div>
    </section>

    <section class="series">
      <h2>本版 V6 独立节点教程视频（Serena 女声 · 00:00 起播）<Q k="learn-video" /><span class="tag amb">待人工复核 · 一节点一片一专属子页</span></h2>
      <p class="muted">已全面清理旧版外接盘缺失视频与长片章节跳转，以下 21 个独立成片均配有独立 1080p 画面、千问 Serena 配音及可编辑源码包；含外部参考节点会显「此内容未经过审查」。</p>
      <div class="clips">
        <button v-for="n in nodeVideos" :key="n.node_id" class="clip" :class="{ seen: seen(n.node_id) }" @click="playNode(n)">
          <Icon name="play" />
          <span>
            <b>{{ n.node_id }} · {{ n.title }}</b>
            <em>{{ seen(n.node_id) ? '已学习' : '点击播放 00:00 短片' }} · {{ n.human_review_status === 'pending' ? '待人工复核' : n.coverage_status }}{{ n.external_review_status === 'unreviewed' ? ' · 含未审查外链' : '' }}</em>
          </span>
        </button>
      </div>
    </section>

    <section class="card wiki">
      <h3>钉钉 Wiki 专属子页与原生「教程与视频台账」</h3>
      <p class="muted">每个业务页面右上角「？」直达本节点独立成片（00:00）与专属 Wiki 子页；外部客服保留独立视图隔离管理。</p>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin: 12px 0">
        <button class="btn pri" @click="goTutorials">打开原生「教程与视频台账」（按节点查状态/源码/兜底）›</button>
        <a :href="WIKI.tutorial_index.u" target="_blank" rel="noopener" class="btn">节点教程总索引（Wiki）↗</a>
        <a :href="WIKI.sales_h5.u" target="_blank" rel="noopener" class="btn">同版双视角需求 H5 ↗</a>
        <a v-if="WIKI.employee_pdf.u" :href="WIKI.employee_pdf.u" target="_blank" rel="noopener" class="btn">员工操作手册 PDF ↗</a>
        <button class="btn" @click="again">一键从头再学（只重置学习进度）</button>
      </div>
      <p class="muted" style="margin-top: 6px">真实任务、库存、订单、审批、提成都不会动。</p>
    </section>
  </div>
</template>
<script setup>
import Q from './Q.vue'
import { computed, onMounted, ref } from 'vue'
import Icon from './Icon.vue'
import { state, loadAll } from './store.js'
import { ui, openHelp, openVideo, toast } from './ui.js'
import { WIKI } from './wiki.js'
import { post } from './api.js'

const me = computed(() => state.me || { practice: {}, watched: [], practice_done: true, dept: '', post: '' })
const PR = [
  { k: 'phys', tag: '实物', title: '二手 iPhone：上架 → 发货出库', desc: '核对价和图，发布上架（60 秒内可撤回），扫码核对后出库。' },
  { k: 'virt', tag: '虚拟', title: '星巴克券：发货检查 → 发卡密', desc: '发货检查拦住一单，提醒买家确认，再发卡密。' },
  { k: 'svc', tag: '服务', title: '安卓刷机：接单 → 约时间 → 交付 → 确认', desc: '服务订单按顺序走，每一步都有防呆。' }
]
const nodeVideos = ref([])
const seen = (k) => (me.value.watched || []).includes(k)
const playNode = (n) => openVideo({
  title: `${n.node_id}｜${n.title}`,
  src: n.local_video_url || `/videos/nodes/${n.node_id}.mp4`,
  timecode: n.timecode || '00:00',
  video_wiki_url: n.video_wiki_url,
  wiki_url: n.wiki_url,
  source_wiki_url: n.source_wiki_url,
  human_review_status: n.human_review_status || 'pending',
  unreviewed: n.external_review_status === 'unreviewed',
  note: n.video_source_status || '',
  key: n.node_id,
})
const goTutorials = () => { location.hash = '#/tutorials' }
async function again() { await post('/demo/learning/reset'); await loadAll(true); toast('学习进度已重置；真实业务没有动') }
onMounted(async () => {
  try {
    const actor = localStorage.getItem('erp_user') || 'chenxm'
    const r = await fetch(`/api/tutorials/ledger?actor=${encodeURIComponent(actor)}&scope=sales`)
    const d = await r.json()
    if (r.ok && d.ok) nodeVideos.value = d.nodes || []
  } catch { /* 离线兜底 */ }
})
</script>
<style scoped>
.page { padding: 34px 44px 80px; max-width: 1400px; } .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; } .acts svg { width: 18px; height: 18px; }
.eyebrow { color: var(--acc); font-weight: 700; font-size: 14px; } h1 { font-size: 38px; font-weight: 800; letter-spacing: -.02em; } .sub { color: var(--mute); margin-top: 8px; max-width: 720px; }
.prac { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin: 28px 0; }
.ph { display: flex; justify-content: space-between; } .pc h3 { font-size: 19px; margin: 12px 0 6px; line-height: 1.35; }
.series { margin-top: 34px; } .series h2 { display: flex; gap: 12px; align-items: center; font-size: 22px; flex-wrap: wrap; } .clips { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; margin-top: 14px; }
.clip { display: flex; align-items: center; gap: 12px; text-align: left; padding: 14px 16px; background: var(--panel); border-radius: 18px; box-shadow: var(--sh); transition: transform .12s; } .clip:hover { transform: translateY(-2px); } .clip svg { width: 28px; height: 28px; color: var(--acc); flex: none; }
.clip span { display: flex; flex-direction: column; gap: 3px; } .clip b { font-size: 14px; line-height: 1.35; } .clip em { font-style: normal; font-size: 12px; color: var(--mute); } .clip.seen { background: var(--grn-soft); } .clip.seen svg { color: var(--grn); }
.wiki { margin-top: 34px; }
</style>
