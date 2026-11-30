<template>
  <div v-if="H" class="drawer-mask" role="dialog" aria-modal="true" @click.self="close">
    <aside class="drawer-panel">
      <header class="drawer-head">
        <div>
          <p class="hd-eyebrow">外包客服操作指南 · 零培训上岗</p>
          <h2>{{ H.title }}</h2>
        </div>
        <button type="button" class="btn sm" @click="close">
          <Icon name="close" size="15" /> 关闭
        </button>
      </header>

      <div class="drawer-body">
        <!-- 首屏置顶：本节点独立教程视频 + 员工操作手册 PDF + 专属 Wiki 子页 -->
        <section class="cs-top-media">
          <div class="cs-tm-bar">
            <div class="cs-tm-bar-l">
              <span class="lb-pin">置顶教程</span>
              <code>{{ activeNodeId }}</code>
              <span class="lb-dur">{{ nodeDuration(activeNodeId) }} · {{ activeTimecode }} 起播</span>
            </div>
            <span class="lb-stat">
              <i class="dot" :class="activeReviewStatus === '已人工复核' ? 'grn' : 'amb'" />
              {{ activeReviewStatus }}
            </span>
          </div>

          <div class="cs-media-main">
            <button
              type="button"
              class="cs-thumb"
              :class="{ noimg: thumbFailed }"
              :aria-label="`播放 ${activeNodeId} 独立短片`"
              @click="toggleInlinePlay"
            >
              <img
                v-if="!thumbFailed"
                :src="thumbSrc(activeNodeId)"
                :alt="ledgerNode?.title || H.title"
                @error="thumbFailed = true"
              />
              <span class="cs-play-ring" aria-hidden="true">{{ playingInline ? '⏸' : '▶' }}</span>
              <span class="cs-thumb-dur">{{ nodeDuration(activeNodeId) }}</span>
            </button>

            <div class="cs-media-info">
              <p class="cs-media-title">{{ ledgerNode?.title || H.title }}</p>
              <div class="cs-pri-acts">
                <button type="button" class="btn sm pri" @click="toggleInlinePlay">
                  {{ playingInline ? '收起播放器' : '▶ 播放本节点独立短片' }}
                </button>
                <a :href="pdfUrl" target="_blank" rel="noreferrer" class="btn sm cs-pdf-btn">
                  员工操作手册 PDF ↗
                </a>
              </div>
              <div class="cs-sub-links">
                <a v-if="activeWikiUrl" :href="activeWikiUrl" target="_blank" rel="noreferrer">专属 Wiki 子页 ↗</a>
                <span v-if="activeWikiUrl && activeVideoWikiUrl" class="sep">·</span>
                <a v-if="activeVideoWikiUrl" :href="activeVideoWikiUrl" target="_blank" rel="noreferrer">Wiki 独立成片（{{ activeTimecode }}）↗</a>
                <span class="sep">·</span>
                <button type="button" class="txt-link" @click="openTutorialLedger">客服教程台账 ›</button>
              </div>
            </div>
          </div>

          <div v-if="playingInline" class="cs-player">
            <video
              v-if="activeLocalVideoUrl && !videoErr"
              :key="activeLocalVideoUrl"
              controls
              autoplay
              playsinline
              :src="activeLocalVideoUrl"
              @error="videoErr = true"
            />
            <div v-else class="cs-vid-miss">
              <p>当前离线包未内嵌该大体积 MP4，请直接点击前往钉钉 Wiki 观看字节校验版成片（00:00 起播）：</p>
              <div style="display: flex; gap: 8px; flex-wrap: wrap">
                <a v-if="activeVideoWikiUrl" :href="activeVideoWikiUrl" target="_blank" rel="noreferrer" class="btn sm pri">打开 Wiki 独立成片（00:00）↗</a>
                <a v-if="activeWikiUrl" :href="activeWikiUrl" target="_blank" rel="noreferrer" class="btn sm">打开专属子页 ↗</a>
              </div>
            </div>
          </div>
        </section>

        <!-- 1. 职责与红线边界 -->
        <section class="sec">
          <h3>1. 职责与红线边界</h3>
          <dl class="kv-grid">
            <dt>什么时候用</dt>
            <dd>{{ H.when }}</dd>
            <dt>谁来做</dt>
            <dd><b>{{ H.who }}</b></dd>
            <dt>成功标准</dt>
            <dd style="color: var(--grn-ink); font-weight: 700">{{ H.success }}</dd>
            <dt>停止升级条件</dt>
            <dd style="color: var(--red-ink); font-weight: 700">{{ H.stop }}</dd>
          </dl>
        </section>

        <!-- 2. 按顺序操作 -->
        <section v-if="H.steps?.length" class="sec">
          <h3>2. 按顺序操作</h3>
          <ol class="step-ol">
            <li v-for="(s, i) in H.steps" :key="i">
              <span class="step-num">{{ i + 1 }}</span>
              <span>{{ s }}</span>
            </li>
          </ol>
        </section>

        <!-- 3. 系统防呆保护 -->
        <section v-if="H.guards?.length" class="sec">
          <h3>3. 系统防呆保护</h3>
          <div class="cs-guards">
            <div v-for="(g, idx) in H.guards" :key="idx" class="cs-guard-row">
              <div class="gr-top">
                <b>{{ g.pre }}</b>
                <span class="gr-owner">责任：{{ g.owner }}</span>
              </div>
              <p class="gr-desc">
                <b>系统拦截：</b>{{ g.block }}
                <span v-if="g.tip || g.recover">　<b>操作指引：</b>{{ g.tip || g.recover }}</span>
              </p>
            </div>
          </div>
        </section>

        <!-- 按需展开参考区 -->
        <details v-if="H.terms?.length" class="cs-fold">
          <summary>本页业务名词解释（{{ H.terms.length }} 项）</summary>
          <div class="cs-terms">
            <div v-for="t in H.terms" :key="t" class="cs-term-row">
              <b>{{ t }}</b>
              <span>{{ TERMS[t] }}</span>
            </div>
          </div>
        </details>

        <details class="cs-fold">
          <summary>关联考核指标、协作提示与制度子页</summary>
          <div class="cs-fold-body">
            <div v-if="H.kpi" class="info-box">
              <div><b>关联考核：</b>{{ H.kpi.metric }}（{{ H.kpi.formula }}）</div>
              <div class="muted-sm">样本范围：{{ H.kpi.sample }} ｜ 可见权限：{{ H.kpi.viewer }}</div>
            </div>
            <div v-if="ledgerNode" class="info-box">
              <div v-if="ledgerNode.skill_name"><b>关联工具：</b><code>{{ ledgerNode.skill_name }}</code>（{{ ledgerNode.skill_status }}）</div>
              <div v-if="ledgerNode.codex_prompt_hint"><b>协作提示：</b>{{ ledgerNode.codex_prompt_hint }}</div>
              <div v-if="ledgerNode.manual_trigger"><b>停手兜底：</b>{{ ledgerNode.manual_trigger }}</div>
            </div>
            <div class="wk-acts">
              <a v-if="activeSourceUrl" :href="activeSourceUrl" target="_blank" rel="noreferrer" class="btn sm">可编辑源码包 (.tar.gz) ↗</a>
              <template v-if="H.wiki?.length">
                <a
                  v-for="wk in H.wiki"
                  :key="wk"
                  :href="WIKI_LINKS[wk]?.u"
                  target="_blank"
                  rel="noreferrer"
                  class="btn sm"
                >
                  {{ WIKI_LINKS[wk]?.t }} ↗
                </a>
              </template>
            </div>
          </div>
        </details>
      </div>

      <footer class="drawer-foot">
        <button type="button" class="btn sm pri" @click="startTour">开启页面导览</button>
        <button type="button" class="btn sm" @click="goManual">职责红线总表</button>
        <button type="button" class="btn sm" @click="resetPractice">重置新手练习</button>
      </footer>
    </aside>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { store, resetPracticeForCurrentActor } from '../store.js';
import { HELP, TERMS, WIKI_LINKS } from '../data/helpAndRules.js';
import { TUTORIAL_DURATIONS } from '../../tutorialThumbs.js';
import Icon from './Icon.vue';

const ledgerNode = ref(null);
const playingInline = ref(false);
const videoErr = ref(false);
const thumbFailed = ref(false);

const H = computed(() => (store.ui.helpKey ? HELP[store.ui.helpKey] || HELP.chat : null));
const activeNodeId = computed(() => ledgerNode.value?.node_id || H.value?.nodeId || 'CS-REALSHOT-01');
const activeTimecode = computed(() => ledgerNode.value?.timecode || H.value?.timecode || '00:00');
const activeReviewStatus = computed(() => ledgerNode.value?.review_status || H.value?.reviewStatus || '待人工复核');
const activeWikiUrl = computed(() => ledgerNode.value?.wiki_url || H.value?.wikiUrl || '');
const activeVideoWikiUrl = computed(() => ledgerNode.value?.video_wiki_url || H.value?.video || '');
const activeLocalVideoUrl = computed(() => ledgerNode.value?.local_video_url || H.value?.localVideoUrl || '');
const activeSourceUrl = computed(() => ledgerNode.value?.source_url || H.value?.sourceUrl || '');
const pdfUrl = computed(() => ledgerNode.value?.pdf_url || `/pdfs/nodes/${activeNodeId.value}.pdf`);

const thumbSrc = (nid) => `/img/tutorials/${encodeURIComponent(nid || 'CS-REALSHOT-01')}.jpg`;
const nodeDuration = (nid) => TUTORIAL_DURATIONS[nid] || '01:30';

function resolveQueryActor() {
  if (store.actorId === 'supervisor') return 'admin';
  if (store.actorId === 'internal_chen') return 'chenxm';
  if (store.actorId === 'newbie') return 'cs_newbie';
  return 'outsource_lu';
}

watch(
  () => store.ui.helpKey,
  async (key) => {
    ledgerNode.value = null;
    playingInline.value = false;
    videoErr.value = false;
    thumbFailed.value = false;
    if (!key) return;
    try {
      const r = await fetch(`/api/tutorials/by-help/${encodeURIComponent(key)}?actor=${encodeURIComponent(resolveQueryActor())}`);
      const d = await r.json();
      if (r.ok && d.ok) ledgerNode.value = d.node;
    } catch { /* 静默回退 */ }
  },
  { immediate: true },
);

function toggleInlinePlay() {
  videoErr.value = false;
  playingInline.value = !playingInline.value;
}
function close() {
  store.ui.helpKey = null;
}
function startTour() {
  close();
  store.ui.route = 'chat';
  store.ui.tourStep = 0;
}
function goManual() {
  close();
  store.ui.manualDrawerOpen = true;
}
function openTutorialLedger() {
  close();
  store.ui.tutorialDrawerOpen = true;
}
async function resetPractice() {
  await resetPracticeForCurrentActor();
  close();
}
</script>

<style scoped>
.drawer-mask { position: fixed; inset: 0; z-index: 100; background: rgba(15, 23, 42, 0.55); display: flex; justify-content: flex-end; backdrop-filter: blur(2px); }
.drawer-panel { width: min(580px, 100%); height: 100%; background: var(--panel); border-left: 1px solid var(--line); box-shadow: var(--sh-pop); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
.drawer-head { padding: 16px 22px 12px; border-bottom: 1px solid var(--line); display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.hd-eyebrow { margin: 0 0 2px; font-size: 11.5px; color: var(--mute); font-weight: 600; }
.drawer-head h2 { font-size: 19px; line-height: 1.3; margin: 0; }
.drawer-body { overflow-y: auto; padding: 16px 22px 24px; display: grid; gap: 16px; align-content: start; }

.cs-top-media { background: var(--panel-alt, var(--soft)); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; display: grid; gap: 10px; }
.cs-tm-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.cs-tm-bar-l { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
.lb-pin { font-weight: 700; color: var(--acc); }
.cs-tm-bar-l code { font-size: 12px; font-weight: 700; background: var(--panel); border: 1px solid var(--line); padding: 1px 6px; border-radius: 6px; }
.lb-dur { color: var(--mute); font-variant-numeric: tabular-nums; }
.lb-stat { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: var(--ink2); }

.cs-media-main { display: grid; grid-template-columns: 176px 1fr; gap: 12px; align-items: center; }
.cs-thumb { position: relative; aspect-ratio: 16 / 9; border-radius: 9px; overflow: hidden; border: 1px solid var(--line); background: #0f172a; padding: 0; display: block; width: 100%; }
.cs-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cs-thumb.noimg { background: linear-gradient(135deg, #1b2540, #0f172a); }
.cs-play-ring { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 32px; height: 32px; border-radius: 50%; background: rgba(15, 23, 42, .78); color: #fff; font-size: 12px; display: grid; place-items: center; border: 1.5px solid rgba(255, 255, 255, .82); }
.cs-thumb-dur { position: absolute; right: 6px; bottom: 5px; padding: 1px 5px; border-radius: 4px; background: rgba(11, 18, 32, .82); color: #f8fafc; font-size: 11px; font-weight: 600; }

.cs-media-info { min-width: 0; display: grid; gap: 8px; }
.cs-media-title { margin: 0; font-size: 13.5px; font-weight: 700; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.cs-pri-acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.cs-pdf-btn { background: var(--panel); border: 1px solid var(--acc); color: var(--acc); font-weight: 700; }
.cs-sub-links { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; color: var(--mute); }
.cs-sub-links a, .txt-link { color: var(--acc); font-size: 12px; font-weight: 600; padding: 0; }
.cs-sub-links a:hover, .txt-link:hover { text-decoration: underline; }
.cs-sub-links .sep { color: var(--line); }

.cs-player video { width: 100%; max-height: 240px; border-radius: 10px; background: #000; display: block; }
.cs-vid-miss { background: var(--amb-soft); color: var(--amb-ink); border-radius: 10px; padding: 10px 12px; font-size: 12.5px; line-height: 1.5; display: grid; gap: 8px; }
.cs-vid-miss p { margin: 0; }

.sec h3 { font-size: 14px; font-weight: 700; margin: 0 0 8px; }
.kv-grid { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--panel-alt, var(--soft)); border: 1px solid var(--line); display: grid; grid-template-columns: 92px 1fr; gap: 7px 10px; font-size: 13px; line-height: 1.5; }
.kv-grid dt { color: var(--mute); font-weight: 600; }
.kv-grid dd { margin: 0; }

.step-ol { margin: 0; padding: 10px 14px; list-style: none; border-radius: 12px; background: var(--panel-alt, var(--soft)); border: 1px solid var(--line); display: grid; gap: 9px; font-size: 13px; line-height: 1.5; }
.step-ol li { display: grid; grid-template-columns: 20px 1fr; gap: 10px; align-items: start; }
.step-num { width: 20px; height: 20px; border-radius: 50%; background: var(--acc-soft); color: var(--acc); font-size: 11.5px; font-weight: 800; display: grid; place-items: center; margin-top: 2px; }

.cs-guards { border: 1px solid var(--line); border-radius: 12px; background: var(--panel-alt, var(--soft)); overflow: hidden; }
.cs-guard-row { padding: 10px 14px; border-top: 1px solid var(--line); display: grid; gap: 4px; }
.cs-guard-row:first-child { border-top: 0; }
.gr-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.gr-top b { font-size: 13px; }
.gr-owner { font-size: 11.5px; color: var(--mute); }
.gr-desc { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--ink2); }
.gr-desc b { color: var(--mute); font-weight: 600; }

.cs-fold { border: 1px solid var(--line); border-radius: 12px; background: var(--panel); padding: 10px 14px; }
.cs-fold summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--ink2); list-style: none; display: flex; justify-content: space-between; align-items: center; }
.cs-fold summary::after { content: '展开 ›'; font-size: 12px; font-weight: 600; color: var(--acc); }
.cs-fold[open] summary::after { content: '收起 ⌄'; }
.cs-terms { margin-top: 10px; border-top: 1px solid var(--line); }
.cs-term-row { display: grid; grid-template-columns: 92px 1fr; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line); font-size: 12.5px; line-height: 1.5; }
.cs-term-row:first-child { border-top: 0; }
.cs-term-row b { color: var(--acc); }
.cs-fold-body { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); display: grid; gap: 10px; }
.info-box { background: var(--panel-alt, var(--soft)); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font-size: 12.5px; line-height: 1.5; display: grid; gap: 4px; }
.muted-sm { color: var(--mute); font-size: 12px; }
.wk-acts { display: flex; gap: 8px; flex-wrap: wrap; }

.drawer-foot { padding: 12px 22px; border-top: 1px solid var(--line); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
@media (max-width: 560px) {
  .cs-media-main { grid-template-columns: 1fr; }
}
</style>
