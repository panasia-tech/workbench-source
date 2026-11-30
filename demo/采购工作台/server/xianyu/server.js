import express from 'express'
import cors from 'cors'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Server as SocketServer } from 'socket.io'
import {
  getDb,
  update,
  persist,
  nextId,
  nowIso,
  seedXianyuStoreFromProcurementDb
} from './store.js'
import { appendRoundLogs, queryRoundLogs, roundLogPolicy } from './round-logs.js'
import { clientUpdateManifest, resolveUpdateFile, UPDATE_FILE_PATH } from './client-update.js'
import { resolveErpStaff, ERP_AUTH_REQUIRED, bindLocalDb } from './erp-auth.js'
import {
  getMinSafePollSec,
  validatePollIntervalSec,
  validateShopPollIntervalMs
} from '../../shared/poll-guardrail.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_SIGN_SECRET = process.env.APP_SIGN_SECRET || 'Rm8vXq2YwLcNzKgTeHsUdPb'
const VERIFY_SIGN = process.env.VERIFY_SIGN === '1'
const AUTH_TOKEN = process.env.AUTH_TOKEN || ''
const DEFAULT_PORT = Number(process.env.PORT || 8787)

export function mountXianyuRoutes(app, io, options = {}) {
  let AREAS_FILE =
    options.areasFile ||
    process.env.AREAS_FILE ||
    path.join(__dirname, '..', '..', 'electron', 'lib', 'xy_sxjk', 'areas.json')
  let serverPort = Number(options.port || DEFAULT_PORT)

  if (options.sqlDb) {
    bindLocalDb(options.sqlDb)
    seedXianyuStoreFromProcurementDb(options.sqlDb)
  }

  function ok(data = null, msg = 'ok') {
    return { code: 200, msg, data }
  }
  function fail(code, msg, data = null) {
    return { code, msg, data }
  }
  function str(v, max = 4096) {
    return String(v ?? '').trim().slice(0, max)
  }
  function num(v, fallback = 0) {
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback
  }
  function htmlEscape(v) {
    return String(v ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
  }
  function page(title, body) {
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${htmlEscape(title)}</title><style>
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f5f5f5;margin:0;padding:24px;color:#222}
.card{max-width:640px;margin:0 auto;background:#fff;border-radius:12px;padding:20px;box-shadow:0 4px 18px rgba(0,0,0,.08)}
h1{font-size:20px;margin:0 0 12px}.muted{color:#888;font-size:13px}.btn{display:inline-block;margin:8px 8px 0 0;padding:10px 16px;border-radius:8px;background:#f0a020;color:#fff;text-decoration:none}
pre{white-space:pre-wrap;word-break:break-all;background:#fafafa;padding:10px;border-radius:8px;font-size:12px}
</style></head><body><div class="card">${body}</div></body></html>`
  }

  // ---------- signature / auth (scoped only to /app, /internal, /health, /download) ----------
  const xianyuRouter = express.Router()
  xianyuRouter.use(cors({ origin: true, credentials: true }))
  xianyuRouter.use(express.json({ limit: '20mb' }))
  xianyuRouter.use(express.urlencoded({ extended: true, limit: '2mb' }))

  xianyuRouter.use((req, res, next) => {
    if (req.method === 'OPTIONS') return next()
    if (req.path.startsWith('/internal/') || req.path === '/health') return next()
    if (req.method === 'GET' && req.path === '/app/xy-sxjk/strongChatBridge') return next()
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      (req.path === UPDATE_FILE_PATH || req.path === '/download')
    ) {
      return next()
    }
    if (VERIFY_SIGN) {
      const ts = String(req.headers['x-app-req-ts'] || '')
      const sign = String(req.headers['x-app-req-sign'] || '')
      const pathname = req.path
      const expected = crypto
        .createHash('md5')
        .update(`APP|${req.method.toUpperCase()}|${pathname}|${ts}|${APP_SIGN_SECRET}`)
        .digest('hex')
      if (!ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300 || sign.toLowerCase() !== expected) {
        return res.status(401).json(fail(401, '请求签名无效'))
      }
    }
    if (AUTH_TOKEN) {
      const auth = String(req.headers.authorization || '')
      if (auth !== `Bearer ${AUTH_TOKEN}`) return res.status(401).json(fail(401, '未授权'))
    }
    next()
  })

  const ERP_LOGIN_FREE = new Set(['/app/xy-sxjk/clientUpdate/manifest'])
  xianyuRouter.use(async (req, res, next) => {
    if (req.method === 'OPTIONS' || !req.path.startsWith('/app/')) return next()
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      (req.path === UPDATE_FILE_PATH || req.path === '/app/xy-sxjk/strongChatBridge')
    ) {
      return next()
    }
    const token = str(req.headers['x-erp-token'], 2000)
    req.erpStaff = token ? await resolveErpStaff(token) : null
    if (ERP_AUTH_REQUIRED && !req.erpStaff && !ERP_LOGIN_FREE.has(req.path)) {
      return res
        .status(401)
        .json(fail(401, token ? '登录态已过期，请重新登录' : '请先登录员工账号', { erpLoginRequired: true }))
    }
    next()
  })

  function findById(list, id) {
    const key = str(id, 200)
    return list.find(item => str(item.id ?? item.client_id, 200) === key || str(item.client_id, 200) === key)
  }
  function upsertById(list, item) {
    const id = str(item.id ?? item.client_id, 200)
    if (!id) return null
    const idx = list.findIndex(x => str(x.id ?? x.client_id, 200) === id)
    const merged = { ...(idx >= 0 ? list[idx] : {}), ...item, id, client_id: str(item.client_id || id, 200) }
    if (idx >= 0) list[idx] = merged
    else list.push(merged)
    return merged
  }
  function paginate(list, query) {
    const pageNo = Math.max(1, num(query.page, 1))
    const pageSize = Math.min(500, Math.max(1, num(query.pageSize, 20)))
    const start = (pageNo - 1) * pageSize
    return { list: list.slice(start, start + pageSize), total: list.length, page: pageNo, pageSize }
  }

  function devicePayload() {
    const user = {
      id: 1,
      status: '1',
      expires_time: '2029-12-31 23:59:59',
      isExpired: false,
      isDisabled: false,
      ban_reason: null
    }
    return {
      registered: true,
      hasVip: true,
      token: AUTH_TOKEN || 'panasia-enterprise-token',
      userInfo: { ...user },
      user: { ...user }
    }
  }

  xianyuRouter.post('/app/user/checkDeviceCode', (req, res) => {
    const code = str(req.body?.device_code, 64).toUpperCase()
    update(d => {
      if (code) {
        d.devices[code] = {
          ...(d.devices[code] || {}),
          deviceCode: code,
          appVersion: str(req.body?.app_version, 64),
          lastCheckAt: nowIso()
        }
      }
    })
    res.json(ok(devicePayload()))
  })
  xianyuRouter.post('/app/user/registerDevice', (req, res) => {
    const code = str(req.body?.device_code, 64).toUpperCase()
    update(d => {
      if (code) {
        d.devices[code] = { ...(d.devices[code] || {}), deviceCode: code, registered: true, registeredAt: nowIso() }
      }
    })
    res.json(ok({ registered: true }))
  })
  xianyuRouter.post('/app/user/reportDeviceInfo', (req, res) => {
    const code = str(req.body?.device_code, 64).toUpperCase()
    update(d => {
      if (code) {
        d.devices[code] = {
          ...(d.devices[code] || {}),
          deviceCode: code,
          deviceInfo: req.body?.device_info || {},
          reportedAt: nowIso()
        }
      }
    })
    res.json(ok(null))
  })

  // ---------- accounts ----------
  xianyuRouter.get('/app/xy-sxjk/pcAccounts/list', (req, res) => {
    res.json(ok({ items: getDb().accounts, total: getDb().accounts.length }))
  })
  xianyuRouter.post('/app/xy-sxjk/pcAccounts/upsert', (req, res) => {
    const item = req.body || {}
    if (!str(item.id ?? item.client_id, 200)) return res.json(fail(400, '缺少账号 id'))
    update(d => upsertById(d.accounts, item))
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcAccounts/remove', (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(x => str(x, 200)).filter(Boolean) : []
    const single = str(req.body?.id, 200)
    if (single) ids.push(single)
    const set = new Set(ids)
    let deleted = 0
    update(d => {
      const before = d.accounts.length
      d.accounts = d.accounts.filter(x => !set.has(str(x.id ?? x.client_id, 200)))
      deleted = before - d.accounts.length
      if (set.size) {
        for (const [k, ids2] of Object.entries(d.shopSnapshots)) {
          if (!Array.isArray(ids2)) delete d.shopSnapshots[k]
        }
      }
    })
    res.json(ok({ deleted }))
  })
  xianyuRouter.post('/app/xy-sxjk/pcAccounts/bulkImport', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : []
    let created = 0,
      updated = 0
    update(d => {
      for (const item of items) {
        if (!str(item?.id ?? item?.client_id, 200)) continue
        const existed = !!findById(d.accounts, item.id ?? item.client_id)
        upsertById(d.accounts, item)
        existed ? updated++ : created++
      }
    })
    res.json(ok({ created, updated }))
  })
  xianyuRouter.post('/app/xy-sxjk/pcAccounts/syncCookies', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : []
    let updated = 0
    update(d => {
      for (const item of items) {
        const id = str(item?.client_id ?? item?.id, 200)
        if (!id) continue
        let acc = findById(d.accounts, id)
        if (!acc) {
          acc = {
            id,
            client_id: id,
            account: str(item.account, 120),
            nickname: str(item.nickname, 120),
            avatar: str(item.avatar, 512),
            enabled: true,
            sort_order: d.accounts.length
          }
          d.accounts.push(acc)
        }
        if (item.mtop_cookie) acc.mtop_cookie = str(item.mtop_cookie, 20000)
        if (item.login_status) acc.login_status = str(item.login_status, 32)
        if (item.nickname) acc.nickname = str(item.nickname, 120)
        if (item.avatar) acc.avatar = str(item.avatar, 512)
        if (item.goofishImRealtimeOk != null) acc.goofishImRealtimeOk = item.goofishImRealtimeOk === true
        acc.synced_at = str(item.synced_at, 64) || nowIso()
        acc.updatedAt = nowIso()
        updated++
      }
    })
    res.json(ok({ data: { updated }, updated }))
  })

  // ---------- listen tasks ----------
  const TASK_STATUS_KEYS = new Set([
    'last_run_at',
    'lastRunAt',
    'last_poll_error',
    'last_poll_error_at',
    'updated_at',
    'created_at',
    'enabled'
  ])
  function taskConfigChanged(prev, next) {
    if (!prev) return false
    return Object.keys(next).some(k => !TASK_STATUS_KEYS.has(k) && JSON.stringify(prev[k]) !== JSON.stringify(next[k]))
  }
  function clearTaskPollError(item) {
    item.last_poll_error = ''
    item.last_poll_error_at = ''
  }
  xianyuRouter.get('/app/xy-sxjk/pcListenTasks/list', (req, res) => {
    res.json(ok({ items: getDb().tasks, total: getDb().tasks.length }))
  })
  xianyuRouter.post('/app/xy-sxjk/pcListenTasks/upsert', (req, res) => {
    const item = req.body || {}
    if (!str(item.id, 200)) return res.json(fail(400, '无效任务'))
    const db = getDb()
    const usableCount = Math.max(
      1,
      (Array.isArray(db.accounts) ? db.accounts : []).filter(
        a =>
          a?.enabled !== false &&
          (a?.login_status === 'logged_in' || a?.hasXianyuSession === true || a?.mtopCookieSynced === true)
      ).length
    )
    const boundIds = Array.isArray(item.xianyu_listen_account_ids) ? item.xianyu_listen_account_ids.filter(Boolean) : []
    const effectiveCount = boundIds.length > 0 ? Math.min(boundIds.length, usableCount) : usableCount
    if (item.account_poll_interval_sec !== undefined && item.account_poll_interval_sec !== null) {
      const checkSec = validatePollIntervalSec(item.account_poll_interval_sec, effectiveCount)
      if (!checkSec.ok) {
        return res.json(fail(400, checkSec.error, { bizCode: 'POLL_INTERVAL_TOO_FAST', minSec: checkSec.minSec }))
      }
    }
    update(d => {
      const prev = findById(d.tasks, item.id)
      const now = nowIso()
      const next = { ...item, created_at: item.created_at || prev?.created_at || now, updated_at: now }
      if (taskConfigChanged(prev, item)) clearTaskPollError(next)
      upsertById(d.tasks, next)
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcListenTasks/remove', (req, res) => {
    const id = str(req.body?.id, 200)
    if (!id) return res.json(fail(400, '无效任务'))
    update(d => {
      d.tasks = d.tasks.filter(x => str(x.id, 200) !== id)
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcListenTasks/setEnabled', (req, res) => {
    const id = str(req.body?.id, 200)
    if (!id) return res.json(fail(400, '无效任务', { bizCode: 'INVALID_TASK' }))
    let found = false
    update(d => {
      const item = findById(d.tasks, id)
      if (item) {
        item.enabled = req.body?.enabled === true
        if (item.enabled) clearTaskPollError(item)
        item.updated_at = nowIso()
        found = true
      }
    })
    if (!found) return res.json(fail(404, '任务不存在', { bizCode: 'TASK_NOT_FOUND' }))
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcListenTasks/bulkImport', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : []
    let created = 0,
      updated = 0
    update(d => {
      for (const item of items) {
        if (!str(item?.id, 200)) continue
        const existed = !!findById(d.tasks, item.id)
        upsertById(d.tasks, item)
        existed ? updated++ : created++
      }
    })
    res.json(ok({ created, updated }))
  })

  // ---------- shop monitors ----------
  xianyuRouter.get('/app/xy-sxjk/pcShopMonitors/list', (req, res) => {
    res.json(ok({ items: getDb().shopMonitors, total: getDb().shopMonitors.length }))
  })
  xianyuRouter.post('/app/xy-sxjk/pcShopMonitors/upsert', (req, res) => {
    const item = req.body || {}
    if (!str(item.id, 200)) return res.json(fail(400, '无效监听'))
    if (!str(item.seller_user_id, 100)) return res.json(fail(400, '缺少卖家标识'))
    const db = getDb()
    const usableCount = Math.max(
      1,
      (Array.isArray(db.accounts) ? db.accounts : []).filter(
        a =>
          a?.enabled !== false &&
          (a?.login_status === 'logged_in' || a?.hasXianyuSession === true || a?.mtopCookieSynced === true)
      ).length
    )
    const boundIds = Array.isArray(item.xianyu_listen_account_ids) ? item.xianyu_listen_account_ids.filter(Boolean) : []
    const effectiveCount = boundIds.length > 0 ? Math.min(boundIds.length, usableCount) : usableCount
    if (item.poll_interval_ms !== undefined && item.poll_interval_ms !== null) {
      const checkMs = validateShopPollIntervalMs(item.poll_interval_ms, effectiveCount)
      if (!checkMs.ok) {
        return res.json(fail(400, checkMs.error, { bizCode: 'POLL_INTERVAL_TOO_FAST', minMs: checkMs.minMs }))
      }
    }
    update(d => {
      const prev = findById(d.shopMonitors, item.id)
      const now = nowIso()
      upsertById(d.shopMonitors, { ...item, created_at: item.created_at || prev?.created_at || now, updated_at: now })
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/clientUpdate/manifest', (req, res) => {
    const base = str(process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`, 300).replace(/\/+$/, '')
    res.json(ok(clientUpdateManifest(req.body || {}, base)))
  })
  xianyuRouter.get('/download', (req, res) => {
    const base = str(process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`, 300).replace(/\/+$/, '')
    const url = clientUpdateManifest({}, base).fullUrl
    if (!url) return res.status(404).type('text/plain; charset=utf-8').send('暂时没有可下载的安装包')
    res.redirect(302, url)
  })
  xianyuRouter.get(UPDATE_FILE_PATH, (req, res) => {
    const file = resolveUpdateFile(req.query || {})
    if (!file) return res.status(403).json(fail(403, '下载链接无效或已过期'))
    res.download(file)
  })

  xianyuRouter.post('/app/xy-sxjk/clientRoundLogs/report', (req, res) => {
    const added = appendRoundLogs(req.body || {}, {
      ip: str(req.headers['x-real-ip'] || req.ip, 64),
      staff: req.erpStaff?.name || ''
    })
    res.json(ok({ ...roundLogPolicy(), added }))
  })
  xianyuRouter.get('/app/xy-sxjk/clientRoundLogs/list', (req, res) => {
    res.json(ok(queryRoundLogs(req.query || {})))
  })
  xianyuRouter.post('/app/xy-sxjk/pcShopMonitors/remove', (req, res) => {
    const id = str(req.body?.id, 200)
    if (!id) return res.json(fail(400, '无效监听'))
    update(d => {
      d.shopMonitors = d.shopMonitors.filter(x => str(x.id, 200) !== id)
      delete d.shopSnapshots[id]
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcShopMonitors/setEnabled', (req, res) => {
    const id = str(req.body?.id, 200)
    if (!id) return res.json(fail(400, '无效监听', { bizCode: 'INVALID_MONITOR' }))
    let found = false
    update(d => {
      const item = findById(d.shopMonitors, id)
      if (item) {
        item.enabled = req.body?.enabled === true
        item.updated_at = nowIso()
        found = true
      }
    })
    if (!found) return res.json(fail(404, '监听不存在', { bizCode: 'MONITOR_NOT_FOUND' }))
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/pcShopMonitors/removeListingSnapshotItems', (req, res) => {
    const id = str(req.body?.id, 200)
    const itemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds.map(x => str(x, 200)).filter(Boolean) : []
    if (!id || !itemIds.length) return res.json(fail(400, '参数无效'))
    let removed = 0
    update(d => {
      const current = Array.isArray(d.shopSnapshots[id]) ? d.shopSnapshots[id] : []
      const set = new Set(itemIds)
      const next = current.filter(x => !set.has(str(x, 200)))
      removed = current.length - next.length
      d.shopSnapshots[id] = next
    })
    res.json(ok({ removed, savedAt: nowIso() }))
  })

  // ---------- config / nav / notices / content ----------
  xianyuRouter.get('/app/xy-sxjk/config', (req, res) => res.json(ok(getDb().config)))
  xianyuRouter.post('/app/sxjk-nav-menu/queryList', (req, res) => res.json(ok(getDb().navMenus)))
  xianyuRouter.post('/app/sxjk-page-notice/queryMap', (req, res) => res.json(ok(getDb().pageNotices)))
  xianyuRouter.post('/app/notification/queryList', (req, res) => {
    const items = getDb().notifications
    const filtered = items.length
      ? items
      : [
          {
            id: 'welcome',
            type: 'system',
            icon: '👋',
            title: '欢迎使用咸鱼外卖助手',
            description: '全量前后端已连接。账号、监听任务、店铺监听、采购订单等数据实时同步保存在本地工作台。',
            create_time: nowIso(),
            time: '刚刚'
          }
        ]
    const p = paginate(filtered, req.body || {})
    res.json(ok({ items: p.list, total: p.total }))
  })
  xianyuRouter.post('/app/operation-info/queryList', (req, res) => {
    const items = getDb().operationInfo.length
      ? getDb().operationInfo
      : [
          {
            id: 'usage',
            title: '使用方法',
            content_type: 'text',
            operation_content:
              '<p>先在「账号管理」查看可用闲鱼号与 5% 退款红线，然后在「全域监听」或「店铺监听」设定关键词与价格上限。</p><p>推送记录可在「日志记录」查看，并一键点「转采购单」进入 4 步极速采购闭环。</p>',
            embed_tabs: []
          }
        ]
    const p = paginate(items, req.body || {})
    res.json(ok({ items: p.list, total: p.total }))
  })

  // ---------- dingtalk ----------
  xianyuRouter.get('/app/xy-sxjk/dingtalkSettings', (req, res) =>
    res.json(ok({ dingtalkRobots: getDb().dingtalkRobots }))
  )
  xianyuRouter.post('/app/xy-sxjk/dingtalkSettings/replace', (req, res) => {
    const robots = Array.isArray(req.body?.dingtalkRobots) ? req.body.dingtalkRobots : []
    update(d => {
      d.dingtalkRobots = robots
        .map(r => ({ ...r, webhook: str(r.webhook, 2048), secret: str(r.secret, 512), name: str(r.name, 120) }))
        .filter(r => r.webhook)
    })
    res.json(ok({ dingtalkRobots: getDb().dingtalkRobots }))
  })

  // ---------- greetings ----------
  xianyuRouter.get('/app/xy-sxjk/globalGreeting', (req, res) => {
    const p = paginate(getDb().greetings, req.query || {})
    res.json(ok({ list: p.list, total: p.total }))
  })
  xianyuRouter.post('/app/xy-sxjk/globalGreeting/add', (req, res) => {
    const body = req.body || {}
    const item = {
      id: nextId('greetings', 'nextGreetingId'),
      greetingType: body.greetingType === 'image' ? 'image' : 'text',
      textContent: str(body.textContent, 4000),
      imageUrl: body.imageUrl ? str(body.imageUrl, 2048) : null,
      imageWidth: body.imageWidth ? Math.max(1, num(body.imageWidth, 1)) : null,
      imageHeight: body.imageHeight ? Math.max(1, num(body.imageHeight, 1)) : null,
      createdAt: nowIso()
    }
    update(d => {
      d.greetings.unshift(item)
    })
    res.json(ok(item))
  })
  xianyuRouter.post('/app/xy-sxjk/globalGreeting/update', (req, res) => {
    const id = num(req.body?.id, 0)
    if (!id) return res.json(fail(400, '缺少话术 id'))
    let found = false
    update(d => {
      const item = d.greetings.find(x => num(x.id) === id)
      if (item) {
        item.greetingType = req.body?.greetingType === 'image' ? 'image' : 'text'
        item.textContent = str(req.body?.textContent, 4000)
        item.imageUrl = req.body?.imageUrl ? str(req.body.imageUrl, 2048) : null
        item.imageWidth = req.body?.imageWidth ? Math.max(1, num(req.body.imageWidth, 1)) : null
        item.imageHeight = req.body?.imageHeight ? Math.max(1, num(req.body.imageHeight, 1)) : null
        item.updatedAt = nowIso()
        found = true
      }
    })
    res.json(found ? ok(null) : fail(404, '话术不存在'))
  })
  xianyuRouter.post('/app/xy-sxjk/globalGreeting/remove', (req, res) => {
    const ids = new Set()
    if (Array.isArray(req.body?.ids)) for (const id of req.body.ids) ids.add(num(id, 0))
    if (req.body?.id != null) ids.add(num(req.body.id, 0))
    update(d => {
      d.greetings = d.greetings.filter(x => !ids.has(num(x.id)))
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/greetingPrefetchSellerReportBatch', (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : []
    update(d => {
      for (const row of rows) {
        const key = str(row.sellerKey, 256)
        if (!key) continue
        d.sellerReports[key] = {
          sellerKey: key,
          peerUserId: str(row.peerUserId, 64) || str(d.sellerReports[key]?.peerUserId, 64),
          nick: str(row.nick, 120),
          avatar: str(row.avatar, 512),
          updatedAt: nowIso()
        }
      }
    })
    res.json(ok(null))
  })

  // ---------- global keywords ----------
  xianyuRouter.get('/app/xy-sxjk/globalKeywords', (req, res) => {
    const c = getDb().config
    res.json(
      ok({
        sxjkGlobalMatchSub: c.sxjkGlobalMatchSub || '',
        sxjkGlobalExcludeKeywords: c.sxjkGlobalExcludeKeywords || ''
      })
    )
  })

  // ---------- seller blacklist ----------
  xianyuRouter.get('/app/xy-sxjk/sellerBlacklist', (req, res) => {
    const p = paginate(getDb().sellerBlacklist, req.query || {})
    res.json(ok({ list: p.list, total: p.total }))
  })
  xianyuRouter.get('/app/xy-sxjk/sellerBlacklist/sellerKeys', (req, res) => {
    const list = getDb().sellerBlacklist
    res.json(
      ok({
        sellerKeys: list.map(x => str(x.userId, 256)).filter(Boolean),
        sellerKeyRows: list.map(x => ({ sellerKey: str(x.userId, 256), nick: str(x.nick, 120) })).filter(x => x.sellerKey)
      })
    )
  })
  xianyuRouter.post('/app/xy-sxjk/sellerBlacklist/replace', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : []
    update(d => {
      d.sellerBlacklist = items
        .map(x => ({
          userId: str(x.userId, 256),
          plainUserId: str(x.plainUserId, 64),
          nick: str(x.nick, 120),
          avatar: str(x.avatar, 512),
          addedAt: str(x.addedAt, 64) || nowIso()
        }))
        .filter(x => x.userId)
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/sellerBlacklist/add', (req, res) => {
    const userId = str(req.body?.userId, 256)
    if (!userId) return res.json(fail(400, '缺少卖家编号'))
    update(d => {
      const idx = d.sellerBlacklist.findIndex(x => str(x.userId, 256) === userId)
      const item = {
        userId,
        plainUserId: str(req.body?.plainUserId, 64),
        nick: str(req.body?.nick, 120),
        avatar: str(req.body?.avatar, 512),
        addedAt: nowIso()
      }
      if (idx >= 0) d.sellerBlacklist[idx] = { ...d.sellerBlacklist[idx], ...item }
      else d.sellerBlacklist.unshift(item)
    })
    res.json(ok(null))
  })
  xianyuRouter.post('/app/xy-sxjk/sellerBlacklist/remove', (req, res) => {
    const ids = new Set((Array.isArray(req.body?.userIds) ? req.body.userIds : []).map(x => str(x, 256)))
    update(d => {
      d.sellerBlacklist = d.sellerBlacklist.filter(x => !ids.has(str(x.userId, 256)))
    })
    res.json(ok(null))
  })

  // ---------- generate keywords ----------
  xianyuRouter.post('/app/xy-sxjk/generateMatchKeywords', (req, res) => {
    const base = str(req.body?.searchKeyword, 200)
    if (!base) return res.json(ok({ keywords: [] }))
    const style = str(req.body?.style, 20) || 'expand'
    const hint = str(req.body?.extraHint, 200)
    const map = {
      balanced: ['', ' 二手', ' 闲置'],
      strict: [''],
      expand: ['', ' 闲置', ' 二手', ' 转卖', ' 全新', ' 个人'],
      deal: [' 捡漏', ' 低价', ' 急出', ' 便宜']
    }
    const list = map[style] || map.expand
    const out = new Set()
    for (const suffix of list) out.add((base + suffix).trim())
    if (hint) {
      for (const part of hint.split(/[\s,，、|;；]+/)) if (part.trim()) out.add(`${base} ${part.trim()}`)
    }
    res.json(ok({ keywords: [...out].filter(Boolean).slice(0, 30) }))
  })

  // ---------- push notifications ----------
  xianyuRouter.post('/app/xy-sxjk/pushNotification/ack', (req, res) => {
    const id = num(req.body?.notification_id ?? req.body?.id, 0)
    if (id > 0) {
      update(d => {
        const item = d.pushNotifications.find(x => num(x.id) === id)
        if (item) {
          item.acked = true
          item.ackedAt = nowIso()
        }
      })
    }
    res.json(ok(null))
  })

  // ---------- policies / divisions ----------
  xianyuRouter.get('/app/xy-sxjk/deviceListenPolicy', (req, res) => {
    res.json(ok({ allowListenAccountMultiTasks: true, allowPollIntervalBelowGuide: true }))
  })
  xianyuRouter.get('/app/xy-sxjk/deviceTaskLimit', (req, res) => {
    res.json(
      ok({
        limited: false,
        maxEnabledTotal: null,
        policyExpiresAt: null,
        remark: '',
        enabledListenCount: getDb().tasks.filter(x => x.enabled === true).length,
        enabledShopCount: getDb().shopMonitors.filter(x => x.enabled === true).length,
        enabledTotal:
          getDb().tasks.filter(x => x.enabled === true).length +
          getDb().shopMonitors.filter(x => x.enabled === true).length,
        overLimit: false,
        isSystemDefault: false
      })
    )
  })
  xianyuRouter.get('/app/xy-sxjk/pollIntervalGuide', (req, res) => {
    res.json(
      ok({
        list: [
          { xianyuMode: 'account', listenAccountCount: 1, intervalSeconds: 30 },
          { xianyuMode: 'account', listenAccountCount: 2, intervalSeconds: 15 },
          { xianyuMode: 'account', listenAccountCount: 3, intervalSeconds: 10 },
          { xianyuMode: 'account', listenAccountCount: 4, intervalSeconds: 8 },
          { xianyuMode: 'account', listenAccountCount: 5, intervalSeconds: 6 },
          { xianyuMode: 'account', listenAccountCount: 6, intervalSeconds: 5 },
          { xianyuMode: 'account', listenAccountCount: 7, intervalSeconds: 4 },
          { xianyuMode: 'account', listenAccountCount: 10, intervalSeconds: 3 }
        ]
      })
    )
  })
  xianyuRouter.get('/app/xy-sxjk/imTestTarget', (req, res) => {
    res.json(
      ok({
        peerUserId: '2218300372708',
        itemId: '944053025524',
        remark: '兼容后端默认测试目标',
        imTestGuestEnabled: false,
        imTestAccountEnabled: true,
        imTestGuestDisabledReason: '暂未开放游客模式私聊测试',
        imTestAccountDisabledReason: ''
      })
    )
  })

  let divisionCache = null
  xianyuRouter.get('/app/xy-sxjk/divisionCascaderOptions', (req, res) => {
    if (!divisionCache) {
      try {
        const raw = JSON.parse(fs.readFileSync(AREAS_FILE, 'utf8'))
        const provinces = raw?.data?.result || raw?.result || []
        divisionCache = provinces.map(p => ({
          value: p.id,
          label: p.na,
          children: [
            { value: `p:${p.id}`, label: '全省' },
            ...(p.ch || []).map(c => ({
              value: c.id,
              label: c.na,
              children: [
                { value: `c:${c.id}`, label: `全${c.na}` },
                ...(c.ch || []).map(a => ({ value: a.id, label: a.na }))
              ]
            }))
          ]
        }))
      } catch (err) {
        console.warn('[division] 读取 areas.json 失败', err.message)
        divisionCache = []
      }
    }
    res.json(ok({ options: divisionCache }))
  })

  // ---------- activation ----------
  xianyuRouter.post('/app/activation/activate', (req, res) => res.json(ok({ activated: true })))
  xianyuRouter.post('/app/activation/queryActivationRecord', (req, res) => res.json(ok({ list: [], total: 0 })))

  // ---------- strong chat ----------
  xianyuRouter.post('/app/xy-sxjk/strongChatBridge/issue', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : []
    const base = process.env.PUBLIC_BASE_URL || `http://127.0.0.1:${serverPort}`
    const urls = {}
    for (const item of items) {
      const itemId = str(item.itemId, 100)
      if (!itemId) continue
      const sk = str(item.sellerKey, 256)
      const url = `${base}/app/xy-sxjk/strongChatBridge?uid=1&itemId=${encodeURIComponent(itemId)}&sk=${encodeURIComponent(sk)}`
      urls[itemId] = url
      update(d => {
        if (!sk) return
        const prev = d.sellerReports[sk] || {}
        const peer = /^\d{6,20}$/.test(str(item.peerUserId, 64))
          ? str(item.peerUserId, 64)
          : str(prev.peerUserId, 64)
        d.sellerReports[sk] = {
          ...prev,
          sellerKey: sk,
          peerUserId: peer,
          nick: str(item.nick, 120),
          avatar: str(item.avatar, 512),
          updatedAt: nowIso()
        }
      })
    }
    res.json(ok({ bridgeUrlsByItemId: urls }))
  })
  xianyuRouter.get('/app/xy-sxjk/strongChatBridge', (req, res) => {
    const itemId = str(req.query.itemId, 100)
    const sk = str(req.query.sk, 256)
    const report = getDb().sellerReports[sk] || {}
    const peer = str(report.peerUserId, 64)
    const pcUrl = peer
      ? `https://www.goofish.com/im?itemId=${encodeURIComponent(itemId)}&peerUserId=${encodeURIComponent(peer)}`
      : `https://www.goofish.com/item?id=${encodeURIComponent(itemId)}`
    const appUrl = peer
      ? `fleamarket://message_chat?itemId=${encodeURIComponent(itemId)}&peerUserId=${encodeURIComponent(peer)}`
      : `fleamarket://item?id=${encodeURIComponent(itemId)}`
    res.type('html').send(
      page(
        '强聊桥',
        `<h1>打开闲鱼聊天</h1>
         <p class="muted">商品：${htmlEscape(itemId)} · 卖家：${htmlEscape(report.nick || sk || '-')}</p>
         <a class="btn" href="${htmlEscape(appUrl)}">${peer ? '打开闲鱼 App 聊天' : '在闲鱼 App 打开商品'}</a>
         <a class="btn" href="${htmlEscape(pcUrl)}" target="_blank" rel="noreferrer">${peer ? '打开闲鱼网页聊天' : '在网页打开商品'}</a>`
      )
    )
  })

  // ---------- quick actions ----------
  function emitAll(event, payload) {
    io?.emit(event, payload)
  }
  function emitDevice(deviceCode, event, payload) {
    if (!io) return
    if (deviceCode) io.to(`device:${String(deviceCode).toUpperCase()}`).emit(event, payload)
    else io.emit(event, payload)
  }
  xianyuRouter.get('/app/xy-sxjk/listenTasks/quickCmd', (req, res) => {
    const cmd = str(req.query.cmd, 20).toLowerCase()
    const taskId = str(req.query.task_id, 100)
    let message = '已收到指令'
    if (cmd === 'start' || cmd === 'pause') {
      update(d => {
        const task = findById(d.tasks, taskId)
        if (task) {
          task.enabled = cmd === 'start'
          task.updated_at = nowIso()
        }
      })
      message = cmd === 'start' ? '已启动监听任务' : '已暂停监听任务'
    } else if (cmd === 'pause_all') {
      update(d => {
        d.tasks.forEach(t => {
          t.enabled = false
          t.updated_at = nowIso()
        })
      })
      message = '已暂停全部监听任务'
    }
    emitAll('app:sxjk:listenTaskQuickCmd', { cmd, taskId: cmd === 'pause_all' ? 0 : taskId })
    res.type('html').send(page('监听任务', `<h1>${htmlEscape(message)}</h1>`))
  })

  xianyuRouter.get('/health', (req, res) => res.json({ ok: true, at: nowIso() }))
  xianyuRouter.get('/internal/state', (req, res) => {
    const d = getDb()
    res.json({
      ok: true,
      accounts: d.accounts.length,
      tasks: d.tasks.length,
      shopMonitors: d.shopMonitors.length,
      greetings: d.greetings.length,
      sellerBlacklist: d.sellerBlacklist.length,
      notifications: d.pushNotifications.length,
      devices: Object.keys(d.devices)
    })
  })
  xianyuRouter.post('/internal/push', (req, res) => {
    const title = str(req.body?.title, 200) || '系统提醒'
    const contentHtml = str(req.body?.contentHtml ?? req.body?.content_html, 20000) || '<p>这是一条通知。</p>'
    const deviceCode = str(req.body?.deviceCode ?? req.body?.device_code, 64).toUpperCase()
    const id = nextId('pushNotifications', 'nextNotificationId')
    const item = { id, title, contentHtml, sentAt: Date.now(), deviceCode, acked: false, createdAt: nowIso() }
    update(d => {
      d.pushNotifications.push(item)
    })
    emitDevice(deviceCode, 'app:sxjk:pushNotification', item)
    res.json(ok(item))
  })
  xianyuRouter.post('/internal/config', (req, res) => {
    update(d => {
      d.config = { ...d.config, ...(req.body || {}) }
    })
    res.json(ok(getDb().config))
  })
  xianyuRouter.post('/internal/pageNotices', (req, res) => {
    update(d => {
      d.pageNotices = req.body?.map || req.body || {}
    })
    emitAll('app:sxjk:pageNoticeUpdated', { map: getDb().pageNotices })
    res.json(ok(getDb().pageNotices))
  })
  xianyuRouter.post('/internal/navMenus', (req, res) => {
    update(d => {
      d.navMenus = { ...d.navMenus, ...(req.body || {}) }
    })
    emitAll('app:sxjk:navMenuUpdated', {})
    res.json(ok(getDb().navMenus))
  })

  app.use(xianyuRouter)

  // ---------- socket.io handlers ----------
  if (io) {
    io.use((socket, next) => {
      const auth = socket.handshake.auth || {}
      const code = String(auth.device_code || '').trim().toUpperCase()
      if (!/^[0-9A-F]{32}$/.test(code)) return next(new Error('invalid device_code'))
      if (AUTH_TOKEN && String(auth.token || '') !== AUTH_TOKEN) return next(new Error('unauthorized'))
      socket.data.deviceCode = code
      socket.data.appVersion = String(auth.app_version || '')
      next()
    })

    io.on('connection', socket => {
      const code = socket.data.deviceCode
      socket.join(`device:${code}`)
      update(d => {
        d.devices[code] = {
          ...(d.devices[code] || {}),
          deviceCode: code,
          online: true,
          lastSeenAt: nowIso(),
          appVersion: socket.data.appVersion
        }
      })

      const sendCheck = () => {
        socket.emit('app:user:checkDeviceCode', ok(devicePayload()))
      }
      socket.on('device:requestCheck', sendCheck)
      socket.on('device:requestPushNotifications', () => {
        const pending = getDb().pushNotifications.filter(n => !n.acked && (!n.deviceCode || n.deviceCode === code))
        for (const item of pending) socket.emit('app:sxjk:pushNotification', item)
      })
      socket.on('device:ackPushNotification', (payload, cb) => {
        const id = num(payload?.notification_id ?? payload?.id, 0)
        if (id > 0) {
          update(d => {
            const item = d.pushNotifications.find(x => num(x.id) === id)
            if (item) {
              item.acked = true
              item.ackedAt = nowIso()
            }
          })
        }
        if (typeof cb === 'function') cb({ ok: true })
        else socket.emit('device:ackPushNotification:ok', { ok: true })
      })
      socket.on('disconnect', () => {
        update(d => {
          d.devices[code] = { ...(d.devices[code] || {}), online: false, lastSeenAt: nowIso() }
        })
      })
      sendCheck()
    })
  }

  return { ok, fail }
}

export function startCompatibleServer(options = {}) {
  const port = Number(options.port || DEFAULT_PORT)
  const app = express()
  const server = http.createServer(app)
  const io = new SocketServer(server, {
    path: '/socket.io/',
    cors: { origin: true, credentials: true }
  })
  mountXianyuRoutes(app, io, { ...options, port })
  persist()
  return new Promise((resolve, reject) => {
    const onError = err => {
      server.off('error', onError)
      reject(err)
    }
    server.once('error', onError)
    server.listen(port, '127.0.0.1', () => {
      server.off('error', onError)
      resolve({
        server,
        io,
        port,
        close: () =>
          new Promise(done => {
            io.close()
            server.close(done)
          })
      })
    })
  })
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  startCompatibleServer().catch(err => {
    console.error('[xianyu-server] 启动失败', err)
    process.exitCode = 1
  })
}
