import { getGlobalGreeting, getImTestTarget } from '@/api/xySxjk.js'

export function normalizeMatchKeyword(e) {
  return String(e ?? "").toLowerCase().replace(/\s+/gu, "")
}
export function normalizeGreetingDeliveryMode(e) {
  return String(e ?? "").trim().toLowerCase() === "auto" ? "auto" : "dingtalk_click"
}
export function formatGreetingTemplateLabel(e) {
  if (!e || e.id == null) return ""
  const n = Number(e.id)
  if (e.greetingType === "image") return `#${n} [图片]`
  const r = String(e.textContent || "").trim().replace(/\s+/g, " ")
  return r ? r.length > 56 ? `#${n} ${r.slice(0, 56)}…` : `#${n} ${r}` : `#${n} [空文本]`
}
export async function fetchAllGlobalGreetings() {
  const e = []
  let n = 1
  const r = 100
  let k = 1 / 0
  for (; e.length < k && n <= 30;) {
    const l = await getGlobalGreeting({ page: n, pageSize: r, _t: Date.now() }, { custom: { silentError: !0 } })
    const o = Array.isArray(l?.list) ? l.list : []
    e.push(...o)
    const u = Number(l?.total)
    if (k = Number.isFinite(u) ? u : o.length, !o.length || o.length < r) break
    n += 1
  }
  return e
}
function Qe(e) {
  const n = String(e?.peerUserId ?? e?.peer_user_id ?? "").trim()
  const r = String(e?.itemId ?? e?.item_id ?? "").trim()
  const k = /^\d+$/.test(n) ? n : "2218300372708"
  const l = /^\d+$/.test(r) ? r : "944053025524"
  return {
    peerUserId: k,
    itemId: l,
    remark: String(e?.remark ?? "").trim(),
    imTestGuestEnabled: e?.imTestGuestEnabled === !0,
    imTestAccountEnabled: e?.imTestAccountEnabled !== !1,
    imTestGuestDisabledReason: String(e?.imTestGuestDisabledReason ?? "").trim() || "暂未开放游客模式私聊测试",
    imTestAccountDisabledReason: String(e?.imTestAccountDisabledReason ?? "").trim() || "暂未开放账号模式私聊测试"
  }
}
export async function fetchImTestTargetSafe() {
  try {
    const e = await getImTestTarget({ custom: { silentError: !0 } })
    return Qe(e || {})
  } catch {
    return Qe({})
  }
}
