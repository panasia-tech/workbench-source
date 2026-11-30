<script>
import { computed as L, ref as U, openBlock as Ee, createBlock as kt, unref as Z, withCtx as Te, createElementVNode as re, createVNode as he, createTextVNode as Pt, createElementBlock as et, toDisplayString as tr, createCommentVNode as _t } from 'vue'
import { NModal as vh, NButton as xr } from 'naive-ui'
import { useUserStore as ro } from '@/stores/user.js'
import { http as it } from '@/api/client.js'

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

// --- inlined: xU ---
const xU = {
  class: "sxjk-push-notification-footer"
};

// --- inlined: gU ---
const gU = {
  key: 0,
  class: "sxjk-push-notification-body"
};

// --- inlined: mU ---
const mU = {
  key: 0,
  class: "sxjk-push-notification-queue-hint"
};

// --- inlined: vU ---
const vU = {
  class: "sxjk-push-notification-rich-shell"
};

// --- inlined: bU ---
const bU = ["innerHTML"];

export default {
  __name: "SxjkPushNotificationGate",
  setup(e) {
    const {
        current: t,
        pendingCount: r,
        ackLoading: o,
        ackCurrent: n
      } = Q0(),
      i = L(() => !!t.value),
      a = L(() => String(t.value?.title || "").trim() || "通知");
    async function s() {
      await n();
    }
    return (l, c) => (Ee(), kt(Z(vh), {
      show: i.value,
      "mask-closable": !1,
      "close-on-esc": !1,
      closable: !1,
      preset: "card",
      title: a.value,
      class: "sxjk-push-notification-gate",
      style: {
        width: "min(92vw, 560px)"
      },
      bordered: !1
    }, {
      footer: Te(() => [re("div", xU, [he(Z(xr), {
        type: "primary",
        loading: Z(o),
        onClick: s
      }, {
        default: Te(() => [...(c[0] || (c[0] = [Pt("我知道了", -1)]))]),
        _: 1
      }, 8, ["loading"])])]),
      default: Te(() => [Z(t) ? (Ee(), et("div", gU, [Z(r) > 1 ? (Ee(), et("p", mU, " 还有 " + tr(Z(r) - 1) + " 条通知待确认 ", 1)) : _t("", !0), re("div", vU, [re("div", {
        class: "sxjk-push-notification-rich",
        innerHTML: Z(t).contentHtml
      }, null, 8, bU)])])) : _t("", !0)]),
      _: 1
    }, 8, ["show", "title"]));
  }
}
</script>
