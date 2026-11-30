<template>
  <!-- 顶部全局激光扫码声光反馈横条（纯桌面宽屏 USB/无线激光扫码枪免聚焦监听，点击关闭，无手机/手持端模拟器） -->
  <div v-if="scanFeedback.flashType && scanFeedback.lastScan" class="laser-toast" :class="scanFeedback.flashType" role="status" aria-live="polite">
    <b>{{ scanFeedback.flashType === 'err' ? '🚨 嘟嘟嘟 · 扫码拦截' : '🔫 滴！激光秒扫识别' }}</b>
    <span class="mono">[{{ scanFeedback.lastScan.kind }}] {{ scanFeedback.lastScan.code }}</span>
    <span>{{ scanFeedback.lastScan.msg }}</span>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { scanFeedback, triggerScanFeedback, onGlobalBarcodeScan, installGlobalWedgeScanner } from '../utils/scannerAudio.js'
import {
  store,
  go,
  scanBlindBinOrSku,
  scanOutboundMultiCode
} from '../store/warehouseStore.js'

const curBlind = computed(() => store.data.blindCycleSessions?.[0] || null)

function handleUniversalCode(raw) {
  const code = String(raw || '').trim()
  if (!code) return
  if (store.route === 'outbound' && store.data.outbounds?.[0]) {
    scanOutboundMultiCode(store.data.outbounds[0], code)
    return
  }
  if (store.route === 'stocktake' && curBlind.value?.phase === 'BLIND_SCANNING') {
    scanBlindBinOrSku(curBlind.value, code)
    return
  }
  if (/^LOC-/i.test(code)) {
    const bin = code.toUpperCase().replace(/^LOC-/, '')
    triggerScanFeedback({ code: `LOC-${bin}`, kind: '库位码', ok: true, msg: `定位库位 ${bin}` })
    go('locations', bin)
    return
  }
  const hitSku = (store.data.skus || []).find(s => s.code === code || s.sn === code)
  if (hitSku) {
    triggerScanFeedback({ code: hitSku.code, kind: '一物一码', ok: true, msg: `${hitSku.brand} ${hitSku.model} (${hitSku.location})` })
    return
  }
  triggerScanFeedback({ code, kind: '未知条码', ok: false, msg: '未匹配到在库单件或标准库位码' })
}

let offScan = null
onMounted(() => {
  installGlobalWedgeScanner()
  offScan = onGlobalBarcodeScan(handleUniversalCode)
})
onUnmounted(() => {
  if (offScan) offScan()
})
</script>

<style scoped>
.laser-toast {
  position: fixed;
  top: 66px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 140;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 13.5px;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.25);
  color: #fff;
}
.laser-toast.ok { background: #13794b; border: 2px solid #86efac; }
.laser-toast.warn { background: #b45309; border: 2px solid #fde68a; }
.laser-toast.err { background: #b91c1c; border: 2px solid #fca5a5; }
</style>
