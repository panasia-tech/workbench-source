<template>
  <keep-alive :include="keepAliveInclude">
    <component :is="comp" v-if="comp" :key="routePath" />
  </keep-alive>
</template>

<script setup>
import { shallowRef, watch } from 'vue'

defineOptions({ name: 'DeferredRouteView' })

const props = defineProps({
  routePath: { type: String, default: '' },
  keepAliveInclude: { type: Array, default: () => [] }
})

const viewMap = {
  '/procurement/home': () => import('@/views/procurement/ProcurementHomeView.vue'),
  '/home': () => import('@/views/Home.vue'),
  '/profile': () => import('@/views/Profile.vue'),
  '/settings': () => import('@/views/Settings.vue'),
  '/accounts': () => import('@/views/Accounts.vue'),
  '/tasks': () => import('@/views/Tasks.vue'),
  '/shop-monitors': () => import('@/views/ShopMonitors.vue'),
  '/basic-config': () => import('@/views/BasicConfig.vue'),
  '/logs': () => import('@/views/Logs.vue'),
  '/procurement/hits': () => import('@/views/procurement/ProcurementHitsView.vue'),
  '/procurement/accounts-windows': () => import('@/views/procurement/ProcurementAccountsWindowsView.vue'),
  '/procurement/sellers': () => import('@/views/procurement/ProcurementSellersView.vue'),
  '/procurement/orders': () => import('@/views/procurement/ProcurementOrdersView.vue'),
  '/procurement/im': () => import('@/views/procurement/ProcurementImView.vue'),
  '/procurement/pricebook': () => import('@/views/procurement/ProcurementPricebookView.vue'),
  '/procurement/finance': () => import('@/views/procurement/ProcurementFinanceView.vue'),
  '/procurement/tutorials': () => import('@/views/procurement/ProcurementTutorialsView.vue'),
  '/procurement/manual': () => import('@/views/procurement/ProcurementManualView.vue')
}

function resolveLoader(path) {
  if (viewMap[path]) return viewMap[path]
  if (typeof path === 'string' && path.startsWith('/procurement/orders/')) {
    return () => import('@/views/procurement/ProcurementOrderDetailView.vue')
  }
  return null
}

const comp = shallowRef(null)
let seq = 0

watch(
  () => props.routePath,
  async (path) => {
    const current = ++seq
    comp.value = null
    const loader = resolveLoader(path)
    if (!loader) {
      comp.value = null
      return
    }
    const mod = await loader()
    if (current !== seq) return
    comp.value = mod.default ?? mod
  },
  { immediate: true }
)
</script>
