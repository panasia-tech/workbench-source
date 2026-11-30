<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton, NTabPane, NTabs } from 'naive-ui'
import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue'
import { useProcurementStore } from '@/stores/procurement.js'
import PushLogs from './logs/PushLogs.vue'
import GrabLogs from './logs/GrabLogs.vue'
import ShopPushLogs from './logs/ShopPushLogs.vue'
import './logs/logs.css'

defineOptions({ name: 'LogsHub' })

const route = useRoute()
const router = useRouter()
const procurement = useProcurementStore()

const activeTab = computed({
  get() {
    const tab = String(route.query.tab || '').toLowerCase()
    return tab === 'grab' ? 'grab' : tab === 'shop' ? 'shop' : 'push'
  },
  set(value) {
    if (value !== 'push' && value !== 'grab' && value !== 'shop') return
    router.replace({
      path: '/logs',
      query: value === 'push' ? {} : { tab: value }
    })
  }
})
</script>

<template>
  <div
    class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
    :style="{ height: '100%' }"
  >
    <div
      class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col"
      :style="{ height: '100%' }"
    >
      <SxjkPageNoticeBanner page-key="logs" class="logs-hub-notice flex-shrink-0" />
      <n-tabs
        v-model:value="activeTab"
        type="line"
        display-directive="if"
        class="logs-hub-tabs flex-1 min-h-0 flex flex-col w-full min-w-0"
      >
        <n-tab-pane name="push" tab="推送日志">
          <div class="logs-hub-pane flex flex-col flex-1 min-h-0 w-full min-w-0">
            <PushLogs />
          </div>
        </n-tab-pane>
        <n-tab-pane name="grab" tab="抢单记录">
          <div class="logs-hub-pane flex flex-col flex-1 min-h-0 w-full min-w-0">
            <GrabLogs />
          </div>
        </n-tab-pane>
        <n-tab-pane name="shop" tab="店铺推送">
          <div class="logs-hub-pane flex flex-col flex-1 min-h-0 w-full min-w-0">
            <ShopPushLogs />
          </div>
        </n-tab-pane>
        <template #suffix>
          <n-button size="small" secondary @click="procurement.openHelpDrawer('xyLogs', 'XY-N05')">
            使用教程
          </n-button>
        </template>
      </n-tabs>
    </div>
  </div>
</template>
