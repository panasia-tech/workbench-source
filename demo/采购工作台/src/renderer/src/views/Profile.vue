<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { storeToRefs } from 'pinia'
import {
  NButton,
  NSkeleton,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NAlert,
  NTag,
  useMessage,
  NGrid,
  NGridItem,
  NDataTable,
  NPagination,
  useThemeVars
} from 'naive-ui'
import { useUserStore } from '@/stores/user.js'
import { getEnablePrivacyMask } from '@/utils/account.js'
import { activateUserApi, queryActivationRecordApi } from '@/api/activation.js'
import { APP_PRODUCT } from '@/utils/constants.js'
import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue'

defineOptions({ name: 'Profile' })

const message = useMessage()
const themeVars = useThemeVars()
const userStore = useUserStore()
const { deviceCode, expires, isMember, userInfo } = storeToRefs(userStore)

const privacyMaskEnabled = ref(true)
const activationCode = ref('')
const submitting = ref(false)
const records = ref([])
const loadingRecords = ref(true)
const pageLoading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const totalCount = ref(0)

const loadUserInfoLog = async () => {
  console.log('[Profile] 用户信息已从 Pinia store 加载')
}

const mapRenewalRecord = record => {
  const renewalTime = record.create_time
    ? new Date(record.create_time)
        .toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
        .replace(/\//g, '-')
    : '-'
  const code = record.activation_code || ''
  const isManual = record.source_type === 'manual' || code.startsWith('[管理员')

  let kind = 'code'
  let label = '激活码'
  let extra = null
  let manualVariant = null
  if (isManual) {
    kind = 'manual'
    if (code === '[管理员加时]') {
      label = '管理员加时'
      manualVariant = 'add'
    } else if (code === '[管理员减时]') {
      label = '管理员减时'
      manualVariant = 'reduce'
    } else if (code === '[管理员修改到期]') {
      label = '调整到期时间'
      manualVariant = 'set_expires'
    } else if (code.startsWith('[管理员')) {
      label = code.replace(/^\[|\]$/g, '') || '管理员操作'
      manualVariant = 'other'
    } else {
      label = '管理员操作'
      manualVariant = 'other'
    }
  } else {
    kind = 'code'
    label = '激活码'
    if (code) {
      const masked = code.length > 8 ? code.slice(0, 4) + '****' + code.slice(-4) : code
      extra = privacyMaskEnabled.value ? masked : code
    }
  }
  const formatDuration = days => {
    if (!days) return '-'
    if (days >= 365) {
      const y = Math.floor(days / 365)
      const rest = days % 365
      return rest === 0 ? `${y}年` : `${y}年${rest}天`
    } else if (days >= 30) {
      const m = Math.floor(days / 30)
      const rest = days % 30
      return rest === 0 ? `${m}个月` : `${m}个月${rest}天`
    } else {
      return `${days}天`
    }
  }
  let duration = '-'
  if (isManual && record.duration_hours != null) {
    const hours = Number(record.duration_hours)
    duration = Number.isFinite(hours) ? `${hours}小时` : '-'
  } else {
    duration = formatDuration(record.duration)
  }
  const remark = (record.remark != null ? String(record.remark).trim() : '') || '-'
  return {
    id: record.id,
    renewalTime,
    renewalWayKind: kind,
    renewalWayLabel: label,
    renewalWayExtra: extra,
    renewalWayManualVariant: manualVariant,
    duration,
    remark,
    status: record.status || 'success',
    reason: record.reason || null
  }
}

const loadRecords = async () => {
  try {
    loadingRecords.value = true
    const info = userStore.userInfo
    if (!info || !info.id) {
      records.value = []
      totalCount.value = 0
      return
    }
    const res = await queryActivationRecordApi({ page: page.value, pageSize: pageSize.value })
    if (res) {
      if (res.rows && Array.isArray(res.rows)) {
        records.value = res.rows.map(mapRenewalRecord)
        totalCount.value = res.count || res.rows.length || 0
      }
      console.log(
        '[Profile] 续费记录已加载，总数:',
        totalCount.value,
        '当前页:',
        page.value,
        '每页:',
        pageSize.value
      )
    } else {
      console.error('[Profile] 查询激活记录失败:', res)
      message.error(res?.msg || '加载续费记录失败')
      records.value = []
      totalCount.value = 0
    }
  } catch (err) {
    console.error('加载续费记录失败:', err)
    message.error('加载续费记录失败：' + (err.message || '未知错误'))
    records.value = []
    totalCount.value = 0
  } finally {
    loadingRecords.value = false
  }
}

const handlePageChange = p => {
  page.value = p
  loadRecords()
}

const handlePageSizeChange = s => {
  pageSize.value = s
  page.value = 1
  loadRecords()
}

const handleActivate = async () => {
  if (!activationCode.value || !activationCode.value.trim()) {
    message.error('请输入激活码')
    return
  }
  if (!deviceCode.value) {
    message.error('设备码不存在，请重新登录')
    return
  }
  submitting.value = true
  try {
    const res = await activateUserApi({
      code: activationCode.value.trim(),
      device_code: deviceCode.value,
      app_product: APP_PRODUCT
    })
    if (res) {
      message.success('续费成功')
      activationCode.value = ''
      if (res.expires_time) {
        const next = { ...userInfo.value, expires_time: res.expires_time }
        userStore.setUserInfo(next)
      }
      page.value = 1
      await loadRecords()
    }
  } catch (err) {
    console.error('续费失败:', err)
    page.value = 1
    await loadRecords()
  } finally {
    submitting.value = false
  }
}

const maskCode = code => {
  if (!code || typeof code != 'string') return code || '-'
  return privacyMaskEnabled.value && code.length > 8
    ? code.slice(0, 4) + '****' + code.slice(-4)
    : code
}

const maskedDeviceCode = computed(() => maskCode(deviceCode.value))

const copyDeviceCode = async () => {
  try {
    if (!deviceCode.value) {
      message.warning('设备码不存在')
      return
    }
    await navigator.clipboard.writeText(deviceCode.value)
    message.success('设备码已复制到剪贴板')
  } catch (err) {
    console.error('复制失败:', err)
    message.error('复制失败')
  }
}

const MANUAL_VARIANT_STYLES = {
  add: { color: '#f0a020', textColor: '#ffffff', borderColor: '#f0a020' },
  reduce: { color: '#d03050', textColor: '#ffffff', borderColor: '#d03050' },
  set_expires: { color: '#722ed1', textColor: '#ffffff', borderColor: '#722ed1' },
  other: { color: '#08979c', textColor: '#ffffff', borderColor: '#08979c' }
}

function getManualVariantStyle(variant) {
  return MANUAL_VARIANT_STYLES[variant] || MANUAL_VARIANT_STYLES.other
}

const columns = [
  { title: '续费时间', key: 'renewalTime', width: 180 },
  {
    title: '方式',
    key: 'renewalWay',
    minWidth: 200,
    render(row) {
      const label = row.renewalWayLabel
      if (!label) return '-'
      const kind = row.renewalWayKind === 'manual' ? 'manual' : 'code'
      const primaryColor = themeVars.value.primaryColor
      const color =
        kind === 'code'
          ? { color: primaryColor, textColor: '#ffffff', borderColor: primaryColor }
          : getManualVariantStyle(row.renewalWayManualVariant)
      const children = [h(NTag, { size: 'small', bordered: false, color }, { default: () => label })]
      if (row.renewalWayExtra) {
        children.push(h('span', { class: 'renewal-way-extra' }, [' · ', row.renewalWayExtra]))
      }
      return h('div', { class: 'renewal-way-cell' }, children)
    }
  },
  { title: '续费时长', key: 'duration', width: 110 },
  { title: '备注', key: 'remark', minWidth: 120, ellipsis: { tooltip: true } },
  {
    title: '状态',
    key: 'status',
    minWidth: 100,
    render(row) {
      const success = row.status === 'success'
      const children = [
        h(NTag, { type: success ? 'success' : 'error', size: 'small' }, {
          default: () => (success ? '成功' : '失败')
        })
      ]
      if (!success && row.reason) {
        children.push(
          h(
            'div',
            {
              class: 'renewal-status-reason',
              style: {
                color: '#e54848',
                fontSize: '12px',
                lineHeight: '1.45',
                maxWidth: '260px',
                wordBreak: 'break-word'
              }
            },
            row.reason
          )
        )
      }
      return h('div', { class: 'renewal-status-cell' }, children)
    }
  }
]

// ERP 登录：显示当前员工，退出后回到登录页
const erpStaffName = ref('')
const erpLogout = async () => {
  await window.api?.erpLogout?.()
  window.location.reload()
}

onMounted(async () => {
  window.api?.erpAuthState?.().then(st => {
    erpStaffName.value = st?.loggedIn ? String(st.staff?.name || st.username || '') : ''
  }).catch(() => {})
  const enabled = await getEnablePrivacyMask()
  privacyMaskEnabled.value = enabled
  await loadUserInfoLog()
  try {
    await loadRecords()
  } finally {
    pageLoading.value = false
  }
})
</script>

<template>
  <div
    class="profile-page-root sxjk-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden"
    style="height: 100%"
  >
    <div
      class="sxjk-page-body profile-container flex flex-col flex-1 min-h-0 gap-2 overflow-y-auto overflow-x-hidden scrollbar-hide"
    >
      <SxjkPageNoticeBanner page-key="profile" class="profile-page-notice" />
      <n-card title="个人信息" class="info-card">
        <div v-if="pageLoading" class="profile-info-skeleton" aria-busy="true" aria-label="加载中">
          <n-grid x-gap="16" y-gap="16" :cols="12">
            <n-grid-item :span="6">
              <div class="info-item">
                <n-skeleton height="12px" width="48px" class="sk-line" />
                <div class="info-value-wrapper sk-device-row">
                  <n-skeleton height="18px" class="sk-line sk-flex" />
                  <n-skeleton height="24px" width="52px" :sharp="false" class="sk-line" />
                </div>
              </div>
            </n-grid-item>
            <n-grid-item :span="3">
              <div class="info-item">
                <n-skeleton height="12px" width="56px" class="sk-line" />
                <n-skeleton height="18px" width="88%" class="sk-line" />
              </div>
            </n-grid-item>
            <n-grid-item :span="3">
              <div class="info-item">
                <n-skeleton height="12px" width="56px" class="sk-line" />
                <n-skeleton height="24px" width="64px" :sharp="false" class="sk-line" />
              </div>
            </n-grid-item>
          </n-grid>
        </div>
        <n-grid v-else x-gap="16" y-gap="16" :cols="12">
          <n-grid-item :span="6">
            <div class="info-item">
              <div class="info-label">设备码</div>
              <div class="info-value-wrapper">
                <div class="info-value">{{ maskedDeviceCode || '-' }}</div>
                <n-button
                  size="tiny"
                  type="primary"
                  ghost
                  @click="copyDeviceCode"
                  :disabled="!deviceCode"
                >
                  {{ ' 复制 ' }}
                </n-button>
              </div>
            </div>
          </n-grid-item>
          <n-grid-item :span="6">
            <div class="info-item">
              <div class="info-label">ERP 账号</div>
              <div class="info-value-wrapper">
                <div class="info-value">{{ erpStaffName || '-' }}</div>
                <n-button size="tiny" type="warning" ghost @click="erpLogout">退出登录</n-button>
              </div>
            </div>
          </n-grid-item>
        </n-grid>
      </n-card>
    </div>
  </div>
</template>

<style scoped>
.profile-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
}
.profile-page-notice {
  margin-bottom: 0;
}
.info-card,
.renewal-card,
.records-card {
  border: none;
}
.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.info-label {
  font-size: 12px;
  color: var(--n-text-color-2);
  font-weight: 500;
}
.info-value-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}
.info-value {
  font-size: 14px;
  color: var(--n-text-color);
  font-weight: 600;
  word-break: break-all;
}
.sk-line {
  border-radius: 4px;
}
.sk-flex {
  flex: 1;
  min-width: 0;
}
.sk-device-row {
  width: 100%;
}
.profile-info-skeleton .info-item {
  min-height: 52px;
}
.records-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.records-skeleton-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 0 10px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--n-border-color);
}
.records-skeleton-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--n-border-color);
}
.records-skeleton-row:last-child {
  border-bottom: none;
}
.records-skeleton-row .sk-remark {
  min-width: 72px;
  max-width: 140px;
}
.records-skeleton-row .sk-status {
  flex: 1;
  min-width: 88px;
  max-width: 160px;
}
.renewal-way-cell {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  line-height: 1.5;
}
.renewal-way-extra {
  font-size: 13px;
  color: var(--n-text-color-2);
  word-break: break-all;
}
.renewal-status-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 2px 0;
}
.renewal-status-reason {
  font-size: 12px;
  line-height: 1.45;
  color: #e54848;
  max-width: 260px;
  word-break: break-word;
}
.records-pagination-wrap {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
