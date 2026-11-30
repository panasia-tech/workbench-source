<template>
  <Teleport to="body">
    <!-- 双模式引导中心弹窗（仅用户手动点击「🎓 新手教程」时弹出，绝不首次打开自动弹出） -->
    <n-modal
      :show="show && !spotlightActive"
      preset="card"
      title="🎓 采购工作台 · 新手教程与防踩坑闯关"
      :style="{ width: 'min(780px, 94vw)' }"
      :bordered="false"
      segmented
      data-testid="newbie-hub-modal"
      @update:show="onModalUpdateShow"
    >
      <div class="flex flex-col gap-3">
        <n-tabs v-model:value="mode" type="segment" animated>
          <n-tab-pane name="spotlight" tab="🔭 01 · 真实 UI 聚光灯导览">
            <div class="pt-3 flex flex-col gap-3">
              <n-alert type="info" :bordered="false">
                手把手聚光亮出界面 4 个核心干活区域：菜单栏、经营看板、今日订单表、「？」教程短片，一边看真实界面一边学！
              </n-alert>
              <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
                <div
                  v-for="(s, idx) in SPOTLIGHT_STEPS"
                  :key="s.id"
                  class="p-3 rounded border flex flex-col gap-1"
                  style="border-color: var(--n-border-color)"
                >
                  <div class="text-xs font-bold">{{ idx + 1 }}. {{ s.title }}</div>
                  <div class="text-xs opacity-75 leading-relaxed">{{ s.text }}</div>
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-1">
                <n-button size="small" @click="closeHub">先去干活</n-button>
                <n-button size="small" type="primary" data-testid="start-spotlight-btn" @click="startSpotlight">
                  🔭 开始真实 UI 聚光灯导览
                </n-button>
              </div>
            </div>
          </n-tab-pane>

          <n-tab-pane name="candy" tab="🍬 19 · 晴空糖果 3 心限时快答">
            <div class="candy-world mt-2" :class="isDark ? 'candy-world--dark' : 'candy-world--light'">
              <canvas ref="candyCanvasRef" class="candy-canvas" />

              <div class="candy-card">
                <div class="candy-hud">
                  <span class="candy-hearts" data-testid="candy-hearts">
                    <span v-for="i in 3" :key="i" class="candy-heart">{{ i <= hearts ? '❤️' : '🖤' }}</span>
                  </span>
                  <span class="candy-progress">
                    {{ quizDone ? '已全部通关' : `第 ${quizIdx + 1} / ${QUIZ_QUESTIONS.length} 关` }}
                  </span>
                  <span
                    class="candy-timer"
                    :class="{ 'candy-timer--urgent': !quizDone && timeLeft <= 5 }"
                    data-testid="candy-timer"
                  >
                    {{ quizDone ? '✔ 完成' : `${timeLeft}s` }}
                  </span>
                </div>

                <template v-if="!quizDone && currentQuestion">
                  <div class="candy-question">{{ currentQuestion.q }}</div>
                  <div class="candy-options">
                    <button
                      v-for="(opt, idx) in currentQuestion.options"
                      :key="idx"
                      type="button"
                      class="candy-opt-btn"
                      :data-testid="`candy-opt-${idx}`"
                      :data-correct="opt.ok ? '1' : '0'"
                      @click="answerQuiz(opt)"
                    >
                      {{ opt.label }}
                    </button>
                  </div>
                  <div v-if="quizFeedback" class="candy-feedback" :class="quizFeedbackOk ? 'ok' : 'err'">
                    {{ quizFeedback }}
                  </div>
                </template>

                <template v-else>
                  <div class="candy-question text-center">
                    🎉 {{ QUIZ_QUESTIONS.length }} 关采购铁律限时快答全过！
                  </div>
                  <div class="text-xs text-center opacity-75 mb-3">
                    你已牢记：只慢不快防风控、不破上限 C、整单退对公、严禁乱发底价/加微信/点小二介入！
                  </div>
                  <div class="flex justify-center gap-2">
                    <n-button size="small" secondary @click="resetQuiz">↻ 再闯一次</n-button>
                    <n-button size="small" type="primary" @click="closeHub">🚀 去正常采购干活</n-button>
                  </div>
                </template>
              </div>
            </div>
          </n-tab-pane>
        </n-tabs>
      </div>
    </n-modal>

    <!-- 真实 UI SVG 遮罩镂空聚光灯浮层 -->
    <div v-if="spotlightActive && activeSpotStep" class="spot-root" data-testid="spotlight-overlay">
      <svg class="spot-mask" :viewBox="`0 0 ${vw} ${vh}`" preserveAspectRatio="none">
        <defs>
          <mask :id="maskId">
            <rect x="0" y="0" :width="vw" :height="vh" fill="white" />
            <rect
              v-if="spotRect.w > 0"
              :x="spotRect.x"
              :y="spotRect.y"
              :width="spotRect.w"
              :height="spotRect.h"
              rx="10"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          :width="vw"
          :height="vh"
          fill="rgba(5, 8, 20, 0.72)"
          :mask="`url(#${maskId})`"
        />
      </svg>

      <div
        v-if="spotRect.w > 0"
        class="spot-ring"
        :style="{
          left: `${spotRect.x}px`,
          top: `${spotRect.y}px`,
          width: `${spotRect.w}px`,
          height: `${spotRect.h}px`
        }"
      />

      <n-card
        size="small"
        :bordered="true"
        class="spot-popover"
        :style="popoverStyle"
      >
        <div class="flex items-center justify-between gap-2 mb-2">
          <n-tag size="small" type="warning" :bordered="false">
            🔭 UI 聚光灯 第 {{ spotIdx + 1 }} / {{ SPOTLIGHT_STEPS.length }} 站
          </n-tag>
          <n-button size="tiny" tertiary @click="endSpotlight">关闭导览</n-button>
        </div>
        <div class="font-bold text-sm mb-1">{{ activeSpotStep.title }}</div>
        <div class="text-xs opacity-85 leading-relaxed mb-3">{{ activeSpotStep.text }}</div>
        <div class="flex items-center justify-between gap-2">
          <n-button size="small" :disabled="spotIdx === 0" @click="stepSpotlight(-1)">上一步</n-button>
          <n-space size="small">
            <n-button size="small" secondary @click="switchToCandy">🍬 试试糖果快答</n-button>
            <n-button
              v-if="spotIdx < SPOTLIGHT_STEPS.length - 1"
              size="small"
              type="primary"
              data-testid="spotlight-next-btn"
              @click="stepSpotlight(1)"
            >
              下一步 →
            </n-button>
            <n-button v-else size="small" type="primary" @click="endSpotlight">✓ 完成导览</n-button>
          </n-space>
        </div>
      </n-card>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NModal, NSpace, NTabPane, NTabs, NTag } from 'naive-ui'
import { useAppTheme } from '@/composables/useAppTheme.js'

const props = defineProps({
  show: { type: Boolean, default: false }
})
const emit = defineEmits(['update:show'])

const route = useRoute()
const router = useRouter()
const { isDark } = useAppTheme()

const mode = ref('spotlight')
const spotlightActive = ref(false)
const spotIdx = ref(0)
const spotRect = ref({ x: 0, y: 0, w: 0, h: 0 })
const vw = ref(typeof window !== 'undefined' ? window.innerWidth : 1440)
const vh = ref(typeof window !== 'undefined' ? window.innerHeight : 900)
const maskId = `spot-mask-${Math.random().toString(36).slice(2, 8)}`

const SPOTLIGHT_STEPS = [
  {
    id: 'nav',
    selectors: ['.app-sider-menu', '.app-top-menu'],
    title: '全部业务导航菜单',
    text: '左侧/顶部菜单直接摆出采购与咸鱼外卖所有核心模块：找货点「捡漏命中池」，买货与验机点「采购订单」，盯高危号点「5%红标 & 1+3专窗」。'
  },
  {
    id: 'kpi',
    selectors: ['[data-tour="home-kpis"]', '.notification-card'],
    title: 'KPI 经营概览卡',
    text: '一眼看清今天买了几笔、有几单需要到货二议、闲鱼监控命中多少条货源，点卡片直接进入对应待办页面。'
  },
  {
    id: 'queue',
    selectors: ['[data-testid="home-main-queue"]', '.n-data-table'],
    title: '今日采购订单队列',
    text: '待买的机子与到货待跟进订单全在这里排队，点每一行最右侧「点开接着做」就能按 3 步买前、4 步二议顺畅推进。'
  },
  {
    id: 'help',
    selectors: ['[data-testid="btn-home-help"]', '.shell-action-btn[title*="帮助"]'],
    title: '「？」帮助抽屉与 16:9 短片',
    text: '任何一步忘了怎么做，随时点身边的「？」或「▶ 本步短片」，就能打开本节点操作图解和 00:00 起播的视频教程！'
  }
]

const QUIZ_QUESTIONS = [
  {
    q: '闲鱼监控账号只有 1~2 个可用号时，轮询间隔该怎么设？',
    options: [
      { label: 'A. 严格遵守防风控围栏：只可设慢、不可设快（1 号至少 30 秒）', ok: true },
      { label: 'B. 直接设成 1 秒狂刷扫货，抢到就算赚', ok: false }
    ]
  },
  {
    q: '遇到《四维行情参考表》的最高上限 C 时，下单怎么把握？',
    options: [
      { label: 'A. 感觉机器成色不错就能加价突破上限 C 买单', ok: false },
      { label: 'B. 绝不突破行情上限 C，超限宁可放过不买贵亏本', ok: true }
    ]
  },
  {
    q: '商品到货验出暗伤做二次议价后，哪种结算方式最保护账号？',
    options: [
      { label: 'A. 谈妥折让走整单退关单 + 次日 10 点对公转账，保住 5% 红线', ok: true },
      { label: 'B. 原地硬扯部分退款，不给退就骂卖家', ok: false }
    ]
  },
  {
    q: '普通采购员与闲鱼卖家聊价时，哪种做法才是安全合规的？',
    options: [
      { label: 'A. 发公司底价/提成、导流微信号，或轻易申请小二介入/小法庭', ok: false },
      { label: 'B. 冻存 10 图快照，礼貌请卖家在闲鱼后台改价后再付款', ok: true }
    ]
  }
]

const hearts = ref(3)
const quizIdx = ref(0)
const timeLeft = ref(15)
const quizDone = ref(false)
const quizFeedback = ref('')
const quizFeedbackOk = ref(true)
let quizTimer = null

const candyCanvasRef = ref(null)
let particleRaf = null
let particles = []

const activeSpotStep = computed(() => SPOTLIGHT_STEPS[spotIdx.value] || SPOTLIGHT_STEPS[0])
const currentQuestion = computed(() => QUIZ_QUESTIONS[quizIdx.value] || null)

const popoverStyle = computed(() => {
  const r = spotRect.value
  const cardW = 380
  let left = r.x + r.w + 18
  let top = Math.max(20, Math.min(vh.value - 240, r.y))
  if (left + cardW > vw.value - 16) {
    left = Math.max(16, r.x - cardW - 18)
  }
  if (r.w > vw.value * 0.65 || r.w === 0) {
    left = Math.max(16, Math.round((vw.value - cardW) / 2))
    top = r.y > vh.value * 0.45 ? Math.max(20, r.y - 210) : Math.min(vh.value - 230, r.y + r.h + 16)
  }
  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${cardW}px`
  }
})

function onModalUpdateShow(val) {
  if (!val) closeHub()
}

function closeHub() {
  spotlightActive.value = false
  stopCandyEngine()
  emit('update:show', false)
}

function resolveSpotElement(step) {
  if (typeof document === 'undefined' || !step) return null
  for (const sel of step.selectors) {
    const candidates = [...document.querySelectorAll(sel)]
    const vis = candidates.find((el) => {
      const rect = el.getBoundingClientRect()
      return rect.width > 4 && rect.height > 4
    })
    if (vis) return vis
  }
  return null
}

function measureSpot() {
  if (typeof window === 'undefined' || !spotlightActive.value) return
  vw.value = window.innerWidth
  vh.value = window.innerHeight
  const el = resolveSpotElement(activeSpotStep.value)
  if (!el) {
    spotRect.value = { x: Math.round(vw.value / 2 - 140), y: 120, w: 280, h: 90 }
    return
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  const r = el.getBoundingClientRect()
  const pad = 6
  spotRect.value = {
    x: Math.max(4, Math.round(r.left - pad)),
    y: Math.max(4, Math.round(r.top - pad)),
    w: Math.min(vw.value - 8, Math.round(r.width + pad * 2)),
    h: Math.min(vh.value - 8, Math.round(r.height + pad * 2))
  }
}

async function startSpotlight() {
  if (route.path !== '/procurement/home') {
    await router.push('/procurement/home')
    await new Promise((r) => setTimeout(r, 260))
  }
  spotIdx.value = 0
  spotlightActive.value = true
  await nextTick()
  setTimeout(measureSpot, 80)
}

function stepSpotlight(delta) {
  const next = spotIdx.value + delta
  if (next >= 0 && next < SPOTLIGHT_STEPS.length) {
    spotIdx.value = next
    nextTick().then(() => setTimeout(measureSpot, 80))
  }
}

function endSpotlight() {
  spotlightActive.value = false
  emit('update:show', false)
}

function switchToCandy() {
  spotlightActive.value = false
  mode.value = 'candy'
}

function spawnParticles(burstCount = 0, bx = 300, by = 140) {
  const colors = ['#22c55e', '#38bdf8', '#facc15', '#fb7185', '#a855f7']
  if (burstCount > 0) {
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 2 + Math.random() * 5.5
      particles.push({
        x: bx,
        y: by,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.5,
        r: 3 + Math.random() * 4,
        c: colors[i % colors.length],
        life: 1,
        burst: true
      })
    }
    return
  }
  const c = candyCanvasRef.value
  const w = c?.width || 680
  const h = c?.height || 300
  particles = Array.from({ length: 30 }, (_, i) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.9,
    vy: -0.4 - Math.random() * 0.8,
    r: 3 + Math.random() * 5,
    c: colors[i % colors.length],
    life: 1,
    burst: false
  }))
}

function runCandyLoop() {
  const c = candyCanvasRef.value
  if (!c) return
  const rect = c.getBoundingClientRect()
  if (rect.width > 0 && (c.width !== Math.round(rect.width) || c.height !== Math.round(rect.height))) {
    c.width = Math.round(rect.width)
    c.height = Math.round(rect.height)
  }
  const ctx = c.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, c.width, c.height)
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.x += p.vx
    p.y += p.vy
    if (p.burst) {
      p.vy += 0.14
      p.life -= 0.022
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
    } else {
      if (p.y < -12) {
        p.y = c.height + 10
        p.x = Math.random() * c.width
      }
      if (p.x < -12) p.x = c.width + 10
      if (p.x > c.width + 12) p.x = -10
    }
    ctx.globalAlpha = p.burst ? Math.max(0, p.life) : 0.45
    ctx.fillStyle = p.c
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  particleRaf = requestAnimationFrame(runCandyLoop)
}

function stopCandyEngine() {
  if (quizTimer) {
    clearInterval(quizTimer)
    quizTimer = null
  }
  if (particleRaf) {
    cancelAnimationFrame(particleRaf)
    particleRaf = null
  }
}

function resetQuiz() {
  hearts.value = 3
  quizIdx.value = 0
  timeLeft.value = 15
  quizDone.value = false
  quizFeedback.value = ''
  quizFeedbackOk.value = true
}

function startCandyEngine() {
  stopCandyEngine()
  resetQuiz()
  nextTick().then(() => {
    spawnParticles(0)
    runCandyLoop()
  })
  quizTimer = setInterval(() => {
    if (!props.show || mode.value !== 'candy' || quizDone.value) return
    timeLeft.value -= 1
    if (timeLeft.value <= 0) {
      deductHeart('⏰ 本题 15 秒超时啦，重选一次防踩坑选项！')
      timeLeft.value = 15
    }
  }, 1000)
}

function deductHeart(msg) {
  hearts.value -= 1
  quizFeedbackOk.value = false
  if (hearts.value <= 0) {
    hearts.value = 3
    quizIdx.value = 0
    timeLeft.value = 15
    quizFeedback.value = '💔 3 颗红心用完，已为你回满红心从第 1 题再冲一次！'
  } else {
    quizFeedback.value = msg
  }
}

function answerQuiz(opt) {
  const c = candyCanvasRef.value
  const cx = (c?.width || 600) / 2
  const cy = (c?.height || 260) / 2
  if (opt.ok) {
    quizFeedbackOk.value = true
    quizFeedback.value = '🎉 答对了！+1 步稳稳通关！'
    spawnParticles(28, cx, cy)
    if (quizIdx.value + 1 >= QUIZ_QUESTIONS.length) {
      quizDone.value = true
      spawnParticles(65, cx, cy * 0.7)
    } else {
      quizIdx.value += 1
      timeLeft.value = 15
    }
  } else {
    deductHeart('❌ 这条容易踩红线被风控或亏钱，扣 1 颗心再试一次！')
  }
}

watch(
  () => [props.show, mode.value, spotlightActive.value],
  ([open, curMode, spot]) => {
    if (open && curMode === 'candy' && !spot) {
      startCandyEngine()
    } else {
      stopCandyEngine()
    }
  }
)

if (typeof window !== 'undefined') {
  window.addEventListener('resize', measureSpot)
}

onUnmounted(() => {
  stopCandyEngine()
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', measureSpot)
  }
})
</script>

<style scoped>
.candy-world {
  position: relative;
  border-radius: 18px;
  padding: 20px;
  min-height: 290px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 2px solid rgba(56, 189, 248, 0.45);
}
.candy-world--dark {
  background: linear-gradient(155deg, rgba(14, 116, 144, 0.35), rgba(30, 27, 75, 0.72));
}
.candy-world--light {
  background: linear-gradient(155deg, #e0f2fe, #fef9c3);
}
.candy-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.candy-card {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 660px;
  border-radius: 18px;
  padding: 18px 22px;
  border: 2px solid #38bdf8;
  box-shadow: 0 10px 0 rgba(56, 189, 248, 0.45), 0 18px 36px rgba(0, 0, 0, 0.18);
}
.candy-world--dark .candy-card {
  background: rgba(15, 23, 42, 0.94);
  color: #f8fafc;
  border-color: rgba(56, 189, 248, 0.7);
  box-shadow: 0 10px 0 rgba(14, 165, 233, 0.35), 0 18px 36px rgba(0, 0, 0, 0.45);
}
.candy-world--light .candy-card {
  background: #ffffff;
  color: #0f172a;
  border-color: #38bdf8;
}
.candy-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  gap: 8px;
}
.candy-hearts {
  display: inline-flex;
  gap: 4px;
  font-size: 18px;
}
.candy-progress {
  font-size: 13px;
  font-weight: 800;
  color: #0284c7;
}
.candy-world--dark .candy-progress {
  color: #38bdf8;
}
.candy-timer {
  padding: 3px 12px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.25);
  color: #d97706;
  font-size: 13px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}
.candy-world--dark .candy-timer {
  color: #fbbf24;
}
.candy-timer--urgent {
  background: rgba(244, 63, 94, 0.22);
  color: #e11d48;
}
.candy-question {
  font-size: 16px;
  font-weight: 800;
  margin-bottom: 14px;
  line-height: 1.5;
}
.candy-world--dark .candy-question {
  color: #f8fafc;
}
.candy-world--light .candy-question {
  color: #0f172a;
}
.candy-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.candy-opt-btn {
  width: 100%;
  text-align: left;
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.15s;
}
.candy-world--dark .candy-opt-btn {
  background: rgba(30, 41, 59, 0.92);
  color: #f1f5f9;
  border: 2px solid rgba(148, 163, 184, 0.38);
  box-shadow: 0 4px 0 rgba(15, 23, 42, 0.65);
}
.candy-world--light .candy-opt-btn {
  background: #f8fafc;
  color: #0f172a;
  border: 2px solid #cbd5e1;
  box-shadow: 0 4px 0 rgba(148, 163, 184, 0.35);
}
.candy-opt-btn:hover {
  border-color: #38bdf8;
  transform: translateY(-1px);
}
.candy-opt-btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 rgba(148, 163, 184, 0.35);
}
.candy-feedback {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 700;
}
.candy-feedback.ok {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
}
.candy-world--dark .candy-feedback.ok {
  color: #4ade80;
}
.candy-feedback.err {
  background: rgba(244, 63, 94, 0.14);
  color: #e11d48;
}
.candy-world--dark .candy-feedback.err {
  color: #fb7185;
}

.spot-root {
  position: fixed;
  inset: 0;
  z-index: 2800;
  pointer-events: none;
}
.spot-mask {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: auto;
}
.spot-ring {
  position: fixed;
  border-radius: 10px;
  border: 2px solid #f0a020;
  box-shadow: 0 0 0 4px rgba(240, 160, 32, 0.28), 0 0 28px rgba(240, 160, 32, 0.45);
  transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}
.spot-popover {
  position: fixed;
  z-index: 2802;
  max-width: calc(100vw - 32px);
  pointer-events: auto;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
  border: 2px solid var(--theme-primary-color, #f0a020);
}
</style>
