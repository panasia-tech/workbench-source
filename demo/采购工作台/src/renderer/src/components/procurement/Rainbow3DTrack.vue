<template>
  <div
    ref="stageRef"
    class="r3d-stage"
    :class="[
      isDark ? 'r3d-stage--dark' : 'r3d-stage--light',
      { 'r3d-stage--compact': compact }
    ]"
    @mousemove="onMouseMove"
    @mouseleave="onMouseLeave"
  >
    <div v-if="title || subtitle" class="r3d-hud">
      <div class="r3d-hud__left">
        <span class="r3d-pill r3d-pill--pulse">✨ {{ badgeText }}</span>
        <span class="r3d-title">{{ title }}</span>
      </div>
      <span v-if="subtitle" class="r3d-subtitle">{{ subtitle }}</span>
    </div>

    <div
      class="r3d-island"
      :style="islandStyle"
    >
      <svg
        class="r3d-svg"
        :viewBox="`0 0 ${VIEW_W} ${viewH}`"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient :id="gradId" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#22d3ee" />
            <stop offset="35%" stop-color="#22c55e" />
            <stop offset="70%" stop-color="#f59e0b" />
            <stop offset="100%" stop-color="#f43f5e" />
          </linearGradient>
        </defs>
        <path
          :d="trackPath"
          fill="none"
          :stroke="isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.22)'"
          :stroke-width="compact ? 11 : 14"
          stroke-linecap="round"
        />
        <path
          :d="trackPath"
          fill="none"
          :stroke="`url(#${gradId})`"
          :stroke-width="compact ? 7 : 9"
          stroke-linecap="round"
          stroke-dasharray="1400"
          :stroke-dashoffset="dashOffset"
          class="r3d-glow-path"
        />
      </svg>

      <button
        v-for="(step, idx) in normalizedSteps"
        :key="idx"
        type="button"
        class="r3d-node"
        :class="nodeStateClass(idx)"
        :style="{ left: `${coords[idx].leftPct}%`, top: `${coords[idx].topPct}%` }"
        @click="onNodeClick(idx, step)"
      >
        <span class="r3d-node__orb">
          <span class="r3d-node__icon">{{ nodeIcon(idx, step) }}</span>
          <span class="r3d-node__step">第 {{ idx + 1 }} 步</span>
        </span>
        <span class="r3d-node__caption">
          <strong class="r3d-node__title">{{ step.title }}</strong>
          <span v-if="step.description" class="r3d-node__desc">{{ step.description }}</span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAppTheme } from '@/composables/useAppTheme.js'

const props = defineProps({
  steps: {
    type: Array,
    default: () => []
  },
  current: {
    type: Number,
    default: 1
  },
  title: {
    type: String,
    default: ''
  },
  subtitle: {
    type: String,
    default: ''
  },
  compact: {
    type: Boolean,
    default: false
  },
  clickable: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['select'])

const { isDark } = useAppTheme()
const stageRef = ref(null)
const tiltX = ref(0)
const tiltY = ref(0)
const gradId = `r3d-grad-${Math.random().toString(36).slice(2, 8)}`

const VIEW_W = 960
const viewH = computed(() => (props.compact ? 148 : 176))

const normalizedSteps = computed(() => (Array.isArray(props.steps) ? props.steps : []).slice(0, 5))

// Generate S-curve coordinates in viewBox space and percentage positions
const coords = computed(() => {
  const n = Math.max(2, normalizedSteps.value.length)
  const h = viewH.value
  const lowY = Math.round(h * 0.44)
  const highY = Math.round(h * 0.24)
  const padX = n <= 3 ? 160 : 120
  const spanX = VIEW_W - padX * 2
  return normalizedSteps.value.map((_, idx) => {
    const x = Math.round(padX + (spanX * idx) / (n - 1))
    const y = idx % 2 === 0 ? lowY : highY
    return {
      x,
      y,
      leftPct: ((x / VIEW_W) * 100).toFixed(2),
      topPct: ((y / h) * 100).toFixed(2)
    }
  })
})

const trackPath = computed(() => {
  const pts = coords.value
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const mx = Math.round((p0.x + p1.x) / 2)
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
})

const clampedCurrent = computed(() => {
  const n = Math.max(1, normalizedSteps.value.length)
  return Math.max(1, Math.min(n, Math.round(Number(props.current) || 1)))
})

const dashOffset = computed(() => {
  const n = Math.max(2, normalizedSteps.value.length)
  const ratio = (clampedCurrent.value - 1) / (n - 1)
  return Math.max(0, Math.round(1400 - ratio * 1050))
})

const badgeText = computed(() => `当前第 ${clampedCurrent.value} / ${normalizedSteps.value.length} 步`)

const islandStyle = computed(() => ({
  transform: `rotateY(${tiltY.value.toFixed(2)}deg) rotateX(${tiltX.value.toFixed(2)}deg)`
}))

function onMouseMove(e) {
  const el = stageRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  if (!r.width || !r.height) return
  const nx = (e.clientX - r.left) / r.width - 0.5
  const ny = (e.clientY - r.top) / r.height - 0.5
  tiltY.value = nx * 8
  tiltX.value = -ny * 6
}

function onMouseLeave() {
  tiltX.value = 0
  tiltY.value = 0
}

function nodeStateClass(idx) {
  const stepNum = idx + 1
  if (stepNum < clampedCurrent.value) return 'r3d-node--done'
  if (stepNum === clampedCurrent.value) return 'r3d-node--current'
  return 'r3d-node--pending'
}

function nodeIcon(idx, step) {
  if (idx + 1 < clampedCurrent.value) return '✓'
  if (step.icon) return step.icon
  return String(idx + 1)
}

function onNodeClick(idx, step) {
  if (!props.clickable) return
  emit('select', idx + 1, step)
}
</script>

<style scoped>
.r3d-stage {
  position: relative;
  width: 100%;
  border-radius: 14px;
  padding: 10px 14px 14px;
  perspective: 1100px;
  overflow: hidden;
  box-sizing: border-box;
  border: 1px solid var(--n-border-color, rgba(148, 163, 184, 0.25));
}
.r3d-stage--dark {
  background: radial-gradient(circle at 50% 25%, rgba(49, 46, 129, 0.42) 0%, rgba(15, 23, 42, 0.72) 78%);
}
.r3d-stage--light {
  background: radial-gradient(circle at 50% 25%, rgba(224, 242, 254, 0.85) 0%, rgba(248, 250, 252, 0.96) 78%);
}
.r3d-stage--compact {
  padding: 8px 12px 10px;
}

.r3d-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}
.r3d-hud__left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.r3d-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 800;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(34, 197, 94, 0.2));
  border: 1px solid rgba(245, 158, 11, 0.5);
  color: var(--theme-primary-color, #f0a020);
}
.r3d-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--n-text-color-1);
}
.r3d-subtitle {
  font-size: 11.5px;
  color: var(--n-text-color-3);
}

.r3d-island {
  position: relative;
  width: 100%;
  height: 158px;
  border-radius: 16px;
  transform-style: preserve-3d;
  transition: transform 0.18s ease-out;
}
.r3d-stage--compact .r3d-island {
  height: 132px;
}
.r3d-stage--dark .r3d-island {
  background: linear-gradient(155deg, rgba(30, 41, 82, 0.65), rgba(15, 23, 42, 0.85));
  border: 1px solid rgba(168, 85, 247, 0.28);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.45), 0 6px 0 rgba(30, 27, 75, 0.85);
}
.r3d-stage--light .r3d-island {
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.96), rgba(241, 245, 249, 0.96));
  border: 1px solid rgba(56, 189, 248, 0.35);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08), 0 5px 0 rgba(203, 213, 225, 0.85);
}

.r3d-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.r3d-glow-path {
  transition: stroke-dashoffset 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.55));
}

.r3d-node {
  position: absolute;
  transform: translate(-50%, -44%) translateZ(18px);
  background: transparent;
  border: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.r3d-node:hover {
  transform: translate(-50%, -49%) translateZ(28px) scale(1.06);
}
.r3d-node:active {
  animation: r3dJelly 0.34s ease;
}

.r3d-node__orb {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.52);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1.05;
  font-weight: 900;
  color: #fff;
}
.r3d-stage--compact .r3d-node__orb {
  width: 48px;
  height: 48px;
}
.r3d-node__icon {
  font-size: 16px;
}
.r3d-node__step {
  font-size: 9.5px;
  opacity: 0.92;
}

.r3d-node--done .r3d-node__orb {
  background: linear-gradient(145deg, #f59e0b, #eab308);
  box-shadow: 0 6px 0 #92400e, 0 0 18px rgba(250, 204, 21, 0.5);
  color: #1e1b4b;
}
.r3d-node--current .r3d-node__orb {
  background: linear-gradient(145deg, #22c55e, #16a34a);
  box-shadow: 0 6px 0 #14532d, 0 0 24px rgba(34, 197, 94, 0.68);
  animation: r3dFloat 2s ease-in-out infinite;
}
.r3d-node--pending .r3d-node__orb {
  background: #475569;
  box-shadow: 0 5px 0 #1e293b;
  color: #e2e8f0;
}
.r3d-stage--light .r3d-node--pending .r3d-node__orb {
  background: #cbd5e1;
  box-shadow: 0 5px 0 #94a3b8;
  color: #334155;
  border-color: #ffffff;
}

.r3d-node__caption {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3px 9px;
  border-radius: 8px;
  min-width: 112px;
  max-width: 175px;
  pointer-events: none;
  border: 1px solid var(--n-border-color, rgba(148, 163, 184, 0.25));
}
.r3d-stage--dark .r3d-node__caption {
  background: rgba(15, 23, 42, 0.88);
  color: #f1f5f9;
}
.r3d-stage--light .r3d-node__caption {
  background: rgba(255, 255, 255, 0.94);
  color: #0f172a;
}
.r3d-node__title {
  font-size: 11.5px;
  font-weight: 800;
  white-space: nowrap;
}
.r3d-node__desc {
  font-size: 10.5px;
  opacity: 0.72;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 162px;
}

@keyframes r3dFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
@keyframes r3dJelly {
  0% {
    transform: translate(-50%, -44%) translateZ(18px) scale(1.16, 0.84);
  }
  50% {
    transform: translate(-50%, -44%) translateZ(18px) scale(0.9, 1.12);
  }
  100% {
    transform: translate(-50%, -44%) translateZ(18px) scale(1, 1);
  }
}
</style>
