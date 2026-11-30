import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { http } from '@/api/client.js'
import { APP_PRODUCT } from '@/utils/constants.js'

const KEEP_ALIVE_NAME_MAP = {
  '/procurement/home': { name: 'procurementHome', keepAliveName: 'ProcurementHome' },
  '/home': { name: 'home', keepAliveName: 'Home' },
  '/accounts': { name: 'accounts', keepAliveName: 'Accounts' },
  '/tasks': { name: 'tasks', keepAliveName: 'Tasks' },
  '/shop-monitors': { name: 'shopMonitors', keepAliveName: 'ShopMonitors' },
  '/logs': { name: 'logs', keepAliveName: 'LogsHub' },
  '/basic-config': { name: 'basicConfig', keepAliveName: 'BasicConfig' },
  '/settings': { name: 'settings', keepAliveName: 'Settings' },
  '/profile': { name: 'profile', keepAliveName: 'Profile' },
  '/procurement/hits': { name: 'procurementHits', keepAliveName: 'ProcurementHits' },
  '/procurement/orders': { name: 'procurementOrders', keepAliveName: 'ProcurementOrders' },
  '/procurement/orders/:caseId': { name: 'procurementOrderDetail', keepAliveName: 'ProcurementOrderDetail' },
  '/procurement/im': { name: 'procurementIm', keepAliveName: 'ProcurementIm' },
  '/procurement/accounts-windows': {
    name: 'procurementAccountsWindows',
    keepAliveName: 'ProcurementAccountsWindows'
  },
  '/procurement/sellers': { name: 'procurementSellers', keepAliveName: 'ProcurementSellers' },
  '/procurement/pricebook': { name: 'procurementPricebook', keepAliveName: 'ProcurementPricebook' },
  '/procurement/finance': { name: 'procurementFinance', keepAliveName: 'ProcurementFinance' },
  '/procurement/tutorials': { name: 'procurementTutorials', keepAliveName: 'ProcurementTutorials' },
  '/procurement/manual': { name: 'procurementManual', keepAliveName: 'ProcurementManual' }
}

const FALLBACK_MENUS = [
  { label: '今日工作台', path: '/procurement/home', sortOrder: 10 },
  {
    label: '咸鱼外卖助手',
    path: '/xianyu-group',
    sortOrder: 20,
    children: [
      { label: '监控首页', path: '/home', sortOrder: 21 },
      { label: '账号管理', path: '/accounts', sortOrder: 22 },
      { label: '全域监听', path: '/tasks', sortOrder: 23 },
      { label: '店铺监听', path: '/shop-monitors', sortOrder: 24 },
      { label: '日志记录', path: '/logs', sortOrder: 25 },
      { label: '全局配置', path: '/basic-config', sortOrder: 26 }
    ]
  },
  { label: '捡漏命中池', path: '/procurement/hits', sortOrder: 30 },
  { label: '采购订单', path: '/procurement/orders', sortOrder: 40 },
  { label: '合规议价', path: '/procurement/im', sortOrder: 50 },
  { label: '5%红标 & 1+3专窗', path: '/procurement/accounts-windows', sortOrder: 60 },
  { label: '收藏卖家 & 黑名单', path: '/procurement/sellers', sortOrder: 70 },
  { label: '四维行情参考表', path: '/procurement/pricebook', sortOrder: 80 },
  { label: '财务对账 & 提成', path: '/procurement/finance', sortOrder: 90 },
  { label: '视频教程台账', path: '/procurement/tutorials', sortOrder: 100 },
  { label: '完整操作说明书', path: '/procurement/manual', sortOrder: 110 },
  { label: '个人中心', path: '/profile', sortOrder: 120 }
]

const PATH_ALIAS = Object.fromEntries(
  Object.entries(KEEP_ALIVE_NAME_MAP).map(([p]) => [p.slice(1), p])
)

function fetchSxjkNavMenu(params = {}, config) {
  return http.post('/app/sxjk-nav-menu/queryList', { app_product: APP_PRODUCT, ...params }, config)
}

function normalizePath(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  return s.startsWith('/') ? s.replace(/\/+$/, '') || '/' : PATH_ALIAS[s] || `/${s.replace(/^\/+/, '')}`
}

function normalizeTree(rawList = []) {
  return (rawList || [])
    .map((item, idx) => {
      const children = Array.isArray(item.children) ? normalizeTree(item.children) : []
      return {
        label: String(item.label ?? '').trim() || String(item.pageLabel ?? '').trim(),
        path: normalizePath(item.path ?? item.key ?? item.route ?? item.pageKey),
        sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : (idx + 1) * 10,
        ...(children.length ? { children } : {})
      }
    })
    .filter((item) => item.label && (item.path || item.children?.length))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.path.localeCompare(b.path))
}

function toMenuOptions(list = []) {
  return list.map((item) => {
    const opt = { label: item.label, key: item.path }
    if (Array.isArray(item.children) && item.children.length) {
      opt.children = toMenuOptions(item.children)
    }
    return opt
  })
}

function collectLeafPaths(list = [], out = []) {
  for (const item of list) {
    if (Array.isArray(item.children) && item.children.length) {
      collectLeafPaths(item.children, out)
    } else if (item.path) {
      out.push(item.path)
    }
  }
  return out
}

const EXTRA_COMPAT_PATHS = [
  '/procurement/home',
  '/procurement/orders/:caseId',
  '/settings'
]

export const useSxjkNavStore = defineStore('sxjkNav', () => {
  const initialTree = normalizeTree(FALLBACK_MENUS)
  const initialPaths = collectLeafPaths(initialTree)
  const menus = ref(initialTree)
  const defaultPath = ref('/procurement/home')
  const ready = ref(true)
  const menusFromApi = ref(false)
  const allowedPaths = ref(new Set([...initialPaths, ...EXTRA_COMPAT_PATHS]))
  const keepAliveNames = ref(
    initialPaths.map((p) => KEEP_ALIVE_NAME_MAP[p]?.keepAliveName).filter(Boolean)
  )
  let inFlight = null

  const menuOptions = computed(() => toMenuOptions(menus.value))

  function applyTree(rawList, nextDefault, fromApi = false) {
    const tree = normalizeTree(rawList)
    if (!tree.length) return false
    menus.value = tree
    const leaves = collectLeafPaths(tree)
    const def = normalizePath(nextDefault)
    defaultPath.value = def && leaves.includes(def) ? def : leaves[0] || '/home'
    allowedPaths.value = new Set([...leaves, ...EXTRA_COMPAT_PATHS])
    keepAliveNames.value = leaves
      .map((p) => KEEP_ALIVE_NAME_MAP[p]?.keepAliveName)
      .filter(Boolean)
    menusFromApi.value = !!fromApi
    ready.value = true
    return true
  }

  function applyFallback() {
    return applyTree(FALLBACK_MENUS, '/home', false)
  }

  function ensureFallbackMenus() {
    return ready.value ? true : applyFallback()
  }

  function isPathAllowed(rawPath) {
    const p = normalizePath(rawPath)
    if (!p || p === '/' || p === '/activation' || !ready.value) return true
    if (allowedPaths.value.has(p)) return true
    if (p.startsWith('/procurement/orders/')) return true
    return false
  }

  async function fetchMenus() {
    return (
      inFlight ||
      (inFlight = (async () => {
        try {
          const res = await fetchSxjkNavMenu({}, { custom: { silentError: true } })
          const rawMenus = res?.menus
          if (Array.isArray(rawMenus) && rawMenus.length > 0) {
            applyTree(rawMenus, res.defaultPath, true)
            return true
          }
        } catch (err) {
          console.warn('[sxjkNav] 拉取菜单失败', err)
        }
        if (!menusFromApi.value && !ready.value) applyFallback()
        return menusFromApi.value
      })().finally(() => {
        inFlight = null
      }))
    )
  }

  async function refreshMenus() {
    return fetchMenus()
  }

  async function fetchAndRegister() {
    await fetchMenus()
  }

  function reset() {
    menus.value = []
    defaultPath.value = '/home'
    ready.value = false
    menusFromApi.value = false
    allowedPaths.value = new Set()
    keepAliveNames.value = []
    inFlight = null
  }

  async function ensureCurrentPathAllowed(router) {
    if (!router || !ready.value || !menusFromApi.value) return
    const p = normalizePath(router.currentRoute?.value?.path)
    if (!p || p === '/activation' || isPathAllowed(p)) return
    await router.replace(defaultPath.value || '/home')
  }

  return {
    menus,
    defaultPath,
    ready,
    menusFromApi,
    allowedPaths,
    keepAliveNames,
    menuOptions,
    fetchMenus,
    refreshMenus,
    ensureFallbackMenus,
    fetchAndRegister,
    isPathAllowed,
    ensureCurrentPathAllowed,
    reset
  }
})
