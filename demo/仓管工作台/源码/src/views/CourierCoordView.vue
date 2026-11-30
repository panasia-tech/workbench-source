<template>
  <div class="gal" @click="hdrMoreOpen = false">
    <header class="head">
      <div class="ttl">
        <h1>快递异常与召回<Q k="courier" /></h1>
        <p class="sum">
          <button class="big red" @click="flt = flt === 'recall' ? 'all' : 'recall'">
            <b>{{ activeRecalls.length }}</b> 票10分钟召回
          </button>
          <button class="big amb" @click="flt = flt === 'pending' ? 'all' : 'pending'">
            <b>{{ pendingBatchParcels.length + pendingEodItems.length }}</b> 票待挂拒签 / 定去留
          </button>
          <button class="big grn" @click="flt = flt === 'normal' ? 'all' : 'normal'">
            <b>{{ closedCards.length }}</b> 票已正常/已闭环
          </button>
        </p>
      </div>

      <div class="tools">
        <label class="search">
          <Icon name="search" />
          <input v-model="q" placeholder="搜运单号、型号、快递员、采购" />
        </label>
        <button class="btn pri" :disabled="locked" @click="newBatchModal = true">+ 登记到货批次</button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button @click="hdrMoreOpen = false; wecomOpen = true"><Icon name="chat" />企微群会话 ({{ cc.wecomFeed.length }})</button>
            <button @click="hdrMoreOpen = false; openHelp('courier')"><Icon name="help" />查看本页操作帮助</button>
          </div>
        </div>
      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="快递状态">
        <button :class="{ on: flt === 'all' }" @click="flt = 'all'">异常置顶</button>
        <button :class="{ on: flt === 'recall' }" @click="flt = 'recall'"><i class="dot red"></i>10分钟召回 <em>{{ activeRecalls.length }}</em></button>
        <button :class="{ on: flt === 'pending' }" @click="flt = 'pending'"><i class="dot amb"></i>拒签与17:00待定 <em>{{ pendingBatchParcels.length + pendingEodItems.length }}</em></button>
        <button :class="{ on: flt === 'normal' }" @click="flt = 'normal'"><i class="dot grn"></i>正常/已闭环 <em>{{ closedCards.length }}</em></button>
      </div>

      <Lock
        v-if="pendingEodCount === 0"
        :ok="!locked"
        reason="当前尚有待定快件未结案"
        kind="sm ok"
        @go="pushEod1700SummaryToWecom"
      >
        <Icon name="chat" />{{ cc.eodSheetPushedAt ? `✓ 17:00 清场总单已发 (${cc.eodSheetPushedAt})` : '发送《17:00 去留清场总单》' }}
      </Lock>
    </div>

    <!-- 异常置顶区：只放需要立刻处理的 10分钟召回 / 待挂拒签 / 17:00前未定去留卡片 -->
    <section v-if="shownAbnormal.length" class="grp">
      <h2><i class="dot red"></i>异常置顶 · 点开按步骤处理<em>{{ shownAbnormal.length }}</em></h2>
      <div class="grid">
        <article
          v-for="c in shownAbnormal"
          :key="c.uid"
          class="gc"
          :class="c.lvl"
          tabindex="0"
          @click="openCardDrawer(c)"
          @keydown.enter="openCardDrawer(c)"
        >
          <div class="img">
            <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
            <div v-else class="noimg"><b>{{ c.carrier }}</b><span class="mono">{{ c.trackingNo }}</span></div>
            <span class="badge" :class="c.lvl">{{ c.badge }}</span>
            <span class="kind">{{ c.carrier }}</span>
            <span class="srcb">{{ c.rightPill }}</span>
          </div>
          <div class="body">
            <h3>{{ c.title }}</h3>
            <p class="sub mono">{{ c.trackingNo }} · 采购 {{ c.purchaser }}</p>
            <div class="why" :class="c.lvl">
              <span>{{ c.cue }} <b style="margin-left:4px">步入处理 ›</b></span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <div v-else-if="flt !== 'normal'" class="card" style="margin-top:20px;background:var(--grn-soft);border:1px solid #bfead3">
      <b style="color:var(--grn-ink)">✓ 当前没有需要紧急召回或待挂拒签的异常快件</b>
    </div>

    <!-- 正常/已闭环队列：搜索或筛选正常时出现，默认全部视图安静折叠 -->
    <section v-if="(flt === 'normal' || q.trim()) && shownClosed.length" class="grp">
      <h2><i class="dot grn"></i>正常签收 / 已闭环队列<em>{{ shownClosed.length }}</em></h2>
      <div class="grid">
        <article
          v-for="c in shownClosed"
          :key="c.uid"
          class="gc grn"
          tabindex="0"
          @click="openCardDrawer(c)"
          @keydown.enter="openCardDrawer(c)"
        >
          <div class="img">
            <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
            <div v-else class="noimg"><b>{{ c.carrier }}</b><span class="mono">{{ c.trackingNo }}</span></div>
            <span class="badge grn">{{ c.badge }}</span>
            <span class="kind">{{ c.carrier }}</span>
          </div>
          <div class="body">
            <h3>{{ c.title }}</h3>
            <p class="sub mono">{{ c.trackingNo }} · {{ c.purchaser }}</p>
            <div class="why grn"><span>{{ c.cue }}</span></div>
          </div>
        </article>
      </div>
    </section>

    <details v-else-if="flt === 'all' && !q.trim() && shownClosed.length" class="qfold">
      <summary>
        <span>✓ 正常签收 / 已闭环快件队列（{{ shownClosed.length }} 票）· 平时不用管，搜索或点击展开</span>
        <span class="tag grn">点击展开 ▾</span>
      </summary>
      <div class="qfold-body">
        <div class="grid">
          <article
            v-for="c in shownClosed"
            :key="c.uid"
            class="gc grn"
            tabindex="0"
            @click="openCardDrawer(c)"
            @keydown.enter="openCardDrawer(c)"
          >
            <div class="img">
              <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
              <div v-else class="noimg"><b>{{ c.carrier }}</b><span class="mono">{{ c.trackingNo }}</span></div>
              <span class="badge grn">{{ c.badge }}</span>
              <span class="kind">{{ c.carrier }}</span>
            </div>
            <div class="body">
              <h3>{{ c.title }}</h3>
              <p class="sub mono">{{ c.trackingNo }}</p>
              <div class="why grn"><span>{{ c.cue }}</span></div>
            </div>
          </article>
        </div>
      </div>
    </details>

    <!-- 点击快件卡片后 -> 右侧分步引导抽屉 -->
    <StepDrawer
      :open="Boolean(activeCard)"
      :title="activeCard?.title || ''"
      :subtitle="activeCard ? `${activeCard.carrier} ${activeCard.trackingNo} · 采购 ${activeCard.purchaser}` : ''"
      :badge="activeCard?.badge || ''"
      :badge-cls="activeCard?.lvl || 'acc'"
      :thumb="activeCard?.thumb || ''"
      :steps="drawerSteps"
      :active-step="drawerStep"
      @close="activeUid = ''"
      @step="drawerStep = $event"
    >
      <template v-if="activeCard">
        <!-- 类型 1：10 分钟站点紧急召回（防钱货两空） -->
        <template v-if="activeCard.kind === 'recall'">
          <div v-if="drawerStep === 0" class="sd-card" :class="activeCard.raw.wecomAlertSent ? 'ok' : 'bad'">
            <b>第 1 步 · 企微 @快递员下发 10 分钟拦截令</b>
            <p class="muted" style="font-size:13px">
              <b>采购留货协议：</b>{{ activeCard.raw.agreedDeal }}<br />
              <b>当前物理位置：</b>{{ activeCard.raw.currentPhysicalLoc }}<br />
              <b>资金防线：</b>{{ activeCard.raw.paymentReleaseLocked ? '🔒 实物未回仓前已锁死打款' : '🔓 实物已在仓，允许打款' }}
            </p>
            <div v-if="activeCard.raw.status !== 'RECALLED_SAFE'" style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn pri" :disabled="locked" @click="pushWecomUrgentRecall10Min(activeCard.raw)">
                <Icon name="chat" />{{ activeCard.raw.wecomAlertSent ? '再次企微强催 @快递员' : '企微下发 10 分钟拦截令' }}
              </button>
              <button class="btn" @click="drawerStep = 1">下一步：看快递回执 →</button>
            </div>
          </div>

          <div v-else-if="drawerStep === 1" class="sd-card" :class="activeCard.raw.courierAckedAt ? 'ok' : 'warn'">
            <b>第 2 步 · 快递员在微信群回执「已拦下撤回退件」</b>
            <p v-if="activeCard.raw.courierAckedAt" style="font-size:13px;color:var(--grn-ink);font-weight:600">
              ✓ {{ activeCard.raw.courierAckedAt }} 已收到回复：{{ activeCard.raw.courierAckText }}
            </p>
            <p v-else class="muted" style="font-size:13px">
              等待 {{ activeCard.raw.courierWechat }} 在微信群回复「已拦下」撤回退件。
            </p>
            <div v-if="activeCard.raw.status !== 'RECALLED_SAFE'" style="display:flex;gap:8px;flex-wrap:wrap">
              <button
                v-if="!activeCard.raw.courierAckedAt"
                class="btn pri"
                :disabled="locked"
                @click="doSimulateCourierReply(activeCard.raw)"
              >⚡ 模拟顺丰小哥微信回「已拦下」</button>
              <button v-else class="btn pri" @click="drawerStep = 2">下一步：回仓扫码解锁打款 →</button>
            </div>
          </div>

          <div v-else class="sd-card" :class="activeCard.raw.backInWhConfirmed ? 'ok' : 'bad'">
            <b>第 3 步 · 实物追回仓内扫码，解除打款锁</b>
            <p class="muted" style="font-size:13px">确认货回到自己手里并签收后，才允许通知采购给卖家打款，防钱货两空。</p>
            <span v-if="activeCard.raw.backInWhConfirmed" class="tag grn">✓ 已回仓扫码，打款防损锁已解除</span>
            <Lock
              v-else
              :ok="Boolean(activeCard.raw.courierAckedAt) && !locked"
              :reason="locked ? '先做完首日练习' : '请先在第 2 步收到快递员「已拦下」回执后再确认回仓！'"
              kind="ok"
              @go="doConfirmBackInWh(activeCard.raw)"
            >扫码确认实物已回仓 · 解锁打款</Lock>
          </div>
        </template>

        <!-- 类型 2：批次 10×N 分钟全检与挂「显示拒签」 -->
        <template v-else-if="activeCard.kind === 'parcel'">
          <div v-if="drawerStep === 0" class="sd-card">
            <b>第 1 步 · 核对开箱验货与时效</b>
            <p class="muted" style="font-size:13px">
              <b>所属批次：</b>{{ activeCard.batch.id }}（{{ activeCard.batch.parcelCount }} 票限 {{ activeCard.batch.slaMinutes }} 分钟全检）<br />
              <b>对接快递员：</b>{{ activeCard.batch.courierName }}<br />
              <b>验货结果：</b>{{ activeCard.raw.issueSummary }}
            </p>
            <button class="btn pri" @click="drawerStep = 1">下一步：推送企微轨迹 ›</button>
          </div>

          <div v-else class="sd-card" :class="activeCard.lvl === 'grn' ? 'ok' : 'warn'">
            <b>第 2 步 · 让快递员巴枪挂「显示拒签」或确认签收</b>
            <p class="muted" style="font-size:13px">{{ activeCard.raw.note }}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button
                v-if="activeCard.raw.trajectoryState === 'WAIT_REFUSE_SYNC'"
                class="btn pri"
                :disabled="locked"
                @click="doSyncRefusal(activeCard.batch, activeCard.raw)"
              ><Icon name="chat" />企微推群让小哥挂「显示拒签」</button>
              <template v-else-if="activeCard.raw.trajectoryState === 'UNDECIDED'">
                <button class="btn ok" :disabled="locked" @click="doCompleteParcel(activeCard.batch, activeCard.raw, false)">✓ 验完无瑕 · 通知签收</button>
                <button class="btn bad" :disabled="locked" @click="doCompleteParcel(activeCard.batch, activeCard.raw, true)">✕ 检出问题 · 推群挂拒签</button>
              </template>
              <span v-else class="tag grn">✓ 轨迹已处理完毕</span>
            </div>
          </div>
        </template>

        <!-- 类型 3：下午 17:00 快件去留拍板 -->
        <template v-else-if="activeCard.kind === 'eod'">
          <div v-if="drawerStep === 0" class="sd-card">
            <b>第 1 步 · 核对暂存格与采购最新反馈</b>
            <p class="muted" style="font-size:13px">
              <b>当前物理位置：</b>{{ activeCard.raw.currentHoldLoc }}<br />
              <b>采购（{{ activeCard.raw.purchaser }}）反馈：</b>{{ activeCard.raw.negotiationState }}
            </p>
            <button class="btn pri" @click="drawerStep = 1">下一步：拍板去留 ›</button>
          </div>

          <div v-else class="sd-card" :class="activeCard.raw.decision === 'PENDING' ? 'warn' : 'ok'">
            <b>第 2 步 · 17:00 前定案最终去留</b>
            <div v-if="activeCard.raw.decision === 'PENDING'" style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn ok" :disabled="locked" @click="doEodDecision(activeCard.raw, 'KEEP_AND_SIGN')">议妥改签留仓</button>
              <button class="btn bad" :disabled="locked" @click="doEodDecision(activeCard.raw, 'RETURN_TO_SELLER')">确认退回发走</button>
            </div>
            <div v-else style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <span class="tag grn">
                {{ activeCard.raw.decision === 'KEEP_AND_SIGN' ? '✓ 已定案：改签留仓' : '✓ 已定案：确认退回发走' }}（{{ activeCard.raw.decidedAt }}）
              </span>
              <Lock
                v-if="pendingEodCount === 0"
                :ok="!locked"
                reason="先做完首日练习"
                kind="sm pri"
                @go="pushEod1700SummaryToWecom"
              >发送 17:00 清场总单 ›</Lock>
            </div>
          </div>
        </template>
      </template>

      <template #footer>
        <button class="btn sm" :disabled="drawerStep === 0" @click="drawerStep--">← 上一步</button>
        <div style="display:flex;gap:8px">
          <button
            v-if="drawerStep < drawerSteps.length - 1"
            class="btn sm pri"
            :disabled="drawerSteps[drawerStep + 1]?.locked"
            @click="drawerStep++"
          >下一步 →</button>
          <button class="btn sm" @click="activeUid = ''">关闭</button>
        </div>
      </template>
    </StepDrawer>

    <!-- 按需展开的企微群实时会话抽屉（主页面平时不占屏） -->
    <StepDrawer
      :open="wecomOpen"
      title="企微 × 微信外部快递群"
      subtitle="快递员在个人微信直接收令并回执"
      badge="● 群同步在线"
      badge-cls="grn"
      @close="wecomOpen = false"
    >
      <div style="display:grid;gap:8px">
        <div
          v-for="m in cc.wecomFeed"
          :key="m.id"
          class="wc-msg"
          :class="m.dir === 'IN_COURIER' ? 'in' : 'out'"
        >
          <div class="wc-meta">
            <b>{{ m.sender }}</b>
            <span class="tag" :class="m.tag.includes('🚨') ? 'red' : m.dir === 'IN_COURIER' ? 'grn' : 'acc'">{{ m.tag }}</span>
            <span class="mono muted">{{ m.time }}</span>
          </div>
          <div class="wc-bubble">
            <b v-if="m.mention" style="color:var(--acc)">{{ m.mention }} </b>{{ m.content }}
          </div>
        </div>
      </div>

      <template #footer>
        <div class="wc-send" style="width:100%">
          <select v-model="quickMention" class="inp" style="min-height:34px;padding:4px 8px;font-size:12.5px">
            <option value="@顺丰-王建军(138****5520)">@顺丰-王建军</option>
            <option value="@京东-陈海涛(136****9012)">@京东-陈海涛</option>
            <option value="@圆通-刘强(159****3318)">@圆通-刘强</option>
          </select>
          <input
            v-model="quickMsg"
            class="inp"
            style="flex:1;min-width:140px;min-height:34px;padding:4px 10px;font-size:13px"
            placeholder="输入群指令发给驻点快递员…"
            @keydown.enter="sendCustomWecom"
          />
          <button class="btn sm pri" :disabled="locked" @click="sendCustomWecom">发到群里</button>
        </div>
      </template>
    </StepDrawer>

    <!-- 新建快递送达批次弹窗 -->
    <div v-if="newBatchModal" class="mask" @click.self="newBatchModal = false">
      <div class="modal" role="dialog" aria-label="登记新送达快递批次">
        <h3>登记新送达快递批次（每票限 10 分钟内验完挂拒签）</h3>
        <label>
          快递公司与驻点业务员
          <select v-model="batchForm.preset" class="inp">
            <option value="SF">顺丰速运 · 王建军（@顺丰-王建军 138****5520）</option>
            <option value="JD">京东快递 · 陈海涛（@京东-陈海涛 136****9012）</option>
            <option value="YT">圆通速递 · 刘强（@圆通-刘强 159****3318）</option>
          </select>
        </label>
        <label>
          本批送达包裹票数 N（总限 {{ (Number(batchForm.count) || 10) * 10 }} 分钟内验完）
          <input v-model.number="batchForm.count" type="number" min="1" max="30" class="inp mono" />
        </label>
        <div class="mfoot">
          <button class="btn" @click="newBatchModal = false">取消</button>
          <button class="btn pri" @click="submitNewBatch">立即登记并通知</button>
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
import { resolveProductThumb } from '../utils/galleryHelper.js'
import {
  store,
  currentUser,
  openHelp,
  notify,
  appendWecomFeed,
  createCourierArrivalBatch,
  syncParcelRefusalToWecom,
  completeRemainingBatchParcel,
  pushWecomUrgentRecall10Min,
  simulateCourierWecomInterceptReply,
  confirmRecallBackInWarehouse,
  setEodParcelDecision,
  pushEod1700SummaryToWecom
} from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const cc = computed(() => store.data.courierCoord || { batches: [], urgentRecalls: [], eodItems: [], wecomFeed: [] })
const locked = computed(() => false)
const flt = ref('all')
const q = ref('')
const activeUid = ref('')
const drawerStep = ref(0)
const wecomOpen = ref(false)

function fmtMinSec(sec) {
  const s = Math.max(0, Number(sec) || 0)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

const activeRecalls = computed(() =>
  (cc.value.urgentRecalls || []).filter(r => r.status !== 'RECALLED_SAFE')
)
const pendingBatchParcels = computed(() => {
  const list = []
  for (const b of cc.value.batches || []) {
    for (const p of b.parcels || []) {
      if (p.trajectoryState === 'WAIT_REFUSE_SYNC' || p.trajectoryState === 'UNDECIDED') {
        list.push({ batch: b, parcel: p })
      }
    }
  }
  return list
})
const pendingEodItems = computed(() => (cc.value.eodItems || []).filter(i => i.decision === 'PENDING'))
const pendingEodCount = computed(() => pendingEodItems.value.length)

const allCards = computed(() => {
  const list = []
  for (const rc of cc.value.urgentRecalls || []) {
    const done = rc.status === 'RECALLED_SAFE'
    list.push({
      uid: `recall:${rc.id}`,
      kind: 'recall',
      filterKey: done ? 'normal' : 'recall',
      lvl: done ? 'grn' : 'red',
      badge: done ? '✓ 已追回入仓' : `🚨 10m召回 ${fmtMinSec(rc.remainingSec)}`,
      rightPill: rc.paymentReleaseLocked ? '🔒 打款已锁' : '✓ 允许打款',
      carrier: rc.carrier,
      trackingNo: rc.trackingNo,
      title: rc.model,
      purchaser: rc.purchaser,
      cue: done ? '实物已安全回仓并解除打款锁' : rc.agreedDeal,
      thumb: resolveProductThumb(store.data, { skuCode: rc.skuCode, model: rc.model }),
      raw: rc
    })
  }
  for (const b of cc.value.batches || []) {
    for (const p of b.parcels || []) {
      const needSync = p.trajectoryState === 'WAIT_REFUSE_SYNC' || p.trajectoryState === 'UNDECIDED'
      list.push({
        uid: `parcel:${b.id}:${p.trackingNo}`,
        kind: 'parcel',
        filterKey: needSync ? 'pending' : 'normal',
        lvl: p.trajectoryState === 'WAIT_REFUSE_SYNC' ? 'red' : p.trajectoryState === 'UNDECIDED' ? 'amb' : 'grn',
        badge: p.trajectoryState === 'WAIT_REFUSE_SYNC'
          ? `✕ 待挂拒签 ${fmtMinSec(b.remainingSec)}`
          : p.trajectoryState === 'UNDECIDED'
            ? `⏱ 待验签收 ${fmtMinSec(b.remainingSec)}`
            : p.trajectoryState === 'REFUSED_SHOWN'
              ? '✓ 轨迹已显示拒签'
              : '✓ 已正常签收',
        rightPill: `${b.id}`,
        carrier: b.carrier,
        trackingNo: p.trackingNo,
        title: p.model,
        purchaser: p.purchaser,
        cue: p.issueSummary,
        thumb: resolveProductThumb(store.data, { model: p.model }),
        batch: b,
        raw: p
      })
    }
  }
  for (const item of cc.value.eodItems || []) {
    const pending = item.decision === 'PENDING'
    list.push({
      uid: `eod:${item.id}`,
      kind: 'eod',
      filterKey: pending ? 'pending' : 'normal',
      lvl: pending ? 'amb' : 'grn',
      badge: pending ? '⏰ 17:00前定去留' : item.decision === 'KEEP_AND_SIGN' ? '✓ 定案：改签留仓' : '✓ 定案：退回发走',
      rightPill: item.id,
      carrier: item.carrier,
      trackingNo: item.trackingNo,
      title: item.model,
      purchaser: item.purchaser,
      cue: pending ? item.negotiationState : `定案于 ${item.decidedAt} · ${item.currentHoldLoc}`,
      thumb: resolveProductThumb(store.data, { model: item.model }),
      raw: item
    })
  }
  return list
})

function matchCard(c) {
  const kw = q.value.trim().toLowerCase()
  if (!kw) return true
  return `${c.trackingNo} ${c.title} ${c.carrier} ${c.purchaser} ${c.cue}`.toLowerCase().includes(kw)
}

const abnormalCards = computed(() => allCards.value.filter(c => c.filterKey !== 'normal'))
const closedCards = computed(() => allCards.value.filter(c => c.filterKey === 'normal'))

const shownAbnormal = computed(() => {
  if (flt.value === 'normal') return []
  return abnormalCards.value.filter(c => (flt.value === 'all' || c.filterKey === flt.value) && matchCard(c))
})

const shownClosed = computed(() => {
  if (flt.value === 'recall' || flt.value === 'pending') return []
  return closedCards.value.filter(matchCard)
})

const activeCard = computed(() => allCards.value.find(c => c.uid === activeUid.value) || null)

const drawerSteps = computed(() => {
  const c = activeCard.value
  if (!c) return []
  if (c.kind === 'recall') {
    const rc = c.raw
    return [
      { key: 'alert', label: '发10m拦截令', done: rc.wecomAlertSent, locked: false },
      { key: 'ack', label: '快递员回执', done: Boolean(rc.courierAckedAt), locked: false },
      { key: 'wh', label: '回仓解锁打款', done: Boolean(rc.backInWhConfirmed), locked: !rc.courierAckedAt && !rc.backInWhConfirmed }
    ]
  }
  if (c.kind === 'parcel') {
    const p = c.raw
    const done = p.trajectoryState === 'SIGNED_OK' || p.trajectoryState === 'REFUSED_SHOWN'
    return [
      { key: 'chk', label: '核对验货问题', done: drawerStep.value > 0 || done, locked: false },
      { key: 'sync', label: '推企微定轨迹', done, locked: false }
    ]
  }
  const done = c.raw.decision !== 'PENDING'
  return [
    { key: 'info', label: '核对暂存状态', done: drawerStep.value > 0 || done, locked: false },
    { key: 'dec', label: '17:00定去留', done, locked: false }
  ]
})

function openCardDrawer(c) {
  activeUid.value = c.uid
  if (c.kind === 'recall') {
    drawerStep.value = c.raw.courierAckedAt ? 2 : c.raw.wecomAlertSent ? 1 : 0
  } else {
    drawerStep.value = 0
  }
}

watch(() => store.routeParam, (v) => {
  if (!v) return
  const match = allCards.value.find(c => c.uid.includes(v))
  if (match) openCardDrawer(match)
}, { immediate: true })

function doSimulateCourierReply(rc) {
  simulateCourierWecomInterceptReply(rc)
  drawerStep.value = 2
}

function doConfirmBackInWh(rc) {
  confirmRecallBackInWarehouse(rc)
  if (rc.status === 'RECALLED_SAFE') activeUid.value = ''
}

function doSyncRefusal(batch, parcel) {
  syncParcelRefusalToWecom(batch, parcel)
  activeUid.value = ''
}

function doCompleteParcel(batch, parcel, asRefuse) {
  completeRemainingBatchParcel(batch, parcel, asRefuse)
  activeUid.value = ''
}

function doEodDecision(item, decision) {
  setEodParcelDecision(item, decision)
  if (pendingEodCount.value > 0) activeUid.value = ''
}

const quickMention = ref('@顺丰-王建军(138****5520)')
const quickMsg = ref('')
function sendCustomWecom() {
  if (!quickMsg.value.trim()) return notify('请输入要发送到企微快递群的内容', 'err')
  appendWecomFeed({
    dir: 'OUT_BOT',
    tag: '仓管人工协同',
    sender: `仓管 · ${currentUser.value.name}`,
    mention: quickMention.value,
    content: quickMsg.value.trim()
  })
  quickMsg.value = ''
  notify('已推送至企微快递群！', 'ok')
}

const newBatchModal = ref(false)
const batchForm = reactive({ preset: 'SF', count: 10 })
function submitNewBatch() {
  const map = {
    SF: { carrier: '顺丰速运', courierName: '王建军（顺丰龙华大浪驻点）', courierWechat: '@顺丰-王建军(138****5520)' },
    JD: { carrier: '京东快递', courierName: '陈海涛（京东大浪营业部）', courierWechat: '@京东-陈海涛(136****9012)' },
    YT: { carrier: '圆通速递', courierName: '刘强（圆通龙华网点）', courierWechat: '@圆通-刘强(159****3318)' }
  }
  const picked = map[batchForm.preset] || map.SF
  const created = createCourierArrivalBatch({ ...picked, parcelCount: batchForm.count })
  if (created) newBatchModal.value = false
}
</script>

<style scoped>
.wc-msg {
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 9px;
  padding: 9px 11px;
  display: grid;
  gap: 4px;
}
.wc-msg.in { background: #f2fbf6; border-color: #bfead3; }
.wc-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; }
.wc-bubble { font-size: 13px; line-height: 1.5; color: var(--ink); }
.wc-send { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
</style>
