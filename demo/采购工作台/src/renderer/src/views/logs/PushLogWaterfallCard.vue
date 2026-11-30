<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NCheckbox, NImage, NImageGroup, useMessage } from 'naive-ui'
import RenderVnode from '@/components/RenderVnode.vue'
import PushLogItemTitle from './PushLogItemTitle.vue'
import PushLogGreetingButton from './PushLogGreetingButton.vue'
import PushLogGoofishPlaywrightDropdown from './PushLogGoofishPlaywrightDropdown.vue'
import PushLogLockOrderDropdown from './PushLogLockOrderDropdown.vue'
import PushLogStrongChatDropdown from './PushLogStrongChatDropdown.vue'
import { usePushLogContext } from './push-log-context.js'

const props = defineProps({
  item: { type: Object, required: true },
  row: { type: Object, required: true },
  index: { type: Number, default: 0 },
  checked: { type: Boolean, default: false }
})

const emit = defineEmits(['update:checked', 'image-load'])

const ctx = usePushLogContext()
const router = useRouter()
const message = useMessage()
const expanded = ref(false)
const promoting = ref(false)

async function promoteToOrder() {
  if (promoting.value || !itemId.value) return
  promoting.value = true
  try {
    const res = await window.api?.promotePushItemToCase?.({
      hitId: props.item?.hitId || '',
      itemId: itemId.value,
      title: String(props.item?.title || ''),
      price: String(props.item?.price || ''),
      pic: pic.value,
      pics: picUrls.value,
      city: String(props.item?.city || ''),
      seller: String(props.item?.seller || ''),
      sellerUserId: String(props.item?.sellerUserId || ''),
      taskId: String(props.row?.taskId || ''),
      keyword: String(props.row?.keyword || '')
    })
    if (res?.ok && res?.case_id) {
      message.success(res.already_existed ? '已关联采购单，正在进入办理' : '已锁10图并转入采购单')
      router.push(`/procurement/orders/${res.case_id}`)
    } else {
      message.warning(res?.message || '转采购单失败')
    }
  } catch (e) {
    message.error(String(e?.message || '转采购单失败'))
  } finally {
    promoting.value = false
  }
}

const picUrls = computed(() => ctx.itemPicUrls(props.item))
const visiblePics = computed(() =>
  expanded.value || picUrls.value.length <= 1 ? picUrls.value : picUrls.value.slice(0, 1)
)
const hiddenPicCount = computed(() => Math.max(0, picUrls.value.length - 1))
const hasSeller = computed(() => {
  const item = props.item
  return !!(
    String(item?.sellerPlainUserId || item?.sellerUserId || item?.sellerBlacklistId || '').trim() ||
    String(item?.seller || '').trim()
  )
})
const itemId = computed(() => String(props.item?.itemId || '').trim())
const prefSellerKey = computed(() =>
  String(props.item?.sellerBlacklistId || props.item?.sellerUserId || '').trim()
)
const pic = computed(() =>
  String((ctx.listingPicUrlsForDisplay(props.item)[0] || props.item?.pic || '')).trim()
)

function toggleExpand() {
  expanded.value = !expanded.value
}

function updateChecked(value) {
  emit('update:checked', value)
}

function handleImageLoad() {
  emit('image-load')
}

const imageProps = {
  referrerPolicy: 'no-referrer',
  class: 'push-log-wf-card__img',
  onLoad: handleImageLoad
}
</script>

<template>
  <div class="push-log-wf-card flex flex-col min-w-0 rounded-[6px] overflow-hidden box-border">
    <div class="push-log-wf-card__media relative w-full min-w-0">
      <template v-if="visiblePics.length">
        <n-image-group>
          <n-image
            v-for="(picUrl, picIndex) in visiblePics"
            :key="`${itemId}-wf-${picIndex}`"
            class="push-log-wf-card__nimg"
            :src="picUrl"
            object-fit="cover"
            lazy
            :img-props="imageProps"
          />
        </n-image-group>
        <button
          v-if="hiddenPicCount > 0 && !expanded"
          type="button"
          class="push-log-wf-card__pic-more"
          :title="`还有 ${hiddenPicCount} 张图，点击展开`"
          @click.stop="toggleExpand"
        >
          +{{ hiddenPicCount }}
        </button>
        <button
          v-else-if="hiddenPicCount > 0 && expanded"
          type="button"
          class="push-log-wf-card__pic-collapse"
          @click.stop="toggleExpand"
        >
          收起多图
        </button>
      </template>
      <div v-else class="push-log-wf-card__noimg">无图</div>
      <div class="push-log-wf-card__check">
        <n-checkbox :checked="checked" @update:checked="updateChecked" />
      </div>
      <div v-if="hasSeller" class="push-log-wf-card__seller">
        <RenderVnode :render="() => ctx.renderSellerCorner(item, true)" />
      </div>
    </div>

    <div class="push-log-wf-card__body flex flex-col flex-1 min-w-0 px-2 pt-2 pb-2">
      <PushLogItemTitle
        :title="String(item.title || '').trim()"
        :item-id="itemId"
        compact
      />
      <div class="push-log-expand-item-footer mt-auto min-w-0 w-full flex flex-col">
        <RenderVnode :render="() => ctx.renderItemMeta(item)" />
        <div class="flex flex-wrap items-center gap-1 shrink-0 pt-0.5">
          <PushLogGoofishPlaywrightDropdown
            :url="ctx.goofishItemUrl(item.itemId)"
            fail-kind="item"
            button-text="详情"
            button-type="primary"
          />
          <PushLogLockOrderDropdown
            :item-id="itemId"
            :plain-seller-id="String(item.sellerPlainUserId || '').trim()"
            :pref-seller-key="prefSellerKey"
            :listing-nick="String(item.seller || '').trim()"
            :listing-avatar="String(item.sellerAvatar || '').trim()"
            :keyword="String(row.keyword || '')"
            :title="String(item.title || '')"
            :price="String(item.price != null ? item.price : '')"
            :city="String(item.city || '')"
            :pic="pic"
            button-type="warning"
          />
          <PushLogStrongChatDropdown
            :item-id="itemId"
            :plain-seller-id="String(item.sellerPlainUserId || '').trim()"
            :pref-seller-key="prefSellerKey"
            :listing-nick="String(item.seller || '').trim()"
            :listing-avatar="String(item.sellerAvatar || '').trim()"
          />
          <PushLogGreetingButton
            :item-id="itemId"
            :plain-seller-id="String(item.sellerPlainUserId || '').trim()"
            :pref-seller-key="prefSellerKey"
            :listing-nick="String(item.seller || '').trim()"
            :listing-avatar="String(item.sellerAvatar || '').trim()"
          />
          <n-button
            size="tiny"
            type="default"
            ghost
            :disabled="!itemId"
            @click="ctx.blacklistSellerFromPush(item)"
          >
            拉黑商家
          </n-button>
          <n-button
            size="tiny"
            type="primary"
            secondary
            :loading="promoting"
            :disabled="!itemId"
            @click.stop="promoteToOrder"
          >
            转采购单
          </n-button>
        </div>
      </div>
    </div>
  </div>
</template>
