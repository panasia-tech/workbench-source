<template>
  <div class="gal" @click="hdrMoreOpen = false">
    <header class="head">
      <div class="ttl">
        <h1>锂电养护<Q k="battery" /></h1>
        <p class="sum">
          <button class="big red" @click="flt = flt === 'red' ? 'all' : 'red'">
            <b>{{ counts.red }}</b> 台超期/未关机必办
          </button>
          <button class="big amb" @click="flt = flt === 'amb' ? 'all' : 'amb'">
            <b>{{ counts.amb + counts.sealed }}</b> 台临期/原封预警
          </button>
          <button class="big grn" @click="flt = flt === 'normal' ? 'all' : 'normal'">
            <b>{{ counts.grn + counts.exempt }}</b> 台正常不用管
          </button>
        </p>
      </div>

      <div class="tools">
        <label class="search">
          <Icon name="search" />
          <input v-model="q" placeholder="搜商品、货号、库位" />
        </label>
        <button
          v-if="counts.red + counts.amb > 0"
          class="btn pri"
          :disabled="locked"
          @click="batchCheckoutDueBatteriesToCart"
        >⚡ 一键扫入防爆车</button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button @click="hdrMoreOpen = false; logsOpen = true"><Icon name="book" />补电养护记录 ({{ (store.data.batteryCareLogs || []).length }})</button>
            <button @click="hdrMoreOpen = false; openHelp('battery')"><Icon name="help" />打开本页操作帮助</button>
          </div>
        </div>
      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="锂电状态">
        <button :class="{ on: flt === 'all' }" @click="flt = 'all'">异常置顶</button>
        <button :class="{ on: flt === 'red' }" @click="flt = 'red'"><i class="dot red"></i>超30天/未关机 <em>{{ counts.red }}</em></button>
        <button :class="{ on: flt === 'amb' }" @click="flt = 'amb'"><i class="dot amb"></i>临期/原封预警 <em>{{ counts.amb + counts.sealed }}</em></button>
        <button :class="{ on: flt === 'normal' }" @click="flt = 'normal'"><i class="dot grn"></i>正常队列 <em>{{ counts.grn + counts.exempt }}</em></button>
      </div>
    </div>

    <!-- 异常置顶区：只放需要处理的红/黄卡片，卡片外层干净不写长步骤 -->
    <section v-if="shownExceptions.length" class="grp">
      <h2><i class="dot red"></i>异常置顶 · 点开按步骤完成通电与彻底关机<em>{{ shownExceptions.length }}</em></h2>
      <div class="grid">
        <article
          v-for="r in shownExceptions"
          :key="r.sku.code"
          class="gc"
          :class="r.st.lvl"
          tabindex="0"
          @click="openBatteryDrawer(r.sku.code)"
          @keydown.enter="openBatteryDrawer(r.sku.code)"
        >
          <div class="img">
            <img v-if="r.sku.realThumb" :src="r.sku.realThumb" :alt="r.sku.model" />
            <div v-else class="noimg"><b>待养护</b><span>{{ r.sku.brand }} {{ r.sku.model }}</span></div>
            <span class="badge" :class="r.st.lvl">{{ r.st.tag }}</span>
            <span class="kind">{{ r.st.inChargeWip ? '⚡ 防爆车中' : r.sku.location }}</span>
            <span class="srcb">已放 {{ r.sku.daysSincePowerOn || 0 }} 天</span>
          </div>
          <div class="body">
            <h3>{{ r.sku.brand }} {{ r.sku.model }}</h3>
            <p class="sub mono">#{{ r.sku.code }} · 库位 {{ r.sku.location }}</p>
            <div class="m">
              <span>进价 ¥{{ r.sku.cost }}</span>
              <span class="b" :class="r.sku.powerOffVerified === false ? 'red' : ''">
                {{ r.st.isSealed ? '原封禁拆' : r.sku.powerOffVerified ? '已关机' : '未确认彻底关机' }}
              </span>
            </div>
            <div class="why" :class="r.st.lvl">
              <span>{{ r.st.reason }} <b style="margin-left:4px">步入养护 ›</b></span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <div v-else-if="flt !== 'normal'" class="card" style="margin-top:20px;background:var(--grn-soft);border:1px solid #bfead3">
      <b style="color:var(--grn-ink)">✓ 当前没有超期或异常的带锂电商品</b>
    </div>

    <!-- 正常队列：筛选「正常」或搜索时直接出现；默认全部视图下安静折叠在底部 -->
    <section v-if="(flt === 'normal' || q.trim()) && shownNormals.length" class="grp">
      <h2><i class="dot grn"></i>正常队列（半电健康 / 纯插电免补电）<em>{{ shownNormals.length }}</em></h2>
      <div class="grid">
        <article
          v-for="r in shownNormals"
          :key="r.sku.code"
          class="gc grn"
          tabindex="0"
          @click="openBatteryDrawer(r.sku.code)"
          @keydown.enter="openBatteryDrawer(r.sku.code)"
        >
          <div class="img">
            <img v-if="r.sku.realThumb" :src="r.sku.realThumb" :alt="r.sku.model" />
            <div v-else class="noimg"><b>正常</b></div>
            <span class="badge grn">{{ r.st.applicable ? '✓ 半电关机健康' : '🔌 纯插电免补电' }}</span>
            <span class="kind">{{ r.sku.location }}</span>
          </div>
          <div class="body">
            <h3>{{ r.sku.brand }} {{ r.sku.model }}</h3>
            <p class="sub mono">#{{ r.sku.code }} · 库位 {{ r.sku.location }}</p>
            <div class="why grn">
              <span>{{ r.st.applicable ? `上次通电 ${r.sku.lastPowerOnAt || '近期'} · 已彻底关机` : '纯交流供电设备，不用通电养护' }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <details v-else-if="flt === 'all' && !q.trim() && shownNormals.length" class="qfold">
      <summary>
        <span>✓ 正常队列（{{ counts.grn }} 台半电关机健康 · {{ counts.exempt }} 台纯插电免补电）· 平时不用管，搜索或点击展开</span>
        <span class="tag grn">点击展开 ▾</span>
      </summary>
      <div class="qfold-body">
        <div class="grid">
          <article
            v-for="r in shownNormals"
            :key="r.sku.code"
            class="gc grn"
            tabindex="0"
            @click="openBatteryDrawer(r.sku.code)"
            @keydown.enter="openBatteryDrawer(r.sku.code)"
          >
            <div class="img">
              <img v-if="r.sku.realThumb" :src="r.sku.realThumb" :alt="r.sku.model" />
              <div v-else class="noimg"><b>正常</b></div>
              <span class="badge grn">{{ r.st.applicable ? '✓ 半电关机健康' : '🔌 纯插电免补电' }}</span>
              <span class="kind">{{ r.sku.location }}</span>
            </div>
            <div class="body">
              <h3>{{ r.sku.brand }} {{ r.sku.model }}</h3>
              <p class="sub mono">#{{ r.sku.code }} · 库位 {{ r.sku.location }}</p>
              <div class="why grn">
                <span>{{ r.st.applicable ? `距上次通电 ${r.sku.daysSincePowerOn || 0} 天 · 已彻底关机` : '纯交流供电免补电' }}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </details>

    <!-- 点进商品卡 -> 分步抽屉：1 移入防爆车 -> 2 通电充至半电 -> 3 核验彻底关机 -> 4 扫原库位归架 -->
    <StepDrawer
      :open="Boolean(selRow)"
      :title="selRow ? `${selRow.sku.brand} ${selRow.sku.model}` : ''"
      :subtitle="selRow ? `#${selRow.sku.code} · 原储位 ${selRow.sku.location} · SN ${selRow.sku.sn}` : ''"
      :badge="selRow ? selRow.st.tag : ''"
      :badge-cls="selRow ? (selRow.st.lvl === 'none' ? 'grn' : selRow.st.lvl) : 'acc'"
      :thumb="selRow?.sku.realThumb || ''"
      :steps="drawerSteps"
      :active-step="drawerStep"
      @close="selectedCode = ''"
      @step="drawerStep = $event"
    >
      <template v-if="selRow">
        <!-- 分支 A：纯插电免补电 -->
        <div v-if="!selRow.st.applicable" class="sd-card ok">
          <b>🔌 纯交流插电设备 · 自动豁免</b>
          <p class="muted" style="font-size:13px">{{ selRow.sku.model }} 无内置锂电池，无需进行 30 天通电补电，保持原位存放即可。</p>
          <div>
            <button class="btn sm ghost" @click="selectedCode = ''; openItemDetail(selRow.sku.code)">查看单件完整档案 ›</button>
          </div>
        </div>

        <!-- 分支 B：全新原封禁拆 -->
        <div v-else-if="selRow.st.isSealed" class="sd-card warn">
          <b>📦 全新原封未拆封 · 严禁撕封条充电</b>
          <p class="muted" style="font-size:13px">
            原封在库已 {{ selRow.sku.daysSincePowerOn || 0 }} 天。一旦撕开原厂封条充电会直接贬值，仓管端已锁定禁止拆封，应通知销售优先降价快出。
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn" disabled>🔒 拆封通电（已硬锁）</button>
            <button
              class="btn pri"
              :disabled="locked || selRow.sku.fastSellAlertSent"
              @click="pushSealedBatteryFastSellAlert(selRow.sku)"
            >
              {{ selRow.sku.fastSellAlertSent ? '✓ 已通知销售主管优先快出' : '📣 推送销售主管：原封满30天快出' }}
            </button>
          </div>
        </div>

        <!-- 分支 C：四步引导完成通电与彻底关机 -->
        <template v-else>
          <div v-if="drawerStep === 0" class="sd-card" :class="selRow.st.inChargeWip ? 'ok' : ''">
            <b>第 1 步 · 移入防爆集中补电车</b>
            <p class="muted" style="font-size:13px">
              从库位 <b>{{ selRow.sku.location }}</b> 取出机器并扫入 <b>4号防爆补电车</b>（禁货架旁私拉插排，防盘点漏找）。
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <button
                v-if="!selRow.st.inChargeWip"
                class="btn pri"
                :disabled="locked"
                @click="doMoveToCart(selRow.sku)"
              >🔫 扫码挂入 4号防爆补电车并继续</button>
              <span v-else class="tag grn">✓ 已挂入 4号防爆补电车</span>
              <button class="btn sm ghost" @click="selectedCode = ''; openItemDetail(selRow.sku.code)">查看档案 ›</button>
            </div>
          </div>

          <div v-else-if="drawerStep === 1" class="sd-card">
            <b>第 2 步 · 通电充至黄金半电（50%~65%）</b>
            <p class="muted" style="font-size:13px">通电唤醒电芯并充至 45%~80% 区间，禁满电长期静置防鼓包；如发现饿死无法开机或鼓包立即转待修。</p>
            <div class="pct-inputs">
              <label>补电前余电(%)<input v-model.number="form.beforePct" type="number" min="0" max="100" class="inp mono" /></label>
              <label>充后存储电量(%)<input v-model.number="form.afterPct" type="number" min="0" max="100" class="inp mono" /></label>
              <label>电池健康度(%)<input v-model.number="form.healthPct" type="number" min="50" max="100" class="inp mono" /></label>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn sm" @click="form.afterPct = 58">设为推荐 58%</button>
              <button class="btn sm" @click="form.afterPct = 98">演示误充 98%（触发阻断）</button>
              <button
                class="btn sm bad"
                :disabled="locked"
                @click="doReportBroken(selRow.sku)"
              >🚨 检出饿死/鼓包转待修</button>
            </div>
            <div v-if="!pctValid" class="why-box red">
              充后电量 {{ form.afterPct }}% 超出 45%~80% 安全区间，不允许入库保存！
            </div>
          </div>

          <div v-else-if="drawerStep === 2" class="sd-card" :class="form.powerOffChecked && form.noSwellingChecked ? 'ok' : ''">
            <b>第 3 步 · 拔线并核验「彻底关机状态」</b>
            <p class="muted" style="font-size:13px">严禁笔记本只合盖休眠或手机只按侧键息屏！必须系统彻底关机，防静置两三天再次跑干。</p>
            <label class="ck-row">
              <input type="checkbox" v-model="form.powerOffChecked" />
              <span><b>已拔掉电源线，并完成系统彻底关机</b>（静置 10 秒短按电源键确认不亮屏）</span>
            </label>
            <label class="ck-row">
              <input type="checkbox" v-model="form.noSwellingChecked" />
              <span><b>已复摸后盖无发烫、侧视屏幕与机身无微鼓包</b></span>
            </label>
          </div>

          <div v-else class="sd-card">
            <b>第 4 步 · 扫原库位归架并重置 30 天时钟</b>
            <p class="muted" style="font-size:13px">将机器放回原储位 <code>LOC-{{ selRow.sku.location }}</code>，扫库位码完成本轮养护。</p>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input
                v-model="form.scannedReturnBin"
                class="inp mono"
                style="flex:1;min-width:180px"
                :placeholder="`扫原库位 LOC-${selRow.sku.location}`"
              />
              <button class="btn sm" @click="form.scannedReturnBin = `LOC-${selRow.sku.location}`">
                🔫 扫原库位 LOC-{{ selRow.sku.location }}
              </button>
            </div>
            <Lock
              :ok="submitCheck.ok"
              :reason="submitCheck.why"
              penalty="提交后自动退出补电车、重置 30 天周期，并解除出库发前通电锁。"
              kind="pri"
              @go="doSubmitCare(selRow.sku)"
            >完成养护并归架重置周期</Lock>
          </div>
        </template>
      </template>

      <template v-if="selRow && selRow.st.applicable && !selRow.st.isSealed" #footer>
        <button class="btn sm" :disabled="drawerStep === 0" @click="drawerStep--">← 上一步</button>
        <div style="display:flex;gap:8px">
          <button
            v-if="drawerStep < 3"
            class="btn sm pri"
            :disabled="(drawerStep === 1 && !pctValid) || (drawerStep === 2 && !(form.powerOffChecked && form.noSwellingChecked))"
            @click="drawerStep++"
          >下一步 →</button>
          <button class="btn sm" @click="selectedCode = ''">先关掉</button>
        </div>
      </template>
    </StepDrawer>

    <!-- 养护审计台账弹窗（收进按钮里，不占主画廊空间） -->
    <div v-if="logsOpen" class="mask" @click.self="logsOpen = false">
      <div class="modal big" role="dialog" aria-label="锂电池养护审计台账">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>锂电池 30 天通电与关机记录（{{ (store.data.batteryCareLogs || []).length }} 笔）</h3>
          <button class="btn sm" @click="logsOpen = false">关闭</button>
        </div>
        <div class="tblwrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>完成时间</th>
                <th>货号</th>
                <th>商品</th>
                <th>库位</th>
                <th>电量</th>
                <th>关机核验</th>
                <th>经办人</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="lg in store.data.batteryCareLogs || []" :key="lg.id">
                <td class="mono">{{ lg.time }}</td>
                <td class="mono"><b>#{{ lg.skuCode }}</b></td>
                <td>{{ lg.model }}</td>
                <td class="mono">{{ lg.bin }}</td>
                <td><b>{{ lg.beforePct }}% → {{ lg.afterPct }}%</b></td>
                <td><span class="tag grn">✓ 彻底关机·无鼓包</span></td>
                <td>{{ lg.operator }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import StepDrawer from '../components/StepDrawer.vue'
import {
  store,
  currentUser,
  openHelp,
  openItemDetail,
  skuBatteryStatus,
  checkoutBatteryToChargeCart,
  batchCheckoutDueBatteriesToCart,
  completeBatteryPowerCycleAndShutdown,
  reportBatterySwellingOrDeadToRepair,
  pushSealedBatteryFastSellAlert
} from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const locked = computed(() => false)
const flt = ref('all')
const q = ref('')
const logsOpen = ref(false)
const selectedCode = ref(store.routeParam || '')
const drawerStep = ref(0)

const allRows = computed(() =>
  (store.data.skus || []).map(sku => ({ sku, st: skuBatteryStatus(sku) }))
)

const counts = computed(() => {
  const lithium = allRows.value.filter(r => r.st.applicable)
  return {
    red: lithium.filter(r => !r.st.isSealed && r.st.lvl === 'red').length,
    amb: lithium.filter(r => !r.st.isSealed && r.st.lvl === 'amb').length,
    sealed: lithium.filter(r => r.st.isSealed).length,
    grn: lithium.filter(r => !r.st.isSealed && r.st.lvl === 'grn').length,
    exempt: allRows.value.filter(r => !r.st.applicable).length
  }
})

const exceptionRows = computed(() => {
  const order = { red: 0, amb: 1 }
  return allRows.value
    .filter(r => r.st.applicable && (r.st.lvl === 'red' || r.st.lvl === 'amb'))
    .sort((a, b) => (order[a.st.lvl] ?? 9) - (order[b.st.lvl] ?? 9) || b.st.days - a.st.days)
})

const normalRows = computed(() =>
  allRows.value.filter(r => !r.st.applicable || (r.st.lvl !== 'red' && r.st.lvl !== 'amb'))
)

function matchKw(r) {
  const kw = q.value.trim().toLowerCase()
  if (!kw) return true
  return `${r.sku.code} ${r.sku.brand} ${r.sku.model} ${r.sku.location} ${r.st.reason}`.toLowerCase().includes(kw)
}

const shownExceptions = computed(() => {
  if (flt.value === 'normal') return []
  return exceptionRows.value.filter(r => {
    if (flt.value === 'red' && (r.st.isSealed || r.st.lvl !== 'red')) return false
    if (flt.value === 'amb' && !(!r.st.isSealed && r.st.lvl === 'amb') && !r.st.isSealed) return false
    return matchKw(r)
  })
})

const shownNormals = computed(() => {
  if (flt.value === 'red' || flt.value === 'amb') return []
  return normalRows.value.filter(matchKw)
})

const selRow = computed(() =>
  selectedCode.value ? allRows.value.find(r => r.sku.code === selectedCode.value) || null : null
)

const form = reactive({
  beforePct: 9,
  afterPct: 58,
  healthPct: 96,
  powerOffChecked: false,
  noSwellingChecked: false,
  scannedReturnBin: ''
})

function openBatteryDrawer(code) {
  selectedCode.value = code
  const row = allRows.value.find(r => r.sku.code === code)
  drawerStep.value = row?.st.inChargeWip ? 1 : 0
}

watch(() => store.routeParam, (v) => {
  if (v) openBatteryDrawer(v)
})

watch(() => selRow.value?.sku.code, () => {
  const sku = selRow.value?.sku
  if (!sku) return
  form.beforePct = sku.batteryPct ?? 12
  form.afterPct = 58
  form.healthPct = sku.batteryHealthPct ?? 93
  form.powerOffChecked = false
  form.noSwellingChecked = false
  form.scannedReturnBin = `LOC-${sku.location}`
}, { immediate: true })

const pctValid = computed(() => Number(form.afterPct) >= 45 && Number(form.afterPct) <= 80)

const drawerSteps = computed(() => {
  const r = selRow.value
  if (!r || !r.st.applicable || r.st.isSealed) return []
  return [
    { key: 'wip', label: '移入防爆车', done: r.st.inChargeWip, locked: false },
    { key: 'charge', label: '充至半电', done: r.st.inChargeWip && pctValid.value && drawerStep.value > 1, locked: false },
    { key: 'off', label: '核验彻底关机', done: form.powerOffChecked && form.noSwellingChecked, locked: !pctValid.value },
    { key: 'bin', label: '扫库位归架', done: false, locked: !(pctValid.value && form.powerOffChecked && form.noSwellingChecked) }
  ]
})

const submitCheck = computed(() => {
  if (!selRow.value) return { ok: false, why: '未选择商品' }
  if (locked.value) return { ok: false, why: '当前账号无操作权限' }
  if (!pctValid.value) return { ok: false, why: `充后电量 ${form.afterPct}% 必须位于 45%–80% 区间` }
  if (!form.powerOffChecked) return { ok: false, why: '请勾选确认已拔线彻底关机' }
  if (!form.noSwellingChecked) return { ok: false, why: '请勾选确认无余温、无鼓包' }
  if (!form.scannedReturnBin.trim()) return { ok: false, why: `请扫原库位 LOC-${selRow.value.sku.location}` }
  return { ok: true, why: '' }
})

function doMoveToCart(sku) {
  checkoutBatteryToChargeCart(sku)
  drawerStep.value = 1
}

function doReportBroken(sku) {
  reportBatterySwellingOrDeadToRepair(sku, '通电实测0%锁保护板无法唤醒/机身微鼓包')
  selectedCode.value = ''
}

function doSubmitCare(sku) {
  if (completeBatteryPowerCycleAndShutdown(sku, form)) {
    selectedCode.value = ''
  }
}
</script>

<style scoped>
.pct-inputs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.pct-inputs label {
  display: grid;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  min-width: 0;
}
.pct-inputs .inp {
  min-height: 34px;
  padding: 4px 8px;
  font-size: 13px;
  min-width: 0;
}
.ck-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  line-height: 1.5;
}
</style>
