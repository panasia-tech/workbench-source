<template>
  <div class="page man">
    <!-- 单行聚焦顶部：标题 + 搜索 + 去视频库 -->
    <header class="m-head">
      <div>
        <h1>操作说明书</h1>
        <p class="m-sub">按业务模块查阅操作步骤、防呆规则、业务词典与公司制度</p>
      </div>
      <div class="m-actions">
        <label class="m-search">
          <Icon name="search" />
          <input v-model="q" placeholder="搜操作、名词或制度（例如：库龄、扫码）" aria-label="搜索说明书" />
        </label>
        <button class="btn sm" @click="goTutorials">▶ 视频教程 ›</button>
      </div>
    </header>

    <!-- 三段式清晰页签 -->
    <nav class="m-tabs" aria-label="说明书栏目">
      <button :class="{ on: activeTab === 'guide' }" @click="activeTab = 'guide'">
        1. 模块操作指南
      </button>
      <button :class="{ on: activeTab === 'terms' }" @click="activeTab = 'terms'">
        2. 业务词典 <span>{{ termsShown.length }}</span>
      </button>
      <button :class="{ on: activeTab === 'wiki' }" @click="activeTab = 'wiki'">
        3. 制度与 Wiki 目录 <span>{{ wikiEntries.length }}</span>
      </button>
    </nav>

    <!-- Tab 1：左侧章节导航 + 右侧折叠式操作卡片 -->
    <div v-if="activeTab === 'guide'" class="m-body">
      <aside v-if="!q.trim()" class="m-rail" aria-label="业务章节">
        <button
          v-for="ch in CHAPTERS"
          :key="ch.id"
          class="rail-btn"
          :class="{ on: activeChapter === ch.id }"
          @click="pickChapter(ch.id)"
        >
          <span>{{ ch.title }}</span>
          <em>{{ ch.keys.filter((k) => HELP[k]).length }}</em>
        </button>
      </aside>

      <section class="m-cards">
        <div v-if="q.trim()" class="m-search-tip">
          搜索「<b>{{ q.trim() }}</b>」共找到 <b>{{ visibleGuideItems.length }}</b> 项操作说明
          <button class="link-btn" @click="q = ''">清空搜索</button>
        </div>

        <article
          v-for="item in visibleGuideItems"
          :id="'k-' + item.k"
          :key="item.k"
          class="m-card"
          :class="{ hot: hot === item.k, open: isExpanded(item.k) }"
        >
          <div class="mc-head" @click="toggleNode(item.k)">
            <div class="mc-title">
              <h3>{{ item.h.title }}</h3>
              <span class="mc-who">适用：{{ item.h.who }}</span>
            </div>
            <div class="mc-acts" @click.stop>
              <button
                v-if="item.h.video"
                type="button"
                class="mc-vid"
                @click="playGuideVideo(item.k, item.h)"
              >
                ▶ 看视频
              </button>
              <button
                type="button"
                class="mc-toggle"
                :aria-expanded="isExpanded(item.k)"
                @click="toggleNode(item.k)"
              >
                {{ isExpanded(item.k) ? '收起 ▴' : '展开 ▾' }}
              </button>
            </div>
          </div>

          <div v-if="isExpanded(item.k)" class="mc-body">
            <div class="mc-col">
              <p class="mc-when"><b>什么时候用：</b>{{ item.h.when }}</p>
              <h4 class="mc-subhead">按顺序做</h4>
              <ol class="mc-steps">
                <li v-for="(s, i) in item.h.steps" :key="i">{{ s }}</li>
              </ol>
              <div class="mc-outcome">
                <p><b>过关标准：</b>{{ item.h.success }}</p>
                <p v-if="item.h.stop && item.h.stop !== '—'"><b>停手 / 转交：</b>{{ item.h.stop }}</p>
              </div>
              <div v-if="item.h.terms?.length || item.h.wiki?.length" class="mc-refs">
                <Term v-for="t in item.h.terms || []" :key="t" :k="t" class="mc-term" />
                <template v-for="w in (item.h.wiki || [])" :key="w">
                  <a v-if="WIKI[w]?.u" :href="WIKI[w].u" target="_blank" rel="noopener" class="mc-wiki">
                    {{ WIKI[w].t }} ↗
                  </a>
                </template>
              </div>
            </div>

            <div class="mc-col">
              <h4 class="mc-subhead">常见防呆拦截</h4>
              <div v-if="(item.h.guards || []).length" class="mc-guards">
                <div v-for="(g, idx) in item.h.guards" :key="idx" class="mg-row">
                  <div class="mg-top">
                    <span class="mg-q">遇到：{{ g.pre }}（若误点：{{ g.mistake }}）</span>
                    <span class="mg-owner">接手：{{ g.owner }}</span>
                  </div>
                  <p class="mg-block">→ 系统处理：{{ g.block }}。{{ g.tip }}</p>
                </div>
              </div>
              <p v-else class="muted sm">本节按左侧步骤顺序执行即可，无额外复杂拦截分支。</p>
            </div>
          </div>
        </article>

        <!-- 仅在「远程技术服务」章节附带可折叠 4 步极速闭环 SOP 总览 -->
        <details v-if="!q.trim() && activeChapter === 'service' && svcSteps.length" class="m-sop-fold">
          <summary>展开查看：远程技术服务 4 步极速闭环路径（svc-1 ~ svc-4）</summary>
          <div class="sop-list">
            <div v-for="s in svcSteps" :key="s.k" class="sop-row">
              <b>{{ s.h.title }}</b>
              <span>{{ s.h.when }}</span>
              <span class="muted">交付：{{ s.h.success }}</span>
            </div>
          </div>
        </details>

        <div v-if="!visibleGuideItems.length" class="m-empty">
          <p>没有找到与「{{ q }}」相关的操作说明。</p>
          <button class="btn sm" @click="q = ''">查看全部</button>
        </div>
      </section>
    </div>

    <!-- Tab 2：业务词典 -->
    <div v-else-if="activeTab === 'terms'" class="m-terms-wrap">
      <div class="term-groups">
        <button :class="{ on: !termGroup }" @click="termGroup = ''">全部</button>
        <button v-for="g in GROUPS" :key="g" :class="{ on: termGroup === g }" @click="termGroup = g">
          {{ g }}
        </button>
      </div>
      <div class="terms-grid">
        <div
          v-for="t in termsShown"
          :id="'t-' + t.k"
          :key="t.k"
          class="t-card"
          :class="{ hot: hotT === t.k }"
        >
          <div class="tc-top">
            <b>{{ t.k }}</b>
            <span>{{ t.g }}</span>
          </div>
          <p>{{ t.d }}</p>
        </div>
      </div>
    </div>

    <!-- Tab 3：制度与 Wiki 目录 -->
    <div v-else class="m-wiki-wrap">
      <div class="wiki-list">
        <div v-for="(w, k) in wikiEntries" :key="k" class="w-row">
          <div>
            <b>{{ w.t }}</b>
            <p v-if="w.note" class="muted sm">{{ w.note }}</p>
          </div>
          <a v-if="w.u" :href="w.u" target="_blank" rel="noopener" class="btn sm">打开 Wiki ↗</a>
          <span v-else class="muted sm">待补充</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import Icon from './Icon.vue'
import Term from './Term.vue'
import { HELP } from './help.js'
import { GLOSSARY, GROUPS } from './glossary.js'
import { WIKI } from './wiki.js'
import { openHelp, openVideo } from './ui.js'

const q = ref('')
const hot = ref('')
const hotT = ref('')
const activeTab = ref('guide')
const activeChapter = ref('daily')
const termGroup = ref('')
const expanded = reactive({})

const CHAPTERS = [
  { id: 'daily', title: '1. 日常与新人', keys: ['today', 'learn', 'shared-overview', 'handoff', 'd-picks', 'd-collab'] },
  { id: 'sourcing', title: '2. 选品与货源', keys: ['sources', 'bl-main', 'spec-base', 'sel-phys', 'virt-intel'] },
  { id: 'listing', title: '3. 洗价洗图与上架', keys: ['gallery', 'detail', 'wash', 'pc-main', 'image-cleaning', 'gc-matrix', 'gc-queue', 'gc-reprice', 'gc-metrics'] },
  { id: 'virtual', title: '4. 虚拟商品与赛马', keys: ['cad-trace', 'virt-new', 'stages', 'virtstock'] },
  { id: 'service', title: '5. 远程技术服务', keys: ['skills', 'delta-svc', 'service', 'pg-main', 'svc-evidence', 'svc-outputs', 'svc-redline', 'svc-runner'] },
  { id: 'orders', title: '6. 订单、接待与结算', keys: ['orders', 'ship', 'rc-main', 'as-main', 'crm-main', 'iq-main', 'pb-main', 'cy-main', 'cm-main', 'tutorials'] },
]

const ALL_GUIDE_KEYS = [...new Set(CHAPTERS.flatMap((c) => c.keys).filter((k) => HELP[k]))]

const visibleGuideItems = computed(() => {
  const kw = q.value.trim().toLowerCase()
  if (kw) {
    return ALL_GUIDE_KEYS.map((k) => ({ k, h: HELP[k] })).filter((it) => JSON.stringify(it.h).toLowerCase().includes(kw))
  }
  const ch = CHAPTERS.find((c) => c.id === activeChapter.value) || CHAPTERS[0]
  return ch.keys.filter((k) => HELP[k]).map((k) => ({ k, h: HELP[k] }))
})

const svcSteps = computed(() =>
  Array.from({ length: 4 }, (_, i) => 'svc-' + (i + 1))
    .filter((k) => HELP[k])
    .map((k) => ({ k, h: HELP[k] })),
)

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
  return Object.values(WIKI).filter((w) => !kw || (w.t || '').toLowerCase().includes(kw) || (w.note || '').toLowerCase().includes(kw))
})

function isExpanded(k) {
  if (expanded[k] !== undefined) return expanded[k]
  if (hot.value === k) return true
  const list = visibleGuideItems.value
  return list.slice(0, 2).some((x) => x.k === k)
}

function toggleNode(k) {
  expanded[k] = !isExpanded(k)
}

function pickChapter(id) {
  activeChapter.value = id
}

function playGuideVideo(k, h) {
  if (h.video?.src) {
    openVideo({ ...h.video, key: k })
  } else {
    openHelp(k)
  }
}

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
const goTutorials = () => { location.hash = '#/tutorials' }

onMounted(async () => {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '')
  const kParam = qs.get('k')
  const tParam = qs.get('t')
  if (kParam) {
    hot.value = kParam
    expanded[kParam] = true
    const ch = CHAPTERS.find((c) => c.keys.includes(kParam))
    if (ch) activeChapter.value = ch.id
    activeTab.value = 'guide'
    await nextTick()
    setTimeout(() => go('k-' + kParam), 80)
  } else if (tParam) {
    hotT.value = tParam
    activeTab.value = 'terms'
    await nextTick()
    setTimeout(() => go('t-' + tParam), 80)
  }
})
</script>

<style scoped>
.man { padding: 16px 26px 72px; max-width: 1460px; }

.m-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.m-head h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -.02em; }
.m-sub { margin: 4px 0 0; font-size: 13px; color: var(--mute); }
.m-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.m-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 12px;
  height: 36px;
  min-width: 280px;
}
.m-search svg { width: 15px; height: 15px; color: var(--mute); flex: none; }
.m-search input { border: 0; outline: none; background: transparent; width: 100%; font-size: 13px; color: var(--ink); }

.m-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 18px;
}
.m-tabs button {
  position: relative;
  padding: 9px 14px 11px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--mute);
}
.m-tabs button span { font-size: 12px; opacity: .7; margin-left: 4px; }
.m-tabs button:hover { color: var(--ink); }
.m-tabs button.on { color: var(--acc); }
.m-tabs button.on::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 0;
  height: 2px;
  border-radius: 2px;
  background: var(--acc);
}

.m-body {
  display: grid;
  grid-template-columns: 196px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}
.m-rail {
  position: sticky;
  top: 12px;
  display: grid;
  gap: 4px;
}
.rail-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 9px 12px;
  border-radius: 10px;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink2);
}
.rail-btn:hover { background: var(--soft); color: var(--ink); }
.rail-btn.on { background: var(--acc-soft); color: var(--acc); font-weight: 700; }
.rail-btn em { font-style: normal; font-size: 11.5px; opacity: .75; }

.m-cards { display: grid; gap: 12px; min-width: 0; }
.m-search-tip {
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--soft);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.link-btn { color: var(--acc); font-weight: 700; margin-left: auto; }

.m-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
  scroll-margin-top: 20px;
}
.m-card.hot { border-color: var(--acc); box-shadow: 0 0 0 2px var(--acc-soft); }
.mc-head {
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  cursor: pointer;
}
.mc-head:hover { background: var(--soft); }
.mc-title h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--ink); }
.mc-who { display: block; margin-top: 3px; font-size: 12.5px; color: var(--mute); }
.mc-acts { display: flex; align-items: center; gap: 12px; flex: none; }
.mc-vid { font-size: 12.5px; font-weight: 700; color: var(--acc); }
.mc-vid:hover { text-decoration: underline; }
.mc-toggle { font-size: 12.5px; font-weight: 600; color: var(--mute); }

.mc-body {
  padding: 16px 18px 18px;
  border-top: 1px solid var(--line);
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 22px;
}
.mc-when { margin: 0 0 12px; font-size: 13.5px; color: var(--ink2); line-height: 1.6; }
.mc-subhead { margin: 0 0 8px; font-size: 13px; color: var(--mute); font-weight: 700; }
.mc-steps { margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 13.5px; line-height: 1.55; color: var(--ink); }
.mc-outcome {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--line);
  display: grid;
  gap: 4px;
  font-size: 13px;
  color: var(--ink2);
}
.mc-outcome p { margin: 0; }
.mc-refs { margin-top: 12px; display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.mc-wiki { font-size: 12.5px; font-weight: 600; color: var(--acc); }

.mc-guards { display: grid; gap: 8px; }
.mg-row {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--soft);
  font-size: 13px;
  line-height: 1.5;
}
.mg-top { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-weight: 700; color: var(--ink); }
.mg-owner { font-size: 12px; color: var(--mute); font-weight: 600; }
.mg-block { margin: 4px 0 0; color: var(--ink2); }

.m-sop-fold {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 16px;
}
.m-sop-fold summary { cursor: pointer; font-size: 13.5px; font-weight: 700; color: var(--ink2); }
.sop-list { margin-top: 12px; display: grid; gap: 8px; }
.sop-row {
  display: grid;
  grid-template-columns: 240px 1fr 220px;
  gap: 12px;
  padding: 8px 0;
  border-top: 1px solid var(--line);
  font-size: 13px;
}

.m-empty { padding: 48px; text-align: center; color: var(--mute); display: grid; gap: 10px; justify-items: center; }

/* 词典 */
.term-groups { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
.term-groups button {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--panel);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink2);
}
.term-groups button.on { background: var(--acc); border-color: var(--acc); color: #fff; }
.terms-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; }
.t-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  scroll-margin-top: 24px;
}
.t-card.hot { border-color: var(--acc); box-shadow: 0 0 0 2px var(--acc-soft); }
.tc-top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.tc-top b { font-size: 14.5px; color: var(--acc); }
.tc-top span { font-size: 11.5px; color: var(--mute); }
.t-card p { margin: 0; font-size: 13px; line-height: 1.6; color: var(--ink2); }

/* Wiki 目录 */
.wiki-list {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 4px 18px;
}
.w-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
}
.w-row:first-child { border-top: 0; }
.w-row b { font-size: 14px; color: var(--ink); }
.w-row p { margin: 2px 0 0; }
</style>
