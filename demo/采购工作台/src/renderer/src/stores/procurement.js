import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiRequest, getStoredToken, setStoredToken } from '@/api/procurement.js'
import { NODE_MAP, PAGE_TOURS } from '@/data/tutorials.js'

export const STAFF_ROLE_PRESETS = [
  { username: 'liming', name: '李明', roleLabel: '采购员' },
  { username: 'newbie', name: '陈小新', roleLabel: '新采购员' },
  { username: 'zhaocg', name: '赵仓管', roleLabel: '仓管验收' },
  { username: 'chenkj', name: '陈会计', roleLabel: '财务核销' },
  { username: 'wangzg', name: '王主管', roleLabel: '全权主管' }
]

export const useProcurementStore = defineStore('procurement', () => {
  const staff = ref(null)
  const counts = ref({ today: 0, issue: 0, done: 0 })
  const accounts = ref([])
  const reconcileSummary = ref(null)
  const hitsCount = ref(0)

  const helpDrawerOpen = ref(false)
  const helpPageKey = ref('home')
  const helpFocusNodeId = ref('')

  const videoModal = ref({ open: false, nodeId: 'PUR-N01' })
  const lightbox = ref({ open: false, title: '', images: [], meta: '' })
  const tourState = ref({ active: false, pageKey: 'home', stepIndex: 0 })

  const riskAlertAccount = computed(
    () => accounts.value.find((a) => a.risk_level !== 'grn' || Number(a.refund_rate_pct || 0) >= 3.8) || null
  )

  async function refreshSessionAndSummary() {
    const tok = getStoredToken()
    if (!tok) {
      staff.value = null
      return
    }
    try {
      const me = await apiRequest('/api/auth/me')
      staff.value = me?.staff || null
    } catch {
      staff.value = null
    }
    try {
      const dash = await apiRequest('/api/dashboard')
      counts.value = dash?.data?.counts || { today: 0, issue: 0, done: 0 }
      accounts.value = dash?.data?.accounts || []
      reconcileSummary.value = dash?.data?.reconcile_summary || null
      hitsCount.value = dash?.data?.monitor_stats?.hits_count || 0
    } catch {}
  }

  async function switchStaffRole(username) {
    const uname = String(username || '').trim()
    if (!uname) return null
    if (typeof window !== 'undefined' && typeof window.api?.erpLogin === 'function') {
      const res = await window.api.erpLogin({
        username: uname,
        password: 'Panasia@2026',
        remember: true
      })
      if (!res?.ok) throw new Error(res?.reason || '切换岗位失败')
      if (res.token) setStoredToken(res.token)
      if (res.staff) staff.value = res.staff
    } else {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { username: uname, password: 'Panasia@2026' }
      })
      if (res?.token) setStoredToken(res.token)
      if (res?.staff) staff.value = res.staff
    }
    await refreshSessionAndSummary()
    return staff.value
  }

  function openHelpDrawer(pageKey = 'home', focusNodeId = '') {
    helpPageKey.value = pageKey || 'home'
    helpFocusNodeId.value = focusNodeId || ''
    helpDrawerOpen.value = true
  }

  function closeHelpDrawer() {
    helpDrawerOpen.value = false
  }

  function openVideoTutorial(nodeId = 'PUR-N01') {
    const valid = NODE_MAP[nodeId] ? nodeId : 'PUR-N01'
    videoModal.value = { open: true, nodeId: valid }
  }

  function closeVideoTutorial() {
    videoModal.value = { ...videoModal.value, open: false }
  }

  function openLightbox(title, images, meta = '') {
    lightbox.value = {
      open: true,
      title: title || '商品冻结 10 图原图',
      images: Array.isArray(images) && images.length ? images : ['/evidence/IMG_5878.PNG'],
      meta: meta || ''
    }
  }

  function closeLightbox() {
    lightbox.value = { ...lightbox.value, open: false }
  }

  function startTour(pageKey = 'home') {
    const key = PAGE_TOURS[pageKey] ? pageKey : 'home'
    tourState.value = { active: true, pageKey: key, stepIndex: 0 }
  }

  function stepTour(delta) {
    const list = PAGE_TOURS[tourState.value.pageKey] || PAGE_TOURS.home
    const next = tourState.value.stepIndex + delta
    if (next >= 0 && next < list.length) {
      tourState.value = { ...tourState.value, stepIndex: next }
    }
  }

  function endTour() {
    tourState.value = { ...tourState.value, active: false }
  }

  return {
    staff,
    counts,
    accounts,
    reconcileSummary,
    hitsCount,
    riskAlertAccount,
    helpDrawerOpen,
    helpPageKey,
    helpFocusNodeId,
    videoModal,
    lightbox,
    tourState,
    refreshSessionAndSummary,
    switchStaffRole,
    openHelpDrawer,
    closeHelpDrawer,
    openVideoTutorial,
    closeVideoTutorial,
    openLightbox,
    closeLightbox,
    startTour,
    stepTour,
    endTour
  }
})
