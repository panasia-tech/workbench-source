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
              <div class="flex items-center gap-2 min-w-0 flex-shrink-0">
                <span class="font-medium">捡漏命中池与防呆联动</span>
                <span class="text-xs opacity-55">「几乎全新」禁追问 · 行情上限锁 · 安全号锁图建单</span>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-button size="small" secondary @click="router.push('/procurement/im')">去合规议价</n-button>
                <n-button size="small" secondary @click="router.push('/tasks')">咸鱼原版全域监听</n-button>
                <n-button size="small" secondary type="primary" :loading="loading" @click="loadOverview">
                  🔄 刷新
                </n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial(currentTabNodeId)">
                  ▶ 本步短片
                </n-button>
                <n-button size="small" tertiary @click="procurement.startTour('monitor')">🧭 引导</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('monitor', currentTabNodeId)">
                  ？
                </n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-hits" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full flex flex-col overflow-hidden">
          <n-tabs v-model:value="activeTab" type="line" size="small" data-tour="mon-tabs" class="flex-shrink-0">
            <n-tab-pane name="hits" :tab="`🎯 实时命中捡漏池 (${ov?.hits?.length || 0})`" />
            <n-tab-pane name="listen" :tab="`🔍 行情上限联动监听 (${ov?.listen_tasks?.length || 0})`" />
            <n-tab-pane name="shop" :tab="`🏪 店铺上新防呆 (${ov?.shop_tasks?.length || 0})`" />
          </n-tabs>

          <div class="flex-1 min-h-0 overflow-y-auto pt-3 pr-1">
            <n-spin :show="loading && !ov">
              <template v-if="ov">
                <!-- TAB 1: 实时命中捡漏池 -->
                <div
                  v-if="activeTab === 'hits'"
                  style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px"
                >
                  <n-card
                    v-for="(hit, idx) in ov.hits"
                    :key="hit.hit_id"
                    size="small"
                    hoverable
                    :data-tour="idx === 0 ? 'mon-hit-warning' : undefined"
                    :style="
                      hit.suspect_quality_flag
                        ? { borderColor: 'var(--theme-primary-color, #f0a020)', boxShadow: '0 0 0 1px rgba(240,160,32,0.3)' }
                        : {}
                    "
                  >
                    <div class="flex gap-3">
                      <img
                        :src="hit.pic_url"
                        alt="宝贝实拍"
                        class="rounded border cursor-pointer flex-shrink-0"
                        style="width: 106px; height: 106px; object-fit: cover; border-color: var(--n-border-color)"
                        @click="
                          procurement.openLightbox(
                            hit.title,
                            hit.images,
                            `监控命中 ${hit.hit_id} · 挂价 ¥${hit.price_yuan}`
                          )
                        "
                      />
                      <div class="flex-1 min-w-0 flex flex-col gap-1.5">
                        <div class="flex items-start justify-between gap-2">
                          <strong class="text-sm leading-snug">{{ hit.title }}</strong>
                          <n-tag size="tiny" type="warning" :bordered="false" class="flex-shrink-0">
                            {{ hit.source_task_name }}
                          </n-tag>
                        </div>
                        <div class="text-xs opacity-70 leading-relaxed">{{ hit.desc_text }}</div>
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="text-base font-bold tabular-nums" style="color: #d03050">
                            ¥{{ hit.price_yuan }}
                          </span>
                          <n-tag v-if="hit.ref_cents" size="tiny" type="success" :bordered="false">
                            参考 {{ fmtYuan(hit.ref_cents) }} · 买前10%赚 {{ fmtYuan(hit.prebuy_comm_cents) }}
                          </n-tag>
                          <span class="text-xs opacity-65">卖家：{{ hit.seller_nick }} · {{ hit.area_text }}</span>
                        </div>
                      </div>
                    </div>

                    <n-alert
                      v-if="hit.prebuy_warning"
                      type="warning"
                      :bordered="false"
                      class="mt-2.5"
                      style="padding: 6px 10px"
                    >
                      <span class="text-xs">{{ hit.prebuy_warning }}</span>
                    </n-alert>

                    <div class="flex items-center justify-between gap-2 flex-wrap mt-3 pt-2 border-t" style="border-color: var(--n-border-color)">
                      <div class="flex items-center gap-1.5">
                        <span class="text-xs opacity-70">接手号：</span>
                        <n-select
                          v-model:value="hitTargetAccount[hit.hit_id]"
                          size="small"
                          style="width: 215px"
                          :options="accountRiskOptions"
                        />
                      </div>

                      <div class="flex items-center gap-1.5">
                        <n-button
                          v-if="hit.linked_case_id"
                          size="small"
                          type="primary"
                          @click="router.push(`/procurement/orders/${hit.linked_case_id}`)"
                        >
                          已建单 {{ hit.linked_case_id }} →
                        </n-button>
                        <template v-else>
                          <n-button size="small" type="primary" :loading="busy" @click="promoteHit(hit, false)">
                            锁10图并转采购单
                          </n-button>
                          <n-dropdown
                            trigger="click"
                            :options="[
                              { label: '⚡ 秒拍锁单', key: 'lock' },
                              { label: '🖼 查看多图实拍', key: 'imgs' }
                            ]"
                            @select="(k) => onHitMenu(k, hit)"
                          >
                            <n-button size="small" tertiary>⋯</n-button>
                          </n-dropdown>
                        </template>
                      </div>
                    </div>
                  </n-card>
                </div>

                <!-- TAB 2: 全域关键词监听 -->
                <div
                  v-else-if="activeTab === 'listen'"
                  style="display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 12px; align-items: start"
                >
                  <n-card size="small" segmented data-tour="mon-create-task">
                    <template #header>
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-sm font-medium">
                          {{ taskForm.id ? '编辑全域监听任务' : '➕ 新建全域监听（受行情上限 + 5% 防红标校验）' }}
                        </span>
                        <n-button v-if="taskForm.id" size="tiny" secondary @click="resetTaskForm">新建空白</n-button>
                      </div>
                    </template>

                    <div class="flex flex-col gap-2.5">
                      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                        <div>
                          <div class="text-xs opacity-70 mb-1">任务名称</div>
                          <n-input v-model:value="taskForm.name" size="small" placeholder="如 MacBook M3 捡漏线" />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">关联《四维行情表》机型（自动限价）</div>
                          <n-select
                            v-model:value="taskForm.pricebook_sku"
                            size="small"
                            clearable
                            :options="skuOptions"
                            placeholder="不绑机型"
                            @update:value="onSkuPicked"
                          />
                        </div>
                      </div>

                      <div class="flex items-end gap-2">
                        <div class="flex-1 min-w-0">
                          <div class="text-xs opacity-70 mb-1">闲鱼主搜索词</div>
                          <n-input
                            v-model:value="taskForm.search_keyword"
                            size="small"
                            placeholder="如 iPhone 15 Pro 256 / MacBook Pro M3"
                          />
                        </div>
                        <n-button size="small" secondary type="info" @click="autoGenKeywords">
                          🧠 智能生成包含/排除词
                        </n-button>
                      </div>

                      <div>
                        <div class="text-xs opacity-70 mb-1">标题必须含任一段包含词（用 | 分隔）</div>
                        <n-input v-model:value="taskForm.match_sub" size="small" placeholder="国行 | 原色 | 几乎全新" />
                      </div>

                      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                        <div>
                          <div class="text-xs opacity-70 mb-1">标题排除词</div>
                          <n-input v-model:value="taskForm.exclude_keywords" size="small" />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">商家昵称排除词</div>
                          <n-input v-model:value="taskForm.seller_exclude_keywords" size="small" />
                        </div>
                      </div>

                      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
                        <div>
                          <div class="text-xs opacity-70 mb-1">监听最低价 (¥)</div>
                          <n-input-number v-model:value="taskForm.price_from" size="small" :min="0" style="width: 100%" />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">
                            监听最高价 (¥)
                            <span v-if="selectedPb" class="opacity-65">≤{{ selectedPb.ceiling_cents / 100 }}</span>
                          </div>
                          <n-input-number v-model:value="taskForm.price_to" size="small" :min="1" style="width: 100%" />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">
                            轮询间隔 (秒，{{ taskForm.listen_account_ids?.length || 1 }}号下限 ≥{{ minTaskPollSec }}s，只可设慢)
                          </div>
                          <n-input-number
                            v-model:value="taskForm.interval_seconds"
                            size="small"
                            :min="minTaskPollSec"
                            style="width: 100%"
                          />
                        </div>
                      </div>

                      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                        <div>
                          <div class="text-xs opacity-70 mb-1">地区过滤</div>
                          <n-select
                            v-model:value="selectedProvince"
                            size="small"
                            clearable
                            placeholder="全国所有省份"
                            :options="areaOptions"
                          />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">监听执行闲鱼账号</div>
                          <n-select
                            v-model:value="taskForm.listen_account_ids[0]"
                            size="small"
                            :options="accountRiskOptions"
                          />
                        </div>
                      </div>

                      <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                        <n-checkbox v-model:checked="taskForm.miaopai_enabled">
                          启用条件自动秒拍锁单（5% 防红标护航：高风险禁选接近红标号）
                        </n-checkbox>
                        <div
                          v-if="taskForm.miaopai_enabled"
                          style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px"
                        >
                          <n-select
                            v-model:value="taskForm.miaopai_account_ids[0]"
                            size="small"
                            :options="accountMiaopaiOptions"
                          />
                          <n-input-number
                            v-model:value="taskForm.miaopai_price_to"
                            size="small"
                            :min="1"
                            placeholder="自动秒拍上限价 ¥"
                            style="width: 100%"
                          />
                        </div>
                      </div>

                      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                        <div>
                          <div class="text-xs opacity-70 mb-1">推送钉钉机器人（需先测通）</div>
                          <n-select v-model:value="selectedBotId" size="small" clearable :options="robotOptions" />
                        </div>
                        <div>
                          <div class="text-xs opacity-70 mb-1">命中自动打招呼话术</div>
                          <n-select
                            v-model:value="selectedGreetingId"
                            size="small"
                            clearable
                            :options="greetingOptions"
                          />
                        </div>
                      </div>

                      <div class="flex justify-end pt-1">
                        <n-button size="small" type="primary" :loading="busy" @click="saveListenTask">
                          💾 验证防呆并保存监听任务
                        </n-button>
                      </div>
                    </div>
                  </n-card>

                  <div class="flex flex-col gap-2.5">
                    <n-card v-for="t in ov.listen_tasks" :key="t.id" size="small" segmented>
                      <div class="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <strong class="text-sm">{{ t.name }}</strong>
                          <n-tag size="tiny" :bordered="false">{{ t.search_keyword }}</n-tag>
                          <n-tag size="tiny" :type="t.enabled ? 'success' : 'default'" :bordered="false">
                            {{ t.enabled ? '监听中' : '已暂停' }}
                          </n-tag>
                        </div>
                        <n-space size="small">
                          <n-button size="tiny" type="primary" :loading="busy" @click="pollNow(t.id)">
                            ⚡ 立即拉取筛选一次
                          </n-button>
                          <n-button size="tiny" secondary @click="editTask(t)">编辑</n-button>
                        </n-space>
                      </div>
                      <div class="text-xs opacity-70">
                        关联机型：{{ t.pricebook_sku || '未绑' }} · 价格：¥{{ t.price_from ?? 0 }}–¥{{
                          t.price_to ?? '∞'
                        }}
                        · 间隔 {{ t.interval_seconds }}s · 累计命中 {{ t.hit_count }} 条
                      </div>
                      <div class="text-xs opacity-60 mt-1">
                        包含词：{{ t.match_sub }} | 排除词：{{ t.exclude_keywords }}
                      </div>
                      <n-alert v-if="lastPollReport[t.id]" type="success" :bordered="false" class="mt-2">
                        <span class="text-xs">
                          上次实跑滤网：抓 {{ lastPollReport[t.id].raw_count }} 条 → 全局价拦
                          {{ lastPollReport[t.id].stats?.removed?.globalPrice || 0 }} → 排除词拦
                          {{ lastPollReport[t.id].stats?.removed?.excludeTitle || 0 }} → 黑名单拦
                          {{ lastPollReport[t.id].stats?.removed?.blacklist || 0 }} → 净命中
                          <strong>{{ lastPollReport[t.id].matched_count }} 条</strong>！
                        </span>
                      </n-alert>
                    </n-card>
                  </div>
                </div>

                <!-- TAB 3: 店铺上新防呆 -->
                <div
                  v-else
                  style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start"
                >
                  <n-card size="small" title="➕ 新增店铺上新监控（双向同步收藏 · 黑名单自动拦截）" segmented>
                    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                      <div>
                        <div class="text-xs opacity-70 mb-1">卖家编号（试试 BLK-SELLER-991 测拦截）</div>
                        <n-input v-model:value="shopForm.seller_user_id" size="small" placeholder="如 SELLER-GF-015" />
                      </div>
                      <div>
                        <div class="text-xs opacity-70 mb-1">卖家昵称</div>
                        <n-input v-model:value="shopForm.seller_nick" size="small" placeholder="如 苏州工作室老陈" />
                      </div>
                      <div>
                        <div class="text-xs opacity-70 mb-1">关联行情参考机型</div>
                        <n-select v-model:value="shopForm.pricebook_sku" size="small" clearable :options="skuOptions" />
                      </div>
                      <div>
                        <div class="text-xs opacity-70 mb-1">监控最高预算 (¥)</div>
                        <n-input-number v-model:value="shopForm.price_to" size="small" :min="1" style="width: 100%" />
                      </div>
                    </div>
                    <div class="flex justify-end mt-3">
                      <n-button size="small" type="primary" :loading="busy" @click="saveShopTask">
                        💾 保存店铺监听
                      </n-button>
                    </div>
                  </n-card>

                  <div class="flex flex-col gap-2">
                    <n-card v-for="s in ov.shop_tasks" :key="s.id" size="small" segmented>
                      <div class="flex items-center justify-between gap-2 mb-1">
                        <strong class="text-sm">🏪 {{ s.seller_nick }} ({{ s.seller_user_id }})</strong>
                        <n-tag size="tiny" :type="s.enabled ? 'success' : 'default'" :bordered="false">
                          {{ s.enabled ? '上新蹲守中' : '已停用' }}
                        </n-tag>
                      </div>
                      <div class="text-xs opacity-70">
                        限定机型：{{ s.pricebook_sku || '全部' }} · 上限 ¥{{ s.price_to }} · 绑定号
                        {{ (s.listen_account_ids || []).join(', ') }}
                      </div>
                    </n-card>
                  </div>
                </div>
              </template>
            </n-spin>
          </div>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getMinSafePollSec } from '@shared/poll-guardrail.js'
import {
  NAlert,
  NButton,
  NCard,
  NCheckbox,
  NDropdown,
  NInput,
  NInputNumber,
  NSelect,
  NSpace,
  NSpin,
  NTabPane,
  NTabs,
  NTag,
  useMessage
} from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementHits' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const busy = ref(false)
const ov = ref(null)
const activeTab = computed({
  get() {
    const t = String(route.query?.tab || '')
    if (t === 'listen' || t === 'shop') return t
    return 'hits'
  },
  set(val) {
    router.replace({ path: '/procurement/hits', query: val === 'hits' ? {} : { tab: val } })
  }
})
const pricebookList = ref([])
const areas = ref([])
const hitTargetAccount = reactive({})
const lastPollReport = reactive({})
const selectedProvince = ref(null)
const selectedBotId = ref('BOT-01')
const selectedGreetingId = ref(1)

const taskForm = reactive({
  id: '',
  name: '',
  search_keyword: '',
  match_sub: '',
  exclude_keywords: '坏机 | 维修 | 定金 | 租赁',
  seller_exclude_keywords: '官方商城 | 回收宝',
  price_from: 1000,
  price_to: 4750,
  interval_seconds: 30,
  pricebook_sku: 'IP15P-256-NAT',
  listen_account_ids: ['ACC-GF-03'],
  miaopai_enabled: false,
  miaopai_account_ids: ['ACC-GF-03'],
  miaopai_price_to: 4600
})

const shopForm = reactive({
  seller_user_id: '',
  seller_nick: '',
  pricebook_sku: 'IP15P-256-NAT',
  price_to: 4700
})

const newGreeting = reactive({ title: '', text_content: '' })
const newBlacklist = reactive({ user_id: '', nick: '', reason: '' })

const selectedPb = computed(() => pricebookList.value.find((p) => p.sku_code === taskForm.pricebook_sku))
const minTaskPollSec = computed(() => getMinSafePollSec(taskForm.listen_account_ids?.length || 1))
watch(minTaskPollSec, (minVal) => {
  if (Number(taskForm.interval_seconds || 0) < minVal) {
    taskForm.interval_seconds = minVal
  }
})
const currentTabNodeId = computed(() => {
  if (activeTab.value === 'listen') return 'PUR-N03'
  if (activeTab.value === 'shop') return 'PUR-N05'
  if (activeTab.value === 'config') return 'PUR-N06'
  return 'PUR-N04'
})

const accountRiskOptions = computed(() =>
  (ov.value?.accounts || []).map((a) => ({
    label: `${a.account_name} (${a.refund_rate_pct}% ${a.risk_level === 'grn' ? '安全✅' : '⚠️逼近5%'})`,
    value: a.id
  }))
)

const accountMiaopaiOptions = computed(() =>
  (ov.value?.accounts || []).map((a) => ({
    label: `${a.account_name} (${a.refund_rate_pct}% ${a.will_breach_on_next_refund ? '🚫禁选' : '✅安全'})`,
    value: a.id
  }))
)

const skuOptions = computed(() =>
  pricebookList.value.map((p) => ({
    label: `${p.model_name} (上限 ${fmtYuan(p.ceiling_cents)})`,
    value: p.sku_code
  }))
)

const areaOptions = computed(() =>
  areas.value.map((ar) => ({ label: ar.label, value: ar.value }))
)

const robotOptions = computed(() =>
  (ov.value?.robots || []).map((b) => ({
    label: `${b.name} ${Number(b.last_test_ok) === 1 ? '✅已测' : '⚠未测'}`,
    value: b.id
  }))
)

const greetingOptions = computed(() =>
  (ov.value?.greetings || []).map((g) => ({ label: g.title, value: g.id }))
)

const logColumns = [
  { title: '任务', key: 'task_name' },
  { title: '原始', key: 'raw_count', width: 70 },
  { title: '过滤数', key: 'filtered_out_count', width: 75 },
  { title: '净命中', key: 'matched_count', width: 75 },
  { title: '执行号', key: 'account_id', width: 105 }
]

function onSkuPicked() {
  if (selectedPb.value) {
    taskForm.price_to = selectedPb.value.ceiling_cents / 100
    taskForm.price_from = Math.round((selectedPb.value.initial_offer_cents / 100) * 0.85)
    taskForm.miaopai_price_to = selectedPb.value.target_cents / 100
  }
}

async function autoGenKeywords() {
  try {
    const res = await apiRequest('/api/monitor/generate-keywords', {
      method: 'POST',
      body: { search_keyword: taskForm.search_keyword }
    })
    taskForm.match_sub = res.data.match_sub
    taskForm.exclude_keywords = res.data.exclude_keywords
    taskForm.seller_exclude_keywords = res.data.seller_exclude_keywords
    message.success('已自动生成包含词与排除词过滤方案')
  } catch (e) {
    message.warning(e?.message || '生成关键词失败')
  }
}

function resetTaskForm() {
  taskForm.id = ''
  taskForm.name = ''
  taskForm.search_keyword = ''
  taskForm.match_sub = ''
}

function editTask(t) {
  taskForm.id = t.id
  taskForm.name = t.name
  taskForm.search_keyword = t.search_keyword
  taskForm.match_sub = t.match_sub
  taskForm.exclude_keywords = t.exclude_keywords
  taskForm.seller_exclude_keywords = t.seller_exclude_keywords
  taskForm.price_from = t.price_from
  taskForm.price_to = t.price_to
  taskForm.interval_seconds = t.interval_seconds
  taskForm.pricebook_sku = t.pricebook_sku || null
  taskForm.listen_account_ids = t.listen_account_ids?.length ? [...t.listen_account_ids] : ['ACC-GF-03']
  taskForm.miaopai_enabled = Boolean(t.miaopai_enabled)
  taskForm.miaopai_account_ids = t.miaopai_account_ids?.length ? [...t.miaopai_account_ids] : ['ACC-GF-03']
  taskForm.miaopai_price_to = t.miaopai_price_to || t.price_to
  selectedBotId.value = t.dingtalk_robot_ids?.[0] || null
  selectedGreetingId.value = t.greeting_template_ids?.[0] || null
}

async function loadOverview() {
  loading.value = true
  try {
    const [oRes, pbRes, arRes] = await Promise.all([
      apiRequest('/api/monitor/overview'),
      apiRequest('/api/pricebook'),
      apiRequest('/api/monitor/areas')
    ])
    ov.value = oRes.data
    pricebookList.value = pbRes.items || []
    areas.value = arRes.data || []
    for (const h of ov.value.hits || []) {
      if (!hitTargetAccount[h.hit_id]) hitTargetAccount[h.hit_id] = h.account_id || 'ACC-GF-03'
    }
  } catch (e) {
    message.warning(e?.message || '读取监控命中数据失败')
  } finally {
    loading.value = false
  }
}

async function saveListenTask() {
  busy.value = true
  try {
    await apiRequest('/api/monitor/tasks', {
      method: 'POST',
      body: {
        ...taskForm,
        division_options: selectedProvince.value ? [selectedProvince.value] : [],
        dingtalk_robot_ids: selectedBotId.value ? [selectedBotId.value] : [],
        greeting_enabled: Boolean(selectedGreetingId.value),
        greeting_template_ids: selectedGreetingId.value ? [Number(selectedGreetingId.value)] : []
      }
    })
    message.success('监控任务防呆校验通过并已保存！')
    resetTaskForm()
    await loadOverview()
    await procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '保存监听任务未通过防呆校验')
  } finally {
    busy.value = false
  }
}

async function pollNow(taskId) {
  busy.value = true
  try {
    const res = await apiRequest(`/api/monitor/tasks/${encodeURIComponent(taskId)}/poll`, {
      method: 'POST',
      body: {}
    })
    lastPollReport[taskId] = res.data
    message.success(`轮询完成：新增 ${res.data.created_hits.length} 条净命中单`)
    await loadOverview()
    await procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '手动轮询失败')
  } finally {
    busy.value = false
  }
}

async function promoteHit(hit, lockOrder) {
  busy.value = true
  try {
    const res = await apiRequest(`/api/monitor/hits/${encodeURIComponent(hit.hit_id)}/promote`, {
      method: 'POST',
      body: { account_id: hitTargetAccount[hit.hit_id], lock_order: lockOrder }
    })
    message.success(`成功锁图 ${res.data.snapshot_id} 并生成采购单 ${res.data.case.case_id}！`)
    await loadOverview()
    await procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '转采购单被防呆拦截')
  } finally {
    busy.value = false
  }
}

function onHitMenu(key, hit) {
  if (key === 'lock') promoteHit(hit, true)
  else if (key === 'imgs') procurement.openLightbox(hit.title, hit.images, `监控命中 ${hit.hit_id}`)
}

async function saveShopTask() {
  busy.value = true
  try {
    await apiRequest('/api/monitor/shops', { method: 'POST', body: shopForm })
    message.success('店铺上新监听已保存并同步入收藏卖家池！')
    shopForm.seller_user_id = ''
    shopForm.seller_nick = ''
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '保存店铺监听被防呆拦截')
  } finally {
    busy.value = false
  }
}

async function saveBotSecret(b) {
  try {
    await apiRequest('/api/monitor/robots', { method: 'POST', body: b })
    message.success('机器人密钥已保存，请点击发送测试消息')
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '保存密钥失败')
  }
}

async function testBot(id) {
  try {
    await apiRequest(`/api/monitor/robots/${encodeURIComponent(id)}/test`, { method: 'POST', body: {} })
    message.success('钉钉加签测试通过！现在允许将该机器人绑定监控任务')
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '机器人测试未通过')
  }
}

async function saveGreeting() {
  try {
    await apiRequest('/api/monitor/greetings', { method: 'POST', body: newGreeting })
    message.success('合规话术已通过违禁词检查并保存')
    newGreeting.title = ''
    newGreeting.text_content = ''
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '话术包含违禁词被拦截')
  }
}

async function addBlacklist() {
  try {
    await apiRequest('/api/sellers/blacklist', { method: 'POST', body: newBlacklist })
    message.warning('已加入黑名单，同卖家店铺监控已自动停用')
    newBlacklist.user_id = ''
    newBlacklist.nick = ''
    newBlacklist.reason = ''
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '加入黑名单失败')
  }
}

async function removeBlacklist(uid) {
  try {
    await apiRequest(`/api/sellers/blacklist/${encodeURIComponent(uid)}`, { method: 'DELETE' })
    message.success('已移出黑名单')
    await loadOverview()
  } catch (e) {
    message.warning(e?.message || '移出黑名单失败')
  }
}

onMounted(loadOverview)
</script>
