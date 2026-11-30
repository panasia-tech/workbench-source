/**
 * 泛亚采购工作台 × 咸鱼外卖助手 v7.0 全栈融合服务入口
 * 同时托管：
 *   1) /api/web-bridge/*  -> 浏览器模式 window.api 持久化桥接
 *   2) /api/*             -> 采购工作台 SQLite 全链路 REST API + SSE (/api/events)
 *   3) /app/* & /socket.io -> 原版咸鱼外卖助手后端 + Socket.IO 实时通道
 *   4) /media/* & /evidence/* -> HTTP 206 Range 视频教程与实拍证据流
 *   5) dist/              -> Vite 编译产物 SPA
 */
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server as SocketServer } from 'socket.io';
import { openDatabase } from './db/database.js';
import { handleApiRoute } from './routes/api.js';
import { startBackgroundMonitorLoop, stopBackgroundMonitorLoop } from './services/monitor-engine.js';
import { mountXianyuRoutes } from './xianyu/server.js';
import { mountWebBridgeRoutes } from './xianyu/web-bridge-routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
};

function safeResolveUnder(baseDir, reqSubPath) {
  const clean = decodeURIComponent(reqSubPath).replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, clean);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

function serveFileWithRange(req, res, filePath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) throw new Error('not file');
  } catch {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: false, code: 'FILE_NOT_FOUND', message: '资源文件不存在' }));
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';
  const total = stat.size;
  const range = req.headers.range;

  if (range) {
    const match = range.match(/^bytes=(\d*)-(\d*)$/);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
    if (start > end || start >= total) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Accept-Ranges': 'bytes',
    'Content-Length': total,
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
}

// v6 legacy compatibility endpoints without /list suffix handled inside server/routes/api.js
const LEGACY_APP_EXACT_ROUTES = new Set([
  '/app/xy-sxjk/overview',
  '/app/xy-sxjk/pcListenTasks',
  '/app/xy-sxjk/pcShopMonitors',
  '/app/xy-sxjk/pcAccounts',
]);

export function createAppServer(opts = {}) {
  const dbPath = opts.dbPath || process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'panasia_v6.sqlite');
  const db = openDatabase(dbPath);
  if (!opts.disableBackgroundLoop) {
    startBackgroundMonitorLoop(db);
  }

  const app = express();
  const server = http.createServer(app);
  const io = new SocketServer(server, {
    path: '/socket.io/',
    cors: { origin: true, credentials: true },
  });

  // 1) Web-bridge REST routes (mounts its own express.json strictly under /api/web-bridge)
  mountWebBridgeRoutes(app, db);

  // 2) Core procurement REST + SSE routes MUST run before global express.json() because handleApiRoute reads raw req stream!
  app.use(async (req, res, next) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = urlObj.pathname;
    if (pathname.startsWith('/api/web-bridge')) return next();
    const isCoreApi = pathname.startsWith('/api/');
    const isLegacyAppExact =
      LEGACY_APP_EXACT_ROUTES.has(pathname) ||
      (req.method === 'POST' && (pathname === '/app/xy-sxjk/dingtalkSettings' || pathname === '/app/xy-sxjk/globalGreeting' || pathname === '/app/xy-sxjk/sellerBlacklist'));
    if (isCoreApi || isLegacyAppExact) {
      await handleApiRoute(db, req, res, urlObj);
      return;
    }
    next();
  });

  // 3) Original Xianyu Waimai Assistant v4.1.11 Express + Socket.IO routes (/app/*, /internal/*, /health, /download)
  mountXianyuRoutes(app, io, {
    sqlDb: db,
    port: opts.port || Number(process.env.PORT || 5860),
    areasFile: path.join(ROOT_DIR, 'electron', 'lib', 'xy_sxjk', 'areas.json'),
  });

  // 4) Static media (HTTP 206 Range) + Evidence + Vite dist SPA
  app.use((req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = urlObj.pathname;

    if (pathname.startsWith('/media/')) {
      const fp = safeResolveUnder(path.join(PUBLIC_DIR, 'media'), pathname.slice('/media/'.length));
      if (!fp) return res.status(403).end('Forbidden');
      return serveFileWithRange(req, res, fp);
    }

    if (pathname.startsWith('/evidence/')) {
      const fp = safeResolveUnder(path.join(PUBLIC_DIR, 'evidence'), pathname.slice('/evidence/'.length));
      if (!fp) return res.status(403).end('Forbidden');
      return serveFileWithRange(req, res, fp);
    }

    const relPath = pathname === '/' ? 'index.html' : pathname.slice(1);
    const candidate = safeResolveUnder(DIST_DIR, relPath);
    if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return serveFileWithRange(req, res, candidate);
    }

    const indexHtml = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexHtml)) {
      return serveFileWithRange(req, res, indexHtml);
    }

    res.status(503).type('text/plain; charset=utf-8').send('前端尚未构建，请先运行 npm run build:web');
  });

  async function start(port = Number(process.env.PORT || 5860), host = process.env.HOST || '127.0.0.1') {
    await new Promise((resolve) => server.listen(port, host, resolve));
    return server.address();
  }

  async function close() {
    stopBackgroundMonitorLoop();
    try { io.close(); } catch {}
    await new Promise((resolve) => server.close(resolve));
    try { db.close(); } catch {}
  }

  return { server, db, io, start, close };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const app = createAppServer();
  const port = Number(process.env.PORT || 5860);
  const host = process.env.HOST || '127.0.0.1';
  const addr = await app.start(port, host);
  console.log(`[PanAsia Workbench × 咸鱼外卖助手 v7.0] listening at http://${addr.address}:${addr.port}`);
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await app.close();
      process.exit(0);
    });
  }
}
