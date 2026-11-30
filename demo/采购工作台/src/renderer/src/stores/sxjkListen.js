import { defineStore } from 'pinia'
import { getApiBase } from '@/utils/api-base.js'
import { ref as U, shallowRef as el, toRaw as pn } from 'vue'
import { isScheduleEnabled as Zn, normalizeTimeHM as vl, formatTimeRange as xb, resolveScheduleStart as _7, isTaskCurrentlyEnabled as k7 } from '@/utils/schedule.js'
import { loadSellerBlacklist as nd, applySellerBlacklistPatch as uC, pickSellerBlacklistId as qS } from '@/utils/seller-blacklist.js'
import { classifyListenError as Sp, isMtopRiskActive as mC, resolveCookieBackoffMs as za, isAccountRiskError as Da } from '@/utils/error.js'
import { isAccountRiskCooling as o7, isAccountLoggedIn as yp, getAccountDisplayName as py, pickAccountMeta as xp, maskPhone as PE } from '@/utils/account.js'
import { normalizeListenAccountIds as Fh, getTaskListenAccountIds as ni, normalizeListenTaskIds as J9 } from '@/utils/listen.js'
import { toBoolFlagAlias as Mo, truncateText as ko, toBoolFlag as ed, normalizeErrorMsg as xt } from '@/utils/format.js'
import { canSendDingtalkMarkdown as Fi, sendDingtalkMarkdown as On, canConfirmBuyMiaopai as Sd, confirmBuyMiaopai as mp, notifyLockOrderResult as wy, notifyListenStatus as yy } from '@/utils/notify.js'
import { useUserStore as ro } from '@/stores/user.js'
import { collectItemImages as ta, KEYWORD_SPLIT_RE as nC, MAX_KEYWORD_LEN as oC, MAX_KEYWORD_COUNT as Vd, MAX_KEYWORD_TOTAL as ub } from '@/utils/keywords.js'
import { http as it } from '@/api/client.js'
import { useSxjkClientPrefStore as ad } from '@/stores/sxjkClientPref.js'
import { normalizeAreaTokens as Dh, canEnableMore as U0 } from '@/utils/limit.js'
import { runGuestCookieAuthSilent as Uh } from '@/utils/guest-auth.js'
import { syncAccountsWithMain as Lc, isSxjkCloudMode as tm } from '@/utils/monitor.js'
import { getGlobalGreeting as CA } from '@/api/xySxjk.js'
import { useSxjkShopListenStore as V0 } from '@/stores/sxjkShopListen.js'
function Oa() { return useSxjkListenStore() }

// --- inlined: Qa ---
function Qa(e) {
  const t = vl(e);
  if (!t) return null;
  const [r, o] = t.split(":").map(Number);
  return r * 60 + o;
}

// --- inlined: C7 ---
function C7(e, t, r) {
  return !Number.isFinite(e) || !Number.isFinite(t) || e === t ? !1 : e < t ? r >= e && r < t : r >= e || r < t;
}

// --- inlined: bl ---
function bl(e, t = new Date()) {
  if (!Zn(e)) return !1;
  const r = Qa(e.schedule_start),
    o = Qa(e.schedule_stop),
    n = t.getHours() * 60 + t.getMinutes();
  return C7(r, o, n);
}

// --- inlined: Xn ---
const Xn = new Set();

// --- inlined: $s ---
const $s = new Map();

// --- inlined: Jj ---
const Jj = 8 * 6e4;

// --- inlined: Zj ---
const Zj = 3e4;

// --- inlined: ii ---
let ii = {
  sellerKeys: [],
  sellerKeyRows: [],
  loadedAt: 0
};

// --- inlined: fb ---
function fb() {
  return {
    sellerKeys: [...ii.sellerKeys],
    sellerKeyRows: [...ii.sellerKeyRows],
    loadedAt: ii.loadedAt
  };
}

// --- inlined: L0 ---
const L0 = new Set();

// --- inlined: jH ---
function jH(e) {
  return typeof e != "function" ? () => {} : (L0.add(e), () => {
    L0.delete(e);
  });
}

// --- inlined: Zs ---
let Zs = 0;

// --- inlined: fC ---
function fC() {
  Zs += 1, nd({
    force: !0
  });
}

// --- inlined: Db ---
const Db = new Map();

// --- inlined: wj ---
const wj = 12e3;

// --- inlined: Fb ---
let Fb = Promise.resolve();

// --- inlined: Fc ---
let Fc = 0;

// --- inlined: Sr ---
let Sr = null;

// --- inlined: ld ---
let ld = null;

// --- inlined: hs ---
let hs = null;

// --- inlined: Va ---
let Va = null;

// --- inlined: An ---
function An() {
  return Va;
}

// --- inlined: Sj ---
function Sj() {
  return hs ?? An();
}

// --- inlined: Cj ---
function Cj() {
  if (Fc += 1, Sr || (Sr = {
    ok: 0,
    fail: 0,
    lastErr: ""
  }), ld) return;
  ld = Sj()?.loading?.("正在处理钉钉打招呼…", {
    duration: 0
  }) ?? null;
}

// --- inlined: Xa ---
const Xa = /^\d{6,20}$/;

// --- inlined: JS ---
async function JS(e) {
  const t = String(e || "").trim();
  if (!t || typeof window.api?.sxjkSellerPlainMapLookup != "function") return "";
  try {
    const r = await window.api.sxjkSellerPlainMapLookup({
        sellerKey: t
      }),
      o = String(r?.plainUserId || "").trim();
    return r?.ok && r?.hit && Xa.test(o) ? o : "";
  } catch {
    return "";
  }
}

// --- inlined: iH ---
function iH(e) {
  const t = [],
    r = new Set();
  for (const o of Array.isArray(e) ? e : []) {
    if (o?.loginCheckSessionValid === !1) continue;
    const n = String(o?.id || "").trim();
    !n || r.has(n) || (r.add(n), t.push(n));
  }
  return t;
}

// --- inlined: sb ---
function sb(e) {
  for (let t = e.length - 1; t > 0; t--) {
    const r = Math.floor(Math.random() * (t + 1)),
      o = e[t];
    e[t] = e[r], e[r] = o;
  }
  return e;
}

// --- inlined: GS ---
async function GS(e = {}) {
  if (typeof window > "u") return [];
  if (typeof window.api?.listAccounts != "function") return [];
  if (typeof window.api?.getXianyuMtopCookieForTask != "function") return [];
  const t = Math.min(8, Math.max(1, Math.floor(Number(e.maxCandidates)) || 5)),
    r = Math.min(24, Math.max(t, Math.floor(Number(e.maxProbe)) || 12)),
    o = new Set((Array.isArray(e.excludeIds) ? e.excludeIds : []).map(p => String(p || "").trim()).filter(Boolean)),
    n = [...new Set((Array.isArray(e.preferIds) ? e.preferIds : []).map(p => String(p || "").trim()).filter(p => p && !o.has(p)))];
  let i;
  try {
    i = await window.api.listAccounts();
  } catch {
    return [];
  }
  if (!i?.ok || !Array.isArray(i.items)) return [];
  const a = iH(i.items).filter(p => !o.has(p)),
    s = new Set(n),
    l = a.filter(p => !s.has(p));
  sb(n), sb(l);
  const c = [...n.filter(p => a.includes(p)), ...l],
    d = [];
  let u = 0;
  for (const p of c) {
    if (d.length >= t || u >= r) break;
    u += 1;
    try {
      const g = await window.api.getXianyuMtopCookieForTask({
          mode: "account",
          accountId: p
        }),
        f = String(g?.cookie || "").trim();
      g?.ok && f && d.push({
        accountId: p,
        cookie: f
      });
    } catch {}
  }
  return d;
}

// --- inlined: lb ---
const lb = 3;

// --- inlined: uH ---
async function uH(e, t, r) {
  const o = String(e || "").trim(),
    n = String(t || "").trim();
  if (!(!o || !Xa.test(n)) && typeof window.api?.sxjkSellerPlainMapPut == "function") try {
    await window.api.sxjkSellerPlainMapPut({
      sellerKey: o,
      plainUserId: n,
      nick: String(r?.seller || "").trim().slice(0, 120),
      avatar: String(r?.sellerAvatar || "").trim().slice(0, 512)
    });
  } catch {}
}

// --- inlined: eC ---
async function eC(e = {}) {
  const t = String(e.itemId || "").trim(),
    r = String(e.sellerKey || "").trim();
  if (!t || !r || typeof window.api?.sxjkMtopPcItemSeller != "function") return "";
  let o = Array.isArray(e.pool) ? e.pool.filter(s => s?.cookie && s?.accountId) : [];
  o.length || (o = await GS({
    preferIds: e.fallbackAccountId ? [String(e.fallbackAccountId)] : [],
    maxCandidates: lb
  }));
  const n = String(e.fallbackCookie || "").trim(),
    i = String(e.fallbackAccountId || "").trim();
  n && i && !o.some(s => s.accountId === i) && (o = [{
    accountId: i,
    cookie: n
  }, ...o]), !o.length && n && (o = [{
    accountId: i || "_",
    cookie: n
  }]);
  const a = o.slice(0, lb);
  for (const s of a) try {
    const l = await window.api.sxjkMtopPcItemSeller({
        itemId: t,
        sellerKey: r,
        accountId: s.accountId !== "_" ? s.accountId : void 0,
        client_mtop_cookie: s.cookie,
        cookie: s.cookie,
        forceUserPageHead: !0
      }),
      c = String(l?.sellerUserId || "").trim();
    if (l?.ok && Xa.test(c)) return await uH(r, c, e.item), c;
  } catch {}
  return "";
}

// --- inlined: fH ---
async function fH(e = {}) {
  const t = String(e.accountId || "").trim(),
    r = String(e.itemId || "").trim(),
    o = String(e.sellerKey || "").trim(),
    n = String(e.fallbackPeerUserId || "").trim();
  if (!t || !r) return {
    ok: !1,
    msg: "缺少打招呼参数"
  };
  if (Xa.test(n)) return {
    ok: !0,
    peerUserId: n
  };
  if (typeof window > "u" || typeof window.api?.getXianyuMtopCookieForTask != "function") return {
    ok: !1,
    msg: "当前环境无法读取账号 Cookie"
  };
  if (o) {
    const i = await JS(o);
    if (i) return {
      ok: !0,
      peerUserId: i
    };
    const a = await eC({
      itemId: r,
      sellerKey: o,
      fallbackAccountId: t
    });
    if (a) return {
      ok: !0,
      peerUserId: a
    };
  }
  return {
    ok: !1,
    msg: "未能解析卖家 id，请稍后在推送日志里重试"
  };
}

// --- inlined: aH ---
const aH = 100;

// --- inlined: ab ---
const ab = new Map();

// --- inlined: oH ---
const oH = 8e3;

// --- inlined: Qn ---
const Qn = "已打开闲鱼验证窗口：请把滑块拖到最右边完成验证，然后关闭该窗口。";

// --- inlined: nH ---
function nH(e = {}) {
  const t = String(e.accountId || "").trim() || "_",
    r = e.r && typeof e.r == "object" ? e.r : {},
    o = Date.now(),
    n = ab.get(t) || 0;
  if (o - n < oH) return;
  ab.set(t, o);
  const i = e.messageApi ?? An();
  if (r.imPageOpened || r.sliderVerifyOpened) {
    i?.warning?.(`${Qn} 验证通过后会自动重试打招呼（无需等新上新）。`, {
      duration: 8e3
    });
    return;
  }
  const a = Sp(r.msg) || String(r.msg || "发送失败");
  i?.warning?.(`自动打招呼失败：${a}`, {
    duration: 5e3
  });
}

// --- inlined: tC ---
async function tC({
  accountId: e,
  peerUserId: t,
  itemId: r,
  steps: o
}) {
  if (typeof window > "u" || typeof window.api?.sxjkGoofishImTestSend != "function") return {
    ok: !1,
    msg: "当前环境不支持私聊发送"
  };
  const n = String(e || "").trim(),
    i = String(t || "").trim(),
    a = String(r || "").trim(),
    s = Array.isArray(o) ? o : [];
  if (!n || !i || !a || !s.length) return {
    ok: !1,
    msg: "缺少打招呼参数"
  };
  for (let l = 0; l < s.length; l++) {
    l > 0 && (await new Promise(p => setTimeout(p, aH)));
    const c = s[l],
      d = String(c?.kind || "").toLowerCase() === "image" ? {
        accountId: n,
        peerUserId: i,
        itemId: a,
        imageUrl: String(c?.imageUrl || "").trim(),
        imageWidth: Math.floor(Number(c?.imageWidth)),
        imageHeight: Math.floor(Number(c?.imageHeight))
      } : {
        accountId: n,
        peerUserId: i,
        itemId: a,
        text: String(c?.text || "").trim().slice(0, 500)
      },
      u = await window.api.sxjkGoofishImTestSend(d);
    if (!u?.ok) return console.warn("[sxjkGreetingAutoSend] greeting send failed", u?.msg), nH({
      accountId: n,
      r: u
    }), {
      ok: !1,
      msg: String(u?.msg || "发送失败"),
      imPageOpened: !!u?.imPageOpened,
      sliderVerifyOpened: !!u?.sliderVerifyOpened
    };
  }
  return {
    ok: !0
  };
}

// --- inlined: _j ---
async function _j(e) {
  const t = String(e?.accountId || "").trim(),
    r = String(e?.itemId || "").trim(),
    o = String(e?.sellerKey || "").trim(),
    n = Array.isArray(e?.greetingSteps) ? e.greetingSteps : [];
  if (!t || !r || !n.length) {
    Sr && (Sr.fail += 1), Sr && (Sr.lastErr = "钉钉打招呼参数不完整");
    return;
  }
  const i = await fH({
    accountId: t,
    itemId: r,
    sellerKey: o,
    fallbackPeerUserId: String(e?.peerUserId || "").trim()
  });
  if (!i.ok || !i.peerUserId) {
    Sr && (Sr.fail += 1, Sr.lastErr = i.msg || "未能解析卖家");
    return;
  }
  const a = await tC({
    accountId: t,
    peerUserId: i.peerUserId,
    itemId: r,
    steps: n
  });
  if (a?.ok) {
    Sr && (Sr.ok += 1);
    return;
  }
  try {
    Oa().clearGoofishImWarmupOk(t);
  } catch {}
  Sr && (Sr.fail += 1, Sr.lastErr = String(a?.msg || "发送失败"), a?.imPageOpened && (Sr.imPageOpened = !0), a?.sliderVerifyOpened && (Sr.sliderVerifyOpened = !0));
}

// --- inlined: WC ---
function WC(e, t) {
  hs?.success?.(e, t);
}

// --- inlined: yr ---
function yr(e, t) {
  const r = String(e || "").trim();
  if (!r) return;
  (hs ?? An())?.warning?.(r, t);
}

// --- inlined: kj ---
function kj() {
  if (Fc = Math.max(0, Fc - 1), Fc > 0) return;
  try {
    ld?.destroy?.();
  } catch {}
  ld = null;
  const e = Sr;
  if (Sr = null, !(!e || e.ok === 0 && e.fail === 0)) {
    if (e.ok > 0 && e.fail === 0) {
      WC(e.ok === 1 ? "钉钉打招呼已发出，请到闲鱼确认" : `已完成 ${e.ok} 条钉钉打招呼，请到闲鱼确认`, {
        duration: 4e3
      });
      return;
    }
    if (e.ok > 0 && e.fail > 0) {
      yr(`钉钉打招呼：${e.ok} 条成功，${e.fail} 条失败`, {
        duration: 5e3
      });
      return;
    }
    e.imPageOpened || e.sliderVerifyOpened || yr(Sp(e.lastErr) || e.lastErr || "钉钉打招呼发送失败", {
      duration: 5e3
    });
  }
}

// --- inlined: Aj ---
function Aj(e) {
  const t = String(e?.accountId || "").trim(),
    r = String(e?.itemId || "").trim(),
    o = `${t}:${r}`,
    n = Date.now(),
    i = Db.get(o) || 0;
  i > 0 && n - i < wj || (Db.set(o, n), Fb = Fb.then(async () => {
    Cj();
    try {
      await _j(e);
    } catch (a) {
      try {
        Oa().clearGoofishImWarmupOk(t);
      } catch {}
      Sr && (Sr.fail += 1, Sr.lastErr = String(a?.message || a)), console.warn("[sxjkListen] greeting_send", a);
    } finally {
      kj();
    }
  }).catch(a => {
    console.warn("[sxjkListen] greeting_send queue", a);
  }));
}

// --- inlined: pb ---
const pb = new Map();

// --- inlined: hb ---
function hb(e) {
  const t = `${String(e || "").trim()}:`;
  for (const r of [...pb.keys()]) r.startsWith(t) && pb.delete(r);
}

// --- inlined: Si ---
function Si(e, t = new Date()) {
  return e?.enabled ? Zn(e) ? !bl(e, t) : !0 : !1;
}

// --- inlined: kC ---
function kC(e) {
  return (e || []).map(t => String(t || "").trim()).filter(t => t && !o7(t));
}

// --- inlined: xC ---
function xC(e) {
  const t = Array.isArray(e) ? e : [],
    r = [],
    o = new Set();
  for (const n of t) {
    const i = String(n?.id || "").trim().slice(0, 64);
    !i || o.has(i) || yp(n) && (mC(n) || (o.add(i), r.push(i)));
  }
  return r;
}

// --- inlined: wC ---
function wC({
  items: e,
  cursor: t,
  intervalMs: r,
  baseDueMs: o
}) {
  const n = new Map(),
    i = Array.isArray(e) ? e : [],
    a = i.length,
    s = Math.max(1, Number(r) || 1),
    l = Number.isFinite(Number(o)) ? Number(o) : Date.now();
  if (!a) return n;
  const c = Number.isFinite(Number(t)) && Number(t) >= 0 ? Math.floor(Number(t)) : 0;
  for (let d = 0; d < a; d++) {
    const u = String(i[d]?.id || "").trim();
    if (!u) continue;
    const p = (d - c % a + a) % a;
    n.set(u, l + p * s);
  }
  return n;
}

// --- inlined: yC ---
function yC({
  accounts: e,
  items: t,
  cursor: r
} = {}) {
  const o = Array.isArray(e) ? e.filter(l => String(l || "").trim()) : [],
    n = Array.isArray(t) ? t.filter(Boolean) : [];
  if (!o.length || !n.length) return null;
  const i = Number.isFinite(Number(r)) && Number(r) >= 0 ? Math.floor(Number(r)) : 0,
    a = String(o[i % o.length] || "").trim(),
    s = n[i % n.length];
  return !a || !s ? null : {
    accountId: a,
    item: s,
    nextCursor: i + 1
  };
}

// --- inlined: qb ---
let qb = 0;

// --- inlined: Qj ---
const Qj = 12e4;

// --- inlined: xl ---
function xl(e) {
  return String(e ?? "").replace(/^闲鱼：\s*/i, "").trim();
}

// --- inlined: uc ---
function uc(e) {
  const t = xl(e);
  return !t || /TOKEN_EXOIRED|TOKEN_EXPIRED|令牌过期|FAIL_SYS_TOKEN|TOKEN_EMPTY|Network Error|超时\s*$/i.test(t) ? !1 : /RGV587|挤爆|哎哟喂|USER_VALIDATE|FAIL_SYS_USER_VALIDATE|滑块|人机验证|人机校验|安全验证|risk\.taobao|风控/i.test(t);
}

// --- inlined: mb ---
const mb = new Map();

// --- inlined: e7 ---
const e7 = 6e4;

// --- inlined: _C ---
function _C(e) {
  const t = String(e || "").trim();
  if (!t) return !1;
  const r = mb.get(t) || 0;
  return Date.now() - r < e7 ? !1 : (mb.set(t, Date.now()), !0);
}

// --- inlined: $i ---
function $i(e) {
  return String(e?.xianyu_mode || "").trim() === "account" || Fh(e?.xianyu_listen_account_ids).length > 0 || String(e?.xianyu_account_id || "").trim().slice(0, 64) && !String(e?.guest_cookie_header || "").trim() ? "account" : "guest";
}

// --- inlined: jb ---
let jb = Promise.resolve();

// --- inlined: Ub ---
let Ub = 0;

// --- inlined: Ns ---
const Ns = 200;

// --- inlined: Aa ---
function Aa(e) {
  const t = jb.then(async () => {
    const r = Date.now(),
      o = Math.max(0, Ub - r);
    return o > 0 && (await new Promise(n => setTimeout(n, o))), Ub = Date.now() + Ns, e();
  });
  return jb = t.catch(() => {}), t;
}

// --- inlined: s7 ---
async function s7(e) {
  if (!Mo(e?.dingtalk_push_enabled)) return [];
  try {
    const t = await window.api.getAppConfig();
    if (!t?.ok) return [];
    const r = Array.isArray(t.config?.dingtalkRobots) ? t.config.dingtalkRobots : [],
      o = Array.isArray(e?.dingtalk_robot_indices) ? e.dingtalk_robot_indices : [],
      n = new Set(),
      i = [];
    for (const s of o) {
      const l = Math.floor(Number(s));
      !Number.isFinite(l) || l < 0 || n.has(l) || (n.add(l), i.push(l));
    }
    // 开了推送但一个机器人都没勾：默认推给全部可用机器人，不再静默不推
    i.length || r.forEach((s, l) => i.push(l));
    const a = [];
    for (const s of i) {
      const l = r[s],
        c = String(l?.webhook ?? "").trim(),
        d = String(l?.secret ?? "").trim();
      c && l?.available !== !1 && a.push({
        webhook: c,
        secret: d
      });
    }
    return a;
  } catch {
    return [];
  }
}

// --- inlined: bH ---
function bH(e) {
  const t = Array.isArray(e) ? e.filter(n => String(n?.webhook || "").trim()) : [];
  if (!t.length) return null;
  const r = Math.floor(Math.random() * t.length),
    o = t[r];
  return o ? {
    webhook: String(o.webhook).trim(),
    secret: String(o.secret || "").trim()
  } : null;
}

// --- inlined: AC ---
function AC(e) {
  return String(e ?? "").replace(/^闲鱼：\s*/i, "").trim();
}

// --- inlined: n7 ---
function n7(e) {
  const t = AC(e);
  if (!t) return "闲鱼暂时不让搜，原因不明";
  if (/挤爆|哎哟喂|RGV587/i.test(t)) return "访问太频繁，闲鱼让你稍后再试";
  if (/滑块|人机|安全验证|USER_VALIDATE|FAIL_SYS_USER_VALIDATE/i.test(t)) return "需要完成安全验证（如滑块），这个号暂时不能搜商品";
  if (/风控/i.test(t)) return "账号被闲鱼限制，暂时不能正常搜商品";
  const r = t.split("::").pop()?.trim();
  return r && r.length > 0 && r.length <= 40 && !/^FAIL_SYS_/i.test(r) ? r : "闲鱼暂时不让搜，请稍后在「账号管理」完成验证或换号再试";
}

// --- inlined: i7 ---
function i7(e) {
  const t = AC(e).slice(0, 500),
    r = n7(e);
  return !t || t === r ? r : `${r}

${t}`;
}

// --- inlined: GH ---
const GH = 2;

// --- inlined: vn ---
function vn(e) {
  return String(e ?? "");
}

// --- inlined: EC ---
async function EC(e) {
  if (!Fi()) return;
  const t = Array.isArray(e?.rows) ? e.rows : [];
  if (!t.length) return;
  const r = typeof e.getRowKeyword == "function" ? e.getRowKeyword : b => String(b?.keyword || b?.id || "").trim().slice(0, 80),
    o = [],
    n = new Set(),
    i = [];
  for (const b of t) {
    if (!b || !Mo(b.dingtalk_push_enabled)) continue;
    const x = r(b) || "";
    x && i.push(x);
    const w = await s7(b);
    for (const S of w) {
      const C = String(S?.webhook || "").trim();
      !C || n.has(C) || (n.add(C), o.push({
        webhook: C,
        secret: String(S.secret || "").trim()
      }));
    }
  }
  const a = bH(o);
  if (!a) return;
  const s = [...new Set(i)].slice(0, 48),
    l = String(e.productName || "监听").trim(),
    c = String(e.accountLabel || "该账号").trim(),
    d = i7(e.errSnippet),
    u = [...new Set(Array.isArray(e.contextKeywords) ? e.contextKeywords : [])].filter(Boolean).slice(0, 48),
    p = u.length > 0 ? `### 触发检查时

${u.join("、")}

---

` : "",
    g = `闲鱼${l} · 有账号被拦，已暂时跳过`,
    f = String(e.dedupeKey || "").trim(),
    h = s.length ? s.join("、") : "—",
    m = `### 发生了什么

账号 **${c}** 搜商品时被闲鱼拦住了。

---

${p}### 软件已帮你做了这些

- 已暂时跳过该账号约 **${GH} 小时**，其它可用账号继续轮询
- **未暂停**你的监听任务

---

### 相关监听

${h}

---

### 闲鱼说

${d}

---

### 这个号怎么办

先别再用这个账号搜商品，到 **账号管理** 完成安全验证（如有滑块）；或停用几小时（一般 2～6 小时）后再试。

---

### 你要做什么

打开「账号管理」查看该号状态；其它账号仍会按全局轮询间隔继续检查。`,
    v = vn(m);
  await On({
    title: g,
    text: v,
    credentialsOverride: a,
    ...(f ? {
      sxjkListenStateDedupe: f
    } : {})
  });
}

// --- inlined: _f ---
function _f(e, t = "", r = "") {
  const o = String(t || "").trim();
  if (o) return o;
  const n = String(r || "").trim();
  return n || String(e?.xianyu_account_id || "").trim();
}

// --- inlined: Sa ---
async function Sa(e) {
  if (!Mo(e?.dingtalk_push_enabled)) return [];
  try {
    const t = await window.api.getAppConfig();
    if (!t?.ok) return [];
    const r = Array.isArray(t.config?.dingtalkRobots) ? t.config.dingtalkRobots : [],
      o = Array.isArray(e?.dingtalk_robot_indices) ? e.dingtalk_robot_indices : [],
      n = new Set(),
      i = [];
    for (const s of o) {
      const l = Math.floor(Number(s));
      !Number.isFinite(l) || l < 0 || n.has(l) || (n.add(l), i.push(l));
    }
    // 开了推送但一个机器人都没勾：默认推给全部可用机器人，不再静默不推
    i.length || r.forEach((s, l) => i.push(l));
    const a = [];
    for (const s of i) {
      const l = r[s],
        c = String(l?.webhook ?? "").trim(),
        d = String(l?.secret ?? "").trim();
      c && l?.available !== !1 && a.push({
        webhook: c,
        secret: d
      });
    }
    return a;
  } catch {
    return [];
  }
}

// --- inlined: Rj ---
function Rj(e) {
  const t = xl(e);
  if (!t) return "闲鱼暂时不让搜，原因不明";
  if (/挤爆|哎哟喂|RGV587/i.test(t)) return "访问太频繁，闲鱼让你稍后再试";
  if (/滑块|人机|安全验证|USER_VALIDATE|FAIL_SYS_USER_VALIDATE/i.test(t)) return "需要完成安全验证（如滑块），这个号暂时不能搜商品";
  if (/SESSION_EXPIRED|Session过期|登录已失效|FAIL_SYS_SESSION/i.test(t)) return "登录已失效，需要重新登录";
  if (/TOKEN|令牌/i.test(t)) return "登录凭证过期，需要重新登录";
  if (/风控/i.test(t)) return "账号被闲鱼限制，暂时不能正常搜商品";
  const r = t.split("::").pop()?.trim();
  return r && r.length > 0 && r.length <= 40 && !/^FAIL_SYS_/i.test(r) ? r : "闲鱼暂时不让搜，请稍后在「账号管理」重新登录或换号再试";
}

// --- inlined: Ob ---
function Ob(e) {
  const t = xl(e).slice(0, 500),
    r = Rj(e);
  return !t || t === r ? r : `${r}

${t}`;
}

// --- inlined: Cd ---
function Cd() {
  return typeof window.api?.sendDingtalkActionCard == "function";
}

// --- inlined: tE ---
function tE() {
  return Fi() || Cd();
}

// --- inlined: K0 ---
function K0(e) {
  const t = Array.isArray(e) ? e : [];
  if (!t.length) return null;
  const r = Math.floor(Math.random() * t.length);
  return t[r] || null;
}

// --- inlined: US ---
function US(e) {
  return String(e || "").trim().replace(/\/+$/, "") || "";
}

// --- inlined: AS ---
function AS(e) {
  return String(e || "").trim().replace(/\/+$/, "");
}

// --- inlined: ES ---
function ES() {
  return getApiBase();
}

// --- inlined: Zo ---
function Zo() {
  const e = "".trim();
  return AS(e || ES());
}

// --- inlined: gf ---
function gf(e) {
  const t = US(e?.apiBase ?? Zo()),
    r = Math.floor(Number(e?.uid)),
    o = String(e?.taskId ?? e?.task?.id ?? "").trim().slice(0, 64),
    n = {
      startUrl: "",
      pauseUrl: "",
      pauseAllUrl: ""
    };
  if (!t || !Number.isFinite(r) || r < 1 || !o) return n;
  const i = (a, s) => {
    const l = new URLSearchParams();
    return l.set("uid", String(r)), l.set("cmd", a), l.set("task_id", s), `${t}/app/xy-sxjk/listenTasks/quickCmd?${l.toString()}`;
  };
  return {
    startUrl: i("start", o),
    pauseUrl: i("pause", o),
    pauseAllUrl: i("pause_all", "0")
  };
}

// --- inlined: vp ---
async function vp(e) {
  const t = window.api?.sendDingtalkActionCard;
  return typeof t != "function" ? {
    success: !1,
    error: "当前环境不支持互动卡片"
  } : t(e);
}

// --- inlined: cd ---
function cd(e, t, r) {
  return `${String(e || "")}	${String(t || "")}	${String(r || "")}`;
}

// --- inlined: G0 ---
const G0 = new Map();

// --- inlined: Pj ---
const Pj = 15 * 60 * 1e3;

// --- inlined: Bj ---
function Bj(e, t, r) {
  const o = cd(e, t, r),
    n = Date.now(),
    i = G0.get(o) || 0;
  return n - i < Pj ? !1 : (G0.set(o, n), !0);
}

// --- inlined: Dc ---
function Dc(e) {
  return /未登录|请登录|FAIL_SYS_SESSION|NOT_LOGIN|LOGIN_REQUIRED|需登录/i.test(String(e || ""));
}

// --- inlined: Lb ---
const Lb = 8e3;

// --- inlined: KC ---
function KC(e) {
  let t = String(e ?? "").replace(/\r\n/g, `
`).replace(/\r/g, `
`);
  return t = t.replace(/\u00a0/g, " "), t = t.trim(), t.length <= Lb ? t : t.slice(0, Lb);
}

// --- inlined: Qo ---
function Qo(e, t = 120) {
  const r = String(e || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return r.length <= t ? r : `${r.slice(0, t).trimEnd()}…`;
}

// --- inlined: Kj ---
function Kj(e) {
  if (!e?.length) return "";
  const t = e.slice(0, 3).map(o => Qo(o.title, 40)),
    r = e.length > 3 ? ` …共${e.length}条` : "";
  return t.join("；") + r;
}

// --- inlined: Th ---
const Th = 50;

// --- inlined: Xj ---
function Xj(e) {
  return ta(e).slice(0, 12);
}

// --- inlined: Yj ---
function Yj(e) {
  const t = Array.isArray(e) ? e : [];
  return t.slice(0, Math.min(t.length, Th)).map(r => {
    const o = Xj(r),
      n = Array.isArray(r.serviceLabels) ? r.serviceLabels.map(a => ko(a, 48)).filter(Boolean).slice(0, 8) : [],
      i = Array.isArray(r.serviceIcons) ? r.serviceIcons.map(a => ({
        label: String(a?.label || "").trim().slice(0, 32),
        url: String(a?.url || "").trim().slice(0, 512)
      })).filter(a => a.url).slice(0, 8) : [];
    return {
      itemId: String(r.itemId || "").trim().slice(0, 48),
      title: KC(r.title),
      price: String(r.price != null ? r.price : "").trim().slice(0, 48),
      city: String(r.city || "").trim().slice(0, 48),
      timeDisplay: String(r.timeDisplay || "").trim().slice(0, 100),
      pic: o[0] || "",
      pics: o,
      seller: String(r.seller || "").trim().slice(0, 80),
      sellerUserId: String(r.sellerUserId || "").trim().slice(0, 256),
      sellerBlacklistId: String(r.sellerBlacklistId || "").trim().slice(0, 256),
      sellerPlainUserId: String(r.sellerPlainUserId || "").trim().slice(0, 256),
      sellerAvatar: String(r.sellerAvatar || "").trim().slice(0, 512),
      yanhuobaoLabel: ko(r.yanhuobaoLabel, 48),
      yanhuobaoIconUrl: String(r.yanhuobaoIconUrl || "").trim().slice(0, 512),
      sellerCredit: ko(r.sellerCredit, 40),
      wantLabel: ko(r.wantLabel, 32),
      buyerCreditLabel: ko(r.buyerCreditLabel, 40),
      serviceLabels: n,
      serviceIcons: i
    };
  }).filter(r => r.itemId);
}

// --- inlined: dd ---
function dd(e) {
  if (e == null || typeof e == "string" || typeof e != "object") return e;
  try {
    return JSON.parse(JSON.stringify(pn(e)));
  } catch {
    return;
  }
}

// --- inlined: wa ---
function wa(e) {
  hs?.error?.(e);
}

// --- inlined: nm ---
function nm(e) {
  try {
    return JSON.stringify(e ?? null);
  } catch {
    return "";
  }
}

// --- inlined: XA ---
function XA(e, t) {
  const r = new Map((Array.isArray(e) ? e : []).map(n => [String(n?.id || ""), n])),
    o = [];
  for (const n of Array.isArray(t) ? t : []) {
    const i = String(n?.id || "").trim();
    if (!i) continue;
    const a = r.get(i);
    (!a || nm(a) !== nm(n)) && o.push(n);
  }
  return o;
}

// --- inlined: IA ---
function IA(e, t) {
  return it.post("/app/xy-sxjk/pcListenTasks/upsert", e, t);
}

// --- inlined: im ---
async function im(e) {
  if (!String(e?.id || "").trim()) return {
    ok: !1,
    error: "无效任务"
  };
  try {
    return await IA(e, {
      custom: {
        silentError: !0
      }
    }), {
      ok: !0
    };
  } catch (r) {
    return {
      ok: !1,
      error: String(r?.msg || r?.message || "保存失败").trim()
    };
  }
}

// --- inlined: Wb ---
let Wb = Promise.resolve();

// --- inlined: A7 ---
function A7(e, t = new Date()) {
  let r = null;
  for (const o of e || []) {
    if (!Zn(o)) continue;
    const n = _7(o, t);
    n != null && (r = r == null ? n : Math.min(r, n));
  }
  return r;
}

// --- inlined: Gb ---
const Gb = 15e3;

// --- inlined: Vh ---
function Vh(e) {
  return !e || typeof e != "object" ? "{}" : JSON.stringify({
    k: String(e.keyword || "").trim(),
    sm: String(e.sort_mode || "").trim(),
    pd: String(e.publish_days || "").trim(),
    pf: String(e.price_from || "").trim(),
    pt: String(e.price_to || "").trim(),
    qf: J9(e.quick_filters),
    dn: !!e.division_nationwide,
    dl: Dh(e.division_leaf_ids)
  });
}

// --- inlined: yl ---
const yl = new Map();

// --- inlined: mj ---
const mj = 50;

// --- inlined: jC ---
function jC(e) {
  const t = Math.floor(Number(e) || 1);
  return Math.min(mj, Math.max(1, t));
}

// --- inlined: qC ---
function qC(e) {
  if (!e || e.maxPage == null) return null;
  let t = jC(e.maxPage);
  return e.emptyFromPage != null && (t = Math.min(t, Math.max(1, e.emptyFromPage - 1))), Math.max(1, t);
}

// --- inlined: Mb ---
function Mb(e) {
  const t = String(e?.id || "").trim(),
    r = Vh(e);
  if (!t) return {
    fingerprint: r,
    maxPage: null,
    numFound: null,
    highestPageWithData: null,
    emptyFromPage: null,
    effectiveMaxPage: null
  };
  const o = yl.get(t);
  return !o || o.fingerprint !== r ? {
    fingerprint: r,
    maxPage: null,
    numFound: null,
    highestPageWithData: null,
    emptyFromPage: null,
    effectiveMaxPage: null
  } : {
    fingerprint: r,
    maxPage: o.maxPage,
    numFound: o.numFound ?? null,
    highestPageWithData: o.highestPageWithData ?? null,
    emptyFromPage: o.emptyFromPage ?? null,
    effectiveMaxPage: qC(o)
  };
}

// --- inlined: Yd ---
function Yd(e, t) {
  const r = String(e || "").trim(),
    o = String(t || "").trim();
  return r === "create_desc" || r === "publish_latest" || !r && o === "latest";
}

// --- inlined: zj ---
function zj(e, t, r = {}) {
  const o = String(t?.sort_mode || "").trim(),
    n = String(t?.publish_days || "").trim();
  console.info("[sxjkListen][搜索分页]", {
    阶段: e,
    任务ID: String(t?.id || "").trim(),
    关键词: String(t?.keyword || "").trim().slice(0, 60),
    排序: o || n || "—",
    固定第1页: Yd(o, n),
    ...r
  });
}

// --- inlined: uE ---
const uE = {
  itemTitle: !0,
  price: !0,
  city: !0,
  time: !0,
  sellerNick: !0,
  yanhuobao: !0,
  sellerCredit: !0,
  want: !0,
  buyerCredit: !0,
  services: !0,
  link: !0
};

// --- inlined: Ho ---
function Ho(e) {
  const t = {
    ...uE
  };
  if (!e || typeof e != "object") return t;
  for (const r of Object.keys(t)) Object.prototype.hasOwnProperty.call(e, r) && (t[r] = !!e[r]);
  return t;
}

// --- inlined: F0 ---
async function F0() {
  try {
    const e = await window.api.getAppConfig();
    return e?.ok ? {
      fields: Ho(e.config?.dingtalkPushFields),
      displayMode: String(e.config?.dingtalkPushDisplayMode || "markdown")
    } : {
      fields: Ho(void 0),
      displayMode: "markdown"
    };
  } catch {
    return {
      fields: Ho(void 0),
      displayMode: "markdown"
    };
  }
}

// --- inlined: jS ---
const jS = 8;

// --- inlined: X9 ---
function X9(e) {
  const t = Math.floor(Number(e));
  return !Number.isFinite(t) || t < 1 ? jS : Math.min(Th, t);
}

// --- inlined: T0 ---
async function T0() {
  try {
    const e = await window.api.getAppConfig(),
      t = e?.ok ? e.config?.dingtalkMaxPushPerBatch : void 0;
    return X9(t);
  } catch {
    return jS;
  }
}

// --- inlined: Nb ---
let Nb = Promise.resolve();

// --- inlined: Hb ---
let Hb = 0;

// --- inlined: NC ---
const NC = {};

// --- inlined: Wj ---
const Wj = Math.max(2500, Number.parseInt(NC?.VITE_SXJK_MTOP_MIN_GAP_MS || "", 10) || 5200);

// --- inlined: kf ---
function kf(e) {
  const t = Nb.then(async () => {
    const r = Date.now(),
      o = Math.max(0, Hb - r);
    return o > 0 && (await new Promise(n => setTimeout(n, o))), Hb = Date.now() + Wj, e();
  });
  return Nb = t.catch(() => {}), t;
}

// --- inlined: Oj ---
function Oj(e, t = {}) {
  const r = t?.mode === "account" || String(e?.xianyu_mode || "").trim() === "account" ? "account" : "guest",
    o = Array.isArray(t?.listenIds) ? t.listenIds.map(a => String(a || "").trim()).filter(Boolean) : [],
    n = ni(e),
    i = o.length ? o : n;
  return dd({
    keyword: String(e?.keyword || "").trim(),
    match_sub: e?.match_sub,
    match_sub_price_ranges: e?.match_sub_price_ranges,
    exclude_keywords: e?.exclude_keywords,
    exclude_seller_keywords: e?.exclude_seller_keywords,
    price_from: e?.price_from,
    price_to: e?.price_to,
    publish_days: e?.publish_days,
    sort_mode: e?.sort_mode,
    sort_latest_within_minutes: e?.sort_latest_within_minutes,
    quick_filters: e?.quick_filters,
    division_nationwide: e?.division_nationwide,
    division_leaf_ids: e?.division_leaf_ids,
    xianyu_mode: r,
    xianyu_listen_account_ids: i,
    xianyu_account_id: String(e?.xianyu_account_id || "").trim(),
    guest_cookie_header: e?.guest_cookie_header,
    poll_account_rotate_index: e?.poll_account_rotate_index
  }) || {};
}

// --- inlined: VC ---
function VC(e) {
  return {
    fingerprint: e,
    maxPage: null,
    numFound: null,
    highestPageWithData: null,
    emptyFromPage: null
  };
}

// --- inlined: Fj ---
function Fj(e) {
  if (Yd(e?.sort_mode, e?.publish_days)) return 1;
  const t = String(e?.id || "").trim();
  if (!t) return 1;
  const r = Vh(e);
  let o = yl.get(t);
  (!o || o.fingerprint !== r) && (o = VC(r), yl.set(t, o));
  const n = qC(o);
  return n == null ? 1 : Math.floor(Math.random() * n) + 1;
}

// --- inlined: gj ---
const gj = 90;

// --- inlined: q0 ---
const q0 = 90;

// --- inlined: HC ---
function HC(e) {
  return Yd(e?.sort_mode, e?.publish_days) ? gj : q0;
}

// --- inlined: GC ---
function GC(e) {
  if (e == null) return "请求失败";
  if (typeof e == "string") return e.trim() || "请求失败";
  if (typeof e == "object") {
    const t = e.msg ?? e.message;
    if (t != null && String(t).trim()) return String(t).trim();
  }
  try {
    return String(e);
  } catch {
    return "请求失败";
  }
}

// --- inlined: Mj ---
async function Mj(e, t, r) {
  const o = String(r || "").trim(),
    n = String(t || "").trim();
  if (!(!o || o === n) && e === "guest" && typeof window.api?.setGuestCookie == "function") try {
    await window.api.setGuestCookie({
      scope: "global",
      cookieHeader: o
    });
  } catch {}
}

// --- inlined: wf ---
async function wf({
  task: e,
  ck: t,
  pollListenMeta: r,
  sellerBlacklistIds: o,
  silentError: n
}) {
  const i = Oj(e, r),
    a = Fj(e),
    s = HC(e),
    l = String(t?.cookie || "").trim(),
    c = String(r?.pollAccountId || t?.accountId || t?.id || "").trim(),
    d = window.api?.sxjkMtopSearch;
  if (typeof d != "function") return {
    ok: !1,
    error: "当前环境无法本机搜索闲鱼",
    skipped: !1
  };
  let u;
  try {
    const g = dd({
      cookie: l,
      client_mtop_cookie: l,
      accountId: c,
      pollAccountId: c,
      pageNumber: a,
      rowsPerPage: s,
      taskBody: {
        ...i,
        keyword: String(e?.keyword || "").trim(),
        pageNumber: a,
        rowsPerPage: s,
        ...(c ? {
          accountId: c,
          pollAccountId: c
        } : {})
      },
      sellerBlacklistIds: Array.isArray(o) ? o : []
    }) || {};
    u = await d(g);
  } catch (g) {
    return {
      ok: !1,
      error: GC(g),
      skipped: !1
    };
  }
  if (!u?.ok) {
    const g = String(u?.error || "闲鱼请求失败").trim();
    return /RGV587|挤爆|哎哟喂|FAIL_SYS_USER_VALIDATE/i.test(g) ? {
      ok: !1,
      error: g,
      code: "RGV587",
      skipped: !1
    } : {
      ok: !1,
      error: g,
      skipped: !1,
      httpStatus: u?.httpStatus
    };
  }
  const p = i.xianyu_mode === "account" ? "account" : "guest";
  return await Mj(p, l, u.client_mtop_cookie_updated), {
    ok: !0,
    skipped: !1,
    data: {
      normalizedItems: Array.isArray(u.normalizedItems) ? u.normalizedItems : Array.isArray(u.items) ? u.items : [],
      items: Array.isArray(u.normalizedItems) ? u.normalizedItems : Array.isArray(u.items) ? u.items : [],
      rawItemCount: u.rawItemCount,
      filterStats: u.filterStats || {},
      searchPageNumber: u.searchPageNumber,
      searchNumFound: u.searchNumFound,
      httpStatus: u.httpStatus,
      pollAccountId: String(r?.pollAccountId || "").trim(),
      nextPollAccountRotateIndex: r?.nextPollAccountRotateIndex
    }
  };
}

// --- inlined: Ej ---
function Ej(e) {
  return /TOKEN_EXOIRED|令牌过期|FAIL_SYS_TOKEN/i.test(String(e || ""));
}

// --- inlined: yf ---
function yf(e) {
  return Ej(e) || Dc(e);
}

// --- inlined: Lj ---
async function Lj() {
  if (typeof window.api?.clearGuestCookie == "function") try {
    await window.api.clearGuestCookie({
      scope: "global"
    });
  } catch {}
  return Uh({
    force: !0,
    scope: "global"
  });
}

// --- inlined: Wu ---
function Wu(e) {
  const t = String(e || "").match(/(?:^|;\s*)_m_h5_tk=([^;]+)/i);
  return t ? String(t[1] || "").trim() : "";
}

// --- inlined: Wf ---
async function Wf(e, t = {}) {
  const r = String(e || "").trim();
  if (!r) return {
    ok: !1,
    error: "缺少账号 id"
  };
  if (typeof window.api?.getXianyuMtopCookieForTask != "function") return {
    ok: !1,
    error: "当前环境无法读取账号 Cookie"
  };
  const o = Wu(t.beforeCookie || "");
  if (typeof window.api?.sxjkRefreshAccountMh5Token == "function") try {
    const n = await window.api.sxjkRefreshAccountMh5Token({
        accountId: r
      }),
      i = String(n?.cookie || "").trim(),
      a = Wu(i);
    if (n?.ok && i && a) return await Lc({
      force: !0,
      clientIds: [r]
    }), console.info("[sxjkCloud] 令牌过期已刷 mh5+上行", r, o && a !== o ? "mh5已换新" : "mh5就绪"), {
      ok: !0,
      cookie: i,
      source: "mh5_refresh"
    };
    console.warn("[sxjkCloud] 刷 mh5 未成功", r, String(n?.msg || n?.error || n?.refresh?.reason || "").slice(0, 120));
  } catch (n) {
    console.warn("[sxjkCloud] 刷 mh5 异常", r, n?.message || n);
  }
  try {
    const n = await window.api.getXianyuMtopCookieForTask({
        mode: "account",
        accountId: r,
        fresh: !0
      }),
      i = String(n?.cookie || "").trim(),
      a = Wu(i);
    return n?.ok && i && a ? {
      ok: !0,
      cookie: i,
      source: "partition"
    } : {
      ok: !1,
      error: String(n?.msg || n?.error || "登录凭证未更新，请重新登录闲鱼账号")
    };
  } catch (n) {
    return {
      ok: !1,
      error: String(n?.message || n || "读取 Cookie 失败")
    };
  }
}

// --- inlined: zc ---
const zc = new Map();

// --- inlined: Ij ---
const Ij = 1;

// --- inlined: $j ---
function $j(e, t, r) {
  const o = cd(e, t, r),
    n = (zc.get(o) || 0) + 1;
  return zc.set(o, n), n >= Ij ? (zc.delete(o), !0) : !1;
}

// --- inlined: zb ---
function zb(e, t, r) {
  zc.delete(cd(e, t, r)), G0.delete(cd(e, t, r));
}

// --- inlined: Tj ---
function Tj(e, t = q0) {
  const r = Math.max(0, Math.floor(Number(e)));
  if (!Number.isFinite(r) || r <= 0) return null;
  const o = Math.max(1, Math.floor(Number(t)) || q0);
  return jC(Math.ceil(r / o));
}

// --- inlined: Dj ---
function Dj(e, t) {
  if (Yd(e?.sort_mode, e?.publish_days)) return;
  const r = String(e?.id || "").trim();
  if (!r) return;
  const o = Vh(e);
  let n = yl.get(r);
  (!n || n.fingerprint !== o) && (n = VC(o));
  const i = t?.searchPageNumber,
    a = i != null && Number.isFinite(Number(i)) ? Math.max(1, Math.floor(Number(i))) : null,
    s = t?.rawItemCount,
    l = s != null && Number.isFinite(Number(s)) ? Math.max(0, Math.floor(Number(s))) : Array.isArray(t?.items) ? t.items.length : 0,
    c = t?.searchNumFound;
  if (c != null && Number.isFinite(Number(c))) {
    const d = Math.max(0, Math.floor(Number(c)));
    if (d > 0) {
      n.numFound = d;
      const u = HC(e),
        p = Tj(d, u);
      p != null && (n.maxPage = n.maxPage != null ? Math.max(n.maxPage, p) : p);
    }
  } else n.maxPage == null && (n.maxPage = 1);
  a != null && (l > 0 ? n.highestPageWithData = Math.max(n.highestPageWithData ?? 0, a) : a > 1 && (n.emptyFromPage = n.emptyFromPage != null ? Math.min(n.emptyFromPage, a) : a)), yl.set(r, n);
}

// --- inlined: Mh ---
function Mh(e, t) {
  if (!t || !(t instanceof Set) || !t.size) return {
    items: Array.isArray(e) ? e : [],
    removed: 0
  };
  const r = Array.isArray(e) ? e : [],
    o = [];
  let n = 0;
  for (const i of r) {
    const a = String(i?.itemId ?? i?.id ?? "").trim();
    if (a && t.has(a)) {
      n += 1;
      continue;
    }
    o.push(i);
  }
  return {
    items: o,
    removed: n
  };
}

// --- inlined: bo ---
function bo(e) {
  let t = String(e ?? "");
  try {
    t = t.normalize("NFKC");
  } catch {}
  return t.toLowerCase().replace(/\s+/gu, "");
}

// --- inlined: vf ---
function vf(e) {
  const t = String(e ?? "").trim();
  if (!t) return [];
  const r = new Set(),
    o = [];
  for (let n of t.split(nC)) {
    if (n = n.trim(), !n || n.length > oC) continue;
    const i = bo(n);
    if (!(!i || r.has(i)) && (r.add(i), o.push(n), o.length >= Vd)) break;
  }
  return o;
}

// --- inlined: td ---
function td(e) {
  const t = String(e ?? "").trim();
  if (!t) return null;
  const r = Number(t);
  return Number.isFinite(r) && r >= 0 ? r : null;
}

// --- inlined: yH ---
function yH(e) {
  const t = e?.match_sub_price_ranges ?? e?.matchSubPriceRanges;
  let r = {};
  if (t == null) return {};
  if (typeof t == "string") try {
    r = JSON.parse(t);
  } catch {
    return {};
  } else if (typeof t == "object" && !Array.isArray(t)) r = t;else return {};
  const o = {};
  for (const [n, i] of Object.entries(r)) {
    const a = bo(n);
    if (!a || a.length > 200 || i == null || typeof i != "object") continue;
    let s = td(i.min ?? i.price_from),
      l = td(i.max ?? i.price_to);
    if (s != null && l != null && s > l) {
      const c = s;
      s = l, l = c;
    }
    if (o[a] = {
      min: s,
      max: l
    }, Object.keys(o).length >= 60) break;
  }
  return o;
}

// --- inlined: wH ---
function wH(e) {
  const t = e?.seller_blacklist_user_ids;
  if (!Array.isArray(t)) return new Set();
  const r = new Set();
  for (const o of t) {
    const n = String(o ?? "").trim();
    n && r.add(n);
  }
  return r;
}

// --- inlined: xH ---
function xH(e) {
  let t = td(e?.price_from ?? e?.priceFrom ?? e?.price_min),
    r = td(e?.price_to ?? e?.priceTo ?? e?.price_max);
  if (t != null && r != null && t > r) {
    const o = t;
    t = r, r = o;
  }
  return {
    min: t,
    max: r
  };
}

// --- inlined: qd ---
function qd(e, t, r = {}) {
  const o = vf(String(e?.match_sub || "").trim().slice(0, ub)),
    n = yH(e),
    i = vf(String(e?.exclude_keywords || "").trim().slice(0, ub)),
    a = String(r?.extraSellerExcludeRaw ?? "").trim(),
    s = vf([String(e?.exclude_seller_keywords || "").trim(), a].filter(Boolean).join("|")),
    l = t instanceof Set ? t : wH({
      seller_blacklist_user_ids: t
    }),
    c = xH(e);
  return {
    globalPriceMin: c.min,
    globalPriceMax: c.max,
    matchIncludeList: o,
    matchSubPriceRanges: n,
    excludeList: i,
    excludeSellerList: s,
    sellerBlacklistIds: l
  };
}

// --- inlined: iC ---
function iC(e) {
  const t = String(e ?? "").trim();
  if (!t || t.includes("待询价")) return null;
  const r = t.match(/([\d.]+)\s*万/);
  if (r) {
    const a = Number(r[1]);
    return Number.isFinite(a) ? a * 1e4 : null;
  }
  const n = t.replace(/[,，¥￥\s]/g, "").match(/^\d+(?:\.\d{1,2})?$/);
  if (n) {
    const a = Number(n[0]);
    return Number.isFinite(a) ? a : null;
  }
  const i = t.match(/(\d+(?:\.\d{1,2})?)/);
  if (i) {
    const a = Number(i[1]);
    return Number.isFinite(a) ? a : null;
  }
  return null;
}

// --- inlined: RH ---
function RH(e, t, r) {
  if (t == null && r == null) return !0;
  const o = iC(e?.price);
  return o == null ? !0 : !(t != null && o < t || r != null && o > r);
}

// --- inlined: _H ---
function _H(e, t) {
  if (!t.length) return !0;
  const r = bo(e);
  for (const o of t) {
    const n = bo(o);
    if (n && r.includes(n)) return !1;
  }
  return !0;
}

// --- inlined: IH ---
function IH(e, t) {
  if (!t.length) return !0;
  const r = (Array.isArray(e) ? e : []).map(o => bo(o)).filter(Boolean);
  if (!r.length) return !0;
  for (const o of t) {
    const n = bo(o);
    if (n) {
      for (const i of r) if (i.includes(n)) return !1;
    }
  }
  return !0;
}

// --- inlined: AH ---
function AH(e) {
  let t = String(e ?? "").trim();
  if (!t) return "";
  t = t.replace(/^【[^】]{1,32}】/u, "").trim();
  const r = t.match(/^(.{2,80}?)\s*[|｜]\s+.+/u);
  if (!r) return "";
  const o = r[1].trim();
  return o.length < 2 ? "" : o.slice(0, 120);
}

// --- inlined: EH ---
function EH(e) {
  const t = [e?.seller, e?.sellerNick, e?.shopName, e?.nick],
    r = new Set(),
    o = [];
  for (const n of t) {
    const i = String(n ?? "").trim();
    if (!i) continue;
    const a = bo(i);
    !a || r.has(a) || (r.add(a), o.push(i));
  }
  if (!o.length) {
    const n = AH(e?.title || e?.detailTitle);
    if (n) {
      const i = bo(n);
      i && !r.has(i) && o.push(n);
    }
  }
  return o;
}

// --- inlined: sC ---
function sC(e, t) {
  return IH(EH(e), t);
}

// --- inlined: kH ---
function kH(e, t) {
  if (!t.length) return !0;
  const r = bo(e);
  for (const o of t) {
    const n = bo(o);
    if (n && r.includes(n)) return !0;
  }
  return !1;
}

// --- inlined: BH ---
function BH(e, t) {
  if (!e || typeof e != "object" || !Array.isArray(t)) return !1;
  for (const r of t) {
    const o = bo(r),
      n = e[o];
    if (n && (n.min != null || n.max != null)) return !0;
  }
  return !1;
}

// --- inlined: $H ---
function $H(e, t, r, o) {
  if (!r.length || !BH(o, r)) return !0;
  const n = bo(e),
    i = [];
  for (const l of r) {
    const c = bo(l);
    c && n.includes(c) && i.push(c);
  }
  if (!i.length) return !1;
  const a = iC(t),
    s = i.filter(l => {
      const c = o[l];
      return c && (c.min != null || c.max != null);
    });
  if (!s.length) return !0;
  for (const l of s) {
    const c = o[l],
      d = c.min != null ? c.min : -1 / 0,
      u = c.max != null ? c.max : 1 / 0;
    if (a != null && a >= d && a <= u) return !0;
  }
  return !1;
}

// --- inlined: TH ---
function TH(e, t = {}) {
  const {
      globalPriceMin: r = null,
      globalPriceMax: o = null,
      matchIncludeList: n = [],
      matchSubPriceRanges: i = {},
      excludeList: a = [],
      excludeSellerList: s = [],
      sellerBlacklistIds: l = new Set(),
      skipKeywordPrice: c = !1,
      blacklistOnly: d = !1
    } = t,
    u = String(e?.sellerBlacklistId ?? "").trim();
  return l.size && u && l.has(u) ? {
    pass: !1,
    removedBy: "blacklist"
  } : d ? {
    pass: !0,
    removedBy: ""
  } : RH(e, r, o) ? _H(e?.title, a) ? sC(e, s) ? n.length && !kH(e?.title, n) ? {
    pass: !1,
    removedBy: "matchInclude"
  } : !c && !$H(e?.title, e?.price, n, i) ? {
    pass: !1,
    removedBy: "matchSubKeywordPrice"
  } : {
    pass: !0,
    removedBy: ""
  } : {
    pass: !1,
    removedBy: "excludeSeller"
  } : {
    pass: !1,
    removedBy: "excludeTitle"
  } : {
    pass: !1,
    removedBy: "globalPrice"
  };
}

// --- inlined: FH ---
function FH(e) {
  const t = [],
    {
      globalPriceMin: r = null,
      globalPriceMax: o = null,
      matchIncludeList: n = [],
      excludeList: i = [],
      excludeSellerList: a = [],
      sellerBlacklistIds: s = new Set()
    } = e;
  return (r != null || o != null) && t.push(`全局价格(元):${r ?? ""}~${o ?? ""}`), i.length && t.push(`标题排除: ${i.join("|")}`), a.length && t.push(`商家名称排除: ${a.join("|")}`), n.length && t.push(`标题含任一段: ${n.join("|")}`), s instanceof Set && s.size && t.push(`黑名单卖家: ${s.size} 个`), t.join("；") || "无";
}

// --- inlined: Lh ---
function Lh(e, t, r = {}) {
  const o = {
      ...t,
      ...r
    },
    n = Array.isArray(e) ? e : [],
    i = n.length,
    a = {
      globalPrice: 0,
      excludeTitle: 0,
      excludeSeller: 0,
      matchInclude: 0,
      matchSubKeywordPrice: 0,
      blacklist: 0
    },
    s = [];
  for (const c of n) {
    const {
      pass: d,
      removedBy: u
    } = TH(c, o);
    d ? s.push(c) : u && Object.prototype.hasOwnProperty.call(a, u) && (a[u] += 1);
  }
  const l = {
    rawItemCount: i,
    afterGlobalPriceCount: i - a.globalPrice,
    afterExcludeCount: i - a.globalPrice - a.excludeTitle,
    afterExcludeSellerCount: i - a.globalPrice - a.excludeTitle - a.excludeSeller,
    afterMatchSubCount: i - a.globalPrice - a.excludeTitle - a.excludeSeller - a.matchInclude,
    afterMatchSubKeywordPriceCount: i - a.globalPrice - a.excludeTitle - a.excludeSeller - a.matchInclude - a.matchSubKeywordPrice,
    afterSellerBlacklistCount: s.length,
    removed: a,
    activeFiltersSummary: FH(o)
  };
  return {
    items: s,
    stats: l
  };
}

// --- inlined: zH ---
function zH(e, t, r, o = {}) {
  const {
    pushedSet: n = null,
    shouldFilterPushed: i = !1,
    extraSellerExcludeRaw: a = ""
  } = o;
  let s = Array.isArray(e) ? e : [];
  i && n instanceof Set && n.size && (s = Mh(s, n).items);
  const l = qd(t, r, {
      extraSellerExcludeRaw: a
    }),
    {
      items: c
    } = Lh(s, l);
  return c;
}

// --- inlined: od ---
function od() {
  const e = [],
    t = new Set();
  for (const r of ii.sellerKeyRows || []) {
    const o = String(r?.nick || "").trim();
    if (!o) continue;
    const n = o.toLowerCase();
    t.has(n) || (t.add(n), e.push(o));
  }
  return e.join("|");
}

// --- inlined: aC ---
function aC(e) {
  const t = new Set(),
    r = [];
  for (const o of Array.isArray(e) ? e : []) {
    const n = String(o?.itemId ?? o?.id ?? "").trim();
    !n || t.has(n) || (t.add(n), r.push(o));
  }
  return r;
}

// --- inlined: SH ---
function SH(e) {
  const t = String(e?.publishTimeMs ?? "").trim();
  if (!t) return null;
  let r = Number(t);
  return !Number.isFinite(r) || r <= 0 ? null : (r < 1e12 && (r *= 1e3), r);
}

// --- inlined: CH ---
function CH(e, t) {
  const r = Math.floor(Number(t));
  if (!Number.isFinite(r) || r < 1) return {
    items: Array.isArray(e) ? e : [],
    removed: 0
  };
  const o = Date.now() - r * 60 * 1e3,
    n = Array.isArray(e) ? e : [],
    i = [];
  let a = 0;
  for (const s of n) {
    const l = SH(s);
    if (l == null) {
      a += 1;
      continue;
    }
    l >= o ? i.push(s) : a += 1;
  }
  return {
    items: i,
    removed: a
  };
}

// --- inlined: DH ---
function DH(e, t, r = {}) {
  const {
      sellerBlacklistIds: o = [],
      pushedSet: n = null,
      shouldFilterPushed: i = !0,
      skipLatestWindow: a = !1,
      extraSellerExcludeRaw: s = ""
    } = r,
    l = aC(e),
    c = l.length;
  let d = l,
    u = 0;
  if (i && n instanceof Set && n.size) {
    const w = Mh(d, n);
    d = w.items, u = w.removed;
  }
  const p = qd(t, o, {
      extraSellerExcludeRaw: s
    }),
    g = String(t?.sort_mode ?? "").trim(),
    f = Math.floor(Number(t?.sort_latest_within_minutes ?? t?.sortLatestWithinMinutes)),
    m = !a && (g === "publish_latest" || g === "create_desc") && Number.isFinite(f) && f >= 1;
  let v = 0;
  if (m) {
    const w = CH(d, f);
    d = w.items, v = w.removed;
  }
  const {
    items: b,
    stats: x
  } = Lh(d, p);
  return {
    items: b,
    stats: {
      ...x,
      afterPageDedupeCount: c,
      skippedAlreadyPushed: u,
      latestMinutesRemoved: v
    }
  };
}

// --- inlined: Vj ---
function Vj(e, t, {
  shouldFilterPushed: r,
  pushedSet: o,
  sellerBlacklistIds: n
}) {
  return DH(t, e, {
    sellerBlacklistIds: n,
    pushedSet: o instanceof Set ? o : null,
    shouldFilterPushed: !0,
    extraSellerExcludeRaw: od()
  });
}

// --- inlined: Qr ---
function Qr(e) {
  const t = Math.floor(Number(e));
  return Number.isFinite(t) && t >= 0 ? t : 0;
}

// --- inlined: hj ---
function hj(e = {}) {
  return {
    latestMinutes: Qr(e.latestMinutesRemoved),
    globalPrice: Qr(e.globalPriceRemoved),
    globalInclude: 0,
    matchInclude: Qr(e.matchRemoved),
    matchSubKeywordPrice: Qr(e.matchSubKeywordPriceRemoved),
    excludeTitle: Qr(e.excludeRemoved),
    excludeSeller: Qr(e.sellerRemoved),
    blacklist: Qr(e.blacklistRemoved)
  };
}

// --- inlined: fj ---
function fj(e) {
  const t = e && typeof e == "object" ? e : {};
  return [{
    key: "globalPrice",
    label: "全局价格"
  }, {
    key: "globalInclude",
    label: "全局标题包含"
  }, {
    key: "excludeTitle",
    label: "标题排除"
  }, {
    key: "excludeSeller",
    label: "商家名称过滤"
  }, {
    key: "matchInclude",
    label: "标题包含"
  }, {
    key: "matchSubKeywordPrice",
    label: "词段价格"
  }, {
    key: "blacklist",
    label: "黑名单"
  }].map(o => `${o.label}过滤${Qr(t[o.key])}条`);
}

// --- inlined: pj ---
function pj(e = {}) {
  const t = Qr(e.rawItemCount),
    r = Qr(e.passedCount != null ? e.passedCount : e.remainingCount),
    o = Qr(e.skippedAlreadyPushedCount),
    n = e.filterRemoved && typeof e.filterRemoved == "object" ? e.filterRemoved : {};
  let i = e.notifyCount;
  i == null ? i = e.dingtalkSkipped ? 0 : r : i = Qr(i);
  const a = Qr(n.latestMinutes),
    s = [],
    l = Qr(e.searchNumFound),
    c = Qr(e.searchPageNumber),
    d = Qr(e.effectiveMaxPage);
  if (l > 0 && s.push(`总量${l}`), c > 0 && s.push(`第${c}页`), d > 0 && s.push(`可随机1~${d}页`), s.push(`原始${t}条`), a > 0 && s.push(`最新时间过滤${a}条`), s.push(`已推送去重过滤${o}条`), s.push(...fj(n), `剩余${r}条`), e.dingtalkSkipped) s.push("钉钉通知0条（未发钉钉）");else if (i > 0) s.push(`钉钉通知${i}条`);else {
    const u = String(e.dingtalkError || "").trim().slice(0, 120);
    s.push(u ? `钉钉通知0条（${u}）` : "钉钉通知0条");
  }
  e.newestPublishMinutes != null && s.push(`最新一条${e.newestPublishMinutes}分钟前`);
  Array.isArray(e.topItemIds) && e.topItemIds.length && s.push(`前3:${e.topItemIds.join(",")}`);
  return s.join("；").slice(0, 8e3);
}

// --- inlined: qj ---
const qj = typeof import.meta < "u" && NC?.VITE_SXJK_POLL_LOG === "1";

// --- inlined: Cf ---
function Cf(e) {
  if (qj) try {
    console.log("[sxjkListen][poll]", JSON.stringify(e));
  } catch {}
}

// --- inlined: Gj ---
function Gj({
  globalPriceRemoved: e = 0,
  matchRemoved: t = 0,
  matchSubKeywordPriceRemoved: r = 0,
  excludeRemoved: o = 0,
  sellerRemoved: n = 0,
  blacklistRemoved: i = 0
}) {
  const a = [];
  return e > 0 && a.push(`全局价格过滤了 ${e} 条`), o > 0 && a.push(`标题排除过滤了 ${o} 条`), n > 0 && a.push(`商家名称过滤了 ${n} 条`), t > 0 && a.push(`标题包含过滤了 ${t} 条`), r > 0 && a.push(`词段价格过滤了 ${r} 条`), i > 0 && a.push(`黑名单过滤了 ${i} 条`), a.join("；") || "没有条件过滤掉数据";
}

// --- inlined: Rb ---
const Rb = 10;

// --- inlined: bj ---
function bj(e, t, r) {
  const o = String(e?.itemId || t?.itemId || "").trim(),
    n = String(e?.title || t?.title || "").trim();
  return e?.multiSku && Array.isArray(e?.skuResults) && e.skuResults.length ? e.skuResults.map(i => {
    const a = String(i?.skuLabel || "").trim(),
      s = a ? `${n} · ${a}`.slice(0, 8e3) : n;
    return {
      itemId: o,
      ok: !!i?.ok,
      accountId: r,
      title: s,
      price: String(i?.price || "").trim(),
      orderId: String(i?.orderId || "").trim(),
      skuId: String(i?.skuId || "").trim(),
      skuLabel: a,
      error: i?.ok ? "" : xt(i?.error || e?.error || e?.msg || "")
    };
  }) : [{
    itemId: o,
    ok: !!e?.ok,
    accountId: r,
    title: n,
    price: String(e?.price || t?.price || "").trim(),
    orderId: String(e?.orderId || "").trim(),
    error: e?.ok ? "" : xt(e?.error || e?.msg || ""),
    riskStepLabel: String(e?.riskStepLabel || "").trim(),
    failedApi: String(e?.failedApi || "").trim(),
    captchaTried: !!e?.captchaTried,
    captchaOk: !!e?.captchaOk,
    captchaScope: String(e?.captchaScope || "").trim()
  }];
}

// --- inlined: xj ---
async function xj(e, t, r, o) {
  const n = ta(r);
  try {
    const i = await mp({
      accountId: e,
      itemId: t,
      title: r.title,
      price: r.price,
      item: r,
      grabLog: {
        keyword: o.keyword || "",
        taskId: o.id,
        city: r.city,
        pic: n[0] || String(r?.pic || "").trim()
      },
      deliverId: String(o?.miaopai_deliver_id || "").trim()
    }, {
      custom: {
        silentError: !0
      }
    });
    return bj(i, r, e);
  } catch (i) {
    return [{
      itemId: t,
      ok: !1,
      accountId: e,
      title: String(r?.title || "").trim(),
      price: String(r?.price || "").trim(),
      orderId: "",
      error: xt(i?.msg || i?.message || i)
    }];
  }
}

// --- inlined: Ps ---
let Ps = null;

// --- inlined: LC ---
const LC = "" + new URL("63c10bbfcb31416-CHh-TLBW.mp3", import.meta.url).href;

// --- inlined: vj ---
function vj() {
  if (!(typeof window > "u" || typeof Audio > "u")) try {
    Ps || (Ps = new Audio(LC), Ps.preload = "auto"), Ps.currentTime = 0, Ps.play().catch(e => {
      console.warn("[秒拍提示音] 播放被拦截或失败（可检查系统音量与 autoplay 策略）", e);
    });
  } catch {}
}

// --- inlined: Nc ---
function Nc(e, t) {
  const r = Array.isArray(e) ? e : [];
  if (!r.length) return;
  const o = An(),
    n = r.filter(a => a?.ok),
    i = r.filter(a => !a?.ok);
  if (n.length === 1 && !i.length) {
    wy({
      r: n[0],
      messageApi: o
    });
    return;
  }
  if (n.length && !i.length) {
    o?.success?.(`秒拍成功 ${n.length} 单`, {
      duration: 4e3
    });
    return;
  }
  if (!n.length && i.length === 1) {
    yy({
      r: i[0],
      messageApi: o
    });
    return;
  }
  if (!n.length && i.length) {
    const a = i[0],
      s = String(a?.riskStepLabel || "").trim(),
      l = s ? `，如风控接口：${s}` : "";
    o?.warning?.(`秒拍失败 ${i.length} 单${l}`, {
      duration: 5e3
    });
    return;
  }
  o?.info?.(`秒拍完成：成功 ${n.length}，失败 ${i.length}`, {
    duration: 4500
  });
}

// --- inlined: KE ---
function KE(e, t) {
  const r = Array.isArray(t) ? t : [],
    o = Array.isArray(e?.dingtalk_robot_indices) ? e.dingtalk_robot_indices : [],
    n = new Set(),
    i = [];
  for (const l of o) {
    const c = Math.floor(Number(l));
    if (!Number.isFinite(c) || c < 0 || n.has(c)) continue;
    n.add(c);
    const d = r[c],
      u = String(d?.webhook ?? "").trim(),
      p = String(d?.secret ?? "").trim();
    !u || d?.available === !1 || i.push({
      webhook: u,
      secret: p
    });
  }
  if (i.length) return i;
  const a = [],
    s = new Set();
  for (const l of r) {
    const c = String(l?.webhook ?? "").trim();
    !c || l?.available === !1 || s.has(c) || (s.add(c), a.push({
      webhook: c,
      secret: String(l?.secret ?? "").trim()
    }));
  }
  return a;
}

// --- inlined: HE ---
function HE(e) {
  const t = String(e || "").trim();
  return t ? /[、,，;/\s]/.test(t) ? t.split(/[、,，;/\s]+/).map(r => r.trim()).filter(Boolean) : [t] : [];
}

// --- inlined: jE ---
function jE(e, t) {
  const r = new Set(),
    o = [],
    n = i => {
      for (const a of HE(i)) !a || r.has(a) || (r.add(a), o.push(a));
    };
  n(e?.accountId);
  for (const i of Array.isArray(t) ? t : []) n(i?.accountId);
  return o;
}

// --- inlined: my ---
const my = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// --- inlined: uy ---
function uy(e, t = {}) {
  const r = t.enablePrivacyMask !== !1,
    o = t.maskPhoneFn || PE,
    n = String(e?.name || "").trim();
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

// --- inlined: fy ---
function fy(e) {
  const t = String(e?.nick || "").trim();
  if (t && t !== "登录") return t;
  const r = String(e?.name || "").trim();
  return r && r !== "未命名账号" ? r : "";
}

// --- inlined: RE ---
function RE(e, t = "", r = !1) {
  const o = String(t || e?.id || "").trim(),
    n = uy({
      ...(e || {}),
      id: o
    }, {
      enablePrivacyMask: r,
      idFallback: !1
    }),
    i = n && n !== "账号" ? n : "",
    a = fy(e);
  return i && a && i !== a ? `${i}-${a}` : i || a || (o ? `账号 ${o.slice(0, 8)}…` : "账号");
}

// --- inlined: TE ---
function TE(e, t = !1) {
  const r = xp(e);
  return r ? RE(r.meta, r.id, t) : "账号";
}

// --- inlined: dm ---
function dm(e) {
  const t = String(e || "").trim();
  return t ? my.test(t) ? `账号 ${t.slice(0, 8)}…` : t.length > 24 ? `${t.slice(0, 22)}…` : t : "";
}

// --- inlined: UE ---
async function UE(e, t) {
  const r = jE(e, t);
  if (!r.length) return "";
  if (r.length === 1 && !my.test(r[0]) && !/^[0-9a-f-]{32,}$/i.test(r[0])) return r[0];
  try {
    if (typeof window.api?.listAccounts == "function") {
      const n = await window.api.listAccounts(),
        i = Array.isArray(n?.items) ? n.items : [],
        a = new Map(i.map(s => {
          const l = String(s?.id || "").trim();
          return l ? [l, s] : null;
        }).filter(Boolean));
      return r.map(s => {
        const l = a.get(s);
        return l ? TE(l) : dm(s);
      }).join("、");
    }
  } catch {}
  return r.map(dm).join("、");
}

// --- inlined: Hs ---
function Hs(e, t) {
  const r = Array.isArray(t) ? t.filter(s => s?.webhook) : [];
  if (!r.length) return null;
  if (r.length === 1) return r[0];
  const n = String(e || "").trim() || "__default__";
  Hs._rotate || (Hs._rotate = new Map());
  const i = Hs._rotate;
  i.has(n) || i.set(n, Math.floor(Math.random() * r.length));
  const a = i.get(n) % r.length;
  return i.set(n, a + 1), r[a] || r[0];
}

// --- inlined: fo ---
function fo(e) {
  return String(e || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// --- inlined: Yo ---
function Yo(e, t) {
  return String(e ?? "").trim().slice(0, t);
}

// --- inlined: by ---
function by(e) {
  const t = String(e || "").trim().replace(/^¥+/u, "").replace(/[^\d.]/g, ""),
    r = parseFloat(t);
  return !Number.isFinite(r) || r <= 0 ? "" : `¥${r.toFixed(2)}`;
}

// --- inlined: WE ---
function WE(e) {
  const t = xt(e);
  if (!t) return {
    reason: "秒拍失败",
    code: ""
  };
  let r = "",
    o = t;
  const n = t.indexOf("::");
  n > 0 && /^[A-Z0-9_]+(?:::[A-Z0-9_]+)?$/i.test(t.slice(0, n)) && (r = t.slice(0, n).trim(), o = t.slice(n + 2).trim());
  const i = s => !s || typeof s != "object" ? "" : String(s.toastMsg || s.msg || s.message || s.errorMsg || "").trim(),
    a = o.trim();
  if (a.startsWith("{")) try {
    const s = JSON.parse(a),
      l = i(s);
    if (l) return {
      reason: l,
      code: r
    };
  } catch {}
  return o && !a.startsWith("{") ? {
    reason: o.trim(),
    code: r
  } : {
    reason: t,
    code: r
  };
}

// --- inlined: VE ---
function VE(e, t) {
  const r = Yo(t?.itemId, 24) || "-",
    o = by(t?.price),
    n = Yo(t?.skuLabel, 80),
    {
      reason: i,
      code: a
    } = WE(t?.error || t?.msg),
    s = Yo(t?.riskStepLabel || "", 32),
    l = Yo(t?.failedApi || "", 80),
    c = !!t?.captchaTried,
    d = !!t?.captchaOk,
    u = [`${e + 1}. **商品** ${r}`];
  return n && u.push(`**规格** ${fo(n)}`), o && u.push(`**价格** ${fo(o)}`), s && u.push(`**风控接口** ${fo(s)}`), l && u.push(`**接口名** ${fo(l)}`), c && u.push(`**过滑块** ${d ? "已自动过码仍失败" : "自动过码未成功"}`), u.push(`**失败原因** ${fo(Yo(i || "秒拍失败", 400))}`), a && a !== i && u.push(`**错误码** ${fo(Yo(a, 120))}`), u.join(`

`);
}

// --- inlined: xy ---
function xy(e, t, r) {
  if (!r) return VE(e, t);
  const o = Yo(t?.itemId, 24) || "-",
    n = by(t?.price),
    i = Yo(t?.orderId, 36),
    a = Yo(t?.skuLabel, 80);
  let s = `${e + 1}. `;
  return n && (s += `**${fo(n)}** · `), s += o, a && (s += `

规格：${fo(a)}`), i && (s += `

订单：${i}`), s;
}

// --- inlined: vy ---
function vy() {
  try {
    return new Date().toLocaleString("zh-CN", {
      hour12: !1
    });
  } catch {
    return new Date().toISOString();
  }
}

// --- inlined: qE ---
function qE(e) {
  const t = String(e?.kindLabel).trim(),
    r = fo(String(e?.label || e?.keyword || "监听任务").trim().slice(0, 80)),
    o = String(e?.keyword || "").trim(),
    n = Yo(e?.accountId, 64),
    i = Array.isArray(e?.items) ? e.items : [],
    a = Math.max(Number(e?.total) || 0, i.length),
    s = i.map((l, c) => xy(c, l, !0));
  return `### 秒拍成功 · ${r}

**类型：** ${t}

` + (o ? `**关键词：** ${fo(o.slice(0, 80))}

` : "") + (n ? `**秒拍账号：** ${fo(n)}

` : "") + `**结果：** ${i.length}/${a} 成功

**时间：** ${vy()}

` + s.join(`

`);
}

// --- inlined: NE ---
const NE = 200;

// --- inlined: GE ---
function GE(e) {
  const t = String(e?.kindLabel).trim(),
    r = fo(String(e?.label || e?.keyword || "监听任务").trim().slice(0, 80)),
    o = String(e?.keyword || "").trim(),
    n = Yo(e?.accountId, 64),
    i = Array.isArray(e?.items) ? e.items : [],
    a = Math.max(Number(e?.total) || 0, i.length),
    s = i.map((l, c) => xy(c, l, !1));
  return `### 秒拍失败 · ${r}

**类型：** ${t}

` + (o ? `**关键词：** ${fo(o.slice(0, 80))}

` : "") + (n ? `**秒拍账号：** ${fo(n)}

` : "") + `**结果：** ${i.length}/${a} 失败

**时间：** ${vy()}

` + s.join(`

`);
}

// --- inlined: XE ---
async function XE(e, t, r = {}) {
  const o = Array.isArray(t) ? t : [],
    n = o.filter(h => h?.ok),
    i = o.filter(h => !h?.ok);
  if (!n.length && !i.length) return {
    skipped: !0,
    error: ""
  };
  let a = [];
  try {
    const h = await window.api.getAppConfig();
    a = Array.isArray(h?.config?.dingtalkRobots) ? h.config.dingtalkRobots : [];
  } catch {
    a = [];
  }
  const s = KE(e, a);
  if (!s.length) return {
    skipped: !0,
    error: "未配置或未绑定有效钉钉机器人"
  };
  const l = r?.kind === "shop" ? "店铺监听" : "关键词搜索",
    c = String(r?.keyword || e?.keyword || e?.shop_display_name || e?.seller_user_id || "").trim(),
    d = c || String(e?.id || e?.client_id || "").slice(0, 24),
    u = await UE(r, o),
    p = String(e?.id || e?.client_id || "").trim(),
    g = o.length;
  let f = "";
  if (n.length) {
    const h = Hs(p, s);
    if (h?.webhook) {
      const m = n.length > 1 ? `闲鱼秒拍 · 成功(${n.length})` : "闲鱼秒拍 · 下单成功",
        v = qE({
          kindLabel: l,
          label: d,
          keyword: c,
          accountId: u,
          items: n,
          total: g
        }),
        b = await On({
          title: m,
          text: vn(v),
          credentialsOverride: h
        });
      b?.success || (f = b?.error || "发送失败");
    }
  }
  if (i.length) {
    n.length && (await new Promise(m => setTimeout(m, NE)));
    const h = Hs(p, s);
    if (h?.webhook) {
      const m = i.length > 1 ? `闲鱼秒拍 · 失败(${i.length})` : "闲鱼秒拍 · 下单失败",
        v = GE({
          kindLabel: l,
          label: d,
          keyword: c,
          accountId: u,
          items: i,
          total: g
        }),
        b = await On({
          title: m,
          text: vn(v),
          credentialsOverride: h
        });
      b?.success || (f = b?.error || f || "发送失败");
    }
  }
  return {
    skipped: !1,
    error: f
  };
}

// --- inlined: ol ---
async function ol(e, t, r = {}) {
  return XE(e, t, r);
}

// --- inlined: Bs ---
function Bs(e) {
  return new Promise(t => setTimeout(t, e));
}

// --- inlined: hC ---
function hC(e) {
  return String(e?.seller || e?.sellerNick || e?.shopName || e?.nick || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

// --- inlined: qH ---
function qH(e) {
  if (!e || typeof e != "object") return e;
  const t = hC(e);
  return t ? {
    ...e,
    seller: t,
    sellerNick: t
  } : e;
}

// --- inlined: Js ---
function Js(e) {
  return (Array.isArray(e) ? e : []).map(qH);
}

// --- inlined: Ka ---
function Ka(e, t = "", r = []) {
  const o = String(e?.xianyu_account_id || "").trim().slice(0, 64);
  if (o) return o;
  const n = String(t || "").trim().slice(0, 64);
  return n || "";
}

// --- inlined: Nj ---
function Nj(e, t, r) {
  return Ka(e, t, r);
}

// --- inlined: Ud ---
function Ud(e) {
  if (!e) return !1;
  const t = e.greeting_enabled;
  return t === !0 || t === 1 || t === "1";
}

// --- inlined: Wd ---
function Wd(e) {
  return Array.isArray(e) ? e.map(t => Math.floor(Number(t))).filter(t => t > 0) : [];
}

// --- inlined: ka ---
const ka = /^\d{6,20}$/;

// --- inlined: VH ---
async function VH(e) {
  const t = {},
    r = [...new Set(e.map(n => String(n || "").trim()).filter(Boolean))];
  if (!r.length || typeof window.api?.sxjkSellerPlainMapBatchLookup != "function") return t;
  const o = 100;
  for (let n = 0; n < r.length; n += o) {
    const i = r.slice(n, n + o);
    if (!i.length) break;
    try {
      const a = await window.api.sxjkSellerPlainMapBatchLookup({
          sellerKeys: i
        }),
        s = a?.bySellerKey && typeof a.bySellerKey == "object" ? a.bySellerKey : {};
      for (const l of Object.keys(s)) {
        const c = String(s[l] || "").trim();
        ka.test(c) && (t[l] = c);
      }
    } catch {}
  }
  return t;
}

// --- inlined: N0 ---
async function N0(e, t, r = {}) {
  const o = Array.isArray(e) ? [...e] : [],
    n = String(t || "").trim(),
    i = r.skipPcDetailItemIds instanceof Set ? r.skipPcDetailItemIds : null,
    a = r.skipPcSellerFetch === !0;
  if (!o.length) return o;
  const s = new Set();
  for (const d of o) {
    const u = String(d?.sellerPlainUserId ?? "").trim();
    if (ka.test(u)) continue;
    const p = String(d?.sellerBlacklistId || d?.sellerUserId || "").trim();
    p && s.add(p);
  }
  const l = await VH([...s]),
    c = new Map();
  for (let d = 0; d < o.length; d++) {
    const u = o[d],
      p = String(u?.sellerPlainUserId ?? "").trim();
    if (ka.test(p)) continue;
    const g = String(u?.itemId || "").trim();
    if (!g) continue;
    if (c.has(g)) {
      const v = c.get(g);
      v && (o[d] = {
        ...u,
        sellerPlainUserId: v
      });
      continue;
    }
    const f = String(u?.sellerBlacklistId || u?.sellerUserId || "").trim(),
      h = f ? String(l[f] || "").trim() : "";
    if (ka.test(h)) {
      c.set(g, h), o[d] = {
        ...u,
        sellerPlainUserId: h
      };
      continue;
    }
    const m = qS(u);
    if (m && typeof window.api?.sxjkSellerPlainMapLookup == "function") try {
      const v = await window.api.sxjkSellerPlainMapLookup({
          sellerKey: m
        }),
        b = String(v?.plainUserId || "").trim();
      if (v?.ok && v.hit && ka.test(b)) {
        c.set(g, b), o[d] = {
          ...u,
          sellerPlainUserId: b
        };
        continue;
      }
    } catch {}
    if (i?.has(g)) {
      c.set(g, "");
      continue;
    }
    if (a) {
      c.set(g, "");
      continue;
    }
    if (!f) {
      c.set(g, "");
      continue;
    }
    if (!n) {
      c.set(g, "");
      continue;
    }
    try {
      const v = window.api?.sxjkMtopPcItemSeller;
      if (typeof v != "function") {
        c.set(g, "");
        continue;
      }
      const b = await v({
          itemId: g,
          sellerKey: f || void 0,
          accountId: String(r?.accountId || "").trim() || void 0,
          client_mtop_cookie: n,
          cookie: n
        }),
        x = String(b?.sellerUserId || "").trim();
      if (b?.ok && ka.test(x)) {
        if (c.set(g, x), o[d] = {
          ...u,
          sellerPlainUserId: x
        }, m && typeof window.api?.sxjkSellerPlainMapPut == "function") try {
          await window.api.sxjkSellerPlainMapPut({
            sellerKey: m,
            plainUserId: x,
            nick: hC(u).slice(0, 120),
            avatar: String(u?.sellerAvatar || "").trim().slice(0, 512)
          });
        } catch {}
      } else c.set(g, "");
    } catch {
      c.set(g, "");
    }
  }
  return o;
}

// --- inlined: PH ---
function PH(e, t, r = {}) {
  const n = qd(t, r?.sellerBlacklistIds ?? new Set(), {
      extraSellerExcludeRaw: r?.extraSellerExcludeRaw ?? ""
    }).excludeSellerList,
    i = Array.isArray(e) ? e : [];
  if (!n.length) return {
    items: i,
    removed: 0,
    excludeSellerList: []
  };
  const a = [];
  let s = 0;
  for (const l of i) sC(l, n) ? a.push(l) : s += 1;
  return {
    items: a,
    removed: s,
    excludeSellerList: n
  };
}

// --- inlined: zh ---
function zh(e) {
  return Ud(e) ? String(e.greeting_delivery_mode || "dingtalk_click").trim() === "auto" : !1;
}

// --- inlined: Jc ---
function Jc(e, t, r) {
  return Ud(e) && !zh(e) && !!Ka(e, t, r) && Wd(e?.greeting_template_ids).length > 0;
}

// --- inlined: z0 ---
function z0(e, t, r) {
  return Jc(e, t, r) ? {
    greetingEnabled: !0,
    greetingAccountId: Ka(e, t, r),
    greetingTemplateIds: Wd(e?.greeting_template_ids),
    taskOrMonitor: e,
    taskId: String(e?.id || "").trim(),
    pollAccountId: String(t || "").trim()
  } : null;
}

// --- inlined: H7 ---
function H7(e) {
  return String(e?.sellerBlacklistId || e?.sellerUserId || "").trim().slice(0, 256);
}

// --- inlined: Cb ---
const Cb = 100;

// --- inlined: Vx ---
function Vx(e, t) {
  return it.post("/app/xy-sxjk/strongChatBridge/issue", e ?? {}, t);
}

// --- inlined: DC ---
async function DC(e, t) {
  const r = String(t || "").trim();
  if (!r || !Array.isArray(e) || !e.length) return;
  const o = [],
    n = new Set();
  let q = 0;
  for (const a of e) {
    const s = String(a?.itemId || "").trim();
    if (!s || n.has(s)) continue;
    n.add(s);
    const l = H7(a);
    if (!l) continue;
    // 强聊页要卖家真实用户 ID 才能拼出聊天地址：先查本机映射，查不到再按商品问一次闲鱼（每批最多 10 个）
    let c = String(a?.peerUserId || a?.sellerPlainUserId || "").trim();
    Xa.test(c) || (c = await JS(l));
    !c && q++ < 10 && (c = await eC({
      itemId: s,
      sellerKey: l,
      fallbackCookie: r,
      item: a
    }).catch(() => ""));
    // 解析不到时直接问一次，把闲鱼的报错带给服务端记日志，方便排查（每批只问一次）
    let w = "";
    if (!Xa.test(c) && !o.some(d => d.peerError) && typeof window.api?.sxjkMtopPcItemSeller == "function") try {
      const d = await window.api.sxjkMtopPcItemSeller({ itemId: s, sellerKey: l, client_mtop_cookie: r, cookie: r, forceUserPageHead: !0 });
      Xa.test(String(d?.sellerUserId || "")) ? c = String(d.sellerUserId) : w = String(d?.error || "未返回卖家 id").slice(0, 200);
    } catch (d) {
      w = String(d?.message || d).slice(0, 200);
    }
    o.push({
      itemId: s,
      sellerKey: l.slice(0, 256),
      peerUserId: Xa.test(c) ? c : "",
      peerError: w,
      nick: String(a?.seller || "").trim().slice(0, 120),
      avatar: String(a?.sellerAvatar || "").trim().slice(0, 512)
    });
  }
  if (!o.length) return;
  const i = {};
  for (let a = 0; a < o.length; a += Cb) {
    const s = o.slice(a, a + Cb);
    if (!s.length) break;
    try {
      const l = await Vx({
          client_mtop_cookie: r,
          items: s
        }, {
          custom: {
            silentError: !0
          }
        }),
        c = l?.bridgeUrlsByItemId && typeof l.bridgeUrlsByItemId == "object" ? l.bridgeUrlsByItemId : {};
      for (const d of Object.keys(c)) {
        const u = String(c[d] || "").trim();
        u && (i[d] = u);
      }
    } catch {}
  }
  return Object.keys(i).length ? i : void 0;
}

// --- inlined: Zc ---
function Zc(e, t = "") {
  const o = (Array.isArray(e?.miaopai_account_ids) ? e.miaopai_account_ids.map(a => String(a || "").trim()).filter(Boolean) : [])[0] || String(e?.miaopai_account_id || "").trim();
  if (o) return o;
  const n = ni(e);
  if (n.length) return String(n[0] || "").trim();
  const i = String(e?.xianyu_account_id || "").trim();
  return i || String(t || "").trim();
}

// --- inlined: ib ---
function ib(e) {
  return String(e?.sellerBlacklistId || e?.sellerUserId || "").trim().slice(0, 256);
}

// --- inlined: Ga ---
function Ga(e) {
  const t = US(e?.apiBase ?? Zo()),
    r = Math.floor(Number(e?.uid)),
    o = String(e?.taskId ?? e?.task?.id ?? "").trim().slice(0, 64),
    n = e?.task && typeof e.task == "object" ? e.task : {},
    i = String(e?.lockAccountId || Zc(n, e?.pollAccountId) || "").trim(),
    a = {},
    s = {},
    l = {},
    c = {},
    d = e?.greetingEnabled === !0 || e?.greetingEnabled === 1 || e?.greetingEnabled === "1",
    u = String(e?.greetingAccountId ?? n?.xianyu_account_id ?? "").trim(),
    p = Array.isArray(e?.greetingTemplateIds) ? e.greetingTemplateIds.map(h => Math.floor(Number(h))).filter(h => h > 0) : [],
    g = Array.isArray(e?.items) ? e.items : [],
    f = g[0];
  if (String(f?.itemId || "").trim(), f && ib(f), !t || !Number.isFinite(r) || r < 1) return {
    strongChatBridgeUrls: a,
    lockOrderQuickUrls: s,
    blacklistQuickAddUrls: l,
    greetingQuickSendUrls: {}
  };
  for (const h of g) {
    const m = String(h?.itemId || "").trim(),
      v = ib(h);
    if (!m) continue;
    const b = new URLSearchParams();
    if (b.set("uid", String(r)), o && b.set("task_id", o), m && b.set("item_id", m), v && b.set("sk", v), v) {
      const x = new URLSearchParams();
      x.set("uid", String(r)), x.set("itemId", m), x.set("sk", v), o && x.set("task_id", o), a[m] = `${t}/app/xy-sxjk/strongChatBridge?${x.toString()}`;
    }
    if (v && i) {
      const x = new URLSearchParams(b);
      x.set("account_id", i), s[m] = `${t}/app/xy-sxjk/lockOrder/quickPage?${x.toString()}`;
    }
    if (v && (l[m] = `${t}/app/xy-sxjk/sellerBlacklist/quickAdd?${b.toString()}`), v && d && u && p.length) {
      const x = new URLSearchParams();
      x.set("uid", String(r)), x.set("item_id", m), x.set("account_id", u), x.set("sk", v), x.set("tpl", p.join(",")), o && x.set("task_id", o);
      const w = String(h?.title || h?.detailTitle || "").trim();
      w && x.set("title", w.slice(0, 240));
      const S = String(h?.price || "").trim();
      S && x.set("price", S.slice(0, 48));
      const C = String(h?.pic || "").trim();
      C && x.set("cover", C.slice(0, 2048)), c[m] = `${t}/app/xy-sxjk/greeting/quickSend?${x.toString()}`;
    }
  }
  return g.length && !Object.keys(a).length && Object.keys(l).length, {
    strongChatBridgeUrls: a,
    lockOrderQuickUrls: s,
    blacklistQuickAddUrls: l,
    greetingQuickSendUrls: c
  };
}

// --- inlined: Qi ---
function Qi(e) {
  return e && typeof e == "object" && Object.keys(e).length > 0;
}

// --- inlined: Vb ---
const Vb = 10;

// --- inlined: OC ---
function OC(e, t = {}) {
  const r = Array.isArray(e) ? e : [];
  if (!r.length) return;
  const o = Math.floor(Number(t?.uid)),
    n = Ga({
      apiBase: Zo(),
      uid: o,
      taskId: t?.taskId,
      items: r
    });
  return Qi(n.blacklistQuickAddUrls) ? n.blacklistQuickAddUrls : void 0;
}

// --- inlined: zC ---
function zC(e, t = {}) {
  const r = t?.greetingEnabled === !0 || t?.greetingEnabled === 1 || t?.greetingEnabled === "1",
    o = String(t?.greetingAccountId || "").trim(),
    n = Array.isArray(t?.greetingTemplateIds) ? t.greetingTemplateIds : [];
  if (!r || !o || !n.length) return;
  const i = Array.isArray(e) ? e : [];
  if (!i.length) return;
  const a = Math.floor(Number(t?.uid)),
    s = Ga({
      apiBase: Zo(),
      uid: a,
      taskId: t?.taskId,
      task: t?.taskOrMonitor,
      pollAccountId: t?.pollAccountId,
      items: i,
      greetingEnabled: !0,
      greetingAccountId: o,
      greetingTemplateIds: n
    });
  return Qi(s.greetingQuickSendUrls) ? s.greetingQuickSendUrls : void 0;
}

// --- inlined: ay ---
function ay(e) {
  let t = String(e ?? "").replace(/[\r\n]+/g, " ").replace(/\s+/g, "").trim();
  if (!t) return "—";
  if (/^[¥￥]/.test(t)) {
    const r = t.slice(1).trim();
    return r ? Qo(`¥${r}`, 24) : "—";
  }
  return /^\d+(\.\d{1,2})?$/.test(t) ? `¥${t}` : /^\d+(\.\d{1,2})?元$/.test(t) ? `¥${t.replace(/元$/, "")}` : Qo(t, 24);
}

// --- inlined: Pl ---
function Pl(e, t = {}) {
  const r = Number(t.maxLen) > 0 ? Number(t.maxLen) : 128,
    n = !!t.miaopai ? "【秒拍】" : "",
    i = n.length;
  if (!e || typeof e != "object") {
    const p = `${n}闲鱼上新`.trim();
    return Qo(p, r).trim();
  }
  const a = String(e.city ?? "").replace(/[\r\n]+/g, " ").replace(/[\[\]]/g, " ").trim(),
    s = `[${a ? Qo(a, 16).trim() : "—"}]`,
    l = ay(e.price),
    c = Qo(e.title, r).trim() || "闲鱼上新";
  let d = `${s}-${l}-${c}`;
  d = Qo(d, r - i).trim();
  const u = `${n}${d}`.trim();
  return Qo(u, r).trim() || "闲鱼上新";
}

// --- inlined: Qx ---
function Qx(e) {
  const t = String(e || "").toLowerCase();
  return t === "actioncard" ? "actionCard" : t === "link" ? "link" : "markdown";
}

// --- inlined: EE ---
function EE(e) {
  const t = String(e || "").trim();
  if (!t) return {
    pc: "",
    app: ""
  };
  const r = encodeURIComponent(t);
  return {
    pc: `https://www.goofish.com/item?id=${r}`,
    app: `fleamarket://item?id=${r}`
  };
}

// --- inlined: Jx ---
function Jx(e) {
  const t = String(e || "").trim();
  return t ? `fleamarket://order_create?item_id=${encodeURIComponent(t)}&sourceInApp=detail` : "";
}

// --- inlined: dE ---
const dE = 80;

// --- inlined: ly ---
function ly(e) {
  const t = String(e || "").trim();
  return t ? `fleamarket://item?id=${encodeURIComponent(t)}` : "";
}

// --- inlined: Fs ---
function Fs(e) {
  return String(e ?? "").replace(/</g, "‹").replace(/>/g, "›").trim();
}

// --- inlined: lE ---
const lE = "#1677FF";

// --- inlined: sy ---
function sy(e) {
  const t = Fs(String(e ?? ""));
  return t ? `<font color="${lE}"><u>${t}</u></font>` : "";
}

// --- inlined: cE ---
const cE = 4;

// --- inlined: _E ---
function _E(e) {
  const t = String(e ?? "").trim();
  return t ? `<font size="${cE}">${t}</font>` : "";
}

// --- inlined: kE ---
function kE(e) {
  return String(e ?? "").replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}

// --- inlined: AE ---
function AE(e) {
  const t = Qo(e?.title, dE).trim();
  if (!t) return "";
  const r = `【点我跳转】${t}`,
    o = String(e?.itemId || "").trim(),
    n = ly(o);
  return n ? `[${sy(r)}](${n})` : _E(`**${kE(r)}**`);
}

// --- inlined: SE ---
function SE(e) {
  const t = r => String(r || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return t(e?.seller) || t(e?.sellerNick) || t(e?.shopName) || t(e?.nick) || "";
}

// --- inlined: vE ---
function vE(e) {
  return ay(e);
}

// --- inlined: nE ---
const nE = "#E53935";

// --- inlined: wE ---
function wE(e) {
  return String(e?.city || "").trim() || String(e?.area || "").trim() || String(e?.location || "").trim() || "";
}

// --- inlined: iE ---
const iE = "#1677FF";

// --- inlined: xE ---
function xE(e) {
  const t = String(e || "").trim();
  if (!t) return "—";
  const r = t.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})\s+(\d{1,2}:\d{2}(?::\d{2})?)/);
  if (r) {
    const o = Number(r[2]),
      n = Number(r[3]);
    return `${o}/${n} ${r[4]}`;
  }
  return t.replace(/^刚刚发布\s*[·•]\s*/u, "").replace(/^发布于\s*/u, "").replace(/^\d{4}[/-]/, "").trim() || "—";
}

// --- inlined: yE ---
function yE(e) {
  const t = String(e?.timeDisplay || "").trim();
  if (t) return t;
  const r = String(e?.publishTimeText || "").trim();
  if (r) return r;
  let o = Number(e?.publishTimeMs);
  if (!Number.isFinite(o) || o <= 0) return "";
  o < 1e12 && (o *= 1e3);
  const n = new Date(o);
  return Number.isNaN(n.getTime()) ? "" : n.toLocaleString("zh-CN", {
    hour12: !1
  });
}

// --- inlined: aE ---
const aE = "#909399";

// --- inlined: sE ---
const sE = "#606266";

// --- inlined: bE ---
const bE = " · ";

// --- inlined: CE ---
function CE(e, t) {
  const r = Ho(t),
    o = Qo(SE(e), 24),
    n = [];
  if (r.price) {
    const i = Fs(vE(e?.price));
    n.push(`<font color="${nE}">${i}</font>`);
  }
  if (r.city) {
    const i = Fs(wE(e) || "—");
    n.push(`<font color="${iE}">${i}</font>`);
  }
  if (r.time) {
    const i = xE(yE(e));
    i && n.push(`<font color="${aE}">${Fs(i)}</font>`);
  }
  return o && n.push(`<font color="${sE}">${Fs(o)}</font>`), n.length ? n.join(bE) : "";
}

// --- inlined: qf ---
function qf(e) {
  const t = String(e ?? "").trim();
  return !t || t.length > 20 ? !1 : /^\d{6,20}$/.test(t);
}

// --- inlined: Il ---
function Il(e) {
  const t = String(e?.sellerPlainUserId ?? "").trim();
  if (qf(t)) return t;
  const r = String(e?.sellerUserId ?? "").trim();
  return qf(r) ? r : "";
}

// --- inlined: hE ---
function hE(e) {
  const t = String(e?.sellerBlacklistId ?? "").trim();
  if (t) return t;
  const r = String(e?.sellerUserId ?? "").trim();
  return r && !qf(r) ? r : Il(e);
}

// --- inlined: pE ---
function pE(e) {
  const t = String(e || "").trim();
  return t ? `fleamarket://personalPage?userid=${encodeURIComponent(t)}` : "";
}

// --- inlined: ey ---
function ey(e, t) {
  const r = String(e || "").trim(),
    o = String(t || "").trim();
  return !r || !o ? "" : `fleamarket://message_chat?itemId=${encodeURIComponent(r)}&peerUserId=${encodeURIComponent(o)}`;
}

// --- inlined: iy ---
function iy(e, t = {}) {
  const r = String(e?.itemId || "").trim(),
    o = ly(r),
    n = Jx(r),
    i = hE(e),
    a = i ? pE(i) : "",
    s = String(t.strongChatBridgeUrl || "").trim(),
    l = s ? "" : Il(e),
    c = s || (l && r ? ey(r, l) : "");
  return {
    lock: String(t.lockOrderUrl || "").trim(),
    detail: o || "",
    personal: a || "",
    chat: c || "",
    blacklist: String(t.blacklistQuickAddUrl || "").trim(),
    order: n || "",
    greeting: String(t.greetingQuickSendUrl || "").trim()
  };
}

// --- inlined: ny ---
function ny(e, t) {
  return [String(e || "").trim(), String(t || "").trim()].filter(Boolean).join(`

`);
}

// --- inlined: Sc ---
function Sc(e, t) {
  const r = String(t || "").trim();
  return r ? `[${sy(e)}](${r})` : "";
}

// --- inlined: ys ---
function ys(e, t) {
  return Sc(e, t) || e;
}

// --- inlined: ty ---
const ty = "  |  ";

// --- inlined: ry ---
function ry(e) {
  return !e?.order && !e?.detail ? "" : [ys("锁单", e.lock), ys("强聊", e.chat), ys("下单", e.order), ys("主页", e.personal), ys("拉黑", e.blacklist)].join(ty);
}

// --- inlined: oy ---
function oy(e, t = "") {
  const r = e && typeof e == "object" ? e : null,
    o = [];
  if (r) {
    const i = Sc("启动", r.startUrl),
      a = Sc("暂停", r.pauseUrl);
    i && o.push(i), a && o.push(a);
  }
  const n = Sc("发消息", t);
  return n && o.push(n), o.length ? o.join(ty) : "";
}

// --- inlined: gE ---
function gE(e, t, r = "", o = "", n = "", i = null) {
  const a = iy(t, {
    lockOrderUrl: e,
    blacklistQuickAddUrl: r,
    strongChatBridgeUrl: o,
    greetingQuickSendUrl: n
  });
  return ny(ry(a), oy(i, a.greeting));
}

// --- inlined: cy ---
function cy(e, t, r = {}, o = {}) {
  const n = Ho(t),
    i = o?.embedListingImage !== !1,
    a = ta(e),
    s = i && a[0] || "",
    l = [];
  if (s && l.push(`![](${s})`), n.itemTitle) {
    const d = AE(e);
    d && l.push(d);
  }
  const c = CE(e, t);
  if (c && l.push(c), n.link) {
    const d = String(o?.blacklistQuickAddUrls?.[String(e?.itemId || "").trim()] || "").trim(),
      u = String(o?.strongChatBridgeUrls?.[String(e?.itemId || "").trim()] || "").trim(),
      p = String(o?.greetingQuickSendUrls?.[String(e?.itemId || "").trim()] || "").trim(),
      g = String(o?.lockOrderQuickUrls?.[String(e?.itemId || "").trim()] || "").trim(),
      f = gE(g, e, d, u, p, o?.listenTaskQuickCmdUrls);
    f && l.push(f);
  }
  return l.join(`

`);
}

// --- inlined: fE ---
function fE(e, t, r) {
  return cy(e, t, {}, r);
}

// --- inlined: mE ---
function mE(e, t, r = "", o = null, n = "", i = "") {
  const a = iy(t, {
    lockOrderUrl: e,
    blacklistQuickAddUrl: r,
    strongChatBridgeUrl: n,
    greetingQuickSendUrl: i
  });
  return ny(ry(a), oy(o, a.greeting));
}

// --- inlined: Zx ---
function Zx(e, t, r) {
  const o = Ho(t),
    {
      pc: n,
      app: i
    } = EE(e?.itemId);
  if (!n || !i) return null;
  const a = Jx(e?.itemId);
  if (!a) return null;
  const s = {
      ...o,
      link: !1
    },
    l = fE(e, s, r),
    c = String(r?.blacklistQuickAddUrl || "").trim(),
    d = String(e?.itemId || "").trim(),
    u = String(r?.strongChatBridgeUrls?.[d] || "").trim(),
    p = String(r?.greetingQuickSendUrls?.[d] || "").trim(),
    g = String(r?.lockOrderQuickUrls?.[d] || "").trim(),
    f = mE(g, e, c, r?.listenTaskQuickCmdUrls, u, p),
    h = f ? `${l}

${f}`.trim() : l,
    m = Pl(e, {
      maxLen: 64,
      miaopai: !!r?.miaopai
    }),
    v = [{
      title: "快捷下单",
      action_url: a
    }];
  if (u) v.push({
    title: "强聊",
    action_url: u
  });else {
    const b = Il(e);
    if (b && d) {
      const x = ey(d, b);
      x && v.push({
        title: "强聊",
        action_url: x
      });
    }
  }
  return {
    title: m,
    markdown: vn(h),
    btn_orientation: "1",
    btn_json_list: v
  };
}

// --- inlined: IE ---
function IE(e, t, r, o) {
  Number(o?.totalCount || 1);
  const n = cy(e, r, {}, o);
  return n || "（无商品 ID）";
}

// --- inlined: dy ---
function dy(e, t, r) {
  const o = Array.isArray(e) ? e : [];
  return o.map((i, a) => IE(i, a, t, {
    ...r,
    totalCount: o.length
  })).join(`

---

`);
}

// --- inlined: Sf ---
async function Sf(e, t, r, o, n = null, i = void 0) {
  const a = vn((r ? `${r}

` : "") + dy(e, t, i));
  if (!Fi()) return console.warn("[sxjkListen] 未暴露 sendDingtalkMarkdown"), {
    ok: !1,
    error: "当前环境无法发钉钉"
  };
  const s = String(o ?? "").trim() || Pl(e?.[0], {
      maxLen: 128
    }),
    l = await On({
      title: s,
      text: a,
      credentialsOverride: n
    });
  return l?.success ? {
    ok: !0
  } : (console.warn("[sxjkListen] 钉钉 Markdown 推送失败", l?.error), {
    ok: !1,
    error: String(l?.error || "发送失败")
  });
}

// --- inlined: Hj ---
async function Hj(e, t, r = {}) {
  const o = Array.isArray(e) ? e : [],
    n = "".trim(),
    i = !!r.isMiaopai,
    a = r?.forceMarkdown === !0,
    s = r?.forceActionCard === !0,
    l = r.credentialsOverride ?? null;
  let c = r?.dingtalkPushFields ? Ho(r.dingtalkPushFields) : Ho(void 0);
  if (!r?.dingtalkPushFields) try {
    const v = await window.api.getAppConfig();
    v?.ok && v.config?.dingtalkPushFields && (c = Ho(v.config.dingtalkPushFields));
  } catch {}
  const d = Math.floor(Number(ro().userInfo?.id));
  let u;
  r?.blacklistQuickAddUrls && typeof r.blacklistQuickAddUrls == "object" ? u = r.blacklistQuickAddUrls : u = OC(o, {
    uid: d
  });
  let p;
  Qi(r?.greetingQuickSendUrls) ? p = r.greetingQuickSendUrls : r?.greetingUrlBuild && (p = zC(o, {
    ...r.greetingUrlBuild,
    uid: d
  }));
  const g = {
      ...(u ? {
        blacklistQuickAddUrls: u
      } : {}),
      ...(r.strongChatBridgeUrls ? {
        strongChatBridgeUrls: r.strongChatBridgeUrls
      } : {}),
      ...(p ? {
        greetingQuickSendUrls: p
      } : {}),
      ...(r.lockOrderQuickUrls ? {
        lockOrderQuickUrls: r.lockOrderQuickUrls
      } : {}),
      ...(r.listenTaskQuickCmdUrls ? {
        listenTaskQuickCmdUrls: r.listenTaskQuickCmdUrls
      } : {}),
      miaopai: i
    },
    f = Pl(o[0], {
      maxLen: 128,
      miaopai: i
    });
  if (o.length === 1 && u) {
    const v = String(o[0]?.itemId || "").trim();
    v && u[v] && (g.blacklistQuickAddUrl = u[v]);
  }
  const h = r?.displayMode ? Qx(r.displayMode) : null;
  if (o.length === 1 && !a && h !== "markdown" && h !== "link" && (s || h === "actionCard" || !h && Cd())) {
    const v = Zx(o[0], c, g);
    if (!v?.btn_json_list?.length) return Sf(o, c, n, f, l, g);
    n && v.markdown && (v.markdown = `${n}

${v.markdown}`);
    const b = await vp({
      ...v,
      credentialsOverride: l
    });
    if (b?.success) return {
      ok: !0
    };
    const x = await Sf(o, c, n, f, l, g);
    return x.ok ? {
      ok: !0
    } : {
      ok: !1,
      error: `互动卡片失败：${String(b?.error || "未知错误")}；Markdown 回退：${x.error || "失败"}`
    };
  }
  return Sf(o, c, n, f, l, g);
}

// --- inlined: jj ---
async function jj(e, t, r, o) {
  const n = K0(o);
  if (!n) return {
    ok: !1,
    error: "未绑定有效钉钉机器人"
  };
  const i = await Aa(() => Hj(e, t, {
    ...r,
    credentialsOverride: n
  }));
  return i?.ok ? {
    ok: !0,
    error: ""
  } : {
    ok: !1,
    error: i?.error || "发送失败"
  };
}

// --- inlined: Uj ---
function Uj(e) {
  const t = String(e || "");
  return /body\s*大小不合法|20000bytes|message too long|request body too large/i.test(t);
}

// --- inlined: Ea ---
async function Ea(e, t, r, o) {
  const n = Array.isArray(e) ? e : [];
  if (!n.length) return {
    ok: !0,
    sentItems: [],
    error: ""
  };
  const i = await jj(n, t, r, o);
  if (i?.ok) return {
    ok: !0,
    sentItems: n,
    error: ""
  };
  if (n.length <= 1 || !Uj(i?.error)) return {
    ok: !1,
    sentItems: [],
    error: i?.error || "发送失败"
  };
  const a = Math.floor(n.length / 2),
    s = n.slice(0, a),
    l = n.slice(a),
    c = await Ea(s, t, r, o),
    d = await Ea(l, "", r, o),
    u = [...c.sentItems, ...d.sentItems],
    p = u.length === n.length,
    g = [c.error, d.error, i?.error].filter(Boolean).join("；");
  return {
    ok: p,
    sentItems: u,
    error: g || ""
  };
}

// --- inlined: Co ---
const Co = new Map();

// --- inlined: cb ---
let cb = Promise.resolve();

// --- inlined: hH ---
function hH(e) {
  cb = cb.then(e).catch(t => {
    console.warn("[sxjkGreetingAutoSend] queue job failed", t);
  });
}

// --- inlined: VS ---
async function VS(e) {
  const t = e.map(l => Math.floor(Number(l))).filter(l => l > 0);
  if (!t.length) return {
    ok: !1,
    msg: "未选择打招呼内容"
  };
  const r = [];
  let o = 1;
  const n = 100;
  let i = 1 / 0;
  for (; r.length < i && o <= 30;) {
    const l = await CA({
        page: o,
        pageSize: n,
        _t: Date.now()
      }, {
        custom: {
          silentError: !0
        }
      }),
      c = Array.isArray(l?.list) ? l.list : [];
    r.push(...c);
    const d = Number(l?.total);
    if (i = Number.isFinite(d) ? d : c.length, !c.length || c.length < n) break;
    o += 1;
  }
  const a = new Map(r.map(l => [Math.floor(Number(l.id)), l])),
    s = [];
  for (const l of t) {
    const c = a.get(l);
    if (!c) return {
      ok: !1,
      msg: "有话术在列表里找不到，请到「全局配置」→「打招呼」刷新后再试"
    };
    if (c.greetingType === "image") {
      const u = String(c.imageUrl ?? "").trim(),
        p = Number(c.imageWidth),
        g = Number(c.imageHeight);
      if (!u || !/^https:\/\//i.test(u) || !Number.isFinite(p) || p < 1 || !Number.isFinite(g) || g < 1) return {
        ok: !1,
        msg: `话术 #${l} 图片信息不完整`
      };
      s.push({
        kind: "image",
        imageUrl: u.slice(0, 2048),
        imageWidth: Math.floor(p),
        imageHeight: Math.floor(g)
      });
      continue;
    }
    const d = String(c.textContent ?? "").trim().replace(/\s+/g, " ");
    if (!d) return {
      ok: !1,
      msg: `话术 #${l} 文字为空`
    };
    s.push({
      kind: "text",
      text: d.slice(0, 500)
    });
  }
  return s.length ? {
    ok: !0,
    steps: s
  } : {
    ok: !1,
    msg: "没有可发送的打招呼内容"
  };
}

// --- inlined: KS ---
const KS = 500;

// --- inlined: YS ---
function YS(e, t) {
  return `${String(e || "").trim()}::${String(t || "").trim()}`;
}

// --- inlined: ZS ---
function ZS(e, t) {
  Co.delete(YS(e, t));
}

// --- inlined: pH ---
async function pH(e, t = {}) {
  const r = Il(e);
  if (r) return r;
  const o = String(t.shopSellerUserId || "").trim();
  if (Xa.test(o)) return o;
  const n = String(e?.itemId || "").trim(),
    i = qS(e) || String(e?.sellerBlacklistId || e?.sellerUserId || "").trim().slice(0, 256);
  if (!n || !i || Xa.test(i)) return "";
  const a = await JS(i);
  return a || eC({
    itemId: n,
    sellerKey: i,
    item: e,
    pool: t.pool,
    fallbackCookie: t.fallbackCookie,
    fallbackAccountId: t.fallbackAccountId
  });
}

// --- inlined: lH ---
const lH = 8;

// --- inlined: sH ---
const sH = 100;

// --- inlined: XS ---
const XS = 2e4;

// --- inlined: dH ---
function dH(e) {
  const t = Math.max(1, Math.floor(Number(e)) || 1);
  return Math.min(5 * 6e4, XS * Math.min(t, 6));
}

// --- inlined: mf ---
let mf = null;

// --- inlined: QS ---
function QS() {
  if (mf != null || !Co.size) return;
  let e = XS;
  for (const t of Co.values()) {
    const r = Math.max(0, t.nextAt - Date.now());
    r < e && (e = r);
  }
  mf = setTimeout(() => {
    mf = null, Co.size && Oh({
      items: [],
      accountId: "",
      templateIds: [],
      logTag: "sxjkGreetingAutoSendPending"
    });
  }, Math.max(1e3, e));
}

// --- inlined: O0 ---
function O0(e) {
  const t = String(e.accountId || "").trim(),
    r = String(e.item?.itemId || "").trim();
  if (!t || !r) return;
  const o = YS(t, r),
    n = Co.get(o),
    i = (n?.attempts || 0) + 1;
  if (i > lH) {
    Co.delete(o), console.warn("[sxjkGreetingAutoSend] drop pending auto greeting (max attempts)", {
      itemId: r,
      lastErr: e.lastErr || n?.lastErr || ""
    });
    return;
  }
  for (; Co.size >= sH && !Co.has(o);) {
    const a = Co.keys().next().value;
    if (!a) break;
    Co.delete(a);
  }
  Co.set(o, {
    key: o,
    accountId: t,
    item: e.item && typeof e.item == "object" ? e.item : {
      itemId: r
    },
    templateIds: Array.isArray(e.templateIds) ? e.templateIds : [],
    shopSellerUserId: String(e.shopSellerUserId || "").trim(),
    logTag: String(e.logTag || "sxjkGreetingAutoSend"),
    attempts: i,
    nextAt: Date.now() + dH(i),
    lastErr: String(e.lastErr || "").slice(0, 240)
  }), QS();
}

// --- inlined: rC ---
async function rC(e) {
  const t = String(e.accountId || "").trim(),
    r = e.item,
    o = String(r?.itemId || "").trim();
  if (!t || !o) return;
  const n = await pH(r, {
    shopSellerUserId: e.shopSellerUserId,
    pool: e.pool,
    fallbackCookie: e.fallbackCookie,
    fallbackAccountId: t
  });
  if (!n) {
    console.warn(`[${e.logTag}] skip auto greeting, no peerUserId`, {
      itemId: o
    }), O0({
      accountId: t,
      item: r,
      templateIds: e.templateIds,
      shopSellerUserId: String(e.shopSellerUserId || ""),
      logTag: e.logTag,
      lastErr: "no peerUserId"
    });
    return;
  }
  const i = await tC({
    accountId: t,
    peerUserId: n,
    itemId: o,
    steps: e.steps
  });
  if (!i.ok) {
    console.warn(`[${e.logTag}] auto greeting send failed`, {
      itemId: o,
      msg: i.msg
    }), O0({
      accountId: t,
      item: {
        ...r,
        sellerPlainUserId: n
      },
      templateIds: e.templateIds,
      shopSellerUserId: String(e.shopSellerUserId || ""),
      logTag: e.logTag,
      lastErr: String(i.msg || "send failed")
    });
    return;
  }
  ZS(t, o);
}

// --- inlined: cH ---
const cH = 6;

// --- inlined: gH ---
async function gH(e) {
  const t = Date.now(),
    r = [];
  for (const i of Co.values()) i.nextAt <= t && r.push(i);
  r.sort((i, a) => i.nextAt - a.nextAt);
  const o = r.slice(0, cH);
  if (!o.length) return;
  const n = new Map();
  for (let i = 0; i < o.length; i++) {
    i > 0 && (await new Promise(c => setTimeout(c, KS)));
    const a = o[i],
      s = a.templateIds.join(",");
    let l = n.get(s);
    if (!l) {
      const c = await VS(a.templateIds);
      if (!c.ok || !c.steps?.length) {
        O0({
          accountId: a.accountId,
          item: a.item,
          templateIds: a.templateIds,
          shopSellerUserId: a.shopSellerUserId,
          logTag: a.logTag,
          lastErr: c.msg || "steps build failed"
        });
        continue;
      }
      l = c.steps, n.set(s, l);
    }
    await rC({
      accountId: a.accountId,
      item: a.item,
      steps: l,
      shopSellerUserId: a.shopSellerUserId,
      logTag: a.logTag,
      pool: e,
      templateIds: a.templateIds
    });
  }
}

// --- inlined: Oh ---
function Oh({
  task: e,
  items: t,
  accountId: r,
  templateIds: o,
  logTag: n = "sxjkGreetingAutoSend",
  clientMtopCookie: i = ""
}) {
  const a = Array.isArray(t) ? t : [],
    s = String(r || e?.xianyu_account_id || "").trim(),
    l = Array.isArray(o) ? o.map(c => Math.floor(Number(c))).filter(c => c > 0) : Array.isArray(e?.greeting_template_ids) ? e.greeting_template_ids.map(c => Math.floor(Number(c))).filter(c => c > 0) : [];
  typeof window > "u" || (!a.length || !s || !l.length) && Co.size === 0 || hH(async () => {
    const c = await GS({
      preferIds: s ? [s] : [],
      maxCandidates: 5
    });
    if (a.length && s && l.length) {
      const d = await VS(l);
      if (!d.ok || !d.steps?.length) console.warn(`[${n}] auto greeting steps build failed`, d.msg);else {
        const u = d.steps;
        let p = String(i || "").trim();
        if (!p && typeof window.api?.getXianyuMtopCookieForTask == "function") try {
          const f = await window.api.getXianyuMtopCookieForTask({
            mode: "account",
            accountId: s
          });
          p = String(f?.cookie || "").trim();
        } catch {}
        const g = String(e?.seller_user_id || "").trim();
        for (let f = 0; f < a.length; f++) {
          f > 0 && (await new Promise(v => setTimeout(v, KS)));
          const h = a[f],
            m = String(h?.itemId || "").trim();
          m && (ZS(s, m), await rC({
            accountId: s,
            item: h,
            steps: u,
            shopSellerUserId: g,
            logTag: n,
            pool: c,
            fallbackCookie: p,
            templateIds: l
          }));
        }
      }
    }
    await gH(c), QS();
  });
}

// --- inlined: TC ---
async function TC(e, t = {}) {
  return e?.enabled ? {
    ok: !0
  } : U0({
    delta: 1,
    ...t
  });
}

// --- inlined: H0 ---
function H0(e, t = "") {
  const r = (e || []).map(a => String(a || "").trim()).filter(Boolean);
  if (!r.length) return [];
  const o = String(t || "").trim();
  let n = o ? r.indexOf(o) : 0;
  n < 0 && (n = 0);
  const i = [];
  for (let a = 0; a < r.length; a++) i.push(r[(n + a) % r.length]);
  return i;
}

// --- inlined: Gd ---
function Gd(e) {
  return String(e || "").trim();
}

// --- inlined: SC ---
function SC(e) {
  const t = Gd(e);
  return /TOKEN_EXOIRED|TOKEN_EXPIRED|TOKEN_EMPTY|FAIL_SYS_TOKEN|令牌过期|SESSION_EXPIRED|未登录|登录失效|需要登录/i.test(t);
}

// --- inlined: CC ---
function CC(e, t) {
  if (String(t || "").trim() === "RGV587") return !0;
  const o = Gd(e);
  return o ? !!(Da(o) || SC(o) || /嵌入页|登录凭证|缺少可用|无可用账号|Cookie|未选择搜索账号|未配置监听账号/i.test(o)) : !1;
}

// --- inlined: Kx ---
function Kx(e) {
  return it.get("/app/xy-sxjk/pcListenTasks/list", {}, e);
}

// --- inlined: Yx ---
async function Yx() {
  try {
    const e = await Kx({
      custom: {
        silentError: !0
      }
    });
    return {
      ok: !0,
      tasks: Array.isArray(e?.items) ? e.items : []
    };
  } catch (e) {
    const t = String(e?.msg || e?.message || e || "").trim();
    return {
      ok: !1,
      tasks: [],
      error: t || "读取云端任务失败"
    };
  }
}

// --- inlined: WS ---
function WS(e) {
  if (!e || typeof e != "object") return e;
  if ($i(e) !== "account") return {
    ...e,
    xianyu_mode: "guest"
  };
  const r = ni({
    ...e,
    xianyu_mode: "account"
  });
  let o = String(e.xianyu_account_id || "").trim().slice(0, 64);
  return r.length && (!o || !r.includes(o)) && (o = r[0]), {
    ...e,
    xianyu_mode: "account",
    xianyu_listen_account_ids: r,
    xianyu_account_id: o || r[0] || null
  };
}

// --- inlined: M0 ---
let M0 = !1;

// --- inlined: Fa ---
let Fa = null;

// --- inlined: LH ---
const LH = 15 * 60 * 1e3;

// --- inlined: pC ---
function pC() {
  M0 || (M0 = !0, nd({
    force: !0
  }), Fa != null && clearInterval(Fa), Fa = setInterval(() => {
    nd();
  }, LH));
}

// --- inlined: $C ---
function $C(e = {}) {
  return Array.isArray(e.globalUsableAccountIds) ? e.globalUsableAccountIds.some(t => String(t || "").trim()) : typeof e.hasUsableGlobalAccount == "boolean" ? e.hasUsableGlobalAccount : typeof e.isAccountSelectable == "function" && Array.isArray(e.accountIds) ? e.accountIds.some(t => e.isAccountSelectable(t)) : null;
}

// --- inlined: w7 ---
const w7 = "请先在账号管理登录闲鱼账号后再开启监听";

// --- inlined: bb ---
function bb(e, t, r = {}) {
  return e ? $C(r) === !1 ? {
    ok: !1,
    message: w7
  } : {
    ok: !0
  } : {
    ok: !1,
    message: "任务不存在"
  };
}

// --- inlined: PA ---
function PA(e, t) {
  return it.post("/app/xy-sxjk/pcListenTasks/setEnabled", e, t);
}

// --- inlined: am ---
async function am(e, t) {
  const r = String(e || "").trim();
  if (!r) return {
    ok: !1,
    message: "无效任务"
  };
  try {
    return await PA({
      id: r,
      enabled: !!t
    }, {
      custom: {
        silentError: !0
      }
    }), {
      ok: !0
    };
  } catch (o) {
    const n = o?.data?.bizCode;
    return {
      ok: !1,
      message: String(o?.msg || o?.message || "保存失败").trim(),
      bizCode: n
    };
  }
}

// --- inlined: E7 ---
function E7(e) {
  const t = e?.schedule_enabled === !0 || e?.schedule_enabled === 1 || e?.schedule_enabled === "1",
    r = vl(e?.schedule_start) || "",
    o = vl(e?.schedule_stop) || "",
    n = t && !!r && !!o && r !== o;
  return {
    schedule_enabled: n,
    schedule_start: n ? r : "",
    schedule_stop: n ? o : ""
  };
}

// --- inlined: BA ---
function BA(e, t) {
  return it.post("/app/xy-sxjk/pcListenTasks/remove", e, t);
}

// --- inlined: YA ---
async function YA(e) {
  return await BA({
    id: String(e || "").trim()
  }, {
    custom: {
      silentError: !0
    }
  }), {
    ok: !0
  };
}

// --- inlined: Tb ---
const Tb = 100;

// --- inlined: Y9 ---
function Y9(e, t) {
  const r = String(t?.accountId || "").trim();
  if (!r || !Array.isArray(e) || !e.length) return;
  const o = Math.floor(Number(t?.uid)),
    i = Ga({
      apiBase: Zo(),
      uid: o,
      taskId: t?.taskId,
      task: t?.taskOrMonitor,
      lockAccountId: r,
      pollAccountId: r,
      items: e
    }).lockOrderQuickUrls;
  if (i && typeof i == "object" && Object.keys(i).length) return i;
  const a = String(t?.logTag).trim() || "sxjk";
  console.warn(`[${a}] 锁单明文链接未生成`, {
    accountId: r,
    uid: o,
    itemCount: e.length
  });
}

export const useSxjkListenStore = defineStore("sxjkListen", () => {
  const e = U([]),
    t = U([]),
    r = el(new Set());
  function o() {
    const O = new Set();
    for (const H of t.value) {
      const K = String(H ?? "").trim();
      K && O.add(K);
    }
    r.value = O;
  }
  const n = U(!1),
    i = U({});
  function a(O) {
    const H = String(O || "").trim();
    H && (i.value = {
      ...i.value,
      [H]: !0
    });
  }
  function s(O) {
    const H = String(O || "").trim();
    if (!H) return;
    const K = {
      ...i.value
    };
    delete K[H], i.value = K;
  }
  function l(O) {
    const H = String(O || "").trim();
    return !!H && !!i.value[H];
  }
  function c(O) {
    const H = Array.isArray(O) ? O : [],
      K = {
        ...i.value
      };
    for (const oe of H) {
      const pe = String(oe?.id || "").trim();
      if (pe) {
        if (oe?.loginCheckSessionValid === !1) {
          delete K[pe];
          continue;
        }
        oe?.goofishImRealtimeOk === !1 && delete K[pe];
      }
    }
    i.value = K;
  }
  let d = !1,
    u = null,
    p = !1;
  const g = new Map(),
    f = new Map();
  let h = null,
    m = !1,
    v = null,
    b = null,
    x = 0,
    w = !1,
    S = 0;
  const C = 6e4;
  let _ = null;
  const k = new Map();
  function E(O) {
    for (const H of O || []) {
      const K = String(H?.id || "").trim();
      if (K) {
        if (!H?.enabled || !Zn(H)) {
          k.delete(K);
          continue;
        }
        k.set(K, bl(H));
      }
    }
  }
  function A(O) {
    if (O == null || O === "") return 0;
    const H = new Date(O).getTime();
    return Number.isFinite(H) ? H : 0;
  }
  function P(O, {
    runAt: H,
    error: K
  } = {}) {
    const oe = String(O || "").trim();
    if (!oe) return;
    const pe = String(H || new Date().toISOString()),
      le = e.value.findIndex(ge => String(ge.id) === oe);
    if (le < 0) return;
    const Pe = e.value[le],
      ze = K === void 0 ? String(Pe?.last_poll_error || "") : String(K || "").trim().slice(0, 200);
    e.value[le] = {
      ...Pe,
      last_run_at: pe,
      lastRunAt: pe,
      last_poll_error: ze,
      last_poll_error_at: ze ? pe : ""
    };
  }
  function F(O) {
    const H = typeof O == "string" ? String(O || "").trim() : String(O?.id || "").trim();
    if (!H) return null;
    const K = g.get(H);
    if (K != null && Number.isFinite(K)) return K;
    const oe = typeof O == "object" && O ? O : e.value.find(le => String(le.id) === H);
    if (!oe?.last_run_at) return null;
    const pe = A(oe.last_run_at);
    return pe <= 0 ? null : pe + mr();
  }
  function R() {
    v == null && (v = setInterval(() => {
      const O = Date.now();
      for (const K of [...Xn]) {
        const oe = $s.get(K) || 0;
        oe > 0 && O - oe > Jj && (console.warn("[sxjkListen] 检查占用超时，强制解除", K), Xn.delete(K), $s.delete(K));
      }
      Ne().length && (w || b != null || Ve({
        immediate: !0
      }));
    }, Zj));
  }
  function I() {
    v != null && (clearInterval(v), v = null);
  }
  const B = U([]),
    W = U([]);
  function q() {
    const O = fb();
    B.value = O.sellerKeys, W.value = O.sellerKeyRows;
  }
  jH(q), q();
  const Y = nd;
  function ue() {
    fC();
  }
  async function xe(O) {
    if (typeof window > "u") return;
    const H = String(O?.cmd || "").trim().toLowerCase();
    if (!["start", "pause", "pause_all", "greeting_send"].includes(H)) return;
    if (H === "greeting_send") {
      Aj(O && typeof O == "object" ? O : {});
      return;
    }
    const K = O?.taskId != null && O.taskId !== "" ? String(O.taskId) : "";
    if (!(H !== "pause_all" && !K)) {
      let oe = null;
      H === "pause_all" && (oe = (Array.isArray(e.value) ? e.value : []).filter(le => le && le.enabled).map(le => ({
        ...le
      })));
      try {
        await er(), Fe({
          cmd: H,
          ...(H === "pause_all" ? {
            pauseAllTasksSnapshot: oe
          } : {
            taskId: K
          })
        });
      } catch (pe) {
        console.warn("[sxjkListen] 云端快捷指令刷新", pe);
      }
      return;
    }
  }
  function N(O) {
    uC(O);
  }
  function V(O) {
    const H = String(O || "").trim();
    if (!H) return;
    const K = f.get(H);
    K != null && (clearTimeout(K), f.delete(H));
  }
  function M(O) {
    const H = typeof O == "string" ? String(O || "").trim() : String(O?.id || "").trim();
    return H ? Xn.has(H) : !1;
  }
  function X(O) {
    const H = String(O || "").trim();
    V(H), g.delete(H), hb(H);
  }
  function Ae() {
    for (const O of [...g.keys()]) X(O);
    se();
  }
  function Ne() {
    return (e.value || []).filter(O => Si(O));
  }
  async function $e() {
    try {
      if (typeof window.api?.listAccounts != "function") return [];
      const O = await window.api.listAccounts(),
        H = O?.ok && Array.isArray(O.items) ? O.items : [];
      return kC(xC(H));
    } catch {
      return [];
    }
  }
  function ye(O) {
    const H = Ne(),
      K = mr(),
      oe = wC({
        items: H,
        cursor: x,
        intervalMs: K,
        baseDueMs: O
      });
    g.clear();
    for (const [pe, le] of oe) g.set(pe, le);
  }
  function se() {
    b != null && (clearTimeout(b), b = null);
  }
  function we(O) {
    se();
    const H = Number(O);
    Number.isFinite(H) && (b = setTimeout(() => {
      b = null, He();
    }, Math.max(0, H - Date.now())));
  }
  function Ve({
    immediate: O = !0
  } = {}) {
    if (!Ne().length) {
      se(), g.clear();
      return;
    }
    Ue();
    const K = O ? Date.now() : Date.now() + mr();
    ye(K), we(K);
  }
  async function He() {
    if (w) {
      we(Date.now() + 800);
      return;
    }
    w = !0;
    const O = mr();
    let H = !1;
    try {
      const K = Ne();
      if (!K.length) {
        g.clear();
        return;
      }
      const oe = await $e();
      if (!oe.length) {
        const Pe = Date.now();
        Pe - S > C && (S = Pe, yr("请先在账号管理登录闲鱼账号后再运行监听")), ye(Pe + O), we(Pe + O);
        return;
      }
      const pe = Math.max(oe.length * K.length, 1);
      let le = null;
      for (let Pe = 0; Pe < pe; Pe++) {
        const ze = yC({
          accounts: oe,
          items: K,
          cursor: x
        });
        if (!ze) break;
        x = ze.nextCursor;
        const ge = String(ze.item?.id || "").trim();
        if (!(ge && Xn.has(ge)) && Si(ze.item)) {
          le = ze;
          break;
        }
      }
      if (!le) {
        we(Date.now() + 800);
        return;
      }
      H = !0, await hr(le.item, {
        silentError: !0,
        forcedPollAccountId: le.accountId
      });
    } catch (K) {
      console.warn("[sxjkListen] zipper", K);
    } finally {
      if (w = !1, H) {
        const K = Date.now() + O;
        ye(K), we(K);
      }
    }
  }
  function De(O, H, K = !1, oe = !1) {
    if (!H || oe) return;
    const pe = String(O || "");
    if (!/RGV587|挤爆|哎哟喂|USER_VALIDATE|FAIL_SYS_USER_VALIDATE/i.test(pe)) return;
    const le = Date.now();
    le - qb < Qj || (qb = le, !K && yr("闲鱼暂时无法访问，请重新登录闲鱼后再试。", {
      duration: 8e3
    }));
  }
  function qe(O) {
    return py(O, !1);
  }
  async function ot(O) {
    const H = String(O || "").trim();
    if (!H) return "该账号";
    try {
      if (typeof window.api?.listAccounts == "function") {
        const K = await window.api.listAccounts();
        if (K?.ok && Array.isArray(K.items)) {
          const oe = K.items.find(le => String(le?.id || "").trim() === H),
            pe = qe(oe);
          if (pe) return pe;
        }
      }
    } catch {}
    return "该账号";
  }
  async function Ut(O, H, K, {
    silentError: oe = !0,
    markCooldown: pe = !0
  } = {}) {
    if (!O || !uc(H) || (pe && za(O, H, "rgv"), !_C(O))) return;
    const le = xl(H).slice(0, 500),
      Pe = await ot(O);
    oe && yr(`账号「${Pe}」触发闲鱼风控，已暂时跳过该号，其它账号继续轮询。请到账号管理完成验证后再试。`, {
      duration: 12e3
    });
    const ze = e.value.filter(be => be.enabled && $i(be) !== "guest" && Mo(be.dingtalk_push_enabled));
    if (!ze.length) return;
    const ge = String(K?.keyword || "").trim().slice(0, 80) || String(K?.id || "").trim().slice(0, 24);
    await Aa(async () => EC({
      productName: "全域监听",
      accountLabel: Pe,
      errSnippet: le,
      contextKeywords: ge ? [ge] : [],
      rows: ze,
      getRowKeyword: be => String(be.keyword || "").trim().slice(0, 80) || String(be.id || "").trim().slice(0, 24),
      dedupeKey: `listen:global-acct-risk:${O}`
    }));
  }
  function Gt(O) {
    return $i(O) === "account" ? "当前会话：**账号模式（全局账号池轮询）**" : "当前会话：**游客模式**（全域监听里授权的全局会话）";
  }
  async function Ot(O, H, K, oe = "") {
    if (!K) return [];
    if (!O) return [];
    const pe = $i(O),
      le = xl(H).slice(0, 500),
      Pe = new Date().toISOString();
    if (pe === "guest") {
      if (!uc(H)) return [];
      const ge = new Set();
      for (const dt of e.value) dt.enabled && $i(dt) === "guest" && ge.add(dt.id);
      const be = [...ge];
      if (!be.length) return [];
      const ie = e.value.filter(dt => ge.has(dt.id)).map(dt => ({
          ...pn(dt)
        })),
        Me = e.value.map(dt => ge.has(dt.id) ? {
          ...dt,
          enabled: !1,
          last_run_at: dt.id === O.id ? Pe : dt.last_run_at
        } : dt),
        at = e.value;
      return (await gr(Me))?.ok ? (St(at, e.value, {
        fullReset: !1
      }), yr(`检测到闲鱼风控类提示（游客会话），已自动暂停 ${be.length} 个游客模式监听任务。请重新完成游客授权或改用账号模式后再开启。`, {
        duration: 12e3
      }), fe(O, ie, le), be) : [];
    }
    const ze = _f(O, oe);
    return ze ? (uc(H) && Ut(ze, H, O, {
      silentError: K
    }), []) : [];
  }
  async function nr(O, H, K = "") {
    return null;
  }
  async function fe(O, H, K) {
    if (!Fi()) return;
    const oe = new Map();
    for (const Pe of H) {
      if (!Mo(Pe.dingtalk_push_enabled)) continue;
      let ze = [];
      try {
        ze = await Sa(Pe);
      } catch {
        ze = [];
      }
      for (const ge of ze) {
        const be = String(ge?.webhook || "").trim();
        if (!be) continue;
        const ie = String(Pe.keyword || "").trim().slice(0, 80) || String(Pe.id || "").slice(0, 24);
        oe.has(be) || oe.set(be, {
          secret: String(ge.secret || "").trim(),
          keywords: []
        }), oe.get(be).keywords.push(ie);
      }
    }
    if (!oe.size) return;
    const pe = Gt(O),
      le = "闲鱼监听 · 已自动暂停";
    for (const [Pe, {
      secret: ze,
      keywords: ge
    }] of oe.entries()) {
      const be = [...new Set(ge)].slice(0, 48),
        ie = be.length ? be.join("、") : "暂无",
        Me = `### 发生了什么

搜商品时被闲鱼拦住了，相关监听任务已自动暂停。

---

### 当前模式

${pe}

---

### 已暂停的关键词

${ie}

---

### 闲鱼说

${Ob(K)}

---

### 这个号怎么办

先别再用这个账号搜商品，**停用几小时**（一般 2～6 小时）后通常会自动恢复。

---

### 你要做什么

打开「全域监听」，重新完成游客授权；或改用其它账号模式后再开启。`,
        at = vn(Me);
      await Aa(async () => On({
        title: le,
        text: at,
        credentialsOverride: {
          webhook: Pe,
          secret: ze
        }
      }));
    }
  }
  async function Fe(O) {
    const H = String(O?.cmd || "").trim().toLowerCase();
    if (!["start", "pause", "pause_all", "schedule_blackout_start", "schedule_blackout_end"].includes(H) || !tE()) return;
    const K = async (Ze, Ht, Rt, bt = "", ut = "关键词") => {
      const cr = typeof bt == "string" ? bt.trim() : "",
        Er = typeof ut == "string" && ut.trim() ? ut.trim() : "关键词",
        ht = new Map();
      for (const Ke of Ze) {
        if (!Ke || !Mo(Ke.dingtalk_push_enabled)) continue;
        let Wt = [];
        try {
          Wt = await Sa(Ke);
        } catch {
          Wt = [];
        }
        for (const jt of Wt) {
          const ar = String(jt?.webhook || "").trim();
          if (!ar) continue;
          const wo = String(Ke.keyword || "").trim().slice(0, 80) || String(Ke.id || "").slice(0, 24);
          ht.has(ar) || ht.set(ar, {
            secret: String(jt.secret || "").trim(),
            keywords: []
          }), ht.get(ar).keywords.push(wo);
        }
      }
      if (ht.size) for (const [Ke, {
        secret: Wt,
        keywords: jt
      }] of ht.entries()) {
        const ar = [...new Set(jt)].slice(0, 48),
          wo = `### 说明

${Rt}

**${Er}：** ${ar.length ? ar.join("、") : "—"}`,
          So = vn(wo);
        await Aa(async () => On({
          title: Ht,
          text: So,
          credentialsOverride: {
            webhook: Ke,
            secret: Wt
          },
          ...(cr ? {
            sxjkListenStateDedupe: `${cr}:${Ke}`
          } : {})
        }));
      }
    };
    if (H === "schedule_blackout_start" || H === "schedule_blackout_end") {
      const Ze = Array.isArray(O?.tasks) ? O.tasks.filter(Boolean) : [];
      if (!Ze.length) return;
      const Ht = new Date().toISOString().slice(0, 10),
        Rt = [...Ze.map(Ke => String(Ke?.id || "").trim()).filter(Boolean)].sort().join("|"),
        bt = H === "schedule_blackout_start",
        ut = bt ? "闲鱼监听 · 进入不执行时段" : "闲鱼监听 · 不执行时段结束",
        cr = bt ? "下列任务已进入 **不执行时段**，自动检查已暂停（「启用监听」仍开启，时段结束后会恢复）。" : "下列任务 **不执行时段已结束**，将按设定间隔恢复自动检查。",
        Er = [...new Set(Ze.map(Ke => xb(Ke?.schedule_start, Ke?.schedule_stop)).filter(Boolean))],
        ht = Er.length === 1 ? `${cr}

**不执行时段：** ${Er[0]}` : cr;
      await K(Ze, ut, ht, `sched:${bt ? "bs" : "be"}:${Ht}:${Rt.slice(0, 96)}`);
      return;
    }
    if (H === "pause_all") {
      const Ze = Array.isArray(O?.pauseAllTasksSnapshot) ? O.pauseAllTasksSnapshot : null,
        Ht = Ze ?? (Array.isArray(e.value) ? e.value : []);
      await K(Ht, "闲鱼监听 · 已全部暂停", "已通过快捷链接或本应用执行 **暂停全部**，下列正在监听的条目已关闭（仍占用配置，可随时再开启）。", "spe:pause_all", "已暂停关键词");
      return;
    }
    const oe = Array.isArray(O?.taskIds) ? O.taskIds : O?.taskId ? [O.taskId] : [],
      pe = [...new Set(oe.map(Ze => String(Ze || "").trim()).filter(Boolean))];
    if (!pe.length) return;
    if (pe.length > 1) {
      const Ze = pe.map(ut => e.value.find(cr => cr.id === ut)).filter(Boolean),
        Ht = H === "start" ? "闲鱼监听 · 任务已启动" : "闲鱼监听 · 任务已暂停",
        Rt = H === "start" ? "开启" : "暂停",
        bt = [...pe].sort().join("|");
      await K(Ze, Ht, `已在全域监听中批量 **${Rt}** 下列监听任务：`, `spe:${H}:batch:${bt}`);
      return;
    }
    const le = pe[0],
      Pe = e.value.find(Ze => Ze.id === le);
    if (!Pe || !Mo(Pe.dingtalk_push_enabled)) return;
    const ze = await Sa(Pe),
      ge = K0(ze);
    if (!ge) return;
    const be = String(Pe.keyword || "").trim().slice(0, 80) || String(Pe.id || "").slice(0, 24),
      ie = H === "start" ? "闲鱼监听 · 任务已启动" : "闲鱼监听 · 任务已暂停",
      Me = `### ${be}

` + (H === "start" ? "该关键词监听已 **开启**，将按设定间隔继续轮询上新。" : "该关键词监听已 **暂停**，将不再轮询直至重新开启。"),
      at = vn(Me),
      Nt = [],
      dt = String(le || "").trim(),
      $t = Math.floor(Number(ro().userInfo?.id)),
      vr = dt ? gf({
        apiBase: Zo(),
        uid: $t,
        taskId: dt
      }) : {
        startUrl: "",
        pauseUrl: "",
        pauseAllUrl: ""
      },
      lr = String(vr?.startUrl || "").trim(),
      Yt = String(vr?.pauseUrl || "").trim(),
      Qt = String(vr?.pauseAllUrl || "").trim();
    H === "start" && Yt ? Nt.push({
      title: "暂停监听",
      actionURL: Yt
    }) : H === "pause" && lr && Nt.push({
      title: "开启监听",
      actionURL: lr
    }), Qt && Nt.push({
      title: "暂停全部",
      actionURL: Qt
    });
    const ft = Cd() && Nt.length > 0,
      Ge = `spe:${H}:${le}`;
    await Aa(async () => {
      if (ft) try {
        const Ze = await vp({
          title: ie,
          text: at,
          markdown: at,
          btns: Nt.slice(0, 6),
          btnOrientation: "1",
          credentialsOverride: ge,
          sxjkListenStateDedupe: Ge
        });
        if (Ze && Ze.success) return;
      } catch {}
      Fi() && (await On({
        title: ie,
        text: at,
        credentialsOverride: ge,
        sxjkListenStateDedupe: Ge
      }));
    });
  }
  async function ne(O, H, {
    xianyuMode: K = "guest",
    pollAccountId: oe = "",
    reason: pe = "token_expired"
  } = {}) {
    if (!O || !Mo(O.dingtalk_push_enabled)) return;
    const le = String(K || "").trim() === "account" ? "account" : "guest";
    if (le === "guest") return;
    const Pe = String(oe || "").trim();
    if (!Bj(O.id, le, Pe) || !Fi()) return;
    let ze = [];
    try {
      ze = await Sa(O);
    } catch {
      ze = [];
    }
    if (!ze.length) return;
    const ge = K0(ze);
    if (!ge) return;
    const be = String(O.keyword || "").trim().slice(0, 80) || String(O.id || "").slice(0, 24),
      ie = String(pe || "").trim() === "not_logged_in" || Dc(H),
      Me = ie ? "闲鱼监听 · 登录已失效" : "闲鱼监听 · 账号登录失效",
      at = Ob(H);
    let Nt = "监听模式：**游客**";
    le === "account" && (Nt = `监听账号：**${await ot(Pe)}**`);
    const $t = `### ${be}

---

### 发生了什么

本次检查失败，${ie ? "登录已失效" : "登录凭证过期"}，没拿到商品列表。

---

### 相关账号

${Nt}

---

### 闲鱼说

${at}

---

### 你要做什么

${le === "account" ? "打开「账号管理」，点该账号「重新登录」后再继续监听。" : "打开「全域监听」，重新完成游客授权，或改用账号模式后再监听。"}`,
      vr = vn($t),
      lr = `token-exp:${String(O.id || "").trim()}:${le}:${Pe || "guest"}`;
    await Aa(async () => On({
      title: Me,
      text: vr,
      credentialsOverride: ge,
      sxjkListenStateDedupe: lr
    }));
  }
  function ce(O) {
    const H = [...new Set((Array.isArray(O) ? O : []).map(oe => String(oe || "").trim()).filter(Boolean))];
    if (!H.length) return;
    const K = new Set(r.value);
    for (const oe of H) K.add(oe);
    r.value = K, t.value = [...K];
  }
  const ke = "sxjk-push-log-appended",
    Be = "sxjk-grab-log-appended";
  async function nt(O) {
    try {
      if (typeof window.api?.appendSxjkGrabLog != "function") return;
      const H = String(O?.itemId || "").trim();
      if (!H) return;
      const K = {
        ok: !!O?.ok,
        keyword: String(O?.keyword || "").slice(0, 120),
        taskId: String(O?.taskId || "").slice(0, 64),
        itemId: H,
        title: KC(O?.title),
        price: String(O?.price != null ? O.price : "").slice(0, 48),
        city: String(O?.city || "").slice(0, 48),
        pic: String(O?.pic || "").slice(0, 512),
        accountId: String(O?.accountId || "").slice(0, 64),
        orderId: String(O?.orderId || "").slice(0, 64),
        error: String(O?.error || "").slice(0, 2e3)
      };
      let oe = K;
      try {
        oe = JSON.parse(JSON.stringify(K));
      } catch {
        oe = K;
      }
      const pe = await window.api.appendSxjkGrabLog(oe);
      if (!pe?.ok) {
        console.warn("[sxjkListen] 抢单记录写入失败", pe?.error);
        return;
      }
      try {
        window.dispatchEvent(new CustomEvent(Be, {
          detail: {
            id: pe.entry?.id
          }
        }));
      } catch {}
    } catch (H) {
      console.warn("[sxjkListen] recordGrabLog", H);
    }
  }
  async function pt({
    taskId: O = "",
    keyword: H,
    itemCount: K,
    success: oe,
    error: pe,
    items: le,
    dingtalkSkipped: Pe = !1,
    pollAccountId: ze = "",
    pollProxyHostPort: ge = "",
    filterSummary: be = ""
  }) {
    try {
      if (typeof window.api?.appendSxjkPushLog != "function") {
        console.warn("[sxjkListen] appendSxjkPushLog 未暴露，无法写推送日志");
        return;
      }
      const ie = Kj(le || []),
        Me = Yj(dd(le) || []),
        at = String(ze || "").trim().slice(0, 64),
        Nt = String(ge || "").trim().slice(0, 96),
        dt = String(be || "").trim().slice(0, 8e3),
        $t = {
          taskId: String(O || "").trim().slice(0, 64),
          keyword: H,
          itemCount: K,
          success: oe,
          error: pe || "",
          preview: ie,
          pushItems: Me,
          dingtalkSkipped: !!Pe,
          ...(at ? {
            pollAccountId: at
          } : {}),
          ...(Nt ? {
            pollProxyHostPort: Nt
          } : {}),
          ...(dt ? {
            filterSummary: dt
          } : {})
        };
      let vr = $t;
      try {
        vr = JSON.parse(JSON.stringify($t));
      } catch (Yt) {
        console.warn("[sxjkListen] 推送日志序列化降级", Yt), vr = {
          taskId: String(O || "").trim().slice(0, 64),
          keyword: String(H || "").slice(0, 120),
          itemCount: Math.min(500, Math.max(0, Number(K) || 0)),
          success: !!oe,
          error: String(pe || "").slice(0, 2e3),
          preview: "",
          pushItems: [],
          dingtalkSkipped: !!Pe,
          ...(at ? {
            pollAccountId: at
          } : {}),
          ...(Nt ? {
            pollProxyHostPort: Nt
          } : {}),
          ...(dt ? {
            filterSummary: dt
          } : {})
        };
      }
      const lr = await window.api.appendSxjkPushLog(vr);
      if (!lr?.ok) {
        console.error("[sxjkListen] 写入推送日志失败", lr?.error || lr);
        return;
      }
      ce(Me.map(Yt => Yt.itemId));
      try {
        window.dispatchEvent(new CustomEvent(ke, {
          detail: {
            id: lr.entry?.id
          }
        }));
      } catch {}
    } catch (ie) {
      console.error("[sxjkListen] 写入推送日志异常", ie);
    }
  }
  async function wt({
    taskId: O = "",
    keyword: H = "",
    pollAccountId: K = "",
    pollProxyHostPort: oe = "",
    success: pe = !0,
    error: le = "",
    filterSummary: Pe = "",
    at: ze = ""
  }) {
    try {
      if (typeof window.api?.appendSxjkPollCheckLog != "function") return;
      const ge = String(K || "").trim().slice(0, 64),
        be = String(oe || "").trim().slice(0, 96),
        ie = String(Pe || "").trim().slice(0, 8e3),
        Me = String(ze || "").trim(),
        at = {
          taskId: String(O || "").trim().slice(0, 64),
          keyword: String(H || "").slice(0, 120),
          success: !!pe,
          error: String(le || "").slice(0, 2e3),
          ...(ge ? {
            pollAccountId: ge
          } : {}),
          ...(be ? {
            pollProxyHostPort: be
          } : {}),
          ...(ie ? {
            filterSummary: ie
          } : {}),
          ...(Me ? {
            at: Me
          } : {})
        },
        Nt = dd(at) || at,
        dt = await window.api.appendSxjkPollCheckLog(Nt);
      if (!dt?.ok) {
        console.warn("[sxjkListen] 写入搜索记录失败", dt?.error || dt);
        return;
      }
      try {
        window.dispatchEvent(new CustomEvent("sxjk-poll-check-log-appended", {
          detail: {
            id: dt.entry?.id
          }
        }));
      } catch {}
    } catch (ge) {
      console.warn("[sxjkListen] recordPollCheckLog", ge);
    }
  }
  async function gr(O, H = {}) {
    const K = H?.lastRunPatch,
      oe = async () => {
        let le;
        if (K?.taskId) {
          const ge = String(K.taskId || ""),
            be = K.at != null && String(K.at).trim() ? String(K.at) : new Date().toISOString();
          le = (e.value || []).map(ie => String(ie.id) === ge ? {
            ...pn(ie),
            last_run_at: be
          } : pn(ie));
        } else O !== void 0 ? le = O : le = e.value;
        let Pe;
        try {
          Pe = JSON.parse(JSON.stringify(pn(le)));
        } catch (ge) {
          return console.error("[sxjkListen] 序列化任务失败", ge), wa("保存本地任务失败：序列化异常"), {
            ok: !1
          };
        }
        let ze;
        {
          const ge = (e.value || []).map(ie => pn(ie));
          let be = [];
          if (K?.taskId) {
            const ie = le.find(Me => String(Me.id) === String(K.taskId));
            ie && (be = [ie]);
          } else if (O !== void 0) be = XA(ge, le);else return {
            ok: !0
          };
          for (const ie of be) {
            const Me = await im(ie);
            if (!Me?.ok) return wa(Me?.error || "保存云端任务失败"), Me;
          }
          ze = {
            ok: !0
          };
        }
        return ze?.ok ? (K?.taskId ? e.value = le : O !== void 0 && (e.value = O), ze) : (wa(ze?.error || "保存云端任务失败"), ze);
      },
      pe = Wb.then(oe, oe);
    return Wb = pe.catch(() => {}), pe;
  }
  function mr(O) {
    try {
      return ad().listenPollIntervalMs();
    } catch {
      return 3e5;
    }
  }
  const pr = new Map();
  function Hr(O) {
    const H = Math.round(mr() / 1e3 * 100) / 100,
      K = Zn(O) ? `1|${String(O?.schedule_start || "")}|${String(O?.schedule_stop || "")}` : "0";
    return `global|${H}|${K}`;
  }
  function io() {
    _ != null && (clearTimeout(_), _ = null);
  }
  function kr() {
    io();
    const O = A7(e.value);
    if (O == null) return;
    const H = Math.max(500, Math.min(O + 500, 24 * 60 * 60 * 1e3));
    _ = setTimeout(() => {
      _ = null, $o().catch(K => console.warn("[sxjkListen] schedule boundary", K));
    }, H);
  }
  async function $o() {
    const O = [],
      H = [];
    for (const K of e.value) {
      const oe = String(K?.id || "").trim();
      if (!oe || !K.enabled || !Zn(K)) {
        k.delete(oe);
        continue;
      }
      const pe = bl(K),
        le = k.get(oe) === !0;
      pe && !le && O.push(K), !pe && le && H.push(K), k.set(oe, pe), Si(K) || (X(oe), pr.delete(oe));
    }
    H.length && Ve({
      immediate: !0
    }), O.length && Fe({
      cmd: "schedule_blackout_start",
      tasks: O
    }), H.length && Fe({
      cmd: "schedule_blackout_end",
      tasks: H
    }), kr();
  }
  function Se(O) {
    const H = String(O || "").trim();
    if (!H) return;
    const K = e.value.find(oe => oe.id === H);
    Si(K) && Ve({
      immediate: !0
    });
  }
  function Ue() {
    h == null && (h = setInterval(() => {
      Et().catch(O => console.warn("[sxjkListen] monitor tick", O));
    }, Gb), R(), console.info(`[sxjkListen] 监听调度已启动，扫描间隔 ${Math.round(Gb / 1e3)}s`));
  }
  function Qe() {
    h != null && (clearInterval(h), h = null), I();
  }
  async function Et() {
    if (!m) {
      m = !0;
      try {
        if (!Ne().length || w || b != null) return;
        Ve({
          immediate: !0
        });
      } finally {
        m = !1;
      }
    }
  }
  function St(O, H, {
    fullReset: K = !1
  } = {}) {
    const oe = new Map((O || []).map(le => [le.id, le])),
      pe = new Map((H || []).map(le => [le.id, le]));
    for (const le of oe.keys()) pe.has(le) || (X(le), pr.delete(le), le && typeof window.api?.sxjkDeleteListingSnapshot == "function" && window.api.sxjkDeleteListingSnapshot({
      kind: "task",
      id: le
    }));
    for (const le of H || []) {
      const Pe = le?.id;
      if (Pe) {
        if (!le?.enabled || !Si(le)) {
          X(Pe), pr.delete(Pe);
          continue;
        }
        pr.set(Pe, Hr(le));
      }
    }
    E(H), Ve({
      immediate: K || g.size === 0
    }), Ue(), kr();
  }
  async function ir(O) {
    const {
      task: H,
      pollShouldStop: K,
      silentError: oe,
      pollStartedAtIso: pe,
      xianyuMode: le,
      pollAccountId: Pe,
      pollCookieAccountId: ze,
      ck: ge,
      suppressTaskErrorPatch: be = !1
    } = O;
    let ie = H,
      Me = Pe,
      at = ge;
    const Nt = "",
      dt = ni(ie);
    if (K()) return;
    const $t = Mb(ie);
    zj("本机搜索 请求前", ie, {
      模式: "账号",
      数据总量: $t.numFound ?? "未知(首次)",
      实际随机上界: $t.effectiveMaxPage ?? "未知(首次将查第1页)",
      有数据最高页: $t.highestPageWithData ?? "—",
      空页起始页: $t.emptyFromPage ?? "—"
    });
    const vr = !0,
      [lr, Yt] = await Promise.all([F0(), T0()]),
      Qt = fb().sellerKeys;
    let ft;
    try {
      ft = await kf(() => wf({
        task: ie,
        ck: at,
        pollListenMeta: {
          mode: le,
          pollAccountId: Me,
          listenIds: dt
        },
        sellerBlacklistIds: Qt,
        silentError: oe
      }));
    } catch (gt) {
      const lt = GC(gt);
      De(lt, oe);
      const Kt = _f(ie, Me);
      return yf(lt) && ne(ie, lt, {
        xianyuMode: le,
        pollAccountId: Kt || Me,
        reason: Dc(lt) ? "not_logged_in" : "token_expired"
      }), await wt({
        taskId: ie.id,
        keyword: ie.keyword || "",
        pollAccountId: Kt || Me,
        pollProxyHostPort: Nt,
        success: !1,
        error: `闲鱼：${lt}`,
        at: pe
      }), await Ot(ie, lt, oe, Kt), be || P(ie.id, {
        runAt: pe,
        error: `闲鱼：${lt}`
      }), {
        error: lt,
        code: "",
        items: [],
        rawItemCount: 0,
        filterStats: {}
      };
    }
    if (ft?.skipped) {
      oe || yr(String(ft.error || "本轮已检查过，请稍后再试。"));
      return;
    }
    if (!ft?.ok) {
      const gt = String(ft?.error || "检查失败").trim(),
        lt = _f(ie, Me, ft?.data?.pollAccountId);
      De(gt, oe, !1, ft?.code === "RGV587");
      let Kt = yf(gt);
      if (Kt && le === "guest") try {
        const zt = await Lj(),
          It = String(zt?.cookieHeader || zt?.cookie || "").trim();
        if (zt?.ok && It) {
          await eo(It, String(zt.updatedAt || "").trim() || new Date().toISOString());
          const jr = String(ie.id || ""),
            co = e.value.findIndex(Ur => String(Ur.id) === jr);
          if (co >= 0 && (ie = e.value[co]), at = {
            ok: !0,
            cookie: It
          }, ft = await kf(() => wf({
            task: ie,
            ck: at,
            pollListenMeta: {
              mode: le,
              pollAccountId: Me,
              listenIds: dt
            },
            sellerBlacklistIds: Qt,
            silentError: oe
          })), ft?.ok) Kt = !1;else {
            const Ur = String(ft?.error || gt).trim();
            ft = {
              ...ft,
              error: Ur,
              ok: !1
            };
          }
        }
      } catch (zt) {
        console.warn("[sxjkListen] 游客令牌过期后续期失败", zt);
      }
      if (!ft?.ok && Kt && le === "account" && String(Me || lt || "").trim()) {
        const zt = String(lt || Me || "").trim();
        try {
          const It = await Wf(zt, {
              beforeCookie: at?.cookie
            }),
            jr = String(It?.cookie || "").trim();
          if (It?.ok && jr) {
            if (at = {
              ok: !0,
              cookie: jr
            }, ft = await kf(() => wf({
              task: ie,
              ck: at,
              pollListenMeta: {
                mode: le,
                pollAccountId: zt,
                listenIds: dt
              },
              sellerBlacklistIds: Qt,
              silentError: oe
            })), ft?.ok) {
              Kt = !1;
              try {
                typeof window.api?.updateAccount == "function" && (await window.api.updateAccount({
                  id: zt,
                  sessionValid: !0,
                  loginCheckUpdatedAt: new Date().toISOString()
                }));
              } catch {}
              console.info("[sxjkListen] 账号令牌过期已恢复并重试成功", zt, It.source || "");
            } else {
              const co = String(ft?.error || gt).trim();
              ft = {
                ...ft,
                error: co,
                ok: !1
              }, console.warn("[sxjkListen] 账号令牌恢复后重试仍失败", zt, co.slice(0, 160));
            }
          } else console.warn("[sxjkListen] 账号令牌过期恢复失败", zt, String(It?.error || "").slice(0, 120));
        } catch (It) {
          console.warn("[sxjkListen] 账号令牌过期后恢复异常", It);
        }
      }
      if (!ft?.ok) {
        const zt = String(ft?.error || gt).trim();
        Kt = yf(zt);
        let It = !1;
        Kt ? It = !$j(ie.id, le, ze) : zb(ie.id, le, ze), await wt({
          taskId: ie.id,
          keyword: ie.keyword || "",
          pollAccountId: lt || Me,
          pollProxyHostPort: Nt,
          success: !1,
          error: `闲鱼：${zt}`,
          at: pe
        }), It || (await pt({
          taskId: ie.id,
          keyword: ie.keyword || "",
          itemCount: 0,
          success: !1,
          error: `闲鱼：${zt}`,
          items: [],
          pollAccountId: lt || Me,
          pollProxyHostPort: Nt
        }));
        let jr = null;
        return Kt && (jr = await nr(ie, zt, lt)), It || (Kt && le === "account" && !oe && !jr && yr(`登录或令牌失效，搜索失败并已记入日志。正在尝试自动刷新登录，也可到账号管理重新登录。（${zt}）`), Kt && !jr && ne(ie, zt, {
          xianyuMode: le,
          pollAccountId: lt || Me,
          reason: Dc(zt) ? "not_logged_in" : "token_expired"
        })), await Ot(ie, zt, oe, lt), be || P(ie.id, {
          runAt: pe,
          error: `闲鱼：${zt}`
        }), {
          error: zt,
          code: ft?.code || "",
          items: [],
          rawItemCount: 0,
          filterStats: {}
        };
      }
    }
    const Ge = ft.data || {};
    if (zb(ie.id, le, ze), String(Ge.pollAccountId || "").trim() && (Me = String(Ge.pollAccountId).trim()), Ge.nextPollAccountRotateIndex != null) {
      const gt = String(ie.id || ""),
        lt = e.value.findIndex(Kt => String(Kt.id) === gt);
      lt >= 0 && (e.value[lt] = {
        ...e.value[lt],
        poll_account_rotate_index: Ge.nextPollAccountRotateIndex
      }, ie = e.value[lt]);
    }
    Dj(ie, Ge);
    const Ze = Mb(ie),
      Ht = new Date().toISOString(),
      Rt = String(ie.id || "");
    P(Rt, {
      runAt: Ht,
      error: ""
    });
    const bt = e.value.findIndex(gt => String(gt.id) === Rt);
    bt >= 0 && (ie = e.value[bt]);
    const ut = Array.isArray(Ge.normalizedItems) ? Ge.normalizedItems : Array.isArray(Ge.items) ? Ge.items : [],
      cr = Array.isArray(Ge?.toNotify) ? Ge.toNotify : Array.isArray(Ge?.to_notify) ? Ge.to_notify : [],
      Er = cr.length > 0 ? {
        items: zH(cr, ie, Qt, {
          shouldFilterPushed: vr,
          pushedSet: r.value,
          extraSellerExcludeRaw: od()
        }),
        stats: {
          skippedAlreadyPushed: 0,
          removed: {},
          latestMinutesRemoved: 0
        }
      } : Vj(ie, ut, {
        shouldFilterPushed: vr,
        pushedSet: r.value,
        sellerBlacklistIds: Qt
      });
    let ht = Er.items;
    const Ke = Er.stats || {},
      Wt = Ke.removed && typeof Ke.removed == "object" ? Ke.removed : {},
      jt = Math.max(0, Number(Ke.skippedAlreadyPushed) || 0),
      ar = Ge.rawItemCount != null && Number.isFinite(Number(Ge.rawItemCount)) ? Number(Ge.rawItemCount) : ut.length,
      wo = Ge.searchPageNumber != null && Number.isFinite(Number(Ge.searchPageNumber)) ? Number(Ge.searchPageNumber) : void 0,
      So = Ge.searchNumFound != null && Number.isFinite(Number(Ge.searchNumFound)) ? Math.max(0, Math.floor(Number(Ge.searchNumFound))) : null,
      Wn = {
        rawItemCount: ar,
        // 排查用：这一页最新那条多久前发布、排最前的 3 个商品（看每轮是不是同一批）
        newestPublishMinutes: (() => {
          const gt = ut.map(lt => SH(lt)).filter(lt => lt != null);
          return gt.length ? Math.max(0, Math.round((Date.now() - Math.max(...gt)) / 6e4)) : null;
        })(),
        topItemIds: ut.slice(0, 3).map(gt => String(gt?.itemId || "").trim()).filter(Boolean),
        searchNumFound: Ze.numFound ?? So ?? null,
        searchPageNumber: wo,
        effectiveMaxPage: Ze.effectiveMaxPage ?? null,
        filterRemoved: hj({
          latestMinutesRemoved: Math.max(0, Number(Ke.latestMinutesRemoved) || 0),
          globalPriceRemoved: Math.max(0, Number(Wt.globalPrice) || 0),
          matchRemoved: Math.max(0, Number(Wt.matchInclude) || 0),
          matchSubKeywordPriceRemoved: Math.max(0, Number(Wt.matchSubKeywordPrice) || 0),
          excludeRemoved: Math.max(0, Number(Wt.excludeTitle) || 0),
          sellerRemoved: Math.max(0, Number(Wt.excludeSeller) || 0),
          blacklistRemoved: Math.max(0, Number(Wt.blacklist) || 0)
        }),
        passedCount: ht.length,
        skippedAlreadyPushedCount: jt
      },
      Vo = (gt, {
        dingtalkSkipped: lt = !1,
        dingtalkError: Kt = ""
      } = {}) => pj({
        ...Wn,
        notifyCount: gt,
        dingtalkSkipped: lt,
        dingtalkError: Kt
      });
    Cf({
      说明: "本机算签+搜索闲鱼；过滤与钉钉推送在渲染进程/本机 IPC。",
      阶段: "轮询差分",
      任务ID: String(ie?.id || ""),
      关键词: String(ie?.keyword || "").slice(0, 80),
      接口原始条数: ar,
      同页去重后条数: Ke.afterPageDedupeCount ?? ut.length,
      已推送去重后条数: (Ke.afterPageDedupeCount ?? ut.length) - jt,
      条件过滤后条数: ht.length,
      日志里已存在条数: jt,
      待发钉钉条数: ht.length,
      商家抽样: ht.slice(0, 5).map(gt => String(gt?.seller || gt?.shopName || gt?.nick || "").trim() || "空").join("、"),
      搜索页码: wo,
      条件过滤汇总: Gj({
        globalPriceRemoved: Wt.globalPrice,
        matchRemoved: Wt.matchInclude,
        matchSubKeywordPriceRemoved: Wt.matchSubKeywordPrice,
        excludeRemoved: Wt.excludeTitle,
        sellerRemoved: Wt.excludeSeller,
        blacklistRemoved: Wt.blacklist
      })
    });
    let sn = !1;
    if (ht.length) {
      let gt = [];
      const lt = String(ie.miaopai_account_id || "").trim();
      if (ed(ie.miaopai_enabled) && lt && Sd()) {
        const Kt = [...new Set(ht.map(It => String(It?.itemId || "").trim()).filter(Boolean))],
          zt = new Map(ht.map(It => [String(It?.itemId || "").trim(), It]));
        if (Kt.length) {
          sn = !0;
          try {
            for (let It = 0; It < Kt.length; It += Rb) {
              const jr = Kt.slice(It, It + Rb),
                co = await Promise.all(jr.map(Ur => {
                  const hi = zt.get(String(Ur).trim()) || {};
                  return xj(lt, Ur, hi, ie);
                }));
              gt.push(...co.flat());
            }
            gt.some(It => It.ok) && vj(), gt.length && (Nc(gt), ol(ie, gt, {
              kind: "listen",
              keyword: ie.keyword || "",
              accountId: lt
            }));
          } catch (It) {
            const jr = xt(It?.msg || It?.message || It);
            for (const co of Kt) {
              const Ur = zt.get(String(co).trim()) || {},
                hi = ta(Ur);
              nt({
                ok: !1,
                error: jr.slice(0, 2e3),
                keyword: ie.keyword || "",
                taskId: ie.id,
                itemId: String(co),
                title: Ur.title,
                price: Ur.price,
                city: Ur.city,
                pic: hi[0] || String(Ur?.pic || "").trim(),
                accountId: lt
              }), gt.push({
                itemId: String(co),
                ok: !1,
                title: String(Ur.title || "").trim(),
                price: String(Ur.price || "").trim(),
                orderId: "",
                error: jr.slice(0, 240),
                accountId: lt
              });
            }
            ol(ie, gt, {
              kind: "listen",
              keyword: ie.keyword || "",
              accountId: lt
            }), Nc(gt);
          }
        }
      }
    }
    sn && (await Bs(200));
    const Bn = [...ht].reverse();
    let Ir = 0,
      Fo = "",
      qo = !1,
      Zt = Js(Bn),
      Go = "",
      $n = "",
      gs = !1,
      pi = String(at?.cookie || ge?.cookie || "").trim();
    if (ht.length > 0 && le === "account") {
      Go = Nj(ie, Me, dt);
      let gt = ge,
        lt = !0;
      if (String(Go) !== String(Me)) try {
        const zt = await window.api.getXianyuMtopCookieForTask({
          mode: "account",
          accountId: Go
        });
        zt?.ok && String(zt.cookie || "").trim() ? gt = zt : (lt = !1, gt = {
          cookie: ""
        });
      } catch {
        lt = !1, gt = {
          cookie: ""
        };
      }
      $n = String(gt?.cookie || "").trim(), pi = lt ? $n : String(at?.cookie || ge?.cookie || "").trim();
      const Kt = lt ? Go : Me;
      gs = lt && Ud(ie) && !!String(Go || "").trim() && Wd(ie.greeting_template_ids).length > 0 && !!$n, pi && (Zt = Js(await N0(Zt, pi, {
        skipPcSellerFetch: !0,
        accountId: Kt
      })));
    }
    const Pr = PH(Zt, ie, {
      extraSellerExcludeRaw: od()
    });
    if (Pr.removed > 0) {
      const gt = new Set(Pr.items.map(lt => String(lt?.itemId || "").trim()).filter(Boolean));
      ht = ht.filter(lt => gt.has(String(lt?.itemId || "").trim())), Zt = Pr.items, Cf({
        说明: "推送前商家名称过滤",
        任务ID: String(ie?.id || ""),
        剔除条数: Pr.removed,
        排除词: Pr.excludeSellerList.slice(0, 12).join("|")
      });
    }
    const pa = Jc(ie, Me, dt),
      Jt = z0(ie, Me, dt),
      so = Ka(ie, Me, dt);
    if (ht.length && Mo(ie?.dingtalk_push_enabled)) {
      const gt = await Sa(ie);
      if (!gt.length) qo = !0;else {
        const lt = Math.floor(Number(ro().userInfo?.id)),
          Kt = String(pi || at?.cookie || ge?.cookie || "").trim();
        let zt;
        Kt && Zt.length && (zt = await DC(Zt, Kt));
        const It = Ga({
            apiBase: Zo(),
            uid: lt,
            taskId: ie.id,
            task: ie,
            lockAccountId: Zc(ie, Me),
            pollAccountId: Me,
            items: Zt,
            greetingEnabled: pa,
            greetingAccountId: so,
            greetingTemplateIds: Jt?.greetingTemplateIds || []
          }),
          jr = gf({
            apiBase: Zo(),
            uid: lt,
            taskId: ie.id
          }),
          co = {
            isMiaopai: !1,
            dingtalkPushFields: lr.fields,
            displayMode: lr.displayMode,
            strongChatBridgeUrls: zt || It.strongChatBridgeUrls,
            lockOrderQuickUrls: It.lockOrderQuickUrls,
            blacklistQuickAddUrls: It.blacklistQuickAddUrls,
            ...(jr?.startUrl || jr?.pauseUrl ? {
              listenTaskQuickCmdUrls: jr
            } : {}),
            ...(Qi(It.greetingQuickSendUrls) ? {
              greetingQuickSendUrls: It.greetingQuickSendUrls
            } : Jt ? {
              greetingUrlBuild: Jt
            } : {})
          },
          Ur = Zt.filter(Tr => String(Tr?.seller || Tr?.sellerNick || Tr?.shopName || Tr?.nick || "").trim()).length;
        Cf({
          说明: "钉钉发送前卖家昵称自检",
          任务ID: String(ie?.id || ""),
          待发钉钉条数: Zt.length,
          待发钉钉有昵称: `${Ur}/${Zt.length}`,
          商家抽样: Zt.slice(0, 5).map(Tr => String(Tr?.seller || Tr?.shopName || Tr?.nick || "").trim() || "空").join("、")
        }), Zt.length > 0 && Ur === 0 && console.warn("[sxjkListen] 待发钉钉均无卖家昵称（搜索归一化或推送前字段丢失，非展示层单独问题）", {
          taskId: ie?.id,
          count: Zt.length
        });
        const hi = [];
        let Zd = !0,
          ms = "";
        if (Zt.length <= Vb) for (let Tr = 0; Tr < Zt.length; Tr++) {
          Tr > 0 && (await Bs(Ns));
          const Jd = Zt[Tr],
            Rn = await Ea([Jd], "", {
              ...co,
              forceActionCard: !0
            }, gt);
          Rn?.sentItems?.length && hi.push(...Rn.sentItems), Rn?.ok || (Zd = !1, ms = Rn?.error || ms || "发送失败");
        } else for (let Tr = 0; Tr < Zt.length; Tr += Yt) {
          const Jd = Zt.slice(Tr, Tr + Yt),
            Rn = await Ea(Jd, "", {
              ...co,
              forceMarkdown: !0
            }, gt);
          Rn?.sentItems?.length && hi.push(...Rn.sentItems), Rn?.ok || (Zd = !1, ms = Rn?.error || ms || "发送失败"), Tr + Yt < Zt.length && (await Bs(Ns));
        }
        Ir = hi.length, Fo = Zd ? "" : ms;
      }
    }
    if (ht.length) if (qo) await pt({
      taskId: ie.id,
      keyword: ie.keyword || "",
      itemCount: ht.length,
      success: !0,
      error: "",
      items: Zt,
      dingtalkSkipped: !0,
      pollAccountId: Me,
      pollProxyHostPort: Nt,
      filterSummary: Vo(0, {
        dingtalkSkipped: !0
      })
    });else {
      const gt = Ir >= ht.length && !Fo,
        lt = ht.map(Kt => String(Kt?.itemId || "").trim()).filter(Boolean);
      lt.length && ce(lt), await pt({
        taskId: ie.id,
        keyword: ie.keyword || "",
        itemCount: ht.length,
        success: gt,
        error: gt ? "" : Fo || (Ir === 0 ? "钉钉未发送成功" : `仅成功 ${Ir}/${ht.length} 条`),
        items: Zt,
        dingtalkSkipped: !1,
        pollAccountId: Me,
        pollProxyHostPort: Nt,
        filterSummary: Vo(Ir, {
          dingtalkSkipped: !1,
          dingtalkError: gt ? "" : Fo
        })
      });
    }
    gs && zh(ie) && String(Go || "").trim() && Array.isArray(ie.greeting_template_ids) && ie.greeting_template_ids.length > 0 && Oh({
      task: ie,
      items: Zt?.length ? Zt : ht,
      accountId: String(Go || "").trim(),
      templateIds: ie.greeting_template_ids,
      logTag: "sxjkListen",
      clientMtopCookie: $n
    });
    let Ko = 0,
      lo = !1,
      ln = "";
    ht.length > 0 && (qo ? lo = !0 : (Ko = Ir, (Fo || Ir < ht.length) && (ln = Fo))), await wt({
      taskId: ie.id,
      keyword: ie.keyword || "",
      pollAccountId: Me,
      pollProxyHostPort: Nt,
      success: !0,
      filterSummary: Vo(Ko, {
        dingtalkSkipped: lo,
        dingtalkError: ln
      }),
      at: pe
    });
    const Qd = qo ? 0 : ht.length - Ir,
      QC = ht.length > 0 && !qo && (!!Fo || Qd > 0);
    return {
      ...Ge,
      newItems: ht,
      pageFetched: ar,
      _dingNotify: {
        newTotal: ht.length,
        sent: Ir,
        skippedAlreadyPushed: jt,
        failed: QC,
        unsentAfterNotify: Qd,
        error: Fo,
        dingPushSkipped: qo && ht.length > 0
      }
    };
  }
  async function hr(O, {
    silentError: H = !0,
    allowStartWhilePaused: K = !1,
    pollStartedAt: oe,
    forcedPollAccountId: pe = ""
  } = {}) {
    const le = String(O?.id || "").trim();
    if (!le) return;
    if (Xn.has(le)) {
      H || yr("该任务上一轮检查还没结束，请稍后再试。");
      return;
    }
    Xn.add(le);
    const Pe = Number.isFinite(Number(oe)) ? Number(oe) : Date.now();
    $s.set(le, Pe);
    const ze = new Date(Pe).toISOString();
    try {
      const ge = () => e.value.find(Qt => Qt.id === le) || null;
      let be = ge();
      if (!be || !K && !be.enabled) return;
      const ie = !be.enabled;
      if (K && ie) {
        const Qt = await TC(be, ee());
        if (!Qt.ok) {
          H || yr(String(Qt.message || "同时运行已达上限"));
          return;
        }
      }
      const Me = () => (be = ge(), be ? be.enabled ? !1 : !(K && ie) : !0);
      let at = "account",
        Nt = "",
        dt = "",
        $t = {
          ok: !1,
          cookie: ""
        };
      const vr = await $e(),
        lr = H0(vr, pe);
      if (!lr.length) {
        const Qt = "请先在账号管理登录闲鱼账号后再运行监听";
        H ? console.warn("[sxjkListen] 本轮跳过：无可用搜索账号", be.id) : yr(Qt), await wt({
          taskId: be.id,
          keyword: be.keyword || "",
          pollAccountId: "",
          pollProxyHostPort: "",
          success: !1,
          error: Qt,
          at: ze
        }), P(le, {
          runAt: ze,
          error: Qt
        });
        return;
      }
      let Yt = null;
      for (let Qt = 0; Qt < lr.length; Qt++) {
        const ft = lr[Qt],
          Ge = Qt >= lr.length - 1;
        if (Nt = ft, dt = ft, $t = await window.api.getXianyuMtopCookieForTask({
          mode: "account",
          accountId: ft,
          guestCookieHeader: "",
          fresh: !0
        }), !$t?.ok || !String($t.cookie || "").trim()) {
          const bt = String($t?.msg || "").trim();
          let ut = bt;
          if ((!bt || /嵌入页|登录凭证|缺少可用|所有监听账号/.test(bt)) && (ut = bt && !/嵌入页/.test(bt) ? bt : "当前没有可用的闲鱼账号，请到账号管理完成登录"), za(ft, ut, "no_cookie"), Yt = {
            error: ut,
            code: ""
          }, !Ge) continue;
          H || yr(ut), await wt({
            taskId: be.id,
            keyword: be.keyword || "",
            pollAccountId: ft,
            pollProxyHostPort: "",
            success: !1,
            error: ut,
            at: ze
          }), P(le, {
            runAt: ze,
            error: ut
          });
          return;
        }
        if (Me()) return;
        const Ze = await ir({
          task: be,
          pollShouldStop: Me,
          silentError: H,
          allowStartWhilePaused: K,
          pollStartedAtIso: ze,
          xianyuMode: at,
          pollAccountId: ft,
          pollCookieAccountId: ft,
          ck: $t,
          suppressTaskErrorPatch: !Ge
        });
        if (Ze === void 0) return;
        if (!Ze?.error) return Ze;
        const Ht = String(Ze.error || "").trim(),
          Rt = String(Ze.code || "").trim();
        if (Yt = Ze, !Ge && CC(Ht, Rt)) {
          const bt = Da(Ht) || Rt === "RGV587" ? "rgv" : "token";
          za(ft, Ht, bt), uc(Ht) && Ut(ft, Ht, be, {
            silentError: H,
            markCooldown: !1
          }), console.warn("[sxjkListen] 账号轮询失败，换下一个号重试", be.id, ft, Ht.slice(0, 120));
          continue;
        }
        return Ze;
      }
      return Yt?.error && P(le, {
        runAt: ze,
        error: `闲鱼：${Yt.error}`
      }), Yt || void 0;
    } finally {
      Xn.delete(le), $s.delete(le);
    }
  }
  async function Ct() {
    try {
      const O = await window.api?.getSxjkPushLogItemIds?.();
      t.value = O?.ok && Array.isArray(O.ids) ? O.ids : [];
    } catch (O) {
      t.value = [], console.error(O);
    }
    o();
  }
  async function er() {
    n.value = !0;
    try {
      const O = tm() ? await Yx() : await window.api.getSxjkListenTasks();
      if (!O?.ok) return e.value = [], wa(O?.error || (tm() ? "读取云端任务失败" : "读取本地任务失败")), !1;
      const H = e.value || [];
      e.value = (O.tasks || []).map(oe => WS(oe)), await ad().ensureLoaded({
        tasks: e.value
      });
      const K = H.length === 0 || g.size === 0;
      return St(H, e.value, {
        fullReset: K
      }), !0;
    } catch (O) {
      return e.value = [], console.error(O), !1;
    } finally {
      n.value = !1;
    }
  }
  async function _r() {
    await Ct(), (await er()) && (d = !0, pC());
  }
  async function ao(O = {}) {
    const H = O?.force === !0;
    for (;;) {
      if (d && !H) return;
      if (u) {
        const K = u;
        if (!H || p) return K;
        await K;
        continue;
      }
      return d && !H ? void 0 : (p = H, u = _r().finally(() => {
        u = null, p = !1;
      }), u);
    }
  }
  function Ro() {
    d = !1, u = null, p = !1, Qe(), io(), Ae(), pr.clear(), Xn.clear(), $s.clear(), e.value = [], B.value = [], W.value = [];
  }
  async function To(O) {
    const H = e.value || [];
    return (await gr(O))?.ok ? (St(H, e.value, {
      fullReset: !1
    }), !0) : !1;
  }
  async function Ar(O) {
    const H = String(O?.id || "").trim();
    if (!H) return {
      ok: !1,
      message: "无效任务"
    };
    const K = e.value.find(Pe => Pe.id === H),
      oe = K ? {
        ...K,
        ...O
      } : {
        ...O
      },
      pe = e.value || [],
      le = K ? pe.map(Pe => Pe.id === H ? oe : Pe) : [...pe, oe];
    e.value = le;
    {
      const Pe = await im(oe);
      return Pe?.ok ? {
        ok: !0
      } : (e.value = pe, {
        ok: !1,
        message: Pe?.error || "保存失败"
      });
    }
  }
  async function eo(O, H) {
    const K = String(O || "").trim();
    if (!K) return !1;
    const oe = String(H || "").trim() || new Date().toISOString();
    let pe = !1;
    const le = (e.value || []).map(Pe => String(Pe?.xianyu_mode || "").trim() === "account" || String(Pe?.guest_cookie_header || "").trim() === K && String(Pe?.guest_cookie_updated_at || "") === oe ? Pe : (pe = !0, {
      ...Pe,
      guest_cookie_header: K,
      guest_cookie_updated_at: oe
    }));
    return pe ? To(le) : !0;
  }
  function ee(O = e.value) {
    const H = V0();
    return {
      listenTasks: O,
      shopMonitors: H.shopMonitors
    };
  }
  async function J(O, H, K = {}) {
    const oe = String(O || "").trim();
    if (!oe) return {
      ok: !1,
      message: "无效任务"
    };
    const pe = e.value.find(be => be.id === oe);
    if (!pe || !!pe.enabled == !!H) return {
      ok: !0
    };
    if (H) {
      const be = await $e(),
        ie = bb(pe, e.value, {
          globalUsableAccountIds: be,
          ...K
        });
      if (!ie.ok) {
        const Me = String(ie.message || "无法开启任务");
        return yr(Me), {
          ok: !1,
          message: Me
        };
      }
      {
        const Me = await U0({
          delta: 1,
          ...ee()
        });
        if (!Me.ok) {
          const at = String(Me.message || "无法开启任务");
          return yr(at), {
            ok: !1,
            message: at,
            bizCode: Me.bizCode
          };
        }
      }
    }
    const le = e.value || [],
      Pe = e.value.map(be => be.id === oe ? {
        ...be,
        enabled: !!H
      } : be);
    if (e.value = Pe, St(le, e.value, {
      fullReset: !1
    }), H) {
      const be = Pe.find(ie => ie.id === oe);
      Si(be) && Se(oe);
    } else X(oe);
    const ze = () => {
      e.value = le, St(Pe, le, {
        fullReset: !1
      }), H && X(oe);
    };
    let ge;
    return ge = await am(oe, H), ge?.ok ? (Fe({
      cmd: H ? "start" : "pause",
      taskId: oe
    }), {
      ok: !0
    }) : (ze(), yr(String(ge.message || "保存失败")), {
      ok: !1,
      message: ge.message || "保存失败",
      bizCode: ge.bizCode
    });
  }
  async function te(O, H) {
    const K = String(O || "").trim();
    if (!K) return;
    const oe = e.value.find(pe => pe.id === K);
    !oe || Mo(oe.dingtalk_push_enabled) === !!H || (await Ar({
      id: K,
      dingtalk_push_enabled: !!H
    }));
  }
  async function de(O, H) {
    const K = String(O || "").trim();
    if (!K) return;
    const oe = e.value.find(pe => pe.id === K);
    !oe || oe.filter_pushed_enabled !== !1 == !!H || (await Ar({
      id: K,
      filter_pushed_enabled: !!H
    }));
  }
  async function T(O, H) {
    const K = String(O || "").trim();
    if (!K) return;
    const oe = e.value.find(pe => pe.id === K);
    !oe || ed(oe.miaopai_enabled) === !!H || (await Ar({
      id: K,
      miaopai_enabled: !!H
    }));
  }
  async function G(O, H) {
    const K = String(O || "").trim();
    if (!K) return;
    const oe = e.value.find(Pe => Pe.id === K);
    if (!oe) return;
    const pe = oe.greeting_enabled === !0,
      le = !!H;
    if (pe !== le) {
      if (le) {
        const Pe = String(oe.xianyu_account_id || "").trim();
        if (!Pe) {
          yr("请先在任务里选择「私聊账号」，再打开打招呼（点「编辑」→ 更多信息配置）");
          return;
        }
        if (!l(Pe)) {
          if (typeof window.api?.sxjkGoofishImWarmup != "function") {
            yr("当前版本不支持私聊连接预热");
            return;
          }
          const ze = hs?.loading?.("正在连接闲鱼私聊…", {
            duration: 0
          });
          try {
            const ge = await window.api.sxjkGoofishImWarmup({
              accountId: Pe,
              openImWindowDirect: !1
            });
            if (!ge?.ok) {
              yr(String(ge?.msg || "闲鱼私聊连接失败"));
              return;
            }
            a(Pe), WC("已连上闲鱼私聊", {
              duration: 2800
            });
          } catch (ge) {
            wa(String(ge?.message || ge));
            return;
          } finally {
            try {
              ze?.destroy?.();
            } catch {}
          }
        }
      }
      await Ar({
        id: K,
        greeting_enabled: le
      });
    }
  }
  async function Q(O, H) {
    const K = new Set((O || []).filter(Boolean));
    if (!K.size) return {
      ok: !1,
      message: "请先选择任务"
    };
    const oe = E7({
      schedule_enabled: H?.schedule_enabled,
      schedule_start: H?.schedule_start,
      schedule_stop: H?.schedule_stop
    });
    if (oe.schedule_enabled && (!oe.schedule_start || !oe.schedule_stop)) return {
      ok: !1,
      message: "请填写不执行的开始与结束时间"
    };
    if (oe.schedule_enabled && oe.schedule_start && oe.schedule_stop && oe.schedule_start === oe.schedule_stop) return {
      ok: !1,
      message: "开始与结束时间不能相同"
    };
    const pe = e.value || [];
    let le = 0;
    for (const Pe of K) {
      const ze = e.value.find(ie => ie.id === Pe);
      if (!ze) continue;
      const ge = {
          ...ze,
          ...oe
        },
        be = await Ar(ge);
      if (!be?.ok) return e.value = pe, St(e.value, pe, {
        fullReset: !1
      }), {
        ok: !1,
        message: be.message || "保存失败"
      };
      le += 1;
    }
    return St(pe, e.value, {
      fullReset: !1
    }), kr(), {
      ok: !0,
      count: le
    };
  }
  async function ve(O, H, K = {}) {
    const oe = new Set((O || []).filter(Boolean));
    if (!oe.size) return 0;
    if (H) {
      const ze = await $e();
      for (const be of oe) {
        const ie = e.value.find(at => at.id === be);
        if (!ie || ie.enabled) continue;
        const Me = bb(ie, e.value, {
          globalUsableAccountIds: ze,
          ...K
        });
        if (!Me.ok) return yr(String(Me.message || "无法批量开启任务")), 0;
      }
      const ge = [...oe].filter(be => {
        const ie = e.value.find(Me => Me.id === be);
        return ie && !ie.enabled;
      }).length;
      if (ge > 0) {
        const be = await U0({
          delta: ge,
          ...ee()
        });
        if (!be.ok) return yr(String(be.message || "无法批量开启任务")), 0;
      }
    }
    let pe = 0;
    const le = e.value.map(ze => oe.has(ze.id) ? (pe += 1, {
        ...ze,
        enabled: !!H
      }) : ze),
      Pe = e.value || [];
    {
      for (const ze of oe) {
        const ge = await am(ze, H);
        if (!ge?.ok) return yr(String(ge.message || "无法批量开启任务")), 0;
      }
      e.value = le;
    }
    if (St(Pe, e.value, {
      fullReset: !1
    }), H) for (const ze of oe) {
      const ge = e.value.find(be => be.id === ze);
      Si(ge) && Se(ze);
    }
    return pe > 0 && Fe({
      cmd: H ? "start" : "pause",
      taskIds: [...oe]
    }), pe;
  }
  async function Ce(O) {
    const H = String(O || "").trim();
    if (!H) return;
    const K = e.value.filter(oe => oe.id !== H);
    {
      try {
        await YA(H);
      } catch (oe) {
        console.warn("[sxjkListen] 删除云端任务失败", oe), wa("删除任务失败");
        return;
      }
      e.value = K, X(H), hb(H), pr.delete(H);
      try {
        if (typeof window.api?.deleteSxjkPushLogsByTaskId == "function") {
          const oe = await window.api.deleteSxjkPushLogsByTaskId(H);
          oe?.ok ? (await Ct(), await Oe()) : console.warn("[sxjkListen] 删除任务后清理推送日志失败", oe?.error);
        }
      } catch (oe) {
        console.warn("[sxjkListen] 删除任务后清理推送日志失败", oe);
      }
      return;
    }
  }
  async function Oe() {
    try {
      typeof window.api?.sxjkClearListingSnapshots == "function" && (await window.api.sxjkClearListingSnapshots({
        scope: "task"
      }));
    } catch (O) {
      console.warn("[sxjkListen] clearSearchListingSnapshots", O);
    }
  }
  async function We(O) {
    const H = String(O?.taskId || "").trim();
    if (!H) return {
      ok: !1,
      error: "缺少任务"
    };
    const K = e.value.find(Ke => String(Ke?.id || "").trim() === H) || null;
    if (!K) return {
      ok: !1,
      error: "找不到对应任务，可能已删除"
    };
    const oe = await Sa(K);
    if (!oe.length) return {
      ok: !1,
      skippedNoCredentials: !0,
      error: "本任务未开启钉钉推送或未绑定机器人"
    };
    let pe = Array.isArray(O?.pushItems) ? O.pushItems : [];
    const le = new Set((Array.isArray(O?.itemIds) ? O.itemIds : []).map(Ke => String(Ke || "").trim()).filter(Boolean));
    if (le.size && (pe = pe.filter(Ke => le.has(String(Ke?.itemId || "").trim()))), !pe.length) return {
      ok: !1,
      error: "没有可推送的商品"
    };
    const Pe = pe.map(Ke => ({
        ...Ke,
        serviceLabels: Array.isArray(Ke?.serviceLabels) ? Ke.serviceLabels : [],
        serviceIcons: Array.isArray(Ke?.serviceIcons) ? Ke.serviceIcons : []
      })),
      ze = String(K?.xianyu_mode || "").trim() === "account" ? "account" : "guest";
    let ge = String(O?.pollAccountId || "").trim();
    if (ze === "account" && !ge) {
      const Ke = ni(K);
      ge = String(Ke[0] || K?.xianyu_account_id || "").trim();
    }
    const be = ze === "account" ? ge : "";
    let ie = {
      ok: !1,
      cookie: "",
      msg: ""
    };
    try {
      ie = await window.api.getXianyuMtopCookieForTask({
        mode: ze,
        accountId: be
      });
    } catch (Ke) {
      return {
        ok: !1,
        error: String(Ke?.message || Ke)
      };
    }
    if (!ie?.ok || !String(ie.cookie || "").trim()) return {
      ok: !1,
      error: String(ie?.msg || "").trim() || "无法读取闲鱼 Cookie，请检查是否已登录"
    };
    let Me;
    if (String(ie.cookie || "").trim()) {
      const Ke = [],
        Wt = new Set();
      for (const jt of Pe) {
        const ar = String(jt?.itemId || "").trim();
        !ar || Wt.has(ar) || (Wt.add(ar), Ke.push({
          itemId: ar,
          sellerKey: String(jt?.sellerBlacklistId || jt?.sellerUserId || "").trim().slice(0, 256),
          nick: String(jt?.seller || "").trim().slice(0, 120),
          avatar: String(jt?.sellerAvatar || "").trim().slice(0, 512)
        }));
      }
      if (Ke.length) {
        const jt = {};
        for (let ar = 0; ar < Ke.length; ar += Tb) {
          const wo = Ke.slice(ar, ar + Tb);
          if (!wo.length) break;
          try {
            const So = await Vx({
                client_mtop_cookie: ie.cookie,
                items: wo
              }, {
                custom: {
                  silentError: !0
                }
              }),
              Wn = So?.bridgeUrlsByItemId && typeof So.bridgeUrlsByItemId == "object" ? So.bridgeUrlsByItemId : {};
            for (const Vo of Object.keys(Wn)) {
              const sn = String(Wn[Vo] || "").trim();
              sn && (jt[Vo] = sn);
            }
          } catch {}
        }
        Object.keys(jt).length && (Me = jt);
      }
    }
    const at = Js(await N0(Pe, ie.cookie, {
      skipPcSellerFetch: !0,
      accountId: be
    }));
    let Nt;
    const dt = Zc(K, ge),
      $t = Math.floor(Number(ro().userInfo?.id));
    dt && at.length && (Nt = Y9(at, {
      accountId: dt,
      taskId: H,
      keyword: String(K?.keyword || "").trim().slice(0, 120),
      taskOrMonitor: K,
      uid: $t,
      logTag: "sxjkListen-replay"
    }));
    const vr = ni(K),
      lr = Jc(K, ge, vr),
      Yt = z0(K, ge, vr),
      Qt = Ka(K, ge, vr),
      ft = gf({
        apiBase: Zo(),
        uid: $t,
        taskId: H
      }),
      Ge = Ga({
        apiBase: Zo(),
        uid: $t,
        taskId: H,
        task: K,
        lockAccountId: dt,
        pollAccountId: ge,
        items: at,
        greetingEnabled: lr,
        greetingAccountId: Qt,
        greetingTemplateIds: Yt?.greetingTemplateIds || []
      }),
      Ze = [...at].reverse(),
      Ht = await T0(),
      Rt = await F0(),
      bt = {
        dingtalkPushFields: Rt.fields,
        displayMode: Rt.displayMode,
        strongChatBridgeUrls: Me || Ge.strongChatBridgeUrls,
        lockOrderQuickUrls: Nt || Ge.lockOrderQuickUrls,
        blacklistQuickAddUrls: Ge.blacklistQuickAddUrls,
        ...(ft?.startUrl || ft?.pauseUrl ? {
          listenTaskQuickCmdUrls: ft
        } : {}),
        ...(Qi(Ge.greetingQuickSendUrls) ? {
          greetingQuickSendUrls: Ge.greetingQuickSendUrls
        } : Yt ? {
          greetingUrlBuild: Yt
        } : {})
      };
    let ut = !0,
      cr = "";
    const Er = [];
    if (Ze.length <= Vb) for (let Ke = 0; Ke < Ze.length; Ke++) {
      Ke > 0 && (await Bs(Ns));
      const Wt = Ze[Ke],
        jt = await Ea([Wt], "", {
          isMiaopai: !1,
          forceActionCard: !0,
          ...bt
        }, oe);
      jt?.sentItems?.length && Er.push(Wt), jt?.ok || (ut = !1, cr = jt?.error || cr || "发送失败");
    } else for (let Ke = 0; Ke < Ze.length; Ke += Ht) {
      const Wt = Ze.slice(Ke, Ke + Ht),
        jt = await Ea(Wt, "", {
          isMiaopai: !1,
          forceMarkdown: !0,
          ...bt
        }, oe);
      jt?.sentItems?.length && Er.push(...jt.sentItems), jt?.ok || (ut = !1, cr = jt?.error || cr || "发送失败"), Ke + Ht < Ze.length && (await Bs(Ns));
    }
    const ht = Er.length === Ze.length && ut;
    return {
      ok: ht,
      sent: Er.length,
      total: Ze.length,
      error: ht ? "" : cr || (Er.length === 0 ? "钉钉未发送成功" : `仅成功 ${Er.length}/${Ze.length} 条`)
    };
  }
  return {
    tasks: e,
    pushedItemIds: t,
    loading: n,
    loadPushedItemIds: Ct,
    ensureBootstrapped: ao,
    resetOnAuthLogout: Ro,
    reloadTasksFromDisk: er,
    getTaskNextRunAtMs: F,
    isTaskPollInFlight: M,
    executePoll: hr,
    restartListenZipper: Ve,
    listGlobalUsableAccountIds: $e,
    saveTasksAndReschedule: To,
    upsertListenTask: Ar,
    syncGuestCookieToAllGuestTasks: eo,
    setTaskEnabled: J,
    setTaskDingtalkPushEnabled: te,
    setTaskFilterPushedEnabled: de,
    setTaskMiaopaiEnabled: T,
    setTaskGreetingEnabled: G,
    goofishImWarmupOkByAccountId: i,
    markGoofishImWarmupOk: a,
    clearGoofishImWarmupOk: s,
    hydrateGoofishImWarmupFromAccountList: c,
    isGoofishImWarmupOk: l,
    batchSetEnabled: ve,
    batchSetTaskSchedule: Q,
    isTaskScheduleOutsideWindow: k7,
    isTaskScheduleConfigured: Zn,
    formatScheduleWindowLabel: xb,
    removeTask: Ce,
    sellerBlacklistUserIds: B,
    sellerBlacklistEntries: W,
    refreshSellerBlacklistIdsCache: Y,
    invalidateSellerBlacklistCache: ue,
    applySellerBlacklistFromSocket: N,
    applyListenTaskQuickCmdFromSocket: xe,
    clearSearchListingSnapshots: Oe,
    replayPushLogDingtalk: We
  };
})
