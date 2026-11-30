/**
 * 泛亚采购全栈 API 客户端（与原版 JWT / X-Erp-Token 互通，错误提示大白话化）
 */
export const TOKEN_KEY = 'panasia_v6_jwt_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

export class ProcurementApiError extends Error {
  constructor(status, code, message, data = {}) {
    super(message)
    this.status = status
    this.code = code
    this.data = data
  }
}

export async function apiRequest(url, options = {}) {
  const token = getStoredToken()
  if (!token && url !== '/api/auth/login') {
    return {
      ok: true,
      unauthenticated: true,
      data: null,
      detail: null,
      cases: [],
      items: [],
      accounts: [],
      executor_jobs: [],
      conversations: []
    }
  }
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
    headers['X-Erp-Token'] = token
  }
  const resp = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  })
  const json = await resp.json().catch(() => ({}))
  if (!resp.ok || json.ok === false) {
    const cleanMsg = String(json.message || '操作未成功，请核对填写内容后重试').replace(
      /HTTP\s*\d{3}/gi,
      ''
    )
    throw new ProcurementApiError(resp.status, json.code || 'BIZ_WARN', cleanMsg.trim(), json)
  }
  return json
}

export function fmtYuan(cents) {
  const n = Number(cents || 0) / 100
  return `¥${n.toLocaleString('zh-CN', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`
}
