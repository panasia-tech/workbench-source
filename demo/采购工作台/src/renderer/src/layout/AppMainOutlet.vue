<template>
  <div class="app-main-outlet">
    <DeferredRouteView :route-path="route.path" :keep-alive-include="keepAliveNames" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSxjkNavStore } from '@/stores/sxjkNav.js'
import DeferredRouteView from '@/router/DeferredRouteView.vue'

defineOptions({ name: 'AppMainOutlet' })

const route = useRoute()
const navStore = useSxjkNavStore()
const keepAliveNames = computed(() =>
  navStore.keepAliveNames?.length
    ? navStore.keepAliveNames
    : ['Home', 'Tasks', 'ShopMonitors', 'Accounts', 'BasicConfig', 'LogsHub', 'Settings', 'Profile']
)
</script>

<style>
.app-main-outlet {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
