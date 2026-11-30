import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { normalizeDeviceCode } from '@/utils/account.js'
import { APP_PRODUCT } from '@/utils/constants.js'
import {
  ensureAppPresenceSocket,
  fetchCheckDeviceCodeViaSocket,
  getAppPresenceSocket,
  invalidateCheckDeviceSocketCache
} from '@/utils/app-socket.js'
import { http, notifyGlobalWarning, isIpBlockedError, triggerIpBlockGate } from '@/api/client.js'

async function El(e = {}) {
  const t = { ...e }
  if (t.app_version != null && String(t.app_version).trim()) return t
  try {
    if (typeof window < 'u' && window.api?.getAppVersion) {
      const r = await window.api.getAppVersion()
      r != null && String(r).trim() !== '' && (t.app_version = String(r).trim())
    }
  } catch {}
  return t
}
async function Ff(e, t) {
  const r = await El(e)
  return http.post('/app/user/checkDeviceCode', r, t)
}
async function checkDeviceCodeApiPreferSocket(e, t) {
  const r = await El(e)
  const {
    fetchCheckDeviceCodeViaSocket: o,
    getAppPresenceSocket: n,
    ensureAppPresenceSocket: i
  } = {
    fetchCheckDeviceCodeViaSocket,
    getAppPresenceSocket,
    ensureAppPresenceSocket
  }
  if (
    (!n() &&
      r.device_code &&
      i(String(r.device_code), r.app_version != null ? String(r.app_version) : ''),
    !n())
  )
    return await Ff(r, t)
  const a = t?.custom?.allowSocketCache !== false
  try {
    return await o({ timeoutMs: 15e3, allowCache: a })
  } catch (s) {
    return (
      t?.custom?.silentError ||
        console.warn('[user] checkDeviceCode Socket 未成功，回退 HTTP:', s?.message || s),
      await Ff(r, t)
    )
  }
}

export const useUserStore = defineStore('user', () => {
  const token = ref('')
  const userInfo = ref(null)
  const deviceCode = ref('')
  const latestBanState = ref(null)
  let n = null
  let i = null
  let a = false
  const s = 15e3
  const l = 6e4
  const expires = computed(() => {
    if (!userInfo.value || !userInfo.value.expires_time) return ''
    const I = new Date(userInfo.value.expires_time)
    return Number.isNaN(I.getTime())
      ? String(userInfo.value.expires_time)
      : I.toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).replace(/\//g, '-')
  })
  const isMember = computed(() =>
    !userInfo.value || userInfo.value.status === '0'
      ? false
      : userInfo.value.expires_time
        ? new Date(userInfo.value.expires_time) > new Date()
        : false
  )
  function setToken(I) {
    token.value = I
  }
  function setUserInfo(I) {
    userInfo.value = I
  }
  function setDeviceCode(I) {
    const B = normalizeDeviceCode(I)
    deviceCode.value = B
    B ? localStorage.setItem('deviceCode', B) : localStorage.removeItem('deviceCode')
  }
  function checkExpiration() {
    if (!userInfo.value || !userInfo.value.expires_time) return
    new Date(userInfo.value.expires_time) <= new Date() &&
      (console.log('[UserStore] 本地判断已过期，跳转激活页'), k('会员已过期，请续费后继续使用'))
  }
  function startExpirationCheck() {
    ;(stopExpirationCheck(), checkExpiration(), (n = setInterval(() => checkExpiration(), l)))
  }
  function stopExpirationCheck() {
    n && (clearInterval(n), (n = null))
  }
  function v(I) {
    if (!I) return false
    if (I.isDisabled === true) return true
    const B = I.status
    return B === '0' || B === 0 || B === false
  }
  function b(I, B) {
    const W = String(B || '')
      .replace(/^Bearer\s+/i, '')
      .trim()
    if (!W || !I || typeof I !== 'object') return
    const q = userInfo.value,
      Y =
        q &&
        String(q.id ?? '') === String(I.id ?? '') &&
        String(q.status ?? '') === String(I.status ?? '') &&
        String(q.expires_time ?? '') === String(I.expires_time ?? '') &&
        String(q.isExpired ?? '') === String(I.isExpired ?? '')
    if (!(Y && token.value === W)) {
      if (Y) {
        token.value !== W && (token.value = W)
        return
      }
      token.value !== W && setToken(W), setUserInfo(I)
    }
  }
  async function pollLicenseFromServer() {
    if (!(!token.value || !deviceCode.value))
      try {
        const I = await checkDeviceCodeApiPreferSocket(
          { device_code: deviceCode.value, app_product: APP_PRODUCT },
          { custom: { silentError: true, allowSocketCache: false } }
        )
        if (!I || typeof I !== 'object') return
        const B = I.user,
          W = I.userInfo
        if (v(B) || v(W)) {
          const q = W?.ban_reason || B?.ban_reason
          k(q ? `账号不可用：${q}` : '账号已被禁用，请联系客服')
          return
        }
        if (B?.isExpired === true || W?.isExpired === true) {
          k('会员已过期，请续费后继续使用')
          return
        }
        if (I.hasVip && I.token && W) {
          const q = W.expires_time
          if (q) {
            const ue = new Date(q)
            if (!Number.isNaN(ue.getTime()) && ue <= new Date()) {
              k('会员已过期，请续费后继续使用')
              return
            }
          }
          const Y = String(I.token).replace(/^Bearer\s+/i, '')
          b(W, Y)
          return
        }
        k('授权已失效，请重新激活')
      } catch (I) {
        if (isIpBlockedError(I)) {
          triggerIpBlockGate(I)
          return
        }
        console.warn(
          '[UserStore] 授权心跳请求失败（已忽略，下次继续）:',
          I?.msg || I?.message || I
        )
      }
  }
  async function applyDeviceBanStateFromSocket(I) {
    if (!I || typeof I !== 'object') return
    if (
      ((latestBanState.value = {
        status: I.status,
        isDisabled: I.isDisabled === true || I.status === '0' || I.status === 0,
        ban_reason: I.ban_reason ?? null,
        userId: I.userId ?? null,
        at: Date.now()
      }),
      I.isDisabled === true || I.status === '0' || I.status === 0)
    ) {
      const W = I.ban_reason
      await k(W ? `账号不可用：${W}` : '账号已被禁用，请联系客服')
      return
    }
    ;(invalidateCheckDeviceSocketCache(),
      getAppPresenceSocket()?.emit('device:requestCheck'),
      token.value && (await pollLicenseFromServer()))
  }
  function bindBanStateSocketBridge() {
    typeof window < 'u' || a || (window.addEventListener('app-device-ban-state', _), (a = true))
  }
  function unbindBanStateSocketBridge() {
    typeof window < 'u' || (a && (window.removeEventListener('app-device-ban-state', _), (a = false)))
  }
  function _(I) {
    applyDeviceBanStateFromSocket(I?.detail)
  }
  async function k(I) {
    ;(stopLicenseHeartbeat(), stopExpirationCheck(), logout())
    try {
      notifyGlobalWarning(I)
    } catch {}
    typeof window < 'u' &&
      window.location.hash !== '#/activation' &&
      (window.location.hash = '#/activation')
  }
  function startLicenseHeartbeat(I = s) {
    ;(stopLicenseHeartbeat(), pollLicenseFromServer(), (i = setInterval(() => pollLicenseFromServer(), I)))
  }
  function stopLicenseHeartbeat() {
    i && (clearInterval(i), (i = null))
  }
  function login(I, B = null) {
    ;(setToken(I), B && setUserInfo(B), startExpirationCheck(), startLicenseHeartbeat())
  }
  function logout() {
    ;((token.value = ''), (userInfo.value = null), stopExpirationCheck(), stopLicenseHeartbeat())
  }
  function initStore() {
    const I = normalizeDeviceCode(localStorage.getItem('deviceCode'))
    I && (deviceCode.value = I)
  }
  return {
    token,
    userInfo,
    deviceCode,
    latestBanState,
    expires,
    isMember,
    setToken,
    setUserInfo,
    setDeviceCode,
    login,
    logout,
    initStore,
    startExpirationCheck,
    stopExpirationCheck,
    checkExpiration,
    startLicenseHeartbeat,
    stopLicenseHeartbeat,
    pollLicenseFromServer,
    applyDeviceBanStateFromSocket,
    bindBanStateSocketBridge,
    unbindBanStateSocketBridge
  }
})
