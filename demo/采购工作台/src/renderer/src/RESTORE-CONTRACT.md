# RESTORE-CONTRACT.md — 咸鱼外卖助手渲染层「还原契约」

> 阶段一唯一先行交付物。后续壳层 / 页面 / 共享实现任务**只按本契约互相引用**；
> 凡本文档未登记的符号一律不得跨模块 import。

## 0. 结论摘要

- 正表覆盖 `rea-alias-classification.txt` 全部 **231** 个 ORIG，另补 1 行 store（`Hd`→`sxjkNav`，页面未用、壳层备查）：**正表共 232 行**。
- 分类计数：api=23、component=1、composable=1、inline-emu=3、store=6、util=109、vendor:date-fns=12、vendor:naive-ui=29、vendor:naive-ui-internal=38、vendor:other=7、vendor:vue=3。
- 主 bundle 仅含 1 个 axios 请求实例 `it`（`new PS({})`）→ `@/api/client.js`。
- pinia `defineStore` 定义全部 6 个：`user / sxjkNav / operationFloat / sxjkClientPref / sxjkShopListen / sxjkListen`。
- `$ / D / z / j / rr` **不是 lodash**，而是 css-render 的 `cB / cE / c / cM / cNotM`；`Lt/At` = evtd 的 `on/off`。
- 所有 naive-ui 组件用 `naive-ui` 包的真实导出名（`NButton` 等）；naive 内部件集中登记为 `vendor:naive-ui-internal` 并给替换建议。
- `window.api.*`（preload 桥）一律照 bundle 原样直接用，不进契约表。

## 1. 分类取值与模块约定

| 分类 | 含义 | 落地位置 |
|---|---|---|
| `store` | pinia defineStore | `@/stores/<id>.js`，导出 `use<PascalId>Store` |
| `api` | 调 `it.<method>("/app/..")` | `@/api/<group>.js`，导出语义化函数名 |
| `util` | 纯函数工具 | `@/utils/<domain>.js`，导出语义化名 |
| `component` | 跨页组件 | `@/components/<Name>.vue`，default 导出 |
| `composable` | 组合式函数 | `@/composables/<Name>.js`，导出 `use<X>` |
| `vendor:naive-ui` | naive-ui 公开 API | 直接从 `naive-ui` import |
| `vendor:naive-ui-internal` | naive 内部实现 | 用公开 API / 本地小工具等价替换 |
| `vendor:vue` / `vendor:date-fns` / `vendor:other` | 第三方包 | 从对应包 import 真实 API 名 |
| `inline-emu` | bundle 内联工具模仿 | 单页用 → `local-to-page:<Page>`（页面自行内联） |
| `shell` | 仅壳层使用 | 契约标 `shell 自理`，导出名 `-` |

**模块路径速览**

- `api` → `@/api/activation.js`、`@/api/client.js`、`@/api/dingtalk.js`、`@/api/xySxjk.js`
- `component` → `@/components/SxjkPageNoticeBanner.vue`
- `composable` → `@/composables/useAppTheme.js`
- `inline-emu` → `local-to-page:ShopMonitors`
- `store` → `@/stores/operationFloat.js`、`@/stores/sxjkClientPref.js`、`@/stores/sxjkListen.js`、`@/stores/sxjkShopListen.js`、`@/stores/user.js`
- `util` → `@/utils/account.js`、`@/utils/app-socket.js`、`@/utils/constants.js`、`@/utils/embed.js`、`@/utils/error.js`、`@/utils/format.js`、`@/utils/guest-auth.js`、`@/utils/identity.js`、`@/utils/keywords.js`、`@/utils/limit.js`、`@/utils/listen.js`、`@/utils/monitor.js`、`@/utils/notify.js`、`@/utils/schedule.js`、`@/utils/seller-blacklist.js`
- `vendor:date-fns` → `date-fns/_lib/defaultOptions`、`date-fns/_lib/normalizeDates`、`date-fns/constants`、`date-fns/constructFrom`、`date-fns/isSameWeek`、`date-fns/locale/en-US`、`date-fns/startOfWeek`
- `vendor:naive-ui` → `naive-ui`
- `vendor:naive-ui-internal` → `naive-ui/es/_internal/binder`、`naive-ui/es/_internal/button`、`naive-ui/es/_internal/follower`、`naive-ui/es/_internal/scrollbar`、`naive-ui/es/_internal/target`、`naive-ui/es/_mixins`、`naive-ui/es/_mixins/use-style`、`naive-ui/es/_mixins/use-theme`、`naive-ui/es/_styles`、`naive-ui/es/_utils`、`naive-ui/es/_utils/css`、`naive-ui/es/_utils/vue`、`naive-ui/es/auto-complete`、`naive-ui/es/button`、`naive-ui/es/button-group`、`naive-ui/es/date-picker`、`naive-ui/es/input`、`naive-ui/es/notification`、`naive-ui/es/popover`、`naive-ui/es/time-picker`
- `vendor:other` → `css-render`、`evtd`、`seemly`
- `vendor:vue` → `vue`

## 2. 契约正表（231 + 1 = 232 行）

| ORIG | 分类 | 模块路径 | 导出名 | 备注 |
|---|---|---|---|---|
| `$` | vendor:other | `css-render` | cB | css-render：`cB` 样式块构造（页面用于自定义 CSS） |
| `$E` | util | `@/utils/account.js` | normalizeAccountMeta | 账号元数据归一（name/phone/id + 隐私打码） |
| `$c` | util | `@/utils/schedule.js` | MAX_POLL_MS | =864e5 |
| `Ad` | vendor:naive-ui-internal | `naive-ui/es/_utils` | throwError | `[naive/x]: msg` 抛错 |
| `B7` | util | `@/utils/limit.js` | fetchLimitState | 拉取限额状态 |
| `BC` | util | `@/utils/guest-auth.js` | runGuestCookieAuthInAppWindow | 应用内窗口游客授权（frozen 名） |
| `BW` | vendor:naive-ui-internal | `naive-ui/es/_utils` | recordInvalidVNode | WeakSet 记录无效 vnode |
| `Br` | vendor:other | `seemly` | parseColor | seemly 颜色解析（hex/rgb/hsl → rgba 数组） |
| `CA` | api | `@/api/xySxjk.js` | getGlobalGreeting | GET /app/xy-sxjk/globalGreeting |
| `CW` | util | `@/utils/account.js` | getEnablePrivacyMask | 读取 enablePrivacyMask（默认 true） |
| `D` | vendor:other | `css-render` | cE | css-render：`cE` |
| `D0` | util | `@/utils/limit.js` | MAX_AREA_TOKENS | =24 |
| `DW` | vendor:date-fns | `date-fns/constants` | millisecondsInHour | =36e5 |
| `Da` | util | `@/utils/error.js` | isAccountRiskError | 账号风控/挤爆/验证类错误判断 |
| `Dh` | util | `@/utils/limit.js` | normalizeAreaTokens | 地区 token 归一 |
| `Dp` | vendor:naive-ui-internal | `naive-ui/es/_internal/binder` | VBinder | @/components/internal/VBinder.vue 等价 |
| `Dr` | vendor:naive-ui-internal | `naive-ui/es/_utils` | toRefSmart | object/ref 兼容 toRef |
| `Dt` | vendor:naive-ui-internal | `naive-ui/es/_mixins` | （useTheme 等价） | 返回 mergedClsPrefixRef 等；用 NConfigProvider + useTheme 等价替换 |
| `Ec` | vendor:naive-ui-internal | `naive-ui/es/_utils` | flattenOptions | flatten 树形 options（下拉） |
| `Ed` | inline-emu | `local-to-page:ShopMonitors` | - | ShopMonitors 内联 omit（浅拷贝除键） |
| `FE` | util | `@/utils/account.js` | renderAccountStatus | 登录状态渲染（已登录/过期/未登录） |
| `FP` | vendor:date-fns | `date-fns/locale/en-US` | enUS | 英文 locale 对象（bundle 内建） |
| `FW` | vendor:date-fns | `date-fns/constants` | millisecondsInMinute | =6e4 |
| `Fd` | vendor:naive-ui-internal | `naive-ui/es/popover` | （popover props） | naive 内部 popover props 对象 |
| `Fh` | util | `@/utils/listen.js` | normalizeListenAccountIds | 监听账号 id 列表归一（frozen 名 normalizeListenAccountIds） |
| `Fi` | util | `@/utils/notify.js` | canSendDingtalkMarkdown | 环境是否支持钉钉 Markdown |
| `Fv` | vendor:naive-ui | `naive-ui` | NForm | 模板用 <n-form> |
| `GI` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue` | getFirstSlotVNode | slot 首个 vnode（多子告警） |
| `GW` | util | `@/utils/limit.js` | resolveAreaLabel | 地区选择 → 展示标签 |
| `HH` | util | `@/utils/seller-blacklist.js` | getCachedSellerKeys | 返回黑名单缓存 Set |
| `HW` | vendor:naive-ui-internal | `naive-ui/es/_internal/button` | InternalButton | = xr（NButton）内部引用别名 |
| `Hn` | vendor:naive-ui-internal | `naive-ui/es/_mixins` | （useFullscreenTarget） | naive 内部全屏 target/to |
| `I7` | util | `@/utils/limit.js` | summarizeUsage | 统计启用监听/店铺数量 |
| `IW` | util | `@/utils/identity.js` | identity | 恒等函数（与 OW 同，合并） |
| `J9` | util | `@/utils/listen.js` | normalizeListenTaskIds | 监听任务 id 列表归一（白名单集 Z9） |
| `JW` | util | `@/utils/error.js` | getMtopRiskMessage | 风控中文提示（含剩余分钟） |
| `Jo` | vendor:naive-ui | `naive-ui` | NAlert | 模板用 <n-alert> |
| `K2` | api | `@/api/activation.js` | activateUserApi | POST /app/activation/activate（原 frozen 名 activateUserApi） |
| `K4` | vendor:naive-ui-internal | `naive-ui/es/_utils` | useKeyboardModifiers | 组合键/快捷键盘状态跟踪 |
| `KA` | util | `@/utils/monitor.js` | syncLocalAccountsToMain | 同步本地账号到主进程 |
| `KH` | util | `@/utils/schedule.js` | MIN_INTERVAL_SEC | =3 |
| `KW` | util | `@/utils/notify.js` | notifyListenStepResult | 监听步骤结果通知 |
| `L7` | util | `@/utils/error.js` | getRequestErrorMessage | 请求错误 → "请求失败" 兜底 |
| `LW` | vendor:naive-ui-internal | `naive-ui/es/auto-complete` | （peer/theme） | naive AutoComplete 内部 theme/peer 描述 |
| `Lc` | util | `@/utils/monitor.js` | syncAccountsWithMain | 账号与主进程同步 |
| `Lp` | vendor:naive-ui-internal | `naive-ui/es/_internal/follower` | VFollower | @/components/internal/VFollower.vue 等价 |
| `Lt` | vendor:other | `evtd` | on | evtd 事件监听 `on`（配套 At=off） |
| `M7` | util | `@/utils/monitor.js` | deepClone | JSON 深拷贝 |
| `MA` | util | `@/utils/monitor.js` | HYDRATE_FLAG | ="sxjk-local-accounts-hydrated" |
| `Mo` | util | `@/utils/format.js` | toBoolFlagAlias | ed 别名（同实现） |
| `O7` | util | `@/utils/monitor.js` | uuidv4 | 生成 uuid |
| `O9` | store | `@/stores/operationFloat.js` | useOperationFloatStore | Za("operationFloat") |
| `OW` | util | `@/utils/identity.js` | identity | 恒等函数（IW 同实现，合并），多页共用 |
| `Oa` | store | `@/stores/sxjkListen.js` | useSxjkListenStore | Za("sxjkListen") |
| `On` | util | `@/utils/notify.js` | sendDingtalkMarkdown | 发送钉钉 Markdown |
| `P7` | util | `@/utils/limit.js` | buildLimitView | 构造限额视图对象 |
| `PE` | util | `@/utils/account.js` | maskPhone | 手机号打码 138****8888 |
| `PT` | vendor:naive-ui-internal | `naive-ui/es/button-group` | （theme vars） | naive ButtonGroup 主题变量（css-render 块） |
| `Pn` | vendor:naive-ui | `naive-ui` | NScrollbar | 模板用 <n-scrollbar> |
| `Q1` | vendor:naive-ui | `naive-ui` | NPopover | 模板用 <n-popover> |
| `QW` | util | `@/utils/keywords.js` | mergeKeywords | 合并两组关键词 |
| `RW` | vendor:date-fns | `date-fns/constants` | millisecondsInWeek | =6048e5 |
| `SU` | util | `@/utils/monitor.js` | SESSION_CHECKED_FLAG | ="sxjk-accounts-session-checked" |
| `SW` | util | `@/utils/account.js` | resolveAccountAvatar | 头像 URL 归一（goofishAvatar） |
| `Sd` | util | `@/utils/notify.js` | canConfirmBuyMiaopai | 环境是否支持秒拍确认购买 |
| `Sp` | util | `@/utils/error.js` | classifyListenError | 监听错误分类 |
| `TW` | vendor:date-fns | `date-fns/constants` | millisecondsInDay | =864e5 |
| `U0` | util | `@/utils/limit.js` | canEnableMore | 增量判断能否再启用 |
| `U1` | vendor:naive-ui | `naive-ui` | NScrollbar | = Pn 别名，同为 NScrollbar |
| `UW` | vendor:naive-ui-internal | `naive-ui/es/date-picker` | （peer/theme） | naive DatePicker 内部 theme/peer 描述 |
| `Uh` | util | `@/utils/guest-auth.js` | runGuestCookieAuthSilent | 静默游客授权（frozen 名） |
| `V0` | store | `@/stores/sxjkShopListen.js` | useSxjkShopListenStore | Za("sxjkShopListen") |
| `VW` | util | `@/utils/limit.js` | buildDivisionIndex | 构建省市区索引 |
| `Vd` | util | `@/utils/keywords.js` | MAX_KEYWORD_COUNT | =80 |
| `Vf` | util | `@/utils/keywords.js` | normalizeImageUrl | 图片 URL 归一 |
| `Vi` | vendor:naive-ui-internal | `naive-ui/es/_utils` | getEventPath0 | 取值 composedPath()[0] |
| `Vt` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue` | resolveSlotWithFallback | slot vnode 取首个有效 |
| `W0` | util | `@/utils/keywords.js` | normalizeSellerIdsList | 卖家 id 列表归一 |
| `W6` | vendor:naive-ui | `naive-ui` | NTooltip | 模板用 <n-tooltip> |
| `WW` | vendor:naive-ui | `naive-ui` | NPopconfirm | 模板用 <n-popconfirm> |
| `Wo` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme` | （theme adapter） | naive 内部 theme adapter |
| `X$` | vendor:naive-ui | `naive-ui` | NIcon(Add) | naive Add 图标组件（InputNumber "+"） |
| `X2` | api | `@/api/activation.js` | queryActivationRecordApi | POST /app/activation/queryActivationRecord（原 frozen 名 queryActivationRecordApi） |
| `XF` | vendor:naive-ui-internal | `naive-ui/es/notification` | （api） | naive Notification api 常量 |
| `XH` | util | `@/utils/schedule.js` | MAX_INTERVAL_SEC | =86400 |
| `XI` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue` | resolveSlotVNodeAlt | slot vnode 变体检查 |
| `XW` | util | `@/utils/format.js` | hasDingtalkRobotWebhook | 是否存在带 webhook+secret 的机器人 |
| `Xe` | vendor:vue | `vue` | callIfFnArray | 对函数/数组调用 helper（多页用） |
| `Xx` | util | `@/utils/account.js` | sanitizeAccountInput | 账号输入清洗 |
| `Y6` | vendor:naive-ui | `naive-ui` | NIcon | 模板用 <n-icon> |
| `YW` | util | `@/utils/keywords.js` | normalizeKeywordInput | 关键词归一 |
| `Ye` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-style` | （useStyle） | naive 内部样式挂载/ssr；还原时由组件自身处理 |
| `Yi` | vendor:naive-ui | `naive-ui` | NDivider | 模板用 <n-divider> |
| `Ym` | vendor:date-fns | `date-fns/startOfWeek` | startOfWeek | 内部 helper |
| `ZW` | util | `@/utils/error.js` | RISK_BACKOFF_TAG | ="lv" 风控退避标记 |
| `Zn` | util | `@/utils/schedule.js` | isScheduleEnabled | schedule_enabled 有效且当前在窗口内 |
| `_7` | util | `@/utils/schedule.js` | resolveScheduleStart | 计算本轮调度起点 |
| `_A` | api | `@/api/xySxjk.js` | getSellerBlacklistKeys | GET /app/xy-sxjk/sellerBlacklist/sellerKeys |
| `_W` | util | `@/utils/account.js` | renderAccountCell | 账号列表单元格渲染 |
| `_a` | util | `@/utils/guest-auth.js` | GUEST_NO_ACCOUNT_TIP | 文案常量 |
| `_p` | util | `@/utils/app-socket.js` | ensureAppPresenceSocket | frozen 名 ensureAppPresenceSocket |
| `aV` | util | `@/utils/guest-auth.js` | GUEST_NO_COOKIE_TIP | 文案常量 |
| `aW` | api | `@/api/xySxjk.js` | getGlobalKeywords | GET /app/xy-sxjk/globalKeywords |
| `ad` | store | `@/stores/sxjkClientPref.js` | useSxjkClientPrefStore | Za("sxjkClientPref") |
| `al` | vendor:vue | `vue` | （clickoutside 指令对象） | @/directives/clickOutside.js 等价 |
| `b0` | vendor:naive-ui | `naive-ui` | NRadioGroup | 模板用 <n-radio-group> |
| `bW` | api | `@/api/xySxjk.js` | prefetchGreetingSellerReportBatch | POST /app/xy-sxjk/greetingPrefetchSellerReportBatch |
| `bh` | vendor:naive-ui | `naive-ui` | useMessage | naive-ui 组合式 API（需 NMessageProvider 包裹） |
| `bp` | util | `@/utils/account.js` | normalizeAvatarUrl | 头像 URL 协议补全/校验 |
| `cV` | util | `@/utils/limit.js` | formatLimitSummary | 限额摘要文案 |
| `cW` | api | `@/api/dingtalk.js` | getDingtalkSettings | GET /app/xy-sxjk/dingtalkSettings |
| `dV` | util | `@/utils/limit.js` | isLimitReached | 是否已达上限 |
| `dW` | api | `@/api/dingtalk.js` | replaceDingtalkSettings | POST /app/xy-sxjk/dingtalkSettings/replace |
| `db` | util | `@/utils/format.js` | MAX_TEXT_LEN | =32 |
| `dr` | vendor:naive-ui | `naive-ui` | NSkeleton | 模板用 <n-skeleton> |
| `ds` | vendor:naive-ui | `naive-ui` | NPopconfirm(icon) | Popconfirm 默认 warning 图标 vnode（页面用完即弃） |
| `eH` | util | `@/utils/limit.js` | parseAreaSelection | 地区选择 → {provId,scope,cityId,areaIds} |
| `eP` | vendor:date-fns | `date-fns/_lib/normalizeDates` | normalizeDates(...args) | 批量归一日期参数（内部 helper） |
| `eV` | util | `@/utils/monitor.js` | clearAccountCacheAndSync | 清缓存并同步账号 |
| `ed` | util | `@/utils/format.js` | toBoolFlag | true/1/"1" → true |
| `fV` | util | `@/utils/keywords.js` | getPrimaryMiaopaiAccountId | 取首个秒拍账号 id |
| `fW` | api | `@/api/xySxjk.js` | addGlobalGreeting | POST /app/xy-sxjk/globalGreeting/add |
| `fa` | composable | `@/composables/useAppTheme.js` | useAppTheme | 应用主题/布局（shell 与 BasicConfig 共用） |
| `gW` | api | `@/api/xySxjk.js` | replaceSellerBlacklist | POST /app/xy-sxjk/sellerBlacklist/replace |
| `gm` | vendor:naive-ui-internal | `naive-ui/es/_utils` | eventPathHasDataset | 事件路径 dataset 判断 |
| `h7` | util | `@/utils/guest-auth.js` | GUEST_OPENED_TIP | 文案常量 |
| `hW` | api | `@/api/xySxjk.js` | removeGlobalGreeting | POST /app/xy-sxjk/globalGreeting/remove |
| `iF` | vendor:naive-ui | `naive-ui` | NDropdown | 模板用 <n-dropdown> |
| `iV` | util | `@/utils/guest-auth.js` | GUEST_NEED_LOGIN_TIP | 文案常量 |
| `iW` | api | `@/api/xySxjk.js` | getSellerBlacklist | GET /app/xy-sxjk/sellerBlacklist |
| `ih` | vendor:naive-ui-internal | `naive-ui/es/_styles` | fadeInScaleUpTransition | naive 内部过渡样式 |
| `is` | vendor:naive-ui-internal | `naive-ui/es/_mixins` | （useMergedSize） | naive 内部 size 合并 |
| `it` | api | `@/api/client.js` | http | new PS({}) 请求实例；同模块导出 normalizeErrorMsg/getGlobalMessage/setGlobalMessage/notifyGlobalWarning/Request |
| `j` | vendor:other | `css-render` | cM | css-render：`cM`（非 lodash） |
| `j0` | util | `@/utils/schedule.js` | MIN_POLL_MS | =100 |
| `k7` | util | `@/utils/schedule.js` | isTaskCurrentlyEnabled | enabled===true 且在窗口内 |
| `kW` | util | `@/utils/account.js` | renderRemarkDecorated | 备注徽标装饰渲染 |
| `ki` | vendor:naive-ui | `naive-ui` | NRadio | 模板用 <n-radio> |
| `kn` | vendor:naive-ui-internal | `naive-ui/es/_utils` | warnError | `[naive/x]: msg` console.error |
| `ko` | util | `@/utils/format.js` | truncateText | 字符串/数字截断（默认 48） |
| `l7` | util | `@/utils/schedule.js` | resolvePollIntervalMs | 轮询间隔解析（夹取） |
| `l9` | component | `@/components/SxjkPageNoticeBanner.vue` | SxjkPageNoticeBanner | 跨页公告横幅（7 页共用） |
| `lV` | util | `@/utils/guest-auth.js` | validateShopMonitorEnable | 校验能否开启店铺监听 |
| `lW` | api | `@/api/xySxjk.js` | getDeviceListenPolicy | GET /app/xy-sxjk/deviceListenPolicy |
| `m7` | util | `@/utils/guest-auth.js` | isGuestCookieNeedAuthError | 是否需游客登录错误（frozen 名） |
| `mC` | util | `@/utils/error.js` | isMtopRiskActive | 是否在 mtop 风控期 |
| `mH` | util | `@/utils/format.js` | clampText | 按 db(=32) 截断 |
| `mW` | api | `@/api/xySxjk.js` | addSellerBlacklist | POST /app/xy-sxjk/sellerBlacklist/add |
| `me` | vendor:naive-ui-internal | `naive-ui/es/_utils/css` | withSuffix | css var 后缀拼接 helper |
| `ml` | util | `@/utils/schedule.js` | clampPollIntervalMs | 夹取到 [j0,$c] |
| `mo` | vendor:naive-ui-internal | `naive-ui/es/_utils` | useControlledRef | 受控/非受控值合并 helper |
| `mp` | util | `@/utils/notify.js` | confirmBuyMiaopai | 秒拍确认购买 |
| `nC` | util | `@/utils/keywords.js` | KEYWORD_SPLIT_RE | 分隔符正则 |
| `nM` | vendor:naive-ui-internal | `naive-ui/es/_internal/scrollbar` | InternalScrollbar | @/components/internal/InternalScrollbar.vue（薄封装 NScrollbar） |
| `nP` | vendor:date-fns | `date-fns/isSameWeek` | isSameWeek | 内部 helper |
| `nV` | util | `@/utils/guest-auth.js` | GUEST_AUTH_STEPS | 文案数组（3 步引导） |
| `nW` | api | `@/api/xySxjk.js` | getAppConfig | GET /app/xy-sxjk/config |
| `nb` | util | `@/utils/embed.js` | parseEmbedTabs | 解析 embed_tabs 配置 |
| `nd` | util | `@/utils/seller-blacklist.js` | loadSellerBlacklist | 加载黑名单（缓存/force） |
| `ni` | util | `@/utils/listen.js` | getTaskListenAccountIds | 任务监听账号 id 解析（frozen 名 getTaskListenAccountIds） |
| `nl` | util | `@/utils/account.js` | normalizeDeviceCode | 设备码归一（大写去空白） |
| `o7` | util | `@/utils/account.js` | isAccountRiskCooling | 账号是否处于风控冷却 |
| `oC` | util | `@/utils/keywords.js` | MAX_KEYWORD_LEN | =120 |
| `oP` | vendor:date-fns | `date-fns/_lib/normalizeDates` | normalizeDates | 内部 helper |
| `oV` | util | `@/utils/guest-auth.js` | GUEST_AUTH_GUIDE_TIP | 文案常量 |
| `oW` | api | `@/api/xySxjk.js` | getImTestTarget | GET /app/xy-sxjk/imTestTarget |
| `oi` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue` | resolveSlotVNode | slot vnode 有效性检查 |
| `or` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme` | （useThemeClass） | naive 内部主题 class |
| `pM` | vendor:naive-ui | `naive-ui` | NSpin | 模板用 <n-spin> |
| `pW` | api | `@/api/xySxjk.js` | updateGlobalGreeting | POST /app/xy-sxjk/globalGreeting/update |
| `py` | util | `@/utils/account.js` | getAccountDisplayName | 账号展示名，缺省 "账号" |
| `qS` | util | `@/utils/seller-blacklist.js` | pickSellerBlacklistId | 提取黑名单展示 id |
| `qW` | util | `@/utils/limit.js` | resolveAreaKeys | 地区选择 → pKey 数组 |
| `r7` | util | `@/utils/account.js` | seedRiskCacheFromAccounts | 用账号列表播种风控冷却缓存 |
| `rH` | util | `@/utils/limit.js` | collectAreaChildren | 收集地区子节点 value |
| `rP` | vendor:date-fns | `date-fns/_lib/defaultOptions` | getDefaultOptions | 内部 helper |
| `rV` | util | `@/utils/listen.js` | resolveListenCookie | 解析监听 Cookie（优先后端 snapshot） |
| `rW` | api | `@/api/xySxjk.js` | getDivisionCascaderOptions | GET /app/xy-sxjk/divisionCascaderOptions |
| `ro` | store | `@/stores/user.js` | useUserStore | Za("user") |
| `rr` | vendor:other | `css-render` | cNotM | css-render：`cNotM`（非 lodash） |
| `rs` | vendor:naive-ui-internal | `naive-ui/es/_utils` | useIsMounted | onMounted 后 true 的 ref |
| `s1` | vendor:date-fns | `date-fns/constructFrom` | constructFrom | 内部 helper |
| `sF` | vendor:naive-ui-internal | `naive-ui/es/time-picker` | （peer/theme） | naive TimePicker 内部 theme/peer 描述 |
| `sV` | util | `@/utils/listen.js` | getExcludedAccountIds | 过滤出可选的其它账号 id 集 |
| `sW` | api | `@/api/xySxjk.js` | getPollIntervalGuide | GET /app/xy-sxjk/pollIntervalGuide |
| `si` | util | `@/utils/constants.js` | APP_PRODUCT | ="XY_SXJK" |
| `ss` | vendor:naive-ui-internal | `naive-ui/es/_utils` | createIconRender | 图标 vnode 工厂 |
| `tH` | util | `@/utils/limit.js` | findAreaNode | 按 value 查地区节点 |
| `tM` | vendor:naive-ui | `naive-ui` | NProgress | 模板用 <n-progress> |
| `tV` | util | `@/utils/guest-auth.js` | isGuestCookieExpired | Cookie 时间戳超过 f7 视为过期（任务书列在 schedule，按实现归此处） |
| `ta` | util | `@/utils/keywords.js` | collectItemImages | 商品图片 URL 收集去重 |
| `tm` | util | `@/utils/monitor.js` | isSxjkCloudMode | 常量 true |
| `uC` | util | `@/utils/seller-blacklist.js` | applySellerBlacklistPatch | 应用黑名单 patch |
| `uV` | util | `@/utils/listen.js` | toggleListenEnabled | 启用/停用单个监听 |
| `uW` | api | `@/api/xySxjk.js` | generateMatchKeywords | POST /app/xy-sxjk/generateMatchKeywords |
| `ua` | vendor:naive-ui-internal | `naive-ui/es/button` | （theme） | naive Button theme 对象 |
| `ub` | util | `@/utils/keywords.js` | MAX_KEYWORD_TOTAL | =1600 |
| `uf` | vendor:naive-ui | `naive-ui` | NSwitch | 模板用 <n-switch> |
| `ul` | vendor:naive-ui | `naive-ui` | NCard | 模板用 <n-card> |
| `un` | vendor:naive-ui | `naive-ui` | NFormItem | 模板用 <n-form-item> |
| `us` | vendor:naive-ui-internal | `naive-ui/es/input` | （peer/theme） | naive Input theme/peer 描述 |
| `v0` | vendor:naive-ui | `naive-ui` | NInput | 模板用 <n-input> |
| `v7` | util | `@/utils/guest-auth.js` | probeGuestCookie | 探测游客 Cookie（frozen 名） |
| `vM` | vendor:naive-ui | `naive-ui` | NTabPane | 模板用 <n-tab-pane> |
| `vW` | api | `@/api/xySxjk.js` | removeSellerBlacklist | POST /app/xy-sxjk/sellerBlacklist/remove |
| `vh` | vendor:naive-ui | `naive-ui` | NModal | 模板用 <n-modal> |
| `vl` | util | `@/utils/schedule.js` | normalizeTimeHM | "HH:MM" 归一 |
| `vo` | vendor:naive-ui | `naive-ui` | NIcon | 内部 BaseIcon 组件，还原时直接用 NIcon |
| `vt` | vendor:naive-ui-internal | `naive-ui/es/_mixins` | （commonLight theme） | naive 组件 common theme 对象 |
| `wD` | vendor:naive-ui | `naive-ui` | NDrawerContent | 模板用 <n-drawer-content> |
| `wM` | vendor:naive-ui | `naive-ui` | NTabs | 模板用 <n-tabs> |
| `wW` | util | `@/utils/monitor.js` | syncAccountsByIds | 按 id 批量同步 |
| `wy` | util | `@/utils/notify.js` | notifyLockOrderResult | 锁单结果通知 |
| `x7` | util | `@/utils/guest-auth.js` | ensureGuestCookie | 确保游客 Cookie（frozen 名） |
| `xD` | vendor:naive-ui | `naive-ui` | NDrawer | 模板用 <n-drawer> |
| `xW` | api | `@/api/xySxjk.js` | upsertPcAccount | POST /app/xy-sxjk/pcAccounts/upsert |
| `xb` | util | `@/utils/schedule.js` | formatTimeRange | 两时间点 → "HH:MM–HH:MM" |
| `xn` | inline-emu | `local-to-page:ShopMonitors` | - | ShopMonitors 内联 pick |
| `xp` | util | `@/utils/account.js` | pickAccountMeta | 抽取 {id,meta:{name,phone,...}} |
| `xr` | vendor:naive-ui | `naive-ui` | NButton | 模板用 <n-button> |
| `xt` | util | `@/utils/format.js` | normalizeErrorMsg | 错误信息 → 可读字符串 |
| `yW` | util | `@/utils/monitor.js` | syncAccountWithMain | 单账号同步 |
| `yn` | inline-emu | `local-to-page:ShopMonitors` | - | ShopMonitors 内联 Object.keys |
| `yo` | vendor:vue | `vue` | （SFC 编译辅助） | `__vccOpts` 合并；还原为标准 SFC 后不需要，页面不得 import |
| `yp` | util | `@/utils/account.js` | isAccountLoggedIn | 账号登录态判断 |
| `yy` | util | `@/utils/notify.js` | notifyListenStatus | 监听状态通知 |
| `z` | vendor:other | `css-render` | c | css-render：`c` 选择器/样式构造 |
| `z1` | vendor:naive-ui-internal | `naive-ui/es/_mixins` | （useMergedLocale） | naive 内部 locale 读取 |
| `zW` | vendor:date-fns | `date-fns/constants` | millisecondsInSecond | =1e3 |
| `za` | util | `@/utils/error.js` | resolveCookieBackoffMs | 按错误类型解析 Cookie 退避时长 |
| `zp` | vendor:naive-ui-internal | `naive-ui/es/_internal/target` | VTarget | @/components/internal/VTarget.vue 等价 |
| `Hd` | store | `@/stores/sxjkNav.js` | useSxjkNavStore | Za("sxjkNav")；页面未用，壳层备查（classification 未列，补齐 defi neStore 全覆盖） |

## 附录A：页面 import 速查

按页面分包列出「exportAlias → ORIG → 该写的 import」。`vendor:naive-ui` 一律 `import { NXxx } from 'naive-ui'`；
`local-to-page` 表示该符号由页面自行内联（不 import）；`-` 表示无需 import（如 `yo`）。

### Home-Cj3VxQA5

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `A` | `si` | util | `@/utils/constants.js:APP_PRODUCT` | import { APP_PRODUCT } from '@/utils/constants.js' |
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `C` | `it` | api | `@/api/client.js:http` | import { http } from '@/api/client.js' |
| `D` | `O9` | store | `@/stores/operationFloat.js:useOperationFloatStore` | import { useOperationFloatStore } from '@/stores/operationFloat.js' |
| `E` | `nb` | util | `@/utils/embed.js:parseEmbedTabs` | import { parseEmbedTabs } from '@/utils/embed.js' |
| `F` | `wM` | vendor:naive-ui | `naive-ui:NTabs` | import { NTabs } from 'naive-ui' |
| `G` | `vM` | vendor:naive-ui | `naive-ui:NTabPane` | import { NTabPane } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `I` | `fa` | composable | `@/composables/useAppTheme.js:useAppTheme` | import { useAppTheme } from '@/composables/useAppTheme.js' |
| `N` | `dr` | vendor:naive-ui | `naive-ui:NSkeleton` | import { NSkeleton } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `e` | `ro` | store | `@/stores/user.js:useUserStore` | import { useUserStore } from '@/stores/user.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |

### Profile-DVLRMdmC

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `A` | `si` | util | `@/utils/constants.js:APP_PRODUCT` | import { APP_PRODUCT } from '@/utils/constants.js' |
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `N` | `dr` | vendor:naive-ui | `naive-ui:NSkeleton` | import { NSkeleton } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `e` | `ro` | store | `@/stores/user.js:useUserStore` | import { useUserStore } from '@/stores/user.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `i` | `Fv` | vendor:naive-ui | `naive-ui:NForm` | import { NForm } from 'naive-ui' |
| `j` | `un` | vendor:naive-ui | `naive-ui:NFormItem` | import { NFormItem } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `l` | `Jo` | vendor:naive-ui | `naive-ui:NAlert` | import { NAlert } from 'naive-ui' |
| `m` | `K2` | api | `@/api/activation.js:activateUserApi` | import { activateUserApi } from '@/api/activation.js' |
| `q` | `X2` | api | `@/api/activation.js:queryActivationRecordApi` | import { queryActivationRecordApi } from '@/api/activation.js' |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |

### Accounts-BZI7yZt9

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `Y` | `Y6` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a1` | `b0` | vendor:naive-ui | `naive-ui:NRadioGroup` | import { NRadioGroup } from 'naive-ui' |
| `aB` | `Oa` | store | `@/stores/sxjkListen.js:useSxjkListenStore` | import { useSxjkListenStore } from '@/stores/sxjkListen.js' |
| `aD` | `pM` | vendor:naive-ui | `naive-ui:NSpin` | import { NSpin } from 'naive-ui' |
| `aH` | `W6` | vendor:naive-ui | `naive-ui:NTooltip` | import { NTooltip } from 'naive-ui' |
| `ag` | `yp` | util | `@/utils/account.js:isAccountLoggedIn` | import { isAccountLoggedIn } from '@/utils/account.js' |
| `ah` | `iF` | vendor:naive-ui | `naive-ui:NDropdown` | import { NDropdown } from 'naive-ui' |
| `ax` | `Q1` | vendor:naive-ui | `naive-ui:NPopover` | import { NPopover } from 'naive-ui' |
| `bM` | `SU` | util | `@/utils/monitor.js:SESSION_CHECKED_FLAG` | import { SESSION_CHECKED_FLAG } from '@/utils/monitor.js' |
| `bf` | `PE` | util | `@/utils/account.js:maskPhone` | import { maskPhone } from '@/utils/account.js' |
| `c3` | `Sp` | util | `@/utils/error.js:classifyListenError` | import { classifyListenError } from '@/utils/error.js' |
| `c7` | `r7` | util | `@/utils/account.js:seedRiskCacheFromAccounts` | import { seedRiskCacheFromAccounts } from '@/utils/account.js' |
| `c8` | `o7` | util | `@/utils/account.js:isAccountRiskCooling` | import { isAccountRiskCooling } from '@/utils/account.js' |
| `c9` | `mC` | util | `@/utils/error.js:isMtopRiskActive` | import { isMtopRiskActive } from '@/utils/error.js' |
| `ca` | `M7` | util | `@/utils/monitor.js:deepClone` | import { deepClone } from '@/utils/monitor.js' |
| `cb` | `ZW` | util | `@/utils/error.js:RISK_BACKOFF_TAG` | import { RISK_BACKOFF_TAG } from '@/utils/error.js' |
| `cc` | `L7` | util | `@/utils/error.js:getRequestErrorMessage` | import { getRequestErrorMessage } from '@/utils/error.js' |
| `cd` | `Da` | util | `@/utils/error.js:isAccountRiskError` | import { isAccountRiskError } from '@/utils/error.js' |
| `ce` | `za` | util | `@/utils/error.js:resolveCookieBackoffMs` | import { resolveCookieBackoffMs } from '@/utils/error.js' |
| `cf` | `eV` | util | `@/utils/monitor.js:clearAccountCacheAndSync` | import { clearAccountCacheAndSync } from '@/utils/monitor.js' |
| `cg` | `MA` | util | `@/utils/monitor.js:HYDRATE_FLAG` | import { HYDRATE_FLAG } from '@/utils/monitor.js' |
| `ch` | `JW` | util | `@/utils/error.js:getMtopRiskMessage` | import { getMtopRiskMessage } from '@/utils/error.js' |
| `ci` | `nl` | util | `@/utils/account.js:normalizeDeviceCode` | import { normalizeDeviceCode } from '@/utils/account.js' |
| `cj` | `_p` | util | `@/utils/app-socket.js:ensureAppPresenceSocket` | import { ensureAppPresenceSocket } from '@/utils/app-socket.js' |
| `ck` | `tm` | util | `@/utils/monitor.js:isSxjkCloudMode` | import { isSxjkCloudMode } from '@/utils/monitor.js' |
| `cl` | `wW` | util | `@/utils/monitor.js:syncAccountsByIds` | import { syncAccountsByIds } from '@/utils/monitor.js' |
| `cm` | `SW` | util | `@/utils/account.js:resolveAccountAvatar` | import { resolveAccountAvatar } from '@/utils/account.js' |
| `cn` | `Lc` | util | `@/utils/monitor.js:syncAccountsWithMain` | import { syncAccountsWithMain } from '@/utils/monitor.js' |
| `co` | `xW` | api | `@/api/xySxjk.js:upsertPcAccount` | import { upsertPcAccount } from '@/api/xySxjk.js' |
| `cp` | `Xx` | util | `@/utils/account.js:sanitizeAccountInput` | import { sanitizeAccountInput } from '@/utils/account.js' |
| `cq` | `bp` | util | `@/utils/account.js:normalizeAvatarUrl` | import { normalizeAvatarUrl } from '@/utils/account.js' |
| `cr` | `yW` | util | `@/utils/monitor.js:syncAccountWithMain` | import { syncAccountWithMain } from '@/utils/monitor.js' |
| `cs` | `KA` | util | `@/utils/monitor.js:syncLocalAccountsToMain` | import { syncLocalAccountsToMain } from '@/utils/monitor.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `i` | `Fv` | vendor:naive-ui | `naive-ui:NForm` | import { NForm } from 'naive-ui' |
| `j` | `un` | vendor:naive-ui | `naive-ui:NFormItem` | import { NFormItem } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |

### Tasks-BWFxhKLI

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `F` | `wM` | vendor:naive-ui | `naive-ui:NTabs` | import { NTabs } from 'naive-ui' |
| `G` | `vM` | vendor:naive-ui | `naive-ui:NTabPane` | import { NTabPane } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `L` | `$` | vendor:other | `css-render:cB` | import { cB } from 'css-render' |
| `Q` | `z` | vendor:other | `css-render:c` | import { c } from 'css-render' |
| `T` | `or` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme:（useThemeClass）` | // 内部件，按备注替换：naive 内部主题 class |
| `U` | `Xe` | vendor:vue | `vue:callIfFnArray` | import { callIfFnArray } from 'vue' |
| `Y` | `Y6` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a$` | `FE` | util | `@/utils/account.js:renderAccountStatus` | import { renderAccountStatus } from '@/utils/account.js' |
| `a1` | `b0` | vendor:naive-ui | `naive-ui:NRadioGroup` | import { NRadioGroup } from 'naive-ui' |
| `a2` | `ki` | vendor:naive-ui | `naive-ui:NRadio` | import { NRadio } from 'naive-ui' |
| `a8` | `xt` | util | `@/utils/format.js:normalizeErrorMsg` | import { normalizeErrorMsg } from '@/utils/format.js' |
| `aA` | `V0` | store | `@/stores/sxjkShopListen.js:useSxjkShopListenStore` | import { useSxjkShopListenStore } from '@/stores/sxjkShopListen.js' |
| `aB` | `Oa` | store | `@/stores/sxjkListen.js:useSxjkListenStore` | import { useSxjkListenStore } from '@/stores/sxjkListen.js' |
| `aC` | `ad` | store | `@/stores/sxjkClientPref.js:useSxjkClientPrefStore` | import { useSxjkClientPrefStore } from '@/stores/sxjkClientPref.js' |
| `aD` | `pM` | vendor:naive-ui | `naive-ui:NSpin` | import { NSpin } from 'naive-ui' |
| `aE` | `uf` | vendor:naive-ui | `naive-ui:NSwitch` | import { NSwitch } from 'naive-ui' |
| `aF` | `Mo` | util | `@/utils/format.js:toBoolFlagAlias` | import { toBoolFlagAlias } from '@/utils/format.js' |
| `aG` | `ed` | util | `@/utils/format.js:toBoolFlag` | import { toBoolFlag } from '@/utils/format.js' |
| `aH` | `W6` | vendor:naive-ui | `naive-ui:NTooltip` | import { NTooltip } from 'naive-ui' |
| `aI` | `xD` | vendor:naive-ui | `naive-ui:NDrawer` | import { NDrawer } from 'naive-ui' |
| `aJ` | `wD` | vendor:naive-ui | `naive-ui:NDrawerContent` | import { NDrawerContent } from 'naive-ui' |
| `aK` | `nM` | vendor:naive-ui-internal | `naive-ui/es/_internal/scrollbar:InternalScrollbar` | // 内部件，按备注替换：@/components/internal/InternalScrollbar.vue（薄封装 NScrollbar） |
| `aP` | `ub` | util | `@/utils/keywords.js:MAX_KEYWORD_TOTAL` | import { MAX_KEYWORD_TOTAL } from '@/utils/keywords.js' |
| `aQ` | `B7` | util | `@/utils/limit.js:fetchLimitState` | import { fetchLimitState } from '@/utils/limit.js' |
| `aX` | `_W` | util | `@/utils/account.js:renderAccountCell` | import { renderAccountCell } from '@/utils/account.js' |
| `aZ` | `BC` | util | `@/utils/guest-auth.js:runGuestCookieAuthInAppWindow` | import { runGuestCookieAuthInAppWindow } from '@/utils/guest-auth.js' |
| `a_` | `aW` | api | `@/api/xySxjk.js:getGlobalKeywords` | import { getGlobalKeywords } from '@/api/xySxjk.js' |
| `ac` | `xp` | util | `@/utils/account.js:pickAccountMeta` | import { pickAccountMeta } from '@/utils/account.js' |
| `ad` | `$E` | util | `@/utils/account.js:normalizeAccountMeta` | import { normalizeAccountMeta } from '@/utils/account.js' |
| `ag` | `yp` | util | `@/utils/account.js:isAccountLoggedIn` | import { isAccountLoggedIn } from '@/utils/account.js' |
| `ap` | `Ad` | vendor:naive-ui-internal | `naive-ui/es/_utils:throwError` | // 内部件，按备注替换：`[naive/x]: msg` 抛错 |
| `ax` | `Q1` | vendor:naive-ui | `naive-ui:NPopover` | import { NPopover } from 'naive-ui' |
| `b$` | `O7` | util | `@/utils/monitor.js:uuidv4` | import { uuidv4 } from '@/utils/monitor.js' |
| `b0` | `kW` | util | `@/utils/account.js:renderRemarkDecorated` | import { renderRemarkDecorated } from '@/utils/account.js' |
| `b1` | `KW` | util | `@/utils/notify.js:notifyListenStepResult` | import { notifyListenStepResult } from '@/utils/notify.js' |
| `b2` | `U0` | util | `@/utils/limit.js:canEnableMore` | import { canEnableMore } from '@/utils/limit.js' |
| `b3` | `uW` | api | `@/api/xySxjk.js:generateMatchKeywords` | import { generateMatchKeywords } from '@/api/xySxjk.js' |
| `b5` | `nC` | util | `@/utils/keywords.js:KEYWORD_SPLIT_RE` | import { KEYWORD_SPLIT_RE } from '@/utils/keywords.js' |
| `b6` | `oC` | util | `@/utils/keywords.js:MAX_KEYWORD_LEN` | import { MAX_KEYWORD_LEN } from '@/utils/keywords.js' |
| `b7` | `Vd` | util | `@/utils/keywords.js:MAX_KEYWORD_COUNT` | import { MAX_KEYWORD_COUNT } from '@/utils/keywords.js' |
| `b8` | `YW` | util | `@/utils/keywords.js:normalizeKeywordInput` | import { normalizeKeywordInput } from '@/utils/keywords.js' |
| `b9` | `QW` | util | `@/utils/keywords.js:mergeKeywords` | import { mergeKeywords } from '@/utils/keywords.js' |
| `bA` | `LW` | vendor:naive-ui-internal | `naive-ui/es/auto-complete:（peer/theme）` | // 内部件，按备注替换：naive AutoComplete 内部 theme/peer 描述 |
| `bB` | `Ec` | vendor:naive-ui-internal | `naive-ui/es/_utils:flattenOptions` | // 内部件，按备注替换：flatten 树形 options（下拉） |
| `bC` | `XF` | vendor:naive-ui-internal | `naive-ui/es/notification:（api）` | // 内部件，按备注替换：naive Notification api 常量 |
| `bD` | `lW` | api | `@/api/xySxjk.js:getDeviceListenPolicy` | import { getDeviceListenPolicy } from '@/api/xySxjk.js' |
| `bE` | `D0` | util | `@/utils/limit.js:MAX_AREA_TOKENS` | import { MAX_AREA_TOKENS } from '@/utils/limit.js' |
| `bF` | `eH` | util | `@/utils/limit.js:parseAreaSelection` | import { parseAreaSelection } from '@/utils/limit.js' |
| `bG` | `Dh` | util | `@/utils/limit.js:normalizeAreaTokens` | import { normalizeAreaTokens } from '@/utils/limit.js' |
| `bH` | `qW` | util | `@/utils/limit.js:resolveAreaKeys` | import { resolveAreaKeys } from '@/utils/limit.js' |
| `bI` | `VW` | util | `@/utils/limit.js:buildDivisionIndex` | import { buildDivisionIndex } from '@/utils/limit.js' |
| `bJ` | `rH` | util | `@/utils/limit.js:collectAreaChildren` | import { collectAreaChildren } from '@/utils/limit.js' |
| `bK` | `tH` | util | `@/utils/limit.js:findAreaNode` | import { findAreaNode } from '@/utils/limit.js' |
| `bL` | `GW` | util | `@/utils/limit.js:resolveAreaLabel` | import { resolveAreaLabel } from '@/utils/limit.js' |
| `bM` | `SU` | util | `@/utils/monitor.js:SESSION_CHECKED_FLAG` | import { SESSION_CHECKED_FLAG } from '@/utils/monitor.js' |
| `bN` | `Zn` | util | `@/utils/schedule.js:isScheduleEnabled` | import { isScheduleEnabled } from '@/utils/schedule.js' |
| `bO` | `xb` | util | `@/utils/schedule.js:formatTimeRange` | import { formatTimeRange } from '@/utils/schedule.js' |
| `bP` | `XH` | util | `@/utils/schedule.js:MAX_INTERVAL_SEC` | import { MAX_INTERVAL_SEC } from '@/utils/schedule.js' |
| `bQ` | `KH` | util | `@/utils/schedule.js:MIN_INTERVAL_SEC` | import { MIN_INTERVAL_SEC } from '@/utils/schedule.js' |
| `bR` | `nV` | util | `@/utils/guest-auth.js:GUEST_AUTH_STEPS` | import { GUEST_AUTH_STEPS } from '@/utils/guest-auth.js' |
| `bS` | `oV` | util | `@/utils/guest-auth.js:GUEST_AUTH_GUIDE_TIP` | import { GUEST_AUTH_GUIDE_TIP } from '@/utils/guest-auth.js' |
| `bT` | `k7` | util | `@/utils/schedule.js:isTaskCurrentlyEnabled` | import { isTaskCurrentlyEnabled } from '@/utils/schedule.js' |
| `bU` | `_7` | util | `@/utils/schedule.js:resolveScheduleStart` | import { resolveScheduleStart } from '@/utils/schedule.js' |
| `bV` | `XW` | util | `@/utils/format.js:hasDingtalkRobotWebhook` | import { hasDingtalkRobotWebhook } from '@/utils/format.js' |
| `bW` | `Fh` | util | `@/utils/listen.js:normalizeListenAccountIds` | import { normalizeListenAccountIds } from '@/utils/listen.js' |
| `bX` | `ni` | util | `@/utils/listen.js:getTaskListenAccountIds` | import { getTaskListenAccountIds } from '@/utils/listen.js' |
| `bY` | `J9` | util | `@/utils/listen.js:normalizeListenTaskIds` | import { normalizeListenTaskIds } from '@/utils/listen.js' |
| `bZ` | `vl` | util | `@/utils/schedule.js:normalizeTimeHM` | import { normalizeTimeHM } from '@/utils/schedule.js' |
| `b_` | `nd` | util | `@/utils/seller-blacklist.js:loadSellerBlacklist` | import { loadSellerBlacklist } from '@/utils/seller-blacklist.js' |
| `ba` | `v7` | util | `@/utils/guest-auth.js:probeGuestCookie` | import { probeGuestCookie } from '@/utils/guest-auth.js' |
| `bc` | `h7` | util | `@/utils/guest-auth.js:GUEST_OPENED_TIP` | import { GUEST_OPENED_TIP } from '@/utils/guest-auth.js' |
| `bf` | `PE` | util | `@/utils/account.js:maskPhone` | import { maskPhone } from '@/utils/account.js' |
| `bg` | `cV` | util | `@/utils/limit.js:formatLimitSummary` | import { formatLimitSummary } from '@/utils/limit.js' |
| `bh` | `dV` | util | `@/utils/limit.js:isLimitReached` | import { isLimitReached } from '@/utils/limit.js' |
| `bi` | `P7` | util | `@/utils/limit.js:buildLimitView` | import { buildLimitView } from '@/utils/limit.js' |
| `bj` | `I7` | util | `@/utils/limit.js:summarizeUsage` | import { summarizeUsage } from '@/utils/limit.js' |
| `bk` | `x7` | util | `@/utils/guest-auth.js:ensureGuestCookie` | import { ensureGuestCookie } from '@/utils/guest-auth.js' |
| `bp` | `ih` | vendor:naive-ui-internal | `naive-ui/es/_styles:fadeInScaleUpTransition` | // 内部件，按备注替换：naive 内部过渡样式 |
| `bq` | `Dp` | vendor:naive-ui-internal | `naive-ui/es/_internal/binder:VBinder` | // 内部件，按备注替换：@/components/internal/VBinder.vue 等价 |
| `br` | `zp` | vendor:naive-ui-internal | `naive-ui/es/_internal/target:VTarget` | // 内部件，按备注替换：@/components/internal/VTarget.vue 等价 |
| `bs` | `GI` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:getFirstSlotVNode` | // 内部件，按备注替换：slot 首个 vnode（多子告警） |
| `bt` | `Lp` | vendor:naive-ui-internal | `naive-ui/es/_internal/follower:VFollower` | // 内部件，按备注替换：@/components/internal/VFollower.vue 等价 |
| `bu` | `Hn` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useFullscreenTarget）` | // 内部件，按备注替换：naive 内部全屏 target/to |
| `bv` | `al` | vendor:vue | `vue:（clickoutside 指令对象）` | // （clickoutside 指令对象） |
| `bw` | `is` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedSize）` | // 内部件，按备注替换：naive 内部 size 合并 |
| `bx` | `mo` | vendor:naive-ui-internal | `naive-ui/es/_utils:useControlledRef` | // 内部件，按备注替换：受控/非受控值合并 helper |
| `by` | `rs` | vendor:naive-ui-internal | `naive-ui/es/_utils:useIsMounted` | // 内部件，按备注替换：onMounted 后 true 的 ref |
| `bz` | `Vi` | vendor:naive-ui-internal | `naive-ui/es/_utils:getEventPath0` | // 内部件，按备注替换：取值 composedPath()[0] |
| `c0` | `sW` | api | `@/api/xySxjk.js:getPollIntervalGuide` | import { getPollIntervalGuide } from '@/api/xySxjk.js' |
| `c1` | `rW` | api | `@/api/xySxjk.js:getDivisionCascaderOptions` | import { getDivisionCascaderOptions } from '@/api/xySxjk.js' |
| `c2` | `nW` | api | `@/api/xySxjk.js:getAppConfig` | import { getAppConfig } from '@/api/xySxjk.js' |
| `c3` | `Sp` | util | `@/utils/error.js:classifyListenError` | import { classifyListenError } from '@/utils/error.js' |
| `c4` | `rV` | util | `@/utils/listen.js:resolveListenCookie` | import { resolveListenCookie } from '@/utils/listen.js' |
| `c5` | `tV` | util | `@/utils/guest-auth.js:isGuestCookieExpired` | import { isGuestCookieExpired } from '@/utils/guest-auth.js' |
| `c6` | `sV` | util | `@/utils/listen.js:getExcludedAccountIds` | import { getExcludedAccountIds } from '@/utils/listen.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `i` | `Fv` | vendor:naive-ui | `naive-ui:NForm` | import { NForm } from 'naive-ui' |
| `j` | `un` | vendor:naive-ui | `naive-ui:NFormItem` | import { NFormItem } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `l` | `Jo` | vendor:naive-ui | `naive-ui:NAlert` | import { NAlert } from 'naive-ui' |
| `s` | `Dt` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useTheme 等价）` | // 内部件，按备注替换：返回 mergedClsPrefixRef 等；用 NConfigProvider + useTheme 等价替换 |
| `t` | `Ye` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-style:（useStyle）` | // 内部件，按备注替换：naive 内部样式挂载/ssr；还原时由组件自身处理 |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |

### ShopMonitors-DjuBYM7F

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `F` | `wM` | vendor:naive-ui | `naive-ui:NTabs` | import { NTabs } from 'naive-ui' |
| `G` | `vM` | vendor:naive-ui | `naive-ui:NTabPane` | import { NTabPane } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `L` | `$` | vendor:other | `css-render:cB` | import { cB } from 'css-render' |
| `O` | `D` | vendor:other | `css-render:cE` | import { cE } from 'css-render' |
| `Q` | `z` | vendor:other | `css-render:c` | import { c } from 'css-render' |
| `R` | `Vt` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotWithFallback` | // 内部件，按备注替换：slot vnode 取首个有效 |
| `T` | `or` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme:（useThemeClass）` | // 内部件，按备注替换：naive 内部主题 class |
| `U` | `Xe` | vendor:vue | `vue:callIfFnArray` | import { callIfFnArray } from 'vue' |
| `X` | `IW` | util | `@/utils/identity.js:identity` | import { identity } from '@/utils/identity.js' |
| `Y` | `Y6` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a$` | `FE` | util | `@/utils/account.js:renderAccountStatus` | import { renderAccountStatus } from '@/utils/account.js' |
| `a1` | `b0` | vendor:naive-ui | `naive-ui:NRadioGroup` | import { NRadioGroup } from 'naive-ui' |
| `a2` | `ki` | vendor:naive-ui | `naive-ui:NRadio` | import { NRadio } from 'naive-ui' |
| `a8` | `xt` | util | `@/utils/format.js:normalizeErrorMsg` | import { normalizeErrorMsg } from '@/utils/format.js' |
| `aA` | `V0` | store | `@/stores/sxjkShopListen.js:useSxjkShopListenStore` | import { useSxjkShopListenStore } from '@/stores/sxjkShopListen.js' |
| `aB` | `Oa` | store | `@/stores/sxjkListen.js:useSxjkListenStore` | import { useSxjkListenStore } from '@/stores/sxjkListen.js' |
| `aC` | `ad` | store | `@/stores/sxjkClientPref.js:useSxjkClientPrefStore` | import { useSxjkClientPrefStore } from '@/stores/sxjkClientPref.js' |
| `aD` | `pM` | vendor:naive-ui | `naive-ui:NSpin` | import { NSpin } from 'naive-ui' |
| `aE` | `uf` | vendor:naive-ui | `naive-ui:NSwitch` | import { NSwitch } from 'naive-ui' |
| `aF` | `Mo` | util | `@/utils/format.js:toBoolFlagAlias` | import { toBoolFlagAlias } from '@/utils/format.js' |
| `aG` | `ed` | util | `@/utils/format.js:toBoolFlag` | import { toBoolFlag } from '@/utils/format.js' |
| `aH` | `W6` | vendor:naive-ui | `naive-ui:NTooltip` | import { NTooltip } from 'naive-ui' |
| `aI` | `xD` | vendor:naive-ui | `naive-ui:NDrawer` | import { NDrawer } from 'naive-ui' |
| `aJ` | `wD` | vendor:naive-ui | `naive-ui:NDrawerContent` | import { NDrawerContent } from 'naive-ui' |
| `aK` | `nM` | vendor:naive-ui-internal | `naive-ui/es/_internal/scrollbar:InternalScrollbar` | // 内部件，按备注替换：@/components/internal/InternalScrollbar.vue（薄封装 NScrollbar） |
| `aL` | `$c` | util | `@/utils/schedule.js:MAX_POLL_MS` | import { MAX_POLL_MS } from '@/utils/schedule.js' |
| `aM` | `j0` | util | `@/utils/schedule.js:MIN_POLL_MS` | import { MIN_POLL_MS } from '@/utils/schedule.js' |
| `aN` | `tM` | vendor:naive-ui | `naive-ui:NProgress` | import { NProgress } from 'naive-ui' |
| `aO` | `m7` | util | `@/utils/guest-auth.js:isGuestCookieNeedAuthError` | import { isGuestCookieNeedAuthError } from '@/utils/guest-auth.js' |
| `aP` | `ub` | util | `@/utils/keywords.js:MAX_KEYWORD_TOTAL` | import { MAX_KEYWORD_TOTAL } from '@/utils/keywords.js' |
| `aQ` | `B7` | util | `@/utils/limit.js:fetchLimitState` | import { fetchLimitState } from '@/utils/limit.js' |
| `aR` | `lV` | util | `@/utils/guest-auth.js:validateShopMonitorEnable` | import { validateShopMonitorEnable } from '@/utils/guest-auth.js' |
| `aS` | `uV` | util | `@/utils/listen.js:toggleListenEnabled` | import { toggleListenEnabled } from '@/utils/listen.js' |
| `aT` | `l7` | util | `@/utils/schedule.js:resolvePollIntervalMs` | import { resolvePollIntervalMs } from '@/utils/schedule.js' |
| `aU` | `_a` | util | `@/utils/guest-auth.js:GUEST_NO_ACCOUNT_TIP` | import { GUEST_NO_ACCOUNT_TIP } from '@/utils/guest-auth.js' |
| `aV` | `ml` | util | `@/utils/schedule.js:clampPollIntervalMs` | import { clampPollIntervalMs } from '@/utils/schedule.js' |
| `aW` | `fV` | util | `@/utils/keywords.js:getPrimaryMiaopaiAccountId` | import { getPrimaryMiaopaiAccountId } from '@/utils/keywords.js' |
| `aX` | `_W` | util | `@/utils/account.js:renderAccountCell` | import { renderAccountCell } from '@/utils/account.js' |
| `aY` | `Vf` | util | `@/utils/keywords.js:normalizeImageUrl` | import { normalizeImageUrl } from '@/utils/keywords.js' |
| `aZ` | `BC` | util | `@/utils/guest-auth.js:runGuestCookieAuthInAppWindow` | import { runGuestCookieAuthInAppWindow } from '@/utils/guest-auth.js' |
| `a_` | `aW` | api | `@/api/xySxjk.js:getGlobalKeywords` | import { getGlobalKeywords } from '@/api/xySxjk.js' |
| `ac` | `xp` | util | `@/utils/account.js:pickAccountMeta` | import { pickAccountMeta } from '@/utils/account.js' |
| `ad` | `$E` | util | `@/utils/account.js:normalizeAccountMeta` | import { normalizeAccountMeta } from '@/utils/account.js' |
| `ag` | `yp` | util | `@/utils/account.js:isAccountLoggedIn` | import { isAccountLoggedIn } from '@/utils/account.js' |
| `am` | `oi` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotVNode` | // 内部件，按备注替换：slot vnode 有效性检查 |
| `ar` | `z1` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedLocale）` | // 内部件，按备注替换：naive 内部 locale 读取 |
| `as` | `yn` | inline-emu | `local-to-page:ShopMonitors` | // local-to-page：页面内联，不 import |
| `at` | `vo` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `au` | `ds` | vendor:naive-ui | `naive-ui:NPopconfirm(icon)` | import { NPopconfirm(icon) } from 'naive-ui' |
| `av` | `xn` | inline-emu | `local-to-page:ShopMonitors` | // local-to-page：页面内联，不 import |
| `aw` | `Ed` | inline-emu | `local-to-page:ShopMonitors` | // local-to-page：页面内联，不 import |
| `ax` | `Q1` | vendor:naive-ui | `naive-ui:NPopover` | import { NPopover } from 'naive-ui' |
| `ay` | `WW` | vendor:naive-ui | `naive-ui:NPopconfirm` | import { NPopconfirm } from 'naive-ui' |
| `az` | `Fd` | vendor:naive-ui-internal | `naive-ui/es/popover:（popover props）` | // 内部件，按备注替换：naive 内部 popover props 对象 |
| `b0` | `kW` | util | `@/utils/account.js:renderRemarkDecorated` | import { renderRemarkDecorated } from '@/utils/account.js' |
| `b1` | `KW` | util | `@/utils/notify.js:notifyListenStepResult` | import { notifyListenStepResult } from '@/utils/notify.js' |
| `b2` | `U0` | util | `@/utils/limit.js:canEnableMore` | import { canEnableMore } from '@/utils/limit.js' |
| `b3` | `uW` | api | `@/api/xySxjk.js:generateMatchKeywords` | import { generateMatchKeywords } from '@/api/xySxjk.js' |
| `b4` | `W0` | util | `@/utils/keywords.js:normalizeSellerIdsList` | import { normalizeSellerIdsList } from '@/utils/keywords.js' |
| `b5` | `nC` | util | `@/utils/keywords.js:KEYWORD_SPLIT_RE` | import { KEYWORD_SPLIT_RE } from '@/utils/keywords.js' |
| `b6` | `oC` | util | `@/utils/keywords.js:MAX_KEYWORD_LEN` | import { MAX_KEYWORD_LEN } from '@/utils/keywords.js' |
| `b7` | `Vd` | util | `@/utils/keywords.js:MAX_KEYWORD_COUNT` | import { MAX_KEYWORD_COUNT } from '@/utils/keywords.js' |
| `b8` | `YW` | util | `@/utils/keywords.js:normalizeKeywordInput` | import { normalizeKeywordInput } from '@/utils/keywords.js' |
| `b9` | `QW` | util | `@/utils/keywords.js:mergeKeywords` | import { mergeKeywords } from '@/utils/keywords.js' |
| `ba` | `v7` | util | `@/utils/guest-auth.js:probeGuestCookie` | import { probeGuestCookie } from '@/utils/guest-auth.js' |
| `bb` | `Uh` | util | `@/utils/guest-auth.js:runGuestCookieAuthSilent` | import { runGuestCookieAuthSilent } from '@/utils/guest-auth.js' |
| `bc` | `h7` | util | `@/utils/guest-auth.js:GUEST_OPENED_TIP` | import { GUEST_OPENED_TIP } from '@/utils/guest-auth.js' |
| `bd` | `aV` | util | `@/utils/guest-auth.js:GUEST_NO_COOKIE_TIP` | import { GUEST_NO_COOKIE_TIP } from '@/utils/guest-auth.js' |
| `be` | `iV` | util | `@/utils/guest-auth.js:GUEST_NEED_LOGIN_TIP` | import { GUEST_NEED_LOGIN_TIP } from '@/utils/guest-auth.js' |
| `bf` | `PE` | util | `@/utils/account.js:maskPhone` | import { maskPhone } from '@/utils/account.js' |
| `bg` | `cV` | util | `@/utils/limit.js:formatLimitSummary` | import { formatLimitSummary } from '@/utils/limit.js' |
| `bh` | `dV` | util | `@/utils/limit.js:isLimitReached` | import { isLimitReached } from '@/utils/limit.js' |
| `bi` | `P7` | util | `@/utils/limit.js:buildLimitView` | import { buildLimitView } from '@/utils/limit.js' |
| `bj` | `I7` | util | `@/utils/limit.js:summarizeUsage` | import { summarizeUsage } from '@/utils/limit.js' |
| `bk` | `x7` | util | `@/utils/guest-auth.js:ensureGuestCookie` | import { ensureGuestCookie } from '@/utils/guest-auth.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `i` | `Fv` | vendor:naive-ui | `naive-ui:NForm` | import { NForm } from 'naive-ui' |
| `j` | `un` | vendor:naive-ui | `naive-ui:NFormItem` | import { NFormItem } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `l` | `Jo` | vendor:naive-ui | `naive-ui:NAlert` | import { NAlert } from 'naive-ui' |
| `s` | `Dt` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useTheme 等价）` | // 内部件，按备注替换：返回 mergedClsPrefixRef 等；用 NConfigProvider + useTheme 等价替换 |
| `t` | `Ye` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-style:（useStyle）` | // 内部件，按备注替换：naive 内部样式挂载/ssr；还原时由组件自身处理 |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |

### BasicConfig-Cp47IRne

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `$` | `Fi` | util | `@/utils/notify.js:canSendDingtalkMarkdown` | import { canSendDingtalkMarkdown } from '@/utils/notify.js' |
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `F` | `wM` | vendor:naive-ui | `naive-ui:NTabs` | import { NTabs } from 'naive-ui' |
| `G` | `vM` | vendor:naive-ui | `naive-ui:NTabPane` | import { NTabPane } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `I` | `fa` | composable | `@/composables/useAppTheme.js:useAppTheme` | import { useAppTheme } from '@/composables/useAppTheme.js' |
| `Y` | `Y6` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `Z` | `db` | util | `@/utils/format.js:MAX_TEXT_LEN` | import { MAX_TEXT_LEN } from '@/utils/format.js' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a` | `dW` | api | `@/api/dingtalk.js:replaceDingtalkSettings` | import { replaceDingtalkSettings } from '@/api/dingtalk.js' |
| `a0` | `On` | util | `@/utils/notify.js:sendDingtalkMarkdown` | import { sendDingtalkMarkdown } from '@/utils/notify.js' |
| `a1` | `b0` | vendor:naive-ui | `naive-ui:NRadioGroup` | import { NRadioGroup } from 'naive-ui' |
| `a2` | `ki` | vendor:naive-ui | `naive-ui:NRadio` | import { NRadio } from 'naive-ui' |
| `a3` | `_A` | api | `@/api/xySxjk.js:getSellerBlacklistKeys` | import { getSellerBlacklistKeys } from '@/api/xySxjk.js' |
| `a4` | `gW` | api | `@/api/xySxjk.js:replaceSellerBlacklist` | import { replaceSellerBlacklist } from '@/api/xySxjk.js' |
| `a5` | `uC` | util | `@/utils/seller-blacklist.js:applySellerBlacklistPatch` | import { applySellerBlacklistPatch } from '@/utils/seller-blacklist.js' |
| `a6` | `py` | util | `@/utils/account.js:getAccountDisplayName` | import { getAccountDisplayName } from '@/utils/account.js' |
| `a7` | `hW` | api | `@/api/xySxjk.js:removeGlobalGreeting` | import { removeGlobalGreeting } from '@/api/xySxjk.js' |
| `a8` | `xt` | util | `@/utils/format.js:normalizeErrorMsg` | import { normalizeErrorMsg } from '@/utils/format.js' |
| `a9` | `fW` | api | `@/api/xySxjk.js:addGlobalGreeting` | import { addGlobalGreeting } from '@/api/xySxjk.js' |
| `aa` | `pW` | api | `@/api/xySxjk.js:updateGlobalGreeting` | import { updateGlobalGreeting } from '@/api/xySxjk.js' |
| `ab` | `iW` | api | `@/api/xySxjk.js:getSellerBlacklist` | import { getSellerBlacklist } from '@/api/xySxjk.js' |
| `ac` | `xp` | util | `@/utils/account.js:pickAccountMeta` | import { pickAccountMeta } from '@/utils/account.js' |
| `ad` | `$E` | util | `@/utils/account.js:normalizeAccountMeta` | import { normalizeAccountMeta } from '@/utils/account.js' |
| `ae` | `CA` | api | `@/api/xySxjk.js:getGlobalGreeting` | import { getGlobalGreeting } from '@/api/xySxjk.js' |
| `af` | `vW` | api | `@/api/xySxjk.js:removeSellerBlacklist` | import { removeSellerBlacklist } from '@/api/xySxjk.js' |
| `ag` | `yp` | util | `@/utils/account.js:isAccountLoggedIn` | import { isAccountLoggedIn } from '@/utils/account.js' |
| `ah` | `iF` | vendor:naive-ui | `naive-ui:NDropdown` | import { NDropdown } from 'naive-ui' |
| `c` | `mH` | util | `@/utils/format.js:clampText` | import { clampText } from '@/utils/format.js' |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `i` | `Fv` | vendor:naive-ui | `naive-ui:NForm` | import { NForm } from 'naive-ui' |
| `j` | `un` | vendor:naive-ui | `naive-ui:NFormItem` | import { NFormItem } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `l` | `Jo` | vendor:naive-ui | `naive-ui:NAlert` | import { NAlert } from 'naive-ui' |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |

### LogsHub-DV6A-55l

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `F` | `wM` | vendor:naive-ui | `naive-ui:NTabs` | import { NTabs } from 'naive-ui' |
| `G` | `vM` | vendor:naive-ui | `naive-ui:NTabPane` | import { NTabPane } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `L` | `$` | vendor:other | `css-render:cB` | import { cB } from 'css-render' |
| `M` | `j` | vendor:other | `css-render:cM` | import { cM } from 'css-render' |
| `N` | `dr` | vendor:naive-ui | `naive-ui:NSkeleton` | import { NSkeleton } from 'naive-ui' |
| `O` | `D` | vendor:other | `css-render:cE` | import { cE } from 'css-render' |
| `P` | `rr` | vendor:other | `css-render:cNotM` | import { cNotM } from 'css-render' |
| `Q` | `z` | vendor:other | `css-render:c` | import { c } from 'css-render' |
| `R` | `Vt` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotWithFallback` | // 内部件，按备注替换：slot vnode 取首个有效 |
| `T` | `or` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme:（useThemeClass）` | // 内部件，按备注替换：naive 内部主题 class |
| `U` | `Xe` | vendor:vue | `vue:callIfFnArray` | import { callIfFnArray } from 'vue' |
| `X` | `IW` | util | `@/utils/identity.js:identity` | import { identity } from '@/utils/identity.js' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a1` | `b0` | vendor:naive-ui | `naive-ui:NRadioGroup` | import { NRadioGroup } from 'naive-ui' |
| `a5` | `uC` | util | `@/utils/seller-blacklist.js:applySellerBlacklistPatch` | import { applySellerBlacklistPatch } from '@/utils/seller-blacklist.js' |
| `a8` | `xt` | util | `@/utils/format.js:normalizeErrorMsg` | import { normalizeErrorMsg } from '@/utils/format.js' |
| `aA` | `V0` | store | `@/stores/sxjkShopListen.js:useSxjkShopListenStore` | import { useSxjkShopListenStore } from '@/stores/sxjkShopListen.js' |
| `aB` | `Oa` | store | `@/stores/sxjkListen.js:useSxjkListenStore` | import { useSxjkListenStore } from '@/stores/sxjkListen.js' |
| `aD` | `pM` | vendor:naive-ui | `naive-ui:NSpin` | import { NSpin } from 'naive-ui' |
| `aH` | `W6` | vendor:naive-ui | `naive-ui:NTooltip` | import { NTooltip } from 'naive-ui' |
| `aI` | `xD` | vendor:naive-ui | `naive-ui:NDrawer` | import { NDrawer } from 'naive-ui' |
| `aJ` | `wD` | vendor:naive-ui | `naive-ui:NDrawerContent` | import { NDrawerContent } from 'naive-ui' |
| `aK` | `nM` | vendor:naive-ui-internal | `naive-ui/es/_internal/scrollbar:InternalScrollbar` | // 内部件，按备注替换：@/components/internal/InternalScrollbar.vue（薄封装 NScrollbar） |
| `ac` | `xp` | util | `@/utils/account.js:pickAccountMeta` | import { pickAccountMeta } from '@/utils/account.js' |
| `ad` | `$E` | util | `@/utils/account.js:normalizeAccountMeta` | import { normalizeAccountMeta } from '@/utils/account.js' |
| `ae` | `CA` | api | `@/api/xySxjk.js:getGlobalGreeting` | import { getGlobalGreeting } from '@/api/xySxjk.js' |
| `ag` | `yp` | util | `@/utils/account.js:isAccountLoggedIn` | import { isAccountLoggedIn } from '@/utils/account.js' |
| `ah` | `iF` | vendor:naive-ui | `naive-ui:NDropdown` | import { NDropdown } from 'naive-ui' |
| `am` | `oi` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotVNode` | // 内部件，按备注替换：slot vnode 有效性检查 |
| `ap` | `Ad` | vendor:naive-ui-internal | `naive-ui/es/_utils:throwError` | // 内部件，按备注替换：`[naive/x]: msg` 抛错 |
| `ar` | `z1` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedLocale）` | // 内部件，按备注替换：naive 内部 locale 读取 |
| `at` | `vo` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `b1` | `KW` | util | `@/utils/notify.js:notifyListenStepResult` | import { notifyListenStepResult } from '@/utils/notify.js' |
| `bp` | `ih` | vendor:naive-ui-internal | `naive-ui/es/_styles:fadeInScaleUpTransition` | // 内部件，按备注替换：naive 内部过渡样式 |
| `bq` | `Dp` | vendor:naive-ui-internal | `naive-ui/es/_internal/binder:VBinder` | // 内部件，按备注替换：@/components/internal/VBinder.vue 等价 |
| `br` | `zp` | vendor:naive-ui-internal | `naive-ui/es/_internal/target:VTarget` | // 内部件，按备注替换：@/components/internal/VTarget.vue 等价 |
| `bt` | `Lp` | vendor:naive-ui-internal | `naive-ui/es/_internal/follower:VFollower` | // 内部件，按备注替换：@/components/internal/VFollower.vue 等价 |
| `bu` | `Hn` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useFullscreenTarget）` | // 内部件，按备注替换：naive 内部全屏 target/to |
| `bv` | `al` | vendor:vue | `vue:（clickoutside 指令对象）` | // （clickoutside 指令对象） |
| `bw` | `is` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedSize）` | // 内部件，按备注替换：naive 内部 size 合并 |
| `bx` | `mo` | vendor:naive-ui-internal | `naive-ui/es/_utils:useControlledRef` | // 内部件，按备注替换：受控/非受控值合并 helper |
| `by` | `rs` | vendor:naive-ui-internal | `naive-ui/es/_utils:useIsMounted` | // 内部件，按备注替换：onMounted 后 true 的 ref |
| `bz` | `Vi` | vendor:naive-ui-internal | `naive-ui/es/_utils:getEventPath0` | // 内部件，按备注替换：取值 composedPath()[0] |
| `cF` | `ss` | vendor:naive-ui-internal | `naive-ui/es/_utils:createIconRender` | // 内部件，按备注替换：图标 vnode 工厂 |
| `cU` | `Pn` | vendor:naive-ui | `naive-ui:NScrollbar` | import { NScrollbar } from 'naive-ui' |
| `cW` | `gm` | vendor:naive-ui-internal | `naive-ui/es/_utils:eventPathHasDataset` | // 内部件，按备注替换：事件路径 dataset 判断 |
| `cy` | `HW` | vendor:naive-ui-internal | `naive-ui/es/_internal/button:InternalButton` | // 内部件，按备注替换：= xr（NButton）内部引用别名 |
| `d7` | `BW` | vendor:naive-ui-internal | `naive-ui/es/_utils:recordInvalidVNode` | // 内部件，按备注替换：WeakSet 记录无效 vnode |
| `dA` | `UW` | vendor:naive-ui-internal | `naive-ui/es/date-picker:（peer/theme）` | // 内部件，按备注替换：naive DatePicker 内部 theme/peer 描述 |
| `dB` | `U1` | vendor:naive-ui | `naive-ui:NScrollbar` | import { NScrollbar } from 'naive-ui' |
| `dC` | `bW` | api | `@/api/xySxjk.js:prefetchGreetingSellerReportBatch` | import { prefetchGreetingSellerReportBatch } from '@/api/xySxjk.js' |
| `dD` | `ta` | util | `@/utils/keywords.js:collectItemImages` | import { collectItemImages } from '@/utils/keywords.js' |
| `dE` | `ko` | util | `@/utils/format.js:truncateText` | import { truncateText } from '@/utils/format.js' |
| `dF` | `qS` | util | `@/utils/seller-blacklist.js:pickSellerBlacklistId` | import { pickSellerBlacklistId } from '@/utils/seller-blacklist.js' |
| `dG` | `mW` | api | `@/api/xySxjk.js:addSellerBlacklist` | import { addSellerBlacklist } from '@/api/xySxjk.js' |
| `dH` | `HH` | util | `@/utils/seller-blacklist.js:getCachedSellerKeys` | import { getCachedSellerKeys } from '@/utils/seller-blacklist.js' |
| `dI` | `Sd` | util | `@/utils/notify.js:canConfirmBuyMiaopai` | import { canConfirmBuyMiaopai } from '@/utils/notify.js' |
| `dJ` | `mp` | util | `@/utils/notify.js:confirmBuyMiaopai` | import { confirmBuyMiaopai } from '@/utils/notify.js' |
| `dK` | `wy` | util | `@/utils/notify.js:notifyLockOrderResult` | import { notifyLockOrderResult } from '@/utils/notify.js' |
| `dL` | `yy` | util | `@/utils/notify.js:notifyListenStatus` | import { notifyListenStatus } from '@/utils/notify.js' |
| `dh` | `kn` | vendor:naive-ui-internal | `naive-ui/es/_utils:warnError` | // 内部件，按备注替换：`[naive/x]: msg` console.error |
| `dk` | `oP` | vendor:date-fns | `date-fns/_lib/normalizeDates:normalizeDates` | import { normalizeDates } from 'date-fns/_lib/normalizeDates' |
| `dl` | `s1` | vendor:date-fns | `date-fns/constructFrom:constructFrom` | import { constructFrom } from 'date-fns/constructFrom' |
| `dm` | `Ym` | vendor:date-fns | `date-fns/startOfWeek:startOfWeek` | import { startOfWeek } from 'date-fns/startOfWeek' |
| `dn` | `eP` | vendor:date-fns | `date-fns/_lib/normalizeDates:normalizeDates(...args)` | import { normalizeDates(...args) } from 'date-fns/_lib/normalizeDates' |
| `dp` | `TW` | vendor:date-fns | `date-fns/constants:millisecondsInDay` | import { millisecondsInDay } from 'date-fns/constants' |
| `dq` | `RW` | vendor:date-fns | `date-fns/constants:millisecondsInWeek` | import { millisecondsInWeek } from 'date-fns/constants' |
| `dr` | `rP` | vendor:date-fns | `date-fns/_lib/defaultOptions:getDefaultOptions` | import { getDefaultOptions } from 'date-fns/_lib/defaultOptions' |
| `ds` | `FP` | vendor:date-fns | `date-fns/locale/en-US:enUS` | import { enUS } from 'date-fns/locale/en-US' |
| `dt` | `DW` | vendor:date-fns | `date-fns/constants:millisecondsInHour` | import { millisecondsInHour } from 'date-fns/constants' |
| `du` | `FW` | vendor:date-fns | `date-fns/constants:millisecondsInMinute` | import { millisecondsInMinute } from 'date-fns/constants' |
| `dv` | `zW` | vendor:date-fns | `date-fns/constants:millisecondsInSecond` | import { millisecondsInSecond } from 'date-fns/constants' |
| `dw` | `nP` | vendor:date-fns | `date-fns/isSameWeek:isSameWeek` | import { isSameWeek } from 'date-fns/isSameWeek' |
| `dx` | `K4` | vendor:naive-ui-internal | `naive-ui/es/_utils:useKeyboardModifiers` | // 内部件，按备注替换：组合键/快捷键盘状态跟踪 |
| `dy` | `XI` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotVNodeAlt` | // 内部件，按备注替换：slot vnode 变体检查 |
| `dz` | `sF` | vendor:naive-ui-internal | `naive-ui/es/time-picker:（peer/theme）` | // 内部件，按备注替换：naive TimePicker 内部 theme/peer 描述 |
| `f` | `l9` | component | `@/components/SxjkPageNoticeBanner.vue:SxjkPageNoticeBanner` | import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue' |
| `g` | `CW` | util | `@/utils/account.js:getEnablePrivacyMask` | import { getEnablePrivacyMask } from '@/utils/account.js' |
| `h` | `ul` | vendor:naive-ui | `naive-ui:NCard` | import { NCard } from 'naive-ui' |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `s` | `Dt` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useTheme 等价）` | // 内部件，按备注替换：返回 mergedClsPrefixRef 等；用 NConfigProvider + useTheme 等价替换 |
| `t` | `Ye` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-style:（useStyle）` | // 内部件，按备注替换：naive 内部样式挂载/ssr；还原时由组件自身处理 |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |
| `w` | `me` | vendor:naive-ui-internal | `naive-ui/es/_utils/css:withSuffix` | // 内部件，按备注替换：css var 后缀拼接 helper |

### sxjkImTestConfig-D-zxErrc

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `B` | `xr` | vendor:naive-ui | `naive-ui:NButton` | import { NButton } from 'naive-ui' |
| `H` | `vh` | vendor:naive-ui | `naive-ui:NModal` | import { NModal } from 'naive-ui' |
| `L` | `$` | vendor:other | `css-render:cB` | import { cB } from 'css-render' |
| `M` | `j` | vendor:other | `css-render:cM` | import { cM } from 'css-render' |
| `O` | `D` | vendor:other | `css-render:cE` | import { cE } from 'css-render' |
| `P` | `rr` | vendor:other | `css-render:cNotM` | import { cNotM } from 'css-render' |
| `Q` | `z` | vendor:other | `css-render:c` | import { c } from 'css-render' |
| `R` | `Vt` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotWithFallback` | // 内部件，按备注替换：slot vnode 取首个有效 |
| `U` | `Xe` | vendor:vue | `vue:callIfFnArray` | import { callIfFnArray } from 'vue' |
| `Y` | `Y6` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `_` | `yo` | vendor:vue | `vue:（SFC 编译辅助）` | // （SFC 编译辅助） |
| `a6` | `py` | util | `@/utils/account.js:getAccountDisplayName` | import { getAccountDisplayName } from '@/utils/account.js' |
| `a8` | `xt` | util | `@/utils/format.js:normalizeErrorMsg` | import { normalizeErrorMsg } from '@/utils/format.js' |
| `a9` | `fW` | api | `@/api/xySxjk.js:addGlobalGreeting` | import { addGlobalGreeting } from '@/api/xySxjk.js' |
| `aD` | `pM` | vendor:naive-ui | `naive-ui:NSpin` | import { NSpin } from 'naive-ui' |
| `aH` | `W6` | vendor:naive-ui | `naive-ui:NTooltip` | import { NTooltip } from 'naive-ui' |
| `aK` | `nM` | vendor:naive-ui-internal | `naive-ui/es/_internal/scrollbar:InternalScrollbar` | // 内部件，按备注替换：@/components/internal/InternalScrollbar.vue（薄封装 NScrollbar） |
| `ae` | `CA` | api | `@/api/xySxjk.js:getGlobalGreeting` | import { getGlobalGreeting } from '@/api/xySxjk.js' |
| `am` | `oi` | vendor:naive-ui-internal | `naive-ui/es/_utils/vue:resolveSlotVNode` | // 内部件，按备注替换：slot vnode 有效性检查 |
| `ar` | `z1` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedLocale）` | // 内部件，按备注替换：naive 内部 locale 读取 |
| `at` | `vo` | vendor:naive-ui | `naive-ui:NIcon` | import { NIcon } from 'naive-ui' |
| `bn` | `Dr` | vendor:naive-ui-internal | `naive-ui/es/_utils:toRefSmart` | // 内部件，按备注替换：object/ref 兼容 toRef |
| `bw` | `is` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useMergedSize）` | // 内部件，按备注替换：naive 内部 size 合并 |
| `bx` | `mo` | vendor:naive-ui-internal | `naive-ui/es/_utils:useControlledRef` | // 内部件，按备注替换：受控/非受控值合并 helper |
| `cA` | `X$` | vendor:naive-ui | `naive-ui:NIcon(Add)` | import { NIcon(Add) } from 'naive-ui' |
| `cB` | `Br` | vendor:other | `seemly:parseColor` | import { parseColor } from 'seemly' |
| `cC` | `Yi` | vendor:naive-ui | `naive-ui:NDivider` | import { NDivider } from 'naive-ui' |
| `cD` | `oW` | api | `@/api/xySxjk.js:getImTestTarget` | import { getImTestTarget } from '@/api/xySxjk.js' |
| `cu` | `PT` | vendor:naive-ui-internal | `naive-ui/es/button-group:（theme vars）` | // 内部件，按备注替换：naive ButtonGroup 主题变量（css-render 块） |
| `cv` | `OW` | util | `@/utils/identity.js:identity` | import { identity } from '@/utils/identity.js' |
| `cw` | `us` | vendor:naive-ui-internal | `naive-ui/es/input:（peer/theme）` | // 内部件，按备注替换：naive Input theme/peer 描述 |
| `cx` | `ua` | vendor:naive-ui-internal | `naive-ui/es/button:（theme）` | // 内部件，按备注替换：naive Button theme 对象 |
| `cy` | `HW` | vendor:naive-ui-internal | `naive-ui/es/_internal/button:InternalButton` | // 内部件，按备注替换：= xr（NButton）内部引用别名 |
| `cz` | `Lt` | vendor:other | `evtd:on` | import { on } from 'evtd' |
| `d` | `vt` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（commonLight theme）` | // 内部件，按备注替换：naive 组件 common theme 对象 |
| `k` | `v0` | vendor:naive-ui | `naive-ui:NInput` | import { NInput } from 'naive-ui' |
| `s` | `Dt` | vendor:naive-ui-internal | `naive-ui/es/_mixins:（useTheme 等价）` | // 内部件，按备注替换：返回 mergedClsPrefixRef 等；用 NConfigProvider + useTheme 等价替换 |
| `t` | `Ye` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-style:（useStyle）` | // 内部件，按备注替换：naive 内部样式挂载/ssr；还原时由组件自身处理 |
| `u` | `bh` | vendor:naive-ui | `naive-ui:useMessage` | import { useMessage } from 'naive-ui' |
| `v` | `Wo` | vendor:naive-ui-internal | `naive-ui/es/_mixins/use-theme:（theme adapter）` | // 内部件，按备注替换：naive 内部 theme adapter |

### dingtalkCloudSync-B738Ro_o

| exportAlias | ORIG | 分类 | 模块:导出名 | 写法 |
|---|---|---|---|---|
| `a` | `dW` | api | `@/api/dingtalk.js:replaceDingtalkSettings` | import { replaceDingtalkSettings } from '@/api/dingtalk.js' |
| `c` | `mH` | util | `@/utils/format.js:clampText` | import { clampText } from '@/utils/format.js' |
| `x` | `cW` | api | `@/api/dingtalk.js:getDingtalkSettings` | import { getDingtalkSettings } from '@/api/dingtalk.js' |

### 附录A-补充：兄弟分包 import（非主 bundle）

页面还会从两个兄弟 chunk import，契约登记如下：

| 来源 chunk | 导出 | ORIG/语义 | 分类 | 模块路径:导出名 | import 写法 |
|---|---|---|---|---|---|
| `useGsapTableBodyRows-CubLATEi.js` | `u` | `hs` 行动画 composable | composable | `@/composables/useGsapTableBodyRows.js:useGsapTableBodyRows` | `import { useGsapTableBodyRows } from '@/composables/useGsapTableBodyRows.js'` |
| `useGsapTableBodyRows-CubLATEi.js` | `N` | `fs` = naive-ui RadioButton | vendor:naive-ui | `naive-ui:NRadioButton` | `import { NRadioButton } from 'naive-ui'` |
| `RenderVnode-Dd-w0L-h.js` | `_` | `s` RenderVnode 组件 | component | `@/components/RenderVnode.vue`（default） | `import RenderVnode from '@/components/RenderVnode.vue'` |

使用方：`useGsap` → Accounts/LogsHub/ShopMonitors/Tasks；`RenderVnode` → LogsHub/ShopMonitors/Tasks。
（原 bundle 中 alias：Accounts `fo/ui`、LogsHub `qr/yi`、ShopMonitors `Qi/ul`、Tasks `vr/Zs`；RenderVnode `na/oo/kr`。）

## 附录B：给实现者的还原规则（10 条）

1. **render function → SFC 模板**：bundle 里 `_e({name,props,setup,render(){...}})` 的组件一律还原为 `<script setup>` + `<template>`。
   `render()` 里的 `h(tag, props, children)` 直接映射为模板标签/属性；`_e`/`defineComponent` 不再出现。
2. **纯函数逐字平移**：`util` 类符号函数体**逐字复制** bundle 原文，仅把导出名改为契约中的语义化名（内部互相调用的邻接符号可一并平移）。
   中文文案、正则、常量数值、`window.api.*` 调用一律原样保留，不得"优化"。
3. **store options→setup 平移**：`Za("id",()=>({state,getters,actions}))` 与 `Za("id",()=>{...})` 两种写法都还原为 `defineStore("id", () => { ... return {...} })`，
   **state 字段名 / getter / action 名保持不变**，只把 ORIG 内部标识符替换为契约导出名。
4. **只 import 契约里的符号**：跨模块引用只能命中正表某一行；若需要正表没有的符号，说明该符号属于"页面内联（local-to-page）"，就地实现。
5. **naive-ui 组件**：模板用 kebab-case（`<n-button>`），`<script setup>` 里显式 `import { NButton } from 'naive-ui'`。
   naive 内部件（`Dt/Ye/or/mo/oi/...`）不得直接 import，按备注用 naive 公开 API 或本地小工具等价替换。
6. **css-render / evtd / seemly 等**：`$ D z j rr` → css-render、`Lt/At` → evtd、`Br` → seemly；从对应 npm 包 import 真实 API（见正表）。
   自定义组件样式优先改用 SFC `<style>` 或 `n-*` 的 `theme-overrides`，不必强依赖 css-render。
7. **`window.api.*` 直接用**：渲染层调主进程一律 `window.api.xxx()`，照 bundle 原样，不包一层。调用前保留 `typeof window.api?.x === "function"` 判空。
8. **`yo`（`__vccOpts` 合并）不还原**：这是 Vue SFC 编译产物辅助，写成标准 `.vue` 后**不需要**，任何页面都不得 import `yo`。
9. **页面分包 import 对齐附录A**：每个页面按自己的 `exportAlias` 在附录A 查到 ORIG→模块:导出名，据此改写为真实 `import`；子包里的 `local-to-page` 符号在页面内定义。
10. **自检**：用 python 切片读 1MB 单行 bundle 定位符号，禁止整文件读入；改完 `.js` 跑 `node --check <file>`，`.vue` 需人工核对标签闭合与 props 透传。

---

_正表行数：232（231 ORIG + 1 补 store）；生成脚本见本仓库流程说明。_

## 附录A-2：兄弟分包 import 解析

（本章由任务 A0m 追加，append-only；正文表、附录A、附录A-补充、附录B 未改动。）
页面分包除主 bundle `index-Djm226WG.js` 外还 import 若干兄弟 chunk。本章给出：
① 9 个厂商分包的「字母导出名 → 原符号 → 真实 API」总表；
② 应用共享模块 `dingtalkCloudSync`、`sxjkImTestConfig` 的语义化导出名、建议模块路径与各页面 alias 对照。
表列/备注风格同附录A：`import { NXxx } from 'naive-ui'` 一律显式导入并在模板用 kebab-case；
`// 内部件，按备注替换：…` 表示该包**未公开导出**，还原时按备注用公开 API 或本地小工具等价替换，不得直接 import。
`useGsapTableBodyRows` / `RenderVnode` 两个共享 chunk 已在附录A-补充 登记，本章不重复。

### A-2.1 厂商分包字母→真实名总表

解析方法：读各 chunk 尾部 `export{原符号 as 字母导出名}` 表 → 定位原符号定义（组件看 `name:"…"`/`__name:"…"`，函数看函数体特征）→ 得真实 API 名。

| 分包 | 字母导出名 | 原符号 | 目标 import 写法 |
|---|---|---|---|
| `vue-vendor` | `$` | `aa` | import { Teleport } from 'vue' |
| `vue-vendor` | `A` | `Aa` | import { withModifiers } from 'vue' |
| `vue-vendor` | `B` | `Na` | import { useRoute } from 'vue-router' |
| `vue-vendor` | `C` | `ye` | import { Comment } from 'vue' |
| `vue-vendor` | `D` | `ua` | import { watchEffect } from 'vue' |
| `vue-vendor` | `E` | `Ia` | import { useRouter } from 'vue-router' |
| `vue-vendor` | `F` | `Pe` | import { Fragment } from 'vue' |
| `vue-vendor` | `G` | `Eo` | import { onUnmounted } from 'vue' |
| `vue-vendor` | `H` | `fa` | import { withDirectives } from 'vue' |
| `vue-vendor` | `I` | `Ea` | import { vShow } from 'vue' |
| `vue-vendor` | `J` | `Ca` | import { withKeys } from 'vue' |
| `vue-vendor` | `K` | `ma` | import { mergeSlots } from 'vue' |
| `vue-vendor` | `L` | `Cn` | import { getCurrentInstance } from 'vue' |
| `vue-vendor` | `M` | `cf` | import { mergeProps } from 'vue' |
| `vue-vendor` | `N` | `ht` | import { cloneVNode } from 'vue' |
| `vue-vendor` | `O` | `pr` | import { onUpdated } from 'vue' |
| `vue-vendor` | `P` | `Rc` | import { onBeforeUpdate } from 'vue' |
| `vue-vendor` | `Q` | `Sc` | import { onActivated } from 'vue' |
| `vue-vendor` | `R` | `fe` | import { isRef } from 'vue' |
| `vue-vendor` | `S` | `tc` | import { toRefs } from 'vue' |
| `vue-vendor` | `T` | `ba` | import { Transition } from 'vue' |
| `vue-vendor` | `U` | `Ac` | import { onDeactivated } from 'vue' |
| `vue-vendor` | `V` | `Xl` | import { shallowRef } from 'vue' |
| `vue-vendor` | `W` | `_a` | import { renderSlot } from 'vue' |
| `vue-vendor` | `X` | `Sn` | import { reactive } from 'vue' |
| `vue-vendor` | `Y` | `wa` | import { defineStore } from 'pinia' |
| `vue-vendor` | `Z` | `Is` | import { shallowReactive } from 'vue' |
| `vue-vendor` | `_` | `xc` | import { onBeforeMount } from 'vue' |
| `vue-vendor` | `a` | `Ne` | import { computed } from 'vue' |
| `vue-vendor` | `a0` | `Wt` | import { isVNode } from 'vue' |
| `vue-vendor` | `a1` | `Sa` | import { TransitionGroup } from 'vue' |
| `vue-vendor` | `a2` | `is` | import { Text } from 'vue' |
| `vue-vendor` | `a3` | `lr` | import { markRaw } from 'vue' |
| `vue-vendor` | `a4` | `Pa` | import { createRouter } from 'vue-router' |
| `vue-vendor` | `a5` | `Oa` | import { createWebHashHistory } from 'vue-router' |
| `vue-vendor` | `a6` | `ha` | import { KeepAlive } from 'vue' |
| `vue-vendor` | `a7` | `da` | import { resolveComponent } from 'vue' |
| `vue-vendor` | `a8` | `Y` | import { toRaw } from 'vue' |
| `vue-vendor` | `a9` | `Ra` | import { createPinia } from 'pinia' |
| `vue-vendor` | `aa` | `xa` | import { createApp } from 'vue' |
| `vue-vendor` | `b` | `dr` | import { onMounted } from 'vue' |
| `vue-vendor` | `c` | `js` | import { createBlock } from 'vue' |
| `vue-vendor` | `d` | `ya` | import { createElementBlock } from 'vue' |
| `vue-vendor` | `e` | `Ko` | import { createElementVNode } from 'vue'（= createBaseVNode，模板编译产物，SFC 还原后一般无需） |
| `vue-vendor` | `f` | `we` | import { createVNode } from 'vue'（同上） |
| `vue-vendor` | `g` | `lf` | import { createTextVNode } from 'vue' |
| `vue-vendor` | `h` | `ga` | import { renderList } from 'vue' |
| `vue-vendor` | `i` | `je` | import { inject } from 'vue' |
| `vue-vendor` | `j` | `cr` | import { ref } from 'vue' |
| `vue-vendor` | `k` | `br` | import { h } from 'vue' |
| `vue-vendor` | `l` | `yo` | import { defineComponent } from 'vue' |
| `vue-vendor` | `m` | `Kt` | import { watch } from 'vue' |
| `vue-vendor` | `n` | `Zs` | import { normalizeClass } from 'vue' |
| `vue-vendor` | `o` | `Vs` | import { openBlock } from 'vue' |
| `vue-vendor` | `p` | `va` | import { createStaticVNode } from 'vue' |
| `vue-vendor` | `q` | `Xs` | import { normalizeStyle } from 'vue' |
| `vue-vendor` | `r` | `pa` | import { resolveDynamicComponent } from 'vue' |
| `vue-vendor` | `s` | `Ta` | import { storeToRefs } from 'pinia' |
| `vue-vendor` | `t` | `Il` | import { toDisplayString } from 'vue' |
| `vue-vendor` | `u` | `Nt` | import { unref } from 'vue' |
| `vue-vendor` | `v` | `In` | import { provide } from 'vue' |
| `vue-vendor` | `w` | `hc` | import { withCtx } from 'vue' |
| `vue-vendor` | `x` | `rc` | import { toRef } from 'vue' |
| `vue-vendor` | `y` | `fr` | import { nextTick } from 'vue' |
| `vue-vendor` | `z` | `gr` | import { onBeforeUnmount } from 'vue' |
| `DataTable` | `N` | `ql` | import { NDataTable } from 'naive-ui' |
| `DataTable` | `a` | `ol` | import { NPagination } from 'naive-ui' |
| `DataTable` | `b` | `ao` | import { NEmpty } from 'naive-ui' |
| `DataTable` | `c` | `pn` | import { NCheckbox } from 'naive-ui' |
| `DataTable` | `d` | `Jr` | import { NSelect } from 'naive-ui' |
| `DataTable` | `e` | `Kr` | import { NCheckboxGroup } from 'naive-ui' |
| `DataTable` | `V` | `bn` | import { NVirtualList } from 'naive-ui' |
| `DataTable` | `F` | `Br` | // 内部件，按备注替换：FocusDetector（0 尺寸焦点捕获 div），本地小组件等价实现 |
| `DataTable` | `f` | `so` | // 内部件，按备注替换：naive `InternalSelectMenu`（下拉面板），未公开导出；用 NSelect/NDropdown 公开面板或本地封装 |
| `DataTable` | `g` | `uo` | // 内部件，按备注替换：分组 options 展平 helper（getIsGroup/getIgnored/getKey/getChildren），随使用页本地平移 |
| `DataTable` | `h` | `Fr` | // 内部件，按备注替换：`download(url, filename)`（创建 `<a download>` 触发下载），本地平移 |
| `DataTable` | `B` | `Bn` | // 内部件，按备注替换：NPagination 内部箭头图标 `Backward`（SVG），用 NIcon 自绘或直接用 NPagination 默认按钮 |
| `DataTable` | `i` | `_n` | // 内部件，按备注替换：内部箭头图标 `FastBackward`（SVG），同上 |
| `DataTable` | `j` | `$n` | // 内部件，按备注替换：内部箭头图标 `Forward`（SVG），同上 |
| `DataTable` | `k` | `In` | // 内部件，按备注替换：内部箭头图标 `FastForward`（SVG），同上 |
| `Grid` | `N` | `ce` | import { NGrid } from 'naive-ui' |
| `Grid` | `a` | `ve` | import { NGridItem } from 'naive-ui' |
| `Tag` | `N` | `Ro` | import { NTag } from 'naive-ui' |
| `Tag` | `t` | `Bo` | // 内部件，按备注替换：`createInjectionKey("n-tag")` 注入键，本地 `Symbol('n-tag')` 等价 |
| `Image` | `N` | `$t` | import { NImage } from 'naive-ui' |
| `Image` | `a` | `Et` | import { NImageGroup } from 'naive-ui' |
| `Space` | `N` | `V` | import { NSpace } from 'naive-ui' |
| `composables` | `N` | `me` | import { NAvatar } from 'naive-ui' |
| `composables` | `u` | `be` | import { useDialog } from 'naive-ui' |
| `composables` | `i` | `ie` | // 内部件，按备注替换：`"loading" in document.createElement("img")` 布尔常量，本地常量替代 |
| `composables` | `o` | `de` | // 内部件，按备注替换：IntersectionObserver 懒加载 helper（naive 内部 useImgLoadObserver），本地平移 |
| `use-theme-vars` | `u` | `u` | import { useThemeVars } from 'naive-ui' |
| `swiper` | `S` | `vi` | import { Swiper } from 'swiper/vue' |
| `swiper` | `a` | `wi` | import { SwiperSlide } from 'swiper/vue' |
| `swiper` | `n` | `U` | // 内部件，按备注替换：`now = () => Date.now()`（swiper shared utils，公开入口未导出），本地平移 |
| `swiper` | `e` | `gi` | // 内部件，按备注替换：`transitionEnd(el, cb)`（一次性 transitionend 监听），本地平移 |

备注：
- **`vue-vendor` 不是纯 vue 分包**：该 chunk 由 vite 合并打包了 `vue`（65 个导出中的 57 个）+ `vue-router`（`B/E/a4/a5`）+ `pinia`（`Y/a9`）。改写 import 时**必须按包区分**，不能一律 `from 'vue'`。
- `e`/`f`（`createElementVNode`/`createVNode`）等编译辅助：还原为标准 `<script setup>` SFC 后模板自动处理，页面一般不再显式 import（同附录B规则1/8）。
- `swiper` 的 `n`/`e` 在原包属于 shared utils（Accounts 分包用于 swiper 实例的手动 transition/速度计算），非 `swiper`/`swiper/vue` 公开导出，故按「本地平移」处理。
- 各厂商分包的消费方（页面 import 的字母）以「页面自身 import 语句 + 本表」为准；附录A 各页表格只登记了主 bundle（`index-Djm226WG.js`）的 import，**不含**本章这些兄弟分包。

### A-2.2 dingtalkCloudSync 共享模块（`dingtalkCloudSync-B738Ro_o.js`）

- **建议模块路径（定死）**：`@/utils/dingtalk-cloud-sync.js`
- 定路径依据：chunk 全部为纯函数 + `window.api.*` 调用（`getAppConfig`/`updateAppConfig`）与主 bundle 的 `@/api/dingtalk.js`、`@/utils/format.js` 依赖，**无组件/样式** → 放 `@/utils/`。
- chunk 内未导出的邻接符号（`l` 空机器人工厂 / `s` 云端列表规范化 / `b` 读本地配置列表）随实现文件就地平移（附录B规则2）。

| chunk 导出 | ORIG | 语义化导出名 | 用途（一句） | 写法 |
|---|---|---|---|---|
| `r` | `D` | `syncDingtalkRobots` | 读本地配置 → 拉服务端机器人列表 → 云端为空则迁移本地到云端、否则以云端为准并落盘，返回 `{ok, list, error?}`（失败文案："无法读取配置"/"读取配置异常"/"读取失败"） | import { syncDingtalkRobots } from '@/utils/dingtalk-cloud-sync.js' |
| `a` | `c` | `saveDingtalkRobots` | 规范化列表后写回 `window.api.updateAppConfig`（同步写 `dingtalkWebhook`/`dingtalkSecret` 兼容旧字段） | import { saveDingtalkRobots } from '@/utils/dingtalk-cloud-sync.js' |
| `c` | `u` | `normalizeDingtalkRobots` | 把任意数组规范化为机器人对象数组（trim webhook/secret、名称 clampText、available、last* 字段裁剪）并过滤空 webhook | import { normalizeDingtalkRobots } from '@/utils/dingtalk-cloud-sync.js' |
| `m` | `m` | `mergeDingtalkRobots` | 本地列表与配置里 `dingtalkRobots` 的合并策略：云端非空优先，保留本地仅有项，全空给默认空机器人 | import { mergeDingtalkRobots } from '@/utils/dingtalk-cloud-sync.js' |

消费者 alias 对照：

| chunk 导出 | 语义名 | ShopMonitors | Tasks | BasicConfig |
|---|---|---|---|---|
| `r` | `syncDingtalkRobots` | `r as Yi` | `r as br` | `r as jt` |
| `c` | `normalizeDingtalkRobots` | — | — | `c as rt` |
| `m` | `mergeDingtalkRobots` | — | — | `m as Kt` |
| `a` | `saveDingtalkRobots` | — | — | `a as Xt` |

页面统一写法：`import { syncDingtalkRobots } from '@/utils/dingtalk-cloud-sync.js'`（BasicConfig 再按需加另外 3 个）。

### A-2.3 sxjkImTestConfig 共享模块（`sxjkImTestConfig-D-zxErrc.js`）

- **建议模块路径（定死）**：
  - 组件 → `@/components/sxjk-im-test/<组件名>.vue`（default export）
  - 纯函数 → `@/utils/sxjk-im-test-config.js`（5 个函数同文件）
- chunk 内还有大量 naive 内部件（`Remove` 图标、`InternalScrollbar`、theme/css-render 块等）——**仅内部使用、未出现在 export 表**，不进下表；ButtonGroup/InputNumber 虽是 chunk 内 naive 拷贝，但属公开导出，按 `vendor:naive-ui` 处理。

| chunk 导出 | ORIG | 语义化导出名 | 用途（一句） | 写法 |
|---|---|---|---|---|
| `D` | `Pn` | `DingtalkRobotCheckboxList` | 钉钉机器人多选勾选列表组件（含"重新拉取最新钉钉机器人"操作区） | import DingtalkRobotCheckboxList from '@/components/sxjk-im-test/DingtalkRobotCheckboxList.vue' |
| `N` | `Cn` | `NButtonGroup` | naive 按钮组（chunk 内为 naive 内部拷贝，公开导出存在） | import { NButtonGroup } from 'naive-ui' |
| `S` | `Tn` | `SxjkGreetingPickerModal` | 打招呼话术选择弹窗（话术目录分页拉取/新增文本与图片/勾选确认） | import SxjkGreetingPickerModal from '@/components/sxjk-im-test/SxjkGreetingPickerModal.vue' |
| `_` | `Bn` | `MiaopaiDeliverAddressField` | 秒拍收货地址选择字段（按账号拉取地址列表） | import MiaopaiDeliverAddressField from '@/components/sxjk-im-test/MiaopaiDeliverAddressField.vue' |
| `a` | `$n` | `NInputNumber` | naive 数字输入（chunk 内为 naive 内部拷贝，公开导出存在） | import { NInputNumber } from 'naive-ui' |
| `b` | `Dn` | `DingtalkRobotPickedList` | 已选钉钉机器人展示/移除列表组件 | import DingtalkRobotPickedList from '@/components/sxjk-im-test/DingtalkRobotPickedList.vue' |
| `c` | `Mn` | `normalizeGreetingDeliveryMode` | `greeting_delivery_mode` 归一化：`"auto"` 或默认 `"dingtalk_click"` | import { normalizeGreetingDeliveryMode } from '@/utils/sxjk-im-test-config.js' |
| `d` | `Wt` | `fetchAllGlobalGreetings` | 分页拉取全部全局打招呼话术（每页 100、最多 30 页；内部用 `@/api/xySxjk.js:getGlobalGreeting`） | import { fetchAllGlobalGreetings } from '@/utils/sxjk-im-test-config.js' |
| `e` | `Rn` | `formatGreetingTemplateLabel` | 话术 → 列表标签：`#id [图片]` / `#id 文本（>56 字截断）…` / `#id [空文本]` | import { formatGreetingTemplateLabel } from '@/utils/sxjk-im-test-config.js' |
| `f` | `Ln` | `fetchImTestTargetSafe` | 安全拉取 IM 测试目标并归一化，异常返回兜底对象（含文案 "暂未开放账号模式私聊测试"；内部用 `@/api/xySxjk.js:getImTestTarget`） | import { fetchImTestTargetSafe } from '@/utils/sxjk-im-test-config.js' |
| `n` | `Vn` | `normalizeMatchKeyword` | 关键词归一化：小写 + 压缩连续空白，用于 `match_sub_price_ranges` 的键 | import { normalizeMatchKeyword } from '@/utils/sxjk-im-test-config.js' |

消费者 alias 对照：

| chunk 导出 | 语义名 | ShopMonitors | Tasks |
|---|---|---|---|
| `D` | `DingtalkRobotCheckboxList` | `D as eo` | `D as ir` |
| `N` | `NButtonGroup` | `N as Ji` | `N as nr` |
| `S` | `SxjkGreetingPickerModal` | `S as so` | `S as ur` |
| `_` | `MiaopaiDeliverAddressField` | `_ as ao` | `_ as rr` |
| `a` | `NInputNumber` | `a as Zi` | `a as Xs` |
| `b` | `DingtalkRobotPickedList` | `b as to` | `b as or` |
| `c` | `normalizeGreetingDeliveryMode` | `c as Wa` | `c as Qs` |
| `d` | `fetchAllGlobalGreetings` | `d as no` | `d as cr` |
| `e` | `formatGreetingTemplateLabel` | `e as io` | `e as fr` |
| `f` | `fetchImTestTargetSafe` | `f as lo` | `f as dr` |
| `n` | `normalizeMatchKeyword` | `n as Ue` | `n as Oe` |

### A-2.4 使用约定

本章登记的实现文件——`@/utils/dingtalk-cloud-sync.js`、`@/utils/sxjk-im-test-config.js`、`@/components/sxjk-im-test/*.vue` 及各分包对应的第三方包导出——**由共享实现任务创建**；页面/壳层任务只按本章（及附录A/附录A-补充）import，不得创建或修改这些文件。厂商分包里标记「内部件」的符号不得 import，按备注等价替换。
