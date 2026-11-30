<template>
  <div class="page tl" @click="toolsOpen = false">
    <!-- 顶部单行聚焦页头：彻底告别双侧栏嵌套与五颜六色胶囊汤 -->
    <header class="tl-head">
      <div class="tl-title">
        <h1>视频教程<Q k="tutorials" /></h1>
        <span class="tl-count">共 {{ shownNodes.length }} 节独立短片（含公司开场）· 点封面即 00:00 起播</span>
      </div>

      <div class="tl-controls" @click.stop>
        <label class="tl-search">
          <Icon name="search" />
          <input v-model="kw" placeholder="搜业务节点、工位或操作…" aria-label="搜索视频教程" />
        </label>

        <div class="tl-seg" role="group" aria-label="显示方式">
          <button :class="{ on: viewMode === 'grid' }" @click="viewMode = 'grid'">卡片</button>
          <button :class="{ on: viewMode === 'table' }" @click="viewMode = 'table'">简表</button>
        </div>

        <div class="tl-menu-wrap">
          <button class="tl-more-btn" :class="{ on: toolsOpen }" @click="toolsOpen = !toolsOpen" aria-label="台账工具">
            ⋯ 台账工具
          </button>
          <div v-if="toolsOpen" class="tl-popover">
            <p class="pop-cap">仓管工作台 · {{ TUTORIAL_LINKS.version }}</p>
            <a :href="TUTORIAL_LINKS.v2IndexUrl" target="_blank" rel="noopener" @click="toolsOpen = false">
              钉钉 Wiki 节点总索引 ↗
            </a>
            <a :href="TUTORIAL_LINKS.companyIntroDocUrl" target="_blank" rel="noopener" @click="toolsOpen = false">
              公司共用开场文档 ↗
            </a>
            <a href="./pdfs/COMMON-00.pdf" target="_blank" rel="noopener" @click="toolsOpen = false">
              共用开场操作手册 PDF ↗
            </a>
            <button @click="legacyModal = true; toolsOpen = false">
              新版 10 分钟主讲 & 老版视频（仅作业务参考）
            </button>
            <button @click="gapModal = true; toolsOpen = false">
              L3 微节点独立短片待补台账 ({{ l3GapKeys.length }})
            </button>
            <button @click="coverageModal = true; toolsOpen = false">
              导出发单教学清单
            </button>
            <button @click="go('manual'); toolsOpen = false">
              打开完整操作说明书 ›
            </button>
          </div>
        </div>
      </div>
    </header>

    <!-- 单行水平业务分组页签 + 高语义待人工复核筛选 -->
    <nav class="tl-tabs" aria-label="按业务分组筛选">
      <div class="tabs-scroll">
        <button
          class="tl-tab"
          :class="{ on: !selectedGroup && !onlyPending }"
          @click="selectedGroup = ''; onlyPending = false"
        >
          全部 <span>{{ allNodes.length }}</span>
        </button>
        <button
          v-for="g in groupStats"
          :key="g.name"
          class="tl-tab"
          :class="{ on: selectedGroup === g.name }"
          @click="pickGroup(g.name)"
        >
          {{ g.name }} <span>{{ g.total }}</span>
        </button>
      </div>

      <div class="tabs-filters">
        <button class="tl-chip" @click="legacyModal = true">
          <i class="dot grn" />10 分钟新版主讲 & 老版（仅作业务参考）
        </button>
        <button class="tl-chip" :class="{ on: onlyPending }" @click="selectedGroup = ''; onlyPending = !onlyPending">
          <i class="dot amb" />待复核 ({{ pendingCount }})
        </button>
      </div>
    </nav>

    <!-- 主视图：3-4 列 16:9 清晰封面卡片墙（剥离胶囊框，只留红黄绿语义点） -->
    <div v-if="viewMode === 'grid' && shownNodes.length" class="tut-grid">
      <article v-for="n in shownNodes" :key="n.nodeId" class="tut-card">
        <button
          type="button"
          class="tut-thumb"
          :aria-label="`播放 ${n.nodeId} ${n.title}`"
          @click="playNodeLocal(n)"
        >
          <img :src="thumbSrc(n.nodeId)" :alt="n.title" />
          <span class="play-ring" aria-hidden="true">▶</span>
          <span class="dur-tag">{{ nodeDuration(n.nodeId) }}</span>
          <span v-if="n.externalReviewStatus === 'unreviewed'" class="unrev-tag">此内容未经过审查</span>
        </button>

        <div class="tut-body">
          <div class="tut-top">
            <span class="node-id">{{ n.nodeId }}</span>
            <span class="rev-state">
              <i class="dot" :class="isReviewed(n) ? 'grn' : 'amb'" />
              {{ isReviewed(n) ? '已人工复核' : '待人工复核' }}
            </span>
          </div>

          <h3 class="tut-title">{{ n.title }}</h3>
          <p class="tut-desc">{{ n.purpose || n.parentPath }}</p>

          <div class="tut-foot">
            <span class="tut-role">{{ (n.roles || []).join(' · ') }}</span>
            <div class="tut-acts">
              <a :href="nodePdf(n)" target="_blank" rel="noopener">手册 PDF ↗</a>
              <span class="sep">·</span>
              <a v-if="n.wikiUrl" :href="n.wikiUrl" target="_blank" rel="noopener">Wiki ↗</a>
              <span v-if="n.wikiUrl" class="sep">·</span>
              <button type="button" class="link-btn" @click="openDetail(n)">详情</button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- 简表视图：每行仅保留 1 主按钮 + 链接 -->
    <div v-else-if="viewMode === 'table' && shownNodes.length" class="card" style="padding:0;overflow:hidden;margin-top:12px">
      <div class="tblwrap">
        <table class="tbl">
          <thead>
            <tr>
              <th style="width:110px">节点</th>
              <th>教程标题与业务分组</th>
              <th style="width:140px">适用岗位</th>
              <th style="width:90px">时长</th>
              <th style="width:110px">复核状态</th>
              <th style="width:190px">资料入口</th>
              <th style="width:110px">播放</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in shownNodes" :key="n.nodeId">
              <td class="mono"><b>{{ n.nodeId }}</b></td>
              <td>
                <b>{{ n.title }}</b>
                <div class="muted" style="font-size:12px">{{ n.group }}</div>
              </td>
              <td style="font-size:12.5px">{{ (n.roles || []).join('、') }}</td>
              <td class="mono">{{ nodeDuration(n.nodeId) }}</td>
              <td>
                <span class="rev-state">
                  <i class="dot" :class="isReviewed(n) ? 'grn' : 'amb'" />
                  {{ isReviewed(n) ? '已复核' : '待复核' }}
                </span>
              </td>
              <td style="font-size:12.5px">
                <a :href="nodePdf(n)" target="_blank" rel="noopener">PDF ↗</a>
                <template v-if="n.wikiUrl"> · <a :href="n.wikiUrl" target="_blank" rel="noopener">Wiki ↗</a></template>
                · <button type="button" class="link-btn" @click="openDetail(n)">详情</button>
              </td>
              <td>
                <button class="btn sm pri" @click="playNodeLocal(n)">▶ 00:00</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="card" style="margin-top:16px">
      <b>未找到匹配的教程节点</b> · 清空搜索词或切回「全部」即可恢复查看全部 18 节短片。
    </div>

    <!-- 节点详单抽屉 -->
    <div v-if="activeNode" class="mask" @click.self="activeNode = null">
      <aside class="detail-drawer" role="dialog" :aria-label="activeNode.title">
        <div class="dd-head">
          <div>
            <span class="node-id">{{ activeNode.nodeId }}</span>
            <h3>{{ activeNode.title }}</h3>
            <p class="muted" style="font-size:12.5px;margin-top:3px">{{ activeNode.parentPath }}</p>
          </div>
          <button class="x" @click="activeNode = null" aria-label="关闭"><Icon name="close" /></button>
        </div>

        <div class="dd-acts">
          <button class="btn sm pri" @click="playNodeLocal(activeNode)"><Icon name="play" />播放本节点独立短片（00:00）</button>
          <a :href="nodePdf(activeNode)" target="_blank" rel="noopener" class="btn sm">打开本节点员工手册 PDF ↗</a>
          <a v-if="activeNode.wikiUrl" :href="activeNode.wikiUrl" target="_blank" rel="noopener" class="btn sm">专属 Wiki ↗</a>
        </div>

        <dl class="dd-kv">
          <dt>适用岗位</dt><dd>{{ (activeNode.roles || []).join('、') }}</dd>
          <dt>触发位置</dt><dd>{{ activeNode.inputSpec || activeNode.route }}</dd>
          <dt>通过标准</dt><dd>{{ (activeNode.passCriteria || []).join('；') || activeNode.expectedOutput }}</dd>
          <dt>停手人工兜底</dt><dd>{{ activeNode.manualTrigger || activeNode.fallbackPrinciple }}</dd>
          <dt>双槽位状态</dt><dd>① 节点通用教程（已上线）｜② 主管手把手实操（待 {{ activeNode.supervisor || '周卫东' }} 补录 · 可绑定实操链接）</dd>
          <dt>核验状态</dt><dd>{{ activeNode.humanReviewStatus || '待人工复核' }}（主责：{{ activeNode.supervisor || '周卫东' }}）</dd>
        </dl>

        <div v-if="(activeNode.operationSteps || []).length" class="dd-sec">
          <h4>按顺序动作清单</h4>
          <ol class="dd-list">
            <li v-for="(s, idx) in activeNode.operationSteps" :key="idx">{{ s }}</li>
          </ol>
        </div>

        <details v-if="activeNode.codexPrompt" class="compact-fold">
          <summary><span>Codex 协同与可编辑源码包</span><span class="muted">展开 ▾</span></summary>
          <div class="cf-body" style="display:grid;gap:8px;font-size:12.5px">
            <div><b>关联工具：</b><code>{{ activeNode.skillId }}</code></div>
            <div><b>交办提示：</b>{{ activeNode.codexPrompt }}</div>
            <div v-if="activeNode.sourceArchiveUrl">
              <a :href="activeNode.sourceArchiveUrl" target="_blank" rel="noopener">下载本片可编辑源码包 ↗</a>
            </div>
          </div>
        </details>
      </aside>
    </div>

    <!-- L3 微节点独立短片待补台账 -->
    <div v-if="gapModal" class="mask" @click.self="gapModal = false">
      <div class="modal" role="dialog" aria-label="L3 微节点独立短片待补清单">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>L3 细分「？」独立微短片待补台账（{{ l3GapKeys.length }} 处）</h3>
          <button class="btn sm" @click="gapModal = false">关闭</button>
        </div>
        <p class="muted" style="font-size:12.5px">
          根据分级四位一体规范：L1 公司总览（COMMON-00）与 L2 模块 17 个节点（WH-01~17）均已实录成片并配独立手册 PDF；以下细分 L3 子入口已先配妥单页速查 PDF，短片列为待补渲染，绝不冒充独立成片。
        </p>
        <div class="tblwrap" style="max-height:360px;overflow:auto">
          <table class="tbl">
            <thead>
              <tr><th>L3 入口编码</th><th>对应上级 L2 节点</th><th>单页速查 PDF</th><th>短片状态</th></tr>
            </thead>
            <tbody>
              <tr v-for="item in l3GapKeys" :key="item.key">
                <td class="mono"><b>{{ item.key }}</b></td>
                <td>{{ item.nodeId }} · {{ item.nodeTitle }}</td>
                <td><a :href="`./pdfs/L3-${item.key}.pdf`" target="_blank" rel="noopener">查看速查 PDF ↗</a></td>
                <td><span class="rev-state"><i class="dot amb" />独立微短片待补</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 新版 10 分钟主讲与老版参考视频对照弹窗 -->
    <div v-if="legacyModal" class="mask" style="justify-content:center;align-items:center;padding:24px" @click.self="legacyModal = false">
      <div class="modal" style="width:min(820px,96vw);max-height:86vh;overflow:auto;background:var(--panel);border-radius:14px;padding:20px 22px;border:1px solid var(--line)" role="dialog" aria-label="新版主讲与老版视频清单">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>新版 10 分钟主讲 & 历史视频（老版仅作业务参考）</h3>
          <button class="btn sm" @click="legacyModal = false">关闭</button>
        </div>
        <div class="card" style="background:var(--grn-soft);border-color:#bfead3;padding:12px 14px;margin:12px 0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <b>{{ NEW_MAIN_OVERVIEW_VIDEO.title }}</b>
            <span class="tag grn">{{ NEW_MAIN_OVERVIEW_VIDEO.duration }} · {{ NEW_MAIN_OVERVIEW_VIDEO.status }}</span>
          </div>
          <p class="muted" style="font-size:12.5px;margin:6px 0 0">{{ NEW_MAIN_OVERVIEW_VIDEO.coverage }}</p>
          <div v-if="NEW_MAIN_OVERVIEW_VIDEO.videoUrl" style="margin-top:8px;display:flex;gap:10px;flex-wrap:wrap">
            <a :href="NEW_MAIN_OVERVIEW_VIDEO.videoUrl" target="_blank" rel="noopener" class="btn sm pri">钉钉仓管知识库观看 ↗</a>
            <a v-if="NEW_MAIN_OVERVIEW_VIDEO.externalTrainingVideoUrl" :href="NEW_MAIN_OVERVIEW_VIDEO.externalTrainingVideoUrl" target="_blank" rel="noopener" class="btn sm">外部人员培训入口 ↗</a>
            <a v-if="NEW_MAIN_OVERVIEW_VIDEO.sourceArchiveUrl" :href="NEW_MAIN_OVERVIEW_VIDEO.sourceArchiveUrl" target="_blank" rel="noopener" class="btn sm">可编辑源码包 ↗</a>
          </div>
        </div>
        <table class="tbl" style="width:100%">
          <thead>
            <tr><th style="width:150px">状态标识</th><th>历史视频标题与钉钉节点</th><th style="width:70px">时长</th><th>说明</th></tr>
          </thead>
          <tbody>
            <tr v-for="v in LEGACY_REFERENCE_VIDEOS" :key="v.id">
              <td><span class="tag amb">{{ v.badge }}</span></td>
              <td>
                <a :href="v.url" target="_blank" rel="noopener"><b>{{ v.title }}</b> ↗</a>
                <div class="mono muted" style="font-size:11.5px">节点 {{ v.nodeId }}</div>
              </td>
              <td class="mono">{{ v.duration }}</td>
              <td style="font-size:12px">{{ v.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 发单教学清单导出弹框 -->
    <div v-if="coverageModal" class="mask" @click.self="coverageModal = false">
      <div class="modal" role="dialog" aria-label="导出发单教学清单">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>工作台教学清单汇总（18 节）</h3>
          <button class="btn sm" @click="coverageModal = false">关闭</button>
        </div>
        <textarea readonly class="inp mono" style="width:100%;height:280px;font-size:12px" :value="JSON.stringify(coverageData, null, 2)" />
        <div class="mfoot">
          <button class="btn sm" @click="copyCoverage">复制全文</button>
          <button class="btn sm pri" @click="coverageModal = false">完成</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import { store, go, notify } from '../store/warehouseStore.js'
import { TUTORIAL_LINKS, TUTORIAL_NODES, HELP_KEY_TO_NODE_ID, getCommonOpeningNode, NEW_MAIN_OVERVIEW_VIDEO, LEGACY_REFERENCE_VIDEOS } from '../data/tutorialCatalog.js'
import { TUTORIAL_THUMBS, TUTORIAL_DURATIONS } from '../data/tutorialThumbs.js'

const kw = ref('')
const viewMode = ref('grid')
const toolsOpen = ref(false)
const selectedGroup = ref('')
const onlyPending = ref(false)
const activeNode = ref(null)
const gapModal = ref(false)
const legacyModal = ref(false)
const coverageModal = ref(false)

const allNodes = computed(() => [getCommonOpeningNode(), ...TUTORIAL_NODES])

const groupStats = computed(() => {
  const map = new Map()
  for (const n of allNodes.value) {
    const g = n.group || '其他'
    if (!map.has(g)) map.set(g, { name: g, total: 0 })
    map.get(g).total += 1
  }
  return [...map.values()]
})

const isReviewed = (n) => n.humanReviewStatus === '已人工复核' || n.humanReviewStatus === 'reviewed'
const pendingCount = computed(() => allNodes.value.filter(n => !isReviewed(n)).length)

const shownNodes = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return allNodes.value.filter(n => {
    if (selectedGroup.value && n.group !== selectedGroup.value) return false
    if (onlyPending.value && isReviewed(n)) return false
    if (!w) return true
    return [n.nodeId, n.title, n.group, n.purpose, ...(n.roles || [])].join(' ').toLowerCase().includes(w)
  })
})

const l3GapKeys = computed(() => {
  const out = []
  for (const [k, nid] of Object.entries(HELP_KEY_TO_NODE_ID)) {
    if (k === 'common-overview') continue
    const node = TUTORIAL_NODES.find(x => x.nodeId === nid)
    if (node && k !== node.helpKey) {
      out.push({ key: k, nodeId: nid, nodeTitle: node.title })
    }
  }
  return out
})

const coverageData = computed(() => ({
  index_url: TUTORIAL_LINKS.v2IndexUrl,
  required_nodes: TUTORIAL_NODES.map(n => n.nodeId),
  entries: allNodes.value.map(n => ({
    node_id: n.nodeId,
    title: n.title,
    video_url: n.videoUrl,
    wiki_url: n.wikiUrl,
    pdf_url: nodePdf(n),
    timecode: '00:00',
    human_review_status: isReviewed(n) ? 'reviewed' : 'pending'
  }))
}))

const thumbSrc = (nid) => TUTORIAL_THUMBS[nid] || `./media/thumbs/${nid}.jpg`
const nodeDuration = (nid) => TUTORIAL_DURATIONS[nid] || '01:30'
const nodePdf = (n) => n.localPdfUrl || `./pdfs/${n.nodeId}.pdf`

function pickGroup(name) {
  onlyPending.value = false
  selectedGroup.value = selectedGroup.value === name ? '' : name
}

function playNodeLocal(n) {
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

function openDetail(n) {
  activeNode.value = n
}

async function copyCoverage() {
  try {
    await navigator.clipboard?.writeText(JSON.stringify(coverageData.value, null, 2))
    notify('已复制工作台教学清单', 'ok')
  } catch {
    notify('请手动选中文本框内容复制', 'info')
  }
}

onMounted(() => {
  if (store.routeParam) {
    const hit = allNodes.value.find(n => n.nodeId === store.routeParam)
    if (hit) activeNode.value = hit
  }
})
</script>

<style scoped>
.tl { padding-top: 18px; }
.tl-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.tl-title h1 { font-size: 26px; font-weight: 700; display: flex; align-items: center; gap: 6px; margin: 0; }
.tl-count { display: block; margin-top: 4px; font-size: 13px; color: var(--mute); }

.tl-controls { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
.tl-search { display: flex; align-items: center; gap: 7px; height: 34px; width: 230px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--mute); }
.tl-search svg { width: 15px; height: 15px; flex: none; }
.tl-search input { border: 0; outline: 0; background: none; flex: 1; min-width: 0; font-size: 13px; color: var(--ink); }

.tl-seg { display: inline-flex; padding: 2px; border-radius: 8px; border: 1px solid var(--line); background: var(--soft); }
.tl-seg button { height: 28px; padding: 0 11px; border-radius: 6px; font-size: 12.5px; font-weight: 600; color: var(--mute); }
.tl-seg button.on { background: var(--panel); color: var(--ink); box-shadow: 0 1px 2px rgba(0, 0, 0, .06); }

.tl-menu-wrap { position: relative; }
.tl-more-btn { height: 34px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); font-size: 13px; font-weight: 650; color: var(--ink2); white-space: nowrap; }
.tl-more-btn:hover, .tl-more-btn.on { border-color: var(--acc); color: var(--acc); }
.tl-popover { position: absolute; right: 0; top: calc(100% + 6px); min-width: 245px; padding: 8px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--sh-up); z-index: 45; display: grid; gap: 2px; }
.pop-cap { padding: 4px 10px 6px; font-size: 11.5px; color: var(--mute); border-bottom: 1px solid var(--line); margin-bottom: 4px; }
.tl-popover a, .tl-popover button { text-align: left; padding: 7px 10px; border-radius: 7px; font-size: 13px; color: var(--ink2); text-decoration: none; font-weight: 550; }
.tl-popover a:hover, .tl-popover button:hover { background: var(--soft); color: var(--ink); }

.tl-tabs { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0 4px; border-bottom: 1px solid var(--line); }
.tabs-scroll { display: flex; align-items: center; gap: 4px; overflow-x: auto; min-width: 0; }
.tl-tab { padding: 6px 11px; border-radius: 8px; font-size: 13px; font-weight: 600; color: var(--mute); white-space: nowrap; }
.tl-tab span { margin-left: 4px; font-size: 11.5px; opacity: .75; }
.tl-tab:hover { background: var(--soft); color: var(--ink); }
.tl-tab.on { background: var(--acc-soft); color: var(--acc); }
.tabs-filters { display: flex; align-items: center; gap: 6px; flex: none; }
.tl-chip { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel); font-size: 12px; font-weight: 600; color: var(--ink2); white-space: nowrap; }
.tl-chip.on { border-color: var(--amb); background: var(--amb-soft); color: var(--amb-ink); }

.tut-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-top: 14px; align-items: stretch; }
.tut-card { display: flex; flex-direction: column; height: 100%; background: var(--panel); border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; transition: transform .14s ease, box-shadow .14s ease; }
.tut-card:hover { transform: translateY(-2px); box-shadow: var(--sh-up); }

.tut-thumb { position: relative; aspect-ratio: 16 / 9; width: 100%; background: #0f172a; overflow: hidden; padding: 0; display: block; }
.tut-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.play-ring { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 42px; height: 42px; border-radius: 50%; background: rgba(15, 23, 42, .76); color: #fff; border: 2px solid rgba(255, 255, 255, .85); display: grid; place-items: center; font-size: 14px; }
.tut-thumb:hover .play-ring { background: var(--acc); }
.dur-tag { position: absolute; right: 8px; bottom: 7px; padding: 2px 6px; border-radius: 5px; background: rgba(11, 18, 32, .84); color: #f8fafc; font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; }
.unrev-tag { position: absolute; left: 8px; top: 8px; padding: 2px 7px; border-radius: 5px; background: var(--red); color: #fff; font-size: 11px; font-weight: 700; }

.tut-body { flex: 1; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
.tut-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.node-id { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-weight: 700; color: var(--mute); }
.rev-state { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; color: var(--ink2); }
.tut-title { font-size: 14.5px; font-weight: 700; line-height: 1.38; color: var(--ink); margin: 0; }
.tut-desc { font-size: 12.5px; line-height: 1.48; color: var(--mute); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: 0; }
.tut-foot { margin-top: auto; padding-top: 8px; border-top: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
.tut-role { color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tut-acts { display: flex; align-items: center; gap: 5px; flex: none; }
.tut-acts a, .link-btn { color: var(--acc); font-size: 12px; font-weight: 600; text-decoration: none; }
.tut-acts a:hover, .link-btn:hover { text-decoration: underline; }
.tut-acts .sep { color: var(--line); }

.mask { position: fixed; inset: 0; background: rgba(8, 12, 22, .48); z-index: 75; display: flex; justify-content: flex-end; }
.detail-drawer { width: min(520px, 100%); height: 100%; background: var(--panel); border-left: 1px solid var(--line); padding: 20px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
.dd-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
.dd-head h3 { font-size: 18px; margin: 2px 0 0; }
.x { width: 32px; height: 32px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line); display: grid; place-items: center; flex: none; }
.x svg { width: 15px; height: 15px; }
.dd-acts { display: flex; gap: 8px; flex-wrap: wrap; }
.dd-acts a { text-decoration: none; }
.dd-kv { background: var(--soft); border: 1px solid var(--line); border-radius: 10px; padding: 10px 13px; display: grid; grid-template-columns: 90px 1fr; gap: 6px 10px; font-size: 13px; }
.dd-kv dt { color: var(--mute); font-weight: 600; }
.dd-kv dd { margin: 0; color: var(--ink2); }
.dd-sec h4 { font-size: 14px; margin: 0 0 6px; }
.dd-list { margin: 0; padding-left: 18px; display: grid; gap: 5px; font-size: 13px; color: var(--ink2); }
</style>
