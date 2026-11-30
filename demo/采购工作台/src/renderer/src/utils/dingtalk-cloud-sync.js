import { getGlobalGreeting } from '@/api/xySxjk.js'
import { getDingtalkSettings, replaceDingtalkSettings } from '@/api/dingtalk.js'
import { clampText } from '@/utils/format.js'

function l() {
  return { webhook: "", secret: "", name: "", available: !0, lastDingtalkTestAt: "", lastDingtalkTestError: "", lastDingtalkTestTrigger: "", lastAutoTestCredentialSha256: "" }
}
export function normalizeDingtalkRobots(a) {
  return (Array.isArray(a) ? a : []).map(e => ({
    webhook: String(e?.webhook ?? "").trim(),
    secret: String(e?.secret ?? "").trim(),
    name: clampText(e?.name),
    available: e?.available !== !1,
    lastDingtalkTestAt: String(e?.lastDingtalkTestAt ?? "").trim().slice(0, 40),
    lastDingtalkTestError: String(e?.lastDingtalkTestError ?? "").trim().slice(0, 500),
    lastDingtalkTestTrigger: e?.lastDingtalkTestTrigger === "manual" ? "manual" : e?.lastDingtalkTestTrigger === "auto" ? "auto" : "",
    lastAutoTestCredentialSha256: String(e?.lastAutoTestCredentialSha256 ?? "").trim().slice(0, 128)
  })).filter(e => e.webhook.length > 0)
}
export function mergeDingtalkRobots(a, t) {
  const e = t?.dingtalkRobots
  if (!Array.isArray(e)) return a.length ? a : [l()]
  const r = s(e)
  const o = r.filter(i => String(i?.webhook ?? "").trim().length > 0)
  const n = a.filter(i => !String(i?.webhook ?? "").trim().length)
  return o.length === 0 && n.length > 0 ? n : o.length === 0 && n.length === 0 ? r.length ? r : [l()] : [...o, ...n]
}
function s(a) {
  return !Array.isArray(a) || a.length === 0 ? [l()] : a.map(t => ({
    webhook: String(t?.webhook ?? ""),
    secret: String(t?.secret ?? ""),
    name: clampText(t?.name),
    available: t?.available !== !1,
    lastDingtalkTestAt: String(t?.lastDingtalkTestAt ?? ""),
    lastDingtalkTestError: String(t?.lastDingtalkTestError ?? ""),
    lastDingtalkTestTrigger: t?.lastDingtalkTestTrigger === "manual" ? "manual" : t?.lastDingtalkTestTrigger === "auto" ? "auto" : "",
    lastAutoTestCredentialSha256: String(t?.lastAutoTestCredentialSha256 ?? "")
  }))
}
function b(a) {
  const t = a?.dingtalkRobots
  let e = []
  return Array.isArray(t) && t.length > 0 ? e = t.map(r => ({
    webhook: String(r?.webhook ?? ""),
    secret: String(r?.secret ?? ""),
    name: clampText(r?.name),
    available: r?.available !== !1,
    lastDingtalkTestAt: String(r?.lastDingtalkTestAt ?? ""),
    lastDingtalkTestError: String(r?.lastDingtalkTestError ?? ""),
    lastDingtalkTestTrigger: r?.lastDingtalkTestTrigger === "manual" ? "manual" : r?.lastDingtalkTestTrigger === "auto" ? "auto" : "",
    lastAutoTestCredentialSha256: String(r?.lastAutoTestCredentialSha256 ?? "")
  })) : e = [{ webhook: a?.dingtalkWebhook || "", secret: a?.dingtalkSecret || "", name: "", available: !0, lastDingtalkTestAt: "", lastDingtalkTestError: "", lastDingtalkTestTrigger: "", lastAutoTestCredentialSha256: "" }], e.length === 0 && (e = [l()]), e
}
export async function saveDingtalkRobots(a) {
  const t = normalizeDingtalkRobots(a)
  const e = t[0] || { webhook: "", secret: "" }
  await window.api.updateAppConfig({ dingtalkRobots: t, dingtalkWebhook: e.webhook || "", dingtalkSecret: e.secret || "" })
}
export async function syncDingtalkRobots() {
  if (typeof window.api?.getAppConfig != "function") return { ok: !1, list: [l()], error: "无法读取配置" }
  let a
  try {
    a = await window.api.getAppConfig()
  } catch {
    return { ok: !1, list: [l()], error: "读取配置异常" }
  }
  if (!a?.ok || !a.config) return { ok: !1, list: [l()], error: a?.error || "读取失败" }
  let t = b(a.config)
  const e = t.some(r => String(r?.webhook ?? "").trim().length > 0)
  try {
    const r = await getDingtalkSettings({ custom: { silentError: !0 } })
    if (!r || typeof r != "object" || !Array.isArray(r.dingtalkRobots)) return { ok: !0, list: t }
    const o = r.dingtalkRobots
    const n = o.some(i => String(i?.webhook ?? "").trim().length > 0)
    if (!n && !e) return { ok: !0, list: t }
    if (!n && e) try {
      const i = normalizeDingtalkRobots(t)
      const k = await replaceDingtalkSettings({ dingtalkRobots: i }, { custom: { silentError: !0 } })
      k?.dingtalkRobots && (t = s(k.dingtalkRobots), await saveDingtalkRobots(t))
    } catch (i) {
      console.warn("[dingtalkCloudSync] 迁移钉钉配置到服务端失败", i)
    }
    else n && (t = s(o), await saveDingtalkRobots(t))
  } catch {}
  return { ok: !0, list: t }
}
