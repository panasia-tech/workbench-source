/**
 * v7.0 咸鱼外卖助手 v4.1.11 整模块融合 & Web-Bridge 契约验收测试
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAppServer } from '../server/index.js';

const TMP_DB = `/tmp/panasia_v7_e2e_${Date.now()}.sqlite`;

async function req(baseUrl, pathUrl, opts = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(opts.headers || {}),
  };
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
    headers['X-Erp-Token'] = opts.token;
  }
  const resp = await fetch(`${baseUrl}${pathUrl}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await resp.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: resp.status, headers: resp.headers, json, raw: text };
}

const app = createAppServer({ dbPath: TMP_DB, disableBackgroundLoop: true });
const addr = await app.start(0, '127.0.0.1');
const BASE = `http://127.0.0.1:${addr.port}`;
let passed = 0;

function check(name, fn) {
  fn();
  passed += 1;
  console.log(`  ✓ [${passed}] ${name}`);
}

try {
  console.log(`\n🚀 Running Xianyu Waimai × PanAsia v7.0 Fusion Verify @ ${BASE}\n`);

  const dev = await req(BASE, '/app/user/checkDeviceCode', {
    method: 'POST',
    body: { device_code: 'AA70B19C4D2E8F013579ACEF2468BD01', app_version: '4.1.11' },
  });
  check('/app/user/checkDeviceCode 返回长期有效授权', () => {
    assert.equal(dev.status, 200);
    assert.equal(dev.json.code, 200);
    assert.equal(dev.json.data.hasVip, true);
    assert.equal(dev.json.data.userInfo.isExpired, false);
  });

  const nav = await req(BASE, '/app/sxjk-nav-menu/queryList', { method: 'POST', body: {} });
  const collectPaths = (list = []) => list.flatMap((m) => [m.path, ...(Array.isArray(m.children) ? collectPaths(m.children) : [])]);
  check('/app/sxjk-nav-menu/queryList 返回完整 ERP 全量侧栏（12个一级入口含原版6页+泛亚全部模块，无后期预留）', () => {
    assert.equal(nav.status, 200);
    assert.equal((nav.json.data.menus || []).length, 12, `top-level nav length=${nav.json.data.menus?.length}`);
    assert.equal(nav.json.data.defaultPath, '/procurement/home');
    const paths = collectPaths(nav.json.data.menus || []);
    assert.ok(!paths.includes('/procurement/reserved'), 'should not have reserved blackbox');
    for (const reqPath of [
      '/procurement/home',
      '/home',
      '/accounts',
      '/tasks',
      '/shop-monitors',
      '/logs',
      '/basic-config',
      '/procurement/hits',
      '/procurement/orders',
      '/procurement/im',
      '/procurement/accounts-windows',
      '/procurement/sellers',
      '/procurement/pricebook',
      '/procurement/finance',
      '/procurement/tutorials',
      '/procurement/manual',
      '/profile'
    ]) {
      assert.ok(paths.includes(reqPath), `missing nav path: ${reqPath}`);
    }
    const xyGroup = (nav.json.data.menus || []).find((m) => m.path === '/xianyu-group');
    assert.ok(xyGroup && Array.isArray(xyGroup.children) && xyGroup.children.length === 6);
  });

  const accts = await req(BASE, '/app/xy-sxjk/pcAccounts/list');
  check('/app/xy-sxjk/pcAccounts/list 已从采购 SQLite 同步 3 个实时账号', () => {
    assert.equal(accts.status, 200);
    assert.ok((accts.json.data.items || []).length >= 3);
  });

  const tasks = await req(BASE, '/app/xy-sxjk/pcListenTasks/list');
  check('/app/xy-sxjk/pcListenTasks/list 返回完整全域监听任务', () => {
    assert.equal(tasks.status, 200);
    assert.ok((tasks.json.data.items || []).length >= 1);
  });

  const shops = await req(BASE, '/app/xy-sxjk/pcShopMonitors/list');
  check('/app/xy-sxjk/pcShopMonitors/list 返回完整店铺监听任务', () => {
    assert.equal(shops.status, 200);
    assert.ok((shops.json.data.items || []).length >= 1);
  });

  const robots = await req(BASE, '/app/xy-sxjk/dingtalkSettings');
  const greetings = await req(BASE, '/app/xy-sxjk/globalGreeting');
  const blacklist = await req(BASE, '/app/xy-sxjk/sellerBlacklist');
  check('钉钉/打招呼/商家黑名单原版配置接口全部正常返回', () => {
    assert.equal(robots.status, 200);
    assert.equal(greetings.status, 200);
    assert.equal(blacklist.status, 200);
  });

  const wbConfig = await req(BASE, '/api/web-bridge/config');
  check('/api/web-bridge/config 返回默认 dark + #f0a020 咸鱼外卖皮肤配置', () => {
    assert.equal(wbConfig.status, 200);
    assert.equal(wbConfig.json.config.theme, 'dark');
    assert.equal(wbConfig.json.config.primaryColor, '#f0a020');
  });

  const pushLogs = await req(BASE, '/api/web-bridge/logs/push/query', {
    method: 'POST',
    body: { page: 1, pageSize: 10 },
  });
  check('/api/web-bridge/logs/push/query 返回含多张本地实拍图的推送日志', () => {
    assert.equal(pushLogs.status, 200);
    assert.equal(pushLogs.json.ok, true);
    assert.ok(pushLogs.json.items.length >= 1);
    assert.ok(pushLogs.json.items[0].pushItems[0].pics.length >= 1);
  });

  const loginRes = await req(BASE, '/api/auth/login', {
    method: 'POST',
    body: { username: 'liming', password: 'Panasia@2026' },
  });
  const tok = loginRes.json.token;

  const promoted = await req(BASE, '/api/web-bridge/promote-to-case', {
    method: 'POST',
    token: tok,
    body: {
      itemId: `GF-V7-TEST-${Date.now()}`,
      title: 'Sony A7M4 微单机身 几乎全新 工作室自用',
      price: '9800',
      pics: ['/evidence/item_a7m4.jpg'],
      city: '浙江 杭州',
      seller: '杭州测试卖家',
    },
  });
  check('/api/web-bridge/promote-to-case 从咸鱼推送日志一键锁图转采购单成功', () => {
    assert.equal(promoted.status, 200);
    assert.equal(promoted.json.ok, true);
    assert.ok(promoted.json.case_id);
  });

  const rangeRes = await fetch(`${BASE}/media/nodes/PUR-N01.mp4`, {
    headers: { Range: 'bytes=0-1023' },
  });
  check('/media/nodes/PUR-N01.mp4 HTTP 206 Partial Content 正常', () => {
    assert.equal(rangeRes.status, 206);
  });

  const opInfo = await req(BASE, '/app/operation-info/queryList', { method: 'POST', body: {} });
  check('/app/operation-info/queryList 包含咸鱼外卖 6 大模块浮窗操作说明', () => {
    assert.equal(opInfo.status, 200);
    const list = opInfo.json.data?.items || [];
    const ids = list.map((x) => x.id);
    for (const id of ['op-xy-home', 'op-xy-accounts', 'op-xy-tasks', 'op-xy-shops', 'op-xy-logs', 'op-xy-config']) {
      assert.ok(ids.includes(id), `missing operationInfo ${id}`);
    }
  });

  const prefFastSec = await req(BASE, '/api/web-bridge/client-pref', {
    method: 'POST',
    body: { listen_poll_interval_sec: 5 },
  });
  check('/api/web-bridge/client-pref 调快至 5 秒（低于3号10秒围栏）被拦截返回 400', () => {
    assert.equal(prefFastSec.status, 400);
    assert.equal(prefFastSec.json.code, 'POLL_INTERVAL_TOO_FAST');
  });

  const prefSlowSec = await req(BASE, '/api/web-bridge/client-pref', {
    method: 'POST',
    body: { listen_poll_interval_sec: 20 },
  });
  check('/api/web-bridge/client-pref 调慢至 20 秒允许保存返回 200', () => {
    assert.equal(prefSlowSec.status, 200);
    assert.equal(prefSlowSec.json.listen_poll_interval_sec, 20);
  });

  const prefFastMs = await req(BASE, '/api/web-bridge/client-pref', {
    method: 'POST',
    body: { shop_poll_interval_ms: 4000 },
  });
  check('/api/web-bridge/client-pref 店铺轮询调快至 4000ms（低于3号10000ms围栏）被拦截 400', () => {
    assert.equal(prefFastMs.status, 400);
    assert.equal(prefFastMs.json.code, 'POLL_INTERVAL_TOO_FAST');
  });

  const taskFastUpsert = await req(BASE, '/app/xy-sxjk/pcListenTasks/upsert', {
    method: 'POST',
    body: { id: 'T-GUARD-CHECK', keyword: 'test', xianyu_listen_account_ids: ['ACC-GF-03'], account_poll_interval_sec: 10 },
  });
  check('/app/xy-sxjk/pcListenTasks/upsert 1号10秒被拦截 code=400', () => {
    assert.equal(taskFastUpsert.json.code, 400);
  });

  const shopFastUpsert = await req(BASE, '/app/xy-sxjk/pcShopMonitors/upsert', {
    method: 'POST',
    body: { id: 'S-GUARD-CHECK', seller_user_id: '2218300372708', xianyu_listen_account_ids: ['ACC-GF-03'], poll_interval_ms: 10000 },
  });
  check('/app/xy-sxjk/pcShopMonitors/upsert 1号10000ms被拦截 code=400', () => {
    assert.equal(shopFastUpsert.json.code, 400);
  });

  console.log(`\n🎉 ALL ${passed} V7 FUSION CHECKS PASSED!\n`);
} finally {
  await app.close();
  try { fs.unlinkSync(TMP_DB); } catch {}
  try { fs.unlinkSync(`${TMP_DB}-wal`); } catch {}
  try { fs.unlinkSync(`${TMP_DB}-shm`); } catch {}
}
