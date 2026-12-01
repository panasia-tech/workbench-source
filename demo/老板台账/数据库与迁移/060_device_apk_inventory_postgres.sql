-- ============================================================================
-- 060: 单台手机 20 款双端软件装机统筹台账（已装 / 缺失 / 旧版待升 / 免装）
-- ============================================================================

CREATE TABLE IF NOT EXISTS opening_device_apk_inventory (
    id TEXT PRIMARY KEY,
    phone_device_id TEXT NOT NULL,
    apk_key TEXT NOT NULL,
    install_status TEXT NOT NULL DEFAULT 'missing' CHECK (install_status IN ('installed', 'missing', 'outdated', 'not_required')),
    installed_version TEXT NOT NULL DEFAULT '',
    install_source TEXT NOT NULL DEFAULT 'usb_adb' CHECK (install_source IN ('usb_adb', 'preinstalled', 'manual_checked', 'pending')),
    last_scanned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT NOT NULL DEFAULT '',
    UNIQUE(phone_device_id, apk_key)
);

CREATE INDEX IF NOT EXISTS idx_dev_apk_phone_status ON opening_device_apk_inventory(phone_device_id, install_status);
CREATE INDEX IF NOT EXISTS idx_dev_apk_key_status ON opening_device_apk_inventory(apk_key, install_status);
