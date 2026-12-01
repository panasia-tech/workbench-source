-- ============================================================================
-- 059: 开店全生命周期中心（双端本地APK仓库 · 华为/小米USB开发者授权 · ADB批量装机 · 本地RPA自动注册）
-- ============================================================================

CREATE TABLE IF NOT EXISTS opening_apk_packages (
    apk_key TEXT PRIMARY KEY,
    platform_key TEXT NOT NULL,
    platform_name TEXT NOT NULL,
    app_role TEXT NOT NULL CHECK (app_role IN ('client', 'merchant')),
    app_name TEXT NOT NULL,
    package_name TEXT NOT NULL,
    version_name TEXT NOT NULL DEFAULT '1.0.0',
    size_mb INTEGER NOT NULL DEFAULT 150,
    sha256_short TEXT NOT NULL DEFAULT '',
    local_cache_path TEXT NOT NULL DEFAULT '',
    cache_status TEXT NOT NULL DEFAULT 'verified' CHECK (cache_status IN ('verified', 'updating')),
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS opening_adb_batches (
    id TEXT PRIMARY KEY,
    batch_name TEXT NOT NULL,
    brand_scope TEXT NOT NULL DEFAULT 'all' CHECK (brand_scope IN ('xiaomi', 'huawei', 'mixed', 'all')),
    device_ids_json TEXT NOT NULL DEFAULT '[]',
    apk_keys_json TEXT NOT NULL DEFAULT '[]',
    apk_count INTEGER NOT NULL DEFAULT 0,
    device_count INTEGER NOT NULL DEFAULT 0,
    saved_wifi_mb INTEGER NOT NULL DEFAULT 0,
    saved_minutes INTEGER NOT NULL DEFAULT 0,
    adb_script TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'installing', 'completed')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS opening_rpa_runs (
    id TEXT PRIMARY KEY,
    run_title TEXT NOT NULL,
    phone_device_id TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT 'xiaomi' CHECK (brand IN ('xiaomi', 'huawei')),
    legal_person_id TEXT NOT NULL DEFAULT '',
    entity_type TEXT NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('personal', 'individual', 'llc')),
    reg_date TEXT NOT NULL DEFAULT '',
    platform_keys_json TEXT NOT NULL DEFAULT '[]',
    current_idx INTEGER NOT NULL DEFAULT 0,
    current_platform TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'running_autofill' CHECK (status IN ('running_autofill', 'waiting_human_face', 'completed', 'paused')),
    human_prompt TEXT NOT NULL DEFAULT '',
    saved_minutes INTEGER NOT NULL DEFAULT 0,
    assigned_staff TEXT NOT NULL DEFAULT '赵宇',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_apk_plat_role ON opening_apk_packages(platform_key, app_role, sort_order);
CREATE INDEX IF NOT EXISTS idx_adb_batch_status ON opening_adb_batches(status, brand_scope);
CREATE INDEX IF NOT EXISTS idx_rpa_runs_pace ON opening_rpa_runs(phone_device_id, reg_date, status);
