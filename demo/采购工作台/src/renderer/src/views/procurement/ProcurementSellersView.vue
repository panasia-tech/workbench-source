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
                <span class="font-medium">收藏卖家 & 黑名单池</span>
                <span class="text-xs opacity-55">个人/团队直收卖家双向联动店铺上新 · 拉黑互斥拦截</span>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-button size="small" secondary @click="router.push('/shop-monitors')">咸鱼原版店铺监听</n-button>
                <n-button size="small" secondary type="primary" :loading="loading" @click="load">刷新</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial('PUR-N05')">▶ 本步短片</n-button>
                <n-button size="small" tertiary @click="procurement.openHelpDrawer('sellers', 'PUR-N05')">？</n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="procurement-sellers" />
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full overflow-y-auto pr-1">
          <n-spin :show="loading && !data.favorites.length && !data.blacklist.length">
            <div :style="{ display: 'grid', gridTemplateColumns: mode === 'all' ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)', gap: '12px', alignItems: 'start' }">
              <!-- 左栏：收藏优质卖家池 -->
              <n-card v-if="mode === 'all' || mode === 'favorites'" size="small" title="⭐ 收藏优质卖家池（双向联动店铺上新监听）" segmented>
                <div class="p-2.5 rounded border mb-3 flex flex-col gap-2" style="border-color: var(--n-border-color)">
                  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                    <n-input v-model:value="form.seller_id" size="small" placeholder="卖家 ID（可选，自动生成）" />
                    <n-input v-model:value="form.seller_nick" size="small" placeholder="卖家昵称（必填）" />
                    <n-input v-model:value="form.category_focus" size="small" placeholder="主营品类（如 Sony相机/苹果）" />
                    <n-select
                      v-model:value="form.visibility_scope"
                      size="small"
                      :options="[
                        { label: '个人私藏', value: 'personal' },
                        { label: '团队共享优质卖家', value: 'team' }
                      ]"
                    />
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1">
                    <n-checkbox v-model:checked="form.enable_shop_monitor">
                      自动开启闲鱼监控店铺上新盯梢
                    </n-checkbox>
                    <n-button size="small" type="primary" :loading="saving" @click="saveFavorite">保存并同步</n-button>
                  </div>
                </div>

                <div class="flex flex-col gap-2">
                  <div
                    v-for="s in data.favorites"
                    :key="s.seller_id"
                    class="p-2.5 rounded border flex flex-col gap-1"
                    style="border-color: var(--n-border-color)"
                  >
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <strong class="text-xs">{{ s.seller_nick }} ({{ s.seller_id }})</strong>
                      <n-space size="small">
                        <n-tag
                          size="tiny"
                          :type="s.visibility_scope === 'team' ? 'info' : 'default'"
                          :bordered="false"
                        >
                          {{ s.visibility_scope === 'team' ? '团队共享' : '个人私藏' }}
                        </n-tag>
                        <n-tag v-if="s.shop_monitor_id" size="tiny" type="success" :bordered="false">
                          🏪 店铺监控 {{ s.shop_monitor_id }}
                        </n-tag>
                      </n-space>
                    </div>
                    <div class="text-xs opacity-65">
                      主营：{{ s.category_focus || '通用数码' }} · 累计合作 {{ s.total_deals }} 单
                      <template v-if="s.notes"> · {{ s.notes }}</template>
                    </div>
                  </div>
                </div>
              </n-card>

              <!-- 右栏：卖家黑名单 -->
              <n-card v-if="mode === 'all' || mode === 'blacklist'" size="small" title="🚫 卖家黑名单（与店铺监控自动互斥，自动剔除所有轮询）" segmented>
                <div class="flex gap-1.5 mb-3">
                  <n-input v-model:value="blForm.user_id" size="small" placeholder="卖家编号" />
                  <n-input v-model:value="blForm.nick" size="small" placeholder="卖家昵称" />
                  <n-input v-model:value="blForm.reason" size="small" placeholder="拉黑理由" />
                  <n-button size="small" type="error" :loading="saving" @click="addBl">拉黑</n-button>
                </div>

                <div class="flex flex-col gap-2">
                  <div
                    v-for="b in data.blacklist"
                    :key="b.user_id"
                    class="p-2.5 rounded border flex flex-col gap-1"
                    style="border-color: rgba(208, 48, 80, 0.35); background: rgba(208, 48, 80, 0.06)"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <strong class="text-xs">{{ b.nick }} ({{ b.user_id }})</strong>
                      <n-button size="tiny" secondary @click="removeBl(b.user_id)">移出黑名单</n-button>
                    </div>
                    <div class="text-xs" style="color: #d03050">拉黑理由：{{ b.reason }}</div>
                  </div>
                </div>
              </n-card>
            </div>
          </n-spin>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NCard, NCheckbox, NInput, NSelect, NSpace, NSpin, NTag, useMessage } from 'naive-ui'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import { apiRequest } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'ProcurementSellers' })
defineProps({
  embedded: { type: Boolean, default: false },
  mode: { type: String, default: 'all' }
})

const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const saving = ref(false)
const data = ref({ favorites: [], blacklist: [] })

const form = reactive({
  seller_id: '',
  seller_nick: '',
  category_focus: '',
  visibility_scope: 'team',
  enable_shop_monitor: true
})

const blForm = reactive({ user_id: '', nick: '', reason: '' })

async function load() {
  loading.value = true
  try {
    const res = await apiRequest('/api/sellers')
    data.value = res.data || { favorites: [], blacklist: [] }
  } catch (e) {
    message.warning(e?.message || '读取卖家池失败')
  } finally {
    loading.value = false
  }
}

async function saveFavorite() {
  saving.value = true
  try {
    const res = await apiRequest('/api/sellers/favorites', { method: 'POST', body: form })
    data.value = res.data
    form.seller_id = ''
    form.seller_nick = ''
    message.success('卖家池已更新并同步监控配置！')
  } catch (e) {
    message.warning(e?.message || '保存收藏卖家失败')
  } finally {
    saving.value = false
  }
}

async function addBl() {
  saving.value = true
  try {
    const res = await apiRequest('/api/sellers/blacklist', { method: 'POST', body: blForm })
    if (res?.data?.blacklist) {
      data.value = res.data
    } else {
      await load()
    }
    blForm.user_id = ''
    blForm.nick = ''
    blForm.reason = ''
    message.warning('已加入黑名单并自动停用对应店铺监听')
  } catch (e) {
    message.warning(e?.message || '拉黑失败')
  } finally {
    saving.value = false
  }
}

async function removeBl(uid) {
  saving.value = true
  try {
    const res = await apiRequest(`/api/sellers/blacklist/${encodeURIComponent(uid)}`, { method: 'DELETE' })
    data.value = res.data
    message.success('已从黑名单移出')
  } catch (e) {
    message.warning(e?.message || '移出黑名单失败')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
