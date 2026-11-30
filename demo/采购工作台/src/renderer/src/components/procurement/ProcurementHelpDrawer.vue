<template>
  <n-drawer
    :show="procurement.helpDrawerOpen"
    :width="480"
    placement="right"
    @update:show="(val) => !val && procurement.closeHelpDrawer()"
  >
    <n-drawer-content closable>
      <template #header>
        <div class="flex flex-col gap-0.5 min-w-0">
          <div class="text-xs opacity-60">
            泛亚采购工作台 › {{ primaryNode?.group || '实操帮助' }} › {{ primaryNode?.nodeId || 'PUR-N02' }}
          </div>
          <div class="text-sm font-semibold truncate">
            {{ helpData.title || primaryNode?.title || '本页操作指引' }}
          </div>
        </div>
      </template>

      <div class="flex flex-col gap-3">
        <!-- 置顶教程媒体区（严格遵循 AGENTS.md 第 5 条：16:9 实录封面 + 00:00 播放主按钮 + 独立 PDF） -->
        <n-card size="small" embedded :bordered="true">
          <div class="flex flex-col gap-2.5">
            <div
              class="relative w-full rounded overflow-hidden cursor-pointer border"
              style="aspect-ratio: 16 / 9; border-color: var(--n-border-color); background: #141418"
              @click="playPrimary"
            >
              <img
                :src="primaryNode?.thumbUrl || '/media/thumbs/PUR-N01.jpg'"
                :alt="primaryNode?.shortTitle || '教程封面'"
                class="w-full h-full object-cover block"
              />
              <div
                class="absolute bottom-2 left-2 px-2 py-0.5 rounded text-xs font-semibold text-white"
                style="background: rgba(0, 0, 0, 0.72)"
              >
                ▶ 点击从 00:00 播放 · {{ primaryNode?.duration || '02:00' }}
              </div>
              <div
                class="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded text-xs text-white"
                style="background: rgba(0, 0, 0, 0.72)"
              >
                <span
                  class="inline-block w-2 h-2 rounded-full"
                  :style="{ backgroundColor: '#18a058' }"
                />
                <span>{{ primaryNode?.reviewStatus || '可看可用' }}</span>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <n-button type="primary" size="small" @click="playPrimary">
                ▶ 播放本节点独立短片
              </n-button>
              <n-button
                size="small"
                secondary
                tag="a"
                :href="WIKI_LINKS.employeePdfUrl"
                target="_blank"
                rel="noreferrer"
              >
                员工操作手册 PDF ↗
              </n-button>
              <n-button
                v-if="primaryNode?.wikiUrl"
                size="small"
                text
                tag="a"
                :href="primaryNode.wikiUrl"
                target="_blank"
                rel="noreferrer"
              >
                专属 Wiki 子页 ↗
              </n-button>
            </div>
          </div>
        </n-card>

        <!-- 三段式大白话正文 -->
        <n-card size="small" title="1. 管什么与适用岗位">
          <div class="text-xs leading-relaxed flex flex-col gap-1.5">
            <div><span class="opacity-65">什么时候看：</span>{{ helpData.whenToUse }}</div>
            <div><span class="opacity-65">负责岗位：</span>{{ helpData.ownerRole }}</div>
          </div>
        </n-card>

        <n-card size="small" title="2. 按顺序操作">
          <div class="text-xs leading-relaxed">{{ helpData.steps }}</div>
          <div class="text-xs opacity-75 mt-2">
            做完标志：{{ helpData.successCriteria }}
          </div>
        </n-card>

        <n-card size="small" title="3. 防呆与异常怎么处理">
          <n-alert type="warning" :bordered="false" class="mb-2">
            什么时候停手：{{ helpData.stopCondition }}
          </n-alert>
          <ul class="m-0 pl-4 text-xs leading-relaxed space-y-1">
            <li v-for="(b, idx) in helpData.bullets || []" :key="idx">{{ b }}</li>
          </ul>
        </n-card>

        <!-- 底部默认折叠栏 -->
        <n-collapse>
          <n-collapse-item title="相关节点短片与完整台账入口（按需展开）" name="related">
            <div class="flex flex-col gap-1.5">
              <n-button
                v-for="nid in relatedNodeIds"
                :key="nid"
                size="small"
                secondary
                block
                style="justify-content: flex-start"
                @click="procurement.openVideoTutorial(nid)"
              >
                ▶ {{ NODE_MAP[nid]?.nodeId }} · {{ NODE_MAP[nid]?.shortTitle }}（{{ NODE_MAP[nid]?.duration }}）
              </n-button>
              <div class="flex items-center gap-3 pt-1 text-xs">
                <n-button text size="tiny" type="primary" @click="goTo('/procurement/tutorials')">
                  打开视频教程全集
                </n-button>
                <n-button text size="tiny" type="primary" @click="goTo('/procurement/manual')">
                  打开操作手册
                </n-button>
              </div>
            </div>
          </n-collapse-item>
        </n-collapse>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAlert,
  NButton,
  NCard,
  NCollapse,
  NCollapseItem,
  NDrawer,
  NDrawerContent
} from 'naive-ui'
import { useProcurementStore } from '@/stores/procurement.js'
import { NODE_MAP, PAGE_HELPS, WIKI_LINKS } from '@/data/tutorials.js'

const procurement = useProcurementStore()
const router = useRouter()

const helpData = computed(() => PAGE_HELPS[procurement.helpPageKey] || PAGE_HELPS.home)
const relatedNodeIds = computed(() => {
  const list = helpData.value?.nodeIds || [helpData.value?.primaryNodeId || 'PUR-N02']
  return list.filter((id) => !!NODE_MAP[id])
})
const primaryNode = computed(() => {
  const pick =
    (procurement.helpFocusNodeId && NODE_MAP[procurement.helpFocusNodeId]) ||
    NODE_MAP[helpData.value?.primaryNodeId] ||
    NODE_MAP['PUR-N02']
  return pick
})

function playPrimary() {
  const nid = primaryNode.value?.nodeId || 'PUR-N01'
  procurement.openVideoTutorial(nid)
}

function goTo(path) {
  procurement.closeHelpDrawer()
  router.push(path)
}
</script>
