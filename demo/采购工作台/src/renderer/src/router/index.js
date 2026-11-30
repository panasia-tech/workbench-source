import { createRouter, createWebHashHistory } from 'vue-router'
import RoutePlaceholder from './RoutePlaceholder.vue'
import { useSxjkNavStore } from '@/stores/sxjkNav.js'

const DEFAULT_WIDTH = 1280
const DEFAULT_HEIGHT = 820
const pageMeta = { window: { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT } }

const routes = [
  { path: '/', redirect: '/procurement/home' },
  { path: '/home', name: 'home', component: RoutePlaceholder, meta: pageMeta },
  { path: '/monitoring', redirect: '/home' },
  { path: '/monitor', redirect: '/procurement/hits' },
  { path: '/sellers', redirect: '/procurement/sellers' },
  { path: '/accounts-windows', redirect: '/procurement/accounts-windows' },
  { path: '/profile', name: 'profile', component: RoutePlaceholder, meta: pageMeta },
  { path: '/settings', name: 'settings', component: RoutePlaceholder, meta: pageMeta },
  { path: '/notification-settings', redirect: { path: '/basic-config', query: { tab: 'dingtalk' } } },
  { path: '/accounts', name: 'accounts', component: RoutePlaceholder, meta: pageMeta },
  { path: '/tasks', name: 'tasks', component: RoutePlaceholder, meta: pageMeta },
  { path: '/shop-monitors', name: 'shopMonitors', component: RoutePlaceholder, meta: pageMeta },
  { path: '/basic-config', name: 'basicConfig', component: RoutePlaceholder, meta: pageMeta },
  { path: '/logs', name: 'logs', component: RoutePlaceholder, meta: pageMeta },
  { path: '/push-logs', redirect: { path: '/logs' } },
  { path: '/grab-logs', redirect: { path: '/logs', query: { tab: 'grab' } } },

  // 完整采购融合版 ERP 全部业务模块路由
  { path: '/procurement/home', name: 'procurementHome', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/hits', name: 'procurementHits', component: RoutePlaceholder, meta: pageMeta },
  {
    path: '/procurement/accounts-windows',
    name: 'procurementAccountsWindows',
    component: RoutePlaceholder,
    meta: pageMeta
  },
  { path: '/procurement/sellers', name: 'procurementSellers', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/orders', name: 'procurementOrders', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/orders/:caseId', name: 'procurementOrderDetail', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/im', name: 'procurementIm', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/pricebook', name: 'procurementPricebook', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/finance', name: 'procurementFinance', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/tutorials', name: 'procurementTutorials', component: RoutePlaceholder, meta: pageMeta },
  { path: '/procurement/manual', name: 'procurementManual', component: RoutePlaceholder, meta: pageMeta },

  { path: '/cases', redirect: '/procurement/orders' },
  { path: '/cases/:caseId', redirect: (to) => `/procurement/orders/${to.params.caseId}` },
  { path: '/im', redirect: '/procurement/im' },
  { path: '/pricebook', redirect: '/procurement/pricebook' },
  { path: '/finance', redirect: '/procurement/finance' },
  { path: '/tutorials', redirect: '/procurement/tutorials' },
  { path: '/manual', redirect: '/procurement/manual' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach(async (to, from) => {
  const isActivation = to.path === '/activation' || to.name === 'activation'

  if (!isActivation) {
    const navStore = useSxjkNavStore()
    if (navStore.ready) {
      const resolved = router.resolve(to.fullPath || to.path)
      if (resolved.matched.length === 0 || !navStore.isPathAllowed(resolved.path)) {
        return navStore.defaultPath
      }
    }
  }

  if (!window.api?.setWindowSize) return

  const width = to.meta?.window?.width ?? DEFAULT_WIDTH
  const height = to.meta?.window?.height ?? DEFAULT_HEIGHT
  const fromPath = from.path || ''
  const fromUnmatched = !from.matched?.length
  const shouldResize =
    to.path === '/activation' || (to.path !== '/activation' && (fromPath === '/activation' || fromUnmatched))

  if (!shouldResize) return

  try {
    const res = await window.api.setWindowSize(width, height)
    if (!res?.ok) console.warn('[Router] 设置窗口大小失败:', res?.error)
  } catch (err) {
    console.error('[Router] 设置窗口大小出错:', err)
  }
})

router.onError((err) => {
  console.error('=== 路由错误 ===')
  console.error('错误信息:', err)
  console.error('错误堆栈:', err?.stack)
  console.error('==============')
})

export default router
