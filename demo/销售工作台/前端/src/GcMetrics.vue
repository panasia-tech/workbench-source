<template>
  <div class="gc-page">
    <!-- 统一群控单层头部 + 细线专页导航 -->
    <header class="gc-head">
      <div>
        <h1>小铺数据 <Q k="gc-metrics" /></h1>
        <p class="gc-sub">每日 15:30 自动汇总各闲鱼店铺曝光、咨询与成交表现</p>
      </div>
      <div class="gc-acts">
        <div class="seg-mini">
          <button :class="{ on: period === '7d' }" @click="switchPeriod('7d')">近 7 天</button>
          <button :class="{ on: period === '1d' }" @click="switchPeriod('1d')">昨天</button>
        </div>
        <button class="btn sm" @click="qaOpen = true">🤖 数据速查</button>
        <button class="btn sm pri" @click="reportOpen = true">📋 复制日报</button>
      </div>
    </header>

    <nav class="gc-tabs" aria-label="群控功能">
      <div class="tabs-left">
        <button class="tab" @click="go('gc-matrix')">
          账号矩阵 <em v-if="badges['gc-matrix']" class="nb">{{ badges['gc-matrix'] }}</em>
        </button>
        <button class="tab" @click="go('gc-queue')">
          上下架队列 <em v-if="badges['gc-queue']" class="nb">{{ badges['gc-queue'] }}</em>
        </button>
        <button class="tab" @click="go('gc-reprice')">
          在售调价 <em v-if="badges['gc-reprice']" class="nb amb">{{ badges['gc-reprice'] }}</em>
        </button>
        <button class="tab on">小铺数据</button>
      </div>

      <div v-if="(data.traffic_sources || []).length" class="traffic-line">
        <span>流量构成：</span>
        <template v-for="(s, idx) in data.traffic_sources" :key="s.name">
          <b>{{ s.name }} {{ s.pct }}%</b>
          <span v-if="idx < data.traffic_sources.length - 1">·</span>
        </template>
      </div>
    </nav>

    <!-- 第 1 屏核心：4 项店主一眼看懂的经营指标 -->
    <section class="kpi-4">
      <div class="k-card">
        <span>成交金额（{{ period === '7d' ? '近 7 天' : '昨天' }}）</span>
        <b class="grn">¥{{ fmtMoney(data.summary?.pay_amount) }}</b>
        <small>{{ fmt(data.summary?.pay_orders) }} 笔付款订单</small>
      </div>
      <div class="k-card">
        <span>商品总曝光</span>
        <b>{{ fmt(data.summary?.exposure_cnt) }}</b>
        <small>曝光人数 {{ fmt(data.summary?.exposure_uv) }}</small>
      </div>
      <div class="k-card">
        <span>浏览与咨询</span>
        <b>{{ fmt(data.summary?.browse_uv) }} <small>人浏览</small></b>
        <small>进店咨询 {{ fmt(data.summary?.inquiry_cnt) }} 人次</small>
      </div>
      <div class="k-card">
        <span>3 分钟客服回复率</span>
        <b :class="(data.summary?.avg_resp_3min || 0) < 75 ? 'amb' : 'acc'">{{ data.summary?.avg_resp_3min ?? '—' }}%</b>
        <small>平均首响 {{ data.summary?.avg_first_sec ?? '—' }} 秒</small>
      </div>
    </section>

    <!-- 默认折叠的 1 行异常处理条（不再用大红框挤走核心经营数据表） -->
    <div v-if="data.alerts?.length" class="alert-fold">
      <div class="af-head" @click="alertsOpen = !alertsOpen">
        <span>
          ⚠ 有 <b>{{ data.alerts.length }}</b> 项店铺经营提醒（曝光下滑 / 有浏览未成交 / 待补抓数据）
        </span>
        <button type="button" class="link-btn">{{ alertsOpen ? '收起 ▴' : '展开处理 ▾' }}</button>
      </div>
      <div v-if="alertsOpen" class="af-list">
        <div v-for="(al, i) in data.alerts" :key="i" class="af-row">
          <div>
            <b :class="al.lvl === 'red' ? 'bad-txt' : 'amb-txt'">{{ al.kind }}</b>
            <span class="af-shop"> · {{ al.shop_nick }}</span>
            <p class="muted sm">{{ al.detail }}</p>
          </div>
          <div>
            <button v-if="al.kind.includes('漏抓')" class="btn sm pri" :disabled="busy" @click="recapture(al.env_id)">
              重新补抓
            </button>
            <button v-else-if="al.kind.includes('0 支付')" class="btn sm" @click="go('gc-reprice')">去调价 ›</button>
            <button v-else class="btn sm" @click="go('gc-matrix')">去擦亮 ›</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 直接在首屏露出：各闲鱼店铺经营明细表 -->
    <section class="tbl-card">
      <div class="tc-head">
        <h2>各店铺经营明细</h2>
        <span class="muted sm">未抓取到的字段显示「—」，点右侧「看截图」可核对原系统画面</span>
      </div>
      <div class="tblwrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>闲鱼店铺</th>
              <th>状态</th>
              <th class="num">曝光量</th>
              <th class="num">浏览人数</th>
              <th class="num">咨询人次</th>
              <th class="num">成交笔数 / 金额</th>
              <th class="num">3分钟回复率</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in data.accounts" :key="r.env_id" :class="{ missrow: r.status !== 'ok' }">
              <td>
                <b>{{ r.shop_nick }}</b>
                <small class="muted">{{ r.owner }}</small>
              </td>
              <td>
                <span class="st-dot" :class="r.status === 'ok' ? 'grn' : 'red'">
                  <i />{{ r.status === 'ok' ? r.captured_at : '漏抓/待补' }}
                </span>
              </td>
              <td class="num">
                <template v-if="r.exposure_cnt !== null">
                  <b>{{ fmt(r.exposure_cnt) }}</b>
                  <span :class="(r.exposure_chg_pct || 0) <= -30 ? 'bad-txt' : 'ok-txt'">
                    {{ r.exposure_chg_pct > 0 ? '+' : '' }}{{ r.exposure_chg_pct }}%
                  </span>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td class="num">
                <template v-if="r.browse_uv !== null">{{ fmt(r.browse_uv) }} <small class="muted">点{{ r.ctr_pct }}%</small></template>
                <span v-else class="muted">—</span>
              </td>
              <td class="num">{{ r.inquiry_cnt !== null ? r.inquiry_cnt : '—' }}</td>
              <td class="num">
                <template v-if="r.pay_orders !== null">
                  <b>¥{{ fmtMoney(r.pay_amount) }}</b>
                  <small class="muted">{{ r.pay_orders }} 笔</small>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td class="num">
                <b v-if="r.resp_3min_rate !== null" :class="r.resp_3min_rate < 70 ? 'bad-txt' : ''">
                  {{ r.resp_3min_rate }}%
                </b>
                <span v-else class="muted">—</span>
              </td>
              <td class="ops-cell">
                <button class="btn sm" @click="shotAccount = r">看截图 ({{ r.screenshots?.length || 0 }})</button>
                <button v-if="r.status !== 'ok'" class="btn sm pri" :disabled="busy" @click="recapture(r.env_id)">补抓</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 宿主电脑汇总收到页面最底端折叠 -->
    <details class="host-fold">
      <summary>按运行电脑查看汇总（{{ (data.hosts || []).length }} 台）</summary>
      <div class="tbl-card" style="margin-top: 8px">
        <table class="tbl">
          <thead><tr><th>工作站</th><th>店铺数</th><th>漏抓</th><th class="num">总曝光</th><th class="num">总咨询</th><th class="num">总成交额</th></tr></thead>
          <tbody>
            <tr v-for="h in data.hosts" :key="h.host">
              <td><b>{{ h.host }}</b></td>
              <td>{{ h.accounts }} 个</td>
              <td><span :class="h.missing ? 'bad-txt' : ''">{{ h.missing }} 个</span></td>
              <td class="num">{{ fmt(h.exposure_cnt) }}</td>
              <td class="num">{{ fmt(h.inquiry_cnt) }}</td>
              <td class="num"><b>¥{{ fmtMoney(h.pay_amount) }}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>

    <!-- 数据速查抽屉（按需打开，不占主页空间） -->
    <div v-if="qaOpen" class="mask" @click.self="qaOpen = false">
      <aside class="drawer">
        <div class="dh">
          <div>
            <p class="eyebrow">小铺数据速查</p>
            <h2>按问题直接定位异常店铺</h2>
          </div>
          <button class="btn sm" @click="qaOpen = false">关闭</button>
        </div>
        <div class="aq-chips">
          <button v-for="q in PRESET_QS" :key="q" class="q-chip" @click="askQ(q)">{{ q }}</button>
        </div>
        <div class="aq-inp">
          <input class="inp" v-model="question" placeholder="输入问题..." @keyup.enter="askQ(question)" />
          <button class="btn sm pri" @click="askQ(question)">查询</button>
        </div>
        <div v-if="qaRes" class="aq-ans">
          <p class="qa-sum"><b>{{ qaRes.summary }}</b> <span class="muted sm">（{{ qaRes.cite }}）</span></p>
          <div v-if="qaRes.rows?.length" class="tblwrap">
            <table class="tbl">
              <thead><tr><th v-for="k in Object.keys(qaRes.rows[0])" :key="k">{{ k }}</th></tr></thead>
              <tbody>
                <tr v-for="(row, idx) in qaRes.rows" :key="idx">
                  <td v-for="k in Object.keys(row)" :key="k">{{ row[k] }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </aside>
    </div>

    <!-- Markdown 日报弹窗 -->
    <div v-if="reportOpen" class="mask center" @click.self="reportOpen = false">
      <div class="modal-cov card">
        <div class="dh">
          <h3>群控小铺经营日报（Markdown）</h3>
          <div class="gc-acts">
            <button class="btn sm pri" @click="copyReport">复制全文</button>
            <button class="btn sm" @click="reportOpen = false">关闭</button>
          </div>
        </div>
        <pre class="md-pre">{{ data.daily_markdown }}</pre>
      </div>
    </div>

    <!-- 原始截图查看抽屉 -->
    <div v-if="shotAccount" class="mask" @click.self="shotAccount = null">
      <aside class="drawer">
        <div class="dh">
          <div>
            <p class="eyebrow">15:30 系统原图 · #{{ shotAccount.env_id }}</p>
            <h2>{{ shotAccount.shop_nick }} · {{ shotAccount.captured_at }}</h2>
          </div>
          <button class="btn sm" @click="shotAccount = null">关闭</button>
        </div>
        <div class="shot-stack">
          <div v-for="(u, i) in shotAccount.screenshots" :key="i" class="shot-card">
            <img :src="u" alt="小铺数据原始截图" />
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import Q from './Q.vue'
import { onMounted, reactive, ref } from 'vue'
import { api, post } from './api.js'
import { toast } from './ui.js'

const period = ref('7d')
const data = reactive({ schedule_rule: '', summary: {}, traffic_sources: [], alerts: [], accounts: [], hosts: [], daily_markdown: '' })
const badges = reactive({})
const reportOpen = ref(false)
const qaOpen = ref(false)
const alertsOpen = ref(false)
const busy = ref(false)
const shotAccount = ref(null)

const PRESET_QS = [
  '最近7天哪些账号有浏览但0支付？',
  '哪些账号曝光下降超过30%？',
  '哪个账号客服3分钟响应率最低？',
  '成交额最高的是哪几个账号？',
]
const question = ref(PRESET_QS[0])
const qaRes = ref(null)

const go = (k) => { location.hash = '#/' + k }
const fmt = (v) => (v == null ? '—' : Number(v).toLocaleString('zh-CN'))
const fmtMoney = (v) => (v == null ? '—' : Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))

async function load() {
  try {
    const [m, b] = await Promise.all([api(`/gc-hub/metrics?period=${period.value}`), api('/gc-hub/badges')])
    Object.assign(data, m)
    Object.assign(badges, b)
    if (shotAccount.value) {
      shotAccount.value = m.accounts.find((x) => x.env_id === shotAccount.value.env_id) || null
    }
  } catch (e) {
    toast('读取小铺数据失败：' + e.message)
  }
}

function switchPeriod(p) {
  period.value = p
  load()
}

function copyReport() {
  navigator.clipboard?.writeText(data.daily_markdown || '').catch(() => {})
  toast('已复制今日 Markdown 经营日报全文')
}

async function recapture(envId) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/metrics/recapture/${envId}`, {})
    toast(r.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function askQ(q) {
  question.value = q
  try {
    qaRes.value = await post('/gc-hub/metrics/ask', { question: q })
  } catch (e) {
    toast(e.message)
  }
}

onMounted(async () => {
  await load()
  await askQ(PRESET_QS[0])
})
</script>

<style scoped>
.gc-page { padding: 14px 26px 64px; max-width: 1560px; }

.gc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.gc-head h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -.02em; }
.gc-sub { margin: 3px 0 0; font-size: 13px; color: var(--mute); }
.gc-acts { display: flex; gap: 8px; align-items: center; }

.seg-mini {
  display: inline-flex;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 9px;
  padding: 2px;
}
.seg-mini button { height: 26px; padding: 0 10px; border-radius: 7px; font-size: 12.5px; font-weight: 600; color: var(--mute); }
.seg-mini button.on { background: var(--panel); color: var(--ink); }

.gc-tabs {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.tabs-left { display: flex; gap: 4px; }
.tab {
  position: relative;
  padding: 8px 12px 10px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--mute);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.tab:hover { color: var(--ink); }
.tab.on { color: var(--acc); }
.tab.on::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 0;
  height: 2px;
  background: var(--acc);
  border-radius: 2px;
}
.nb {
  font-style: normal;
  padding: 0 6px;
  height: 18px;
  line-height: 18px;
  border-radius: 999px;
  background: var(--red);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
}
.nb.amb { background: var(--amb); color: #2c1d00; }

.traffic-line { display: flex; gap: 6px; align-items: center; font-size: 12.5px; color: var(--mute); padding-bottom: 4px; }
.traffic-line b { color: var(--ink2); font-weight: 600; }

.kpi-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 14px;
}
.k-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  display: grid;
  gap: 4px;
}
.k-card span { font-size: 12.5px; color: var(--mute); white-space: nowrap; }
.k-card b { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.2; }
.k-card b.grn { color: var(--grn); }
.k-card b.acc { color: var(--acc); }
.k-card b.amb { color: var(--amb-ink); }
.k-card small { font-size: 12px; color: var(--mute); }

.alert-fold {
  margin-bottom: 14px;
  background: var(--panel);
  border: 1px solid rgba(217, 119, 6, .4);
  border-radius: 12px;
  overflow: hidden;
}
.af-head {
  padding: 10px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  cursor: pointer;
  background: var(--amb-soft);
  color: var(--amb-ink);
}
.link-btn { color: inherit; font-weight: 700; }
.af-list { display: grid; border-top: 1px solid var(--line); }
.af-row {
  padding: 10px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  border-top: 1px solid var(--line);
}
.af-row:first-child { border-top: 0; }
.af-row p { margin: 2px 0 0; }
.af-shop { font-weight: 700; font-size: 13px; }

.tbl-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
}
.tc-head {
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
}
.tc-head h2 { margin: 0; font-size: 16px; font-weight: 700; }
.tblwrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th {
  text-align: left;
  padding: 10px 14px;
  font-size: 12px;
  color: var(--mute);
  border-bottom: 1px solid var(--line);
  font-weight: 600;
  white-space: nowrap;
}
.tbl th.num, .tbl td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.tbl td { padding: 12px 14px; border-top: 1px solid var(--line); vertical-align: middle; }
.tbl td small { display: block; font-size: 11.5px; }
.tbl tr.missrow td { background: rgba(220, 38, 38, .04); }

.st-dot { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.st-dot i { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.st-dot.grn { color: var(--grn-ink); }
.st-dot.grn i { background: #16a34a; }
.st-dot.red { color: var(--red-ink); }
.st-dot.red i { background: #dc2626; }

.bad-txt { color: var(--red-ink); font-weight: 700; margin-left: 4px; }
.amb-txt { color: var(--amb-ink); font-weight: 700; }
.ok-txt { color: var(--grn-ink); font-weight: 600; margin-left: 4px; }
.ops-cell { white-space: nowrap; display: flex; gap: 6px; align-items: center; }

.host-fold { margin-top: 16px; font-size: 13px; color: var(--mute); }
.host-fold summary { cursor: pointer; }

.mask { position: fixed; inset: 0; z-index: 85; background: rgba(8,12,22,.56); display: flex; justify-content: flex-end; }
.mask.center { align-items: center; justify-content: center; padding: 24px; }
.drawer { width: min(680px, 100%); height: 100%; overflow-y: auto; background: var(--panel); padding: 24px 26px 60px; display: grid; align-content: start; gap: 14px; }
.dh { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.eyebrow { margin: 0; font-size: 12px; color: var(--mute); }
.dh h2, .dh h3 { margin: 4px 0 0; }

.aq-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.q-chip { padding: 5px 11px; border-radius: 999px; background: var(--acc-soft); color: var(--acc); font-size: 12.5px; font-weight: 600; }
.aq-inp { display: flex; gap: 8px; }
.inp { flex: 1; height: 36px; border: 1px solid var(--line); border-radius: 9px; padding: 0 12px; background: var(--panel); color: var(--ink); font: inherit; }
.aq-ans { padding: 12px 14px; border-radius: 12px; background: var(--soft); display: grid; gap: 10px; }
.qa-sum { margin: 0; font-size: 13.5px; }

.modal-cov { width: min(760px, 92vw); max-height: 84vh; display: grid; gap: 12px; padding: 20px 24px; }
.md-pre { max-height: 60vh; overflow: auto; background: var(--soft); padding: 14px; border-radius: 10px; margin: 0; white-space: pre-wrap; font-size: 12.5px; line-height: 1.55; }
.shot-stack { display: grid; gap: 14px; }
.shot-card img { width: 100%; border-radius: 12px; border: 1px solid var(--line); display: block; }
</style>
