<template>
  <div
    v-if="store.ui.tutorialDrawerOpen"
    class="drawer-backdrop"
    role="dialog"
    aria-modal="true"
    @click.self="closeDrawer"
  >
    <div class="wide-drawer" @click="toolsOpen = false">
      <!-- 单行聚焦顶部栏（告别双栏胶囊汤） -->
      <header class="wd-head">
        <div class="wd-title">
          <h2>外部客服视频教程</h2>
          <span class="wd-count">共 {{ shownNodes.length }} 节独立短片 · 点封面即从 00:00 播放</span>
        </div>

        <div class="wd-acts" @click.stop>
          <a
            v-if="data.employeePdfUrl"
            :href="data.employeePdfUrl"
            target="_blank"
            rel="noreferrer"
            class="btn sm pri"
          >
            员工操作手册 PDF ↗
          </a>

          <div class="wd-menu-wrap">
            <button
              type="button"
              class="btn sm"
              :class="{ soft: toolsOpen }"
              @click="toolsOpen = !toolsOpen"
            >
              ⋯ 台账工具
            </button>
            <div v-if="toolsOpen" class="wd-pop">
              <p class="pop-cap">{{ data.roleLabel || '外部客服视角' }} · {{ data.version }}</p>
              <a
                v-if="data.indexUrl"
                :href="data.indexUrl"
                target="_blank"
                rel="noreferrer"
                @click="toolsOpen = false"
              >
                钉钉 Wiki 节点总索引 ↗
              </a>
              <button type="button" @click="load(true); toolsOpen = false">刷新教程台账</button>
              <button type="button" @click="openManual">查看客服操作说明书 ›</button>
            </div>
          </div>

          <button type="button" class="btn sm" @click="closeDrawer">
            <Icon name="close" size="15" /> 关闭
          </button>
        </div>
      </header>

      <!-- 单行水平筛选导航 -->
      <nav class="wd-tabs" aria-label="客服教程分组">
        <button type="button" class="wt" :class="{ on: scopeTab === 'all' }" @click="scopeTab = 'all'">
          全部 <span>{{ nodes.length }}</span>
        </button>
        <button type="button" class="wt" :class="{ on: scopeTab === 'cs' }" @click="scopeTab = 'cs'">
          客服实操 <span>{{ nodes.filter((n) => n.scope !== 'shared').length }}</span>
        </button>
        <button type="button" class="wt" :class="{ on: scopeTab === 'shared' }" @click="scopeTab = 'shared'">
          共用开场 <span>{{ nodes.filter((n) => n.scope === 'shared').length }}</span>
        </button>
      </nav>

      <div class="wd-body">
        <div v-if="err" class="err-strip">{{ err }}</div>

        <!-- 选定播放条（按需出现） -->
        <section v-if="playingNode" class="play-stage">
          <header class="ps-head">
            <div>
              <span class="ps-tag">{{ playingNode.node_id }} · 00:00 起播</span>
              <h3>{{ playingNode.title }}</h3>
            </div>
            <div class="ps-acts">
              <a
                v-if="playingNode.video_wiki_url"
                :href="playingNode.video_wiki_url"
                target="_blank"
                rel="noreferrer"
                class="btn sm"
              >
                Wiki 原片 ↗
              </a>
              <button type="button" class="btn sm" @click="playingNode = null">收起视频</button>
            </div>
          </header>
          <video
            v-if="playingNode.local_video_url && !playErr"
            :key="playingNode.local_video_url"
            controls
            autoplay
            playsinline
            class="ps-video"
            :src="playingNode.local_video_url"
            @error="playErr = true"
          />
          <div v-else class="ps-miss">
            当前环境未挂载本地大体积视频，请点击右上角「Wiki 原片 ↗」从 00:00 播放字节校验版成片。
          </div>
        </section>

        <!-- 3 列 16:9 清晰封面卡片墙（去胶囊，高语义圆点 + 单主按钮） -->
        <div class="cs-card-wall">
          <article v-for="n in shownNodes" :key="n.node_id" class="cs-tut-card">
            <button
              type="button"
              class="ct-thumb"
              :aria-label="`播放 ${n.node_id} ${n.title}`"
              @click="startPlay(n)"
            >
              <img
                :src="thumbSrc(n.node_id)"
                :alt="n.title"
                @error="onThumbErr"
              />
              <span class="play-ring" aria-hidden="true">▶</span>
              <span class="dur-badge">{{ nodeDuration(n.node_id) }}</span>
            </button>

            <div class="ct-body">
              <div class="ct-meta">
                <span class="ct-id">{{ n.node_id }}</span>
                <span class="ct-stat">
                  <i class="dot" :class="n.review_status === '已人工复核' ? 'grn' : 'amb'" />
                  {{ n.review_status || n.coverage_status }}
                </span>
              </div>

              <h3 class="ct-title" @click="startPlay(n)">{{ n.title }}</h3>

              <div class="ct-foot">
                <button type="button" class="btn sm pri" @click="startPlay(n)">▶ 00:00 播放</button>
                <a
                  v-if="n.wiki_url"
                  :href="n.wiki_url"
                  target="_blank"
                  rel="noreferrer"
                  class="ct-link"
                >
                  图文子页 ↗
                </a>
                <button
                  v-if="n.help_keys?.length"
                  type="button"
                  class="ct-link"
                  @click="openHelpFromNode(n)"
                >
                  打开「？」
                </button>
              </div>

              <details class="ct-fold">
                <summary>协作提示、停手兜底与源码</summary>
                <div class="ct-fold-body">
                  <p v-if="n.codex_prompt_hint"><b>AI 交办：</b>{{ n.codex_prompt_hint }}</p>
                  <p v-if="n.manual_trigger"><b>停手兜底：</b>{{ n.manual_trigger }}</p>
                  <p class="ct-subline">负责：{{ n.owner }} · 版本：{{ n.applicable_version }}</p>
                  <div class="ct-sublinks">
                    <a v-if="n.source_url" :href="n.source_url" target="_blank" rel="noreferrer">可编辑源码包 ↗</a>
                    <a v-if="n.h5_url" :href="n.h5_url" target="_blank" rel="noreferrer">双视角 H5 ↗</a>
                    <a v-if="n.manual_fallback_doc" :href="n.manual_fallback_doc" target="_blank" rel="noreferrer">规则正文 ↗</a>
                  </div>
                </div>
              </details>
            </div>
          </article>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { store } from '../store.js';
import { TUTORIAL_DURATIONS } from '../../tutorialThumbs.js';
import Icon from './Icon.vue';

const nodes = ref([]);
const err = ref('');
const toolsOpen = ref(false);
const scopeTab = ref('all');
const playingNode = ref(null);
const playErr = ref(false);

const data = reactive({
  roleLabel: '',
  version: 'V6-20261124-merged-cs',
  indexUrl: '',
  employeePdfUrl: '',
});

const CS_HELP_MAP = {
  'CS-ONBOARD-01': 'learn',
  'CS-REALSHOT-01': 'chat',
  'CS-WARRANTY-02': 'autoship',
  'CS-REFUND-409-03': 'auto_refund',
  'CS-ESCALATE-05': 'collab_escalate',
  'CS-TAKEOVER-06': 'takeover_handoff',
  'CS-GUARD-KPI-04': 'kpi',
  'SALES-SHARED-00': 'chat',
};

const shownNodes = computed(() => {
  if (scopeTab.value === 'cs') return nodes.value.filter((n) => n.scope !== 'shared');
  if (scopeTab.value === 'shared') return nodes.value.filter((n) => n.scope === 'shared');
  return nodes.value;
});

function resolveQueryActor() {
  if (store.actorId === 'supervisor') return 'admin';
  if (store.actorId === 'internal_chen') return 'chenxm';
  if (store.actorId === 'newbie') return 'cs_newbie';
  return 'outsource_lu';
}

const thumbSrc = (nid) => `/img/tutorials/${encodeURIComponent(nid || 'CS-REALSHOT-01')}.jpg`;
const nodeDuration = (nid) => TUTORIAL_DURATIONS[nid] || '01:30';

function onThumbErr(e) {
  if (e?.target) e.target.style.display = 'none';
}

function startPlay(n) {
  playErr.value = false;
  playingNode.value = n;
}

function closeDrawer() {
  toolsOpen.value = false;
  playingNode.value = null;
  store.ui.tutorialDrawerOpen = false;
}

function openManual() {
  toolsOpen.value = false;
  store.ui.tutorialDrawerOpen = false;
  store.ui.manualDrawerOpen = true;
}

async function load(manual = false) {
  err.value = '';
  try {
    const r = await fetch(`/api/tutorials/ledger?actor=${encodeURIComponent(resolveQueryActor())}&scope=cs`);
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);
    nodes.value = d.nodes || [];
    data.roleLabel = d.roleLabel || '';
    data.version = d.version || data.version;
    data.indexUrl = d.indexUrl || '';
    data.employeePdfUrl = d.employeePdfUrl || '';
    if (manual) store.toast = '已刷新客服教程台账';
  } catch (e) {
    err.value = String(e.message || e);
  }
}

function openHelpFromNode(n) {
  store.ui.tutorialDrawerOpen = false;
  store.ui.helpKey = CS_HELP_MAP[n.node_id] || 'chat';
}

watch(
  () => [store.ui.tutorialDrawerOpen, store.actorId],
  ([open]) => {
    if (open) load(false);
    else {
      playingNode.value = null;
      toolsOpen.value = false;
    }
  },
);
</script>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  background: rgba(15, 23, 42, 0.5);
  display: grid;
  place-items: center;
  padding: 20px;
}
.wide-drawer {
  width: min(1160px, 95vw);
  max-height: 90vh;
  background: var(--panel);
  color: var(--ink);
  border-radius: 16px;
  border: 1px solid var(--line);
  box-shadow: var(--sh-pop);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  overflow: hidden;
}
.wd-head {
  padding: 14px 20px;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.wd-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
  white-space: nowrap;
}
.wd-title h2 {
  font-size: 18px;
  margin: 0;
}
.wd-count {
  font-size: 12.5px;
  color: var(--mute);
}
.wd-acts {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  flex-shrink: 0;
}
.wd-menu-wrap {
  position: relative;
}
.wd-pop {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  min-width: 240px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 11px;
  box-shadow: var(--sh-pop);
  padding: 8px;
  display: grid;
  gap: 4px;
}
.pop-cap {
  margin: 0 0 4px;
  padding: 4px 8px;
  font-size: 11.5px;
  color: var(--mute);
  border-bottom: 1px solid var(--line);
}
.wd-pop a,
.wd-pop button {
  text-align: left;
  padding: 7px 9px;
  border-radius: 7px;
  font-size: 12.5px;
  color: var(--ink);
}
.wd-pop a:hover,
.wd-pop button:hover {
  background: var(--soft);
}

.wd-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-bottom: 1px solid var(--line);
  background: var(--panel-alt, var(--soft));
}
.wt {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink2);
  background: var(--panel);
  border: 1px solid var(--line);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.wt span {
  font-size: 11.5px;
  color: var(--mute);
}
.wt.on {
  background: var(--pri);
  border-color: var(--pri);
  color: #fff;
}
.wt.on span {
  color: rgba(255, 255, 255, 0.85);
}

.wd-body {
  padding: 18px 20px 24px;
  overflow-y: auto;
  display: grid;
  gap: 16px;
  align-content: start;
}
.err-strip {
  padding: 9px 12px;
  border-radius: 9px;
  background: var(--red-soft);
  color: var(--red-ink);
  font-size: 12.5px;
}

.play-stage {
  background: var(--panel-alt, var(--soft));
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  display: grid;
  gap: 10px;
}
.ps-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ps-tag {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--pri);
}
.ps-head h3 {
  margin: 2px 0 0;
  font-size: 15px;
}
.ps-acts {
  display: flex;
  gap: 8px;
  align-items: center;
}
.ps-video {
  width: 100%;
  max-height: 360px;
  border-radius: 10px;
  background: #000;
}
.ps-miss {
  padding: 12px;
  border-radius: 9px;
  background: var(--amb-soft);
  color: var(--amb-ink);
  font-size: 12.5px;
}

.cs-card-wall {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.cs-tut-card {
  background: var(--panel-alt, var(--soft));
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.ct-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  width: 100%;
  background: linear-gradient(135deg, #1b2540, #0f172a);
  padding: 0;
  border: none;
  display: block;
}
.ct-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.play-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.78);
  color: #fff;
  font-size: 14px;
  display: grid;
  place-items: center;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
}
.dur-badge {
  position: absolute;
  right: 8px;
  bottom: 7px;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(11, 18, 32, 0.82);
  color: #f8fafc;
  font-size: 11px;
  font-weight: 600;
}

.ct-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}
.ct-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}
.ct-id {
  color: var(--mute);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.ct-stat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
  color: var(--ink2);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
}
.dot.grn { background: #16a34a; }
.dot.amb { background: #d97706; }
.ct-title {
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
  cursor: pointer;
}
.ct-foot {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ct-link {
  font-size: 12px;
  font-weight: 600;
  color: var(--pri);
}
.ct-link:hover {
  text-decoration: underline;
}
.ct-fold {
  border-top: 1px dashed var(--line);
  padding-top: 7px;
  font-size: 12px;
  color: var(--ink2);
}
.ct-fold summary {
  cursor: pointer;
  color: var(--mute);
  font-weight: 600;
}
.ct-fold-body {
  padding-top: 7px;
  display: grid;
  gap: 4px;
  line-height: 1.5;
}
.ct-fold-body p {
  margin: 0;
}
.ct-subline {
  color: var(--mute);
}
.ct-sublinks {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 3px;
}
.ct-sublinks a {
  color: var(--pri);
  font-weight: 600;
}
</style>
