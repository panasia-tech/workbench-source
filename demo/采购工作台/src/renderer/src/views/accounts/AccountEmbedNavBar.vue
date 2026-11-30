<template>
  <div class="account-embed-nav" role="tablist" aria-label="嵌入页导航">
    <div class="account-embed-nav__shell">
      <button
        v-for="w in navItems"
        :key="w.key"
        type="button"
        role="tab"
        :class="['account-embed-nav__item', { 'account-embed-nav__item--active': modelValue === w.key }]"
        :aria-selected="modelValue === w.key"
        :title="w.title"
        @click="f(w.key)"
      >
        <span class="account-embed-nav__label">{{ w.label }}</span>
        <span v-if="w.key === 'im'" class="account-embed-nav__hint">鱼小铺</span>
        <span v-else-if="w.key === 'goofishIm'" class="account-embed-nav__hint">主站</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { _n as navItems } from './embed-utils.js'

defineOptions({ name: 'AccountEmbedNavBar' })

const props = defineProps({
  modelValue: { type: String, default: 'desk' }
})
const emit = defineEmits(['update:modelValue', 'change'])

function f(x) {
  if (x !== props.modelValue) {
    emit('update:modelValue', x)
    emit('change', x)
  }
}
</script>

<style scoped>
account-embed-nav{flex-shrink:0;position:relative;z-index:10;box-sizing:border-box;padding:8px 0 0;background:#fff;border-top:1px solid #f0f0f0}.account-embed-nav__shell{display:flex;align-items:stretch;gap:8px;padding:8px;border-radius:8px;background:#fff;border:1px solid #f0f0f0;box-sizing:border-box}.account-embed-nav__item{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;margin:0;padding:8px 10px;min-height:40px;border:1px solid transparent;border-radius:6px;font-size:13px;line-height:1.35;font-weight:400;color:#595959;background:#f5f5f5;cursor:pointer;user-select:none;outline:none;transition:color .22s ease,background-color .22s ease,border-color .22s ease}.account-embed-nav__item:not(.account-embed-nav__item--active):hover{color:#434343;background:#ebebeb}.account-embed-nav__item:focus-visible{box-shadow:0 0 0 2px var(--theme-primary-color-20, rgba(24, 144, 255, .2))}.account-embed-nav__item--active{color:var(--theme-primary-color, #1890ff);font-weight:500;background:var(--theme-primary-color-10, #e6f7ff);border-color:var(--theme-primary-color, #1890ff)}.account-embed-nav__label{white-space:nowrap}.account-embed-nav__hint{font-size:10px;line-height:1.2;font-weight:400;color:#8c8c8c}.account-embed-nav__item--active .account-embed-nav__hint{color:var(--theme-primary-color, #1890ff);opacity:.85}.home-container{display:flex;flex-direction:column;gap:8px;width:100%;min-width:0;box-sizing:border-box}.notification-card{border:none}.task-page-card.n-card>:deep(.n-card-content){min-height:0;display:flex;flex-direction:column;overflow:hidden}.task-page-card :deep(.n-card-header){flex-shrink:0;align-items:stretch}.task-page-card :deep(.n-card-header__main){flex:1 1 auto;min-width:0;width:100%;max-width:100%}.tasks-page-header{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0}.tasks-page-header__toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;width:100%;min-width:0}.tasks-header-actions{flex-shrink:0;margin-left:auto}
</style>
