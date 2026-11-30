<template>
  <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col overflow-hidden' : 'task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden'">
    <div :class="embedded ? 'h-full min-h-0 w-full flex flex-col' : 'task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col'">
      <n-card
        size="small"
        :segmented="!embedded"
        :bordered="!embedded"
        :class="embedded ? 'w-full min-w-0 flex-1 min-h-0' : 'notification-card task-page-card w-full min-w-0 flex-1 min-h-0'"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box', padding: embedded ? '0' : undefined }"
      >
        <template v-if="!embedded" #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-medium">📏 泛亚《四维行情参考表》</span>
                <span class="text-xs opacity-55">监听 / 秒拍 / 采购出价唯一法定天花板</span>
              </div>
              <n-space size="small" align="center">
                <n-input
                  v-model:value="kw"
                  size="small"
                  clearable
                  placeholder="搜机型名称 / 分类 / 编号"
                  style="width: 190px"
                />
                <n-button size="small" type="primary" @click="showModal = true">+ 发布新版行情</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial('PUR-N11')">▶ 本步短片</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('pricebook', 'PUR-N11')">？</n-button>
              </n-space>
            </div>
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 overflow-y-auto pr-1">
          <div style="display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 12px; align-items: start">
            <!-- 左栏：四维行情表 -->
            <n-card size="small" title="四维基准价位（参考 M · 首探 · 目标 · 绝不破上限 C）" segmented>
              <n-data-table
                :columns="columns"
                :data="filtered"
                :loading="loading"
                :bordered="true"
                size="small"
              />
            </n-card>

            <!-- 右栏：P3/P4 到货瑕疵拆项折损速查表（直接可见 + 快速调价入口） -->
            <div class="flex flex-col gap-3">
              <n-card size="small" title="🔧 P3 / P4 到货瑕疵拆项折损速查表（二次议价铁证锚点）" segmented>
                <div class="flex flex-col gap-2">
                  <div
                    v-for="(r, i) in P3_P4_CHEATSHEET"
                    :key="i"
                    class="p-2.5 rounded border flex flex-col gap-1"
                    style="border-color: var(--n-border-color)"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <strong class="text-xs">{{ r.defect }}</strong>
                      <n-tag size="tiny" type="error" :bordered="false">锚定减 {{ r.anchor }}</n-tag>
                    </div>
                    <div class="text-xs opacity-65">{{ r.note }}</div>
                  </div>
                </div>
              </n-card>
            </div>
          </div>
        </div>
      </n-card>
    </div>

    <n-modal v-model:show="showModal" preset="card" title="发布/调价新版本行情（仅主管或财务会计有权调整）" style="width: 540px">
      <n-form label-placement="left" label-width="115" size="small">
        <n-form-item label="机型编号"><n-input v-model:value="form.sku_code" placeholder="如 IP15P-256-NAT" /></n-form-item>
        <n-form-item label="机型全称"><n-input v-model:value="form.model_name" /></n-form-item>
        <n-form-item label="所属品类"><n-input v-model:value="form.category" placeholder="如 苹果手机 / 笔记本" /></n-form-item>
        <n-form-item label="成色基准线"><n-input v-model:value="form.condition_grade" placeholder="如 95新·无拆修" /></n-form-item>
        <n-form-item label="市场参考价 M(元)"><n-input-number v-model:value="form.ref_yuan" :min="1" style="width: 100%" /></n-form-item>
        <n-form-item label="首探出价(元)"><n-input-number v-model:value="form.initial_offer_yuan" :min="1" style="width: 100%" /></n-form-item>
        <n-form-item label="目标成交(元)"><n-input-number v-model:value="form.target_yuan" :min="1" style="width: 100%" /></n-form-item>
        <n-form-item label="最高上限 C(元)"><n-input-number v-model:value="form.ceiling_yuan" :min="1" style="width: 100%" /></n-form-item>
      </n-form>
      <template #footer>
        <div class="flex justify-end gap-2">
          <n-button size="small" @click="showModal = false">取消</n-button>
          <n-button size="small" type="primary" :loading="saving" @click="submitPublish">发布新版本行情</n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup>
import { computed, h, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NDataTable,
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NModal,
  NSpace,
  NTag,
  useMessage
} from 'naive-ui'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'
import { P3_P4_CHEATSHEET } from '@/data/tutorials.js'

defineOptions({ name: 'ProcurementPricebook' })
defineProps({ embedded: { type: Boolean, default: false } })

const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const kw = ref('')
const items = ref([])

const form = reactive({
  sku_code: 'IP15P-256-NAT',
  model_name: 'iPhone 15 Pro 256G 国行原色',
  category: '苹果手机',
  condition_grade: '95新·无拆修',
  ref_yuan: 5050,
  initial_offer_yuan: 4450,
  target_yuan: 4600,
  ceiling_yuan: 4750
})

const filtered = computed(() => {
  const s = kw.value.trim().toLowerCase()
  if (!s) return items.value
  return items.value.filter((i) => [i.model_name, i.category, i.sku_code].join(' ').toLowerCase().includes(s))
})

async function loadPricebook() {
  loading.value = true
  try {
    const res = await apiRequest('/api/pricebook')
    items.value = res?.items || []
  } catch (e) {
    message.warning(e?.message || '读取行情表失败')
  } finally {
    loading.value = false
  }
}

async function submitPublish() {
  saving.value = true
  try {
    const res = await apiRequest('/api/pricebook', { method: 'POST', body: form })
    items.value = res?.items || items.value
    showModal.value = false
    message.success('新版《四维行情参考表》发布成功，同步约束所有监控与采购单！')
  } catch (e) {
    message.warning(e?.message || '发布未成功（仅主管或财务会计可调价）')
  } finally {
    saving.value = false
  }
}

const columns = [
  {
    title: '机型与成色线',
    key: 'model_name',
    minWidth: 195,
    render: (r) =>
      h('div', null, [
        h('div', { class: 'font-medium text-xs' }, r.model_name),
        h('div', { class: 'text-xs opacity-60' }, `${r.sku_code} · ${r.condition_grade}`)
      ])
  },
  { title: '参考 M', key: 'ref_cents', width: 90, render: (r) => fmtYuan(r.ref_cents) },
  { title: '首探', key: 'initial_offer_cents', width: 85, render: (r) => fmtYuan(r.initial_offer_cents) },
  {
    title: '目标',
    key: 'target_cents',
    width: 85,
    render: (r) => h('span', { class: 'font-semibold text-green-500' }, fmtYuan(r.target_cents))
  },
  {
    title: '上限 C',
    key: 'ceiling_cents',
    width: 90,
    render: (r) =>
      h('span', { class: 'font-semibold', style: { color: 'var(--theme-primary-color, #f0a020)' } }, fmtYuan(r.ceiling_cents))
  },
  {
    title: '版本',
    key: 'version_no',
    width: 60,
    render: (r) => h(NTag, { size: 'tiny', bordered: false }, () => `v${r.version_no}`)
  },
  {
    title: '操作',
    key: 'op',
    width: 105,
    render: () =>
      h(
        NButton,
        { size: 'tiny', type: 'primary', secondary: true, onClick: () => router.push('/procurement/hits') },
        () => '建监听 →'
      )
  }
]

onMounted(loadPricebook)
</script>
