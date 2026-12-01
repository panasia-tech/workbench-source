-- ============================================================================
-- 056: SaaS中心模块（外购软件资产 · 复合计费台账 · 搬货image2image干涉 · API vs RPA对照实验）
-- ============================================================================

CREATE TABLE IF NOT EXISTS external_saas_tools (
    tool_key TEXT PRIMARY KEY,
    tool_name TEXT NOT NULL,
    category_key TEXT NOT NULL CHECK (category_key IN ('copy_listing', 'xianyu_ecom', 'social_rpa', 'live_media', 'spy_research', 'infra_ai')),
    category_name TEXT NOT NULL DEFAULT '',
    vendor_url TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    access_mode TEXT NOT NULL DEFAULT 'desktop_client' CHECK (access_mode IN ('api', 'rpa_local', 'desktop_client', 'hybrid_ab')),
    access_mode_label TEXT NOT NULL DEFAULT '',
    billing_model TEXT NOT NULL DEFAULT '',
    base_fee_desc TEXT NOT NULL DEFAULT '',
    base_monthly_yuan INTEGER NOT NULL DEFAULT 0,
    per_seat_yearly_yuan INTEGER NOT NULL DEFAULT 0,
    active_seats INTEGER NOT NULL DEFAULT 1,
    usage_fee_desc TEXT NOT NULL DEFAULT '',
    monthly_usage_yuan INTEGER NOT NULL DEFAULT 0,
    projected_100_yearly_yuan INTEGER NOT NULL DEFAULT 0,
    renewal_date TEXT NOT NULL DEFAULT '2027-06-30',
    use_case_summary TEXT NOT NULL DEFAULT '',
    intervention_rule TEXT NOT NULL DEFAULT '',
    api_risk_note TEXT NOT NULL DEFAULT '',
    pros_json TEXT NOT NULL DEFAULT '[]',
    cons_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ab_testing', 'backup', 'planned')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_social_rpa_no_api CHECK (NOT (category_key = 'social_rpa' AND access_mode = 'api'))
);

CREATE TABLE IF NOT EXISTS saas_ab_experiments (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    platform_scope TEXT NOT NULL DEFAULT '闲鱼',
    hypothesis TEXT NOT NULL DEFAULT '',
    group_a_label TEXT NOT NULL,
    group_a_accounts INTEGER NOT NULL DEFAULT 5,
    group_a_yearly_cost_yuan INTEGER NOT NULL DEFAULT 0,
    group_a_metrics_json TEXT NOT NULL DEFAULT '{}',
    group_b_label TEXT NOT NULL,
    group_b_accounts INTEGER NOT NULL DEFAULT 5,
    group_b_yearly_cost_yuan INTEGER NOT NULL DEFAULT 0,
    group_b_metrics_json TEXT NOT NULL DEFAULT '{}',
    projected_100_savings_yuan INTEGER NOT NULL DEFAULT 0,
    verdict TEXT NOT NULL DEFAULT 'running' CHECK (verdict IN ('running', 'api_win', 'rpa_win', 'hybrid_keep', 'rule_locked')),
    verdict_label TEXT NOT NULL DEFAULT '',
    latest_observation TEXT NOT NULL DEFAULT '',
    owner_staff TEXT NOT NULL DEFAULT '陈晓雯',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_saas_tools_cat ON external_saas_tools(category_key, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_saas_exp_verdict ON saas_ab_experiments(verdict, platform_scope);
