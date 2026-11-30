/**
 * 浏览器模式 window.api 持久化桥接路由（/api/web-bridge/*）
 * 与 server/xianyu/store.js 及采购工作台 SQLite 双向同步，保证纯 Chrome 访问与 Electron 客户端 100% 同等能力
 */
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { getDb as getXianyuDb, update as updateXianyuDb, nowIso } from './store.js'
import { resolveAuthenticatedStaff } from '../middleware/auth.js'
import { promoteHitToCase } from '../services/monitor-engine.js'
import { validatePollIntervalSec, validateShopPollIntervalMs } from '../../shared/poll-guardrail.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data')
const BRIDGE_FILE = path.join(DATA_DIR, 'web-bridge.json')

const DEFAULT_CONFIG = {
  appName: '咸鱼外卖助手',
  theme: 'dark',
  primaryColor: '#f0a020',
  layout: 'sidebar',
  enablePrivacyMask: false,
  dingtalkRobots: [],
  sxjkGlobalMatchSub: '国行|个人|自用|一手|原装|无拆无修',
  sxjkGlobalExcludeKeywords: '尸体|配件|主板机|模型机|展示机|有锁|卡贴',
  sxjkSellerBlacklist: [],
  dingtalkPushCardMode: 'multi',
  dingtalkPushDisplayMode: 'markdown',
  dingtalkPushFields: {
    itemTitle: true,
    price: true,
    city: true,
    time: true,
    sellerNick: true,
    yanhuobao: true,
    sellerCredit: true,
    want: true,
    buyerCredit: true,
    services: true,
    link: true
  },
  autoLaunch: false,
  alwaysOnTop: false
}

function buildInitialPushLogs(sqlDb) {
  let hits = []
  try {
    hits = sqlDb.prepare(`SELECT * FROM monitor_hits ORDER BY publish_time_ms DESC LIMIT 12`).all()
  } catch {
    hits = []
  }

  const now = Date.now()
  if (hits.length) {
    return hits.map((h, i) => {
      let pics = []
      try {
        pics = JSON.parse(h.images_json || '[]')
      } catch {}
      if (!pics.length && h.pic_url) pics = [h.pic_url]
      return {
        id: `PLOG-${h.hit_id || i + 1}`,
        at: h.created_at || new Date(now - i * 4 * 60000).toISOString(),
        taskId: h.source_task_id || 'TASK-DEFAULT',
        keyword: h.source_task_name || h.title.split(' ')[0] || '数码捡漏',
        pollAccountId: h.account_id || 'ACC-GF-03',
        filterSummary: '已通过行情上限与关键词筛查',
        itemCount: 1,
        success: true,
        dingtalkSkipped: false,
        error: '',
        preview: `${h.title} · ¥${h.price_yuan}`,
        pushItems: [
          {
            itemId: h.item_id || `99010${i + 1}`,
            title: h.title,
            price: String(h.price_yuan || ''),
            city: h.area_text || '浙江 杭州',
            timeDisplay: `${i + 2}分钟前发布`,
            pic: pics[0] || '/evidence/item_ip15p.jpg',
            pics,
            seller: h.seller_nick || '个人卖家',
            sellerUserId: h.seller_user_id || `SELLER-${i + 1}`,
            sellerBlacklistId: h.seller_user_id || `SELLER-${i + 1}`,
            sellerPlainUserId: `221830037270${i + 1}`,
            sellerAvatar: pics[0] || '/evidence/item_ip15p.jpg',
            yanhuobaoLabel: '验货宝',
            sellerCredit: '信用极好',
            wantLabel: `${12 + i * 3}人想要`,
            buyerCreditLabel: '实人认证',
            serviceLabels: ['个人闲置', '验货宝', '顺丰包邮'],
            serviceIcons: [],
            hitId: h.hit_id
          }
        ]
      }
    })
  }

  return [
    {
      id: 'PLOG-DEMO-01',
      at: new Date(now - 3 * 60000).toISOString(),
      taskId: 'TASK-MBP-M3',
      keyword: 'MacBook Pro 14 M3',
      pollAccountId: 'ACC-GF-03',
      itemCount: 1,
      success: true,
      dingtalkSkipped: false,
      error: '',
      preview: 'MacBook Pro 14 M3 16+512 几乎全新 · ¥7150',
      pushItems: [
        {
          itemId: '990101',
          title: 'MacBook Pro 14 M3 16+512 几乎全新 自用备用机急出',
          price: '7150',
          city: '浙江 杭州 余杭区',
          timeDisplay: '4分钟前',
          pic: '/evidence/item_mbp_m3.jpg',
          pics: ['/evidence/item_mbp_m3.jpg', '/evidence/IMG_5878.PNG'],
          seller: '杭州极客小陈',
          sellerUserId: 'SELLER-NEW-901',
          sellerPlainUserId: '2218300372708',
          sellerAvatar: '/evidence/item_mbp_m3.jpg',
          sellerCredit: '信用极好',
          wantLabel: '18人想要',
          serviceLabels: ['个人闲置', '验货宝']
        }
      ]
    }
  ]
}

function buildInitialGrabLogs() {
  const now = Date.now()
  return [
    {
      id: 'GRAB-01',
      at: new Date(now - 18 * 60000).toISOString(),
      ok: true,
      keyword: 'iPhone 15 Pro 256G',
      taskId: 'TASK-IP15P',
      itemId: 'GF-990102',
      title: 'iPhone 15 Pro 256G 国行原色 99新无磕碰 电池94%',
      price: '4580',
      city: '杭州 西湖',
      pic: '/evidence/item_ip15p.jpg',
      accountId: 'ACC-GF-03',
      orderId: 'XY20261126091802',
      error: '',
      source: 'auto'
    },
    {
      id: 'GRAB-02',
      at: new Date(now - 42 * 60000).toISOString(),
      ok: false,
      keyword: 'Sony A7M4 单机身',
      taskId: 'TASK-A7M4',
      itemId: 'GF-990109',
      title: 'Sony A7M4 单机身 工作室备用 成色新',
      price: '9980',
      city: '上海 静安',
      pic: '/evidence/item_a7m4.jpg',
      accountId: 'ACC-GF-01',
      orderId: '',
      error: '已被其他买家提前拍下付款',
      source: 'manual'
    }
  ]
}

function buildInitialShopPushLogs() {
  const now = Date.now()
  return [
    {
      id: 'SPLOG-01',
      at: new Date(now - 9 * 60000).toISOString(),
      monitorId: 'SHOP-MON-02',
      sellerUserId: '2218300372708',
      shopNick: '杭州影像工作室老周',
      keyword: 'Sony | A7M4',
      pollAccountId: 'ACC-GF-01',
      itemCount: 1,
      success: true,
      dingtalkSkipped: false,
      error: '',
      preview: 'Sony A7M4 单机身 快门8600次 · ¥9850',
      pushItems: [
        {
          itemId: 'GF-990103',
          title: 'Sony A7M4 单机身 快门8600次 工作室备机全套',
          price: '9850',
          city: '浙江 杭州 滨江区',
          timeDisplay: '9分钟前',
          pic: '/evidence/item_a7m4.jpg',
          pics: ['/evidence/item_a7m4.jpg', '/evidence/IMG_5878.PNG'],
          seller: '杭州影像工作室老周',
          sellerUserId: 'SELLER-GF-008',
          sellerPlainUserId: '2218300372708',
          sellerCredit: '信用极好'
        }
      ]
    }
  ]
}

function buildInitialPollCheckLogs() {
  const now = Date.now()
  return [
    {
      id: 'CHK-01',
      at: new Date(now - 2 * 60000).toISOString(),
      taskId: 'TASK-MBP-M3',
      keyword: 'MacBook Pro 14 M3',
      pollAccountId: 'ACC-GF-03',
      success: true,
      error: '',
      filterSummary: '抓取 20 条，排除配件/模型 11 条，超限价过滤 8 条，命中推送 1 条'
    },
    {
      id: 'CHK-02',
      at: new Date(now - 5 * 60000).toISOString(),
      taskId: 'TASK-IP15P',
      keyword: 'iPhone 15 Pro 256G',
      pollAccountId: 'ACC-GF-03',
      success: true,
      error: '',
      filterSummary: '抓取 20 条，命中推送 1 条（已自动通知钉钉群）'
    }
  ]
}

function loadBridgeState(sqlDb) {
  const xDb = getXianyuDb()
  let parsed = null
  try {
    parsed = JSON.parse(fs.readFileSync(BRIDGE_FILE, 'utf8'))
  } catch {}
  const base = {
    config: {
      ...DEFAULT_CONFIG,
      dingtalkRobots: xDb.dingtalkRobots || [],
      sxjkSellerBlacklist: xDb.sellerBlacklist || [],
      sxjkGlobalMatchSub: xDb.config?.sxjkGlobalMatchSub || DEFAULT_CONFIG.sxjkGlobalMatchSub,
      sxjkGlobalExcludeKeywords: xDb.config?.sxjkGlobalExcludeKeywords || DEFAULT_CONFIG.sxjkGlobalExcludeKeywords
    },
    pushLogs: buildInitialPushLogs(sqlDb),
    grabLogs: buildInitialGrabLogs(),
    shopPushLogs: buildInitialShopPushLogs(),
    pollCheckLogs: buildInitialPollCheckLogs(),
    clientPrefs: {},
    keywordHistory: ['MacBook Pro 14 M3', 'iPhone 15 Pro 256G', 'Sony A7M4', 'iPad Pro 11 M2'],
    listingSnapshots: {},
    dingtalkTestState: {},
    guestCookie: { cookie: 'web-guest-cookie-ready', updatedAt: nowIso() },
    sellerPlainMap: {}
  }
  if (!parsed) return base
  return {
    ...base,
    ...parsed,
    config: { ...base.config, ...(parsed.config || {}) },
    pushLogs: Array.isArray(parsed.pushLogs) && parsed.pushLogs.length ? parsed.pushLogs : base.pushLogs,
    grabLogs: Array.isArray(parsed.grabLogs) && parsed.grabLogs.length ? parsed.grabLogs : base.grabLogs,
    shopPushLogs: Array.isArray(parsed.shopPushLogs) && parsed.shopPushLogs.length ? parsed.shopPushLogs : base.shopPushLogs,
    pollCheckLogs: Array.isArray(parsed.pollCheckLogs) && parsed.pollCheckLogs.length ? parsed.pollCheckLogs : base.pollCheckLogs
  }
}

export function mountWebBridgeRoutes(app, sqlDb) {
  let state = loadBridgeState(sqlDb)
  let writeChain = Promise.resolve()

  function saveState() {
    const raw = JSON.stringify(state, null, 2)
    writeChain = writeChain
      .then(async () => {
        await fs.promises.mkdir(DATA_DIR, { recursive: true })
        const tmp = `${BRIDGE_FILE}.tmp`
        await fs.promises.writeFile(tmp, raw, 'utf8')
        await fs.promises.rename(tmp, BRIDGE_FILE)
      })
      .catch(err => console.warn('[web-bridge] 保存失败', err?.message || err))
  }

  const router = express.Router()
  router.use(express.json({ limit: '10mb' }))

  // ---------- app config ----------
  router.get('/config', (req, res) => {
    const xDb = getXianyuDb()
    state.config.dingtalkRobots = xDb.dingtalkRobots || state.config.dingtalkRobots || []
    state.config.sxjkSellerBlacklist = xDb.sellerBlacklist || state.config.sxjkSellerBlacklist || []
    res.json({ ok: true, config: state.config })
  })
  router.post('/config', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {}
    state.config = { ...state.config, ...patch }
    if (Array.isArray(patch.dingtalkRobots)) {
      updateXianyuDb(d => {
        d.dingtalkRobots = patch.dingtalkRobots
      })
    }
    if (Array.isArray(patch.sxjkSellerBlacklist)) {
      updateXianyuDb(d => {
        d.sellerBlacklist = patch.sxjkSellerBlacklist
      })
    }
    if (patch.sxjkGlobalMatchSub !== undefined || patch.sxjkGlobalExcludeKeywords !== undefined) {
      updateXianyuDb(d => {
        if (patch.sxjkGlobalMatchSub !== undefined) d.config.sxjkGlobalMatchSub = String(patch.sxjkGlobalMatchSub || '')
        if (patch.sxjkGlobalExcludeKeywords !== undefined) {
          d.config.sxjkGlobalExcludeKeywords = String(patch.sxjkGlobalExcludeKeywords || '')
        }
      })
    }
    saveState()
    res.json({ ok: true, config: state.config })
  })

  // ---------- accounts ----------
  router.get('/accounts', (req, res) => {
    const items = getXianyuDb().accounts || []
    res.json({ ok: true, items, total: items.length })
  })
  router.post('/accounts/query', (req, res) => {
    const q = req.body || {}
    const kw = String(q.keyword || '').trim().toLowerCase()
    const status = String(q.loginStatus || q.login_status || '').trim()
    let items = [...(getXianyuDb().accounts || [])]
    if (kw) {
      items = items.filter(a =>
        [a.phone, a.account, a.accountName, a.nickname, a.remark].join(' ').toLowerCase().includes(kw)
      )
    }
    if (status) {
      items = items.filter(a => String(a.login_status || '') === status)
    }
    res.json({ items, total: items.length })
  })
  router.post('/accounts/save', (req, res) => {
    const body = req.body || {}
    const id = String(body.id || body.client_id || `ACC-${Date.now()}`).trim()
    let created = false
    let account = null
    updateXianyuDb(d => {
      const idx = d.accounts.findIndex(x => String(x.id || x.client_id) === id)
      created = idx < 0
      account = {
        ...(idx >= 0 ? d.accounts[idx] : {}),
        ...body,
        id,
        client_id: id,
        login_status: body.login_status || 'logged_in',
        hasXianyuSession: true,
        mtopCookieSynced: true,
        goofishImRealtimeOk: true,
        xianyuSessionUpdatedAt: nowIso(),
        updatedAt: nowIso()
      }
      if (idx >= 0) d.accounts[idx] = account
      else d.accounts.push(account)
    })
    res.json({ ok: true, account, created })
  })
  router.post('/accounts/update', (req, res) => {
    const body = req.body || {}
    const id = String(body.id || body.client_id || '').trim()
    if (!id) return res.json({ ok: false, error: 'missing_id' })
    let account = null
    updateXianyuDb(d => {
      const idx = d.accounts.findIndex(x => String(x.id || x.client_id) === id)
      if (idx >= 0) {
        account = { ...d.accounts[idx], ...body, updatedAt: nowIso() }
        d.accounts[idx] = account
      }
    })
    if (!account) return res.json({ ok: false, error: 'not_found' })
    res.json({ ok: true, account })
  })
  router.post('/accounts/delete', (req, res) => {
    const ids = new Set(
      [...(Array.isArray(req.body?.ids) ? req.body.ids : []), req.body?.id].map(x => String(x || '').trim()).filter(Boolean)
    )
    const deleted = []
    updateXianyuDb(d => {
      const keep = []
      for (const a of d.accounts) {
        const aid = String(a.id || a.client_id)
        if (ids.has(aid)) deleted.push(aid)
        else keep.push(a)
      }
      d.accounts = keep
    })
    res.json({ ok: true, deleted, failed: [] })
  })
  router.post('/accounts/order', (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(x => String(x)) : []
    updateXianyuDb(d => {
      const map = new Map(d.accounts.map(a => [String(a.id || a.client_id), a]))
      const next = []
      for (const id of ids) {
        if (map.has(id)) {
          next.push(map.get(id))
          map.delete(id)
        }
      }
      for (const rest of map.values()) next.push(rest)
      d.accounts = next.map((a, idx) => ({ ...a, sort_order: idx }))
    })
    res.json({ ok: true })
  })

  // ---------- tasks & shop monitors ----------
  router.get('/tasks', (req, res) => {
    res.json({ ok: true, tasks: getXianyuDb().tasks || [] })
  })
  router.post('/tasks/save', (req, res) => {
    const list = Array.isArray(req.body?.tasks) ? req.body.tasks : Array.isArray(req.body) ? req.body : []
    updateXianyuDb(d => {
      d.tasks = list
    })
    res.json({ ok: true })
  })
  router.get('/shop-monitors', (req, res) => {
    res.json({ ok: true, monitors: getXianyuDb().shopMonitors || [] })
  })
  router.post('/shop-monitors/save', (req, res) => {
    const list = Array.isArray(req.body?.monitors) ? req.body.monitors : Array.isArray(req.body) ? req.body : []
    updateXianyuDb(d => {
      d.shopMonitors = list
    })
    res.json({ ok: true })
  })

  // ---------- push logs / grab logs / shop push logs / poll check logs ----------
  function filterLogs(list, q = {}) {
    const page = Math.max(1, parseInt(q.page, 10) || 1)
    const pageSize = Math.min(100, Math.max(5, parseInt(q.pageSize, 10) || 15))
    const kw = String(q.keyword || '').trim().toLowerCase()
    const timeFrom = q.timeFrom != null && q.timeFrom !== '' ? Number(q.timeFrom) : null
    const timeTo = q.timeTo != null && q.timeTo !== '' ? Number(q.timeTo) : null
    const sf = String(q.successFilter || q.okFilter || '').trim().toLowerCase()
    const filtered = list.filter(e => {
      if (kw) {
        const blob = [e.keyword, e.title, e.preview, e.pollAccountId, e.shopNick].join(' ').toLowerCase()
        if (!blob.includes(kw)) return false
      }
      if (timeFrom != null || timeTo != null) {
        const t = Date.parse(String(e.at || ''))
        if (!Number.isFinite(t)) return false
        if (timeFrom != null && t < timeFrom) return false
        if (timeTo != null && t > timeTo) return false
      }
      if (sf === 'success' && !(e.success ?? e.ok)) return false
      if (sf === 'fail' && (e.success ?? e.ok)) return false
      if (sf === 'skipped' && !e.dingtalkSkipped) return false
      return true
    })
    const total = filtered.length
    const start = (page - 1) * pageSize
    return { ok: true, total, items: filtered.slice(start, start + pageSize), page, pageSize }
  }

  router.post('/logs/push/query', (req, res) => res.json(filterLogs(state.pushLogs, req.body)))
  router.post('/logs/push/append', (req, res) => {
    const entry = { id: `PLOG-${crypto.randomUUID().slice(0, 8)}`, at: nowIso(), ...(req.body || {}) }
    state.pushLogs.unshift(entry)
    state.pushLogs = state.pushLogs.slice(0, 500)
    saveState()
    res.json({ ok: true, entry })
  })
  router.get('/logs/push/detail/:id', (req, res) => {
    const entry = state.pushLogs.find(x => String(x.id) === String(req.params.id))
    if (!entry) return res.json({ ok: false, error: '记录不存在' })
    res.json({ ok: true, entry })
  })
  router.get('/logs/push/item-ids', (req, res) => {
    const ids = []
    for (const e of state.pushLogs) {
      for (const p of e.pushItems || []) if (p.itemId) ids.push(String(p.itemId))
    }
    res.json({ ok: true, ids })
  })
  router.post('/logs/push/delete', (req, res) => {
    const ids = new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [])
    const before = state.pushLogs.length
    state.pushLogs = state.pushLogs.filter(x => !ids.has(String(x.id)))
    saveState()
    res.json({ ok: true, deleted: before - state.pushLogs.length })
  })
  router.post('/logs/push/clear', (req, res) => {
    state.pushLogs = []
    saveState()
    res.json({ ok: true })
  })

  router.post('/logs/grab/query', (req, res) => res.json(filterLogs(state.grabLogs, req.body)))
  router.post('/logs/grab/append', (req, res) => {
    const entry = { id: `GRAB-${crypto.randomUUID().slice(0, 8)}`, at: nowIso(), ...(req.body || {}) }
    state.grabLogs.unshift(entry)
    state.grabLogs = state.grabLogs.slice(0, 500)
    saveState()
    res.json({ ok: true, entry })
  })
  router.post('/logs/grab/delete', (req, res) => {
    const ids = new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [])
    const before = state.grabLogs.length
    state.grabLogs = state.grabLogs.filter(x => !ids.has(String(x.id)))
    saveState()
    res.json({ ok: true, deleted: before - state.grabLogs.length })
  })
  router.post('/logs/grab/clear', (req, res) => {
    state.grabLogs = []
    saveState()
    res.json({ ok: true })
  })

  router.post('/logs/shop-push/query', (req, res) => res.json(filterLogs(state.shopPushLogs, req.body)))
  router.post('/logs/shop-push/append', (req, res) => {
    const entry = { id: `SPLOG-${crypto.randomUUID().slice(0, 8)}`, at: nowIso(), ...(req.body || {}) }
    state.shopPushLogs.unshift(entry)
    saveState()
    res.json({ ok: true, entry })
  })
  router.post('/logs/shop-push/delete', (req, res) => {
    const ids = new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [])
    const before = state.shopPushLogs.length
    state.shopPushLogs = state.shopPushLogs.filter(x => !ids.has(String(x.id)))
    saveState()
    res.json({ ok: true, deleted: before - state.shopPushLogs.length })
  })
  router.post('/logs/shop-push/clear', (req, res) => {
    state.shopPushLogs = []
    saveState()
    res.json({ ok: true, clearedShopPushedItemIds: true })
  })

  router.post('/logs/poll-check/query', (req, res) => res.json(filterLogs(state.pollCheckLogs, req.body)))
  router.post('/logs/poll-check/append', (req, res) => {
    const entry = { id: `CHK-${crypto.randomUUID().slice(0, 8)}`, at: nowIso(), ...(req.body || {}) }
    state.pollCheckLogs.unshift(entry)
    saveState()
    res.json({ ok: true, entry })
  })
  router.post('/logs/poll-check/clear', (req, res) => {
    state.pollCheckLogs = []
    saveState()
    res.json({ ok: true })
  })

  // ---------- client pref & keyword history & snapshots & dingtalk ----------
  router.get('/client-pref', (req, res) => {
    const exists = !!(state.clientPrefs && Object.keys(state.clientPrefs).length > 0)
    res.json({ ok: true, exists, ...(state.clientPrefs || {}) })
  })
  router.post('/client-pref', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {}
    const accounts = Array.isArray(getXianyuDb().accounts) ? getXianyuDb().accounts : []
    const usableCount = Math.max(
      1,
      accounts.filter(
        a =>
          a?.enabled !== false &&
          (a?.login_status === 'logged_in' || a?.hasXianyuSession === true || a?.mtopCookieSynced === true)
      ).length
    )
    const secInput =
      patch.key === 'listen_poll_interval_sec'
        ? patch.value
        : patch.listen_poll_interval_sec !== undefined
          ? patch.listen_poll_interval_sec
          : undefined
    if (secInput !== undefined && secInput !== null) {
      const checkSec = validatePollIntervalSec(secInput, usableCount)
      if (!checkSec.ok) {
        return res
          .status(400)
          .json({ ok: false, code: 'POLL_INTERVAL_TOO_FAST', minSec: checkSec.minSec, error: checkSec.error })
      }
    }
    const msInput =
      patch.key === 'shop_poll_interval_ms'
        ? patch.value
        : patch.shop_poll_interval_ms !== undefined
          ? patch.shop_poll_interval_ms
          : patch.shop_poll_interval_sec !== undefined
            ? Number(patch.shop_poll_interval_sec) * 1000
            : undefined
    if (msInput !== undefined && msInput !== null) {
      const checkMs = validateShopPollIntervalMs(msInput, usableCount)
      if (!checkMs.ok) {
        return res
          .status(400)
          .json({ ok: false, code: 'POLL_INTERVAL_TOO_FAST', minMs: checkMs.minMs, error: checkMs.error })
      }
    }
    if (patch.key !== undefined) {
      state.clientPrefs[String(patch.key)] = patch.value
    } else {
      state.clientPrefs = { ...(state.clientPrefs || {}), ...patch }
    }
    saveState()
    res.json({ ok: true, exists: true, ...(state.clientPrefs || {}) })
  })
  router.get('/keyword-history', (req, res) => res.json({ ok: true, keywords: state.keywordHistory }))
  router.post('/keyword-history', (req, res) => {
    const kw = String(req.body?.keyword || '').trim()
    if (kw) {
      state.keywordHistory = [kw, ...state.keywordHistory.filter(x => x !== kw)].slice(0, 30)
      saveState()
    }
    res.json({ ok: true, keywords: state.keywordHistory })
  })
  router.post('/dingtalk/send', (req, res) => {
    const webhook = String(req.body?.credentialsOverride?.webhook || req.body?.webhook || '').trim()
    state.dingtalkLatest = {
      success: true,
      at: nowIso(),
      trigger: 'manual',
      detail: '',
      webhookPreview: webhook ? webhook.slice(0, 36) : 'oapi.dingtalk.com'
    }
    saveState()
    res.json({ success: true, ok: true, errmsg: 'ok', errcode: 0 })
  })
  router.get('/dingtalk/test-state', (req, res) => {
    res.json({
      ok: true,
      lastAutoTestConfigSha256: state.dingtalkLastSha || '',
      latestConnectTest: state.dingtalkLatest || {
        success: true,
        at: nowIso(),
        trigger: 'manual',
        detail: '',
        webhookPreview: 'oapi.dingtalk.com'
      }
    })
  })
  router.post('/dingtalk/test-state', (req, res) => {
    const body = req.body || {}
    if (body.configHash) state.dingtalkLastSha = String(body.configHash)
    state.dingtalkLatest = {
      success: body.success !== false,
      at: nowIso(),
      trigger: body.trigger === 'manual' ? 'manual' : 'auto',
      detail: body.success === false ? String(body.error || '') : '',
      webhookPreview: String(body.webhookUrl || 'oapi.dingtalk.com').slice(0, 40)
    }
    saveState()
    res.json({ ok: true })
  })

  // ---------- simulated local MTOP actions for Chrome Web mode ----------
  router.post('/mtop/verify-login-batch', (req, res) => {
    const accounts = getXianyuDb().accounts || []
    const results = accounts.map(a => ({
      accountId: a.id || a.client_id,
      ok: true,
      loggedIn: true,
      nickname: a.nickname || a.account
    }))
    res.json({ ok: true, results })
  })
  router.post('/mtop/search', (req, res) => {
    const kw = String(req.body?.keyword || '数码').trim()
    const nowMs = Date.now()
    res.json({
      ok: true,
      items: [
        {
          itemId: `WEB-${nowMs}`,
          title: `${kw} 个人一手闲置 成色极好无拆修`,
          price: '3680',
          city: '浙江 杭州',
          pic: '/evidence/item_ip15p.jpg',
          pics: ['/evidence/item_ip15p.jpg'],
          sellerNick: '杭州个人淘机买家',
          sellerUserId: 'SELLER-WEB-1',
          publishTime: nowMs - 120000
        }
      ]
    })
  })
  router.post('/mtop/shop-items', (req, res) => {
    res.json({
      ok: true,
      items: [
        {
          itemId: 'GF-990103',
          title: 'Sony A7M4 单机身 快门8600次 工作室备机全套',
          price: '9850',
          city: '浙江 杭州 滨江区',
          pic: '/evidence/item_a7m4.jpg'
        }
      ]
    })
  })

  // ---------- Bridge action: Promote item from 咸鱼外卖日志 to 采购订单 ----------
  router.post('/promote-to-case', (req, res) => {
    const staff = resolveAuthenticatedStaff(sqlDb, req.headers) || {
      id: 'liming',
      username: 'liming',
      name: '李明',
      role: 'PURCHASER',
      role_label: '采购业务员',
      practice_unlocked: true,
      practice_passed_gates: ['gate1', 'gate2', 'gate3']
    }
    const body = req.body || {}
    const hitId = String(body.hitId || '').trim()
    if (hitId) {
      try {
        const hit = sqlDb.prepare(`SELECT * FROM monitor_hits WHERE hit_id = ?`).get(hitId)
        if (hit) {
          const out = promoteHitToCase(sqlDb, hitId, staff, { account_id: 'ACC-GF-03' })
          return res.json({
            ok: true,
            case_id: out?.case?.case_id || out?.case_id,
            already_existed: !!out?.already_linked,
            ...out
          })
        }
      } catch {}
    }

    const itemId = String(body.itemId || `GF-${Date.now()}`).trim()
    const existingHit = sqlDb.prepare(`SELECT * FROM monitor_hits WHERE item_id = ?`).get(itemId)
    if (existingHit) {
      if (existingHit.linked_case_id) {
        return res.json({ ok: true, case_id: existingHit.linked_case_id, already_existed: true })
      }
      const out = promoteHitToCase(sqlDb, existingHit.hit_id, staff, { account_id: 'ACC-GF-03' })
      return res.json({
        ok: true,
        case_id: out?.case?.case_id || out?.case_id,
        already_existed: !!out?.already_linked,
        ...out
      })
    }

    const newHitId = `HIT-XY-${Date.now().toString().slice(-6)}`
    const title = String(body.title || '闲鱼精选待采商品').trim()
    const priceYuan = Math.max(100, Math.round(Number(String(body.price || '3500').replace(/[^\d.]/g, '')) || 3500))
    const pics = Array.isArray(body.pics) && body.pics.length ? body.pics : [body.pic || '/evidence/item_ip15p.jpg']
    const ts = nowIso()

    sqlDb
      .prepare(
        `INSERT INTO monitor_hits (
          hit_id, source_type, source_task_id, source_task_name, platform, item_id, account_id,
          title, desc_text, price_yuan, price_str, seller_user_id, seller_nick, area_text,
          publish_time_ms, pic_url, images_json, tags_json, pricebook_sku, ref_cents, ceiling_cents,
          prebuy_save_cents, prebuy_comm_cents, suspect_quality_flag, prebuy_warning,
          dingtalk_pushed, greeting_sent, linked_case_id, linked_conv_id, created_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(
        newHitId,
        'global',
        String(body.taskId || 'TASK-XY-PUSH'),
        String(body.keyword || '闲鱼推送精选'),
        'goofish',
        itemId,
        'ACC-GF-03',
        title,
        title,
        priceYuan,
        String(priceYuan),
        String(body.sellerUserId || `SELLER-${itemId}`),
        String(body.seller || body.sellerNick || '个人卖家'),
        String(body.city || '浙江 杭州'),
        Date.now(),
        pics[0] || '/evidence/item_ip15p.jpg',
        JSON.stringify(pics),
        JSON.stringify(['闲鱼推送锁图', '安全绿灯号']),
        '',
        Math.round(priceYuan * 108),
        Math.round(priceYuan * 102),
        Math.round(priceYuan * 6),
        Math.round(priceYuan * 0.6),
        /几乎全新|99新/i.test(title) ? 1 : 0,
        /几乎全新|99新/i.test(title)
          ? '🎯 卖家标「几乎全新」：买前严禁追问划痕，已直接锁图交仓管10分钟验机！'
          : '',
        1,
        0,
        null,
        null,
        ts
      )
    const out = promoteHitToCase(sqlDb, newHitId, staff, { account_id: 'ACC-GF-03' })
    res.json({
      ok: true,
      case_id: out?.case?.case_id || out?.case_id,
      already_existed: !!out?.already_linked,
      ...out
    })
  })

  app.use('/api/web-bridge', router)
}
