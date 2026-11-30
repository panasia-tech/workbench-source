export const POLL_FLOOR_GUIDE = [
  [1, 30],
  [2, 15],
  [3, 10],
  [4, 8],
  [5, 6],
  [6, 5],
  [7, 4],
  [10, 3],
];

export const MIN_POLL_INTERVAL_SEC_ABS = 3;
export const MAX_POLL_INTERVAL_SEC_ABS = 86400;
export const MIN_SHOP_POLL_INTERVAL_MS_ABS = 3000;
export const MAX_SHOP_POLL_INTERVAL_MS_ABS = 86400000;

/**
 * Compute minimum safe polling interval (seconds) given logged-in/bound account count.
 * Enforces an anti-risk guardrail: slower is allowed, faster than recommended floor is blocked.
 */
export function getMinSafePollSec(accountCount, guide = POLL_FLOOR_GUIDE) {
  const n = Math.floor(Number(accountCount));
  if (!Number.isFinite(n) || n <= 1) return 30;
  const rows = Array.isArray(guide) && guide.length ? guide : POLL_FLOOR_GUIDE;
  let minSec = Number(rows[0][1]) || 30;
  for (const row of rows) {
    const k = Number(row?.[0]);
    const sec = Number(row?.[1]);
    if (Number.isFinite(k) && Number.isFinite(sec) && n >= k) {
      minSec = sec;
    }
  }
  return Math.max(MIN_POLL_INTERVAL_SEC_ABS, Math.round(minSec));
}

/**
 * Compute minimum safe shop-monitor polling interval (milliseconds).
 */
export function getMinSafeShopPollMs(accountCount, guide = POLL_FLOOR_GUIDE) {
  return Math.max(MIN_SHOP_POLL_INTERVAL_MS_ABS, getMinSafePollSec(accountCount, guide) * 1000);
}

/**
 * Validate keyword/account polling interval in seconds against the account-count floor.
 * Returns { ok: boolean, minSec: number, error: string }.
 */
export function validatePollIntervalSec(sec, accountCount, guide = POLL_FLOOR_GUIDE) {
  const val = Number(sec);
  const effectiveCount = Math.max(1, Math.floor(Number(accountCount) || 1));
  const minSec = getMinSafePollSec(effectiveCount, guide);
  if (!Number.isFinite(val) || val < MIN_POLL_INTERVAL_SEC_ABS || val > MAX_POLL_INTERVAL_SEC_ABS) {
    return {
      ok: false,
      minSec,
      error: `【防风控围栏】轮询间隔须在 ${MIN_POLL_INTERVAL_SEC_ABS}–${MAX_POLL_INTERVAL_SEC_ABS} 秒之间`,
    };
  }
  if (val < minSec) {
    return {
      ok: false,
      minSec,
      error: `【防风控围栏】当前 ${effectiveCount} 个可用账号安全下限为 ${minSec} 秒（只可设慢、不可设快），当前 ${val} 秒过快易触发风控，请调至 ≥ ${minSec} 秒或增加可用账号`,
    };
  }
  return { ok: true, minSec, error: '' };
}

/**
 * Validate shop-monitor polling interval in milliseconds against the account-count floor.
 * Returns { ok: boolean, minMs: number, minSec: number, error: string }.
 */
export function validateShopPollIntervalMs(ms, accountCount, guide = POLL_FLOOR_GUIDE) {
  const val = Number(ms);
  const effectiveCount = Math.max(1, Math.floor(Number(accountCount) || 1));
  const minSec = getMinSafePollSec(effectiveCount, guide);
  const minMs = minSec * 1000;
  if (!Number.isFinite(val) || val < MIN_SHOP_POLL_INTERVAL_MS_ABS || val > MAX_SHOP_POLL_INTERVAL_MS_ABS) {
    return {
      ok: false,
      minMs,
      minSec,
      error: `【防风控围栏】店铺监控轮询须在 ${MIN_SHOP_POLL_INTERVAL_MS_ABS}–${MAX_SHOP_POLL_INTERVAL_MS_ABS} 毫秒之间`,
    };
  }
  if (val < minMs) {
    return {
      ok: false,
      minMs,
      minSec,
      error: `【防风控围栏】当前 ${effectiveCount} 个可用账号店铺监控安全下限为 ${minMs} 毫秒（${minSec} 秒，只可设慢、不可设快），当前 ${val} 毫秒过快易触发风控`,
    };
  }
  return { ok: true, minMs, minSec, error: '' };
}
