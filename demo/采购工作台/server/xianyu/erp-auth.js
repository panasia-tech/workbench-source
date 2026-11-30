/**
 * ERP 账号登录校验：
 * 1) 优先直连本地采购工作台 SQLite staff_users + JWT（middleware/auth.js）校验，零外部强依赖；
 * 2) 若本地 JWT 无效且配置了外部 ERP_API_BASE，可按需回退验人。
 */
import { resolveAuthenticatedStaff } from '../middleware/auth.js'

const ERP_API_BASE = String(process.env.ERP_API_BASE || '').replace(/\/+$/, '')
export const ERP_AUTH_REQUIRED = process.env.ERP_AUTH_REQUIRED === '1'
const CACHE_MS = 5 * 60 * 1000
const DEVICE_ROLES = new Set(['RFID_DEVICE', 'CRAWLER', 'MARKET_BOT'])

/** @type {import('node:sqlite').DatabaseSync | null} */
let boundSqlDb = null
const cache = new Map()

export function bindLocalDb(db) {
  boundSqlDb = db || null
}

async function verifyWithErp(token) {
  if (!ERP_API_BASE) return null
  const res = await fetch(`${ERP_API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(4000)
  })
  if (res.status === 401 || res.status === 403) return null
  if (!res.ok) throw new Error(`ERP ${res.status}`)
  const staff = (await res.json())?.staff
  if (!staff?.id || DEVICE_ROLES.has(String(staff.role))) return null
  return { id: String(staff.id), name: String(staff.name || ''), role: String(staff.role || ''), username: String(staff.username || '') }
}

export async function resolveErpStaff(token) {
  const t = String(token || '').trim()
  if (!t || t.length > 2000) return null

  // 1) 本地采购工作台 JWT 直接校验
  if (boundSqlDb) {
    try {
      const localStaff = resolveAuthenticatedStaff(boundSqlDb, { authorization: `Bearer ${t}` })
      if (localStaff) {
        return {
          id: String(localStaff.id),
          name: String(localStaff.name || ''),
          role: String(localStaff.role || ''),
          username: String(localStaff.username || ''),
          role_label: String(localStaff.role_label || '')
        }
      }
    } catch {
      // fall through
    }
  }

  // 2) 外部 ERP 回退校验（仅当配置了 ERP_API_BASE）
  if (!ERP_API_BASE) return null
  const hit = cache.get(t)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.staff
  try {
    const staff = await verifyWithErp(t)
    if (!staff) {
      cache.delete(t)
      return null
    }
    cache.set(t, { staff, at: Date.now() })
    if (cache.size > 500) cache.delete(cache.keys().next().value)
    return staff
  } catch (e) {
    console.warn('[erp-auth] ERP 校验失败', e?.message || e)
    return hit ? hit.staff : null
  }
}
