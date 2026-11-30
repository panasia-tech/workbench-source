<template>
  <div class="gc-page">
    <!-- 统一群控单层头部 + 细线专页导航 -->
    <header class="gc-head">
      <div>
        <h1>在售调价 <Q k="gc-reprice" /></h1>
        <p class="gc-sub">按闲鱼行情核对在售商品售价，万元以上商品强制逐单确认</p>
      </div>
      <div class="gc-acts">
        <button class="btn sm" @click="load">↻ 同步行情建议</button>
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
        <button class="tab on">在售调价</button>
        <button class="tab" @click="go('gc-metrics')">
          小铺数据 <em v-if="badges['gc-metrics']" class="nb">{{ badges['gc-metrics'] }}</em>
        </button>
      </div>

      <div class="tabs-right">
        <button :class="{ on: flt === 'pending' }" @click="flt = 'pending'">待核 ({{ data.counts?.pending_all || 0 }})</button>
        <button :class="{ on: flt === 'up' }" @click="flt = 'up'">建议涨价 ({{ data.counts?.up || 0 }})</button>
        <button :class="{ on: flt === 'down' }" @click="flt = 'down'">建议降价 ({{ data.counts?.down || 0 }})</button>
        <button :class="{ on: flt === 'watch' }" @click="flt = 'watch'">建议观察 ({{ data.counts?.watch || 0 }})</button>
        <button :class="{ on: flt === 'locked' }" @click="flt = 'locked'">锁价中 ({{ data.counts?.locked || 0 }})</button>
        <button :class="{ on: flt === 'done' }" @click="flt = 'done'">已执行 ({{ data.counts?.done || 0 }})</button>
      </div>
    </nav>

    <!-- 紧凑批量操作条 -->
    <div class="batch-strip">
      <label class="sel-all">
        <input type="checkbox" :checked="allSelectableChecked" @change="toggleSelectAll($event.target.checked)" />
        <span>全选常规待核项（已选 {{ selectedIds.length }} 条，≥1万元单品禁止批量盲勾）</span>
      </label>
      <div class="gc-acts">
        <button class="btn sm pri" :disabled="busy || !selectedIds.length" @click="batchAct('confirm')">
          批量确认改价 ({{ selectedIds.length }})
        </button>
        <button class="btn sm" :disabled="busy || !selectedIds.length" @click="batchAct('lock')">锁价 7 天</button>
        <button class="btn sm" :disabled="busy || !selectedIds.length" @click="batchAct('ignore')">本轮忽略</button>
      </div>
    </div>

    <!-- 去胶囊化调价卡片列表 -->
    <div class="rp-list">
      <article
        v-for="r in shown"
        :key="r.id"
        class="rp-card"
        :class="{ high: isHighVal(r), done: r.state === 'done' }"
      >
        <div class="rp-left">
          <input
            v-if="r.state === 'pending'"
            type="checkbox"
            :value="r.id"
            v-model="selectedIds"
            :disabled="isHighVal(r)"
            :title="isHighVal(r) ? '≥1万元高价值商品禁止批量勾选，请逐单确认' : ''"
          />
          <div class="rp-info">
            <div class="rp-meta-top">
              <span class="tag sm" :class="actTag(r).cls">{{ actTag(r).text }}</span>
              <span class="muted">
                {{ r.shop_nick }} · {{ r.tier }} · 样本 {{ r.sample_count }} 条（置信度{{ r.confidence }}）
              </span>
            </div>
            <h3>{{ r.name }} <small>{{ r.sku_code }} · {{ r.grade }}</small></h3>
            <p class="rp-reason">{{ r.reason }}</p>
            <p class="rp-meta">
              成本 ¥{{ r.cost }} · 底线 ¥{{ r.floor_price }} · 在库
              <b :class="{ red: r.stock_days >= 28, amb: r.stock_days >= 14 }">{{ r.stock_days }} 天</b>
              · 近7日浏览 {{ r.views_7d }} / 询单 {{ r.inquiries_7d }} 人
            </p>
          </div>
        </div>

        <div class="rp-right">
          <div class="price-trio">
            <div>
              <span>现挂牌价</span>
              <b>¥{{ r.current_price }}</b>
            </div>
            <span class="arr">→</span>
            <div>
              <span>闲鱼中位价</span>
              <b class="acc">¥{{ r.market_median }}</b>
            </div>
            <span class="arr">→</span>
            <div class="edit-box">
              <span>新售价 (¥)</span>
              <input
                type="number"
                class="inp pr-inp"
                v-model.number="draftPrices[r.id]"
                :disabled="r.state !== 'pending'"
              />
              <small :class="deltaOf(r) > 0 ? 'up' : deltaOf(r) < 0 ? 'dn' : ''">
                {{ deltaOf(r) > 0 ? `+¥${deltaOf(r)}` : deltaOf(r) < 0 ? `-¥${Math.abs(deltaOf(r))}` : '维持' }}
                · 毛利 ¥{{ (draftPrices[r.id] || r.suggest_price) - r.cost }}
              </small>
            </div>
          </div>

          <div v-if="r.state === 'pending' && needReason(r)" class="reason-box">
            <input
              class="inp"
              v-model="reasons[r.id]"
              :placeholder="isHighVal(r) ? '≥1万高价单确认说明（≥3字）' : `低于底线 ¥${r.floor_price} 清仓原因（≥3字）`"
            />
          </div>

          <div v-if="r.state === 'pending'" class="rp-btns">
            <button class="btn sm pri" :disabled="busy" @click="singleAct(r, 'confirm')">
              {{ needReason(r) ? '留痕并下发' : '确认改价' }}
            </button>
            <button class="btn sm" :disabled="busy" @click="singleAct(r, 'lock')">锁价7天</button>
            <button class="btn sm" :disabled="busy" @click="singleAct(r, 'ignore')">忽略</button>
          </div>
          <div v-else-if="r.state === 'locked'" class="done-note amb">已锁价保护至 {{ r.locked_until }}</div>
          <div v-else class="done-note grn">已调价至 ¥{{ r.current_price }}</div>
        </div>
      </article>
      <p v-if="!shown.length" class="empty-tip">当前分类下没有待处理的调价商品。</p>
    </div>

    <!-- 底部：调价审计日志默认折叠 -->
    <details class="log-fold">
      <summary>展开查看：调价执行记录与改后流量回看（{{ (data.logs || []).length }} 条）</summary>
      <div class="tbl-card" style="margin-top: 8px">
        <table class="tbl">
          <thead>
            <tr><th>时间</th><th>操作人</th><th>店铺</th><th>商品</th><th class="num">价格变动</th><th>备注</th><th>改后效果</th></tr>
          </thead>
          <tbody>
            <tr v-for="lg in data.logs" :key="lg.id">
              <td>{{ lg.at }}</td>
              <td><b>{{ lg.who }}</b></td>
              <td>{{ lg.shop_nick }}</td>
              <td>{{ lg.name }} <span class="muted">({{ lg.sku_code }})</span></td>
              <td class="num">¥{{ lg.old_price }} → <b>¥{{ lg.new_price }}</b></td>
              <td>{{ lg.reason }}</td>
              <td><span class="muted">{{ lg.effect }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>

<script setup>
import Q from './Q.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { api, post } from './api.js'
import { toast } from './ui.js'

const data = reactive({ principle: '', web_boundary_note: '', counts: {}, items: [], logs: [] })
const badges = reactive({})
const flt = ref('pending')
const busy = ref(false)
const selectedIds = ref([])
const draftPrices = reactive({})
const reasons = reactive({})

const go = (k) => { location.hash = '#/' + k }

const isHighVal = (r) => r.current_price >= 10000 || (draftPrices[r.id] || r.suggest_price) >= 10000
const needReason = (r) => isHighVal(r) || (draftPrices[r.id] || r.suggest_price) < r.floor_price
const deltaOf = (r) => Math.round((draftPrices[r.id] ?? r.suggest_price) - r.current_price)

const actTag = (r) => {
  if (r.action === 'up') return { text: '建议涨价', cls: 'grn' }
  if (r.action === 'down') return { text: '建议降价', cls: 'amb' }
  if (r.action === 'watch') return { text: '建议观察', cls: '' }
  return { text: '锁价中', cls: 'acc' }
}

const shown = computed(() =>
  (data.items || []).filter((r) => {
    if (flt.value === 'pending') return r.state === 'pending'
    if (flt.value === 'up') return r.state === 'pending' && r.action === 'up'
    if (flt.value === 'down') return r.state === 'pending' && r.action === 'down'
    if (flt.value === 'watch') return r.state === 'pending' && r.action === 'watch'
    if (flt.value === 'locked') return r.state === 'locked'
    if (flt.value === 'done') return r.state === 'done'
    return true
  }),
)

const selectableItems = computed(() => shown.value.filter((r) => r.state === 'pending' && !isHighVal(r)))
const allSelectableChecked = computed(
  () => selectableItems.value.length > 0 && selectableItems.value.every((r) => selectedIds.value.includes(r.id)),
)

function toggleSelectAll(checked) {
  selectedIds.value = checked ? selectableItems.value.map((r) => r.id) : []
}

async function load() {
  try {
    const [res, b] = await Promise.all([api('/gc-hub/reprice'), api('/gc-hub/badges')])
    Object.assign(data, res)
    Object.assign(badges, b)
    for (const r of res.items || []) {
      if (draftPrices[r.id] == null || r.state !== 'pending') {
        draftPrices[r.id] = r.suggest_price
      }
    }
    selectedIds.value = selectedIds.value.filter((id) => res.items.some((x) => x.id === id && x.state === 'pending'))
  } catch (e) {
    toast('读取在售调价清单失败：' + e.message)
  }
}

async function singleAct(r, action) {
  busy.value = true
  try {
    const res = await post('/gc-hub/reprice/act', {
      action,
      ids: [r.id],
      prices: { [r.id]: draftPrices[r.id] },
      reason: reasons[r.id] || '',
    })
    toast(res.msg)
    await load()
  } catch (e) {
    toast(e.message)
  } finally {
    busy.value = false
  }
}

async function batchAct(action) {
  busy.value = true
  try {
    const res = await post('/gc-hub/reprice/act', {
      action,
      ids: selectedIds.value,
      prices: { ...draftPrices },
    })
    toast(res.msg)
    selectedIds.value = []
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
  margin-bottom: 14px;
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

.batch-strip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.sel-all { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink2); cursor: pointer; }

.rp-list { display: grid; gap: 12px; }
.rp-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.rp-card.high { border-color: rgba(220, 38, 38, .48); }
.rp-left { display: flex; gap: 12px; align-items: flex-start; flex: 1; min-width: 320px; }
.rp-left input[type="checkbox"] { width: 17px; height: 17px; margin-top: 4px; flex-shrink: 0; }
.rp-meta-top { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 4px; font-size: 12px; }
.tag.sm { height: 20px; padding: 0 7px; font-size: 11px; }
.rp-info h3 { margin: 0 0 4px; font-size: 16.5px; font-weight: 700; }
.rp-info h3 small { font-size: 12.5px; color: var(--mute); font-weight: 500; margin-left: 6px; }
.rp-reason { margin: 0 0 4px; font-size: 13px; color: var(--ink2); line-height: 1.5; }
.rp-meta { margin: 0; font-size: 12px; color: var(--mute); }
.rp-meta b.red { color: var(--red); }
.rp-meta b.amb { color: var(--amb-ink); }

.rp-right { display: grid; gap: 8px; justify-items: end; min-width: 360px; }
.price-trio {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--soft);
  padding: 10px 14px;
  border-radius: 12px;
}
.price-trio span { display: block; font-size: 11.5px; color: var(--mute); }
.price-trio b { font-size: 19px; font-weight: 800; font-variant-numeric: tabular-nums; }
.price-trio b.acc { color: var(--acc); }
.arr { color: var(--mute); font-weight: 700; }
.inp { height: 34px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--panel); color: var(--ink); font: inherit; }
.pr-inp { width: 104px; font-size: 17px; font-weight: 800; }
.edit-box small { display: block; font-size: 11.5px; margin-top: 2px; color: var(--mute); }
.edit-box small.up { color: var(--grn-ink); font-weight: 600; }
.edit-box small.dn { color: var(--amb-ink); font-weight: 600; }

.reason-box { width: 100%; }
.reason-box .inp { width: 100%; box-sizing: border-box; border-color: var(--red); font-size: 12.5px; }
.rp-btns { display: flex; gap: 8px; }
.done-note { font-size: 13px; font-weight: 700; }
.done-note.grn { color: var(--grn-ink); }
.done-note.amb { color: var(--amb-ink); }
.empty-tip { padding: 40px; text-align: center; color: var(--mute); }

.log-fold { margin-top: 16px; font-size: 13px; color: var(--mute); }
.log-fold summary { cursor: pointer; }
.tbl-card { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th { text-align: left; padding: 10px 14px; font-size: 12px; color: var(--mute); border-bottom: 1px solid var(--line); font-weight: 600; }
.tbl th.num, .tbl td.num { text-align: right; font-variant-numeric: tabular-nums; }
.tbl td { padding: 10px 14px; border-top: 1px solid var(--line); }
</style>
