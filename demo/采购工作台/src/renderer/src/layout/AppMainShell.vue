<template>
  <div class="app-main-shell-root" :class="`shell--${layout}`">
    <n-layout-sider
      v-show="layout === 'sidebar'"
      :width="200"
      :collapsed-width="64"
      :collapsed="false"
      collapse-mode="width"
      :native-scrollbar="false"
      bordered
      class="shell-sider relative"
    >
      <div class="app-sider-brand-wrap">
        <AppBrandLogo :app-name="appName" :app-version="appVersion" :is-dark="isDark" />
      </div>
      <n-divider class="app-sider-top-divider" />

      <div style="max-height: calc(100vh - 255px); overflow-y: auto; padding-bottom: 12px">
        <n-menu
          :value="activePath"
          :options="menuOptions"
          :default-expanded-keys="defaultExpandedKeys"
          class="app-sider-menu mt-2"
          @update:value="navigateTo"
        />
      </div>

      <div class="app-sider-footer">
        <div class="flex flex-col gap-1.5 mb-2.5">
          <n-button
            v-if="procStore.riskAlertAccount"
            size="tiny"
            type="error"
            secondary
            block
            @click="navigateTo('/procurement/accounts-windows')"
          >
            ⚠ {{ procStore.riskAlertAccount.account_name }} {{ procStore.riskAlertAccount.refund_rate_pct }}%
          </n-button>
          <n-dropdown trigger="click" :options="roleMenuOptions" @select="onSelectRole">
            <n-button size="tiny" secondary block>
              {{ staffLabel }} ▾
            </n-button>
          </n-dropdown>
          <n-button
            size="tiny"
            type="primary"
            secondary
            block
            data-testid="btn-newbie-hub-sider"
            @click="newbieHubOpen = true"
          >
            🎓 新手教程
          </n-button>
        </div>

        <div class="app-sider-footer__actions">
          <div
            class="shell-action-btn"
            :style="siderBtnStyle"
            title="本页帮助与操作视频"
            @click="openCurrentHelp"
          >
            <span :style="{ fontWeight: '700', fontSize: '15px', color: isDark ? '#fff' : '#333' }">?</span>
          </div>
          <div
            class="shell-action-btn"
            :style="siderBtnStyle"
            title="聚光灯操作引导"
            @click="startCurrentTour"
          >
            <span :style="{ fontSize: '14px', color: isDark ? '#fff' : '#333' }">🧭</span>
          </div>
          <div
            class="shell-action-btn"
            :style="siderBtnStyle"
            title="界面设置"
            @click="settingsOpen = true"
          >
            <SettingsIcon :color="isDark ? '#fff' : '#333'" :size="18" />
          </div>
          <div
            class="shell-action-btn theme-toggle-btn"
            :style="siderBtnStyle"
            title="切换明暗"
            @click="onToggleTheme"
          >
            <Transition name="toggle-icon" mode="out-in">
              <SunIcon v-if="isDark" key="sun" :color="isDark ? '#fff' : '#333'" />
              <MoonIcon v-else key="moon" :color="isDark ? '#fff' : '#333'" />
            </Transition>
          </div>
        </div>
      </div>
    </n-layout-sider>

    <div class="shell-body">
      <header
        v-show="layout === 'top'"
        class="app-top-header"
        :class="{ 'app-top-header--dark': isDark, 'app-top-header--light': !isDark }"
        :style="{ backgroundColor: topHeaderBg, color: topHeaderFg }"
      >
        <div class="app-top-header__inner">
          <div class="app-top-header__brand">
            <AppBrandLogo compact :app-name="appName" :app-version="appVersion" :is-dark="true" />
          </div>

          <div ref="topMenuWrapRef" class="app-top-menu-wrap flex-1 min-w-0">
            <div
              class="app-top-menu-indicator"
              :style="{
                transform: indicatorStyle.transform,
                width: indicatorStyle.width,
                opacity: indicatorStyle.opacity
              }"
            />
            <n-menu
              mode="horizontal"
              responsive
              inverted
              :value="activePath"
              :options="menuOptions"
              class="app-top-menu"
              @update:value="navigateTo"
            />
          </div>

          <div class="app-top-header__actions">
            <n-button
              v-if="procStore.riskAlertAccount"
              size="tiny"
              type="error"
              @click="navigateTo('/procurement/accounts-windows')"
            >
              {{ procStore.riskAlertAccount.refund_rate_pct }}%警
            </n-button>
            <n-dropdown trigger="click" :options="roleMenuOptions" @select="onSelectRole">
              <n-button size="tiny" ghost style="color: #fff; border-color: rgba(255, 255, 255, 0.35)">
                {{ staffLabel }}
              </n-button>
            </n-dropdown>
            <n-button
              size="tiny"
              secondary
              data-testid="btn-newbie-hub-top"
              style="color: #fff; background: rgba(255, 255, 255, 0.18); border: 1px solid rgba(255, 255, 255, 0.38); flex-shrink: 0"
              @click="newbieHubOpen = true"
            >
              🎓 新手教程
            </n-button>
            <div
              class="shell-action-btn"
              :style="topBtnStyle"
              title="本页帮助与操作视频"
              @click="openCurrentHelp"
            >
              <span style="font-weight: 700; font-size: 14px; color: #fff">?</span>
            </div>
            <div
              class="shell-action-btn"
              :style="topBtnStyle"
              title="聚光灯引导"
              @click="startCurrentTour"
            >
              <span style="font-size: 13px; color: #fff">🧭</span>
            </div>
            <div
              class="shell-action-btn theme-toggle-btn"
              :style="topBtnStyle"
              title="切换明暗"
              @click="onToggleTheme"
            >
              <Transition name="toggle-icon" mode="out-in">
                <SunIcon v-if="isDark" key="sun" color="#fff" />
                <MoonIcon v-else key="moon" color="#fff" />
              </Transition>
            </div>
            <div class="shell-action-btn" :style="topBtnStyle" title="界面设置" @click="settingsOpen = true">
              <SettingsIcon color="#fff" :size="18" />
            </div>
          </div>
        </div>
      </header>

      <div
        class="shell-main p-2 overflow-hidden min-w-0 min-h-0 flex-1 flex flex-col app-main-content app-theme-bg"
        :style="{ backgroundColor: shellMainBg }"
      >
        <AppMainOutlet />
      </div>
    </div>

    <n-drawer v-model:show="settingsOpen" :width="400" placement="right">
      <n-drawer-content title="界面设置" closable>
        <n-scrollbar style="max-height: calc(100vh - 88px)">
          <div class="shell-settings-section">
            <div class="shell-settings-section__title">布局模式</div>
            <p class="shell-settings-section__hint">选择菜单显示在左侧还是顶部</p>
            <LayoutModePicker v-model="layout" />
          </div>
          <div class="shell-settings-section">
            <div class="shell-settings-section__title">主题色</div>
            <p class="shell-settings-section__hint">自定义主色调，会应用到按钮、链接和顶栏</p>
            <ThemeColorPicker />
          </div>
          <div class="shell-settings-section">
            <div class="shell-settings-section__title">主题模式</div>
            <n-radio-group v-model:value="themeRadio">
              <n-radio value="dark" style="margin-bottom: 8px">深色模式</n-radio>
              <n-radio value="light">浅色模式</n-radio>
            </n-radio-group>
          </div>
          <n-divider style="margin: 8px 0 20px" />
          <SettingsView v-if="settingsOpen" embedded hide-appearance />
        </n-scrollbar>
      </n-drawer-content>
    </n-drawer>

    <ProcurementHelpDrawer />
    <ProcurementVideoModal />
    <ProcurementSnapshotLightbox />
    <ProcurementTourOverlay />
    <ProcurementNewbieHub v-model:show="newbieHubOpen" />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NDivider,
  NDrawer,
  NDrawerContent,
  NDropdown,
  NLayoutSider,
  NMenu,
  NRadio,
  NRadioGroup,
  NScrollbar,
  useMessage
} from 'naive-ui'
import AppBrandLogo from '@/components/AppBrandLogo.vue'
import SettingsIcon from '@/components/icons/SettingsIcon.vue'
import SunIcon from '@/components/icons/SunIcon.vue'
import MoonIcon from '@/components/icons/MoonIcon.vue'
import AppMainOutlet from '@/layout/AppMainOutlet.vue'
import LayoutModePicker from '@/components/LayoutModePicker.vue'
import ThemeColorPicker from '@/components/ThemeColorPicker.vue'
import SettingsView from '@/views/Settings.vue'
import ProcurementHelpDrawer from '@/components/procurement/ProcurementHelpDrawer.vue'
import ProcurementVideoModal from '@/components/procurement/ProcurementVideoModal.vue'
import ProcurementSnapshotLightbox from '@/components/procurement/ProcurementSnapshotLightbox.vue'
import ProcurementTourOverlay from '@/components/procurement/ProcurementTourOverlay.vue'
import ProcurementNewbieHub from '@/components/procurement/ProcurementNewbieHub.vue'
import { useAppTheme } from '@/composables/useAppTheme.js'
import { useSxjkNavStore } from '@/stores/sxjkNav.js'
import { STAFF_ROLE_PRESETS, useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'AppMainShell' })

defineProps({
  appName: { type: String, default: '咸鱼外卖助手' },
  appVersion: { type: String, default: '' }
})

const router = useRouter()
const route = useRoute()
const message = useMessage()
const { isDark, layout, primaryColor, toggleTheme, appSurfaceBgForMode } = useAppTheme()
const navStore = useSxjkNavStore()
const procStore = useProcurementStore()

const settingsOpen = ref(false)
const newbieHubOpen = ref(false)
const menuOptions = computed(() => navStore.menuOptions)
const activePath = ref(route?.path || '/procurement/home')
const defaultExpandedKeys = ['/xianyu-group']

const staffLabel = computed(() => {
  const s = procStore.staff
  if (!s) return '选择岗位'
  return `${s.name} · ${s.role_label || s.role}`
})

const roleMenuOptions = computed(() =>
  STAFF_ROLE_PRESETS.map((r) => ({
    label: `${r.name} (${r.roleLabel})`,
    key: r.username
  }))
)

async function onSelectRole(username) {
  try {
    const s = await procStore.switchStaffRole(username)
    message.success(`已切换为「${s?.name} · ${s?.role_label || ''}」`)
  } catch (e) {
    message.warning(e?.message || '切换岗位未成功')
  }
}

function resolveHelpKey(pathStr) {
  const p = String(pathStr || '')
  if (p === '/home') return 'xyHome'
  if (p.startsWith('/accounts')) return 'xyAccounts'
  if (p.startsWith('/tasks')) return 'xyTasks'
  if (p.startsWith('/shop-monitors')) return 'xyShopMonitors'
  if (p.startsWith('/logs')) return 'xyLogs'
  if (p.startsWith('/basic-config')) return 'xyBasicConfig'
  if (p.startsWith('/procurement/accounts-windows')) return 'accounts'
  if (p.startsWith('/procurement/hits')) return 'monitor'
  if (p.startsWith('/procurement/sellers')) return 'sellers'
  if (p.startsWith('/procurement/orders/')) return 'casesPrebuy'
  if (p.startsWith('/procurement/orders')) return 'cases'
  if (p.startsWith('/procurement/im')) return 'im'
  if (p.startsWith('/procurement/pricebook')) return 'pricebook'
  if (p.startsWith('/procurement/finance')) return 'finance'
  if (p.startsWith('/procurement/tutorials')) return 'tutorials'
  if (p.startsWith('/procurement/manual')) return 'manual'
  return 'home'
}

function resolveTourKey(pathStr) {
  const p = String(pathStr || '')
  if (p === '/home') return 'xyHome'
  if (p.startsWith('/tasks')) return 'xyTasks'
  if (p.startsWith('/shop-monitors')) return 'xyShopMonitors'
  if (p.startsWith('/procurement/hits')) return 'monitor'
  if (p.startsWith('/procurement/orders/')) return 'caseDetail'
  if (p.startsWith('/procurement/orders')) return 'cases'
  if (p.startsWith('/procurement/finance')) return 'finance'
  return 'home'
}

function openCurrentHelp() {
  procStore.openHelpDrawer(resolveHelpKey(route?.path))
}

function startCurrentTour() {
  procStore.startTour(resolveTourKey(route?.path))
}

watch(
  () => route?.path,
  (val) => {
    const p = val || '/procurement/home'
    if (activePath.value !== p) activePath.value = p
  },
  { immediate: true }
)

const shellMainBg = computed(() => (isDark.value ? '#101014' : '#f5f5f5'))
const topHeaderBg = computed(() => (isDark.value ? '#161b22' : primaryColor.value))
const topHeaderFg = computed(() => (isDark.value ? 'rgba(255,255,255,0.92)' : '#fff'))

const topBtnStyle = computed(() => ({
  width: '34px',
  height: '34px',
  borderRadius: '50%',
  backgroundColor: isDark.value ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.22)',
  boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: '0',
  color: topHeaderFg.value,
  flexShrink: '0'
}))

const siderBtnStyle = computed(() => ({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  backgroundColor: isDark.value ? '#3a3a3a' : '#e9e9e9',
  boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: '0'
}))

const themeRadio = computed({
  get: () => (isDark.value ? 'dark' : 'light'),
  set: (v) => {
    if (v === 'dark' || v === 'light') toggleTheme(v === 'dark')
  }
})

function navigateTo(nextPath) {
  const p = String(nextPath || '').trim()
  if (!p) return
  activePath.value = p
  if (route && p !== route.path) {
    nextTick().then(async () => {
      await new Promise((r) => requestAnimationFrame(r))
      router.push(p)
    })
  }
}

const topMenuWrapRef = ref(null)
const indicatorStyle = ref({ transform: 'translate3d(0, 0, 0)', width: '0px', opacity: 0 })
let rafId = 0

function updateIndicator() {
  if (layout.value !== 'top' || !topMenuWrapRef.value) return
  const sel = topMenuWrapRef.value.querySelector('.n-menu-item-content--selected')
  if (!sel) {
    indicatorStyle.value = { transform: 'translate3d(0, 0, 0)', width: '0px', opacity: 0 }
    return
  }
  const wrapRect = topMenuWrapRef.value.getBoundingClientRect()
  const selRect = sel.getBoundingClientRect()
  indicatorStyle.value = {
    transform: `translate3d(${selRect.left - wrapRect.left}px, 0, 0)`,
    width: `${selRect.width}px`,
    opacity: 1
  }
}

function scheduleIndicator() {
  if (layout.value !== 'top') return
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => nextTick().then(updateIndicator))
}

watch(activePath, scheduleIndicator)
watch(isDark, scheduleIndicator)
watch(primaryColor, scheduleIndicator)

let ro = null
let roRaf = 0
function setupResizeObserver() {
  ro?.disconnect()
  ro = null
  if (layout.value !== 'top' || typeof ResizeObserver === 'undefined' || !topMenuWrapRef.value) return
  ro = new ResizeObserver(() => {
    cancelAnimationFrame(roRaf)
    roRaf = requestAnimationFrame(updateIndicator)
  })
  ro.observe(topMenuWrapRef.value)
}

watch(
  () => [layout.value, topMenuWrapRef.value],
  () => {
    if (layout.value === 'top') {
      scheduleIndicator()
      setupResizeObserver()
    }
  },
  { flush: 'post' }
)

function onResize() {
  scheduleIndicator()
}

function onToggleTheme(ev) {
  const next = !isDark.value
  const oldSurface = appSurfaceBgForMode(isDark.value)
  const newSurface = appSurfaceBgForMode(next)
  const docEl = document.documentElement
  docEl.style.setProperty('--vt-old-surface', oldSurface)
  docEl.style.setProperty('--vt-new-surface', newSurface)
  const commit = async () => {
    toggleTheme(next)
    await nextTick()
  }
  if (typeof document.startViewTransition !== 'function') {
    commit().finally(() => {
      docEl.style.removeProperty('--vt-old-surface')
      docEl.style.removeProperty('--vt-new-surface')
    })
    return
  }
  const btn = ev?.currentTarget
  if (!btn || typeof btn.getBoundingClientRect !== 'function') {
    commit().finally(() => {
      docEl.style.removeProperty('--vt-old-surface')
      docEl.style.removeProperty('--vt-new-surface')
    })
    return
  }
  const r = btn.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const trans = document.startViewTransition(commit)
  trans.ready
    .then(() => {
      const radius = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`] },
        { duration: 550, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' }
      )
    })
    .catch(() => {})
  trans.finished.finally(() => {
    docEl.style.removeProperty('--vt-old-surface')
    docEl.style.removeProperty('--vt-new-surface')
  })
}

onMounted(() => {
  procStore.refreshSessionAndSummary()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  cancelAnimationFrame(roRaf)
  ro?.disconnect()
  window.removeEventListener('resize', onResize)
})
</script>
