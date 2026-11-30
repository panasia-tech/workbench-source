<template>
  <div
    class="isl3d-wrap"
    :style="{ transform: `perspective(950px) rotateY(${tiltX}deg) rotateX(${tiltY}deg)` }"
    @mousemove="onMove"
    @mouseleave="resetTilt"
  >
    <svg class="isl3d-svg" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="gradId" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="38%" stop-color="#22c55e" />
          <stop offset="72%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#ec4899" />
        </linearGradient>
      </defs>
      <path :d="pathD" fill="none" stroke="rgba(148,163,184,0.26)" stroke-width="10" stroke-linecap="round" />
      <path
        :d="pathD"
        fill="none"
        :stroke="`url(#${gradId})`"
        stroke-width="6"
        stroke-linecap="round"
        stroke-dasharray="840"
        :stroke-dashoffset="dashOffset"
        style="transition: stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1);"
      />
    </svg>

    <div class="isl3d-nodes" :style="{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }">
      <div
        v-for="(st, idx) in steps"
        :key="st.n"
        class="isl3d-node"
        :class="[st.state, idx % 2 === 1 ? 'wave-dn' : 'wave-up', { clickable }]"
        @click="clickable && $emit('select', st.n)"
      >
        <span v-if="st.state === 'cur'" class="isl3d-tag">正在进行</span>
        <div class="isl3d-circle">
          <span>{{ st.state === 'done' ? '✓' : st.n }}</span>
        </div>
        <div class="isl3d-title">
          <b>{{ st.title }}</b>
          <Q v-if="st.helpKey" :k="st.helpKey" />
        </div>
        <small v-if="st.sub" class="isl3d-sub">{{ st.sub }}</small>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import Q from './Q.vue'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  clickable: { type: Boolean, default: false }
})
defineEmits(['select'])

const gradId = 'isl3d-' + Math.random().toString(36).slice(2, 8)
const tiltX = ref(0)
const tiltY = ref(0)

const pathD = computed(() =>
  props.steps.length >= 5
    ? 'M 80 34 C 160 34, 160 68, 240 68 C 320 68, 320 34, 400 34 C 480 34, 480 68, 560 68 C 640 68, 640 34, 720 34'
    : 'M 100 34 C 200 34, 200 68, 300 68 C 400 68, 400 34, 500 34 C 600 34, 600 68, 700 68'
)

const dashOffset = computed(() => {
  const n = props.steps.length
  if (n <= 1) return 0
  const doneCount = props.steps.filter((s) => s.state === 'done').length
  if (doneCount >= n) return 0
  const curIdx = props.steps.findIndex((s) => s.state === 'cur')
  const activePos = curIdx >= 0 ? curIdx : doneCount
  return Math.max(0, Math.round(840 - (activePos / (n - 1)) * 840))
})

function onMove(e) {
  const r = e.currentTarget.getBoundingClientRect()
  if (!r.width || !r.height) return
  tiltX.value = (((e.clientX - r.left) / r.width) - 0.5) * 6
  tiltY.value = -(((e.clientY - r.top) / r.height) - 0.5) * 5
}
function resetTilt() { tiltX.value = 0; tiltY.value = 0 }
</script>

<style scoped>
.isl3d-wrap {
  position: relative;
  margin: 12px 0 16px;
  padding: 28px 18px 20px;
  border-radius: 18px;
  background: var(--isl-wrap-bg, linear-gradient(155deg, rgba(240, 249, 255, 0.94), rgba(255, 255, 255, 0.98) 58%, rgba(240, 253, 244, 0.94)));
  border: 1.5px solid var(--isl-wrap-bd, #bae6fd);
  box-shadow: var(--isl-wrap-sh, 0 7px 0 #cbd5e1, 0 14px 28px rgba(15, 23, 42, 0.08));
  transition: transform 0.16s ease-out;
  will-change: transform;
}
.isl3d-svg {
  position: absolute;
  inset: 22px 18px auto 18px;
  width: calc(100% - 36px);
  height: 78px;
  pointer-events: none;
}
.isl3d-nodes {
  position: relative;
  z-index: 2;
  display: grid;
  gap: 8px;
  align-items: start;
}
.isl3d-node {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
  padding: 4px;
}
.isl3d-node.clickable { cursor: pointer; }
.isl3d-node.wave-up { transform: translateY(-4px); }
.isl3d-node.wave-dn { transform: translateY(8px); }
.isl3d-tag {
  position: absolute;
  top: -19px;
  padding: 2px 9px;
  border-radius: 999px;
  background: #2563eb;
  color: #fff;
  font-size: 10.5px;
  font-weight: 800;
  white-space: nowrap;
  box-shadow: 0 3px 8px rgba(37, 99, 235, 0.35);
}
.isl3d-circle {
  width: 42px;
  height: 42px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-weight: 900;
  font-size: 15px;
  background: var(--isl-circ-bg, #f1f5f9);
  color: var(--isl-circ-ink, #64748b);
  border: 2px solid var(--isl-circ-bd, #cbd5e1);
  box-shadow: var(--isl-circ-sh, 0 4px 0 #cbd5e1);
  transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease;
}
.isl3d-node:hover .isl3d-circle { transform: translateY(-3px) scale(1.08); }
.isl3d-node.done .isl3d-circle {
  background: #22c55e; border-color: #16a34a; color: #fff; box-shadow: 0 4px 0 #15803d;
}
.isl3d-node.cur .isl3d-circle {
  background: #2563eb; border-color: #1d4ed8; color: #fff;
  box-shadow: 0 4px 0 #1e40af, 0 0 0 6px rgba(37, 99, 235, 0.24);
}
.isl3d-title {
  display: inline-flex; align-items: center; justify-content: center; gap: 2px;
  font-size: 13px; color: var(--ink); line-height: 1.35;
}
.isl3d-title b { font-weight: 800; }
.isl3d-sub { font-size: 11.5px; color: var(--mute); line-height: 1.35; }
</style>

<style>
html[data-skin="dark"],
.dark {
  --isl-wrap-bg: linear-gradient(155deg, rgba(17, 24, 39, 0.96), rgba(28, 37, 54, 0.96));
  --isl-wrap-bd: #334155;
  --isl-wrap-sh: 0 7px 0 #020617, 0 14px 28px rgba(0, 0, 0, 0.42);
  --isl-circ-bg: #1e293b;
  --isl-circ-ink: #cbd5e1;
  --isl-circ-bd: #475569;
  --isl-circ-sh: 0 4px 0 #0f172a;
}
</style>
