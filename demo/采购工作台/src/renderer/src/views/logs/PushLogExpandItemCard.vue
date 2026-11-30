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
  checked: { type: Boolean, default: false },
  disableAnimation: { type: Boolean, default: false },
  fullWidthImage: { type: Boolean, default: false }
})

const emit = defineEmits(['update:checked'])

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

const MAX_IMAGE_SIZE = 72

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

const imageStyle = computed(() =>
  props.fullWidthImage
    ? {
        width: '100%',
        maxWidth: '100%',
        height: 'auto',
        maxHeight: 'none',
        marginBottom: '0',
        borderRadius: '4px',
        background: 'var(--n-color-embedded)'
      }
    : {
        width: 'auto',
        maxWidth: `${MAX_IMAGE_SIZE}px`,
        maxHeight: `${MAX_IMAGE_SIZE}px`,
        marginBottom: '0',
        borderRadius: '4px',
        background: 'var(--n-color-embedded)'
      }
)

const imageProps = computed(() =>
  props.fullWidthImage
    ? {
        referrerPolicy: 'no-referrer',
        style: { width: '100%', maxWidth: '100%', height: 'auto', objectFit: 'cover' }
      }
    : {
        referrerPolicy: 'no-referrer',
        style: { maxWidth: `${MAX_IMAGE_SIZE}px`, maxHeight: `${MAX_IMAGE_SIZE}px`, objectFit: 'contain' }
      }
)

function toggleExpand() {
  expanded.value = !expanded.value
}

function updateChecked(value) {
  emit('update:checked', value)
}

function imageItemStyle(index) {
  return {
    ...imageStyle.value,
    marginBottom: index < visiblePics.value.length - 1 ? (props.fullWidthImage ? '6px' : '4px') : '0',
    borderRadius: props.fullWidthImage ? '0' : imageStyle.value.borderRadius
  }
}
</script>

<template>
  <div
    class="push-log-expand-item flex flex-col min-w-0 h-full rounded-[6px] box-border"
    :class="{
      'push-log-expand-item--no-anim': disableAnimation,
      'push-log-expand-item--interactive': !disableAnimation,
      'push-log-expand-item--full-img': fullWidthImage,
      'px-2 py-2': !fullWidthImage
    }"
    :style="disableAnimation ? undefined : { animationDelay: `${Math.min(index, 36) * 0.042}s` }"
  >
    <div
      v-if="fullWidthImage"
      class="push-log-expand-full-gallery w-full min-w-0 relative overflow-hidden rounded-t-[6px]"
    >
      <template v-if="picUrls.length > 0">
        <n-image-group class="push-log-expand-gallery push-log-expand-gallery--full block w-full">
          <n-image
            v-for="(picUrl, picIndex) in visiblePics"
            :key="`${itemId}-full-${picIndex}`"
            :src="picUrl"
            object-fit="cover"
            lazy
            class="w-full"
            :img-props="imageProps"
            :style="imageItemStyle(picIndex)"
          />
        </n-image-group>
        <button
          v-if="hiddenPicCount > 0 && !expanded"
          type="button"
          class="push-log-expand-pic-more"
          :title="`还有 ${hiddenPicCount} 张图，点击展开`"
          @click.stop="toggleExpand"
        >
          +{{ hiddenPicCount }}
        </button>
        <button
          v-else-if="hiddenPicCount > 0 && expanded"
          type="button"
          class="push-log-expand-pic-collapse text-xs opacity-60 mt-1 ml-2 mb-1"
          @click.stop="toggleExpand"
        >
          收起多图
        </button>
      </template>
      <div v-else class="push-log-expand-noimg text-xs opacity-50 py-10 px-2 text-center w-full rounded-none border-0">
        无图
      </div>
      <div v-if="hasSeller" class="push-log-expand-seller-abs">
        <RenderVnode :render="() => ctx.renderSellerCorner(item, true)" />
      </div>
    </div>

    <div :class="fullWidthImage ? 'px-2 pt-2 pb-2 flex flex-col flex-1 min-w-0' : 'contents'">
      <div class="push-log-expand-card-top flex flex-row items-start justify-between gap-1.5 w-full min-w-0 mb-1.5">
        <div class="flex-shrink-0 pt-0.5 pr-1">
          <n-checkbox :checked="checked" @update:checked="updateChecked" />
        </div>
        <div v-if="fullWidthImage" class="min-w-0 flex-1" />
        <div
          v-else
          :class="hasSeller ? 'min-w-0 flex-shrink-0' : 'min-w-0 flex-1 w-full'"
        >
          <div
            v-if="picUrls.length > 0"
            class="push-log-expand-gallery-wrap w-fit max-w-full flex flex-col items-start min-h-[56px] relative"
          >
            <n-image-group class="push-log-expand-gallery push-log-expand-gallery--grid inline-block max-w-full">
              <n-image
                v-for="(picUrl, picIndex) in visiblePics"
                :key="`${itemId}-img-${picIndex}`"
                :src="picUrl"
                object-fit="contain"
                lazy
                :img-props="imageProps"
                :style="imageItemStyle(picIndex)"
              />
            </n-image-group>
            <button
              v-if="hiddenPicCount > 0 && !expanded"
              type="button"
              class="push-log-expand-pic-more"
              :title="`还有 ${hiddenPicCount} 张图，点击展开`"
              @click.stop="toggleExpand"
            >
              +{{ hiddenPicCount }}
            </button>
            <button
              v-else-if="hiddenPicCount > 0 && expanded"
              type="button"
              class="push-log-expand-pic-collapse text-xs opacity-60 mt-0.5"
              @click.stop="toggleExpand"
            >
              收起多图
            </button>
          </div>
          <div
            v-else
            class="push-log-expand-noimg text-xs opacity-50 py-2 px-2 rounded-[4px] text-left w-fit max-w-full"
          >
            无图
          </div>
        </div>
        <div
          v-if="hasSeller && !fullWidthImage"
          class="min-w-0 max-w-[min(55%,13rem)] flex-shrink-0 flex flex-col items-end self-start"
        >
          <RenderVnode :render="() => ctx.renderSellerCorner(item, true)" />
        </div>
      </div>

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
