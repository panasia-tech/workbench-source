-- ============================================================================
-- 057: 内容分发中心（双路线内容生产：授权搬运二创 + Agent 代码生成动画 -> 抖快红小店与MCN）
-- ============================================================================

CREATE TABLE IF NOT EXISTS content_pipelines (
    pipeline_key TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    route_type TEXT NOT NULL CHECK (route_type IN ('licensed_repost', 'agent_code_anim')),
    route_label TEXT NOT NULL DEFAULT '',
    source_or_engine TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    license_type TEXT NOT NULL DEFAULT 'self_code' CHECK (license_type IN ('written_auth', 'rev_share', 'cc_by', 'brand_kit', 'self_code')),
    license_proof TEXT NOT NULL DEFAULT '',
    license_expires_at TEXT NOT NULL DEFAULT '长期有效',
    voice_preset TEXT NOT NULL DEFAULT '千问 Serena（官方女声）',
    daily_capacity INTEGER NOT NULL DEFAULT 10,
    target_channels_json TEXT NOT NULL DEFAULT '[]',
    racing_slots_json TEXT NOT NULL DEFAULT '{}',
    active_slot TEXT NOT NULL DEFAULT 'primary' CHECK (active_slot IN ('primary', 'backup_a', 'backup_b')),
    steps_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'racing', 'paused')),
    assigned_staff TEXT NOT NULL DEFAULT '林婷',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_licensed_has_proof CHECK (
        route_type != 'licensed_repost'
        OR (license_type IN ('written_auth', 'rev_share', 'cc_by', 'brand_kit') AND length(trim(license_proof)) > 0)
    )
);

CREATE TABLE IF NOT EXISTS content_dispatch_jobs (
    id TEXT PRIMARY KEY,
    job_title TEXT NOT NULL,
    pipeline_key TEXT NOT NULL,
    target_platform TEXT NOT NULL CHECK (target_platform IN ('douyin_shop', 'kuaishou_shop', 'xhs_shop', 'wechat_channels', 'x_twitter', 'bilibili')),
    target_store_name TEXT NOT NULL DEFAULT '',
    dispatch_goal TEXT NOT NULL DEFAULT 'shop_cart' CHECK (dispatch_goal IN ('shop_cart', 'mcn_ip', 'private_funnel')),
    publish_method TEXT NOT NULL DEFAULT 'mobile_real' CHECK (publish_method IN ('mobile_real', 'local_rpa')),
    views_7d INTEGER NOT NULL DEFAULT 0,
    leads_or_orders_7d INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'publishing' CHECK (status IN ('queued', 'producing', 'publishing', 'live', 'archived')),
    assigned_staff TEXT NOT NULL DEFAULT '林婷',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cp_route_status ON content_pipelines(route_type, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_cdj_platform ON content_dispatch_jobs(target_platform, dispatch_goal, status);
