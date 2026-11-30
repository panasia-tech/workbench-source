-- 047_anomaly_triage_tickets_and_tutorial_media_postgres.sql
-- 模块说明：V3.2 新增跨端异常分类分诊处置工单表（支持店铺/手机卡/家宽指纹窗/设备定位公司网/开店卡点/合规年报 6 大分类），
-- 配合员工端手把手教学视频流式点播（HTTP 206 Range）及步骤内嵌视频映射（不改变既有治理视频点亮门禁）。

CREATE TABLE IF NOT EXISTS anomaly_tickets (
    id          VARCHAR(64) PRIMARY KEY,
    anomaly_key VARCHAR(128) NOT NULL UNIQUE,
    category    VARCHAR(32) NOT NULL,
    sub_type    VARCHAR(64) NOT NULL,
    node_code   VARCHAR(64) NOT NULL DEFAULT '',
    action_kind VARCHAR(64) NOT NULL DEFAULT '',
    reported_by VARCHAR(64) NOT NULL DEFAULT '',
    note        TEXT NOT NULL DEFAULT '',
    status      VARCHAR(24) NOT NULL DEFAULT 'submitted'
                    CHECK (status IN ('open', 'submitted', 'in_progress', 'resolved')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anomaly_tickets_cat
    ON anomaly_tickets (category, status);

CREATE INDEX IF NOT EXISTS idx_anomaly_tickets_node
    ON anomaly_tickets (node_code);

-- 服务端接口配套契约（详见 anomaly_engine.py / tutorial_media_catalog.py / ledger_server.py）：
-- 1. GET  /api/anomalies                支持 category/sub_type/severity/scope/ticket_state/q/page/page_size 分诊查询；
--                                       employee 视角强制对手机号 (156****3101) 与家宽 IP (115.236.*.***) 脱敏并剥离 compliance 分类；
--                                       gm_office 及非开店业务主管硬返 HTTP 403。
-- 2. POST /api/anomalies/report-action  异常工单提报与处置登记（禁止 note 留空或填 "0"），写入 anomaly_tickets。
-- 3. GET  /api/tutorials/video-library  返回全流程 16:27 主课、19 分章短片、4 个专项排障短片与员工端操作导览清单。
-- 4. GET  /api/media/tutorial/<slug>    基于白名单安全路径校验的 HTTP 206 Partial Content Range 视频流点播接口。
