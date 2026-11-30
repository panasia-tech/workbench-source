/**
 * 客户端每轮检查/推送摘要（只存计数和少量样本，不存整页商品），只留最近 1 小时，单独落盘 round-logs.json，不进 db.json。
 * 频率和开关由服务端下发：ROUND_LOG_ENABLED=0 关闭；ROUND_LOG_INTERVAL_SEC 控制客户端多久传一次。
 */
import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR, nowIso } from './store.js'

const FILE = path.join(DATA_DIR, 'round-logs.json')
const ENABLED = process.env.ROUND_LOG_ENABLED !== '0'
const INTERVAL_SEC = Math.min(600, Math.max(30, Number(process.env.ROUND_LOG_INTERVAL_SEC) || 60))
const MAX_ROWS = Math.min(100000, Math.max(1000, Number(process.env.ROUND_LOG_MAX_ROWS) || 20000))
/** 只留最近这么久的记录（默认 60 分钟），超时的每次写入时清掉 */
const KEEP_MINUTES = Math.min(1440, Math.max(10, Number(process.env.ROUND_LOG_KEEP_MINUTES) || 60))
const MAX_ROWS_PER_TASK = 500
const MAX_ROWS_PER_REPORT = 200

function s(v, max) {
  return String(v ?? '').trim().slice(0, max)
}
function n(v) {
  const x = Math.floor(Number(v))
  return Number.isFinite(x) && x >= 0 ? x : 0
}

function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return Array.isArray(parsed?.rows) ? parsed.rows : []
  } catch {
    return []
  }
}

let rows = load()
let writeChain = Promise.resolve()

function persist() {
  const snapshot = JSON.stringify({ rows })
  writeChain = writeChain.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true })
    const tmp = FILE + '.tmp'
    await fs.promises.writeFile(tmp, snapshot, 'utf8')
    await fs.promises.rename(tmp, FILE)
  }).catch(err => {
    console.error('[round-logs] 落盘失败', err)
  })
}

function normalizeRow(r, client) {
  const items = Array.isArray(r?.items) ? r.items.slice(0, 5).map(x => ({
    itemId: s(x?.itemId, 32),
    title: s(x?.title, 60),
    price: s(x?.price, 24)
  })).filter(x => x.itemId) : []
  return {
    receivedAt: nowIso(),
    device: client.device,
    appVersion: client.appVersion,
    staff: client.staff,
    kind: s(r?.kind, 16),
    taskId: s(r?.taskId, 64),
    keyword: s(r?.keyword, 120),
    at: s(r?.at, 40),
    lastAt: s(r?.lastAt, 40),
    repeat: Math.max(1, n(r?.repeat)),
    success: r?.success !== false,
    error: s(r?.error, 300),
    filterSummary: s(r?.filterSummary, 600),
    itemCount: n(r?.itemCount),
    dingtalkSkipped: r?.dingtalkSkipped === true,
    pollAccountId: s(r?.pollAccountId, 64),
    ...(items.length ? { items } : {})
  }
}

function prune() {
  const cutoff = new Date(Date.now() - KEEP_MINUTES * 60e3).toISOString()
  rows = rows.filter(r => String(r.receivedAt) >= cutoff)
  const perTask = new Map()
  for (let i = rows.length - 1; i >= 0; i--) {
    const k = rows[i].taskId
    const c = (perTask.get(k) || 0) + 1
    perTask.set(k, c)
    if (c > MAX_ROWS_PER_TASK) rows[i] = null
  }
  rows = rows.filter(Boolean)
  if (rows.length > MAX_ROWS) rows = rows.slice(-MAX_ROWS)
}

export function roundLogPolicy() {
  return { enabled: ENABLED, intervalSec: INTERVAL_SEC }
}

export function appendRoundLogs(body = {}, meta = {}) {
  if (!ENABLED) return 0
  const list = Array.isArray(body?.rows) ? body.rows.slice(-MAX_ROWS_PER_REPORT) : []
  const client = {
    device: s(body?.deviceCode || meta.ip, 64),
    appVersion: s(body?.appVersion, 24),
    staff: s(meta.staff, 40)
  }
  const added = list.map(r => normalizeRow(r, client)).filter(r => r.taskId)
  const dropped = n(body?.dropped)
  if (dropped) {
    added.push(normalizeRow({ kind: 'dropped', taskId: '_client', error: `客户端积压丢弃 ${dropped} 条`, at: nowIso() }, client))
  }
  if (!added.length) return 0
  rows.push(...added)
  prune()
  persist()
  return added.length
}

export function queryRoundLogs(query = {}) {
  prune()
  const taskId = s(query.taskId, 64)
  const limit = Math.min(500, Math.max(1, n(query.limit) || 100))
  const list = taskId ? rows.filter(r => r.taskId === taskId) : rows
  return list.slice(-limit).reverse()
}
