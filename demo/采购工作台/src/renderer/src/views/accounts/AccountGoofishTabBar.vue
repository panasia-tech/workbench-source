<template>
  <div class="account-tab-wrap">
    <div ref="shellRef" class="account-tab-shell" role="tablist" aria-label="账号切换">
      <div class="account-tab-swiper-host">
        <Swiper
          class="account-tab-swiper"
          :modules="modules"
          slides-per-view="auto"
          :space-between="8"
          :free-mode="{ enabled: true, momentum: true, momentumRatio: 0.85 }"
          @swiper="w"
        >
          <SwiperSlide v-for="M in accounts" :key="M.id" class="account-tab-slide">
            <div
              role="tab"
              tabindex="0"
              :class="['account-tab-item', { 'account-tab-item--active': activeId === M.id }]"
              :aria-selected="activeId === M.id"
              :title="Y(M)"
              @click="C(M.id)"
              @dblclick="Q($event, M.id)"
              @keydown="U($event, M.id)"
            >
              <div class="account-tab-item__body">
                <span class="account-tab-item__label">{{ M.name }}</span>
                <div v-if="M.realtimeText || (M.addedAtText && M.addedAtText !== '—')" class="account-tab-item__meta">
                  <span v-if="M.realtimeText" class="account-tab-item__realtime" :title="M.realtimeTitle || M.realtimeText">
                    <span :class="E(M.realtimeLoginTone)">{{ M.realtimeLoginText || M.realtimeText }}</span>
                    <span v-if="M.realtimeImText" :class="E(M.realtimeImTone)">{{ M.realtimeImText }}</span>
                    <n-tooltip v-if="M.showImLink" trigger="hover" placement="top" :show-arrow="true">
                      <template #trigger>
                        <button
                          type="button"
                          class="account-tab-item__im-link"
                          aria-label="连接私聊"
                          tabindex="-1"
                          @click="ke($event, M.id)"
                        >
                          <svg class="account-tab-item__im-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                          </svg>
                        </button>
                      </template>
                      {{ ' 连接私聊 ' }}
                    </n-tooltip>
                    <n-tooltip v-if="M.showImRefresh" trigger="hover" placement="top" :show-arrow="true">
                      <template #trigger>
                        <button
                          type="button"
                          class="account-tab-item__im-link account-tab-item__im-refresh"
                          aria-label="重新连接私聊"
                          tabindex="-1"
                          @click="O($event, M.id)"
                        >
                          <svg class="account-tab-item__im-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21 12a9 9 0 1 1-2.64-6.36"></path>
                            <path d="M21 3v6h-6"></path>
                          </svg>
                        </button>
                      </template>
                      {{ ' 重新连接私聊 ' }}
                    </n-tooltip>
                  </span>
                  <span v-if="M.addedAtText && M.addedAtText !== '—'" class="account-tab-item__added" :title="`账号添加时间：${M.addedAtText}`">{{ ' 添加 ' + M.addedAtText }}</span>
                </div>
              </div>
              <div class="account-tab-item__actions">
                <n-tooltip trigger="hover" placement="top" :show-arrow="true">
                  <template #trigger>
                    <button
                      type="button"
                      class="account-tab-item__action"
                      aria-label="续期凭证并刷新"
                      :tabindex="activeId === M.id ? 0 : -1"
                      @click="V($event, M.id)"
                    >
                      <svg class="account-tab-item__action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 12a9 9 0 1 1-2.64-6.36"></path>
                        <path d="M21 3v6h-6"></path>
                      </svg>
                    </button>
                  </template>
                  {{ ' 续期凭证并刷新嵌入页 ' }}
                </n-tooltip>
                <n-tooltip trigger="hover" placement="top" :show-arrow="true">
                  <template #trigger>
                    <button
                      type="button"
                      class="account-tab-item__close"
                      aria-label="删除账号"
                      :tabindex="activeId === M.id ? 0 : -1"
                      @click="G($event, M.id)"
                    > × </button>
                  </template>
                  {{ ' 删除账号 ' }}
                </n-tooltip>
                <n-tooltip trigger="hover" placement="top" :show-arrow="true">
                  <template #trigger>
                    <span class="account-tab-item__action-tip-wrap">
                      <button
                        type="button"
                        class="account-tab-item__action account-tab-item__action--back"
                        aria-label="返回上一页"
                        :disabled="activeId !== M.id || !canGoBack"
                        :tabindex="activeId === M.id ? 0 : -1"
                        @click="ge($event, M.id)"
                      >
                        <svg class="account-tab-item__action-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"></path>
                        </svg>
                      </button>
                    </span>
                  </template>
                  {{ ' ' + (activeId !== M.id ? '请先选中该账号' : canGoBack ? '返回上一页（与浏览器后退相同，仅站内新页面可返回）' : '当前没有可返回的上一页') }}
                </n-tooltip>
              </div>
            </div>
          </SwiperSlide>
        </Swiper>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted, onActivated, onUnmounted } from 'vue'
import { NTooltip } from 'naive-ui'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { FreeMode } from 'swiper/modules'

defineOptions({ name: 'AccountGoofishTabBar' })

const props = defineProps({
  accounts: { type: Array, default: () => [] },
  activeId: { default: null, validator: (d) => d == null || typeof d === 'string' },
  cookieInspectEnabled: { type: Boolean, default: false },
  canGoBack: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'remove', 'refresh', 'back', 'inspect', 'link-im', 'refresh-im'])

const shellRef = ref(null)
const instance = ref(null)
const modules = [FreeMode]
function w(h) {
  instance.value = h
  nextTick(() => h.update())
}
watch(() => [props.activeId, props.accounts], () => nextTick(() => instance.value?.update?.()), { deep: true })
let v = null
let A = null
let g = 0
onMounted(() => {
  nextTick(() => {
    const h = shellRef.value
    if (h && typeof ResizeObserver < 'u') {
      A = h
      v = new ResizeObserver(() => instance.value?.update?.())
      v.observe(h)
    }
  })
})
onActivated(() => {
  nextTick(() => instance.value?.update?.())
})
onUnmounted(() => {
  if ((g && (clearTimeout(g), (g = 0)), (instance.value = null), v && A))
    try {
      v.unobserve(A)
    } catch {}
  v = null
  A = null
})
function C(h) {
  g && clearTimeout(g)
  g = window.setTimeout(() => {
    g = 0
    emit('select', h)
  }, 240)
}
function U(h, R) {
  if (h.key === 'Enter' || h.key === ' ') {
    h.preventDefault()
    g && clearTimeout(g)
    g = 0
    emit('select', R)
  }
}
function G(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  emit('remove', R)
}
function V(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  emit('refresh', R)
}
function ge(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  g && (clearTimeout(g), (g = 0))
  emit('back', R)
}
function ke(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  g && (clearTimeout(g), (g = 0))
  emit('link-im', R)
}
function O(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  g && (clearTimeout(g), (g = 0))
  emit('refresh-im', R)
}
function Y(h) {
  const R = [h.name]
  return (
    h.realtimeText && R.push(`实时：${h.realtimeText}`),
    h.addedAtText && h.addedAtText !== '—' && R.push(`添加：${h.addedAtText}`),
    props.cookieInspectEnabled && R.push('双击查看 Cookie'),
    R.join('\n')
  )
}
function E(h) {
  return `account-tab-item__realtime-part account-tab-item__realtime--${h || 'muted'}`
}
function Q(h, R) {
  h?.stopPropagation?.()
  h?.preventDefault?.()
  g && (clearTimeout(g), (g = 0))
  props.cookieInspectEnabled && emit('inspect', R)
}
</script>

<style scoped>
.account-tab-wrap{flex:0 1 auto;min-width:0;max-width:100%;margin-left:auto;vertical-align:top}.account-tab-shell{position:relative;width:max-content;max-width:100%;box-sizing:border-box;padding:8px;border-radius:8px;background:#fff;border:1px solid #f0f0f0;overflow:hidden}.account-tab-swiper-host{width:max-content;max-width:100%;min-width:0;flex-shrink:1}.account-tab-swiper{width:100%;margin:0;box-sizing:border-box}.account-tab-swiper .swiper-wrapper{align-items:stretch}.account-tab-swiper .swiper-slide{width:auto}.account-tab-slide{position:relative;z-index:1;width:auto;height:auto;box-sizing:border-box;flex-shrink:0}.account-tab-slide:has(.account-tab-item--active){z-index:5}.account-tab-slide:hover{z-index:10}.account-tab-item{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:flex-start;gap:0;box-sizing:border-box;flex-shrink:0;max-width:min(280px,100vw);margin:0;padding:6px 8px 6px 12px;min-height:44px;border-radius:6px;font-size:13px;line-height:1.4;font-weight:400;cursor:pointer;user-select:none;color:#595959;background:#f5f5f5;border:1px solid transparent;outline:none;transition:color .28s cubic-bezier(.4,0,.2,1),background-color .28s cubic-bezier(.4,0,.2,1),border-color .28s cubic-bezier(.4,0,.2,1)}.account-tab-item:not(.account-tab-item--active):hover{color:#434343;background:#ebebeb}.account-tab-item:focus-visible{box-shadow:0 0 0 2px var(--theme-primary-color-20, rgba(24, 144, 255, .2))}.account-tab-item--active{color:var(--theme-primary-color, #1890ff);font-weight:500;background:var(--theme-primary-color-10, #e6f7ff);border-color:var(--theme-primary-color, #1890ff)}.account-tab-item__body{position:relative;z-index:1;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-width:0;flex:1 1 auto}.account-tab-item__label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;line-height:1.35}.account-tab-item__meta{display:flex;flex-direction:column;align-items:flex-start;gap:1px;max-width:100%;font-size:10px;line-height:1.3;font-weight:400;color:#8c8c8c}.account-tab-item__realtime{display:inline-flex;align-items:center;flex-wrap:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.account-tab-item__im-link{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:14px;height:14px;margin:0 0 0 1px;padding:0;border:none;border-radius:3px;color:#8c8c8c;background:transparent;cursor:pointer;vertical-align:middle}.account-tab-item__im-link-icon{width:11px;height:11px;display:block}.account-tab-item__im-link:hover{color:#434343;background:#0000000f}.account-tab-item--active .account-tab-item__im-link{color:var(--theme-primary-color, #1890ff)}.account-tab-item__realtime-part{flex-shrink:0}.account-tab-item__added{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.account-tab-item__realtime--ok{color:#52c41a}.account-tab-item__realtime--fail{color:#fa8c16}.account-tab-item__realtime--pending{color:#8c8c8c}.account-tab-item__realtime--muted{color:#bfbfbf}.account-tab-item--active .account-tab-item__meta{color:#00000073}.account-tab-item--active .account-tab-item__realtime-part.account-tab-item__realtime--ok{color:#389e0d}.account-tab-item--active .account-tab-item__realtime-part.account-tab-item__realtime--fail{color:#fa8c16}.account-tab-item__added{color:inherit}.account-tab-item__action-tip-wrap{display:inline-flex;align-items:center;justify-content:center}.account-tab-item__actions{position:relative;z-index:3;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-sizing:border-box;min-width:0;width:0;margin-left:0;overflow:hidden;opacity:0;pointer-events:none;transition:width .28s cubic-bezier(.4,0,.2,1),margin-left .28s cubic-bezier(.4,0,.2,1),opacity .22s cubic-bezier(.4,0,.2,1)}.account-tab-item:hover .account-tab-item__actions,.account-tab-item--active .account-tab-item__actions{width:20px;margin-left:4px;opacity:1;pointer-events:auto}.account-tab-item__action{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0;padding:0;border:none;border-radius:4px;color:#8c8c8c;background:transparent;cursor:pointer}.account-tab-item__action-icon{width:13px;height:13px;display:block}.account-tab-item__action:hover:not(:disabled){color:#434343;background:#0000000f}.account-tab-item__action:disabled{opacity:.35;cursor:not-allowed}.account-tab-item--active .account-tab-item__action:not(:disabled){color:var(--theme-primary-color, #1890ff)}.account-tab-item__close{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0;padding:0;border:none;border-radius:4px;font-size:14px;line-height:1;color:#8c8c8c;background:transparent;cursor:pointer}.account-tab-item__close:hover{color:#434343;background:#0000000f}.account-tab-item--active .account-tab-item__close{color:var(--theme-primary-color, #1890ff)}
</style>
