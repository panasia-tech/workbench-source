<script>
import { computed as L, watch as ct, ref as U, openBlock as Ee, createBlock as kt, unref as Z, withCtx as Te, createElementVNode as re, toDisplayString as tr, createTextVNode as Pt, createCommentVNode as _t, createVNode as he, createElementBlock as et, Fragment as qt, renderList as zn } from 'vue'
import { NModal as vh, NButton as xr, NAlert as Jo, NDivider as Yi, NProgress as tM } from 'naive-ui'

// --- inlined: aL ---
const aL = {
  class: "update-header"
};

// --- inlined: sL ---
const sL = {
  class: "update-title"
};

// --- inlined: SL ---
const SL = {
  class: "update-footer"
};

// --- inlined: lL ---
const lL = {
  class: "update-content"
};

// --- inlined: cL ---
const cL = {
  class: "version-info"
};

// --- inlined: dL ---
const dL = {
  class: "version-item"
};

// --- inlined: uL ---
const uL = {
  class: "version-value"
};

// --- inlined: fL ---
const fL = {
  class: "version-item"
};

// --- inlined: pL ---
const pL = {
  class: "version-value new-version"
};

// --- inlined: hL ---
const hL = {
  class: "update-description"
};

// --- inlined: gL ---
const gL = {
  class: "description-content"
};

// --- inlined: mL ---
const mL = {
  key: 0
};

// --- inlined: vL ---
const vL = {
  key: 1,
  class: "no-notes"
};

// --- inlined: bL ---
const bL = {
  key: 1,
  class: "download-progress"
};

// --- inlined: xL ---
const xL = {
  class: "progress-text"
};

// --- inlined: yL ---
const yL = {
  key: 2,
  class: "download-cancelled"
};

// --- inlined: wL ---
const wL = {
  key: 3,
  class: "download-complete"
};

export default {
  __name: "UpdateDialog",
  props: {
    modelValue: {
      type: Boolean,
      default: !1
    },
    currentVersion: {
      type: String,
      default: "1.0.0"
    },
    latestVersion: {
      type: String,
      default: "1.0.1"
    },
    updateNotes: {
      type: Array,
      default: () => ["修复了一些已知问题", "优化了用户体验", "新增了部分功能"]
    },
    downloadProgress: {
      type: Number,
      default: 0
    },
    downloading: {
      type: Boolean,
      default: !1
    },
    mandatory: {
      type: Boolean,
      default: !1
    }
  },
  emits: ["update:modelValue", "download", "install", "later", "cancel"],
  setup(e, {
    emit: t
  }) {
    const r = e,
      o = t,
      n = L({
        get: () => (console.log("[UpdateDialog] visible getter 被调用，当前值:", r.modelValue), r.modelValue),
        set: d => {
          console.log("[UpdateDialog] visible setter 被调用，新值:", d), o("update:modelValue", d);
        }
      });
    ct(() => r.modelValue, (d, u) => {
      console.log("[UpdateDialog] ⚠️ modelValue 变化:", u, "->", d);
    }, {
      immediate: !0
    });
    const i = U(!1),
      a = () => {
        o("download", {
          start: !0
        });
      },
      s = () => {
        i.value = !0, o("install", {
          start: !0
        });
      },
      l = () => {
        n.value = !1, o("later");
      },
      c = () => {
        o("cancel");
      };
    return (d, u) => (Ee(), kt(Z(vh), {
      show: n.value,
      "onUpdate:show": u[0] || (u[0] = p => n.value = p),
      "mask-closable": !1,
      "close-on-esc": !1,
      closable: !e.mandatory,
      preset: "card",
      title: "发现新版本",
      style: {
        width: "500px"
      },
      bordered: !1
    }, {
      header: Te(() => [re("div", aL, [u[1] || (u[1] = re("div", {
        class: "update-icon"
      }, "🚀", -1)), re("div", sL, tr(e.mandatory ? "强制更新" : "发现新版本"), 1)])]),
      footer: Te(() => [re("div", SL, [!e.mandatory && (e.downloadProgress === 0 || e.downloadProgress === 100) ? (Ee(), kt(Z(xr), {
        key: 0,
        onClick: l,
        disabled: i.value || e.downloading
      }, {
        default: Te(() => [Pt(tr(e.downloadProgress === 100 ? "稍后安装" : "稍后提醒"), 1)]),
        _: 1
      }, 8, ["disabled"])) : _t("", !0), e.downloadProgress === 0 ? (Ee(), kt(Z(xr), {
        key: 1,
        type: "primary",
        onClick: a,
        loading: e.downloading,
        disabled: e.downloading
      }, {
        default: Te(() => [...(u[8] || (u[8] = [Pt(" 立即下载 ", -1)]))]),
        _: 1
      }, 8, ["loading", "disabled"])) : _t("", !0), e.downloadProgress === 100 ? (Ee(), kt(Z(xr), {
        key: 2,
        type: "primary",
        onClick: s,
        loading: i.value,
        disabled: i.value
      }, {
        default: Te(() => [...(u[9] || (u[9] = [Pt(" 立即安装 ", -1)]))]),
        _: 1
      }, 8, ["loading", "disabled"])) : _t("", !0), e.downloadProgress > 0 && e.downloadProgress < 100 ? (Ee(), kt(Z(xr), {
        key: 3,
        type: "warning",
        onClick: c,
        disabled: i.value
      }, {
        default: Te(() => [...(u[10] || (u[10] = [Pt(" 取消下载 ", -1)]))]),
        _: 1
      }, 8, ["disabled"])) : _t("", !0)])]),
      default: Te(() => [re("div", lL, [e.mandatory ? (Ee(), kt(Z(Jo), {
        key: 0,
        type: "warning",
        bordered: !1,
        class: "mb-3"
      }, {
        default: Te(() => [...(u[2] || (u[2] = [Pt(" 本版本为", -1), re("strong", null, "强制更新", -1), Pt("：请下载并完成安装。无法跳过；安装后应用将重启。 ", -1)]))]),
        _: 1
      })) : _t("", !0), re("div", cL, [re("div", dL, [u[3] || (u[3] = re("span", {
        class: "version-label"
      }, "当前版本：", -1)), re("span", uL, tr(e.currentVersion), 1)]), re("div", fL, [u[4] || (u[4] = re("span", {
        class: "version-label"
      }, "最新版本：", -1)), re("span", pL, tr(e.latestVersion), 1)])]), he(Z(Yi)), re("div", hL, [u[5] || (u[5] = re("div", {
        class: "description-title"
      }, "更新内容：", -1)), re("div", gL, [e.updateNotes && e.updateNotes.length > 0 ? (Ee(), et("ul", mL, [(Ee(!0), et(qt, null, zn(e.updateNotes, (p, g) => (Ee(), et("li", {
        key: g
      }, tr(p), 1))), 128))])) : (Ee(), et("div", vL, "暂无更新说明"))])]), e.downloadProgress > 0 && e.downloadProgress < 100 && e.downloading ? (Ee(), et("div", bL, [he(Z(tM), {
        percentage: e.downloadProgress,
        "show-indicator": !0,
        height: 8,
        status: "success"
      }, null, 8, ["percentage"]), re("div", xL, "下载中... " + tr(e.downloadProgress) + "%", 1)])) : _t("", !0), e.downloadProgress > 0 && e.downloadProgress < 100 && !e.downloading ? (Ee(), et("div", yL, [he(Z(Jo), {
        type: "warning",
        bordered: !1
      }, {
        default: Te(() => [...(u[6] || (u[6] = [Pt(" 下载已取消，但后台下载可能仍在进行。您可以关闭此对话框，下载完成后不会自动安装。 ", -1)]))]),
        _: 1
      })])) : _t("", !0), e.downloadProgress === 100 ? (Ee(), et("div", wL, [he(Z(Jo), {
        type: "success",
        bordered: !1
      }, {
        default: Te(() => [...(u[7] || (u[7] = [Pt(' 下载完成，点击"立即安装"按钮进行安装。安装后应用将自动重启。 ', -1)]))]),
        _: 1
      })])) : _t("", !0)])]),
      _: 1
    }, 8, ["show", "closable"]));
  }
}
</script>
