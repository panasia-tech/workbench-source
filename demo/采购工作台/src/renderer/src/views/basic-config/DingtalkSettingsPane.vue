<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import 'swiper/css'
import { NForm, NFormItem, NAlert, NInput, NButton, NIcon, useMessage, useDialog } from 'naive-ui'
import { useAppTheme } from '@/composables/useAppTheme.js'
import { canSendDingtalkMarkdown, sendDingtalkMarkdown } from '@/utils/notify.js'
import { replaceDingtalkSettings } from '@/api/dingtalk.js'
import { clampText, MAX_TEXT_LEN } from '@/utils/format.js'
import {
  syncDingtalkRobots,
  normalizeDingtalkRobots,
  mergeDingtalkRobots,
  saveDingtalkRobots
} from '@/utils/dingtalk-cloud-sync.js'

const message = useMessage()
const dialog = useDialog()
const { isDark } = useAppTheme()

const loading = ref(!1)
const robots = ref([
  {
    webhook: '',
    secret: '',
    name: '',
    available: !0,
    lastDingtalkTestAt: '',
    lastDingtalkTestError: '',
    lastDingtalkTestTrigger: '',
    lastAutoTestCredentialSha256: ''
  }
])
const activeIndex = ref('0')
const testing = ref(!1)
const autoTesting = ref(!1)
const lastConnectTest = ref(null)
const initializing = ref(!0)
const disposed = ref(!1)

async function sha256Hex(value) {
  const data = new TextEncoder().encode(String(value ?? '')),
    digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, '0')).join('')
}

function normalizeRobots() {
  return normalizeDingtalkRobots(robots.value)
}

async function saveRobots(list, { silentSuccess = !1 } = {}) {
  const snapshot = robots.value.map(r => ({ ...r })),
    next = Array.isArray(list) ? normalizeDingtalkRobots(list) : normalizeRobots()
  try {
    const res = await replaceDingtalkSettings({ dingtalkRobots: next }, { custom: { silentError: !0 } })
    if (res && Array.isArray(res.dingtalkRobots))
      return (
        (robots.value = mergeDingtalkRobots(snapshot, res)),
        await saveDingtalkRobots(robots.value),
        silentSuccess || message.success('配置已保存，立即生效'),
        { ok: !0 }
      )
  } catch {}
  const saved = await window.api.updateAppConfig({ dingtalkRobots: next })
  return saved?.ok
    ? (silentSuccess || message.success('配置已保存，立即生效'), { ok: !0 })
    : (silentSuccess || message.error('保存配置失败：' + (saved?.error || '未知错误')), {
        ok: !1,
        error: saved?.error
      })
}

function credentialSignature() {
  return JSON.stringify(
    robots.value.map(r => ({
      webhook: String(r?.webhook ?? '').trim(),
      secret: String(r?.secret ?? '').trim()
    }))
  )
}

function robotDisplayName(robot, index) {
  return clampText(robot?.name) || `机器人 ${index + 1}`
}

function isRobotUnavailable(robot) {
  return !!robot && robot.available === !1
}

async function markRobotTestResult(index, { success, error, trigger }) {
  const robot = robots.value[index]
  if (!robot) return
  const webhook = String(robot.webhook || '').trim(),
    secret = String(robot.secret || '').trim(),
    sha = await sha256Hex(JSON.stringify({ webhook, secret }))
  robot.available = !!success
  robot.lastDingtalkTestAt = new Date().toISOString()
  robot.lastDingtalkTestError = success ? '' : String(error || '').slice(0, 500)
  robot.lastDingtalkTestTrigger = trigger === 'manual' ? 'manual' : 'auto'
  robot.lastAutoTestCredentialSha256 = sha
}

const swiperInstance = ref(null)
const tabsWrapperRef = ref(null)
const tabsScrollable = ref(!1)
const tabsCanScrollLeft = ref(!1)
const tabsCanScrollRight = ref(!1)
const tabElMap = ref({})

function setTabEl(el, index) {
  el ? (tabElMap.value[index] = el) : delete tabElMap.value[index]
}

function updateScrollState() {
  const el = tabsWrapperRef.value
  if (!el) return
  const { scrollWidth, clientWidth, scrollLeft } = el
  tabsScrollable.value = scrollWidth > clientWidth
  tabsCanScrollLeft.value = scrollLeft > 0
  tabsCanScrollRight.value = scrollLeft < scrollWidth - clientWidth - 1
}

function scrollTabsBy(delta) {
  const el = tabsWrapperRef.value
  el && (el.scrollBy({ left: delta, behavior: 'smooth' }), nextTick(() => updateScrollState()))
}

function onTabsWheel(e) {
  const el = tabsWrapperRef.value
  el && ((el.scrollLeft += e.deltaY || e.deltaX), updateScrollState())
}

function centerActiveTab() {
  nextTick(() => {
    requestAnimationFrame(() => {
      const wrapper = tabsWrapperRef.value,
        idx = Math.min(
          Math.max(parseInt(activeIndex.value, 10) || 0, 0),
          Math.max(robots.value.length - 1, 0)
        ),
        tabEl = tabElMap.value[idx]
      if (!wrapper || !tabEl) {
        updateScrollState()
        return
      }
      const wrapRect = wrapper.getBoundingClientRect(),
        tabRect = tabEl.getBoundingClientRect(),
        tabCenter = tabRect.left + tabRect.width / 2,
        wrapCenter = wrapRect.left + wrapRect.width / 2,
        delta = tabCenter - wrapCenter
      Math.abs(delta) > 0.5 && wrapper.scrollBy({ left: delta, behavior: 'smooth' })
      nextTick(() => updateScrollState())
    })
  })
}

function syncSwiperToActive() {
  const max = Math.max(robots.value.length - 1, 0),
    idx = Math.min(Math.max(parseInt(activeIndex.value, 10) || 0, 0), max),
    swiper = swiperInstance.value
  if (swiper) {
    try {
      swiper.update()
    } catch {}
    swiper.activeIndex !== idx && swiper.slideTo(idx, 0)
  }
  centerActiveTab()
}

function onSwiper(instance) {
  swiperInstance.value = instance
}

function onSlideChange(swiper) {
  const idx = swiper.activeIndex,
    str = String(idx)
  activeIndex.value !== str && (activeIndex.value = str)
}

function selectTab(index) {
  activeIndex.value = String(index)
}

function addRobot() {
  robots.value.push({
    webhook: '',
    secret: '',
    name: '',
    available: !0,
    lastDingtalkTestAt: '',
    lastDingtalkTestError: '',
    lastDingtalkTestTrigger: '',
    lastAutoTestCredentialSha256: ''
  })
  activeIndex.value = String(robots.value.length - 1)
}

function isRobotFilled(robot) {
  if (!robot) return !1
  const webhook = String(robot.webhook ?? '').trim(),
    secret = String(robot.secret ?? '').trim()
  return webhook.length > 0 || secret.length > 0
}

function removeRobotAt(index) {
  if (robots.value.length <= 1) {
    robots.value[0].webhook = ''
    robots.value[0].secret = ''
    robots.value[0].name = ''
    robots.value[0].available = !0
    robots.value[0].lastDingtalkTestAt = ''
    robots.value[0].lastDingtalkTestError = ''
    robots.value[0].lastDingtalkTestTrigger = ''
    robots.value[0].lastAutoTestCredentialSha256 = ''
    return
  }
  const current = Math.min(Math.max(parseInt(activeIndex.value, 10) || 0, 0), robots.value.length - 1)
  robots.value.splice(index, 1)
  const max = robots.value.length - 1
  let next = current
  index < current
    ? (next = current - 1)
    : index === current && (next = Math.min(index, max))
  activeIndex.value = String(Math.max(0, Math.min(next, max)))
}

function handleRemoveRobot(index) {
  if (loading.value) return
  const robot = robots.value[index]
  if (!robot) return
  const doRemove = () => {
    removeRobotAt(index), saveNow()
  }
  if (!isRobotFilled(robot)) {
    doRemove()
    return
  }
  const name = robotDisplayName(robot, index),
    isLast = robots.value.length <= 1
  dialog.warning({
    title: isLast ? '清空机器人' : '删除机器人',
    content: isLast
      ? `「${name}」已填写 Webhook 或加签密钥，确定清空当前机器人吗？`
      : `「${name}」已填写 Webhook 或加签密钥，确定从列表中删除吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: () => {
      doRemove()
    }
  })
}

function previewWebhookHost(url) {
  try {
    const u = new URL(String(url || '').trim()),
      token = u.searchParams.get('access_token') || '',
      masked = token.length >= 8 ? `…${token.slice(-6)}` : token ? '…' : ''
    return `${u.hostname}${masked}`
  } catch {
    return ''
  }
}

function formatTestTime(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleString('zh-CN', { hour12: !1 })
  } catch {
    return String(value)
  }
}

async function loadConnectTestState() {
  if (typeof window.api?.getDingtalkConnectTestState == 'function')
    try {
      const res = await window.api.getDingtalkConnectTestState()
      if (!res?.ok) return
      lastConnectTest.value = res.latestConnectTest != null ? { ...res.latestConnectTest } : null
    } catch (err) {
      console.warn('[DingtalkSettingsPane] 读取钉钉连接测试摘要失败', err)
    }
}

let autoTestTimer = null

function clearAutoTestTimer() {
  autoTestTimer && (clearTimeout(autoTestTimer), (autoTestTimer = null))
}

function scheduleAutoTest() {
  clearAutoTestTimer(),
    (autoTestTimer = setTimeout(() => {
      autoTestTimer = null, runConnectTest({ trigger: 'auto' })
    }, 600))
}

const loadConfig = async () => {
    try {
      loading.value = !0
      const res = await syncDingtalkRobots()
      res.ok
        ? ((robots.value = res.list), (activeIndex.value = '0'), await loadConnectTestState())
        : message.error('加载配置失败：' + (res.error || '未知错误'))
    } catch (err) {
      console.error('[DingtalkSettingsPane] 配置加载异常:', err), message.error('加载配置失败：' + String(err))
    } finally {
      loading.value = !1,
        setTimeout(async () => {
          ;(initializing.value = !1), await nextTick(), attachScrollListener(), syncSwiperToActive(), scheduleAutoTest()
        }, 100)
    }
  },
  persistConfig = async partial => {
    if (!(disposed.value || initializing.value))
      try {
        loading.value = !0
        if (partial.dingtalkRobots != null) {
          await saveRobots(partial.dingtalkRobots, { silentSuccess: !1 })
          return
        }
        const res = await window.api.updateAppConfig(partial)
        res && res.ok
          ? message.success('配置已保存，立即生效')
          : message.error('保存配置失败：' + (res?.error || '未知错误'))
      } catch (err) {
        console.error('[DingtalkSettingsPane] 配置保存异常:', err), message.error('保存配置失败：' + String(err))
      } finally {
        disposed.value || (loading.value = !1)
      }
  },
  configWatchers = [
    watch(
      () => credentialSignature(),
      () => {
        disposed.value || initializing.value || scheduleAutoTest()
      }
    ),
    watch(activeIndex, async () => {
      disposed.value || initializing.value || (await nextTick(), syncSwiperToActive())
    }),
    watch(
      () => robots.value.length,
      async () => {
        disposed.value || initializing.value || (await nextTick(), syncSwiperToActive())
      }
    )
  ],
  saveNow = async () => {
    !disposed.value && !initializing.value && (await persistConfig({ dingtalkRobots: normalizeRobots() }))
  },
  runConnectTest = async options => {
    const trigger = options?.trigger === 'manual' ? 'manual' : 'auto',
      list = normalizeRobots(),
      configHash = await sha256Hex(
        JSON.stringify(
          list.map(r => ({
            webhook: String(r.webhook ?? '').trim(),
            secret: String(r?.secret ?? '').trim()
          }))
        )
      )
    if (!canSendDingtalkMarkdown() || !window.api?.updateAppConfig) {
      trigger === 'manual' && message.error('当前环境无法发送钉钉')
      return
    }
    const canRecord = typeof window.api.recordDingtalkConnectTest == 'function'
    if (trigger === 'manual') {
      const idx = Math.min(
          Math.max(parseInt(activeIndex.value, 10) || 0, 0),
          Math.max(robots.value.length - 1, 0)
        ),
        robot = robots.value[idx] || {},
        webhook = String(robot.webhook || '').trim(),
        secret = String(robot.secret || '').trim()
      if (!webhook) {
        message.warning('请先在当前标签页填写钉钉机器人 Webhook')
        return
      }
      if (!secret) {
        message.warning(
          '本应用仅支持钉钉机器人的「加签」模式：请先在钉钉里给机器人勾选加签安全设置，并把 SEC 开头的密钥填到下方「机器人秘钥」后再测试。'
        )
        return
      }
      if (autoTesting.value) return
      ;(autoTesting.value = !0), (testing.value = !0)
      try {
        const saved = await saveRobots(list, { silentSuccess: !0 })
        if (!saved?.ok) {
          message.error('保存钉钉配置失败：' + (saved?.error || '未知错误'))
          return
        }
        const now = new Date().toLocaleString('zh-CN'),
          res = await sendDingtalkMarkdown({
            title: '咸鱼外卖助手 · 连接测试',
            text: `### 钉钉连接测试

这是一条测试消息，说明 Webhook 与加签配置可用。

**时间：** ${now}
`,
            credentialsOverride: { webhook, secret }
          }),
          errText = res?.success ? '' : res?.error || '未知错误'
        ;(await markRobotTestResult(idx, { success: !!res?.success, error: errText, trigger: 'manual' })),
          await saveNow(),
          canRecord &&
            (await window.api.recordDingtalkConnectTest({
              configHash,
              success: !!res?.success,
              error: res?.success ? null : res?.error || '发送失败',
              trigger: 'manual',
              webhookUrl: webhook
            }))
        const host = previewWebhookHost(webhook)
        ;(lastConnectTest.value = {
          success: !!res?.success,
          at: new Date().toISOString(),
          trigger: 'manual',
          detail: res?.success ? '' : errText,
          webhookPreview: host
        }),
          canRecord && (await loadConnectTestState()),
          res?.success
            ? message.success('测试消息已发送，请到钉钉群查看')
            : message.error(errText || '发送失败（请确认机器人安全设置为仅加签，且密钥正确）')
      } catch (err) {
        console.error('[DingtalkSettingsPane] 钉钉测试失败:', err)
        const msg = String(err)
        try {
          canRecord &&
            (await window.api.recordDingtalkConnectTest({
              configHash,
              success: !1,
              error: msg,
              trigger: 'manual',
              webhookUrl: webhook
            }))
        } catch (recordErr) {
          console.error('[DingtalkSettingsPane] 写入连接测试记录失败:', recordErr)
        }
        await markRobotTestResult(idx, { success: !1, error: msg, trigger: 'manual' }),
          await saveNow(),
          (lastConnectTest.value = {
            success: !1,
            at: new Date().toISOString(),
            trigger: 'manual',
            detail: msg,
            webhookPreview: previewWebhookHost(webhook)
          }),
          canRecord && (await loadConnectTestState()),
          message.error(`发送失败：${msg}`)
      } finally {
        ;(autoTesting.value = !1), (testing.value = !1)
      }
      return
    }
    const candidates = list
      .map((r, i) => ({
        i,
        w: String(r?.webhook ?? '').trim(),
        s: String(r?.secret ?? '').trim()
      }))
      .filter(r => r.w && r.s)
      .map(r => r.i)
    if (candidates.length !== 0 && !autoTesting.value) {
      autoTesting.value = !0
      try {
        if (!(await saveRobots(list, { silentSuccess: !0 }))?.ok) return
        let changed = !1,
          anySuccess = !1,
          anyFail = !1,
          failText = '',
          preview = '',
          successHost = ''
        for (const i of candidates) {
          const robot = robots.value[i]
          if (!robot) continue
          const webhook = String(robot.webhook || '').trim(),
            secret = String(robot.secret || '').trim()
          if (
            !webhook ||
            !secret ||
            (await sha256Hex(JSON.stringify({ webhook, secret }))) ===
              String(robot.lastAutoTestCredentialSha256 || '').trim()
          )
            continue
          ;(changed = !0), (successHost = webhook)
          const nowStr = new Date().toLocaleString('zh-CN')
          let res
          try {
            res = await sendDingtalkMarkdown({
              title: '咸鱼外卖助手 · 连接测试',
              text: `### 钉钉连接测试

这是一条测试消息，说明 Webhook 与加签配置可用。

**时间：** ${nowStr}
`,
              credentialsOverride: { webhook, secret }
            })
          } catch (sendErr) {
            const msg = String(sendErr)
            ;(anyFail = !0),
              (failText = msg),
              (preview = previewWebhookHost(webhook)),
              await markRobotTestResult(i, { success: !1, error: msg, trigger: 'auto' }),
              canRecord &&
                (await window.api.recordDingtalkConnectTest({
                  configHash,
                  success: !1,
                  error: msg,
                  trigger: 'auto',
                  webhookUrl: webhook
                })),
              await new Promise(r => setTimeout(r, 400))
            continue
          }
          const errText = res?.success ? '' : res?.error || '未知错误'
          ;(await markRobotTestResult(i, { success: !!res?.success, error: errText, trigger: 'auto' })),
            res?.success ? (anySuccess = !0) : ((anyFail = !0), (failText = errText)),
            (preview = previewWebhookHost(webhook)),
            canRecord &&
              (await window.api.recordDingtalkConnectTest({
                configHash,
                success: !!res?.success,
                error: res?.success ? null : res?.error || '发送失败',
                trigger: 'auto',
                webhookUrl: webhook
              })),
            await new Promise(r => setTimeout(r, 400))
        }
        changed &&
          ((lastConnectTest.value = {
            success: anySuccess && !anyFail,
            at: new Date().toISOString(),
            trigger: 'auto',
            detail: anySuccess && !anyFail ? '' : failText,
            webhookPreview: preview || previewWebhookHost(successHost)
          }),
          canRecord && (await loadConnectTestState()),
          anySuccess && !anyFail
            ? message.success('检测到 Webhook 与密钥已填写，已自动发送连接测试并成功')
            : anyFail && !anySuccess
              ? message.error(`自动连接测试失败：${failText || '未知错误'}`)
              : anyFail &&
                message.warning('部分钉钉机器人自动测试未通过，请查看红色标签并修正后手动测试'))
      } catch (err) {
        console.error('[DingtalkSettingsPane] 自动钉钉测试失败:', err),
          message.error(`自动连接测试异常：${String(err)}`)
      } finally {
        autoTesting.value = !1
      }
    }
  },
  handleManualTest = () => runConnectTest({ trigger: 'manual' })

let detachScrollListener = null,
  onWindowResize = null

function attachScrollListener() {
  detachScrollListener && (detachScrollListener(), (detachScrollListener = null))
  const el = tabsWrapperRef.value
  if (el) {
    const handler = () => updateScrollState()
    el.addEventListener('scroll', handler, { passive: !0 }), (detachScrollListener = () => el.removeEventListener('scroll', handler))
  }
}

function detachTabsScroll() {
  detachScrollListener && (detachScrollListener(), (detachScrollListener = null))
}

onMounted(() => {
  disposed.value = !1
  loadConfig()
  onWindowResize = () => updateScrollState()
  window.addEventListener('resize', onWindowResize)
  nextTick(() => {
    attachScrollListener(), updateScrollState()
  })
})

onBeforeUnmount(() => {
  clearAutoTestTimer()
  disposed.value = !0
  loading.value = !1
  configWatchers.forEach(stop => stop())
  detachTabsScroll()
  onWindowResize && (window.removeEventListener('resize', onWindowResize), (onWindowResize = null))
})
</script>

<template>
  <div id="notification-settings-section-dingtalk" class="dingtalk-settings-pane">
    <n-form label-placement="top" style="max-width: 800px">
      <div class="sxjk-page-notice-banner sxjk-page-notice-banner--warning" style="margin-bottom: 16px">
        <p class="sxjk-page-notice-banner__main">
          钉钉机器人安全设置请<strong>仅使用「加签」</strong>：不要同时开启自定义关键词、IP
          白名单等与本方式冲突的选项，否则可能收不到消息。Webhook 与 SEC 密钥需与群内机器人一致。
        </p>
      </div>
      <n-alert
        :type="lastConnectTest ? (lastConnectTest.success ? 'success' : 'error') : 'default'"
        :show-icon="!!lastConnectTest"
        style="margin-bottom: 16px"
      >
        <template v-if="lastConnectTest">
          <div style="font-weight: 500">连接测试 · {{ lastConnectTest.success ? '成功' : '失败' }}</div>
          <div style="font-size: 13px; margin-top: 6px">
            <span
              :style="{
                color: lastConnectTest.success ? 'var(--n-success-color)' : 'var(--n-error-color)',
                fontWeight: 500
              }"
              >{{ lastConnectTest.success ? '已通过' : '未通过' }}</span
            >
            · {{ lastConnectTest.trigger === 'auto' ? '自动' : '手动' }}
          </div>
          <div
            v-if="!lastConnectTest.success && lastConnectTest.detail"
            style="font-size: 13px; margin-top: 8px; white-space: pre-wrap; line-height: 1.5"
          >
            {{ lastConnectTest.detail }}
          </div>
          <div style="font-size: 12px; margin-top: 8px; opacity: 0.9">
            {{ formatTestTime(lastConnectTest.at) }}<template v-if="lastConnectTest.webhookPreview">
              · {{ lastConnectTest.webhookPreview }}</template
            >
          </div>
        </template>
        <template v-else>
          <div style="font-weight: 500">连接测试</div>
          <div style="font-size: 13px; margin-top: 6px; color: var(--n-text-color-3)">
            尚未进行过测试。填写 Webhook 与密钥后可手动发送测试，或打开此页签时会自动试发一次。
          </div>
        </template>
      </n-alert>
      <n-form-item label="钉钉机器人">
        <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
          <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.55">
            可添加多个群机器人供<strong>任务</strong>绑定使用；每个任务在「全域监听」里选择要推送的机器人，仅向绑定群发送（不再全局随机）。单个机器人仍有<strong>每分钟约
            20 条</strong>等频率限制，多群可多建机器人并分别绑定不同任务。请为每个群单独创建机器人并填写 Webhook 与加签密钥。
          </div>
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px">
            <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.5">
              第 {{ (parseInt(activeIndex, 10) || 0) + 1 }} / {{ robots.length }} 个
            </div>
            <div style="display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px">
              <n-button type="primary" :disabled="loading" @click="addRobot">
                <template #icon>
                  <n-icon :size="16">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                    </svg>
                  </n-icon>
                </template>
                添加机器人
              </n-button>
            </div>
          </div>
          <div class="dingtalk-tab-panel">
            <div
              class="dingtalk-tabs-strip"
              :class="{
                'dingtalk-tabs-strip--dark': isDark,
                'dingtalk-tabs-strip--disabled': loading
              }"
            >
              <button
                v-if="tabsScrollable"
                type="button"
                class="dingtalk-tabs-arrow"
                :class="{ 'dingtalk-tabs-arrow--disabled': !tabsCanScrollLeft }"
                :disabled="loading || !tabsCanScrollLeft"
                aria-label="向左滚动标签"
                @click="scrollTabsBy(-200)"
              >
                ‹
              </button>
              <div ref="tabsWrapperRef" class="dingtalk-tabs-wrapper" @wheel.prevent="onTabsWheel">
                <div class="dingtalk-tabs-scroll">
                  <div
                    v-for="(robot, index) in robots"
                    :key="index"
                    class="dingtalk-tab-item"
                    :class="{
                      'dingtalk-tab-item--active': String(index) === activeIndex,
                      'dingtalk-tab-item--disabled': loading,
                      'dingtalk-tab-item--unavailable': isRobotUnavailable(robot)
                    }"
                    role="tab"
                    :aria-selected="String(index) === activeIndex"
                    :ref="el => setTabEl(el, index)"
                    @click="selectTab(index)"
                  >
                    <span class="dingtalk-tab-title">{{ robotDisplayName(robot, index) }}</span>
                    <span
                      class="dingtalk-tab-close"
                      title="关闭"
                      aria-label="关闭此机器人"
                      @click.stop="handleRemoveRobot(index)"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                        />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
              <button
                v-if="tabsScrollable"
                type="button"
                class="dingtalk-tabs-arrow"
                :class="{ 'dingtalk-tabs-arrow--disabled': !tabsCanScrollRight }"
                :disabled="loading || !tabsCanScrollRight"
                aria-label="向右滚动标签"
                @click="scrollTabsBy(200)"
              >
                ›
              </button>
            </div>
            <swiper
              class="dingtalk-content-swiper"
              :slides-per-view="1"
              :space-between="0"
              :simulate-touch="true"
              :grab-cursor="true"
              :resistance-ratio="0.85"
              @swiper="onSwiper"
              @slide-change="onSlideChange"
            >
              <swiper-slide v-for="(robot, index) in robots" :key="`dingtalk-form-${index}`">
                <div class="dingtalk-content-slide-inner">
                  <div style="display: flex; flex-direction: column; gap: 14px; margin-top: 4px">
                    <n-alert v-if="isRobotUnavailable(robot)" type="error" :show-icon="true" style="margin: 0">
                      <div style="font-size: 13px; line-height: 1.55">
                        当前机器人<strong>不可用</strong>（最近一次连接测试未通过）。全域监听中将无法选择；请核对
                        Webhook 与加签密钥后点击「发送测试消息」。<span
                          v-if="String(robot.lastDingtalkTestError || '').trim()"
                          style="display: block; margin-top: 8px; white-space: pre-wrap"
                          >{{ robot.lastDingtalkTestError }}</span
                        >
                      </div>
                    </n-alert>
                    <div>
                      <div style="font-size: 14px; font-weight: 500; margin-bottom: 8px">机器人名称</div>
                      <n-input
                        :value="robot.name"
                        @update:value="v => (robot.name = v)"
                        :placeholder="`例如：交易群、捡漏群（留空则显示「机器人 ${index + 1}」）`"
                        :disabled="loading"
                        show-count
                        :maxlength="MAX_TEXT_LEN"
                        @blur="saveNow"
                      />
                      <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.5; margin-top: 6px">
                        仅用于上方机器人标签区分多个机器人，不影响钉钉群内机器人昵称。
                      </div>
                    </div>
                    <div>
                      <div style="font-size: 14px; font-weight: 500; margin-bottom: 8px">机器人 Webhook</div>
                      <n-input
                        :value="robot.webhook"
                        @update:value="v => (robot.webhook = v)"
                        placeholder="https://oapi.dingtalk.com/robot/send?access_token=xxx"
                        :disabled="loading"
                        type="textarea"
                        :rows="2"
                        show-count
                        :maxlength="500"
                        @blur="saveNow"
                      />
                      <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.5; margin-top: 6px">
                        在钉钉群中按「加签」方式添加机器人后复制 Webhook。
                      </div>
                    </div>
                    <div>
                      <div style="font-size: 14px; font-weight: 500; margin-bottom: 8px">机器人秘钥</div>
                      <n-input
                        :value="robot.secret"
                        @update:value="v => (robot.secret = v)"
                        placeholder="SECxxx"
                        :disabled="loading"
                        type="password"
                        show-password-on="click"
                        show-count
                        :maxlength="200"
                        @blur="saveNow"
                      />
                      <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.5; margin-top: 6px">
                        <strong>必填</strong>：机器人安全设置里勾选「加签」后提供的 SEC
                        密钥；本应用按加签方式调用接口，未填写则无法正常推送。
                      </div>
                    </div>
                  </div>
                </div>
              </swiper-slide>
            </swiper>
          </div>
        </div>
      </n-form-item>
      <n-form-item label="发送测试消息">
        <div style="display: flex; flex-direction: column; gap: 8px; width: 100%">
          <n-button type="primary" secondary :loading="testing" :disabled="loading || testing" @click="handleManualTest">
            发送测试消息到钉钉
          </n-button>
          <div style="font-size: 12px; color: var(--n-text-color-3); line-height: 1.5">
            会先保存当前全部机器人配置，再向<strong>当前选中的</strong>机器人发一条 Markdown
            测试。若至少有一个机器人已完整填写，打开此页签时会自动试发一次（同一套多机器人配置仅自动试一次）；结果会记在本机，便于需要时排查。
          </div>
        </div>
      </n-form-item>
    </n-form>
  </div>
</template>

<style scoped>
.dingtalk-settings-pane {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  overflow-x: hidden;
  overflow-y: auto;
}
:deep(.n-form-item-label) {
  font-size: 16px !important;
  font-weight: 500;
}
.dingtalk-tab-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  min-width: 0;
}
.dingtalk-tabs-strip {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-width: 0;
  padding: 4px 0 10px;
  border-bottom: 1px solid var(--n-border-color);
  user-select: none;
}
.dingtalk-tabs-strip--disabled {
  pointer-events: none;
}
.dingtalk-tabs-arrow {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  cursor: pointer;
  color: var(--n-text-color-3);
  background: var(--n-color);
  transition:
    background 0.2s ease,
    color 0.2s ease;
  border: 1px solid var(--n-border-color);
  font-size: 18px;
  line-height: 1;
  padding: 0;
}
.dingtalk-tabs-arrow:hover:not(:disabled):not(.dingtalk-tabs-arrow--disabled) {
  background: var(--n-color-hover);
  color: var(--theme-primary-color, var(--n-primary-color));
}
.dingtalk-tabs-arrow--disabled,
.dingtalk-tabs-arrow:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.dingtalk-tabs-wrapper {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.dingtalk-tabs-wrapper::-webkit-scrollbar {
  display: none;
}
.dingtalk-tabs-scroll {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  justify-content: flex-start;
  gap: 6px;
  padding: 4px 0;
  width: max-content;
  box-sizing: border-box;
}
.dingtalk-tab-item {
  flex: 0 0 auto;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 13px;
  line-height: 1.35;
  color: var(--n-text-color-2);
  background: var(--n-color-embedded, var(--n-color-hover));
  border-radius: 4px;
  border: 1px solid var(--n-border-color);
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease;
}
.dingtalk-tab-item:hover:not(.dingtalk-tab-item--disabled):not(.dingtalk-tab-item--active) {
  background: var(--n-color-hover);
  color: var(--n-text-color-1);
}
.dingtalk-tabs-strip--dark .dingtalk-tab-item:not(.dingtalk-tab-item--active) {
  background: var(--n-color-embedded, rgba(255, 255, 255, 0.06));
  border-color: var(--n-border-color);
}
.dingtalk-tabs-strip--dark .dingtalk-tab-item:not(.dingtalk-tab-item--active):hover:not(.dingtalk-tab-item--disabled) {
  background: var(--n-color-hover);
}
.dingtalk-tab-item--unavailable .dingtalk-tab-title {
  color: var(--n-error-color);
  font-weight: 600;
}
.dingtalk-tab-item--unavailable {
  border-color: color-mix(in srgb, var(--n-error-color) 55%, var(--n-border-color));
}
.dingtalk-tab-item--active:not(.dingtalk-tab-item--unavailable) {
  background: var(--theme-primary-color-10, rgba(240, 160, 32, 0.1));
  color: var(--theme-primary-color, var(--n-primary-color));
  border-color: var(--theme-primary-color-20, rgba(240, 160, 32, 0.2));
  font-weight: 500;
}
.dingtalk-tab-item--active .dingtalk-tab-close {
  opacity: 1;
}
.dingtalk-tabs-strip--dark .dingtalk-tab-item--active:not(.dingtalk-tab-item--unavailable) {
  background: var(--theme-primary-color-15, rgba(240, 160, 32, 0.15));
}
.dingtalk-tab-item--unavailable.dingtalk-tab-item--active {
  background: #d030501f;
  color: var(--n-error-color);
  border-color: var(--n-error-color);
  font-weight: 600;
}
.dingtalk-tabs-strip--dark .dingtalk-tab-item--unavailable.dingtalk-tab-item--active {
  background: #d0305033;
}
.dingtalk-tab-item--disabled {
  cursor: not-allowed;
}
.dingtalk-tab-title {
  white-space: nowrap;
}
.dingtalk-tab-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 0;
  height: 14px;
  border-radius: 50%;
  opacity: 0;
  transition:
    width 0.15s ease,
    opacity 0.15s ease,
    margin 0.15s ease;
  flex-shrink: 0;
  overflow: hidden;
  cursor: pointer;
  color: inherit;
}
.dingtalk-tab-close:hover {
  background: #0000001a;
  color: var(--n-color-error);
}
.dingtalk-tabs-strip--dark .dingtalk-tab-close:hover {
  background: #ffffff1a;
}
.dingtalk-tab-item:hover .dingtalk-tab-close,
.dingtalk-tab-item--active .dingtalk-tab-close {
  width: 14px;
  opacity: 1;
  margin-left: 4px;
}
.dingtalk-content-swiper {
  width: 100%;
  min-width: 0;
  margin-top: 0;
  overflow: hidden;
}
.dingtalk-content-swiper :deep(.swiper-slide) {
  height: auto;
  box-sizing: border-box;
}
.dingtalk-content-slide-inner {
  width: 100%;
  box-sizing: border-box;
  padding-right: 2px;
}
</style>
