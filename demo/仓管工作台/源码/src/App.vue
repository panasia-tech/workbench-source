<template>
  <div class="shell" @click="closePop">
    <!-- 左侧 222px 固定桌面导航栏（完整 ERP 多分组侧栏，纯电脑版 Web H5） -->
    <nav class="dock" aria-label="仓管工作台主导航">
      <button class="brand" @click="go('inspect')">
        <span><Icon name="box" /></span>仓管工作台
      </button>

      <div v-for="g in visibleNavGroups" :key="g.label" class="navgroup">
        <p>{{ g.label }}</p>
        <button
          v-for="item in g.items"
          :key="item.key"
          class="di"
          :class="{ on: activeKey === item.key }"
          :aria-current="activeKey === item.key ? 'page' : undefined"
          @click="go(item.key)"
        >
          <Icon :name="item.icon" />
          <span class="lb">{{ item.label }}</span>
          <i v-if="badgeOf(item.key)" class="n" :class="badgeOf(item.key).cls">{{ badgeOf(item.key).text }}</i>
        </button>
      </div>
    </nav>

    <!-- 右侧桌面工作区 -->
    <div class="workspace">
      <header class="topbar">
        <div class="trail">
          <span>{{ currentGroupLabel }}</span>
          <span class="slash">/</span>
          <b>{{ currentPageLabel }}</b>
          <span v-if="store.route === 'item' && store.routeParam" class="tag" style="margin-left:6px">#{{ store.routeParam }}</span>
          <Q k="common-overview" title="公司共用开场：实物链+虚拟链与五台交接（00:00 起播）" />
        </div>

        <div class="toptools" @click.stop>
          <span class="mode" :title="store.backendOnline ? '本机数据保存已连线，操作实时写入' : '纯单机预览模式'">
            <i class="dot" :class="store.backendOnline ? 'grn' : 'amb'"></i>
            {{ store.backendOnline ? '本机联机' : '单机演示' }}
          </span>

          <button
            class="skin-btn icon-only"
            @click="toggleSkin"
            :aria-label="store.skin === 'dark' ? '切换浅色' : '切换深色'"
            :title="store.skin === 'dark' ? '切换浅色' : '切换深色'"
          >
            <Icon :name="store.skin === 'dark' ? 'sun' : 'moon'" />
          </button>

          <button class="topsearch" @click="openFinder" aria-label="找功能">
            <Icon name="search" />
            <span>找功能</span>
            <kbd>{{ shortcutLabel }}</kbd>
          </button>

          <div class="pop-anchor">
            <button
              class="tbtn"
              :aria-expanded="toolsOpen"
              title="字号、教程、说明书与系统工具"
              @click="menuOpen = false; toolsOpen = !toolsOpen"
            >
              <Icon name="settings" />
              <span>工具</span>
            </button>
            <div v-if="toolsOpen" class="pop" role="menu">
              <p>外观与快捷工具</p>
              <button class="di" @click="toggleFontBig">
                <span>🔤</span>
                <span>{{ fontBig ? '切回标准字号' : '放大界面字号' }}</span>
              </button>
              <button class="di" @click="navFromMenu('tutorials')">
                <Icon name="play" />
                <span>视频教程台账（17 节短片）</span>
              </button>
              <button class="di" @click="navFromMenu('manual')">
                <Icon name="book" />
                <span>操作说明书与业务词典</span>
              </button>
              <a
                class="di"
                href="./全链路流程图与开发蓝图.html"
                target="_blank"
                rel="noopener"
                @click="toolsOpen = false"
              >
                <Icon name="flow" />
                <span>全链路流程图（外链）</span>
              </a>
              <p>演示数据复位</p>
              <button class="di" @click="handleResetDemo">
                <Icon name="refresh" />
                <span>恢复初始演示数据</span>
              </button>
            </div>
          </div>

          <div class="pop-anchor">
            <button
              class="account"
              :aria-expanded="menuOpen"
              @click="toolsOpen = false; menuOpen = !menuOpen"
            >
              <span class="av">{{ currentUser.avatar || currentUser.name.slice(0, 1) }}</span>
              <span>{{ currentUser.name }}</span>
            </button>
            <div v-if="menuOpen" class="pop" role="menu">
              <button class="di" @click="navFromMenu('me')">
                <Icon name="people" />
                <span>我的（岗位权限与操作记录）</span>
              </button>
              <p>切换员工/管理视角</p>
              <button
                v-for="acc in ACCOUNTS"
                :key="acc.id"
                class="di"
                :class="{ on: currentUser.id === acc.id }"
                @click="pickAccount(acc.id)"
              >
                <span class="av" style="width:22px;height:22px;font-size:11px">{{ acc.avatar || acc.name.slice(0, 1) }}</span>
                <span>{{ acc.name }} · {{ acc.roleLabel }}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main ref="mainEl" class="main">
        <TodayView v-if="store.route === 'today'" />
        <SupervisorHubView v-else-if="store.route === 'supervisor'" />
        <BossCockpitView v-else-if="store.route === 'boss'" />
        <OrderHubView v-else-if="store.route === 'orders'" />
        <WalkinReceptionView v-else-if="store.route === 'reception'" />
        <InboundAsnView v-else-if="store.route === 'asn'" />
        <CourierCoordView v-else-if="store.route === 'courier'" />
        <InspectView v-else-if="store.route === 'inspect'" />
        <OutboundView v-else-if="store.route === 'outbound'" />
        <LocationsView v-else-if="store.route === 'locations'" />
        <WmsLedgerView v-else-if="store.route === 'ledger'" />
        <LegacyWashGalleryView v-else-if="store.route === 'legacy-wash'" />
        <BatteryCareView v-else-if="store.route === 'battery'" />
        <GalleryView v-else-if="store.route === 'gallery'" />
        <ItemDetailView v-else-if="store.route === 'item'" :code="store.routeParam" />
        <AuxView v-else-if="store.route === 'aux'" />
        <StocktakeView v-else-if="store.route === 'stocktake'" />
        <AnomalyView v-else-if="store.route === 'anomaly'" />
        <MediaSliceView v-else-if="store.route === 'media'" />
        <StandardsView v-else-if="store.route === 'standards'" />
        <ReadinessView v-else-if="store.route === 'readiness'" />
        <TutorialLedgerView v-else-if="store.route === 'tutorials'" />
        <LearnView v-else-if="store.route === 'learn'" />
        <ManualView v-else-if="store.route === 'manual'" />
        <MeView v-else-if="store.route === 'me'" />
        <InspectView v-else />
      </main>
    </div>

    <!-- ⌘K 全局找功能、搜订单、搜库位、搜在库单件弹窗 -->
    <dialog ref="finderEl" class="finder" @close="store.finderOpen = false" @click.self="closeFinder">
      <div class="finder-inner">
        <div class="finder-head">
          <b>找功能 / 搜订单号 / 搜库位 / 搜单件货号</b>
          <button class="btn sm" @click="closeFinder">关闭</button>
        </div>
        <label class="finder-input">
          <Icon name="search" />
          <input
            ref="finderInputEl"
            v-model="finderQuery"
            placeholder="输入订单号（XY2026）、库位（A-02）、运单（SF142）、货号（5132）或功能词（爱回收 / 历史清洗 / 盲盘）…"
            aria-label="搜索功能、订单、库位或单件"
            @keydown.enter="onFinderEnter"
          />
        </label>

        <div v-if="matchedOrders.length" class="navgroup">
          <p>匹配到的发货订单</p>
          <button
            v-for="o in matchedOrders"
            :key="o.id"
            class="di"
            @click="openRouteFromFinder('orders', o.id)"
          >
            <Icon name="inbox" />
            <span><b>{{ o.externalOrderNo }}</b> · {{ o.buyerName }} · {{ o.itemTitle }}</span>
          </button>
        </div>

        <div v-if="matchedBins.length" class="navgroup">
          <p>匹配到的货架库位格口（直达库位储位矩阵）</p>
          <button
            v-for="b in matchedBins"
            :key="b.code"
            class="di"
            @click="openRouteFromFinder('locations', b.code)"
          >
            <Icon name="pin" />
            <span><b>{{ b.code }}</b> · {{ b.fullCode }} · {{ b.zoneName }}</span>
          </button>
        </div>

        <div v-if="matchedSkus.length" class="navgroup">
          <p>匹配到的在库单件实物（回车直达详情）</p>
          <button
            v-for="s in matchedSkus"
            :key="s.code"
            class="di"
            @click="openSkuFromFinder(s.code)"
          >
            <Icon name="box" />
            <span><b>#{{ s.code }}</b> · {{ s.brand }} {{ s.model }}（{{ s.location }}）</span>
          </button>
        </div>

        <div v-for="g in filteredNavGroups" :key="g.label" class="navgroup">
          <p>{{ g.label }}</p>
          <button
            v-for="d in g.items"
            :key="d.key"
            class="di"
            :class="{ on: activeKey === d.key }"
            @click="navFromMenu(d.key)"
          >
            <Icon :name="d.icon" />
            <span>{{ d.label }}</span>
          </button>
        </div>

        <p v-if="!filteredNavGroups.length && !matchedSkus.length && !matchedOrders.length && !matchedBins.length" class="finder-empty">
          没有找到匹配项。试试「历史清洗」「盲盘」「爱回收」「合单」「波次」或单件货号。
        </p>
      </div>
    </dialog>

    <!-- 全局激光扫码声光反馈横条、帮助抽屉、演练沙盒、聚光灯导览与轻提示 -->
    <HelpDrawer />
    <LaserScanBar />
    <VideoModal />
    <PracticeModal />
    <Tour />
    <div v-if="store.toast" class="toast" :class="store.toast.type">{{ store.toast.msg }}</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import Icon from './components/Icon.vue'
import Q from './components/Q.vue'
import HelpDrawer from './components/HelpDrawer.vue'
import LaserScanBar from './components/LaserScanBar.vue'
import VideoModal from './components/VideoModal.vue'
import PracticeModal from './components/PracticeModal.vue'
import Tour from './components/Tour.vue'
import { installGlobalWedgeScanner } from './utils/scannerAudio.js'

import TodayView from './views/TodayView.vue'
import SupervisorHubView from './views/SupervisorHubView.vue'
import BossCockpitView from './views/BossCockpitView.vue'
import OrderHubView from './views/OrderHubView.vue'
import WalkinReceptionView from './views/WalkinReceptionView.vue'
import InboundAsnView from './views/InboundAsnView.vue'
import CourierCoordView from './views/CourierCoordView.vue'
import InspectView from './views/InspectView.vue'
import OutboundView from './views/OutboundView.vue'
import LocationsView from './views/LocationsView.vue'
import WmsLedgerView from './views/WmsLedgerView.vue'
import LegacyWashGalleryView from './views/LegacyWashGalleryView.vue'
import BatteryCareView from './views/BatteryCareView.vue'
import GalleryView from './views/GalleryView.vue'
import ItemDetailView from './views/ItemDetailView.vue'
import AuxView from './views/AuxView.vue'
import StocktakeView from './views/StocktakeView.vue'
import AnomalyView from './views/AnomalyView.vue'
import MediaSliceView from './views/MediaSliceView.vue'
import StandardsView from './views/StandardsView.vue'
import ReadinessView from './views/ReadinessView.vue'
import TutorialLedgerView from './views/TutorialLedgerView.vue'
import LearnView from './views/LearnView.vue'
import ManualView from './views/ManualView.vue'
import MeView from './views/MeView.vue'

import {
  store, currentUser, ACCOUNTS, skuLevel, skuPreSalesGates, skuBatteryStatus,
  go, openItemDetail, switchAccount, resetDemoData, toggleSkin
} from './store/warehouseStore.js'

const NAV_GROUPS = [
  {
    label: '收发核心作业',
    items: [
      { key: 'inspect', label: '收货验货入库', icon: 'scan', kw: '收货 验货 入库 爱回收 步入式 成色 凭证 签收 赋码 上架' },
      { key: 'orders', label: '打单扫码发货', icon: 'truck', kw: '发货 订单 打单 合单 波次 打包 改址 拦截 出库' },
      { key: 'reception', label: '上门回收与自提', icon: 'people', kw: '上门 回收 线下 接待 自提 备货 收款 防赃 实名' },
      { key: 'courier', label: '快递异常与召回', icon: 'chat', kw: '快递 顺丰 京东 100分钟 10票 拒签 议价 17:00 去留 10分钟 站点 召回 企微 微信群' },
      { key: 'outbound', label: '波次复核与退单', icon: 'inbox', kw: '波次 路径拣货 子母四码 热敏面单 包材扣减 紧急拦截归架 自提 退回' },
      { key: 'asn', label: '到货签收与无主件', icon: 'inbound', kw: '采购在途 到货单 快递签收 手机尾号 无主包裹 标准型号 匹配 打标 扫码上架' }
    ]
  },
  {
    label: '在库画廊与总账',
    items: [
      { key: 'gallery', label: '库存实物画廊', icon: 'grid', kw: '在库 画廊 红黄绿 库龄 滞销 单件详情' },
      { key: 'today', label: '今天（待办总览）', icon: 'today', kw: '待办 派工 协同 7态 验收' },
      { key: 'locations', label: '货架库位管理', icon: 'pin', kw: '四级库位 储位矩阵 配件分格箱 工位暂借 归架 移库 条码' },
      { key: 'ledger', label: '库存总账与流水', icon: 'ledger', kw: '标准型号汇总 一台一码 修改货号 出入库流水 移库台账 包材耗材 导出' },
      { key: 'legacy-wash', label: '历史库存清洗', icon: 'spark', kw: '历史存量 400票 阻塞 当日清零 缺视频 缺实拍 缺全检 红黄绿 售前关卡' },
      { key: 'battery', label: '锂电养护', icon: 'battery', kw: '锂电池 30天 通电 补电 半电 保持关机 彻底关机 防饿死 鼓包 原封防拆' },
      { key: 'aux', label: '附属与原盒', icon: 'box', kw: '原盒 彩盒 赠品 附件袋 老系统 历史转入' },
      { key: 'stocktake', label: '盲盘与批次盘点', icon: 'layers', kw: '盲盘 循环微盘 串位纠偏 工位暂借豁免 桌面读卡器 调账' }
    ]
  },
  {
    label: '品控与标准',
    items: [
      { key: 'anomaly', label: '异常双轨', icon: 'alert', kw: '10分钟 拒签 退货 退款 议价 留货 反悔锁' },
      { key: 'media', label: '补图与切片', icon: 'camera', kw: '实拍图 库位图 10秒 显示器 壁纸 切片 多账号' },
      { key: 'standards', label: '验货标准库', icon: 'book', kw: '模板 爱回收 1042 超集 原封分支 升版 防串版' },
      { key: 'readiness', label: '缺口闭环看板', icon: 'skill', kw: '禅道 183 闭环 CSV 自检 验收 流程图' }
    ]
  },
  {
    label: '教程与帮助',
    items: [
      { key: 'tutorials', label: '教程与视频台账', icon: 'play', kw: '原生台账 独立视频 00:00 Skill 人工兜底 钉钉Wiki 员工手册PDF' },
      { key: 'learn', label: '沙盒练习（选修）', icon: 'learn', kw: '新人 沙盒 演练 练习 视频' },
      { key: 'manual', label: '说明书与词典', icon: 'help', kw: '模块操作指南 大白话词典 制度目录 防呆规则' }
    ]
  }
]

const BOSS_NAV_GROUPS = [
  {
    label: '老板经营与风控舱',
    items: [
      { key: 'boss', label: '库存资金与风控舱', icon: 'chart', kw: '老板 货值 资金 资损 滞销 归因' },
      { key: 'courier', label: '快递异常与召回', icon: 'chat', kw: '快递 10分钟 召回 企微' },
      { key: 'battery', label: '锂电养护', icon: 'battery', kw: '锂电 30天 通电 关机' },
      { key: 'legacy-wash', label: '历史库存清洗', icon: 'spark', kw: '历史阻塞 卖不了 清零' },
      { key: 'ledger', label: '库存总账与流水', icon: 'ledger', kw: '总账 流水 CSV' },
      { key: 'tutorials', label: '教程与视频台账', icon: 'play', kw: '原生台账 视频覆盖 Skill 缺口' },
      { key: 'readiness', label: '缺口闭环看板', icon: 'skill', kw: '183 闭环 验收' }
    ]
  }
]

const visibleNavGroups = computed(() => {
  if (currentUser.value.role === 'BOSS') return BOSS_NAV_GROUPS
  return NAV_GROUPS
})

const EXTRA_PAGES = [
  { key: 'boss', group: '管理视角', label: '老板库存资金与风控舱', icon: 'chart', kw: '老板 资金 资损 滞销 锂电' },
  { key: 'supervisor', group: '管理视角', label: '主管督战工作台', icon: 'shield', kw: '主管 督战 死线 负载' },
  { key: 'me', group: '账号', label: '我的（权限与审计）', icon: 'people', kw: '字号 角色 联机 日志 审计' }
]

const menuOpen = ref(false)
const toolsOpen = ref(false)
const fontBig = ref(typeof document !== 'undefined' && document.documentElement.classList.contains('font-big'))
function toggleFontBig() {
  fontBig.value = !fontBig.value
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('font-big', fontBig.value)
  toolsOpen.value = false
}
const mainEl = ref(null)
const finderEl = ref(null)
const finderInputEl = ref(null)
const finderQuery = ref('')

const shortcutLabel = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl+K'

const activeKey = computed(() => (store.route === 'item' ? 'gallery' : store.route))

const currentGroupLabel = computed(() => {
  if (store.route === 'item') return '在库画廊与总账'
  for (const g of NAV_GROUPS) {
    if (g.items.some(i => i.key === store.route)) return g.label
  }
  return '账号'
})

const currentPageLabel = computed(() => {
  if (store.route === 'item') return '单件实物详情'
  for (const g of NAV_GROUPS) {
    const hit = g.items.find(i => i.key === store.route)
    if (hit) return hit.label
  }
  const ex = EXTRA_PAGES.find(i => i.key === store.route)
  return ex ? ex.label : '收货验货入库'
})

function badgeOf(key) {
  const d = store.data || {}
  if (key === 'today') {
    const redTasks = (d.tasks || []).filter(t => t.status !== '已验收' && t.urgency === 'red').length
    return redTasks ? { text: String(redTasks), cls: '' } : null
  }
  if (key === 'orders') {
    const pool = (d.salesOrderPool || []).filter(o => o.aggState !== 'MERGED_CHILD')
    const urgent = pool.filter(o =>
      ['CAPTURE_MISSED', 'UNMATCHED_SKU', 'HOLD_INTERCEPT'].includes(o.aggState) ||
      Boolean(o.syncError)
    ).length
    if (urgent) return { text: String(urgent), cls: '' }
    const mergeN = pool.filter(o => o.aggState === 'MERGEABLE').length
    return mergeN ? { text: String(mergeN), cls: 'amb' } : null
  }
  if (key === 'reception') {
    const pN = (d.pickups || []).filter(p => !(p.released || p.status === 'RELEASED')).length
    const wN = (d.walkinRecycles || []).filter(w => w.status !== 'STOCKED' && w.status !== 'CANCELLED_RETURNED').length
    const tot = pN + wN
    return tot ? { text: String(tot), cls: 'amb' } : null
  }
  if (key === 'asn') {
    const asns = d.inboundAsns || []
    const unclaimed = asns.filter(a => a.status === 'UNCLAIMED_HOLD').length
    const todo = asns.filter(a => ['IN_TRANSIT', 'INSPECTED_WAIT_PUTAWAY', 'UNCLAIMED_HOLD'].includes(a.status)).length
    if (!todo) return null
    return { text: String(todo), cls: unclaimed ? '' : 'amb' }
  }
  if (key === 'courier') {
    const cc = d.courierCoord || {}
    const recallN = (cc.urgentRecalls || []).filter(r => r.status !== 'RECALLED_SAFE').length
    const eodN = (cc.eodItems || []).filter(i => i.decision === 'PENDING').length
    if (recallN) return { text: String(recallN + eodN), cls: '' }
    return eodN ? { text: String(eodN), cls: 'amb' } : null
  }
  if (key === 'inspect') {
    const n = (d.inspections || []).filter(x => !x.submitted).length
    return n ? { text: String(n), cls: '' } : null
  }
  if (key === 'outbound') {
    const shipN = (d.outbounds || []).filter(o => o.status !== 'SHIPPED' && o.status !== 'RETURNED_TO_SHELF').length
    const retN = (d.returns || []).filter(r => !r.recheckDone).length
    const tot = shipN + retN
    return tot ? { text: String(tot), cls: '' } : null
  }
  if (key === 'legacy-wash') {
    const redWash = (d.skus || []).filter(s => skuPreSalesGates(s).lvl === 'red').length
    const ambWash = (d.skus || []).filter(s => skuPreSalesGates(s).lvl === 'amb').length
    if (redWash) return { text: String(redWash), cls: '' }
    return ambWash ? { text: String(ambWash), cls: 'amb' } : null
  }
  if (key === 'battery') {
    const redBat = (d.skus || []).filter(s => {
      const st = skuBatteryStatus(s)
      return st.applicable && !st.isSealed && st.lvl === 'red'
    }).length
    const ambBat = (d.skus || []).filter(s => {
      const st = skuBatteryStatus(s)
      return st.applicable && st.lvl === 'amb'
    }).length
    if (redBat) return { text: String(redBat), cls: '' }
    return ambBat ? { text: String(ambBat), cls: 'amb' } : null
  }
  if (key === 'ledger') {
    const unmapped = (d.skus || []).filter(s => !s.spuCode).length
    const lowPack = (d.packingMaterials || []).filter(p => p.stock <= p.warnBelow).length
    const tot = unmapped + lowPack
    return tot ? { text: String(tot), cls: 'amb' } : null
  }
  if (key === 'gallery') {
    const redSku = (d.skus || []).filter(s => skuLevel(s) === 'red').length
    return redSku ? { text: String(redSku), cls: '' } : null
  }
  if (key === 'anomaly') {
    const n = (d.anomalies || []).filter(a => a.type === 'GOODS_DIFF' && a.isolationLocked).length
    return n ? { text: String(n), cls: '' } : null
  }
  if (key === 'media') {
    const n = (d.mediaTasks || []).filter(m => !m.done).length
    return n ? { text: String(n), cls: 'amb' } : null
  }
  if (key === 'stocktake') {
    const openBlind = (d.blindCycleSessions || []).filter(s => s.phase !== 'CLOSED').length
    const openRfid = d.stocktake && !d.stocktake.ledgerWrittenBack ? 1 : 0
    const tot = openBlind + openRfid
    return tot ? { text: String(tot), cls: 'amb' } : null
  }
  return null
}

function syncFromHash() {
  const raw = (location.hash || '#/inspect').replace(/^#\/?/, '')
  const [seg1, ...rest] = raw.split('/')
  let r = seg1 || 'inspect'
  if (r === 'inventory') r = 'gallery'
  const param = rest.length ? decodeURIComponent(rest.join('/')) : (r === 'gallery' ? 'all' : '')
  store.route = r
  store.routeParam = param
  store.helpKey = ''
  store.videoModal = null
  menuOpen.value = false
  toolsOpen.value = false
  if (mainEl.value) mainEl.value.scrollTop = 0
}

function closePop() {
  menuOpen.value = false
  toolsOpen.value = false
}

function navFromMenu(key) {
  menuOpen.value = false
  toolsOpen.value = false
  closeFinder()
  go(key)
}

function pickAccount(id) {
  menuOpen.value = false
  switchAccount(id)
}

function handleResetDemo() {
  menuOpen.value = false
  toolsOpen.value = false
  resetDemoData()
}

function openFinder() {
  finderQuery.value = ''
  store.finderOpen = true
  if (finderEl.value && !finderEl.value.open) {
    finderEl.value.showModal()
  }
  nextTick(() => finderInputEl.value && finderInputEl.value.focus())
}

function closeFinder() {
  store.finderOpen = false
  if (finderEl.value && finderEl.value.open) {
    finderEl.value.close()
  }
}

const filteredNavGroups = computed(() => {
  const q = finderQuery.value.trim().toLowerCase()
  const base = [
    ...NAV_GROUPS,
    { label: '账号与设置', items: EXTRA_PAGES }
  ]
  if (!q) return base
  return base
    .map(g => ({
      label: g.label,
      items: g.items.filter(i => i.label.toLowerCase().includes(q) || (i.kw || '').toLowerCase().includes(q) || i.key.includes(q))
    }))
    .filter(g => g.items.length > 0)
})

const matchedOrders = computed(() => {
  const q = finderQuery.value.trim().toLowerCase()
  if (!q) return []
  return (store.data.salesOrderPool || []).filter(o =>
    o.aggState !== 'MERGED_CHILD' && (
      (o.externalOrderNo || '').toLowerCase().includes(q) ||
      (o.buyerName || '').toLowerCase().includes(q) ||
      (o.itemTitle || '').toLowerCase().includes(q)
    )
  ).slice(0, 4)
})

const matchedBins = computed(() => {
  const q = finderQuery.value.trim().toLowerCase()
  if (!q) return []
  return (store.data.locations || []).filter(b =>
    b.code.toLowerCase().includes(q) ||
    (b.fullCode || '').toLowerCase().includes(q) ||
    (b.zoneName || '').toLowerCase().includes(q)
  ).slice(0, 4)
})

const matchedSkus = computed(() => {
  const q = finderQuery.value.trim().toLowerCase()
  if (!q) return []
  return (store.data.skus || []).filter(s =>
    s.code.toLowerCase().includes(q) ||
    s.model.toLowerCase().includes(q) ||
    s.brand.toLowerCase().includes(q) ||
    s.location.toLowerCase().includes(q)
  ).slice(0, 5)
})

function openSkuFromFinder(code) {
  closeFinder()
  openItemDetail(code)
}

function openRouteFromFinder(routeKey, param = '') {
  closeFinder()
  go(routeKey, param)
}

function onFinderEnter() {
  if (matchedOrders.value.length) {
    openRouteFromFinder('orders', matchedOrders.value[0].id)
    return
  }
  if (matchedBins.value.length) {
    openRouteFromFinder('locations', matchedBins.value[0].code)
    return
  }
  if (matchedSkus.value.length) {
    openSkuFromFinder(matchedSkus.value[0].code)
    return
  }
  if (filteredNavGroups.value.length && filteredNavGroups.value[0].items.length) {
    navFromMenu(filteredNavGroups.value[0].items[0].key)
  }
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (finderEl.value && finderEl.value.open) closeFinder()
    else openFinder()
  }
}

watch(() => store.route + ':' + store.routeParam, () => {
  if (mainEl.value) mainEl.value.scrollTop = 0
})

onMounted(() => {
  installGlobalWedgeScanner()
  syncFromHash()
  window.addEventListener('hashchange', syncFromHash)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('click', closePop)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncFromHash)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('click', closePop)
})
</script>
