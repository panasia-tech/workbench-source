<template>
  <n-card size="small" segmented data-tour="home-reconcile">
    <template #header>
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-2 min-w-0">
          <span
            class="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
            :style="{ backgroundColor: pendingCount > 0 ? '#d03050' : '#18a058' }"
          />
          <div class="min-w-0">
            <div class="font-medium text-sm">昨日财务对账单（次日 10:00 自动推送）</div>
            <div v-if="data?.batch" class="text-xs opacity-65 truncate">
              {{ data.batch.title }} · {{ pendingCount > 0 ? `还差 ${pendingCount} 条待处理` : '账实已全核平' }}
            </div>
          </div>
        </div>

        <n-space size="small" align="center" :wrap="false">
          <n-button
            size="small"
            type="primary"
            :disabled="busy || data?.batch?.status === 'signed_off'"
            :loading="busy"
            @click="signoffBatch"
          >
            {{ data?.batch?.status === 'signed_off' ? '✓ 已签收完结' : '✍ 会计签收昨日对账单' }}
          </n-button>
          <n-dropdown trigger="click" :options="toolOptions" @select="onToolSelect">
            <n-button size="small" tertiary>⋯</n-button>
          </n-dropdown>
        </n-space>
      </div>
    </template>

    <n-data-table
      v-if="data?.items?.length"
      :columns="columns"
      :data="data.items"
      size="small"
      :bordered="true"
      :pagination="false"
      :row-key="(r) => r.item_id"
    />
  </n-card>
</template>

<script setup>
import { computed, h, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NCard, NDataTable, NDropdown, NSpace, NTag, useMessage } from 'naive-ui'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

const emit = defineEmits(['updated'])
const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const data = ref(null)
const busy = ref(false)
const pendingCount = computed(
  () => (data.value?.items || []).filter((i) => i.resolution_state === 'pending').length
)

const toolOptions = [
  { label: '🔄 立即同步昨日账单', key: 'sync' },
  { label: '▶ 看对账短片 (PUR-N02)', key: 'video' },
  { label: '❓ 打开本节指南', key: 'help' }
]

function statusLabel(s) {
  if (s === 'auto') return '自动核对一致'
  if (s === 'backfilled') return '已补抓生单'
  if (s === 'amount_adjusted') return '已调平差额'
  if (s === 'ignored_non_po') return '已标非采购'
  return s
}

async function load() {
  try {
    const res = await apiRequest('/api/reconcile')
    data.value = res.data
  } catch (e) {
    message.warning(e?.message || '读取昨日对账单失败')
  }
}

async function syncStatement() {
  busy.value = true
  try {
    const res = await apiRequest('/api/reconcile/sync', { method: 'POST', body: {} })
    data.value = res.data
    message.success('昨日全天财务对账单已重新拉取核对')
    emit('updated')
  } catch (e) {
    message.warning(e?.message || '同步昨日账单未成功')
  } finally {
    busy.value = false
  }
}

async function resolveItem(itemId, action) {
  busy.value = true
  try {
    const res = await apiRequest(`/api/reconcile/items/${encodeURIComponent(itemId)}/resolve`, {
      method: 'POST',
      body: { action }
    })
    data.value = res.data
    await procurement.refreshSessionAndSummary()
    message.success(
      action === 'backfill_missing'
        ? '已一键补抓生成正式采购单并推仓管验机！'
        : action === 'ignore_non_po'
          ? '已标记为非采购扣款'
          : '差额已核平入账'
    )
    emit('updated')
  } catch (e) {
    message.warning(e?.message || '处理未成功')
  } finally {
    busy.value = false
  }
}

async function signoffBatch() {
  if (!data.value?.batch?.batch_id) return
  busy.value = true
  try {
    const res = await apiRequest(
      `/api/reconcile/batches/${encodeURIComponent(data.value.batch.batch_id)}/signoff`,
      { method: 'POST', body: {} }
    )
    data.value = res.data
    await procurement.refreshSessionAndSummary()
    message.success('昨日对账单已由会计核签完结！')
    emit('updated')
  } catch (e) {
    message.warning(e?.message || '暂无法签收，请先补抓漏单或核平差异')
  } finally {
    busy.value = false
  }
}

function onToolSelect(key) {
  if (key === 'sync') syncStatement()
  else if (key === 'video') procurement.openVideoTutorial('PUR-N02')
  else if (key === 'help') procurement.openHelpDrawer('home', 'PUR-N02')
}

const columns = [
  {
    title: '对账流水号 / 时间',
    key: 'alipay_tx_no',
    width: 175,
    render: (st) =>
      h('div', { class: 'text-xs' }, [
        h('div', { class: 'font-semibold tabular-nums' }, st.alipay_tx_no),
        h('div', { class: 'opacity-60' }, st.paid_at_label)
      ])
  },
  {
    title: '闲鱼账号 / 平台单号',
    key: 'account_name',
    width: 190,
    render: (st) =>
      h('div', { class: 'text-xs' }, [
        h('div', null, `${st.account_name} · ${st.seller_nick}`),
        h('div', { class: 'opacity-60 tabular-nums' }, st.external_order_no)
      ])
  },
  {
    title: '商品摘要',
    key: 'item_title',
    minWidth: 200,
    render: (st) => h('span', { class: 'text-xs' }, st.item_title)
  },
  {
    title: '财务实扣',
    key: 'statement_amount_cents',
    width: 100,
    render: (st) => h('strong', { class: 'text-xs tabular-nums' }, fmtYuan(st.statement_amount_cents))
  },
  {
    title: '工作台账面',
    key: 'system_amount_cents',
    width: 105,
    render: (st) =>
      h(
        'span',
        { class: 'text-xs tabular-nums opacity-80' },
        st.system_amount_cents != null ? fmtYuan(st.system_amount_cents) : '— 漏单 —'
      )
  },
  {
    title: '状态与处理',
    key: 'resolution_state',
    width: 240,
    render(st) {
      if (st.resolution_state === 'pending') {
        const primaryBtn =
          st.diff_type === 'missing_order'
            ? h(
                NButton,
                {
                  size: 'tiny',
                  type: 'error',
                  disabled: busy.value,
                  onClick: () => resolveItem(st.item_id, 'backfill_missing')
                },
                () => '⚡ 一键补抓生单'
              )
            : h(
                NButton,
                {
                  size: 'tiny',
                  type: 'warning',
                  disabled: busy.value,
                  onClick: () => resolveItem(st.item_id, 'confirm_amount_diff')
                },
                () => '✓ 核平保价差额'
              )
        const moreDrop = h(
          NDropdown,
          {
            trigger: 'click',
            options: [{ label: '标非采购忽略', key: 'ignore' }],
            onSelect: (k) => k === 'ignore' && resolveItem(st.item_id, 'ignore_non_po')
          },
          () => h(NButton, { size: 'tiny', tertiary: true }, () => '⋯')
        )
        return h('div', { class: 'flex flex-col gap-1' }, [
          h(NSpace, { size: 'small', align: 'center', wrap: false }, () => [primaryBtn, moreDrop]),
          st.note ? h('div', { class: 'text-xs opacity-60' }, st.note) : null
        ])
      }
      return h('div', { class: 'flex flex-col gap-1' }, [
        h(NSpace, { size: 'small', align: 'center' }, () => [
          h(NTag, { size: 'tiny', type: 'success', bordered: false }, () => statusLabel(st.resolution_state)),
          st.linked_case_id
            ? h(
                NButton,
                {
                  size: 'tiny',
                  secondary: true,
                  onClick: () => router.push(`/procurement/orders/${st.linked_case_id}`)
                },
                () => '查看'
              )
            : null
        ]),
        st.note ? h('div', { class: 'text-xs opacity-60' }, st.note) : null
      ])
    }
  }
]

onMounted(load)
</script>
