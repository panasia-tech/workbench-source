-- ============================================================================
-- 055: 虚拟中心模块（阿奇索+91卡券为主 · 卡盟/发卡站/创作为辅 · 0自然曝光统筹）
-- ============================================================================

CREATE TABLE IF NOT EXISTS virtual_platforms (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'auxiliary' CHECK (tier IN ('primary', 'auxiliary')),
    category_key TEXT NOT NULL CHECK (category_key IN ('public_fulfillment', 'kameng_supply', 'domestic_saas', 'open_source', 'creator_checkout')),
    category_name TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    cover_mode TEXT NOT NULL DEFAULT 'arch_card' CHECK (cover_mode IN ('official_web', 'arch_card')),
    cover_image TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL DEFAULT '',
    open_doc_url TEXT NOT NULL DEFAULT '',
    traffic_reality TEXT NOT NULL DEFAULT '',
    account_count_rule TEXT NOT NULL DEFAULT '',
    traffic_source_guide TEXT NOT NULL DEFAULT '',
    entity_requirement TEXT NOT NULL DEFAULT '',
    risk_grade TEXT NOT NULL DEFAULT 'safe' CHECK (risk_grade IN ('safe', 'caution')),
    fee_summary TEXT NOT NULL DEFAULT '',
    settlement_cycle TEXT NOT NULL DEFAULT '',
    prereqs_json TEXT NOT NULL DEFAULT '[]',
    setup_steps_json TEXT NOT NULL DEFAULT '[]',
    pitfalls_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    arch_badges_json TEXT NOT NULL DEFAULT '[]',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS virtual_supply_routes (
    id TEXT PRIMARY KEY,
    asset_role TEXT NOT NULL DEFAULT 'fulfillment_hub' CHECK (asset_role IN ('fulfillment_hub', 'kameng_pool', 'checkout_site')),
    route_name TEXT NOT NULL,
    sku_category TEXT NOT NULL,
    sales_channels TEXT NOT NULL DEFAULT '',
    delivery_engine_key TEXT NOT NULL REFERENCES virtual_platforms(platform_key) ON DELETE RESTRICT,
    warehouse_middleware TEXT NOT NULL DEFAULT '91卡券仓库',
    upstream_source_key TEXT NOT NULL REFERENCES virtual_platforms(platform_key) ON DELETE RESTRICT,
    backup_source_key TEXT REFERENCES virtual_platforms(platform_key) ON DELETE SET NULL,
    active_source TEXT NOT NULL DEFAULT 'primary' CHECK (active_source IN ('primary', 'backup')),
    prepaid_balance_yuan INTEGER NOT NULL DEFAULT 0,
    prepaid_cap_yuan INTEGER NOT NULL DEFAULT 500,
    failover_status TEXT NOT NULL DEFAULT 'ready' CHECK (failover_status IN ('ready', 'switched', 'paused')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_route_small_kameng_cap CHECK (
        NOT (upstream_source_key IN ('kameng_yile', 'kameng_rainbow')
             AND (prepaid_balance_yuan > 500 OR prepaid_cap_yuan > 500))
    )
);

CREATE INDEX IF NOT EXISTS idx_virtual_platforms_cat ON virtual_platforms(category_key, sort_order);
CREATE INDEX IF NOT EXISTS idx_virtual_routes_role ON virtual_supply_routes(asset_role, upstream_source_key, failover_status);
