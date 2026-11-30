<template>
  <div class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden">
    <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col">
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box' }"
      >
        <template #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0 flex-shrink-0">
                <span class="font-medium">今日工作台</span>
                <span class="text-xs opacity-55">极速开工总览 · 待办订单、监控命中、提成与 5% 红标水位</span>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-button size="small" secondary @click="router.push('/home')">咸鱼外卖原版主页</n-button>
                <n-button size="small" secondary @click="router.push('/procurement/finance')">财务对账</n-button>
                <n-button size="small" secondary type="primary" :loading="loading" @click="loadDash">刷新</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial('PUR-N02')">▶ 本步短片</n-button>
                <n-button size="small" tertiary @click="procurement.startTour('home')">🧭 引导</n-button>
                <n-button size="small" tertiary data-testid="btn-home-help" @click="procurement.openHelpDrawer('home', 'PUR-N02')">？</n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-home" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full overflow-y-auto pr-1 flex flex-col gap-3">
          <n-spin :show="loading && !dash">
            <template v-if="dash">
              <!-- 4 张等高 KPI 概览（无阻塞对账条） -->
              <div
                data-tour="home-kpis"
                style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px"
              >
                <n-card size="small" hoverable class="cursor-pointer" @click="router.push('/procurement/orders')">
                  <div class="text-xs opacity-65">今天采购中</div>
                  <div class="text-xl font-bold tabular-nums my-1" style="color: #2080f0">
                    {{ dash.counts?.today || 0 }} 笔
                  </div>
                  <div class="text-xs opacity-65">
                    已锁额度 {{ fmtYuan(dash.pool?.reserved_cents) }} / {{ fmtYuan(dash.pool?.total_budget_cents) }}
                  </div>
                </n-card>

                <n-card size="small" hoverable class="cursor-pointer" @click="router.push('/procurement/orders')">
                  <div class="text-xs opacity-65">到货二议待办</div>
                  <div class="text-xl font-bold tabular-nums my-1" style="color: #d03050">
                    {{ dash.counts?.issue || 0 }} 笔
                  </div>
                  <div class="text-xs opacity-65">待批对公 {{ dash.pending_finance_count || 0 }} 笔</div>
                </n-card>

                <n-card size="small" hoverable class="cursor-pointer" @click="router.push('/procurement/hits')">
                  <div class="text-xs opacity-65">闲鱼监控命中</div>
                  <div
                    class="text-xl font-bold tabular-nums my-1"
                    style="color: var(--theme-primary-color, #f0a020)"
                  >
                    {{ dash.monitor_stats?.hits_count || 0 }} 条
                  </div>
                  <div class="text-xs opacity-75">去捡漏选品池 →</div>
                </n-card>

                <n-card size="small" hoverable class="cursor-pointer" @click="router.push('/procurement/finance')">
                  <div class="text-xs opacity-65">两段 10% 提成战果</div>
                  <div class="text-xl font-bold tabular-nums my-1" style="color: #18a058">
                    {{
                      fmtYuan(
                        (dash.commission_summary?.pre_confirmed_cents || 0) +
                          (dash.commission_summary?.post_confirmed_cents || 0)
                      )
                    }}
                  </div>
                  <div class="text-xs opacity-65">
                    买前 {{ fmtYuan(dash.commission_summary?.pre_confirmed_cents) }} + 到货待转
                    {{ fmtYuan(dash.commission_summary?.post_estimated_cents) }}
                  </div>
                </n-card>
              </div>

              <!-- 主队列：今日采购与待跟进订单 -->
              <n-card size="small" segmented data-testid="home-main-queue">
                <template #header>
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="font-medium text-sm">今日采购与待跟进订单队列</span>
                      <n-button
                        size="tiny"
                        tertiary
                        @click="procurement.openHelpDrawer('home', 'PUR-N02')"
                      >
                        ？
                      </n-button>
                    </div>
                    <n-button size="small" type="primary" @click="router.push('/procurement/orders')">
                      查看全部订单 →
                    </n-button>
                  </div>
                </template>
                <n-data-table
                  :columns="queueColumns"
                  :data="dash.urgent_cases || []"
                  size="small"
                  :bordered="true"
                  :pagination="false"
                  :row-key="(r) => r.case_id"
                />
              </n-card>

              <!-- 底部双栏等高：5% 红标水位 + 1+3 专窗后台脉搏 -->
              <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
                <n-card size="small" segmented data-tour="home-accounts">
                  <template #header>
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-medium text-sm">闲鱼账号 5% 红标水位</span>
                      <n-button size="tiny" secondary @click="router.push('/procurement/accounts-windows')">
                        5% 红标池与专窗 →
                      </n-button>
                    </div>
                  </template>
                  <div class="flex flex-col gap-2">
                    <div
                      v-for="a in dash.accounts || []"
                      :key="a.id"
                      class="p-2.5 rounded border flex flex-col gap-1"
                      style="border-color: var(--n-border-color)"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-medium">
                          {{ a.account_name }}
                          <span class="opacity-60">({{ a.window_role }})</span>
                        </span>
                        <n-tag
                          size="tiny"
                          :type="a.risk_level === 'grn' ? 'success' : a.risk_level === 'red' ? 'error' : 'warning'"
                          :bordered="false"
                        >
                          {{ a.refund_rate_pct }}%
                        </n-tag>
                      </div>
                      <div class="text-xs opacity-65">
                        近 30 天 {{ a.rolling_30d_orders }} 单 · 退款 {{ a.rolling_30d_refunds }} · 纠纷
                        {{ a.rolling_30d_disputes }} · 安全余量 {{ a.remaining_refund_quota }} 单
                      </div>
                    </div>
                  </div>
                </n-card>

                <n-card size="small" segmented>
                  <template #header>
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-medium text-sm">1+3 专窗后台执行脉搏</span>
                      <n-button size="tiny" secondary @click="procurement.openVideoTutorial('PUR-N07')">
                        ▶ 看专窗短片
                      </n-button>
                    </div>
                  </template>
                  <div class="flex flex-col gap-2">
                    <div
                      v-for="j in dash.executor_jobs || []"
                      :key="j.job_id"
                      class="p-2.5 rounded border flex flex-col gap-1"
                      style="border-color: var(--n-border-color)"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-medium">{{ j.window_name }} · {{ j.account_name }}</span>
                        <n-tag
                          size="tiny"
                          :type="j.status === 'triggered_10m_sla' ? 'error' : 'success'"
                          :bordered="false"
                        >
                          {{
                            j.status === 'triggered_10m_sla'
                              ? '催仓管开箱'
                              : j.status === 'monitoring'
                                ? '盯梢中'
                                : '运行中'
                          }}
                        </n-tag>
                      </div>
                      <div class="text-xs opacity-65">{{ j.detail }}</div>
                    </div>
                  </div>
                </n-card>
              </div>
            </template>
          </n-spin>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { h, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NCard, NDataTable, NSpace, NSpin, NTag, useMessage } from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementHome' })

const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const dash = ref(null)

async function loadDash() {
  loading.value = true
  try {
    const res = await apiRequest('/api/dashboard')
    dash.value = res.data
    procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '读取今日工作台数据失败')
  } finally {
    loading.value = false
  }
}

const queueColumns = [
  {
    title: '状态 / 单号',
    key: 'case_id',
    width: 120,
    render: (c) =>
      h(
        NTag,
        { size: 'small', type: c.order_bucket === 'today' ? 'success' : 'error', bordered: false },
        () => c.case_id
      )
  },
  {
    title: '机型与情况',
    key: 'title',
    minWidth: 230,
    render: (c) =>
      h('div', { class: 'text-xs' }, [
        h('div', { class: 'font-medium' }, c.title),
        h('div', { class: 'opacity-65' }, c.warehouse_defect_note || c.prebuy_note)
      ])
  },
  {
    title: '账号 / 卖家',
    key: 'account_id',
    width: 150,
    render: (c) => h('span', { class: 'text-xs' }, `${c.account_id} / ${c.seller_nick}`)
  },
  {
    title: '参考与实付',
    key: 'ref_cents',
    width: 130,
    render: (c) =>
      h('div', { class: 'text-xs tabular-nums' }, [
        h('div', null, `参考 ${fmtYuan(c.ref_cents)}`),
        h('div', { class: 'opacity-65' }, `实付 ${c.paid_cents ? fmtYuan(c.paid_cents) : '待付'}`)
      ])
  },
  {
    title: '当前所处节点',
    key: 'prebuy_step',
    width: 125,
    render: (c) =>
      h(
        'span',
        { class: 'text-xs opacity-75' },
        c.order_bucket === 'today'
          ? `买前第 ${Math.min(3, Math.ceil(Number(c.prebuy_step || 1) / 2))} / 3 步`
          : '到货挽损跟进'
      )
  },
  {
    title: '操作',
    key: 'op',
    width: 115,
    render: (c) =>
      h(
        NButton,
        {
          size: 'tiny',
          type: 'primary',
          onClick: () => router.push(`/procurement/orders/${c.case_id}`)
        },
        () => '点开接着做'
      )
  }
]

onMounted(loadDash)
</script>
