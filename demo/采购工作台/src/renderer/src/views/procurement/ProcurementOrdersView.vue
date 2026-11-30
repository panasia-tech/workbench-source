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
                <span class="font-medium">采购订单</span>
                <span class="text-xs opacity-55 tabular-nums">共 {{ cases.length }} 单</span>
              </div>
              <n-space size="small" align="center" wrap class="tasks-header-actions flex-shrink-0">
                <n-radio-group v-model:value="bucket" size="small" data-tour="cases-filter" @update:value="loadCases">
                  <n-radio-button value="all">全部 ({{ allCount }})</n-radio-button>
                  <n-radio-button value="today">今天采购（买前 3 步 · {{ counts.today }}）</n-radio-button>
                  <n-radio-button value="issue">到货二次议价（4 步闭环 · {{ counts.issue }}）</n-radio-button>
                  <n-radio-button value="done">已完结（钱货双清 · {{ counts.done }}）</n-radio-button>
                </n-radio-group>
                <n-input
                  v-model:value="keyword"
                  size="small"
                  clearable
                  placeholder="搜型号 / 订单号 / 卖家"
                  style="width: 180px"
                />
                <n-button size="small" secondary type="primary" :loading="loading" @click="loadCases">刷新</n-button>
                <n-button size="small" secondary @click="router.push('/procurement/hits')">去捡漏命中池</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial(activeBucketNode)">
                  ▶ 本步短片
                </n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('cases', activeBucketNode)">
                  ？
                </n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-orders" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full flex flex-col gap-3 overflow-y-auto">
          <Rainbow3DTrack
            compact
            title="采购履约 4 步浮岛赛道"
            subtitle="鼠标悬停享 3D 视差倾角 · 点击节点快捷筛选对应阶段订单"
            :current="orderTrackStep"
            :steps="[
              { icon: '📸', title: '1. 锁图建单', description: '安全绿灯号 + 10 图锁证' },
              { icon: '💳', title: '2. 核改价付款', description: '改价再付 + 顺丰推仓' },
              { icon: '📹', title: '3. 仓管 10m 验机', description: '一镜到底定级分流' },
              { icon: '⚖️', title: '4. 二议挽损/双清', description: '退关单对公 + 入库完结' }
            ]"
            @select="onTrackStepSelect"
          />
          <n-data-table
            :columns="columns"
            :data="filteredRows"
            :loading="loading"
            :bordered="true"
            size="small"
            :row-key="(r) => r.case_id"
            :pagination="{ pageSize: 10 }"
            flex-height
            class="flex-1 min-h-0"
          />
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, h, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NDataTable,
  NDropdown,
  NInput,
  NRadioButton,
  NRadioGroup,
  NSpace,
  NTag,
  useMessage
} from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import Rainbow3DTrack from '@/components/procurement/Rainbow3DTrack.vue'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementOrders' })

const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const bucket = ref('all')
const keyword = ref('')
const cases = ref([])
const allCasesCache = ref([])

const activeBucketNode = computed(() => {
  if (bucket.value === 'issue') return 'PUR-N13'
  if (bucket.value === 'done') return 'PUR-N10'
  return 'PUR-N08'
})
const orderTrackStep = computed(() => {
  if (bucket.value === 'issue') return 3
  if (bucket.value === 'done') return 4
  return 1
})
function onTrackStepSelect(stepNum) {
  if (stepNum <= 2) bucket.value = 'today'
  else if (stepNum === 3) bucket.value = 'issue'
  else bucket.value = 'done'
  loadCases()
}

const counts = computed(() => {
  const c = { today: 0, issue: 0, done: 0 }
  for (const r of allCasesCache.value) {
    if (r.order_bucket === 'today') c.today += 1
    else if (r.order_bucket === 'issue') c.issue += 1
    else if (r.order_bucket === 'done') c.done += 1
  }
  return c
})
const allCount = computed(() => allCasesCache.value.length)

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const base = bucket.value === 'all' ? cases.value : cases.value.filter((r) => r.order_bucket === bucket.value)
  if (!kw) return base
  return base.filter((r) =>
    [r.case_id, r.model_name, r.title, r.seller_nick, r.account_id, r.external_order_no]
      .join(' ')
      .toLowerCase()
      .includes(kw)
  )
})

async function loadCases() {
  loading.value = true
  try {
    const res = await apiRequest('/api/cases?bucket=all')
    allCasesCache.value = res?.cases || []
    cases.value = res?.cases || []
    procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '加载采购订单失败')
  } finally {
    loading.value = false
  }
}

const columns = [
  {
    title: '单号与商品实况',
    key: 'title',
    minWidth: 270,
    render(row) {
      return h('div', { class: 'flex items-center gap-2.5 min-w-0' }, [
        h(NAvatar, {
          size: 40,
          src: row.pic_url || '/evidence/item_ip15p.jpg',
          objectFit: 'cover',
          style: { flexShrink: 0, borderRadius: '6px' }
        }),
        h('div', { class: 'min-w-0 flex flex-col gap-0.5' }, [
          h('div', { class: 'font-medium text-xs truncate', title: row.title }, row.model_name || row.title),
          h(
            'div',
            { class: 'text-xs opacity-60 truncate' },
            `${row.case_id} · ${row.warehouse_defect_note || row.prebuy_note || row.title}`
          )
        ])
      ])
    }
  },
  {
    title: '当前流程节点 / 95338 状态',
    key: 'status',
    width: 195,
    render(row) {
      if (row.order_bucket === 'today') {
        const compactStep = Math.min(3, Math.ceil(Number(row.prebuy_step || 1) / 2))
        return h(NTag, { size: 'small', type: 'info', bordered: false }, () => `买前第 ${compactStep} / 3 步`)
      }
      if (row.ticket_id) {
        const trackLabel =
          row.arrival_track === 'signed_platform_return' ? '已签收走平台退' : '顺丰站点拒签'
        const compactAs = Math.min(4, Math.ceil(Number(row.aftersales_step || 1) / 2.5))
        return h('div', { class: 'flex flex-col gap-1' }, [
          h(
            NTag,
            { size: 'tiny', type: 'warning', bordered: false },
            () => `${trackLabel} · 第 ${compactAs}/4 步`
          ),
          row.sf_95338_status === 'requested'
            ? h(NTag, { size: 'tiny', type: 'error', bordered: false }, () => '🚨 95338 已打退回·锁入库')
            : null,
          row.agreed_reduction_cents
            ? h(
                NTag,
                { size: 'tiny', type: 'success', bordered: false },
                () => `已谈降 ${fmtYuan(row.agreed_reduction_cents)}`
              )
            : null
        ])
      }
      return h(NTag, { size: 'small', type: 'success', bordered: false }, () => '入库完结 · 钱货双清')
    }
  },
  {
    title: '四维价格与实付',
    key: 'price',
    width: 185,
    render(row) {
      const payText = row.paid_cents
        ? `实付 ${fmtYuan(row.paid_cents)}`
        : row.agreed_cents
          ? `谈妥 ${fmtYuan(row.agreed_cents)}`
          : '议价中'
      return h('div', { class: 'text-xs' }, [
        h('div', { class: 'opacity-70 tabular-nums' }, `参考 ${fmtYuan(row.ref_cents)} / 上限 ${fmtYuan(row.ceiling_cents)}`),
        h('div', { class: 'font-semibold tabular-nums', style: { color: 'var(--theme-primary-color, #f0a020)' } }, payText)
      ])
    }
  },
  {
    title: '采购号与卖家',
    key: 'account_id',
    width: 180,
    render(row) {
      const acctName =
        row.account_id === 'ACC-GF-03'
          ? '闲鱼3号 (绿灯 1.67%)'
          : row.account_id === 'ACC-GF-02'
            ? '闲鱼副号2 (黄警 4.71%)'
            : '闲鱼主号1 (3.33%)'
      return h('div', { class: 'flex flex-col gap-0.5 text-xs' }, [
        h('span', null, acctName),
        h('span', { class: 'opacity-65' }, `卖家 ${row.seller_nick || '个人卖家'}`)
      ])
    }
  },
  {
    title: '操作',
    key: 'actions',
    width: 155,
    fixed: 'right',
    render(row) {
      const moreOpts = [
        { label: '去合规议价聊价', key: 'im' },
        { label: '看本环节实操视频', key: 'video' }
      ]
      return h(NSpace, { size: 'small', align: 'center', wrap: false }, () => [
        h(
          NButton,
          {
            size: 'tiny',
            type: 'primary',
            onClick: () => router.push(`/procurement/orders/${row.case_id}`)
          },
          () => '点开接着做'
        ),
        h(
          NDropdown,
          {
            trigger: 'click',
            options: moreOpts,
            onSelect: (key) => {
              if (key === 'im') router.push('/procurement/im')
              else if (key === 'video') {
                procurement.openVideoTutorial(row.order_bucket === 'issue' ? 'PUR-N13' : 'PUR-N08')
              }
            }
          },
          () => h(NButton, { size: 'tiny', tertiary: true }, () => '⋯')
        )
      ])
    }
  }
]

onMounted(loadCases)
</script>
