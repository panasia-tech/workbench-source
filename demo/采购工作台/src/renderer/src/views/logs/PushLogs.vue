<script setup>
import {
  computed,
  h,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  watch
} from 'vue'
import {
  NButton,
  NCard,
  NCheckbox,
  NCheckboxGroup,
  NDataTable,
  NDatePicker,
  NImage,
  NInput,
  NModal,
  NPagination,
  NRadioButton,
  NRadioGroup,
  NScrollbar,
  NSelect,
  NSkeleton,
  NSpace,
  NSpin,
  NTag,
  useDialog,
  useMessage,
  useThemeVars
} from 'naive-ui'
import { useGsapTableBodyRows } from '@/composables/useGsapTableBodyRows.js'
import { useSxjkListenStore } from '@/stores/sxjkListen.js'
import { addSellerBlacklist, getGlobalGreeting, prefetchGreetingSellerReportBatch } from '@/api/xySxjk.js'
import {
  getEnablePrivacyMask,
  isAccountLoggedIn,
  normalizeAccountMeta,
  pickAccountMeta
} from '@/utils/account.js'
import {
  applySellerBlacklistPatch,
  getCachedSellerKeys,
  pickSellerBlacklistId
} from '@/utils/seller-blacklist.js'
import { normalizeErrorMsg } from '@/utils/format.js'
import {
  canConfirmBuyMiaopai,
  confirmBuyMiaopai,
  notifyListenStepResult,
  notifyListenStatus,
  notifyLockOrderResult
} from '@/utils/notify.js'
import PushLogItemsDrawer from './PushLogItemsDrawer.vue'
import PushLogWaterfallView from './PushLogWaterfallView.vue'
import PushLogGoofishMenuWrap from './PushLogGoofishMenuWrap.vue'
import {
  PUSH_LOG_CONTEXT,
  createPushLogRenderers,
  itemPicUrls,
  listingPicUrlsForDisplay
} from './push-log-context.js'

const message = useMessage()
const dialog = useDialog()
const listenStore = useSxjkListenStore()
const themeVars = useThemeVars()

const VIEW_MODE_KEY = 'sxjk.pushLogs.listViewMode'
const SEARCH_RECORD_SEEN_KEY = 'sxjk-search-record-feature-seen-v3'
const GUEST_KEY = '__guest__'
const GREETING_INTERVAL_MS = 100
const PUSH_LOG_APPENDED_EVENT = 'sxjk-push-log-appended'
const POLL_CHECK_LOG_APPENDED_EVENT = 'sxjk-poll-check-log-appended'
const MIN_FETCH_MS = 420

function normalizeLockError(error) {
  const text = normalizeErrorMsg(error)
  if (!text) return ''
  return /FAIL_SYS_TOKEN|TOKEN_EXOIRED|TOKEN_EXPIRED|TOKEN_EMPTY|令牌过期/i.test(text)
    ? '闲鱼登录已过期，请到「账号管理」重新登录后再锁单'
    : text
}

function isSellerBlacklisted(value) {
  const key = String(value || '').trim()
  return key ? getCachedSellerKeys().has(key) : false
}

const zoom = ref(true)
async function loadPrivacyMask() {
  try {
    zoom.value = await getEnablePrivacyMask()
  } catch {
    zoom.value = true
  }
}

const rows = ref([])
const viewMode = ref('table')
const waterfallDetailLoading = ref(false)
const loadingMore = ref(false)
const waterfallSentinel = ref(null)
let waterfallObserver = null

try {
  const savedViewMode = localStorage.getItem(VIEW_MODE_KEY)
  if (savedViewMode === 'table' || savedViewMode === 'waterfall') viewMode.value = savedViewMode
} catch {}

const hasMore = computed(() => {
  const totalCount = Number(total.value) || 0
  const loaded = Array.isArray(rows.value) ? rows.value.length : 0
  return totalCount > 0 && loaded < totalCount
})

const viewSwitching = ref(false)
const waterfallFirstLoading = ref(false)
let viewSwitchToken = 0

function waitAtLeast(startedAt, minMs = MIN_FETCH_MS) {
  const remaining = minMs - (Date.now() - startedAt)
  return remaining <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, remaining))
}

watch(
  viewMode,
  (value, oldValue) => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, value)
    } catch {}
    if (value !== oldValue && (value === 'waterfall' || oldValue === 'waterfall')) {
      const token = ++viewSwitchToken
      viewSwitching.value = true
      page.value = 1
      teardownWaterfallObserver()
      nextTick(() => {
        ;(async () => {
          const startedAt = Date.now()
          try {
            await queryPushLogs({ replace: true })
          } finally {
            if (await waitAtLeast(startedAt), token !== viewSwitchToken) return
            viewSwitching.value = false
            await nextTick()
            if (value === 'waterfall') setupWaterfallObserver()
            else teardownWaterfallObserver()
          }
        })()
      })
      return
    }
    if (value === 'waterfall') {
      hydrateWaterfallDetails()
      nextTick(() => setupWaterfallObserver())
    }
  },
  { flush: 'sync' }
)

const pickedByLog = reactive({})
const summaryExpanded = reactive({})
const pickedVersion = ref(0)
const summaryVersion = ref(0)
const drawerShow = ref(false)
const drawerRow = ref(null)
const detailCache = new Map()
const drawerMeta = ref({ keyword: '—', itemCount: 0, filterSummary: '' })

async function loadDetail(row) {
  const id = String(row?.id || '').trim()
  if (!id || (Array.isArray(row?.pushItems) && row.pushItems.length)) return row
  const cached = detailCache.get(id)
  if (cached) {
    const index = rows.value.findIndex((entry) => String(entry?.id || '') === id)
    if (index >= 0) {
      const current = rows.value[index]
      if (!Array.isArray(current?.pushItems) || !current.pushItems.length) {
        rows.value[index] = { ...current, ...cached }
      }
    }
    return cached
  }
  const response = await window.api.getSxjkPushLogDetail({ id })
  if (!response?.ok || !response.entry) throw new Error(String(response?.error || '加载明细失败'))
  const entry = {
    ...row,
    ...response.entry,
    pushItems: Array.isArray(response.entry.pushItems) ? response.entry.pushItems : []
  }
  detailCache.set(id, entry)
  const index = rows.value.findIndex((entry) => String(entry?.id || '') === id)
  if (index >= 0) rows.value[index] = { ...rows.value[index], ...entry }
  return entry
}

async function hydrateWaterfallDetails(options = {}) {
  if (viewMode.value !== 'waterfall') return
  const list = Array.isArray(rows.value) ? rows.value : []
  if (!list.length) return
  const pending = list.filter((row) => {
    const id = String(row?.id || '').trim()
    if (!id || (Array.isArray(row?.pushItems) && row.pushItems.length)) return false
    return Number(row?.itemCount) > 0 || detailCache.has(id)
  })
  if (!pending.length) return
  const quiet = options.quiet === true
  if (!quiet) waterfallDetailLoading.value = true
  try {
    await Promise.all(
      pending.map(async (row) => {
        try {
          await loadDetail(row)
        } catch (error) {
          console.warn('[PushLogs] 瀑布流加载明细失败', row?.id, error)
        }
      })
    )
  } finally {
    if (!quiet) waterfallDetailLoading.value = false
  }
}

function teardownWaterfallObserver() {
  if (waterfallObserver) {
    waterfallObserver.disconnect()
    waterfallObserver = null
  }
}

function setupWaterfallObserver() {
  teardownWaterfallObserver()
  if (viewMode.value !== 'waterfall' || typeof IntersectionObserver === 'undefined') return
  const root = tableScrollRef.value
  const target = waterfallSentinel.value
  if (!root || !target) return
  waterfallObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMoreWaterfall()
    },
    { root, rootMargin: '120px 0px', threshold: 0 }
  )
  waterfallObserver.observe(target)
}

async function loadMoreWaterfall() {
  if (viewMode.value !== 'waterfall') return
  if (tableLoading.value || loadingMore.value || waterfallDetailLoading.value) return
  if (hasMore.value) {
    page.value += 1
    await queryPushLogs({ append: true })
  }
}

const cards = computed(() => {
  const result = []
  for (const row of rows.value || []) {
    const id = String(row?.id || '').trim()
    if (!id) continue
    const cached = detailCache.get(id)
    const merged = cached && Array.isArray(cached.pushItems) ? { ...row, ...cached } : row
    const items = Array.isArray(merged.pushItems) ? merged.pushItems : []
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index]
      const itemId = String(item?.itemId || '').trim() || String(index)
      result.push({ key: `${id}:${itemId}`, item, row: merged, index })
    }
  }
  return result
})

const waterfallSkeletonVisible = computed(() => {
  if (viewMode.value !== 'waterfall') return false
  if (viewSwitching.value || waterfallFirstLoading.value) return true
  return waterfallDetailLoading.value && !cards.value.length
})

const tableSkeletonVisible = computed(() => {
  if (viewMode.value !== 'table') return false
  if (viewSwitching.value || waterfallFirstLoading.value) return true
  return tableLoading.value && !rows.value.length
})

function toggleItem(logId, itemId, checked) {
  const logKey = String(logId || '').trim()
  const itemKey = String(itemId || '').trim()
  if (!logKey || !itemKey) return
  if (!pickedByLog[logKey]) pickedByLog[logKey] = {}
  if (checked) pickedByLog[logKey][itemKey] = true
  else {
    delete pickedByLog[logKey][itemKey]
    if (!Object.keys(pickedByLog[logKey]).length) delete pickedByLog[logKey]
  }
  pickedVersion.value += 1
}

async function openDrawer(row) {
  drawerMeta.value = {
    keyword: String(row?.keyword || '').trim() || '—',
    itemCount: countRowItems(row),
    filterSummary: String(row?.filterSummary || '').trim()
  }
  drawerShow.value = true
  drawerRow.value = { ...row, pushItems: [] }
  try {
    const detailed = await loadDetail(row)
    drawerRow.value = detailed || row
  } catch (error) {
    message.error(String(error?.message || error || '加载明细失败'))
    drawerShow.value = false
    drawerRow.value = null
  }
}

watch(drawerShow, (show) => {
  if (!show) {
    window.setTimeout(() => {
      if (!drawerShow.value) drawerRow.value = null
    }, 320)
  }
})

function toggleDrawerItem(itemId, checked) {
  const logId = String(drawerRow.value?.id || '')
  const itemKey = String(itemId || '').trim()
  if (!logId || !itemKey) return
  if (!pickedByLog[logId]) pickedByLog[logId] = {}
  if (checked) pickedByLog[logId][itemKey] = true
  else {
    delete pickedByLog[logId][itemKey]
    if (!Object.keys(pickedByLog[logId]).length) delete pickedByLog[logId]
  }
  pickedVersion.value += 1
}

const drawerPickedMap = computed(() => {
  pickedVersion.value
  const logId = String(drawerRow.value?.id || '')
  return logId ? pickedByLog[logId] || {} : {}
})

function repushDrawerDing() {
  const row = drawerRow.value
  if (!row) return
  const logId = String(row.id || '')
  const picked = pickedByLog[logId]
  const itemIds = picked && typeof picked === 'object' ? Object.keys(picked).filter((key) => picked[key]) : []
  if (!itemIds.length) {
    message.warning('请先勾选要推送的商品')
    return
  }
  repushDing(row, itemIds)
}

const replayingLogId = ref('')

async function withReplayGuard(logId, action) {
  const key = String(logId || '')
  if (key && !replayingLogId.value) {
    replayingLogId.value = key
    try {
      await action()
    } finally {
      replayingLogId.value = ''
    }
  }
}

function collectPickedRows() {
  const result = []
  for (const row of rows.value) {
    const id = String(row?.id || '')
    const picked = pickedByLog[id]
    if (!picked || typeof picked !== 'object') continue
    const itemIds = Object.keys(picked).filter((key) => picked[key])
    if (itemIds.length) result.push({ row, itemIds })
  }
  return result
}

const hasPickedItems = computed(() => {
  pickedVersion.value
  return collectPickedRows().length ? true : cards.value.length > 0
})

function countRowItems(row) {
  const items = row?.pushItems
  if (Array.isArray(items) && items.length > 0) return items.length
  const count = Number(row?.itemCount)
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
}

const pickedItemTotal = computed(() => {
  pickedVersion.value
  const pickedRows = collectPickedRows()
  if (pickedRows.length) return pickedRows.reduce((sum, entry) => sum + entry.itemIds.length, 0)
  const selected = new Set(selectedRowKeys.value.map((key) => String(key)))
  if (!selected.size) return 0
  let count = 0
  for (const row of rows.value) {
    if (selected.has(String(row?.id || ''))) count += countRowItems(row)
  }
  return count
})

async function repushDing(row, itemIds) {
  const logId = String(row?.id || '')
  if (!logId) return
  await withReplayGuard(logId, async () => {
    let detailed = row
    try {
      detailed = await loadDetail(row)
    } catch (error) {
      message.error(String(error?.message || error || '加载明细失败'))
      return
    }
    const fallbackCount = Array.isArray(itemIds) && itemIds.length ? itemIds.length : countRowItems(detailed)
    const result = await listenStore.replayPushLogDingtalk({
      taskId: detailed.taskId,
      pollAccountId: detailed.pollAccountId,
      pushItems: detailed.pushItems,
      itemIds
    })
    if (result?.skippedNoCredentials) {
      message.warning(result.error || '未发钉钉')
    } else if (result?.ok) {
      const sent = Number(result?.sent)
      const sentCount = Number.isFinite(sent) && sent > 0 ? sent : fallbackCount
      message.success(`已发送 ${sentCount} 个商品到钉钉`)
    } else {
      message.error(result?.error || '发送失败')
    }
  })
}

async function repushToolbar() {
  await withReplayGuard('toolbar', async () => {
    const pickedRows = collectPickedRows()
    if (pickedRows.length) {
      let sentTotal = 0
      let expectedTotal = 0
      const errors = []
      for (const { row, itemIds } of pickedRows) {
        expectedTotal += itemIds.length
        let detailed = row
        try {
          detailed = await loadDetail(row)
        } catch (error) {
          errors.push(String(error?.message || error || '加载明细失败'))
          continue
        }
        const result = await listenStore.replayPushLogDingtalk({
          taskId: detailed.taskId,
          pollAccountId: detailed.pollAccountId,
          pushItems: detailed.pushItems,
          itemIds
        })
        if (result?.ok) {
          const sent = Number(result?.sent)
          sentTotal += Number.isFinite(sent) && sent > 0 ? sent : itemIds.length
        } else {
          errors.push(result?.error || '失败')
        }
      }
      if (sentTotal >= expectedTotal && expectedTotal > 0 && !errors.length) {
        message.success(`已发送 ${sentTotal} 个商品到钉钉`)
      } else if (sentTotal > 0) {
        message.warning(
          `部分成功，已发送 ${sentTotal}/${expectedTotal} 个商品${errors[0] ? `：${errors[0]}` : ''}`.trim()
        )
      } else {
        message.error(errors[0] || '发送失败')
      }
      for (const { row } of pickedRows) {
        const id = String(row?.id || '')
        if (id) delete pickedByLog[id]
      }
      pickedVersion.value += 1
      return
    }

    const selected = [...selectedRowKeys.value]
    if (!selected.length) {
      message.warning('请先勾选记录，或在明细里勾选商品')
      return
    }
    let sentTotal = 0
    let expectedTotal = 0
    const errors = []
    for (const logId of selected) {
      const row = rows.value.find((entry) => entry.id === logId)
      if (!row) continue
      let detailed = row
      try {
        detailed = await loadDetail(row)
      } catch (error) {
        errors.push(String(error?.message || error || '加载明细失败'))
        continue
      }
      const expected = countRowItems(detailed)
      expectedTotal += expected
      const result = await listenStore.replayPushLogDingtalk({
        taskId: detailed.taskId,
        pollAccountId: detailed.pollAccountId,
        pushItems: detailed.pushItems
      })
      if (result?.ok) {
        const sent = Number(result?.sent)
        sentTotal += Number.isFinite(sent) && sent > 0 ? sent : expected
      } else {
        errors.push(result?.error || '失败')
      }
    }
    if (sentTotal >= expectedTotal && expectedTotal > 0 && !errors.length) {
      message.success(`已发送 ${sentTotal} 个商品到钉钉`)
    } else if (sentTotal > 0) {
      message.warning(
        `部分成功，已发送 ${sentTotal}/${expectedTotal} 个商品${errors[0] ? `：${errors[0]}` : ''}`.trim()
      )
    } else {
      message.error(errors[0] || '发送失败')
    }
  })
}

const clearing = ref(false)
const total = ref(0)
const tableLoading = ref(false)
const lockInProgress = ref('')
const page = ref(1)
const pageSize = ref(15)
const tableScrollRef = ref(null)

useGsapTableBodyRows(
  tableScrollRef,
  () => [rows.value, page.value, pageSize.value, tableLoading.value, total.value, viewMode.value],
  { skipWhen: () => tableLoading.value || viewMode.value !== 'table' }
)

const pushDateRange = ref(null)
const pushKeyword = ref('')
const pushStatus = ref('')
const pushStatusOptions = [
  { label: '全部', value: '' },
  { label: '推送成功', value: 'success' },
  { label: '未发钉钉', value: 'skipped' },
  { label: '部分失败', value: 'partial' },
  { label: '推送失败', value: 'fail' }
]

const searchRecordShow = ref(false)
const searchRecordRows = ref([])
const searchRecordLoading = ref(false)
const searchRecordTotal = ref(0)
const searchRecordPage = ref(1)
const searchRecordPageSize = ref(10)
const searchRecordKeyword = ref('')
const searchRecordDateRange = ref(null)
const searchRecordStatus = ref('')
const searchRecordStatusOptions = [
  { label: '全部', value: '' },
  { label: '搜索成功', value: 'success' },
  { label: '搜索失败', value: 'fail' }
]

function shouldShowSearchRecordBadge() {
  try {
    return localStorage.getItem(SEARCH_RECORD_SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

const showSearchRecordBadge = ref(shouldShowSearchRecordBadge())
const searchRecordPageCount = computed(() =>
  Math.max(1, Math.ceil((searchRecordTotal.value || 0) / searchRecordPageSize.value) || 1)
)

function buildSearchRecordQuery() {
  const query = { page: searchRecordPage.value, pageSize: searchRecordPageSize.value }
  const keyword = String(searchRecordKeyword.value || '').trim()
  if (keyword) query.keyword = keyword
  const range = searchRecordDateRange.value
  if (Array.isArray(range) && range.length === 2 && range[0] != null && range[1] != null) {
    query.timeFrom = startOfDay(range[0])
    query.timeTo = endOfDay(range[1])
  }
  const filter = String(searchRecordStatus.value || '').trim()
  if (filter === 'success' || filter === 'fail') query.successFilter = filter
  return query
}

async function querySearchRecords() {
  searchRecordLoading.value = true
  try {
    await loadPrivacyMask()
    const result = await window.api.querySxjkPollCheckLogs(buildSearchRecordQuery())
    if (result?.ok) {
      searchRecordTotal.value = Number(result.total || 0)
      searchRecordRows.value = Array.isArray(result.items) ? result.items : []
    } else {
      searchRecordRows.value = []
      searchRecordTotal.value = 0
      message.error(result?.error || '读取搜索记录失败')
    }
  } catch (error) {
    searchRecordRows.value = []
    searchRecordTotal.value = 0
    console.error(error)
    message.error('读取搜索记录失败')
  } finally {
    searchRecordLoading.value = false
  }
}

function markSearchRecordSeen() {
  showSearchRecordBadge.value = false
  try {
    localStorage.setItem(SEARCH_RECORD_SEEN_KEY, '1')
  } catch {}
}

function openSearchRecords() {
  markSearchRecordSeen()
  searchRecordShow.value = true
  querySearchRecords()
}

function searchSearchRecords() {
  searchRecordPage.value = 1
  querySearchRecords()
}

function resetSearchRecords() {
  searchRecordKeyword.value = ''
  searchRecordDateRange.value = null
  searchRecordStatus.value = ''
  searchRecordPage.value = 1
  querySearchRecords()
}

function changeSearchRecordPageSize() {
  searchRecordPage.value = 1
  querySearchRecords()
}

function clearSearchRecords() {
  dialog.warning({
    title: '清空搜索记录',
    content: '确定清空全部搜索记录吗？此操作不可恢复。',
    positiveText: '清空',
    negativeText: '取消',
    onPositiveClick: async () => {
      if (typeof window.api?.clearSxjkPollCheckLogs !== 'function') return
      const result = await window.api.clearSxjkPollCheckLogs()
      if (result?.ok) {
        message.success('已清空')
        await querySearchRecords()
      } else {
        message.error(result?.error || '清空失败')
      }
    }
  })
}

const searchRecordColumns = computed(() => [
  {
    title: '任务信息',
    key: 'taskInfo',
    minWidth: 340,
    width: 340,
    cellProps: () => ({ class: 'push-log-task-info-td', style: { verticalAlign: 'top', whiteSpace: 'normal' } }),
    render: (row) => renderTaskInfoCell(row)
  },
  {
    title: '过滤汇总',
    key: 'filterSummary',
    minWidth: 220,
    cellProps: () => ({ class: 'push-log-filter-summary-td', style: { verticalAlign: 'top', whiteSpace: 'normal' } }),
    render: (row) => renderFilterSummaryCell(row.filterSummary, { rowId: row.id, collapsible: true })
  },
  {
    title: '结果',
    key: 'success',
    width: 92,
    render: (row) =>
      h(NTag, { size: 'small', bordered: false, type: row.success ? 'success' : 'error' }, () =>
        row.success ? '成功' : '失败'
      )
  },
  {
    title: '说明',
    key: 'error',
    minWidth: 140,
    render(row) {
      if (row.success) return h('span', { class: 'text-xs opacity-45' }, '—')
      const text = String(row.error || '').trim()
      return text
        ? h('span', { class: 'text-xs leading-snug', style: { color: themeVars.value.errorColor } }, text)
        : h('span', { class: 'text-xs opacity-50' }, '—')
    }
  }
])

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

function buildPushQuery() {
  const query = { page: page.value, pageSize: pageSize.value }
  const keyword = String(pushKeyword.value || '').trim()
  if (keyword) query.keyword = keyword
  const range = pushDateRange.value
  if (Array.isArray(range) && range.length === 2 && range[0] != null && range[1] != null) {
    query.timeFrom = startOfDay(range[0])
    query.timeTo = endOfDay(range[1])
  }
  const filter = String(pushStatus.value || '').trim()
  if (filter === 'success' || filter === 'fail' || filter === 'partial' || filter === 'skipped') {
    query.successFilter = filter
  }
  return query
}

function searchPushLogs() {
  page.value = 1
  nextTick(() => queryPushLogs())
}

function resetPushFilters() {
  pushKeyword.value = ''
  pushDateRange.value = null
  pushStatus.value = ''
  page.value = 1
  nextTick(() => queryPushLogs())
}

const pageCount = computed(() => Math.max(1, Math.ceil((total.value || 0) / (pageSize.value || 15))))

const selectedRowKeys = ref([])

function formatTimestamp(value) {
  if (!value) return '—'
  try {
    const date = new Date(value)
    const milliseconds = String(date.getMilliseconds()).padStart(3, '0')
    return `${date.toLocaleString('zh-CN', { hour12: false })}.${milliseconds}`
  } catch {
    return String(value)
  }
}

function formatRelativeTime(value, now = Date.now()) {
  if (!value) return '—'
  let time
  try {
    time = new Date(value).getTime()
  } catch {
    return String(value)
  }
  if (!Number.isFinite(time)) return '—'
  const formatted = formatTimestamp(value)
  const diff = Math.max(0, now - time)
  const minute = 60000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return `刚刚 - ${formatted}`
  if (diff < hour) return `${Math.floor(diff / minute)}分钟前 - ${formatted}`
  if (diff < day) {
    const hours = Math.floor(diff / hour)
    const minutes = Math.floor((diff % hour) / minute)
    return minutes > 0 ? `${hours}小时${minutes}分以前 - ${formatted}` : `${hours}小时以前 - ${formatted}`
  }
  const days = Math.floor(diff / day)
  const hours = Math.floor((diff % day) / hour)
  return hours > 0 ? `${days}天${hours}小时以前 - ${formatted}` : `${days}天以前 - ${formatted}`
}

function goofishItemUrl(itemId) {
  const id = String(itemId || '').trim()
  return id ? `https://www.goofish.com/item?id=${encodeURIComponent(id)}` : ''
}

function goofishPersonalUrl(userId) {
  const id = String(userId || '').trim()
  return id ? `https://www.goofish.com/personal?userId=${encodeURIComponent(id)}` : ''
}

function resolveGoofishPersonalUserIdFromPushItem(item) {
  const plainUserId = String(item?.sellerPlainUserId || '').trim()
  return plainUserId || String(item?.sellerUserId || '').trim()
}

async function openInSession(url, accountId, failKind) {
  const targetUrl = String(url || '').trim()
  if (!targetUrl) return
  if (typeof window.api?.openXianyuGoofishInSession !== 'function') {
    const text =
      failKind === 'seller'
        ? '当前环境无法打开卖家主页'
        : failKind === 'order'
          ? '当前环境无法打开下单页'
          : failKind === 'chat'
            ? '当前环境无法打开聊天页'
            : '当前环境无法打开商品页'
    message.error(text)
    return
  }
  try {
    const account = String(accountId || '').trim()
    const payload =
      account === GUEST_KEY
        ? { url: targetUrl, mode: 'guest' }
        : account
          ? { url: targetUrl, accountId: account }
          : { url: targetUrl }
    const result = await window.api.openXianyuGoofishInSession(payload)
    if (!result?.ok) {
      message.warning(result?.msg || '打开失败；请确认账号已在「账号管理」登录并保存凭证')
    }
  } catch {
    message.error('打开失败')
  }
}

function isLoggedIn(meta) {
  return isAccountLoggedIn(meta)
}

const accountOptions = ref([])
const accountMetaMap = ref({})
const guestReady = ref(false)

const accountMenuOptions = computed(() => {
  const result = []
  for (const option of accountOptions.value) {
    const key = String(option.value)
    const meta = accountMetaMap.value[key]
    result.push({ label: option.label, key, disabled: !isLoggedIn(meta) })
  }
  return result
})

const greetingAccountOptions = computed(() => {
  const result = []
  if (guestReady.value) result.push({ label: '游客', key: GUEST_KEY, disabled: false })
  for (const option of accountMenuOptions.value) result.push(option)
  return result
})

const hasAnyAccount = computed(() => accountMenuOptions.value.length > 0)
const hasAnyAvailableAccount = computed(() =>
  greetingAccountOptions.value.some((option) => !option.disabled)
)

const accountSelectOptions = computed(() =>
  greetingAccountOptions.value.map((option) => ({
    label: option.label,
    value: String(option.key),
    disabled: !!option.disabled
  }))
)

function accountInfo(row) {
  const id = String(row.pollAccountId || '').trim()
  if (!id) return { text: '游客', tip: '游客模式或未记录账号' }
  const meta = accountMetaMap.value[id]
  const tip = `账号 ID：${id}`
  return meta
    ? { text: normalizeAccountMeta(meta, id, zoom.value) || (id.length > 14 ? `${id.slice(0, 12)}…` : id), tip }
    : { text: id.length > 14 ? `${id.slice(0, 12)}…` : id, tip }
}

async function probeGuest() {
  guestReady.value = false
  if (typeof window.api?.getXianyuMtopCookieForTask !== 'function') return
  try {
    const result = await window.api.getXianyuMtopCookieForTask({ mode: 'guest' })
    guestReady.value = !!(result?.ok && String(result.cookie || '').trim())
  } catch {
    guestReady.value = false
  }
}

async function refreshAccounts() {
  await loadPrivacyMask()
  await probeGuest()
  if (typeof window.api?.listAccounts !== 'function') {
    accountOptions.value = []
    accountMetaMap.value = {}
    return
  }
  try {
    const result = await window.api.listAccounts()
    if (result?.ok && Array.isArray(result.items)) {
      const metaMap = {}
      accountOptions.value = result.items
        .map((item) => {
          const account = pickAccountMeta(item)
          if (!account) return { label: '账号', value: '' }
          metaMap[account.id] = account.meta
          return { label: normalizeAccountMeta(account.meta, account.id, zoom.value), value: account.id }
        })
        .filter((option) => String(option.value || '').trim())
      accountMetaMap.value = metaMap
      listenStore.hydrateGoofishImWarmupFromAccountList(result.items)
    } else {
      accountOptions.value = []
      accountMetaMap.value = {}
    }
  } catch {
    accountOptions.value = []
    accountMetaMap.value = {}
  }
}

function openWithAccount(accountId, url, failKind) {
  const targetUrl = String(url || '').trim()
  const account = String(accountId || '').trim()
  if (!targetUrl) return
  if (account === GUEST_KEY) {
    if (!guestReady.value) {
      message.warning('游客还没有可用登录状态，请先在全域监听完成游客授权')
      return
    }
  } else if (account) {
    const meta = accountMetaMap.value[account]
    if (!isLoggedIn(meta)) {
      message.warning('该账号未登录或已过期，请到「账号管理」重新登录')
      return
    }
  }
  openInSession(targetUrl, account, failKind)
}

function buildChatUrl(itemId, peerUserId, spm = 'a21ybx.item.want.1.50903da65Xt1c3') {
  const id = String(itemId || '').trim()
  const peer = String(peerUserId || '').trim()
  const spmValue = String(spm || 'a21ybx.item.want.1.50903da65Xt1c3').trim()
  if (!id || !peer || !spmValue) return ''
  const params = new URLSearchParams()
  params.set('spm', spmValue)
  params.set('itemId', id)
  params.set('peerUserId', peer)
  return `https://www.goofish.com/im?${params.toString()}`
}

const PLAIN_USER_ID_RE = /^\d{6,20}$/

function isStrongChatDebugEnabled() {
  try {
    const value = localStorage.getItem('sxjk_strong_chat_debug')
    if (value === '0') return false
    if (value === '1') return true
  } catch {}
  return false
}

function logStrongChat(step, payload = {}) {
  if (isStrongChatDebugEnabled()) console.info('[sxjk-strong-chat]', step, payload)
}

async function lookupPlainUserId(sellerKey) {
  const key = String(sellerKey || '').trim().slice(0, 256)
  if (!key || typeof window.api?.sxjkSellerPlainMapLookup !== 'function') return ''
  try {
    const result = await window.api.sxjkSellerPlainMapLookup({ sellerKey: key })
    const plainUserId = String(result?.plainUserId || '').trim()
    return result?.ok && result.hit && PLAIN_USER_ID_RE.test(plainUserId) ? plainUserId : ''
  } catch {
    return ''
  }
}

async function persistSellerPlainMapping(prefSellerKey, peerUserId, nick, avatar) {
  const peer = String(peerUserId || '').trim()
  if (!PLAIN_USER_ID_RE.test(peer)) return
  let key = String(prefSellerKey || '').trim().slice(0, 256)
  if (!key) key = peer.slice(0, 256)
  try {
    await prefetchGreetingSellerReportBatch(
      {
        rows: [
          {
            sellerKey: key,
            peerUserId: peer,
            nick: String(nick || '').trim().slice(0, 120),
            avatar: String(avatar || '').trim().slice(0, 512)
          }
        ]
      },
      { custom: { silentError: true } }
    )
  } catch {}
}

async function resolvePeerForChat(itemId, accountId, options = {}) {
  const prefSellerKey = String(options?.prefSellerKey ?? '').trim()
  const listingNick = String(options?.listingNick ?? '').trim()
  const listingAvatar = String(options?.listingAvatar ?? '').trim()
  const plainSellerId = String(options?.plainSellerId ?? '').trim()
  const forceUserPageHead = options?.forceMtopUserPageHead === true
  const targetItemId = String(itemId || '').trim()
  const targetAccountId = String(accountId || '').trim()
  const useGuest = targetAccountId === GUEST_KEY
  logStrongChat('start', {
    itemId: targetItemId,
    accountId: targetAccountId,
    useGuest,
    prefSellerKey,
    plainSellerIdOpt: plainSellerId,
    forceMtopUserPageHead: forceUserPageHead
  })
  if (!targetItemId) return { ok: false, msg: '缺少商品 ID', source: 'failed' }
  if (!targetAccountId) return { ok: false, msg: '请选择账号或游客', source: 'failed' }
  if (!useGuest) {
    const meta = accountMetaMap.value[targetAccountId]
    if (!isLoggedIn(meta)) {
      return { ok: false, msg: '该账号未登录或已过期，请到「账号管理」重新登录', source: 'failed' }
    }
  }
  if (!forceUserPageHead) {
    const direct = String(plainSellerId || '').trim()
    if (PLAIN_USER_ID_RE.test(direct)) {
      logStrongChat('hit', { source: 'push_item', peerUserId: direct })
      persistSellerPlainMapping(prefSellerKey, direct, listingNick, listingAvatar)
      return { ok: true, peerUserId: direct, source: 'push_item' }
    }
    if (prefSellerKey) {
      logStrongChat('lookup_db', { prefSellerKey })
      const found = await lookupPlainUserId(prefSellerKey)
      if (found && PLAIN_USER_ID_RE.test(found)) {
        logStrongChat('hit', { source: 'server_db', peerUserId: found })
        return { ok: true, peerUserId: found, source: 'server_db' }
      }
      logStrongChat('miss_db', { prefSellerKey })
    }
  }
  if (forceUserPageHead && !prefSellerKey) {
    return { ok: false, msg: '缺少列表侧卖家标识，无法用 user.page.head 解析', source: 'failed' }
  }
  if (typeof window.api?.getXianyuMtopCookieForTask !== 'function') {
    return { ok: false, msg: '当前环境无法读取账号 Cookie', source: 'failed' }
  }
  const cookieResult = useGuest
    ? await window.api.getXianyuMtopCookieForTask({ mode: 'guest' })
    : await window.api.getXianyuMtopCookieForTask({ mode: 'account', accountId: targetAccountId })
  if (!cookieResult?.ok || !String(cookieResult.cookie || '').trim()) {
    return {
      ok: false,
      msg:
        String(cookieResult?.msg || '').trim() ||
        (useGuest ? '游客还没有可用登录状态，请先在全域监听完成游客授权' : '无法读取该账号的闲鱼 Cookie'),
      source: 'failed'
    }
  }
  logStrongChat('fetch_mtop', {
    itemId: targetItemId,
    sellerKey: prefSellerKey || null,
    accountId: useGuest ? 'guest' : targetAccountId,
    branch: 'user.page.head'
  })
  const loading = message.loading('正在获取卖家信息…', { duration: 0 })
  try {
    const api = window.api?.sxjkMtopPcItemSeller
    if (typeof api !== 'function') {
      message.warning('当前环境无法本机解析卖家')
      return
    }
    const result = await api({
      itemId: targetItemId,
      sellerKey: prefSellerKey || undefined,
      accountId: useGuest ? undefined : targetAccountId,
      client_mtop_cookie: cookieResult.cookie,
      cookie: cookieResult.cookie,
      forceUserPageHead: forceUserPageHead || undefined
    })
    const peerUserId = String(result?.sellerUserId || '').trim()
    const source = result?.fromUserPageHead ? 'mtop_user_page_head' : 'failed'
    logStrongChat('mtop_result', {
      ok: result?.ok,
      source,
      peerUserId: peerUserId || null,
      httpStatus: result?.httpStatus,
      error: result?.error || null
    })
    if (!result?.ok || !PLAIN_USER_ID_RE.test(peerUserId)) {
      return { ok: false, msg: String(result?.error || '').trim() || '未解析到卖家 id', source: 'failed' }
    }
    const nick = String(result?.nick || '').trim() || listingNick
    const avatar = String(result?.avatar || '').trim() || listingAvatar
    const spm = String(result?.spm || '').trim()
    persistSellerPlainMapping(prefSellerKey, peerUserId, nick, avatar)
    return { ok: true, peerUserId, spm, source }
  } finally {
    loading.destroy()
  }
}

async function openStrongChat(itemId, accountId, options = {}) {
  const targetItemId = String(itemId || '').trim()
  const targetAccountId = String(accountId || '').trim()
  const useGuest = targetAccountId === GUEST_KEY
  if (!targetItemId) {
    message.warning('缺少商品 ID')
    return
  }
  if (!targetAccountId) return
  const peer = await resolvePeerForChat(targetItemId, targetAccountId, {
    ...options,
    forceMtopUserPageHead: true
  })
  if (!peer.ok) {
    logStrongChat('abort', { msg: peer.msg, source: peer.source || 'failed' })
    message.warning(peer.msg)
    return
  }
  const url = buildChatUrl(targetItemId, peer.peerUserId, peer.spm)
  logStrongChat('open', { source: peer.source, peerUserId: peer.peerUserId, url: url || null })
  if (!url) {
    message.warning('无法拼接聊天链接')
    return
  }
  await openInSession(url, useGuest ? GUEST_KEY : targetAccountId, 'chat')
}

function dispatchGrabLogAppended() {
  try {
    window.dispatchEvent(new CustomEvent('sxjk-grab-log-appended'))
  } catch {}
}

async function lockOrder(itemId, accountId, options = {}) {
  const targetItemId = String(itemId || '').trim()
  const targetAccountId = String(accountId || '').trim()
  const prefSellerKey = String(options?.prefSellerKey ?? '').trim()
  const listingNick = String(options?.listingNick ?? '').trim()
  const listingAvatar = String(options?.listingAvatar ?? '').trim()
  const plainSellerId = String(options?.plainSellerId ?? '').trim()
  if (!targetItemId) {
    message.warning('缺少商品 ID')
    return
  }
  if (!targetAccountId) return
  const meta = accountMetaMap.value[targetAccountId]
  if (!isLoggedIn(meta)) {
    message.warning('该账号未登录或已过期，请到「账号管理」重新登录')
    return
  }
  if (!canConfirmBuyMiaopai()) {
    message.error('当前环境不支持锁单')
    return
  }
  if (lockInProgress.value) {
    message.warning('已有锁单在进行，请稍候')
    return
  }
  lockInProgress.value = targetItemId
  const loading = message.loading('正在锁单…', { duration: 0 })
  try {
    const plain = String(plainSellerId || '').trim()
    if (PLAIN_USER_ID_RE.test(plain)) {
      persistSellerPlainMapping(prefSellerKey, plain, listingNick, listingAvatar)
    } else if (prefSellerKey && !(await lookupPlainUserId(prefSellerKey))) {
      if (typeof window.api?.getXianyuMtopCookieForTask !== 'function') {
        message.error('当前环境无法读取账号 Cookie')
        return
      }
      const cookieResult = await window.api.getXianyuMtopCookieForTask({
        mode: 'account',
        accountId: targetAccountId
      })
      if (!cookieResult?.ok || !String(cookieResult.cookie || '').trim()) {
        message.warning(String(cookieResult?.msg || '').trim() || '无法读取该账号的闲鱼 Cookie')
        return
      }
      console.info('[锁单调试]', {
        step: '核对卖家',
        api: 'mtop.idle.web.user.page.head',
        itemId: targetItemId,
        accountId: targetAccountId
      })
      const api = window.api?.sxjkMtopPcItemSeller
      if (typeof api !== 'function') {
        message.warning('当前环境无法本机解析卖家')
        return
      }
      const result = await api({
        itemId: targetItemId,
        sellerKey: prefSellerKey || undefined,
        accountId: targetAccountId,
        client_mtop_cookie: cookieResult.cookie,
        cookie: cookieResult.cookie
      })
      const sellerUserId = String(result?.sellerUserId || '').trim()
      if (!result?.ok || !PLAIN_USER_ID_RE.test(sellerUserId)) {
        const errorText = normalizeLockError(result?.error || result?.msg || result) || '未解析到卖家 id，无法锁单'
        console.warn('[锁单调试]', {
          step: '核对卖家',
          api: 'mtop.idle.web.user.page.head',
          ok: false,
          itemId: targetItemId,
          accountId: targetAccountId,
          error: errorText
        })
        message.warning(`核对卖家失败（mtop.idle.web.user.page.head）\n${errorText}`, { duration: 8000 })
        return
      }
      console.info('[锁单调试]', {
        step: '核对卖家',
        api: 'mtop.idle.web.user.page.head',
        ok: true,
        itemId: targetItemId,
        accountId: targetAccountId
      })
      const nick = String(result?.nick || '').trim() || listingNick
      const avatar = String(result?.avatar || '').trim() || listingAvatar
      persistSellerPlainMapping(prefSellerKey, sellerUserId, nick, avatar)
    }
    console.info('[锁单调试]', { step: '开始锁单', itemId: targetItemId, accountId: targetAccountId })
    console.info('[锁单调试]', { step: 'IPC调用开始', itemId: targetItemId, accountId: targetAccountId })
    const result = await confirmBuyMiaopai({
      accountId: targetAccountId,
      itemId: targetItemId,
      title: options.title,
      price: options.price,
      grabLog: { keyword: options.keyword, city: options.city, pic: options.pic }
    })
    const errorText = normalizeLockError(result?.error || result?.msg || result)
    if (result?.ok) {
      console.info('[锁单调试]', {
        step: '锁单结束',
        ok: true,
        itemId: targetItemId,
        accountId: targetAccountId,
        orderId: result?.orderId || '',
        debugSteps: Array.isArray(result?.debugSteps) ? result.debugSteps : []
      })
      notifyLockOrderResult({ r: result, messageApi: message })
      dispatchGrabLogAppended()
    } else {
      console.warn('[锁单调试]', {
        step: '锁单结束',
        ok: false,
        itemId: targetItemId,
        accountId: targetAccountId,
        failedStep: result?.failedStep || '',
        failedApi: result?.failedApi || '',
        riskStepLabel: result?.riskStepLabel || '',
        captchaTried: !!result?.captchaTried,
        debugSteps: Array.isArray(result?.debugSteps) ? result.debugSteps : [],
        error: errorText
      })
      notifyListenStatus({ r: { ...result, error: errorText || '锁单未完成' }, messageApi: message })
      dispatchGrabLogAppended()
    }
  } catch (error) {
    const errorText = normalizeLockError(error) || '锁单失败'
    message.error(errorText, { duration: 8000 })
    dispatchGrabLogAppended()
  } finally {
    loading.destroy()
    lockInProgress.value = ''
  }
}

const greetingShow = ref(false)
const greetingItemId = ref('')
const greetingItemInfo = ref({ plainSellerId: '', prefSellerKey: '', listingNick: '', listingAvatar: '' })
const greetingAccount = ref(null)
const greetingLoading = ref(false)
const greetingScripts = ref([])
const greetingSelectedIds = ref([])
const greetingSending = ref(false)
const greetingConnecting = ref(false)
let greetingWarmupToken = 0

const greetingSendDisabled = computed(() => {
  const account = String(greetingAccount.value ?? '').trim()
  if (!account) return true
  if (account === GUEST_KEY) {
    if (!guestReady.value) return true
  } else if (!listenStore.goofishImWarmupOkByAccountId[account]) {
    return true
  }
  return !(Array.isArray(greetingSelectedIds.value) && greetingSelectedIds.value.length >= 1) || greetingSending.value || greetingConnecting.value
})

function openGreeting(info) {
  greetingItemId.value = String(info?.itemId || '').trim()
  greetingItemInfo.value = {
    plainSellerId: String(info?.plainSellerId || ''),
    prefSellerKey: String(info?.prefSellerKey || ''),
    listingNick: String(info?.listingNick || ''),
    listingAvatar: String(info?.listingAvatar || '')
  }
  const accountId = String(info?.accountId || '').trim()
  greetingAccount.value = null
  greetingSelectedIds.value = []
  ;(async () => {
    await refreshAccounts()
    greetingShow.value = true
    loadGreetingScripts()
    if (accountId) {
      if (accountId === GUEST_KEY) {
        if (guestReady.value) greetingAccount.value = accountId
        else message.warning('游客登录状态不可用，请在弹窗里重新选择')
      } else {
        const meta = accountMetaMap.value[accountId]
        if (isLoggedIn(meta)) greetingAccount.value = accountId
        else message.warning('该账号未登录或已过期，请在弹窗里重新选择')
      }
    }
  })()
}

async function loadGreetingScripts() {
  greetingLoading.value = true
  try {
    const list = []
    let currentPage = 1
    const pageSizeValue = 100
    let totalCount = Infinity
    while (list.length < totalCount && currentPage <= 30) {
      const result = await getGlobalGreeting(
        { page: currentPage, pageSize: pageSizeValue, _t: Date.now() },
        { custom: { silentError: true } }
      )
      const pageItems = Array.isArray(result?.list) ? result.list : []
      list.push(...pageItems)
      const count = Number(result?.total)
      totalCount = Number.isFinite(count) ? count : pageItems.length
      if (!pageItems.length || pageItems.length < pageSizeValue) break
      currentPage += 1
    }
    greetingScripts.value = list
  } catch {
    greetingScripts.value = []
  } finally {
    greetingLoading.value = false
  }
}

watch(greetingAccount, async (value) => {
  const accountId = String(value ?? '').trim()
  if (!accountId) {
    greetingConnecting.value = false
    return
  }
  if (accountId === GUEST_KEY) {
    greetingConnecting.value = false
    if (!guestReady.value) {
      await probeGuest()
      if (!guestReady.value) message.warning('游客还没有可用登录状态，请先在全域监听完成游客授权')
    }
    return
  }
  const meta = accountMetaMap.value[accountId]
  if (!isLoggedIn(meta)) {
    message.warning('该账号未登录或已过期，请到「账号管理」重新登录')
    return
  }
  if (listenStore.goofishImWarmupOkByAccountId[accountId]) return
  if (typeof window.api?.sxjkGoofishImWarmup !== 'function') {
    message.warning('当前版本不支持私聊连接预热')
    return
  }
  const token = ++greetingWarmupToken
  greetingConnecting.value = true
  const loading = message.loading('正在连接闲鱼私聊…', { duration: 0 })
  try {
    const result = await window.api.sxjkGoofishImWarmup({ accountId, openImWindowDirect: false })
    if (token !== greetingWarmupToken) return
    if (!result?.ok) {
      message.warning(String(result?.msg || '闲鱼私聊连接失败'))
      return
    }
    listenStore.markGoofishImWarmupOk(accountId)
    message.success('已连上私聊，请勾选话术后发送', { duration: 2800 })
  } catch (error) {
    if (token !== greetingWarmupToken) return
    message.error(String(error?.message || error))
  } finally {
    try {
      loading?.destroy?.()
    } catch {}
    if (token === greetingWarmupToken) greetingConnecting.value = false
  }
})

async function buildGreetingSteps() {
  if (!greetingScripts.value.length) await loadGreetingScripts()
  const selected = Array.isArray(greetingSelectedIds.value)
    ? greetingSelectedIds.value.map((value) => Math.floor(Number(value))).filter((value) => value > 0)
    : []
  const selectedSet = new Set(selected)
  const scriptMap = new Map(greetingScripts.value.map((script) => [Math.floor(Number(script.id)), script]))
  const steps = []
  for (const script of greetingScripts.value) {
    const id = Math.floor(Number(script.id))
    if (!selectedSet.has(id)) continue
    const found = scriptMap.get(id)
    if (!found) return { ok: false, msg: '有话术在列表里找不到，请稍后重试' }
    if (found.greetingType === 'image') {
      const imageUrl = String(found.imageUrl ?? '').trim()
      const width = Number(found.imageWidth)
      const height = Number(found.imageHeight)
      if (!imageUrl || !/^https:\/\//i.test(imageUrl) || !Number.isFinite(width) || width < 1 || !Number.isFinite(height) || height < 1) {
        return { ok: false, msg: `话术 #${id} 图片信息不完整` }
      }
      steps.push({
        kind: 'image',
        imageUrl: imageUrl.slice(0, 2048),
        imageWidth: Math.floor(width),
        imageHeight: Math.floor(height)
      })
      continue
    }
    const text = String(found.textContent ?? '').trim().replace(/\s+/g, ' ')
    if (!text) return { ok: false, msg: `话术 #${id} 文字为空` }
    steps.push({ kind: 'text', text: text.slice(0, 500) })
  }
  return steps.length ? { ok: true, steps } : { ok: false, msg: '没有可发送的打招呼内容' }
}

async function sendGreeting() {
  if (greetingSendDisabled.value) return
  const account = String(greetingAccount.value ?? '').trim()
  const itemId = String(greetingItemId.value || '').trim()
  if (!account || !itemId) return
  if (typeof window.api?.sxjkGoofishImTestSend !== 'function') {
    message.error('当前版本不支持打招呼发送')
    return
  }
  greetingSending.value = true
  const loading = message.loading('正在解析卖家并发送…', { duration: 0 })
  const useGuest = account === GUEST_KEY
  const sendAccountId = useGuest ? 'guest' : account
  try {
    const peer = await resolvePeerForChat(itemId, account, greetingItemInfo.value)
    if (!peer.ok) {
      message.warning(peer.msg)
      return
    }
    const peerUserId = peer.peerUserId
    const built = await buildGreetingSteps()
    if (!built.ok) {
      message.warning(built.msg)
      return
    }
    const { steps } = built
    for (let index = 0; index < steps.length; index += 1) {
      if (index > 0) await new Promise((resolve) => setTimeout(resolve, GREETING_INTERVAL_MS))
      const step = steps[index]
      const payload =
        step.kind === 'text'
          ? { accountId: sendAccountId, peerUserId, itemId, text: step.text }
          : {
              accountId: sendAccountId,
              peerUserId,
              itemId,
              imageUrl: step.imageUrl,
              imageWidth: step.imageWidth,
              imageHeight: step.imageHeight
            }
      const result = await window.api.sxjkGoofishImTestSend(payload)
      if (!result?.ok) {
        if (!useGuest) listenStore.clearGoofishImWarmupOk(account)
        notifyListenStepResult({ r: result, messageApi: message, stepIndex: index + 1 })
        return
      }
    }
    message.success(`已发出 ${steps.length} 条打招呼（间隔 ${GREETING_INTERVAL_MS}ms），请到闲鱼确认`)
    greetingShow.value = false
  } catch (error) {
    if (!useGuest) listenStore.clearGoofishImWarmupOk(account)
    message.error(normalizeErrorMsg(error) || '打招呼发送失败')
  } finally {
    try {
      loading?.destroy?.()
    } catch {}
    greetingSending.value = false
  }
}

async function blacklistSellerFromPush(item) {
  const sellerKey = String(item?.sellerBlacklistId || item?.sellerUserId || '').trim()
  if (!sellerKey) {
    message.warning('这条记录缺少列表侧卖家标识，无法拉黑')
    return
  }
  let plainUserId = String(item?.sellerPlainUserId || '').trim()
  const preferredKey = pickSellerBlacklistId(item)
  if (!plainUserId && preferredKey && typeof window.api?.sxjkSellerPlainMapLookup === 'function') {
    try {
      const result = await window.api.sxjkSellerPlainMapLookup({ sellerKey: preferredKey })
      const found = String(result?.plainUserId || '').trim()
      if (result?.ok && result.hit && /^\d{6,20}$/.test(found)) plainUserId = found
    } catch {}
  }
  try {
    if (await isSellerBlacklisted(sellerKey)) {
      message.info('这个卖家已经在黑名单里了')
      return
    }
    const nick = String(item?.seller || '').trim().slice(0, 120)
    await addSellerBlacklist(
      {
        userId: sellerKey,
        ...(plainUserId ? { plainUserId } : {}),
        ...(nick ? { nick } : {}),
        avatar: String(item?.sellerAvatar || '').trim().slice(0, 512)
      },
      { custom: { silentError: true } }
    )
    applySellerBlacklistPatch({ patch: 'delta', added: [nick ? { sellerKey, nick } : { sellerKey }] })
    message.success('已加入黑名单')
  } catch (error) {
    console.error(error)
    message.error(normalizeErrorMsg(error) || '保存失败')
  }
}

function renderTaskInfoCell(row) {
  const timeText = formatRelativeTime(row.at)
  const keyword = String(row.keyword || '').trim() || '—'
  const { text, tip } = accountInfo(row)
  const isGuest = text === '游客'
  return h('div', { class: 'push-log-task-info' }, [
    h('div', { class: 'push-log-task-info__kw', title: keyword }, keyword),
    h('div', { class: 'push-log-task-info__meta' }, [
      h('span', { class: 'push-log-task-info__label' }, '账号'),
      h(
        'span',
        {
          class: ['push-log-task-info__value', isGuest ? 'push-log-task-info__value--guest' : ''],
          title: tip
        },
        text
      )
    ]),
    h('div', { class: 'push-log-task-info__meta push-log-task-info__meta--time' }, [
      h('span', { class: 'push-log-task-info__label', style: { color: themeVars.value.textColor3 } }, '时间'),
      h(
        'span',
        {
          class: 'push-log-task-info__value push-log-task-info__value--time',
          style: { color: themeVars.value.infoColor }
        },
        timeText
      )
    ])
  ])
}

const rendererCtx = {
  PushLogGoofishMenuWrap,
  themeVars,
  summaryExpanded,
  summaryVersion,
  menuAvailable: hasAnyAvailableAccount,
  menuOptions: greetingAccountOptions,
  strongChatAvailable: hasAnyAvailableAccount,
  strongChatOptions: greetingAccountOptions,
  lockOrderAvailable: hasAnyAccount,
  lockOrderOptions: accountMenuOptions,
  greetingSending,
  lockInProgress,
  refreshAccounts,
  openWithAccount,
  openInSession,
  openStrongChat,
  lockOrder,
  openGreeting,
  blacklistSellerFromPush,
  goofishItemUrl,
  goofishPersonalUrl,
  resolveGoofishPersonalUserIdFromPushItem,
  itemPicUrls,
  listingPicUrlsForDisplay
}

Object.assign(rendererCtx, createPushLogRenderers(rendererCtx))
provide(PUSH_LOG_CONTEXT, rendererCtx)

const { renderFilterSummaryCell } = rendererCtx

function renderDetailButton(row, { block = false, text = false } = {}) {
  const count = countRowItems(row)
  return count <= 0
    ? h('span', { class: 'text-xs opacity-50' }, '—')
    : h(
        NButton,
        {
          size: 'tiny',
          type: 'primary',
          text,
          secondary: !text,
          block,
          onClick: (event) => {
            event?.stopPropagation?.()
            openDrawer(row)
          }
        },
        { default: () => `查看明细（${count}）` }
      )
}

function renderItemsSummary(row) {
  const count = countRowItems(row)
  return h('div', { class: 'push-log-row-items-summary min-w-0' }, [
    h('div', { class: 'flex items-center gap-1.5 flex-wrap' }, [
      count > 0
        ? h(NTag, { size: 'small', bordered: false, type: 'primary' }, () => `${count} 条`)
        : h('span', { class: 'text-xs opacity-50' }, '—'),
      count > 0 ? renderDetailButton(row, { text: true }) : null
    ].filter(Boolean))
  ])
}

function rowStatus(row) {
  if (row?.dingtalkSkipped) return 'skipped'
  if (row?.success) return 'success'
  const count = Number(row?.itemCount)
  return (Number.isFinite(count) && count > 0 ? count : 0) > 0 ? 'partial' : 'fail'
}

const columns = computed(() => {
  pickedVersion.value
  summaryVersion.value
  return [
    { type: 'selection', fixed: 'left', width: 60, align: 'center' },
    {
      title: '任务信息',
      key: 'taskInfo',
      minWidth: 340,
      width: 340,
      cellProps: () => ({ class: 'push-log-task-info-td', style: { verticalAlign: 'top', whiteSpace: 'normal' } }),
      render: (row) => renderTaskInfoCell(row)
    },
    {
      title: '过滤汇总',
      key: 'filterSummary',
      width: 200,
      cellProps: () => ({ class: 'push-log-filter-summary-td', style: { verticalAlign: 'top', whiteSpace: 'normal' } }),
      render: (row) => renderFilterSummaryCell(row.filterSummary, { rowId: row.id, collapsible: true })
    },
    {
      title: '明细',
      key: 'itemsDetail',
      minWidth: 168,
      width: 200,
      cellProps: () => ({ class: 'push-log-items-detail-td', style: { verticalAlign: 'top', whiteSpace: 'normal' } }),
      render: (row) => renderItemsSummary(row)
    },
    {
      title: '状态',
      key: 'success',
      width: 108,
      cellProps: () => ({ style: { verticalAlign: 'top' } }),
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
      title: '推送钉钉',
      key: 'dingReplay',
      width: 100,
      align: 'center',
      cellProps: () => ({ style: { verticalAlign: 'top' } }),
      render(row) {
        const id = String(row?.id || '')
        const loading = replayingLogId.value === id
        const disabled = !!replayingLogId.value && replayingLogId.value !== id
        return h(
          NButton,
          {
            size: 'tiny',
            type: 'primary',
            secondary: true,
            loading,
            disabled,
            onClick: () => void repushDing(row)
          },
          { default: () => '推送' }
        )
      }
    },
    {
      title: '失败原因',
      key: 'error',
      minWidth: 300,
      cellProps: () => ({ class: 'push-log-error-td', style: { verticalAlign: 'top' } }),
      render(row) {
        if (row.dingtalkSkipped) {
          return h(
            'span',
            { class: 'text-xs text-[var(--n-text-color-2)] push-log-error-text' },
            '本任务未开启钉钉推送或未绑定机器人，未向群发送'
          )
        }
        if (row.success) return h('span', { class: 'text-xs opacity-45' }, '—')
        const text = String(row.error || '').trim()
        return text
          ? h('span', { class: 'text-xs text-[var(--n-error-color)] push-log-error-text' }, text)
          : h('span', { class: 'text-xs opacity-50' }, '—')
      }
    },
    {
      title: '操作',
      key: 'itemsDetailAction',
      width: 108,
      fixed: 'right',
      align: 'center',
      cellProps: () => ({ class: 'push-log-items-detail-action-td', style: { verticalAlign: 'top' } }),
      render: (row) => renderDetailButton(row, { block: true })
    }
  ]
})

async function queryPushLogs(options = {}) {
  await loadPrivacyMask()
  const append = options.append === true && viewMode.value === 'waterfall' && page.value > 1
  const query = buildPushQuery()
  if (typeof window.api?.querySxjkPushLogs !== 'function') {
    rows.value = []
    total.value = 0
    return
  }
  const startedAt = Date.now()
  const firstLoad = !append && (viewSwitching.value || !rows.value.length)
  if (append) loadingMore.value = true
  else {
    tableLoading.value = true
    if (firstLoad) waterfallFirstLoading.value = true
  }
  try {
    const result = await window.api.querySxjkPushLogs(query)
    if (result?.ok) {
      total.value = Number(result.total || 0)
      const items = Array.isArray(result.items) ? result.items : []
      if (append) {
        const existing = new Set((rows.value || []).map((row) => String(row?.id || '').trim()).filter(Boolean))
        const fresh = items.filter((row) => {
          const id = String(row?.id || '').trim()
          return id && !existing.has(id)
        })
        rows.value = [...(rows.value || []), ...fresh]
        if (!fresh.length) total.value = (rows.value || []).length
      } else {
        rows.value = items
      }
    } else if (!append) {
      rows.value = []
      total.value = 0
      console.warn('[PushLogs] 查询返回非 ok', result)
    }
  } catch (error) {
    if (append) {
      if (page.value > 1) page.value -= 1
    } else {
      rows.value = []
      total.value = 0
    }
    console.error('[PushLogs] querySxjkPushLogs 异常', error)
  }
  if (viewMode.value === 'waterfall') {
    await hydrateWaterfallDetails({ quiet: append })
    nextTick(() => setupWaterfallObserver())
  }
  await waitAtLeast(startedAt)
  if (append) loadingMore.value = false
  else {
    tableLoading.value = false
    waterfallFirstLoading.value = false
  }
}

function deleteSelectedPushLogs() {
  const keys = [...selectedRowKeys.value]
  if (!keys.length) {
    message.warning('请先勾选要删除的日志')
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
          '删除以后，可能以前推送的数据会重新推送。'
        )
      ]),
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        if (typeof window.api?.deleteSxjkPushLogs !== 'function') {
          message.error('当前环境无法删除推送日志')
          return false
        }
        const result = await window.api.deleteSxjkPushLogs(keys)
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
        await listenStore.loadPushedItemIds()
        await listenStore.clearSearchListingSnapshots()
        await listenStore.reloadTasksFromDisk()
        await queryPushLogs()
      } catch (error) {
        console.error(error)
        message.error('删除失败')
        return false
      }
    }
  })
}

function clearAllPushLogs() {
  dialog.warning({
    title: '清空记录',
    content: () =>
      h('div', { class: 'm-0' }, [
        h('p', { class: 'm-0' }, '确定清空全部推送记录吗？'),
        h(
          'p',
          { class: 'm-0 mt-2 text-sm leading-snug', style: { color: 'var(--n-warning-color)' } },
          '删除以后，可能以前推送的数据会重新推送。'
        )
      ]),
    positiveText: '清空',
    negativeText: '取消',
    onPositiveClick: async () => {
      if (clearing.value) return false
      clearing.value = true
      try {
        if (typeof window.api?.clearSxjkPushLogs !== 'function') {
          message.error('当前环境无法清空推送日志')
          return false
        }
        const result = await window.api.clearSxjkPushLogs()
        if (!result?.ok) {
          message.error(result?.error || '清空失败')
          return false
        }
        selectedRowKeys.value = []
        await listenStore.loadPushedItemIds()
        await listenStore.clearSearchListingSnapshots()
        if (!(await listenStore.reloadTasksFromDisk())) message.warning('已清空，列表可能需要刷新一下')
        message.success('已清空', { duration: 4000 })
        await queryPushLogs()
      } catch (error) {
        console.error('[PushLogs] clearSxjkPushLogs', error)
        const text = String(error?.message ?? error ?? '').trim()
        message.error(text ? `清空失败：${text}` : '清空失败')
        return false
      } finally {
        clearing.value = false
      }
    }
  })
}

function changePageSize() {
  page.value = 1
  nextTick(() => queryPushLogs())
}

function handlePushLogAppended() {
  page.value = 1
  queryPushLogs({})
}

function handlePollCheckLogAppended() {
  if (searchRecordShow.value) querySearchRecords()
}

onMounted(() => {
  listenStore.ensureBootstrapped()
  listenStore.loadPushedItemIds()
  refreshAccounts()
  queryPushLogs({}).then(() => {
    if (viewMode.value === 'waterfall') nextTick(() => setupWaterfallObserver())
  })
  window.addEventListener(PUSH_LOG_APPENDED_EVENT, handlePushLogAppended)
  window.addEventListener(POLL_CHECK_LOG_APPENDED_EVENT, handlePollCheckLogAppended)
})

onActivated(() => {
  loadPrivacyMask()
  page.value = 1
  queryPushLogs({}).then(() => {
    if (viewMode.value === 'waterfall') nextTick(() => setupWaterfallObserver())
  })
})

onBeforeUnmount(() => {
  teardownWaterfallObserver()
  window.removeEventListener(PUSH_LOG_APPENDED_EVENT, handlePushLogAppended)
  window.removeEventListener(POLL_CHECK_LOG_APPENDED_EVENT, handlePollCheckLogAppended)
})
</script>

<template>
  <div
    class="push-logs-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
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
            <span class="font-medium">推送日志</span>
            <n-tag size="small" :bordered="false">钉钉</n-tag>
          </div>
        </template>
        <template #header-extra>
          <n-space size="small" align="center">
            <n-radio-group v-model:value="viewMode" size="small">
              <n-radio-button value="table">表格</n-radio-button>
              <n-radio-button value="waterfall">瀑布流</n-radio-button>
            </n-radio-group>
            <span class="push-log-search-record-new-wrap">
              <n-button size="small" secondary @click="openSearchRecords">搜索记录</n-button>
              <span
                v-if="showSearchRecordBadge"
                class="push-log-search-record-new-badge"
                :style="{ background: themeVars.errorColor, boxShadow: `0 0 0 1px ${themeVars.cardColor}` }"
              >
                新
              </span>
            </span>
            <n-button size="small" tertiary @click="queryPushLogs">刷新</n-button>
            <n-button size="small" tertiary type="error" @click="clearAllPushLogs">清空全部</n-button>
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
                v-model:value="pushKeyword"
                size="small"
                placeholder="匹配本列「关键词」"
                clearable
                @keyup.enter="searchPushLogs"
              />
            </div>
            <div class="w-full min-[480px]:flex-1 min-[640px]:max-w-[20rem]">
              <div class="text-xs opacity-70 mb-1">推送时间</div>
              <n-date-picker
                v-model:value="pushDateRange"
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
                v-model:value="pushStatus"
                size="small"
                class="w-full"
                :options="pushStatusOptions"
                placeholder="全部"
              />
            </div>
            <n-space size="small" class="w-full min-[480px]:w-auto pb-0.5">
              <n-button size="small" type="primary" @click="searchPushLogs">查询</n-button>
              <n-button size="small" tertiary @click="resetPushFilters">重置</n-button>
              <n-button
                size="small"
                type="primary"
                secondary
                :disabled="!hasPickedItems || !!replayingLogId"
                :loading="replayingLogId === 'toolbar'"
                @click="repushToolbar"
              >
                推送钉钉{{ pickedItemTotal > 0 ? `（${pickedItemTotal}）` : '' }}
              </n-button>
              <n-button
                size="small"
                type="error"
                secondary
                :disabled="selectedRowKeys.length === 0"
                @click="deleteSelectedPushLogs"
              >
                删除所选{{ selectedRowKeys.length ? `（${selectedRowKeys.length}）` : '' }}
              </n-button>
            </n-space>
          </div>

          <div
            ref="tableScrollRef"
            class="push-logs-table-scroll flex-1 min-h-0 w-full overflow-auto"
          >
            <div
              v-if="viewMode === 'table' && tableSkeletonVisible"
              class="push-logs-table-skeleton"
              aria-busy="true"
              aria-label="加载中"
            >
              <div class="push-logs-table-skel-head">
                <n-skeleton :height="'12px'" :width="'36px'" />
                <n-skeleton :height="'12px'" :width="'88px'" />
                <n-skeleton :height="'12px'" :width="'64px'" />
                <n-skeleton :height="'12px'" :width="'48px'" />
                <n-skeleton :height="'12px'" :width="'56px'" />
                <n-skeleton :height="'12px'" :width="'52px'" />
                <n-skeleton :height="'12px'" :width="'72px'" />
                <n-skeleton :height="'12px'" :width="'48px'" />
              </div>
              <div v-for="row in 8" :key="row" class="push-logs-table-skel-row">
                <n-skeleton :height="'16px'" :width="'16px'" :sharp="false" />
                <div class="push-logs-table-skel-task">
                  <n-skeleton :height="'14px'" :width="'58%'" />
                  <n-skeleton :height="'12px'" :width="'82%'" />
                  <n-skeleton :height="'12px'" :width="'46%'" />
                </div>
                <n-skeleton :height="'22px'" :width="'72px'" :sharp="false" />
                <n-skeleton :height="'14px'" :width="'64px'" />
                <n-skeleton :height="'22px'" :width="'64px'" :sharp="false" />
                <n-skeleton :height="'22px'" :width="'52px'" :sharp="false" />
                <n-skeleton :height="'12px'" :width="'88%'" />
                <n-skeleton :height="'24px'" :width="'64px'" :sharp="false" />
              </div>
            </div>

            <n-data-table
              v-show="viewMode === 'table' && !tableSkeletonVisible"
              :checked-row-keys="selectedRowKeys"
              class="push-logs-table w-full min-w-0"
              :columns="columns"
              :data="rows"
              :loading="tableLoading && !tableSkeletonVisible"
              :row-key="(row) => row.id"
              size="small"
              :bordered="false"
              :single-line="false"
              :scroll-x="1284"
              flex-height
              :style="{ height: '100%' }"
              @update:checked-row-keys="(keys) => (selectedRowKeys = keys)"
            />

            <div v-show="viewMode === 'waterfall'" class="push-logs-waterfall-wrap w-full min-w-0 min-h-full box-border">
              <PushLogWaterfallView
                :cards="cards"
                :picked-by-log="pickedByLog"
                :loading="waterfallSkeletonVisible"
                :loading-more="loadingMore"
                @pick-change="toggleItem"
              />
              <div
                v-show="!waterfallSkeletonVisible"
                ref="waterfallSentinel"
                class="push-logs-waterfall-sentinel flex flex-col items-center justify-center gap-1 py-3 min-h-10 text-xs opacity-55"
              >
                <template v-if="!loadingMore">
                  <template v-if="cards.length && !hasMore">已加载全部（{{ rows.length }} 条日志）</template>
                  <template v-else-if="cards.length && hasMore">
                    下拉加载更多（已加载 {{ rows.length }} / {{ total }}）
                  </template>
                </template>
              </div>
            </div>
          </div>

          <div v-show="viewMode === 'table'" class="mt-3 flex justify-end flex-shrink-0">
            <n-pagination
              :page="page"
              :page-size="pageSize"
              :page-count="pageCount"
              :page-sizes="[10, 15, 20, 50]"
              show-size-picker
              show-quick-jumper
              @update:page="(value) => { page = value; queryPushLogs() }"
              @update:page-size="(value) => { pageSize = value; changePageSize() }"
            />
          </div>
        </div>
      </n-card>
    </div>

    <n-modal
      v-model:show="searchRecordShow"
      preset="card"
      title="搜索记录"
      :segmented="{ content: true, footer: 'soft' }"
      class="poll-check-records-modal"
      :style="{ width: 'min(960px, 96vw)' }"
      :content-style="{ paddingTop: '12px', display: 'flex', flexDirection: 'column', minHeight: 0 }"
    >
      <template #footer>
        <n-space justify="space-between" class="w-full">
          <n-button size="small" tertiary type="error" @click="clearSearchRecords">清空全部</n-button>
          <n-button @click="searchRecordShow = false">关闭</n-button>
        </n-space>
      </template>

      <div class="flex flex-col gap-3 min-h-0 min-w-0 flex-1">
        <p class="text-xs opacity-70 m-0 leading-relaxed">
          每次任务搜索都会写入一条记录，保存过滤统计与关键词、账号，不含商品明细。
        </p>
        <div
          class="poll-check-records-filters flex flex-wrap items-end gap-3 pb-3 flex-shrink-0 border-b"
          :style="{ 'border-color': 'var(--n-border-color)' }"
        >
          <div
            class="w-full min-[480px]:w-auto min-[480px]:min-w-[12rem] flex-1 min-[640px]:flex-none min-[640px]:max-w-[16rem]"
          >
            <div class="text-xs opacity-70 mb-1">关键词</div>
            <n-input
              v-model:value="searchRecordKeyword"
              size="small"
              placeholder="匹配关键词或账号"
              clearable
              @keyup.enter="searchSearchRecords"
            />
          </div>
          <div class="w-full min-[480px]:flex-1 min-[640px]:max-w-[20rem]">
            <div class="text-xs opacity-70 mb-1">搜索时间</div>
            <n-date-picker
              v-model:value="searchRecordDateRange"
              type="daterange"
              size="small"
              clearable
              class="w-full"
              placeholder="选择起止日期"
            />
          </div>
          <div class="w-full min-[480px]:w-auto min-[480px]:min-w-[7.5rem] min-[640px]:max-w-[11rem]">
            <div class="text-xs opacity-70 mb-1">结果</div>
            <n-select
              v-model:value="searchRecordStatus"
              size="small"
              class="w-full"
              :options="searchRecordStatusOptions"
              placeholder="全部"
            />
          </div>
          <n-space size="small" class="w-full min-[480px]:w-auto pb-0.5">
            <n-button size="small" type="primary" @click="searchSearchRecords">查询</n-button>
            <n-button size="small" tertiary @click="resetSearchRecords">重置</n-button>
            <n-button size="small" tertiary @click="querySearchRecords">刷新</n-button>
          </n-space>
        </div>
        <div class="poll-check-records-table-wrap flex-1 min-h-[320px] min-w-0 overflow-auto">
          <n-data-table
            class="push-logs-table poll-check-records-table w-full min-w-0"
            :columns="searchRecordColumns"
            :data="searchRecordRows"
            :loading="searchRecordLoading"
            :row-key="(row) => row.id"
            size="small"
            :bordered="false"
            :single-line="false"
            :scroll-x="904"
            :style="{ 'min-height': '300px' }"
          />
        </div>
        <div class="flex justify-end flex-shrink-0 pt-1">
          <n-pagination
            :page="searchRecordPage"
            :page-size="searchRecordPageSize"
            :page-count="searchRecordPageCount"
            :page-sizes="[10, 15, 20, 50]"
            show-size-picker
            show-quick-jumper
            @update:page="(value) => { searchRecordPage = value; querySearchRecords() }"
            @update:page-size="(value) => { searchRecordPageSize = value; changeSearchRecordPageSize() }"
          />
        </div>
      </div>
    </n-modal>

    <n-modal
      v-model:show="greetingShow"
      preset="card"
      title="打招呼"
      :segmented="{ content: true, footer: 'soft' }"
      :style="{ width: 'min(520px, 92vw)' }"
      :mask-closable="!greetingSending"
    >
      <template #footer>
        <n-space justify="end" class="w-full">
          <n-button :disabled="greetingSending" @click="greetingShow = false">取消</n-button>
          <n-button
            type="primary"
            :disabled="greetingSendDisabled"
            :loading="greetingSending"
            @click="sendGreeting"
          >
            发送
          </n-button>
        </n-space>
      </template>

      <div class="flex flex-col gap-3 min-w-0">
        <p class="text-xs text-[var(--n-text-color-3)] m-0 leading-relaxed">
          发送账号来自上一步选择；可在此更换，勾选话术后发给该商品的卖家。
        </p>
        <div class="min-w-0">
          <div class="text-xs opacity-70 mb-1">发送账号</div>
          <n-select
            v-model:value="greetingAccount"
            :options="accountSelectOptions"
            placeholder="选择账号"
            clearable
            filterable
            size="small"
            class="w-full"
            :disabled="greetingSending"
            :loading="greetingConnecting"
            :consistent-menu-width="false"
            :menu-props="{ style: { maxHeight: 'min(52vh, 360px)' } }"
          />
          <div
            class="text-xs mt-1"
            :style="{ color: greetingConnecting ? 'var(--n-text-color-3)' : 'var(--n-success-color)' }"
          >
            <span v-if="greetingConnecting">连接中…</span>
            <span v-else-if="greetingAccount === GUEST_KEY && guestReady">游客模式，可直接发送</span>
            <span
              v-else-if="greetingAccount && listenStore.goofishImWarmupOkByAccountId[String(greetingAccount)]"
            >
              私聊已就绪
            </span>
            <span v-else-if="greetingAccount">等待连接…</span>
          </div>
        </div>
        <div class="min-w-0">
          <div class="text-xs opacity-70 mb-1">打招呼话术</div>
          <n-spin :show="greetingLoading">
            <n-scrollbar :style="{ maxHeight: 'min(46vh, 380px)' }">
              <n-checkbox-group
                v-if="greetingScripts.length"
                v-model:value="greetingSelectedIds"
                class="flex flex-col gap-2 push-log-greet-picker-group"
              >
                <n-checkbox
                  v-for="script in greetingScripts"
                  :key="`pg-${script.id}`"
                  :value="Number(script.id)"
                  class="items-start"
                >
                  <div class="flex flex-col gap-1 min-w-0 max-w-full items-start">
                    <span class="text-xs text-[var(--n-text-color-3)]">#{{ script.id }}</span>
                    <n-image
                      v-if="script.greetingType === 'image' && String(script.imageUrl || '').trim()"
                      :src="String(script.imageUrl).trim()"
                      :preview-src="String(script.imageUrl).trim()"
                      alt=""
                      object-fit="contain"
                      class="push-log-greet-picker-img"
                      :img-props="{ referrerPolicy: 'no-referrer', class: 'push-log-greet-picker-img__el' }"
                    />
                    <span v-else-if="script.greetingType === 'image'" class="text-xs opacity-60">
                      图片暂无地址
                    </span>
                    <span v-else class="text-sm leading-snug break-words">
                      {{ String(script.textContent || '').trim() || '（空文本）' }}
                    </span>
                  </div>
                </n-checkbox>
              </n-checkbox-group>
              <p v-else-if="!greetingLoading" class="text-xs m-0 opacity-60">
                暂无话术，请先在全局配置里添加。
              </p>
            </n-scrollbar>
          </n-spin>
        </div>
      </div>
    </n-modal>

    <PushLogItemsDrawer
      v-model:show="drawerShow"
      :meta="drawerMeta"
      :row="drawerRow"
      :picked-map="drawerPickedMap"
      @pick-change="toggleDrawerItem"
      @repush-ding="repushDrawerDing"
    />
  </div>
</template>
