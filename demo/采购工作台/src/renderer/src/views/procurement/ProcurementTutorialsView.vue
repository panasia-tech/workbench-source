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
        <template #header>
          <div class="tasks-page-header w-full min-w-0">
            <div v-if="!embedded" class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0 flex-shrink-0">
                <span class="font-medium">视频教程</span>
                <span class="text-xs opacity-55">共 {{ shownNodes.length }} 节独立短片 · 点封面即从 00:00 播放</span>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-input
                  v-model:value="kw"
                  size="small"
                  clearable
                  placeholder="搜节点、对账、监听、95338..."
                  style="width: 190px"
                />
                <n-radio-group v-model:value="viewMode" size="small">
                  <n-radio-button value="grid">卡片</n-radio-button>
                  <n-radio-button value="table">简表</n-radio-button>
                </n-radio-group>
                <n-dropdown trigger="click" :options="toolOptions" @select="handleToolSelect">
                  <n-button size="small" secondary>⋯ 台账工具</n-button>
                </n-dropdown>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('tutorials', 'PUR-N01')">
                  ？
                </n-button>
              </n-space>
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap mt-1">
              <n-tabs v-model:value="activeGroup" type="line" size="small" style="flex: 1; min-width: 260px">
                <n-tab-pane v-for="g in GROUPS" :key="g" :name="g" :tab="`${g} (${countByGroup(g)})`" />
              </n-tabs>
              <n-space size="small" align="center">
                <n-button
                  size="tiny"
                  :type="myRoleOnly ? 'primary' : 'default'"
                  secondary
                  @click="toggleMyRole"
                >
                  {{ myRoleOnly ? '✓ 只看我负责' : '只看我负责' }}
                </n-button>
                <n-button
                  size="tiny"
                  :type="onlyPending ? 'warning' : 'default'"
                  secondary
                  @click="onlyPending = !onlyPending"
                >
                  待复核 ({{ pendingCount }})
                </n-button>
              </n-space>
            </div>
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full overflow-y-auto pr-1 flex flex-col gap-3">
          <!-- 卡片墙模式 -->
          <div
            v-if="viewMode === 'grid' && shownNodes.length"
            style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px"
          >
            <n-card
              v-for="item in shownNodes"
              :key="item.nodeId"
              size="small"
              hoverable
              class="cursor-pointer"
              @click="procurement.openVideoTutorial(item.nodeId)"
            >
              <div class="flex flex-col gap-2">
                <div
                  class="relative w-full rounded overflow-hidden cursor-pointer border"
                  style="aspect-ratio: 16 / 9; border-color: var(--n-border-color); background: #141418"
                >
                  <img
                    :src="item.thumbUrl"
                    :alt="item.shortTitle"
                    class="w-full h-full object-cover block"
                    loading="lazy"
                  />
                  <div
                    class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded text-xs font-medium text-white"
                    style="background: rgba(0, 0, 0, 0.72)"
                  >
                    ▶ {{ item.duration }}
                  </div>
                  <div
                    class="absolute top-1.5 right-1.5 flex items-center gap-1 px-2 py-0.5 rounded text-xs text-white"
                    style="background: rgba(0, 0, 0, 0.72)"
                  >
                    <span
                      class="inline-block w-2 h-2 rounded-full"
                      :style="{
                        backgroundColor:
                          item.verifyStatus === 'verified'
                            ? '#18a058'
                            : item.verifyStatus === 'needs_update'
                              ? '#d03050'
                              : '#f0a020'
                      }"
                    />
                    <span>{{ item.nodeId }}</span>
                  </div>
                </div>

                <div class="flex items-center justify-between text-xs opacity-65">
                  <span>{{ item.businessStage }} · {{ item.targetRole }}</span>
                  <span>{{ statusText(item.verifyStatus) }}</span>
                </div>
                <div class="font-medium text-sm truncate">{{ item.shortTitle }}</div>
                <div class="text-xs opacity-65 line-clamp-2 min-h-[34px]">{{ item.summary }}</div>

                <div class="flex items-center justify-between gap-1.5 pt-1" @click.stop>
                  <n-button
                    size="tiny"
                    type="primary"
                    @click="procurement.openVideoTutorial(item.nodeId)"
                  >
                    ▶ 00:00 播放
                  </n-button>
                  <n-space size="small">
                    <n-button size="tiny" text tag="a" :href="item.wikiUrl" target="_blank">图文子页 ↗</n-button>
                    <n-button size="tiny" text @click="router.push(item.routeEntry || '/procurement/home')">
                      去实操
                    </n-button>
                    <n-button size="tiny" secondary @click="activeDetail = item">详情</n-button>
                  </n-space>
                </div>
              </div>
            </n-card>
          </div>

          <!-- 简表模式 -->
          <n-data-table
            v-else-if="viewMode === 'table' && shownNodes.length"
            :columns="tableColumns"
            :data="shownNodes"
            size="small"
            :bordered="true"
            :pagination="false"
          />

          <n-card v-else size="small" embedded>
            <div class="text-center py-6">
              <div class="text-xs opacity-65 mb-2">当前筛选下没有匹配的教程节点。</div>
              <n-button
                size="small"
                @click="activeGroup = '全部'; onlyPending = false; kw = ''; myRoleOnly = false"
              >
                查看全部 {{ NODE_TUTORIALS.length }} 个节点
              </n-button>
            </div>
          </n-card>

          <!-- 底部默认折叠：可选防踩坑自测（不做也能直接下单，绝不阻塞干活） -->
          <n-collapse v-model:expanded-names="expandedQuizNames">
            <n-collapse-item
              :title="`可选自测：新人 3 关防踩坑小测验（已做 ${procurement.staff?.practice_passed_gates?.length || 0}/3，不做也能直接下单）`"
              name="quiz"
            >
              <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">
                <n-card v-for="q in PRACTICE_QUIZ" :key="q.id" size="small" embedded>
                  <div class="font-medium text-xs mb-2">{{ q.title }}</div>
                  <n-radio-group v-model:value="quizAnswers[q.id]" class="mb-2.5 flex flex-col gap-1.5">
                    <n-radio v-for="opt in q.options" :key="opt.key" :value="opt.key">
                      <span class="text-xs leading-snug">{{ opt.label }}</span>
                    </n-radio>
                  </n-radio-group>
                  <n-button
                    size="small"
                    type="primary"
                    block
                    :disabled="isGatePassed(q.id)"
                    @click="submitGate(q.id)"
                  >
                    {{ isGatePassed(q.id) ? '✓ 已通关此关' : '提交本关答案' }}
                  </n-button>
                </n-card>
              </div>
            </n-collapse-item>
            <n-collapse-item title="历史老版视频归档（老版·仅作业务参考）" name="legacy">
              <div class="flex flex-col gap-2">
                <div
                  v-for="lv in LEGACY_REFERENCE_VIDEOS"
                  :key="lv.id"
                  class="flex items-center justify-between gap-3 p-2.5 rounded border"
                  style="border-color: var(--n-border-color)"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <n-tag size="tiny" :bordered="false">{{ lv.badge }}</n-tag>
                      <span class="text-xs font-medium">{{ lv.title }}</span>
                      <span class="text-xs opacity-60">时长 {{ lv.duration }}</span>
                    </div>
                    <div class="text-xs opacity-65 mt-1">{{ lv.note }}</div>
                  </div>
                  <n-button v-if="lv.url" size="tiny" secondary tag="a" :href="lv.url" target="_blank">
                    查看归档 ↗
                  </n-button>
                </div>
              </div>
            </n-collapse-item>
          </n-collapse>
        </div>
      </n-card>
    </div>

    <!-- 节点详情与主管核准抽屉 -->
    <n-drawer
      :show="Boolean(activeDetail)"
      :width="480"
      placement="right"
      @update:show="(val) => !val && (activeDetail = null)"
    >
      <n-drawer-content v-if="activeDetail" closable>
        <template #header>
          <div class="flex flex-col gap-0.5">
            <span class="text-xs opacity-60">
              {{ activeDetail.nodeId }} · {{ activeDetail.businessStage }} · 负责人 {{ activeDetail.ownerName }}
            </span>
            <span class="text-sm font-semibold">{{ activeDetail.title }}</span>
          </div>
        </template>

        <div class="flex flex-col gap-3">
          <n-card size="small" embedded>
            <div
              class="relative w-full rounded overflow-hidden cursor-pointer border mb-2.5"
              style="aspect-ratio: 16 / 9; border-color: var(--n-border-color); background: #141418"
              @click="procurement.openVideoTutorial(activeDetail.nodeId)"
            >
              <img :src="activeDetail.thumbUrl" :alt="activeDetail.title" class="w-full h-full object-cover block" />
              <div
                class="absolute bottom-2 left-2 px-2 py-0.5 rounded text-xs font-semibold text-white"
                style="background: rgba(0, 0, 0, 0.72)"
              >
                ▶ 00:00 播放 · {{ activeDetail.duration }}
              </div>
            </div>
            <div class="text-xs opacity-80 mb-2">{{ activeDetail.summary }}</div>
            <n-space size="small" wrap>
              <n-button size="small" type="primary" @click="procurement.openVideoTutorial(activeDetail.nodeId)">
                ▶ 00:00 播放短片
              </n-button>
              <n-button size="small" secondary tag="a" :href="activeDetail.wikiUrl" target="_blank">
                专属 Wiki 子页 ↗
              </n-button>
              <n-button
                size="small"
                text
                @click="router.push(activeDetail.routeEntry || '/procurement/home'); activeDetail = null"
              >
                去实操页面 ›
              </n-button>
              <n-button size="small" text tag="a" :href="activeDetail.videoUrl" target="_blank">
                钉钉独立 MP4 ↗
              </n-button>
              <n-button size="small" text tag="a" :href="activeDetail.sourceUrl" target="_blank">
                可编辑源码包 ↗
              </n-button>
            </n-space>
          </n-card>

          <n-card size="small" title="停手与人工兜底边界">
            <div class="text-xs opacity-80">
              {{ activeDetail.fallbackCondition || '按本页操作步骤执行，遇到异常提示停手找主管。' }}
            </div>
          </n-card>

          <n-card size="small" title="主管核验状态">
            <div v-if="procurement.staff?.role !== 'ADMIN'" class="text-xs opacity-65">
              当前为「{{ procurement.staff?.role_label || '业务员' }}」只读视角；人工复核通过后由采购主管变更状态。
            </div>
            <div v-else class="flex items-center gap-2">
              <n-tag
                size="small"
                :type="activeDetail.verifyStatus === 'verified' ? 'success' : 'warning'"
                :bordered="false"
              >
                {{ statusText(activeDetail.verifyStatus) }}
              </n-tag>
              <n-button
                v-if="activeDetail.verifyStatus !== 'verified'"
                size="small"
                type="primary"
                @click="markNodeStatus(activeDetail.nodeId, 'verified')"
              >
                主管核准通过 ✓
              </n-button>
            </div>
          </n-card>

          <n-collapse>
            <n-collapse-item title="Codex 协作提示与扩展材料（按需展开）" name="codex">
              <div class="text-xs flex flex-col gap-1.5">
                <div><strong>关联 Skill：</strong><code>{{ activeDetail.codexSkill }}</code></div>
                <div v-if="activeDetail.codexPromptHint">
                  <strong>交办提问：</strong>{{ activeDetail.codexPromptHint }}
                </div>
                <div><strong>版本号：</strong>{{ activeDetail.revision }}</div>
                <n-space size="small" class="pt-1">
                  <n-button size="tiny" secondary tag="a" :href="WIKI_LINKS.h5Url" target="_blank">双视角 H5 ↗</n-button>
                  <n-button size="tiny" secondary tag="a" :href="WIKI_LINKS.employeePdfUrl" target="_blank">
                    员工手册 PDF ↗
                  </n-button>
                </n-space>
              </div>
            </n-collapse-item>
          </n-collapse>
        </div>
      </n-drawer-content>
    </n-drawer>

    <!-- 发单核验 JSON 弹窗 -->
    <n-modal v-model:show="coverageOpen" preset="card" title="教程覆盖清单核验（v6.3-shoptut-20261125）" style="width: 720px">
      <pre
        class="p-3 rounded text-xs overflow-auto"
        style="max-height: 420px; background: var(--n-color-embedded)"
      >{{ coverageJsonText }}</pre>
    </n-modal>
  </div>
</template>

<script setup>
import { computed, h, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NCollapse,
  NCollapseItem,
  NDataTable,
  NDrawer,
  NDrawerContent,
  NDropdown,
  NInput,
  NModal,
  NRadio,
  NRadioButton,
  NRadioGroup,
  NSpace,
  NTabPane,
  NTabs,
  NTag,
  useMessage
} from 'naive-ui'
import { LEGACY_REFERENCE_VIDEOS, NODE_MAP, NODE_TUTORIALS, PRACTICE_QUIZ, WIKI_LINKS } from '@/data/tutorials.js'
import { apiRequest } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementTutorials' })
defineProps({ embedded: { type: Boolean, default: false } })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const GROUPS = ['全部', '咸鱼外卖助手', '入职与对账', '监控寻源', '账号与议价', '买前与验机', '验机与结算']
const kw = ref('')
const viewMode = ref('grid')
const activeGroup = ref(
  GROUPS.includes(String(route.query?.group || '')) ? String(route.query.group) : '全部'
)
watch(
  () => route.query?.group,
  (g) => {
    if (g && GROUPS.includes(String(g))) activeGroup.value = String(g)
  }
)
const onlyPending = ref(false)
const myRoleOnly = ref(false)
const coverageOpen = ref(false)
const activeDetail = ref(null)
const expandedQuizNames = ref([])
const ledger = ref(null)
const quizAnswers = reactive({ gate1: 'B', gate2: 'B', gate3: 'B' })

const mergedNodes = computed(() => {
  const dbRows = ledger.value?.items || []
  const dbMap = Object.fromEntries(dbRows.map((r) => [r.node_id, r]))
  const baseList =
    myRoleOnly.value && dbRows.length
      ? dbRows.map((r) => NODE_MAP[r.node_id]).filter(Boolean)
      : NODE_TUTORIALS
  return baseList.map((n) => {
    const db = dbMap[n.nodeId]
    return {
      ...n,
      verifyStatus: db?.verify_status || 'pending_business_review',
      fallbackCondition: db?.fallback_condition || '',
      codexPromptHint: db?.codex_prompt_hint || '',
      revision: db?.revision || n.revision
    }
  })
})

const pendingCount = computed(() => mergedNodes.value.filter((n) => n.verifyStatus !== 'verified').length)

const shownNodes = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return mergedNodes.value.filter((n) => {
    if (activeGroup.value !== '全部' && n.group !== activeGroup.value) return false
    if (onlyPending.value && n.verifyStatus === 'verified') return false
    if (!q) return true
    return [n.nodeId, n.shortTitle, n.title, n.summary, n.businessStage, n.targetRole]
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

const coverageJsonText = computed(() =>
  JSON.stringify(
    {
      index_url: ledger.value?.index_url || WIKI_LINKS.wikiIndexUrl,
      revision: ledger.value?.revision || WIKI_LINKS.revision,
      required_nodes: NODE_TUTORIALS.map((n) => n.nodeId),
      entries: NODE_TUTORIALS.map((n) => ({
        node_id: n.nodeId,
        wiki_url: n.wikiUrl,
        video_url: n.videoUrl,
        timecode: '00:00',
        render_project: { source_url: n.sourceUrl, revision: n.revision, human_review_status: 'pending' }
      }))
    },
    null,
    2
  )
)

function countByGroup(g) {
  return g === '全部' ? mergedNodes.value.length : mergedNodes.value.filter((n) => n.group === g).length
}

function statusText(st) {
  if (st === 'verified') return '已人工复核'
  if (st === 'needs_update') return '待更新'
  return '待人工复核'
}

function isGatePassed(id) {
  return Array.isArray(procurement.staff?.practice_passed_gates) && procurement.staff.practice_passed_gates.includes(id)
}

async function loadLedger() {
  try {
    const role = myRoleOnly.value && procurement.staff?.role ? procurement.staff.role : 'ALL'
    const q = role === 'ALL' ? '' : `?role=${encodeURIComponent(role)}`
    ledger.value = await apiRequest(`/api/tutorials/ledger${q}`)
  } catch {}
}

function toggleMyRole() {
  myRoleOnly.value = !myRoleOnly.value
  loadLedger()
}

async function markNodeStatus(nodeId, status) {
  try {
    await apiRequest(`/api/tutorials/ledger/${encodeURIComponent(nodeId)}`, {
      method: 'PATCH',
      body: { verify_status: status, gap_note: status === 'verified' ? '主管已在工作台核准' : '待人工复核' }
    })
    message.success(`已更新节点 ${nodeId} 复核状态为「${statusText(status)}」`)
    await loadLedger()
    if (activeDetail.value?.nodeId === nodeId) {
      activeDetail.value = mergedNodes.value.find((x) => x.nodeId === nodeId) || null
    }
  } catch (e) {
    message.warning(e?.message || '更新复核状态失败')
  }
}

async function submitGate(gateId) {
  try {
    const res = await apiRequest('/api/onboarding/practice', {
      method: 'POST',
      body: { gate_id: gateId, answer: quizAnswers[gateId] }
    })
    procurement.staff = res.staff
    message.success(
      res.practice_unlocked ? '🎉 恭喜通过全部 3 关防踩坑练习！正式业务权限已解锁！' : '✓ 本关回答正确，继续下一题'
    )
  } catch (e) {
    message.warning(e?.message || '提交自测未通过')
  }
}

const toolOptions = computed(() => [
  { label: '钉钉 Wiki 节点总索引 ↗', key: 'index' },
  { label: '员工操作手册 PDF ↗', key: 'pdf' },
  { label: '打开完整操作说明书 ›', key: 'manual' },
  {
    label: `新人 3 关通关测验 (${procurement.staff?.practice_passed_gates?.length || 0}/3)`,
    key: 'quiz'
  },
  { label: '查看发单核验 JSON', key: 'json' },
  { label: '刷新台账数据', key: 'refresh' }
])

function handleToolSelect(key) {
  if (key === 'index') window.open(ledger.value?.index_url || WIKI_LINKS.wikiIndexUrl, '_blank', 'noopener')
  else if (key === 'pdf') window.open(WIKI_LINKS.employeePdfUrl, '_blank', 'noopener')
  else if (key === 'manual') router.push('/procurement/manual')
  else if (key === 'quiz') expandedQuizNames.value = ['quiz']
  else if (key === 'json') coverageOpen.value = true
  else if (key === 'refresh') loadLedger()
}

const tableColumns = [
  {
    title: '视频节点',
    key: 'shortTitle',
    minWidth: 260,
    render: (n) =>
      h('div', { class: 'text-xs' }, [
        h('div', { class: 'font-semibold' }, n.shortTitle),
        h('div', { class: 'opacity-65' }, `${n.nodeId} · ${n.businessStage} · 时长 ${n.duration} · 00:00 起播`)
      ])
  },
  {
    title: '适用岗位',
    key: 'targetRole',
    width: 175,
    render: (n) => `${n.targetRole}（${n.ownerName}）`
  },
  {
    title: '复核状态',
    key: 'verifyStatus',
    width: 120,
    render: (n) =>
      h(
        NTag,
        { size: 'tiny', type: n.verifyStatus === 'verified' ? 'success' : 'warning', bordered: false },
        () => statusText(n.verifyStatus)
      )
  },
  {
    title: '操作',
    key: 'op',
    width: 145,
    render: (n) =>
      h(NSpace, { size: 'small' }, () => [
        h(
          NButton,
          { size: 'tiny', type: 'primary', onClick: () => procurement.openVideoTutorial(n.nodeId) },
          () => '▶ 播放'
        ),
        h(NButton, { size: 'tiny', secondary: true, onClick: () => (activeDetail.value = n) }, () => '⋯')
      ])
  }
]

onMounted(loadLedger)
</script>
