import { ref, watch, nextTick } from 'vue'

const ui = ref(!0)
const tn = ref("#f0a020")
const jd = ref("sidebar")
const lN = ["sidebar", "top"]
function Ih(e) {
  return lN.includes(e)
}
const BS = "#101014"
const $S = "#f5f5f5"
function RS(e) {
  return e ? BS : $S
}
function Ph() {
  const e = document.documentElement
  const t = ui.value
  e.style.setProperty("--app-surface-bg", RS(t))
  e.style.setProperty("--app-surface-fg", t ? "rgba(255, 255, 255, 0.87)" : "#213547")
  const r = t ? "linear-gradient(125deg, rgba(250, 200, 80, 0.09) 0%, rgba(250, 200, 80, 0) 38%), linear-gradient(135deg, rgb(58, 56, 54) 0%, rgb(16, 16, 19) 100%)" : "linear-gradient(125deg, rgba(250, 205, 90, 0.2) 0%, rgba(255, 255, 255, 0) 48%), linear-gradient(135deg, rgb(255, 252, 246) 0%, rgb(230, 226, 218) 100%)"
  e.style.setProperty("--sxjk-list-card-banner-bg", r)
  e.style.setProperty("--sxjk-panel-border", t ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)")
  e.style.setProperty("--sxjk-panel-border-dashed", t ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.14)")
  e.style.setProperty("--sxjk-card-accent-border", "var(--theme-primary-color-15)")
  e.style.setProperty("--sxjk-surface-elevated", t ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.03)")
  e.style.setProperty("--sxjk-panel-surface", t ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)")
  e.style.setProperty("--sxjk-status-run-border", t ? "rgba(25, 190, 107, 0.28)" : "rgba(25, 190, 107, 0.35)")
  e.style.setProperty("--sxjk-status-run-bg", t ? "rgba(25, 190, 107, 0.1)" : "rgba(25, 190, 107, 0.08)")
  e.style.setProperty("--sxjk-status-pause-border", t ? "rgba(148, 163, 184, 0.28)" : "rgba(100, 116, 139, 0.28)")
  e.style.setProperty("--sxjk-status-pause-bg", t ? "rgba(148, 163, 184, 0.1)" : "rgba(148, 163, 184, 0.08)")
  e.style.setProperty("--push-log-expand-list-bg", t ? "rgb(16, 16, 20)" : "rgb(245, 245, 247)")
  e.style.setProperty("--push-log-expand-card-bg", t ? "rgb(48, 46, 54)" : "#ffffff")
  e.style.setProperty("--push-log-expand-card-border", t ? "rgba(255, 255, 255, 0.18)" : "rgba(0, 0, 0, 0.1)")
  e.style.setProperty("--push-log-expand-card-shadow", t ? "0 2px 12px rgba(0, 0, 0, 0.5)" : "0 2px 8px rgba(0, 0, 0, 0.08)")
}
function cN() {
  const e = localStorage.getItem("theme")
  const t = localStorage.getItem("primaryColor")
  console.log("[Theme] 初始化主题:", { savedTheme: e, savedPrimaryColor: t })
  ;(e === "light" || e === "dark") && (ui.value = e === "dark")
  t && (tn.value = t)
  console.log("[Theme] 初始主题色:", tn.value)
  ps()
  Ph()
}
function dN() {
  const e = localStorage.getItem("sxjk-layout")
  Ih(e) && (jd.value = e)
}
function uN(e) {
  Ih(e) && (jd.value = e, localStorage.setItem("sxjk-layout", e), window.api?.updateAppConfig && window.api.updateAppConfig({ layout: e }).catch(t => {
    console.error("[Theme] 保存布局配置失败:", t)
  }))
}
function ps() {
  const e = document.documentElement
  const t = tn.value
  const r = t.replace("#", "")
  const o = parseInt(r.substring(0, 2), 16)
  const n = parseInt(r.substring(2, 4), 16)
  const i = parseInt(r.substring(4, 6), 16)
  e.style.setProperty("--theme-primary-color", t)
  e.style.setProperty("--theme-primary-color-rgb", `${o}, ${n}, ${i}`)
  e.style.setProperty("--theme-primary-color-10", `rgba(${o}, ${n}, ${i}, 0.1)`)
  e.style.setProperty("--theme-primary-color-15", `rgba(${o}, ${n}, ${i}, 0.15)`)
  e.style.setProperty("--theme-primary-color-20", `rgba(${o}, ${n}, ${i}, 0.2)`)
  e.style.setProperty("--theme-primary-color-05", `rgba(${o}, ${n}, ${i}, 0.05)`)
  e.style.setProperty("--theme-primary-color-08", `rgba(${o}, ${n}, ${i}, 0.08)`)
  e.style.setProperty("--theme-primary-color-03", `rgba(${o}, ${n}, ${i}, 0.03)`)
}
async function fN() {
  if (!window.api?.getAppConfig) {
    console.warn("[Theme] window.api.getAppConfig 不存在")
    return
  }
  try {
    const e = await window.api.getAppConfig()
    console.log("[Theme] 加载配置文件结果:", e)
    e && e.ok && e.config ? (console.log("[Theme] 配置文件内容:", e.config), e.config.theme && (ui.value = e.config.theme === "dark", localStorage.setItem("theme", e.config.theme), console.log("[Theme] 从配置文件加载主题模式:", e.config.theme)), e.config.primaryColor && (console.log("[Theme] 从配置文件加载主题色:", e.config.primaryColor, "当前值:", tn.value), tn.value = e.config.primaryColor, localStorage.setItem("primaryColor", e.config.primaryColor), ps(), console.log("[Theme] 主题色已更新为:", tn.value)), Ih(e.config.layout) && (jd.value = e.config.layout, localStorage.setItem("sxjk-layout", e.config.layout), console.log("[Theme] 从配置文件加载布局:", e.config.layout))) : console.log("[Theme] 配置文件不存在，使用 localStorage 的值")
  } catch (e) {
    console.error("[Theme] 加载主题配置失败:", e)
  }
}
function pN(e) {
  ui.value = e
  const t = e ? "dark" : "light"
  localStorage.setItem("theme", t)
  window.api?.updateAppConfig && window.api.updateAppConfig({ theme: t }).catch(r => {
    console.error("[Theme] 保存主题配置失败:", r)
  })
}
async function hN(e) {
  if (tn.value = e, localStorage.setItem("primaryColor", e), window.api?.updateAppConfig) try {
    await window.api.updateAppConfig({ primaryColor: e })
  } catch (t) {
    console.error("[Theme] 保存主题色配置失败:", t)
  }
  ps()
}
function Bh(e) {
  if (console.log("[Theme] ========== 收到主题变化事件 =========="), console.log("[Theme] 事件对象:", e), console.log("[Theme] 事件详情:", e?.detail), !e?.detail) {
    console.error("[Theme] 事件详情为空，无法处理")
    return
  }
  const { theme: t, primaryColor: r } = e.detail
  console.log("[Theme] 新主题:", t, "新主题色:", r)
  ;(t === "dark" || t === "light") && (console.log("[Theme] 更新主题模式:", ui.value, "->", t === "dark"), ui.value = t === "dark", localStorage.setItem("theme", t))
  r && (console.log("[Theme] 更新主题色:", tn.value, "->", r), tn.value = r, localStorage.setItem("primaryColor", r), console.log("[Theme] 主题色已保存到 localStorage:", r), nextTick(() => {
    ps()
    console.log("[Theme] CSS 变量已更新")
  }))
  console.log("[Theme] ===================================")
}
function gN() {
  console.log("[Theme] 注册主题变化监听器")
  window.addEventListener("theme-changed", Bh)
}
function mN() {
  window.removeEventListener("theme-changed", Bh)
}
watch(tn, () => {
  ps()
}, { immediate: !0 })
watch(ui, () => Ph(), { immediate: !0 })

export function useAppTheme() {
  return {
    isDark: ui,
    primaryColor: tn,
    layout: jd,
    initTheme: cN,
    initLayout: dN,
    setLayout: uN,
    loadThemeFromConfig: fN,
    toggleTheme: pN,
    updatePrimaryColor: hN,
    handleThemeChange: Bh,
    registerThemeListener: gN,
    removeThemeListener: mN,
    updateCSSVariables: ps,
    syncAppSurfaceBg: Ph,
    appSurfaceBgForMode: RS,
    APP_SURFACE_DARK: BS,
    APP_SURFACE_LIGHT: $S
  }
}
