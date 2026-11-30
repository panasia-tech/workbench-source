import { Hh, gl } from '@/utils/error.js';

export function maskPhone(e, t = !0) {
  return !e || typeof e != "string" ? e || "-" : !t || !/^1[3-9]\d{9}$/.test(e) ? e : e.slice(0, 3) + "****" + e.slice(-4);
}

function uy(e, t = {}) {
  const r = t.enablePrivacyMask !== !1, o = t.maskPhoneFn || maskPhone, n = String(e?.name || "").trim();
  if (n && n !== "未命名账号") return n;
  const i = String(e?.phone || "").trim();
  if (i) {
    const s = o(i, r);
    return s && s !== "-" && s !== "—" ? s : i;
  }
  if (t.idFallback === !1) return "账号";
  const a = String(e?.id || "").trim();
  return a ? `${a.slice(0, 8)}…` : "账号";
}

export function normalizeAccountMeta(e, t = "", r = !0) {
  const o = uy({ ...e || {}, id: String(t || e?.id || "").trim() }, { enablePrivacyMask: r }), n = String(e?.nick || "").trim();
  return !n || n === "登录" || n === o ? o : `${o} · ${n}`;
}

export async function getEnablePrivacyMask() {
  try {
    const e = await window.api?.getAppConfig?.();
    return e && e.ok && e.config.enablePrivacyMask !== void 0 ? e.config.enablePrivacyMask : !0;
  } catch (e) {
    return console.warn("[privacy] 获取隐私配置失败，使用默认值:", e), !0;
  }
}

export function normalizeAvatarUrl(e) {
  let t = String(e ?? "").trim().slice(0, 512);
  return t ? (t.startsWith("//") ? t = `https:${t}` : /^http:\/\//i.test(t) && (t = `https://${t.slice(7)}`), /^https?:\/\//i.test(t) ? t : "") : "";
}

export function resolveAccountAvatar(e) {
  return normalizeAvatarUrl(e?.goofishAvatar);
}

function BE(e) {
  return normalizeAvatarUrl(e?.avatar);
}

function cm(e) {
  const t = String(e?.nick || e?.name || "").trim();
  if (t) return t.slice(0, 1);
  const r = String(e?.phone || "").replace(/\D/g, "");
  return r ? r.slice(-1) : "?";
}

export function pickAccountMeta(e) {
  if (!e || typeof e != "object") return null;
  const t = String(e.id || "").trim();
  return t ? {
    id: t,
    meta: {
      name: String(e.name || "").trim(),
      phone: String(e.phone || "").trim(),
      nick: String(e.goofishNickname || "").trim(),
      avatar: normalizeAvatarUrl(e.goofishAvatar),
      remark: String(e.remark || "").trim(),
      hasXianyuSession: !!e.hasXianyuSession,
      loginCheckSessionValid: typeof e.loginCheckSessionValid == "boolean" ? e.loginCheckSessionValid : void 0,
      goofishImRealtimeOk: e.goofishImRealtimeOk === !0,
      goofishImRealtimeErr: String(e.goofishImRealtimeErr || "").trim()
    }
  } : null;
}

export function getAccountDisplayName(e, t = !0) {
  const r = pickAccountMeta(e);
  return r ? normalizeAccountMeta(r.meta, r.id, t) : "账号";
}

function fy(e) {
  const t = String(e?.nick || "").trim();
  if (t && t !== "登录") return t;
  const r = String(e?.name || "").trim();
  return r && r !== "未命名账号" ? r : "";
}

function hy(e, t) {
  const r = t(e?.phone);
  return r && r !== "-" && r !== "—" ? r : "";
}

function OE(e, t = "", r) {
  const o = String(e?.name || "").trim(), n = o && o !== "未命名账号", i = hy(e, r);
  if (n && i) return `${o}（${i}）`;
  if (n) return o;
  if (i) return i;
  const a = String(t || "").trim();
  return a ? `账号 ${a.slice(0, 8)}…` : "未命名账号";
}

function LE(e, t, r) {
  const o = fy(e), n = hy(e, t), i = [];
  return o && o !== r && i.push(o), n && !String(r || "").includes(n) && i.push(n), i.join(" · ");
}

export function isAccountLoggedIn(e) {
  if (!e || e.loginCheckSessionValid === !1) return !1;
  if (e.loginCheckSessionValid === !0 || e.hasXianyuSession === !0) return !0;
  const t = String(e.nick || "").trim();
  return !!(t && t !== "登录");
}

function wp(e) {
  return isAccountLoggedIn(e);
}

function gy(e) {
  return e?.loginCheckSessionValid === !1;
}

function DE(e) {
  return wp(e) ? e?.goofishImRealtimeOk === !0 : !1;
}

function zE(e) {
  return wp(e) ? e?.goofishImRealtimeOk === !1 && String(e?.goofishImRealtimeErr || "").trim().length > 0 : !1;
}

export function renderAccountStatus(e, { h: t, NTag: r }) {
  return wp(e) ? r ? t(r, { size: "small", bordered: !1, type: "success" }, { default: () => "已登录" }) : t("span", { class: "sxjk-acct-status sxjk-acct-status--ok" }, "已登录") : gy(e) ? t("span", { class: "sxjk-acct-status sxjk-acct-status--expired" }, "过期") : r ? t(r, { size: "small", bordered: !1, type: "default" }, { default: () => "未登录" }) : t("span", { class: "sxjk-acct-status sxjk-acct-status--idle" }, "未登录");
}

function ME(e, { h: t, NTag: r }) {
  const o = [renderAccountStatus(e, { h: t, NTag: r })];
  return DE(e) ? o.push(t(r, { size: "small", bordered: !1, type: "success" }, { default: () => "实时已连" })) : zE(e) && o.push(t(r, { size: "small", bordered: !1, type: "warning" }, { default: () => "需验证" })), t("div", { class: "flex flex-wrap items-center gap-1.5" }, o);
}

export function renderRemarkDecorated(e, t, r) {
  const o = String(r?.remark || "").trim();
  return o ? e("div", { class: "flex flex-col gap-0.5 min-w-0 max-w-full py-0.5 leading-snug" }, [t, e("span", { class: "text-[11px] text-[var(--n-text-color-3)] whitespace-normal break-words max-w-full", title: o }, o)]) : t;
}

export function renderAccountCell({ h: e, NAvatar: t, NTag: r, meta: o, id: n, opts: i = {}, isMonitorAccountSelectable: a, displayPhone: s }) {
  const l = a(o), c = gy(o), d = i.compact === !0, u = String(i.roleLabel || "").trim(), p = i.index, g = i.total, f = d ? 32 : 40, h = BE(o), m = OE(o, n, s), v = LE(o, s, m), b = String(o?.remark || "").trim(), x = u && Number.isFinite(p) && Number.isFinite(g) ? `${u} ${p + 1}/${g}` : "", S = [e("div", { class: "task-list-card__acct-head" }, [e(t, { round: !0, size: f, class: "task-list-card__acct-avatar", src: h || void 0, imgProps: { referrerPolicy: "no-referrer" } }, h ? { fallback: () => cm(o) } : { default: () => cm(o) }), e("div", { class: "task-list-card__acct-main" }, [e("div", { class: "task-list-card__acct-top" }, [e("div", { class: "task-list-card__acct-title" }, m), x ? e("span", { class: "task-list-card__acct-role" }, x) : null]), ME(o, { h: e, NTag: r })])])];
  return c ? S.push(e("div", { class: "task-list-card__acct-meta task-list-card__acct-meta--expired-hint" }, "请到账号管理重新登录")) : v ? S.push(e("div", { class: "task-list-card__acct-meta" }, v)) : l || S.push(e("div", { class: "task-list-card__acct-meta task-list-card__acct-meta--warn" }, "请先登录闲鱼账号")), b && S.push(e("div", { class: "task-list-card__acct-remark" }, b)), e("div", { class: ["task-list-card__acct task-list-card__acct--rich min-w-0 flex flex-col", d ? "task-list-card__acct--compact" : "", c ? "task-list-card__acct--expired" : "", !l && !c ? "task-list-card__acct--need-login" : ""].filter(Boolean).join(" ") }, S);
}

export function normalizeDeviceCode(e) {
  return e == null ? "" : String(e).replace(/\s+/g, "").trim().toUpperCase();
}

export function isAccountRiskCooling(e) {
  const t = String(e || "").trim();
  if (!t) return !1;
  const r = gl.get(t);
  return r ? Date.now() >= r.until ? (gl.delete(t), !1) : !0 : !1;
}

export function seedRiskCacheFromAccounts(e) {
  for (const t of e || []) {
    const r = String(t?.id || "").trim(), o = Hh(t);
    !r || o == null || o <= Date.now() || gl.set(r, { until: o });
  }
}

export function sanitizeAccountInput(e) {
  const t = e && typeof e == "object" ? e : {}, r = String(t.id || "").trim(), o = String(t.phone || "").replace(/\D/g, "").slice(0, 11), n = String(t.name || "").trim().slice(0, 64), i = String(t.goofishNickname || "").trim().slice(0, 120), a = String(t.goofishAvatar || "").trim().slice(0, 512), s = t.loginCheckSessionValid === !1 ? "失效" : t.loginCheckSessionValid === !0 || t.hasXianyuSession ? "有效" : String(t.login_status || "未授权").trim().slice(0, 32) || "未授权";
  return {
    id: r,
    client_id: r,
    account: o || n || r.slice(0, 64),
    nickname: i || n || o || "",
    avatar: a,
    login_status: s,
    enabled: t.enabled !== !1 && t.enabled !== 0 && t.enabled !== "0",
    sort_order: Number(t.sort_order) || 0,
    remark: String(t.remark || "").trim().slice(0, 200),
    goofishImRealtimeOk: t.goofishImRealtimeOk === !0
  };
}
