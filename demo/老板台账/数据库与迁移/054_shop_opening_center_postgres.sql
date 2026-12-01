-- ============================================================================
-- 054: 开店中心模块（10大平台主体限额、多口径复核、微信前置准备与5步开店任务）
-- ============================================================================

CREATE TABLE IF NOT EXISTS platform_opening_guides (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    platform_group TEXT NOT NULL DEFAULT '货架电商',
    logo_file TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    personal_quota TEXT NOT NULL DEFAULT '',
    personal_max_num INTEGER NOT NULL DEFAULT 0,
    individual_quota TEXT NOT NULL DEFAULT '',
    individual_max_num INTEGER NOT NULL DEFAULT 0,
    llc_quota TEXT NOT NULL DEFAULT '',
    llc_max_num INTEGER NOT NULL DEFAULT 0,
    preferred_entity TEXT NOT NULL DEFAULT 'individual' CHECK (preferred_entity IN ('individual', 'llc')),
    entity_strategy_note TEXT NOT NULL DEFAULT '',
    rule_change_alert TEXT NOT NULL DEFAULT '',
    rule_before_vs_now TEXT NOT NULL DEFAULT '',
    prereqs_json TEXT NOT NULL DEFAULT '[]',
    fast_steps_json TEXT NOT NULL DEFAULT '[]',
    sources_json TEXT NOT NULL DEFAULT '[]',
    official_portal_url TEXT NOT NULL DEFAULT '',
    hero_image TEXT NOT NULL DEFAULT '',
    side_hustle_json TEXT NOT NULL DEFAULT '{}',
    visual_steps_json TEXT NOT NULL DEFAULT '[]',
    official_links_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    mobile_guide_json TEXT NOT NULL DEFAULT '{}',
    last_verified_at TEXT NOT NULL DEFAULT '2026-11-30',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_opening_tasks (
    id TEXT PRIMARY KEY,
    platform_key TEXT NOT NULL REFERENCES platform_opening_guides(platform_key) ON DELETE CASCADE,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE SET NULL,
    business_entity_id TEXT REFERENCES business_entities(id) ON DELETE SET NULL,
    phone_device_id TEXT NOT NULL DEFAULT '',
    reg_date TEXT NOT NULL DEFAULT '',
    entity_type TEXT NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('personal', 'individual', 'llc')),
    store_name TEXT NOT NULL,
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    prereq_done_json TEXT NOT NULL DEFAULT '[]',
    steps_done_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_opening_task_platform_entity CHECK (
        NOT (platform_key = 'tmall' AND entity_type <> 'llc')
        AND NOT (platform_key IN ('wechat_shop', 'douyin') AND entity_type = 'personal')
    )
);

CREATE INDEX IF NOT EXISTS idx_opening_tasks_platform ON platform_opening_tasks(platform_key, status);
CREATE INDEX IF NOT EXISTS idx_opening_tasks_daily_pace ON platform_opening_tasks(platform_key, reg_date, phone_device_id, legal_person_id);
