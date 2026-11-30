<script>
import { openBlock as Ee, createElementBlock as et, Fragment as qt, renderList as zn, createElementVNode as re, normalizeClass as Io, toDisplayString as tr } from 'vue'
import { useAppTheme as fa } from '@/composables/useAppTheme.js'

// --- inlined: vN ---
const vN = {
  class: "layout-mode-picker",
  role: "radiogroup",
  "aria-label": "布局模式"
};

// --- inlined: xN ---
const xN = {
  class: "layout-mode-picker__label"
};

// --- inlined: bN ---
const bN = ["disabled", "aria-checked", "onClick"];

export default {
  __name: "LayoutModePicker",
  props: {
    modelValue: {
      type: String,
      default: "sidebar"
    },
    disabled: {
      type: Boolean,
      default: !1
    }
  },
  emits: ["update:modelValue"],
  setup(e, {
    emit: t
  }) {
    const r = e,
      o = t,
      {
        setLayout: n
      } = fa(),
      i = [{
        value: "sidebar",
        label: "左侧菜单",
        previewClass: "sidebar-layout"
      }, {
        value: "top",
        label: "顶部菜单",
        previewClass: "top-layout"
      }];
    function a(s) {
      r.disabled || s === r.modelValue || (n(s), o("update:modelValue", s));
    }
    return (s, l) => (Ee(), et("div", vN, [(Ee(), et(qt, null, zn(i, c => re("button", {
      key: c.value,
      type: "button",
      class: Io(["layout-mode-picker__option", {
        "layout-mode-picker__option--active": e.modelValue === c.value
      }]),
      disabled: e.disabled,
      "aria-checked": e.modelValue === c.value,
      role: "radio",
      onClick: d => a(c.value)
    }, [re("div", {
      class: Io(["layout-mode-picker__preview", c.previewClass])
    }, [c.value === "sidebar" ? (Ee(), et(qt, {
      key: 0
    }, [l[0] || (l[0] = re("div", {
      class: "layout-mode-picker__preview-sidebar"
    }, null, -1)), l[1] || (l[1] = re("div", {
      class: "layout-mode-picker__preview-main"
    }, null, -1))], 64)) : (Ee(), et(qt, {
      key: 1
    }, [l[2] || (l[2] = re("div", {
      class: "layout-mode-picker__preview-header"
    }, null, -1)), l[3] || (l[3] = re("div", {
      class: "layout-mode-picker__preview-main"
    }, null, -1))], 64))], 2), re("span", xN, tr(c.label), 1)], 10, bN)), 64))]));
  }
}
</script>
