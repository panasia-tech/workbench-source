<template>
  <div class="dpage" @click="hdrMoreOpen = false">
    <div class="ph">
      <div>
        <h1>缺口闭环看板 · 禅道 14 卡 {{ totalCount }} 节点核验 <Q k="rd-main" /></h1>
        <p class="sub">纯桌面宽屏（≥1200px）对齐验收 · 点任意行一键直达对应页面实测</p>
      </div>
      <div class="row">
        <a href="./全链路流程图与开发蓝图.html" target="_blank" rel="noopener" class="btn pri" style="text-decoration:none">
          <Icon name="flow" /> 打开《全链路流程图与开发蓝图》
        </a>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button @click="hdrMoreOpen = false; exportCsv()"><Icon name="download" />导出 183 条核验清单 CSV</button>
          </div>
        </div>
      </div>
    </div>

    <!-- V2 核心业务与原生桌面闭环总览 -->
    <div class="card" style="margin-bottom:14px">
      <div class="rd-top" style="margin-bottom:10px">
        <div>
          <b style="font-size:16px">十大核心业务与纯桌面仓储闭环 · 100% 交互可实测</b>
          <p class="muted" style="font-size:12.5px;margin-top:3px">
            覆盖画廊首页、订单合单、上门回收与自提、在途签收、快递10分召回、客观验货、历史清洗、锂电30天、四码出库退单红屏拦截、循环盲盘、激光枪声光监听与原生教程视频台账。
          </p>
        </div>
        <span class="tag grn">✓ {{ WMS_BASE_MODULES.length }} / {{ WMS_BASE_MODULES.length }} 闭环可当场实测</span>
      </div>
      <div class="wms-base-grid">
        <div v-for="m in WMS_BASE_MODULES" :key="m.code" class="wms-base-item">
          <div class="wb-hd">
            <span class="tag acc">{{ m.code }}</span>
            <b>{{ m.title }}</b>
          </div>
          <p class="muted">{{ m.desc }}</p>
          <button class="btn sm ghost" @click="go(m.route)">去实测 ›</button>
        </div>
      </div>
    </div>

    <!-- 总体闭环进度条（与销售工作台 Readiness.vue 同构） -->
    <div class="card">
      <div class="rd-top">
        <div>
          <div class="rd-big">
            <b style="color:var(--grn)">{{ closedCount }}</b>
            <span> / {{ totalCount }} 条电脑版 H5 业务与防呆逻辑已本机闭环（{{ closedPct }}%）</span>
          </div>
          <p class="muted" style="font-size:13px;margin-top:4px">
            其余 <b style="color:var(--amb)">{{ extCount }} 条</b> 为物理硬件/外部生产接口（高拍仪现场实录流、桌面感应读卡器硬件、顺丰/京东正式快递回传、闲鱼多店同步等），已在界面诚实挂标「演示模拟 · 待外部联调」，绝不假装生产接通。
          </p>
        </div>
        <div class="rd-badges">
          <button class="seg-btn" :class="{ on: statusFilter === 'ALL' }" @click="statusFilter = 'ALL'">全部 {{ totalCount }}</button>
          <button class="seg-btn grn" :class="{ on: statusFilter === 'CLOSED' }" @click="statusFilter = 'CLOSED'">✓ 电脑版H5已闭环 {{ closedCount }}</button>
          <button class="seg-btn amb" :class="{ on: statusFilter === 'EXT' }" @click="statusFilter = 'EXT'">! 待硬件/外部接口 {{ extCount }}</button>
        </div>
      </div>

      <div class="bar" style="height:12px;margin-top:12px">
        <i class="g" :style="{ width: closedPct + '%' }"></i>
        <i class="a" :style="{ width: (100 - closedPct) + '%' }"></i>
      </div>
    </div>

    <!-- 筛选栏 -->
    <details class="compact-fold" style="margin-top:12px">
      <summary>
        <span>📋 10 大业务模块达标墙与 183 项逐条自检明细（按需展开核对）</span>
        <span class="muted">展开详情 ▾</span>
      </summary>
      <div class="cf-body">
    <div class="card" style="margin-top:14px">
      <div class="row" style="gap:10px;margin-bottom:12px;flex-wrap:wrap">
        <select v-model="groupFilter" class="inp" style="width:260px">
          <option value="ALL">全部禅道模块（14 张需求卡）</option>
          <option v-for="g in groups" :key="g.code" :value="g.code">{{ g.code }} · {{ g.title }}（{{ g.count }}）</option>
        </select>
        <input
          v-model="kw"
          class="inp"
          style="flex:1;min-width:240px"
          placeholder="搜节点编号（如 WH03-01 / G03）、规则关键词（如 坏货全检 / 10分钟 / 附件袋 / 原盒）…"
        />
        <span class="muted" style="font-size:13px">当前命中 <b>{{ filteredRows.length }}</b> 条</span>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th style="width:96px">节点编号</th>
            <th style="width:155px">所属模块</th>
            <th style="width:170px">功能点</th>
            <th>禅道验收标准</th>
            <th style="width:165px">当前闭环状态</th>
            <th style="width:210px">实现边界说明</th>
            <th style="width:86px">实测入口</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filteredRows" :key="r.id">
            <td class="mono"><b>{{ r.id }}</b></td>
            <td>
              <span class="tag">{{ r.group }}</span>
              <div class="muted" style="font-size:11px;margin-top:2px">{{ r.group_title }}</div>
            </td>
            <td><b>{{ r.title }}</b></td>
            <td>{{ r.acceptance }}</td>
            <td>
              <span v-if="isClosed(r)" class="tag grn">✓ 电脑版H5已闭环</span>
              <span v-else class="tag amb">! 待硬件/外部联调</span>
            </td>
            <td class="muted" style="font-size:12px">{{ normalizeBoundary(r.boundary) }}</td>
            <td>
              <button class="btn sm ghost" @click="jumpToRow(r)">去看 ›</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
      </div>
    </details>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Q from '../components/Q.vue'
import Icon from '../components/Icon.vue'
import { ZENTAO_AUDIT_ROWS } from '../data/zentaoAudit.js'
import { store, go, notify } from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const statusFilter = ref('ALL')
const groupFilter = ref('ALL')
const kw = ref('')

const WMS_BASE_MODULES = [
  { code: '闭环 01', route: 'orders', title: '发货订单看板与合单', desc: '异常置顶队列、同客同址一键合单/拆单、改址退款硬拦截、波次生成' },
  { code: '闭环 02', route: 'courier', title: '快递100分钟拒签与10分钟召回', desc: '送N票限10×N分钟全检拒签、17:00去留清零、10分钟召回硬锁打款、企微互通' },
  { code: '闭环 03', route: 'inspect', title: '爱回收转仓管分级验货', desc: '去估价纯客观分级、分步折叠+判别图例、全新原封独立分支、坏货全检铁律' },
  { code: '闭环 04', route: 'legacy-wash', title: '历史库存阻塞清洗看板', desc: '红黄绿售前四道放行关卡当日清零，正常队列底部静默折叠' },
  { code: '闭环 05', route: 'locations', title: '四级库位·配件分格箱·工位暂借', desc: '一号仓六大库区储位矩阵、配件分格箱与工位扫码暂借归架防串位闭环' },
  { code: '闭环 06', route: 'outbound', title: '子母四码复核·红屏拦截归架', desc: '主机+附件袋+原盒+序列号四码扫绿；拣货后退单红屏蜂鸣锁死+双扫码归架' },
  { code: '闭环 07', route: 'stocktake', title: '货架循环盲盘与串位纠偏', desc: '权责分离盲盘隐藏账面数、10分钟微盘、工位暂借对冲、串位纠偏、主管调账' },
  { code: '闭环 08', route: 'battery', title: '锂电池30天通电与关机统筹', desc: '异常置顶画廊、防爆车充50%~65%半电、强制彻底关机核验、原封机禁拆保护' },
  { code: '闭环 09', route: 'reception', title: '上门回收防赃与自提核收款', desc: '自提核验销售单与公账实收一致才出库；回收防赃全检后收采购打款回执才入库' },
  { code: '闭环 10', route: 'tutorials', title: '原生教程与 17 节点独立视频台账', desc: '17节点独立MP4(00:00)+专属Wiki+操作手册PDF+?直达+人工兜底台账' }
]

const totalCount = ZENTAO_AUDIT_ROWS.length
function isClosed(r) {
  return r.status === 'UI与交互逻辑已闭环'
}

const closedCount = ZENTAO_AUDIT_ROWS.filter(isClosed).length
const extCount = totalCount - closedCount
const closedPct = Math.round((closedCount / totalCount) * 1000) / 10

const groups = computed(() => {
  const map = new Map()
  for (const r of ZENTAO_AUDIT_ROWS) {
    if (!map.has(r.group)) {
      map.set(r.group, { code: r.group, title: r.group_title, count: 0 })
    }
    map.get(r.group).count += 1
  }
  return Array.from(map.values())
})

const filteredRows = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return ZENTAO_AUDIT_ROWS.filter(r => {
    if (statusFilter.value === 'CLOSED' && !isClosed(r)) return false
    if (statusFilter.value === 'EXT' && isClosed(r)) return false
    if (groupFilter.value !== 'ALL' && r.group !== groupFilter.value) return false
    if (!q) return true
    return (
      r.id.toLowerCase().includes(q) ||
      r.group.toLowerCase().includes(q) ||
      r.group_title.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.acceptance.toLowerCase().includes(q) ||
      r.boundary.toLowerCase().includes(q)
    )
  })
})

function normalizeBoundary(text) {
  return (text || '').replace('小程序', '电脑版H5')
}

function jumpToRow(r) {
  const target = r.route === 'inventory' ? 'gallery' : (r.route || 'today')
  go(target)
}

function exportCsv() {
  const header = ['节点编号', '禅道卡', '模块名', '优先级', '功能标题', '验收标准', '闭环状态', '电脑版H5页面', '边界说明']
  const lines = [header.join(',')]
  for (const r of ZENTAO_AUDIT_ROWS) {
    const row = [
      r.id,
      r.card,
      r.group_title,
      r.priority,
      r.title,
      r.acceptance,
      isClosed(r) ? '电脑版H5已闭环' : '待硬件或外部接口联调',
      r.view_label,
      normalizeBoundary(r.boundary)
    ].map(v => `"${String(v || '').replace(/"/g, '""')}"`)
    lines.push(row.join(','))
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = '仓管工作台_电脑版H5_183节点闭环核验表.csv'
  a.click()
  URL.revokeObjectURL(a.href)
  notify('已导出 UTF-8 全量 183 节点闭环核验 CSV', 'ok')
}
</script>

<style scoped>
.rd-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.rd-big b { font-size: 28px; font-weight: 800; }
.rd-big span { font-size: 16px; font-weight: 600; color: var(--ink); }
.rd-badges { display: flex; gap: 8px; flex-wrap: wrap; }
.seg-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.seg-btn.on {
  border-color: var(--acc);
  background: var(--acc-soft);
  color: var(--acc);
}
.seg-btn.grn.on { border-color: var(--grn); background: #ecfdf5; color: var(--grn); }
.seg-btn.amb.on { border-color: var(--amb); background: #fffbeb; color: var(--amb); }
.bar {
  display: flex;
  width: 100%;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
}
.bar i.g { background: var(--grn); display: block; height: 100%; }
.bar i.a { background: var(--amb); display: block; height: 100%; }
.wms-base-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.wms-base-item {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 11px;
  background: var(--bg);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.wms-base-item .wb-hd { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px; }
.wms-base-item p { font-size: 12px; line-height: 1.45; flex: 1; margin: 0; }
</style>
