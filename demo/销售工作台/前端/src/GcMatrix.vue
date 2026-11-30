<template>
  <div class="gc-page">
    <!-- 统一群控单层头部 + 细线专页导航 -->
    <header class="gc-head">
      <div>
        <h1>账号矩阵 <Q k="gc-matrix" /></h1>
        <p class="gc-sub">管理各闲鱼店铺登录状态、防发错号校验、在架容量与每日 10 票配额</p>
      </div>
      <div class="gc-acts">
        <button class="btn sm" @click="load">↻ 刷新</button>
        <button class="btn sm pri" :disabled="busy" @click="polishAll">✨ 一键全店擦亮</button>
      </div>
    </header>

    <nav class="gc-tabs" aria-label="群控功能">
      <div class="tabs-left">
        <button class="tab on">账号矩阵</button>
        <button class="tab" @click="go('gc-queue')">
          上下架队列 <em v-if="badges['gc-queue']" class="nb">{{ badges['gc-queue'] }}</em>
        </button>
        <button class="tab" @click="go('gc-reprice')">
          在售调价 <em v-if="badges['gc-reprice']" class="nb amb">{{ badges['gc-reprice'] }}</em>
        </button>
        <button class="tab" @click="go('gc-metrics')">
          小铺数据 <em v-if="badges['gc-metrics']" class="nb">{{ badges['gc-metrics'] }}</em>
        </button>
      </div>
      <div class="tabs-right">
        <button :class="{ on: flt === 'all' }" @click="flt = 'all'">全部 ({{ items.length }})</button>
        <button :class="{ on: flt === 'red' }" @click="flt = 'red'">需处理 ({{ items.filter((x) => x.lvl === 'red').length }})</button>
        <button :class="{ on: flt === 'amb' }" @click="flt = 'amb'">待关注 ({{ items.filter((x) => x.lvl === 'amb').length }})</button>
        <button :class="{ on: flt === 'sales' }" @click="flt = 'sales'">销售店</button>
        <button :class="{ on: flt === 'purchase' }" @click="flt = 'purchase'">采购窗</button>
      </div>
    </nav>

    <!-- 实时动态码弹窗条（按需显示） -->
    <div v-if="totpBox" class="totp-banner">
      <div>
        <b>{{ totpBox.shop_nick }}</b>
        <span class="muted"> 6 位登录动态码（剩余 {{ totpBox.valid_seconds }} 秒有效）：</span>
        <code class="totp-code">{{ totpBox.code }}</code>
      </div>
      <div class="gc-acts">
        <button class="btn sm pri" @click="copyCode(totpBox.code)">复制</button>
        <button class="btn sm" @click="totpBox = null">关闭</button>
      </div>
    </div>

    <!-- 对齐 4 列总览指标（严禁标签换行导致高低错位） -->
    <section class="kpi-4">
      <div class="k-card">
        <span>纳管店铺</span>
        <b>{{ data.summary?.total_envs || 0 }} <small>个</small></b>
      </div>
      <div class="k-card">
        <span>在线正常</span>
        <b class="grn">{{ data.summary?.online_cdp || 0 }} <small>个</small></b>
      </div>
      <div class="k-card">
        <span>异常待处理</span>
        <b :class="data.summary?.red_count ? 'red' : ''">{{ data.summary?.red_count || 0 }} <small>个</small></b>
      </div>
      <div class="k-card">
        <span>在架商品总数</span>
        <b>{{ data.summary?.total_listed || 0 }} <small>件</small></b>
      </div>
    </section>

    <!-- 折叠的技术宿主状态（不占首屏，不干扰业务员） -->
    <details class="tech-fold">
      <summary>
        群控主机运行正常（{{ (data.workstations || []).length }} 台工作站 · 展开查看 Local API 与代理细节）
      </summary>
      <div class="ws-row">
        <div v-for="ws in data.workstations" :key="ws.host" class="ws-item">
          <b>{{ ws.host }}</b>
          <span>{{ ws.running }}/{{ ws.envs }} 窗运行</span>
          <span class="muted">{{ ws.local_api }} · {{ ws.watchdog }}</span>
        </div>
      </div>
    </details>

    <!-- 严格对齐的 2 列店铺卡片网格（同排高度与进度条水平线完全齐平） -->
    <div class="env-grid">
      <article v-for="e in shown" :key="e.env_id" class="env-card" :class="e.lvl">
        <!-- Row 1: 店铺名 + 状态点 + 在售列表入口 -->
        <div class="ec-top">
          <div class="ec-name">
            <h3>{{ e.shop_nick }}</h3>
            <span class="ec-owner">{{ e.owner }} · {{ e.purpose }}</span>
          </div>
          <div class="ec-right">
            <span class="ec-status" :class="statusMeta(e).cls">
              <i class="dot" />{{ statusMeta(e).text }}
            </span>
            <button v-if="e.group_name !== 'gc-purchase'" class="ec-link" @click="drawerEnv = e">
              在售 {{ e.listings.length }} ›
            </button>
          </div>
        </div>

        <!-- Row 2: 固定高度健康与防发错号状态栏 -->
        <div class="ec-health" :class="healthInfo(e).cls" :title="`环境 #${e.env_id} · ${e.host} · ${e.proxy}`">
          {{ healthInfo(e).text }}
        </div>

        <!-- Row 3: 严格双栏齐平配额条 -->
        <div v-if="e.group_name !== 'gc-purchase'" class="quota-2col">
          <div class="q-item">
            <div class="q-label"><span>在架容量</span><b>{{ e.listed_count }} / {{ e.listed_limit }}</b></div>
            <div class="qbar"><i :style="{ width: Math.min(100, (e.listed_count / e.listed_limit) * 100) + '%', background: e.listed_count >= 270 ? 'var(--amb)' : 'var(--acc)' }"></i></div>
            <small class="q-sub">{{ e.dispatch_badge || '正常接单' }}</small>
          </div>
          <div class="q-item">
            <div class="q-label"><span>今日上架</span><b>{{ e.today_published }} / {{ e.daily_limit }} 票</b></div>
            <div class="qbar"><i :style="{ width: Math.min(100, (e.today_published / e.daily_limit) * 100) + '%', background: e.today_published >= 10 ? 'var(--amb)' : 'var(--grn)' }"></i></div>
            <small class="q-sub">下次可发 {{ e.next_slot_at }} · {{ e.last_active_min }} 分钟前活跃</small>
          </div>
        </div>
        <div v-else class="quota-empty">
          采购谈价专用窗口（不参与商品上架配额分配）
        </div>

        <!-- Row 4: 统一底栏动作 -->
        <div class="ec-foot">
          <button class="btn sm pri" :disabled="busy" @click="openBrowser(e)">
            {{ e.cdp_state === 'expired' ? '打开窗口恢复登录' : '打开店铺窗口' }}
          </button>
          <button class="btn sm" :disabled="busy" @click="fetchTotp(e)">取验证码</button>
          <button v-if="!e.nick_match && e.cdp_state !== 'expired'" class="btn sm red-btn" :disabled="busy" @click="fixNick(e)">
            恢复正确账号
          </button>
          <button v-else-if="e.group_name !== 'gc-purchase' && (!e.polished_today || e.last_active_min > 30)" class="btn sm" :disabled="busy" @click="polishOne(e)">
            擦亮店铺
          </button>
          <span class="ec-meta-id">#{{ e.env_id }}</span>
        </div>
      </article>
    </div>

    <!-- 单号在售商品明细抽屉 -->
    <div v-if="drawerEnv" class="mask" @click.self="drawerEnv = null">
      <aside class="drawer">
        <div class="dh">
          <div>
            <p class="eyebrow">{{ drawerEnv.shop_nick }} · #{{ drawerEnv.env_id }}</p>
            <h2>在售商品明细（共纳管 {{ drawerEnv.listed_count }} 件）</h2>
            <p class="muted sm">{{ drawerEnv.entity }} · 改价通道：{{ drawerEnv.reprice_channel }}</p>
          </div>
          <button class="btn sm" @click="drawerEnv = null">关闭</button>
        </div>

        <div class="dl-list">
          <div v-for="ls in drawerEnv.listings" :key="ls.item_id" class="dl-row">
            <img :src="ls.img" alt="" />
            <div class="dl-info">
              <div class="dl-meta">
                <b>{{ ls.status === 'LIVE' ? '在卖' : '已下架' }}</b>
                <span>编号 {{ ls.item_id }}</span>
                <span v-if="ls.wuyoumai">· 无忧卖</span>
                <span v-if="ls.aged_days >= 15">· 已挂 {{ ls.aged_days }} 天</span>
              </div>
              <h4>{{ ls.title }}</h4>
              <p class="muted sm">货号 {{ ls.sku_code }} · 售价 ¥{{ ls.price }}（成本 ¥{{ ls.cost }}）· 浏览 {{ ls.views }} · 想要 {{ ls.wants }}</p>
            </div>
            <button class="btn sm" @click="jumpItem(ls)">详情 ›</button>
          </div>
          <p v-if="!drawerEnv.listings.length" class="muted">该账号暂无在售商品。</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import Q from './Q.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { api, post } from './api.js'
import { toast } from './ui.js'

const data = reactive({ architecture_note: '', workstations: [], summary: {}, items: [] })
const badges = reactive({})
const flt = ref('all')
const busy = ref(false)
const totpBox = ref(null)
const drawerEnv = ref(null)

const RANK = { red: 0, amb: 1, grn: 2 }
const items = computed(() => [...(data.items || [])].sort((a, b) => RANK[a.lvl] - RANK[b.lvl]))
const shown = computed(() =>
  items.value.filter((x) => {
    if (flt.value === 'red') return x.lvl === 'red'
    if (flt.value === 'amb') return x.lvl === 'amb'
    if (flt.value === 'sales') return x.group_name !== 'gc-purchase'
    if (flt.value === 'purchase') return x.group_name === 'gc-purchase'
    return true
  }),
)

function statusMeta(e) {
  if (e.cdp_state === 'expired') return { text: '登录已过期', cls: 'red' }
  if (!e.nick_match) return { text: '串号锁定', cls: 'red' }
  if (e.cdp_state === 'cooldown') return { text: `冷却 ${e.cooldown_left_min || 14} 分钟`, cls: 'amb' }
  if (e.lvl === 'amb') return { text: '需关注', cls: 'amb' }
  if (e.cdp_state === 'running') return { text: '在线正常', cls: 'grn' }
  return { text: '未启动', cls: '' }
}

function healthInfo(e) {
  if (e.cdp_state === 'expired') {
    return { cls: 'red', text: '网页登录已失效，已暂停自动上架，请点下方「打开窗口恢复登录」。' }
  }
  if (!e.nick_match) {
    return { cls: 'red', text: `防发错号锁定：窗口实登成了「${e.reported_nick || '其他账号'}」，请先点「恢复正确账号」。` }
  }
  if (e.issues?.length) {
    return { cls: e.issues[0].lvl === 'red' ? 'red' : 'amb', text: e.issues[0].text }
  }
  return { cls: 'ok', text: `登录校验与「${e.reported_nick || e.shop_nick}」一致 · 客服消息监听正常` }
}

const go = (k) => { location.hash = '#/' + k }

async function load() {
  try {
    const [m, b] = await Promise.all([api('/gc-hub/matrix'), api('/gc-hub/badges')])
    Object.assign(data, m)
    Object.assign(badges, b)
    if (drawerEnv.value) {
      drawerEnv.value = m.items.find((x) => x.env_id === drawerEnv.value.env_id) || null
    }
  } catch (e) {
    toast('读取账号矩阵失败：' + e.message)
  }
}

async function openBrowser(e) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/matrix/${e.env_id}/open-browser`, {})
    toast(r.msg)
    await load()
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}

async function fetchTotp(e) {
  try {
    totpBox.value = await post(`/gc-hub/matrix/${e.env_id}/totp`, {})
  } catch (err) {
    toast(err.message)
  }
}

function copyCode(code) {
  navigator.clipboard?.writeText(code).catch(() => {})
  toast('已复制 6 位验证码：' + code)
}

async function fixNick(e) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/matrix/${e.env_id}/fix-nick`, {})
    toast(r.msg)
    await load()
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}

async function polishAll() {
  busy.value = true
  try {
    const r = await post('/gc-hub/matrix/polish-active', {})
    toast(r.msg)
    await load()
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}

async function polishOne(e) {
  busy.value = true
  try {
    const r = await post('/gc-hub/matrix/polish-active', { env_ids: [e.env_id] })
    toast(r.msg)
    await load()
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}

function jumpItem(ls) {
  drawerEnv.value = null
  if (String(ls.sku_code).startsWith('VC-')) {
    location.hash = '#/item/virt/v-mcd'
  } else {
    location.hash = `#/item/phys/${encodeURIComponent(ls.sku_code.replace(/-B$/, ''))}`
  }
}

onMounted(load)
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

.tabs-right { display: flex; gap: 4px; padding-bottom: 4px; flex-wrap: wrap; }
.tabs-right button {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--mute);
}
.tabs-right button:hover { background: var(--soft); color: var(--ink); }
.tabs-right button.on { background: var(--acc-soft); color: var(--acc); }

.totp-banner {
  margin-bottom: 14px;
  padding: 10px 16px;
  border-radius: 12px;
  background: var(--soft);
  border: 1px solid var(--acc);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.totp-code { font-size: 20px; font-weight: 800; letter-spacing: .12em; color: var(--acc); margin-left: 6px; }

.kpi-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 10px;
}
.k-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 13px 16px;
  display: grid;
  gap: 4px;
}
.k-card span { font-size: 12.5px; color: var(--mute); white-space: nowrap; }
.k-card b { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.2; }
.k-card b small { font-size: 13px; font-weight: 600; color: var(--mute); }
.k-card b.grn { color: var(--grn); }
.k-card b.red { color: var(--red); }

.tech-fold {
  margin-bottom: 16px;
  font-size: 12.5px;
  color: var(--mute);
}
.tech-fold summary { cursor: pointer; padding: 4px 0; }
.ws-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; margin-top: 8px; }
.ws-item {
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--soft);
  border: 1px solid var(--line);
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.env-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
@media (max-width: 1080px) {
  .env-grid { grid-template-columns: 1fr; }
}
.env-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.env-card.red { border-color: rgba(220, 38, 38, .48); }
.env-card.amb { border-color: rgba(217, 119, 6, .45); }

.ec-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.ec-name h3 { margin: 0; font-size: 17px; font-weight: 800; line-height: 1.3; }
.ec-owner { display: block; margin-top: 2px; font-size: 12.5px; color: var(--mute); }
.ec-right { display: flex; align-items: center; gap: 10px; flex: none; }
.ec-status { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--mute); }
.ec-status.grn { color: var(--grn-ink); }
.ec-status.grn .dot { background: #16a34a; }
.ec-status.red { color: var(--red-ink); }
.ec-status.red .dot { background: #dc2626; }
.ec-status.amb { color: var(--amb-ink); }
.ec-status.amb .dot { background: #d97706; }
.ec-link { font-size: 12.5px; font-weight: 700; color: var(--acc); white-space: nowrap; }
.ec-link:hover { text-decoration: underline; }

.ec-health {
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.45;
  min-height: 38px;
  display: flex;
  align-items: center;
}
.ec-health.ok { background: var(--soft); color: var(--ink2); }
.ec-health.red { background: var(--red-soft); color: var(--red-ink); font-weight: 600; }
.ec-health.amb { background: var(--amb-soft); color: var(--amb-ink); font-weight: 600; }

.quota-2col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.q-item { display: grid; gap: 6px; align-content: start; }
.q-label { display: flex; justify-content: space-between; align-items: baseline; font-size: 12.5px; white-space: nowrap; }
.q-label span { color: var(--mute); }
.q-label b { font-size: 13.5px; font-variant-numeric: tabular-nums; }
.qbar { height: 6px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.qbar i { display: block; height: 100%; border-radius: 999px; }
.q-sub { font-size: 11.5px; color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.quota-empty {
  padding: 14px 12px;
  border-radius: 10px;
  background: var(--soft);
  color: var(--mute);
  font-size: 12.5px;
  text-align: center;
}

.ec-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.ec-meta-id { margin-left: auto; font-size: 11.5px; color: var(--mute); font-family: ui-monospace, monospace; }
.red-btn { background: var(--red) !important; color: #fff !important; }

.mask { position: fixed; inset: 0; z-index: 80; background: rgba(8,12,22,.52); display: flex; justify-content: flex-end; }
.drawer { width: min(640px, 100%); height: 100%; overflow-y: auto; background: var(--panel); padding: 24px 26px 60px; box-shadow: var(--sh-up); display: grid; align-content: start; gap: 16px; }
.dh { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.eyebrow { margin: 0; font-size: 12px; color: var(--mute); }
.dh h2 { margin: 4px 0; font-size: 20px; }
.dl-list { display: grid; gap: 10px; }
.dl-row { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border-radius: 12px; background: var(--soft); }
.dl-row img { width: 64px; height: 64px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
.dl-info { flex: 1; min-width: 0; }
.dl-meta { display: flex; gap: 6px; font-size: 12px; color: var(--mute); margin-bottom: 3px; }
.dl-meta b { color: var(--grn-ink); }
.dl-info h4 { margin: 0 0 3px; font-size: 14px; }
</style>
