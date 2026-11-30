<template>
  <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col overflow-hidden' : 'task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden'">
    <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col' : 'task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col'">
      <n-card
        size="small"
        :segmented="!embedded"
        :bordered="!embedded"
        :class="embedded ? 'w-full min-w-0 flex-1 min-h-0' : 'notification-card task-page-card w-full min-w-0 flex-1 min-h-0'"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box', padding: embedded ? '0' : undefined }"
      >
        <template v-if="!embedded" #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-medium">财务对账 & 两段 10% 提成</span>
                <span class="text-xs opacity-55">后期行政与对账专区 · 不挡采购接单与发货</span>
              </div>
              <n-space size="small" align="center">
                <n-button size="small" secondary type="primary" :loading="loading" @click="loadAll">刷新账本</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial(activeFinNodeId)">
                  ▶ 本步短片
                </n-button>
                <n-button size="small" tertiary @click="procurement.startTour('finance')">🧭 引导</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('finance', activeFinNodeId)">
                  ？
                </n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-finance" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full flex flex-col overflow-hidden">
          <n-tabs v-model:value="activeTab" type="line" size="small" data-tour="fin-tabs" class="flex-shrink-0">
            <n-tab-pane name="reconcile" tab="📊 次日 10:00 昨日对账单" />
            <n-tab-pane name="alipay" :tab="`💳 次日对公打款记录 (${pendingRegsCount})`" />
            <n-tab-pane name="commissions" tab="💰 两段各 10% 提成独立核发" />
            <n-tab-pane name="ledger" :tab="`📑 资金收支明细 (${finance.ledger?.length || 0})`" />
          </n-tabs>

          <div class="flex-1 min-h-0 overflow-y-auto pt-3 pr-1">
            <!-- Tab 1: 嵌入式昨日 10:00 对账组件（含补抓、核平差额、标非采购忽略、签收） -->
            <ProcurementReconcileBar v-if="activeTab === 'reconcile'" @updated="loadAll" />

            <!-- Tab 2: 对公打款核销（每行自带流水回执号输入框） -->
            <div v-else-if="activeTab === 'alipay'" class="flex flex-col gap-3">
              <n-data-table
                :columns="alipayColumns"
                :data="finance.corp_alipay_regs || []"
                size="small"
                :bordered="true"
                :row-key="(r) => r.reg_id"
              />
            </div>

            <!-- Tab 3: 两段 10% 独立提成台账 -->
            <div v-else-if="activeTab === 'commissions'" class="flex flex-col gap-3">
              <n-collapse>
                <n-collapse-item title="两段独立 10% 隔离规则说明（默认折叠，不挡看账）" name="rule">
                  <n-alert type="info" :bordered="false">
                    买前省钱 10%（参考价减实付价 × 10%）与到货二议挽损 10%（降价省额 × 10%）各自独立算账，绝不互相覆盖或代回买前重算。
                  </n-alert>
                </n-collapse-item>
              </n-collapse>
              <n-data-table
                :columns="commColumns"
                :data="finance.commissions || []"
                size="small"
                :bordered="true"
                :row-key="(r) => r.comm_id"
              />
            </div>

            <!-- Tab 4: 全链路资金收支审计账本 -->
            <div v-else class="flex flex-col gap-3">
              <n-data-table
                :columns="ledgerColumns"
                :data="finance.ledger || []"
                size="small"
                :bordered="true"
                :row-key="(r) => r.ledger_id"
              />
            </div>
          </div>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, h, onMounted, reactive, ref } from 'vue'
import {
  NAlert,
  NButton,
  NCard,
  NCollapse,
  NCollapseItem,
  NDataTable,
  NInput,
  NSpace,
  NTabPane,
  NTabs,
  NTag,
  useMessage
} from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import ProcurementReconcileBar from '@/components/procurement/ProcurementReconcileBar.vue'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementFinance' })
defineProps({ embedded: { type: Boolean, default: false } })

const message = useMessage()
const procurement = useProcurementStore()

const activeTab = ref('reconcile')
const loading = ref(false)
const finance = ref({ corp_alipay_regs: [], ledger: [], commissions: [], reconcile: null })
const receipts = reactive({})

const activeFinNodeId = computed(() => (activeTab.value === 'reconcile' ? 'PUR-N02' : 'PUR-N10'))
const pendingRegsCount = computed(
  () => (finance.value?.corp_alipay_regs || []).filter((r) => r.status === 'pending_finance').length
)

async function loadAll() {
  loading.value = true
  try {
    const res = await apiRequest('/api/finance')
    finance.value = res.data || finance.value
    for (const r of finance.value.corp_alipay_regs || []) {
      if (!receipts[r.reg_id]) receipts[r.reg_id] = `ALI-FIN-${String(r.reg_id).slice(-4)}`
    }
  } catch (e) {
    message.warning(e?.message || '读取财务台账失败')
  } finally {
    loading.value = false
  }
}

async function approveReg(regId) {
  try {
    await apiRequest(`/api/finance/alipay-regs/${encodeURIComponent(regId)}/approve`, {
      method: 'POST',
      body: { receipt_no: receipts[regId] || '' }
    })
    message.success('T+1 支付宝对公核销成功！')
    await loadAll()
    procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '核销未成功（需财务/主管岗位且禁止填0）')
  }
}

const alipayColumns = [
  {
    title: '登记号 / 关联订单',
    key: 'reg_id',
    width: 165,
    render: (r) =>
      h('div', { class: 'text-xs' }, [
        h('strong', null, r.reg_id),
        h('div', { class: 'opacity-60' }, `${r.case_id} / ${r.ticket_id}`)
      ])
  },
  {
    title: '收款实名 / 支付宝',
    key: 'payee_real_name',
    minWidth: 190,
    render: (r) => `${r.payee_real_name} (${r.payee_alipay_account})`
  },
  {
    title: '实留转款额',
    key: 'amount_cents',
    width: 110,
    render: (r) => h('strong', { class: 'tabular-nums' }, fmtYuan(r.amount_cents))
  },
  {
    title: '状态 / 回执凭证',
    key: 'status',
    width: 150,
    render: (r) =>
      h('div', { class: 'flex flex-col gap-0.5' }, [
        h(
          NTag,
          { size: 'tiny', type: r.status === 'approved_paid' ? 'success' : 'warning', bordered: false },
          () => (r.status === 'approved_paid' ? '已记账打款' : '待财务打款')
        ),
        r.receipt_no ? h('div', { class: 'text-xs opacity-60' }, r.receipt_no) : null
      ])
  },
  {
    title: '打款记账',
    key: 'op',
    width: 265,
    render(r) {
      if (r.status === 'pending_finance') {
        return h('div', { class: 'flex items-center gap-1.5' }, [
          h(NInput, {
            size: 'tiny',
            value: receipts[r.reg_id] || '',
            placeholder: '流水回执号（禁填0）',
            style: { width: '155px' },
            'onUpdate:value': (v) => {
              receipts[r.reg_id] = v
            }
          }),
          h(
            NButton,
            { size: 'tiny', type: 'primary', onClick: () => approveReg(r.reg_id) },
            () => '确认已打款'
          )
        ])
      }
      return h('span', { class: 'text-xs opacity-60' }, `已由 ${r.approved_by || '财务'} 核清`)
    }
  }
]

const commColumns = [
  { title: '订单号 / 归属人', key: 'case_id', width: 145, render: (c) => `${c.case_id} · ${c.staff_id}` },
  {
    title: '计提阶段（严格隔离）',
    key: 'policy_mode',
    width: 165,
    render: (r) =>
      h(
        NTag,
        { size: 'tiny', type: r.policy_mode === 'pre_buy_10_pct' ? 'info' : 'warning', bordered: false },
        () => (r.policy_mode === 'pre_buy_10_pct' ? '第一段 · 买前省额 10%' : '第二段 · 到货二次议价 10%')
      )
  },
  { title: '省钱基数', key: 'base_saved_cents', width: 105, render: (r) => fmtYuan(r.base_saved_cents) },
  {
    title: '10% 预计 / 确认提成',
    key: 'confirmed_cents',
    width: 135,
    render: (r) => h('strong', { class: 'tabular-nums' }, fmtYuan(r.confirmed_cents || r.estimated_cents))
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render: (r) =>
      h(
        NTag,
        { size: 'tiny', type: r.status === 'paid' || r.status === 'confirmed' ? 'success' : 'warning', bordered: false },
        () => (r.status === 'paid' ? '已发放' : r.status === 'confirmed' ? '已确认锁死' : '待到货确认')
      )
  },
  { title: '算法说明', key: 'note' }
]

const ledgerColumns = [
  { title: '流水 ID', key: 'ledger_id', width: 150 },
  { title: '订单', key: 'case_id', width: 110 },
  { title: '科目', key: 'title', minWidth: 190 },
  {
    title: '方向',
    key: 'direction',
    width: 100,
    render: (l) =>
      h(
        NTag,
        { size: 'tiny', type: l.direction === 'inflow' ? 'success' : 'default', bordered: false },
        () => (l.direction === 'inflow' ? '入账/退回' : '出款')
      )
  },
  {
    title: '金额',
    key: 'amount_cents',
    width: 110,
    render: (l) => h('strong', { class: 'tabular-nums' }, fmtYuan(l.amount_cents))
  },
  {
    title: '凭证 / 核销人',
    key: 'receipt_no',
    width: 190,
    render: (l) => `${l.receipt_no || '待核'} · ${l.verified_by || '-'}`
  }
]

onMounted(loadAll)
</script>
