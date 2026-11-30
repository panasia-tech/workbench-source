<template>
  <div class="page tl" @click="toolsOpen = false">
    <!-- 顶部单行聚焦标题 + 搜索/视图/收口工具菜单（彻底告别波音驾驶舱与胶囊汤） -->
    <header class="tl-head">
      <div class="tl-title">
        <h1>视频教程<Q k="tutorials" /></h1>
        <span class="tl-count">共 {{ shownNodes.length }} 节独立短片 · 点封面即从 00:00 播放</span>
      </div>

      <div class="tl-controls" @click.stop>
        <label class="tl-search">
          <Icon name="search" />
          <input v-model="kw" placeholder="搜页面、CAD、三角洲、扫码..." aria-label="搜索教程" />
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
            <p class="pop-cap">{{ roleLabel }} · {{ meta.version }}</p>
            <a v-if="meta.indexUrl" :href="meta.indexUrl" target="_blank" rel="noopener" @click="toolsOpen = false">
              钉钉 Wiki 节点总索引 ↗
            </a>
            <a v-if="meta.employeePdfUrl" :href="meta.employeePdfUrl" target="_blank" rel="noopener" @click="toolsOpen = false">
              员工操作手册 PDF ↗
            </a>
            <button @click="coverageModal = true; toolsOpen = false">导出发单 tutorial_coverage JSON</button>
            <button @click="historyModal = true; toolsOpen = false">核验与修订流水 ({{ historyList.length }})</button>
            <button @click="loadLedger(false); toolsOpen = false">刷新台账数据</button>
          </div>
        </div>
      </div>
    </header>

    <!-- 单行水平分类导航（取消左侧双重侧栏，保留外包隔离分组与筛选） -->
    <nav class="tl-tabs" aria-label="按业务分组筛选">
      <div class="tabs-scroll">
        <button
          class="tl-tab"
          :class="{ on: !selectedGroup && !selectedLevel && !onlyHandsOnPending && !onlyGap && !onlyTemplate }"
          @click="clearTree"
        >
          全部 <span>{{ allVisibleNodes.length }}</span>
        </button>
        <button
          v-for="g in groupStats"
          :key="g.name"
          class="tl-tab"
          :class="{ on: selectedGroup === g.name }"
          @click="pickGroup(g.name)"
        >
          {{ g.shortLabel }} <span>{{ g.total }}</span>
        </button>
      </div>

      <div class="tabs-filters">
        <button
          v-for="lv in ['L1', 'L2', 'L3']"
          :key="lv"
          class="tl-chip"
          :class="{ on: selectedLevel === lv }"
          @click="toggleLevel(lv)"
        >
          {{ lv }} ({{ levelCount(lv) }})
        </button>
        <button class="tl-chip" :class="{ on: onlyHandsOnPending }" @click="filterHandsOnPending">
          待主管补手把手实操 ({{ handsOnPendingCount }})
        </button>
        <button class="tl-chip" :class="{ on: onlyTemplate }" @click="filterTemplates">
          精选样板 (2)
        </button>
        <button class="tl-chip" :class="{ on: onlyGap }" @click="filterGaps">
          待复核 ({{ gapCount }})
        </button>
      </div>
    </nav>

    <div v-if="errorMsg" class="errbar" style="border-radius: 10px; margin: 12px 0">
      <span>{{ errorMsg }}</span>
      <button class="btn sm" @click="loadLedger(true)">重试</button>
    </div>

    <!-- 主视图：3–4 列 16:9 清晰视频封面墙（Cards-First + 去胶囊） -->
    <div v-if="viewMode === 'grid' && shownNodes.length" class="tut-grid">
      <article v-for="n in shownNodes" :key="n.node_id" class="tut-card">
        <button
          type="button"
          class="tut-thumb"
          :aria-label="`播放 ${n.node_id} ${n.title}`"
          @click="playNodeLocal(n)"
        >
          <img
            :src="thumbSrc(n.node_id)"
            :alt="n.title"
            @error="(e) => onThumbError(e, n.node_id)"
          />
          <span class="play-ring" aria-hidden="true">▶</span>
          <span class="dur-tag">{{ nodeDuration(n.node_id) }}</span>
          <span v-if="n.external_review_status === 'unreviewed'" class="unrev-tag">此内容未经过审查</span>
        </button>

        <div class="tut-body">
          <div class="tut-meta">
            <span class="tut-id">
              <template v-if="n.granularity_level">[{{ n.granularity_level }}] </template>{{ shortGroup(n.parent_group) }} · {{ n.node_id }}
            </span>
            <span class="tut-stat">
              <i class="dot" :class="n.coverage_status === '可用' ? 'grn' : 'amb'" />
              {{ n.hands_on_required && n.hands_on_status !== 'ready' ? '待补实操' : n.coverage_status }}
            </span>
          </div>

          <h3 class="tut-title" @click="playNodeLocal(n)">{{ n.title }}</h3>

          <div class="tut-foot">
            <button type="button" class="tut-act-play" @click="playNodeLocal(n)">▶ 00:00 播放</button>
            <a
              v-if="n.local_pdf_url || n.pdf_url"
              :href="n.local_pdf_url || n.pdf_url"
              target="_blank"
              rel="noopener"
              class="tut-act"
              @click.stop
            >
              PDF ↗
            </a>
            <a
              v-if="n.wiki_url"
              :href="n.wiki_url"
              target="_blank"
              rel="noopener"
              class="tut-act"
              @click.stop
            >
              Wiki ↗
            </a>
            <span class="spacer" />
            <button type="button" class="tut-act" @click.stop="jumpRoute(n.route_entry)">去实操</button>
            <button type="button" class="tut-act" @click.stop="openDetail(n)">详情</button>
          </div>
        </div>
      </article>
    </div>

    <!-- 备选：极简 4 列细线列表视图（零胶囊堆砌） -->
    <div v-else-if="viewMode === 'table' && shownNodes.length" class="tl-list-wrap">
      <table class="tl-tbl">
        <thead>
          <tr>
            <th>视频节点</th>
            <th>适用岗位</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="n in shownNodes" :key="n.node_id" @click="openDetail(n)">
            <td>
              <div class="tbl-title">{{ n.title }}</div>
              <div class="tbl-sub">
                {{ n.node_id }} · {{ shortGroup(n.parent_group) }} · 时长 {{ nodeDuration(n.node_id) }}
                <template v-if="n.external_review_status === 'unreviewed'"> · 此内容未经过审查</template>
              </div>
            </td>
            <td class="tbl-muted">{{ n.roles.join(' / ') }}</td>
            <td>
              <span class="tut-stat">
                <i class="dot" :class="n.coverage_status === '可用' ? 'grn' : 'amb'" />
                {{ n.coverage_status }}
              </span>
            </td>
            <td class="tbl-ops" @click.stop>
              <button class="tut-act-play" @click="playNodeLocal(n)">▶ 00:00 播放</button>
              <a v-if="n.wiki_url" :href="n.wiki_url" target="_blank" rel="noopener" class="tut-act">子页 ↗</a>
              <button class="tut-act" @click="jumpRoute(n.route_entry)">去实操</button>
              <button class="tut-act" @click="openDetail(n)">详情</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!shownNodes.length" class="tl-empty">
      <p>当前筛选下没有匹配的教程节点。</p>
      <button class="btn sm" @click="clearTree(); kw = ''">查看全部</button>
    </div>

    <!-- 右侧详情抽屉（清爽细线布局 + P1/P2 次要信息默认折叠） -->
    <div v-if="activeNode" class="mask" @click.self="activeNode = null">
      <aside class="drawer">
        <div class="top">
          <div>
            <p class="dr-eyebrow">{{ activeNode.node_id }} · {{ shortGroup(activeNode.parent_group) }} · {{ activeNode.owner }}</p>
            <h2>{{ activeNode.title }}</h2>
          </div>
          <button class="x" @click="activeNode = null"><Icon name="close" /></button>
        </div>

        <div class="dr-primary">
          <button v-if="activeNode.local_video_url" class="btn sm pri" @click="playNodeLocal(activeNode)">▶ 本地 00:00 播放</button>
          <a v-if="activeNode.local_pdf_url || activeNode.pdf_url" :href="activeNode.local_pdf_url || activeNode.pdf_url" target="_blank" rel="noopener" class="btn sm">本节点 PDF ↗</a>
          <a v-if="activeNode.wiki_url" :href="activeNode.wiki_url" target="_blank" rel="noopener" class="btn sm">专属 Wiki 子页 ↗</a>
          <button class="btn sm" @click="jumpRoute(activeNode.route_entry)">去实操页</button>
        </div>

        <section v-if="(activeNode.breadcrumb_nodes || []).length > 1 || (activeNode.child_nodes || []).length" class="dsec">
          <h4>层级导航与双槽位（{{ activeNode.granularity_level || '节点' }}）</h4>
          <p v-if="(activeNode.breadcrumb_nodes || []).length > 1" class="dline">
            <template v-for="(c, i) in activeNode.breadcrumb_nodes" :key="c.node_id">
              <span v-if="i > 0"> › </span>
              <button v-if="c.node_id !== activeNode.node_id" type="button" class="tut-act-play" @click="openDetail(c)">{{ c.granularity_level }} {{ c.short_title || c.node_id }}</button>
              <b v-else>{{ c.granularity_level }} {{ c.short_title || c.node_id }}</b>
            </template>
          </p>
          <p v-if="activeNode.category_group" class="dline"><b>① 同类项通用槽位：</b>{{ activeNode.category_group }}</p>
          <p class="dline">
            <b>② 主管手把手实操槽位：</b>
            <span v-if="activeNode.hands_on_status === 'ready'">已挂接（{{ activeNode.hands_on_title }}）</span>
            <span v-else-if="activeNode.hands_on_required">待「{{ activeNode.hands_on_owner || activeNode.owner }}」补录：{{ activeNode.hands_on_title }}</span>
            <span v-else>按需由主管加挂专项实操</span>
          </p>
          <div v-if="(activeNode.child_nodes || []).length" class="dr-links" style="margin-top: 6px">
            <button v-for="ch in activeNode.child_nodes" :key="ch.node_id" type="button" class="btn sm" @click="openDetail(ch)">
              {{ ch.granularity_level }} {{ ch.short_title || ch.node_id }}
            </button>
          </div>
        </section>

        <div v-if="activeNode.external_review_status === 'unreviewed'" class="dr-warn">
          ⚠ 此内容未经过审查：包含外部第三方参考链接或同行线索，严禁未经核验直接复用。
        </div>

        <section class="dsec">
          <h4>日常执行：Codex 协作与预期结果</h4>
          <p class="dline"><b>关联 Skill：</b><code>{{ activeNode.skill_name }}</code>（{{ activeNode.skill_status }}）</p>
          <p class="dline"><b>标准交办：</b>{{ activeNode.codex_prompt_hint }}</p>
          <p class="dline"><b>预期证据：</b>{{ activeNode.expected_evidence }}</p>
          <div style="margin-top: 8px">
            <button class="btn sm" @click="copyText(activeNode.codex_prompt_hint)">复制 Codex 交办词</button>
          </div>
        </section>

        <section class="dsec">
          <h4>停手边界与人工兜底</h4>
          <p class="dline"><b>触发人工：</b>{{ activeNode.manual_trigger }}</p>
          <p class="dline" v-if="activeNode.gap_reason"><b>当前说明：</b>{{ activeNode.gap_reason }}</p>
        </section>

        <details class="dsec dr-more">
          <summary>更多资料、源码归档与修订记录（按需展开）</summary>
          <div class="dr-more-body">
            <div class="dr-links">
              <a v-if="activeNode.video_wiki_url" :href="activeNode.video_wiki_url" target="_blank" rel="noopener" class="btn sm">
                Wiki 独立成片（{{ activeNode.timecode || '00:00' }}）↗
              </a>
              <a v-if="activeNode.source_wiki_url" :href="activeNode.source_wiki_url" target="_blank" rel="noopener" class="btn sm">
                可编辑源码包 ↗
              </a>
              <a v-if="activeNode.h5_url" :href="activeNode.h5_url" target="_blank" rel="noopener" class="btn sm">双视角 H5 ↗</a>
              <a v-if="activeNode.pdf_url" :href="activeNode.pdf_url" target="_blank" rel="noopener" class="btn sm">员工 PDF ↗</a>
              <a v-if="activeNode.manual_fallback_doc" :href="activeNode.manual_fallback_doc" target="_blank" rel="noopener" class="btn sm">兜底说明 ↗</a>
            </div>
            <p class="dline muted sm">适用岗位：{{ activeNode.roles.join('、') }}</p>
            <p class="dline muted sm">版本与音色：{{ activeNode.video_source_status }}</p>
            <p class="dline muted sm">最近核验：{{ activeNode.last_verified_by }}（{{ activeNode.last_verified_at }}）</p>
            <div v-if="nodeHistory.length" class="dr-hist">
              <div v-for="h in nodeHistory" :key="h.seq" class="hist-item">
                <span>{{ h.actor }} · {{ h.summary }}</span>
                <small class="muted">{{ h.createdAt }}</small>
              </div>
            </div>
          </div>
        </details>

        <section class="dsec">
          <h4>主管核验状态</h4>
          <p v-if="!canEdit" class="muted sm">
            当前为「{{ roleLabel }}」只读视角；如需修改复核状态，请由主管账号提交（服务端校验 403）。
          </p>
          <div v-else class="edit-form">
            <div class="fg2">
              <label>通用覆盖状态
                <select v-model="editForm.coverage_status">
                  <option>待人工复核</option>
                  <option>可用</option>
                  <option>待更新</option>
                  <option>缺通用讲解</option>
                </select>
              </label>
              <label>Skill 状态
                <select v-model="editForm.skill_status">
                  <option>Skill 已核</option>
                  <option>待核</option>
                  <option>人工处理</option>
                </select>
              </label>
              <label>人工兜底状态
                <select v-model="editForm.fallback_status">
                  <option>已配兜底</option>
                  <option>Skill 已覆盖无需兜底</option>
                  <option>待主管按需补录</option>
                </select>
              </label>
              <label>起始时间码
                <input v-model="editForm.timecode" placeholder="00:00" />
              </label>
              <label>② 手把手实操状态
                <select v-model="editForm.hands_on_status">
                  <option value="pending_supervisor">待主管补录实操</option>
                  <option value="optional">按需加挂专项</option>
                  <option value="ready">已挂接主管实操</option>
                </select>
              </label>
              <label>② 实操责任主管
                <input v-model="editForm.hands_on_owner" placeholder="如：工程类主管" />
              </label>
            </div>
            <label>② 手把手实操标题
              <input v-model="editForm.hands_on_title" placeholder="如：CAD 纸图转 DWG 真单手把手录屏" />
            </label>
            <label>② 手把手实操视频链接（填好自动标记为已挂接）
              <input v-model="editForm.hands_on_video_url" placeholder="https://alidocs.dingtalk.com/i/nodes/..." />
            </label>
            <label>备注与缺口说明
              <textarea v-model="editForm.gap_reason" rows="2" />
            </label>
            <label>本次核验留痕说明
              <input v-model="editForm.note" placeholder="例如：主管逐帧核验 00:00 成片与 GUI 实操一致" />
            </label>
            <div style="display: flex; gap: 8px; align-items: center">
              <button class="btn pri sm" :disabled="saving" @click="saveUpdate">
                {{ saving ? '保存中...' : '保存主管核验记录' }}
              </button>
              <span v-if="saveErr" class="muted" style="color: #dc2626">{{ saveErr }}</span>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <!-- 核验与修订流水弹窗（从页面底部迁入按需查看） -->
    <div v-if="historyModal" class="mask" @click.self="historyModal = false">
      <div class="modal-cov card">
        <div class="top">
          <h3>最近修订与核验流水（只追加留痕）</h3>
          <button class="btn sm" @click="historyModal = false">关闭</button>
        </div>
        <div class="hist-scroll">
          <div v-for="h in historyList" :key="h.seq" class="hist-item">
            <span><b>{{ h.nodeId }}</b> · {{ h.actor }} · {{ h.summary }}</span>
            <small class="muted">{{ h.createdAt }}</small>
          </div>
          <p v-if="!historyList.length" class="muted sm">暂无修订记录。</p>
        </div>
      </div>
    </div>

    <!-- MCP tutorial_coverage 结构预览弹窗 -->
    <div v-if="coverageModal" class="mask" @click.self="coverageModal = false">
      <div class="modal-cov card">
        <div class="top">
          <h3>MCP demo_materials.tutorial_coverage 实时导出</h3>
          <button class="btn sm" @click="coverageModal = false">关闭</button>
        </div>
        <p class="muted sm">按本次可见节点生成，一节点一专属 Wiki 子页、独立 00:00 成片与源码包，可直接对照发单门禁检查。</p>
        <pre class="cov-pre">{{ JSON.stringify(coverageJson, null, 2) }}</pre>
        <div style="display: flex; gap: 8px; justify-content: flex-end">
          <button class="btn sm pri" @click="copyText(JSON.stringify(coverageJson, null, 2))">复制 JSON</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import Q from './Q.vue'
import Icon from './Icon.vue'
import { toast, openVideo } from './ui.js'
import { TUTORIAL_DURATIONS } from './tutorialThumbs.js'

const actorName = () => localStorage.getItem('erp_user') || 'chenxm'

const nodes = ref([])
const historyList = ref([])
const meta = reactive({ version: 'V6-20261124-merged-cs', indexUrl: '', employeePdfUrl: '' })
const role = ref('sales')
const roleLabel = ref('读取中')
const canEdit = ref(false)
const allowedViews = ref(['all', 'sales', 'cs', 'gaps'])
const viewScope = ref('all')
const viewMode = ref('grid')
const toolsOpen = ref(false)

const selectedGroup = ref('')
const selectedLevel = ref('')
const onlyHandsOnPending = ref(false)
const onlyGap = ref(false)
const onlyTemplate = ref(false)
const kw = ref('')
const errorMsg = ref('')

const activeNode = ref(null)
const nodeHistory = ref([])
const saving = ref(false)
const saveErr = ref('')
const coverageModal = ref(false)
const historyModal = ref(false)

const editForm = reactive({
  coverage_status: '待人工复核',
  skill_status: 'Skill 已核',
  fallback_status: '已配兜底',
  timecode: '00:00',
  gap_reason: '',
  note: '',
  hands_on_status: 'optional',
  hands_on_title: '',
  hands_on_video_url: '',
  hands_on_owner: '',
})

const SHORT_GROUP_MAP = {
  '00｜公司共用开场与跨台交接': '共用开场',
  '01｜日常待办与新人入门': '日常入门',
  '02｜实物与库存全量库': '实物选品',
  '03｜两步清洗与群控发布': '清洗群控',
  '04A｜虚拟情报全域总览（L1）': '虚拟 L1',
  '04B｜虚拟情报页签与细分赛道（L2）': '虚拟 L2',
  '04B｜虚拟建卡与库存管理（L1/L2）': '建卡 L1/L2',
  '04C｜虚拟情报与产品卡微步骤（L3）': '虚拟 L3',
  '04C｜虚拟产品卡 8 步与检查微步骤（L3）': '建卡 L3',
  '05A｜服务类能力全域总览（L1）': '服务 L1',
  '05B｜服务能力流程与样板赛道（L2）': '服务 L2',
  '05C｜服务 14 步与关键机制微步骤（L3）': '服务 L3',
  '06｜订单履约与经营中枢': '订单经营',
  '07｜内部接待与接管统筹': '接待接管',
  '07｜外部客服独立视图（单应用合并入销售工作台）': '外部客服',
}

function shortGroup(raw) {
  if (!raw) return '其他'
  if (SHORT_GROUP_MAP[raw]) return SHORT_GROUP_MAP[raw]
  if (raw.includes('外部客服')) return '外部客服'
  return raw.replace(/^\d+[A-Z]?｜/, '').slice(0, 6)
}

const thumbSrc = (nid) => `/img/tutorials/${encodeURIComponent(nid)}.jpg`
const nodeDuration = (nid) => TUTORIAL_DURATIONS[nid] || '01:35'
function onThumbError(ev, nid) {
  const im = ev.target
  if (!im || im.dataset.fb) return
  im.dataset.fb = '1'
  im.src = `/img/tutorials/${encodeURIComponent(nid.startsWith('CS-') ? 'CS-ONBOARD-01' : 'SALES-SHARED-00')}.jpg`
}

const allVisibleNodes = computed(() => nodes.value)
const gapCount = computed(() => allVisibleNodes.value.filter((x) => x.coverage_status !== '可用').length)
const handsOnPendingCount = computed(() => allVisibleNodes.value.filter((x) => x.hands_on_required && x.hands_on_status !== 'ready').length)
const levelCount = (lv) => allVisibleNodes.value.filter((x) => x.granularity_level === lv).length

const groupStats = computed(() => {
  const map = new Map()
  for (const n of nodes.value) {
    if (!map.has(n.parent_group)) {
      map.set(n.parent_group, {
        name: n.parent_group,
        shortLabel: shortGroup(n.parent_group),
        total: 0,
      })
    }
    map.get(n.parent_group).total += 1
  }
  return [...map.values()]
})

const shownNodes = computed(() => {
  const word = kw.value.trim().toLowerCase()
  return nodes.value.filter((n) => {
    if (selectedGroup.value && n.parent_group !== selectedGroup.value) return false
    if (selectedLevel.value && n.granularity_level !== selectedLevel.value) return false
    if (onlyHandsOnPending.value && !(n.hands_on_required && n.hands_on_status !== 'ready')) return false
    if (onlyGap.value && n.coverage_status === '可用') return false
    if (onlyTemplate.value && !['SALES-VI-L3-CAD', 'SALES-SVC-L2-DELTA'].includes(n.node_id)) return false
    if (!word) return true
    return [n.node_id, n.title, n.parent_group, n.category_group, n.skill_name, n.owner, ...(n.roles || [])]
      .join(' ')
      .toLowerCase()
      .includes(word)
  })
})

const coverageJson = computed(() => ({
  index_url: meta.indexUrl || '#/tutorials',
  required_nodes: nodes.value.map((n) => n.node_id),
  entries: nodes.value.map((n) => {
    const row = {
      node_id: n.node_id,
      wiki_url: n.wiki_url,
      video_url: n.video_wiki_url,
      timecode: n.timecode || '00:00',
    }
    if (n.source_wiki_url) {
      row.render_project = {
        source_url: n.source_wiki_url,
        revision: n.revision || 'sales-v6-20261124-r1',
        human_review_status: n.human_review_status || 'pending',
      }
    }
    if (n.external_reference && n.external_reference.source_url) {
      row.external_reference = n.external_reference
    }
    return row
  }),
}))

function playNodeLocal(n) {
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
  })
}

async function loadLedger(quiet = false) {
  errorMsg.value = ''
  try {
    const r = await fetch(
      `/api/tutorials/ledger?actor=${encodeURIComponent(actorName())}&scope=${encodeURIComponent(viewScope.value)}`,
    )
    const d = await r.json()
    if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`)
    nodes.value = d.nodes || []
    historyList.value = d.history || []
    meta.version = d.version || meta.version
    meta.indexUrl = d.indexUrl || ''
    meta.employeePdfUrl = d.employeePdfUrl || ''
    role.value = d.role || 'sales'
    roleLabel.value = d.roleLabel || ''
    canEdit.value = Boolean(d.canEdit)
    allowedViews.value = d.allowedViews || ['all', 'sales', 'cs', 'gaps']
    if (!allowedViews.value.includes(viewScope.value)) {
      viewScope.value = allowedViews.value[0] || 'cs'
    }
    if (!quiet) toast('台账已更新')
  } catch (e) {
    errorMsg.value = String(e.message || e)
  }
}

function clearTree() {
  selectedGroup.value = ''
  selectedLevel.value = ''
  onlyHandsOnPending.value = false
  onlyGap.value = false
  onlyTemplate.value = false
}

function toggleLevel(lv) {
  selectedGroup.value = ''
  onlyGap.value = false
  onlyTemplate.value = false
  onlyHandsOnPending.value = false
  selectedLevel.value = selectedLevel.value === lv ? '' : lv
}

function filterHandsOnPending() {
  selectedGroup.value = ''
  selectedLevel.value = ''
  onlyGap.value = false
  onlyTemplate.value = false
  onlyHandsOnPending.value = !onlyHandsOnPending.value
}

function filterTemplates() {
  selectedGroup.value = ''
  selectedLevel.value = ''
  onlyHandsOnPending.value = false
  onlyGap.value = false
  onlyTemplate.value = !onlyTemplate.value
}

function filterGaps() {
  selectedGroup.value = ''
  selectedLevel.value = ''
  onlyHandsOnPending.value = false
  onlyTemplate.value = false
  onlyGap.value = !onlyGap.value
}

function pickGroup(name) {
  onlyGap.value = false
  onlyTemplate.value = false
  onlyHandsOnPending.value = false
  selectedLevel.value = ''
  selectedGroup.value = selectedGroup.value === name ? '' : name
}

async function openDetail(n) {
  activeNode.value = n
  saveErr.value = ''
  editForm.coverage_status = n.coverage_status || '待人工复核'
  editForm.skill_status = n.skill_status || 'Skill 已核'
  editForm.fallback_status = n.fallback_status || '已配兜底'
  editForm.timecode = n.timecode || '00:00'
  editForm.gap_reason = n.gap_reason || ''
  editForm.hands_on_status = n.hands_on_status || 'optional'
  editForm.hands_on_title = n.hands_on_title || ''
  editForm.hands_on_video_url = n.hands_on_video_url || ''
  editForm.hands_on_owner = n.hands_on_owner || ''
  editForm.note = ''
  try {
    const r = await fetch(`/api/tutorials/node/${encodeURIComponent(n.node_id)}?actor=${encodeURIComponent(actorName())}`)
    const d = await r.json()
    if (r.ok && d.ok) {
      activeNode.value = d.node
      editForm.coverage_status = d.node.coverage_status || editForm.coverage_status
      editForm.skill_status = d.node.skill_status || editForm.skill_status
      editForm.fallback_status = d.node.fallback_status || editForm.fallback_status
      editForm.timecode = d.node.timecode || editForm.timecode
      editForm.gap_reason = d.node.gap_reason || ''
      editForm.hands_on_status = d.node.hands_on_status || 'optional'
      editForm.hands_on_title = d.node.hands_on_title || ''
      editForm.hands_on_video_url = d.node.hands_on_video_url || ''
      editForm.hands_on_owner = d.node.hands_on_owner || ''
      nodeHistory.value = d.history || []
    }
  } catch {
    nodeHistory.value = []
  }
}

async function saveUpdate() {
  if (!activeNode.value) return
  saving.value = true
  saveErr.value = ''
  try {
    const r = await fetch(
      `/api/tutorials/node/${encodeURIComponent(activeNode.value.node_id)}/update?actor=${encodeURIComponent(actorName())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coverage_status: editForm.coverage_status,
          skill_status: editForm.skill_status,
          fallback_status: editForm.fallback_status,
          timecode: editForm.timecode,
          gap_reason: editForm.gap_reason,
          hands_on_status: editForm.hands_on_status,
          hands_on_title: editForm.hands_on_title,
          hands_on_video_url: editForm.hands_on_video_url,
          hands_on_owner: editForm.hands_on_owner,
          note: editForm.note,
        }),
      },
    )
    const d = await r.json()
    if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`)
    activeNode.value = d.node
    nodeHistory.value = d.history || []
    toast('主管核验记录已保存并追加审计留痕')
    await loadLedger(true)
  } catch (e) {
    saveErr.value = String(e.message || e)
  } finally {
    saving.value = false
  }
}

function jumpRoute(route) {
  if (!route) return
  location.hash = route.split(' ')[0]
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('已复制到剪贴板')
  } catch {
    toast('请手动选中复制')
  }
}

async function syncFromHash() {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '')
  const wantView = qs.get('view') === 'cs' ? 'cs' : null
  if (wantView && wantView !== viewScope.value) {
    viewScope.value = wantView
    await loadLedger(true)
  } else if (!nodes.value.length) {
    await loadLedger(true)
  }
  const targetId = qs.get('node')
  if (targetId) {
    const hit = nodes.value.find((x) => x.node_id === targetId)
    if (hit) await openDetail(hit)
  }
}

onMounted(async () => {
  await syncFromHash()
  window.addEventListener('hashchange', syncFromHash)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', syncFromHash)
})
</script>

<style scoped>
.tl { padding: 14px 24px 64px; max-width: 1560px; }

/* 顶部单行聚焦头：高度压缩、去冗余副标题与 6 胶囊指标 */
.tl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.tl-title { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.tl-title h1 { font-size: 24px; margin: 0; letter-spacing: -.02em; font-weight: 800; }
.tl-count { font-size: 13px; color: var(--mute); }

.tl-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tl-search {
  display: flex;
  align-items: center;
  gap: 7px;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 9px;
  padding: 0 10px;
  height: 32px;
  width: 220px;
}
.tl-search svg { width: 14px; height: 14px; color: var(--mute); flex: none; }
.tl-search input { border: 0; outline: none; background: transparent; width: 100%; font-size: 13px; color: var(--ink); }

.tl-seg {
  display: inline-flex;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 9px;
  padding: 2px;
}
.tl-seg button {
  height: 26px;
  padding: 0 10px;
  border-radius: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--mute);
}
.tl-seg button.on { background: var(--panel); color: var(--ink); box-shadow: 0 1px 2px rgba(0, 0, 0, .06); }

.tl-menu-wrap { position: relative; }
.tl-more-btn {
  height: 32px;
  padding: 0 11px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--panel);
  color: var(--ink2);
  font-size: 12.5px;
  font-weight: 600;
}
.tl-more-btn:hover, .tl-more-btn.on { border-color: var(--acc); color: var(--acc); }
.tl-popover {
  position: absolute;
  right: 0;
  top: 38px;
  width: 248px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 6px;
  box-shadow: var(--sh-up);
  z-index: 40;
  display: grid;
  gap: 2px;
}
.pop-cap {
  margin: 0;
  padding: 6px 10px;
  font-size: 11.5px;
  color: var(--mute);
  border-bottom: 1px solid var(--line);
}
.tl-popover a, .tl-popover button {
  display: block;
  width: 100%;
  text-align: left;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 12.5px;
  color: var(--ink2);
  font-weight: 500;
}
.tl-popover a:hover, .tl-popover button:hover { background: var(--soft); color: var(--ink); }

/* 单行细线分组条 */
.tl-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}
.tabs-scroll {
  display: flex;
  align-items: center;
  gap: 2px;
  overflow-x: auto;
  scrollbar-width: none;
}
.tabs-scroll::-webkit-scrollbar { display: none; }
.tl-tab {
  position: relative;
  padding: 8px 11px 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--mute);
  white-space: nowrap;
}
.tl-tab span { font-size: 11.5px; opacity: .7; margin-left: 3px; font-variant-numeric: tabular-nums; }
.tl-tab:hover { color: var(--ink); }
.tl-tab.on { color: var(--acc); }
.tl-tab.on::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 0;
  height: 2px;
  border-radius: 2px;
  background: var(--acc);
}

.tabs-filters { display: flex; align-items: center; gap: 6px; flex: none; padding-bottom: 4px; }
.tl-chip {
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--mute);
  border: 1px solid transparent;
}
.tl-chip:hover { color: var(--ink); background: var(--soft); }
.tl-chip.on { color: var(--acc); border-color: var(--acc); background: var(--acc-soft); }

/* 主视图：视频封面卡片网格（每张卡片仅 1 处状态点 + 纯净排版） */
.tut-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(292px, 1fr));
  gap: 18px;
}
.tut-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: border-color .15s ease, transform .15s ease;
}
.tut-card:hover { border-color: var(--acc); transform: translateY(-1px); }

.tut-thumb {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: var(--soft);
  overflow: hidden;
  padding: 0;
  cursor: pointer;
}
.tut-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.play-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(15, 23, 42, .62);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 15px;
  padding-left: 2px;
  transition: background .15s ease, transform .15s ease;
}
.tut-card:hover .play-ring { background: var(--acc); transform: translate(-50%, -50%) scale(1.06); }
.dur-tag {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(15, 23, 42, .76);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.unrev-tag {
  position: absolute;
  left: 8px;
  top: 8px;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(185, 28, 28, .88);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.tut-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}
.tut-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--mute);
}
.tut-id { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tut-stat { display: inline-flex; align-items: center; gap: 5px; flex: none; color: var(--mute); font-weight: 600; }
.dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.dot.grn { background: #16a34a; }
.dot.amb { background: #d97706; }

.tut-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.42;
  color: var(--ink);
  cursor: pointer;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 41px;
}
.tut-title:hover { color: var(--acc); }

.tut-foot {
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  gap: 10px;
}
.spacer { margin-left: auto; }
.tut-act-play {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--acc);
  padding: 2px 0;
}
.tut-act-play:hover { text-decoration: underline; }
.tut-act {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--mute);
  padding: 2px 0;
}
.tut-act:hover { color: var(--ink); }

/* 备选：极简 4 列细线列表 */
.tl-list-wrap {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow-x: auto;
}
.tl-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tl-tbl th {
  text-align: left;
  padding: 10px 14px;
  font-size: 12px;
  color: var(--mute);
  border-bottom: 1px solid var(--line);
  font-weight: 600;
}
.tl-tbl td { padding: 12px 14px; border-top: 1px solid var(--line); vertical-align: middle; }
.tl-tbl tbody tr { cursor: pointer; }
.tl-tbl tbody tr:hover td { background: var(--soft); }
.tbl-title { font-weight: 700; color: var(--ink); line-height: 1.4; }
.tbl-sub { font-size: 12px; color: var(--mute); margin-top: 2px; }
.tbl-muted { color: var(--ink2); font-size: 12.5px; }
.tbl-ops { white-space: nowrap; display: flex; gap: 12px; align-items: center; }

.tl-empty { padding: 48px 16px; text-align: center; color: var(--mute); display: grid; gap: 10px; justify-items: center; }

/* 详情抽屉与弹窗 */
.mask { position: fixed; inset: 0; background: rgba(8, 12, 22, .52); z-index: 80; display: flex; justify-content: flex-end; }
.drawer { width: min(560px, 100%); height: 100%; background: var(--panel); overflow-y: auto; padding: 24px 26px 44px; box-shadow: var(--sh-up); }
.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.dr-eyebrow { margin: 0 0 4px; font-size: 12px; color: var(--mute); }
.top h2 { font-size: 20px; margin: 0; line-height: 1.35; }
.x { width: 32px; height: 32px; border-radius: 50%; background: var(--soft); display: grid; place-items: center; flex: none; }
.x svg { width: 16px; height: 16px; }

.dr-primary { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.dr-warn {
  margin-top: 14px;
  padding: 9px 12px;
  border-radius: 10px;
  background: rgba(185, 28, 28, .08);
  color: #b91c1c;
  border: 1px solid rgba(185, 28, 28, .28);
  font-size: 12.5px;
}

.dsec { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--line); }
.dsec h4 { margin: 0 0 8px; font-size: 13.5px; color: var(--ink); }
.dline { margin: 4px 0; font-size: 13px; line-height: 1.6; color: var(--ink2); }

.dr-more summary {
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  color: var(--ink2);
  list-style: none;
}
.dr-more-body { margin-top: 12px; display: grid; gap: 8px; }
.dr-links { display: flex; gap: 8px; flex-wrap: wrap; }
.dr-hist { margin-top: 6px; border-top: 1px solid var(--line); padding-top: 8px; display: grid; gap: 6px; }
.hist-item { display: flex; justify-content: space-between; gap: 10px; font-size: 12.5px; color: var(--ink2); padding: 6px 0; border-bottom: 1px solid var(--line); }

.edit-form { display: grid; gap: 10px; font-size: 13px; margin-top: 8px; }
.fg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.edit-form label { display: grid; gap: 4px; font-weight: 600; color: var(--ink2); }
.edit-form input, .edit-form select, .edit-form textarea {
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 7px 10px;
  background: var(--panel);
  color: var(--ink);
  font: inherit;
}

.modal-cov { margin: auto; width: min(760px, 92vw); max-height: 85vh; display: grid; gap: 12px; }
.hist-scroll { max-height: 55vh; overflow: auto; }
.cov-pre { max-height: 55vh; overflow: auto; background: var(--soft); padding: 14px; border-radius: 12px; font-size: 12px; line-height: 1.5; margin: 0; }
</style>
