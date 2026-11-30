<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { NButton, NTabs, NTabPane, NModal, NSkeleton, NCard, NTag, NSpace } from 'naive-ui'
import { http } from '@/api/client.js'
import { useUserStore } from '@/stores/user.js'
import { useOperationFloatStore } from '@/stores/operationFloat.js'
import { useProcurementStore } from '@/stores/procurement.js'
import { parseEmbedTabs } from '@/utils/embed.js'
import { useAppTheme } from '@/composables/useAppTheme.js'
import { getEnablePrivacyMask } from '@/utils/account.js'
import { APP_PRODUCT } from '@/utils/constants.js'
import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue'

defineOptions({ name: 'Home' })

const router = useRouter()
const userStore = useUserStore()
const procurement = useProcurementStore()
const { deviceCode, expires, isMember } = storeToRefs(userStore)
const operationFloatStore = useOperationFloatStore()
const { isDark } = useAppTheme()

const privacyMaskEnabled = ref(true)
const notifications = ref([])
const loadingNotifications = ref(true)
const operationList = ref([])
const loadingOperations = ref(true)
const showDrawer = ref(false)
const activeItem = ref(null)
const isFullscreen = ref(false)

watch(showDrawer, val => {
  if (!val) isFullscreen.value = false
})

function queryNotificationList(params) {
  return http.post('/app/notification/queryList', params)
}

function queryOperationInfoList(params = {}) {
  return http.post('/app/operation-info/queryList', { ...params, app_product: params.app_product ?? APP_PRODUCT })
}

const loadNotifications = async () => {
  loadingNotifications.value = true
  try {
    const res = await queryNotificationList({ page: 1, pageSize: 10 })
    if (res && res.items) {
      notifications.value = res.items.map(item => ({
        id: item.id,
        type: item.type,
        icon: item.icon || getNotificationIcon(item.type),
        title: item.title,
        message: item.description,
        time: item.time || formatRelativeTime(item.create_time)
      }))
    }
  } catch (err) {
    console.error('加载通知数据失败:', err)
    notifications.value = []
  } finally {
    loadingNotifications.value = false
  }
}

const loadOperationList = async () => {
  loadingOperations.value = true
  try {
    const res = await queryOperationInfoList({ page: 1, pageSize: 10 })
    if (res && res.items) {
      operationList.value = res.items
    }
  } catch (err) {
    console.error('加载操作说明数据失败:', err)
    operationList.value = []
  } finally {
    loadingOperations.value = false
  }
}

const openDrawer = item => {
  activeItem.value = item
  showDrawer.value = true
}

function handleDock() {
  if (activeItem.value) {
    operationFloatStore.dockFromHome(activeItem.value)
    showDrawer.value = false
  }
}

const modalStyle = computed(() =>
  isFullscreen.value
    ? {
        width: '100vw',
        maxWidth: '100vw',
        height: '100vh',
        maxHeight: '100vh',
        margin: 0,
        borderRadius: 0,
        alignSelf: 'stretch'
      }
    : {
        width:
          activeItem.value?.content_type === 'embed'
            ? 'min(1040px, calc(100vw - 32px))'
            : 'min(680px, calc(100vw - 48px))'
      }
)

const contentStyle = computed(() => ({
  maxHeight: isFullscreen.value ? 'calc(100vh - 120px)' : 'min(76vh, 720px)',
  overflowY: 'auto',
  overflowX: 'hidden',
  overscrollBehavior: 'contain',
  boxSizing: 'border-box',
  padding: '10px 14px 20px 12px',
  minHeight: 0,
  backgroundColor: isDark.value ? '#1c1c22' : '#ffffff'
}))

const htmlToText = html => {
  if (!html) return ''
  const el = document.createElement('div')
  el.innerHTML = html
  const text = el.textContent || el.innerText || ''
  return text.length > 100 ? text.substring(0, 100) + '...' : text
}

function getItemSummary(item) {
  if (!item) return ''
  if (item.content_type === 'embed') {
    const tabs = parseEmbedTabs(item)
    return tabs.length
      ? `嵌入：${tabs
          .map(tab => String(tab.tabName || '未命名').trim())
          .filter(Boolean)
          .slice(0, 3)
          .join('、')}${tabs.length > 3 ? '…' : ''}`
      : '嵌入（未配置）'
  }
  return item.operation_content ? htmlToText(item.operation_content) : ''
}

const formatRelativeTime = time => {
  if (!time) return ''
  const now = new Date()
  const target = new Date(time)
  const diff = now - target
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  return diff < minute
    ? '刚刚'
    : diff < hour
      ? `${Math.floor(diff / minute)}分钟前`
      : diff < day
        ? `${Math.floor(diff / hour)}小时前`
        : diff < 7 * day
          ? `${Math.floor(diff / day)}天前`
          : target.toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            })
}

const getNotificationIcon = type =>
  ({
    system: '📢',
    reminder: '🔔',
    normal: '✅',
    warning: '⚠️',
    error: '❌'
  })[type] || '📢'

const maskDeviceCode = code => {
  if (!code || typeof code != 'string') return code || '-'
  return privacyMaskEnabled.value && code.length > 8
    ? code.slice(0, 4) + '****' + code.slice(-4)
    : code
}

const maskedDeviceCode = computed(() => maskDeviceCode(deviceCode.value))

const loadAll = async () => {
  await Promise.all([loadNotifications(), loadOperationList()])
}

const isLoading = computed(() => loadingNotifications.value || loadingOperations.value)

onMounted(async () => {
  privacyMaskEnabled.value = await getEnablePrivacyMask()
  await Promise.all([loadAll(), procurement.refreshSessionAndSummary()])
})
async function switchStaffAccount() {
  await window.api?.erpLogout?.()
  window.location.reload()
}
</script>

<template>
  <div
    class="home-page-root sxjk-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
    style="height: 100%"
  >
    <div
      class="sxjk-page-body home-container flex flex-col flex-1 min-h-0 gap-2 overflow-y-auto overflow-x-hidden scrollbar-hide"
    >
      <SxjkPageNoticeBanner page-key="home" class="home-page-notice" />
      <n-card v-if="loadingNotifications || notifications.length > 0" title="通知信息" class="notification-card">
        <div
          v-if="loadingNotifications"
          class="notification-skeleton"
          aria-busy="true"
          aria-label="加载中"
        >
          <div v-for="o in 3" :key="o" class="notification-card-item skeleton-placeholder">
            <n-skeleton height="28px" width="28px" :sharp="false" class="skeleton-icon-block" />
            <div class="skeleton-text-col">
              <n-skeleton height="13px" width="68%" class="skeleton-line" />
              <n-skeleton height="12px" width="100%" class="skeleton-line" />
            </div>
          </div>
        </div>
        <div v-else class="notification-grid">
          <div
            v-for="item in notifications"
            :key="item.id"
            :class="['notification-card-item', { [`notification-type-${item.type}`]: true }]"
          >
            <div class="notification-card-icon">
              <div :class="['icon-wrapper', `icon-${item.type}`]">{{ item.icon }}</div>
            </div>
            <div class="notification-card-content">
              <div class="notification-card-header">
                <span class="notification-card-title">{{ item.title }}</span>
                <span class="notification-card-time">{{ item.time }}</span>
              </div>
              <div class="notification-card-message">{{ item.message || item.description }}</div>
            </div>
          </div>
        </div>
      </n-card>
      <n-card title="用户信息" segmented class="user-info-card">
        <div
          v-if="isLoading"
          class="user-info-skeleton"
          aria-busy="true"
          aria-label="加载中"
        >
          <div v-for="o in 1" :key="o" class="info-item-card skeleton-placeholder">
            <n-skeleton height="44px" width="44px" :sharp="false" class="skeleton-user-icon" />
            <div class="skeleton-text-col skeleton-user-meta">
              <n-skeleton height="12px" width="52px" class="skeleton-line" />
              <n-skeleton height="15px" width="88%" class="skeleton-line" />
            </div>
          </div>
        </div>
        <div v-else class="user-info-grid">
          <div class="info-item-card">
            <div class="info-icon">🔐</div>
            <div class="info-content-wrapper">
              <div class="info-label">设备码</div>
              <div class="info-value">{{ maskedDeviceCode }}</div>
            </div>
          </div>
        </div>
      </n-card>
      <n-card title="📋 操作说明" segmented class="info-card">
        <template #header-extra>
          <n-space size="small" align="center">
            <n-button
              size="tiny"
              secondary
              type="primary"
              @click="router.push({ path: '/procurement/tutorials', query: { group: '咸鱼外卖助手' } })"
            >
              ▶ 咸鱼外卖 6 节视频教程
            </n-button>
            <n-button size="tiny" tertiary @click="procurement.openHelpDrawer('xyHome', 'XY-N01')">
              ？看本页教程
            </n-button>
          </n-space>
        </template>
        <div v-if="loadingOperations" class="info-skeleton" aria-busy="true" aria-label="加载中">
          <div v-for="o in 3" :key="o" class="info-item-rich info-skeleton-block">
            <n-skeleton height="17px" width="42%" class="skeleton-line" />
            <div class="info-skeleton-preview-lines">
              <n-skeleton height="13px" width="100%" class="skeleton-line" />
              <n-skeleton height="13px" width="92%" class="skeleton-line" />
            </div>
          </div>
        </div>
        <div v-else-if="operationList.length === 0" class="info-empty">暂无操作说明</div>
        <div v-else class="info-content">
          <div
            v-for="item in operationList"
            :key="item.id"
            class="info-item-rich clickable-info-item"
            @click="openDrawer(item)"
          >
            <div v-if="item.title" class="info-title">{{ item.title }}</div>
            <div v-if="getItemSummary(item)" class="info-content-preview">{{ getItemSummary(item) }}</div>
          </div>
        </div>
      </n-card>
      <n-card title="泛亚采购工作台快捷入口" segmented class="info-card">
        <template #header-extra>
          <n-space size="small" align="center">
            <n-tag v-if="procurement.staff" size="small" type="primary" :bordered="false">
              {{ procurement.staff.name }} · {{ procurement.staff.role_label }}
            </n-tag>
            <n-button size="tiny" secondary @click="switchStaffAccount">切换账号</n-button>
          </n-space>
        </template>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-4 text-xs">
            <span>今日待买单：<strong class="text-sm">{{ procurement.counts.today }}</strong></span>
            <span>到货二次议价：<strong class="text-sm">{{ procurement.counts.issue }}</strong></span>
            <span>已完结归档：<strong class="text-sm">{{ procurement.counts.done }}</strong></span>
          </div>
          <n-space size="small" wrap>
            <n-button size="small" type="primary" @click="router.push('/procurement/orders')">进入采购订单</n-button>
            <n-button size="small" secondary type="primary" @click="router.push('/procurement/im')">合规议价聊天</n-button>
            <n-button size="small" tertiary @click="router.push('/procurement/pricebook')">行情参考表</n-button>
            <n-button size="small" tertiary @click="procurement.openHelpDrawer('xyHome', 'XY-N01')">？看本页视频</n-button>
          </n-space>
        </div>
      </n-card>
    </div>
    <n-modal
      :show="showDrawer"
      @update:show="showDrawer = $event"
      preset="card"
      :title="activeItem?.title || '操作说明'"
      :bordered="false"
      :segmented="{ content: true, footer: 'soft' }"
      :mask-closable="true"
      :style="modalStyle"
      :content-style="contentStyle"
    >
      <template #header-extra>
        <n-space size="small" align="center" :wrap="false">
          <n-button size="small" tertiary @click="isFullscreen = !isFullscreen">
            {{ isFullscreen ? '退出全屏' : '全屏' }}
          </n-button>
          <n-button size="small" type="primary" @click="handleDock">悬浮</n-button>
        </n-space>
      </template>
      <template #footer>
        <n-button @click="showDrawer = false">关闭</n-button>
      </template>
      <div class="operation-modal-slot" :class="{ 'operation-modal-slot--fullscreen': isFullscreen }">
        <template v-if="activeItem?.content_type === 'embed'">
          <template v-if="parseEmbedTabs(activeItem).length">
            <div class="operation-embed-wrap">
              <n-tabs type="line" animated>
                <n-tab-pane
                  v-for="(tab, index) in parseEmbedTabs(activeItem)"
                  :key="index"
                  :name="String(index)"
                  :tab="tab.tabName || `页面${index + 1}`"
                >
                  <iframe
                    class="operation-embed-iframe"
                    :src="tab.iframeUrl"
                    title=""
                    sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  ></iframe>
                </n-tab-pane>
              </n-tabs>
            </div>
          </template>
          <div v-else class="operation-drawer-empty">嵌入页未配置或链接无效</div>
        </template>
        <template v-else>
          <div
            v-if="activeItem?.operation_content"
            class="operation-drawer-content"
            v-html="activeItem.operation_content"
          ></div>
          <div v-else class="operation-drawer-empty">暂无内容</div>
        </template>
      </div>
    </n-modal>
  </div>
</template>

<style scoped>
.home-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.home-page-notice {
  margin-bottom: 0;
}
.notification-card {
  border: none;
}
.notification-grid,
.notification-skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.skeleton-placeholder.notification-card-item {
  min-height: 56px;
}
.skeleton-text-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  justify-content: center;
}
.skeleton-line {
  border-radius: 4px;
}
.skeleton-icon-block {
  border-radius: 6px !important;
  flex-shrink: 0;
}
.user-info-skeleton {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.skeleton-user-icon {
  border-radius: 10px !important;
  flex-shrink: 0;
}
.skeleton-user-meta {
  gap: 10px;
}
.info-skeleton {
  display: flex;
  flex-direction: column;
}
.info-skeleton-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0 16px;
  margin-bottom: 0;
  border-bottom: 1px solid var(--n-border-color);
}
.info-skeleton-block:last-child {
  border-bottom: none;
  padding-bottom: 4px;
}
.info-skeleton-preview-lines {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.notification-card-item {
  padding: 8px 12px;
  background: var(--n-color-hover);
  border: 1px solid var(--n-border-color);
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
}
.notification-type-system {
  border-left: 2px solid var(--theme-primary-color);
}
.notification-type-reminder {
  border-left: 2px solid #f0a020;
}
.notification-type-normal {
  border-left: 2px solid var(--theme-primary-color);
}
.notification-type-warning {
  border-left: 2px solid #f0a020;
}
.notification-type-error {
  border-left: 2px solid #d03050;
}
.icon-wrapper {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.notification-card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.home-page-notice {
  margin-bottom: 12px;
}
.notification-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.notification-card-title {
  font-size: 13px;
  font-weight: 500;
}
.notification-card-time {
  font-size: 11px;
  color: var(--n-text-color-3);
}
.notification-card-message {
  font-size: 12px;
  color: var(--n-text-color-2);
  line-height: 1.4;
}
.user-info-card {
  border: none;
}
.user-info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.info-item-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: var(--n-color-hover);
  border-radius: 10px;
}
.info-icon {
  font-size: 24px;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--theme-primary-color-15), var(--theme-primary-color-08));
  border-radius: 10px;
}
.info-label {
  font-size: 12px;
  color: var(--n-text-color-2);
  margin-bottom: 4px;
}
.info-value {
  font-size: 14px;
  font-weight: 600;
  word-break: break-all;
}
.member-tag {
  font-size: 12px;
  padding: 3px 10px;
}
.info-card {
  border: none;
}
.info-empty {
  text-align: center;
  padding: 20px;
  color: var(--n-text-color-3);
}
.info-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.info-item-rich {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--n-border-color);
}
.info-item-rich:last-child {
  border: none;
}
.clickable-info-item {
  cursor: pointer;
  padding: 12px;
  border-radius: 8px;
}
.info-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 8px;
}
.info-content-preview {
  color: var(--n-text-color-2);
  line-height: 1.6;
  font-size: 14px;
}
.operation-modal-slot {
  -webkit-overflow-scrolling: touch;
}
.operation-drawer-content {
  line-height: 1.8;
  word-wrap: break-word;
  word-break: break-word;
}
.operation-drawer-content img {
  max-width: 100%;
  height: auto;
}
.operation-drawer-empty {
  text-align: center;
  padding: 40px;
  color: var(--n-text-color-3);
}
.operation-embed-wrap {
  min-height: 200px;
}
.operation-embed-iframe {
  width: 100%;
  height: min(60vh, 520px);
  border: 0;
  border-radius: 8px;
  background: var(--n-color);
}
.operation-modal-slot--fullscreen .operation-embed-iframe {
  height: calc(100vh - 220px);
  min-height: 280px;
}
:deep(.n-card) {
  border: none !important;
}
@media (max-width: 768px) {
  .user-info-grid,
  .user-info-skeleton {
    grid-template-columns: 1fr;
  }
}
</style>
