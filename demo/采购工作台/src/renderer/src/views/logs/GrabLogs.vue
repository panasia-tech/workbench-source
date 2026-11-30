<script setup>
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NImage,
  NInput,
  NPagination,
  NSelect,
  NSpace,
  NTag
} from 'naive-ui'
import { useDialog, useMessage } from 'naive-ui'
import { useGsapTableBodyRows } from '@/composables/useGsapTableBodyRows.js'
import { normalizeAccountMeta, pickAccountMeta } from '@/utils/account.js'
import { collectItemImages } from '@/utils/keywords.js'

const message = useMessage()
const dialog = useDialog()

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(15)
const tableScrollRef = ref(null)

useGsapTableBodyRows(
  tableScrollRef,
  () => [rows.value, page.value, pageSize.value, loading.value, total.value],
  { skipWhen: () => loading.value }
)

const dateRange = ref(null)
const keyword = ref('')
const okFilter = ref('')
const statusOptions = [
  { label: '仅成功', value: 'success' },
  { label: '全部', value: '' },
  { label: '仅失败', value: 'fail' }
]
const accountMetaMap = ref({})

async function loadAccounts() {
  try {
    const result = await window.api.listAccounts()
    if (result?.ok && Array.isArray(result.items)) {
      const map = {}
      for (const item of result.items) {
        const account = pickAccountMeta(item)
        if (account) map[account.id] = account.meta
      }
      accountMetaMap.value = map
    } else {
      accountMetaMap.value = {}
    }
  } catch {
    accountMetaMap.value = {}
  }
}

function accountLabel(accountId) {
  const id = String(accountId || '').trim()
  if (!id) return '—'
  const meta = accountMetaMap.value[id]
  if (meta) return normalizeAccountMeta(meta, id, false) || id
  return id.length > 10 ? `${id.slice(0, 8)}…` : id
}

const selectedRowKeys = ref([])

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
  const filter = String(okFilter.value || '').trim().toLowerCase()
  if (filter === 'success' || filter === 'fail') query.okFilter = filter
  return query
}

function search() {
  page.value = 1
  nextTick(() => queryLogs())
}

function reset() {
  keyword.value = ''
  dateRange.value = null
  okFilter.value = ''
  page.value = 1
  nextTick(() => queryLogs())
}

const pageCount = computed(() => Math.max(1, Math.ceil((total.value || 0) / (pageSize.value || 15))))

function formatTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return String(value)
  }
}

function goofishItemUrl(itemId) {
  const id = String(itemId || '').trim()
  return id ? `https://www.goofish.com/item?id=${encodeURIComponent(id)}` : ''
}

const BOUGHT_URL = 'https://www.goofish.com/bought?'

async function openBought(row) {
  const accountId = String(row?.accountId || '').trim()
  if (typeof window.api?.openXianyuGoofishInSession !== 'function') {
    message.error('当前环境无法打开')
    return
  }
  const payload = accountId ? { url: BOUGHT_URL, accountId } : { url: BOUGHT_URL }
  try {
    const result = await window.api.openXianyuGoofishInSession(payload)
    if (!result?.ok) {
      message.warning(result?.msg || '打开失败；请确认该账号已在账号管理登录并保存凭证')
      return
    }
    message.success(accountId ? '已用该秒拍账号打开「我买到的」' : '已打开「我买到的」')
  } catch (error) {
    console.error(error)
    message.error('打开失败')
  }
}

async function openDetail(row) {
  const itemId = String(row?.itemId || '').trim()
  const url = goofishItemUrl(itemId)
  if (!url) {
    message.warning('缺少商品 ID，无法打开详情')
    return
  }
  if (typeof window.api?.openXianyuGoofishInSession !== 'function') {
    message.error('当前环境无法打开')
    return
  }
  const accountId = String(row?.accountId || '').trim()
  const payload = accountId ? { url, accountId } : { url }
  try {
    const result = await window.api.openXianyuGoofishInSession(payload)
    if (!result?.ok) {
      message.warning(result?.msg || '打开失败；请确认该账号已在账号管理登录并保存凭证')
      return
    }
    message.success(accountId ? '已用该秒拍账号打开商品详情' : '已打开商品详情')
  } catch (error) {
    console.error(error)
    message.error('打开详情失败')
  }
}

const columns = computed(() => [
  { type: 'selection', disabled: (row) => !row?.id },
  {
    title: '时间',
    key: 'at',
    width: 168,
    ellipsis: { tooltip: true },
    render: (row) => formatTime(row.at)
  },
  {
    title: '结果',
    key: 'ok',
    width: 108,
    render(row) {
      const ok = !!row.ok
      return h(NTag, { size: 'small', bordered: false, type: ok ? 'success' : 'error' }, () =>
        ok ? '锁单成功' : '未成功'
      )
    }
  },
  { title: '关键词', key: 'keyword', width: 120, ellipsis: { tooltip: true } },
  {
    title: '商品',
    key: 'title',
    minWidth: 220,
    render(row) {
      const pic = collectItemImages(row)[0] || String(row.pic || '').trim()
      const title = String(row.title || '').trim() || '—'
      return h('div', { class: 'flex items-start gap-2 min-w-0' }, [
        pic
          ? h(NImage, {
              width: 44,
              height: 44,
              objectFit: 'cover',
              style: { borderRadius: '6px', flexShrink: 0 },
              src: pic,
              previewDisabled: true,
              imgProps: { referrerPolicy: 'no-referrer' }
            })
          : h('div', { class: 'w-11 h-11 rounded-md bg-[var(--n-color-target)] opacity-30 flex-shrink-0' }),
        h(
          'span',
          { class: 'text-xs leading-snug line-clamp-2 min-w-0 break-words', title },
          title
        )
      ])
    }
  },
  { title: '价格', key: 'price', width: 96, ellipsis: { tooltip: true } },
  {
    title: '商品 ID',
    key: 'itemId',
    width: 132,
    ellipsis: { tooltip: true },
    render(row) {
      const itemId = String(row.itemId || '').trim()
      return itemId
        ? h('span', { class: 'font-mono text-xs' }, itemId)
        : h('span', { class: 'text-xs opacity-50' }, '—')
    }
  },
  {
    title: '秒拍账号',
    key: 'accountId',
    width: 160,
    ellipsis: { tooltip: true },
    render(row) {
      return h('span', { class: 'text-xs' }, accountLabel(row.accountId))
    }
  },
  {
    title: '说明',
    key: 'error',
    width: 360,
    minWidth: 360,
    cellProps: () => ({ style: { verticalAlign: 'top', whiteSpace: 'normal', wordBreak: 'break-word' } }),
    render(row) {
      if (row.ok) {
        const captcha = row.captchaTried ? '（已自动过滑块）' : ''
        return h(
          'span',
          { class: 'text-xs opacity-45 leading-snug break-words' },
          `已在闲鱼抢到单${captcha}`
        )
      }
      const error = String(row.error || '').trim()
      const riskStep = String(row.riskStepLabel || '').trim()
      const failedApi = String(row.failedApi || '').trim()
      const captchaTried = !!row.captchaTried
      const captchaOk = !!row.captchaOk
      const parts = []
      if (riskStep) parts.push(`风控接口：${riskStep}`)
      if (failedApi) parts.push(`接口：${failedApi}`)
      if (captchaTried) parts.push(captchaOk ? '已自动过滑块仍失败' : '自动过滑块未成功')
      if (error) parts.push(error)
      return parts.length
        ? h(
            'span',
            {
              class: 'text-xs leading-snug break-words text-[var(--n-error-color)]',
              style: { whiteSpace: 'pre-line' }
            },
            parts.join('\n')
          )
        : h('span', { class: 'text-xs opacity-50' }, '—')
    }
  },
  {
    title: '操作',
    key: 'actions',
    width: 148,
    fixed: 'right',
    align: 'center',
    render(row) {
      const itemId = String(row?.itemId || '').trim()
      return h('div', { class: 'flex items-center justify-center gap-1 flex-wrap' }, [
        h(
          NButton,
          {
            size: 'tiny',
            tertiary: true,
            type: 'primary',
            disabled: !itemId,
            title: itemId ? '用该秒拍账号打开商品详情页' : '缺少商品 ID',
            onClick: () => void openDetail(row)
          },
          () => '详情'
        ),
        h(
          NButton,
          {
            size: 'tiny',
            tertiary: true,
            title: '用该条记录的秒拍账号，在本软件内打开「我买到的」',
            onClick: () => void openBought(row)
          },
          () => '打开'
        )
      ])
    }
  }
])

async function queryLogs() {
  if (typeof window.api?.querySxjkGrabLogs !== 'function') {
    rows.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const result = await window.api.querySxjkGrabLogs(buildQuery())
    if (result?.ok) {
      total.value = Number(result.total || 0)
      rows.value = Array.isArray(result.items) ? result.items : []
    } else {
      rows.value = []
      total.value = 0
    }
  } catch (error) {
    rows.value = []
    total.value = 0
    console.error(error)
  } finally {
    loading.value = false
  }
}

function deleteSelected() {
  const keys = [...selectedRowKeys.value]
  if (!keys.length) {
    message.warning('请先勾选要删除的记录')
    return
  }
  dialog.warning({
    title: '删除抢单记录',
    content: `确定删除选中的 ${keys.length} 条记录吗？`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        if (typeof window.api?.deleteSxjkGrabLogs !== 'function') {
          message.error('当前环境无法删除')
          return false
        }
        const result = await window.api.deleteSxjkGrabLogs(keys)
        if (!result?.ok) {
          message.error(result?.error || '删除失败')
          return false
        }
        message.success('已删除')
        selectedRowKeys.value = []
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
  dialog.warning({
    title: '清空抢单记录',
    content: '确定清空全部抢单记录吗？',
    positiveText: '清空',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        if (typeof window.api?.clearSxjkGrabLogs !== 'function') {
          message.error('当前环境无法清空')
          return false
        }
        const result = await window.api.clearSxjkGrabLogs()
        if (!result?.ok) {
          message.error(result?.error || '清空失败')
          return false
        }
        message.success('已清空')
        selectedRowKeys.value = []
        await queryLogs()
      } catch (error) {
        console.error(error)
        message.error('清空失败')
        return false
      }
    }
  })
}

function handlePageChange(value) {
  page.value = 1
  nextTick(() => queryLogs())
}

function handlePageSizeChange() {
  queryLogs()
}

function handleAppended() {
  queryLogs()
}

let offAppended = null

onMounted(() => {
  loadAccounts()
  queryLogs()
  window.addEventListener('sxjk-grab-log-appended', handleAppended)
  if (typeof window.api?.onSxjkGrabLogAppended === 'function') {
    offAppended = window.api.onSxjkGrabLogAppended(handleAppended)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('sxjk-grab-log-appended', handleAppended)
  if (typeof offAppended === 'function') offAppended()
})
</script>

<template>
  <div
    class="grab-logs-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
    :style="{ height: '100%' }"
  >
    <div
      class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col"
      :style="{ height: '100%' }"
    >
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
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
            <span class="font-medium">抢单记录</span>
            <n-tag size="small" :bordered="false" :round="false" type="success" class="!rounded-none">
              秒拍
            </n-tag>
          </div>
        </template>
        <template #header-extra>
          <n-space size="small">
            <n-button size="small" tertiary @click="queryLogs">刷新</n-button>
            <n-button size="small" tertiary type="error" @click="clearAll">清空全部</n-button>
          </n-space>
        </template>

        <div class="flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col">
          <div
            class="flex flex-wrap items-end gap-3 pb-3 flex-shrink-0 border-b mb-3"
            :style="{ 'border-color': 'var(--n-border-color)' }"
          >
            <div
              class="w-full min-[480px]:w-auto min-[480px]:min-w-[12rem] flex-1 min-[640px]:flex-none min-[640px]:max-w-[16rem]"
            >
              <div class="text-xs opacity-70 mb-1">关键词 / 标题 / ID</div>
              <n-input
                v-model:value="keyword"
                size="small"
                placeholder="模糊匹配"
                clearable
                @keyup.enter="search"
              />
            </div>
            <div class="w-full min-[480px]:w-auto min-[480px]:min-w-[14rem]">
              <div class="text-xs opacity-70 mb-1">日期</div>
              <n-date-picker
                :value="dateRange"
                type="daterange"
                size="small"
                clearable
                :style="{ width: '100%' }"
                @update:value="(value) => { dateRange = value; search() }"
              />
            </div>
            <div class="w-full min-[480px]:w-auto min-[480px]:min-w-[12rem]">
              <div class="text-xs opacity-70 mb-1">结果</div>
              <n-select
                :value="okFilter"
                size="small"
                :options="statusOptions"
                @update:value="(value) => { okFilter = value; search() }"
              />
            </div>
            <n-space size="small" class="pb-0.5">
              <n-button size="small" type="primary" @click="search">查询</n-button>
              <n-button size="small" secondary @click="reset">重置</n-button>
            </n-space>
          </div>

          <div class="text-xs opacity-60 mb-2 flex-shrink-0">
            记录每次自动秒拍、推送里点锁单等尝试结果。成功表示已在闲鱼抢到单；有订单号会写在说明里。可按时间、关键词和结果筛选。点「详情」打开商品页，「打开」用该秒拍账号进入「我买到的」。
          </div>

          <div ref="tableScrollRef" class="flex-1 min-h-0 min-w-0 overflow-auto">
            <n-data-table
              size="small"
              :loading="loading"
              :columns="columns"
              :data="rows"
              :row-key="(row) => row.id"
              :bordered="false"
              :single-line="false"
              :scroll-x="1620"
              flex-height
              :style="{ height: '100%' }"
              :checked-row-keys="selectedRowKeys"
              @update:checked-row-keys="(keys) => (selectedRowKeys = keys)"
            />
          </div>
          <div
            class="flex flex-wrap items-center justify-between gap-3 pt-3 flex-shrink-0 border-t mt-3"
            :style="{ 'border-color': 'var(--n-border-color)' }"
          >
            <n-space size="small">
              <n-button size="small" secondary :disabled="!selectedRowKeys.length" @click="deleteSelected">
                删除选中
              </n-button>
            </n-space>
            <n-pagination
              :page="page"
              :page-size="pageSize"
              :page-count="pageCount"
              :page-sizes="[10, 15, 30, 50]"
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
