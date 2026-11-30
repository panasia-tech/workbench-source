<script>
import { ref as U, watch as ct, onMounted as fr, onUnmounted as Ma, openBlock as Ee, createBlock as kt, Teleport as fd, unref as Z, withCtx as Te, createElementVNode as re, createVNode as he, toDisplayString as tr, createTextVNode as Pt, createCommentVNode as _t } from 'vue'
import { NConfigProvider as dh, darkTheme as _h, zhCN as jp, dateZhCN as Up, NCard as ul, NDivider as Yi, NAlert as Jo, lightTheme as _i } from 'naive-ui'

// --- inlined: wS ---
async function wS() {
  try {
    if (typeof window < "u" && window.api?.exitApp) {
      await window.api.exitApp();
      return;
    }
  } catch {}
  try {
    window.close();
  } catch {}
}

// --- inlined: Gs ---
const Gs = U(!1);

// --- inlined: _L ---
const _L = {
  class: "ip-block-gate"
};

// --- inlined: AL ---
const AL = {
  class: "ip-block-gate__body"
};

// --- inlined: EL ---
const EL = {
  class: "ip-block-gate__countdown"
};

// --- inlined: IL ---
const IL = {
  class: "ip-block-gate__countdown-num"
};

// --- inlined: PL ---
const PL = {
  class: "ip-block-gate__footer"
};

export default {
  __name: "IpBlockedGate",
  setup(e) {
    const t = U(3);
    let r = null;
    const o = {
      common: {
        primaryColor: "#f0a020",
        primaryColorHover: "#f5b041",
        primaryColorPressed: "#d8901a",
        primaryColorSuppl: "#f7c062"
      }
    };
    function n() {
      r && (clearInterval(r), r = null);
    }
    function i() {
      n(), t.value = 3, r = setInterval(() => {
        t.value -= 1, t.value <= 0 && (n(), wS());
      }, 1e3);
    }
    return ct(Gs, a => {
      a ? i() : n();
    }, {
      immediate: !0
    }), fr(() => {
      Gs.value && i();
    }), Ma(() => n()), (a, s) => (Ee(), kt(fd, {
      to: "body"
    }, [Z(Gs) ? (Ee(), kt(Z(dh), {
      key: 0,
      theme: Z(_h),
      locale: Z(jp),
      "date-locale": Z(Up),
      "theme-overrides": o
    }, {
      default: Te(() => [re("div", _L, [he(Z(ul), {
        class: "ip-block-gate__card",
        bordered: !1
      }, {
        default: Te(() => [s[4] || (s[4] = re("div", {
          class: "ip-block-gate__header"
        }, [re("h1", {
          class: "ip-block-gate__title"
        }, "当前设备无法使用"), re("p", {
          class: "ip-block-gate__subtitle"
        }, "窗口即将自动关闭")], -1)), he(Z(Yi)), re("div", AL, [he(Z(Jo), {
          type: "error",
          "show-icon": !0,
          style: {
            padding: "10px 12px",
            "font-size": "13px"
          }
        }, {
          header: Te(() => [...(s[0] || (s[0] = [re("span", {
            style: {
              "font-size": "13px",
              "font-weight": "500"
            }
          }, "提示", -1)]))]),
          default: Te(() => [s[1] || (s[1] = re("div", {
            style: {
              "font-size": "12px",
              "line-height": "1.6",
              "margin-top": "4px"
            }
          }, " 本软件暂不可用。如有疑问，请联系管理员。 ", -1))]),
          _: 1
        }), re("div", EL, [re("span", IL, tr(t.value > 0 ? t.value : 0), 1), he(Z(_i), {
          depth: "3",
          style: {
            "font-size": "13px"
          }
        }, {
          default: Te(() => [...(s[2] || (s[2] = [Pt("秒后自动关闭窗口", -1)]))]),
          _: 1
        })])]), he(Z(Yi), {
          style: {
            margin: "24px 0"
          }
        }), re("div", PL, [he(Z(_i), {
          depth: "3",
          style: {
            "font-size": "12px",
            "text-align": "center",
            display: "block"
          }
        }, {
          default: Te(() => [...(s[3] || (s[3] = [Pt(" 如有问题，请联系管理员获取帮助 ", -1)]))]),
          _: 1
        })])]),
        _: 1
      })])]),
      _: 1
    }, 8, ["theme", "locale", "date-locale"])) : _t("", !0)]));
  }
}
</script>
