-- 052_proxy_one_window_rule_postgres.sql
-- 2026-11-28 业务铁律迁移：
-- 1) 1 条家宽返代 IP = 严格只绑定 1 个 AdsPower 浏览器窗口（1:1 独占，禁止 2 个窗口共用同 1 条家宽）
-- 2) 这 1 个浏览器窗口内，可放置多个不同平台的店铺（淘宝/小红书/闲鱼/微信小店/抖音各 1 家），但同平台严禁多店

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_proxy_per_adspower_window
ON adspower_profiles (proxy_ip_id)
WHERE proxy_ip_id IS NOT NULL;

COMMENT ON INDEX idx_unique_proxy_per_adspower_window IS
'1 条家宽返代 IP 只给 1 个 AdsPower 浏览器窗口独占使用（窗内可跨平台多开各1店，严禁跨窗口共用或同平台多店）';
