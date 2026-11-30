<template>
  <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col overflow-hidden' : 'task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden'">
    <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col' : 'task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col'">
      <n-card
        size="small"
        :segmented="!embedded"
        :bordered="!embedded"
        :class="embedded ? 'w-full min-w-0 flex-1 min-h-0' : 'notification-card task-page-card w-full min-w-0 flex-1 min-h-0'"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box', padding: embedded ? '0' : undefined }"
      >
        <template v-if="!embedded" #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-medium">合规议价</span>
                <span class="text-xs opacity-55">单人独占接管锁 · 冲突单核图 · 严禁内部词、加微信与小二介入</span>
              </div>
              <n-space size="small" align="center">
                <n-button size="small" secondary :loading="loading" @click="loadConversations">刷新对话</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial('PUR-N12')">▶ 议价短片</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('im', 'PUR-N12')">？</n-button>
              </n-space>
            </div>
          </div>
        </template>

        <div
          class="task-card-body flex-1 min-h-0 min-w-0 w-full overflow-hidden"
          style="display: grid; grid-template-columns: 245px minmax(0, 1fr) 260px; gap: 12px; height: 100%"
        >
          <!-- 左栏：会话队列 -->
          <div class="flex flex-col gap-2 overflow-y-auto pr-1 min-h-0">
            <n-card
              v-for="conv in conversations"
              :key="conv.conv_id"
              size="small"
              hoverable
              class="cursor-pointer"
              :style="
                selectedId === conv.conv_id
                  ? {
                      borderColor: 'var(--theme-primary-color, #f0a020)',
                      boxShadow: '0 0 0 1px var(--theme-primary-color, #f0a020)'
                    }
                  : {}
              "
              @click="selectedId = conv.conv_id"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-medium truncate">{{ conv.seller_nick }}</div>
                  <div class="text-xs opacity-60 truncate mt-0.5">{{ conv.title || conv.item_title }}</div>
                </div>
                <n-tag
                  size="tiny"
                  :type="
                    conv.matched_status === 'conflict_pending'
                      ? 'error'
                      : conv.pause_state === 'paused'
                        ? 'warning'
                        : 'success'
                  "
                  :bordered="false"
                >
                  {{
                    conv.matched_status === 'conflict_pending'
                      ? '冲突暂停'
                      : conv.pause_state === 'paused'
                        ? '人工独占'
                        : '在线议价'
                  }}
                </n-tag>
              </div>
            </n-card>
          </div>

          <!-- 中栏：实时聊天 + 违禁词防线 -->
          <div
            class="min-w-0 min-h-0 flex flex-col gap-2 border rounded p-3 overflow-hidden"
            style="border-color: var(--n-border-color); height: 100%"
          >
            <template v-if="activeConv">
              <div
                class="flex items-center justify-between gap-2 pb-2 border-b flex-wrap"
                style="border-color: var(--n-border-color)"
              >
                <div class="min-w-0 flex-1">
                  <div class="font-medium text-sm truncate">{{ activeConv.title || activeConv.item_title }}</div>
                  <div class="text-xs opacity-70 flex items-center gap-1.5 flex-wrap mt-0.5">
                    <span>卖家：{{ activeConv.seller_nick }} · 绑定号：</span>
                    <strong>{{ activeConv.account?.account_name || activeConv.account_id }}</strong>
                    <n-tag
                      v-if="activeConv.account"
                      size="tiny"
                      :type="activeConv.account.risk_level === 'grn' ? 'success' : 'warning'"
                      :bordered="false"
                    >
                      退款率 {{ activeConv.account.refund_rate_pct }}%
                    </n-tag>
                  </div>
                </div>
                <n-space size="small" align="center" :wrap="false">
                  <n-button
                    v-if="activeConv.snapshot"
                    size="small"
                    type="info"
                    secondary
                    @click="
                      procurement.openLightbox(
                        activeConv.title || activeConv.item_title,
                        activeImages,
                        `不可篡改快照 ${activeConv.snapshot.snapshot_id}`
                      )
                    "
                  >
                    📸 快照 ({{ activeImages.length }})
                  </n-button>
                  <n-button
                    size="small"
                    :type="activeConv.pause_state === 'paused' ? 'default' : 'warning'"
                    @click="togglePause"
                  >
                    {{ activeConv.pause_state === 'paused' ? '▶ 恢复托管' : '✋ 暂停接管' }}
                  </n-button>
                </n-space>
              </div>

              <n-alert
                v-if="activeConv.advice_summary"
                type="warning"
                :bordered="false"
                style="padding: 6px 10px"
              >
                <span class="text-xs">{{ activeConv.advice_summary }}</span>
              </n-alert>

              <div class="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 py-2 pr-1">
                <div
                  v-for="m in activeConv.messages"
                  :key="m.msg_id"
                  class="flex flex-col"
                  :class="
                    m.sender_type === 'system'
                      ? 'items-center'
                      : m.sender_type === 'seller'
                        ? 'items-start'
                        : 'items-end'
                  "
                >
                  <div class="text-xs opacity-55 mb-0.5">
                    {{ m.sender_name }}
                    <span v-if="m.offer_cents" class="tabular-nums"> · 报价 {{ fmtYuan(m.offer_cents) }}</span>
                  </div>
                  <div
                    class="px-3 py-2 rounded-lg text-xs leading-relaxed"
                    :style="bubbleStyle(m.sender_type)"
                  >
                    {{ m.body }}
                  </div>
                </div>
              </div>

              <n-alert v-if="warnBanner" type="error" closable @close="warnBanner = ''">
                {{ warnBanner }}
              </n-alert>

              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs opacity-60">🛡 违禁词实时守卫：禁内部底价/提成、加微信/vx、小二介入</span>
                <n-button
                  v-for="tpl in QUICK_SCRIPTS"
                  :key="tpl.label"
                  size="tiny"
                  secondary
                  @click="msgBody = tpl.text"
                >
                  {{ tpl.label }}
                </n-button>
              </div>

              <div class="flex items-end gap-2 pt-1">
                <n-input
                  v-model:value="msgBody"
                  type="textarea"
                  :rows="2"
                  size="small"
                  placeholder="输入大白话议价消息（自动拦内部词/加微信/小二介入）"
                  @keydown.ctrl.enter="sendMsg"
                />
                <div class="flex flex-col gap-1.5 flex-shrink-0" style="width: 128px">
                  <n-input-number v-model:value="offerYuan" size="small" :min="1" placeholder="出价(元)" />
                  <n-button size="small" type="primary" :loading="sending" @click="sendMsg">发送</n-button>
                </div>
              </div>
            </template>
          </div>

          <!-- 右栏：行情参考测算 + 买前 10% 预期 + 冻结快照 -->
          <div v-if="activeConv" class="flex flex-col gap-2.5 overflow-y-auto min-h-0">
            <n-card size="small" title="📊 行情参考与买前提成测算" embedded>
              <div class="text-xs flex flex-col gap-1.5">
                <div class="flex justify-between">
                  <span class="opacity-70">卖家挂价</span>
                  <strong class="tabular-nums">{{ fmtYuan(activeConv.listed_cents) }}</strong>
                </div>
                <div class="flex justify-between">
                  <span class="opacity-70">行情参考价 M</span>
                  <strong class="tabular-nums">{{ fmtYuan(activeConv.ref_cents) }}</strong>
                </div>
                <div class="flex justify-between">
                  <span class="opacity-70">建议首探试报价</span>
                  <strong class="tabular-nums" style="color: #18a058">
                    {{ fmtYuan(activeConv.initial_offer_cents) }}
                  </strong>
                </div>
                <div class="flex justify-between">
                  <span class="opacity-70">理想目标成交价</span>
                  <strong class="tabular-nums" style="color: #2080f0">
                    {{ fmtYuan(activeConv.target_cents) }}
                  </strong>
                </div>
                <div class="flex justify-between">
                  <span class="opacity-70">绝不可破上限 C</span>
                  <strong class="tabular-nums" style="color: #d03050">
                    {{ fmtYuan(activeConv.ceiling_cents) }}
                  </strong>
                </div>
              </div>
            </n-card>

            <n-alert type="success" :bordered="false">
              <div class="text-xs font-semibold mb-0.5">买前 10% 独立提成预期</div>
              <div class="text-xs tabular-nums">
                按目标价谈妥可省 {{ fmtYuan(Math.max(0, (activeConv.ref_cents || 0) - (activeConv.target_cents || 0))) }}，预计买前段个人拿
                {{
                  fmtYuan(
                    Math.round(Math.max(0, (activeConv.ref_cents || 0) - (activeConv.target_cents || 0)) * 0.1)
                  )
                }}。
              </div>
            </n-alert>

            <n-card size="small" title="冻结原图快照" embedded>
              <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
                <img
                  v-for="(img, idx) in activeImages"
                  :key="idx"
                  :src="img"
                  class="w-full object-cover rounded cursor-pointer border"
                  style="height: 82px; border-color: var(--n-border-color)"
                  @click="procurement.openLightbox(activeConv.title || activeConv.item_title, activeImages)"
                />
              </div>
            </n-card>
          </div>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { NAlert, NButton, NCard, NInput, NInputNumber, NSpace, NTag, useMessage } from 'naive-ui'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementIm' })
defineProps({ embedded: { type: Boolean, default: false } })

const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const sending = ref(false)
const conversations = ref([])
const selectedId = ref('')
const msgBody = ref('')
const offerYuan = ref(null)
const warnBanner = ref('')

const QUICK_SCRIPTS = [
  { label: '合规礼貌首探', text: '您好，这台机器如果是个人自用正常成色，诚心自用看中了，能稍微优惠点今天就能直接拍吗？' },
  { label: '请卖家改价', text: '好的老板，那麻烦您在闲鱼订单后台帮我改好咱们说好的价格，您改完告诉我，我马上去付款！' }
]

const activeConv = computed(
  () => conversations.value.find((c) => c.conv_id === selectedId.value) || conversations.value[0] || null
)

const activeImages = computed(() => {
  const imgs = activeConv.value?.snapshot?.images
  return Array.isArray(imgs) && imgs.length ? imgs : ['/evidence/item_ip15p.jpg', '/evidence/IMG_5878.PNG']
})

function bubbleStyle(senderType) {
  if (senderType === 'seller') {
    return { maxWidth: '80%', background: 'var(--n-color-embedded)' }
  }
  if (senderType === 'system') {
    return {
      maxWidth: '94%',
      background: 'rgba(240, 160, 32, 0.14)',
      border: '1px solid rgba(240, 160, 32, 0.45)'
    }
  }
  return {
    maxWidth: '80%',
    background: 'var(--theme-primary-color-15, rgba(240,160,32,0.16))',
    border: '1px solid var(--theme-primary-color-20, rgba(240,160,32,0.35))'
  }
}

async function loadConversations() {
  loading.value = true
  try {
    const res = await apiRequest('/api/conversations')
    conversations.value = res?.conversations || []
    if (!selectedId.value && conversations.value.length) {
      selectedId.value = conversations.value[0].conv_id
    }
  } catch (e) {
    message.warning(e?.message || '加载议价会话失败')
  } finally {
    loading.value = false
  }
}

async function togglePause() {
  if (!activeConv.value) return
  const next = activeConv.value.pause_state === 'paused' ? 'auto' : 'paused'
  try {
    const res = await apiRequest(`/api/conversations/${encodeURIComponent(activeConv.value.conv_id)}/pause`, {
      method: 'POST',
      body: { pause_state: next, pause_reason: next === 'paused' ? '人工前端独占接管' : '' }
    })
    const idx = conversations.value.findIndex((c) => c.conv_id === activeConv.value.conv_id)
    if (idx >= 0 && res.conversation) conversations.value[idx] = res.conversation
    message.success(next === 'paused' ? '已暂停自动托管，本会话由您独占回复' : '已恢复自动托管')
  } catch (e) {
    message.warning(e?.message || '切换接管状态失败')
  }
}

async function sendMsg() {
  if (!activeConv.value || !msgBody.value.trim()) return
  warnBanner.value = ''
  sending.value = true
  try {
    const res = await apiRequest(`/api/conversations/${encodeURIComponent(activeConv.value.conv_id)}/send`, {
      method: 'POST',
      body: { body: msgBody.value.trim(), offer_yuan: offerYuan.value || undefined }
    })
    const idx = conversations.value.findIndex((c) => c.conv_id === activeConv.value.conv_id)
    if (idx >= 0 && res.conversation) conversations.value[idx] = res.conversation
    msgBody.value = ''
    offerYuan.value = null
    message.success('消息通过违禁词检查并已发送！')
  } catch (e) {
    warnBanner.value = e?.message || '发送已被合规防线拦下，请用大白话修改后再发'
  } finally {
    sending.value = false
  }
}

onMounted(loadConversations)
</script>
