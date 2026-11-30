<template>
  <div class="gc-page">
    <!-- 统一群控单层头部 + 细线专页导航 -->
    <header class="gc-head">
      <div>
        <h1>上下架队列 <Q k="gc-queue" /></h1>
        <p class="gc-sub">新商品按每店 25 分钟间隔自动排队上架；孤品卖出后自动从其余店铺同步下架</p>
      </div>
      <div class="gc-acts">
        <button class="btn sm" @click="load">↻ 刷新</button>
        <button class="btn sm pri" @click="go('wash')">+ 去洗图上架</button>
      </div>
    </header>

    <nav class="gc-tabs" aria-label="群控功能">
      <div class="tabs-left">
        <button class="tab" @click="go('gc-matrix')">
          账号矩阵 <em v-if="badges['gc-matrix']" class="nb">{{ badges['gc-matrix'] }}</em>
        </button>
        <button class="tab on">上下架队列</button>
        <button class="tab" @click="go('gc-reprice')">
          在售调价 <em v-if="badges['gc-reprice']" class="nb amb">{{ badges['gc-reprice'] }}</em>
        </button>
        <button class="tab" @click="go('gc-metrics')">
          小铺数据 <em v-if="badges['gc-metrics']" class="nb">{{ badges['gc-metrics'] }}</em>
        </button>
      </div>

      <div class="tabs-right">
        <button :class="{ on: tflt === 'all' }" @click="tflt = 'all'">全部 ({{ totalCount }})</button>
        <button :class="{ on: tflt === 'err' }" @click="tflt = 'err'">
          需处理 <b v-if="attentionCount" class="cnt-red">({{ attentionCount }})</b>
        </button>
        <button :class="{ on: tflt === 'sched' }" @click="tflt = 'sched'">排队中 ({{ data.counts?.scheduled || 0 }})</button>
        <button :class="{ on: tflt === 'ok' }" @click="tflt = 'ok'">已完成 ({{ data.counts?.success || 0 }})</button>
        <button :class="{ on: tflt === 'aged' }" @click="tflt = 'aged'">老品重发 ({{ data.aged_listings?.length || 0 }})</button>
      </div>
    </nav>

    <!-- 已售孤品防重卖：精简 1 行置顶提醒条（不霸占首屏） -->
    <div v-if="data.linked_conflicts?.length && tflt !== 'aged'" class="conflict-bar">
      <span>
        ⚠ 有 <b>{{ data.linked_conflicts.length }}</b> 件孤品已拍下，但仍在其他闲鱼店铺在售，请同步下架防止一货多卖
      </span>
      <div class="gc-acts">
        <button class="btn sm red-btn" :disabled="busy" @click="delistAllConflicts">一键全部下架</button>
        <button v-if="tflt !== 'err'" class="btn sm" @click="tflt = 'err'">只看需处理</button>
      </div>
    </div>

    <!-- 主视图 A：老品重发列表 -->
    <div v-if="tflt === 'aged'" class="tbl-card">
      <div class="aged-bar">
        <span>以下商品已连续挂牌满 15 天，重新上架可刷新闲鱼搜索流量</span>
        <button v-if="data.aged_listings?.length" class="btn sm pri" :disabled="busy" @click="relistAllAged">
          ↻ 一键全部重新上架
        </button>
      </div>
      <table v-if="data.aged_listings?.length" class="tbl">
        <thead>
          <tr>
            <th>商品</th>
            <th>所在店铺</th>
            <th>价格与表现</th>
            <th>已挂天数</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ag in data.aged_listings" :key="ag.item_id">
            <td>
              <div class="prod-cell">
                <img :src="ag.img" alt="" class="mini-img" />
                <div>
                  <b>{{ ag.title }}</b>
                  <small class="muted">编号 {{ ag.item_id }}</small>
                </div>
              </div>
            </td>
            <td><b>{{ ag.shop_nick }}</b></td>
            <td class="num">¥{{ ag.price }} · 浏览 {{ ag.views }} · 想要 {{ ag.wants }}</td>
            <td><span class="st-dot amb"><i />已挂 {{ ag.aged_days }} 天</span></td>
            <td>
              <button class="btn sm pri" :disabled="busy" @click="relistOne(ag)">重新上架</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty-msg">暂无挂牌满 15 天的老商品。</p>
    </div>

    <!-- 主视图 B：统一上下架任务列表（售出同步下架 + 排队上架 + 异常任务一目了然） -->
    <div v-else class="tbl-card">
      <table v-if="shownRows.length" class="tbl">
        <thead>
          <tr>
            <th>商品信息</th>
            <th>目标店铺</th>
            <th>操作类型</th>
            <th>当前进度与说明</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in shownRows" :key="row.key" :class="{ rowErr: row.lvl === 'red' }">
            <td>
              <b>{{ row.title }}</b>
              <small class="muted">{{ row.sub }}</small>
            </td>
            <td>
              <b>{{ row.shopText }}</b>
              <small v-if="row.timeText" class="muted">{{ row.timeText }}</small>
            </td>
            <td class="muted">{{ row.typeText }}</td>
            <td>
              <span class="st-dot" :class="row.dotCls"><i />{{ row.statusText }}</span>
              <p class="detail-p">{{ row.detailText }}</p>
              <p v-if="!row.isConflict && row.task.description" class="desc-preview" :title="row.task.description">📝 描述：{{ row.task.description }}</p>
            </td>
            <td class="ops-cell">
              <template v-if="row.isConflict">
                <button class="btn sm red-btn" :disabled="busy" @click="doLinkedDelist(row.sku_code)">
                  同步下架
                </button>
              </template>
              <template v-else>
                <button v-if="row.task.status === 'SCHEDULED'" class="btn sm pri" :disabled="busy" @click="execNow(row.task)">
                  立即发布
                </button>
                <button v-if="['FAILED', 'BLOCKED'].includes(row.task.status)" class="btn sm pri" :disabled="busy" @click="retryTask(row.task)">
                  {{ row.task.error_code === 'wuyoumai_intercept' ? '接口下架' : '重试' }}
                </button>
                <button v-if="row.task.screenshot" class="btn sm" @click="shotTask = row.task">看截图</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty-msg">当前筛选下没有上下架任务。</p>
    </div>

    <!-- 失败现场截图弹窗 -->
    <div v-if="shotTask" class="mask" @click.self="shotTask = null">
      <div class="shot-modal card">
        <div class="sm-head">
          <div>
            <p class="eyebrow">{{ shotTask.shop_nick }} · {{ shotTask.id }}</p>
            <h3>{{ humanTitle(shotTask.title) }}</h3>
          </div>
          <button class="btn sm" @click="shotTask = null">关闭</button>
        </div>
        <img :src="shotTask.screenshot" :alt="humanDetail(shotTask)" class="shot-img" />
        <p class="muted">{{ humanDetail(shotTask) }}</p>
        <div class="sm-foot">
          <button class="btn sm" @click="go('gc-matrix')">去账号矩阵</button>
          <button class="btn sm pri" :disabled="busy" @click="retryTask(shotTask); shotTask = null">
            {{ shotTask.error_code === 'wuyoumai_intercept' ? '改用接口下架' : '恢复并重试' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import Q from './Q.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { api, post } from './api.js'
import { loadAll } from './store.js'
import { toast } from './ui.js'

const data = reactive({ stagger_rule: '', linked_conflicts: [], aged_listings: [], tasks: [], counts: {} })
const badges = reactive({})
const tflt = ref('all')
const busy = ref(false)
const shotTask = ref(null)

const go = (k) => { location.hash = '#/' + k }

function humanTitle(title) {
  if (!title) return '店铺自动操作'
  let s = String(title)
    .replace(/\s*[（(][^）)]*input\[[^\]]*\][^）)]*[）)]/gi, '')
    .replace(/\s*input\[[^\]]*\]/gi, '')
    .replace(/常驻\s*\/im\s*会话未读扫描/g, '店铺买家消息自动巡检')
    .replace(/\/im\s*会话/g, '买家会话')
    .trim()
  return s || '店铺自动操作'
}

function humanType(label) {
  if (!label) return '平台操作'
  if (label.includes('上架')) return '新上架'
  if (label.includes('下架')) return '同步下架'
  if (label.includes('改价')) return '价格同步'
  if (label.includes('巡检') || label.includes('self_check')) return '在线巡检'
  return label
}

function humanDetail(t) {
  if (t.error_code === 'wuyoumai_intercept') {
    return '该商品已开启闲鱼「无忧卖」，网页端不允许直接下架，请点右侧「接口下架」处理。'
  }
  if (t.status === 'SCHEDULED') {
    return `预计 ${t.scheduled_at || '稍后'} 自动发布（同店错峰间隔 25 分钟，防止铺货限流）。`
  }
  const raw = String(t.step_detail || '')
  if (raw.includes('punish') || raw.includes('滑块')) {
    return '触发闲鱼安全滑块验证，已自动冷却 18 分钟防封（绝不硬闯）。'
  }
  if (/cookie/i.test(raw) || raw.includes('登录态') || raw.includes('失效')) {
    return '店铺登录状态已失效，已暂停自动派单，请去「账号矩阵」恢复登录。'
  }
  if (raw.includes('input[type=file]') || raw.includes('item_id=')) {
    const m = raw.match(/item_id=([A-Za-z0-9_-]+)/)
    return m
      ? `已自动上传实拍主图并上架成功（商品编号 ${m[1]}）`
      : '已自动上传实拍主图并上架成功'
  }
  if (raw.includes('self_check') || raw.includes('/im')) {
    return '已完成店铺在线巡检与买家未读消息扫描'
  }
  if (raw.includes('publish_flow_web') || raw.includes('step_submit')) {
    return '已完成商品信息校验并提交上架'
  }
  return raw
}

const conflictRows = computed(() =>
  (data.linked_conflicts || []).map((cf) => ({
    key: 'cf-' + cf.sku_code,
    isConflict: true,
    sku_code: cf.sku_code,
    lvl: 'red',
    title: cf.name,
    sub: `货号 ${cf.sku_code} · ${cf.sold_info}`,
    shopText: (cf.lingering_shops || []).map((s) => s.shop_nick).join('、') || '其他店铺',
    timeText: `${(cf.lingering_shops || []).length} 个店未下架`,
    typeText: '售出同步下架',
    dotCls: 'red',
    statusText: '已售出 · 需立即下架防重卖',
    detailText: (cf.lingering_shops || []).map((s) => `${s.shop_nick}（¥${s.price}）`).join('；'),
  })),
)

const taskRows = computed(() =>
  (data.tasks || []).map((t) => {
    const isErr = ['FAILED', 'BLOCKED'].includes(t.status)
    return {
      key: 't-' + t.id,
      isConflict: false,
      task: t,
      lvl: isErr ? 'red' : t.status === 'SCHEDULED' ? 'amb' : 'grn',
      title: humanTitle(t.title),
      sub: `${t.sku_code && t.sku_code !== 'SYSTEM' ? '货号 ' + t.sku_code : '系统巡检'}${t.price ? ` · ¥${t.price}` : ''}`,
      shopText: t.shop_nick,
      timeText: t.created_at ? `${t.created_at} 创建` : '',
      typeText: humanType(t.type_label),
      dotCls: isErr ? 'red' : t.status === 'SCHEDULED' ? 'amb' : 'grn',
      statusText: isErr ? '需人工处理' : t.status === 'SCHEDULED' ? `排队中（${t.scheduled_at}）` : '已完成',
      detailText: humanDetail(t),
    }
  }),
)

const totalCount = computed(() => conflictRows.value.length + taskRows.value.length)
const attentionCount = computed(
  () => conflictRows.value.length + taskRows.value.filter((r) => r.lvl === 'red').length,
)

const shownRows = computed(() => {
  if (tflt.value === 'err') {
    return [...conflictRows.value, ...taskRows.value.filter((r) => r.lvl === 'red')]
  }
  if (tflt.value === 'sched') {
    return taskRows.value.filter((r) => r.task.status === 'SCHEDULED')
  }
  if (tflt.value === 'ok') {
    return taskRows.value.filter((r) => r.task.status === 'SUCCESS')
  }
  return [...conflictRows.value, ...taskRows.value]
})

async function load() {
  try {
    const [q, b] = await Promise.all([api('/gc-hub/queue'), api('/gc-hub/badges')])
    Object.assign(data, q)
    Object.assign(badges, b)
  } catch (e) {
    toast('读取上下架队列失败：' + e.message)
  }
}

async function doLinkedDelist(skuCode) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/queue/linked-delist/${encodeURIComponent(skuCode)}`, {})
    toast(r.msg)
    await Promise.all([load(), loadAll(true)])
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function delistAllConflicts() {
  busy.value = true
  try {
    for (const cf of [...(data.linked_conflicts || [])]) {
      await post(`/gc-hub/queue/linked-delist/${encodeURIComponent(cf.sku_code)}`, {})
    }
    toast('已全部同步下架其余店铺链接')
    await Promise.all([load(), loadAll(true)])
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function execNow(t) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/queue/execute-scheduled/${t.id}`, {})
    toast(r.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function retryTask(t) {
  busy.value = true
  try {
    const r = await post(`/gc-hub/queue/retry/${t.id}`, {})
    toast(r.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function relistAllAged() {
  busy.value = true
  try {
    const r = await post('/gc-hub/queue/relist-aged', {})
    toast(r.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function relistOne(ag) {
  busy.value = true
  try {
    const r = await post('/gc-hub/queue/relist-aged', { item_ids: [ag.item_id] })
    toast(r.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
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
.cnt-red { color: var(--red); }

.conflict-bar {
  margin-bottom: 14px;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--red-soft);
  color: var(--red-ink);
  font-size: 13px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.red-btn { background: var(--red) !important; color: #fff !important; }

.tbl-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow-x: auto;
}
.aged-bar {
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--ink2);
}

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
.tbl td { padding: 13px 14px; border-top: 1px solid var(--line); vertical-align: top; }
.tbl td small { display: block; margin-top: 2px; font-size: 12px; }
.tbl tr.rowErr td { background: rgba(220, 38, 38, .04); }

.prod-cell { display: flex; gap: 10px; align-items: center; }
.mini-img { width: 46px; height: 46px; border-radius: 8px; object-fit: cover; flex: none; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }

.st-dot { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 12.5px; }
.st-dot i { width: 7px; height: 7px; border-radius: 50%; background: var(--mute); display: inline-block; }
.st-dot.red { color: var(--red-ink); }
.st-dot.red i { background: #dc2626; }
.st-dot.amb { color: var(--amb-ink); }
.st-dot.amb i { background: #d97706; }
.st-dot.grn { color: var(--grn-ink); }
.st-dot.grn i { background: #16a34a; }
.detail-p { margin: 4px 0 0; font-size: 12.5px; color: var(--ink2); line-height: 1.45; max-width: 440px; }
.desc-preview { margin: 2px 0 0; font-size: 11.5px; color: var(--mute); max-width: 440px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.ops-cell { white-space: nowrap; display: flex; gap: 6px; align-items: center; }
.empty-msg { padding: 40px; text-align: center; color: var(--mute); margin: 0; }

.mask { position: fixed; inset: 0; z-index: 85; background: rgba(8,12,22,.6); display: flex; align-items: center; justify-content: center; padding: 24px; }
.shot-modal { max-width: 860px; width: 100%; padding: 20px 24px; display: grid; gap: 12px; }
.sm-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.eyebrow { margin: 0; font-size: 12px; color: var(--mute); }
.sm-head h3 { margin: 4px 0 0; font-size: 18px; }
.shot-img { width: 100%; border-radius: 12px; border: 1px solid var(--line); display: block; }
.sm-foot { display: flex; justify-content: flex-end; gap: 10px; }
</style>
