-- 049_store_merchandise_and_homepage_crawl_postgres.sql
-- 模块说明：新增店铺在卖商品快捷登记字段（selling_category / selling_items / store_url）与店铺主页抓取快照表（store_homepage_snapshots）

ALTER TABLE platform_accounts
    ADD COLUMN IF NOT EXISTS selling_category VARCHAR(64) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS selling_items TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS store_url TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS homepage_crawl_status VARCHAR(24) NOT NULL DEFAULT 'never',
    ADD COLUMN IF NOT EXISTS homepage_title VARCHAR(255) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS homepage_bio TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS homepage_cover_url TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS homepage_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS homepage_crawled_at VARCHAR(32) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS homepage_crawl_note TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS store_homepage_snapshots (
    id                  VARCHAR(64) PRIMARY KEY,
    platform_account_id VARCHAR(64) NOT NULL REFERENCES platform_accounts(id) ON DELETE CASCADE,
    store_url           TEXT NOT NULL,
    crawl_status        VARCHAR(24) NOT NULL DEFAULT 'ok'
                            CHECK (crawl_status IN ('ok', 'login_required', 'failed')),
    http_status         INTEGER NOT NULL DEFAULT 0,
    page_title          VARCHAR(255) NOT NULL DEFAULT '',
    page_bio            TEXT NOT NULL DEFAULT '',
    cover_url           TEXT NOT NULL DEFAULT '',
    extracted_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    raw_excerpt         TEXT NOT NULL DEFAULT '',
    crawl_note          TEXT NOT NULL DEFAULT '',
    crawled_by          VARCHAR(64) NOT NULL DEFAULT '',
    crawled_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_home_snap_pa
    ON store_homepage_snapshots (platform_account_id, crawled_at DESC);
