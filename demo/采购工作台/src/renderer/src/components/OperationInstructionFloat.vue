<script>
import { computed as L, ref as U, watch as ct, openBlock as Ee, createElementBlock as et, unref as Z, normalizeClass as Io, normalizeStyle as Vr, createElementVNode as re, createCommentVNode as _t, createTextVNode as Pt, toDisplayString as tr, withModifiers as rx, createBlock as kt, withCtx as Te, createVNode as he, Fragment as qt, renderList as zn } from 'vue'
import { storeToRefs as ox } from 'pinia'
import { NButton as xr, NTabs as wM, NTabPane as vM } from 'naive-ui'
import { useOperationFloatStore as O9 } from '@/stores/operationFloat.js'
import { useAppTheme as fa } from '@/composables/useAppTheme.js'
import { parseEmbedTabs as nb } from '@/utils/embed.js'

// --- inlined: H9 ---
const H9 = {
  key: 0,
  class: "op-float-title-ico",
  "aria-hidden": "true"
};

// --- inlined: N9 ---
const N9 = ["title"];

// --- inlined: j9 ---
const j9 = {
  key: 0,
  class: "op-float-embed-wrap"
};

// --- inlined: U9 ---
const U9 = ["src"];

// --- inlined: W9 ---
const W9 = {
  key: 1,
  class: "op-float-empty"
};

// --- inlined: V9 ---
const V9 = ["innerHTML"];

// --- inlined: q9 ---
const q9 = {
  key: 1,
  class: "op-float-empty"
};

// --- inlined: L9 ---
const L9 = ["aria-label"];

// --- inlined: M9 ---
const M9 = ["aria-hidden"];

export default {
  __name: "OperationInstructionFloat",
  setup(e) {
    const t = O9(),
      {
        isDark: r
      } = fa(),
      o = L(() => r.value ? "#1c1c22" : "#ffffff"),
      n = L(() => r.value ? "#26262e" : "#f4f4f6"),
      {
        active: i,
        minimized: a,
        item: s
      } = ox(t),
      l = L(() => !i.value || !s.value),
      c = [{
        width: "min(440px, calc(100vw - 32px))",
        rootMaxH: "min(72vh, 620px)",
        iframeH: "min(42vh, 400px)"
      }, {
        width: "min(560px, calc(100vw - 28px))",
        rootMaxH: "min(80vh, 720px)",
        iframeH: "min(50vh, 480px)"
      }, {
        width: "min(720px, calc(100vw - 24px))",
        rootMaxH: "min(88vh, 820px)",
        iframeH: "min(58vh, 560px)"
      }],
      d = U(0);
    ct(i, b => {
      b || (d.value = 0);
    });
    function u() {
      d.value < c.length - 1 && (d.value += 1);
    }
    function p() {
      d.value > 0 && (d.value -= 1);
    }
    const g = L(() => {
        const b = a.value ? c[0] : c[d.value],
          x = {
            backgroundColor: o.value,
            "--op-float-raised": n.value,
            "--op-root-max": b.rootMaxH,
            "--op-iframe-h": b.iframeH
          };
        return a.value ? x : {
          ...x,
          width: b.width,
          maxHeight: b.rootMaxH
        };
      }),
      f = L(() => ({
        backgroundColor: n.value
      })),
      h = L(() => a.value ? {} : {
        backgroundColor: o.value
      }),
      m = L(() => d.value >= c.length - 1),
      v = L(() => d.value <= 0);
    return (b, x) => (Ee(), et("div", {
      class: "op-float-portal",
      "aria-hidden": l.value
    }, [Z(i) && Z(s) ? (Ee(), et("div", {
      key: 0,
      class: Io(["op-float-root", {
        "is-minimized": Z(a)
      }]),
      style: Vr(g.value),
      role: "dialog",
      "aria-label": Z(s).title || "操作说明",
      onClick: x[5] || (x[5] = w => Z(a) && Z(t).expand())
    }, [re("div", {
      class: "op-float-header",
      style: Vr(f.value)
    }, [re("span", {
      class: "op-float-title",
      title: Z(s).title || "操作说明"
    }, [Z(a) ? (Ee(), et("span", H9, "📋")) : _t("", !0), Pt(" " + tr(Z(s).title || "操作说明"), 1)], 8, N9), re("div", {
      class: "op-float-actions",
      onClick: x[4] || (x[4] = rx(() => {}, ["stop"]))
    }, [Z(a) ? _t("", !0) : (Ee(), kt(Z(xr), {
      key: 0,
      quaternary: "",
      circle: "",
      size: "small",
      class: "op-float-head-btn",
      disabled: m.value,
      "aria-label": "放大窗口",
      onClick: x[0] || (x[0] = w => u())
    }, {
      icon: Te(() => [...(x[6] || (x[6] = [re("svg", {
        class: "op-float-svg",
        viewBox: "0 0 24 24",
        "aria-hidden": "true"
      }, [re("circle", {
        cx: "11",
        cy: "11",
        r: "7",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2"
      }), re("path", {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        d: "M16.5 16.5L21 21M11 8v6M8 11h6"
      })], -1)]))]),
      _: 1
    }, 8, ["disabled"])), Z(a) ? _t("", !0) : (Ee(), kt(Z(xr), {
      key: 1,
      quaternary: "",
      circle: "",
      size: "small",
      class: "op-float-head-btn",
      disabled: v.value,
      "aria-label": "缩小窗口",
      onClick: x[1] || (x[1] = w => p())
    }, {
      icon: Te(() => [...(x[7] || (x[7] = [re("svg", {
        class: "op-float-svg",
        viewBox: "0 0 24 24",
        "aria-hidden": "true"
      }, [re("circle", {
        cx: "11",
        cy: "11",
        r: "7",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2"
      }), re("path", {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        d: "M16.5 16.5L21 21M8 11h6"
      })], -1)]))]),
      _: 1
    }, 8, ["disabled"])), Z(a) ? _t("", !0) : (Ee(), kt(Z(xr), {
      key: 2,
      quaternary: "",
      circle: "",
      size: "small",
      class: "op-float-head-btn",
      "aria-label": "收到右下角",
      onClick: x[2] || (x[2] = w => Z(t).minimize())
    }, {
      icon: Te(() => [...(x[8] || (x[8] = [re("svg", {
        class: "op-float-svg",
        viewBox: "0 0 24 24",
        "aria-hidden": "true"
      }, [re("path", {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        d: "M6 12h12"
      })], -1)]))]),
      _: 1
    })), he(Z(xr), {
      quaternary: "",
      circle: "",
      size: "small",
      class: "op-float-head-btn",
      "aria-label": "关闭",
      onClick: x[3] || (x[3] = w => Z(t).close())
    }, {
      icon: Te(() => [...(x[9] || (x[9] = [re("svg", {
        class: "op-float-svg",
        viewBox: "0 0 24 24",
        "aria-hidden": "true"
      }, [re("path", {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        d: "M6 6l12 12M18 6L6 18"
      })], -1)]))]),
      _: 1
    })])], 4), re("div", {
      class: "op-float-body",
      style: Vr(h.value)
    }, [Z(s).content_type === "embed" ? (Ee(), et(qt, {
      key: 0
    }, [Z(nb)(Z(s)).length ? (Ee(), et("div", j9, [he(Z(wM), {
      class: "op-float-tabs",
      type: "line",
      size: "medium",
      animated: "",
      "tabs-padding": 12,
      "pane-style": {
        paddingTop: "12px"
      }
    }, {
      default: Te(() => [(Ee(!0), et(qt, null, zn(Z(nb)(Z(s)), (w, S) => (Ee(), kt(Z(vM), {
        key: S,
        name: String(S),
        tab: w.tabName || `页面${S + 1}`
      }, {
        default: Te(() => [re("iframe", {
          class: "op-float-embed-iframe",
          src: w.iframeUrl,
          title: "",
          sandbox: "allow-scripts allow-same-origin allow-popups allow-forms"
        }, null, 8, U9)]),
        _: 2
      }, 1032, ["name", "tab"]))), 128))]),
      _: 1
    })])) : (Ee(), et("div", W9, "嵌入页未配置或链接无效"))], 64)) : (Ee(), et(qt, {
      key: 1
    }, [Z(s).operation_content ? (Ee(), et("div", {
      key: 0,
      class: "op-float-rich-shell",
      style: Vr({
        backgroundColor: o.value
      })
    }, [re("div", {
      class: "op-float-rich",
      innerHTML: Z(s).operation_content
    }, null, 8, V9)], 4)) : (Ee(), et("div", q9, "暂无内容"))], 64))], 4)], 14, L9)) : _t("", !0)], 8, M9));
  }
}
</script>
