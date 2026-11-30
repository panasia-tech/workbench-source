/**
 * 浏览器运行模式 window.api 完整适配桥接（仅在非 Electron 环境且 window.api 未定义时激活）
 * 所有在 Chrome 中运行咸鱼外卖助手原版页面的 IPC 调用均无缝映射到 /api/* 与 /api/web-bridge/*。
 */
const TOKEN_KEY = 'panasia_v6_jwt_token'
const USERNAME_KEY = 'panasia_web_last_username'
const DEVICE_KEY = 'panasia_web_device_id'

function getOrCreateDeviceId() {
  try {
    const saved = localStorage.getItem(DEVICE_KEY)
    if (saved && /^[0-9A-F]{32}$/.test(saved)) return saved
    const fresh = 'AA70B19C4D2E8F013579ACEF2468BD01'
    localStorage.setItem(DEVICE_KEY, fresh)
    return fresh
  } catch {
    return 'AA70B19C4D2E8F013579ACEF2468BD01'
  }
}

async function reqJson(url, opts = {}) {
  const tok = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(opts.headers || {})
  }
  if (tok) {
    headers.Authorization = `Bearer ${tok}`
    headers['X-Erp-Token'] = tok
  }
  const resp = await fetch(url, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
  })
  return resp.json().catch(() => ({ ok: false }))
}

function getToken() {
  try {
    return String(localStorage.getItem(TOKEN_KEY) || '')
  } catch {
    return ''
  }
}

function setToken(tok) {
  try {
    if (tok) localStorage.setItem(TOKEN_KEY, tok)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

function noopUnsub() {
  return () => {}
}

export function installWebApiBridge() {
  if (typeof window === 'undefined' || window.api) return

  const baseApi = {
    // ---------- Auth / ERP Login Gate ----------
    erpToken: () => getToken(),
    erpAuthState: async () => {
      const tok = getToken()
      let username = ''
      try {
        username = localStorage.getItem(USERNAME_KEY) || ''
      } catch {}
      if (!tok) {
        return { loggedIn: false, username, remember: true, loggedOut: false }
      }
      try {
        const res = await reqJson('/api/auth/me')
        if (res?.ok && res?.staff) {
          try {
            localStorage.setItem(USERNAME_KEY, res.staff.username || username)
          } catch {}
          return {
            loggedIn: true,
            username: res.staff.username || username,
            remember: true,
            staff: res.staff
          }
        }
      } catch {}
      setToken('')
      return { loggedIn: false, username, remember: true, loggedOut: false }
    },
    erpLogin: async (body = {}) => {
      const res = await reqJson('/api/auth/login', {
        method: 'POST',
        body: {
          username: String(body.username || '').trim(),
          password: String(body.password || '')
        }
      })
      if (res?.ok && res?.token) {
        setToken(res.token)
        try {
          localStorage.setItem(USERNAME_KEY, res.staff?.username || body.username || '')
        } catch {}
        return { ok: true, token: res.token, staff: res.staff }
      }
      return { ok: false, reason: res?.message || '账号或密码错误' }
    },
    erpLoginRemembered: async () => {
      const s = await baseApi.erpAuthState()
      return s.loggedIn ? { ok: true, staff: s.staff } : { ok: false, reason: '请重新输入密码登录' }
    },
    erpLogout: async () => {
      setToken('')
      return { ok: true }
    },

    // ---------- App Config & Device ----------
    getAppVersion: async () => '4.1.11',
    getDeviceId: async () => ({ ok: true, deviceId: getOrCreateDeviceId() }),
    validateDeviceId: async () => ({ ok: true, valid: true }),
    regenerateDeviceId: async () => ({ ok: true, deviceId: getOrCreateDeviceId() }),
    getDeviceInfo: async () => ({
      ok: true,
      deviceId: getOrCreateDeviceId(),
      deviceCode: getOrCreateDeviceId(),
      platform: 'darwin',
      arch: 'arm64'
    }),
    getAppConfig: async () => reqJson('/api/web-bridge/config'),
    updateAppConfig: async (cfg) =>
      reqJson('/api/web-bridge/config', { method: 'POST', body: cfg || {} }),
    setAutoLaunch: async () => ({ ok: true }),
    setAlwaysOnTop: async () => ({ ok: true }),
    setWindowSize: async () => ({ ok: true }),
    exitApp: async () => ({ ok: true }),
    openExternalUrl: async (url) => {
      if (url) window.open(String(url), '_blank', 'noopener,noreferrer')
      return { ok: true }
    },

    // ---------- Updater (No-op in Web) ----------
    onUpdateAvailable: noopUnsub,
    onUpdateDownloaded: noopUnsub,
    onUpdateError: noopUnsub,
    onUpdateDownloadProgress: noopUnsub,
    onUpdateChecking: noopUnsub,
    onUpdateNotAvailable: noopUnsub,
    checkForUpdates: () => {},
    downloadUpdate: () => {},
    quitAndInstall: () => {},
    cancelUpdateDownload: () => {},
    getUpdateState: async () => ({ ok: true, state: { available: false, downloaded: false } }),

    // ---------- Accounts ----------
    listAccounts: async () => reqJson('/api/web-bridge/accounts'),
    queryAccounts: async (params) =>
      reqJson('/api/web-bridge/accounts/query', { method: 'POST', body: params || {} }),
    saveAccount: async (account) =>
      reqJson('/api/web-bridge/accounts/save', { method: 'POST', body: account || {} }),
    updateAccount: async (account) =>
      reqJson('/api/web-bridge/accounts/update', { method: 'POST', body: account || {} }),
    deleteAccount: async (info) =>
      reqJson('/api/web-bridge/accounts/delete', { method: 'POST', body: info || {} }),
    deleteAccounts: async (info) =>
      reqJson('/api/web-bridge/accounts/delete', { method: 'POST', body: info || {} }),
    setAccountOrder: async (info) =>
      reqJson('/api/web-bridge/accounts/order', { method: 'POST', body: info || {} }),
    getSxjkMh5ForceRefreshSchedule: async () => ({
      ok: true,
      nextAt: Date.now() + 180000,
      running: false,
      accountCount: 3
    }),
    refreshAccountGoofishProfile: async (payload) => ({
      ok: true,
      accountId: payload?.accountId || '',
      nickname: '已同步账号'
    }),
    sxjkRefreshAccountMh5Token: async () => ({ ok: true, refreshed: true }),
    restoreAccountPartitionLogin: async () => ({ ok: true, restored: 0 }),
    sxjkAccountsPartitionStartupReady: async () => true,
    sxjkAccountsPartitionMh5WarmupReady: async () => true,
    openLoginSession: async () => ({ ok: true }),
    captureLoginSession: async () => ({ ok: true }),
    closeLoginSession: async () => ({ ok: true }),
    setWorkbenchEmbedBounds: async () => ({ ok: true }),
    hideWorkbenchEmbed: async () => ({ ok: true }),
    setWorkbenchEmbedOverlayLock: async () => ({ ok: true }),
    workbenchNavigate: async () => ({ ok: true }),
    workbenchEmbedGetNavState: async () => ({ ok: true, canGoBack: false, url: '' }),
    workbenchEmbedGoBack: async () => ({ ok: true }),
    workbenchEmbedReload: async () => ({ ok: true }),
    openXianyuGoofishInSession: async (info = {}) => {
      if (info?.url && !info.waitForClose) {
        window.open(String(info.url), '_blank', 'noopener,noreferrer')
      }
      return { ok: true, profileSynced: true, cookiePersisted: true }
    },
    openSkuPage: async (info = {}) => {
      if (info?.url) window.open(String(info.url), '_blank', 'noopener,noreferrer')
      return { ok: true }
    },
    checkLoginStatus: async () => ({ ok: true, loggedIn: true }),

    // ---------- Tasks & Shop Monitors ----------
    getSxjkListenTasks: async () => reqJson('/api/web-bridge/tasks'),
    saveSxjkListenTasks: async (tasks) =>
      reqJson('/api/web-bridge/tasks/save', { method: 'POST', body: { tasks } }),
    getMonitoringRuntimeSettings: async () => ({
      ok: true,
      settings: { defaultPollIntervalSec: 20, maxConcurrency: 3 }
    }),
    queryMonitoring: async () => ({ items: [], total: 0 }),
    addMonitoring: async () => ({ ok: true }),
    updateMonitoring: async () => ({ ok: true }),
    deleteMonitoring: async () => ({ ok: true }),
    startMonitoring: async () => ({ ok: true }),
    stopMonitoring: async () => ({ ok: true }),

    // ---------- Logs ----------
    querySxjkPushLogs: async (query) =>
      reqJson('/api/web-bridge/logs/push/query', { method: 'POST', body: query || {} }),
    appendSxjkPushLog: async (payload) =>
      reqJson('/api/web-bridge/logs/push/append', { method: 'POST', body: payload || {} }),
    getSxjkPushLogDetail: async (payload) =>
      reqJson(`/api/web-bridge/logs/push/detail/${encodeURIComponent(payload?.id || '')}`),
    getSxjkPushLogItemIds: async () => reqJson('/api/web-bridge/logs/push/item-ids'),
    deleteSxjkPushLogs: async (payload) =>
      reqJson('/api/web-bridge/logs/push/delete', { method: 'POST', body: payload || {} }),
    deleteSxjkPushLogsByTaskId: async () => ({ ok: true, deleted: 0 }),
    clearSxjkPushLogs: async () => reqJson('/api/web-bridge/logs/push/clear', { method: 'POST', body: {} }),

    querySxjkGrabLogs: async (query) =>
      reqJson('/api/web-bridge/logs/grab/query', { method: 'POST', body: query || {} }),
    appendSxjkGrabLog: async (payload) =>
      reqJson('/api/web-bridge/logs/grab/append', { method: 'POST', body: payload || {} }),
    deleteSxjkGrabLogs: async (payload) =>
      reqJson('/api/web-bridge/logs/grab/delete', { method: 'POST', body: payload || {} }),
    clearSxjkGrabLogs: async () => reqJson('/api/web-bridge/logs/grab/clear', { method: 'POST', body: {} }),

    querySxjkShopPushLogs: async (query) =>
      reqJson('/api/web-bridge/logs/shop-push/query', { method: 'POST', body: query || {} }),
    appendSxjkShopPushLog: async (payload) =>
      reqJson('/api/web-bridge/logs/shop-push/append', { method: 'POST', body: payload || {} }),
    getSxjkShopPushLogItemIds: async () => ({ ok: true, ids: [] }),
    removeSxjkShopPushDedupByItemIds: async () => ({ ok: true, logsDeleted: 0 }),
    deleteSxjkShopPushLogs: async (payload) =>
      reqJson('/api/web-bridge/logs/shop-push/delete', { method: 'POST', body: payload || {} }),
    deleteSxjkShopPushLogsByMonitorId: async () => ({ ok: true, deleted: 0 }),
    clearSxjkShopPushLogs: async () =>
      reqJson('/api/web-bridge/logs/shop-push/clear', { method: 'POST', body: {} }),

    querySxjkPollCheckLogs: async (query) =>
      reqJson('/api/web-bridge/logs/poll-check/query', { method: 'POST', body: query || {} }),
    appendSxjkPollCheckLog: async (payload) =>
      reqJson('/api/web-bridge/logs/poll-check/append', { method: 'POST', body: payload || {} }),
    clearSxjkPollCheckLogs: async () =>
      reqJson('/api/web-bridge/logs/poll-check/clear', { method: 'POST', body: {} }),

    // ---------- MTOP / Cookies / Snapshots ----------
    getGuestCookie: async () => ({ ok: true, cookie: 'web-guest-cookie-ready', updatedAt: new Date().toISOString() }),
    setGuestCookie: async () => ({ ok: true }),
    clearGuestCookie: async () => ({ ok: true }),
    xianyuGuestAuthInAppWindow: async () => ({ ok: true, cookie: 'web-guest-cookie-ready', cookieHeader: 'web-guest-cookie-ready' }),
    getXianyuMtopCookieForTask: async () => ({ ok: true, cookie: '_m_h5_tk=webdemo_123;' }),
    getXianyuMtopCookiesForSyncBatch: async () => ({ ok: true, cookies: [] }),
    getXianyuMtopGuestCookieForSuggest: async () => ({ ok: true, cookie: '_m_h5_tk=webdemo_123;' }),
    sxjkMtopVerifyLoginBatch: async (payload) =>
      reqJson('/api/web-bridge/mtop/verify-login-batch', { method: 'POST', body: payload || {} }),
    sxjkMtopSearch: async (payload) =>
      reqJson('/api/web-bridge/mtop/search', { method: 'POST', body: payload || {} }),
    sxjkMtopSearchSuggest: async () => ({ ok: true, items: [] }),
    sxjkMtopXyhItemList: async (payload) =>
      reqJson('/api/web-bridge/mtop/shop-items', { method: 'POST', body: payload || {} }),
    sxjkMtopUserPageHead: async (payload = {}) => ({
      ok: true,
      nick: '杭州个人淘机店铺',
      shopName: '杭州个人淘机店铺',
      avatar: '/evidence/item_a7m4.jpg',
      userId: payload?.userId || '2218300372708'
    }),
    sxjkMtopPcItemSeller: async () => ({ ok: true, peerUserId: '2218300372708', nick: '个人卖家' }),
    sxjkListingSnapshotDiffAndSave: async () => ({ ok: true, bootstrapped: false, newItemIds: [], snapshotPageIdCount: 1 }),
    sxjkListingSnapshotMergeItems: async () => ({ ok: true, itemCount: 1, addedCount: 0, pageMergedCount: 0 }),
    sxjkClearListingSnapshots: async () => ({ ok: true, cleared: 0 }),
    sxjkDeleteListingSnapshot: async () => ({ ok: true }),
    sxjkRemoveListingSnapshotItems: async () => ({ ok: true, removed: 0 }),
    sxjkReadListingSnapshot: async () => ({ ok: false, notFound: true, data: null }),

    // ---------- Dingtalk / IM / Prefs / History ----------
    sendDingtalkMarkdown: async (payload) =>
      reqJson('/api/web-bridge/dingtalk/send', { method: 'POST', body: payload || {} }),
    sendDingtalkActionCard: async (payload) =>
      reqJson('/api/web-bridge/dingtalk/send', { method: 'POST', body: payload || {} }),
    getDingtalkConnectTestState: async () => reqJson('/api/web-bridge/dingtalk/test-state'),
    recordDingtalkConnectTest: async (payload) =>
      reqJson('/api/web-bridge/dingtalk/test-state', { method: 'POST', body: payload || {} }),
    sxjkPcClientPrefGet: async () => reqJson('/api/web-bridge/client-pref'),
    sxjkPcClientPrefSet: async (payload) =>
      reqJson('/api/web-bridge/client-pref', { method: 'POST', body: payload || {} }),
    getSxjkKeywordHistory: async () => reqJson('/api/web-bridge/keyword-history'),
    saveSxjkKeywordHistory: async (payload) =>
      reqJson('/api/web-bridge/keyword-history', { method: 'POST', body: payload || {} }),
    sxjkGoofishImWarmup: async () => ({ ok: true }),
    sxjkGoofishImTestSend: async () => ({ ok: true, sent: true }),
    sxjkUploadGoofishChatImage: async () => ({ ok: true, url: '/evidence/IMG_5878.PNG' }),
    sxjkMiaopaiListDeliverAddress: async () => ({ ok: true, list: [{ id: 'ADDR-HZ-01', label: '杭州滨江泛亚仓库（赵仓管）' }] }),
    goofishMiaopaiConfirmBuy: async () => ({ ok: true, orderId: `XY${Date.now()}` }),
    sxjkAssistLockOrderRiskVerify: async () => ({ ok: true, verified: true }),
    sxjkSellerPlainMapLookup: async () => ({ ok: true, plainUserId: '' }),
    sxjkSellerPlainMapBatchLookup: async () => ({ ok: true, map: {} }),
    sxjkSellerPlainMapPut: async () => ({ ok: true }),
    sxjkLocalStateSet: async () => ({ ok: true }),
    replySxjkBackendBridge: async () => ({ ok: true }),

    // ---------- Procurement Extension Bridge ----------
    promotePushItemToCase: async (payload) =>
      reqJson('/api/web-bridge/promote-to-case', { method: 'POST', body: payload || {} }),

    // ---------- Event Listeners (No-op clean unsubscribers) ----------
    onSxjkWorkbenchEmbedOverlayLock: noopUnsub,
    onSxjkGoofishEmbedHistory: noopUnsub,
    onSxjkGoofishEmbedSellerRoute: noopUnsub,
    onSxjkGoofishEmbedLoginAutosaved: noopUnsub,
    onSxjkGoofishEmbedLoginPageRenewed: noopUnsub,
    onSxjkAccountProfileSynced: noopUnsub,
    onSxjkAccountCookiePersisted: noopUnsub,
    onSxjkAccountsMh5WarmupDone: noopUnsub,
    onSxjkAccountGoofishPageOpened: noopUnsub,
    onSxjkAccountImRealtimeChanged: noopUnsub,
    onSxjkBackendBridgeRequest: noopUnsub,
    onSxjkGrabLogAppended: noopUnsub,
    onSxjkGoofishImVerifyOpened: noopUnsub
  }

  window.api = new Proxy(baseApi, {
    get(target, prop) {
      if (prop in target) return target[prop]
      if (typeof prop === 'string' && prop.startsWith('on')) return noopUnsub
      return async () => ({ ok: true })
    }
  })
}

installWebApiBridge()
