<template>
  <Teleport to="body">
    <div v-if="open" class="nbv-root" role="dialog" aria-modal="true" aria-label="新手引导中心">
      <!-- 模式 1：01 号真实 UI 聚光灯导览 -->
      <template v-if="tab === 'tour'">
        <svg class="nbv-svg" width="100%" height="100%" @click="close">
          <defs>
            <mask :id="maskId">
              <rect width="100%" height="100%" fill="white" />
              <rect :x="rect.x" :y="rect.y" :width="rect.w" :height="rect.h" rx="14" fill="black" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="rgba(15, 23, 42, 0.66)" :mask="`url(#${maskId})`" />
        </svg>
        <div class="nbv-reticle" :style="{ left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' }"></div>
        <div class="nbv-pop" :style="{ left: popPos.x + 'px', top: popPos.y + 'px' }">
          <div class="nbv-head">
            <div class="nbv-mode-tabs">
              <button type="button" class="nbv-mtab on">🔦 界面导览 ({{ tourIdx + 1 }}/{{ steps.length }})</button>
              <button type="button" class="nbv-mtab" @click="switchToQuiz">🍬 糖果 3 心快答</button>
            </div>
            <button type="button" class="nbv-x" aria-label="关闭新手教程" @click="close">✕</button>
          </div>
          <h4>{{ steps[tourIdx].title }}</h4>
          <p>{{ steps[tourIdx].desc }}</p>
          <div class="nbv-dots">
            <i v-for="(_, di) in steps" :key="di" :class="{ on: di === tourIdx, done: di < tourIdx }" @click="tourIdx = di"></i>
          </div>
          <div class="nbv-foot">
            <button type="button" class="nbv-btn ghost" @click="switchToQuiz">去玩 3 心快答 →</button>
            <div class="nbv-act">
              <button v-if="tourIdx > 0" type="button" class="nbv-btn ghost" @click="prevTour">上一步</button>
              <button type="button" class="nbv-btn pri" @click="nextTour">
                {{ tourIdx < steps.length - 1 ? '下一步 →' : '完成导览 ✔' }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- 模式 2：19 号晴空糖果 3 心限时快答 -->
      <div v-else class="nbv-candy" @click.self="close">
        <canvas ref="candyCanvas" class="nbv-canvas"></canvas>
        <div class="nbv-card">
          <div class="nbv-head">
            <div class="nbv-act">
              <span class="nbv-hearts" aria-label="剩余红心">{{ '❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(Math.max(0, 3 - hearts)) }}</span>
              <span class="nbv-badge">{{ quizIdx < questions.length ? `第 ${quizIdx + 1} / ${questions.length} 关` : '✔ 全部通关' }}</span>
            </div>
            <div class="nbv-act">
              <span class="nbv-timer" :class="{ urgent: timeLeft <= 5 }">⏱ {{ timeLeft }}s</span>
              <button type="button" class="nbv-btn ghost" @click="tab = 'tour'">🔦 切回界面导览</button>
              <button type="button" class="nbv-x" aria-label="关闭" @click="close">✕</button>
            </div>
          </div>

          <div class="nbv-prog-track">
            <div class="nbv-prog-fill" :style="{ width: Math.min(100, Math.round((quizIdx / questions.length) * 100)) + '%' }"></div>
          </div>

          <template v-if="quizIdx < questions.length">
            <h3 class="nbv-q">{{ questions[quizIdx].q }}</h3>
            <div class="nbv-opts">
              <button
                v-for="(opt, oi) in currentOpts"
                :key="oi"
                type="button"
                class="nbv-choice"
                @click="answer(opt.ok)"
              >
                <span class="nbv-opt-idx">{{ oi === 0 ? 'A' : 'B' }}</span>
                <span>{{ opt.txt }}</span>
              </button>
            </div>
            <p class="nbv-tip" :class="tipTone">{{ tipText }}</p>
          </template>
          <template v-else>
            <h3 class="nbv-q">🎉 恭喜通关！你已掌握本工作台核心实操铁律！</h3>
            <p class="nbv-tip ok">随时可点右上角「🎓 新手教程」复习界面导览或再刷一遍快答。</p>
            <div class="nbv-foot" style="margin-top: 14px">
              <button type="button" class="nbv-btn ghost" @click="switchToQuiz">再来一局</button>
              <button type="button" class="nbv-btn pri" @click="close">回到工作台开始干活 →</button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  open: Boolean,
  role: { type: String, default: 'sales' }
})
const emit = defineEmits(['close'])

const maskId = 'nbv-mask-' + Math.random().toString(36).slice(2, 8)
const tab = ref('tour')
const tourIdx = ref(0)
const quizIdx = ref(0)
const hearts = ref(3)
const timeLeft = ref(15)
const tipText = ref('答对全部 4 题即熟悉核心操作，每题 15 秒，选错扣 1 颗红心')
const tipTone = ref('')
const candyCanvas = ref(null)
const rect = ref({ x: 24, y: 80, w: 320, h: 160 })
const popPos = ref({ x: 360, y: 90 })

const SALES_STEPS = [
  { sel: '.dock', title: '1. 左侧全套 ERP 业务导航', desc: '商品、订单、选品、同行与群、AI 赛马槽、群控与台账全在这，点哪个进哪个，不藏功能。', side: 'right' },
  { sel: '.toptools', title: '2. 顶栏搜索、皮肤切换与账号视角', desc: '按 ⌘K/Ctrl+K 一秒找功能；右上角点小太阳/月亮图标切换深浅色，点姓名可切演示账号。', side: 'bottom' },
  { sel: '.isl3d-wrap, .main', title: '3. 主工作区与 3D 浮岛步入进度', desc: '实物洗价/洗图只要两步独立大页，虚拟/服务 4 步极速闭环，顺着 3D 浮岛往右点就能干完。', side: 'left' },
  { sel: '.topbar .q, .q', title: '4. 不懂就点「？」看本步短片', desc: '每个标题和步骤旁都有「？」图标，点开首屏置顶本节点实操短片、手册 PDF 与防呆口诀。', side: 'bottom' }
]
const CS_STEPS = [
  { sel: '.col-left', title: '1. 售前 / 售后 / 问题订单三分类', desc: '左侧按紧急度排好买家会话，优先处理超时倒计时会话保住 3 分钟首响率。', side: 'right' },
  { sel: '.kpi-inline-bar', title: '2. 顶部实时绩效与红线指标', desc: '一眼看清当前接待人数、首响秒数、3 分率与保修单数，不用切去别处翻报表。', side: 'bottom' },
  { sel: '.header-actions', title: '3. 自动发图、教程台账与视角切换', desc: '这里藏着自动发图规则、自动发货池、独立客服教程台账与深浅色皮肤开关。', side: 'bottom' },
  { sel: '.top-header .q, .q', title: '4. 随时点「？」看客服实操短片', desc: '遇到不确定的售后话术或退货边界，点标题旁「？」直接看本步短片与红线指引。', side: 'bottom' }
]

const SALES_QUIZ = [
  { q: '发现同行卖爆的商品或服务，什么时候能挂网？', ok: '当天洗价洗图或录成 Skill 直接挂网开卖', bad: '必须先写 14 步调研表等主管审批' },
  { q: '实物商品洗价格和洗图片是怎么做的？', ok: '先在洗价格大页确认均价，再去三栏图库选图直发', bad: '全部挤在同一个小弹窗里手算' },
  { q: '商品上架文案怎么写最省力？', ok: '服务端用 AI 一键生成大白话描述，员工看一眼微调确认', bad: '纯手工每条硬凑 500 字' },
  { q: '什么业务才需要进「AI 工作流赛马槽」？', ok: 'CAD 描图、image2image 生图等复杂 AI 工作流（主用+备选一键切）', bad: '普通餐饮电子券也要全员赛马算利润率' }
]
const CS_QUIZ = [
  { q: '发货前发给买家什么最能防后续扯皮？', ok: '本机高清实拍图 + 一年保修卡', bad: '随便找张网图发过去' },
  { q: '买家执意要退货时，最安全的操作是？', ok: '温柔引导买家选「协商一致退款」并防误关单', bad: '直接强硬点拒绝退款等平台介入' },
  { q: '为什么工作台把「主动关闭订单」按钮拿掉了？', ok: '防止误操作导致店铺鱼力值暴跌限流', bad: '开发忘了做这个按钮' },
  { q: '遇到权限外的大刀砍价或售后疑难怎么办？', ok: '一键转交内部销售或仓管处理，不硬耗响应时间', bad: '自己私下加微信转款解决' }
]

const steps = computed(() => (props.role === 'cs' ? CS_STEPS : SALES_STEPS))
const questions = computed(() => (props.role === 'cs' ? CS_QUIZ : SALES_QUIZ))
const currentOpts = computed(() => {
  const q = questions.value[quizIdx.value]
  if (!q) return []
  const arr = [{ txt: q.ok, ok: true }, { txt: q.bad, ok: false }]
  return quizIdx.value % 2 === 1 ? arr.reverse() : arr
})

let timerId = null
let rafId = 0

function findVisibleEl(selectorList) {
  const sels = String(selectorList || '').split(',').map((s) => s.trim()).filter(Boolean)
  for (const s of sels) {
    const nodes = document.querySelectorAll(s)
    for (const el of nodes) {
      const r = el.getBoundingClientRect()
      if (r.width > 4 && r.height > 4) return el
    }
  }
  return null
}

function updateSpotlight() {
  if (!props.open || tab.value !== 'tour') return
  const st = steps.value[tourIdx.value]
  const el = st ? findVisibleEl(st.sel) : null
  const r = el ? el.getBoundingClientRect() : { left: 40, top: 80, width: 320, height: 180 }
  const rx = Math.max(8, Math.round(r.left - 6))
  const ry = Math.max(8, Math.round(r.top - 6))
  const rw = Math.min(window.innerWidth - 16, Math.round(r.width + 12))
  const rh = Math.min(window.innerHeight - 16, Math.round(r.height + 12))
  rect.value = { x: rx, y: ry, w: rw, h: rh }

  const pw = 380, ph = 225
  let px = rx + rw + 16
  let py = ry
  if (st?.side === 'bottom') { px = rx; py = ry + rh + 14 }
  else if (st?.side === 'left') { px = Math.max(24, rx + 24); py = Math.max(84, ry + 24) }
  if (px + pw > window.innerWidth - 16) px = window.innerWidth - pw - 16
  if (py + ph > window.innerHeight - 16) py = window.innerHeight - ph - 16
  popPos.value = { x: Math.max(16, px), y: Math.max(64, py) }
}

function prevTour() {
  if (tourIdx.value > 0) tourIdx.value--
}

function nextTour() {
  if (tourIdx.value < steps.value.length - 1) tourIdx.value++
  else close()
}

function onKeydown(e) {
  if (props.open && e.key === 'Escape') close()
}

function onResize() {
  if (props.open && tab.value === 'tour') updateSpotlight()
  if (props.open && tab.value === 'quiz' && candyCanvas.value) {
    candyCanvas.value.width = window.innerWidth
    candyCanvas.value.height = window.innerHeight
  }
}

function stopLoops() {
  if (timerId) { clearInterval(timerId); timerId = null }
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0 }
}

function startCandyLoop() {
  stopLoops()
  timerId = setInterval(() => {
    if (quizIdx.value >= questions.value.length) return
    timeLeft.value--
    if (timeLeft.value <= 0) {
      timeLeft.value = 15
      hearts.value = Math.max(1, hearts.value - 1)
      tipText.value = '⏱ 超时自动扣 1 颗红心，请重新作答当前题'
      tipTone.value = 'err'
    }
  }, 1000)

  nextTick(() => {
    const c = candyCanvas.value
    if (!c) return
    const ctx = c.getContext('2d')
    c.width = window.innerWidth
    c.height = window.innerHeight
    const cols = ['#22c55e', '#0ea5e9', '#fbbf24', '#f43f5e', '#a855f7']
    const dots = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      vx: (Math.random() - 0.5) * 1.2, vy: -0.55 - Math.random() * 1.0,
      r: 4 + Math.random() * 5.5, c: cols[i % cols.length]
    }))
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height)
      dots.forEach((d) => {
        d.x += d.vx; d.y += d.vy
        if (d.y < -12) { d.y = c.height + 12; d.x = Math.random() * c.width }
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fillStyle = d.c; ctx.globalAlpha = 0.45; ctx.fill()
      })
      ctx.globalAlpha = 1
      rafId = requestAnimationFrame(tick)
    }
    tick()
  })
}

function switchToQuiz() {
  tab.value = 'quiz'
  quizIdx.value = 0
  hearts.value = 3
  timeLeft.value = 15
  tipText.value = '答对全部 4 题即熟悉核心操作，每题 15 秒，选错扣 1 颗红心'
  tipTone.value = ''
  startCandyLoop()
}

function answer(ok) {
  if (ok) {
    quizIdx.value++
    timeLeft.value = 15
    tipText.value = '✔ 答对了！继续下一关！'
    tipTone.value = 'ok'
    if (quizIdx.value >= questions.value.length) stopLoops()
  } else {
    hearts.value--
    tipText.value = '⚠ 选错了！再看清楚规则（红心 -1）'
    tipTone.value = 'err'
    if (hearts.value <= 0) {
      hearts.value = 3; quizIdx.value = 0; timeLeft.value = 15
      tipText.value = '💔 红心用完了，已重置回第 1 题再试！'
    }
  }
}

function close() {
  stopLoops()
  emit('close')
}

watch(() => props.open, (v) => {
  if (v) {
    tab.value = 'tour'
    tourIdx.value = 0
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('resize', onResize)
    nextTick(updateSpotlight)
  } else {
    stopLoops()
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('resize', onResize)
  }
})
watch(tourIdx, () => nextTick(updateSpotlight))
watch(tab, (t) => {
  if (t === 'tour') { stopLoops(); nextTick(updateSpotlight) }
})
onBeforeUnmount(() => {
  stopLoops()
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.nbv-root { position: fixed; inset: 0; z-index: 9990; }
.nbv-svg { position: fixed; inset: 0; }
.nbv-reticle {
  position: fixed; border-radius: 14px; border: 3px solid #22d3ee;
  box-shadow: 0 0 0 4px rgba(34, 211, 238, 0.25), 0 0 24px rgba(34, 211, 238, 0.55);
  pointer-events: none; transition: all 0.3s cubic-bezier(0.34, 1.4, 0.64, 1);
}
.nbv-pop {
  position: fixed; width: 380px; max-width: calc(100vw - 32px); padding: 18px 20px; border-radius: 16px;
  background: var(--nbv-pop-bg, #ffffff); color: var(--nbv-pop-ink, #0f172a); border: 2px solid #38bdf8;
  box-shadow: var(--nbv-pop-sh, 0 22px 50px rgba(15, 23, 42, 0.34)); transition: all 0.3s ease;
}
.nbv-pop h4 { margin: 12px 0 6px; font-size: 16px; font-weight: 800; }
.nbv-pop p { margin: 0 0 12px; font-size: 13.5px; line-height: 1.6; color: var(--nbv-pop-p, #475569); }
.nbv-head, .nbv-foot, .nbv-act { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.nbv-mode-tabs { display: inline-flex; gap: 4px; background: var(--nbv-tabs-bg, #f1f5f9); padding: 3px; border-radius: 10px; }
.nbv-mtab { padding: 4px 9px; border-radius: 7px; border: 0; background: transparent; color: var(--nbv-mtab-ink, #475569); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
.nbv-mtab.on { background: #2563eb; color: #fff; }
.nbv-dots { display: flex; gap: 6px; margin-bottom: 14px; }
.nbv-dots i { width: 22px; height: 5px; border-radius: 999px; background: var(--nbv-dot-bg, #e2e8f0); cursor: pointer; transition: background 0.2s; }
.nbv-dots i.done { background: #22c55e; }
.nbv-dots i.on { background: #2563eb; }
.nbv-badge { padding: 3px 10px; border-radius: 999px; background: #dbeafe; color: #1d4ed8; font-size: 12px; font-weight: 800; }
.nbv-x { width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--nbv-ghost-bd, #cbd5e1); background: var(--nbv-ghost-bg, #f8fafc); color: var(--nbv-mtab-ink, #475569); font-weight: 800; cursor: pointer; flex: none; }
.nbv-btn { padding: 7px 12px; border-radius: 9px; font-size: 12.5px; font-weight: 800; cursor: pointer; border: 1px solid var(--nbv-ghost-bd, #cbd5e1); white-space: nowrap; }
.nbv-btn.ghost { background: var(--nbv-ghost-bg, #f8fafc); color: var(--nbv-ghost-ink, #334155); }
.nbv-btn.pri { background: #2563eb; border-color: #2563eb; color: #fff; }
.nbv-candy {
  position: fixed; inset: 0; display: grid; place-items: center; padding: 20px;
  background: linear-gradient(180deg, rgba(186, 230, 253, 0.94), rgba(240, 249, 255, 0.96));
}
.nbv-canvas { position: fixed; inset: 0; pointer-events: none; }
.nbv-card {
  position: relative; z-index: 2; width: 640px; max-width: calc(100vw - 32px);
  background: #fff; border: 3px solid #38bdf8; border-radius: 22px; padding: 24px 26px;
  box-shadow: 0 10px 0 #7dd3fc, 0 24px 48px rgba(2, 132, 199, 0.24); color: #0f172a;
}
.nbv-hearts { font-size: 18px; letter-spacing: 2px; }
.nbv-timer { padding: 4px 11px; border-radius: 999px; background: #fef3c7; color: #b45309; font-weight: 800; font-size: 12.5px; }
.nbv-timer.urgent { background: #fee2e2; color: #dc2626; }
.nbv-prog-track { height: 7px; border-radius: 999px; background: #e2e8f0; margin: 14px 0 4px; overflow: hidden; }
.nbv-prog-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #22d3ee, #22c55e); transition: width 0.3s ease; }
.nbv-q { margin: 14px 0 16px; font-size: 19px; font-weight: 800; line-height: 1.45; }
.nbv-opts { display: flex; flex-direction: column; gap: 11px; }
.nbv-choice {
  display: flex; align-items: center; gap: 12px;
  padding: 13px 16px; border-radius: 14px; border: 2px solid #cbd5e1;
  background: #f8fafc; color: #0f172a; font-size: 14.5px; font-weight: 700;
  text-align: left; cursor: pointer; box-shadow: 0 4px 0 #cbd5e1;
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
}
.nbv-choice:hover { border-color: #0ea5e9; background: #f0f9ff; transform: translateY(-1px); }
.nbv-choice:active { transform: translateY(2px); box-shadow: 0 2px 0 #cbd5e1; }
.nbv-opt-idx {
  width: 26px; height: 26px; border-radius: 8px; background: #e0f2fe; color: #0284c7;
  display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 13px; flex: none;
}
.nbv-tip { margin: 14px 0 0; font-size: 13.5px; font-weight: 700; color: #64748b; }
.nbv-tip.ok { color: #16a34a; }
.nbv-tip.err { color: #dc2626; }
</style>

<style>
html[data-skin="dark"],
.dark {
  --nbv-pop-bg: #161b26;
  --nbv-pop-ink: #f1f5f9;
  --nbv-pop-sh: 0 22px 50px rgba(0, 0, 0, 0.58);
  --nbv-pop-p: #cbd5e1;
  --nbv-tabs-bg: #0f172a;
  --nbv-mtab-ink: #94a3b8;
  --nbv-dot-bg: #334155;
  --nbv-ghost-bg: #1e293b;
  --nbv-ghost-bd: #334155;
  --nbv-ghost-ink: #e2e8f0;
}
</style>
