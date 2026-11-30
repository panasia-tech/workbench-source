<script>
import { computed as L, ref as U, onMounted as fr, onUnmounted as Ma, openBlock as Ee, createElementBlock as et, normalizeClass as Io, createElementVNode as re, unref as Z, withDirectives as oo, vShow as Nn, toDisplayString as tr, createCommentVNode as _t, Fragment as qt } from 'vue'

// --- inlined: Kf ---
const Kf = new Set();

// --- inlined: Xr ---
let Xr = null;

// --- inlined: kp ---
function kp(e) {
  return typeof e != "function" ? () => {} : (Kf.add(e), e(!!Xr?.connected), () => {
    Kf.delete(e);
  });
}

// --- inlined: XL ---
const XL = {
  class: "app-brand-logo__mark-wrap"
};

// --- inlined: YL ---
const YL = {
  class: "app-brand-logo__mark",
  "aria-hidden": "true"
};

// --- inlined: GL ---
const GL = "" + new URL("image-BlIMAIGi.png", import.meta.url).href;

// --- inlined: QL ---
const QL = ["src"];

// --- inlined: ZL ---
const ZL = {
  class: "app-brand-logo__presence",
  title: "服务已连接",
  "aria-label": "服务已连接"
};

// --- inlined: JL ---
const JL = {
  class: "app-brand-logo__wordmark"
};

// --- inlined: eN ---
const eN = {
  key: 0,
  class: "app-brand-logo__compact-row"
};

// --- inlined: tN ---
const tN = {
  class: "app-brand-logo__compact-name"
};

// --- inlined: rN ---
const rN = {
  key: 0,
  class: "app-brand-logo__ver",
  "aria-hidden": "true"
};

// --- inlined: oN ---
const oN = {
  class: "app-brand-logo__line1-row"
};

// --- inlined: nN ---
const nN = {
  class: "app-brand-logo__line1"
};

// --- inlined: iN ---
const iN = {
  key: 0,
  class: "app-brand-logo__ver",
  "aria-hidden": "true"
};

// --- inlined: aN ---
const aN = {
  key: 0,
  class: "app-brand-logo__line2"
};

// --- inlined: KL ---
const KL = ["aria-label"];

export default {
  __name: "AppBrandLogo",
  props: {
    appName: {
      type: String,
      default: "咸鱼外卖助手"
    },
    appVersion: {
      type: String,
      default: ""
    },
    isDark: {
      type: Boolean,
      default: !0
    },
    compact: {
      type: Boolean,
      default: !1
    }
  },
  setup(e) {
    const t = e,
      r = L(() => {
        const a = t.appName || "";
        return a.length >= 2 && (a.endsWith("监控") || a.endsWith("助手")) ? {
          primary: a.slice(0, -2),
          secondary: a.slice(-2)
        } : {
          primary: a,
          secondary: ""
        };
      }),
      o = L(() => {
        const a = String(t.appVersion || "").trim();
        return a ? a.startsWith("v") ? a : `v${a}` : "";
      }),
      n = U(!1);
    let i = () => {};
    return fr(() => {
      i = kp(a => {
        n.value = a;
      });
    }), Ma(() => {
      i();
    }), (a, s) => (Ee(), et("div", {
      class: Io(["app-brand-logo", {
        "app-brand-logo--light": !e.isDark,
        "app-brand-logo--compact": e.compact
      }]),
      role: "img",
      "aria-label": e.appName
    }, [re("div", XL, [re("div", YL, [re("img", {
      class: "app-brand-logo__img",
      src: Z(GL),
      alt: ""
    }, null, 8, QL)]), oo(re("span", ZL, null, 512), [[Nn, n.value]])]), re("div", JL, [e.compact ? (Ee(), et("div", eN, [re("span", tN, tr(e.appName), 1), o.value ? (Ee(), et("span", rN, tr(o.value), 1)) : _t("", !0)])) : (Ee(), et(qt, {
      key: 1
    }, [re("div", oN, [re("div", nN, tr(r.value.primary), 1), o.value ? (Ee(), et("span", iN, tr(o.value), 1)) : _t("", !0)]), r.value.secondary ? (Ee(), et("div", aN, tr(r.value.secondary), 1)) : _t("", !0)], 64))])], 10, KL));
  }
}
</script>
