<script setup>
import { ref, computed, watch } from 'vue'
import { NSelect, NButton, useMessage } from 'naive-ui'

const props = defineProps({
  accountId: { type: [String, Number], default: "" },
  deliverId: { type: String, default: "" },
  deliverLabel: { type: String, default: "" },
  disabled: { type: Boolean, default: !1 }
})
const emit = defineEmits(["update:deliverId", "update:deliverLabel"])

const message = useMessage()
const loading = ref(!1)
const options = ref([])
const accountIdRef = computed(() => String(props.accountId || "").trim())

function p(b, g) {
  emit("update:deliverId", String(b || "").trim())
  emit("update:deliverLabel", String(g || b || "").trim())
}
function A() {
  p("", "")
}
async function N(b = {}) {
  const g = String(b.preferDeliverId ?? props.deliverId ?? "").trim()
  if (!accountIdRef.value) {
    options.value = []
    A()
    return
  }
  if (typeof window.api?.sxjkMiaopaiListDeliverAddress != "function") {
    message.error("当前环境无法获取收货地址")
    return
  }
  loading.value = !0
  try {
    const x = await window.api.sxjkMiaopaiListDeliverAddress({ accountId: accountIdRef.value })
    const O = x?.ok && Array.isArray(x.list) ? x.list : []
    options.value = O.map($ => ({ value: String($.addressId || "").trim(), label: String($.label || $.addressId || "").trim() })).filter($ => $.value)
    if (!options.value.length) {
      A()
      x?.ok ? message.warning("该账号没有收货地址") : message.warning(String(x?.error || "收货地址获取失败"))
      return
    }
    const R = g && options.value.find($ => $.value === g) || options.value[0]
    p(R.value, R.label)
  } catch (x) {
    options.value = []
    message.error(String(x?.message || x || "收货地址获取失败"))
  } finally {
    loading.value = !1
  }
}
function V(b) {
  const g = String(b || "").trim()
  const x = options.value.find(O => O.value === g)
  p(g, x?.label || g)
}
watch(accountIdRef, (b, g) => {
  if (!b) {
    options.value = []
    A()
    return
  }
  b !== String(g || "").trim() && N({ preferDeliverId: props.deliverId })
}, { immediate: !0 })
</script>

<template>
  <div class="miaopai-deliver-field w-full min-w-0 flex flex-col gap-1.5">
    <div class="text-xs leading-none text-[var(--n-text-color-2)]">收货地址</div>
    <n-select
      :value="deliverId || null"
      :options="options"
      :loading="loading"
      :disabled="disabled || !accountIdRef"
      filterable
      clearable
      placeholder="选择账号后自动拉取地址"
      class="w-full"
      @update:value="V"
    />
    <n-button size="tiny" tertiary :disabled="disabled || !accountIdRef" :loading="loading" @click="N({ preferDeliverId: '' })">{{ deliverId ? "重新获取" : "获取地址" }}</n-button>
    <p v-if="deliverLabel" class="text-xs opacity-70 m-0 leading-snug break-all">{{ deliverLabel }}</p>
  </div>
</template>
