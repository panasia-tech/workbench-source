<script>
import { useRouter as pd, useRoute as tp } from 'vue-router'
import { computed as L, ref as U, watch as ct, onMounted as fr, onUnmounted as Ma, resolveComponent as nx, openBlock as Ee, createElementBlock as et, Fragment as qt, createVNode as he, createBlock as kt, unref as Z, withCtx as Te, createElementVNode as re, isRef as tl } from 'vue'
import { darkTheme as _h, useMessage as bh, NConfigProvider as dh, zhCN as jp, dateZhCN as Up, NMessageProvider as Gw, NDialogProvider as IF, NNotificationProvider as QF } from 'naive-ui'
import $L from '@/components/IpBlockedGate.vue'
import ErpLoginGate from '@/components/ErpLoginGate.vue'
import wU from '@/components/SxjkPushNotificationGate.vue'
import z9 from '@/layout/AppMainShell.vue'
import K9 from '@/components/OperationInstructionFloat.vue'
import kL from '@/components/UpdateDialog.vue'
import { useUserStore as ro } from '@/stores/user.js'
import { useSxjkNavStore as Hd } from '@/stores/sxjkNav.js'
import { syncLocalAccountsToMain as KA, SESSION_CHECKED_FLAG as SU, syncAccountsWithMain as Lc, restoreAccountLoginFromCloud } from '@/utils/monitor.js'
import { http as it } from '@/api/client.js'
import { loadSellerBlacklist as nd, applySellerBlacklistPatch as uC } from '@/utils/seller-blacklist.js'
import { useSxjkListenStore as Oa } from '@/stores/sxjkListen.js'
import { useSxjkShopListenStore as V0 } from '@/stores/sxjkShopListen.js'
import { seedRiskCacheFromAccounts as r7, sanitizeAccountInput as Xx, normalizeDeviceCode as nl } from '@/utils/account.js'
import { useAppTheme as fa } from '@/composables/useAppTheme.js'
import { ensureAppPresenceSocket as _p } from '@/utils/app-socket.js'
import { APP_PRODUCT as si } from '@/utils/constants.js'
import { normalizeErrorMsg as xt } from '@/utils/format.js'

// --- inlined: LA ---
async function LA() {
  if (typeof window.api?.sxjkAccountsPartitionStartupReady != "function") return {
    ok: !0,
    ready: !0
  };
  try {
    return await window.api.sxjkAccountsPartitionStartupReady();
  } catch {
    return {
      ok: !1,
      ready: !1
    };
  }
}

// --- inlined: fn ---
const fn = U([]);

// --- inlined: qh ---
const qh = "sxjk_push_notification_local_dismiss";

// --- inlined: Gh ---
function Gh() {
  try {
    const e = localStorage.getItem(qh);
    if (!e) return new Set();
    const t = JSON.parse(e);
    return Array.isArray(t) ? new Set(t.map(r => Number(r)).filter(r => Number.isFinite(r) && r > 0)) : new Set();
  } catch {
    return new Set();
  }
}

// --- inlined: dU ---
function dU(e) {
  return Gh().has(Number(e));
}

// --- inlined: uU ---
function uU(e) {
  if (!e || typeof e != "object") return null;
  const t = Number(e.id ?? e.notification_id ?? 0),
    r = String(e.contentHtml ?? e.content_html ?? "").trim();
  return !t || !r || dU(t) ? null : {
    id: t,
    title: String(e.title || "").trim(),
    contentHtml: r,
    sentAt: Number(e.sentAt ?? e.sent_at ?? 0) || Date.now()
  };
}

// --- inlined: fU ---
function fU(e) {
  return [...e].sort((t, r) => t.sentAt !== r.sentAt ? t.sentAt - r.sentAt : t.id - r.id);
}

// --- inlined: fc ---
const fc = U(!1);

// --- inlined: OA ---
function OA(e, t) {
  return it.post("/app/xy-sxjk/pushNotification/ack", e ?? {}, t);
}

// --- inlined: hU ---
async function hU(e) {
  return await OA({
    notification_id: e
  }, {
    custom: {
      silentError: !0
    }
  }), !0;
}

// --- inlined: Xr ---
let Xr = null;

// --- inlined: ts ---
function ts() {
  return Xr;
}

// --- inlined: pU ---
function pU(e) {
  return new Promise(t => {
    const r = ts();
    if (!r?.connected) {
      t(!1);
      return;
    }
    let o = !1;
    const n = i => {
      o || (o = !0, t(!!i));
    };
    try {
      r.emit("device:ackPushNotification", {
        notification_id: e
      }, i => {
        n(i?.ok === !0);
      });
    } catch {
      n(!1);
      return;
    }
    setTimeout(() => n(!1), 8e3);
  });
}

// --- inlined: cU ---
function cU(e) {
  const t = Number(e);
  if (!Number.isFinite(t) || t <= 0) return;
  const r = Gh();
  if (r.has(t)) {
    r.delete(t);
    try {
      localStorage.setItem(qh, JSON.stringify([...r]));
    } catch {}
  }
}

// --- inlined: Qb ---
function Qb(e) {
  const t = Number(e);
  if (!Number.isFinite(t) || t <= 0) return;
  const r = Gh();
  r.add(t);
  const o = [...r].slice(-200);
  try {
    localStorage.setItem(qh, JSON.stringify(o));
  } catch {}
}

// --- inlined: Zb ---
function Zb(e) {
  const t = Number(e);
  !Number.isFinite(t) || t <= 0 || (fn.value = fn.value.filter(r => r.id !== t));
}

// --- inlined: Q0 ---
function Q0() {
  const e = L(() => fn.value[0] || null),
    t = L(() => fn.value.length);
  function r(a) {
    const s = uU(a);
    s && (fn.value.some(l => l.id === s.id) || (fn.value = fU([...fn.value, s])));
  }
  async function o() {
    const a = fn.value[0];
    if (!a || fc.value) return !1;
    fc.value = !0;
    const s = a.id;
    try {
      const l = !!String(ro().token || "").trim();
      let c = !1;
      if (l) try {
        await hU(s), c = !0;
      } catch (d) {
        console.warn("[useSxjkPushNotifications] http ack", d);
      }
      return c || (c = await pU(s)), c ? cU(s) : (Qb(s), console.warn("[useSxjkPushNotifications] 通知已本地关闭（服务端未确认）", s)), Zb(s), !0;
    } catch (l) {
      return console.warn("[useSxjkPushNotifications] ack", l), Qb(s), Zb(s), !1;
    } finally {
      fc.value = !1;
    }
  }
  function n() {
    fn.value = [];
  }
  function i(a) {
    r(a);
  }
  return {
    queue: fn,
    current: e,
    pendingCount: t,
    ackLoading: fc,
    enqueue: r,
    ackCurrent: o,
    resetOnAuthLogout: n,
    applyFromSocket: i
  };
}

// --- inlined: Ds ---
function Ds() {
  const e = ts();
  e?.connected && e.emit("device:requestPushNotifications");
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

// --- inlined: Oc ---
let Oc = null;

// --- inlined: YC ---
function YC() {
  Oc != null && (clearInterval(Oc), Oc = null);
}

// --- inlined: Pf ---
let Pf = null;

// --- inlined: Rs ---
let Rs = null;

// --- inlined: pc ---
let pc = 0;

// --- inlined: CU ---
const CU = 3e4;

// --- inlined: _U ---
async function _U(e, t) {
  const r = String(e || "").trim();
  !r || typeof window.api?.updateAccount != "function" || (await window.api.updateAccount({
    id: r,
    ...t
  }));
}

// --- inlined: Jb ---
async function Jb(e, {
  allowRecoverInvalid: t = !0
} = {}) {
  const r = String(e?.client_id || e?.id || e?.accountId || "").trim();
  if (!r) return;
  const o = e?.ok === !0,
    n = {
      loginCheckUpdatedAt: new Date().toISOString()
    };
  if (o) {
    if (t) {
      n.sessionValid = !0;
      const i = String(e?.nickname || "").trim(),
        a = String(e?.avatar || "").trim();
      i && (n.goofishNickname = i), a && (n.goofishAvatar = a);
    }
  } else n.sessionValid = !1;
  try {
    await _U(r, n);
  } catch (i) {
    console.warn("[账号登录检测] 写回本机状态失败", r, i?.message || i);
  }
}

// --- inlined: AU ---
async function AU(e, t = {}) {
  const r = Array.isArray(e) ? e.map(f => ({
      row: f,
      id: String(f?.id || "").trim()
    })).filter(f => f.id) : [],
    o = f => {
      if (typeof t.onProgress == "function") try {
        t.onProgress({
          phase: String(f.phase || ""),
          done: Math.max(0, Number(f.done) || 0),
          total: Math.max(0, Number(f.total) || r.length),
          ...(f.label ? {
            label: String(f.label)
          } : {})
        });
      } catch {}
    },
    n = [];
  if (!r.length) return {
    mtopFailed: [],
    results: n
  };
  const i = t.allowRecoverInvalid !== !1,
    a = new Map(r.map(f => [f.id, f.row])),
    s = r.map(f => f.id);
  o({
    phase: "mtop",
    done: 0,
    total: s.length,
    label: "本机检测中…"
  });
  const l = window.api?.sxjkMtopVerifyLoginBatch;
  if (typeof l != "function") {
    for (const {
      id: f,
      row: h
    } of r) n.push({
      id: f,
      row: h,
      ok: !1,
      outcome: "unknown",
      mtopRawJson: null,
      errorFlat: "当前环境无法本机检测登录",
      sessionValid: !1
    });
    return o({
      phase: "done",
      done: s.length,
      total: s.length
    }), {
      mtopFailed: r.map(f => f.row),
      results: n
    };
  }
  let c = null;
  try {
    c = await l({
      accountIds: s,
      client_ids: s
    });
  } catch (f) {
    const h = String(f?.msg || f?.message || f || "本机检测失败").trim();
    for (const {
      id: m,
      row: v
    } of r) n.push({
      id: m,
      row: v,
      ok: !1,
      outcome: "unknown",
      mtopRawJson: null,
      errorFlat: h,
      sessionValid: !1
    });
    return o({
      phase: "done",
      done: s.length,
      total: s.length
    }), {
      mtopFailed: r.map(m => m.row),
      results: n
    };
  }
  const d = Array.isArray(c?.results) ? c.results : [],
    u = new Set();
  let p = 0;
  for (const f of d) {
    const h = String(f?.client_id || f?.accountId || f?.id || "").trim();
    if (!h) continue;
    u.add(h);
    const m = a.get(h) || {
        id: h
      },
      v = f?.ok === !0;
    await Jb(f, {
      allowRecoverInvalid: i
    }), p += 1, o({
      phase: "mtop",
      done: p,
      total: s.length,
      label: String(f?.nickname || m?.goofishNickname || m?.name || h).trim()
    }), n.push({
      id: h,
      row: m,
      ok: v,
      outcome: String(f?.outcome || (v ? "ok" : "mtop_fail")),
      mtopRawJson: null,
      errorFlat: v ? "" : String(f?.hint || "").trim() || "登录无效",
      sessionValid: v && i,
      nickname: String(f?.nickname || "").trim(),
      avatar: String(f?.avatar || "").trim()
    });
  }
  for (const {
    id: f,
    row: h
  } of r) u.has(f) || (await Jb({
    id: f,
    ok: !1
  }, {
    allowRecoverInvalid: i
  }), n.push({
    id: f,
    row: h,
    ok: !1,
    outcome: "no_cookie",
    mtopRawJson: null,
    errorFlat: "本机无 Cookie，请重新登录",
    sessionValid: !1
  }));
  return o({
    phase: "done",
    done: s.length,
    total: s.length
  }), {
    mtopFailed: n.filter(f => !f.ok).map(f => f.row),
    results: n
  };
}

// --- inlined: XC ---
async function XC(e = {}) {
  const t = Date.now();
  return Rs || (!e.force && pc > 0 && t - pc < CU ? {
    ok: !0,
    skipped: !0,
    checked: 0
  } : typeof window.api?.listAccounts != "function" ? {
    ok: !1,
    checked: 0,
    error: "缺少 listAccounts"
  } : (Rs = (async () => {
    try {
      const r = await window.api.listAccounts(),
        o = r?.ok && Array.isArray(r.items) ? r.items : [];
      if (!o.length) return pc = Date.now(), {
        ok: !0,
        checked: 0
      };
      const {
        mtopFailed: n
      } = await AU(o, {
        renewFirst: e.renewFirst === !0,
        allowRecoverInvalid: e.allowRecoverInvalid !== !1,
        ...(typeof e.onProgress == "function" ? {
          onProgress: e.onProgress
        } : {})
      });
      pc = Date.now();
      try {
        window.dispatchEvent(new CustomEvent(SU));
      } catch {}
      return {
        ok: !0,
        checked: o.length,
        expired: n.length
      };
    } catch (r) {
      return {
        ok: !1,
        checked: 0,
        error: String(r?.message || r)
      };
    } finally {
      Rs = null;
    }
  })(), Rs));
}

// --- inlined: IU ---
async function IU() {
  try {
    await XC({
      renewFirst: !1,
      allowRecoverInvalid: !0
    });
  } catch (e) {
    console.warn("[账号过期检测] 定时静默检测失败", e?.message || e);
  }
}

// --- inlined: kU ---
const kU = 60 * 60 * 1e3;

// --- inlined: EU ---
function EU() {
  YC(), !(typeof window > "u" || typeof window.api?.listAccounts != "function") && (Oc = setInterval(() => {
    Pf || (Pf = IU().finally(() => {
      Pf = null;
    }));
  }, kU));
}

// --- inlined: NA ---
async function NA() {
  if (typeof window.api?.sxjkAccountsPartitionMh5WarmupReady != "function") return {
    ok: !0,
    ready: !0
  };
  try {
    return await window.api.sxjkAccountsPartitionMh5WarmupReady();
  } catch {
    return {
      ok: !1,
      ready: !1
    };
  }
}

// --- inlined: Af ---
const Af = "sxjk_cloud_migrated_v1";

// --- inlined: Kx ---
function Kx(e) {
  return it.get("/app/xy-sxjk/pcListenTasks/list", {}, e);
}

// --- inlined: qx ---
function qx(e) {
  return it.get("/app/xy-sxjk/pcAccounts/list", {}, e);
}

// --- inlined: $A ---
function $A(e, t) {
  return it.post("/app/xy-sxjk/pcListenTasks/bulkImport", e, t);
}

// --- inlined: EA ---
function EA(e, t) {
  return it.post("/app/xy-sxjk/pcAccounts/bulkImport", e, t);
}

// --- inlined: oU ---
async function oU() {
  try {
    if (localStorage.getItem(Af) === "1") return;
  } catch {
    return;
  }
  let e = [],
    t = [];
  try {
    const o = await Kx({
      custom: {
        silentError: !0
      }
    });
    e = Array.isArray(o?.items) ? o.items : [];
    const n = await qx({
      custom: {
        silentError: !0
      }
    });
    t = Array.isArray(n?.items) ? n.items : [];
  } catch (o) {
    console.warn("[sxjkCloudMigrate] 读取云端失败", o);
    return;
  }
  const r = t.length > 0 && t.every(o => !String(o?.nickname || o?.account || "").trim());
  if (e.length && t.length && !r) {
    try {
      localStorage.setItem(Af, "1");
    } catch {}
    return;
  }
  if (!e.length && typeof window.api?.getSxjkListenTasks == "function") try {
    const o = await window.api.getSxjkListenTasks(),
      n = Array.isArray(o?.tasks) ? o.tasks : [];
    n.length && (await $A({
      items: n
    }, {
      custom: {
        silentError: !0
      }
    }));
  } catch (o) {
    console.warn("[sxjkCloudMigrate] 任务导入", o);
  }
  if ((!t.length || r) && typeof window.api?.listAccounts == "function") try {
    const o = await window.api.listAccounts(),
      n = Array.isArray(o?.items) ? o.items : [];
    if (n.length) {
      const i = n.map(a => Xx(a));
      await EA({
        items: i
      }, {
        custom: {
          silentError: !0
        }
      });
    }
  } catch (o) {
    console.warn("[sxjkCloudMigrate] 账号导入", o);
  }
  try {
    localStorage.setItem(Af, "1");
  } catch {}
}

// --- inlined: Zs ---
let Zs = 0;

// --- inlined: Ca ---
let Ca = null;

// --- inlined: ii ---
let ii = {
  sellerKeys: [],
  sellerKeyRows: [],
  loadedAt: 0
};

// --- inlined: Nh ---
let Nh = new Set();

// --- inlined: L0 ---
const L0 = new Set();

// --- inlined: cC ---
function cC() {
  for (const e of L0) try {
    e();
  } catch {}
}

// --- inlined: WH ---
function WH() {
  M0 = !1, Fa != null && (clearInterval(Fa), Fa = null), Zs += 1, Ca = null, ii = {
    sellerKeys: [],
    sellerKeyRows: [],
    loadedAt: 0
  }, Nh = new Set(), cC();
}

// --- inlined: en ---
const en = U(!1);

// --- inlined: Ls ---
const Ls = U("1.0.0");

// --- inlined: FS ---
const FS = U("");

// --- inlined: DS ---
const DS = U([]);

// --- inlined: Hi ---
const Hi = U(!1);

// --- inlined: ji ---
const ji = U(0);

// --- inlined: zS ---
const zS = U(null);

// --- inlined: qa ---
const qa = U(!1);

// --- inlined: Eo ---
const Eo = U(!1);

// --- inlined: $h ---
const $h = U(!1);

// --- inlined: R0 ---
function R0(e) {
  if (console.log("[Updater] ========== showUpdateDialog 被调用 =========="), console.log("[Updater] 更新信息:", e), console.log("[Updater] 当前弹窗状态:", en.value), console.log("[Updater] 用户是否已关闭:", Eo.value), en.value) {
    console.log("[Updater] 弹窗已显示，跳过重复显示");
    return;
  }
  if (Eo.value) {
    console.log("[Updater] 用户已关闭弹窗，不再自动显示");
    return;
  }
  if (!e?.version) {
    console.error("[Updater] 更新信息无效，无法显示弹窗");
    return;
  }
  FS.value = e.version, DS.value = Array.isArray(e.releaseNotes) ? e.releaseNotes : e.releaseNotes ? [e.releaseNotes] : [], $h.value = !!e.mandatory, zS.value = e, Hi.value = !1, ji.value = 0, qa.value = !1, Eo.value = !1, console.log("[Updater] 设置 updateVisible = true"), en.value = !0, console.log("[Updater] updateVisible 当前值:", en.value), console.log("[Updater] ===================================");
  // 这个版本已经下载好（比如关掉弹窗后又弹出）：直接显示「立即安装」，不要回到「立即下载」
  window.api?.getUpdateState?.().then(t => {
    t?.state?.downloaded && t.state.version === e.version && (Hi.value = !1, ji.value = 100);
  }).catch(() => {});
}

// --- inlined: hf ---
let hf = !1;

// --- inlined: Qs ---
let Qs = null;

// --- inlined: Rh ---
function Rh() {
  if (console.log("[Updater] 开始初始化更新监听器..."), console.log("[Updater] window.api 存在:", !!window.api), console.log("[Updater] 监听器已注册:", hf), !window.api) {
    console.warn("[Updater] window.api 不存在，延迟重试"), setTimeout(Rh, 100);
    return;
  }
  if (hf) {
    console.log("[Updater] 监听器已注册，跳过重复注册");
    return;
  }
  window.api.onUpdateAvailable ? (console.log("[Updater] ✅ 注册 update-available 监听器"), window.api.onUpdateAvailable(e => {
    console.log("[Updater] ========== 收到更新可用事件 =========="), console.log("[Updater] 事件信息:", e), console.log("[Updater] 版本号:", e?.version);
    const t = !!e?.mandatory;
    !en.value && (!Eo.value || t) ? (Eo.value = !1, R0(e)) : console.log("[Updater] 弹窗已显示或用户已关闭，跳过显示"), console.log("[Updater] ===================================");
  }), console.log("[Updater] ✅ update-available 监听器注册完成")) : console.warn("[Updater] ❌ window.api.onUpdateAvailable 不存在"), window.api.onUpdateDownloadProgress && window.api.onUpdateDownloadProgress(e => {
    qa.value || (Hi.value = !0, ji.value = e.percent || 0);
  }), window.api.onUpdateDownloaded && window.api.onUpdateDownloaded(e => {
    if (qa.value) {
      Hi.value = !1, ji.value = 0;
      return;
    }
    Hi.value = !1, ji.value = 100;
  }), hf = !0, Qs || (Qs = setInterval(async () => {
    if (!(en.value || Eo.value) && window.api?.getUpdateState) try {
      const e = await window.api.getUpdateState();
      e?.ok && e.state?.available && e.state?.version && !en.value && (!Eo.value || e.state?.mandatory) && (console.log("[Updater] 轮询发现更新，显示弹窗"), R0({
        version: e.state.version,
        releaseDate: e.state.releaseDate,
        releaseNotes: e.state.releaseNotes || [],
        mandatory: !!e.state.mandatory
      }));
    } catch {}
  }, 3e3));
}

// --- inlined: OS ---
function OS() {
  window.api ? (console.log("[Updater] ✅ window.api 已准备好，立即注册更新监听器"), Rh()) : (console.log("[Updater] ⏳ window.api 未准备好，100ms 后重试..."), setTimeout(OS, 100));
}

// --- inlined: KN ---
function KN() {
  console.log("[Updater] 用户点击立即下载"), window.api?.downloadUpdate ? (window.api.downloadUpdate(), Hi.value = !0, ji.value = 0, qa.value = !1) : console.error("[Updater] downloadUpdate API 不存在");
}

// --- inlined: XN ---
function XN() {
  console.log("[Updater] 用户点击立即安装"), window.api?.quitAndInstall && window.api.quitAndInstall();
}

// --- inlined: YN ---
function YN() {
  if ($h.value) {
    console.log("[Updater] 强制更新，忽略稍后");
    return;
  }
  console.log("[Updater] 用户选择稍后提醒"), en.value = !1, Eo.value = !0, console.log("[Updater] 已标记为关闭，不再自动显示弹窗");
}

// --- inlined: QN ---
function QN() {
  console.log("[Updater] 用户取消下载"), qa.value = !0, en.value = !1, Hi.value = !1, ji.value = 0, window.api?.cancelUpdateDownload && window.api.cancelUpdateDownload(), console.log("[Updater] 下载已取消，对话框已关闭");
}

// --- inlined: ZN ---
async function ZN() {
  if (window.api?.getAppVersion) try {
    const e = await window.api.getAppVersion();
    return Ls.value = e || "1.0.0", console.log("[Updater] 当前应用版本:", Ls.value), Ls.value;
  } catch (e) {
    return console.error("[Updater] 获取版本号失败:", e), Ls.value = "1.0.0", "1.0.0";
  }
  return "1.0.0";
}

// --- inlined: JN ---
function JN() {
  window.api?.checkForUpdates ? (console.log("[Updater] 手动检查更新"), Eo.value = !1, window.api.checkForUpdates()) : console.error("[Updater] checkForUpdates API 不存在");
}

// --- inlined: e9 ---
function e9() {
  Qs && (clearInterval(Qs), Qs = null);
}

// --- inlined: MS ---
function MS() {
  return {
    updateVisible: en,
    currentVersion: Ls,
    latestVersion: FS,
    updateNotes: DS,
    downloading: Hi,
    downloadProgress: ji,
    updateInfo: zS,
    downloadCancelled: qa,
    updateDismissed: Eo,
    updateMandatory: $h,
    showUpdateDialog: R0,
    initUpdateCheckListeners: Rh,
    tryRegisterUpdateListener: OS,
    handleUpdateDownload: KN,
    handleUpdateInstall: XN,
    handleUpdateLater: YN,
    handleUpdateCancel: QN,
    getCurrentVersion: ZN,
    checkForUpdates: JN,
    cleanup: e9
  };
}

// --- inlined: El ---
async function El(e = {}) {
  const t = {
    ...e
  };
  if (t.app_version != null && String(t.app_version).trim()) return t;
  try {
    if (typeof window < "u" && window.api?.getAppVersion) {
      const r = await window.api.getAppVersion();
      r != null && String(r).trim() !== "" && (t.app_version = String(r).trim());
    }
  } catch {}
  return t;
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

// --- inlined: Gf ---
let Gf = "";

// --- inlined: Wi ---
let Wi = null;

// --- inlined: Na ---
let Na = 0;

// --- inlined: Kf ---
const Kf = new Set();

// --- inlined: Cp ---
function Cp(e) {
  for (const t of Kf) try {
    t(e);
  } catch {}
}

// --- inlined: Cc ---
function Cc() {
  Xr && (Xr.removeAllListeners(), Xr.disconnect(), Xr = null, Gf = ""), Wi = null, Na = 0, Cp(!1);
}

// --- inlined: gp ---
function gp() {
  const e = "0";
  if (String(e).trim() === "") return !1;
  const t = String(e).trim().toLowerCase();
  return t === "1" || t === "true" || t === "yes" || t === "on";
}

// --- inlined: Y2 ---
function Y2(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}

// --- inlined: Px ---
var Px = {
  exports: {}
};

// --- inlined: E_ ---
var E_ = Px.exports;

// --- inlined: rl ---
const rl = Y2(E_);

// --- inlined: Uf ---
function Uf(e, t) {
  if (!gp()) return e;
  const r = t?.["x-response-encrypted"] ?? t?.["X-Response-Encrypted"];
  if (String(r) !== "1") return e;
  const o = "qyJz7W5jGtVqKmXw";
  if (String(o).trim() === "") return console.warn("[apiCrypto] 收到 X-Response-Encrypted: 1 但未配置 VITE_API_ENC_SECRET，跳过解密"), e;
  const n = typeof e == "string" ? e : e && typeof e == "object" && typeof e.payload == "string" ? e.payload : null;
  if (n == null) return console.warn("[apiCrypto] 加密响应体需为 string 或 { payload: string }"), e;
  try {
    const i = rl.AES.decrypt(n, String(o).trim()).toString(rl.enc.Utf8);
    if (!i) throw new Error("解密结果为空，请确认 VITE_API_ENC_SECRET 与后端一致且密文为 CryptoJS 默认格式");
    return JSON.parse(i);
  } catch (i) {
    throw console.error("[apiCrypto] 响应解密失败", i), new Error("接口响应解密失败");
  }
}

// --- inlined: SA ---
function SA(e) {
  return !gp() || !e || typeof e != "object" || e.xSocketEncrypted !== 1 && e.xSocketEncrypted !== "1" ? e : Uf({
    payload: typeof e.payload == "string" ? e.payload : ""
  }, {
    "X-Response-Encrypted": "1"
  });
}

// --- inlined: Sy ---
function Sy(e) {
  try {
    return SA(e);
  } catch (t) {
    throw console.warn("[AppSocket] 推送解密失败", t), t;
  }
}

// --- inlined: um ---
function um(e) {
  const t = Sy(e);
  if (!t || typeof t != "object") throw new Error("INVALID_ENVELOPE");
  if (t.code !== 200) {
    const r = new Error(t.msg || "请求失败");
    throw r.code = t.code, r.data = t.data, r;
  }
  return t.data;
}

// --- inlined: i4 ---
function i4({
  timeoutMs: e = 15e3,
  allowCache: t = !0
} = {}) {
  return new Promise((r, o) => {
    const n = ts();
    if (!n) {
      o(new Error("NO_SOCKET"));
      return;
    }
    if (t && Wi && Date.now() - Na < 8e3) try {
      r(um(Wi));
      return;
    } catch (d) {
      o(d);
      return;
    }
    let a = !1;
    const s = d => {
        if (!a) try {
          const u = um(d);
          a = !0, clearTimeout(l), n.off("app:user:checkDeviceCode", s), r(u);
        } catch (u) {
          a = !0, clearTimeout(l), n.off("app:user:checkDeviceCode", s), o(u);
        }
      },
      l = setTimeout(() => {
        a || (a = !0, n.off("app:user:checkDeviceCode", s), o(new Error("SOCKET_CHECK_TIMEOUT")));
      }, e);
    n.on("app:user:checkDeviceCode", s);
    const c = () => n.emit("device:requestCheck");
    n.connected ? c() : n.once("connect", c);
  });
}

// --- inlined: Bl ---
function Bl() {
  Wi = null, Na = 0;
}

// --- inlined: kp ---
function kp(e) {
  return typeof e != "function" ? () => {} : (Kf.add(e), e(!!Xr?.connected), () => {
    Kf.delete(e);
  });
}

// --- inlined: s4 ---
const s4 = Object.freeze(Object.defineProperty({
  __proto__: null,
  disconnectAppPresenceSocket: Cc,
  ensureAppPresenceSocket: _p,
  fetchCheckDeviceCodeViaSocket: i4,
  getAppPresenceSocket: ts,
  invalidateCheckDeviceSocketCache: Bl,
  requestPushNotificationFlush: Ds,
  subscribePresenceSocketStatus: kp
}, Symbol.toStringTag, {
  value: "Module"
}));

// --- inlined: Ff ---
async function Ff(e, t) {
  const r = await El(e);
  return it.post("/app/user/checkDeviceCode", r, t);
}

// --- inlined: sp ---
async function sp(e, t) {
  const r = await El(e),
    {
      fetchCheckDeviceCodeViaSocket: o,
      getAppPresenceSocket: n,
      ensureAppPresenceSocket: i
    } = await Xt(async () => {
      const {
        fetchCheckDeviceCodeViaSocket: s,
        getAppPresenceSocket: l,
        ensureAppPresenceSocket: c
      } = await Promise.resolve().then(() => s4);
      return {
        fetchCheckDeviceCodeViaSocket: s,
        getAppPresenceSocket: l,
        ensureAppPresenceSocket: c
      };
    }, void 0, import.meta.url);
  if (!n() && r.device_code && i(String(r.device_code), r.app_version != null ? String(r.app_version) : ""), !n()) return await Ff(r, t);
  const a = t?.custom?.allowSocketCache !== !1;
  try {
    return await o({
      timeoutMs: 15e3,
      allowCache: a
    });
  } catch (s) {
    return t?.custom?.silentError || console.warn("[user] checkDeviceCode Socket 未成功，回退 HTTP:", s?.message || s), await Ff(r, t);
  }
}

// --- inlined: Kb ---
let Kb = "";

// --- inlined: Xb ---
let Xb = 0;

// --- inlined: rU ---
const rU = 8e3;

// --- inlined: tU ---
function tU(e) {
  if (!e?.ok || !e.deviceInfo) return null;
  const t = e.deviceInfo;
  return {
    device: t.device,
    deviceType: t.deviceType,
    deviceModel: t.deviceModel,
    ...(t.device_detail != null ? {
      device_detail: t.device_detail
    } : {}),
    ...(t.platform != null ? {
      platform: t.platform
    } : {}),
    ...(t.arch != null ? {
      arch: t.arch
    } : {}),
    ...(t.hostname != null ? {
      hostname: t.hostname
    } : {})
  };
}

// --- inlined: Ex ---
async function Ex(e) {
  const t = await El(e);
  return it.post("/app/user/reportDeviceInfo", t);
}

// --- inlined: X0 ---
function X0(e, t = {}) {
  if (!e || typeof window > "u") return;
  const r = Date.now();
  !t.bypassDedupe && e === Kb && r - Xb < rU || (Kb = e, Xb = r, queueMicrotask(() => {
    (async () => {
      try {
        if (!window.api?.getDeviceInfo) return;
        const o = await window.api.getDeviceInfo(),
          n = tU(o);
        if (!n) return;
        await Ex({
          device_code: e,
          device_info: n,
          app_product: si
        });
      } catch (o) {
        console.warn("[DeviceInfoReport] 上报失败（已忽略）:", o?.message || o);
      }
    })();
  }));
}

// --- inlined: Ix ---
async function Ix(e) {
  const t = await El(e);
  return it.post("/app/user/registerDevice", t);
}

// --- inlined: Yc ---
function Yc(e) {
  return e ? (e.code ?? e.response?.code ?? e.response?.data?.code) === "IP_BLOCKED" : !1;
}

// --- inlined: Yv ---
let Yv = !1;

// --- inlined: Xf ---
const Xf = Object.freeze(Object.defineProperty({
  __proto__: null,
  useUserStore: ro
}, Symbol.toStringTag, {
  value: "Module"
}));

// --- inlined: Gs ---
const Gs = U(!1);

// --- inlined: Qc ---
function Qc(e) {
  if (!Yv) {
    Yv = !0;
    try {
      localStorage.removeItem("token"), sessionStorage.removeItem("token");
    } catch {}
    Xt(async () => {
      const {
        useUserStore: t
      } = await Promise.resolve().then(() => Xf);
      return {
        useUserStore: t
      };
    }, void 0, import.meta.url).then(({
      useUserStore: t
    }) => {
      try {
        t().logout();
      } catch {}
    }).catch(() => {}), Gs.value = !0;
  }
}

// --- inlined: Xs ---
const Xs = 1165;

// --- inlined: Ys ---
const Ys = 700;

// --- inlined: As ---
let As = null;

// --- inlined: Kr ---
let Kr = null;

// --- inlined: wi ---
const wi = U(!!Kr);

// --- inlined: yi ---
const yi = U(Kr ? {
  ...Kr
} : {});

// --- inlined: n9 ---
function n9(e = {}, t) {
  return it.post("/app/sxjk-page-notice/queryMap", {
    app_product: si,
    ...e
  }, t);
}

// --- inlined: NS ---
function NS() {
  async function e({
    force: n = !1
  } = {}) {
    return As || (n && (Kr = null, wi.value = !1), !n && Kr ? (yi.value = {
      ...Kr
    }, wi.value = !0, Kr) : (As = n9().then(i => (Kr = i && typeof i == "object" ? i : {}, yi.value = {
      ...Kr
    }, wi.value = !0, Kr)).catch(i => (console.warn("[useSxjkPageNotices] 加载失败", i), Kr = {}, yi.value = {}, wi.value = !0, Kr)).finally(() => {
      As = null;
    }), As));
  }
  function t(n) {
    const i = String(n ?? "").trim();
    if (!i) return null;
    const a = yi.value[i];
    return a?.mainText ? a : null;
  }
  function r() {
    Kr = null, wi.value = !1, yi.value = {};
  }
  function o(n) {
    const i = n && typeof n == "object" ? n : {};
    return i.map && typeof i.map == "object" ? (Kr = {
      ...i.map
    }, yi.value = {
      ...Kr
    }, wi.value = !0, Promise.resolve(Kr)) : (r(), e({
      force: !0
    }));
  }
  return {
    map: yi,
    loaded: wi,
    ensureLoaded: e,
    getNotice: t,
    invalidateSxjkPageNoticeCache: r,
    applyPageNoticeFromSocket: o
  };
}

// --- inlined: i9 ---
const i9 = Object.freeze(Object.defineProperty({
  __proto__: null,
  useSxjkPageNotices: NS
}, Symbol.toStringTag, {
  value: "Module"
}));

// --- inlined: Va ---
let Va = null;

// --- inlined: IS ---
function IS(e) {
  Va = e;
}

// --- inlined: hs ---
let hs = null;

// --- inlined: UC ---
function UC(e) {
  hs = e;
}

// --- inlined: If ---
let If = "";

// --- inlined: Ef ---
let Ef = 0;

// --- inlined: aU ---
const aU = 5e3;

// --- inlined: Yb ---
const Yb = {
  greeting: "完成后可在钉钉再点一次打招呼。",
  lock_order: "验证通过后可在钉钉再点一次锁单。",
  manual_connect: "验证通过后关闭窗口，再点「连接私聊」即可。",
  warmup: "验证通过后关闭窗口，系统将自动继续连接私聊。"
};

// --- inlined: Qn ---
const Qn = "已打开闲鱼验证窗口：请把滑块拖到最右边完成验证，然后关闭该窗口。";

// --- inlined: An ---
function An() {
  return Va;
}

// --- inlined: sU ---
function sU(e = {}) {
  const t = String(e?.accountId || "").trim(),
    r = String(e?.source || "").trim(),
    o = e?.bannerShown === !0,
    n = Date.now();
  if (t && t === If && n - Ef < aU) return;
  if (e?.fallback !== !0 && o && (r === "greeting" || r === "lock_order")) {
    Ef = n, If = t;
    const l = Yb[r] || "",
      c = l ? `${Qn} ${l}` : Qn;
    (e?.messageApi ?? An())?.warning?.(c, {
      duration: 8e3
    });
    return;
  }
  if (e?.fallback !== !0) return;
  Ef = n, If = t;
  const i = Yb[r] || "",
    a = i ? `${Qn} ${i}` : Qn;
  (e?.messageApi ?? An())?.warning?.(a, {
    duration: 8e3
  });
}

// --- inlined: lU ---
function lU(e) {
  return typeof window > "u" || typeof window.api?.onSxjkGoofishImVerifyOpened != "function" ? () => {} : window.api.onSxjkGoofishImVerifyOpened(t => {
    sU({
      accountId: t?.accountId,
      source: t?.source,
      fallback: t?.fallback === !0,
      bannerShown: t?.bannerShown === !0,
      messageApi: e
    });
  });
}

// --- inlined: cc ---
const cc = {
  started: !1,
  running: !1
};

// --- inlined: $0 (source views) ---
const $0 = {
  "/home": () => Xt(() => import("@/views/Home.vue"), void 0, import.meta.url),
  "/profile": () => Xt(() => import("@/views/Profile.vue"), void 0, import.meta.url),
  "/settings": () => Xt(() => import("@/views/Settings.vue"), void 0, import.meta.url),
  "/accounts": () => Xt(() => import("@/views/Accounts.vue"), void 0, import.meta.url),
  "/tasks": () => Xt(() => import("@/views/Tasks.vue"), void 0, import.meta.url),
  "/shop-monitors": () => Xt(() => import("@/views/ShopMonitors.vue"), void 0, import.meta.url),
  "/basic-config": () => Xt(() => import("@/views/BasicConfig.vue"), void 0, import.meta.url),
  "/logs": () => Xt(() => import("@/views/Logs.vue"), void 0, import.meta.url)
};

// --- inlined: EN ---
function EN(e) {
  return new Promise(t => {
    const r = () => e().finally(t);
    typeof requestIdleCallback == "function" ? requestIdleCallback(r, {
      timeout: 4e3
    }) : setTimeout(r, 48);
  });
}

// --- inlined: IN ---
function IN({
  skipPath: e = ""
} = {}) {
  if (cc.started) return;
  cc.started = !0;
  const t = String(e || "").trim(),
    r = Object.entries($0).filter(([o]) => o !== t);
  r.length && (cc.running = !0, (async () => {
    for (const [, o] of r) try {
      await EN(() => o());
    } catch (n) {
      console.warn("[prefetch] 预载页面失败", n);
    }
    cc.running = !1;
  })());
}

// --- inlined: Ri ---
let Ri = null;

// --- inlined: nU ---
function nU() {
  typeof window.api?.onSxjkBackendBridgeRequest == "function" && (typeof Ri == "function" && (Ri(), Ri = null), Ri = window.api.onSxjkBackendBridgeRequest(async ({
    requestId: e,
    path: t,
    body: r
  }) => {
    try {
      const o = await it.post(String(t || ""), r ?? {}, {
        custom: {
          silentError: !0
        }
      });
      window.api.replySxjkBackendBridge(e, {
        ok: !0,
        data: o
      });
    } catch (o) {
      window.api.replySxjkBackendBridge(e, {
        ok: !1,
        error: xt(o) || "请求失败"
      });
    }
  }));
}

// --- inlined: Wl ---
let Wl = !1;

// --- inlined: Ul ---
const Ul = new Set();

// --- inlined: jl ---
let jl = null;

// --- inlined: UA ---
function UA(e = {}) {
  const t = String(e?.accountId || e?.clientId || "").trim();
  t ? Wl || Ul.add(t) : (Wl = !0, Ul.clear()), jl != null && clearTimeout(jl), jl = setTimeout(() => {
    jl = null;
    const r = Wl,
      o = r ? null : [...Ul];
    Wl = !1, Ul.clear(), !(!r && (!o || !o.length)) && Lc({
      force: !0,
      ...(r ? {} : {
        clientIds: o
      })
    });
  }, 1500);
}

// --- inlined: iU ---
function iU() {
  typeof Ri == "function" && (Ri(), Ri = null);
}

// --- inlined: PU ---
const PU = {
  class: "app-provider-root"
};

// --- inlined: BU ---
const BU = {
  class: "app-layout-root"
};

export default {
  __name: "App",
  setup(e) {
    const t = pd(),
      r = tp(),
      o = ro(),
      n = Hd(),
      i = L(() => r.path === "/activation" || r.name === "activation");
    async function a() {
      if (typeof window.api?.listAccounts == "function") {
        await LA();
        try {
          await KA();
        } catch (we) {
          console.warn("[App] 云端账号落盘本机失败", we);
        }
      }
    }
    function s(we) {
      Q0().applyFromSocket(we?.detail);
    }
    function l() {
      Ds();
    }
    let c = null,
      d = null;
    ct(() => o.token, (we, Ve) => {
      we ? (!String(Ve || "").trim() && (pC(), EU(), d || (d = (async () => {
        try {
          await a();
        } catch (qe) {
          console.warn("[App] 启动账号列表同步失败", qe);
        }
        const De = Promise.all([Oa().ensureBootstrapped({
          force: !0
        }), V0().ensureBootstrapped({
          force: !0
        })]).catch(qe => {
          console.warn("[App] 监听任务冷启动恢复失败", qe);
        });
        try {
          await NA(), Lc({
            force: !0
          }), await XC({
            renewFirst: !1,
            allowRecoverInvalid: !0
          });
          try {
            const qe = await window.api.listAccounts(),
              ot = qe?.ok && Array.isArray(qe.items) ? qe.items : [];
            r7(ot);
          } catch {}
        } catch (qe) {
          console.warn("[App] 启动 Cookie 同步或过期检测失败", qe);
        }
        await De;
      })().finally(() => {
        d = null;
      })), oU(), M()), Ds()) : (WH(), YC(), Oa().resetOnAuthLogout(), V0().resetOnAuthLogout(), Q0().resetOnAuthLogout(), n.reset());
    }, {
      immediate: !0
    });
    const {
        isDark: u,
        primaryColor: p,
        initTheme: g,
        initLayout: f,
        loadThemeFromConfig: h,
        registerThemeListener: m,
        removeThemeListener: v
      } = fa(),
      b = U({
        appName: "咸鱼外卖助手"
      }),
      x = U(""),
      {
        updateVisible: w,
        currentVersion: S,
        latestVersion: C,
        updateNotes: _,
        updateMandatory: k,
        downloading: E,
        downloadProgress: A,
        handleUpdateDownload: P,
        handleUpdateInstall: F,
        handleUpdateLater: R,
        handleUpdateCancel: I,
        getCurrentVersion: B,
        tryRegisterUpdateListener: W,
        cleanup: q
      } = MS();
    g(), f();
    function Y(we, Ve, He) {
      const De = parseInt(we.replace("#", ""), 16),
        qe = De >> 16 & 255,
        ot = De >> 8 & 255,
        Ut = De & 255,
        Gt = He ? 1 + Ve / 100 : 1 - Ve / 100,
        Ot = Math.min(255, Math.max(0, Math.round(qe * Gt))),
        nr = Math.min(255, Math.max(0, Math.round(ot * Gt))),
        fe = Math.min(255, Math.max(0, Math.round(Ut * Gt)));
      return "#" + ((1 << 24) + (Ot << 16) + (nr << 8) + fe).toString(16).slice(1);
    }
    const ue = L(() => u.value ? _h : null),
      xe = L(() => {
        const we = u.value,
          Ve = p.value;
        return {
          common: {
            primaryColor: Ve,
            primaryColorHover: Y(Ve, 10, we),
            primaryColorPressed: Y(Ve, -10, we),
            primaryColorSuppl: Y(Ve, 20, we)
          }
        };
      });
    m();
    const N = async () => {
      try {
        const we = await window.api.getDeviceId();
        if (!we || !we.ok || !we.deviceId) {
          console.error("[App] 获取设备码失败"), t.push("/activation");
          return;
        }
        const Ve = nl(we.deviceId);
        if (!Ve) {
          console.error("[App] 设备码为空"), t.push("/activation");
          return;
        }
        o.setDeviceCode(Ve);
        try {
          const De = typeof window.api?.getAppVersion == "function" ? await window.api.getAppVersion() : "";
          _p(Ve, typeof De == "string" ? De : "");
        } catch (De) {
          console.warn("[App] 长连接在线统计连接失败（可忽略，将自动重连）", De);
        }
        const He = await sp({
          device_code: Ve,
          app_product: si
        }, {
          custom: {
            allowSocketCache: !1,
            silentError: !0
          }
        });
        if (He?.registered && X0(Ve), !He || !He.registered) {
          console.log("[App] 设备码未注册，开始注册...");
          try {
            if (!(await Ix({
              device_code: Ve,
              app_product: si
            }, {
              custom: {
                silentError: !0
              }
            }))) {
              console.error("[App] 设备注册失败"), t.push("/activation");
              return;
            }
            X0(Ve, {
              bypassDedupe: !0
            }), console.log("[App] 设备注册成功，跳转到激活页面"), t.push("/activation");
            return;
          } catch (De) {
            if (Yc(De)) {
              Qc(De);
              return;
            }
            throw De;
          }
        }
        if (He.hasVip && He.token && He.userInfo) {
          console.log("[App] 设备有VIP，直接登录...");
          const De = He.token.replace("Bearer ", "");
          o.login(De, He.userInfo), Ds();
          return;
        }
        if (He.user && He.user.isDisabled) {
          console.log("[App] 账户已被封禁，跳转到激活页面显示封禁提示"), t.push("/activation");
          return;
        }
        console.log("[App] 设备需要激活，跳转到激活页面"), t.push("/activation");
      } catch (we) {
        if (Yc(we)) {
          Qc();
          return;
        }
        console.error("[App] 设备码检查失败:", we), t.push("/activation");
      }
    };
    async function V(we = Xs, Ve = Ys) {
      if (window.api?.setWindowSize) try {
        const He = await window.api.setWindowSize(we, Ve);
        He?.ok || console.warn("[App] 设置主窗口大小失败:", He?.error);
      } catch (He) {
        console.warn("[App] 设置主窗口大小出错:", He);
      }
    }
    async function M() {
      n.ensureFallbackMenus(), await n.refreshMenus(), await n.ensureCurrentPathAllowed(t);
    }
    async function X() {
      !o.token || i.value || (await M());
    }
    function Ae(we) {
      !o.token || i.value || Xt(async () => {
        const {
          useSxjkPageNotices: Ve
        } = await Promise.resolve().then(() => i9);
        return {
          useSxjkPageNotices: Ve
        };
      }, void 0, import.meta.url).then(({
        useSxjkPageNotices: Ve
      }) => {
        Ve().applyPageNoticeFromSocket(we?.detail);
      });
    }
    const Ne = {
      setup() {
        const we = bh();
        let Ve = null,
          He = null;
        return fr(() => {
          IS(we), UC(we), Ve = lU(we);
          const De = Oa();
          window.addEventListener("sxjk-seller-blacklist-updated", qe => {
            uC(qe?.detail);
          }), window.addEventListener("sxjk-listen-task-quick-cmd", qe => {
            De.applyListenTaskQuickCmdFromSocket(qe?.detail);
          }), window.addEventListener("sxjk-nav-menu-updated", () => {
            X();
          }), window.addEventListener("sxjk-page-notice-updated", qe => {
            Ae(qe);
          }), He = kp(qe => {
            qe && l();
          });
        }), Ma(() => {
          typeof Ve == "function" && (Ve(), Ve = null), typeof He == "function" && (He(), He = null);
        }), () => null;
      }
    };
    fr(() => {
      typeof window > "u" || (window.addEventListener("sxjk-push-notification", s), c = () => {
        window.removeEventListener("sxjk-push-notification", s);
      });
    }), fr(async () => {
      try {
        if (typeof window.api?.getAppVersion == "function") {
          const He = await window.api.getAppVersion();
          He != null && String(He).trim() && (x.value = String(He).trim());
        }
      } catch {}
      try {
        const dev = await window.api?.getDeviceId?.();
        if (dev?.ok && dev.deviceId) {
          const code = nl(dev.deviceId);
          if (code) {
            o.setDeviceCode(code);
            try {
              const ver = typeof window.api?.getAppVersion == "function" ? await window.api.getAppVersion() : "";
              _p(code, typeof ver === "string" ? ver : "");
            } catch {}
          }
        }
      } catch {}
      // 不依赖 o.token：分区就绪后，本机无登录态的账号用云端 mtop_cookie 补回
      void (async () => {
        try {
          await LA();
          const we = await restoreAccountLoginFromCloud();
          we?.restored && console.info("[App] 已从云端恢复账号登录态", we.restored);
        } catch (we) {
          console.warn("[App] 云端恢复账号登录态失败", we);
        }
      })();
      if (await B(), await M(), o.token && (IN({
        skipPath: r.path
      })), i.value) {
        if (o.token) {
          await t.replace(n.defaultPath);
          const He = t.resolve(n.defaultPath),
            De = He.meta?.window?.width ?? Xs,
            qe = He.meta?.window?.height ?? Ys;
          await V(De, qe), Ds();
        }
        return;
      }
      const we = r.meta?.window?.width ?? Xs,
        Ve = r.meta?.window?.height ?? Ys;
      await V(we, Ve);
      try {
        const He = await window.api.getAppConfig();
        He?.ok && He.config && (b.value = He.config);
      } catch (He) {
        console.error("加载应用配置失败:", He);
      }
      o.token && (await h());
    }), W();
    function $e() {
      Cc();
    }
    let ye = null,
      se = null;
    return fr(() => {
      typeof window < "u" && (nU(), window.__DISCONNECT_PRESENCE_SOCKET__ = () => {
        Cc();
      }, window.addEventListener("beforeunload", $e), o.bindBanStateSocketBridge(), ye = window.api?.onSxjkAccountCookiePersisted?.(we => {
        UA({
          accountId: we?.accountId || we?.clientId || ""
        });
      }) ?? null, se = window.api?.onSxjkAccountsMh5WarmupDone?.(() => {
        Lc({
          force: !0
        });
      }) ?? null);
    }), Ma(() => {
      if (c?.(), c = null, iU(), typeof ye == "function" && (ye(), ye = null), typeof se == "function" && (se(), se = null), typeof window < "u") {
        window.removeEventListener("beforeunload", $e), o.unbindBanStateSocketBridge();
        try {
          delete window.__DISCONNECT_PRESENCE_SOCKET__;
        } catch {}
        Cc();
      }
      v(), q();
    }), (we, Ve) => {
      const He = nx("RouterView");
      return Ee(), et(qt, null, [he($L), he(ErpLoginGate), he(wU), i.value ? (Ee(), kt(He, {
        key: 0
      })) : (Ee(), kt(Z(dh), {
        key: 1,
        theme: ue.value,
        locale: Z(jp),
        "date-locale": Z(Up),
        "theme-overrides": xe.value
      }, {
        default: Te(() => [re("div", PU, [he(Z(Gw), null, {
          default: Te(() => [he(Ne), he(Z(IF), null, {
            default: Te(() => [he(Z(QF), {
              "container-style": {
                top: "12px",
                right: "16px",
                left: "auto"
              }
            }, {
              default: Te(() => [re("div", BU, [he(z9, {
                "app-name": b.value.appName,
                "app-version": x.value
              }, null, 8, ["app-name", "app-version"]), he(K9)])]),
              _: 1
            })]),
            _: 1
          }), he(kL, {
            modelValue: Z(w),
            "onUpdate:modelValue": Ve[0] || (Ve[0] = De => tl(w) ? w.value = De : null),
            "current-version": Z(S),
            "latest-version": Z(C),
            "update-notes": Z(_),
            mandatory: Z(k),
            "download-progress": Z(A),
            downloading: Z(E),
            onDownload: Z(P),
            onInstall: Z(F),
            onLater: Z(R),
            onCancel: Z(I)
          }, null, 8, ["modelValue", "current-version", "latest-version", "update-notes", "mandatory", "download-progress", "downloading", "onDownload", "onInstall", "onLater", "onCancel"])]),
          _: 1
        })])]),
        _: 1
      }, 8, ["theme", "locale", "date-locale", "theme-overrides"]))], 64);
    };
  }
}
</script>
