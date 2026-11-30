<script setup>
import { computed, onMounted, ref } from 'vue'
import { http } from '@/api/client.js'
import { APP_PRODUCT } from '@/utils/constants.js'

function useSxjkPageNotices() {
  let Kr = null
  let As = null
  const yi = ref(Kr ? { ...Kr } : {})
  const wi = ref(!!Kr)
  async function e({ force: n = !1 } = {}) {
    return As || (n && (Kr = null, wi.value = !1), !n && Kr ? (yi.value = { ...Kr }, wi.value = !0, Kr) : (As = http.post("/app/sxjk-page-notice/queryMap", { app_product: APP_PRODUCT }).then(i => (Kr = i && typeof i == "object" ? i : {}, yi.value = { ...Kr }, wi.value = !0, Kr)).catch(i => (console.warn("[useSxjkPageNotices] 加载失败", i), Kr = {}, yi.value = {}, wi.value = !0, Kr)).finally(() => {
      As = null
    }), As))
  }
  function t(n) {
    const i = String(n ?? "").trim()
    if (!i) return null
    const a = yi.value[i]
    return a?.mainText ? a : null
  }
  function r() {
    Kr = null
    wi.value = !1
    yi.value = {}
  }
  function o(n) {
    const i = n && typeof n == "object" ? n : {}
    return i.map && typeof i.map == "object" ? (Kr = { ...i.map }, yi.value = { ...Kr }, wi.value = !0, Promise.resolve(Kr)) : (r(), e({ force: !0 }))
  }
  return {
    map: yi,
    loaded: wi,
    ensureLoaded: e,
    getNotice: t,
    invalidateSxjkPageNoticeCache: r,
    applyPageNoticeFromSocket: o
  }
}

const props = defineProps({
  pageKey: {
    type: String,
    required: !0
  }
})
const { ensureLoaded, getNotice } = useSxjkPageNotices()
const notice = computed(() => getNotice(props.pageKey))
onMounted(() => {
  ensureLoaded()
})
</script>

<script>
import SxjkPageNoticeBanner from './SxjkPageNoticeBanner.vue'
export { SxjkPageNoticeBanner }
</script>

<template>
  <div v-if="notice" class="sxjk-page-notice-banner" :class="`sxjk-page-notice-banner--${notice.noticeType || 'warning'}`">
    <p class="sxjk-page-notice-banner__main">{{ notice.mainText }}</p>
    <p v-if="notice.subText" class="sxjk-page-notice-banner__sub">{{ notice.subText }}</p>
  </div>
</template>
