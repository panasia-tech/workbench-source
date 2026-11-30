<template>
  <teleport to="body">
    <div v-if="open" class="sd-mask" @click.self="$emit('close')">
      <aside class="sd-panel" role="dialog" :aria-label="title">
        <header class="sd-head">
          <div class="sd-head-main">
            <img v-if="thumb" :src="thumb" alt="" class="sd-thumb" />
            <div class="sd-titles">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span v-if="badge" class="tag" :class="badgeCls || 'acc'">{{ badge }}</span>
                <span v-if="subtitle" class="muted" style="font-size:12px">{{ subtitle }}</span>
              </div>
              <h2>{{ title }}</h2>
            </div>
          </div>
          <button class="btn sm ghost" @click="$emit('close')" aria-label="关闭抽屉">✕ 关闭</button>
        </header>

        <nav v-if="steps && steps.length" class="sd-steps" aria-label="处理步骤">
          <button
            v-for="(s, idx) in steps"
            :key="s.key || idx"
            type="button"
            class="sd-step"
            :class="{
              done: s.done,
              active: activeStep === idx,
              locked: s.locked
            }"
            :disabled="s.locked"
            @click="!s.locked && $emit('step', idx)"
          >
            <i class="sd-num">{{ s.done ? '✓' : idx + 1 }}</i>
            <span>{{ s.label }}</span>
          </button>
        </nav>

        <div class="sd-body">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="sd-foot">
          <slot name="footer" />
        </footer>
      </aside>
    </div>
  </teleport>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  open: Boolean,
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  badge: { type: String, default: '' },
  badgeCls: { type: String, default: '' },
  thumb: { type: String, default: '' },
  steps: { type: Array, default: () => [] },
  activeStep: { type: Number, default: 0 }
})

const emit = defineEmits(['close', 'step'])

function onKey(e) {
  if (e.key === 'Escape' && props.open) emit('close')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.sd-mask {
  position: fixed;
  inset: 0;
  z-index: 85;
  background: rgba(15, 23, 42, .38);
  display: flex;
  justify-content: flex-end;
  backdrop-filter: blur(2px);
}
.sd-panel {
  width: min(620px, 95vw);
  height: 100dvh;
  background: var(--panel);
  border-left: 1px solid var(--line);
  box-shadow: -12px 0 36px rgba(15, 23, 42, .18);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  overflow: hidden;
}
.sd-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--panel);
}
.sd-head-main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
}
.sd-thumb {
  width: 56px;
  height: 56px;
  border-radius: 9px;
  object-fit: cover;
  border: 1px solid var(--line);
  background: var(--soft);
  flex: none;
}
.sd-titles {
  min-width: 0;
  flex: 1;
}
.sd-titles h2 {
  font-size: 18px;
  font-weight: 750;
  line-height: 1.3;
  margin-top: 4px;
  color: var(--ink);
}
.sd-steps {
  display: flex;
  gap: 6px;
  padding: 10px 22px;
  background: var(--soft);
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
}
.sd-step {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--mute);
  background: var(--panel);
  border: 1px solid var(--line);
  white-space: nowrap;
  flex: none;
}
.sd-step:hover:not(:disabled) {
  border-color: #b7c8f4;
  color: var(--ink);
}
.sd-step.active {
  background: var(--acc-soft);
  color: var(--acc);
  border-color: #9eb8f8;
  font-weight: 700;
}
.sd-step.done {
  background: var(--grn-soft);
  color: var(--grn-ink);
  border-color: #b5e4cc;
}
.sd-step.active.done {
  box-shadow: 0 0 0 1.5px var(--acc);
}
.sd-step.locked {
  opacity: .5;
  cursor: not-allowed;
}
.sd-num {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-style: normal;
  font-size: 11.5px;
  font-weight: 800;
  background: var(--soft);
  color: var(--ink2);
}
.sd-step.active .sd-num {
  background: var(--acc);
  color: #fff;
}
.sd-step.done .sd-num {
  background: var(--grn);
  color: #fff;
}
.sd-body {
  padding: 20px 22px 28px;
  overflow-y: auto;
  display: grid;
  gap: 14px;
  align-content: start;
}
.sd-foot {
  padding: 14px 22px;
  border-top: 1px solid var(--line);
  background: var(--panel);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
