<script>
import { watch as ct, openBlock as Ee, createElementBlock as et, createVNode as he, unref as Z, isRef as tl, createElementVNode as re, Fragment as qt, renderList as zn, normalizeClass as Io, normalizeStyle as Vr, createCommentVNode as _t } from 'vue'
import { NColorPicker as gw } from 'naive-ui'
import { useAppTheme as fa } from '@/composables/useAppTheme.js'

// --- inlined: wN ---
const wN = {
  class: "theme-color-picker"
};

// --- inlined: SN ---
const SN = {
  class: "theme-color-picker__presets"
};

// --- inlined: kN ---
const kN = {
  key: 0,
  class: "theme-color-picker__check"
};

// --- inlined: CN ---
const CN = ["title", "aria-label", "onClick"];

export default {
  __name: "ThemeColorPicker",
  setup(e) {
    const {
        primaryColor: t,
        updatePrimaryColor: r
      } = fa(),
      o = [{
        label: "绿色",
        value: "#18a058"
      }, {
        label: "蓝色",
        value: "#2080f0"
      }, {
        label: "橙色",
        value: "#f0a020"
      }, {
        label: "红色",
        value: "#d03050"
      }, {
        label: "紫色",
        value: "#722ed1"
      }, {
        label: "青色",
        value: "#13c2c2"
      }, {
        label: "粉色",
        value: "#eb2f96"
      }, {
        label: "灰色",
        value: "#8c8c8c"
      }];
    function n(i) {
      t.value = i;
    }
    return ct(t, (i, a) => {
      i !== a && r(i);
    }), (i, a) => (Ee(), et("div", wN, [he(Z(gw), {
      value: Z(t),
      "onUpdate:value": a[0] || (a[0] = s => tl(t) ? t.value = s : null),
      "show-alpha": !1
    }, null, 8, ["value"]), re("div", SN, [(Ee(), et(qt, null, zn(o, s => re("button", {
      key: s.value,
      type: "button",
      class: Io(["theme-color-picker__swatch", {
        "theme-color-picker__swatch--active": Z(t) === s.value
      }]),
      style: Vr({
        backgroundColor: s.value
      }),
      title: s.label,
      "aria-label": s.label,
      onClick: l => n(s.value)
    }, [Z(t) === s.value ? (Ee(), et("span", kN, "✓")) : _t("", !0)], 14, CN)), 64))])]));
  }
}
</script>
