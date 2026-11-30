import CryptoJS from 'crypto-js'
import axios from 'axios'
import { ref } from 'vue'
import { useUserStore } from '@/stores/user.js'
import { getApiBase } from '@/utils/api-base.js'

let Va = null
export function setGlobalMessage(e) {
  Va = e
}
export function getGlobalMessage() {
  return Va
}
export function normalizeErrorMsg(e) {
  if (e == null || e === '') return ''
  if (typeof e == 'string') return e.trim() || ''
  if (typeof e == 'number' || typeof e === 'boolean') return String(e)
  if (Array.isArray(e)) return e.map(normalizeErrorMsg).filter(Boolean).join('; ')
  if (typeof e === 'object') {
    if (e.message) return normalizeErrorMsg(e.message)
    if (e.msg) return normalizeErrorMsg(e.msg)
    if (e.error) return normalizeErrorMsg(e.error)
    try {
      return JSON.stringify(e)
    } catch {
      return '请求失败'
    }
  }
  return String(e)
}
function Zv(e) {
  const t = normalizeErrorMsg(e) || '请求失败'
  Va ? Va.error(t) : console.error('请求失败:', t)
}
export function notifyGlobalWarning(e) {
  const t = normalizeErrorMsg(e) || '提示'
  Va ? Va.warning(t) : console.warn(t)
}
function ZM(e) {
  if (e == null) return ''
  if (typeof e === 'string') return e.trim()
  if (typeof e === 'object') {
    const t = e.msg ?? e.message ?? e.error
    return normalizeErrorMsg(t)
  }
  return ''
}
function AS(e) {
  return String(e || '').trim().replace(/\/+$/, '')
}
function ES() {
  return getApiBase()
}
function XM(e, t) {
  return String(e || '').replace(/\/+$/, '') + '/' + String(t).replace(/^\/+/, '')
}
function YM(e) {
  const t = e.baseURL || '',
    r = e.url || '/',
    o = XM(t, r)
  try {
    return new URL(o).pathname || '/'
  } catch {
    const n = String(r).split('?')[0]
    return n.startsWith('/') ? n : `/${n}`
  }
}
function Qv(e, t, r) {
  e.headers || (e.headers = {}),
    typeof e.headers.set == 'function' ? e.headers.set(t, r) : (e.headers[t] = r)
}
function em(e, t, r) {
  e.headers || (e.headers = {}),
    typeof e.headers.set == 'function' ? e.headers.set(t, r) : (e.headers[t] = r)
}
function QM(e) {
  const t = 'Rm8vXq2YwLcNzKgTeHsUdPb'
  if (String(t).trim() === '') return e
  const r = String(Math.floor(Date.now() / 1e3)),
    o = String(e.method || 'get').toUpperCase(),
    n = YM(e),
    i = `APP|${o}|${n}|${r}|${String(t).trim()}`,
    a = CryptoJS.MD5(i).toString()
  return Qv(e, 'X-App-Req-Ts', r), Qv(e, 'X-App-Req-Sign', a), e
}
function gp() {
  const e = '0'
  if (String(e).trim() === '') return false
  const t = String(e).trim().toLowerCase()
  return t === '1' || t === 'true' || t === 'yes' || t === 'on'
}
function wA(e) {
  if (!gp()) return e
  const t = 'qyJz7W5jGtVqKmXw'
  if (String(t).trim() === '') return e
  const r = String(e.method || 'get').toLowerCase()
  if (!['post', 'put', 'patch'].includes(r)) return e
  const o = e.data
  if (
    o == null ||
    (typeof FormData < 'u' && o instanceof FormData) ||
    o instanceof ArrayBuffer ||
    ArrayBuffer.isView(o) ||
    (typeof Blob < 'u' && o instanceof Blob)
  )
    return e
  let n
  if (typeof o == 'string') {
    const a = o.trim()
    if (!a) return e
    try {
      JSON.parse(a)
    } catch {
      return e
    }
    n = a
  } else if (typeof o == 'object') n = JSON.stringify(o)
  else return e
  const i = CryptoJS.AES.encrypt(n, String(t).trim()).toString()
  return (
    (e.data = { payload: i }),
    em(e, 'X-Request-Encrypted', '1'),
    em(e, 'Content-Type', 'application/json;charset=UTF-8'),
    e
  )
}
function Uf(e, t) {
  if (!gp()) return e
  const r = t?.['x-response-encrypted'] ?? t?.['X-Response-Encrypted']
  if (String(r) !== '1') return e
  const o = 'qyJz7W5jGtVqKmXw'
  if (String(o).trim() === '')
    return (
      console.warn(
        '[apiCrypto] 收到 X-Response-Encrypted: 1 但未配置 VITE_API_ENC_SECRET，跳过解密'
      ),
      e
    )
  const n =
    typeof e === 'string'
      ? e
      : e && typeof e === 'object' && typeof e.payload === 'string'
        ? e.payload
        : null
  if (n == null)
    return console.warn('[apiCrypto] 加密响应体需为 string 或 { payload: string }'), e
  try {
    const i = CryptoJS.AES.decrypt(n, String(o).trim()).toString(CryptoJS.enc.Utf8)
    if (!i)
      throw new Error(
        '解密结果为空，请确认 VITE_API_ENC_SECRET 与后端一致且密文为 CryptoJS 默认格式'
      )
    return JSON.parse(i)
  } catch (i) {
    throw (console.error('[apiCrypto] 响应解密失败', i), new Error('接口响应解密失败'))
  }
}

let Yv = false
export const ipBlockGateVisible = ref(false)
export function isIpBlockedError(e) {
  return e
    ? (e.code ?? e.response?.code ?? e.response?.data?.code) === 'IP_BLOCKED'
    : false
}
export function triggerIpBlockGate(e) {
  if (!Yv) {
    Yv = true
    try {
      localStorage.removeItem('token'), sessionStorage.removeItem('token')
    } catch {}
    import('@/stores/user.js')
      .then(({ useUserStore: t }) => {
        try {
          t().logout()
        } catch {}
      })
      .catch(() => {}),
      (ipBlockGateVisible.value = true)
  }
}

class PS {
  instance = null
  baseConfig = { baseURL: ES(), timeout: parseInt('120000') || 12e4 }
  request = (t) => this.instance.request(t)
  get = (t, r, o) => this.instance({ url: t, method: 'get', params: r, ...o })
  post = (t, r, o) => this.instance({ url: t, method: 'post', data: r, ...o })
  put = (t, r, o) => this.instance({ url: t, method: 'put', data: r, ...o })
  delete = (t, r, o) => this.instance({ url: t, method: 'delete', params: r, ...o })
  constructor(t) {
    ;((this.instance = axios.create(Object.assign(this.baseConfig, t))),
      this.instance.interceptors.request.use(
        (r) => {
          QM(r), wA(r)
          // ERP 账号登录令牌（服务端拿它验是哪个员工）
          const erpToken = String(window.api?.erpToken?.() || '')
          erpToken && (r.headers['X-Erp-Token'] = erpToken)
          // 公网部署：构建时注入的访问令牌优先
          const apiToken = String(import.meta.env.VITE_API_TOKEN || '').trim()
          if (apiToken) {
            r.headers.Authorization = `Bearer ${apiToken}`
            return r
          }
          try {
            const o = useUserStore()
            o.token && (r.headers.Authorization = `Bearer ${o.token}`)
          } catch {
            const n = localStorage.getItem('token')
            n && (r.headers.Authorization = `Bearer ${n}`)
          }
          return r
        },
        (r) => Promise.reject(r)
      ),
      this.instance.interceptors.response.use(
        (r) => {
          r.data = Uf(r.data, r.headers)
          const o = r.config.params?.custom || r.config.custom
          if (o && o.back_direct) return r.data
          const n = r.data
          if (n == null || typeof n != 'object' || !('code' in n)) return n
          const { data: i, code: a, msg: s } = n
          if (![200].includes(a)) {
            const l = normalizeErrorMsg(s) || '请求失败',
              c = { code: a, msg: l, data: i, response: n, originalResponse: r }
            if (a === 'IP_BLOCKED')
              return (
                import('@/api/client.js').then(({ triggerIpBlockGate: d }) => {
                  d(c)
                }),
                Promise.reject(c)
              )
            if ((o?.silentError || Zv(l), a == 401)) {
              try {
                useUserStore().logout()
              } catch {
                ;(localStorage.removeItem('token'), sessionStorage.removeItem('token'))
              }
              ;(async () => {
                const { default: router } = await import('@/router/index.js')
                router.push({ path: '/home' })
              })()
            }
            return Promise.reject(c)
          }
          return i
        },
        (r) => {
          const o = r.config?.params?.custom || r.config?.custom
          let n = ''
          if (r.response?.headers && r.response.data !== void 0)
            try {
              r.response.data = Uf(r.response.data, r.response.headers)
            } catch {}
          const i = r.response?.data ? ZM(r.response.data) : ''
          if (r.response)
            switch (r.response.status) {
              case 400:
                n = i || '请求错误(400)'
                break
              case 401:
                n = i || '未授权，请重新登录(401)'
                r.response.data?.data?.erpLoginRequired && window.dispatchEvent(new CustomEvent('erp-login-required', { detail: { msg: n } }))
                try {
                  useUserStore().logout()
                } catch {
                  ;(localStorage.removeItem('token'), sessionStorage.removeItem('token'))
                }
                window.location.hash !== '#/home' && (window.location.hash = '#/home')
                break
              case 403:
                n = i || '拒绝访问(403)'
                break
              case 404:
                n = i || '请求出错(404)'
                break
              case 408:
                n = i || '请求超时(408)'
                break
              case 500:
                n = i || '服务器错误(500)'
                break
              case 501:
                n = i || '服务未实现(501)'
                break
              case 502:
                n = i || '网络错误(502)'
                break
              case 503:
                n = i || '服务不可用(503)'
                break
              case 504:
                n = i || '网络超时(504)'
                break
              case 505:
                n = i || 'HTTP版本不受支持(505)'
                break
              default:
                n = i || `连接出错(${r.response.status})!`
            }
          else r.request ? (n = '网络连接失败，请检查网络') : (n = r.message || '请求失败')
          return (o?.silentError || Zv(n), Promise.reject(r.response || r))
        }
      ))
  }
}

export { PS as Request }
export const http = new PS({})
export default http
