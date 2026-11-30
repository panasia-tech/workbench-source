/**
 * 客户端热更新：updates/manifest.json 描述最新版本。
 * 配了 UPDATE_PUBLIC_BASE（OSS 上的公开目录）就直接给 OSS 地址，下载快；
 * 没配则从本机 updates 目录发，链接带 2 小时签名，没签名或过期一律 403。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DATA_DIR } from './store.js'

const UPDATE_DIR = process.env.UPDATE_DIR || path.join(DATA_DIR, '..', 'updates')
const SECRET = process.env.AUTH_TOKEN || process.env.APP_SIGN_SECRET || 'xy-sxjk-update'
const LINK_TTL_SEC = 2 * 3600
const PUBLIC_BASE = String(process.env.UPDATE_PUBLIC_BASE || '').trim().replace(/\/+$/, '')
export const UPDATE_FILE_PATH = '/app/xy-sxjk/clientUpdate/file'

function sign(name, exp) {
  return crypto.createHmac('sha256', SECRET).update(`${name}|${exp}`).digest('hex')
}

function safeName(name) {
  const n = String(name || '').trim()
  return /^[\w.-]{1,120}$/.test(n) && !n.startsWith('.') ? n : ''
}

function signedUrl(base, name) {
  const exp = Math.floor(Date.now() / 1000) + LINK_TTL_SEC
  return `${base}${UPDATE_FILE_PATH}?name=${encodeURIComponent(name)}&exp=${exp}&sig=${sign(name, exp)}`
}

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(path.join(UPDATE_DIR, 'manifest.json'), 'utf8'))
  } catch {
    return null
  }
}

/** @param {{ version?: string, hotBase?: string }} body */
export function clientUpdateManifest(body = {}, base = '') {
  const m = readManifest()
  if (!m?.version) return { version: String(body.version || '') }
  const exists = name => !!name && (!!PUBLIC_BASE || fs.existsSync(path.join(UPDATE_DIR, name)))
  const link = name => PUBLIC_BASE ? `${PUBLIC_BASE}/${encodeURIComponent(name)}` : signedUrl(base, name)
  const hotOk = m.hotBase && String(body.hotBase || '') === m.hotBase && exists(m.file)
  return {
    version: m.version,
    releaseDate: m.releaseDate || '',
    notes: Array.isArray(m.notes) ? m.notes : [],
    mandatory: m.mandatory === true,
    hot: hotOk ? { url: link(m.file), sha256: m.sha256, size: m.size } : null,
    fullUrl: exists(m.fullFile) ? link(m.fullFile) : ''
  }
}

/** 返回可下载的文件绝对路径；签名不对或文件不存在返回空串 */
export function resolveUpdateFile(query = {}) {
  const name = safeName(query.name)
  const exp = Math.floor(Number(query.exp))
  const sig = String(query.sig || '')
  if (!name || !Number.isFinite(exp) || exp < Date.now() / 1000) return ''
  const expected = sign(name, exp)
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return ''
  const file = path.join(UPDATE_DIR, name)
  return fs.existsSync(file) ? file : ''
}
