<template>
  <div v-if="h" class="mask" @click.self="close">
    <aside class="drawer">
      <header class="hd-head">
        <div class="hd-head-main">
          <p class="hd-eyebrow">当前页面操作指南</p>
          <h2>{{ h.title }}</h2>
          <p class="hd-lead">{{ h.when }}</p>
        </div>
        <button class="x" @click="close" aria-label="关闭帮助"><Icon name="close" /></button>
      </header>

      <!-- 首屏置顶：节点独立视频 + 员工操作手册 PDF + 专属 Wiki 子页 -->
      <div v-if="loadingLedger" class="ledger-loading">
        <span class="dot" />正在匹配本节点视频教程与员工操作手册 PDF…
      </div>
      <section v-else class="ledger-box">
        <div class="lb-bar">
          <div class="lb-bar-l">
            <span class="lb-pin">{{ activeNode.granularity_level ? `${activeNode.granularity_level} 独立节点` : '置顶教程' }}</span>
            <code>{{ activeNode.node_id }}</code>
            <span class="lb-dur">{{ nodeDuration(activeNode.node_id) }} · {{ activeNode.timecode || '00:00' }} 起播</span>
          </div>
          <span class="lb-stat">
            <i class="dot" :class="activeNode.human_review_status === 'reviewed' ? 'grn' : 'amb'" />
            {{ activeNode.human_review_status === 'reviewed' ? '已人工复核' : '待人工复核' }}
          </span>
        </div>

        <!-- L1 › L2 › L3 可点击层级面包屑 -->
        <nav v-if="(activeNode.breadcrumb_nodes || []).length > 1" class="lb-crumb" aria-label="教程层级面包屑">
          <template v-for="(c, idx) in activeNode.breadcrumb_nodes" :key="c.node_id">
            <span v-if="idx > 0" class="sep">›</span>
            <button
              v-if="c.node_id !== activeNode.node_id"
              type="button"
              class="crumb-link"
              @click="switchToNode(c)"
            >
              {{ c.granularity_level }} {{ c.short_title || c.node_id }}
            </button>
            <strong v-else class="crumb-cur">{{ c.granularity_level }} {{ c.short_title || c.node_id }}</strong>
          </template>
        </nav>

        <div v-if="activeNode.is_exact_node_match === false" class="amb-warn">
          ⏳ {{ activeNode.fallback_notice || '本节点独立短片待补，当前仅提供上级模块参考。' }}
        </div>

        <div v-if="activeNode.external_review_status === 'unreviewed'" class="unrev-warn">
          ⚠ 含外部参考线索，系统已标注<b>「此内容未经过审查」</b>，请核验后使用。
        </div>

        <!-- 槽位 ①：同类项通用教程（独立视频 + 本节点独立 PDF + 专属 Wiki 子页） -->
        <div class="slot-cap">
          <b>① 同类项通用教程</b>
          <span v-if="activeNode.category_group" class="muted">{{ activeNode.category_group }}</span>
        </div>
        <div class="lb-main">
          <button
            v-if="canPlayNodeVideo"
            type="button"
            class="lb-thumb"
            :class="{ noimg: thumbFailed }"
            :aria-label="`播放 ${activeNode.node_id} 独立短片`"
            @click="playNodeVideo"
          >
            <img
              v-if="!thumbFailed"
              :src="thumbSrc(activeNode.node_id)"
              :alt="activeNode.title"
              @error="thumbFailed = true"
            />
            <span class="lb-play-btn" aria-hidden="true">▶</span>
            <span class="lb-thumb-dur">{{ nodeDuration(activeNode.node_id) }}</span>
          </button>

          <div class="lb-info">
            <p class="lb-title">{{ activeNode.title }}</p>
            <div class="lb-pri-acts">
              <button v-if="canPlayNodeVideo" type="button" class="btn sm pri" @click="playNodeVideo">
                <Icon name="play" />播放本节点独立短片
              </button>
              <a
                v-if="pdfUrl"
                :href="pdfUrl"
                target="_blank"
                rel="noopener"
                class="btn sm lb-pdf-btn"
              >
                员工操作手册 PDF ↗
              </a>
            </div>
            <div class="lb-sub-links">
              <a v-if="activeNode.wiki_url" :href="activeNode.wiki_url" target="_blank" rel="noopener">专属 Wiki 子页 ↗</a>
              <span v-if="activeNode.wiki_url && activeNode.video_wiki_url" class="sep">·</span>
              <a v-if="activeNode.video_wiki_url" :href="activeNode.video_wiki_url" target="_blank" rel="noopener">Wiki 独立成片（{{ activeNode.timecode || '00:00' }}）↗</a>
              <span class="sep">·</span>
              <button type="button" class="txt-link" @click="toLedger(activeNode.node_id)">教程台账 ›</button>
              <span class="sep">·</span>
              <button type="button" class="txt-link" @click="toManual">完整说明书 ›</button>
            </div>
          </div>
        </div>

        <!-- 槽位 ②：具体业务手把手实操（主管补录，与同类项通用视频并存、互不替代） -->
        <div class="slot2-box" :class="activeNode.hands_on_status || 'optional'">
          <div class="slot2-row">
            <span class="slot2-stat">
              <i class="dot" :class="activeNode.hands_on_status === 'ready' ? 'grn' : activeNode.hands_on_required ? 'amb' : ''" />
              <b>② 具体业务手把手实操</b>
            </span>
            <span v-if="activeNode.hands_on_owner" class="muted">{{ activeNode.hands_on_owner }}</span>
          </div>
          <template v-if="activeNode.hands_on_status === 'ready' && activeNode.hands_on_video_url">
            <p class="slot2-txt">{{ activeNode.hands_on_title || '已挂接业务主管手把手实操教程' }}</p>
            <div class="slot2-acts">
              <a :href="activeNode.hands_on_video_url" target="_blank" rel="noopener" class="btn sm pri">▶ 播放主管手把手实操 ↗</a>
              <a v-if="activeNode.hands_on_pdf_url" :href="activeNode.hands_on_pdf_url" target="_blank" rel="noopener" class="btn sm">实操 PDF ↗</a>
              <a v-if="activeNode.hands_on_wiki_url" :href="activeNode.hands_on_wiki_url" target="_blank" rel="noopener" class="txt-link">实操 Wiki ↗</a>
            </div>
          </template>
          <template v-else-if="activeNode.hands_on_required || activeNode.hands_on_status === 'pending_supervisor'">
            <p class="slot2-txt">
              待对应业务主管补录具体手把手实操：{{ activeNode.hands_on_title || activeNode.title }}（不拿通用视频冒充，主管补录后两者并存）
            </p>
            <div class="slot2-acts">
              <button type="button" class="txt-link" @click="toLedger(activeNode.node_id)">去台账挂接实操视频 ›</button>
            </div>
          </template>
          <template v-else>
            <p class="slot2-txt muted">按需由业务主管在台账加挂专项手把手实操 · <button type="button" class="txt-link" @click="toLedger(activeNode.node_id)">去台账加挂 ›</button></p>
          </template>
        </div>

        <!-- 若当前为 L1/L2，可展开查看或跳转下级 L2/L3 -->
        <details v-if="(activeNode.child_nodes || []).length" class="lb-children">
          <summary>本层包含的下级拆解（{{ activeNode.child_nodes.length }} 项）</summary>
          <div class="lb-child-grid">
            <button
              v-for="ch in activeNode.child_nodes"
              :key="ch.node_id"
              type="button"
              class="child-pill"
              @click="switchToNode(ch)"
            >
              <span>{{ ch.granularity_level }}</span>
              <b>{{ ch.short_title || ch.title }}</b>
            </button>
          </div>
        </details>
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
          <div v-if="tourPage" class="hd-tour-acts">
            <button v-if="pos > 0" type="button" class="txt-link" @click="startT(pos)">接着第 {{ pos + 1 }} 步</button>
            <button type="button" class="btn sm" @click="startT(0)">开始本页导览</button>
          </div>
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

      <!-- 按需展开参考区 -->
      <details v-if="(h.terms || []).length" class="hd-fold">
        <summary>本页名词解释（{{ h.terms.length }} 项）</summary>
        <div class="hd-terms">
          <div v-for="k in h.terms" :key="k" class="hd-term-row">
            <b>{{ k }}</b>
            <span>{{ GLOSSARY[k]?.d }}</span>
          </div>
        </div>
      </details>

      <details class="hd-fold">
        <summary>Codex 协作提示、源码包与公司制度</summary>
        <div class="hd-fold-body">
          <div v-if="activeNode.skill_name || activeNode.codex_prompt_hint" class="codex-box">
            <p v-if="activeNode.skill_name" class="sm-line">
              <b>关联 Skill：</b><code>{{ activeNode.skill_name }}</code>
              <span v-if="activeNode.skill_status">（{{ activeNode.skill_status }}）</span>
            </p>
            <p v-if="activeNode.codex_prompt_hint" class="sm-line">
              <b>Codex 交办：</b>{{ activeNode.codex_prompt_hint }}
            </p>
            <p v-if="activeNode.manual_trigger" class="sm-line">
              <b>停手转人工：</b>{{ activeNode.manual_trigger }}
            </p>
            <div v-if="activeNode.codex_prompt_hint" style="margin-top: 6px">
              <button type="button" class="btn sm" @click="copyHint">复制 Codex 交办词</button>
            </div>
          </div>

          <div class="wk-links">
            <a v-if="activeNode.source_wiki_url" :href="activeNode.source_wiki_url" target="_blank" rel="noopener" class="btn sm">可编辑源码包 ↗</a>
            <a v-if="activeNode.manual_fallback_doc" :href="activeNode.manual_fallback_doc" target="_blank" rel="noopener" class="btn sm">人工兜底说明 ↗</a>
            <template v-for="k in wikiKeys" :key="k">
              <a v-if="WIKI[k]?.u" :href="WIKI[k].u" target="_blank" rel="noopener" class="btn sm">{{ WIKI[k].t }} ↗</a>
            </template>
          </div>

          <div class="hd-reset-row">
            <button type="button" class="btn sm" @click="again">一键重置新手学习进度</button>
            <span class="muted">真实任务、库存、订单、审批都不会动。</span>
          </div>
        </div>
      </details>
    </aside>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Icon from './Icon.vue'
import { ui, toast, openVideo } from './ui.js'
import { HELP } from './help.js'
import { GLOSSARY } from './glossary.js'
import { WIKI } from './wiki.js'
import { TOUR_OF_HELP, tourPos } from './tour.js'
import { post } from './api.js'
import { loadAll } from './store.js'
import { TUTORIAL_DURATIONS } from './tutorialThumbs.js'

const ledgerNode = ref(null)
const loadingLedger = ref(false)
const thumbFailed = ref(false)

const h = computed(() => HELP[ui.help] || (ui.help && ledgerNode.value ? {
  title: ledgerNode.value.title,
  when: ledgerNode.value.business_basis || '点击本页面「？」查看独立节点教程。',
  who: (ledgerNode.value.roles || []).join(' / ') || '销售业务员',
  success: ledgerNode.value.expected_evidence || '核验关键状态亮绿。',
  stop: ledgerNode.value.manual_trigger || '遇到未覆盖情形请上报销售主管。',
  steps: [ledgerNode.value.codex_entry, ledgerNode.value.codex_prompt_hint].filter(Boolean),
  guards: [],
  wiki: [],
} : null))

const activeNode = computed(() => {
  if (ledgerNode.value) return ledgerNode.value
  const hv = h.value?.video
  const nid = hv?.node_id || 'SALES-SHARED-00'
  return {
    node_id: nid,
    title: hv?.title || h.value?.title || '本节点独立操作教程',
    timecode: hv?.timecode || '00:00',
    human_review_status: hv?.human_review_status || 'pending',
    external_review_status: 'none',
    local_video_url: hv?.src || `/videos/nodes/${nid}.mp4`,
    wiki_url: WIKI.tutorial_index?.u || '',
    video_wiki_url: WIKI.sales_21_videos_folder?.u || WIKI.shared_intro_video?.u || '',
    pdf_url: WIKI.employee_pdf?.u || '',
    video_source_status: hv?.note || '',
  }
})

const pdfUrl = computed(() => activeNode.value?.local_pdf_url || activeNode.value?.pdf_url || WIKI.employee_pdf?.u || '')
const thumbSrc = (nid) => `/img/tutorials/${encodeURIComponent(nid || 'SALES-SHARED-00')}.jpg`
const nodeDuration = (nid) => TUTORIAL_DURATIONS[nid] || '01:30'

async function switchToNode(c) {
  if (!c) return
  if (c.help_key && HELP[c.help_key]) {
    ui.help = c.help_key
    return
  }
  loadingLedger.value = true
  try {
    const actor = localStorage.getItem('erp_user') || 'chenxm'
    const r = await fetch(`/api/tutorials/node/${encodeURIComponent(c.node_id)}?actor=${encodeURIComponent(actor)}`)
    const d = await r.json()
    if (r.ok && d.ok) ledgerNode.value = d.node
  } finally {
    loadingLedger.value = false
  }
}

watch(
  () => ui.help,
  async (key) => {
    ledgerNode.value = null
    thumbFailed.value = false
    if (!key) {
      loadingLedger.value = false
      return
    }
    loadingLedger.value = true
    try {
      const actor = localStorage.getItem('erp_user') || 'chenxm'
      const r = await fetch(`/api/tutorials/by-help/${encodeURIComponent(key)}?actor=${encodeURIComponent(actor)}`)
      const d = await r.json()
      if (r.ok && d.ok) ledgerNode.value = d.node
    } catch { /* 静默回退到本地帮助与静态教程索引 */ } finally {
      loadingLedger.value = false
    }
  },
  { immediate: true },
)

const close = () => (ui.help = null)
const canPlayNodeVideo = computed(() => Boolean(activeNode.value?.local_video_url || activeNode.value?.video_wiki_url))
const wikiKeys = computed(() => (h.value?.wiki?.length ? h.value.wiki : ['tutorial_index', 'dev_norm']).filter((k) => WIKI[k] && !['main_video', 'shared_intro_video', 'cs_video', 'employee_pdf'].includes(k)))
const toManual = () => { const k = ui.help; ui.help = null; location.hash = '#/manual?k=' + encodeURIComponent(k) }
const toLedger = (nid) => { ui.help = null; location.hash = nid ? '#/tutorials?node=' + encodeURIComponent(nid) : '#/tutorials' }
const tourPage = computed(() => TOUR_OF_HELP[ui.help])
const pos = computed(() => (tourPage.value ? tourPos(tourPage.value) : 0))
function startT(i) { const page = tourPage.value; ui.help = null; ui.tour = { page, i } }

function playNodeVideo() {
  const n = activeNode.value
  if (!n) return
  openVideo({
    title: `${n.node_id}｜${n.title}`,
    src: n.local_video_url || `/videos/nodes/${n.node_id}.mp4`,
    timecode: n.timecode || '00:00',
    video_wiki_url: n.video_wiki_url,
    wiki_url: n.wiki_url,
    source_wiki_url: n.source_wiki_url,
    human_review_status: n.human_review_status || 'pending',
    unreviewed: n.external_review_status === 'unreviewed',
    note: n.video_source_status || '',
    key: ui.help,
  })
}

async function copyHint() {
  const txt = activeNode.value?.codex_prompt_hint
  if (!txt) return
  try {
    await navigator.clipboard?.writeText(txt)
    toast('已复制 Codex 交办词')
  } catch {
    toast('请手动选中复制上方交办词')
  }
}

async function again() {
  await post('/demo/learning/reset')
  await loadAll()
  toast('学习进度已重置，去「学」里从头来；真实业务没有动')
  close()
  location.hash = '#/learn'
}
</script>

<style scoped>
.mask { position: fixed; inset: 0; background: rgba(8, 12, 22, .48); z-index: 70; display: flex; justify-content: flex-end; backdrop-filter: blur(2px); }
.drawer { width: min(580px, 100%); height: 100%; background: var(--panel); border-left: 1px solid var(--line); overflow-y: auto; padding: 20px 24px 36px; box-shadow: var(--sh-up); display: flex; flex-direction: column; gap: 16px; }

.hd-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.hd-head-main { min-width: 0; }
.hd-eyebrow { margin: 0 0 2px; font-size: 11.5px; color: var(--mute); font-weight: 600; letter-spacing: .02em; }
.hd-head h2 { font-size: 20px; line-height: 1.3; margin: 0; }
.hd-lead { margin: 4px 0 0; font-size: 13.5px; line-height: 1.5; color: var(--ink2); }
.x { width: 32px; height: 32px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; flex: none; }
.x svg { width: 16px; height: 16px; }

.ledger-loading { display: flex; align-items: center; gap: 8px; padding: 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--soft); font-size: 13px; color: var(--mute); }
.ledger-box { background: var(--soft); border-radius: 12px; padding: 12px 14px; border: 1px solid var(--line); display: grid; gap: 10px; }
.lb-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.lb-bar-l { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
.lb-pin { font-weight: 700; color: var(--acc); }
.lb-bar-l code { font-size: 12px; font-weight: 700; color: var(--ink); background: var(--panel); border: 1px solid var(--line); padding: 1px 6px; border-radius: 6px; }
.lb-dur { color: var(--mute); font-variant-numeric: tabular-nums; }
.lb-stat { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ink2); font-weight: 600; }

.unrev-warn { padding: 7px 10px; border-radius: 8px; background: var(--red-soft); color: var(--red-ink); border: 1px solid rgba(229, 72, 77, .35); font-size: 12px; line-height: 1.45; }
.amb-warn { padding: 7px 10px; border-radius: 8px; background: var(--amb-soft); color: var(--amb-ink); border: 1px solid rgba(217, 119, 6, .35); font-size: 12px; line-height: 1.45; }
.lb-crumb { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; color: var(--mute); }
.crumb-link { color: var(--acc); font-weight: 600; padding: 0; font-size: 12px; }
.crumb-link:hover { text-decoration: underline; }
.crumb-cur { color: var(--ink); font-weight: 700; }
.slot-cap { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--ink2); }
.slot2-box { padding: 9px 11px; border-radius: 9px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 4px; }
.slot2-box.pending_supervisor { border-color: rgba(217, 119, 6, .45); }
.slot2-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
.slot2-stat { display: inline-flex; align-items: center; gap: 6px; color: var(--ink); }
.slot2-txt { margin: 0; font-size: 12px; line-height: 1.45; color: var(--ink2); }
.slot2-acts { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 2px; }
.lb-children { border-top: 1px dashed var(--line); padding-top: 8px; }
.lb-children summary { cursor: pointer; font-size: 12px; font-weight: 700; color: var(--ink2); }
.lb-child-grid { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.child-pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: var(--panel); border: 1px solid var(--line); font-size: 11.5px; color: var(--ink2); }
.child-pill:hover { border-color: var(--acc); color: var(--acc); }
.child-pill span { color: var(--mute); font-weight: 700; }

.lb-main { display: grid; grid-template-columns: 184px 1fr; gap: 12px; align-items: center; }
.lb-thumb { position: relative; aspect-ratio: 16 / 9; border-radius: 9px; overflow: hidden; border: 1px solid var(--line); background: #0f172a; padding: 0; display: block; width: 100%; }
.lb-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.lb-thumb.noimg { background: linear-gradient(135deg, #1b2540, #0f172a); }
.lb-play-btn { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 34px; height: 34px; border-radius: 50%; background: rgba(15, 23, 42, .78); color: #fff; font-size: 12px; display: grid; place-items: center; border: 1.5px solid rgba(255, 255, 255, .82); }
.lb-thumb:hover .lb-play-btn { background: var(--acc); }
.lb-thumb-dur { position: absolute; right: 6px; bottom: 5px; padding: 1px 5px; border-radius: 4px; background: rgba(11, 18, 32, .82); color: #f8fafc; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }

.lb-info { min-width: 0; display: grid; gap: 8px; }
.lb-title { margin: 0; font-size: 13.5px; font-weight: 700; line-height: 1.4; color: var(--ink); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-pri-acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.lb-pri-acts svg { width: 15px; height: 15px; }
.lb-pdf-btn { background: var(--panel); border: 1px solid var(--acc); color: var(--acc); font-weight: 700; }
.lb-pdf-btn:hover { background: var(--acc-soft); }
.lb-sub-links { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; color: var(--mute); }
.lb-sub-links a, .txt-link { color: var(--acc); font-size: 12px; font-weight: 600; padding: 0; }
.lb-sub-links a:hover, .txt-link:hover { text-decoration: underline; }
.lb-sub-links .sep { color: var(--line); }

.hd-sec { display: grid; gap: 8px; }
.hd-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.hd-sec-head h4 { margin: 0; font-size: 14px; font-weight: 700; color: var(--ink); }
.hd-tour-acts { display: flex; align-items: center; gap: 10px; }

.hd-kv { margin: 0; background: var(--soft); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px; display: grid; grid-template-columns: 78px 1fr; gap: 7px 12px; font-size: 13px; line-height: 1.5; }
.hd-kv dt { color: var(--mute); font-weight: 600; }
.hd-kv dd { margin: 0; color: var(--ink2); }
.inline-stat { display: inline-flex; align-items: baseline; gap: 6px; }

.hd-steps { margin: 0; padding: 10px 14px; list-style: none; background: var(--soft); border: 1px solid var(--line); border-radius: 12px; display: grid; gap: 9px; font-size: 13.5px; line-height: 1.5; color: var(--ink2); }
.hd-steps li { display: grid; grid-template-columns: 20px 1fr; gap: 10px; align-items: start; }
.step-num { width: 20px; height: 20px; border-radius: 50%; background: var(--acc-soft); color: var(--acc); font-size: 11.5px; font-weight: 800; display: grid; place-items: center; margin-top: 2px; }

.hd-guards { border: 1px solid var(--line); border-radius: 12px; background: var(--soft); overflow: hidden; }
.hd-guard-row { padding: 10px 14px; border-top: 1px solid var(--line); display: grid; gap: 4px; }
.hd-guard-row:first-child { border-top: 0; }
.gr-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.gr-top b { font-size: 13px; color: var(--ink); }
.gr-owner { font-size: 11.5px; color: var(--mute); }
.gr-desc { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink2); }
.gr-desc b { color: var(--mute); font-weight: 600; }

.hd-fold { border: 1px solid var(--line); border-radius: 12px; background: var(--panel); padding: 10px 14px; }
.hd-fold summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--ink2); list-style: none; display: flex; justify-content: space-between; align-items: center; }
.hd-fold summary::after { content: '展开 ›'; font-size: 12px; font-weight: 600; color: var(--acc); }
.hd-fold[open] summary::after { content: '收起 ⌄'; }
.hd-terms { margin-top: 10px; border-top: 1px solid var(--line); }
.hd-term-row { display: grid; grid-template-columns: 92px 1fr; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line); font-size: 12.5px; line-height: 1.5; }
.hd-term-row:first-child { border-top: 0; }
.hd-term-row b { color: var(--acc); }
.hd-term-row span { color: var(--ink2); }

.hd-fold-body { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); display: grid; gap: 10px; }
.codex-box { background: var(--soft); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; display: grid; gap: 5px; }
.sm-line { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink2); }
.sm-line code { font-size: 12px; background: var(--panel); border: 1px solid var(--line); padding: 1px 5px; border-radius: 5px; }
.wk-links { display: flex; gap: 8px; flex-wrap: wrap; }
.hd-reset-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid var(--line); font-size: 12px; }

@media (max-width: 560px) {
  .lb-main { grid-template-columns: 1fr; }
}
</style>
