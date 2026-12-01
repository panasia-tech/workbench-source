-- ============================================================================
-- 058: MCN私域运营中心（Twitter“油条”式三层流量金字塔 + 物理隔离 + 私域承接池 + MCN商单）
-- ============================================================================

CREATE TABLE IF NOT EXISTS mcn_matrix_accounts (
    account_key TEXT PRIMARY KEY,
    account_name TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('x_twitter', 'xiaohongshu', 'douyin', 'kuaishou', 'wechat_channels', 'youtube')),
    tier_role TEXT NOT NULL CHECK (tier_role IN ('flagship_ip', 'vertical_matrix', 'funnel_scout')),
    persona_topic TEXT NOT NULL DEFAULT '',
    funnel_hook TEXT NOT NULL DEFAULT '',
    private_pool_key TEXT NOT NULL DEFAULT 'pool_wecom_main',
    isolation_env TEXT NOT NULL DEFAULT '',
    publish_mode TEXT NOT NULL DEFAULT 'mobile_real' CHECK (publish_mode IN ('mobile_real', 'local_rpa')),
    followers_cnt INTEGER NOT NULL DEFAULT 0,
    monthly_leads_cnt INTEGER NOT NULL DEFAULT 0,
    monetization_mode TEXT NOT NULL DEFAULT 'private_funnel',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'warming', 'backup', 'rotated')),
    assigned_staff TEXT NOT NULL DEFAULT '赵宇',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS private_domain_pools (
    pool_key TEXT PRIMARY KEY,
    pool_name TEXT NOT NULL,
    carrier_type TEXT NOT NULL CHECK (carrier_type IN ('wecom', 'wechat_group', 'tg_discord', 'self_faka')),
    entry_guard_rule TEXT NOT NULL DEFAULT '',
    members_cnt INTEGER NOT NULL DEFAULT 0,
    daily_new_cnt INTEGER NOT NULL DEFAULT 0,
    conversion_rate_pct REAL NOT NULL DEFAULT 0,
    monthly_gmv_yuan INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'scaling', 'backup')),
    owner_staff TEXT NOT NULL DEFAULT '苏晴',
    notes TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mcn_monetization_deals (
    id TEXT PRIMARY KEY,
    deal_title TEXT NOT NULL,
    account_key TEXT NOT NULL,
    deal_type TEXT NOT NULL CHECK (deal_type IN ('brand_sponsorship', 'private_membership', 'affiliate_rev', 'shop_commission')),
    gross_amount_yuan INTEGER NOT NULL DEFAULT 0,
    company_share_pct INTEGER NOT NULL DEFAULT 70,
    company_net_yuan INTEGER NOT NULL DEFAULT 0,
    settlement_cycle TEXT NOT NULL DEFAULT '月结对公',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled', 'pending')),
    owner_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mcn_tier_plat ON mcn_matrix_accounts(tier_role, platform, status);
CREATE INDEX IF NOT EXISTS idx_mcn_deals_type ON mcn_monetization_deals(deal_type, status);
