-- 048_native_tutorial_video_ledger_postgres.sql
-- 模块说明：V3.3 新增「教程与视频台账」原生两张核心表，追踪全量 80 个业务节点的选品式 5 阶段流转、
-- 独立成片 MP4 + 千问 Serena 配音 WAV + 可编辑源码 ZIP、00:00 时间码、专属 Wiki/H5/PDF、
-- Codex Skill 核验状态、人工兜底与第三方未审提示，对齐 prepare_demo_dispatch 的 tutorial_coverage 结构。

CREATE TABLE IF NOT EXISTS tutorial_ledger_nodes (
    id                          VARCHAR(32) PRIMARY KEY,
    node_name                   VARCHAR(160) NOT NULL,
    workbench_key               VARCHAR(32) NOT NULL DEFAULT 'ledger',
    parent_group                VARCHAR(96) NOT NULL,
    applicable_roles_json       JSONB NOT NULL DEFAULT '[]'::jsonb,
    page_route                  VARCHAR(64) NOT NULL,
    qtip_keys_json              JSONB NOT NULL DEFAULT '[]'::jsonb,
    business_basis              TEXT NOT NULL DEFAULT '',
    workflow_stage              VARCHAR(32) NOT NULL DEFAULT '02_ai_ready_pending_review'
                                    CHECK (workflow_stage IN ('01_pending_prod', '02_ai_ready_pending_review', '03_revision_queued', '04_supervisor_approved', '05_published_live')),
    human_review_status         VARCHAR(16) NOT NULL DEFAULT 'pending'
                                    CHECK (human_review_status IN ('pending', 'reviewed')),
    review_record               TEXT NOT NULL DEFAULT '',
    revision_timecode           VARCHAR(32) NOT NULL DEFAULT '',
    revision_note               TEXT NOT NULL DEFAULT '',
    generic_video_url           TEXT NOT NULL DEFAULT '',
    audio_url                   TEXT NOT NULL DEFAULT '',
    render_source_url           TEXT NOT NULL DEFAULT '',
    render_revision             VARCHAR(48) NOT NULL DEFAULT 'v3.3-tut-20261124',
    rnd_video_url               TEXT NOT NULL DEFAULT '',
    rnd_audio_url               TEXT NOT NULL DEFAULT '',
    local_video_slug            VARCHAR(64) NOT NULL DEFAULT '',
    local_audio_slug            VARCHAR(64) NOT NULL DEFAULT '',
    local_srt_slug              VARCHAR(64) NOT NULL DEFAULT '',
    timecode                    VARCHAR(16) NOT NULL DEFAULT '00:00',
    sop_wiki_url                TEXT NOT NULL DEFAULT '',
    h5_url                      TEXT NOT NULL DEFAULT '',
    employee_pdf_url            TEXT NOT NULL DEFAULT '',
    applicable_version          VARCHAR(32) NOT NULL DEFAULT 'V3.3',
    codex_task_entry            TEXT NOT NULL DEFAULT '',
    skill_name                  VARCHAR(128) NOT NULL DEFAULT '',
    skill_status                VARCHAR(24) NOT NULL DEFAULT 'skill_verified'
                                    CHECK (skill_status IN ('skill_verified', 'pending_verify', 'manual_only')),
    input_prompt_hint           TEXT NOT NULL DEFAULT '',
    expected_output             TEXT NOT NULL DEFAULT '',
    stop_and_fallback_condition TEXT NOT NULL DEFAULT '',
    fallback_guide_url          TEXT NOT NULL DEFAULT '',
    fallback_video_url          TEXT NOT NULL DEFAULT '',
    fallback_local_slug         VARCHAR(64) NOT NULL DEFAULT '',
    external_source_url         TEXT NOT NULL DEFAULT '',
    external_review_status      VARCHAR(16) NOT NULL DEFAULT ''
                                    CHECK (external_review_status IN ('', 'unreviewed', 'reviewed')),
    external_review_record      TEXT NOT NULL DEFAULT '',
    is_draft                    BOOLEAN NOT NULL DEFAULT FALSE,
    owner_staff                 VARCHAR(64) NOT NULL DEFAULT '周安',
    last_verified_by            VARCHAR(64) NOT NULL DEFAULT '',
    last_verified_at            VARCHAR(32) NOT NULL DEFAULT '',
    generic_coverage_status     VARCHAR(32) NOT NULL DEFAULT 'pending_review'
                                    CHECK (generic_coverage_status IN ('ready', 'pending_review', 'needs_update', 'missing_generic_video', 'pending_inventory')),
    fallback_status             VARCHAR(24) NOT NULL DEFAULT 'not_needed'
                                    CHECK (fallback_status IN ('not_needed', 'ready', 'missing')),
    gap_reason                  TEXT NOT NULL DEFAULT '',
    fix_result                  TEXT NOT NULL DEFAULT '',
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutorial_ledger_history (
    id              VARCHAR(64) PRIMARY KEY,
    node_id         VARCHAR(32) NOT NULL REFERENCES tutorial_ledger_nodes(id) ON DELETE CASCADE,
    actor_staff     VARCHAR(64) NOT NULL,
    actor_role      VARCHAR(32) NOT NULL,
    action_label    VARCHAR(96) NOT NULL,
    change_note     TEXT NOT NULL DEFAULT '',
    snapshot_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tut_ledger_group
    ON tutorial_ledger_nodes (parent_group, id);

CREATE INDEX IF NOT EXISTS idx_tut_ledger_stage
    ON tutorial_ledger_nodes (workflow_stage, human_review_status);

CREATE INDEX IF NOT EXISTS idx_tut_ledger_status
    ON tutorial_ledger_nodes (generic_coverage_status, fallback_status);

CREATE INDEX IF NOT EXISTS idx_tut_ledger_hist_node
    ON tutorial_ledger_history (node_id, created_at DESC);
