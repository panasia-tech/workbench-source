<script setup>
import { ref, watch } from 'vue'
import { NModal, NButton, NInput, NSpin, NDivider, NSpace, NCheckboxGroup, NCheckbox, NImage, useMessage } from 'naive-ui'
import { getAccountDisplayName } from '@/utils/account.js'
import { normalizeErrorMsg } from '@/utils/format.js'
import { addGlobalGreeting } from '@/api/xySxjk.js'
import { fetchAllGlobalGreetings } from '@/utils/sxjk-im-test-config.js'

const props = defineProps({
  show: { type: Boolean, default: !1 },
  initialCheckedIds: { type: Array, default: () => [] },
  saveHint: { type: String, default: "保存后，勾选结果会写入当前表单。" },
  uploadAccountId: { type: String, default: "" }
})
const emit = defineEmits(["update:show", "confirmed", "catalog-updated"])

const message = useMessage()
const catalogLoading = ref(!1)
const greetings = ref([])
const checkedIds = ref([])
const textDraft = ref("")
const addingText = ref(!1)
const uploadingImage = ref(!1)
const imageFileInput = ref(null)
const uploadAccounts = ref([])
const uploadAccountId = ref("")
const uploadAccountIndex = ref(0)
const MAX_GREETINGS = 50

function O(a) {
  return Array.isArray(a?.items) ? a.items : Array.isArray(a) ? a : Array.isArray(a?.data?.items) ? a.data.items : Array.isArray(a?.data) ? a.data : []
}
function D() {
  const a = uploadAccounts.value
  if (!a.length) {
    uploadAccountId.value = ""
    return
  }
  const s = String(props.uploadAccountId || "").trim()
  const d = s ? a.findIndex(v => v.id === s) : -1
  d >= 0 ? uploadAccountIndex.value = d : uploadAccountIndex.value = Math.min(Math.max(0, uploadAccountIndex.value), a.length - 1)
  uploadAccountId.value = a[uploadAccountIndex.value]?.id || a[0]?.id || ""
}
async function R() {
  if (typeof window.api?.listAccounts != "function") {
    uploadAccounts.value = []
    uploadAccountId.value = ""
    return
  }
  try {
    const a = await window.api.listAccounts()
    const d = O(a).filter(v => v && String(v.id || "").trim()).filter(v => v.hasXianyuSession || v.loginCheckSessionValid === !0)
    uploadAccounts.value = d.map(v => ({ id: String(v.id), label: getAccountDisplayName(v, !0) }))
    D()
  } catch (a) {
    console.warn("[SxjkGreetingPickerModal] loadUploadAccounts", a)
    uploadAccounts.value = []
    uploadAccountId.value = ""
  }
}
async function loadCatalog() {
  catalogLoading.value = !0
  try {
    const a = await fetchAllGlobalGreetings()
    greetings.value = a
    emit("catalog-updated", a)
  } catch {
    greetings.value = []
    emit("catalog-updated", [])
  } finally {
    catalogLoading.value = !1
  }
}
function de(a) {
  const s = Math.floor(Number(a))
  if (!Number.isFinite(s) || s < 1) return
  const d = (checkedIds.value || []).map(v => Math.floor(Number(v))).filter(v => v > 0)
  d.includes(s) || d.push(s)
  checkedIds.value = d
}
async function ce() {
  const a = String(textDraft.value || "").trim().replace(/\s+/g, " ")
  if (!a) {
    message.warning("请先输入文本内容")
    return
  }
  if (greetings.value.length >= MAX_GREETINGS) {
    message.warning(`打招呼话术最多 ${MAX_GREETINGS} 条`)
    return
  }
  addingText.value = !0
  try {
    const s = await addGreeting({ greetingType: "text", textContent: a.slice(0, 4e3), imageUrl: null, imageWidth: null, imageHeight: null })
    textDraft.value = ""
    await loadCatalog()
    de(s.id)
    message.success("已添加并勾选")
  } catch (s) {
    message.error(normalizeErrorMsg(s) || "添加失败")
  } finally {
    addingText.value = !1
  }
}
async function addGreeting(e) {
  const n = await addGlobalGreeting(e, { custom: { silentError: !0 } })
  const r = qt(n)
  if (!r) throw new Error("新增失败，未返回话术 id")
  return r
}
function qt(e) {
  const n = e?.data && typeof e.data == "object" ? e.data : e
  const r = Math.floor(Number(n?.id))
  return !Number.isFinite(r) || r < 1 ? null : {
    id: r,
    greetingType: n.greetingType === "image" ? "image" : "text",
    textContent: String(n.textContent ?? ""),
    imageUrl: n.imageUrl != null ? String(n.imageUrl) : null,
    imageWidth: n.imageWidth != null ? Number(n.imageWidth) : null,
    imageHeight: n.imageHeight != null ? Number(n.imageHeight) : null
  }
}
async function Y(a) {
  const s = a?.target
  const d = s?.files?.[0]
  if (s && (s.value = ""), !d) return
  if (typeof window.api?.sxjkUploadGoofishChatImage != "function") {
    message.error("当前环境不支持上传到闲鱼")
    return
  }
  if (greetings.value.length >= MAX_GREETINGS) {
    message.warning(`打招呼话术最多 ${MAX_GREETINGS} 条`)
    return
  }
  await R()
  const v = String(uploadAccountId.value || props.uploadAccountId || "").trim()
  if (!v || !uploadAccounts.value.length) {
    message.warning("请先在「账号管理」登录闲鱼账号后再上传图片")
    return
  }
  uploadingImage.value = !0
  try {
    const Z = await new Promise((ve, we) => {
      const ee = new FileReader()
      ee.onload = () => ve(ee.result)
      ee.onerror = () => we(new Error("读取文件失败"))
      ee.readAsDataURL(d)
    })
    const ge = String(Z).split(",")[1] || ""
    if (!ge) {
      message.error("无法读取图片")
      return
    }
    const G = await window.api.sxjkUploadGoofishChatImage({ dataBase64: ge, filename: d.name || "upload.png", mimeType: d.type || "image/png", mode: "account", accountId: v })
    if (!G?.ok) {
      message.error(String(G?.msg || G?.message || "上传失败"))
      return
    }
    const K = String(G.url || "").trim()
    const W = Number(G.width)
    const le = Number(G.height)
    if (!K || !/^https:\/\//i.test(K) || !Number.isFinite(W) || W < 1 || !Number.isFinite(le) || le < 1) {
      message.error("上传结果无效，请重试")
      return
    }
    const ke = await addGreeting({ greetingType: "image", textContent: "", imageUrl: K.slice(0, 2048), imageWidth: Math.floor(W), imageHeight: Math.floor(le) })
    await loadCatalog()
    de(ke.id)
    message.success("图片已添加并勾选")
  } catch (Z) {
    message.error(normalizeErrorMsg(Z) || "上传失败")
  } finally {
    uploadingImage.value = !1
  }
}
function fe() {
  R().then(() => {
    if (!uploadAccounts.value.length) {
      message.warning("请先在「账号管理」登录闲鱼账号后再上传图片")
      return
    }
    imageFileInput.value?.click?.()
  })
}
function me() {
  const a = uploadAccounts.value
  if (a.length < 2) {
    message.warning("只有一个可用账号，请先到账号管理登录更多账号")
    return
  }
  uploadAccountIndex.value = (uploadAccountIndex.value + 1) % a.length
  uploadAccountId.value = a[uploadAccountIndex.value]?.id || ""
  message.info(`已切换到 ${a[uploadAccountIndex.value]?.label || "下一个账号"}`)
}
function E() {
  emit("update:show", !1)
}
function H() {
  const a = (checkedIds.value || []).map(v => Math.floor(Number(v))).filter(v => v > 0)
  const s = new Set()
  const d = a.filter(v => s.has(v) ? !1 : (s.add(v), !0))
  emit("confirmed", d)
  emit("update:show", !1)
}
watch(() => props.show, a => {
  a && (checkedIds.value = (Array.isArray(props.initialCheckedIds) ? props.initialCheckedIds : []).map(s => Math.floor(Number(s))).filter(s => s > 0), textDraft.value = "", R(), loadCatalog())
})
</script>

<template>
  <n-modal
    :show="show"
    preset="card"
    title="选择打招呼内容"
    :bordered="false"
    :segmented="{ content: true, footer: 'soft' }"
    :style="{ width: 'min(540px, 94vw)' }"
    :mask-closable="!catalogLoading && !addingText && !uploadingImage"
    @update:show="v => emit('update:show', v)"
  >
    <template #footer>
      <n-space justify="end">
        <n-button :disabled="catalogLoading || addingText || uploadingImage" @click="E"> 取消 </n-button>
        <n-button type="primary" :disabled="catalogLoading || addingText || uploadingImage" @click="H"> 确定 </n-button>
      </n-space>
    </template>
    <p class="text-xs opacity-70 m-0 mb-2 leading-relaxed"> 可多选已有话术，也可在下方快捷新增（写入全局话术库）。{{ saveHint }}</p>
    <div class="sxjk-greeting-picker-quick mb-3 rounded-md border border-[var(--n-border-color)] px-3 py-2.5">
      <div class="text-xs font-medium text-[var(--n-text-color-2)] mb-2">快捷新增</div>
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <n-input
            v-model:value="textDraft"
            size="small"
            placeholder="输入一句文本话术"
            class="flex-1 min-w-[10rem]"
            :disabled="addingText || uploadingImage"
            @keydown.enter.prevent="ce"
          />
          <n-button size="small" type="primary" :loading="addingText" :disabled="uploadingImage" @click="ce"> 添加文本 </n-button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <n-button size="small" secondary :loading="uploadingImage" :disabled="addingText" @click="fe"> 上传图片 </n-button>
          <n-button v-if="uploadAccounts.length > 1" size="small" tertiary :disabled="uploadingImage || addingText" @click="me"> 换上传账号 </n-button>
          <span v-if="uploadAccountId && uploadAccounts.length" class="text-xs text-[var(--n-text-color-3)]"> 图片走账号：{{ uploadAccounts.find(d => d.id === uploadAccountId)?.label || uploadAccountId }}</span>
        </div>
      </div>
      <input
        ref="imageFileInput"
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
        class="hidden"
        @change="Y"
      />
    </div>
    <n-divider class="!my-2" />
    <n-spin :show="catalogLoading">
      <n-space style="max-height: min(46vh, 380px)">
        <n-checkbox-group v-if="greetings.length" v-model:value="checkedIds" class="flex flex-col gap-3 sxjk-greeting-picker-checkbox-group">
          <n-checkbox v-for="d in greetings" :key="'gpick-' + d.id" :value="Number(d.id)" class="sxjk-greeting-picker-row">
            <div class="flex flex-col gap-1.5 min-w-0 max-w-full items-start">
              <span class="text-xs text-[var(--n-text-color-3)]">#{{ d.id }}</span>
              <n-image
                v-if="d.greetingType === 'image' && String(d.imageUrl || '').trim()"
                :src="String(d.imageUrl).trim()"
                :preview-src="String(d.imageUrl).trim()"
                alt="打招呼图片"
                class="sxjk-greeting-picker-img"
                object-fit="contain"
                lazy
                :img-props="{ referrerPolicy: 'no-referrer', class: 'sxjk-greeting-picker-img__el' }"
              />
              <span v-else-if="d.greetingType === 'image'" class="text-xs text-[var(--n-text-color-3)]"> 图片模板暂无地址 </span>
              <span v-else class="text-sm leading-snug break-words text-[var(--n-text-color-1)]">{{ String(d.textContent || '').trim() || "（空文本）" }}</span>
            </div>
          </n-checkbox>
        </n-checkbox-group>
        <p v-else-if="!catalogLoading" class="text-xs m-0 text-[var(--n-text-color-3)]"> 暂无话术，可用上方快捷新增，或到「全局配置」→「打招呼」管理。 </p>
      </n-space>
    </n-spin>
  </n-modal>
</template>
