import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getMinSafePollSec, getMinSafeShopPollMs } from '@shared/poll-guardrail.js'

const DEFAULT_LISTEN_POLL_INTERVAL_SEC = 15
const DEFAULT_SHOP_POLL_INTERVAL_MS = 10000
const DEFAULT_SHOP_POLL_INTERVAL_SEC = 10
const MIN_INTERVAL_SEC = 3
const MAX_INTERVAL_SEC = 86400
const MIN_SHOP_INTERVAL_SEC = 3
const MAX_SHOP_INTERVAL_SEC = 86400
const MIN_POLL_MS = 3e3
const MAX_POLL_MS = 864e5

function ZH(e) {
  const t = Number(e)
  return Number.isFinite(t) ? Math.round(t * 10) / 10 : NaN
}
function id(e) {
  const t = ZH(e)
  return Number.isFinite(t)
    ? Math.min(MAX_INTERVAL_SEC, Math.max(MIN_INTERVAL_SEC, t))
    : DEFAULT_LISTEN_POLL_INTERVAL_SEC
}
function bC(e) {
  const t = Number(e)
  if (!Number.isFinite(t)) return DEFAULT_SHOP_POLL_INTERVAL_SEC
  const r = Math.round(t * 1e3)
  return (
    Math.min(MAX_SHOP_INTERVAL_SEC * 1e3, Math.max(Math.round(MIN_SHOP_INTERVAL_SEC * 1e3), r)) /
    1e3
  )
}
function l7(e) {
  const t = Number(e?.poll_interval_ms)
  if (Number.isFinite(t) && t >= MIN_POLL_MS) return Math.min(MAX_POLL_MS, Math.floor(t))
  const r = Number(e?.poll_interval_sec)
  if (Number.isFinite(r) && r >= 1) return Math.min(MAX_POLL_MS, Math.max(MIN_POLL_MS, Math.floor(r * 1e3)))
  const o = Number(e?.interval_minutes)
  return Number.isFinite(o) && o >= 1 ? Math.min(MAX_POLL_MS, o * 60 * 1e3) : DEFAULT_SHOP_POLL_INTERVAL_MS
}
export function clampPollIntervalMs(e) {
  const t = Math.floor(Number(e))
  return Number.isFinite(t) ? Math.min(MAX_POLL_MS, Math.max(MIN_POLL_MS, t)) : DEFAULT_SHOP_POLL_INTERVAL_MS
}
function c7(e) {
  let t = null
  for (const r of Array.isArray(e) ? e : []) {
    if (!r?.enabled) continue
    const o = Number(r?.account_poll_interval_sec),
      n = Math.floor(Number(r?.guest_poll_interval_sec)),
      i = (Number(r?.interval_minutes) || 0) * 60
    for (const a of [o, n, i]) {
      if (!Number.isFinite(a) || a < 3) continue
      const s = id(a)
      ;(t == null || s < t) && (t = s)
    }
  }
  return t == null ? DEFAULT_LISTEN_POLL_INTERVAL_SEC : id(t)
}
function d7(e) {
  let t = null
  for (const r of Array.isArray(e) ? e : []) {
    if (!r?.enabled) continue
    const o = l7(r)
    ;(t == null || o < t) && (t = o)
  }
  return t == null ? DEFAULT_SHOP_POLL_INTERVAL_MS : clampPollIntervalMs(t)
}
function u7(e) {
  const t = Number(e?.shop_poll_interval_ms)
  return Number.isFinite(t) && t >= MIN_POLL_MS
    ? clampPollIntervalMs(t)
    : clampPollIntervalMs(bC(e?.shop_poll_interval_sec ?? DEFAULT_SHOP_POLL_INTERVAL_SEC) * 1e3)
}

export const useSxjkClientPrefStore = defineStore('sxjkClientPref', () => {
  const listenPollIntervalSec = ref(DEFAULT_LISTEN_POLL_INTERVAL_SEC)
  const shopPollIntervalMs = ref(DEFAULT_SHOP_POLL_INTERVAL_MS)
  const loaded = ref(false)
  let o = null
  function n(p) {
    listenPollIntervalSec.value = id(p.listen_poll_interval_sec)
    shopPollIntervalMs.value = u7(p)
  }
  async function i(p) {
    if (typeof window.api?.sxjkPcClientPrefSet != 'function')
      return { ok: false, error: '本机偏好接口不可用' }
    const g = await window.api.sxjkPcClientPrefSet(p)
    return (g?.ok && n(g), g?.ok ? { ok: true } : { ok: false, error: g?.error || '保存失败' })
  }
  async function a(p = {}) {
    if (!loaded.value)
      return (
        o ||
          (o = (async () => {
            try {
              const g =
                typeof window.api?.sxjkPcClientPrefGet == 'function'
                  ? await window.api.sxjkPcClientPrefGet()
                  : null
              if (g?.ok && g.exists) {
                n(g)
                loaded.value = true
                return
              }
              listenPollIntervalSec.value = c7(p.tasks)
              shopPollIntervalMs.value = d7(p.shopMonitors)
              await i({
                listen_poll_interval_sec: listenPollIntervalSec.value,
                shop_poll_interval_ms: shopPollIntervalMs.value,
                shop_poll_interval_sec: shopPollIntervalMs.value / 1e3
              })
              loaded.value = true
            } catch (g) {
              console.warn('[sxjkClientPref] load', g)
              loaded.value = true
            }
          })().finally(() => {
            o = null
          })),
        o
      )
  }
  async function s(p) {
    const g = id(p)
    const prev = listenPollIntervalSec.value
    const res = await i({ listen_poll_interval_sec: g })
    if (!res?.ok) {
      listenPollIntervalSec.value = prev
      return res
    }
    listenPollIntervalSec.value = g
    return res
  }
  async function l(p) {
    const g = clampPollIntervalMs(p)
    const prev = shopPollIntervalMs.value
    const res = await i({ shop_poll_interval_ms: g, shop_poll_interval_sec: g / 1e3 })
    if (!res?.ok) {
      shopPollIntervalMs.value = prev
      return res
    }
    shopPollIntervalMs.value = g
    return res
  }
  async function c(p) {
    return l(bC(p) * 1e3)
  }
  function d() {
    return Math.max(3e3, listenPollIntervalSec.value * 1e3)
  }
  function u() {
    return clampPollIntervalMs(shopPollIntervalMs.value)
  }
  return {
    listenPollIntervalSec,
    shopPollIntervalMs,
    loaded,
    ensureLoaded: a,
    saveListenPollIntervalSec: s,
    saveShopPollIntervalSec: c,
    saveShopPollIntervalMs: l,
    listenPollIntervalMs: d,
    getShopPollIntervalMs: u
  }
})
