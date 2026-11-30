<script setup>
import { ref, computed, watch, h, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  NCard,
  NTabs,
  NTabPane,
  NButton,
  NSpace,
  NForm,
  NFormItem,
  NInput,
  NRadioGroup,
  NRadio,
  NModal,
  NDropdown,
  NDataTable,
  NPagination,
  NImage,
  NAvatar,
  useMessage,
  useDialog
} from 'naive-ui'
import { useAppTheme } from '@/composables/useAppTheme.js'
import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue'
import { normalizeErrorMsg } from '@/utils/format.js'
import {
  getAccountDisplayName,
  pickAccountMeta,
  normalizeAccountMeta,
  isAccountLoggedIn
} from '@/utils/account.js'
import { applySellerBlacklistPatch } from '@/utils/seller-blacklist.js'
import {
  getGlobalGreeting,
  addGlobalGreeting,
  updateGlobalGreeting,
  removeGlobalGreeting,
  getSellerBlacklist,
  replaceSellerBlacklist,
  removeSellerBlacklist,
  getSellerBlacklistKeys
} from '@/api/xySxjk.js'
import DingtalkSettingsPane from './basic-config/DingtalkSettingsPane.vue'
import { useProcurementStore } from '@/stores/procurement.js'

defineOptions({ name: 'BasicConfig' })
const procurement = useProcurementStore()

const GREETING_MAX_COUNT = 50
const GUEST_OPTION_KEY = '__guest__'
const GREETING_SCROLL_X = 720
const BLACKLIST_SCROLL_X = 720

const message = useMessage()
const dialog = useDialog()
const route = useRoute()

const loading = ref(!0)
const activeTab = ref('dingtalk')
const allowedTabs = new Set(['greeting', 'blacklist', 'dingtalk'])

function syncTabFromQuery() {
  const tab = route.query.tab
  typeof tab == 'string' && allowedTabs.has(tab) && (activeTab.value = tab)
}

const blacklistRows = ref([])
const blacklistCheckedKeys = ref([])
const greetingTypeOptions = [
  { label: '文本', value: 'text' },
  { label: '图片', value: 'image' }
]
const greetingRows = ref([])
const greetingPage = ref(1)
const greetingPageSize = ref(15)
const greetingTotal = ref(0)
const greetingLoading = ref(!1)
const greetingCheckedRowKeys = ref([])
let greetingSubmitSeq = 0
const greetingModalShow = ref(!1)
const greetingModalMode = ref('add')
const greetingSaving = ref(!1)
const greetingUploading = ref(!1)
const greetingUploadError = ref('')
const greetingForm = ref({
  id: null,
  greetingType: 'text',
  textContent: '',
  imageUrl: '',
  imageWidth: null,
  imageHeight: null
})
const greetingFileInputRef = ref(null)
const greetingUploadAccountId = ref('')
const greetingUploadAccounts = ref([])
const greetingUploadAccountIndex = ref(0)
const hasGreetingUploadAccounts = computed(() => greetingUploadAccounts.value.length > 0)
const blacklistPage = ref(1)
const blacklistPageSize = ref(20)
const blacklistTotal = ref(0)
const blacklistLoading = ref(!1)
let blacklistSubmitSeq = 0
const guestCookieReady = ref(!1)
const accountOptions = ref([])
const hasAnyAccountOption = computed(() => accountOptions.value.some(opt => !opt.disabled))

function isAccountSelectable(meta) {
  return isAccountLoggedIn(meta)
}

async function loadGuestCookieReady() {
  guestCookieReady.value = !1
  if (typeof window.api?.getXianyuMtopCookieForTask == 'function')
    try {
      const res = await window.api.getXianyuMtopCookieForTask({ mode: 'guest' })
      guestCookieReady.value = !!(res?.ok && String(res.cookie || '').trim())
    } catch {
      guestCookieReady.value = !1
    }
}

async function loadAccountOptions() {
  await loadGuestCookieReady()
  const options = []
  if (guestCookieReady.value && options.push({ label: '游客', key: GUEST_OPTION_KEY, disabled: !1 }),
    typeof window.api?.listAccounts == 'function')
    try {
      const res = await window.api.listAccounts(),
        items = extractItems(res).filter(a => a && String(a.id || '').trim())
      for (const item of items) {
        const meta = pickAccountMeta(item)
        meta &&
          options.push({
            label: normalizeAccountMeta(meta.meta, meta.id, !0),
            key: meta.id,
            disabled: !isAccountSelectable(meta.meta)
          })
      }
    } catch {}
  accountOptions.value = options
}

function handleSelectOpenWithAccount(key, row) {
  const userId = String(row?.userId || row?.plainUserId || '').trim()
  if (!userId) {
    message.warning('没有卖家 ID')
    return
  }
  const url = `https://www.goofish.com/personal?userId=${encodeURIComponent(userId)}`,
    optionKey = String(key || '').trim()
  if (optionKey === GUEST_OPTION_KEY) {
    if (!guestCookieReady.value) {
      message.warning('游客还没有可用登录状态，请先在全域监听完成游客授权')
      return
    }
    openSellerPage(url, GUEST_OPTION_KEY)
    return
  }
  if (optionKey && accountOptions.value.find(opt => String(opt.key) === optionKey)?.disabled) {
    message.warning('该账号未登录或已过期，请到「账号管理」重新登录')
    return
  }
  openSellerPage(url, optionKey)
}

function normalizeLocalBlacklistItems(list) {
  return (Array.isArray(list) ? list : [])
    .map(item => {
      const userId = String(item?.userId ?? '').trim(),
        plainUserId = String(item?.plainUserId ?? '').trim(),
        row = {
          userId,
          nick: item?.nick != null ? String(item.nick).trim() : '',
          addedAt: item?.addedAt != null ? String(item.addedAt).trim() : ''
        }
      plainUserId && plainUserId !== userId && (row.plainUserId = plainUserId)
      const avatar = item?.avatar != null ? String(item.avatar).trim().slice(0, 512) : ''
      return avatar && (row.avatar = avatar), row
    })
    .filter(row => row.userId)
}

async function loadGreetings() {
  const seq = ++greetingSubmitSeq,
    page = Math.max(1, Number(greetingPage.value) || 1),
    pageSize = Math.min(100, Math.max(1, Number(greetingPageSize.value) || 15))
  greetingLoading.value = !0
  try {
    const res = await getGlobalGreeting({ page, pageSize, _t: Date.now() }, { custom: { silentError: !0 } })
    if (seq !== greetingSubmitSeq) return
    greetingRows.value = Array.isArray(res?.list) ? [...res.list] : []
    const total = res?.total
    greetingTotal.value = Number.isFinite(Number(total)) ? Number(total) : greetingRows.value.length
  } catch {
    if (seq !== greetingSubmitSeq) return
    greetingRows.value = []
    greetingTotal.value = 0
  } finally {
    seq === greetingSubmitSeq && (greetingLoading.value = !1)
  }
}

function onGreetingPageChange() {
  loadGreetings()
}

function onGreetingPageSizeChange() {
  greetingPage.value = 1, loadGreetings()
}

function resetGreetingForm() {
  greetingForm.value = {
    id: null,
    greetingType: 'text',
    textContent: '',
    imageUrl: '',
    imageWidth: null,
    imageHeight: null
  }
}

function extractItems(res) {
  return Array.isArray(res?.items)
    ? res.items
    : Array.isArray(res)
      ? res
      : Array.isArray(res?.data?.items)
        ? res.data.items
        : Array.isArray(res?.data)
          ? res.data
          : []
}

function syncGreetingUploadAccountSelection() {
  const list = greetingUploadAccounts.value
  if (!list.length) {
    greetingUploadAccountId.value = ''
    return
  }
  const idx = Math.min(Math.max(0, greetingUploadAccountIndex.value), list.length - 1)
  ;(greetingUploadAccountIndex.value = idx), (greetingUploadAccountId.value = list[idx].id)
}

async function loadGreetingUploadAccounts() {
  if (typeof window.api?.listAccounts != 'function') {
    greetingUploadAccounts.value = []
    greetingUploadAccountId.value = ''
    return
  }
  try {
    const res = await window.api.listAccounts(),
      items = extractItems(res)
        .filter(a => a && String(a.id || '').trim())
        .filter(a => a.hasXianyuSession || a.loginCheckSessionValid === !0)
    greetingUploadAccounts.value = items.map(a => ({ id: String(a.id), label: getAccountDisplayName(a, !0) }))
    const current = String(greetingUploadAccountId.value || '').trim(),
      idx = greetingUploadAccounts.value.findIndex(a => a.id === current)
    idx >= 0 ? (greetingUploadAccountIndex.value = idx) : (greetingUploadAccountIndex.value = 0),
      syncGreetingUploadAccountSelection()
  } catch (err) {
    console.warn('[BasicConfig] loadGreetingUploadAccounts failed', err),
      (greetingUploadAccounts.value = []),
      (greetingUploadAccountId.value = '')
  }
}

function handleSwitchUploadAccount() {
  const list = greetingUploadAccounts.value
  if (!list.length) {
    message.warning('请先在「账号管理」登录闲鱼账号')
    return
  }
  if (list.length < 2) {
    message.warning('当前只有一个可用账号，请先到「账号管理」登录其他账号后再试')
    return
  }
  ;(greetingUploadAccountIndex.value = (greetingUploadAccountIndex.value + 1) % list.length),
    syncGreetingUploadAccountSelection(),
    (greetingUploadError.value = '')
  const label = list[greetingUploadAccountIndex.value]?.label || '下一个账号'
  message.info(`已切换到 ${label}，请重新选择图片上传`)
}

function openAddGreetingModal() {
  if (greetingTotal.value >= GREETING_MAX_COUNT) {
    message.warning(`最多 ${GREETING_MAX_COUNT} 条`)
    return
  }
  resetGreetingForm(), (greetingModalMode.value = 'add'), loadGreetingUploadAccounts(), (greetingModalShow.value = !0)
}

function openEditGreetingModal(row) {
  ;(greetingModalMode.value = 'edit'),
    (greetingForm.value = {
      id: row.id,
      greetingType: row.greetingType === 'image' ? 'image' : 'text',
      textContent: String(row.textContent ?? ''),
      imageUrl: row.imageUrl ? String(row.imageUrl) : '',
      imageWidth:
        row.imageWidth != null && Number.isFinite(Number(row.imageWidth)) && Number(row.imageWidth) > 0
          ? Number(row.imageWidth)
          : null,
      imageHeight:
        row.imageHeight != null && Number.isFinite(Number(row.imageHeight)) && Number(row.imageHeight) > 0
          ? Number(row.imageHeight)
          : null
    }),
    loadGreetingUploadAccounts(),
    (greetingModalShow.value = !0)
}

function closeGreetingModal() {
  resetGreetingForm(), (greetingSaving.value = !1), (greetingUploading.value = !1), (greetingUploadError.value = '')
}

async function confirmGreetingModal() {
  if (greetingSaving.value) return
  const form = greetingForm.value,
    type = form.greetingType === 'image' ? 'image' : 'text'
  if (type === 'text') {
    if (!String(form.textContent ?? '').trim()) {
      message.warning('请填写文本内容')
      return
    }
  } else {
    const url = String(form.imageUrl || '').trim(),
      width = Number(form.imageWidth),
      height = Number(form.imageHeight)
    if (!url || !/^https:\/\//i.test(url)) {
      message.warning('请上传图片或填写 https 图片地址')
      return
    }
    if (!Number.isFinite(width) || width < 1 || !Number.isFinite(height) || height < 1) {
      message.warning('图片宽高无效，请重新上传')
      return
    }
  }
  greetingSaving.value = !0
  try {
    greetingModalMode.value === 'add'
      ? (await addGlobalGreeting(
          {
            greetingType: type,
            textContent: type === 'text' ? String(form.textContent ?? '').slice(0, 4e3) : '',
            imageUrl: type === 'image' ? String(form.imageUrl || '').trim() : null,
            imageWidth: type === 'image' ? Number(form.imageWidth) : null,
            imageHeight: type === 'image' ? Number(form.imageHeight) : null
          },
          { custom: { silentError: !0 } }
        ),
        message.success('已添加'))
      : (await updateGlobalGreeting(
          {
            id: form.id,
            greetingType: type,
            textContent: type === 'text' ? String(form.textContent ?? '').slice(0, 4e3) : '',
            imageUrl: type === 'image' ? String(form.imageUrl || '').trim() : null,
            imageWidth: type === 'image' ? Number(form.imageWidth) : null,
            imageHeight: type === 'image' ? Number(form.imageHeight) : null
          },
          { custom: { silentError: !0 } }
        ),
        message.success('已保存')),
      (greetingModalShow.value = !1),
      await loadGreetings()
  } catch (err) {
    message.error(normalizeErrorMsg(err) || '保存失败')
  } finally {
    greetingSaving.value = !1
  }
}

async function handleGreetingImageChange(e) {
  const input = e?.target,
    file = input?.files?.[0]
  if (input && (input.value = ''), !file) return
  if (typeof window.api?.sxjkUploadGoofishChatImage != 'function') {
    message.error('当前环境不支持上传到闲鱼')
    return
  }
  await loadGreetingUploadAccounts()
  const accountId = String(greetingUploadAccountId.value || '').trim()
  if (!accountId || !greetingUploadAccounts.value.length) {
    message.warning('请先在「账号管理」登录闲鱼账号后再上传图片')
    return
  }
  greetingUploading.value = !0
  greetingUploadError.value = ''
  try {
    const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        ;(reader.onload = () => resolve(reader.result)), (reader.onerror = () => reject(new Error('读取文件失败'))),
          reader.readAsDataURL(file)
      }),
      base64 = String(dataUrl).split(',')[1] || ''
    if (!base64) {
      message.error('无法读取图片')
      return
    }
    const res = await window.api.sxjkUploadGoofishChatImage({
      dataBase64: base64,
      filename: file.name || 'upload.png',
      mimeType: file.type || 'image/png',
      mode: 'account',
      accountId
    })
    if (!res?.ok) {
      const detail = String(res?.msg || res?.message || '上传失败').trim(),
        hint =
          greetingUploadAccounts.value.length > 1
            ? '请点「换账号重试」后重新上传'
            : '请先到「账号管理」确认账号已登录，或登录更多账号后切换重试'
      ;(greetingUploadError.value = `${detail}。${hint}`),
        console.warn('[greeting-image-upload]', { detail, accountId, debug: res?.debug, raw: res }),
        message.error('上传失败，请切换账号重试', { duration: 5e3 })
      return
    }
    ;(greetingForm.value.greetingType = 'image'),
      (greetingForm.value.textContent = ''),
      (greetingForm.value.imageUrl = String(res.url || '')),
      (greetingForm.value.imageWidth = Number.isFinite(Number(res.width)) ? Number(res.width) : null),
      (greetingForm.value.imageHeight = Number.isFinite(Number(res.height)) ? Number(res.height) : null),
      (greetingUploadError.value = ''),
      message.success('图片已上传')
  } catch (err) {
    const detail = normalizeErrorMsg(err) || '上传失败',
      hint =
        greetingUploadAccounts.value.length > 1
          ? '请点「换账号重试」后重新上传'
          : '请先到「账号管理」确认账号已登录，或登录更多账号后切换重试'
    ;(greetingUploadError.value = `${detail}。${hint}`),
      console.error('[greeting-image-upload]', err),
      message.error('上传失败，请切换账号重试', { duration: 5e3 })
  } finally {
    greetingUploading.value = !1
  }
}

async function handleUploadClick() {
  if ((await loadGreetingUploadAccounts(), !greetingUploadAccounts.value.length)) {
    message.warning('请先在「账号管理」登录闲鱼账号后再上传图片')
    return
  }
  greetingFileInputRef.value?.click?.()
}

function handleDeleteGreeting(row) {
  dialog.warning({
    title: '删除打招呼',
    content: '确定删除这条吗？',
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        return (
          await removeGlobalGreeting({ id: row.id }, { custom: { silentError: !0 } }),
          message.success('已删除'),
          (greetingCheckedRowKeys.value = greetingCheckedRowKeys.value.filter(id => id !== row.id)),
          await loadGreetings(),
          !0
        )
      } catch (err) {
        return message.error(normalizeErrorMsg(err) || '删除失败'), !1
      }
    }
  })
}

function handleBatchDeleteGreetings() {
  const ids = greetingCheckedRowKeys.value.map(id => Number(id)).filter(id => Number.isFinite(id) && id > 0)
  if (!ids.length) {
    message.warning('请先勾选要删除的行')
    return
  }
  dialog.warning({
    title: '批量删除',
    content: `确定删除选中的 ${ids.length} 条吗？`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        return (
          await removeGlobalGreeting({ ids }, { custom: { silentError: !0 } }),
          message.success(`已删除 ${ids.length} 条`),
          (greetingCheckedRowKeys.value = []),
          await loadGreetings(),
          !0
        )
      } catch (err) {
        return message.error(normalizeErrorMsg(err) || '删除失败'), !1
      }
    }
  })
}

function onGreetingRowKeysChange(keys) {
  greetingCheckedRowKeys.value = Array.isArray(keys) ? keys : []
}

const greetingColumns = computed(() => {
  const disabled = loading.value || greetingLoading.value || greetingSaving.value
  const page = Math.max(1, Number(greetingPage.value) || 1)
  const pageSize = Math.max(1, Number(greetingPageSize.value) || 15)
  const offset = (page - 1) * pageSize
  return [
    { type: 'selection', fixed: 'left', width: 44, disabled: () => disabled },
    {
      title: '序号',
      key: 'idx',
      width: 96,
      align: 'center',
      render(row, index) {
        return offset + index + 1
      }
    },
    {
      title: '类型',
      key: 'greetingType',
      width: 72,
      render(row) {
        return row.greetingType === 'image' ? '图片' : '文本'
      }
    },
    {
      title: '内容',
      key: 'body',
      minWidth: 280,
      ellipsis: { tooltip: !0 },
      render(row) {
        if (row.greetingType === 'image') {
          const src = String(row.imageUrl || '').trim()
          return src
            ? h(
                'div',
                { class: 'flex items-center gap-2 min-w-0' },
                [
                  h(NImage, {
                    src,
                    previewSrc: src,
                    width: 40,
                    height: 40,
                    objectFit: 'cover',
                    lazy: !0,
                    imgProps: { referrerPolicy: 'no-referrer', style: { borderRadius: '4px' } },
                    style: {
                      flexShrink: 0,
                      borderRadius: '4px',
                      border: '1px solid var(--n-border-color)',
                      overflow: 'hidden'
                    }
                  }),
                  h('span', { class: 'text-xs truncate' }, `${row.imageWidth ?? '—'}×${row.imageHeight ?? '—'}`)
                ]
              )
            : '—'
        }
        return String(row.textContent ?? '').trim() || '—'
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render(row) {
        return h(NSpace, { size: 'small', wrap: !1 }, {
          default: () => [
            h(
              NButton,
              { size: 'small', tertiary: !0, disabled, onClick: () => openEditGreetingModal(row) },
              { default: () => '编辑' }
            ),
            h(
              NButton,
              { size: 'small', secondary: !0, type: 'error', disabled, onClick: () => handleDeleteGreeting(row) },
              { default: () => '删除' }
            )
          ]
        })
      }
    }
  ]
})

async function loadBlacklist() {
  const seq = ++blacklistSubmitSeq,
    page = Math.max(1, Number(blacklistPage.value) || 1),
    pageSize = Math.min(100, Math.max(1, Number(blacklistPageSize.value) || 20))
  blacklistLoading.value = !0
  try {
    const res = await getSellerBlacklist({ page, pageSize, _t: Date.now() }, { custom: { silentError: !0 } })
    if (seq !== blacklistSubmitSeq) return
    blacklistRows.value = Array.isArray(res?.list) ? [...res.list] : []
    const total = res?.total
    blacklistTotal.value = Number.isFinite(Number(total)) ? Number(total) : blacklistRows.value.length
  } catch {
    if (seq !== blacklistSubmitSeq) return
    blacklistRows.value = []
    blacklistTotal.value = 0
  } finally {
    seq === blacklistSubmitSeq && (blacklistLoading.value = !1)
  }
}

function onBlacklistPageChange() {
  loadBlacklist()
}

function onBlacklistPageSizeChange() {
  blacklistPage.value = 1, loadBlacklist()
}

async function reloadAll() {
  loading.value = !0
  try {
    if (typeof window.api?.getAppConfig != 'function') {
      message.error('暂时无法读取')
      return
    }
    const cfgRes = await window.api.getAppConfig()
    if (cfgRes?.ok && cfgRes.config) {
      let serverCount = 0
      try {
        const keysRes = await getSellerBlacklistKeys({ custom: { silentError: !0 } })
        serverCount = Array.isArray(keysRes?.sellerKeys) ? keysRes.sellerKeys.length : 0
      } catch {
        serverCount = 0
      }
      const local = cfgRes.config.sxjkSellerBlacklist
      let migrated = !1
      if (serverCount === 0 && Array.isArray(local) && local.length)
        try {
          const items = normalizeLocalBlacklistItems(local)
          await replaceSellerBlacklist({ items }, { custom: { silentError: !0 } })
          const userIds = items.map(it => String(it.userId || '').trim()).filter(Boolean),
            rows = items.map(it => {
              const key = String(it.userId || '').trim(),
                nick = String(it.nick || '').trim()
              return nick ? { sellerKey: key, nick } : { sellerKey: key }
            })
          applySellerBlacklistPatch({ patch: 'full', sellerKeys: userIds, sellerKeyRows: rows })
          const clearRes = await window.api.updateAppConfig({ sxjkSellerBlacklist: [] })
          clearRes?.ok || console.warn('清空本地黑名单失败', clearRes?.error), (migrated = !0)
        } catch {}
      ;(blacklistPage.value = 1), migrated && (await loadBlacklist()), (blacklistCheckedKeys.value = [])
    }
  } catch (err) {
    console.error(err), message.error('读取失败')
  } finally {
    loading.value = !1,
      activeTab.value === 'blacklist' && (loadBlacklist(), loadAccountOptions()),
      activeTab.value === 'greeting' && loadGreetings()
  }
}

function buildGoofishAvatarUrl(id) {
  const v = String(id || '').trim()
  return v
    ? `https://api.goofish.com/m/userAvatar.action?id=${encodeURIComponent(v)}&needHttps=1&suffix=_120x120.jpg`
    : ''
}

function upgradeAvatarUrl(url) {
  const v = String(url || '').trim()
  return v ? (/^http:\/\/(img|gw)\.alicdn\.com\//i.test(v) ? `https://${v.slice(7)}` : v) : ''
}

function resolveSellerAvatar(seller) {
  const avatar = upgradeAvatarUrl(seller?.avatar)
  if (avatar && /^https?:\/\//i.test(avatar)) return avatar
  const plain = String(seller?.plainUserId || '').trim()
  if (plain && /^\d{6,20}$/.test(plain)) return buildGoofishAvatarUrl(plain)
  const uid = String(seller?.userId || '').trim()
  return uid && /^\d{6,20}$/.test(uid) ? buildGoofishAvatarUrl(uid) : ''
}

watch(blacklistTotal, total => {
  const t = Number(total) || 0,
    ps = Math.max(1, Number(blacklistPageSize.value) || 20),
    maxPage = Math.max(1, Math.ceil(t / ps) || 1)
  blacklistPage.value > maxPage && ((blacklistPage.value = maxPage), loadBlacklist())
})

watch(greetingTotal, total => {
  const t = Number(total) || 0,
    ps = Math.max(1, Number(greetingPageSize.value) || 15),
    maxPage = Math.max(1, Math.ceil(t / ps) || 1)
  greetingPage.value > maxPage && ((greetingPage.value = maxPage), loadGreetings())
})

async function removeBlacklistUserIds(ids) {
  const list = (Array.isArray(ids) ? ids : []).map(id => String(id || '').trim()).filter(Boolean)
  if (list.length)
    try {
      await removeSellerBlacklist({ userIds: list }, { custom: { silentError: !0 } }),
        (blacklistCheckedKeys.value = blacklistCheckedKeys.value.filter(id => !list.includes(String(id || '').trim()))),
        applySellerBlacklistPatch({ patch: 'delta', removed: list }),
        await loadBlacklist(),
        message.success(list.length > 1 ? `已删除 ${list.length} 条` : '已移除')
    } catch (err) {
      message.error(normalizeErrorMsg(err) || '移除失败')
    }
}

function confirmRemoveSeller(row) {
  const userId = String(row?.userId ?? '').trim()
  if (!userId) return
  const nick = String(row?.nick || '').trim(),
    label = nick
      ? `「${nick.slice(0, 48)}${nick.length > 48 ? '…' : ''}」`
      : `标识 ${userId.slice(0, 32)}${userId.length > 32 ? '…' : ''}`
  dialog.warning({
    title: '从黑名单移除',
    content: `确定要移除 ${label} 吗？将立即从服务器删除。`,
    positiveText: '确定移除',
    negativeText: '取消',
    onPositiveClick: async () => (await removeBlacklistUserIds([userId]), !0)
  })
}

function handleBatchRemoveBlacklist() {
  const set = new Set(blacklistCheckedKeys.value.map(id => String(id || '').trim()).filter(Boolean))
  if (!set.size) {
    message.warning('请先勾选要删除的商家')
    return
  }
  const count = set.size
  dialog.warning({
    title: '批量从黑名单移除',
    content: `确定要移除已勾选的 ${count} 个商家吗？将立即从服务器删除。`,
    positiveText: '确定移除',
    negativeText: '取消',
    onPositiveClick: async () => (await removeBlacklistUserIds([...set]), !0)
  })
}

function onBlacklistRowKeysChange(keys) {
  blacklistCheckedKeys.value = Array.isArray(keys) ? keys : []
}

async function openSellerPage(url, accountId = '') {
  const u = String(url || '').trim()
  if (!u) {
    message.warning('没有卖家 ID')
    return
  }
  if (typeof window.api?.openXianyuGoofishInSession != 'function') {
    message.error('当前环境无法打开')
    return
  }
  const acc = String(accountId || '').trim(),
    payload = acc === GUEST_OPTION_KEY ? { url: u, mode: 'guest' } : acc ? { url: u, accountId: acc } : { url: u }
  try {
    const res = await window.api.openXianyuGoofishInSession(payload)
    res?.ok || message.warning(res?.msg || '打开失败；请先完成闲鱼登录')
  } catch (err) {
    console.error(err), message.error('打开失败')
  }
}

const blacklistColumns = computed(() => {
  const disabled = loading.value || blacklistLoading.value
  return [
    { type: 'selection', fixed: 'left', width: 50, disabled: () => disabled },
    {
      title: '头像',
      key: 'avatar',
      width: 72,
      align: 'center',
      render(row) {
        const src = resolveSellerAvatar(row)
        if (!src) return h('span', { class: 'text-xs opacity-50' }, '—')
        const alt = String(row.nick || '卖家').trim().slice(0, 32) || '卖家'
        return h(NAvatar, {
          round: !0,
          size: 36,
          src,
          alt,
          objectFit: 'cover',
          imgProps: { decoding: 'async', referrerPolicy: 'no-referrer' }
        })
      }
    },
    {
      title: '昵称（参考）',
      key: 'nick',
      ellipsis: { tooltip: !0 },
      render(row) {
        return String(row.nick || '—')
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 168,
      fixed: 'right',
      render(row) {
        const opener = !!String(row.userId || row.plainUserId || '').trim()
          ? hasAnyAccountOption.value
            ? h(
                NDropdown,
                {
                  trigger: 'click',
                  placement: 'bottom-end',
                  scrollable: !0,
                  to: 'body',
                  options: accountOptions.value,
                  disabled,
                  onSelect: key => handleSelectOpenWithAccount(key, row),
                  onUpdateShow: show => {
                    show && loadAccountOptions()
                  }
                },
                {
                  default: () =>
                    h(
                      NButton,
                      {
                        size: 'small',
                        tertiary: !0,
                        disabled,
                        title: '选择账号或游客，在本软件窗口打开卖家主页'
                      },
                      { default: () => '卖家主页' }
                    )
                }
              )
            : h(
                NButton,
                {
                  size: 'small',
                  tertiary: !0,
                  disabled,
                  title: '未检测到可用账号或游客，将直接打开（不注入 Cookie）',
                  onClick: () => {
                    const uid = String(row.userId || row.plainUserId || '').trim()
                    openSellerPage(`https://www.goofish.com/personal?userId=${encodeURIComponent(uid)}`, '')
                  }
                },
                { default: () => '卖家主页' }
              )
          : h(NButton, { size: 'small', tertiary: !0, disabled: !0 }, { default: () => '卖家主页' })
        return h(NSpace, { size: 'small', wrap: !1 }, {
          default: () => [
            opener,
            h(
              NButton,
              { size: 'small', secondary: !0, type: 'error', disabled, onClick: () => confirmRemoveSeller(row) },
              { default: () => '移除' }
            )
          ]
        })
      }
    }
  ]
})

onMounted(() => {
  syncTabFromQuery(), reloadAll(), loadGreetingUploadAccounts()
})

watch(
  () => route.query.tab,
  () => {
    syncTabFromQuery()
  }
)

watch(activeTab, tab => {
  loading.value || (tab === 'blacklist' && (loadBlacklist(), loadAccountOptions()), tab === 'greeting' && loadGreetings())
})
</script>

<template>
  <div class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden" style="height: 100%">
    <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col" style="height: 100%">
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
        style="height: 100%; min-height: 0"
        :content-style="{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
          flex: '1 1 auto',
          boxSizing: 'border-box'
        }"
      >
        <template #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <span class="font-medium flex-shrink-0">全局配置</span>
              <n-space size="small" align="center" class="tasks-header-actions flex-shrink-0">
                <n-button size="small" tertiary :disabled="loading" @click="reloadAll">重新加载</n-button>
                <n-button size="small" secondary @click="procurement.openHelpDrawer('xyBasicConfig', 'XY-N06')">
                  使用教程
                </n-button>
              </n-space>
            </div>
            <SxjkPageNoticeBanner page-key="basic-config" />
          </div>
        </template>
        <div class="task-card-body flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col gap-3">
          <n-tabs
            v-model:value="activeTab"
            type="line"
            display-directive="show"
            class="basic-config-tabs flex-1 min-h-0 flex flex-col w-full"
          >
            <n-tab-pane name="dingtalk" tab="钉钉设置">
              <div class="basic-config-pane flex flex-col flex-1 min-h-0 w-full min-w-0">
                <DingtalkSettingsPane v-if="activeTab === 'dingtalk'" />
              </div>
            </n-tab-pane>
            <n-tab-pane name="greeting" tab="打招呼">
              <div class="basic-config-pane flex flex-col flex-1 min-h-0 gap-2 w-full">
                <div class="basic-config-toolbar pb-3 flex-shrink-0 border-b mb-0" style="border-color: var(--n-border-color)">
                  <n-space size="small" align="center" :wrap="false">
                    <n-button size="small" type="primary" :disabled="loading" @click="openAddGreetingModal">新增</n-button>
                    <n-button
                      size="small"
                      type="error"
                      secondary
                      :disabled="loading || !greetingCheckedRowKeys.length"
                      @click="handleBatchDeleteGreetings"
                      >批量删除</n-button
                    >
                  </n-space>
                  <span class="basic-config-toolbar__hint">
                    最多 {{ GREETING_MAX_COUNT }} 条；列表在 Tab 内分页，与商家黑名单一致。
                  </span>
                </div>
                <div class="accounts-table-scroll flex-1 min-h-0 w-full overflow-auto">
                  <n-data-table
                    class="basic-config-data-table w-full min-w-0"
                    :row-key="row => row.id"
                    :columns="greetingColumns"
                    :data="greetingRows"
                    :checked-row-keys="greetingCheckedRowKeys"
                    @update:checked-row-keys="onGreetingRowKeysChange"
                    :loading="loading || greetingLoading"
                    :bordered="false"
                    :single-line="false"
                    size="small"
                    :scroll-x="GREETING_SCROLL_X"
                    :flex-height="true"
                    style="height: 100%; --n-th-padding: 8px 12px; --n-td-padding: 8px 12px"
                  />
                </div>
                <div
                  v-if="greetingTotal > 0"
                  class="flex flex-shrink-0 justify-end pt-2 pb-0.5 border-t"
                  style="border-color: var(--n-border-color)"
                >
                  <n-pagination
                    :page="greetingPage"
                    @update:page="
                      v => {
                        greetingPage = v
                        onGreetingPageChange()
                      }
                    "
                    :page-size="greetingPageSize"
                    @update:page-size="
                      v => {
                        greetingPageSize = v
                        onGreetingPageSizeChange()
                      }
                    "
                    :item-count="greetingTotal"
                    :page-sizes="[10, 15, 20, 50]"
                    show-size-picker
                    size="small"
                    :disabled="greetingLoading"
                  />
                </div>
              </div>
            </n-tab-pane>
            <n-tab-pane name="blacklist" tab="商家黑名单">
              <div class="basic-config-pane flex flex-col flex-1 min-h-0 gap-2 w-full">
                <div class="basic-config-toolbar pb-3 flex-shrink-0 border-b mb-0" style="border-color: var(--n-border-color)">
                  <n-space size="small" align="center" :wrap="false">
                    <n-button
                      size="small"
                      type="error"
                      secondary
                      :disabled="loading || !blacklistCheckedKeys.length"
                      @click="handleBatchRemoveBlacklist"
                      >批量删除</n-button
                    >
                  </n-space>
                  <span class="basic-config-toolbar__hint">不想再收到某个卖家的商品，就把他放这里。</span>
                </div>
                <div class="accounts-table-scroll flex-1 min-h-0 w-full overflow-auto">
                  <n-data-table
                    class="basic-config-data-table w-full min-w-0"
                    :row-key="row => String(row.userId || '')"
                    :columns="blacklistColumns"
                    :data="blacklistRows"
                    :checked-row-keys="blacklistCheckedKeys"
                    @update:checked-row-keys="onBlacklistRowKeysChange"
                    :loading="loading || blacklistLoading"
                    :bordered="false"
                    :single-line="false"
                    size="small"
                    :scroll-x="BLACKLIST_SCROLL_X"
                    :flex-height="true"
                    style="height: 100%; --n-th-padding: 8px 12px; --n-td-padding: 8px 12px"
                  />
                </div>
                <div
                  v-if="blacklistTotal > 0"
                  class="flex flex-shrink-0 justify-end pt-2 pb-0.5 border-t"
                  style="border-color: var(--n-border-color)"
                >
                  <n-pagination
                    :page="blacklistPage"
                    @update:page="
                      v => {
                        blacklistPage = v
                        onBlacklistPageChange()
                      }
                    "
                    :page-size="blacklistPageSize"
                    @update:page-size="
                      v => {
                        blacklistPageSize = v
                        onBlacklistPageSizeChange()
                      }
                    "
                    :item-count="blacklistTotal"
                    :page-sizes="[10, 20, 50, 100]"
                    show-size-picker
                    size="small"
                    :disabled="blacklistLoading"
                  />
                </div>
              </div>
            </n-tab-pane>
          </n-tabs>
        </div>
      </n-card>
    </div>
    <n-modal
      :show="greetingModalShow"
      @update:show="greetingModalShow = $event"
      preset="card"
      :title="greetingModalMode === 'add' ? '新增打招呼' : '编辑打招呼'"
      display-directive="if"
      style="width: min(520px, 94vw)"
      :mask-closable="!greetingSaving && !greetingUploading"
      @after-leave="closeGreetingModal"
    >
      <input
        ref="greetingFileInputRef"
        type="file"
        class="hidden"
        accept="image/*"
        @change="handleGreetingImageChange"
      />
      <n-form label-placement="top" size="small" class="pt-1">
        <n-form-item label="类型">
          <n-radio-group
            :value="greetingForm.greetingType"
            @update:value="
              v => {
                greetingForm.greetingType = v
                v === 'text'
                  ? ((greetingForm.imageUrl = ''), (greetingForm.imageWidth = null), (greetingForm.imageHeight = null))
                  : ((greetingForm.textContent = ''), loadGreetingUploadAccounts())
              }
            "
            :disabled="greetingSaving || greetingUploading"
          >
            <n-space>
              <n-radio v-for="opt in greetingTypeOptions" :key="opt.value" :value="opt.value">{{
                opt.label
              }}</n-radio>
            </n-space>
          </n-radio-group>
        </n-form-item>
        <n-form-item v-if="greetingForm.greetingType === 'text'" label="文本">
          <n-input
            :value="greetingForm.textContent"
            @update:value="v => (greetingForm.textContent = v)"
            type="textarea"
            :autosize="{ minRows: 3, maxRows: 8 }"
            :maxlength="4000"
            show-count
            placeholder="打招呼文字"
            :disabled="greetingSaving || greetingUploading"
          />
        </n-form-item>
        <n-form-item v-else label="图片">
          <n-space vertical size="small" class="w-full">
            <n-space size="small" wrap>
              <n-button
                size="small"
                type="primary"
                :loading="greetingUploading"
                :disabled="greetingSaving || !hasGreetingUploadAccounts"
                @click="handleUploadClick"
                >上传到闲鱼</n-button
              >
              <n-button
                v-if="greetingUploadError && greetingUploadAccounts.length > 1"
                size="small"
                secondary
                :disabled="greetingSaving || greetingUploading"
                @click="handleSwitchUploadAccount"
                >换账号重试</n-button
              >
              <span v-if="greetingForm.imageUrl" class="text-xs opacity-70"
                >{{ greetingForm.imageWidth ?? '—' }}×{{ greetingForm.imageHeight ?? '—' }}</span
              >
            </n-space>
            <n-image
              v-if="greetingForm.imageUrl"
              :src="greetingForm.imageUrl"
              :preview-src="greetingForm.imageUrl"
              class="greeting-form-preview-nimage max-h-36 max-w-full"
              object-fit="contain"
              :img-props="{ referrerPolicy: 'no-referrer' }"
            />
            <p v-else-if="hasGreetingUploadAccounts" class="text-xs text-[var(--n-text-color-3)] m-0">
              将自动使用已登录的闲鱼账号上传；成功后点「确定」保存。
            </p>
            <p v-else class="text-xs m-0" style="color: var(--n-warning-color)">
              请先在「账号管理」登录闲鱼账号，登录后才可上传图片。
            </p>
            <p v-if="greetingUploadError" class="text-xs m-0 leading-snug break-words" style="color: var(--n-error-color)">
              上传失败：{{ greetingUploadError }}
            </p>
          </n-space>
        </n-form-item>
      </n-form>
      <div class="flex justify-end gap-2 mt-3 pt-2 border-t" style="border-color: var(--n-border-color)">
        <n-button :disabled="greetingSaving" @click="greetingModalShow = false">取消</n-button>
        <n-button type="primary" :loading="greetingSaving" :disabled="greetingUploading" @click="confirmGreetingModal"
          >确定</n-button
        >
      </div>
    </n-modal>
  </div>
</template>

<style>
.home-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.notification-card {
  border: none;
}
.task-page-card.n-card > :deep(.n-card-content) {
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.task-page-card :deep(.n-card-header) {
  flex-shrink: 0;
  align-items: stretch;
}
.task-page-card :deep(.n-card-header__main) {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  max-width: 100%;
}
.tasks-page-header {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}
.tasks-page-header__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
  min-width: 0;
}
.tasks-header-actions {
  flex-shrink: 0;
  margin-left: auto;
}
</style>

<style scoped>
.accounts-table-scroll {
  min-height: 0;
}
.basic-config-tabs :deep(.n-tabs) {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}
.basic-config-tabs :deep(.n-tabs-nav) {
  flex-shrink: 0;
  background: var(--n-color-embedded);
  border-radius: 4px;
  padding: 2px 8px;
  box-sizing: border-box;
}
.basic-config-tabs :deep(.n-tabs-pane-wrapper) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin-top: 8px;
}
.basic-config-tabs :deep(.n-tab-pane) {
  flex: 1;
  min-height: 0;
  display: flex !important;
  flex-direction: column;
  overflow: hidden;
  padding-top: 16px;
}
.greeting-form-preview-nimage {
  display: inline-block;
}
.greeting-form-preview-nimage:deep(img) {
  max-height: 9rem;
  max-width: 100%;
  object-fit: contain;
  border-radius: 6px;
  cursor: zoom-in;
}
.basic-config-pane {
  min-height: 0;
  height: 100%;
  flex: 1;
}
.basic-config-toolbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.basic-config-toolbar :deep(.n-space) {
  flex-shrink: 0;
}
.basic-config-toolbar__hint {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--n-text-color-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
