-- ============================================================================
-- 055: 虚拟产品中心模块（自动发卡平台评分 · 阿奇索 × 91卡券 × 卡盟双轨供货链路）
-- ============================================================================

CREATE TABLE IF NOT EXISTS virtual_platforms (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    category_key TEXT NOT NULL CHECK (category_key IN ('agiso_kameng', 'domestic_saas', 'open_source', 'compliant_tools', 'overseas_and_risk')),
    category_name TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    cover_mode TEXT NOT NULL DEFAULT 'arch_card' CHECK (cover_mode IN ('official_web', 'arch_card')),
    cover_image TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL DEFAULT '',
    open_doc_url TEXT NOT NULL DEFAULT '',
    score_total REAL NOT NULL DEFAULT 0.0,
    heat_level TEXT NOT NULL DEFAULT 'high' CHECK (heat_level IN ('core', 'high', 'medium', 'low', 'banned')),
    risk_grade TEXT NOT NULL DEFAULT 'safe' CHECK (risk_grade IN ('safe', 'caution', 'blocked')),
    fee_summary TEXT NOT NULL DEFAULT '',
    settlement_cycle TEXT NOT NULL DEFAULT '',
    best_for TEXT NOT NULL DEFAULT '',
    scores_json TEXT NOT NULL DEFAULT '{}',
    pros_json TEXT NOT NULL DEFAULT '[]',
    cons_json TEXT NOT NULL DEFAULT '[]',
    setup_steps_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    arch_badges_json TEXT NOT NULL DEFAULT '[]',
    boss_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS virtual_supply_routes (
    id TEXT PRIMARY KEY,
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
CREATE INDEX IF NOT EXISTS idx_virtual_routes_source ON virtual_supply_routes(upstream_source_key, failover_status);
