<template>
  <div v-if="h" class="mask" @click.self="closeHelp">
    <aside ref="drawerEl" class="drawer" role="dialog" :aria-label="h.title || '操作帮助'">
      <header class="hd-head">
        <div class="hd-head-main">
          <!-- L1 › L2 › L3 层级面包屑：支持一键跳看上级总览或 L2 模块 -->
          <nav class="hd-crumb" aria-label="帮助层级导航">
            <button type="button" class="crumb-btn" :class="{ cur: isL1 }" @click="jumpHelp('common-overview')">
              L1 仓管总览 (COMMON-00)
            </button>
            <template v-if="!isL1">
              <span class="sep">›</span>
              <button
                type="button"
                class="crumb-btn"
                :class="{ cur: !isL3Node }"
                @click="jumpHelp(activeNode.helpKey)"
              >
                L2 {{ activeNode.nodeId }} {{ activeNode.title }}
              </button>
            </template>
            <template v-if="isL3Node">
              <span class="sep">›</span>
              <span class="crumb-cur">L3 {{ h.title }}</span>
            </template>
          </nav>

          <h2>{{ h.title }}</h2>
          <p class="hd-lead">{{ h.when }}</p>
        </div>
        <button class="x" @click="closeHelp" aria-label="关闭帮助"><Icon name="close" /></button>
      </header>

      <!-- 首屏置顶：置顶教程媒体区（16:9实录封面 + 播放本节点短片 + 专属独立PDF + 复核点） -->
      <section class="ledger-box">
        <div class="lb-bar">
          <div class="lb-bar-l">
            <span class="lb-pin">置顶教程</span>
            <code>{{ isL3Node ? `L3 · ${store.helpKey}` : activeNode.nodeId }}</code>
            <span class="lb-dur">{{ nodeDuration }} · 00:00 起播</span>
          </div>
          <span class="lb-stat">
            <i class="dot" :class="isReviewed ? 'grn' : 'amb'" />
            {{ isReviewed ? '已人工复核' : '待人工复核' }}
          </span>
        </div>

        <div v-if="isL3Node" class="l3-warn">
          本 L3 子节点独立微短片待补（当前提供上级 L2 <b>{{ activeNode.nodeId }}</b> 独立短片参考；右侧 PDF 为本 L3 专属单页速查卡）
        </div>

        <div class="lb-main">
          <button
            type="button"
            class="lb-thumb"
            :aria-label="`播放 ${activeNode.nodeId} 独立短片`"
            @click="playNodeVideo"
          >
            <img :src="thumbSrc" :alt="activeNode.title" />
            <span class="lb-play-btn" aria-hidden="true">▶</span>
            <span class="lb-thumb-dur">{{ nodeDuration }}</span>
          </button>

          <div class="lb-info">
            <p class="lb-title">{{ activeNode.videoChapterTitle || activeNode.title }}</p>
            <div class="lb-pri-acts">
              <button type="button" class="btn sm pri" @click="playNodeVideo">
                <Icon name="play" />{{ isL3Node ? '播放上级 L2 短片' : '播放本节点独立短片' }}
              </button>
              <a
                :href="nodePdfUrl"
                target="_blank"
                rel="noopener"
                class="btn sm lb-pdf-btn"
              >
                员工操作手册 PDF ↗
              </a>
            </div>
            <div class="lb-sub-links">
              <a v-if="activeNode.wikiUrl" :href="activeNode.wikiUrl" target="_blank" rel="noopener">专属 Wiki 子页 ↗</a>
              <span v-if="activeNode.wikiUrl && activeNode.videoUrl" class="sep">·</span>
              <a v-if="activeNode.videoUrl" :href="activeNode.videoUrl" target="_blank" rel="noopener">Wiki 独立成片（00:00）↗</a>
              <span class="sep">·</span>
              <button type="button" class="txt-link" @click="toLedger(activeNode.nodeId)">教程台账 ›</button>
              <span class="sep">·</span>
              <button type="button" class="txt-link" @click="toManual">完整说明书 ›</button>
            </div>
          </div>
        </div>

        <div class="slot-strip">
          <span><b>① 同类通用教程</b>：视频/Wiki/专属PDF已配齐</span>
          <span class="sep">｜</span>
          <span><b>② 主管手把手实操</b>：待 {{ activeNode.supervisor || '周卫东' }} 补录 · <button type="button" class="txt-link" @click="toLedger(activeNode.nodeId)">去台账绑定 ›</button></span>
        </div>
      </section>

      <!-- 1. 职责与边界 -->
      <section class="hd-sec">
        <div class="hd-sec-head">
          <h4>1. 职责与边界</h4>
        </div>
        <dl class="hd-kv">
          <dt>执行岗位</dt>
          <dd>{{ h.who }}</dd>
          <dt>完成标准</dt>
          <dd><span class="inline-stat"><i class="dot grn" />{{ h.success }}</span></dd>
          <dt>停手升级</dt>
          <dd><span class="inline-stat"><i class="dot red" />{{ h.stop }}</span></dd>
        </dl>
      </section>

      <!-- 2. 按顺序操作 -->
      <section v-if="(h.steps || []).length" class="hd-sec">
        <div class="hd-sec-head">
          <h4>2. 按顺序操作</h4>
          <button v-if="hasTour" type="button" class="btn sm" @click="startGuide">
            <Icon name="play" />开始手把手导览
          </button>
        </div>
        <ol class="hd-steps">
          <li v-for="(s, i) in h.steps" :key="i">
            <span class="step-num">{{ i + 1 }}</span>
            <span>{{ s }}</span>
          </li>
        </ol>
      </section>

      <!-- 3. 防呆与异常处理 -->
      <section v-if="(h.guards || []).length" class="hd-sec">
        <div class="hd-sec-head">
          <h4>3. 防呆与异常处理</h4>
        </div>
        <div class="hd-guards">
          <div v-for="(g, i) in h.guards" :key="i" class="hd-guard-row">
            <div class="gr-top">
              <b>{{ g.pre }}</b>
              <span v-if="g.owner" class="gr-owner">协同/责任：{{ g.owner }}</span>
            </div>
            <p class="gr-desc">
              <b>系统拦截：</b>{{ g.block }}
              <span v-if="g.tip || g.recover">　<b>正确做法：</b>{{ g.tip || g.recover }}</span>
            </p>
          </div>
        </div>
      </section>

      <!-- 底部默认闭合折叠：名词解释 & Codex协作/源码包/制度 -->
      <details v-if="(h.terms || []).length" class="hd-fold">
        <summary>本页名词解释（{{ h.terms.length }} 项）</summary>
        <div class="hd-terms">
          <div v-for="k in h.terms" :key="k" class="hd-term-row">
            <b>{{ k }}</b>
            <span>{{ GLOSSARY[k] || '请在完整说明书业务词典查看详细说明。' }}</span>
          </div>
        </div>
      </details>

      <details class="hd-fold">
        <summary>Codex 协作提示、源码包与公司制度</summary>
        <div class="hd-fold-body">
          <div v-if="activeNode.skillId || activeNode.codexPrompt" class="codex-box">
            <p v-if="activeNode.skillId" class="sm-line">
              <b>关联工具：</b><code>{{ activeNode.skillId }}</code>
              <span v-if="activeNode.skillStatus">（{{ activeNode.skillStatus }}）</span>
            </p>
            <p v-if="activeNode.codexPrompt" class="sm-line">
              <b>Codex 交办：</b>{{ activeNode.codexPrompt }}
            </p>
            <p v-if="activeNode.manualTrigger" class="sm-line">
              <b>停手转人工：</b>{{ activeNode.manualTrigger }}
            </p>
            <div v-if="activeNode.codexPrompt" style="margin-top:6px">
              <button type="button" class="btn sm" @click="copyHint">复制 Codex 交办词</button>
            </div>
          </div>

          <div class="wk-links">
            <a v-if="activeNode.sourceArchiveUrl" :href="activeNode.sourceArchiveUrl" target="_blank" rel="noopener" class="btn sm">可编辑源码包 ↗</a>
            <a v-if="TUTORIAL_LINKS.v2IndexUrl" :href="TUTORIAL_LINKS.v2IndexUrl" target="_blank" rel="noopener" class="btn sm">节点总索引 ↗</a>
            <a v-if="TUTORIAL_LINKS.uiCharterUrl" :href="TUTORIAL_LINKS.uiCharterUrl" target="_blank" rel="noopener" class="btn sm">工作台 UI 规范 ↗</a>
          </div>

          <div class="hd-reset-row">
            <button type="button" class="btn sm" @click="redoLearn">重置首日 3 项练习进度</button>
            <span class="muted">真实库存、订单与审批数据不会动。</span>
          </div>
        </div>
      </details>
    </aside>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import Icon from './Icon.vue'
import { store, HELP_DICT, GLOSSARY, TOURS, go, resetPracticeProgress, notify } from '../store/warehouseStore.js'
import { TUTORIAL_LINKS, findTutorialNodeByHelpKey, getPdfUrlForHelp } from '../data/tutorialCatalog.js'
import { TUTORIAL_THUMBS, TUTORIAL_DURATIONS } from '../data/tutorialThumbs.js'

const drawerEl = ref(null)

const h = computed(() => {
  if (!store.helpKey) return null
  return HELP_DICT[store.helpKey] || HELP_DICT['common-overview'] || HELP_DICT.gallery || null
})

const activeNode = computed(() => findTutorialNodeByHelpKey(store.helpKey || 'common-overview'))
const isL1 = computed(() => store.helpKey === 'common-overview' || activeNode.value?.nodeId === 'COMMON-00')
const isL3Node = computed(() => Boolean(store.helpKey && !isL1.value && activeNode.value?.helpKey !== store.helpKey))
const isReviewed = computed(() => activeNode.value?.humanReviewStatus === '已人工复核' || activeNode.value?.humanReviewStatus === 'reviewed')

const nodeDuration = computed(() => TUTORIAL_DURATIONS[activeNode.value?.nodeId] || activeNode.value?.duration || '01:30')
const thumbSrc = computed(() => {
  const nid = activeNode.value?.nodeId || 'COMMON-00'
  return TUTORIAL_THUMBS[nid] || `./media/thumbs/${nid}.jpg`
})
const nodePdfUrl = computed(() => getPdfUrlForHelp(store.helpKey, activeNode.value))

const hasTour = computed(() => Boolean(TOURS && TOURS[store.route]))

watch(
  () => store.helpKey,
  async () => {
    await nextTick()
    if (drawerEl.value) drawerEl.value.scrollTop = 0
  },
  { immediate: true }
)

function closeHelp() {
  store.helpKey = ''
}

function jumpHelp(key) {
  if (key) store.helpKey = key
}

function playNodeVideo() {
  const n = activeNode.value
  if (!n) return
  store.videoModal = {
    title: `${n.nodeId}｜${n.title}`,
    videoSrc: n.localVideoUrl || `./media/nodes/${n.nodeId}.mp4`,
    srtSrc: n.srtUrl || `./media/nodes/${n.nodeId}.srt`,
    wikiUrl: n.wikiUrl || '',
    videoUrl: n.videoUrl || '',
    sourceArchiveUrl: n.sourceArchiveUrl || '',
    humanReviewStatus: n.humanReviewStatus || '待人工复核',
    note: `${n.purpose || n.pdfSection || n.title}（${n.nodeId} · 00:00 起播）`
  }
}

function toLedger(nid) {
  store.helpKey = ''
  go('tutorials', nid || '')
}

function toManual() {
  store.helpKey = ''
  go('manual')
}

function startGuide() {
  const r = store.route
  store.helpKey = ''
  store.tour = { page: r }
}

async function copyHint() {
  const txt = activeNode.value?.codexPrompt
  if (!txt) return
  try {
    await navigator.clipboard?.writeText(txt)
    notify('已复制 Codex 交办词', 'ok')
  } catch {
    notify('请手动选中复制上方交办词', 'info')
  }
}

function redoLearn() {
  resetPracticeProgress()
  closeHelp()
  go('learn')
}
</script>

<style scoped>
.mask { position: fixed; inset: 0; background: rgba(8, 12, 22, .48); z-index: 70; display: flex; justify-content: flex-end; backdrop-filter: blur(2px); }
.drawer { width: min(580px, 100%); height: 100%; background: var(--panel); border-left: 1px solid var(--line); overflow-y: auto; padding: 18px 22px 34px; box-shadow: var(--sh-up); display: flex; flex-direction: column; gap: 14px; }

.hd-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
.hd-head-main { min-width: 0; }
.hd-crumb { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; margin-bottom: 5px; font-size: 11.5px; color: var(--mute); }
.crumb-btn { font-size: 11.5px; color: var(--acc); font-weight: 600; padding: 1px 5px; border-radius: 5px; background: var(--acc-soft); }
.crumb-btn.cur { color: var(--ink); background: var(--soft); }
.crumb-btn:hover { text-decoration: underline; }
.crumb-cur { font-size: 11.5px; color: var(--ink2); font-weight: 650; }
.hd-crumb .sep { color: var(--mute); }
.hd-head h2 { font-size: 19px; line-height: 1.3; margin: 0; color: var(--ink); }
.hd-lead { margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: var(--ink2); }
.x { width: 32px; height: 32px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; flex: none; color: var(--ink2); }
.x svg { width: 16px; height: 16px; }

.ledger-box { background: var(--soft); border-radius: 12px; padding: 11px 13px; border: 1px solid var(--line); display: grid; gap: 9px; }
.lb-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.lb-bar-l { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; font-size: 12px; }
.lb-pin { font-weight: 700; color: var(--acc); }
.lb-bar-l code { font-size: 11.5px; font-weight: 700; color: var(--ink); background: var(--panel); border: 1px solid var(--line); padding: 1px 6px; border-radius: 6px; }
.lb-dur { color: var(--mute); font-variant-numeric: tabular-nums; }
.lb-stat { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ink2); font-weight: 600; }

.l3-warn { padding: 6px 10px; border-radius: 8px; background: var(--amb-soft); color: var(--amb-ink); border: 1px solid #f5d8bc; font-size: 12px; line-height: 1.45; }

.lb-main { display: grid; grid-template-columns: 184px 1fr; gap: 12px; align-items: center; }
.lb-thumb { position: relative; aspect-ratio: 16 / 9; border-radius: 9px; overflow: hidden; border: 1px solid var(--line); background: #0f172a; padding: 0; display: block; width: 100%; }
.lb-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.lb-play-btn { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 34px; height: 34px; border-radius: 50%; background: rgba(15, 23, 42, .78); color: #fff; font-size: 12px; display: grid; place-items: center; border: 1.5px solid rgba(255, 255, 255, .82); }
.lb-thumb:hover .lb-play-btn { background: var(--acc); }
.lb-thumb-dur { position: absolute; right: 6px; bottom: 5px; padding: 1px 5px; border-radius: 4px; background: rgba(11, 18, 32, .82); color: #f8fafc; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }

.lb-info { min-width: 0; display: grid; gap: 8px; }
.lb-title { margin: 0; font-size: 13.5px; font-weight: 700; line-height: 1.38; color: var(--ink); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-pri-acts { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
.lb-pri-acts svg { width: 15px; height: 15px; }
.lb-pdf-btn { background: var(--panel); border: 1px solid var(--acc); color: var(--acc); font-weight: 700; text-decoration: none; }
.lb-pdf-btn:hover { background: var(--acc-soft); text-decoration: none; }
.lb-sub-links { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; color: var(--mute); }
.lb-sub-links a, .txt-link { color: var(--acc); font-size: 12px; font-weight: 600; padding: 0; }
.lb-sub-links a:hover, .txt-link:hover { text-decoration: underline; }
.lb-sub-links .sep { color: var(--line); }
.slot-strip { padding-top: 7px; border-top: 1px dashed var(--line); display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 11.5px; color: var(--mute); }
.slot-strip b { color: var(--ink2); font-weight: 650; }
.slot-strip .sep { color: var(--line); }

.hd-sec { display: grid; gap: 7px; }
.hd-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.hd-sec-head h4 { margin: 0; font-size: 14px; font-weight: 700; color: var(--ink); }

.hd-kv { margin: 0; background: var(--soft); border: 1px solid var(--line); border-radius: 11px; padding: 10px 13px; display: grid; grid-template-columns: 74px 1fr; gap: 6px 10px; font-size: 13px; line-height: 1.5; }
.hd-kv dt { color: var(--mute); font-weight: 600; }
.hd-kv dd { margin: 0; color: var(--ink2); }
.inline-stat { display: inline-flex; align-items: baseline; gap: 6px; }

.hd-steps { margin: 0; padding: 10px 13px; list-style: none; background: var(--soft); border: 1px solid var(--line); border-radius: 11px; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.5; color: var(--ink2); }
.hd-steps li { display: grid; grid-template-columns: 20px 1fr; gap: 9px; align-items: start; }
.step-num { width: 20px; height: 20px; border-radius: 50%; background: var(--acc-soft); color: var(--acc); font-size: 11.5px; font-weight: 800; display: grid; place-items: center; margin-top: 2px; }

.hd-guards { border: 1px solid var(--line); border-radius: 11px; background: var(--soft); overflow: hidden; }
.hd-guard-row { padding: 9px 13px; border-top: 1px solid var(--line); display: grid; gap: 4px; }
.hd-guard-row:first-child { border-top: 0; }
.gr-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.gr-top b { font-size: 13px; color: var(--ink); }
.gr-owner { font-size: 11.5px; color: var(--mute); }
.gr-desc { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink2); }
.gr-desc b { color: var(--mute); font-weight: 600; }

.hd-fold { border: 1px solid var(--line); border-radius: 11px; background: var(--panel); padding: 9px 13px; }
.hd-fold summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--ink2); list-style: none; display: flex; justify-content: space-between; align-items: center; }
.hd-fold summary::-webkit-details-marker { display: none; }
.hd-fold summary::after { content: '展开 ›'; font-size: 12px; font-weight: 600; color: var(--acc); }
.hd-fold[open] summary::after { content: '收起 ⌄'; }
.hd-terms { margin-top: 9px; border-top: 1px solid var(--line); }
.hd-term-row { display: grid; grid-template-columns: 100px 1fr; gap: 10px; padding: 7px 0; border-top: 1px solid var(--line); font-size: 12.5px; line-height: 1.5; }
.hd-term-row:first-child { border-top: 0; }
.hd-term-row b { color: var(--acc); }
.hd-term-row span { color: var(--ink2); }

.hd-fold-body { margin-top: 9px; padding-top: 9px; border-top: 1px solid var(--line); display: grid; gap: 9px; }
.codex-box { background: var(--soft); border: 1px solid var(--line); border-radius: 9px; padding: 9px 11px; display: grid; gap: 5px; }
.sm-line { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink2); }
.sm-line code { font-size: 12px; background: var(--panel); border: 1px solid var(--line); padding: 1px 5px; border-radius: 5px; }
.wk-links { display: flex; gap: 7px; flex-wrap: wrap; }
.wk-links a { text-decoration: none; }
.hd-reset-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid var(--line); font-size: 12px; }
</style>
