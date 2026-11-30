import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getMinSafePollSec, getMinSafeShopPollMs } from '../../shared/poll-guardrail.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'db.json')

const nowIso = () => new Date().toISOString()

export const DEFAULT_NAV_MENUS = {
  menus: [
    { label: '今日工作台', path: '/procurement/home', sortOrder: 10 },
    {
      label: '咸鱼外卖助手',
      path: '/xianyu-group',
      sortOrder: 20,
      children: [
        { label: '监控首页', path: '/home', sortOrder: 21 },
        { label: '账号管理', path: '/accounts', sortOrder: 22 },
        { label: '全域监听', path: '/tasks', sortOrder: 23 },
        { label: '店铺监听', path: '/shop-monitors', sortOrder: 24 },
        { label: '日志记录', path: '/logs', sortOrder: 25 },
        { label: '全局配置', path: '/basic-config', sortOrder: 26 }
      ]
    },
    { label: '捡漏命中池', path: '/procurement/hits', sortOrder: 30 },
    { label: '采购订单', path: '/procurement/orders', sortOrder: 40 },
    { label: '合规议价', path: '/procurement/im', sortOrder: 50 },
    { label: '5%红标 & 1+3专窗', path: '/procurement/accounts-windows', sortOrder: 60 },
    { label: '收藏卖家 & 黑名单', path: '/procurement/sellers', sortOrder: 70 },
    { label: '四维行情参考表', path: '/procurement/pricebook', sortOrder: 80 },
    { label: '财务对账 & 提成', path: '/procurement/finance', sortOrder: 90 },
    { label: '视频教程台账', path: '/procurement/tutorials', sortOrder: 100 },
    { label: '完整操作说明书', path: '/procurement/manual', sortOrder: 110 },
    { label: '个人中心', path: '/profile', sortOrder: 120 }
  ],
  defaultPath: '/procurement/home'
}

export const DEFAULT_PAGE_NOTICES = {
  'procurement-home': {
    variant: 'info',
    main: '晨间极速开干：紧盯今日待办订单与二议问题单 → 管好 5% 红标安全水位 → 快速转单成交',
    sub: ''
  },
  'procurement-hits': {
    variant: 'warning',
    main: '捡漏命中防呆：「几乎全新」严禁买前追问划痕防卖家补充免责；切 1.67% 安全绿灯闲鱼3号直接锁 10 图转采购单',
    sub: ''
  },
  'procurement-accounts-windows': {
    variant: 'warning',
    main: '平台 5% 红线：近 30 天退款率/纠纷率 ≥3.8% 黄警停接暗伤单、≥5.0% 红标限流；1 前台监督窗 + 3 后台专窗分工联动',
    sub: ''
  },
  'procurement-sellers': {
    variant: 'info',
    main: '收藏个人直收卖家可一键开启店铺上新盯梢，与店铺监听实时联动',
    sub: ''
  },
  home: {
    variant: 'info',
    main: '采购日常节奏：抓到捡漏 → 切绿灯安全号锁图建单 → 核改价付款 → 仓管验机二议/入库',
    sub: ''
  },
  accounts: {
    variant: 'warning',
    main: '5% 退款/纠纷红线提醒：闲鱼副号2 近 30 天退款率 4.71%（高警），质疑成色单请一律切「闲鱼3号 (1.67%)」处理',
    sub: ''
  },
  tasks: {
    variant: 'reminder',
    main: '防风控硬围栏（只可设慢、不可设快）：1号≥30秒 / 2号≥15秒 / 3号≥10秒，且与《行情参考表》上限联动',
    sub: ''
  },
  shopMonitors: {
    variant: 'info',
    main: '毫秒防风控硬围栏（只可设慢、不可设快）：1号≥30000ms / 3号≥10000ms，联动个人直收卖家',
    sub: ''
  },
  logs: {
    variant: 'info',
    main: '提示：推送命中卡片可直接点击「转采购单」，自动锁存商品多图并分配安全采购号',
    sub: ''
  },
  basicConfig: {
    variant: 'reminder',
    main: '钉钉机器人需先点「发送测试消息」成功后再绑定任务；打招呼严禁含内部底价、微信引流或小二介入词',
    sub: ''
  },
  'procurement-orders': {
    variant: 'info',
    main: '4步极速闭环：1 锁图建单 → 2 卖家后台改价再付款 → 3 仓管10分钟一镜到底验机 → 4 瑕疵二议 / 良品入库',
    sub: ''
  },
  'procurement-finance': {
    variant: 'info',
    main: '后期行政与对账专区：昨日对账单、对公打款核销与两段 10% 提成明细，不阻塞日常买货与发货',
    sub: ''
  }
}

function defaults() {
  return {
    meta: { version: 2, createdAt: nowIso() },
    config: {
      taskKeywordTipLabel: '小技巧',
      taskKeywordTipBody: '关键词尽量不要写太宽泛，配合排除词能显著减少无关商品；买贵前记得先看《行情参考表》上限。',
      sxjkGlobalMatchSub: '国行|个人|自用|一手|原装|无拆无修',
      sxjkGlobalExcludeKeywords: '尸体|配件|主板机|模型机|展示机|有锁|卡贴'
    },
    navMenus: JSON.parse(JSON.stringify(DEFAULT_NAV_MENUS)),
    pageNotices: JSON.parse(JSON.stringify(DEFAULT_PAGE_NOTICES)),
    notifications: [],
    operationInfo: [],
    accounts: [],
    tasks: [],
    shopMonitors: [],
    shopSnapshots: {},
    dingtalkRobots: [],
    greetings: [],
    nextGreetingId: 1,
    sellerBlacklist: [],
    sellerReports: {},
    pushNotifications: [],
    nextNotificationId: 1,
    devices: {},
    events: []
  }
}

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    const base = defaults()
    return {
      ...base,
      ...parsed,
      config: { ...base.config, ...(parsed.config || {}) },
      navMenus: DEFAULT_NAV_MENUS,
      pageNotices: { ...DEFAULT_PAGE_NOTICES, ...(parsed.pageNotices || {}) }
    }
  } catch {
    return defaults()
  }
}

let db = load()
let writeChain = Promise.resolve()

export function getDb() {
  return db
}

export function persist() {
  const snapshot = JSON.stringify(db, null, 2)
  writeChain = writeChain.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true })
    const tmp = DATA_FILE + '.tmp'
    await fs.promises.writeFile(tmp, snapshot, 'utf8')
    await fs.promises.rename(tmp, DATA_FILE)
  }).catch(err => {
    console.error('[store] 落盘失败', err)
  })
  return writeChain
}

export function update(mutator) {
  const result = mutator(db)
  persist()
  return result
}

export function nextId(collection, key) {
  return update(d => {
    const value = d[key] || 1
    d[key] = value + 1
    return value
  })
}

export function pushEvent(type, payload) {
  update(d => {
    d.events.push({ at: nowIso(), type, payload })
    if (d.events.length > 500) d.events = d.events.slice(-500)
  })
}

/**
 * 首次启动或空集合时，从采购工作台 SQLite 同步真实账号、任务、店铺监听、钉钉、话术与黑名单
 */
export function seedXianyuStoreFromProcurementDb(sqlDb) {
  if (!sqlDb) return
  update(d => {
    d.navMenus = JSON.parse(JSON.stringify(DEFAULT_NAV_MENUS))
    d.pageNotices = { ...DEFAULT_PAGE_NOTICES, ...(d.pageNotices || {}) }

    if (!d.notifications || !d.notifications.length) {
      d.notifications = [
        {
          id: 'ntf-5pct',
          type: 'warning',
          icon: '⚠️',
          title: '5% 退款红线提醒：闲鱼副号2 当前 4.71%',
          description: '闲鱼副号2 近 30 天 85 单退 4 单，再退 1 单将破 5% 红线！质疑「几乎全新」成色单请一律改用绿灯「闲鱼3号 (1.67%)」下单。',
          create_time: nowIso(),
          time: '刚刚'
        },
        {
          id: 'ntf-nearly-new',
          type: 'info',
          icon: '🎯',
          title: '买前防坑：「几乎全新」链接别追问划痕',
          description: '在「日志记录」看到标称「几乎全新/99新」的捡漏单，千万别追问划痕以免卖家补写免责，直接点「转采购单」冻结商品照片交仓管验机。',
          create_time: nowIso(),
          time: '5分钟前'
        },
        {
          id: 'ntf-10m-sla',
          type: 'system',
          icon: '⏱️',
          title: '顺丰到货 10 分钟一镜到底验机',
          description: '货到仓库由仓管录制一镜到底开箱视频定级，瑕疵单直接进入「采购订单」二次议价挽损，支持整单退关单 + 次日 10 点对公转账。',
          create_time: nowIso(),
          time: '12分钟前'
        }
      ]
    }

    if (
      !d.navMenus?.menus?.some(m => m.path === '/procurement/finance') ||
      d.navMenus?.menus?.some(m => m.path === '/procurement/reserved')
    ) {
      d.navMenus = JSON.parse(JSON.stringify(DEFAULT_NAV_MENUS))
      d.pageNotices = JSON.parse(JSON.stringify(DEFAULT_PAGE_NOTICES))
    }

    if (!d.operationInfo || !d.operationInfo.some(x => x.id === 'op-xy-home')) {
      d.operationInfo = [
        {
          id: 'op-xy-home',
          title: '01 · 监控首页与通知浮窗停靠（XY-N01）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候看这里</b>：每天上班点开「监控首页」，先看<b>公告通知</b>和本区操作说明，再点「停靠浮窗对照做」。</p>' +
            '<p><b>2. 按顺序做</b>：点任意一条操作说明 → 点左上角切换成「浮窗」或「停靠」边看边做 → 点右侧「泛亚采购工作台快捷入口」可直达审单与命中转换。</p>' +
            '<p><b>3. 防呆红线</b>：公告里标黄/标红的风控提示必须先处理，别带红标号直接启动批量任务。</p>',
          embed_tabs: []
        },
        {
          id: 'op-xy-accounts',
          title: '02 · 账号管理与防风控绿灯号体检（XY-N02）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候用</b>：启动任何监听前，先看至少有 1～3 个号处于<b>已登录 · 绿灯安全</b>。</p>' +
            '<p><b>2. 按顺序做</b>：点「添加账号」扫码或贴入授权 → 点顶部<b>检测过期</b>与<b>风控检测</b> → 看清退货率：3.8% 以下绿灯随便用，超 3.8% 的黄灯号只看单不下单。</p>' +
            '<p><b>3. 防呆注意</b>：可用号越少，后面轮询间隔安全下限越慢（1 个号最低 30 秒，3 个号最低 10 秒）。</p>',
          embed_tabs: []
        },
        {
          id: 'op-xy-tasks',
          title: '03 · 全域监听、关键词筛选与防风控围栏（XY-N03）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候用</b>：按机型/成色全网扫捡漏货源，命中自动推钉钉或直达秒拍。</p>' +
            '<p><b>2. 按顺序做</b>：先配包含词与排除词（如 <code>国行|无拆无修</code>，排除 <code>坏机|有锁|卡贴</code>） → 勾选只看个人、价格区间 → 右上角设定轮询间隔。</p>' +
            '<p><b>3. 强制防风控围栏</b>：轮询间隔<b>只可设慢、不可设快</b>！1 号 ≥30 秒、2 号 ≥15 秒、3 号 ≥10 秒、4 号 ≥8 秒、5 号 ≥6 秒、6 号 ≥5 秒、7 号 ≥4 秒、10+ 号 ≥3 秒，点「按当前账号数填入推荐间隔」一键安全到位。</p>',
          embed_tabs: []
        },
        {
          id: 'op-xy-shops',
          title: '04 · 店铺监听上新与毫秒围栏（XY-N04）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候用</b>：紧盯长期供货个人老周、阿Ken 等优质卖家主页，一上新马上推你。</p>' +
            '<p><b>2. 按顺序做</b>：粘贴卖家主页链接或商品链接自动解析卖家 ID → 绑定监听账号与钉钉机器人 → 设置上新推送与自动打招呼模板。</p>' +
            '<p><b>3. 强制防风控围栏</b>：店铺轮询单位为毫秒（1 秒 = 1000 毫秒），同样受账号数硬围栏保护（1 号 ≥30000ms、2 号 ≥15000ms、3 号 ≥10000ms），系统绝不允许改得比安全下限更快。</p>',
          embed_tabs: []
        },
        {
          id: 'op-xy-logs',
          title: '05 · 推送日志、抢单记录与一键转采购单（XY-N05）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候用</b>：钉钉弹了捡漏卡片或想查漏斗拦截明细，点这里看原图和转正单。</p>' +
            '<p><b>2. 按顺序做</b>：「推送日志」看全域命中商品 → 点「查看原图/去议价」或<b>转为采购单</b>直入建单页 → 「抢单记录」与「店铺推送」分查秒拍成功单和关注卖家上新。</p>' +
            '<p><b>3. 防呆提醒</b>：拿不准底价时别在聊天框乱报公司利润词，先转为采购单看档口限价与安全话术。</p>',
          embed_tabs: []
        },
        {
          id: 'op-xy-config',
          title: '06 · 全局配置：钉钉机器人、打招呼模板与卖家黑名单（XY-N06）',
          content_type: 'text',
          operation_content:
            '<p><b>1. 什么时候用</b>：新员工配齐钉钉推送群、预设合规问候语、拉黑职业商家与翻新贩子。</p>' +
            '<p><b>2. 按顺序做</b>：「钉钉设置」贴入群 Webhook 并点<b>发送测试消息</b>通过后再启用 → 「打招呼」写好仅看成色不触红线的首句 → 「卖家黑名单」一键屏蔽常发坏机卖家。</p>' +
            '<p><b>3. 合规底线</b>：打招呼模板严禁出现微信/vx/私人转账/底价字样。</p>',
          embed_tabs: []
        },
        {
          id: 'op-flow-4step',
          title: '采购 4 步极速闭环指南（点击停靠浮窗对照做）',
          content_type: 'text',
          operation_content:
            '<p><b>第 1 步 · 监控抓捡漏</b>：在「全域监听」「店铺监听」设定机型、价格上限与排除词，命中后去「日志记录」点<b>转采购单</b>锁图。</p>' +
            '<p><b>第 2 步 · 安全号议价下单</b>：避开 4.71% 黄灯副号，切「闲鱼3号 (1.67%)」按合规话术聊价；等卖家闲鱼后台真正改价后再付款。</p>' +
            '<p><b>第 3 步 · 仓管 10m 验机</b>：顺丰到货 10 分钟内录一镜到底开箱定级，良品直接入库，暗伤转入二议池。</p>' +
            '<p><b>第 4 步 · 二议挽损与结算</b>：按十二奇兵合规减损，优先走整单全额退关单 + 对公打款，两段各 10% 提成自动入账。</p>',
          embed_tabs: []
        },
        {
          id: 'op-5pct-redline',
          title: '闲鱼 5% 防红标与话术三不准',
          content_type: 'text',
          operation_content:
            '<p>1. <b>3.8% 预警 / 5.0% 红线</b>：近 30 天退款率超 3.8% 禁接质疑成色单。</p>' +
            '<p>2. <b>三类禁词</b>：严禁向卖家发内部参考价/底价/提成、微信引流词（微信号/vx/私转）、扯皮词（小二介入/小法庭）。</p>',
          embed_tabs: []
        }
      ]
    }

    if (!d.accounts || !d.accounts.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM xianyu_accounts ORDER BY id ASC`).all()
        d.accounts = rows.map((r, idx) => {
          const orders = Number(r.rolling_30d_orders || 0)
          const refunds = Number(r.rolling_30d_refunds || 0)
          const pct = orders > 0 ? ((refunds / orders) * 100).toFixed(2) : '0.00'
          const isWarn = Number(pct) >= 3.8
          return {
            id: r.id,
            client_id: r.id,
            name: r.account_name,
            phone: `1380000100${idx + 1}`,
            account: r.account_name,
            accountName: r.account_name,
            nickname: r.nickname,
            avatar: r.avatar || '/evidence/item_ip15p.jpg',
            remark: `${r.window_role} · 近30天${orders}单退${refunds}单(${pct}%) ${isWarn ? '⚠️慎接质疑单' : '✅安全绿灯号'}`,
            enabled: true,
            login_status: 'logged_in',
            hasXianyuSession: true,
            xianyuSessionUpdatedAt: r.synced_at || nowIso(),
            mtopCookieSynced: true,
            goofishImRealtimeOk: true,
            goofishPageOpenedAt: r.synced_at || nowIso(),
            sort_order: idx,
            rolling_30d_orders: orders,
            rolling_30d_refunds: refunds,
            rolling_30d_disputes: Number(r.rolling_30d_disputes || 0),
            refund_rate_pct: Number(pct),
            window_role: r.window_role
          }
        })
      } catch {}
    }

    if (!d.tasks || !d.tasks.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM monitor_listen_tasks ORDER BY created_at DESC`).all()
        d.tasks = rows.map(r => {
          let listenIds = []
          let robotIndices = []
          let greetIds = []
          try { listenIds = JSON.parse(r.listen_account_ids || '[]') } catch {}
          try { robotIndices = JSON.parse(r.dingtalk_robot_ids || '[]').map((_, i) => i) } catch {}
          try { greetIds = JSON.parse(r.greeting_template_ids || '[]').map((_, i) => i + 1) } catch {}
          return {
            id: r.id,
            keyword: r.search_keyword,
            match_sub: r.match_sub || '',
            match_sub_price_ranges: [],
            exclude_keywords: r.exclude_keywords || '',
            exclude_seller_keywords: r.seller_exclude_keywords || '',
            price_from: r.price_from != null ? String(r.price_from) : '',
            price_to: r.price_to != null ? String(r.price_to) : '',
            publish_days: '3',
            sort_mode: 'newest',
            sort_latest_within_minutes: 0,
            quick_filters: ['personal'],
            division_nationwide: true,
            division_leaf_ids: [],
            interval_minutes: 1,
            account_poll_interval_sec: Math.max(getMinSafePollSec(Math.max(1, listenIds.length)), Number(r.interval_seconds || getMinSafePollSec(Math.max(1, listenIds.length)))),
            interval_jitter_enabled: true,
            enabled: Number(r.enabled) === 1,
            xianyu_mode: 'account',
            xianyu_listen_account_ids: listenIds.length ? listenIds : ['ACC-GF-03'],
            xianyu_account_id: listenIds[0] || 'ACC-GF-03',
            miaopai_account_id: '',
            miaopai_enabled: Number(r.miaopai_enabled) === 1,
            filter_pushed_enabled: Number(r.filter_pushed_enabled) === 1,
            dingtalk_push_enabled: true,
            dingtalk_robot_indices: robotIndices.length ? robotIndices : [0],
            greeting_enabled: greetIds.length > 0 || Number(r.greeting_enabled) === 1,
            greeting_template_ids: greetIds,
            greeting_delivery_mode: 'text',
            schedule_enabled: false,
            schedule_start: '',
            schedule_stop: '',
            pricebook_sku: r.pricebook_sku || '',
            last_run_at: nowIso(),
            created_at: r.created_at || nowIso(),
            updated_at: r.updated_at || nowIso()
          }
        })
      } catch {}
    }

    if (!d.shopMonitors || !d.shopMonitors.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM monitor_shop_tasks ORDER BY created_at DESC`).all()
        d.shopMonitors = rows.map(r => {
          let listenIds = []
          try { listenIds = JSON.parse(r.listen_account_ids || '[]') } catch {}
          const uid = String(r.seller_user_id || '').replace(/\D/g, '') || '2218300372708'
          return {
            id: r.id,
            seller_user_id: uid,
            shop_display_nick: r.seller_nick,
            shop_display_shop_name: r.seller_nick,
            shop_display_avatar: '/evidence/item_a7m4.jpg',
            shop_link: r.shop_url || `https://www.goofish.com/personal?userId=${uid}`,
            keyword: r.match_sub || '',
            exclude_keywords: r.exclude_keywords || '',
            price_from: r.price_from != null ? String(r.price_from) : '',
            price_to: r.price_to != null ? String(r.price_to) : '',
            poll_interval_ms: Math.max(getMinSafeShopPollMs(Math.max(1, listenIds.length)), Number(r.interval_seconds || 30) * 1000),
            enabled: Number(r.enabled) === 1,
            xianyu_mode: 'account',
            xianyu_listen_account_ids: listenIds.length ? listenIds : ['ACC-GF-03'],
            xianyu_account_id: listenIds[0] || 'ACC-GF-03',
            miaopai_account_id: '',
            miaopai_account_ids: [],
            dingtalk_push_enabled: true,
            dingtalk_robot_indices: [0],
            greeting_enabled: false,
            greeting_template_ids: [],
            last_run_at: nowIso(),
            created_at: r.created_at || nowIso(),
            updated_at: r.updated_at || nowIso()
          }
        })
      } catch {}
    }

    if (!d.dingtalkRobots || !d.dingtalkRobots.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM dingtalk_robots ORDER BY id ASC`).all()
        d.dingtalkRobots = rows.map(r => ({
          id: r.id,
          name: r.name,
          webhook: r.webhook,
          secret: r.secret || '',
          enabled: Number(r.last_test_ok) === 1,
          testOk: Number(r.last_test_ok) === 1
        }))
      } catch {}
    }

    if (!d.greetings || !d.greetings.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM greeting_templates ORDER BY id ASC`).all()
        d.greetings = rows.map((r, i) => ({
          id: Number(r.id) || i + 1,
          greetingType: r.greeting_type === 'image' ? 'image' : 'text',
          textContent: r.text_content,
          imageUrl: r.image_url || null,
          imageWidth: null,
          imageHeight: null,
          createdAt: r.created_at || nowIso()
        }))
        d.nextGreetingId = d.greetings.length + 1
      } catch {}
    }

    if (!d.sellerBlacklist || !d.sellerBlacklist.length) {
      try {
        const rows = sqlDb.prepare(`SELECT * FROM seller_blacklist ORDER BY added_at DESC`).all()
        d.sellerBlacklist = rows.map(r => ({
          userId: r.user_id,
          plainUserId: r.plain_user_id || '',
          nick: r.nick || '',
          avatar: '/evidence/item_rog_2k.jpg',
          reason: r.reason || '',
          addedAt: r.added_at || nowIso()
        }))
      } catch {}
    }
  })
}

export { DATA_FILE, DATA_DIR, nowIso }
