<template>
  <div class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden">
    <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col">
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box' }"
      >
        <template #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-medium">5% 红标池 & 1+3 专窗调度</span>
                <span class="text-xs opacity-55">近 30 天退款率/纠纷率安全余量、凭证更新与前台/后台专窗流水</span>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-button size="small" secondary @click="router.push('/accounts')">咸鱼原版账号管理</n-button>
                <n-button size="small" secondary @click="router.push('/procurement/sellers')">收藏卖家 & 黑名单</n-button>
                <n-button size="small" secondary type="primary" :loading="loading" @click="load">刷新</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial('PUR-N07')">▶ 播放短片</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('accounts', 'PUR-N07')">？</n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-accounts-windows" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full overflow-y-auto pr-1 flex flex-col gap-3">
          <n-spin :show="loading && !accounts.length">
            <!-- 3 张账号 5% 红标健康度卡片 -->
            <div
              style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px"
            >
              <n-card
                v-for="a in accounts"
                :key="a.id"
                size="small"
                segmented
                :style="{
                  borderTop: `3px solid ${a.risk_level === 'grn' ? '#18a058' : a.risk_level === 'red' ? '#d03050' : '#f0a020'}`
                }"
              >
                <div class="flex items-center justify-between gap-2 mb-2">
                  <div class="min-w-0">
                    <div class="font-medium text-sm truncate">{{ a.account_name }}</div>
                    <div class="text-xs opacity-60 truncate">{{ a.nickname }} · {{ a.window_role }}</div>
                  </div>
                  <n-tag
                    size="small"
                    :type="a.risk_level === 'grn' ? 'success' : a.risk_level === 'red' ? 'error' : 'warning'"
                    :bordered="false"
                  >
                    {{ a.status_badge }}
                  </n-tag>
                </div>

                <div
                  class="p-2.5 rounded border mb-2"
                  style="
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 8px;
                    border-color: var(--n-border-color);
                  "
                >
                  <div>
                    <div class="text-xs opacity-60">30 天总成单</div>
                    <div class="text-base font-bold tabular-nums">{{ a.rolling_30d_orders }} 单</div>
                  </div>
                  <div>
                    <div class="text-xs opacity-60">距 5% 红标安全余量</div>
                    <div
                      class="text-base font-bold tabular-nums"
                      :style="{ color: a.remaining_refund_quota <= 0 ? '#d03050' : '#18a058' }"
                    >
                      {{ a.remaining_refund_quota }} 单
                    </div>
                  </div>
                  <div>
                    <div class="text-xs opacity-60">退款率（30d: {{ a.rolling_30d_refunds }}）</div>
                    <strong
                      class="text-xs tabular-nums"
                      :style="a.refund_rate_pct >= 3.8 ? { color: '#d03050' } : {}"
                    >
                      {{ a.refund_rate_pct }}%
                    </strong>
                  </div>
                  <div>
                    <div class="text-xs opacity-60">纠纷率（30d: {{ a.rolling_30d_disputes }}）</div>
                    <strong class="text-xs tabular-nums">{{ a.dispute_rate_pct }}%</strong>
                  </div>
                </div>

                <div class="text-xs opacity-70 mb-2 min-h-[32px]">{{ a.window_desc }}</div>

                <div class="flex items-center gap-1.5">
                  <n-input
                    v-model:value="cookieInputs[a.id]"
                    size="small"
                    placeholder="粘贴或更新桌面端账号登录凭证"
                  />
                  <n-button size="small" type="primary" @click="saveCookie(a.id)">保存</n-button>
                </div>
              </n-card>
            </div>

            <!-- 1 个前台监督窗 + 3 个后台自动专窗 -->
            <n-card size="small" title="🪟 1 个前台监督窗 + 3 个后台自动专窗" segmented>
              <n-data-table
                :columns="jobColumns"
                :data="jobs"
                size="small"
                :bordered="true"
                :pagination="false"
                :row-key="(r) => r.job_id"
              />
            </n-card>
          </n-spin>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { h, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NCard, NDataTable, NInput, NSpace, NSpin, NTag, useMessage } from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import { apiRequest } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementAccountsWindows' })

const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const accounts = ref([])
const jobs = ref([])
const cookieInputs = reactive({})

function jobTypeLabel(t) {
  const m = {
    foreground_supervise: '前台人工盯聊改价',
    human_supervise: '前台人工盯聊核改价',
    snapshot_and_greet: '后台锁图发合规招呼',
    auto_snapshot: '后台自动锁10图并发招呼',
    slow_bargain_step: '后台按节奏稳步压价',
    slow_bargain_poll: '后台低频温和跟进议价',
    sf_delivery_watch_10m: '后台盯顺丰派送催仓管',
    sf_delivery_watch: '后台盯顺丰派送催仓管'
  }
  return m[t] || t
}

function jobStatusLabel(s) {
  if (s === 'triggered_10m_sla') return '已催仓管 10 分钟开箱'
  if (s === 'monitoring') return '盯梢中'
  if (s === 'running') return '自动执行中'
  return '待命'
}

const jobColumns = [
  {
    title: '专窗编号 / 名称',
    key: 'window_name',
    width: 190,
    render: (j) =>
      h('div', { class: 'text-xs' }, [
        h('div', { class: 'font-medium' }, j.window_name),
        h('div', { class: 'opacity-60' }, j.window_id)
      ])
  },
  { title: '绑定闲鱼号', key: 'account_name', width: 120 },
  {
    title: '作业类型',
    key: 'job_type',
    width: 175,
    render: (j) => h('span', { class: 'text-xs' }, jobTypeLabel(j.job_type))
  },
  { title: '当前目标', key: 'target_ref', width: 135 },
  {
    title: '状态与执行流水',
    key: 'status',
    minWidth: 240,
    render: (j) =>
      h('div', { class: 'flex flex-col gap-1' }, [
        h(
          NTag,
          { size: 'tiny', type: j.status === 'triggered_10m_sla' ? 'error' : 'success', bordered: false },
          () => jobStatusLabel(j.status)
        ),
        h('span', { class: 'text-xs opacity-70' }, j.detail)
      ])
  }
]

async function load() {
  loading.value = true
  try {
    const res = await apiRequest('/api/accounts')
    accounts.value = res.accounts || []
    jobs.value = res.executor_jobs || []
  } catch (e) {
    message.warning(e?.message || '读取 5% 红标池与专窗数据失败')
  } finally {
    loading.value = false
  }
}

async function saveCookie(id) {
  try {
    await apiRequest(`/api/accounts/${encodeURIComponent(id)}/cookie`, {
      method: 'POST',
      body: { mtop_cookie: cookieInputs[id] || '' }
    })
    message.success('账号登录凭证已安全更新并同步至监控池')
    cookieInputs[id] = ''
    await load()
  } catch (e) {
    message.warning(e?.message || '保存登录凭证失败')
  }
}

onMounted(load)
</script>
