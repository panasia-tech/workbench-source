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
                <span class="font-medium">操作说明书</span>
                <span class="text-xs opacity-55">分章实操指南 · 大白话词典 · 制度与 Wiki 目录</span>
              </div>
              <n-space size="small" align="center" wrap>
                <n-input
                  v-model:value="q"
                  size="small"
                  clearable
                  placeholder="搜操作、名词或制度（例如：95338、10图、对公）"
                  style="width: 240px"
                />
                <n-button size="small" secondary tag="a" :href="WIKI_LINKS.employeePdfUrl" target="_blank">
                  员工手册 PDF ↗
                </n-button>
                <n-button size="small" type="primary" @click="router.push('/procurement/tutorials')">
                  ▶ 视频教程 ({{ NODE_TUTORIALS.length }}) ›
                </n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('manual', 'PUR-N01')">？</n-button>
              </n-space>
            </div>
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full flex flex-col overflow-hidden">
          <n-tabs v-model:value="activeTab" type="line" size="small" class="flex-shrink-0">
            <n-tab-pane name="guides" tab="1. 模块操作指南" />
            <n-tab-pane name="glossary" :tab="`2. 业务词典 (${termsShown.length})`" />
            <n-tab-pane name="wiki" :tab="`3. 制度与 Wiki 目录 (${wikiEntries.length})`" />
          </n-tabs>

          <div class="flex-1 min-h-0 overflow-y-auto pt-3 pr-1">
            <!-- Tab 1: 左章导航 + 默认折叠卡 + 常见防呆拦截 -->
            <div
              v-if="activeTab === 'guides'"
              :style="
                q.trim()
                  ? { display: 'block' }
                  : { display: 'grid', gridTemplateColumns: '215px minmax(0, 1fr)', gap: '12px' }
              "
            >
              <div v-if="!q.trim()" class="flex flex-col gap-1.5">
                <n-button
                  v-for="ch in MANUAL_CHAPTERS"
                  :key="ch.id"
                  size="small"
                  :type="selectedChapterId === ch.id ? 'primary' : 'default'"
                  :secondary="selectedChapterId === ch.id"
                  block
                  style="justify-content: space-between"
                  @click="selectedChapterId = ch.id"
                >
                  <span>{{ ch.title }}</span>
                  <span class="opacity-60 text-xs">{{ ch.keys.filter((k) => PAGE_HELPS[k]).length }}</span>
                </n-button>
              </div>

              <div class="flex-1 min-w-0 flex flex-col gap-2">
                <div v-if="q.trim()" class="text-xs opacity-75 mb-1 flex items-center gap-2">
                  <span>搜索「<strong>{{ q.trim() }}</strong>」共找到 <strong>{{ visibleGuideItems.length }}</strong> 项</span>
                  <n-button size="tiny" text type="primary" @click="q = ''">清空搜索</n-button>
                </div>

                <n-collapse :default-expanded-names="visibleGuideItems.slice(0, 2).map((x) => x.k)">
                  <n-collapse-item
                    v-for="item in visibleGuideItems"
                    :key="item.k"
                    :name="item.k"
                    :title="`${item.h.title}（适用：${item.h.ownerRole}）`"
                  >
                    <template #header-extra>
                      <n-button
                        v-if="item.h.primaryNodeId"
                        size="tiny"
                        type="primary"
                        secondary
                        @click.stop="procurement.openVideoTutorial(item.h.primaryNodeId)"
                      >
                        ▶ 看视频 ({{ item.h.primaryNodeId }})
                      </n-button>
                    </template>
                    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
                      <div class="text-xs leading-relaxed flex flex-col gap-2">
                        <div><strong>什么时候用：</strong>{{ item.h.whenToUse }}</div>
                        <div>
                          <strong>按顺序做：</strong>
                          <ol class="m-0 pl-4 mt-1 space-y-1">
                            <li v-for="(s, idx) in itemSteps(item.h)" :key="idx">{{ s }}</li>
                          </ol>
                        </div>
                        <div class="text-xs">
                          <div style="color: #18a058">✓ 过关标准：{{ item.h.successCriteria }}</div>
                          <div style="color: #d03050" class="mt-1">⚠ 停手 / 转交：{{ item.h.stopCondition }}</div>
                        </div>
                      </div>

                      <div class="text-xs leading-relaxed flex flex-col gap-2">
                        <strong>常见防呆拦截</strong>
                        <template v-if="(item.h.guards || []).length">
                          <div
                            v-for="(g, gidx) in item.h.guards"
                            :key="gidx"
                            class="p-2 rounded border"
                            style="border-color: var(--n-border-color)"
                          >
                            <div class="flex items-center justify-between gap-2">
                              <strong>遇到：{{ g.pre }}</strong>
                              <n-tag v-if="g.owner" size="tiny" :bordered="false">责任：{{ g.owner }}</n-tag>
                            </div>
                            <div class="opacity-75 mt-1">系统处理：{{ g.block }}；正确做法：{{ g.tip }}</div>
                          </div>
                        </template>
                        <div v-else class="opacity-65">按左侧步骤顺序执行即可。</div>
                      </div>
                    </div>
                  </n-collapse-item>
                </n-collapse>
              </div>
            </div>

            <!-- Tab 2: 业务词典（支持按分组过滤 + 搜索） -->
            <div v-else-if="activeTab === 'glossary'" class="flex flex-col gap-3">
              <n-space size="small" wrap>
                <n-button size="tiny" :type="!termGroup ? 'primary' : 'default'" secondary @click="termGroup = ''">
                  全部
                </n-button>
                <n-button
                  v-for="grp in GLOSSARY_GROUPS"
                  :key="grp"
                  size="tiny"
                  :type="termGroup === grp ? 'primary' : 'default'"
                  secondary
                  @click="termGroup = grp"
                >
                  {{ grp }}
                </n-button>
              </n-space>
              <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
                <n-card v-for="t in termsShown" :key="t.k" size="small">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <strong class="text-xs">{{ t.k }}</strong>
                    <n-tag size="tiny" :bordered="false">{{ t.g }}</n-tag>
                  </div>
                  <div class="text-xs leading-relaxed opacity-80">{{ t.d }}</div>
                </n-card>
              </div>
            </div>

            <!-- Tab 3: 制度与 Wiki 目录 -->
            <div v-else style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
              <n-card v-for="entry in wikiEntries" :key="entry.t" size="small" :title="entry.t">
                <div class="text-xs opacity-75 mb-2">{{ entry.note }}</div>
                <n-button size="tiny" type="primary" secondary tag="a" :href="entry.u" target="_blank">
                  打开文档 ↗
                </n-button>
              </n-card>
            </div>
          </div>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
defineProps({ embedded: { type: Boolean, default: false } })
import { NButton, NCard, NCollapse, NCollapseItem, NInput, NSpace, NTabPane, NTabs, NTag } from 'naive-ui'
import {
  GLOSSARY,
  GLOSSARY_GROUPS,
  MANUAL_CHAPTERS,
  NODE_TUTORIALS,
  PAGE_HELPS,
  WIKI_CATALOG,
  WIKI_LINKS
} from '@/data/tutorials.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementManual' })

const router = useRouter()
const procurement = useProcurementStore()
const q = ref('')
const activeTab = ref('guides')
const selectedChapterId = ref(MANUAL_CHAPTERS[0].id)
const termGroup = ref('')

const ALL_KEYS = [...new Set(MANUAL_CHAPTERS.flatMap((c) => c.keys).filter((k) => PAGE_HELPS[k]))]

const visibleGuideItems = computed(() => {
  const kw = q.value.trim().toLowerCase()
  if (kw) {
    return ALL_KEYS.map((k) => ({ k, h: PAGE_HELPS[k] })).filter((it) =>
      JSON.stringify(it.h).toLowerCase().includes(kw)
    )
  }
  const ch = MANUAL_CHAPTERS.find((c) => c.id === selectedChapterId.value) || MANUAL_CHAPTERS[0]
  return ch.keys.filter((k) => PAGE_HELPS[k]).map((k) => ({ k, h: PAGE_HELPS[k] }))
})

const termsShown = computed(() => {
  const kw = q.value.trim().toLowerCase()
  return Object.entries(GLOSSARY)
    .map(([k, v]) => ({ k, ...v }))
    .filter((t) => {
      if (termGroup.value && !kw && t.g !== termGroup.value) return false
      if (!kw) return true
      return t.k.toLowerCase().includes(kw) || t.d.toLowerCase().includes(kw)
    })
})

const wikiEntries = computed(() => {
  const kw = q.value.trim().toLowerCase()
  return WIKI_CATALOG.filter(
    (w) => !kw || (w.t || '').toLowerCase().includes(kw) || (w.note || '').toLowerCase().includes(kw)
  )
})

function itemSteps(h) {
  if (Array.isArray(h.stepList) && h.stepList.length) return h.stepList
  return String(h.steps || '')
    .split('→')
    .map((s) => s.replace(/^\s*\d+\.\s*/, '').trim())
    .filter(Boolean)
}
</script>
