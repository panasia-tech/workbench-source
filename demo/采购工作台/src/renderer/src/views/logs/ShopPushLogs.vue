<script setup>
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NInput,
  NPagination,
  NSelect,
  NSpace,
  NTag,
  NTooltip
} from 'naive-ui'
import { useDialog, useMessage } from 'naive-ui'
import { useGsapTableBodyRows } from '@/composables/useGsapTableBodyRows.js'
import { useSxjkShopListenStore } from '@/stores/sxjkShopListen.js'
import { getEnablePrivacyMask, normalizeAccountMeta, pickAccountMeta } from '@/utils/account.js'

const message = useMessage()
const dialog = useDialog()
const shopListenStore = useSxjkShopListenStore()

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(15)
const selectedRowKeys = ref([])
const accountMetaMap = ref({})
const privacyMask = ref(true)
const tableScrollRef = ref(null)

useGsapTableBodyRows(
  tableScrollRef,
  () => [rows.value, page.value, pageSize.value, loading.value, total.value],
  { skipWhen: () => loading.value }
)

const dateRange = ref(null)
const keyword = ref('')
const statusFilter = ref('')
const statusOptions = [
  { label: '全部', value: '' },
  { label: '推送成功', value: 'success' },
  { label: '未发钉钉', value: 'skipped' },
  { label: '部分失败', value: 'partial' },
  { label: '推送失败', value: 'fail' }
]

async function loadAccounts() {
  try {
    privacyMask.value = (await getEnablePrivacyMask()) !== false
  } catch {
    privacyMask.value = true
  }
  if (typeof window.api?.listAccounts !== 'function') {
    accountMetaMap.value = {}
    return
  }
  try {
    const result = await window.api.listAccounts()
    const items = Array.isArray(result?.items) ? result.items : Array.isArray(result) ? result : []
    const map = {}
    for (const item of items) {
      const account = pickAccountMeta(item)
      if (account?.id) map[account.id] = account.meta
    }
    accountMetaMap.value = map
  } catch {
    accountMetaMap.value = {}
  }
}

function accountInfo(row) {
  const id = String(row?.pollAccountId || '').trim()
  if (!id) return { text: '—', tip: '旧记录未保存请求账号' }
  const meta = accountMetaMap.value[id]
  const tip = `账号 ID：${id}`
  return meta
    ? { text: normalizeAccountMeta(meta, id, privacyMask.value) || (id.length > 14 ? `${id.slice(0, 12)}…` : id), tip }
    : { text: id.length > 14 ? `${id.slice(0, 12)}…` : id, tip }
}

function startOfDay(value) {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function endOfDay(value) {
  const date = new Date(value)
  date.setHours(23, 59, 59, 999)
  return date.getTime()
}

function buildQuery() {
  const query = { page: page.value, pageSize: pageSize.value }
  const keywordText = String(keyword.value || '').trim()
  if (keywordText) query.keyword = keywordText
  const range = dateRange.value
  if (Array.isArray(range) && range.length === 2 && range[0] != null && range[1] != null) {
    query.timeFrom = startOfDay(range[0])
    query.timeTo = endOfDay(range[1])
  }
  const filter = String(statusFilter.value || '').trim()
  if (filter === 'success' || filter === 'fail' || filter === 'partial' || filter === 'skipped') {
    query.successFilter = filter
  }
  return query
}

function rowStatus(row) {
  if (row?.dingtalkSkipped) return 'skipped'
  if (row?.success) return 'success'
  const count = Number(row?.itemCount)
  return (Number.isFinite(count) && count > 0 ? count : 0) > 0 ? 'partial' : 'fail'
}

function formatTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return String(value)
  }
}

async function queryLogs() {
  if (typeof window.api?.querySxjkShopPushLogs !== 'function') {
    rows.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const result = await window.api.querySxjkShopPushLogs(buildQuery())
    if (result?.ok) {
      total.value = result.total || 0
      rows.value = Array.isArray(result.items) ? result.items : []
    } else {
      rows.value = []
      total.value = 0
    }
  } catch {
    rows.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  nextTick(() => queryLogs())
}

function reset() {
  keyword.value = ''
  dateRange.value = null
  statusFilter.value = ''
  page.value = 1
  nextTick(() => queryLogs())
}

const pageCount = computed(() => Math.max(1, Math.ceil((total.value || 0) / (pageSize.value || 15))))

function handlePageSizeChange() {
  page.value = 1
  nextTick(() => queryLogs())
}

const columns = computed(() => [
  { type: 'selection', fixed: 'left', width: 60, align: 'center', disabled: (row) => !row?.id },
  { title: '时间', key: 'at', width: 168, ellipsis: { tooltip: true }, render: (row) => formatTime(row.at) },
  {
    title: '关键词',
    key: 'keyword',
    ellipsis: { tooltip: true },
    minWidth: 100,
    render: (row) => row.keyword || '—'
  },
  {
    title: '请求账号',
    key: 'pollAccountId',
    width: 160,
    ellipsis: { tooltip: true },
    render(row) {
      const { text, tip } = accountInfo(row)
      return h(NTooltip, { placement: 'top', disabled: !tip }, {
        trigger: () => h('span', { class: 'text-xs' }, text),
        default: () => tip
      })
    }
  },
  {
    title: '条数',
    key: 'itemCount',
    width: 88,
    render(row) {
      const value = row.itemCount
      if (value == null || value === '') return h('span', { class: 'text-xs opacity-50' }, '—')
      const number = Number(value)
      const text = Number.isFinite(number) ? `${number} 条` : String(value)
      return h(NTag, { size: 'small', bordered: false, type: 'primary' }, () => text)
    }
  },
  {
    title: '状态',
    key: 'success',
    width: 108,
    render(row) {
      const status = rowStatus(row)
      const config =
        status === 'success'
          ? { type: 'success', label: '推送成功' }
          : status === 'skipped'
            ? { type: 'info', label: '未发钉钉' }
            : status === 'partial'
              ? { type: 'warning', label: '部分失败' }
              : { type: 'error', label: '推送失败' }
      return h(NTag, { type: config.type, size: 'small', bordered: false }, () => config.label)
    }
  },
  {
    title: '说明',
    key: 'error',
    ellipsis: { tooltip: true },
    minWidth: 160,
    render: (row) => row.error || row.preview || '—'
  }
])

function deleteSelected() {
  const keys = [...selectedRowKeys.value]
  if (!keys.length) {
    message.warning('请先勾选要删除的日志')
    return
  }
  if (typeof window.api?.deleteSxjkShopPushLogs !== 'function') {
    message.error('当前环境无法删除')
    return
  }
  const count = keys.length
  dialog.warning({
    title: '删除记录',
    content: () =>
      h('div', { class: 'm-0' }, [
        h('p', { class: 'm-0' }, `确定删除选中的 ${count} 条记录吗？`),
        h(
          'p',
          { class: 'm-0 mt-2 text-sm leading-snug', style: { color: 'var(--n-warning-color)' } },
          '删除后，日志里对应商品的「已推送」标记会从店铺侧移除，可能会再次提醒。'
        )
      ]),
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const result = await window.api.deleteSxjkShopPushLogs(keys)
        if (!result?.ok) {
          message.error(result?.error || '删除失败')
          return false
        }
        const deleted = Number(result.deleted ?? keys.length)
        message.success(
          deleted > 0 ? `已删除 ${deleted} 条记录` : '没有可删除的记录（可能已被删）',
          { duration: 4000 }
        )
        selectedRowKeys.value = []
        await shopListenStore.loadShopPushedItemIds()
        await shopListenStore.clearShopListingSnapshots()
        await queryLogs()
      } catch (error) {
        console.error(error)
        message.error('删除失败')
        return false
      }
    }
  })
}

function clearAll() {
  if (typeof window.api?.clearSxjkShopPushLogs !== 'function') {
    message.error('当前环境无法清空')
    return
  }
  dialog.warning({
    title: '清空店铺推送日志',
    content: () =>
      h('div', { class: 'm-0' }, [
        h('p', { class: 'm-0' }, '确定清空全部店铺推送记录吗？'),
        h(
          'p',
          { class: 'm-0 mt-2 text-sm leading-snug', style: { color: 'var(--n-warning-color)' } },
          '将同时清空店铺侧「已推送」商品 ID，对应商品会再次提醒。'
        )
      ]),
    positiveText: '清空',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const result = await window.api.clearSxjkShopPushLogs()
        if (!result?.ok) {
          message.error(result?.error || '清空失败')
          return false
        }
        message.success('已清空')
        selectedRowKeys.value = []
        await shopListenStore.loadShopPushedItemIds()
        await shopListenStore.clearShopListingSnapshots()
        await queryLogs()
      } catch (error) {
        message.error(String(error?.message || error))
        return false
      }
    }
  })
}

function handleAppended() {
  queryLogs()
}

onMounted(() => {
  loadAccounts()
  queryLogs()
  window.addEventListener('sxjk-shop-push-log-appended', handleAppended)
})

onBeforeUnmount(() => {
  window.removeEventListener('sxjk-shop-push-log-appended', handleAppended)
})
</script>

<template>
  <div
    class="push-logs-page-root shop-push-logs-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
    :style="{ height: '100%' }"
  >
    <div
      class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col"
      :style="{ height: '100%' }"
    >
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card push-logs-card w-full min-w-0 flex-1 min-h-0"
        :style="{ height: '100%', 'min-height': '0' }"
        :content-style="{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
          flex: '1 1 auto',
          boxSizing: 'border-box'
        }"
      >
        <template #header>
          <div class="flex flex-wrap items-center gap-2 min-w-0">
            <span class="font-medium">店铺推送</span>
            <n-tag size="small" :bordered="false">钉钉</n-tag>
          </div>
        </template>
        <template #header-extra>
          <n-space size="small">
            <n-button size="small" tertiary @click="queryLogs">刷新</n-button>
            <n-button size="small" tertiary type="error" @click="clearAll">清空全部</n-button>
          </n-space>
        </template>

        <div class="push-logs-body flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col">
          <div
            class="push-logs-filters flex flex-wrap items-end gap-3 pb-3 flex-shrink-0 border-b mb-3"
            :style="{ 'border-color': 'var(--n-border-color)' }"
          >
            <div
              class="w-full min-[480px]:w-auto min-[480px]:min-w-[12rem] flex-1 min-[640px]:flex-none min-[640px]:max-w-[16rem]"
            >
              <div class="text-xs opacity-70 mb-1">关键词</div>
              <n-input
                v-model:value="keyword"
                size="small"
                placeholder="匹配本列「关键词」"
                clearable
                @keyup.enter="search"
              />
            </div>
            <div class="w-full min-[480px]:flex-1 min-[640px]:max-w-[20rem]">
              <div class="text-xs opacity-70 mb-1">推送时间</div>
              <n-date-picker
                v-model:value="dateRange"
                type="daterange"
                size="small"
                clearable
                class="push-logs-date-range w-full"
                placeholder="选择起止日期"
              />
            </div>
            <div class="w-full min-[480px]:w-auto min-[480px]:min-w-[7.5rem] min-[640px]:max-w-[11rem]">
              <div class="text-xs opacity-70 mb-1">状态</div>
              <n-select
                v-model:value="statusFilter"
                size="small"
                class="w-full"
                :options="statusOptions"
                placeholder="全部"
              />
            </div>
            <n-space size="small" class="w-full min-[480px]:w-auto pb-0.5">
              <n-button size="small" type="primary" @click="search">查询</n-button>
              <n-button size="small" tertiary @click="reset">重置</n-button>
              <n-button
                size="small"
                type="error"
                secondary
                :disabled="selectedRowKeys.length === 0"
                @click="deleteSelected"
              >
                删除所选{{ selectedRowKeys.length ? `（${selectedRowKeys.length}）` : '' }}
              </n-button>
            </n-space>
          </div>

          <div
            ref="tableScrollRef"
            class="push-logs-table-scroll flex-1 min-h-0 w-full overflow-auto"
          >
            <n-data-table
              :checked-row-keys="selectedRowKeys"
              class="push-logs-table w-full min-w-0"
              :columns="columns"
              :data="rows"
              :loading="loading"
              :row-key="(row) => row.id"
              size="small"
              :bordered="false"
              :single-line="false"
              :scroll-x="980"
              flex-height
              :style="{ height: '100%' }"
              @update:checked-row-keys="(keys) => (selectedRowKeys = keys)"
            />
          </div>
          <div class="mt-3 flex justify-end flex-shrink-0">
            <n-pagination
              :page="page"
              :page-size="pageSize"
              :page-count="pageCount"
              :page-sizes="[10, 15, 20, 50]"
              show-size-picker
              show-quick-jumper
              @update:page="(value) => { page = value; queryLogs() }"
              @update:page-size="(value) => { pageSize = value; handlePageSizeChange() }"
            />
          </div>
        </div>
      </n-card>
    </div>
  </div>
</template>
