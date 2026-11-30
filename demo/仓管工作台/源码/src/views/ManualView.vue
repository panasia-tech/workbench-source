<template>
  <div class="page man">
    <header class="ph">
      <div>
        <h1>操作说明书<Q k="manual" /></h1>
        <p class="sub">按工作顺序查分步动作与直达视频 · 查大白话词典 · 查制度与档案目录</p>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <label class="man-search">
          <Icon name="search" />
          <input v-model="kw" placeholder="搜章节、词条或防呆做法…" aria-label="搜索说明书" />
        </label>
      </div>
    </header>

    <!-- 严格三页签：1. 模块操作指南 / 2. 业务词典 / 3. 制度与 Wiki 目录 -->
    <div class="seg" role="tablist" aria-label="说明书栏目切换" style="margin-bottom:14px">
      <button :class="{ on: tab === 'guide' }" @click="tab = 'guide'">1. 模块操作指南 ({{ chapters.length }})</button>
      <button :class="{ on: tab === 'terms' }" @click="tab = 'terms'">2. 业务词典 ({{ termCount }})</button>
      <button :class="{ on: tab === 'wiki' }" @click="tab = 'wiki'">3. 制度与 Wiki 目录</button>
    </div>

    <!-- Tab 1：左章导航 + 默认折叠卡 + 直挂 ▶ 看视频与本节点 PDF -->
    <div v-if="tab === 'guide'" class="guide-grid">
      <aside class="chap-rail" aria-label="操作章节目录">
        <div class="rail-head">工作模块导航</div>
        <button
          class="rail-item"
          :class="{ on: !activeChapId }"
          @click="activeChapId = ''"
        >
          <span>全部章节</span>
          <em>{{ chapters.length }}</em>
        </button>
        <button
          v-for="c in chapters"
          :key="c.id"
          class="rail-item"
          :class="{ on: activeChapId === c.id }"
          @click="activeChapId = activeChapId === c.id ? '' : c.id"
        >
          <span>{{ c.shortTitle }}</span>
          <small>{{ c.nodeId }}</small>
        </button>
      </aside>

      <div class="chap-list">
        <details
          v-for="c in shownChapters"
          :key="c.id"
          class="man-card"
          :open="Boolean(activeChapId === c.id || kw.trim())"
        >
          <summary>
            <div class="mc-left">
              <span class="mc-nid">{{ c.nodeId }}</span>
              <div>
                <b>{{ c.title }}</b>
                <p class="muted">{{ c.when }}</p>
              </div>
            </div>
            <div class="mc-acts" @click.stop.prevent>
              <button type="button" class="btn sm pri" @click="playNode(c.node)">
                <Icon name="play" />看视频
              </button>
              <a :href="c.pdfUrl" target="_blank" rel="noopener" class="btn sm" @click.stop>手册 PDF ↗</a>
              <span class="exp-tip">展开 ▾</span>
            </div>
          </summary>

          <div class="mc-body">
            <div class="mc-meta">
              <span><b>负责岗位：</b>{{ c.who }}</span>
              <span><b>过关标准：</b>{{ c.success }}</span>
            </div>
            <ol class="mc-steps">
              <li v-for="(s, i) in c.steps" :key="i">
                <span class="snum">{{ i + 1 }}</span>
                <span>{{ s }}</span>
              </li>
            </ol>
            <div v-if="c.guards.length" class="mc-guards">
              <div v-for="(g, gi) in c.guards" :key="gi" class="mg-row">
                <b>防呆拦截：</b>{{ g.pre }} → {{ g.block }}（正确做法：{{ g.tip || g.recover }}）
              </div>
            </div>
          </div>
        </details>

        <div v-if="!shownChapters.length" class="card">
          <b>没有找到对应操作章节</b> · 清空搜索或左侧选择「全部章节」即可恢复展示。
        </div>
      </div>
    </div>

    <!-- Tab 2：大白话业务词典（按分组展示） -->
    <div v-else-if="tab === 'terms'" class="terms-wrap">
      <div class="seg" style="margin-bottom:12px">
        <button :class="{ on: termGroup === '' }" @click="termGroup = ''">全部词条</button>
        <button
          v-for="g in GLOSSARY_GROUPS"
          :key="g.key"
          :class="{ on: termGroup === g.key }"
          @click="termGroup = g.key"
        >
          {{ g.title }}
        </button>
      </div>

      <div class="term-groups">
        <section v-for="grp in shownGlossaryGroups" :key="grp.key" class="card">
          <h3>{{ grp.title }} <small>{{ grp.items.length }} 条大白话解释</small></h3>
          <div class="tg-grid">
            <div v-for="item in grp.items" :key="item.term" class="tg-item">
              <b>{{ item.term }}</b>
              <p>{{ item.desc }}</p>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Tab 3：制度与 Wiki 目录 -->
    <div v-else class="wiki-wrap">
      <div class="wiki-cards">
        <article class="card wk-card">
          <div class="wk-badge">核心档案</div>
          <h3>公司共用业务链开场与交接规范</h3>
          <p class="muted">讲清采购建单、仓管验货、视觉上架、客服销售、打包出库与老板核销六站交接标准。</p>
          <div class="wk-foot">
            <a :href="TUTORIAL_LINKS.companyIntroDocUrl" target="_blank" rel="noopener" class="btn sm pri">打开共用开场文档 ↗</a>
            <a href="./pdfs/COMMON-00.pdf" target="_blank" rel="noopener" class="btn sm">开场速查 PDF ↗</a>
          </div>
        </article>

        <article class="card wk-card">
          <div class="wk-badge">全站索引</div>
          <h3>仓管 17 个作业节点视频与文档地图</h3>
          <p class="muted">对应左侧每个业务页面，每个节点独立录制实操短片与专属 Wiki 子页，零跳时间码。</p>
          <div class="wk-foot">
            <a :href="TUTORIAL_LINKS.v2IndexUrl" target="_blank" rel="noopener" class="btn sm pri">打开 Wiki 节点索引 ↗</a>
            <button class="btn sm" @click="go('tutorials')">进视频教程台账 ›</button>
          </div>
        </article>

        <article class="card wk-card">
          <div class="wk-badge">设计标准</div>
          <h3>极简留白与大白话工作台规范</h3>
          <p class="muted">一线界面用大白话、首屏聚焦待办、步骤收进问号抽屉、高频流程严整对齐。</p>
          <div class="wk-foot">
            <a :href="TUTORIAL_LINKS.uiCharterUrl" target="_blank" rel="noopener" class="btn sm pri">查看规范原文 ↗</a>
            <a :href="TUTORIAL_LINKS.wikiHomeUrl" target="_blank" rel="noopener" class="btn sm">仓管 Wiki 主目录 ↗</a>
          </div>
        </article>

        <article class="card wk-card">
          <div class="wk-badge warn">涉外参考说明</div>
          <h3>爱回收官网实采 100 款跨品类成色参考树</h3>
          <p class="muted">
            <b>此内容未经过审查</b>：仅用于对齐 33 个真实类目、100 款跨品类与 21 类标准模板的外观/屏幕/功能核对条目；我方已改成只传实拍凭证、不做现场估价。
          </p>
          <div class="wk-foot">
            <button class="btn sm pri" @click="go('standards')">查看标准模板库 ›</button>
          </div>
        </article>
      </div>

      <section class="card" style="margin-top:14px">
        <h3>按节点快速直达专属说明书 PDF 与 Wiki 子页 <small>严禁共用同一本大文档</small></h3>
        <div class="tblwrap">
          <table class="tbl">
            <thead>
              <tr><th>节点</th><th>章节名称</th><th>专属员工手册 PDF</th><th>专属 Wiki 子页</th><th>视频短片</th></tr>
            </thead>
            <tbody>
              <tr v-for="n in allNodes" :key="n.nodeId">
                <td class="mono"><b>{{ n.nodeId }}</b></td>
                <td>{{ n.title }}</td>
                <td><a :href="n.localPdfUrl || `./pdfs/${n.nodeId}.pdf`" target="_blank" rel="noopener">独立手册 PDF ↗</a></td>
                <td><a v-if="n.wikiUrl" :href="n.wikiUrl" target="_blank" rel="noopener">Wiki 子页 ↗</a></td>
                <td><button class="btn sm" @click="playNode(n)">▶ 00:00</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import { store, HELP_DICT, GLOSSARY, GLOSSARY_GROUPS, go } from '../store/warehouseStore.js'
import { TUTORIAL_LINKS, TUTORIAL_NODES, getCommonOpeningNode } from '../data/tutorialCatalog.js'

const tab = ref('guide')
const kw = ref('')
const activeChapId = ref('')
const termGroup = ref('')

const allNodes = computed(() => [getCommonOpeningNode(), ...TUTORIAL_NODES])

const chapters = computed(() => {
  return allNodes.value.map(n => {
    const h = HELP_DICT[n.helpKey] || {}
    return {
      id: n.nodeId,
      nodeId: n.nodeId,
      node: n,
      title: h.title || n.title,
      shortTitle: n.title.split('：')[0].split('、')[0].slice(0, 12),
      when: h.when || n.purpose,
      who: h.who || (n.roles || []).join('、'),
      success: h.success || (n.passCriteria || []).join('；'),
      steps: (h.steps && h.steps.length) ? h.steps : (n.operationSteps || []),
      guards: h.guards || [],
      pdfUrl: n.localPdfUrl || `./pdfs/${n.nodeId}.pdf`,
    }
  })
})

const shownChapters = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return chapters.value.filter(c => {
    if (!q && activeChapId.value && c.id !== activeChapId.value) return false
    if (!q) return true
    return [c.nodeId, c.title, c.when, c.who, ...c.steps].join(' ').toLowerCase().includes(q)
  })
})

const termCount = computed(() => Object.keys(GLOSSARY).length)

const shownGlossaryGroups = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return GLOSSARY_GROUPS
    .filter(g => !termGroup.value || g.key === termGroup.value)
    .map(g => ({
      ...g,
      items: g.terms
        .filter(t => GLOSSARY[t])
        .map(t => ({ term: t, desc: GLOSSARY[t] }))
        .filter(item => !q || item.term.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q))
    }))
    .filter(g => g.items.length > 0)
})

function playNode(n) {
  store.videoModal = {
    title: `${n.nodeId}｜${n.title}`,
    videoSrc: n.localVideoUrl || `./media/nodes/${n.nodeId}.mp4`,
    srtSrc: n.srtUrl || `./media/nodes/${n.nodeId}.srt`,
    wikiUrl: n.wikiUrl || '',
    videoUrl: n.videoUrl || '',
    sourceArchiveUrl: n.sourceArchiveUrl || '',
    humanReviewStatus: n.humanReviewStatus || '待人工复核',
    note: `${n.purpose || n.title}（${n.nodeId} · 00:00 起播）`
  }
}
</script>

<style scoped>
.man-search { display: flex; align-items: center; gap: 7px; height: 34px; width: 250px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--mute); }
.man-search svg { width: 15px; height: 15px; flex: none; }
.man-search input { border: 0; outline: 0; background: none; flex: 1; min-width: 0; font-size: 13px; color: var(--ink); }

.guide-grid { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 16px; align-items: start; }
.chap-rail { position: sticky; top: 14px; background: var(--panel); border: 1px solid var(--line); border-radius: var(--r); padding: 10px; display: grid; gap: 3px; max-height: calc(100vh - 160px); overflow-y: auto; }
.rail-head { font-size: 12px; font-weight: 700; color: var(--mute); padding: 4px 8px 6px; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
.rail-item { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 9px; border-radius: 7px; font-size: 12.5px; font-weight: 600; color: var(--ink2); text-align: left; }
.rail-item small, .rail-item em { font-style: normal; font-size: 11px; color: var(--mute); }
.rail-item:hover { background: var(--soft); color: var(--ink); }
.rail-item.on { background: var(--acc-soft); color: var(--acc); }

.chap-list { display: grid; gap: 10px; }
.man-card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; }
.man-card > summary { list-style: none; cursor: pointer; padding: 12px 15px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.man-card > summary::-webkit-details-marker { display: none; }
.man-card > summary:hover { background: var(--soft); }
.mc-left { display: flex; align-items: flex-start; gap: 10px; min-width: 0; flex: 1; }
.mc-nid { flex: none; padding: 2px 7px; border-radius: 6px; background: var(--soft); border: 1px solid var(--line); font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; font-weight: 700; color: var(--ink2); margin-top: 2px; }
.mc-left b { font-size: 14.5px; color: var(--ink); display: block; }
.mc-left p { font-size: 12.5px; margin-top: 2px; line-height: 1.45; }
.mc-acts { display: flex; align-items: center; gap: 7px; flex: none; }
.mc-acts a { text-decoration: none; }
.exp-tip { font-size: 12px; color: var(--mute); font-weight: 600; margin-left: 4px; }

.mc-body { padding: 12px 15px 15px; border-top: 1px solid var(--line); background: var(--soft); display: grid; gap: 10px; }
.mc-meta { display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 12.5px; color: var(--ink2); }
.mc-steps { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 13px; color: var(--ink2); }
.mc-steps li { display: grid; grid-template-columns: 20px 1fr; gap: 8px; align-items: start; }
.snum { width: 20px; height: 20px; border-radius: 50%; background: var(--acc-soft); color: var(--acc); font-size: 11px; font-weight: 800; display: grid; place-items: center; }
.mc-guards { display: grid; gap: 5px; }
.mg-row { padding: 7px 10px; border-radius: 8px; background: var(--panel); border: 1px solid var(--line); font-size: 12.5px; color: var(--ink2); }

.term-groups { display: grid; gap: 14px; }
.tg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: stretch; }
.tg-item { padding: 11px 13px; border-radius: 9px; background: var(--soft); border: 1px solid var(--line); display: flex; flex-direction: column; height: 100%; }
.tg-item b { font-size: 14px; color: var(--acc); margin-bottom: 4px; }
.tg-item p { font-size: 13px; line-height: 1.5; color: var(--ink2); margin: 0; }

.wiki-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-items: stretch; }
.wk-card { display: flex; flex-direction: column; height: 100%; gap: 8px; }
.wk-badge { align-self: flex-start; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 5px; background: var(--acc-soft); color: var(--acc); }
.wk-badge.warn { background: var(--amb-soft); color: var(--amb-ink); }
.wk-card h3 { margin: 0; font-size: 16px; }
.wk-card p { font-size: 13px; line-height: 1.5; }
.wk-foot { margin-top: auto; padding-top: 8px; display: flex; gap: 8px; flex-wrap: wrap; }
.wk-foot a { text-decoration: none; }
</style>
