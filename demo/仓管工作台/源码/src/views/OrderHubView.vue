<template>
  <div class="gal">
    <header class="head">
      <div class="ttl">
        <h1>打单扫码发货<Q k="orders" /></h1>
        <p class="sum">
          <button class="big red" @click="flt = flt === 'EXCEPTION' ? 'ALL' : 'EXCEPTION'">
            <b>{{ exceptionOrders.length }}</b> 单异常待处理
          </button>
          <button class="big amb" @click="flt = flt === 'WAIT_SHIP' ? 'ALL' : 'WAIT_SHIP'">
            <b>{{ waitShipOrders.length }}</b> 单待发货
          </button>
          <button class="big grn" @click="flt = flt === 'SHIPPED' ? 'ALL' : 'SHIPPED'">
            <b>{{ doneOrders.length }}</b> 单已发货/关闭
          </button>
        </p>
      </div>

      <div class="tools">
        <div class="seg" role="navigation" aria-label="发货全流程切换">
          <button class="on" @click="go('orders')">① 待发订单与合单</button>
          <button @click="go('outbound')">② 扫码打包与退单拦截</button>
        </div>
        <label class="search">
          <Icon name="search" />
          <input v-model="kw" placeholder="搜收件人、地址、单号、商品、货号" />
        </label>
        <button v-if="readyWaveOrders.length" class="btn pri" :disabled="locked" @click="batchDispatchReady">
          <Icon name="truck" />就绪待发去打包（{{ readyWaveOrders.length }}）
        </button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button :disabled="locked" @click="hdrMoreOpen = false; manualOpen = true"><Icon name="inbound" />手工补录漏抓订单</button>
            <button @click="hdrMoreOpen = false; openHelp('orders')"><Icon name="help" />查看本页操作帮助</button>
          </div>
        </div>
        
      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="订单状态">
        <button :class="{ on: flt === 'ALL' }" @click="flt = 'ALL'">全部（异常置顶）</button>
        <button :class="{ on: flt === 'EXCEPTION' }" @click="flt = 'EXCEPTION'">
          <i class="dot red"></i>异常/拦截 <em>{{ exceptionOrders.length }}</em>
        </button>
        <button :class="{ on: flt === 'WAIT_SHIP' }" @click="flt = 'WAIT_SHIP'">
          <i class="dot amb"></i>待发货 <em>{{ waitShipOrders.length }}</em>
        </button>
        <button :class="{ on: flt === 'PACKING' }" @click="flt = 'PACKING'">
          <i class="dot acc"></i>打包中 <em>{{ packingOrders.length }}</em>
        </button>
        <button :class="{ on: flt === 'SHIPPED' }" @click="flt = 'SHIPPED'">
          <i class="dot grn"></i>已发货 <em>{{ doneOrders.length }}</em>
        </button>
      </div>

      <button
        v-for="grp in mergeGroups"
        :key="grp.key"
        class="btn sm"
        style="background:var(--amb-soft);color:var(--amb-ink);border-color:#f5d8bc"
        @click="openOrderDrawer(grp.orders[0])"
      >
        <Icon name="merge" />同址可合单：{{ grp.buyerName }}（{{ grp.orders.length }} 单）›
      </button>
    </div>

    <!-- 异常置顶区 -->
    <section v-if="shownExceptions.length" class="grp">
      <h2><i class="dot red"></i>异常 / 拦截待处理<em>{{ shownExceptions.length }}</em></h2>
      <div class="grid">
        <article
          v-for="ord in shownExceptions"
          :key="ord.id"
          class="gc"
          :class="cardLevel(ord)"
          tabindex="0"
          @click="openOrderDrawer(ord)"
          @keydown.enter="openOrderDrawer(ord)"
        >
          <div class="img">
            <img v-if="thumbOf(ord)" :src="thumbOf(ord)" :alt="ord.itemTitle" />
            <div v-else class="noimg"><b>{{ ord.carrier?.slice(0, 4) || '订单' }}</b><span>点击进入处理步骤</span></div>
            <span class="badge" :class="badgeOf(ord).cls">{{ badgeOf(ord).text }}</span>
            <span class="kind">{{ shortCarrier(ord.carrier) }}</span>
            <span v-if="ord.skuCode" class="srcb">#{{ ord.skuCode }} · {{ ord.locationCode || '待定' }}</span>
          </div>
          <div class="body">
            <h3>{{ ord.itemTitle }}</h3>
            <p class="sub mono">{{ ord.externalOrderNo }} · ¥{{ ord.amount }}</p>
            <div class="sd-addr" style="margin-top:8px">
              <b>{{ ord.buyerName }}</b> <span class="mono muted">{{ ord.buyerPhone }}</span>
              <div class="addr-line">{{ ord.receiverAddr }}</div>
            </div>
            <div class="why" :class="cardLevel(ord)">
              <span>{{ shortHint(ord) }} <b style="margin-left:4px">步入处理 ›</b></span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 待发货与打包中 -->
    <section v-if="shownActiveNormal.length" class="grp">
      <h2><i class="dot acc"></i>待发货 · 打包中<em>{{ shownActiveNormal.length }}</em></h2>
      <div class="grid">
        <article
          v-for="ord in shownActiveNormal"
          :key="ord.id"
          class="gc"
          :class="cardLevel(ord)"
          tabindex="0"
          @click="openOrderDrawer(ord)"
          @keydown.enter="openOrderDrawer(ord)"
        >
          <div class="img">
            <img v-if="thumbOf(ord)" :src="thumbOf(ord)" :alt="ord.itemTitle" />
            <div v-else class="noimg"><b>待发货</b><span>点击核对地址并去打包</span></div>
            <span class="badge" :class="badgeOf(ord).cls">{{ badgeOf(ord).text }}</span>
            <span class="kind">{{ shortCarrier(ord.carrier) }}</span>
            <span v-if="ord.skuCode" class="srcb">#{{ ord.skuCode }} · {{ ord.locationCode }}</span>
          </div>
          <div class="body">
            <h3>{{ ord.itemTitle }}</h3>
            <p class="sub mono">{{ ord.externalOrderNo }} · {{ ord.waveNo || '待组波次' }}</p>
            <div class="sd-addr" style="margin-top:8px">
              <b>{{ ord.buyerName }}</b> <span class="mono muted">{{ ord.buyerPhone }}</span>
              <div class="addr-line">{{ ord.receiverAddr }}</div>
            </div>
            <div class="why" :class="ord.aggState === 'MERGEABLE' ? 'amb' : 'grn'">
              <span>{{ shortHint(ord) }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 搜索直出或专门切到已发货时直接展示；默认全部视图下安静折叠在底部 -->
    <section v-if="(flt === 'SHIPPED' || kw.trim()) && shownDone.length" class="grp">
      <h2><i class="dot grn"></i>已发货 / 已关闭<em>{{ shownDone.length }}</em></h2>
      <div class="grid">
        <article
          v-for="ord in shownDone"
          :key="ord.id"
          class="gc grn"
          tabindex="0"
          @click="openOrderDrawer(ord)"
          @keydown.enter="openOrderDrawer(ord)"
        >
          <div class="img">
            <img v-if="thumbOf(ord)" :src="thumbOf(ord)" :alt="ord.itemTitle" />
            <div v-else class="noimg"><b>已完结</b></div>
            <span class="badge grn">{{ badgeOf(ord).text }}</span>
            <span class="kind">{{ shortCarrier(ord.carrier) }}</span>
          </div>
          <div class="body">
            <h3>{{ ord.itemTitle }}</h3>
            <p class="sub mono">{{ ord.externalOrderNo }}</p>
            <div class="sd-addr" style="margin-top:8px">
              <b>{{ ord.buyerName }}</b> <span class="mono muted">{{ ord.buyerPhone }}</span>
              <div class="addr-line">{{ ord.receiverAddr }}</div>
            </div>
            <div class="why grn"><span>{{ shortHint(ord) }}</span></div>
          </div>
        </article>
      </div>
    </section>

    <details v-else-if="flt === 'ALL' && !kw.trim() && shownDone.length" class="qfold">
      <summary>
        <span>✓ 已发货 / 已关闭正常队列（{{ shownDone.length }} 单）· 平时不用管，搜索或点击展开</span>
        <span class="tag grn">点击展开 ▾</span>
      </summary>
      <div class="qfold-body">
        <div class="grid">
          <article
            v-for="ord in shownDone"
            :key="ord.id"
            class="gc grn"
            tabindex="0"
            @click="openOrderDrawer(ord)"
            @keydown.enter="openOrderDrawer(ord)"
          >
            <div class="img">
              <img v-if="thumbOf(ord)" :src="thumbOf(ord)" :alt="ord.itemTitle" />
              <div v-else class="noimg"><b>已完结</b></div>
              <span class="badge grn">{{ badgeOf(ord).text }}</span>
              <span class="kind">{{ shortCarrier(ord.carrier) }}</span>
            </div>
            <div class="body">
              <h3>{{ ord.itemTitle }}</h3>
              <p class="sub mono">{{ ord.externalOrderNo }}</p>
              <div class="sd-addr" style="margin-top:8px">
                <b>{{ ord.buyerName }}</b> · <span class="mono">{{ ord.waybillNo || '已退款取消' }}</span>
                <div class="addr-line">{{ ord.receiverAddr }}</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </details>

    <div v-if="!shownExceptions.length && !shownActiveNormal.length && !shownDone.length" class="card" style="text-align:center;padding:54px 20px;margin-top:20px">
      <b style="font-size:18px;display:block;margin-bottom:6px">没有符合条件的订单</b>
      <p class="muted">{{ kw ? `换个关键词或清空「${kw}」再试` : '当前分类下暂时没有订单。' }}</p>
      <button v-if="kw || flt !== 'ALL'" class="btn" style="margin-top:12px" @click="kw = ''; flt = 'ALL'">清空筛选</button>
    </div>

    <!-- 点击订单卡后右侧分步抽屉 -->
    <StepDrawer
      :open="Boolean(activeOrder)"
      :title="activeOrder?.itemTitle || ''"
      :subtitle="activeOrder ? `${activeOrder.externalOrderNo} · ${activeOrder.shopName}` : ''"
      :badge="activeOrder ? badgeOf(activeOrder).text : ''"
      :badge-cls="activeOrder ? cardLevel(activeOrder) || 'acc' : 'acc'"
      :thumb="activeOrder ? thumbOf(activeOrder) : ''"
      :steps="drawerSteps"
      :active-step="drawerStep"
      @close="activeOrderId = ''"
      @step="drawerStep = $event"
    >
      <template v-if="activeOrder">
        <!-- 公共：收件人、电话与发货地址卡（每一步都清清楚楚可见或按步聚焦） -->
        <div v-if="drawerStep === 0" class="sd-card">
          <b>第 1 步 · 核对收件地址与商品</b>
          <div class="sd-addr">
            <div style="font-size:14px"><b>收件人：{{ activeOrder.buyerName }}</b>（{{ activeOrder.buyerPhone }}）</div>
            <div style="margin-top:4px;font-size:13.5px;color:var(--ink)"><b>收货地址：</b>{{ activeOrder.receiverAddr }}</div>
            <div class="muted" style="margin-top:4px">快递：{{ activeOrder.carrier }} · 实付 ¥{{ activeOrder.amount }}</div>
          </div>

          <div v-if="activeOrder.skuCode" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span class="tag dark mono">货号 #{{ activeOrder.skuCode }}</span>
            <span class="tag">库位 {{ activeOrder.locationCode || '待定' }}</span>
            <a class="btn sm ghost" @click="openItemDetail(activeOrder.skuCode)">查看实物档案 ›</a>
          </div>
          <div v-else class="why-box red">
            当前为同型号通卖单，尚未指定具体一物一码货号，请点下一步选定实物后锁库。
          </div>

          <div v-if="activeOrder.aggState === 'HOLD_INTERCEPT'" class="why-box red">
            <b>拦截原因：</b>{{ activeOrder.holdReason || '买家发起售前退款或修改了收货地址，严禁直接发出。' }}
          </div>

          <div v-if="activeOrder.aggState === 'MERGEABLE'" class="sd-card warn">
            <b>发现同买家同地址订单可合单省运费</b>
            <p class="muted" style="font-size:12.5px">同一收件人连续拍下多笔订单，可合为一个包裹打 1 张面单发货。</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <Lock :ok="true" reason="" kind="pri sm" @go="doMergeFromDrawer(activeOrder)">
                <Icon name="merge" />同址合单后去打包
              </Lock>
              <button class="btn sm" @click="keepSeparateFromDrawer(activeOrder)">不合单，独立发此单 ›</button>
            </div>
          </div>
        </div>

        <!-- 第 2 步：按订单当前状态聚焦执行动作 -->
        <div v-else-if="drawerStep === 1" class="sd-card" :class="cardLevel(activeOrder) === 'red' ? 'bad' : ''">
          <template v-if="activeOrder.aggState === 'HOLD_INTERCEPT'">
            <b>第 2 步 · 处理售后/改址拦截</b>
            <p class="muted" style="font-size:13px">{{ activeOrder.holdReason }}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button
                v-if="activeOrder.holdType === 'REFUND_APPLY'"
                class="btn bad"
                @click="doResolveIntercept(activeOrder, 'CANCEL_REFUND_RELEASE')"
              >确认退款取消 · 释放锁库实物</button>
              <template v-else>
                <button class="btn" @click="activeOrderId = ''; go('outbound')">去打包台核查退架 ›</button>
                <button class="btn pri" @click="doResolveIntercept(activeOrder, 'APPROVE_NEW_ADDR')">
                  销售已核对新址 · 放行待发
                </button>
              </template>
            </div>
          </template>

          <template v-else-if="activeOrder.aggState === 'CAPTURE_MISSED'">
            <b>第 2 步 · 补入待发队列并锁定实物</b>
            <p class="muted" style="font-size:13px">将此单并入待发并锁住货号 #{{ activeOrder.skuCode }}，防止重复卖给其他买家。</p>
            <Lock :ok="true" reason="" kind="pri" @go="doCaptureMissed(activeOrder)">
              补入待发并锁库 ›
            </Lock>
          </template>

          <template v-else-if="activeOrder.aggState === 'UNMATCHED_SKU'">
            <b>第 2 步 · 选定 1 台在库可售实物</b>
            <div style="display:grid;gap:8px">
              <label
                v-for="cand in candidateSkusForOrder(activeOrder)"
                :key="cand.code"
                class="pick-sku"
                :class="{ sel: pickedSkuCode === cand.code, dis: cand.zone !== '已复核可售' }"
              >
                <input
                  v-model="pickedSkuCode"
                  type="radio"
                  :value="cand.code"
                  :disabled="cand.zone !== '已复核可售'"
                />
                <div style="flex:1;min-width:0">
                  <b>#{{ cand.code }} · {{ cand.brand }} {{ cand.model }}</b>
                  <div class="muted" style="font-size:12px">库位 {{ cand.location }} · {{ cand.zone }} · {{ cand.conditionGrade || '已复核' }}</div>
                </div>
              </label>
            </div>
            <Lock
              :ok="Boolean(pickedSkuCode) && !locked"
              reason="请先点选 1 台「已复核可售」的实物"
              kind="pri"
              @go="doBindPhysicalSku(activeOrder)"
            >锁定该实物并进入下一步 ›</Lock>
          </template>

          <template v-else-if="activeOrder.aggState === 'READY_WAVE'">
            <b>第 2 步 · 下发打包台打印面单发货</b>
            <p class="muted" style="font-size:13px">
              实物 #{{ activeOrder.skuCode }}（库位 {{ activeOrder.locationCode }}）已锁单，收件地址已核对，下发到打包出库台按四码扫绿装盒。
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn pri" :disabled="locked" @click="doDispatchSingle(activeOrder)">下发打包出库 ›</button>
              <button v-if="activeOrder.isMergedMaster" class="btn" :disabled="locked" @click="doSplitMerged(activeOrder)">拆回独立单</button>
            </div>
          </template>

          <template v-else-if="activeOrder.aggState === 'IN_WAVE'">
            <b>第 2 步 · 已在打包出库台队列</b>
            <p class="muted" style="font-size:13px">批次 {{ activeOrder.waveNo }} · 运单 {{ activeOrder.waybillNo || '打面单取号' }}</p>
            <button class="btn pri" @click="jumpToOutbound(activeOrder)">去打包台四码扫绿发货 ›</button>
          </template>

          <template v-else>
            <b>订单已完结</b>
            <p class="muted" style="font-size:13px">
              {{ activeOrder.waybillNo ? `快递单号：${activeOrder.waybillNo}` : '该笔订单已关闭并释放库存。' }}
            </p>
            <button
              v-if="activeOrder.syncStatus === 'CALLBACK_FAILED'"
              class="btn bad"
              :disabled="locked"
              @click="retryOrderPlatformCallback(activeOrder)"
            >重试同步运单号</button>
          </template>
        </div>

        <!-- 第 3 步（如待选 SKU 绑完后衔接去打包） -->
        <div v-else class="sd-card ok">
          <b>第 3 步 · 下发打包出库</b>
          <p class="muted" style="font-size:13px">实物 #{{ activeOrder.skuCode }} 已锁定，可直接下发打包出库台扫四码发走。</p>
          <button class="btn pri" :disabled="locked" @click="doDispatchSingle(activeOrder)">下发并前往打包出库 ›</button>
        </div>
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
          <button class="btn sm" @click="activeOrderId = ''">完成关闭</button>
        </div>
      </template>
    </StepDrawer>

    <!-- 手工补录订单弹窗（保留防重校验） -->
    <div v-if="manualOpen" class="mask" @click.self="manualOpen = false">
      <div class="modal big" role="dialog" aria-label="手工补录发货订单">
        <h3>手工补录发货订单</h3>
        <p class="muted" style="font-size:13px">用于线下急单或临时补单。系统会检查外部单号不重复，防止重发。</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <label>订单号（必填，自动防重）<input v-model="manForm.externalOrderNo" placeholder="如 XY20261114099" /></label>
          <label>
            店铺
            <select v-model="manForm.shopCode">
              <option v-for="s in store.data.saleShops" :key="s.code" :value="s.code">{{ s.label }}</option>
            </select>
          </label>
          <label>收件人<input v-model="manForm.buyerName" placeholder="例如：张先生" /></label>
          <label>联系电话<input v-model="manForm.buyerPhone" placeholder="例如：136****8821" /></label>
        </div>
        <label>收货地址<input v-model="manForm.receiverAddr" placeholder="省市区街道门牌号" /></label>
        <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:10px">
          <label>金额（元）<input v-model="manForm.amount" type="number" /></label>
          <label>
            指定在库可售实物（选填）
            <select v-model="manForm.skuCode">
              <option value="">-- 暂不指定（建单后再选） --</option>
              <option v-for="s in saleableSkus" :key="s.code" :value="s.code">
                #{{ s.code }} · {{ s.brand }} {{ s.model }}（{{ s.location }}）
              </option>
            </select>
          </label>
        </div>
        <div class="mfoot">
          <button class="btn" @click="manualOpen = false">取消</button>
          <Lock
            :ok="Boolean(manForm.externalOrderNo.trim() && manForm.buyerName.trim() && manForm.receiverAddr.trim())"
            reason="请填写订单号、收件人与收货地址"
            @go="submitManual"
          >确认补录</Lock>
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
  go,
  openHelp,
  openItemDetail,
  captureMissedOrder,
  bindOrderToPhysicalSku,
  mergeSameBuyerOrders,
  splitMergedOrder,
  resolveInterceptOrder,
  createManualSalesOrder,
  dispatchPickingWave,
  retryOrderPlatformCallback
} from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const flt = ref('ALL')
const kw = ref('')
const manualOpen = ref(false)
const activeOrderId = ref(store.routeParam || '')
const drawerStep = ref(0)
const pickedSkuCode = ref('')
const locked = computed(() => false)

watch(() => store.routeParam, (v) => {
  if (v && (store.data.salesOrderPool || []).some(o => o.id === v)) {
    activeOrderId.value = v
    drawerStep.value = 0
  }
})

const visibleOrders = computed(() =>
  (store.data.salesOrderPool || []).filter(o => o.aggState !== 'MERGED_CHILD')
)

const isException = (o) =>
  ['CAPTURE_MISSED', 'UNMATCHED_SKU', 'HOLD_INTERCEPT'].includes(o.aggState) || o.syncStatus === 'CALLBACK_FAILED'
const isWaitShip = (o) => ['READY_WAVE', 'MERGEABLE'].includes(o.aggState)
const isPacking = (o) => o.aggState === 'IN_WAVE'
const isDone = (o) => (o.aggState === 'SHIPPED_SYNC' && o.syncStatus !== 'CALLBACK_FAILED') || o.aggState === 'CANCELLED'

const exceptionOrders = computed(() => visibleOrders.value.filter(isException))
const waitShipOrders = computed(() => visibleOrders.value.filter(isWaitShip))
const packingOrders = computed(() => visibleOrders.value.filter(isPacking))
const doneOrders = computed(() => visibleOrders.value.filter(isDone))
const readyWaveOrders = computed(() => visibleOrders.value.filter(o => o.aggState === 'READY_WAVE'))

const mergeGroups = computed(() => {
  const map = new Map()
  for (const o of visibleOrders.value) {
    if (o.aggState !== 'MERGEABLE' || !o.mergeGroupKey) continue
    if (!map.has(o.mergeGroupKey)) {
      map.set(o.mergeGroupKey, { key: o.mergeGroupKey, buyerName: o.buyerName, orders: [] })
    }
    map.get(o.mergeGroupKey).orders.push(o)
  }
  return [...map.values()].filter(g => g.orders.length >= 2)
})

function matchKw(o) {
  const q = kw.value.trim().toLowerCase()
  if (!q) return true
  return `${o.externalOrderNo} ${(o.subOrderNos || []).join(' ')} ${o.buyerName} ${o.buyerPhone} ${o.receiverAddr} ${o.itemTitle} ${o.skuCode} ${o.locationCode}`.toLowerCase().includes(q)
}

const shownExceptions = computed(() => {
  if (flt.value !== 'ALL' && flt.value !== 'EXCEPTION') return []
  return exceptionOrders.value.filter(matchKw)
})

const shownActiveNormal = computed(() => {
  let pool = []
  if (flt.value === 'ALL') pool = [...waitShipOrders.value, ...packingOrders.value]
  else if (flt.value === 'WAIT_SHIP') pool = waitShipOrders.value
  else if (flt.value === 'PACKING') pool = packingOrders.value
  return pool.filter(matchKw)
})

const shownDone = computed(() => {
  if (flt.value !== 'ALL' && flt.value !== 'SHIPPED') return []
  return doneOrders.value.filter(matchKw)
})

const activeOrder = computed(() => visibleOrders.value.find(o => o.id === activeOrderId.value) || null)

const drawerSteps = computed(() => {
  const o = activeOrder.value
  if (!o) return []
  if (o.aggState === 'UNMATCHED_SKU') {
    return [
      { key: 'addr', label: '核对地址与型号', done: drawerStep.value > 0, locked: false },
      { key: 'pick', label: '选定在库实物', done: Boolean(o.skuCode), locked: false },
      { key: 'ship', label: '下发打包出库', done: false, locked: !o.skuCode }
    ]
  }
  const secondLabel = o.aggState === 'HOLD_INTERCEPT'
    ? '处理拦截'
    : o.aggState === 'CAPTURE_MISSED'
      ? '补入待发'
      : o.aggState === 'IN_WAVE'
        ? '去打包出库'
        : isDone(o)
          ? '运单详情'
          : '下发打包'
  return [
    { key: 'addr', label: '核对地址', done: drawerStep.value > 0 || isDone(o), locked: false },
    { key: 'act', label: secondLabel, done: isDone(o), locked: false }
  ]
})

function openOrderDrawer(ord) {
  activeOrderId.value = ord.id
  drawerStep.value = 0
  pickedSkuCode.value = ord.id === 'ORD-261114-02' ? '513211540029' : ''
}

function thumbOf(ord) {
  return resolveProductThumb(store.data, { skuCode: ord.skuCode, spuCode: ord.spuCode, model: ord.itemTitle })
}

function shortCarrier(c) {
  if (!c) return '快递'
  return c.split('·')[0].trim()
}

function cardLevel(ord) {
  if (isException(ord)) return 'red'
  if (ord.aggState === 'MERGEABLE') return 'amb'
  if (isDone(ord)) return 'grn'
  return ''
}

function badgeOf(ord) {
  switch (ord.aggState) {
    case 'CAPTURE_MISSED': return { cls: 'red', text: '✕ 漏单待补入' }
    case 'UNMATCHED_SKU': return { cls: 'red', text: '✕ 待选实物货号' }
    case 'MERGEABLE': return { cls: 'amb', text: '! 同址可合单' }
    case 'READY_WAVE': return { cls: 'acc', text: '待打包发货' }
    case 'HOLD_INTERCEPT': return { cls: 'red', text: ord.holdType === 'REFUND_APPLY' ? '✕ 退款拦截' : '✕ 改址拦截' }
    case 'IN_WAVE': return { cls: 'dark', text: '打包中' }
    case 'SHIPPED_SYNC':
      return ord.syncStatus === 'CALLBACK_FAILED'
        ? { cls: 'red', text: '✕ 运单同步异常' }
        : { cls: 'grn', text: '✓ 已发货' }
    default: return { cls: 'grn', text: '已取消退款' }
  }
}

function shortHint(ord) {
  if (ord.aggState === 'HOLD_INTERCEPT') return ord.holdReason || '买家申请退款或改址，点开处理 ›'
  if (ord.aggState === 'UNMATCHED_SKU') return '尚未绑定一物一码，点开选货号 ›'
  if (ord.aggState === 'CAPTURE_MISSED') return '待补入发货队列并锁库，点开处理 ›'
  if (ord.syncStatus === 'CALLBACK_FAILED') return ord.syncError || '运单号待重传，点开重试 ›'
  if (ord.aggState === 'MERGEABLE') return '同买家同地址有 2 笔待发，可合单省运费 ›'
  if (ord.aggState === 'IN_WAVE') return `波次 ${ord.waveNo} · 运单 ${ord.waybillNo || '待打印'}`
  if (ord.aggState === 'READY_WAVE') return `已锁 #${ord.skuCode} · 点开下发打包 ›`
  return ord.waybillNo ? `运单 ${ord.waybillNo} · 已发出` : '已退款释放库存'
}

function candidateSkusForOrder(ord) {
  const all = store.data.skus || []
  const exact = all.filter(s => ord.spuCode && s.spuCode === ord.spuCode && s.zone !== '已出库在途')
  return exact.length ? exact : all.filter(s => s.zone === '已复核可售')
}

const saleableSkus = computed(() => (store.data.skus || []).filter(s => s.zone === '已复核可售'))

function doResolveIntercept(ord, mode) {
  resolveInterceptOrder(ord, mode)
  if (mode === 'CANCEL_REFUND_RELEASE') activeOrderId.value = ''
  else drawerStep.value = 0
}

function doCaptureMissed(ord) {
  captureMissedOrder(ord)
  if (ord.aggState === 'READY_WAVE') drawerStep.value = 1
}

function doBindPhysicalSku(ord) {
  if (bindOrderToPhysicalSku(ord, pickedSkuCode.value)) {
    drawerStep.value = 1
  }
}

function doMergeFromDrawer(ord) {
  mergeSameBuyerOrders(ord.mergeGroupKey)
  const master = (store.data.salesOrderPool || []).find(o => o.isMergedMaster && o.mergeGroupKey === ord.mergeGroupKey)
  if (master) {
    activeOrderId.value = master.id
    drawerStep.value = 1
  }
}

function keepSeparateFromDrawer(ord) {
  ord.aggState = 'READY_WAVE'
  drawerStep.value = 1
}

function doDispatchSingle(ord) {
  const waveNo = dispatchPickingWave([ord.id])
  if (waveNo) {
    jumpToOutbound(ord)
  }
}

function doSplitMerged(ord) {
  splitMergedOrder(ord)
  activeOrderId.value = ''
}

function batchDispatchReady() {
  const waveNo = dispatchPickingWave(readyWaveOrders.value.map(o => o.id))
  if (waveNo) go('outbound')
}

function jumpToOutbound(ord) {
  activeOrderId.value = ''
  const ob = (store.data.outbounds || []).find(x => x.orderNo === ord.externalOrderNo)
  go('outbound', ob ? ob.id : '')
}

const manForm = reactive({
  externalOrderNo: 'XY20261114095',
  shopCode: 'SHOP-05',
  buyerName: '刘先生',
  buyerPhone: '136****9022',
  receiverAddr: '广东省深圳市福田区华强北路赛格科技园2栋',
  amount: 580,
  spuCode: 'SPU-PHL-27M2N5500',
  skuCode: ''
})

function submitManual() {
  if (createManualSalesOrder(manForm)) {
    manualOpen.value = false
    manForm.externalOrderNo = 'XY202611140' + Math.floor(96 + Math.random() * 90)
  }
}
</script>

<style scoped>
.addr-line {
  margin-top: 2px;
  color: var(--ink2);
  font-size: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pick-sku {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--panel);
  cursor: pointer;
}
.pick-sku.sel {
  border-color: var(--acc);
  background: var(--acc-soft);
}
.pick-sku.dis {
  opacity: .55;
  cursor: not-allowed;
}
</style>
