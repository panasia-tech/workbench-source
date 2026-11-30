<script>
import { useMessage as bh, NCard as ul, NForm as Fv, NFormItem as un, NRadioGroup as b0, NRadio as ki, NColorPicker as gw, NSwitch as uf, NAlert as Jo, NButton as xr } from 'naive-ui'
import { ref as U, computed as L, watch as ct, onMounted as fr, onBeforeUnmount as Lr, openBlock as Ee, createElementBlock as et, normalizeClass as Io, normalizeStyle as Vr, createElementVNode as re, createCommentVNode as _t, createBlock as kt, createVNode as he, unref as Z, withCtx as Te, isRef as tl, Fragment as qt, renderList as zn, createTextVNode as Pt, toDisplayString as tr } from 'vue'
import TS from '@/components/LayoutModePicker.vue'
import { useAppTheme as fa } from '@/composables/useAppTheme.js'
import { SxjkPageNoticeBanner as l9 } from '@/components/SxjkPageNoticeBanner.vue'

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

// --- inlined: LS ---
function LS(e) {
  if (!e || e.includes("***")) return e || "***";
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(e)) return `***.***.***.${e.split(".")[3]}`;
  const t = e.split(".");
  return t.length >= 2 ? t.map((r, o) => o < t.length - 1 ? "***" : r).join(".") : "***";
}

// --- inlined: t9 ---
function t9(e) {
  if (!e || e === "***" || /^\*\*\*\./.test(e)) return e;
  const t = e.lastIndexOf(".");
  return t > 0 && t < e.length - 1 ? `***${e.slice(t)}` : "***";
}

// --- inlined: r9 ---
function r9(e) {
  if (!e || e === "/") return e;
  const t = e.endsWith("/") && e.length > 1,
    r = e.split("/").filter(Boolean);
  return r.length ? `/${r.map(t9).join("/")}${t ? "/" : ""}` : e;
}

// --- inlined: ob ---
function ob(e) {
  const t = e.port ? `:${e.port}` : "";
  return `${e.protocol}//${LS(e.hostname)}${t}${r9(e.pathname)}${e.search}${e.hash}`;
}

// --- inlined: o9 ---
function o9(e) {
  if (!e || typeof e != "string") return e || "";
  const t = e.trim();
  if (!t) return "";
  try {
    return ob(new URL(t));
  } catch {
    try {
      return ob(new URL(/^https?:\/\//i.test(t) ? t : `http://${t}`));
    } catch {
      const r = /([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}|\d{1,3}(\.\d{1,3}){3}/;
      return t.replace(r, o => LS(o));
    }
  }
}

// --- inlined: c9 ---
const c9 = {
  style: {
    display: "flex",
    "flex-direction": "column",
    gap: "12px"
  }
};

// --- inlined: d9 ---
const d9 = {
  style: {
    display: "flex"
  },
  class: "flex-col"
};

// --- inlined: u9 ---
const u9 = {
  style: {
    display: "flex",
    "flex-wrap": "wrap",
    gap: "8px"
  },
  class: "flex-col"
};

// --- inlined: f9 ---
const f9 = {
  style: {
    display: "flex",
    "flex-wrap": "wrap",
    gap: "8px"
  }
};

// --- inlined: h9 ---
const h9 = {
  key: 0,
  style: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    color: "white",
    "font-size": "18px",
    "font-weight": "bold",
    "text-shadow": "0 1px 2px rgba(0, 0, 0, 0.3)"
  }
};

// --- inlined: p9 ---
const p9 = ["onClick", "title"];

// --- inlined: g9 ---
const g9 = {
  style: {
    display: "flex",
    "align-items": "center",
    gap: "12px"
  }
};

// --- inlined: m9 ---
const m9 = {
  style: {
    display: "flex",
    "align-items": "center",
    gap: "12px"
  }
};

// --- inlined: v9 ---
const v9 = {
  style: {
    display: "flex",
    "align-items": "center",
    gap: "12px"
  }
};

// --- inlined: b9 ---
const b9 = {
  style: {
    display: "flex",
    "flex-direction": "column",
    gap: "12px"
  }
};

// --- inlined: x9 ---
const x9 = {
  style: {
    "font-size": "14px",
    color: "var(--n-text-color)"
  }
};

// --- inlined: y9 ---
const y9 = {
  style: {
    "font-weight": "500"
  }
};

// --- inlined: w9 ---
const w9 = {
  style: {
    "white-space": "pre-line",
    "font-size": "13px"
  }
};

// --- inlined: S9 ---
const S9 = {
  style: {
    display: "flex",
    gap: "12px"
  }
};

export default Object.assign({
  name: "Settings"
}, {
  __name: "Settings",
  props: {
    embedded: {
      type: Boolean,
      default: !1
    },
    hideAppearance: {
      type: Boolean,
      default: !1
    }
  },
  setup(e) {
    const t = bh(),
      {
        checkForUpdates: r
      } = MS(),
      {
        isDark: o,
        primaryColor: n,
        layout: i,
        toggleTheme: a,
        updatePrimaryColor: s,
        updateCSSVariables: l
      } = fa(),
      c = L({
        get: () => o.value ? "dark" : "light",
        set: R => {
          if (R !== "dark" && R !== "light") return;
          const I = R === "dark";
          I !== o.value && a(I);
        }
      }),
      d = U(!1),
      u = U("tray"),
      p = U(!1),
      g = U(!1),
      f = U(!0),
      h = U(!0),
      m = U(!1),
      v = U(!1),
      b = U(""),
      x = U(""),
      w = U("");
    let S = {
      available: null,
      notAvailable: null,
      error: null
    };
    const C = [{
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
    function _(R) {
      d.value || (n.value = R);
    }
    const k = async () => {
        console.log("[Settings] 开始加载配置");
        try {
          d.value = !0, console.log("[Settings] 调用 window.api.getAppConfig");
          const R = await window.api.getAppConfig();
          if (console.log("[Settings] 配置加载结果:", R), R && R.ok) {
            u.value = R.config.closeButtonAction || "tray";
            const I = R.config.theme || "dark";
            (I === "light" || I === "dark") && (o.value = I === "dark", localStorage.setItem("theme", I));
            const B = R.config.primaryColor || "#f0a020";
            n.value = B, localStorage.setItem("primaryColor", B), l(), p.value = R.config.autoLaunch !== void 0 ? R.config.autoLaunch : !1, g.value = R.config.alwaysOnTop !== void 0 ? R.config.alwaysOnTop : !1, f.value = R.config.enablePrivacyMask !== void 0 ? R.config.enablePrivacyMask : !0, console.log("[Settings] 配置加载成功:", {
              closeButtonAction: u.value,
              theme: o.value ? "dark" : "light",
              primaryColor: n.value,
              autoLaunch: p.value,
              alwaysOnTop: g.value
            });
          } else console.error("[Settings] 配置加载失败:", R), t.error("加载配置失败：" + (R?.error || "未知错误"));
        } catch (R) {
          console.error("[Settings] 配置加载异常:", R), console.error("[Settings] 错误堆栈:", R.stack), t.error("加载配置失败：" + String(R));
        } finally {
          d.value = !1, setTimeout(() => {
            h.value = !1, console.log("[Settings] 初始加载完成，可以保存配置了");
          }, 100);
        }
      },
      E = async R => {
        if (console.log("[Settings] saveConfig 被调用:", R), console.log("[Settings] 组件状态:", {
          isUnmounted: m.value,
          isInitialLoad: h.value
        }), m.value) {
          console.warn("[Settings] 组件已卸载，取消保存");
          return;
        }
        if (h.value) {
          console.warn("[Settings] 初始加载中，取消保存");
          return;
        }
        try {
          d.value = !0, console.log("[Settings] 调用 window.api.updateAppConfig");
          const I = await window.api.updateAppConfig(R);
          console.log("[Settings] 配置保存结果:", I), I && I.ok ? (t.success("配置已保存，立即生效"), R.autoLaunch !== void 0 && (console.log("[Settings] 设置开机自启动:", R.autoLaunch), window.api.setAutoLaunch(R.autoLaunch).catch(B => {
            console.error("[Settings] 设置开机自启动失败:", B);
          })), R.alwaysOnTop !== void 0 && (console.log("[Settings] 设置窗口置顶:", R.alwaysOnTop), window.api.setAlwaysOnTop(R.alwaysOnTop).catch(B => {
            console.error("[Settings] 设置窗口置顶失败:", B);
          }))) : (console.error("[Settings] 配置保存失败:", I), t.error("保存配置失败：" + (I?.error || "未知错误")));
        } catch (I) {
          console.error("[Settings] 配置保存异常:", I), console.error("[Settings] 错误堆栈:", I.stack), t.error("保存配置失败：" + String(I));
        } finally {
          m.value ? console.warn("[Settings] 组件已卸载，不重置 loading") : (d.value = !1, console.log("[Settings] 保存完成，loading 已重置"));
        }
      },
      A = [ct(u, (R, I) => {
        console.log("[Settings] closeButtonAction 变化:", I, "->", R), m.value || E({
          closeButtonAction: R
        });
      }), ct(n, (R, I) => {
        console.log("[Settings] primaryColor 变化:", I, "->", R), !(m.value || h.value) && R !== I && s(R);
      }), ct(p, (R, I) => {
        console.log("[Settings] autoLaunch 变化:", I, "->", R), m.value || E({
          autoLaunch: R
        });
      }), ct(g, (R, I) => {
        console.log("[Settings] alwaysOnTop 变化:", I, "->", R), m.value || E({
          alwaysOnTop: R
        });
      }), ct(f, (R, I) => {
        console.log("[Settings] enablePrivacyMask 变化:", I, "->", R), m.value || E({
          enablePrivacyMask: R
        });
      })],
      P = async () => {
        try {
          if (window.api?.getAppVersion) {
            const R = await window.api.getAppVersion();
            b.value = R || "未知";
          } else b.value = "未知";
        } catch (R) {
          console.error("[Settings] 获取版本号失败:", R), b.value = "未知";
        }
      },
      F = async () => {
        if (!window.api?.checkForUpdates) {
          t.error("更新检查功能不可用");
          return;
        }
        S.available && (S.available(), S.available = null), S.notAvailable && (S.notAvailable(), S.notAvailable = null), S.error && (S.error(), S.error = null), v.value = !0, x.value = "checking", w.value = "正在检查更新...", t.info("正在检查更新...");
        try {
          if (window.api.onUpdateAvailable) {
            const R = I => {
              console.log("[Settings] ========== 收到更新可用事件 =========="), console.log("[Settings] 事件信息:", I), console.log("[Settings] 信息类型:", typeof I), console.log("[Settings] 信息内容:", JSON.stringify(I, null, 2)), console.log("[Settings] 版本号:", I?.version), console.log("[Settings] 发布日期:", I?.releaseDate), console.log("[Settings] 更新说明:", I?.releaseNotes), x.value = "available", w.value = `发现新版本: ${I.version || "未知"}，请查看更新提示对话框`, t.success(`发现新版本: ${I.version || "未知"}`), v.value = !1, S.available && (S.available(), S.available = null), console.log("[Settings] ===================================");
            };
            S.available = window.api.onUpdateAvailable(R);
          }
          if (window.api.onUpdateNotAvailable) {
            const R = I => {
              console.log("[Settings] 当前已是最新版本:", I), x.value = "latest", w.value = `当前已是最新版本 (${I.version || b.value})`, t.success("当前已是最新版本"), v.value = !1, S.notAvailable && (S.notAvailable(), S.notAvailable = null);
            };
            S.notAvailable = window.api.onUpdateNotAvailable(R);
          }
          if (window.api.onUpdateError) {
            const R = I => {
              console.error("[Settings] 更新检查错误:", I), x.value = "error";
              const B = I.message || I.originalMessage || "未知错误",
                W = I.suggestion || "",
                q = I.updateServerUrl || "";
              let Y = `检查更新失败: ${B}`;
              W && (Y += `

${W}`), q && (Y += `

更新服务器: ${o9(q)}`), w.value = Y, t.error(`检查更新失败: ${B}`, {
                duration: 5e3,
                closable: !0
              }), v.value = !1, S.error && (S.error(), S.error = null);
            };
            S.error = window.api.onUpdateError(R);
          }
          r(), setTimeout(() => {
            v.value && (v.value = !1, w.value = "检查超时，请稍后重试", t.warning("检查更新超时，请稍后重试"));
          }, 3e4);
        } catch (R) {
          console.error("[Settings] 检查更新异常:", R), x.value = "error", w.value = `检查更新失败: ${String(R)}`, t.error(`检查更新失败: ${String(R)}`), v.value = !1;
        }
      };
    return fr(() => {
      console.log("[Settings] 组件已挂载"), m.value = !1, k(), P();
    }), Lr(() => {
      console.log("[Settings] 组件即将卸载"), m.value = !0, d.value = !1, console.log("[Settings] 停止所有 watch 监听器"), A.forEach(R => R()), S.available && (S.available(), S.available = null), S.notAvailable && (S.notAvailable(), S.notAvailable = null), S.error && (S.error(), S.error = null), console.log("[Settings] 组件卸载完成");
    }), (R, I) => (Ee(), et("div", {
      class: Io(["settings-page w-full min-w-0", e.embedded ? "settings-embedded" : "sxjk-page-root h-full min-h-0 overflow-hidden flex flex-col overflow-x-hidden"]),
      style: Vr(e.embedded ? void 0 : {
        height: "100%"
      })
    }, [re("div", {
      class: Io(["settings-page-scroll flex flex-col min-h-0 gap-2 w-full min-w-0", e.embedded ? "" : "sxjk-page-body flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide"])
    }, [e.embedded ? _t("", !0) : (Ee(), kt(l9, {
      key: 0,
      "page-key": "settings",
      class: "settings-page-notice"
    })), he(Z(ul), {
      title: e.embedded ? "高级设置" : "基础设置",
      bordered: !e.embedded,
      size: e.embedded ? "small" : "medium"
    }, {
      default: Te(() => [he(Z(Fv), {
        "label-placement": "top",
        style: Vr(e.embedded ? void 0 : {
          maxWidth: "800px"
        })
      }, {
        default: Te(() => [e.hideAppearance ? _t("", !0) : (Ee(), kt(Z(un), {
          key: 0,
          label: "布局模式"
        }, {
          default: Te(() => [re("div", null, [I[7] || (I[7] = re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)",
              "margin-bottom": "12px"
            }
          }, " 菜单显示在左侧或顶部，按你的习惯选择 ", -1)), he(TS, {
            modelValue: Z(i),
            "onUpdate:modelValue": I[0] || (I[0] = B => tl(i) ? i.value = B : null),
            disabled: d.value
          }, null, 8, ["modelValue", "disabled"])])]),
          _: 1
        })), e.hideAppearance ? _t("", !0) : (Ee(), kt(Z(un), {
          key: 1,
          label: "主题模式"
        }, {
          default: Te(() => [he(Z(b0), {
            value: c.value,
            "onUpdate:value": I[1] || (I[1] = B => c.value = B),
            disabled: d.value
          }, {
            default: Te(() => [he(Z(ki), {
              value: "dark",
              style: {
                "margin-bottom": "12px"
              }
            }, {
              default: Te(() => [...(I[8] || (I[8] = [re("div", null, [re("div", {
                style: {
                  "font-weight": "500",
                  "margin-bottom": "4px"
                }
              }, "深色模式"), re("div", {
                style: {
                  "font-size": "12px",
                  color: "var(--n-text-color-3)"
                }
              }, "使用深色主题，适合在暗光环境下使用")], -1)]))]),
              _: 1
            }), he(Z(ki), {
              value: "light"
            }, {
              default: Te(() => [...(I[9] || (I[9] = [re("div", null, [re("div", {
                style: {
                  "font-weight": "500",
                  "margin-bottom": "4px"
                }
              }, "浅色模式"), re("div", {
                style: {
                  "font-size": "12px",
                  color: "var(--n-text-color-3)"
                }
              }, "使用浅色主题，适合在明亮环境下使用")], -1)]))]),
              _: 1
            })]),
            _: 1
          }, 8, ["value", "disabled"])]),
          _: 1
        })), e.hideAppearance ? _t("", !0) : (Ee(), kt(Z(un), {
          key: 2,
          label: "主题色"
        }, {
          default: Te(() => [re("div", c9, [re("div", d9, [re("div", null, [I[10] || (I[10] = re("div", {
            style: {
              "font-weight": "500",
              "margin-bottom": "4px"
            }
          }, "自定义主题色", -1)), I[11] || (I[11] = re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)"
            },
            class: "mb-2"
          }, " 选择应用的主色调，将应用到按钮、链接等元素 ", -1)), he(Z(gw), {
            value: Z(n),
            "onUpdate:value": I[2] || (I[2] = B => tl(n) ? n.value = B : null),
            disabled: d.value,
            "show-alpha": !1
          }, null, 8, ["value", "disabled"])])]), re("div", u9, [I[12] || (I[12] = re("div", {
            style: {
              "font-weight": "500"
            }
          }, "预设主题色", -1)), I[13] || (I[13] = re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)"
            }
          }, " 选择预设的主题色，将应用到按钮、链接等元素 ", -1)), re("div", f9, [(Ee(), et(qt, null, zn(C, B => re("div", {
            key: B.value,
            onClick: W => _(B.value),
            style: Vr({
              width: "40px",
              height: "40px",
              borderRadius: "8px",
              backgroundColor: B.value,
              cursor: d.value ? "not-allowed" : "pointer",
              border: "2px solid " + (Z(n) === B.value ? Z(n) : "var(--n-border-color)"),
              opacity: d.value ? .5 : 1,
              transition: "all 0.2s ease",
              boxShadow: Z(n) === B.value ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
              position: "relative",
              transform: Z(n) === B.value ? "scale(1.15)" : "scale(1)",
              boxSizing: "border-box"
            }),
            title: B.label
          }, [Z(n) === B.value ? (Ee(), et("div", h9, " ✓ ")) : _t("", !0)], 12, p9)), 64))])])])]),
          _: 1
        })), he(Z(un), {
          label: "关闭按钮行为"
        }, {
          default: Te(() => [he(Z(b0), {
            value: u.value,
            "onUpdate:value": I[3] || (I[3] = B => u.value = B),
            disabled: d.value
          }, {
            default: Te(() => [he(Z(ki), {
              value: "tray",
              style: {
                "margin-bottom": "12px"
              }
            }, {
              default: Te(() => [...(I[14] || (I[14] = [re("div", null, [re("div", {
                style: {
                  "font-weight": "500",
                  "margin-bottom": "4px"
                }
              }, "收到系统托盘（推荐）"), re("div", {
                style: {
                  "font-size": "12px",
                  color: "var(--n-text-color-3)"
                }
              }, " 点击关闭后隐藏窗口，后台继续运行（监听、定时检查不停）；托盘图标右键可「退出」 ")], -1)]))]),
              _: 1
            }), he(Z(ki), {
              value: "quit",
              style: {
                "margin-bottom": "12px"
              }
            }, {
              default: Te(() => [...(I[15] || (I[15] = [re("div", null, [re("div", {
                style: {
                  "font-weight": "500",
                  "margin-bottom": "4px"
                }
              }, "直接退出"), re("div", {
                style: {
                  "font-size": "12px",
                  color: "var(--n-text-color-3)"
                }
              }, "点击窗口关闭按钮时，直接退出应用程序")], -1)]))]),
              _: 1
            }), he(Z(ki), {
              value: "minimize"
            }, {
              default: Te(() => [...(I[16] || (I[16] = [re("div", null, [re("div", {
                style: {
                  "font-weight": "500",
                  "margin-bottom": "4px"
                }
              }, "最小化到任务栏 / Dock"), re("div", {
                style: {
                  "font-size": "12px",
                  color: "var(--n-text-color-3)"
                }
              }, " 点击窗口关闭按钮时最小化窗口，仍保留在任务栏或程序坞 ")], -1)]))]),
              _: 1
            })]),
            _: 1
          }, 8, ["value", "disabled"])]),
          _: 1
        }), he(Z(un), {
          label: "开机自启动"
        }, {
          default: Te(() => [re("div", g9, [he(Z(uf), {
            value: p.value,
            "onUpdate:value": I[4] || (I[4] = B => p.value = B),
            disabled: d.value
          }, null, 8, ["value", "disabled"]), I[17] || (I[17] = re("div", null, [re("div", {
            style: {
              "font-weight": "500",
              "margin-bottom": "4px"
            }
          }, "系统启动时自动运行应用"), re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)"
            }
          }, "开启后，系统启动时会自动启动此应用程序")], -1))])]),
          _: 1
        }), he(Z(un), {
          label: "窗口置顶"
        }, {
          default: Te(() => [re("div", m9, [he(Z(uf), {
            value: g.value,
            "onUpdate:value": I[5] || (I[5] = B => g.value = B),
            disabled: d.value
          }, null, 8, ["value", "disabled"]), I[18] || (I[18] = re("div", null, [re("div", {
            style: {
              "font-weight": "500",
              "margin-bottom": "4px"
            }
          }, "窗口始终保持在最前面"), re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)"
            }
          }, "开启后，窗口会始终显示在其他窗口之上")], -1))])]),
          _: 1
        }), he(Z(un), {
          label: "隐私脱敏"
        }, {
          default: Te(() => [re("div", v9, [he(Z(uf), {
            value: f.value,
            "onUpdate:value": I[6] || (I[6] = B => f.value = B),
            disabled: d.value
          }, null, 8, ["value", "disabled"]), I[19] || (I[19] = re("div", null, [re("div", {
            style: {
              "font-weight": "500",
              "margin-bottom": "4px"
            }
          }, "敏感信息脱敏显示"), re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)"
            }
          }, "开启后，手机号等敏感信息将以脱敏形式显示（如：137****8621）")], -1))])]),
          _: 1
        })]),
        _: 1
      }, 8, ["style"])]),
      _: 1
    }, 8, ["title", "bordered", "size"]), he(Z(ul), {
      title: "应用更新",
      bordered: !e.embedded,
      size: e.embedded ? "small" : "medium"
    }, {
      default: Te(() => [he(Z(Fv), {
        "label-placement": "top",
        style: Vr(e.embedded ? void 0 : {
          maxWidth: "800px"
        })
      }, {
        default: Te(() => [he(Z(un), {
          label: "当前版本"
        }, {
          default: Te(() => [re("div", b9, [re("div", x9, [I[20] || (I[20] = Pt(" 当前版本: ", -1)), re("span", y9, tr(b.value), 1)]), x.value === "checking" ? (Ee(), kt(Z(Jo), {
            key: 0,
            type: "info",
            "show-icon": !0,
            style: {
              "margin-top": "8px"
            }
          }, {
            default: Te(() => [Pt(tr(w.value || "正在检查更新..."), 1)]),
            _: 1
          })) : x.value === "error" ? (Ee(), kt(Z(Jo), {
            key: 1,
            type: "error",
            "show-icon": !0,
            style: {
              "margin-top": "8px"
            }
          }, {
            default: Te(() => [re("div", w9, tr(w.value), 1)]),
            _: 1
          })) : x.value === "latest" ? (Ee(), kt(Z(Jo), {
            key: 2,
            type: "success",
            "show-icon": !0,
            style: {
              "margin-top": "8px"
            }
          }, {
            default: Te(() => [Pt(tr(w.value), 1)]),
            _: 1
          })) : x.value === "available" ? (Ee(), kt(Z(Jo), {
            key: 3,
            type: "warning",
            "show-icon": !0,
            style: {
              "margin-top": "8px"
            }
          }, {
            default: Te(() => [Pt(tr(w.value), 1)]),
            _: 1
          })) : _t("", !0), re("div", S9, [he(Z(xr), {
            type: "primary",
            loading: v.value,
            disabled: v.value,
            onClick: F
          }, {
            default: Te(() => [Pt(tr(v.value ? "检查中..." : "检查更新"), 1)]),
            _: 1
          }, 8, ["loading", "disabled"])]), I[21] || (I[21] = re("div", {
            style: {
              "font-size": "12px",
              color: "var(--n-text-color-3)",
              "line-height": "1.5"
            }
          }, ' 点击"检查更新"按钮，系统将自动检查是否有新版本可用。如果发现新版本，会弹出更新提示对话框。 ', -1))])]),
          _: 1
        })]),
        _: 1
      }, 8, ["style"])]),
      _: 1
    }, 8, ["bordered", "size"])], 2)], 6));
  }
})
</script>
