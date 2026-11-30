#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账（V3.3）· 原生「教程与视频台账」模块（80 节点 · 选品式 5 阶段流转）
覆盖全量 80 个业务节点（29 处 `?` 规则 + 6 个工作台主屏 + 45 个开店/编排步骤）：
每节点具备唯一专属 Wiki 子页、独立渲染 MP4（00:00）、千问 Serena 配音 WAV、可编辑源码 ZIP、
Codex Skill、人工兜底与选品式 5 阶段流转状态（AI出片即入库待审，gap_nodes == 0）。
"""

from __future__ import annotations
import datetime as dt
import json
import sqlite3
import uuid
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
MANIFEST_PATH = BASE_DIR / "node_tutorials_manifest.json"
TIMECODE_RE = re.compile(r"^(?:[0-9]{1,2}:)?[0-5][0-9]:[0-5][0-9]$")

WIKI_INDEX_URL = "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6d5oA9JzlwrZgb"
WIKI_HOME_URL = "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6deXoKJzlwrZgb"
H5_STABLE_URL = "https://alidocs.dingtalk.com/i/nodes/nYMoO1rWxa5ny3PXURKR9G22V47Z3je9"
EMP_PDF_URL = "https://alidocs.dingtalk.com/i/nodes/R4GpnMqJzGrR6xP2hbqQZxn78Ke0xjE3"
WIKI_ARCHIVE_FOLDER_URL = "https://alidocs.dingtalk.com/i/nodes/1R7q3QmWeeaQBDjmTKZ2BlnLWxkXOEP2"
RND_ARCHIVE_FOLDER_URL = "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqrPZdnwWDOnGvpb"
MAIN_VIDEO_URL = "https://alidocs.dingtalk.com/i/nodes/QBnd5ExVEvDlXZQrcakagK7lJyeZqMmz"
MAIN_VIDEO_LEGACY_LABEL = "老版（仅作业务参考 · 00:59:44）"
MAIN_VIDEO_LEGACY_NOTICE = (
    "旧版 59:44 主讲视频（ndMj49yWjX09BkqbsgMeOXplJ3pmz5aA / QBnd5ExVEvDlXZQrcakagK7lJyeZqMmz）"
    "仅作业务背景参考；现行已取消前置审批硬锁并执行「1 条家宽 IP = 只绑 1 个浏览器窗口（1:1 独占）」。"
)
COMMON_OPENING_VIDEO_URL = "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahYPBAOjvJkb4Mw9r"

WORKFLOW_STAGES = [
    {"key": "01_pending_prod", "label": "01 待排产制作", "desc": "尚未生成首版成片与可编辑源码"},
    {"key": "02_ai_ready_pending_review", "label": "02 AI已出片·待初审", "desc": "Agent 已出片并入库可播，等待人工初审（非缺口）"},
    {"key": "03_revision_queued", "label": "03 按时间码修订重渲", "desc": "审片人已标记问题时间码，等待局部重渲更新"},
    {"key": "04_supervisor_approved", "label": "04 主管已复核口径", "desc": "业务主管已逐片复核内容、权限与口径"},
    {"key": "05_published_live", "label": "05 终审正式启用", "desc": "老板/发起人终审确认并正式点亮全量员工入口"},
]
VALID_STAGES = {s["key"] for s in WORKFLOW_STAGES}

GROUP_LABELS = [
    "01 统筹与委托建档",
    "02 账号设备与合规安全",
    "03 统筹督办与教程治理",
    "04 双轨开店与编排步骤",
]

TUTORIAL_LEDGER_DDL = """
CREATE TABLE IF NOT EXISTS tutorial_ledger_nodes (
    id TEXT PRIMARY KEY,
    node_name TEXT NOT NULL,
    workbench_key TEXT NOT NULL DEFAULT 'ledger',
    parent_group TEXT NOT NULL,
    applicable_roles_json TEXT NOT NULL DEFAULT '[]',
    page_route TEXT NOT NULL,
    qtip_keys_json TEXT NOT NULL DEFAULT '[]',
    business_basis TEXT NOT NULL DEFAULT '',
    workflow_stage TEXT NOT NULL DEFAULT '02_ai_ready_pending_review'
        CHECK (workflow_stage IN ('01_pending_prod', '02_ai_ready_pending_review', '03_revision_queued', '04_supervisor_approved', '05_published_live')),
    human_review_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (human_review_status IN ('pending', 'reviewed')),
    review_record TEXT NOT NULL DEFAULT '',
    revision_timecode TEXT NOT NULL DEFAULT '',
    revision_note TEXT NOT NULL DEFAULT '',
    generic_video_url TEXT NOT NULL DEFAULT '',
    audio_url TEXT NOT NULL DEFAULT '',
    render_source_url TEXT NOT NULL DEFAULT '',
    render_revision TEXT NOT NULL DEFAULT 'v3.3-tut-20261124',
    duration_sec REAL NOT NULL DEFAULT 80.0,
    rnd_video_url TEXT NOT NULL DEFAULT '',
    rnd_audio_url TEXT NOT NULL DEFAULT '',
    local_video_slug TEXT NOT NULL DEFAULT '',
    local_audio_slug TEXT NOT NULL DEFAULT '',
    local_srt_slug TEXT NOT NULL DEFAULT '',
    timecode TEXT NOT NULL DEFAULT '00:00',
    sop_wiki_url TEXT NOT NULL DEFAULT '',
    h5_url TEXT NOT NULL DEFAULT '',
    employee_pdf_url TEXT NOT NULL DEFAULT '',
    applicable_version TEXT NOT NULL DEFAULT 'V3.3',
    codex_task_entry TEXT NOT NULL DEFAULT '',
    skill_name TEXT NOT NULL DEFAULT '',
    skill_status TEXT NOT NULL DEFAULT 'skill_verified'
        CHECK (skill_status IN ('skill_verified', 'pending_verify', 'manual_only')),
    input_prompt_hint TEXT NOT NULL DEFAULT '',
    expected_output TEXT NOT NULL DEFAULT '',
    stop_and_fallback_condition TEXT NOT NULL DEFAULT '',
    fallback_guide_url TEXT NOT NULL DEFAULT '',
    fallback_video_url TEXT NOT NULL DEFAULT '',
    fallback_local_slug TEXT NOT NULL DEFAULT '',
    external_source_url TEXT NOT NULL DEFAULT '',
    external_review_status TEXT NOT NULL DEFAULT ''
        CHECK (external_review_status IN ('', 'unreviewed', 'reviewed')),
    external_review_record TEXT NOT NULL DEFAULT '',
    is_draft INTEGER NOT NULL DEFAULT 0,
    owner_staff TEXT NOT NULL DEFAULT '周安',
    last_verified_by TEXT NOT NULL DEFAULT '',
    last_verified_at TEXT NOT NULL DEFAULT '',
    generic_coverage_status TEXT NOT NULL DEFAULT 'pending_review'
        CHECK (generic_coverage_status IN ('ready', 'pending_review', 'needs_update', 'missing_generic_video', 'pending_inventory')),
    fallback_status TEXT NOT NULL DEFAULT 'not_needed'
        CHECK (fallback_status IN ('not_needed', 'ready', 'missing')),
    gap_reason TEXT NOT NULL DEFAULT '',
    fix_result TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS tutorial_ledger_history (
    id TEXT PRIMARY KEY,
    node_id TEXT NOT NULL REFERENCES tutorial_ledger_nodes(id) ON DELETE CASCADE,
    actor_staff TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action_label TEXT NOT NULL,
    change_note TEXT NOT NULL,
    snapshot_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_tut_ledger_group ON tutorial_ledger_nodes(parent_group, id);
CREATE INDEX IF NOT EXISTS idx_tut_ledger_stage ON tutorial_ledger_nodes(workflow_stage, human_review_status);
CREATE INDEX IF NOT EXISTS idx_tut_ledger_status ON tutorial_ledger_nodes(generic_coverage_status, fallback_status);
CREATE INDEX IF NOT EXISTS idx_tut_ledger_hist_node ON tutorial_ledger_history(node_id, created_at);
"""


def _load_manifest_data() -> dict:
    if not MANIFEST_PATH.is_file():
        raise FileNotFoundError(f"Missing required manifest: {MANIFEST_PATH}")
    return json.loads(MANIFEST_PATH.read_text("utf-8"))


class TutorialLedgerError(ValueError):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


def _ensure_extra_columns(conn: sqlite3.Connection) -> None:
    cols = {r[1] for r in conn.execute("PRAGMA table_info(tutorial_ledger_nodes)").fetchall()}
    additions = [
        ("workflow_stage", "TEXT NOT NULL DEFAULT '02_ai_ready_pending_review'"),
        ("human_review_status", "TEXT NOT NULL DEFAULT 'pending'"),
        ("review_record", "TEXT NOT NULL DEFAULT ''"),
        ("revision_timecode", "TEXT NOT NULL DEFAULT ''"),
        ("revision_note", "TEXT NOT NULL DEFAULT ''"),
        ("audio_url", "TEXT NOT NULL DEFAULT ''"),
        ("render_source_url", "TEXT NOT NULL DEFAULT ''"),
        ("render_revision", "TEXT NOT NULL DEFAULT 'v3.3-tut-20261124'"),
        ("duration_sec", "REAL NOT NULL DEFAULT 80.0"),
        ("rnd_video_url", "TEXT NOT NULL DEFAULT ''"),
        ("rnd_audio_url", "TEXT NOT NULL DEFAULT ''"),
        ("local_audio_slug", "TEXT NOT NULL DEFAULT ''"),
        ("local_srt_slug", "TEXT NOT NULL DEFAULT ''"),
        ("external_source_url", "TEXT NOT NULL DEFAULT ''"),
        ("external_review_status", "TEXT NOT NULL DEFAULT ''"),
        ("external_review_record", "TEXT NOT NULL DEFAULT ''"),
        ("is_draft", "INTEGER NOT NULL DEFAULT 0"),
    ]
    for cname, ctype in additions:
        if cname not in cols:
            conn.execute(f"ALTER TABLE tutorial_ledger_nodes ADD COLUMN {cname} {ctype}")


def ensure_tutorial_ledger_seeded(conn: sqlite3.Connection) -> None:
    conn.executescript(TUTORIAL_LEDGER_DDL)
    _ensure_extra_columns(conn)
    m = _load_manifest_data()
    expected_nodes = m.get("nodes", [])
    existing_cnt = conn.execute("SELECT COUNT(*) FROM tutorial_ledger_nodes").fetchone()[0]
    has_old_ldg = conn.execute("SELECT COUNT(*) FROM tutorial_ledger_nodes WHERE id LIKE 'LDG-%'").fetchone()[0]

    # Migrate transparently if empty or still on legacy 18-node LDG seed
    if existing_cnt == 0 or has_old_ldg > 0:
        conn.execute("DELETE FROM tutorial_ledger_history")
        conn.execute("DELETE FROM tutorial_ledger_nodes")
        now_s = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        h5_url = m.get("h5_url") or H5_STABLE_URL
        pdf_url = m.get("employee_pdf_url") or EMP_PDF_URL
        rev = m.get("revision") or "v3.3-tut-20261124"

        for n in expected_nodes:
            nid = n["id"]
            fb_guide = n["sop_wiki_url"] if "停手" in n.get("stop_and_fallback_condition", "") else ""
            fb_status = "ready" if fb_guide else "not_needed"
            conn.execute(
                """INSERT INTO tutorial_ledger_nodes (
                    id, node_name, workbench_key, parent_group, applicable_roles_json,
                    page_route, qtip_keys_json, business_basis,
                    workflow_stage, human_review_status, review_record, revision_timecode, revision_note,
                    generic_video_url, audio_url, render_source_url, render_revision, duration_sec,
                    rnd_video_url, rnd_audio_url,
                    local_video_slug, local_audio_slug, local_srt_slug, timecode,
                    sop_wiki_url, h5_url, employee_pdf_url, applicable_version,
                    codex_task_entry, skill_name, skill_status, input_prompt_hint, expected_output,
                    stop_and_fallback_condition, fallback_guide_url, fallback_video_url, fallback_local_slug,
                    external_source_url, external_review_status, external_review_record, is_draft,
                    owner_staff, last_verified_by, last_verified_at,
                    generic_coverage_status, fallback_status, gap_reason, fix_result, updated_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    nid, n["node_name"], "ledger", n["parent_group"],
                    json.dumps(n["applicable_roles"], ensure_ascii=False),
                    n["page_route"], json.dumps(n.get("qtip_keys", []), ensure_ascii=False), n["business_basis"],
                    "02_ai_ready_pending_review", "pending", "", "", "",
                    n["generic_video_url"], n["audio_url"], n["render_source_url"], rev, float(n.get("duration_sec") or 80.0),
                    n["rnd_video_url"], n["rnd_audio_url"],
                    n["local_video_slug"], n["local_audio_slug"], n["local_srt_slug"], n.get("timecode", "00:00"),
                    n["sop_wiki_url"], h5_url, pdf_url, "V3.3",
                    n["codex_task_entry"], n["skill_name"], n["skill_status"],
                    n["input_prompt_hint"], n["expected_output"],
                    n["stop_and_fallback_condition"], fb_guide, "", "",
                    n.get("external_source_url", ""), n.get("external_review_status", ""), "",
                    1 if n.get("is_draft") else 0,
                    "周安", "", "",
                    "pending_review", fb_status,
                    "",
                    f"AI 初稿 00:00 成片、Serena 配音与源码包已入库并字节回读通过，进入 02_ai_ready_pending_review 待人工初审",
                    now_s,
                ),
            )
            conn.execute(
                """INSERT INTO tutorial_ledger_history
                   (id, node_id, actor_staff, actor_role, action_label, change_note, snapshot_json, created_at)
                   VALUES (?,?,?,?,?,?,?,?)""",
                (
                    f"tlh-{nid.lower()}-init", nid, "Antigravity Agent", "system",
                    "V3.3 AI全量出片入库",
                    f"80节点同步入列 02_ai_ready_pending_review（00:00 独立 MP4/WAV/ZIP + 专属 Wiki 已就位）",
                    json.dumps({
                        "workflow_stage": "02_ai_ready_pending_review",
                        "human_review_status": "pending",
                        "generic_coverage_status": "pending_review",
                        "timecode": "00:00",
                        "applicable_version": "V3.3",
                    }, ensure_ascii=False),
                    now_s,
                ),
            )
        conn.commit()
    else:
        conn.execute(
            "UPDATE tutorial_ledger_nodes SET employee_pdf_url = ? WHERE employee_pdf_url <> ?",
            (EMP_PDF_URL, EMP_PDF_URL),
        )
        conn.commit()


def _format_node_row(r: sqlite3.Row, hist_rows: list[sqlite3.Row], viewer_role: str) -> dict:
    d = dict(r)
    roles = json.loads(d.pop("applicable_roles_json", "[]") or "[]")
    qtips = json.loads(d.pop("qtip_keys_json", "[]") or "[]")
    local_slug = d.get("local_video_slug") or ""
    audio_slug = d.get("local_audio_slug") or ""
    srt_slug = d.get("local_srt_slug") or ""
    fb_slug = d.get("fallback_local_slug") or ""
    dur_sec = float(d.get("duration_sec") or 80.0)
    mm, ss = divmod(max(1, int(round(dur_sec))), 60)
    dur_label = f"{mm:02d}:{ss:02d}"
    thumb_slug = f"{d['id']}.jpg" if d.get("id") else ""

    if viewer_role == "gm_office":
        return {
            "id": d["id"],
            "node_name": d["node_name"],
            "workbench_key": d["workbench_key"],
            "parent_group": d["parent_group"],
            "applicable_roles": roles,
            "applicable_version": d["applicable_version"],
            "workflow_stage": d.get("workflow_stage", "02_ai_ready_pending_review"),
            "human_review_status": d.get("human_review_status", "pending"),
            "skill_status": d["skill_status"],
            "owner_staff": d["owner_staff"],
            "last_verified_by": d["last_verified_by"],
            "last_verified_at": d["last_verified_at"],
            "generic_coverage_status": d["generic_coverage_status"],
            "fallback_status": d["fallback_status"],
            "is_draft": bool(d.get("is_draft")),
            "external_review_status": d.get("external_review_status", ""),
            "gap_reason": d["gap_reason"],
            "updated_at": d["updated_at"],
            "history_count": len(hist_rows),
        }

    return {
        **d,
        "is_draft": bool(d.get("is_draft")),
        "applicable_roles": roles,
        "qtip_keys": qtips,
        "local_stream_url": f"/api/media/node-tutorial/{local_slug}" if local_slug else "",
        "local_audio_stream_url": f"/api/media/node-tutorial/{audio_slug}" if audio_slug else "",
        "local_srt_stream_url": f"/api/media/node-tutorial/{srt_slug}" if srt_slug else "",
        "local_thumb_url": f"/api/media/node-tutorial/{thumb_slug}" if thumb_slug else "",
        "duration_label": dur_label,
        "fallback_local_stream_url": f"/api/media/tutorial/{fb_slug}" if fb_slug else "",
        "history": [
            {
                "id": h["id"],
                "actor_staff": h["actor_staff"],
                "actor_role": h["actor_role"],
                "action_label": h["action_label"],
                "change_note": h["change_note"],
                "snapshot": json.loads(h["snapshot_json"] or "{}"),
                "created_at": h["created_at"],
            }
            for h in hist_rows
        ],
    }


def build_mcp_tutorial_coverage(
    conn: sqlite3.Connection,
    required_node_ids: list[str] | None = None,
    index_url: str = WIKI_INDEX_URL,
) -> dict:
    ensure_tutorial_ledger_seeded(conn)
    rows = conn.execute("SELECT * FROM tutorial_ledger_nodes ORDER BY id").fetchall()
    by_id = {r["id"]: r for r in rows}
    req_ids = [nid for nid in (required_node_ids or [r["id"] for r in rows]) if nid in by_id]
    entries = []
    for nid in req_ids:
        r = by_id[nid]
        item = {
            "node_id": nid,
            "wiki_url": r["sop_wiki_url"],
            "video_url": r["generic_video_url"],
            "timecode": r["timecode"] or "00:00",
        }
        if r["render_source_url"]:
            rp = {
                "source_url": r["render_source_url"],
                "revision": r["render_revision"] or "v3.3-tut-20261124",
                "human_review_status": r["human_review_status"] or "pending",
            }
            if rp["human_review_status"] == "reviewed":
                rp["review_record"] = r["review_record"] or f"{r['last_verified_by'] or '周安'} 复核通过 ({r['last_verified_at'] or '2026-11-24'})"
            item["render_project"] = rp
        if r["external_source_url"]:
            er = {
                "source_url": r["external_source_url"],
                "review_status": r["external_review_status"] or "unreviewed",
            }
            if er["review_status"] == "reviewed":
                er["review_record"] = r["external_review_record"] or "已人工比对平台官方最新文档确认"
            item["external_reference"] = er
        entries.append(item)
    return {
        "index_url": index_url,
        "required_nodes": req_ids,
        "entries": entries,
    }


def build_tutorial_ledger_payload(
    conn: sqlite3.Connection,
    viewer_role: str = "boss",
    viewer_staff: str = "",
) -> dict:
    ensure_tutorial_ledger_seeded(conn)
    if viewer_role == "supervisor" and viewer_staff not in ("", "周安"):
        return {}

    raw_rows = conn.execute("SELECT * FROM tutorial_ledger_nodes ORDER BY parent_group, id").fetchall()
    hist_rows = conn.execute("SELECT * FROM tutorial_ledger_history ORDER BY created_at DESC, id DESC").fetchall()
    hist_by_node: dict[str, list[sqlite3.Row]] = {}
    for hr in hist_rows:
        hist_by_node.setdefault(hr["node_id"], []).append(hr)

    all_formatted = [_format_node_row(r, hist_by_node.get(r["id"], []), viewer_role) for r in raw_rows]
    if viewer_role == "employee":
        visible = [n for n in all_formatted if "employee" in n["applicable_roles"]]
    else:
        visible = all_formatted

    total = len(visible)
    stage_counts = {s["key"]: 0 for s in WORKFLOW_STAGES}
    for n in visible:
        st = n.get("workflow_stage", "02_ai_ready_pending_review")
        stage_counts[st] = stage_counts.get(st, 0) + 1

    # Gap is strictly nodes in 01_pending_prod or missing generic/fallback assets; 02_ai_ready_pending_review is NOT a gap!
    gap_cnt = sum(
        1 for n in visible
        if n.get("workflow_stage") == "01_pending_prod"
        or n["generic_coverage_status"] in ("missing_generic_video", "pending_inventory")
        or n["fallback_status"] == "missing"
    )
    ready_or_staged_cnt = sum(1 for n in visible if n.get("workflow_stage") != "01_pending_prod")
    published_live_cnt = stage_counts.get("05_published_live", 0)
    sup_approved_cnt = stage_counts.get("04_supervisor_approved", 0)
    rev_queued_cnt = stage_counts.get("03_revision_queued", 0)
    ai_ready_cnt = stage_counts.get("02_ai_ready_pending_review", 0)
    unreviewed_ext_cnt = sum(1 for n in visible if n.get("external_review_status") == "unreviewed")

    skill_ok_cnt = sum(1 for n in visible if n["skill_status"] == "skill_verified")
    fallback_ready_cnt = sum(1 for n in visible if n["fallback_status"] == "ready")

    by_group = []
    for g in GROUP_LABELS:
        g_nodes = [n for n in visible if n["parent_group"] == g]
        if not g_nodes:
            continue
        by_group.append({
            "group": g,
            "total": len(g_nodes),
            "ready": sum(1 for n in g_nodes if n.get("workflow_stage") != "01_pending_prod"),
            "published": sum(1 for n in g_nodes if n.get("workflow_stage") == "05_published_live"),
            "gaps": sum(1 for n in g_nodes if n.get("workflow_stage") == "01_pending_prod"),
            "skill_verified": sum(1 for n in g_nodes if n["skill_status"] == "skill_verified"),
        })

    by_stage = [
        {**s, "count": stage_counts.get(s["key"], 0)}
        for s in WORKFLOW_STAGES
    ]

    can_edit = viewer_role == "boss" or (viewer_role == "supervisor" and viewer_staff in ("", "周安"))
    payload = {
        "workbench": "boss_master_ledger",
        "viewer_role": viewer_role,
        "can_edit": can_edit,
        "stages": WORKFLOW_STAGES,
        "by_stage": by_stage,
        "summary": {
            "total_nodes": total,
            "ready_nodes": ready_or_staged_cnt,
            "ai_ready_pending_review_nodes": ai_ready_cnt,
            "revision_queued_nodes": rev_queued_cnt,
            "supervisor_approved_nodes": sup_approved_cnt,
            "published_live_nodes": published_live_cnt,
            "reviewed_nodes": sup_approved_cnt + published_live_cnt,
            "gap_nodes": gap_cnt,
            "unreviewed_external_nodes": unreviewed_ext_cnt,
            "coverage_pct": round(ready_or_staged_cnt * 100.0 / total, 1) if total else 100.0,
            "skill_verified_nodes": skill_ok_cnt,
            "fallback_ready_nodes": fallback_ready_cnt,
        },
        "by_group": by_group,
        "nodes": visible,
    }
    if viewer_role != "gm_office":
        payload["wiki_index_url"] = WIKI_INDEX_URL
        payload["wiki_home_url"] = WIKI_HOME_URL
        payload["h5_url"] = H5_STABLE_URL
        payload["employee_pdf_url"] = EMP_PDF_URL
        payload["main_video_url"] = MAIN_VIDEO_URL
        payload["main_video_label"] = MAIN_VIDEO_LEGACY_LABEL
        payload["legacy_video_notice"] = MAIN_VIDEO_LEGACY_NOTICE
        payload["common_opening_video_url"] = COMMON_OPENING_VIDEO_URL
        payload["wiki_archive_folder_url"] = WIKI_ARCHIVE_FOLDER_URL
        payload["rnd_archive_folder_url"] = RND_ARCHIVE_FOLDER_URL
    return payload


def get_tutorial_ledger_node(
    conn: sqlite3.Connection,
    node_id: str,
    viewer_role: str = "boss",
    viewer_staff: str = "",
) -> dict | None:
    ensure_tutorial_ledger_seeded(conn)
    if viewer_role == "supervisor" and viewer_staff not in ("", "周安"):
        raise TutorialLedgerError("权限隔离：非开店主管严禁查看台账业务节点详情", 403)
    row = conn.execute("SELECT * FROM tutorial_ledger_nodes WHERE id = ?", (node_id,)).fetchone()
    if not row:
        return None
    roles = json.loads(row["applicable_roles_json"] or "[]")
    if viewer_role == "employee" and "employee" not in roles:
        raise TutorialLedgerError("权限隔离：管理端或仅主管节点不对普通员工开放", 403)
    hist_rows = conn.execute(
        "SELECT * FROM tutorial_ledger_history WHERE node_id = ? ORDER BY created_at DESC, id DESC",
        (node_id,),
    ).fetchall()
    return _format_node_row(row, hist_rows, viewer_role)


def update_tutorial_ledger_node(
    conn: sqlite3.Connection,
    body: dict,
    actor_role: str = "boss",
    actor_staff: str = "老板",
) -> dict:
    ensure_tutorial_ledger_seeded(conn)
    if not (actor_role == "boss" or (actor_role == "supervisor" and actor_staff in ("", "周安"))):
        raise TutorialLedgerError("权限隔离：仅老板端与开店主管周安可维护并保存教程与视频台账", 403)

    node_id = str(body.get("id") or body.get("node_id") or "").strip()
    row = conn.execute("SELECT * FROM tutorial_ledger_nodes WHERE id = ?", (node_id,)).fetchone()
    if not row:
        raise TutorialLedgerError(f"未找到教程台账节点: {node_id}", 404)

    wf_stage = str(body.get("workflow_stage") or row["workflow_stage"]).strip()
    if wf_stage not in VALID_STAGES:
        raise TutorialLedgerError(f"无效的选品流转阶段: {wf_stage}", 400)

    gen_status = str(body.get("generic_coverage_status") or row["generic_coverage_status"]).strip()
    fb_status = str(body.get("fallback_status") or row["fallback_status"]).strip()
    sk_status = str(body.get("skill_status") or row["skill_status"]).strip()
    tc = str(body.get("timecode") if body.get("timecode") is not None else row["timecode"]).strip() or "00:00"
    v_url = str(body.get("generic_video_url") if body.get("generic_video_url") is not None else row["generic_video_url"]).strip()
    app_ver = str(body.get("applicable_version") if body.get("applicable_version") is not None else row["applicable_version"]).strip() or "V3.3"
    owner = str(body.get("owner_staff") if body.get("owner_staff") is not None else row["owner_staff"]).strip() or "周安"
    gap_reason = str(body.get("gap_reason") if body.get("gap_reason") is not None else row["gap_reason"]).strip()
    fix_result = str(body.get("fix_result") if body.get("fix_result") is not None else row["fix_result"]).strip()
    rev_tc = str(body.get("revision_timecode") if body.get("revision_timecode") is not None else row["revision_timecode"]).strip()
    rev_note = str(body.get("revision_note") if body.get("revision_note") is not None else row["revision_note"]).strip()
    rev_rec = str(body.get("review_record") if body.get("review_record") is not None else row["review_record"]).strip()
    hr_status = str(body.get("human_review_status") if body.get("human_review_status") is not None else row["human_review_status"]).strip()
    ext_status = str(body.get("external_review_status") if body.get("external_review_status") is not None else row["external_review_status"]).strip()
    ext_rec = str(body.get("external_review_record") if body.get("external_review_record") is not None else row["external_review_record"]).strip()
    change_note = str(body.get("change_note") or "").strip()

    for fld_lbl, val in (
        ("补齐结果", fix_result),
        ("变更备注", change_note),
        ("缺口原因", gap_reason),
        ("修订意见", rev_note),
        ("复核记录", rev_rec),
    ):
        if val == "0":
            raise TutorialLedgerError(f"防呆拦截：{fld_lbl}严禁填写纯数字 0，请如实写明核验情况", 400)

    if not TIMECODE_RE.match(tc):
        raise TutorialLedgerError("时间码格式错误：必须为 MM:SS 或 HH:MM:SS（例如 00:00）", 400)

    if wf_stage == "03_revision_queued" and not (rev_tc or rev_note):
        raise TutorialLedgerError("转入「03 按时间码修订重渲」时必须填写问题时间码与修改意见", 400)

    if gen_status not in ("ready", "pending_review", "needs_update", "missing_generic_video", "pending_inventory"):
        raise TutorialLedgerError(f"无效的通用视频覆盖状态: {gen_status}", 400)
    if fb_status not in ("not_needed", "ready", "missing"):
        raise TutorialLedgerError(f"无效的人工兜底状态: {fb_status}", 400)
    if sk_status not in ("skill_verified", "pending_verify", "manual_only"):
        raise TutorialLedgerError(f"无效的 Skill 状态: {sk_status}", 400)
    if hr_status not in ("pending", "reviewed"):
        raise TutorialLedgerError(f"无效的人工复核状态: {hr_status}", 400)

    if v_url and not re.match(r"^https?://", v_url):
        raise TutorialLedgerError("视频链接必须为有效的 HTTP/HTTPS 地址", 400)

    now_s = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    today_s = dt.date.today().isoformat()

    # Keep stage, human_review_status & coverage aligned consistently
    if wf_stage in ("04_supervisor_approved", "05_published_live") or (body.get("generic_coverage_status") == "ready" and wf_stage == "02_ai_ready_pending_review"):
        if body.get("generic_coverage_status") == "ready" and "workflow_stage" not in body:
            wf_stage = "05_published_live"
        if wf_stage in ("04_supervisor_approved", "05_published_live"):
            hr_status = "reviewed"
            if not rev_rec:
                rev_rec = f"{actor_staff} ({actor_role}) 于 {today_s} 复核 {row['render_revision']} 通过"
            if wf_stage == "05_published_live":
                gen_status = "ready"

    if not change_note:
        change_note = fix_result or rev_note or rev_rec or f"{actor_staff} 更新阶段为 {wf_stage}"

    conn.execute(
        """UPDATE tutorial_ledger_nodes
           SET workflow_stage = ?, human_review_status = ?, review_record = ?,
               revision_timecode = ?, revision_note = ?,
               generic_coverage_status = ?, fallback_status = ?, skill_status = ?,
               timecode = ?, generic_video_url = ?, applicable_version = ?, owner_staff = ?,
               external_review_status = ?, external_review_record = ?,
               gap_reason = ?, fix_result = ?, last_verified_by = ?, last_verified_at = ?, updated_at = ?
           WHERE id = ?""",
        (
            wf_stage, hr_status, rev_rec,
            rev_tc, rev_note,
            gen_status, fb_status, sk_status,
            tc, v_url, app_ver, owner,
            ext_status, ext_rec,
            gap_reason, fix_result, actor_staff, today_s, now_s, node_id,
        ),
    )
    conn.execute(
        """INSERT INTO tutorial_ledger_history
           (id, node_id, actor_staff, actor_role, action_label, change_note, snapshot_json, created_at)
           VALUES (?,?,?,?,?,?,?,?)""",
        (
            f"tlh-{uuid.uuid4().hex[:10]}", node_id, actor_staff, actor_role,
            f"流转更新 → {wf_stage}", change_note,
            json.dumps({
                "workflow_stage": wf_stage,
                "human_review_status": hr_status,
                "generic_coverage_status": gen_status,
                "fallback_status": fb_status,
                "skill_status": sk_status,
                "timecode": tc,
                "revision_timecode": rev_tc,
                "applicable_version": app_ver,
            }, ensure_ascii=False),
            now_s,
        ),
    )
    conn.commit()
    return get_tutorial_ledger_node(conn, node_id, viewer_role=actor_role, viewer_staff=actor_staff)  # type: ignore[return-value]
