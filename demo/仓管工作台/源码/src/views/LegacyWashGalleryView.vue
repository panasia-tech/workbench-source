<template>
  <div class="gal">
    <header class="head">
      <div class="ttl">
        <h1>历史库存清洗<Q k="legacy-wash" /></h1>
        <p class="sum">
          <button class="big red" @click="flt = flt === 'red' ? 'all' : 'red'">
            <b>{{ counts.red }}</b> 件红灯阻塞（当日必清）
          </button>
          <button class="big amb" @click="flt = flt === 'amb' ? 'all' : 'amb'">
            <b>{{ counts.amb }}</b> 件黄灯待补
          </button>
          <button class="big grn" @click="flt = flt === 'grn' ? 'all' : 'grn'">
            <b>{{ counts.grn }}</b> 件绿灯齐套可卖
          </button>
        </p>
      </div>

      <div class="tools">
        <label class="search">
          <Icon name="search" />
          <input v-model="q" placeholder="搜货号、型号、库位、卡点" />
        </label>
        <button class="btn" @click="onlyLegacy = !onlyLegacy">
          {{ onlyLegacy ? '仅看历史存量' : '全量售前诊断' }}
        </button>
        
      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="售前清洗状态">
        <button :class="{ on: flt === 'all' }" @click="flt = 'all'">异常置顶</button>
        <button :class="{ on: flt === 'red' }" @click="flt = 'red'"><i class="dot red"></i>红灯阻塞 <em>{{ counts.red }}</em></button>
        <button :class="{ on: flt === 'amb' }" @click="flt = 'amb'"><i class="dot amb"></i>黄灯待补 <em>{{ counts.amb }}</em></button>
        <button :class="{ on: flt === 'grn' }" @click="flt = 'grn'"><i class="dot grn"></i>已齐套可卖 <em>{{ counts.grn }}</em></button>
      </div>
      <span class="tag acc">今日放行率 {{ clearPct }}%（{{ counts.grn }} / {{ enriched.length }}）</span>
    </div>

    <!-- 异常置顶区：只放清晰大图卡 + 4个状态徽章，点击进入抽屉一步步补齐 -->
    <section v-if="shownAbnormal.length" class="grp">
      <h2><i class="dot red"></i>红/黄阻塞待补齐 · 点开按 4 步放行<em>{{ shownAbnormal.length }}</em></h2>
      <div class="grid">
        <article
          v-for="row in shownAbnormal"
          :key="row.sku.code"
          class="gc"
          :class="row.diag.lvl"
          tabindex="0"
          @click="openWashDrawer(row)"
          @keydown.enter="openWashDrawer(row)"
        >
          <div class="img">
            <img v-if="row.sku.realImgCount > 0 && row.sku.realThumb" :src="row.sku.realThumb" :alt="row.sku.model" />
            <div v-else class="noimg"><b>待补实拍图</b><span>禁止用旧图/网图顶替</span></div>
            <span class="badge" :class="row.diag.lvl">
              {{ row.diag.lvl === 'red' ? `✕ 差 ${row.diag.redCount} 项卖不了` : `! 黄灯 ${row.diag.ambCount} 项待补` }}
            </span>
            <span class="kind">{{ row.sku.legacySource ? '历史存量' : row.sku.zone }}</span>
            <span v-if="row.sku.ageDays >= 28" class="srcb miss">滞销 {{ row.sku.ageDays }} 天</span>
          </div>
          <div class="body">
            <h3>{{ row.sku.brand }} {{ row.sku.model }}</h3>
            <p class="sub mono">#{{ row.sku.code }} · 库位 {{ row.sku.location }} · ¥{{ row.sku.cost }}</p>
            <div class="chips" style="margin-top:8px">
              <span
                v-for="g in row.diag.gates"
                :key="g.key"
                class="tag"
                :class="g.lvl === 'grn' ? 'grn' : g.lvl"
              >{{ g.lvl === 'grn' ? '✓' : '✕' }} {{ shortGate(g.key) }}</span>
            </div>
            <div class="why" :class="row.diag.lvl">
              <span>{{ firstGap(row.diag) }} <b style="margin-left:4px">步入洗绿 ›</b></span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <div v-else-if="flt !== 'grn'" class="card" style="margin-top:20px;background:var(--grn-soft);border:1px solid #bfead3">
      <b style="color:var(--grn-ink)">✓ 太棒了，当前没有阻塞上架的商品！</b>
    </div>

    <!-- 绿灯可卖正常队列：搜索或切到绿灯时出现，默认全部视图安静折叠 -->
    <section v-if="(flt === 'grn' || q.trim()) && shownGreen.length" class="grp">
      <h2><i class="dot grn"></i>绿灯齐套（销售已可直接开卖）<em>{{ shownGreen.length }}</em></h2>
      <div class="grid">
        <article
          v-for="row in shownGreen"
          :key="row.sku.code"
          class="gc grn"
          tabindex="0"
          @click="openWashDrawer(row)"
          @keydown.enter="openWashDrawer(row)"
        >
          <div class="img">
            <img v-if="row.sku.realImgCount > 0 && row.sku.realThumb" :src="row.sku.realThumb" :alt="row.sku.model" />
            <div v-else class="noimg"><b>绿灯可卖</b></div>
            <span class="badge grn">✓ 四关全通可卖</span>
            <span class="kind">{{ row.sku.location }}</span>
          </div>
          <div class="body">
            <h3>{{ row.sku.brand }} {{ row.sku.model }}</h3>
            <p class="sub mono">#{{ row.sku.code }} · 库位 {{ row.sku.location }}</p>
            <div class="why grn"><span>全检/视频/实拍/子母码均齐套，不用管</span></div>
          </div>
        </article>
      </div>
    </section>

    <details v-else-if="flt === 'all' && !q.trim() && shownGreen.length" class="qfold">
      <summary>
        <span>✓ 绿灯齐套正常队列（{{ shownGreen.length }} 件，销售已可直接开卖）· 平时不用管，搜索或点击展开</span>
        <span class="tag grn">点击展开 ▾</span>
      </summary>
      <div class="qfold-body">
        <div class="grid">
          <article
            v-for="row in shownGreen"
            :key="row.sku.code"
            class="gc grn"
            tabindex="0"
            @click="openWashDrawer(row)"
            @keydown.enter="openWashDrawer(row)"
          >
            <div class="img">
              <img v-if="row.sku.realImgCount > 0 && row.sku.realThumb" :src="row.sku.realThumb" :alt="row.sku.model" />
              <div v-else class="noimg"><b>已可卖</b></div>
              <span class="badge grn">✓ 四关全通</span>
              <span class="kind">{{ row.sku.location }}</span>
            </div>
            <div class="body">
              <h3>{{ row.sku.brand }} {{ row.sku.model }}</h3>
              <p class="sub mono">#{{ row.sku.code }} · 库位 {{ row.sku.location }}</p>
            </div>
          </article>
        </div>
      </div>
    </details>

    <!-- 点击卡片进入 4 步清洗抽屉（一步一个动作，补齐实时翻绿） -->
    <StepDrawer
      :open="Boolean(activeRow)"
      :title="activeRow ? `${activeRow.sku.brand} ${activeRow.sku.model}` : ''"
      :subtitle="activeRow ? `#${activeRow.sku.code} · 库位 ${activeRow.sku.location} · ¥${activeRow.sku.cost}` : ''"
      :badge="activeRow ? (activeRow.diag.lvl === 'grn' ? '✓ 已齐套可卖' : activeRow.diag.lvl === 'red' ? '✕ 红灯阻塞' : '! 黄灯待补') : ''"
      :badge-cls="activeRow?.diag.lvl || 'acc'"
      :thumb="activeRow?.sku.realThumb || ''"
      :steps="drawerSteps"
      :active-step="drawerStep"
      @close="activeCode = ''"
      @step="drawerStep = $event"
    >
      <template v-if="activeRow">
        <div v-if="activeRow.sku.zone === '待修/送修中' || activeRow.sku.zone === '异常隔离（不可售）'" class="sd-card bad">
          <b>当前处于特殊隔离/待修状态（{{ activeRow.sku.zone }}）</b>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button
              v-if="activeRow.sku.zone === '待修/送修中'"
              class="btn pri"
              :disabled="locked"
              @click="activeCode = ''; openItemDetail(activeRow.sku.code)"
            >去填修回专项复检解锁 ›</button>
            <button
              v-else
              class="btn bad"
              @click="activeCode = ''; go('anomaly', 'ANO-2602')"
            >去异常双轨请主管放行 ›</button>
          </div>
        </div>

        <template v-else>
          <!-- 第 1 步：爱回收结构化全检 -->
          <div v-if="drawerStep === 0" class="sd-card" :class="activeRow.sku.inspectComplete !== false ? 'ok' : 'bad'">
            <b>第 1 步 · 爱回收结构化全检</b>
            <p class="muted" style="font-size:13px">{{ activeRow.diag.gates[0]?.text }}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button
                v-if="activeRow.sku.inspectComplete === false"
                class="btn pri"
                :disabled="locked"
                @click="activeCode = ''; openOrCreateLegacyInspection(activeRow.sku)"
              >去补爱回收式全检 ›</button>
              <span v-else class="tag grn">✓ 全检报告已完备</span>
            </div>
          </div>

          <!-- 第 2 步：补录完整通电实测视频 -->
          <div v-else-if="drawerStep === 1" class="sd-card" :class="activeRow.sku.fullVideoReady !== false ? 'ok' : 'bad'">
            <b>第 2 步 · 完整通电/拆封实测视频</b>
            <p class="muted" style="font-size:13px">{{ activeRow.diag.gates[1]?.text }}</p>
            <template v-if="activeRow.sku.fullVideoReady === false">
              <div style="border-radius:8px;background:#0f172a;padding:12px 14px;color:#cbd5e1;font-size:12.5px">
                <span class="tag red">● 高拍仪 1080P 实录</span> · 序列号微距 3s → 开机亮屏 → 按键测试（{{ vidDuration }}）
              </div>
              <label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;cursor:pointer">
                <input type="checkbox" v-model="vidVerified" />
                <span>我已回放首尾 3 秒，确认画面清晰可读、非坏片，可供客服发给买家</span>
              </label>
              <Lock
                :ok="vidVerified && !locked"
                reason="必须先勾选确认已回放核验视频清晰可读"
                kind="pri"
                @go="doSaveVideo(activeRow.sku)"
              >确认入库并进入下一步 ›</Lock>
            </template>
            <span v-else class="tag grn">✓ 完整实测视频已入库</span>
          </div>

          <!-- 第 3 步：本机实拍与库位图 -->
          <div v-else-if="drawerStep === 2" class="sd-card" :class="activeRow.sku.realImgCount > 0 && activeRow.sku.locImgCount > 0 ? 'ok' : 'warn'">
            <b>第 3 步 · 本机实拍与库位图</b>
            <p class="muted" style="font-size:13px">
              实拍图 {{ activeRow.sku.realImgCount }} 张 · 库位同框图 {{ activeRow.sku.locImgCount }} 张（严禁拿网图或旧图顶替）
            </p>
            <button
              v-if="activeRow.sku.realImgCount === 0 || activeRow.sku.locImgCount === 0"
              class="btn pri"
              :disabled="locked"
              @click="doSavePhotos(activeRow.sku)"
            >📷 现场补拍{{ activeRow.sku.realImgCount === 0 ? '实拍+库位图' : '库位同框图' }}并继续</button>
            <span v-else class="tag grn">✓ 实拍图与库位图齐备</span>
          </div>

          <!-- 第 4 步：绑标准型号与子母副码 -->
          <div v-else class="sd-card" :class="activeRow.sku.spuCode && activeRow.sku.subCodesBound !== false ? 'ok' : 'warn'">
            <b>第 4 步 · 绑定标准型号 · 打印配件袋子母副码</b>
            <template v-if="!activeRow.sku.spuCode || activeRow.sku.subCodesBound === false">
              <label style="display:grid;gap:4px;font-size:12.5px;font-weight:600">
                标准型号编码
                <select v-model="codeForm.spuCode" class="inp">
                  <option value="">-- 请选择标准型号 --</option>
                  <option v-for="sp in candidateSpus" :key="sp.spuCode" :value="sp.spuCode">
                    {{ sp.spuCode }} · {{ sp.brand }} {{ sp.model }}（{{ sp.spec }}）
                  </option>
                </select>
              </label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <label style="display:grid;gap:4px;font-size:12.5px;font-weight:600">
                  主机库位
                  <select v-model="codeForm.binCode" class="inp">
                    <option v-for="b in saleableBins" :key="b.code" :value="b.code">{{ b.code }}（{{ b.zone }}）</option>
                  </select>
                </label>
                <label style="display:grid;gap:4px;font-size:12.5px;font-weight:600">
                  配件袋周转箱
                  <select v-model="codeForm.lpnCode" class="inp">
                    <option v-for="c in store.data.containerLpns" :key="c.lpnCode" :value="c.lpnCode">{{ c.lpnCode }} · {{ c.name }}</option>
                  </select>
                </label>
              </div>
              <Lock
                :ok="Boolean(codeForm.spuCode) && !locked"
                reason="请选择标准型号"
                kind="pri"
                @go="doSaveSubcode(activeRow.sku)"
              >打印主副码 · 翻绿解锁销售 ›</Lock>
            </template>
            <div v-else style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="tag grn">✓ 标准型号与配件袋副码已齐套</span>
              <button class="btn sm ghost" @click="activeCode = ''; openItemDetail(activeRow.sku.code)">查看完整单件档案 ›</button>
            </div>
          </div>
        </template>
      </template>

      <template #footer>
        <button class="btn sm" :disabled="drawerStep === 0" @click="drawerStep--">← 上一步</button>
        <div style="display:flex;gap:8px">
          <button v-if="drawerStep < drawerSteps.length - 1" class="btn sm pri" @click="drawerStep++">下一步 →</button>
          <button class="btn sm" @click="activeCode = ''">先关掉</button>
        </div>
      </template>
    </StepDrawer>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import StepDrawer from '../components/StepDrawer.vue'
import {
  store,
  currentUser,
  go,
  openHelp,
  openItemDetail,
  skuPreSalesGates,
  openOrCreateLegacyInspection,
  completeLegacyFullVideo,
  completeLegacyPhotos,
  completeLegacySpuAndSubcodes
} from '../store/warehouseStore.js'

const flt = ref('all')
const q = ref('')
const onlyLegacy = ref(false)
const activeCode = ref('')
const drawerStep = ref(0)
const vidDuration = ref('01:54')
const vidVerified = ref(true)
const codeForm = reactive({ spuCode: '', binCode: 'A-08', lpnCode: 'LPN-BOX-01' })
const locked = computed(() => false)

const poolSkus = computed(() =>
  (store.data.skus || []).filter(s => s.zone !== '已出库在途' && (!onlyLegacy.value || s.legacySource))
)
const enriched = computed(() =>
  poolSkus.value.map(sku => ({ sku, diag: skuPreSalesGates(sku) }))
)
const counts = computed(() => ({
  red: enriched.value.filter(x => x.diag.lvl === 'red').length,
  amb: enriched.value.filter(x => x.diag.lvl === 'amb').length,
  grn: enriched.value.filter(x => x.diag.lvl === 'grn').length
}))
const clearPct = computed(() => Math.round((counts.value.grn / (enriched.value.length || 1)) * 100))

function matchKw(r) {
  const kw = q.value.trim().toLowerCase()
  if (!kw) return true
  return `${r.sku.code} ${r.sku.brand} ${r.sku.model} ${r.sku.location} ${r.diag.gates.map(g => g.text).join(' ')}`.toLowerCase().includes(kw)
}

const shownAbnormal = computed(() => {
  if (flt.value === 'grn') return []
  const w = { red: 0, amb: 1 }
  return enriched.value
    .filter(r => r.diag.lvl !== 'grn' && (flt.value === 'all' || r.diag.lvl === flt.value) && matchKw(r))
    .sort((a, b) => (w[a.diag.lvl] ?? 9) - (w[b.diag.lvl] ?? 9))
})

const shownGreen = computed(() => {
  if (flt.value === 'red' || flt.value === 'amb') return []
  return enriched.value.filter(r => r.diag.lvl === 'grn' && matchKw(r))
})

const activeRow = computed(() =>
  activeCode.value ? enriched.value.find(r => r.sku.code === activeCode.value) || null : null
)

const drawerSteps = computed(() => {
  const r = activeRow.value
  if (!r) return []
  return [
    { key: 'inspect', label: '全检', done: r.sku.inspectComplete !== false, locked: false },
    { key: 'video', label: '实测视频', done: r.sku.fullVideoReady !== false, locked: false },
    { key: 'photo', label: '实拍+库位图', done: r.sku.realImgCount > 0 && r.sku.locImgCount > 0, locked: false },
    { key: 'code', label: '型号与子母码', done: Boolean(r.sku.spuCode && r.sku.subCodesBound !== false), locked: false }
  ]
})

function openWashDrawer(row) {
  activeCode.value = row.sku.code
  vidVerified.value = true
  const sku = row.sku
  const match = (store.data.spuCatalog || []).find(s => s.brand.toLowerCase() === sku.brand.toLowerCase())
  codeForm.spuCode = sku.spuCode || match?.spuCode || ''
  codeForm.binCode = sku.location || 'A-08'
  codeForm.lpnCode = 'LPN-BOX-01'
  const firstPending = row.diag.gates.findIndex(g => g.lvl !== 'grn')
  drawerStep.value = firstPending >= 0 ? firstPending : 0
}

const candidateSpus = computed(() => {
  if (!activeRow.value) return store.data.spuCatalog || []
  const sameBrand = (store.data.spuCatalog || []).filter(s => s.brand.toLowerCase() === activeRow.value.sku.brand.toLowerCase())
  return sameBrand.length ? sameBrand : (store.data.spuCatalog || [])
})
const saleableBins = computed(() => (store.data.locations || []).filter(b => b.enabled && b.binType === 'SALEABLE'))

function shortGate(key) {
  return { inspect: '全检', video: '视频', photo: '实拍', photos: '实拍', spu_code: '型号码', codes: '子母码' }[key] || key
}
function firstGap(diag) {
  const bad = diag.gates.find(g => g.lvl !== 'grn')
  return bad ? `${bad.title}：${bad.text}` : '四关全通，销售已可开卖'
}

function doSaveVideo(sku) {
  completeLegacyFullVideo(sku, vidDuration.value)
  drawerStep.value = 2
}
function doSavePhotos(sku) {
  completeLegacyPhotos(sku)
  drawerStep.value = 3
}
function doSaveSubcode(sku) {
  if (completeLegacySpuAndSubcodes(sku, codeForm)) {
    activeCode.value = ''
  }
}
</script>
