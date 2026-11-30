import { defineStore } from 'pinia'
import { getApiBase } from '@/utils/api-base.js'
import { ref as U, toRaw as pn } from 'vue'
import { collectItemImages as ta, KEYWORD_SPLIT_RE as nC, MAX_KEYWORD_LEN as oC, MAX_KEYWORD_COUNT as Vd, MAX_KEYWORD_TOTAL as ub, normalizeSellerIdsList as W0 } from '@/utils/keywords.js'
import { truncateText as ko, normalizeErrorMsg as xt, toBoolFlagAlias as Mo, toBoolFlag as ed } from '@/utils/format.js'
import { http as it } from '@/api/client.js'
import { pickAccountMeta as xp, isAccountLoggedIn as yp, isAccountRiskCooling as o7, getAccountDisplayName as py, maskPhone as PE } from '@/utils/account.js'
import { ensureGuestCookie as x7, isGuestCookieNeedAuthError as m7, probeGuestCookie as v7, runGuestCookieAuthInAppWindow as BC, runGuestCookieAuthSilent as Uh, GUEST_NO_ACCOUNT_TIP as _a } from '@/utils/guest-auth.js'
import { deepClone as M7, syncAccountsWithMain as Lc, uuidv4 as O7 } from '@/utils/monitor.js'
import { getRequestErrorMessage as L7, getMtopRiskMessage as JW, isMtopRiskActive as mC, isAccountRiskError as Da, resolveCookieBackoffMs as za, classifyListenError as Sp } from '@/utils/error.js'
import { useSxjkClientPrefStore as ad } from '@/stores/sxjkClientPref.js'
import { getCachedSellerKeys as HH, pickSellerBlacklistId as qS } from '@/utils/seller-blacklist.js'
import { canSendDingtalkMarkdown as Fi, sendDingtalkMarkdown as On, canConfirmBuyMiaopai as Sd, confirmBuyMiaopai as mp, notifyLockOrderResult as wy, notifyListenStatus as yy } from '@/utils/notify.js'
import { getTaskListenAccountIds as ni, normalizeListenAccountIds as Fh } from '@/utils/listen.js'
import { useSxjkListenStore as Oa } from '@/stores/sxjkListen.js'
import { canEnableMore as U0 } from '@/utils/limit.js'
import { useUserStore as ro } from '@/stores/user.js'
import { getGlobalGreeting as CA } from '@/api/xySxjk.js'

// --- inlined: Tc ---
const Tc = "店铺监听";

// --- inlined: to ---
function to(e) {
  const t = String(e?.shop_display_name || "").trim(),
    r = String(e?.shop_display_nick || "").trim(),
    o = String(e?.seller_user_id || "").trim();
  return t ? `${Tc} · ${t}` : r ? `${Tc} · ${r}` : `${Tc} · ${o || "—"}`;
}

// --- inlined: Qo ---
function Qo(e, t = 120) {
  const r = String(e || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return r.length <= t ? r : `${r.slice(0, t).trimEnd()}…`;
}

// --- inlined: nj ---
function nj(e) {
  if (!e?.length) return "";
  const t = e.slice(0, 3).map(o => Qo(o.title, 40)),
    r = e.length > 3 ? ` …共${e.length}条` : "";
  return t.join("；") + r;
}

// --- inlined: Th ---
const Th = 50;

// --- inlined: ij ---
function ij(e) {
  return ta(e).slice(0, 12);
}

// --- inlined: Bb ---
const Bb = 8e3;

// --- inlined: oj ---
function oj(e) {
  let t = String(e ?? "").replace(/\r\n/g, `
`).replace(/\r/g, `
`);
  return t = t.replace(/\u00a0/g, " "), t = t.trim(), t.length <= Bb ? t : t.slice(0, Bb);
}

// --- inlined: aj ---
function aj(e) {
  const t = Array.isArray(e) ? e : [];
  return t.slice(0, Math.min(t.length, Th)).map(r => {
    const o = ij(r),
      n = Array.isArray(r.serviceLabels) ? r.serviceLabels.map(a => ko(a, 48)).filter(Boolean).slice(0, 8) : [],
      i = Array.isArray(r.serviceIcons) ? r.serviceIcons.map(a => ({
        label: String(a?.label || "").trim().slice(0, 32),
        url: String(a?.url || "").trim().slice(0, 512)
      })).filter(a => a.url).slice(0, 8) : [];
    return {
      itemId: String(r.itemId || "").trim().slice(0, 48),
      title: oj(r.title),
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

// --- inlined: kb ---
function kb(e) {
  try {
    return JSON.stringify(e ?? null);
  } catch {
    return "";
  }
}

// --- inlined: U7 ---
function U7(e, t) {
  const r = new Map((Array.isArray(e) ? e : []).map(n => [String(n?.id || ""), n])),
    o = [];
  for (const n of Array.isArray(t) ? t : []) {
    const i = String(n?.id || "").trim();
    if (!i) continue;
    const a = r.get(i);
    (!a || kb(a) !== kb(n)) && o.push(n);
  }
  return o;
}

// --- inlined: TA ---
function TA(e, t) {
  return it.post("/app/xy-sxjk/pcShopMonitors/upsert", e, t);
}

// --- inlined: _b ---
async function _b(e) {
  if (!String(e?.id || "").trim()) return {
    ok: !1,
    error: "无效监听"
  };
  try {
    return await TA(e, {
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

// --- inlined: DA ---
function DA(e, t) {
  return it.post("/app/xy-sxjk/pcShopMonitors/remove", e, t);
}

// --- inlined: W7 ---
async function W7(e) {
  return await DA({
    id: String(e || "").trim()
  }, {
    custom: {
      silentError: !0
    }
  }), {
    ok: !0
  };
}

// --- inlined: Ci ---
function Ci(e) {
  return /FAIL_SYS_TOKEN|TOKEN_EXPIRED|TOKEN_EMPTY|TOKEN_EXOIRED|令牌过期|SESSION_EXPIRED/i.test(String(e || ""));
}

// --- inlined: FC ---
function FC(e) {
  const t = String(e || "").trim();
  return t ? /FAIL_BIZ_FORBIDDEN/i.test(t) && /最大可查看页数|每页最大可查看商品数|页数超限|商品数超限/i.test(t) : !1;
}

// --- inlined: Sb ---
function Sb(e) {
  const t = String(e || "").trim();
  return FC(t) ? "闲鱼限制了店铺商品可查看的页数，无法继续往后翻页" : t || "店铺列表请求失败";
}

// --- inlined: fk ---
const fk = function (e, t) {
  return new URL(e, t).href;
};

// --- inlined: Yh ---
const Yh = {};

// --- inlined: uk ---
const uk = "modulepreload";

// --- inlined: Xt ---
const Xt = function (t, r, o) {
  let n = Promise.resolve();
  if (r && r.length > 0) {
    const a = document.getElementsByTagName("link"),
      s = document.querySelector("meta[property=csp-nonce]"),
      l = s?.nonce || s?.getAttribute("nonce");
    n = Promise.allSettled(r.map(c => {
      if (c = fk(c, o), c in Yh) return;
      Yh[c] = !0;
      const d = c.endsWith(".css"),
        u = d ? '[rel="stylesheet"]' : "";
      if (!!o) for (let f = a.length - 1; f >= 0; f--) {
        const h = a[f];
        if (h.href === c && (!d || h.rel === "stylesheet")) return;
      } else if (document.querySelector(`link[href="${c}"]${u}`)) return;
      const g = document.createElement("link");
      if (g.rel = d ? "stylesheet" : uk, d || (g.as = "script"), g.crossOrigin = "", g.href = c, l && g.setAttribute("nonce", l), document.head.appendChild(g), d) return new Promise((f, h) => {
        g.addEventListener("load", f), g.addEventListener("error", () => h(new Error(`Unable to preload CSS for ${c}`)));
      });
    }));
  }
  function i(a) {
    const s = new Event("vite:preloadError", {
      cancelable: !0
    });
    if (s.payload = a, window.dispatchEvent(s), !s.defaultPrevented) throw a;
  }
  return n.then(a => {
    for (const s of a || []) s.status === "rejected" && i(s.reason);
    return t().catch(i);
  });
};

// --- inlined: Rc ---
let Rc = !1;

// --- inlined: g7 ---
function g7() {
  return Rc;
}

// --- inlined: vb ---
const vb = Object.freeze(Object.defineProperty({
  __proto__: null,
  ensureGuestCookie: x7,
  isGuestCookieAuthOpening: g7,
  isGuestCookieNeedAuthError: m7,
  probeGuestCookie: v7,
  runGuestCookieAuthInAppWindow: BC,
  runGuestCookieAuthSilent: Uh
}, Symbol.toStringTag, {
  value: "Module"
}));

// --- inlined: N7 ---
async function N7(e = {}) {
  const t = String(e.seller_user_id || e.sellerUserId || "").trim(),
    r = String(e.client_mtop_cookie || e.cookie || "").trim(),
    o = String(e.account_id || e.accountId || "").trim(),
    n = Math.max(1, Math.floor(Number(e.pageNumber) || 1)),
    i = Math.min(50, Math.max(1, Math.floor(Number(e.pageSize) || 20)));
  if (!t) throw new Error("缺少 seller_user_id");
  if (!r) throw new Error("缺少闲鱼 Cookie");
  const a = window.api?.sxjkMtopXyhItemList;
  if (typeof a != "function") throw new Error("当前环境无法本机拉取店铺列表");
  let s;
  try {
    s = await a(M7({
      cookie: r,
      client_mtop_cookie: r,
      sellerUserId: t,
      seller_user_id: t,
      pageNumber: n,
      pageSize: i,
      needGroupInfo: !1,
      groupName: "最新",
      groupSortId: "newest",
      defaultGroup: !0
    }));
  } catch (d) {
    throw new Error(L7(d));
  }
  if (!s?.ok) {
    const d = new Error(String(s?.error || "店铺列表请求失败").trim());
    throw s?.httpStatus && (d.httpStatus = s.httpStatus), String(s?.code || "") === "RGV587" && (d.code = "RGV587"), d;
  }
  const l = String(s.client_mtop_cookie_updated || "").trim(),
    c = Array.isArray(s.items) ? s.items : [];
  return {
    items: c,
    rawItemCount: s.rawItemCount != null ? s.rawItemCount : c.length,
    httpStatus: s.httpStatus,
    pollAccountId: o,
    client_mtop_cookie_updated: l,
    signFromCache: !1
  };
}

// --- inlined: Ab ---
async function Ab({
  accountId: e,
  sellerUserId: t,
  cookie: r,
  pageNumber: o = 1,
  pageSize: n = 20,
  silentError: i = !0
}) {
  return N7({
    account_id: e,
    seller_user_id: t,
    client_mtop_cookie: r,
    pageNumber: o,
    pageSize: n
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

// --- inlined: dc ---
async function dc({
  accountId: e,
  sellerUserId: t,
  cookie: r,
  pageNumber: o = 1,
  pageSize: n = 20,
  silentError: i = !0
}) {
  const a = String(e || "").trim();
  let s = String(r || "").trim();
  const l = async () => Ab({
    accountId: a,
    sellerUserId: t,
    cookie: s,
    pageNumber: o,
    pageSize: n,
    silentError: i
  });
  try {
    const c = await l();
    if ((Array.isArray(c?.items) ? c.items.length : 0) > 0 || !a || a === "guest") return {
      listRes: c,
      cookie: s
    };
    const u = await Wf(a, {
        beforeCookie: s
      }),
      p = String(u?.cookie || "").trim();
    if (u?.ok && p) {
      s = p;
      const g = await l();
      if ((Array.isArray(g?.items) ? g.items.length : 0) > 0) return {
        listRes: g,
        cookie: s
      };
    }
    return {
      listRes: c,
      cookie: s
    };
  } catch (c) {
    const d = xt(c);
    if (!a || a === "guest" || !Ci(d)) throw c;
    try {
      const u = await Wf(a, {
          beforeCookie: s
        }),
        p = String(u?.cookie || "").trim();
      if (!u?.ok || !p) throw new Error(String(u?.error || "").trim() || "登录凭证未更新，请重新登录闲鱼账号");
      return s = p, {
        listRes: await Ab({
          accountId: a,
          sellerUserId: t,
          cookie: s,
          pageNumber: o,
          pageSize: n,
          silentError: i
        }),
        cookie: s
      };
    } catch (u) {
      throw u;
    }
  }
}

// --- inlined: Z7 ---
function Z7(e) {
  const t = {
    nick: "",
    shopName: "",
    avatar: ""
  };
  if (!e || typeof e != "object") return t;
  const r = e.data;
  if (r == null || typeof r != "object") return t;
  const o = f => {
      let h = String(f ?? "").trim().slice(0, 512);
      return h ? (h.startsWith("//") ? h = `https:${h}` : /^http:\/\//i.test(h) && (h = `https://${h.slice(7)}`), h) : "";
    },
    n = r.module && typeof r.module == "object" ? r.module : {},
    i = n.base && typeof n.base == "object" ? n.base : {},
    a = i.avatar && typeof i.avatar == "object" ? i.avatar : {},
    s = String(i.displayName || "").trim().slice(0, 120);
  s && (t.shopName = s, t.nick = s);
  const l = o(a.avatar);
  l && (t.avatar = l);
  const c = (f, h) => f == null ? "" : typeof f == "string" ? f.trim().slice(0, h) : typeof f == "number" && Number.isFinite(f) ? String(f).trim().slice(0, h) : "",
    d = [r, n, i, r.baseInfo].filter(f => f && typeof f == "object"),
    u = ["nick", "nickname", "userNick", "displayNick", "sellerNick", "nickName", "userName"],
    p = ["shopName", "shopTitle", "fishShopName", "idleShopName", "storeName", "displayShopTitle"],
    g = ["avatar", "userAvatar", "headPic", "picUrl", "userAvatarUrl", "portrait", "sellerAvatar"];
  for (const f of d) {
    if (!t.nick) for (const h of u) {
      const m = c(f[h], 120);
      if (m) {
        t.nick = m;
        break;
      }
    }
    if (!t.shopName) for (const h of p) {
      const m = c(f[h], 120);
      if (m) {
        t.shopName = m;
        break;
      }
    }
    if (!t.avatar) for (const h of g) {
      const m = o(f[h]);
      if (m) {
        t.avatar = m;
        break;
      }
    }
  }
  return t;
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

// --- inlined: Wh ---
function Wh(e) {
  const t = e?.xianyu_listen_account_ids;
  if (Array.isArray(t) && t.length) {
    const o = new Set(),
      n = [];
    for (const i of t) {
      const a = String(i || "").trim().slice(0, 64);
      !a || o.has(a) || (o.add(a), n.push(a));
    }
    if (n.sort((i, a) => i.localeCompare(a)), n.length) return n;
  }
  const r = String(e?.xianyu_account_id || "").trim().slice(0, 64);
  return r ? [r] : [];
}

// --- inlined: $b ---
const $b = new Map();

// --- inlined: J7 ---
function J7(e) {
  const t = Wh(e),
    r = String(e?.id || "").trim(),
    o = t.join(",");
  let n = r ? $b.get(r) : null;
  (!n || n.sig !== o) && (n = {
    sig: o,
    nextIdx: 0
  }, r && $b.set(r, n));
  const i = t.length;
  if (!i) return {
    pollAccountId: "",
    listenIds: t
  };
  const a = n.nextIdx % i,
    s = t[a];
  return n.nextIdx += 1, {
    pollAccountId: s,
    listenIds: t
  };
}

// --- inlined: ej ---
function ej(e) {
  const t = Wh(e);
  return t.length ? J7(e) : {
    pollAccountId: "",
    listenIds: t
  };
}

// --- inlined: Es ---
const Es = "当前没有可用的闲鱼账号，请到账号管理完成登录";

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

// --- inlined: Ya ---
const Ya = 3e3;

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

// --- inlined: ii ---
let ii = {
  sellerKeys: [],
  sellerKeyRows: [],
  loadedAt: 0
};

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

// --- inlined: a7 ---
async function a7(e) {
  const t = String(e || "").trim();
  if (!t) return "该账号";
  try {
    if (typeof window.api?.listAccounts == "function") {
      const r = await window.api.listAccounts();
      if (r?.ok && Array.isArray(r.items)) {
        const o = r.items.find(i => String(i?.id || "").trim() === t),
          n = py(o, !1);
        if (n) return n;
      }
    }
  } catch {}
  return "该账号";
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

// --- inlined: yj ---
function yj(e) {}

// --- inlined: hs ---
let hs = null;

// --- inlined: UC ---
function UC(e) {
  hs = e;
}

// --- inlined: $i ---
function $i(e) {
  return String(e?.xianyu_mode || "").trim() === "account" || Fh(e?.xianyu_listen_account_ids).length > 0 || String(e?.xianyu_account_id || "").trim().slice(0, 64) && !String(e?.guest_cookie_header || "").trim() ? "account" : "guest";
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

// --- inlined: eU ---
const eU = Object.freeze(Object.defineProperty({
  __proto__: null,
  bindSxjkListenCookieRecover: yj,
  bindSxjkListenMessage: UC,
  getTaskListenAccountIds: ni,
  normalizeListenAccountIds: Fh,
  normalizeListenTaskRow: WS,
  resolveTaskXianyuMode: $i,
  useSxjkListenStore: () => Oa()
}, Symbol.toStringTag, {
  value: "Module"
}));

// --- inlined: TC ---
async function TC(e, t = {}) {
  return e?.enabled ? {
    ok: !0
  } : U0({
    delta: 1,
    ...t
  });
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

// --- inlined: MC ---
function MC(e) {
  const t = W0(e?.miaopai_account_ids, "");
  return t.length ? t : W0([], e?.miaopai_account_id);
}

// --- inlined: Eb ---
const Eb = 10;

// --- inlined: X7 ---
function X7(e, t, r) {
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

// --- inlined: Y7 ---
async function Y7(e, t, r, o) {
  const n = (Array.isArray(e) ? e : []).map(l => String(l || "").trim()).filter(Boolean),
    i = ta(r),
    a = {
      keyword: to(o),
      taskId: String(o.id || "").slice(0, 64),
      city: r.city,
      pic: i[0] || String(r?.pic || "").trim()
    },
    s = [];
  console.warn("[sxjk-shop-miaopai] 开始秒拍", {
    itemId: t,
    title: String(r?.title || "").slice(0, 60),
    price: r?.price,
    keyword: a.keyword,
    accountIds: n
  });
  for (const l of n) try {
    console.warn("[sxjk-shop-miaopai] 请求接口", {
      itemId: t,
      accountId: l
    });
    const c = await mp({
        accountId: l,
        itemId: t,
        title: r.title,
        price: r.price,
        item: r,
        grabLog: a,
        deliverId: l === String(n[0] || "").trim() ? String(o?.miaopai_deliver_id || "").trim() : ""
      }, {
        custom: {
          silentError: !0
        }
      }),
      d = X7(c, r, l);
    console.warn("[sxjk-shop-miaopai] 接口返回", {
      itemId: t,
      accountId: l,
      multiSku: !!c?.multiSku,
      rows: d.map(u => ({
        ok: u.ok,
        error: u.error,
        orderId: u.orderId,
        price: u.price
      }))
    }), s.push(...d);
  } catch (c) {
    s.push({
      itemId: t,
      ok: !1,
      accountId: l,
      title: String(r.title || "").trim(),
      price: String(r.price || "").trim(),
      orderId: "",
      error: xt(c?.msg || c?.message || c)
    });
  }
  return s.length ? s : [{
    itemId: t,
    ok: !1,
    accountId: "",
    title: String(r.title || "").trim(),
    price: String(r.price || "").trim(),
    orderId: "",
    error: "未配置秒拍账号"
  }];
}

// --- inlined: Is ---
let Is = null;

// --- inlined: LC ---
const LC = "" + new URL("63c10bbfcb31416-CHh-TLBW.mp3", import.meta.url).href;

// --- inlined: cj ---
function cj() {
  if (!(typeof window > "u" || typeof Audio > "u")) try {
    Is || (Is = new Audio(LC), Is.preload = "auto"), Is.currentTime = 0, Is.play().catch(() => {});
  } catch {}
}

// --- inlined: Va ---
let Va = null;

// --- inlined: An ---
function An() {
  return Va;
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

// --- inlined: Ib ---
function Ib(e) {
  const t = [...new Set((Array.isArray(e) ? e : []).map(r => String(r?.accountId || "").trim()).filter(Boolean))];
  return t.length ? t.length === 1 ? t[0] : t.join("、") : "";
}

// --- inlined: tj ---
function tj(e, t) {
  const r = new Set((Array.isArray(t) ? t : []).map(o => String(o || "").trim()).filter(Boolean));
  for (const o of W0(e?.miaopai_account_ids, e?.miaopai_account_id)) r.add(o);
  return r;
}

// --- inlined: rj ---
function rj(e, t, r) {
  const o = String(e?.xianyu_account_id || "").trim().slice(0, 64),
    n = tj(e, r);
  return o && n.has(o) ? o : String(t || "").trim().slice(0, 64);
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

// --- inlined: G7 ---
function G7(e, t) {
  const r = String(t?.seller_user_id || "").trim(),
    o = String(t?.shop_display_nick || t?.shop_display_name || "").trim(),
    n = Array.isArray(e) ? e : [];
  if (!r && !o) return n;
  const i = /^\d{6,20}$/.test(r);
  return n.map(a => {
    if (!a || typeof a != "object") return a;
    const s = {
      ...a
    };
    return r && !String(s.sellerUserId || "").trim() && (s.sellerUserId = r), r && !String(s.sellerBlacklistId || "").trim() && (s.sellerBlacklistId = r), r && i && !/^\d{6,20}$/.test(String(s.sellerPlainUserId || "").trim()) && (s.sellerPlainUserId = r), o && !String(s.seller || "").trim() && (s.seller = o.slice(0, 80)), s;
  });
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

// --- inlined: Zc ---
function Zc(e, t = "") {
  const o = (Array.isArray(e?.miaopai_account_ids) ? e.miaopai_account_ids.map(a => String(a || "").trim()).filter(Boolean) : [])[0] || String(e?.miaopai_account_id || "").trim();
  if (o) return o;
  const n = ni(e);
  if (n.length) return String(n[0] || "").trim();
  const i = String(e?.xianyu_account_id || "").trim();
  return i || String(t || "").trim();
}

// --- inlined: zh ---
function zh(e) {
  return Ud(e) ? String(e.greeting_delivery_mode || "dingtalk_click").trim() === "auto" : !1;
}

// --- inlined: Ka ---
function Ka(e, t = "", r = []) {
  const o = String(e?.xianyu_account_id || "").trim().slice(0, 64);
  if (o) return o;
  const n = String(t || "").trim().slice(0, 64);
  return n || "";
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

// --- inlined: Qi ---
function Qi(e) {
  return e && typeof e == "object" && Object.keys(e).length > 0;
}

// --- inlined: sj ---
async function sj(e) {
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

// --- inlined: Q7 ---
const Q7 = 10;

// --- inlined: Pb ---
const Pb = 200;

// --- inlined: lj ---
function lj(e) {
  const t = Array.isArray(e) ? e : [];
  if (!t.length) return null;
  const r = Math.floor(Math.random() * t.length);
  return t[r] || null;
}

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

// --- inlined: Cd ---
function Cd() {
  return typeof window.api?.sendDingtalkActionCard == "function";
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

// --- inlined: xf ---
async function xf(e, t, r, o, n, i) {
  const a = vn((r ? `${r}

` : "") + dy(e, t, i));
  if (!Fi()) return {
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
  } : {
    ok: !1,
    error: String(l?.error || "发送失败")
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

// --- inlined: dj ---
async function dj(e, t, r, o) {
  const n = Array.isArray(e) ? e : [],
    i = "".trim(),
    a = !!r.isMiaopai,
    s = r?.forceMarkdown === !0,
    l = r?.forceActionCard === !0,
    c = lj(o);
  if (!c) return {
    ok: !1,
    error: "未绑定有效钉钉机器人"
  };
  let d = r?.dingtalkPushFields ? Ho(r.dingtalkPushFields) : Ho(void 0);
  if (!r?.dingtalkPushFields) try {
    const v = await window.api.getAppConfig();
    v?.ok && v.config?.dingtalkPushFields && (d = Ho(v.config.dingtalkPushFields));
  } catch {}
  const u = {
    ...(r.strongChatBridgeUrls ? {
      strongChatBridgeUrls: r.strongChatBridgeUrls
    } : {}),
    ...(r.lockOrderQuickUrls ? {
      lockOrderQuickUrls: r.lockOrderQuickUrls
    } : {}),
    miaopai: a
  };
  let p = r?.blacklistQuickAddUrls;
  if (!p) {
    const v = Math.floor(Number(ro().userInfo?.id));
    p = OC(n, {
      uid: v
    });
  }
  p && (u.blacklistQuickAddUrls = p);
  let g = r?.greetingQuickSendUrls;
  if (!Qi(g) && r?.greetingUrlBuild) {
    const v = Math.floor(Number(ro().userInfo?.id));
    g = zC(n, {
      ...r.greetingUrlBuild,
      uid: v
    });
  }
  if (g && (u.greetingQuickSendUrls = g), n.length === 1 && p) {
    const v = String(n[0]?.itemId || "").trim();
    v && p[v] && (u.blacklistQuickAddUrl = p[v]);
  }
  const f = Pl(n[0], {
      maxLen: 128,
      miaopai: a
    }),
    h = r?.displayMode ? Qx(r.displayMode) : null;
  if (n.length === 1 && !s && h !== "markdown" && h !== "link" && (l || h === "actionCard" || !h && Cd())) {
    const v = Zx(n[0], d, u);
    if (!v?.btn_json_list?.length) return xf(n, d, i, f, c, u);
    i && v.markdown && (v.markdown = `${i}

${v.markdown}`);
    const b = await vp({
      ...v,
      credentialsOverride: c
    });
    if (b?.success) return {
      ok: !0
    };
    const x = await xf(n, d, i, f, c, u);
    return x.ok ? {
      ok: !0
    } : {
      ok: !1,
      error: `互动卡片失败：${String(b?.error || "未知错误")}；Markdown 回退：${x.error || "失败"}`
    };
  }
  return xf(n, d, i, f, c, u);
}

// --- inlined: uj ---
function uj(e) {
  const t = String(e || "");
  return /body\s*大小不合法|20000bytes|message too long|request body too large/i.test(t);
}

// --- inlined: sd ---
async function sd(e, t, r, o) {
  const n = Array.isArray(e) ? e : [];
  if (!n.length) return {
    ok: !0,
    sentItems: [],
    error: ""
  };
  const i = await dj(n, t, r, o);
  if (i?.ok) return {
    ok: !0,
    sentItems: n,
    error: ""
  };
  if (n.length <= 1 || !uj(i?.error)) return {
    ok: !1,
    sentItems: [],
    error: i?.error || "发送失败"
  };
  const a = Math.floor(n.length / 2),
    s = n.slice(0, a),
    l = n.slice(a),
    c = await sd(s, t, r, o),
    d = await sd(l, "", r, o),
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

// --- inlined: zA ---
function zA(e, t) {
  return it.post("/app/xy-sxjk/pcShopMonitors/removeListingSnapshotItems", e, t);
}

// --- inlined: V7 ---
async function V7(e, t) {
  const r = String(e || "").trim(),
    o = (Array.isArray(t) ? t : []).map(n => String(n || "").trim()).filter(Boolean);
  if (!r || !o.length) return {
    ok: !1,
    error: "参数无效",
    removed: 0
  };
  try {
    const n = await zA({
      id: r,
      itemIds: o
    }, {
      custom: {
        silentError: !0
      }
    });
    return {
      ok: !0,
      removed: Number(n?.removed) || 0,
      savedAt: String(n?.savedAt || "").trim()
    };
  } catch (n) {
    return {
      ok: !1,
      error: String(n?.msg || n?.message || n),
      removed: 0
    };
  }
}

// --- inlined: RA ---
function RA(e) {
  return it.get("/app/xy-sxjk/pcShopMonitors/list", {}, e);
}

// --- inlined: j7 ---
async function j7() {
  try {
    const e = await RA({
      custom: {
        silentError: !0
      }
    });
    return {
      ok: !0,
      monitors: Array.isArray(e?.items) ? e.items : []
    };
  } catch (e) {
    const t = String(e?.msg || e?.message || e || "").trim();
    return {
      ok: !1,
      monitors: [],
      error: t || "读取云端店铺失败"
    };
  }
}

// --- inlined: K7 ---
function K7() {
  return !0;
}

export const useSxjkShopListenStore = defineStore("sxjkShopListen", () => {
  const e = U([]),
    t = U([]),
    r = U(!1);
  let o = !1,
    n = null,
    i = !1;
  const a = new Map(),
    s = new Map(),
    l = new Map(),
    c = new Map(),
    d = new Map(),
    u = new Map(),
    p = new Map();
  let g = null,
    f = null,
    h = 0,
    m = !1,
    v = 0;
  const b = 6e4,
    x = 3e4,
    w = 2,
    S = 8 * 6e4;
  function C(ee, J) {
    const te = String(ee || "").trim(),
      de = String(J || "检查失败").trim().slice(0, 200),
      T = e.value.findIndex(G => String(G.id) === te);
    T >= 0 && (e.value[T] = {
      ...e.value[T],
      last_poll_error: de,
      last_poll_error_at: new Date().toISOString()
    });
  }
  function _(ee) {
    const J = String(ee || "").trim();
    d.delete(J);
    const te = e.value.findIndex(T => String(T.id) === J);
    if (te < 0) return;
    const de = e.value[te];
    !String(de?.last_poll_error || "").trim() && !String(de?.last_poll_error_at || "").trim() || (e.value[te] = {
      ...de,
      last_poll_error: "",
      last_poll_error_at: ""
    });
  }
  async function k(ee, J, te = "") {
    const de = String(ee?.id || "").trim();
    if (!de) return;
    const T = String(J || "检查失败").trim();
    C(de, T);
    const G = (d.get(de) || 0) + 1;
    d.set(de, G), !(G !== 1 && G % 5 !== 0) && (await xe({
      monitorId: de,
      keyword: to(ee),
      itemCount: 0,
      success: !1,
      error: T.slice(0, 500),
      items: [],
      dingtalkSkipped: !0,
      pollAccountId: String(te || "").trim()
    }), ue({
      monitorId: de,
      keyword: to(ee),
      success: !1,
      error: T.slice(0, 500),
      pollAccountId: String(te || "").trim(),
      filterSummary: ""
    }));
  }
  function E(ee) {
    const J = String(ee || "").trim();
    if (!J) return;
    const te = (u.get(J) || 0) + 1;
    u.set(J, te), te === 1 && p.set(J, Date.now());
  }
  function A(ee) {
    const J = String(ee || "").trim();
    if (!J) return;
    const te = Math.max(0, (u.get(J) || 0) - 1);
    te <= 0 ? (u.delete(J), p.delete(J)) : u.set(J, te);
  }
  function P(ee) {
    return u.get(String(ee || "").trim()) || 0;
  }
  function F() {
    g == null && (g = setInterval(() => {
      const ee = Date.now();
      for (const [te, de] of u.entries()) {
        if (de <= 0) continue;
        const T = p.get(te) || 0;
        T > 0 && ee - T > S && (console.warn("[sxjkShopListen] 检查占用超时，强制解除", te, `inFlight=${de}`), u.delete(te), p.delete(te));
      }
      for (const te of e.value) {
        if (!te?.enabled) continue;
        const de = String(te.id || "").trim();
        if (!de) continue;
        const T = wt(),
          G = l.get(de);
        let Q = !1;
        if (G != null && Number.isFinite(G)) Q = ee > G + T * .5;else {
          const ve = te.last_run_at ? new Date(te.last_run_at).getTime() : 0;
          Q = !ve || ee - ve > T * w;
        }
        !c.has(de) && a.has(de);
      }
      Ot().length && !m && f == null && Be({
        immediate: !0
      });
    }, x));
  }
  function R() {
    g != null && (clearInterval(g), g = null);
  }
  function I() {
    return !!n;
  }
  function B(ee, J) {
    const te = String(ee || "").trim(),
      de = String(J || new Date().toISOString()),
      T = e.value.findIndex(G => String(G.id) === te);
    return T >= 0 && (e.value[T] = {
      ...e.value[T],
      last_run_at: de,
      lastRunAt: de
    }), de;
  }
  const W = "sxjk-shop-push-log-appended";
  async function q() {
    try {
      if (typeof window.api?.getSxjkShopPushLogItemIds == "function") {
        const ee = await window.api.getSxjkShopPushLogItemIds();
        t.value = ee?.ok && Array.isArray(ee.ids) ? ee.ids : [];
      } else t.value = [];
    } catch {
      t.value = [];
    }
  }
  function Y(ee) {
    const J = [...new Set((Array.isArray(ee) ? ee : []).map(te => String(te || "").trim()).filter(Boolean))];
    J.length && (t.value = [...new Set([...J, ...t.value])]);
  }
  async function ue(ee) {
    try {
      if (typeof window.api?.appendSxjkPollCheckLog != "function") return;
      const J = {
          taskId: String(ee.monitorId || "").trim().slice(0, 64),
          keyword: String(ee.keyword || "").trim().slice(0, 120),
          success: !!ee.success,
          error: String(ee.error || "").slice(0, 2e3),
          pollAccountId: String(ee.pollAccountId || "").trim().slice(0, 64),
          pollProxyHostPort: String(ee.pollProxyHostPort || "").trim().slice(0, 96),
          filterSummary: String(ee.filterSummary || "").trim().slice(0, 8e3),
          ...(ee.at ? {
            at: String(ee.at)
          } : {})
        },
        te = await window.api.appendSxjkPollCheckLog(JSON.parse(JSON.stringify(J)));
      if (te?.ok) try {
        window.dispatchEvent(new CustomEvent("sxjk-poll-check-log-appended", {
          detail: {
            id: te.entry?.id
          }
        }));
      } catch {}
    } catch (J) {
      console.warn("[sxjkShopListen] recordShopPollCheckLog", J);
    }
  }
  async function xe(ee) {
    try {
      if (typeof window.api?.appendSxjkShopPushLog != "function") {
        console.warn("[sxjkShopListen] appendSxjkShopPushLog 未暴露，无法写推送日志");
        return;
      }
      const J = nj(ee.items || []),
        te = aj(ee.items || []),
        de = String(ee.filterSummary || "").trim().slice(0, 8e3),
        T = {
          monitorId: String(ee.monitorId || "").trim().slice(0, 64),
          keyword: String(ee.keyword || "").trim().slice(0, 120),
          itemCount: ee.itemCount,
          success: !!ee.success,
          error: String(ee.error || "").slice(0, 2e3),
          preview: J,
          pushItems: te,
          dingtalkSkipped: !!ee.dingtalkSkipped,
          pollAccountId: String(ee.pollAccountId || "").trim().slice(0, 64),
          pollProxyHostPort: String(ee.pollProxyHostPort || "").trim().slice(0, 96),
          ...(de ? {
            filterSummary: de
          } : {})
        };
      let G;
      try {
        G = JSON.parse(JSON.stringify(T));
      } catch {
        G = T;
      }
      const Q = await window.api.appendSxjkShopPushLog(G);
      if (Q?.ok) {
        Y(te.map(ve => ve.itemId));
        try {
          window.dispatchEvent(new CustomEvent(W, {
            detail: {
              id: Q.entry?.id
            }
          }));
        } catch {}
      }
    } catch (J) {
      console.error("[sxjkShopListen] recordShopPushLog", J);
    }
  }
  async function N(ee) {
    const J = (e.value || []).map(G => pn(G)),
      te = ee !== void 0 ? ee : e.value;
    let de;
    try {
      de = JSON.parse(JSON.stringify(pn(te)));
    } catch {
      return {
        ok: !1
      };
    }
    const T = ee !== void 0 ? U7(J, de) : [];
    if (!T.length) return ee !== void 0 && (e.value = Array.isArray(de) ? de : e.value), {
      ok: !0
    };
    for (const G of T) {
      const Q = await _b(G);
      if (!Q?.ok) return Q;
    }
    return e.value = Array.isArray(de) ? de : e.value, {
      ok: !0
    };
  }
  async function V(ee) {
    const J = String(ee?.id || "").trim();
    if (!J) return {
      ok: !1,
      error: "无效监听"
    };
    const te = e.value.find(ve => String(ve.id) === J),
      de = te ? {
        ...te,
        ...ee
      } : {
        ...ee
      },
      T = e.value || [],
      G = te ? T.map(ve => String(ve.id) === J ? de : ve) : [...T, de];
    e.value = G;
    const Q = await _b(de);
    return Q?.ok ? {
      ok: !0
    } : (e.value = T, Q);
  }
  async function M(ee) {
    const J = String(ee || "").trim();
    if (!J) return {
      ok: !1,
      error: "缺少监听 id"
    };
    const te = e.value,
      de = e.value.filter(T => String(T.id) !== J);
    try {
      await W7(J), typeof window.api?.deleteSxjkShopPushLogsByMonitorId == "function" && (await window.api.deleteSxjkShopPushLogsByMonitorId(J));
    } catch (T) {
      return console.warn("[sxjkShopListen] 删除云端店铺监听失败", T), {
        ok: !1,
        error: "删除失败"
      };
    }
    return e.value = de, Gt(J), Ct(te, e.value), await q(), {
      ok: !0
    };
  }
  const X = /^\d{6,20}$/;
  function Ae(ee) {
    return /RGV587|挤爆|哎哟喂|USER_VALIDATE|FAIL_SYS_USER_VALIDATE|滑块|人机验证|风控/i.test(String(ee || ""));
  }
  function Ne(ee) {
    const J = String(ee || "").trim();
    return J ? Ci(J) ? "游客登录已过期，请点「获取游客登录」后重试" : Sb(J) || J : "拉取店铺展示信息失败";
  }
  async function $e() {
    if (typeof window.api?.getXianyuMtopCookieForTask != "function") return "";
    try {
      const ee = await window.api.getXianyuMtopCookieForTask({
        mode: "guest"
      });
      if (ee?.ok && String(ee.cookie || "").trim()) return String(ee.cookie).trim();
    } catch {}
    return "";
  }
  async function ye(ee, J) {
    const te = String(ee || "").trim(),
      de = String(J || "").trim();
    if (!(!de || de === te) && typeof window.api?.setGuestCookie == "function") try {
      await window.api.setGuestCookie({
        scope: "global",
        cookieHeader: de
      });
    } catch {}
  }
  function se(ee) {
    const J = [...ee];
    for (let te = J.length - 1; te > 0; te--) {
      const de = Math.floor(Math.random() * (te + 1));
      [J[te], J[de]] = [J[de], J[te]];
    }
    return J;
  }
  async function we() {
    if (typeof window.api?.listAccounts != "function") return [];
    try {
      const ee = await window.api.listAccounts();
      return (Array.isArray(ee?.items) ? ee.items : Array.isArray(ee) ? ee : []).filter(te => {
        const de = xp(te);
        return de && yp(de.meta);
      }).map(te => String(te.id || "").trim()).filter(Boolean);
    } catch {
      return [];
    }
  }
  async function Ve(ee) {
    const J = await we();
    if (!J.length) return [];
    const te = String(ee || "").trim();
    if (!te) return se(J);
    const de = se(J.filter(T => T !== te));
    return J.includes(te) ? [te, ...de] : se(J);
  }
  async function He(ee) {
    const J = String(ee || "").trim();
    if (!J || typeof window.api?.getXianyuMtopCookieForTask != "function") return null;
    try {
      const te = await window.api.getXianyuMtopCookieForTask({
        mode: "account",
        accountId: J
      });
      if (te?.ok && String(te.cookie || "").trim()) return {
        cookie: String(te.cookie).trim(),
        accountId: J
      };
    } catch {}
    return null;
  }
  async function De(ee) {
    const J = await $e();
    if (J) return {
      ok: !0,
      cookie: J,
      mode: "guest",
      accountId: "guest",
      error: ""
    };
    const te = await Ve(ee);
    if (!te.length) return {
      ok: !1,
      cookie: "",
      mode: "",
      accountId: "",
      error: "还没有游客登录状态，请点「获取游客登录」；或到账号管理登录账号"
    };
    for (const de of te) {
      const T = await He(de);
      if (T) return {
        ok: !0,
        cookie: T.cookie,
        mode: "account",
        accountId: T.accountId,
        error: ""
      };
    }
    return {
      ok: !1,
      cookie: "",
      mode: "",
      accountId: "",
      error: "无法读取游客或已登录账号的闲鱼 Cookie"
    };
  }
  async function qe(ee, J) {
    const te = String(ee || "").trim(),
      de = {
        ok: !1,
        sellerUserId: "",
        nick: "",
        avatar: "",
        shopName: "",
        error: "",
        fromItemLink: !0
      };
    if (!te) return {
      ...de,
      error: "缺少商品 ID"
    };
    const T = async (Ce, Oe) => {
      const We = window.api?.sxjkMtopPcItemSeller;
      if (typeof We != "function") return {
        ok: !1,
        error: "当前环境无法本机解析卖家"
      };
      const O = await We({
          itemId: te,
          accountId: Oe || void 0,
          client_mtop_cookie: Ce,
          cookie: Ce
        }),
        H = String(O?.sellerUserId || "").replace(/\D/gu, "").trim().slice(0, 24);
      if (O?.ok && X.test(H)) {
        let K = String(O?.avatar || "").trim().slice(0, 512);
        K.startsWith("//") && (K = `https:${K}`);
        const oe = String(O?.client_mtop_cookie_updated || "").trim();
        return Oe || (await ye(Ce, oe)), {
          ok: !0,
          sellerUserId: H,
          nick: String(O?.nick || "").trim().slice(0, 120),
          avatar: K,
          shopName: "",
          error: "",
          fromItemLink: !0
        };
      }
      return {
        ok: !1,
        error: String(O?.error || "").trim() || "未能从商品链接解析卖家 ID",
        client_mtop_cookie_updated: String(O?.client_mtop_cookie_updated || "").trim()
      };
    };
    let G = "",
      Q = await $e();
    if (Q) try {
      const Ce = await T(Q, "");
      if (Ce.ok) return Ce;
      if (G = Ce.error, Ci(G)) try {
        const {
            runGuestCookieAuthSilent: Oe
          } = await Xt(async () => {
            const {
              runGuestCookieAuthSilent: O
            } = await Promise.resolve().then(() => vb);
            return {
              runGuestCookieAuthSilent: O
            };
          }, void 0, import.meta.url),
          We = await Oe({
            scope: "global",
            force: !0
          });
        if (Q = String(We?.cookieHeader || We?.cookie || "").trim(), Q || (Q = await $e()), Q) {
          const O = await T(Q, "");
          if (O.ok) return O;
          G = O.error;
        }
      } catch {}
    } catch (Ce) {
      G = xt(Ce) || "商品详情请求失败";
    }
    const ve = await Ve(J);
    if (!ve.length && !Q) return {
      ...de,
      error: G ? Ne(G) : "还没有游客登录状态，请点「获取游客登录」"
    };
    if (ve.length) for (const Ce of ve) {
      const Oe = await He(Ce);
      if (Oe) try {
        const We = await T(Oe.cookie, Ce);
        if (We.ok) return We;
        if (G = We.error, !Ae(G) && !Ci(G)) break;
      } catch (We) {
        if (G = xt(We) || "商品详情请求失败", !Ae(G) && !Ci(G)) break;
      }
    }
    return {
      ...de,
      error: Ne(G || "未能从商品链接解析卖家 ID")
    };
  }
  async function ot(ee, J = {}) {
    const te = String(ee || "").trim(),
      de = String(J.cookie || "").trim(),
      T = J.mode === "account" ? "account" : "guest",
      G = String(J.accountId || "").trim(),
      Q = {
        ok: !1,
        nick: "",
        avatar: "",
        shopName: "",
        error: ""
      };
    if (!te) return {
      ...Q,
      error: "缺少卖家 ID"
    };
    if (!de) return {
      ...Q,
      error: T === "guest" ? "还没有游客登录状态，请点「获取游客登录」" : "缺少监听账号凭证"
    };
    const ve = de;
    let Ce = "",
      Oe = "",
      We = "",
      O = !1,
      H = "",
      K = null;
    try {
      const ge = await dc({
          accountId: T === "account" ? G : "guest",
          sellerUserId: te,
          cookie: ve,
          pageNumber: 1,
          pageSize: 20,
          silentError: !0
        }),
        be = Array.isArray(ge?.listRes?.items) ? ge.listRes.items : [];
      if (T === "guest" && (await ye(ve, ge?.listRes?.client_mtop_cookie_updated)), be.length) {
        O = !0;
        try {
          K = JSON.parse(JSON.stringify(be));
        } catch {
          K = [];
        }
        const ie = te.replace(/\D/gu, "");
        for (const Me of be) {
          const at = String(Me?.sellerUserId || "").replace(/\D/gu, "");
          if (at && at === ie && (Ce = String(Me?.seller || "").trim().slice(0, 120), Oe = String(Me?.sellerAvatar || "").trim().slice(0, 512), We = String(Me?.shopName || "").trim().slice(0, 120), Ce || Oe || We)) break;
        }
        if (!Ce && !Oe && !We) {
          for (const Me of be) if (Ce = String(Me?.seller || "").trim().slice(0, 120), Oe = String(Me?.sellerAvatar || "").trim().slice(0, 512), We = String(Me?.shopName || "").trim().slice(0, 120), Ce || Oe || We) break;
        }
      } else H = "店铺列表为空";
    } catch (ge) {
      H = xt(ge) || "店铺列表请求失败";
    }
    const oe = String(Oe || "");
    oe.startsWith("//") && (Oe = `https:${oe}`);
    let pe = !1,
      le = "";
    const Pe = `https://www.goofish.com/personal?userId=${encodeURIComponent(te)}`;
    try {
      const ge = window.api?.sxjkMtopUserPageHead;
      if (typeof ge != "function") throw new Error("当前环境无法本机拉取店铺头部");
      const be = await ge({
        accountId: T === "account" ? G : void 0,
        seller_user_id: te,
        userId: te,
        self: !1,
        referer: Pe,
        client_mtop_cookie: ve,
        cookie: ve
      });
      if (T === "guest" && (await ye(ve, be?.client_mtop_cookie_updated)), be?.ok) {
        pe = !0;
        const ie = Z7(be.mtopRawJson);
        ie.nick && !Ce && (Ce = ie.nick.slice(0, 120)), ie.shopName && !We && (We = ie.shopName.slice(0, 120)), ie.avatar && !Oe && (Oe = ie.avatar.slice(0, 512)), !ie.nick && be.nick && !Ce && (Ce = String(be.nick).slice(0, 120)), !ie.avatar && be.avatar && !Oe && (Oe = String(be.avatar).slice(0, 512));
      } else le = String(be?.error || "").trim() || "用户页头部请求失败";
    } catch (ge) {
      le = xt(ge) || "用户页头部异常";
    }
    const ze = String(Oe || "");
    return ze.startsWith("//") && (Oe = `https:${ze}`), !O && !pe ? {
      ...Q,
      error: Ne(H || le || "店铺列表与用户页头部均失败")
    } : {
      ok: !0,
      nick: Ce,
      avatar: Oe,
      shopName: We,
      error: "",
      listItems: O && K != null ? K : void 0
    };
  }
  async function Ut(ee, J) {
    const te = String(ee || "").trim(),
      de = {
        ok: !1,
        nick: "",
        avatar: "",
        shopName: "",
        error: ""
      };
    if (!te) return {
      ...de,
      error: "缺少卖家 ID"
    };
    let T = "",
      G = await $e();
    if (G) {
      let ve = await ot(te, {
        cookie: G,
        mode: "guest",
        accountId: "guest"
      });
      if (ve.ok) return ve;
      if (T = ve.error, Ci(T) || Ae(T)) try {
        const {
            runGuestCookieAuthSilent: Ce
          } = await Xt(async () => {
            const {
              runGuestCookieAuthSilent: We
            } = await Promise.resolve().then(() => vb);
            return {
              runGuestCookieAuthSilent: We
            };
          }, void 0, import.meta.url),
          Oe = await Ce({
            scope: "global",
            force: !0
          });
        if (G = String(Oe?.cookieHeader || Oe?.cookie || "").trim(), G || (G = await $e()), G) {
          if (ve = await ot(te, {
            cookie: G,
            mode: "guest",
            accountId: "guest"
          }), ve.ok) return ve;
          T = ve.error;
        }
      } catch {}
    } else T = "还没有游客登录状态，请点「获取游客登录」";
    const Q = await Ve(J);
    if (!Q.length) return {
      ...de,
      error: Ne(T)
    };
    for (const ve of Q) {
      const Ce = await He(ve);
      if (!Ce) continue;
      const Oe = await ot(te, {
        cookie: Ce.cookie,
        mode: "account",
        accountId: ve
      });
      if (Oe.ok) return Oe;
      if (T = Oe.error, !Ae(T) && !Ci(T)) break;
    }
    return {
      ...de,
      error: Ne(T || "拉取店铺展示信息失败")
    };
  }
  function Gt(ee) {
    const J = String(ee || "").trim();
    gr(J), l.delete(J), u.delete(J), p.delete(J);
    const te = a.get(J);
    if (te?.clear) try {
      te.clear();
    } catch {} else te?.timer && clearInterval(te.timer);
    a.delete(J);
  }
  function Ot() {
    return (e.value || []).filter(ee => ee?.enabled && String(ee.id || "").trim());
  }
  // ignoreCooling：手动「立即检查」不受上一轮失败后的短冷却限制（风控中的号仍跳过）
  async function nr({
    ignoreCooling: ee = !1
  } = {}) {
    try {
      if (typeof window.api?.listAccounts != "function") return [];
      const J = await window.api.listAccounts(),
        te = J?.ok && Array.isArray(J.items) ? J.items : [],
        de = xC(te);
      return ee ? de : kC(de);
    } catch {
      return [];
    }
  }
  // 没有可用账号时按实际原因提示：已登录的号可能只是风控中或冷却中，不能一律叫人去登录
  async function noAccountTip() {
    try {
      if (typeof window.api?.listAccounts != "function") return _a;
      const ee = await window.api.listAccounts(),
        J = (ee?.ok && Array.isArray(ee.items) ? ee.items : []).filter(T => yp(T));
      if (!J.length) return _a;
      const te = J.find(T => mC(T)),
        de = T => String(T?.goofishNickname || T?.name || "").trim() || "该号";
      if (te) return `账号「${de(te)}」${JW(te)}`;
      return `账号「${de(J[0])}」上一轮请求失败，正在冷却（最多 5 分钟），之后会自动重试；也可以直接点「立即检查」`;
    } catch {
      return _a;
    }
  }
  // 拉店铺列表/快照是一次性操作，不受轮询失败后的短冷却限制
  async function fe(ee, J = "") {
    const te = await nr({
        ignoreCooling: !0
      }),
      de = H0(te, J);
    if (de.length) return {
      tryOrder: de,
      listenIds: te
    };
    const T = ej(ee);
    return T.pollAccountId ? {
      tryOrder: [T.pollAccountId],
      listenIds: T.listenIds
    } : {
      tryOrder: [],
      listenIds: []
    };
  }
  async function Fe(ee) {
    const J = Array.isArray(ee) ? ee : [];
    if (!J.length) return {
      ok: !1,
      pollAccountId: "",
      cookie: "",
      error: _a
    };
    for (let te = 0; te < J.length; te++) {
      const de = String(J[te] || "").trim();
      if (!de) continue;
      const T = te >= J.length - 1,
        G = await window.api.getXianyuMtopCookieForTask({
          mode: "account",
          accountId: de
        }),
        Q = String(G?.cookie || "").trim();
      if (G?.ok && Q) return {
        ok: !0,
        pollAccountId: de,
        cookie: Q,
        error: ""
      };
      const ve = String(G?.msg || "").trim();
      let Ce = ve && !/嵌入页/.test(ve) ? ve : Es;
      if (Ce || (Ce = Es), !!T) return {
        ok: !1,
        pollAccountId: de,
        cookie: "",
        error: Ce
      };
    }
    return {
      ok: !1,
      pollAccountId: "",
      cookie: "",
      error: _a
    };
  }
  function ne() {
    f != null && (clearTimeout(f), f = null);
  }
  function ce(ee) {
    const J = Ot(),
      te = wt(),
      de = wC({
        items: J,
        cursor: h,
        intervalMs: te,
        baseDueMs: ee
      });
    l.clear();
    for (const [T, G] of de) l.set(T, G);
  }
  function ke(ee) {
    ne();
    const J = Number(ee);
    Number.isFinite(J) && (f = setTimeout(() => {
      f = null, nt();
    }, Math.max(0, J - Date.now())));
  }
  function Be({
    immediate: ee = !0
  } = {}) {
    if (!Ot().length) {
      ne(), l.clear();
      return;
    }
    F();
    const te = ee ? Date.now() : Date.now() + wt();
    ce(te), ke(te);
  }
  async function nt() {
    if (m) {
      ke(Date.now() + 800);
      return;
    }
    m = !0;
    const ee = wt();
    let J = !1;
    try {
      const te = Ot();
      if (!te.length) {
        l.clear();
        return;
      }
      const de = await nr();
      if (!de.length) {
        const Q = Date.now();
        Q - v > b && (v = Q, console.warn("[sxjkShopListen] 无可用账号，店铺串行轮询暂停")), ce(Q + ee), ke(Q + ee);
        return;
      }
      const T = Math.max(de.length * te.length, 1);
      let G = null;
      for (let Q = 0; Q < T; Q++) {
        const ve = yC({
          accounts: de,
          items: te,
          cursor: h
        });
        if (!ve) break;
        h = ve.nextCursor;
        const Ce = String(ve.item?.id || "").trim();
        if (!(Ce && P(Ce) > 0) && ve.item?.enabled) {
          G = ve;
          break;
        }
      }
      if (!G) {
        ke(Date.now() + 800);
        return;
      }
      J = !0, await ir(G.item, {
        silentError: !0,
        forcedPollAccountId: G.accountId
      });
    } catch (te) {
      console.warn("[sxjkShopListen] zipper", te);
    } finally {
      if (m = !1, J) {
        const te = Date.now() + ee;
        ce(te), ke(te);
      }
    }
  }
  function pt(ee) {
    return new Promise(J => setTimeout(J, ee));
  }
  function wt(ee) {
    try {
      return ad().getShopPollIntervalMs();
    } catch {
      return Ya;
    }
  }
  function gr(ee) {
    const J = String(ee || "").trim(),
      te = c.get(J);
    te != null && (clearTimeout(te), c.delete(J));
  }
  function mr(ee, J) {
    const te = String(ee || "").trim();
    if (!te) return Promise.resolve();
    const T = (s.get(te) || Promise.resolve()).catch(() => {}).then(() => J()).catch(G => {
      throw console.warn("[sxjkShopListen] shop snapshot", te, G), G;
    });
    return s.set(te, T), T.finally(() => {
      s.get(te) === T && s.delete(te);
    }), T;
  }
  function pr(ee) {
    const J = typeof ee == "string" ? String(ee || "").trim() : String(ee?.id || "").trim();
    if (!J) return null;
    const te = l.get(J);
    if (te != null && Number.isFinite(te)) return te;
    const de = typeof ee == "object" && ee ? ee : e.value.find(G => String(G.id) === J);
    if (!de?.last_run_at) return null;
    const T = new Date(de.last_run_at).getTime();
    return Number.isNaN(T) ? null : T + wt();
  }
  function Hr(ee) {
    const J = typeof ee == "string" ? String(ee || "").trim() : String(ee?.id || "").trim();
    return J ? P(J) > 0 : !1;
  }
  async function io(ee, J, te = {}) {
    const de = te.baselineSeed === !0;
    let T = (Array.isArray(J) ? J : []).map(We => {
      if (!We || typeof We != "object") return We;
      const O = String(We.itemId ?? We.id ?? "").trim();
      return O ? {
        ...We,
        itemId: O
      } : We;
    });
    const G = T.length,
      Q = [...HH()],
      ve = qd(ee, Q, {
        extraSellerExcludeRaw: od()
      }),
      Ce = de ? {
        blacklistOnly: !0
      } : {},
      {
        items: Oe
      } = Lh(T, ve, Ce);
    return {
      items: Oe,
      rawCount: G,
      afterPriceBlacklist: Oe.length
    };
  }
  async function kr(ee, J, te = {}) {
    const de = String(ee?.id || "").trim(),
      {
        items: T,
        rawCount: G,
        afterPriceBlacklist: Q
      } = await io(ee, J, te);
    let ve = T,
      Ce = !1,
      Oe = 0,
      We = "";
    if (typeof window.api?.sxjkListingSnapshotDiffAndSave == "function") try {
      const O = String(ee.seller_user_id || de || "").trim() || de,
        H = JSON.parse(JSON.stringify(pn(T))),
        K = await window.api.sxjkListingSnapshotDiffAndSave({
          kind: "shop",
          id: de,
          fingerprint: O,
          items: H
        });
      if (K?.ok) {
        Ce = !!K.bootstrapped, Oe = K.snapshotPageIdCount ?? 0;
        const oe = new Set((Array.isArray(K.newItemIds) ? K.newItemIds : []).map(pe => String(pe || "").trim()).filter(Boolean));
        ve = oe.size ? T.filter(pe => oe.has(String(pe?.itemId || "").trim())) : [];
      } else console.warn("[sxjkShopListen] 店铺列表快照差分失败", K?.error), ve = [], We = String(K?.error || "").trim() || "列表快照写入失败";
    } catch (O) {
      console.warn("[sxjkShopListen] 店铺列表快照文件异常", O), ve = [], We = xt(O) || "列表快照异常";
    }
    return {
      rawCount: G,
      afterPriceBlacklist: Q,
      itemsListingNew: ve,
      listingSnapshotBootstrapped: Ce,
      idsOrderedCount: Oe,
      snapshotError: We
    };
  }
  async function $o(ee, J, te = {}) {
    if (typeof window.api?.sxjkListingSnapshotDiffAndSave != "function") return {
      ok: !1,
      error: "当前环境无法写入列表快照",
      bootstrapped: !1,
      itemCount: 0
    };
    const de = await kr(ee, J, te);
    return de.snapshotError ? {
      ok: !1,
      error: de.snapshotError,
      bootstrapped: !1,
      itemCount: 0,
      rawCount: de.rawCount
    } : de.rawCount > 0 && de.idsOrderedCount === 0 ? {
      ok: !1,
      error: "接口返回了商品，但缺少商品编号，无法写入库中列表",
      bootstrapped: !1,
      itemCount: 0,
      rawCount: de.rawCount
    } : {
      ok: !0,
      error: "",
      bootstrapped: de.listingSnapshotBootstrapped,
      itemCount: de.idsOrderedCount,
      rawCount: de.rawCount
    };
  }
  async function Se(ee, {
    silentError: J = !0,
    baselineSeed: te = !1
  } = {}) {
    if (!String(ee?.id || "").trim()) return {
      ok: !1,
      error: "缺少监听配置",
      bootstrapped: !1,
      itemCount: 0
    };
    const T = ee,
      {
        tryOrder: G
      } = await fe(T);
    if (!G.length) return {
      ok: !1,
      error: await noAccountTip(),
      bootstrapped: !1,
      itemCount: 0
    };
    const Q = await Fe(G);
    if (!Q.ok || !Q.cookie) return {
      ok: !1,
      error: Q.error || Es,
      bootstrapped: !1,
      itemCount: 0
    };
    try {
      const {
          listRes: ve
        } = await dc({
          accountId: Q.pollAccountId,
          sellerUserId: T.seller_user_id,
          cookie: Q.cookie,
          pageNumber: 1,
          pageSize: 20,
          silentError: !!J
        }),
        Ce = Array.isArray(ve?.items) ? ve.items : [];
      return $o(T, Ce, {
        baselineSeed: te
      });
    } catch (ve) {
      return {
        ok: !1,
        error: xt(ve) || "店铺列表请求失败",
        bootstrapped: !1,
        itemCount: 0
      };
    }
  }
  const Ue = 20,
    Qe = 600;
  async function Et(ee, {
    silentError: J = !0,
    onProgress: te
  } = {}) {
    const de = String(ee?.id || "").trim();
    if (!de) return {
      ok: !1,
      error: "缺少监听配置",
      itemCount: 0,
      pageCount: 0
    };
    if (typeof window.api?.sxjkListingSnapshotMergeItems != "function") return {
      ok: !1,
      error: "当前环境无法写入列表快照",
      itemCount: 0,
      pageCount: 0
    };
    const T = le => {
        if (typeof te == "function") try {
          te(le);
        } catch {}
      },
      G = ee,
      {
        tryOrder: Q
      } = await fe(G);
    if (!Q.length) {
      const le = await noAccountTip();
      if (!J) throw new Error(le);
      return {
        ok: !1,
        error: le,
        itemCount: 0,
        pageCount: 0
      };
    }
    const ve = await Fe(Q);
    if (!ve.ok || !ve.cookie) {
      const le = ve.error || Es;
      if (!J) throw new Error(le);
      return {
        ok: !1,
        error: le,
        itemCount: 0,
        pageCount: 0
      };
    }
    const Ce = String(G.seller_user_id || de || "").trim() || de;
    let Oe = ve.pollAccountId,
      We = ve.cookie,
      O = 1,
      H = 0,
      K = 0,
      oe = 0,
      pe = !1;
    for (T({
      pageCount: 0,
      itemCount: 0,
      totalFetched: 0,
      pageNumber: 1
    });;) {
      let le = [];
      try {
        const ge = await dc({
          accountId: Oe,
          sellerUserId: G.seller_user_id,
          cookie: We,
          pageNumber: O,
          pageSize: Ue,
          silentError: !!J
        });
        We = String(ge.cookie || We).trim(), le = Array.isArray(ge.listRes?.items) ? ge.listRes.items : [];
      } catch (ge) {
        const be = Sb(xt(ge)) || "店铺列表请求失败";
        if (FC(xt(ge)) && H > 0) {
          pe = !0;
          break;
        }
        if (!J) throw new Error(be);
        return {
          ok: !1,
          error: be,
          itemCount: K,
          pageCount: H,
          totalFetched: oe
        };
      }
      if (oe += le.length, !le.length) break;
      const ze = (await io(G, le, {
        baselineSeed: !0
      })).items || [];
      if (ze.length) {
        const ge = await window.api.sxjkListingSnapshotMergeItems({
          kind: "shop",
          id: de,
          fingerprint: Ce,
          items: JSON.parse(JSON.stringify(pn(ze))),
          mode: O === 1 ? "replace" : "append"
        });
        if (!ge?.ok) {
          const be = String(ge?.error || "").trim() || "写入库中列表失败";
          if (!J) throw new Error(be);
          return {
            ok: !1,
            error: be,
            itemCount: K,
            pageCount: H,
            totalFetched: oe
          };
        }
        K = Number(ge.itemCount) || K;
      } else O === 1 && (await window.api.sxjkListingSnapshotMergeItems({
        kind: "shop",
        id: de,
        fingerprint: Ce,
        items: [],
        mode: "replace"
      }));
      if (H += 1, T({
        pageCount: H,
        itemCount: K,
        totalFetched: oe,
        pageNumber: O
      }), le.length < Ue) break;
      O += 1, await pt(Qe);
    }
    if (!H) {
      const le = "店铺列表为空或未能拉到商品";
      if (!J) throw new Error(le);
      return {
        ok: !1,
        error: le,
        itemCount: 0,
        pageCount: 0,
        totalFetched: oe
      };
    }
    return {
      ok: !0,
      error: "",
      itemCount: K,
      pageCount: H,
      totalFetched: oe,
      pageLimitReached: pe
    };
  }
  async function St(ee, J, te, {
    markCooldown: de = !0
  } = {}) {
    if (!ee || !Da(J) || (de && za(ee, J, "rgv"), !_C(ee))) return;
    const T = String(J || "").replace(/^闲鱼：\s*/i, "").trim().slice(0, 500),
      G = await a7(ee),
      Q = e.value.filter(Ce => Ce.enabled && Mo(Ce.dingtalk_push_enabled));
    if (!Q.length) return;
    const ve = to(te);
    await EC({
      productName: "店铺监听",
      accountLabel: G,
      errSnippet: T,
      contextKeywords: ve ? [ve] : [],
      rows: Q,
      getRowKeyword: Ce => to(Ce),
      dedupeKey: `shop:global-acct-risk:${ee}`
    });
  }
  async function ir(ee, {
    silentError: J = !0,
    allowStartWhilePaused: te = !1,
    forcedPollAccountId: de = ""
  } = {}) {
    const T = String(ee?.id || "").trim();
    if (T) {
      E(T);
      try {
        const G = () => e.value.find(Ge => Ge.id === T);
        let Q = G();
        if (!Q || !te && !Q.enabled) return;
        const ve = !Q.enabled;
        if (te && ve) {
          const {
              useSxjkListenStore: Ge
            } = await Xt(async () => {
              const {
                useSxjkListenStore: Rt
              } = await Promise.resolve().then(() => eU);
              return {
                useSxjkListenStore: Rt
              };
            }, void 0, import.meta.url),
            Ze = Ge(),
            Ht = await TC(Q, {
              listenTasks: Ze.tasks,
              shopMonitors: e.value
            });
          if (!Ht.ok) {
            const Rt = String(Ht.message || "同时运行已达上限");
            if (!J) throw new Error(Rt);
            await k(Q, Rt);
            return;
          }
        }
        const Ce = await nr({
            ignoreCooling: !J
          }),
          Oe = H0(Ce, de);
        if (!Oe.length) {
          const Ge = await noAccountTip();
          if (!J) throw await xe({
            monitorId: T,
            keyword: to(Q),
            itemCount: 0,
            success: !1,
            error: Ge,
            items: [],
            dingtalkSkipped: !0,
            pollAccountId: ""
          }), new Error(Ge);
          await k(Q, Ge);
          return;
        }
        let We = "",
          O = "";
        const H = "";
        let K = [],
          oe = !1;
        for (let Ge = 0; Ge < Oe.length; Ge++) {
          const Ze = Oe[Ge],
            Ht = Ge >= Oe.length - 1;
          We = Ze;
          const Rt = await window.api.getXianyuMtopCookieForTask({
            mode: "account",
            accountId: Ze
          });
          if (!Rt?.ok || !String(Rt.cookie || "").trim()) {
            const bt = String(Rt?.msg || "").trim();
            let ut = bt && !/嵌入页/.test(bt) ? bt : Es;
            if (za(Ze, ut, "no_cookie"), !Ht) continue;
            if (!J) throw await xe({
              monitorId: T,
              keyword: to(Q),
              itemCount: 0,
              success: !1,
              error: ut,
              items: [],
              dingtalkSkipped: !0,
              pollAccountId: Ze
            }), new Error(ut);
            await k(Q, ut, Ze);
            return;
          }
          try {
            const bt = await dc({
              accountId: Ze,
              sellerUserId: Q.seller_user_id,
              cookie: String(Rt.cookie || "").trim(),
              pageNumber: 1,
              pageSize: 20,
              silentError: !!J
            });
            O = String(bt.cookie || Rt.cookie || "").trim(), K = Array.isArray(bt.listRes?.items) ? bt.listRes.items : [], oe = !0;
            break;
          } catch (bt) {
            const ut = xt(bt),
              cr = Da(ut) ? "rgv" : "token";
            if (za(Ze, ut, cr), Da(ut) && St(Ze, ut, Q, {
              markCooldown: !1
            }), !Ht && CC(ut)) {
              console.warn("[sxjkShopListen] 换下一个账号重试", T, Ze, ut.slice(0, 120));
              continue;
            }
            if (!J) throw await xe({
              monitorId: T,
              keyword: to(Q),
              itemCount: 0,
              success: !1,
              error: ut,
              items: [],
              dingtalkSkipped: !0,
              pollAccountId: Ze,
              pollProxyHostPort: H
            }), new Error(ut || "店铺列表请求失败");
            await k(Q, ut || "店铺列表请求失败", We);
            return;
          }
        }
        if (!oe) {
          await k(Q, "所有可用账号均未能拉取店铺列表", We);
          return;
        }
        if (Q = G(), !Q || !ve && !Q.enabled) return;
        const pe = K.length,
          le = aC(K),
          Pe = new Set(t.value.map(Ge => String(Ge || "").trim()).filter(Boolean)),
          ze = Mh(le, Pe),
          ge = ze.removed,
          be = await mr(T, () => kr(Q, ze.items)),
          ie = pe,
          Me = be.afterPriceBlacklist,
          at = be.itemsListingNew,
          Nt = be.listingSnapshotBootstrapped,
          dt = be.idsOrderedCount,
          $t = at,
          vr = ge;
        if (console.info(`[${Tc}]`, JSON.stringify({
          说明: "本机算签+拉店铺列表；过滤与钉钉推送在本机；先已推送去重再条件过滤；推送是否重复只看店铺推送日志里的商品 ID。",
          监听ID: T,
          本轮轮询账号: We,
          店铺卖家ID: String(Q.seller_user_id || ""),
          本地启用条件: `价格区间${Q.price_from || "—"}~${Q.price_to || "—"}；排除词优先于包含词；列表上新与库中快照比 itemId`,
          接口原始条数: ie,
          已推送去重条数: ge,
          本地过滤后条数: Me,
          条件过滤汇总: `条件或黑名单 ${Math.max(0, ze.items.length - Me)} 条`,
          列表快照首轮建基线: Nt ? "是" : "否",
          列表快照本页ID数: dt,
          列表快照差分后条数: at.length,
          日志里已存在条数: vr,
          待发钉钉条数: $t.length
        })), B(T, new Date().toISOString()), _(T), Q = G(), !Q || !ve && !Q.enabled) return;
        const lr = [`接口原始条数: ${ie}`, `已推送去重条数: ${ge}`, `本地过滤后条数: ${Me}`, `列表快照差分后条数: ${at.length}`, `待发钉钉条数: ${$t.length}`].join("；");
        if (ue({
          monitorId: T,
          keyword: to(Q),
          success: !0,
          error: "",
          pollAccountId: We,
          pollProxyHostPort: H,
          filterSummary: lr
        }), !$t.length) return await xe({
          monitorId: T,
          keyword: to(Q),
          itemCount: 0,
          success: !0,
          error: "",
          items: [],
          dingtalkSkipped: !0,
          pollAccountId: We,
          pollProxyHostPort: H,
          filterSummary: lr
        }), J ? void 0 : {
          items: []
        };
        const Yt = Ce.length ? Ce : Wh(Q),
          Qt = {
            cookie: O
          },
          ft = async () => {
            if (Q = G(), !Q || !ve && !Q.enabled) return;
            let Ge = [],
              Ze = !1;
            const Ht = MC(Q);
            if (ed(Q.miaopai_enabled) && Ht.length && Sd()) {
              const Pr = [...new Set($t.map(Jt => String(Jt?.itemId || "").trim()).filter(Boolean))],
                pa = new Map($t.map(Jt => [String(Jt?.itemId || "").trim(), Jt]));
              if (Pr.length) {
                Ze = !0;
                try {
                  for (let Jt = 0; Jt < Pr.length; Jt += Eb) {
                    const so = Pr.slice(Jt, Jt + Eb),
                      Ko = await Promise.all(so.map(async lo => {
                        const ln = pa.get(String(lo).trim()) || {};
                        return Y7(Ht, lo, ln, Q);
                      }));
                    Ge.push(...Ko.flat());
                  }
                  Ge.some(Jt => Jt.ok) && cj(), Ge.length && (Nc(Ge), await ol(Q, Ge, {
                    kind: "shop",
                    keyword: to(Q),
                    accountId: Ib(Ge)
                  }));
                } catch (Jt) {
                  const so = xt(Jt?.msg || Jt?.message || Jt),
                    Ko = Ht[0] || "";
                  for (const lo of Pr) {
                    const ln = pa.get(String(lo).trim()) || {},
                      Qd = ta(ln);
                    Ge.push({
                      itemId: String(lo),
                      ok: !1,
                      accountId: Ko,
                      title: String(ln.title || "").trim(),
                      price: String(ln.price || "").trim(),
                      orderId: "",
                      error: so.slice(0, 240)
                    });
                  }
                  await ol(Q, Ge, {
                    kind: "shop",
                    keyword: to(Q),
                    accountId: Ib(Ge)
                  }), Nc(Ge);
                }
              }
            }
            Ze && (await new Promise(Pr => setTimeout(Pr, 200)));
            const Rt = rj(Q, We, Yt);
            let bt = Qt,
              ut = !0;
            if (String(Rt) !== String(We)) {
              const Pr = await window.api.getXianyuMtopCookieForTask({
                mode: "account",
                accountId: Rt
              });
              Pr?.ok && String(Pr.cookie || "").trim() ? bt = Pr : (ut = !1, bt = {
                cookie: ""
              });
            }
            const cr = String(bt?.cookie || "").trim(),
              Er = ut ? cr : String(O || "").trim(),
              ht = ut ? Rt : We;
            let Ke = Js(G7($t, Q));
            const Wt = ut && Ud(Q) && !!String(Rt || "").trim() && Wd(Q.greeting_template_ids).length > 0 && !!cr;
            Er && (Ke = Js(await N0(Ke, Er, {
              skipPcSellerFetch: !0,
              mode: "account",
              accountId: ht
            })));
            const jt = Math.floor(Number(ro().userInfo?.id)),
              ar = Zc(Q, We),
              wo = Jc(Q, We, Yt),
              So = z0(Q, We, Yt),
              Wn = Rt || Ka(Q, We, Yt),
              Vo = String(Er || O || "").trim();
            let sn;
            Vo && Ke.length && (sn = await DC(Ke, Vo));
            const Bn = Ga({
                apiBase: Zo(),
                uid: jt,
                taskId: T,
                task: Q,
                lockAccountId: ar,
                pollAccountId: We,
                items: Ke,
                greetingEnabled: wo,
                greetingAccountId: Wn,
                greetingTemplateIds: So?.greetingTemplateIds || []
              }),
              Ir = [...Ke].reverse(),
              Fo = await T0(),
              qo = await F0(),
              Zt = {
                dingtalkPushFields: qo.fields,
                displayMode: qo.displayMode,
                strongChatBridgeUrls: sn || Bn.strongChatBridgeUrls,
                lockOrderQuickUrls: Bn.lockOrderQuickUrls,
                blacklistQuickAddUrls: Bn.blacklistQuickAddUrls,
                ...(Qi(Bn.greetingQuickSendUrls) ? {
                  greetingQuickSendUrls: Bn.greetingQuickSendUrls
                } : So ? {
                  greetingUrlBuild: So
                } : {})
              },
              Go = await sj(Q);
            let $n = !0,
              gs = [],
              pi = !1;
            if (!Go.length) pi = !0, await xe({
              monitorId: T,
              keyword: to(Q),
              itemCount: $t.length,
              success: !0,
              error: "",
              items: Ir,
              dingtalkSkipped: !0,
              pollAccountId: We,
              pollProxyHostPort: H
            });else {
              const Pr = Fo;
              if (Ir.length <= Q7) for (let Jt = 0; Jt < Ir.length; Jt++) {
                Jt > 0 && (await new Promise(lo => setTimeout(lo, Pb)));
                const so = Ir[Jt],
                  Ko = await sd([so], "", {
                    ...Zt,
                    forceActionCard: !0
                  }, Go);
                Ko?.sentItems?.length && gs.push(so), Ko?.ok || ($n = !1);
              } else {
                let Jt = !0;
                for (let so = 0; so < Ir.length; so += Pr) {
                  const Ko = Ir.slice(so, so + Pr),
                    lo = await sd(Ko, "", {
                      ...Zt,
                      forceMarkdown: !0
                    }, Go);
                  Jt = !1, lo?.sentItems?.length && gs.push(...lo.sentItems), lo?.ok || ($n = !1), so + Pr < Ir.length && (await new Promise(ln => setTimeout(ln, Pb)));
                }
              }
              const pa = $t.map(Jt => String(Jt.itemId || "").trim()).filter(Boolean);
              Y(pa), await xe({
                monitorId: T,
                keyword: to(Q),
                itemCount: $t.length,
                success: $n,
                error: $n ? "" : "部分钉钉发送失败",
                items: Ir,
                dingtalkSkipped: pi,
                pollAccountId: We,
                pollProxyHostPort: H
              });
            }
            return Wt && zh(Q) && String(Rt || "").trim() && Array.isArray(Q.greeting_template_ids) && Q.greeting_template_ids.length > 0 && Oh({
              task: Q,
              items: Ke?.length ? Ke : $t,
              accountId: String(Rt || "").trim(),
              templateIds: Q.greeting_template_ids,
              logTag: "sxjkShopListen",
              clientMtopCookie: cr
            }), {
              items: $t
            };
          };
        if (J) {
          ft().catch(Ge => {
            console.warn("[sxjkShopListen] shop notify", T, Ge);
          });
          return;
        }
        return await ft();
      } finally {
        A(T);
      }
    }
  }
  function hr(ee, J = 0) {
    const te = String(ee?.id || "").trim();
    if (te) {
      if (!ee.enabled) {
        Gt(te);
        return;
      }
      Be({
        immediate: !0
      });
    }
  }
  function Ct(ee, J) {
    const te = Array.isArray(ee) ? ee : [],
      de = Array.isArray(J) ? J : [],
      T = new Map(te.map(Q => [String(Q.id), Q])),
      G = new Map(de.map(Q => [String(Q.id), Q]));
    for (const [Q, ve] of G.entries()) ve.enabled || Gt(Q);
    for (const Q of T.keys()) G.has(Q) || (Gt(Q), Q && typeof window.api?.sxjkDeleteListingSnapshot == "function" && window.api.sxjkDeleteListingSnapshot({
      kind: "shop",
      id: Q
    }));
    Be({
      immediate: !0
    });
  }
  async function er() {
    try {
      typeof window.api?.sxjkClearListingSnapshots == "function" && (await window.api.sxjkClearListingSnapshots({
        scope: "shop"
      }));
    } catch (ee) {
      console.warn("[sxjkShopListen] clearShopListingSnapshots", ee);
    }
  }
  async function _r(ee, J) {
    const te = String(ee || "").trim(),
      de = [...new Set((Array.isArray(J) ? J : [J]).map(Ce => String(Ce || "").trim()).filter(Boolean))];
    if (!te || !de.length) return {
      ok: !1,
      error: "参数无效",
      removed: 0
    };
    let T = 0,
      G = "";
    if (typeof window.api?.sxjkRemoveListingSnapshotItems == "function") try {
      const Ce = await window.api.sxjkRemoveListingSnapshotItems({
        kind: "shop",
        id: te,
        itemIds: de
      });
      if (!Ce?.ok) return {
        ok: !1,
        error: String(Ce?.error || "本地快照更新失败"),
        removed: 0
      };
      T = Number(Ce?.removed) || 0, G = String(Ce?.savedAt || "").trim();
    } catch (Ce) {
      return {
        ok: !1,
        error: xt(Ce) || "本地快照更新失败",
        removed: 0
      };
    }
    const Q = await V7(te, de);
    if (!Q?.ok) return {
      ok: !1,
      error: String(Q?.error || "云端快照更新失败"),
      removed: T
    };
    if (typeof window.api?.removeSxjkShopPushDedupByItemIds == "function") {
      const Ce = await window.api.removeSxjkShopPushDedupByItemIds({
        monitorId: te,
        itemIds: de
      });
      if (!Ce?.ok) return {
        ok: !1,
        error: String(Ce?.error || "本地推送去重清除失败"),
        removed: T
      };
    }
    const ve = Math.max(T, Number(Q?.removed) || 0);
    return await q(), {
      ok: !0,
      removed: ve,
      savedAt: G || Q?.savedAt || "",
      itemIds: de
    };
  }
  async function ao() {
    r.value = !0;
    try {
      const ee = await j7();
      if (!ee?.ok) return console.warn("[sxjkShopListen] 读取云端店铺失败", ee?.error), !1;
      const J = Array.isArray(ee.monitors) ? ee.monitors : [],
        te = e.value;
      return e.value = J, await ad().ensureLoaded({
        shopMonitors: J
      }), K7() && (await q(), Ct(te, J)), !0;
    } finally {
      r.value = !1;
    }
  }
  async function Ro() {
    return ao();
  }
  async function To(ee = {}) {
    const J = ee?.force === !0;
    for (;;) {
      if (o && !J) return !0;
      if (n) {
        const te = n;
        if (!J || i) return te;
        await te;
        continue;
      }
      return o && !J ? !0 : (i = J, n = (async () => {
        const te = await ao();
        return te && (o = !0, F()), te;
      })().finally(() => {
        n = null, i = !1;
      }), n);
    }
  }
  function Ar() {
    o = !1, n = null, i = !1, R(), ne(), d.clear(), s.clear(), e.value = [], t.value = [];
    for (const ee of [...a.keys()]) Gt(ee);
  }
  function eo() {
    return {
      id: O7(),
      enabled: !1,
      seller_user_id: "",
      shop_link: "",
      shop_display_nick: "",
      shop_display_name: "",
      shop_display_avatar: "",
      xianyu_listen_account_ids: [],
      xianyu_account_id: "",
      price_from: "",
      price_to: "",
      match_sub: "",
      match_sub_price_ranges: {},
      exclude_keywords: "回收",
      poll_interval_ms: Ya,
      interval_jitter_enabled: !1,
      dingtalk_push_enabled: !1,
      dingtalk_robot_indices: [],
      miaopai_enabled: !1,
      miaopai_account_ids: [],
      miaopai_account_id: "",
      miaopai_deliver_id: "",
      miaopai_deliver_label: "",
      greeting_enabled: !1,
      greeting_template_ids: [],
      greeting_delivery_mode: "dingtalk_click",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_run_at: ""
    };
  }
  return {
    shopMonitors: e,
    shopPushedItemIds: t,
    loading: r,
    ensureBootstrapped: To,
    isShopBootstrapInflight: I,
    resetOnAuthLogout: Ar,
    reloadFromRemote: ao,
    reloadFromDisk: Ro,
    persistShopMonitors: N,
    upsertShopMonitor: V,
    removeShopMonitor: M,
    executeShopPoll: ir,
    scheduleOneMonitor: hr,
    restartShopZipper: Be,
    listShopGlobalUsableAccountIds: nr,
    syncSchedulesByDiff: Ct,
    cancelPoll: Gt,
    getShopNextRunAtMs: pr,
    isShopPollInFlight: Hr,
    loadShopPushedItemIds: q,
    defaultMonitor: eo,
    monitorKeywordLabel: to,
    resolveMtopCookieForShopMeta: De,
    resolveShopSellerFromItemId: qe,
    fetchShopDisplayMetaForSeller: Ut,
    seedShopListingSnapshotFromListItems: $o,
    bootstrapShopListingSnapshot: Se,
    syncShopListingSnapshotAllPages: Et,
    clearShopListingSnapshots: er,
    removeShopLibraryItems: _r
  };
})
