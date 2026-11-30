#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
销售工作台（含外部客服 V3 单应用合入）· 原生「教程与视频台账」API 模块 (2026-11-24)
零第三方依赖：SQLite (WAL) + 服务端岗位 RBAC（外部客服独立视图与物理隔离）+ 修订历史审计。
统一挂载于销售工作台 h5_server.py (/api/tutorials/*)。
"""
from __future__ import annotations

import copy
import datetime
import hashlib
import json
import os
import re
import sqlite3
import threading
from urllib.parse import parse_qs, unquote, urlparse

RELEASE_VERSION = "V6.4-20261125-l1l2l3-67nodes"
CS_TUTORIAL_VERSION = "V6.2-CS-HANDDRAWN-20261125"
SEED_VERSION_BASE = "2026-11-26.1-sales89-l1l2l3-dualslot"
HERE_DIR = os.path.dirname(os.path.abspath(__file__))
SEED_67_PATH = os.path.join(HERE_DIR, "sales_l1l2l3_67_seed.json")
try:
    with open(SEED_67_PATH, "rb") as _fp:
        _SEED_67_SIG = hashlib.sha256(_fp.read()).hexdigest()[:12]
except Exception:
    _SEED_67_SIG = "missing"
SEED_VERSION = f"{SEED_VERSION_BASE}-{_SEED_67_SIG}"
RUNTIME_DIR = os.environ.get(
    "CS_RUNTIME_DIR",
    os.path.expanduser("~/Library/Caches/panasia-gallery-stitch-20261113"),
)
os.makedirs(RUNTIME_DIR, exist_ok=True)
DB_PATH = os.path.join(RUNTIME_DIR, "tutorial_ledger.sqlite")
DB_LOCK = threading.Lock()

# 已实核存在的钉钉 Wiki 稳定节点（Step 6 新建索引/员工PDF后会回填更新常量）
WIKI_NODES = {
    "sales_home": "y20BglGWO2ZB6yQRiDlD25R08A7depqY",
    "sales_spec": "OG9lyrgJPzaqQx70uPBPb5E0WzN67Mw4",
    "sales_ai_manual": "b9Y4gmKWrP5pynLDTrpKDOd1JGXn6lpz",
    "sales_h5": "MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
    "shared_intro_video": "P0MALyR8kl5DyXpYsMEM4ky4W3bzYmDO",
    "main_video": "P0MALyR8kl5DyXpYsMEM4e6gW3bzYmDO",  # 老版（仅作业务参考）57:33
    "cs_video": "P0MALyR8kl5DyXpYsMZd5O1vW3bzYmDO",
    "change_video": "7QG4Yx2JpL5rPazvcpYpObj7J9dEq3XD",
    "ui_charter": "1OQX0akWmxAM02eyfNoOlbyn8GlDd3mE",
    "ui_error_report": "l6Pm2Db8D49lkzyNiyGG4Egz8xLq0Ee4",
    "dev_norm": "vNG4YZ7JnPBj0zyKToEXK4qXW2LD0oRE",
    "handoff": "OG9lyrgJPzaqQx70uPpL1XBLWzN67Mw4",
    "listing": "b9Y4gmKWrP5pynLDTr5qypZZJGXn6lpz",
    "role": "G53mjyd80pDo1GmEczkEP0NX86zbX04v",
    "manual": "X6GRezwJlA5gBpx3ujbqmk5L8dqbropQ",
    "dual_lib": "1DKw2zgV2PMoYdjETdA3Re508B5r9YAn",
    "tutorial_index": "GZLxjv9VGqMl2mDpIqYNLrrO86EDybno",
    "employee_pdf": "GZLxjv9VGqMl2mDpIqYNLrrO86EDybno",  # 原旧版PDF已按无萌宠红线清理，统一指向无萌宠合规节点索引
}


def wiki_url(key_or_id: str) -> str:
    nid = WIKI_NODES.get(key_or_id, key_or_id)
    return f"https://alidocs.dingtalk.com/i/nodes/{nid}" if nid else ""


OUTSOURCE_ACTORS = {"outsource_lu", "outsource_zhang", "outsource_wang", "cs_newbie", "newbie_cs"}
SUPERVISOR_ACTORS = {"admin", "supervisor", "boss", "heyucheng", "xuweinan"}

SEED_NODES = [
    {
        "node_id": "SALES-SHARED-00",
        "parent_group": "00｜公司共用开场与跨台交接",
        "title": "公司共用开场：实物链+虚拟链双链全貌与五台交接",
        "workbench": "销售工作台",
        "scope": "shared",
        "roles": [
            "销售业务员",
            "销售主管",
            "外部外包客服",
            "跨台研发参考"
        ],
        "route_entry": "#/today",
        "help_keys": [
            "shared-overview",
            "handoff",
            "rd-main",
            "help"
        ],
        "business_basis": "适用岗位：全体新老同事（采购 / 仓管 / 销售 / 外部客服 / 主管 / 研发）｜ 共用总览",
        "owner": "何雨诚（发起）/ 销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/NkDwLng8ZLDqxG6gcpxnwpOBVKMEvZBY",
        "video_title": "SALES-SHARED-00｜公司共用开场：实物链+虚拟链双链全貌与五台交接（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahY4AvAEoJkb4Mw9r",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/today → 点击标题旁「？」→ 播放 SALES-SHARED-00 独立短片或复制 Codex 交办词",
        "skill_name": "panasia-cross-workbench-overview",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-SHARED-00：请对照五台交接红线，核对当前单据/线索在采购、仓管、销售、客服和老板台账之间的上下游状态与缺口责任人。」",
        "expected_evidence": "明确上游输入材料、下游交付对象、异常升级责任人与 409 状态互锁核验结论。",
        "manual_trigger": "新员工首日不熟边界 → 去 #/learn / 跨工作台状态冲突 → 报主管仲裁 / 系统 Bug 或新需求 → 点「提给开发」",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahY4AvAEoJkb4Mw9r",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/NkDwLng8ZLDqxG6gcpxnwpOBVKMEvZBY",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/1OQX0akWmxAM02eyfNv9Qord8GlDd3mE",
        "local_video_url": "/videos/nodes/SALES-SHARED-00.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-TODAY-01",
        "parent_group": "01｜日常待办与新人入门",
        "title": "「今天」红黄绿任务箱、改派交接、60 秒协同与选品日报",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/today",
        "help_keys": [
            "today",
            "d-count",
            "d-list",
            "d-comm",
            "d-team",
            "d-collab",
            "d-imgtask",
            "d-progress",
            "d-plan",
            "d-assign",
            "d-picks",
            "d-dev",
            "d-exc",
            "d-hist",
            "d-ent"
        ],
        "business_basis": "适用岗位：销售业务员 / 销售主管 ｜ 入口：工作 → 今天",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0nkjlo8A7depqY",
        "video_title": "SALES-TODAY-01｜「今天」红黄绿任务箱、改派交接、60 秒协同与选品日报（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/Amq4vjg890zlavOESYP0yj7GJ3kdP0wQ",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/today → 点击标题旁「？」→ 播放 SALES-TODAY-01 独立短片或复制 Codex 交办词",
        "skill_name": "sales-today-dispatch-guard",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-TODAY-01：请帮我盘点名下今日红灯任务优先级，核对改派任务的三项交接上下文是否完整，确认无无人认领的 60 秒协同请求。」",
        "expected_evidence": "红灯待办清零截图、改派后原负责人失权留痕记录、当天选品日报提交成功回执。",
        "manual_trigger": "任务明显派错人 → 找主管「换人（例外）」 / 业务规则书里没写 → 点「遇到没见过的情况」 / 页面按钮或数据报红报错 → 点「提给开发」",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/Amq4vjg890zlavOESYP0yj7GJ3kdP0wQ",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0nkjlo8A7depqY",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/7QG4Yx2JpL5rPazvcpgR5mp2J9dEq3XD",
        "local_video_url": "/videos/nodes/SALES-TODAY-01.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-LEARN-02",
        "parent_group": "01｜日常待办与新人入门",
        "title": "新人三关模拟练习（实物/虚拟/服务）与岗前解锁门禁",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "新入职销售",
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/learn",
        "help_keys": [
            "learn",
            "learn-practice",
            "learn-video"
        ],
        "business_basis": "适用岗位：新同事 / 销售业务员 / 主管 ｜ 入口：帮助 → 学",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/X6GRezwJlA5gBpx3ujrLb15w8dqbropQ",
        "video_title": "SALES-LEARN-02｜新人三关模拟练习（实物/虚拟/服务）与岗前解锁门禁（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/1OQX0akWmxAM02eyfNvwL7v48GlDd3mE",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/learn → 点击标题旁「？」→ 播放 SALES-LEARN-02 独立短片或复制 Codex 交办词",
        "skill_name": "sales-onboarding-3gates",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-LEARN-02：我在新人练习第 [N] 关遇到拦截提示 [原文]，请结合泛亚防呆规则解释背后真实运营风险与正确操作。」",
        "expected_evidence": "实物、虚拟、服务三类各达 3/3 通过凭证，以及顶部黄条门禁自动解除截图。",
        "manual_trigger": "练习步骤报错或卡片点不动 → 报主管与研发 / 已做完 3 关黄条仍不解 → 刷新或找管理员 / 需要复习具体功能 → 随时回 #/learn",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/1OQX0akWmxAM02eyfNvwL7v48GlDd3mE",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/X6GRezwJlA5gBpx3ujrLb15w8dqbropQ",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/ndMj49yWjX09Bkqbsgwq32QMJ3pmz5aA",
        "local_video_url": "/videos/nodes/SALES-LEARN-02.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-GALLERY-03",
        "parent_group": "02｜实物与库存全量库",
        "title": "库存商品红黄绿 Gallery、单品「三种图」与 28 天库龄",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/gallery/all",
        "help_keys": [
            "gallery",
            "g-counts",
            "g-filter",
            "g-group",
            "g-search",
            "g-pool",
            "g-card",
            "detail",
            "p-issues",
            "p-facts",
            "p-imgs",
            "p-more",
            "p-age",
            "p-price",
            "p-shops",
            "p-flow",
            "p-links",
            "ue-unit",
            "ue-ai",
            "ue-sample",
            "ue-img",
            "ue-price",
            "flow-1"
        ],
        "business_basis": "适用岗位：销售业务员 / 销售主管 ｜ 入口：商品 → 库存商品 / 详情",
        "owner": "销售主管 / 仓管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyA3lv3J63zgkYA",
        "video_title": "SALES-GALLERY-03｜库存商品红黄绿 Gallery、单品「三种图」与 28 天库龄（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/l6Pm2Db8D49lkzyNiy9lxMmd8xLq0Ee4",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/gallery/all → 点击标题旁「？」→ 播放 SALES-GALLERY-03 独立短片或复制 Codex 交办词",
        "skill_name": "sales-gallery-three-images-guard",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-GALLERY-03：请核对货号 [SKU] 的三种图归类（实拍/库位/上架图）、各号首图是否哈希冲突、库龄周期是否超 28 天及红框缺失项。」",
        "expected_evidence": "三图分类核对明细、各号不重复上架图组清单、四事实价格与红框清零状态。",
        "manual_trigger": "缺成本 / 缺型号 / 缺实拍图 → 报仓管 / 在库满 28 天仍卖不动 → 报主管清仓 / 同款图池「不够分」 → 去图片服务审核扩图",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/l6Pm2Db8D49lkzyNiy9lxMmd8xLq0Ee4",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyA3lv3J63zgkYA",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/PwkYGxZV3ZjeYo96fr313Y1mWAgozOKL",
        "local_video_url": "/videos/nodes/SALES-GALLERY-03.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-SRC-04",
        "parent_group": "02｜实物与库存全量库",
        "title": "来源大台账双口径（宏观类目 vs 垂类型号）与 BOOKOFF 库",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/sources",
        "help_keys": [
            "sources",
            "sel-src",
            "bl-main"
        ],
        "business_basis": "适用岗位：销售业务员 / 选品专员 / 主管 / 研发 ｜ 入口：选品 → 来源台账 / BOOKOFF",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/dxXB52LJqn5XymZ9i2MOza3k8qjMp697",
        "video_title": "SALES-SRC-04｜来源大台账双口径（宏观类目 vs 垂类型号）与 BOOKOFF 库（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/1zknDm0WRanqQP0YUdxPowzg8BQEx5rG",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/sources → 点击标题旁「？」→ 播放 SALES-SRC-04 独立短片或复制 Codex 交办词",
        "skill_name": "sales-bookoff-macro-taxonomy",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-SRC-04：请用宏观类目库确认这批新品的二级品类路径，并从垂类型号库提取准确型号全称、硬参数与常见别名，禁止空猜短码。」",
        "expected_evidence": "二级品类树路径、垂类型号参数出处（带网站来源与日期）及缺口标注记录。",
        "manual_trigger": "型号在两库均无记录 → 登记来源缺口 / 目标榜单反爬受阻 → 转交研发「缺口汇总」 / 存在型号别名冲突（如海外版/国行后缀）",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/1zknDm0WRanqQP0YUdxPowzg8BQEx5rG",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/dxXB52LJqn5XymZ9i2MOza3k8qjMp697",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 含外部第三方链接或同行自述线索，界面与字幕已持久提示「此内容未经过审查」。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5Ga4n9DWMwvDqPk",
        "local_video_url": "/videos/nodes/SALES-SRC-04.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "unreviewed",
        "external_reference": {
            "source_url": "https://www.bookoff.co.jp/",
            "review_status": "unreviewed"
        }
    },
    {
        "node_id": "SALES-SPEC-05",
        "parent_group": "02｜实物与库存全量库",
        "title": "实物选品多视角、95%走量/5%高端/卓威与 2K240 防呆",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/spec-baseline",
        "help_keys": [
            "spec-base",
            "sel-phys",
            "sel-price",
            "sel-id"
        ],
        "business_basis": "适用岗位：销售业务员 / 选品负责人 / 主管 ｜ 入口：选品 → 规格与基准 / 实物选品",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahY4NYxa1Jkb4Mw9r",
        "video_title": "SALES-SPEC-05｜实物选品多视角、95%走量/5%高端/卓威与 2K240 防呆（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/9bN7RYPWdMZqQ9xaHRkn04okVZd1wyK0",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/spec-baseline → 点击标题旁「？」→ 播放 SALES-SPEC-05 独立短片或复制 Codex 交办词",
        "skill_name": "sales-spec-baseline-guard",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-SPEC-05：请校验型号 [型号名] 属于 95% 走量款、5% 高端还是卓威 24 款，按最高超频刷新率核对合理参考价带并排查碎屏低价污染。」",
        "expected_evidence": "明确分流档位、后缀精确匹配结果、超频 Hz 认定及参考价带记录。",
        "manual_trigger": "新超频/双模型号尚未建档 → 报主管 / 爬虫低价污染频繁误报 → 点第 1 步快照检查 / 需调优全盘基价 → 用第 3 栏统一升版",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/9bN7RYPWdMZqQ9xaHRkn04okVZd1wyK0",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahY4NYxa1Jkb4Mw9r",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/DnRL6jAJMG2qyYXnhAXax2mYWyMoPYe1",
        "local_video_url": "/videos/nodes/SALES-SPEC-05.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-WASH-PRICE-06",
        "parent_group": "03｜两步清洗与群控发布",
        "title": "第 1 步洗价格：闲鱼 12 词快照去噪与两步法生效",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/wash",
        "help_keys": [
            "wash",
            "pc-main",
            "flow-3"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 ｜ 入口：商品 → 清洗上架 → ① 洗价格页",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7myeeL0Jgk9rpMq",
        "video_title": "SALES-WASH-PRICE-06｜第 1 步洗价格：闲鱼 12 词快照去噪与两步法生效（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqrPamdmWDOnGvpb",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/wash → 点击标题旁「？」→ 播放 SALES-WASH-PRICE-06 独立短片或复制 Codex 交办词",
        "skill_name": "sales-price-cleaning-pilot",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-WASH-PRICE-06：请对照 [SKU] 的闲鱼 12 词快照、成本 ¥[X] 及 130% 底线规则，复核是否触发 review_only、剔除理由是否充分且写后回读一致。」",
        "expected_evidence": "≥3 条有效真机样本列表、每条剔除原因记录、底线检算结果与生效后回读快照。",
        "manual_trigger": "搜索词跑歪全是错型号 → 点「作废重爬」 / 遇到无在售样本或无成本 → 交仓管/主管 / 出现 >500% 异常高价黄色提醒 → 自查小数点",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqrPamdmWDOnGvpb",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7myeeL0Jgk9rpMq",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/R4GpnMqJzGrR6xP2hbaMm30g8Ke0xjE3",
        "local_video_url": "/videos/nodes/SALES-WASH-PRICE-06.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-WASH-IMG-07",
        "parent_group": "03｜两步清洗与群控发布",
        "title": "第 2 步洗图片：三栏图池、跨店防重与 60 秒撤回直发",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/image-cleaning",
        "help_keys": [
            "image-cleaning",
            "pricing",
            "flow-2",
            "p-lib",
            "p-slice"
        ],
        "business_basis": "适用岗位：销售业务员 / 图片审核 ｜ 入口：商品 → 清洗上架 → ② 洗图片页",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/wva2dxOW4YNla1OEUn0KezYzVbkz3BRL",
        "video_title": "SALES-WASH-IMG-07｜第 2 步洗图片：三栏图池、跨店防重与 60 秒撤回直发（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/GZLxjv9VGqMl2mDpIq1LvMO286EDybno",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/image-cleaning → 点击标题旁「？」→ 播放 SALES-WASH-IMG-07 独立短片或复制 Codex 交办词",
        "skill_name": "sales-image-dedup-dispatch",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-WASH-IMG-07：请检查 [SKU] 各拟发布店铺的图片内容哈希与瑕疵照标签，确认无跨号重图、无水印杂图后生成群控直发清单。」",
        "expected_evidence": "无哈希冲突校验绿标、各店分图清单、群控错峰队列任务 ID 与 60 秒撤回记录。",
        "manual_trigger": "图池太少分不够 → 点一键扩搜补图 / 缺乏这台机子自己的实拍 → 退回仓管补拍 / 提交超过 60 秒发现内容有误 → 找主管",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/GZLxjv9VGqMl2mDpIq1LvMO286EDybno",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/wva2dxOW4YNla1OEUn0KezYzVbkz3BRL",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/QPGYqjpJYr9qxAyDc9Z6pg7Z8akx1Z5N",
        "local_video_url": "/videos/nodes/SALES-WASH-IMG-07.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-GC-QUEUE-08",
        "parent_group": "03｜两步清洗与群控发布",
        "title": "群控环境矩阵与错峰队列：8 店专窗、日限 10 票与联动下架",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/gc-matrix",
        "help_keys": [
            "gc-matrix",
            "gc-queue",
            "publish",
            "flow-4",
            "flow-delist"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 ｜ 入口：群控 → 账号矩阵 / 上下架队列",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/OG9lyrgJPzaqQx70uPzOPdRnWzN67Mw4",
        "video_title": "SALES-GC-QUEUE-08｜群控环境矩阵与错峰队列：8 店专窗、日限 10 票与联动下架（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/1DKw2zgV2PMoYdjETdPlEL918B5r9YAn",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/gc-matrix → 点击标题旁「？」→ 播放 SALES-GC-QUEUE-08 独立短片或复制 Codex 交办词",
        "skill_name": "sales-group-control-scheduler",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-GC-QUEUE-08：请核对 8 个 AdsPower 环境健康状态、各店今日已用/剩余 10 票额度、25 分钟错峰排期以及是否有失败待重试的联动下架单。」",
        "expected_evidence": "8 环境健康绿灯清单、错峰队列截图、跨店联动下架全绿回执。",
        "manual_trigger": "联动下架点重试仍失败 → 进专窗手动下架 / 动态码失效或需重新扫码验证 → 报主管 / 整台宿主机离线/看门狗红警 → 转研发运维",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/1DKw2zgV2PMoYdjETdPlEL918B5r9YAn",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/OG9lyrgJPzaqQx70uPzOPdRnWzN67Mw4",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/ndMj49yWjX09BkqbsgwqMoDmJ3pmz5aA",
        "local_video_url": "/videos/nodes/SALES-GC-QUEUE-08.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-GC-REPRICE-09",
        "parent_group": "03｜两步清洗与群控发布",
        "title": "群控在售调价与 15:30 小铺日报：14/28 天库龄与脱敏",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/gc-reprice",
        "help_keys": [
            "gc-reprice",
            "gc-metrics"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 ｜ 入口：群控 → 在售调价 / 小铺数据",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/7dx2rn0JbY2E54kzUb2XgvPXVMGjLRb3",
        "video_title": "SALES-GC-REPRICE-09｜群控在售调价与 15:30 小铺日报：14/28 天库龄与脱敏（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7mNAjYmJgk9rpMq",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/gc-reprice → 点击标题旁「？」→ 播放 SALES-GC-REPRICE-09 独立短片或复制 Codex 交办词",
        "skill_name": "sales-gc-reprice-and-metrics",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-GC-REPRICE-09：请复核今日群控待调价列表（区分涨/降/锁价/高价单）是否踩破 130% 成本线，并总结 15:30 小铺曝光掉队店铺清单。」",
        "expected_evidence": "调价确认回执清单（高价单单独确认留痕）及 15:30 小铺异常处理记录。",
        "manual_trigger": "建议降价后低于成本 ×130% → 找主管 / 网页改价受活动锁定 → 去专窗处理 / 某个店铺连续几日 0 曝光 → 换主图与选品",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7mNAjYmJgk9rpMq",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/7dx2rn0JbY2E54kzUb2XgvPXVMGjLRb3",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyAnyevJ63zgkYA",
        "local_video_url": "/videos/nodes/SALES-GC-REPRICE-09.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-VIRT-INTEL-10",
        "parent_group": "04｜虚拟选品与盈利建卡",
        "title": "虚拟外部情报与在售 Gallery：双入口、可比中位价与赛道赛马",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/virt-intel",
        "help_keys": [
            "virt-intel",
            "sel-virt",
            "pe-opp"
        ],
        "business_basis": "适用岗位：销售业务员 / 虚拟选品运营 / 主管 ｜ 入口：选品 → 外部情报",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7myz55KJgk9rpMq",
        "video_title": "SALES-VIRT-INTEL-10｜虚拟外部情报与在售 Gallery：双入口、可比中位价与赛道赛马（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyXgwEkJ63zgkYA",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/virt-intel → 点击标题旁「？」→ 播放 SALES-VIRT-INTEL-10 独立短片或复制 Codex 交办词",
        "skill_name": "sales-virtual-intel-gallery",
        "skill_status": "Skill 待主管最终核准",
        "codex_prompt_hint": "「节点 SALES-VIRT-INTEL-10：请把这条外部线索/同行商品链接挂入对应业务节点，保留原始游标定位并按可比规格组剔除引流钩子价重算中位价。」",
        "expected_evidence": "原链接/QQ游标记录、在售快照、可比价格带有效样本数与赛马盈亏比对单。",
        "manual_trigger": "线索缺步骤或原帖已删除 → 归待补证池 / 方向退货率冲高到 8%+ → 触发熔断找主管 / 要补充人工收录的新线索 → 点「＋ 录入线索」",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyXgwEkJ63zgkYA",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7myz55KJgk9rpMq",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 含外部第三方链接或同行自述线索，界面与字幕已持久提示「此内容未经过审查」。 注：X 博主「油条」部分帖缺永久原文 URL 已如实标待补证；外部第三方参考一律标「此内容未经过审查」，本 Skill 口径待主管复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/1R7q3QmWeeaQBDjmTKZq4YpDWxkXOEP2",
        "local_video_url": "/videos/nodes/SALES-VIRT-INTEL-10.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "unreviewed",
        "external_reference": {
            "source_url": "https://www.goofish.com/",
            "review_status": "unreviewed"
        }
    },
    {
        "node_id": "SALES-VIRT-CAD-11",
        "parent_group": "04｜虚拟选品与盈利建卡",
        "title": "CAD 描图：纸图转 DWG、尺寸闭环复测与复杂图层兜底",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/virt-intel?node=cad-trace&tab=racing",
        "help_keys": [
            "cad-trace"
        ],
        "business_basis": "适用岗位：销售业务员 / 虚拟制作专员 / 主管 ｜ 入口：选品 → 外部情报 → CAD 描图",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqr1wdwzWDOnGvpb",
        "video_title": "SALES-VIRT-CAD-11｜CAD 描图：纸图转 DWG、尺寸闭环复测与复杂图层兜底（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/PwkYGxZV3ZjeYo96fr3nwRYDWAgozOKL",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/virt-intel?node=cad-trace&tab=racing → 点击标题旁「？」→ 播放 SALES-VIRT-CAD-11 独立短片或复制 Codex 交办词",
        "skill_name": "cad-paper-to-dwg-check",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-VIRT-CAD-11：请用脱敏原图、两条基准标注尺寸和 AutoCAD 目标版本跑 CAD 描图转 DWG，输出可编辑图纸，并重开 DWG 复测闭合图层与比例误差。」",
        "expected_evidence": "1) 可编辑 .dwg/.dxf 成品；2) 闭合图层与关键尺寸复测对照表；3) 若客户缺主轴线尺寸，附已发送的补问话术截图。",
        "manual_trigger": "遇到缺尺寸 / 污损图 → 先发补问话术 / 复杂全套施工图 → 转交销售主管分包 / 遇到未审查第三方参考 → 看警示后再用",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/PwkYGxZV3ZjeYo96fr3nwRYDWAgozOKL",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqr1wdwzWDOnGvpb",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 含外部第三方链接或同行自述线索，界面与字幕已持久提示「此内容未经过审查」。 注：X 博主「油条」原帖永久链接仍标为「待核原帖链接」（已在工作台标注「此内容未经过审查」）；群真实 PDF/DXF 测试证据已归档可复现。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/Exel2BLV5zkl16Oeu7my15K5Jgk9rpMq",
        "local_video_url": "/videos/nodes/SALES-VIRT-CAD-11.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "unreviewed",
        "external_reference": {
            "source_url": "https://cad2x.com/",
            "review_status": "unreviewed"
        }
    },
    {
        "node_id": "SALES-VIRT-CARD-12",
        "parent_group": "04｜虚拟选品与盈利建卡",
        "title": "虚拟三步建卡、产品卡 8 步门禁与卡密低水位防超卖",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/virt-new",
        "help_keys": [
            "virt-new",
            "stages",
            "v-issues",
            "v-stock",
            "v-checks",
            "v-money",
            "v-signals",
            "v-source",
            "v-law",
            "v-review",
            "v-1",
            "v-2",
            "v-3",
            "v-4",
            "v-5",
            "v-6",
            "v-7",
            "v-8",
            "pe-stages",
            "pe-profit"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 ｜ 入口：商品 → 虚拟 → + 新增虚拟商品 / 详情",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/QPGYqjpJYr9qxAyDc9Z662dY8akx1Z5N",
        "video_title": "SALES-VIRT-CARD-12｜虚拟三步建卡、产品卡 8 步门禁与卡密低水位防超卖（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/P0MALyR8kl5DyXpYsMKg9zOpW3bzYmDO",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/virt-new → 点击标题旁「？」→ 播放 SALES-VIRT-CARD-12 独立短片或复制 Codex 交办词",
        "skill_name": "sales-virtual-card-stock-guard",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-VIRT-CARD-12：请核对虚拟产品卡 [ID] 的适用地域、有效期、退款与防白嫖检查规则，确保卡密池水位告警和缺货自动停售均已启用。」",
        "expected_evidence": "产品卡 8 步门禁完成记录、卡密查重与低水位配置状态及模拟发货回执。",
        "manual_trigger": "连出 3 张已用异常码 → 立刻停售找主管 / 路测型卡在「第 6 步他人复现」过不了 → 补卡片 / 库存低于提醒线且原渠道断货 → 切备路径",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/P0MALyR8kl5DyXpYsMKg9zOpW3bzYmDO",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/QPGYqjpJYr9qxAyDc9Z662dY8akx1Z5N",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/GZLxjv9VGqMl2mDpIq1Da66A86EDybno",
        "local_video_url": "/videos/nodes/SALES-VIRT-CARD-12.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-SVC-DELTA-13",
        "parent_group": "05｜远程技术与程序化服务",
        "title": "验证模板②·《三角洲行动》技术服务：症状复现与兜底",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/skills?template=delta",
        "help_keys": [
            "delta-svc"
        ],
        "business_basis": "适用岗位：销售业务员 / 远程技术专员 / 主管 ｜ 入口：经营 → Skill 台账 → 三角洲",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5GaEMNKWMwvDqPk",
        "video_title": "SALES-SVC-DELTA-13｜验证模板②·《三角洲行动》技术服务：症状复现与兜底（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyXgpXdJ63zgkYA",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/skills?template=delta → 点击标题旁「？」→ 播放 SALES-SVC-DELTA-13 独立短片或复制 Codex 交办词",
        "skill_name": "delta-force-vm-alert-remediation",
        "skill_status": "Skill 演示已核 · 远控待外接",
        "codex_prompt_hint": "「节点 SALES-SVC-DELTA-13：请先核对客户《三角洲行动》虚拟化报警完整报错截图与 Windows 版本，区分环境状态与可观察症状，输出带回退点的隔离排查 SOP。」",
        "expected_evidence": "完整报错截图、Windows 版本记录、五路采集证据状态及干净机复测进游戏凭证。",
        "manual_trigger": "遇到新报错码 / Mac / 杀软拦死 → 停止并转单 / Agent 远控卡住点不动 → 人工照视频+SOP接管 / 完工后必须「请客户改密+撤回授权」",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/9E05BDRVQ2mlZOPbiZyXgpXdJ63zgkYA",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5GaEMNKWMwvDqPk",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 含外部第三方链接或同行自述线索，界面与字幕已持久提示「此内容未经过审查」。 注：三路采集实时流（osquery/Fibratus）、云端 Codex Desktop 与向日葵 MCP 当前界面为演示数据，待外部环境接通后补录真机实操片段。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/14dA3GK8gjnK0MP7SvKYvj7LJ9ekBD76",
        "local_video_url": "/videos/nodes/SALES-SVC-DELTA-13.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "unreviewed",
        "external_reference": {
            "source_url": "https://sunlogin.oray.com/",
            "review_status": "unreviewed"
        }
    },
    {
        "node_id": "SALES-SVC-FLOW-14",
        "parent_group": "05｜远程技术与程序化服务",
        "title": "服务 Skill 台账与 14 步闭环：学习机、五路证据与三成品",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/skills",
        "help_keys": [
            "skills",
            "svc-1",
            "svc-evidence",
            "svc-key",
            "svc-outputs",
            "svc-redline",
            "svc-runner",
            "svc-queue",
            "service",
            "pe-ticket"
        ],
        "business_basis": "适用岗位：销售业务员 / 远程技术 / 主管 / 研发 ｜ 入口：经营 → Skill 台账",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/1zknDm0WRanqQP0YUdxj5MNZ8BQEx5rG",
        "video_title": "SALES-SVC-FLOW-14｜服务 Skill 台账与 14 步闭环：学习机、五路证据与三成品（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/1DKw2zgV2PMoYdjETdPl4oY38B5r9YAn",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/skills → 点击标题旁「？」→ 播放 SALES-SVC-FLOW-14 独立短片或复制 Codex 交办词",
        "skill_name": "sales-remote-service-delivery",
        "skill_status": "Skill 已核（远控通道演示态）",
        "codex_prompt_hint": "「节点 SALES-SVC-FLOW-14：请核对服务单 [ID] 绑定的设备 session 与隔离环境两条确认，检查五路证据有无缺终端或下载来源并校验三成品是否齐备同版。」",
        "expected_evidence": "五路证据齐备/未知清单、干净 Windows 复现通过凭证及同版三成品存档记录。",
        "manual_trigger": "缺少终端命令或下载源 → 请同行补录或标未知 / 同一小时时效快到还搞不定 → 转交同行 / 客户不会装远控或列出重名设备 → 转人工",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/1DKw2zgV2PMoYdjETdPl4oY38B5r9YAn",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/1zknDm0WRanqQP0YUdxj5MNZ8BQEx5rG",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 含外部第三方链接或同行自述线索，界面与字幕已持久提示「此内容未经过审查」。 注：单步 svc-1~svc-14 真实远控操作实拍视频与向日葵 MCP / 云端 Codex Desktop 在线接通后逐项补录真机流程。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/9bN7RYPWdMZqQ9xaHRkYmP3GVZd1wyK0",
        "local_video_url": "/videos/nodes/SALES-SVC-FLOW-14.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "unreviewed",
        "external_reference": {
            "source_url": "https://todesk.com/",
            "review_status": "unreviewed"
        }
    },
    {
        "node_id": "SALES-SVC-PROGRAM-15",
        "parent_group": "05｜远程技术与程序化服务",
        "title": "服务程序化预约与核销：预约码、防撞锁与 1 小时回执",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/program",
        "help_keys": [
            "pg-main",
            "pe-program"
        ],
        "business_basis": "适用岗位：销售业务员 / 远程技术 / 主管 ｜ 入口：找功能 → 服务程序化交付",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqr1eN9kWDOnGvpb",
        "video_title": "SALES-SVC-PROGRAM-15｜服务程序化预约与核销：预约码、防撞锁与 1 小时回执（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5GNpMdGWMwvDqPk",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/program → 点击标题旁「？」→ 播放 SALES-SVC-PROGRAM-15 独立短片或复制 Codex 交办词",
        "skill_name": "sales-program-delivery-scheduler",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-SVC-PROGRAM-15：请检查当前服务 [名称] 本周产能占用比例、即将临近 10 分钟到期的红警预约单，以及有无已取消未释放的僵尸时段。」",
        "expected_evidence": "时段占锁状态表、预约码核销与回执关联原单截图、产能占用检查结果。",
        "manual_trigger": "服务无法做成标准化预约码 → 走人工排期 / 客户临时爽约或改约 → 立刻点取消释放名额 / 技术超时 10 分钟红警 → 立刻协同主管转同行",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5GNpMdGWMwvDqPk",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/LeBq413JAwKlMXygcqr1eN9kWDOnGvpb",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 注：当前排期表与预约码回执跑在本机演示闭环中，生产排班与客户 H5 回执待研发接入正式服务排班接口。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/4lgGw3P8vR5ayrYNcnpxmDwK85daZ90D",
        "local_video_url": "/videos/nodes/SALES-SVC-PROGRAM-15.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-ORDER-16",
        "parent_group": "06｜订单履约与经营中枢",
        "title": "千牛式双层订单、折叠系统异常、扫码出库与 30 秒撤回",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/orders",
        "help_keys": [
            "orders",
            "ship",
            "flow-5",
            "o-deadline",
            "o-missed",
            "o-unmatched",
            "o-stuck",
            "o-desync",
            "o-pending",
            "o-fees",
            "pe-order"
        ],
        "business_basis": "适用岗位：销售业务员 / 销售主管 ｜ 入口：工作 → 订单与履约中心",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/7QG4Yx2JpL5rPazvcpgR4oGgJ9dEq3XD",
        "video_title": "SALES-ORDER-16｜千牛式双层订单、折叠系统异常、扫码出库与 30 秒撤回（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/bva6QBXJwa5myYekU72mxeZzWn4qY5Pr",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/orders → 点击标题旁「？」→ 播放 SALES-ORDER-16 独立短片或复制 Codex 交办词",
        "skill_name": "sales-order-reconcile-ship",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-ORDER-16：请检查今日漏抓/对不上货/状态不同步及临近 17:00 时限订单，核对扫码货号与绑定单品一致，确认未触发 409 退单急停。」",
        "expected_evidence": "扫码校验通过回执、快递单号回传记录及同货全店联动下架完成状态。",
        "manual_trigger": "有单无映射 / 找不到实货 → 立刻报仓管 / 快递单号回传平台失败 → 先查平台真状态 / 出现重复占单 / 顺丰已揽收被退单 → 找主管",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/bva6QBXJwa5myYekU72mxeZzWn4qY5Pr",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/7QG4Yx2JpL5rPazvcpgR4oGgJ9dEq3XD",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/dxXB52LJqn5XymZ9i2MOKmmw8qjMp697",
        "local_video_url": "/videos/nodes/SALES-ORDER-16.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-OPS-QUOTE-17",
        "parent_group": "06｜订单履约与经营中枢",
        "title": "经营中枢（上）：询单归属报价锁版与采购价格表 7 天版",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/inquiry",
        "help_keys": [
            "ops-main",
            "iq-main",
            "pb-main",
            "inquiry",
            "pricebook"
        ],
        "business_basis": "适用岗位：销售业务员 / 销售主管 / 采购 ｜ 入口：经营 → 询单与报价 / 采购价格表",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/OG9lyrgJPzaqQx70uPzOvLgpWzN67Mw4",
        "video_title": "SALES-OPS-QUOTE-17｜经营中枢（上）：询单归属报价锁版与采购价格表 7 天版（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/14dA3GK8gjnK0MP7SvKeD659J9ekBD76",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/inquiry → 点击标题旁「？」→ 播放 SALES-OPS-QUOTE-17 独立短片或复制 Codex 交办词",
        "skill_name": "sales-ops-pricebook-commission",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-OPS-QUOTE-17：请核对本批询单唯一归属人、客户接受的报价版本号，以及所引用采购价格表的 7 天有效期是否临期或失效。」",
        "expected_evidence": "v1/v2 报价锁版不串单记录、失效版本禁新建拦截截图、新旧价表版本对比。",
        "manual_trigger": "两人同时错报两份不同价 → 立刻报主管锁一版 / 价格表到期卡住新单 → 发起二审刷新 7 天版 / 验货净成本和采购表对不上 → 写回价格行反馈",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/14dA3GK8gjnK0MP7SvKeD659J9ekBD76",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/OG9lyrgJPzaqQx70uPzOvLgpWzN67Mw4",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/GZLxjv9VGqMl2mDpIq1DmwKp86EDybno",
        "local_video_url": "/videos/nodes/SALES-OPS-QUOTE-17.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-OPS-SETTLE-18",
        "parent_group": "06｜订单履约与经营中枢",
        "title": "经营中枢（下）：每周周期复盘、提成退款扣回与教程台账",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管",
            "外部客服（独立视图）"
        ],
        "route_entry": "#/cycles",
        "help_keys": [
            "tutorials",
            "cy-main",
            "cm-main",
            "me-access",
            "me-comm",
            "me-mcp",
            "cycles",
            "commission",
            "manual"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 / 项目经理 ｜ 入口：经营 → 周期复盘 / 提成 / 教程台账",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0nPAKK8A7depqY",
        "video_title": "SALES-OPS-SETTLE-18｜经营中枢（下）：每周周期复盘、提成退款扣回与教程台账（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/1R7q3QmWeeaQBDjmTKZ2eO3aWxkXOEP2",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/cycles → 点击标题旁「？」→ 播放 SALES-OPS-SETTLE-18 独立短片或复制 Codex 交办词",
        "skill_name": "sales-ops-pricebook-commission",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-OPS-SETTLE-18：请核对本月提成账本中的退款扣回流水是否对上原订单、检查周期复盘有无未补漏跑，并列出教程台账中尚待人工复核的节点清单。」",
        "expected_evidence": "周期补跑留痕截图、提成与财务扣回一致流水、台账 tutorial_history 追加审计记录。",
        "manual_trigger": "发现台账新拍教程还标着待复核 → 报主管审看 / 提成归属或金额与财务对不上 → 提交差额凭证 / MCP 工具/外接密钥测试报错 → 切莫挪用老板总密钥",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/1R7q3QmWeeaQBDjmTKZ2eO3aWxkXOEP2",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0nPAKK8A7depqY",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/3NwLYZXWyne7Lympi0ZK4en0VkyEqBQm",
        "local_video_url": "/videos/nodes/SALES-OPS-SETTLE-18.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-RECEPTION-19",
        "parent_group": "07｜内部接待与接管统筹",
        "title": "虚拟与服务内部接待台：四档模式接管、外发守卫与禁索密",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/reception",
        "help_keys": [
            "rc-main",
            "rc-card",
            "rc-svc",
            "rc-link",
            "rc-agent",
            "rc-guard",
            "virtstock"
        ],
        "business_basis": "适用岗位：销售业务员 / 主管 ｜ 入口：工作 → 接待（内部处理虚拟与服务会话）",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/mweZ92PV6MXlnQ3EHRKw6Ox0WxEKBD6p",
        "video_title": "SALES-RECEPTION-19｜虚拟与服务内部接待台：四档模式接管、外发守卫与禁索密（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0zZ9QK8A7depqY",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/reception → 点击标题旁「？」→ 播放 SALES-RECEPTION-19 独立短片或复制 Codex 交办词",
        "skill_name": "sales-internal-reception-copilot",
        "skill_status": "Skill 已核（远控接入演示态）",
        "codex_prompt_hint": "「节点 SALES-RECEPTION-19：请汇总当前待我接管的会话上下文、外链站点安全识别及对应产品卡规则，生成已屏蔽敏感信息与站外引流的对客回复草稿。」",
        "expected_evidence": "排他接手/交还交接摘要、外发守卫零拦截记录及 ≥6 字结案凭证。",
        "manual_trigger": "卡券查我方未核销、买家咬定已用 → 查码库找主管 / 客户不会装向日葵/ToDesk 且智能体卡住 → 人工引导 / 遇到大额退款 (>8%) 或恶意差评勒索 → 立即升级",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/y20BglGWO2ZB6yQRiD0zZ9QK8A7depqY",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/mweZ92PV6MXlnQ3EHRKw6Ox0WxEKBD6p",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 注：本页智能体问答当前为演示模拟会话；生产端需待云端 Codex Desktop 与官方远控通道正式接入。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/GZLxjv9VGqMl2mDpIq1D9zpz86EDybno",
        "local_video_url": "/videos/nodes/SALES-RECEPTION-19.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "SALES-ASSIST-CRM-20",
        "parent_group": "07｜内部接待与接管统筹",
        "title": "实物 5/15 分钟超时排他接管与客户渠道五态统筹",
        "workbench": "销售工作台",
        "scope": "sales",
        "roles": [
            "销售业务员",
            "销售主管"
        ],
        "route_entry": "#/assist",
        "help_keys": [
            "as-main",
            "as-list",
            "as-find",
            "as-media",
            "as-slot",
            "as-price",
            "as-note",
            "crm-main"
        ],
        "business_basis": "适用岗位：销售业务员 / 选品负责人 / 主管 ｜ 入口：工作 → 接管 / 客户资源",
        "owner": "销售主管",
        "applicable_version": "V6-sales-v6-20261125-shoptut-r1",
        "video_wiki_url": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDd6y5Y81waOeDk",
        "video_title": "SALES-ASSIST-CRM-20｜实物 5/15 分钟超时排他接管与客户渠道五态统筹（1080p · Serena）",
        "timecode": "00:00",
        "video_source_status": "千问 Serena 手绘+真屏重制（1080p · 00:00 起播 · 源码已归档 · sales-v6-20261125-shoptut-r1 · 待人工复核）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDaOgOY81waOeDk",
        "h5_url": "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6dxP3gJzlwrZgb",
        "pdf_url": "",
        "codex_entry": "#/assist → 点击标题旁「？」→ 播放 SALES-ASSIST-CRM-20 独立短片或复制 Codex 交办词",
        "skill_name": "sales-internal-assist-takeover",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "「节点 SALES-ASSIST-CRM-20：请汇总当前待接管外包升级会话中的买家核心诉求、绑定货号实拍可用数及成本×130%防破线话术，生成不少于 4 字的安全协助结论。」",
        "expected_evidence": "排他交接日志、给外包发出的脱敏结论记录、仓管补拍发起记录与 CRM 五态依据。",
        "manual_trigger": "同款几台机器成色都没录入 → 叫仓管补录再锁 / 买家砍破最低价但你觉得清仓值得 → 找主管 / 大客户采购持续要货需专业建档 → 同步选品运营",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDaOgOY81waOeDk",
        "manual_fallback_video": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDd6y5Y81waOeDk",
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "本节点独立 1080p 成片已按 Serena 官方预置音色新渲染上传（00:00 起播），当前状态为「待人工复核」，等待主管/业务发起人复核。 注：发回外包客服 H5 聚合平台与独立专业级 SaaS 客户系统当前为演示联调入口，正式上线后切入实盘总线。",
        "last_verified_by": "Agent 生成＋字节回读认证（待人工复核 · sales-v6-20261125-shoptut-r1）",
        "last_verified_at": "2026-11-25",
        "source_wiki_url": "https://alidocs.dingtalk.com/i/nodes/gpG2NdyVX3v6oEy9c5GaomZwWMwvDqPk",
        "local_video_url": "/videos/nodes/SALES-ASSIST-CRM-20.mp4",
        "revision": "sales-v6-20261125-shoptut-r1",
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {}
    },
    {
        "node_id": "CS-ONBOARD-01",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·新人首日 3 关情景通关与三栏极简上岗",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "?as=cs_newbie 或 #/cs-workbench",
        "help_keys": ["learn", "newbie_sandbox"],
        "business_basis": "60 秒 3 关防踩坑通关门禁（缺实拍/砍价/站外引流）＋物理脱敏三栏极简工作台",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("P0MALyR8kl5DyXpYsMKdDrKrW3bzYmDO"),
        "video_title": "CS-ONBOARD-01｜外部新人客服3关情景通关与三栏极简上岗（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDa0lOZ81waOeDk?utm_scene=team_space",
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-ONBOARD-01.mp4",
        "source_url": wiki_url("14dA3GK8gjnK0MP7SvKLAbZZJ9ekBD76"),
        "source_wiki_url": wiki_url("14dA3GK8gjnK0MP7SvKLAbZZJ9ekBD76"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "?as=cs_newbie → 锁定横幅「立即去做 3 关练习解锁」或「？」→ 本节点独立子页",
        "skill_name": "cs-first-day-3step-gate",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请核查周小萌（cs_newbie）3 关练习门禁状态，确认外包视角仅展示脱敏 CS 节点且非授权内部接口返回 403。",
        "expected_evidence": "完成 3 关情景演练后保护锁自动解除，仅加载脱敏客服节点，内部选品/成本返回 403。",
        "manual_trigger": "3 关练习连续卡关、页面误显内部拿货价或需要重温三栏动线时。",
        "manual_fallback_doc": "https://alidocs.dingtalk.com/i/nodes/ZQYprEoWonANyZL4iXDa0lOZ81waOeDk?utm_scene=team_space",
        "manual_fallback_video": wiki_url("P0MALyR8kl5DyXpYsMKdDrKrW3bzYmDO"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-REALSHOT-01",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·三栏极简接待、绿灯真机四关实拍与一件一拍直发",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "#/cs-workbench（售前标签）",
        "help_keys": ["chat", "copilot_card"],
        "business_basis": "并入客服 V3：发货前必须在 WMS 挑四关全绿单品发实拍图与通电视频（缺视频 60s 催仓管）",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("l6Pm2Db8D49lkzyNiy9M7drB8xLq0Ee4"),
        "video_title": "CS-REALSHOT-01｜三栏极简接待、绿灯真机四关实拍与一件一拍直发（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("Exel2BLV5zkl16Oeu7mNpgjRJgk9rpMq"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-REALSHOT-01.mp4",
        "source_url": wiki_url("1DKw2zgV2PMoYdjETdP90Qoy8B5r9YAn"),
        "source_wiki_url": wiki_url("1DKw2zgV2PMoYdjETdP90Qoy8B5r9YAn"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "#/cs-workbench（或 ?as=outsource_lu）→ 顶部/右栏「？」→ CS-REALSHOT-01 专属子页",
        "skill_name": "cs-pre-ship-realshot-select",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请帮我核对这笔待发货订单在右栏同款槽位里哪台四关全绿可用，并生成发货前实拍发送检查表。",
        "expected_evidence": "绑定唯一四关全绿货号，买家收到实拍照片+通电视频回执（100% 前置执行）。",
        "manual_trigger": "商品链接认不出 WMS 货号、或仓库同款机器全部缺通电视频超过 60 秒。",
        "manual_fallback_doc": wiki_url("Exel2BLV5zkl16Oeu7mNpgjRJgk9rpMq"),
        "manual_fallback_video": wiki_url("l6Pm2Db8D49lkzyNiy9M7drB8xLq0Ee4"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-WARRANTY-02",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·富阳法院保修激活卡自动触发与静默推仓发问毫秒熔断",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "#/cs-workbench（售前 · 自动发图与自动发货池）",
        "help_keys": ["warranty_card", "auto_ship", "autoship", "auto_rules"],
        "business_basis": "发货前自动发「杭州市富阳区人民法院管辖」保修激活卡＋30 分钟静默观察＋买家发问毫秒暂停",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("14dA3GK8gjnK0MP7SvKLjrodJ9ekBD76"),
        "video_title": "CS-WARRANTY-02｜富阳法院保修激活卡自动触发与静默发问毫秒熔断（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("1DKw2zgV2PMoYdjETdPl3BkG8B5r9YAn"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-WARRANTY-02.mp4",
        "source_url": wiki_url("Amq4vjg890zlavOESYPZQDl9J3kdP0wQ"),
        "source_wiki_url": wiki_url("Amq4vjg890zlavOESYPZQDl9J3kdP0wQ"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "#/cs-workbench → 顶栏「🖼 自动发图」/「📦 自动发货池」→「？」专属子页",
        "skill_name": "cs-warranty-silent-ship-fuse",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请检查该订单保修激活卡与杭州市富阳区人民法院管辖条款是否发出、买家是否在观察期内发问触发熔断暂停。",
        "expected_evidence": "保修激活卡确认流水或发问熔断红警响应记录与 WAVE 波次推仓单号。",
        "manual_trigger": "买家不同意保修管辖条款、或在静默期突然发问质疑机器成色故障。",
        "manual_fallback_doc": wiki_url("1DKw2zgV2PMoYdjETdPl3BkG8B5r9YAn"),
        "manual_fallback_video": wiki_url("14dA3GK8gjnK0MP7SvKLjrodJ9ekBD76"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-REFUND-409-03",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·0 秒退款三步引导图、拣货中红屏急停锁面单与永久禁关单",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "#/cs-workbench（售后标签）",
        "help_keys": ["auto_refund", "emergency_intercept"],
        "business_basis": "0 秒自动发退款理由图＋拣货台 409 红屏拦截＋永久禁卖方主动关单（鱼力值 165 红线）",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("QPGYqjpJYr9qxAyDc9Zb0mwN8akx1Z5N"),
        "video_title": "CS-REFUND-409-03｜退款0秒手机UI三步引导图与打包台红屏急停急停截单（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("NkDwLng8ZLDqxG6gcpxGnpvNVKMEvZBY"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-REFUND-409-03.mp4",
        "source_url": wiki_url("np9zOoBVBY41jp2MUlLx0ALwW1DK0g6l"),
        "source_wiki_url": wiki_url("np9zOoBVBY41jp2MUlLx0ALwW1DK0g6l"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "#/cs-workbench 售后标签 → 409 急停处「？」专属子页",
        "skill_name": "cs-refund-409-hard-stop",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "买家申请退款/改地址且货在打包台，请帮我核对 409 急停锁状态与退回原货架指令，绝不主动关闭订单。",
        "expected_evidence": "0 秒退款引导图回执、409 锁面单回执与仓管待归架确认。",
        "manual_trigger": "顺丰快递已被揽收无法 409 拦回、或买家坚持投诉不选「不想要了/协商一致」。",
        "manual_fallback_doc": wiki_url("NkDwLng8ZLDqxG6gcpxGnpvNVKMEvZBY"),
        "manual_fallback_video": wiki_url("QPGYqjpJYr9qxAyDc9Zb0mwN8akx1Z5N"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-ESCALATE-05",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·问题订单三类判别与 60 秒一键跨部门呼救（催仓/呼销售）",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "#/cs-workbench（问题订单标签）",
        "help_keys": ["collab_escalate"],
        "business_basis": "C6 熔断 / C7 缺通电视频 60s 催仓 / C8 链接未绑 WMS 货号＋阻断外部网盘风险链接",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("y20BglGWO2ZB6yQRiD0ApLMk8A7depqY"),
        "video_title": "CS-ESCALATE-05｜问题订单三类判别与60秒一键跨部门呼救（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("vNG4YZ7JnPBj0zyKTo93QoLaW2LD0oRE"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-ESCALATE-05.mp4",
        "source_url": wiki_url("b9Y4gmKWrP5pynLDTrjExlpEJGXn6lpz"),
        "source_wiki_url": wiki_url("b9Y4gmKWrP5pynLDTrjExlpEJGXn6lpz"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "#/cs-workbench 问题订单标签 / 跨部门协同处「？」专属子页",
        "skill_name": "cs-abnormal-60s-escalate",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请统计今日全部问题订单（C6 熔断 / C7 缺视频 / C8 未绑货号）的 60 秒呼救平均响应时长，并标出超时未接管单据。",
        "expected_evidence": "缺视频 60s 直达仓管补拍、未绑货号 60s 推达内部销售、外部网盘链接 100% 阻断。",
        "manual_trigger": "仓管补拍或内部绑货超过 60 秒无回流、或买家索要网盘附件检验。",
        "manual_fallback_doc": wiki_url("vNG4YZ7JnPBj0zyKTo93QoLaW2LD0oRE"),
        "manual_fallback_video": wiki_url("y20BglGWO2ZB6yQRiD0ApLMk8A7depqY"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-TAKEOVER-06",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "内部销售·排他接管锁、超限让利与退回防甩锅交接（陈小满协同台）",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["销售业务员", "销售主管", "外部外包客服"],
        "route_entry": "?as=chenxm#/cs-workbench（工作 → 外部客服）",
        "help_keys": ["takeover_handoff"],
        "business_basis": "销售与客服合入单应用后：内部接管开启排他只读锁防撞单＋超 ¥20 让利＋无效甩锅退回记分",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("R4GpnMqJzGrR6xP2hbaQp2G78Ke0xjE3"),
        "video_title": "CS-TAKEOVER-06｜排他接管锁、超限让利与退回防甩锅交接（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("QBnd5ExVEvDlXZQrca2rGeNyJyeZqMmz"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-TAKEOVER-06.mp4",
        "source_url": wiki_url("X6GRezwJlA5gBpx3ujr7rEav8dqbropQ"),
        "source_wiki_url": wiki_url("X6GRezwJlA5gBpx3ujr7rEav8dqbropQ"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "?as=chenxm#/cs-workbench → 跨部门协同「排他接管」旁「？」专属子页",
        "skill_name": "cs-internal-takeover-handoff",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请审查全部内部销售接管单的排他锁状态记录、>¥20 超限让利审批原因，以及被陈小满退回的无效甩锅详情。",
        "expected_evidence": "接管期间外包端只读锁死无撞话、完结交回外包留痕、无效甩锅入 KPI 审计。",
        "manual_trigger": "买家砍价击穿最低销售底价保护线、或出现双方抢答撞单冲突。",
        "manual_fallback_doc": wiki_url("QBnd5ExVEvDlXZQrca2rGeNyJyeZqMmz"),
        "manual_fallback_video": wiki_url("R4GpnMqJzGrR6xP2hbaQp2G78Ke0xjE3"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
    {
        "node_id": "CS-GUARD-KPI-04",
        "parent_group": "07｜外部客服独立视图（单应用合并入销售工作台）",
        "title": "外部客服·防封外发守卫、反作弊雷达与五防全维绩效考核",
        "workbench": "销售工作台",
        "scope": "cs",
        "roles": ["外部外包客服", "客服新人", "销售业务员", "销售主管"],
        "route_entry": "#/cs-workbench（底部外发守卫 + 顶栏「全维考核」）",
        "help_keys": ["kpi", "manual_all"],
        "business_basis": "50s 兜底不计人工回复＋单字 1/手机号/微信双端拦截＋14 项 CSV 结算导出",
        "owner": "客服/销售主管",
        "applicable_version": CS_TUTORIAL_VERSION,
        "video_wiki_url": wiki_url("1zknDm0WRanqQP0YUdxq113q8BQEx5rG"),
        "video_title": "CS-GUARD-KPI-04｜外发合规守卫、防作弊与五防绩效考核口径（Serena 1080p 独立成片）",
        "timecode": "00:00",
        "video_source_status": "待人工复核 · 2026-11-25 手绘流程图+实操录屏 Serena 1080p 已校验（00:00 起播）",
        "wiki_url": wiki_url("yQod3RxJKGXlx0zahY4ABMXRJkb4Mw9r"),
        "h5_url": wiki_url("sales_h5"),
        "pdf_url": wiki_url("employee_pdf"),
        "local_video_url": "/cs-tutorials/CS-GUARD-KPI-04.mp4",
        "source_url": wiki_url("1R7q3QmWeeaQBDjmTKZM69GNWxkXOEP2"),
        "source_wiki_url": wiki_url("1R7q3QmWeeaQBDjmTKZM69GNWxkXOEP2"),
        "revision": CS_TUTORIAL_VERSION,
        "human_review_status": "pending",
        "external_review_status": "none",
        "external_reference": {},
        "codex_entry": "#/cs-workbench → 顶栏「全维考核 ▾」→ 五防口径「？」专属子页",
        "skill_name": "cs-outbound-guard-and-kpi",
        "skill_status": "Skill 已核",
        "codex_prompt_hint": "请导出今日全坐席外发守卫拦截明细、50s 兜底挂机剔除原因，生成可供财务与主管复核的 14 项指标 CSV 核对单。",
        "expected_evidence": "站外微信/手机 0 放行、3 分人工率剔除 50s 挂机水分、CSV 结算可回溯。",
        "manual_trigger": "谐音字绕过风控、或对群控延迟与绩效扣除口径有异议需主管复核。",
        "manual_fallback_doc": wiki_url("yQod3RxJKGXlx0zahY4ABMXRJkb4Mw9r"),
        "manual_fallback_video": wiki_url("1zknDm0WRanqQP0YUdxq113q8BQEx5rG"),
        "coverage_status": "待人工复核",
        "fallback_status": "已配兜底",
        "gap_reason": "",
        "last_verified_by": "Agent 手绘重制字节校验上传（待人工复核）",
        "last_verified_at": "2026-11-25",
    },
]

_RETIRED_COARSE_VIRT_SVC = {
    "SALES-VIRT-INTEL-10",
    "SALES-VIRT-CAD-11",
    "SALES-VIRT-CARD-12",
    "SALES-SVC-DELTA-13",
    "SALES-SVC-FLOW-14",
    "SALES-SVC-PROGRAM-15",
}


def _merge_l1l2l3_seed(base_nodes: list[dict]) -> list[dict]:
    """用 67 个 L1/L2/L3 独立节点替换旧 6 个合并大节点，同时保留 15 个其它销售节点与 7 个客服节点。"""
    try:
        with open(SEED_67_PATH, "r", encoding="utf-8") as fp:
            split_67 = json.load(fp)
    except Exception:
        split_67 = []
    if len(split_67) != 67:
        return base_nodes
    kept = [n for n in base_nodes if n["node_id"] not in _RETIRED_COARSE_VIRT_SVC]
    cs_idx = next((i for i, n in enumerate(kept) if n["node_id"].startswith("CS-")), len(kept))
    return kept[:cs_idx] + split_67 + kept[cs_idx:]


SEED_NODES = _merge_l1l2l3_seed(SEED_NODES)


def resolve_actor_role(actor_id: str) -> tuple[str, str]:
    aid = (actor_id or "chenxm").strip().lower()
    if aid in OUTSOURCE_ACTORS:
        return "outsource_cs", "外部外包客服（隔离独立视图）"
    if aid in SUPERVISOR_ACTORS:
        return "supervisor", "销售/业务主管（全量可维护）"
    return "sales", "内部销售业务员（全量只读消费）"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tutorial_meta (
            key TEXT PRIMARY KEY,
            val TEXT NOT NULL
        );
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tutorial_nodes (
            node_id TEXT PRIMARY KEY,
            sort_order INTEGER NOT NULL,
            parent_group TEXT NOT NULL,
            title TEXT NOT NULL,
            workbench TEXT NOT NULL,
            scope TEXT NOT NULL CHECK (scope IN ('shared', 'sales', 'cs')),
            roles_json TEXT NOT NULL,
            route_entry TEXT NOT NULL,
            help_keys_json TEXT NOT NULL,
            business_basis TEXT NOT NULL,
            owner TEXT NOT NULL,
            applicable_version TEXT NOT NULL,
            video_wiki_url TEXT NOT NULL,
            video_title TEXT NOT NULL,
            timecode TEXT NOT NULL,
            video_source_status TEXT NOT NULL,
            wiki_url TEXT NOT NULL,
            h5_url TEXT NOT NULL,
            pdf_url TEXT NOT NULL,
            codex_entry TEXT NOT NULL,
            skill_name TEXT NOT NULL,
            skill_status TEXT NOT NULL,
            codex_prompt_hint TEXT NOT NULL,
            expected_evidence TEXT NOT NULL,
            manual_trigger TEXT NOT NULL,
            manual_fallback_doc TEXT NOT NULL,
            manual_fallback_video TEXT NOT NULL,
            coverage_status TEXT NOT NULL,
            fallback_status TEXT NOT NULL,
            gap_reason TEXT NOT NULL,
            last_verified_by TEXT NOT NULL,
            last_verified_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            source_url TEXT NOT NULL DEFAULT '',
            source_wiki_url TEXT NOT NULL DEFAULT '',
            local_video_url TEXT NOT NULL DEFAULT '',
            revision TEXT NOT NULL DEFAULT '',
            human_review_status TEXT NOT NULL DEFAULT 'pending',
            external_review_status TEXT NOT NULL DEFAULT 'none',
            external_reference_json TEXT NOT NULL DEFAULT '{}',
            granularity_level TEXT NOT NULL DEFAULT '',
            parent_node_id TEXT NOT NULL DEFAULT '',
            child_node_ids_json TEXT NOT NULL DEFAULT '[]',
            breadcrumb_json TEXT NOT NULL DEFAULT '[]',
            local_pdf_url TEXT NOT NULL DEFAULT '',
            category_group TEXT NOT NULL DEFAULT '',
            hands_on_required INTEGER NOT NULL DEFAULT 0,
            hands_on_status TEXT NOT NULL DEFAULT 'optional',
            hands_on_title TEXT NOT NULL DEFAULT '',
            hands_on_video_url TEXT NOT NULL DEFAULT '',
            hands_on_wiki_url TEXT NOT NULL DEFAULT '',
            hands_on_pdf_url TEXT NOT NULL DEFAULT '',
            hands_on_owner TEXT NOT NULL DEFAULT '',
            is_independent_split INTEGER NOT NULL DEFAULT 0
        );
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tutorial_history (
            seq INTEGER PRIMARY KEY AUTOINCREMENT,
            node_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            actor TEXT NOT NULL,
            action TEXT NOT NULL,
            summary TEXT NOT NULL,
            before_status TEXT NOT NULL DEFAULT '',
            after_status TEXT NOT NULL DEFAULT ''
        );
        """
    )
    existing_cols = {r[1] for r in conn.execute("PRAGMA table_info(tutorial_nodes)").fetchall()}
    extra_cols = [
        ("source_url", "TEXT NOT NULL DEFAULT ''"),
        ("source_wiki_url", "TEXT NOT NULL DEFAULT ''"),
        ("local_video_url", "TEXT NOT NULL DEFAULT ''"),
        ("revision", "TEXT NOT NULL DEFAULT 'sales-v6-20261124-r1'"),
        ("human_review_status", "TEXT NOT NULL DEFAULT 'pending'"),
        ("external_review_status", "TEXT NOT NULL DEFAULT 'none'"),
        ("external_reference_json", "TEXT NOT NULL DEFAULT '{}'"),
        ("granularity_level", "TEXT NOT NULL DEFAULT ''"),
        ("parent_node_id", "TEXT NOT NULL DEFAULT ''"),
        ("child_node_ids_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("breadcrumb_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("local_pdf_url", "TEXT NOT NULL DEFAULT ''"),
        ("category_group", "TEXT NOT NULL DEFAULT ''"),
        ("hands_on_required", "INTEGER NOT NULL DEFAULT 0"),
        ("hands_on_status", "TEXT NOT NULL DEFAULT 'optional'"),
        ("hands_on_title", "TEXT NOT NULL DEFAULT ''"),
        ("hands_on_video_url", "TEXT NOT NULL DEFAULT ''"),
        ("hands_on_wiki_url", "TEXT NOT NULL DEFAULT ''"),
        ("hands_on_pdf_url", "TEXT NOT NULL DEFAULT ''"),
        ("hands_on_owner", "TEXT NOT NULL DEFAULT ''"),
        ("is_independent_split", "INTEGER NOT NULL DEFAULT 0"),
    ]
    for col_name, col_def in extra_cols:
        if col_name not in existing_cols:
            conn.execute(f"ALTER TABLE tutorial_nodes ADD COLUMN {col_name} {col_def};")
    return conn


CONN = _connect()


def _seed_db(conn: sqlite3.Connection, force: bool = False) -> None:
    row = conn.execute("SELECT val FROM tutorial_meta WHERE key = 'seed_version'").fetchone()
    if not force and row and row[0] == SEED_VERSION:
        return
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if force:
        conn.execute("DELETE FROM tutorial_nodes")
    else:
        all_ids = [n["node_id"] for n in SEED_NODES]
        placeholders = ",".join("?" for _ in all_ids)
        conn.execute(
            f"DELETE FROM tutorial_nodes WHERE node_id NOT IN ({placeholders})",
            all_ids,
        )
    for idx, n in enumerate(SEED_NODES, 1):
        params = (
            n["node_id"],
            idx,
            n["parent_group"],
            n["title"],
            n["workbench"],
            n["scope"],
            json.dumps(n["roles"], ensure_ascii=False),
            n["route_entry"],
            json.dumps(n["help_keys"], ensure_ascii=False),
            n["business_basis"],
            n["owner"],
            n["applicable_version"],
            n["video_wiki_url"],
            n["video_title"],
            n["timecode"],
            n["video_source_status"],
            n["wiki_url"],
            n["h5_url"],
            n["pdf_url"],
            n["codex_entry"],
            n["skill_name"],
            n["skill_status"],
            n["codex_prompt_hint"],
            n["expected_evidence"],
            n["manual_trigger"],
            n["manual_fallback_doc"],
            n["manual_fallback_video"],
            n["coverage_status"],
            n["fallback_status"],
            n["gap_reason"],
            n["last_verified_by"],
            n["last_verified_at"],
            now,
            n.get("source_url") or n.get("source_wiki_url", ""),
            n.get("source_wiki_url") or n.get("source_url", ""),
            n.get("local_video_url", ""),
            n.get("revision", ""),
            n.get("human_review_status", ""),
            n.get("external_review_status", "none"),
            json.dumps(n.get("external_reference") or {}, ensure_ascii=False),
            n.get("granularity_level", ""),
            n.get("parent_node_id", "") or "",
            json.dumps(n.get("child_node_ids") or [], ensure_ascii=False),
            json.dumps(n.get("breadcrumb") or [], ensure_ascii=False),
            n.get("local_pdf_url", ""),
            n.get("category_group", ""),
            1 if n.get("hands_on_required") else 0,
            n.get("hands_on_status", "optional"),
            n.get("hands_on_title", ""),
            n.get("hands_on_video_url", ""),
            n.get("hands_on_wiki_url", ""),
            n.get("hands_on_pdf_url", ""),
            n.get("hands_on_owner", ""),
            1 if n.get("is_independent_split") else 0,
        )
        conflict_sql = """ON CONFLICT(node_id) DO UPDATE SET
                sort_order = excluded.sort_order,
                parent_group = excluded.parent_group,
                title = excluded.title,
                workbench = excluded.workbench,
                scope = excluded.scope,
                roles_json = excluded.roles_json,
                route_entry = excluded.route_entry,
                help_keys_json = excluded.help_keys_json,
                business_basis = excluded.business_basis,
                owner = excluded.owner,
                applicable_version = excluded.applicable_version,
                video_wiki_url = excluded.video_wiki_url,
                video_title = excluded.video_title,
                timecode = excluded.timecode,
                video_source_status = excluded.video_source_status,
                wiki_url = excluded.wiki_url,
                h5_url = excluded.h5_url,
                pdf_url = excluded.pdf_url,
                codex_entry = excluded.codex_entry,
                skill_name = excluded.skill_name,
                skill_status = excluded.skill_status,
                codex_prompt_hint = excluded.codex_prompt_hint,
                expected_evidence = excluded.expected_evidence,
                manual_trigger = excluded.manual_trigger,
                manual_fallback_doc = excluded.manual_fallback_doc,
                manual_fallback_video = excluded.manual_fallback_video,
                coverage_status = excluded.coverage_status,
                fallback_status = excluded.fallback_status,
                gap_reason = excluded.gap_reason,
                last_verified_by = excluded.last_verified_by,
                last_verified_at = excluded.last_verified_at,
                updated_at = excluded.updated_at,
                source_url = excluded.source_url,
                source_wiki_url = excluded.source_wiki_url,
                local_video_url = excluded.local_video_url,
                revision = excluded.revision,
                human_review_status = excluded.human_review_status,
                external_review_status = excluded.external_review_status,
                external_reference_json = excluded.external_reference_json,
                granularity_level = excluded.granularity_level,
                parent_node_id = excluded.parent_node_id,
                child_node_ids_json = excluded.child_node_ids_json,
                breadcrumb_json = excluded.breadcrumb_json,
                local_pdf_url = excluded.local_pdf_url,
                category_group = excluded.category_group,
                hands_on_required = excluded.hands_on_required,
                hands_on_status = excluded.hands_on_status,
                hands_on_title = excluded.hands_on_title,
                hands_on_video_url = excluded.hands_on_video_url,
                hands_on_wiki_url = excluded.hands_on_wiki_url,
                hands_on_pdf_url = excluded.hands_on_pdf_url,
                hands_on_owner = excluded.hands_on_owner,
                is_independent_split = excluded.is_independent_split"""
        conn.execute(
            f"""
            INSERT INTO tutorial_nodes (
                node_id, sort_order, parent_group, title, workbench, scope,
                roles_json, route_entry, help_keys_json, business_basis, owner,
                applicable_version, video_wiki_url, video_title, timecode,
                video_source_status, wiki_url, h5_url, pdf_url, codex_entry,
                skill_name, skill_status, codex_prompt_hint, expected_evidence,
                manual_trigger, manual_fallback_doc, manual_fallback_video,
                coverage_status, fallback_status, gap_reason, last_verified_by,
                last_verified_at, updated_at,
                source_url, source_wiki_url, local_video_url, revision,
                human_review_status, external_review_status, external_reference_json,
                granularity_level, parent_node_id, child_node_ids_json, breadcrumb_json,
                local_pdf_url, category_group, hands_on_required, hands_on_status,
                hands_on_title, hands_on_video_url, hands_on_wiki_url, hands_on_pdf_url,
                hands_on_owner, is_independent_split
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            {conflict_sql};
            """,
            params,
        )
    conn.execute(
        """
        INSERT INTO tutorial_meta (key, val) VALUES ('seed_version', ?)
        ON CONFLICT(key) DO UPDATE SET val = excluded.val;
        """,
        (SEED_VERSION,),
    )
    conn.execute(
        """
        INSERT INTO tutorial_history (node_id, created_at, actor, action, summary, before_status, after_status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "SALES-SHARED-00",
            now,
            "system",
            "sales21_upgrade",
            f"销售工作台 21 个独立节点升级为 00:00 起播独立 1080p Serena 成片 + 专属 Wiki 子页 + 可编辑源码包（CS-* 保留未改 · 种子 {SEED_VERSION}）",
            "旧复用章节/断链",
            "待人工复核",
        ),
    )
    conn.commit()


with DB_LOCK:
    _seed_db(CONN, force=False)


_NODE_COLS = [
    "node_id", "sort_order", "parent_group", "title", "workbench", "scope",
    "roles_json", "route_entry", "help_keys_json", "business_basis", "owner",
    "applicable_version", "video_wiki_url", "video_title", "timecode",
    "video_source_status", "wiki_url", "h5_url", "pdf_url", "codex_entry",
    "skill_name", "skill_status", "codex_prompt_hint", "expected_evidence",
    "manual_trigger", "manual_fallback_doc", "manual_fallback_video",
    "coverage_status", "fallback_status", "gap_reason", "last_verified_by",
    "last_verified_at", "updated_at",
    "source_url", "source_wiki_url", "local_video_url", "revision",
    "human_review_status", "external_review_status", "external_reference_json",
    "granularity_level", "parent_node_id", "child_node_ids_json", "breadcrumb_json",
    "local_pdf_url", "category_group", "hands_on_required", "hands_on_status",
    "hands_on_title", "hands_on_video_url", "hands_on_wiki_url", "hands_on_pdf_url",
    "hands_on_owner", "is_independent_split",
]
_SELECT_COLS = ", ".join(_NODE_COLS)


def _row_to_node(r) -> dict:
    raw = dict(zip(_NODE_COLS, r))
    raw["source_wiki_url"] = raw.get("source_wiki_url") or raw.get("source_url") or ""
    raw["source_url"] = raw.get("source_url") or raw.get("source_wiki_url") or ""
    raw["review_status"] = "待人工复核" if raw.get("human_review_status") != "reviewed" else "已人工复核"
    raw["roles"] = json.loads(raw.pop("roles_json"))
    raw["help_keys"] = json.loads(raw.pop("help_keys_json"))
    raw["help_key"] = raw["help_keys"][0] if raw["help_keys"] else ""
    raw["child_node_ids"] = json.loads(raw.pop("child_node_ids_json", "[]") or "[]")
    raw["breadcrumb"] = json.loads(raw.pop("breadcrumb_json", "[]") or "[]")
    raw["hands_on_required"] = bool(raw.get("hands_on_required"))
    raw["is_independent_split"] = bool(raw.get("is_independent_split"))
    ext_raw = raw.pop("external_reference_json", "{}")
    try:
        raw["external_reference"] = json.loads(ext_raw) if ext_raw else {}
    except Exception:
        raw["external_reference"] = {}
    if raw["is_independent_split"] and not raw.get("local_pdf_url"):
        raw["local_pdf_url"] = f"/pdfs/nodes/{raw['node_id']}.pdf"
    if "ToqMNz7qW2LD0oRE" in str(raw.get("pdf_url") or ""):
        raw["pdf_url"] = raw.get("local_pdf_url") or f"/pdfs/nodes/{raw['node_id']}.pdf"
    if raw.get("local_pdf_url") and not raw.get("pdf_url"):
        raw["pdf_url"] = raw["local_pdf_url"]
    raw["index_url"] = wiki_url("tutorial_index") or "#/tutorials"
    return raw


def _node_mini(n: dict) -> dict:
    return {
        "node_id": n["node_id"],
        "short_title": n.get("title", "").split("（")[0][:24],
        "title": n.get("title", ""),
        "granularity_level": n.get("granularity_level") or ("L1" if n["node_id"].endswith("-L1") else "L2"),
        "help_key": n["help_keys"][0] if n.get("help_keys") else "",
        "route_entry": n.get("route_entry", "#/today"),
    }


def _enrich_node_hierarchy(node: dict, all_nodes: list[dict], requested_help_key: str | None = None) -> dict:
    by_id = {x["node_id"]: x for x in all_nodes}
    crumbs = []
    seen = set()
    cur = node
    chain = []
    while cur and cur["node_id"] not in seen:
        seen.add(cur["node_id"])
        chain.append(_node_mini(cur))
        pid = cur.get("parent_node_id") or ""
        cur = by_id.get(pid) if pid else None
    crumbs = list(reversed(chain))
    node["breadcrumb_nodes"] = crumbs
    node["child_nodes"] = [_node_mini(by_id[cid]) for cid in (node.get("child_node_ids") or []) if cid in by_id]

    if node.get("is_independent_split"):
        node["is_exact_node_match"] = True
        node["fallback_notice"] = ""
    elif requested_help_key:
        primary_hk = (node.get("help_keys") or [""])[0]
        if requested_help_key == primary_hk:
            node["is_exact_node_match"] = True
            node["fallback_notice"] = ""
        else:
            node["is_exact_node_match"] = False
            node["fallback_notice"] = (
                f"「{requested_help_key}」独立微短片与单页卡待第二轮按 L1/L2/L3 拆解补录（当前暂提供上级模块 {node['node_id']} 参考）。"
            )
    else:
        node["is_exact_node_match"] = True
        node["fallback_notice"] = ""
    return node


def _json_resp(code: int, obj: dict) -> tuple[int, str, bytes]:
    return code, "application/json; charset=utf-8", json.dumps(obj, ensure_ascii=False).encode("utf-8")


def _extract_actor(headers, params: dict, body: dict | None = None) -> str:
    if params.get("actor"):
        return str(params["actor"][0]).strip()
    if body and body.get("actor"):
        return str(body["actor"]).strip()
    if headers:
        for h in ("X-ERP-Actor", "X-CS-Actor"):
            val = headers.get(h)
            if val:
                return str(val).strip()
    return "chenxm"


def _can_access_node(role: str, node: dict) -> bool:
    if role == "outsource_cs":
        return node["scope"] in ("shared", "cs")
    return True


def _build_summary(nodes: list[dict]) -> dict:
    total = len(nodes)
    usable = sum(1 for n in nodes if n["coverage_status"] == "可用")
    gaps = sum(1 for n in nodes if n["coverage_status"] != "可用")
    skill_verified = sum(1 for n in nodes if n["skill_status"] == "Skill 已核")
    with_fallback = sum(1 for n in nodes if n["fallback_status"] == "已配兜底")
    cs_count = sum(1 for n in nodes if n["scope"] == "cs")
    l1_count = sum(1 for n in nodes if n.get("granularity_level") == "L1")
    l2_count = sum(1 for n in nodes if n.get("granularity_level") == "L2")
    l3_count = sum(1 for n in nodes if n.get("granularity_level") == "L3")
    ho_pending = sum(1 for n in nodes if n.get("hands_on_required") and n.get("hands_on_status") != "ready")
    ho_ready = sum(1 for n in nodes if n.get("hands_on_status") == "ready")
    return {
        "total": total,
        "usable": usable,
        "gaps": gaps,
        "skillVerified": skill_verified,
        "withFallback": with_fallback,
        "csCount": cs_count,
        "l1Count": l1_count,
        "l2Count": l2_count,
        "l3Count": l3_count,
        "handsOnPending": ho_pending,
        "handsOnReady": ho_ready,
    }


def handle_tutorial_request(
    method: str, raw_path: str, headers, body_bytes: bytes = b""
) -> tuple[int, str, bytes] | None:
    """处理 /api/tutorials/* 请求；非台账路由返回 None。"""
    parsed = urlparse(raw_path)
    path = unquote(parsed.path)
    if not path.startswith("/api/tutorials/"):
        return None
    params = parse_qs(parsed.query)

    if method == "GET":
        actor_id = _extract_actor(headers, params)
        role, role_label = resolve_actor_role(actor_id)

        if path == "/api/tutorials/ledger":
            req_scope = (params.get("scope") or ["all"])[0].strip()
            if role == "outsource_cs" and req_scope == "sales":
                return _json_resp(
                    403,
                    {
                        "ok": False,
                        "error": "权限隔离拦截：外部外包客服仅可访问独立客服视图与公司共用开场，禁止访问内部销售节点。",
                    },
                )
            with DB_LOCK:
                rows = CONN.execute(
                    f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC"
                ).fetchall()
                history_rows = CONN.execute(
                    "SELECT seq, node_id, created_at, actor, action, summary, before_status, after_status "
                    "FROM tutorial_history ORDER BY seq DESC LIMIT 30"
                ).fetchall()
            all_visible = [
                _row_to_node(r)
                for r in rows
                if _can_access_node(role, _row_to_node(r))
            ]
            if req_scope == "cs":
                filtered = [n for n in all_visible if n["scope"] in ("cs", "shared")]
            elif req_scope == "sales" and role != "outsource_cs":
                filtered = [n for n in all_visible if n["scope"] in ("sales", "shared")]
            elif req_scope == "gaps":
                filtered = [n for n in all_visible if n["coverage_status"] != "可用"]
            else:
                filtered = all_visible

            history = [
                {
                    "seq": h[0],
                    "nodeId": h[1],
                    "createdAt": h[2],
                    "actor": h[3],
                    "action": h[4],
                    "summary": h[5],
                    "beforeStatus": h[6],
                    "afterStatus": h[7],
                }
                for h in history_rows
                if role != "outsource_cs" or h[1].startswith(("CS-", "SALES-SHARED"))
            ]
            return _json_resp(
                200,
                {
                    "ok": True,
                    "actor": actor_id,
                    "role": role,
                    "roleLabel": role_label,
                    "canEdit": role == "supervisor",
                    "allowedViews": ["cs", "gaps"] if role == "outsource_cs" else ["all", "sales", "cs", "gaps"],
                    "version": RELEASE_VERSION,
                    "indexUrl": wiki_url("tutorial_index"),
                    "employeePdfUrl": wiki_url("employee_pdf"),
                    "summary": _build_summary(all_visible),
                    "nodes": filtered,
                    "history": history,
                },
            )

        if path.startswith("/api/tutorials/node/"):
            node_id = path[len("/api/tutorials/node/"):].strip("/")
            with DB_LOCK:
                rows = CONN.execute(
                    f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC"
                ).fetchall()
                all_nodes = [_row_to_node(r) for r in rows]
                node = next((x for x in all_nodes if x["node_id"] == node_id), None)
                if not node:
                    return _json_resp(404, {"ok": False, "error": f"未找到节点 {node_id}"})
                if not _can_access_node(role, node):
                    return _json_resp(
                        403,
                        {
                            "ok": False,
                            "error": f"权限隔离拦截：外部客服无权读取内部销售节点 {node_id}",
                        },
                    )
                node = _enrich_node_hierarchy(node, all_nodes)
                hist = CONN.execute(
                    "SELECT seq, node_id, created_at, actor, action, summary, before_status, after_status "
                    "FROM tutorial_history WHERE node_id = ? ORDER BY seq DESC LIMIT 20",
                    (node_id,),
                ).fetchall()
            return _json_resp(
                200,
                {
                    "ok": True,
                    "actor": actor_id,
                    "role": role,
                    "canEdit": role == "supervisor",
                    "node": node,
                    "history": [
                        {
                            "seq": h[0],
                            "nodeId": h[1],
                            "createdAt": h[2],
                            "actor": h[3],
                            "action": h[4],
                            "summary": h[5],
                            "beforeStatus": h[6],
                            "afterStatus": h[7],
                        }
                        for h in hist
                    ],
                },
            )

        if path.startswith("/api/tutorials/by-help/"):
            help_key = path[len("/api/tutorials/by-help/"):].strip("/")
            with DB_LOCK:
                rows = CONN.execute(
                    f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC"
                ).fetchall()
            all_nodes = [_row_to_node(r) for r in rows]
            matched = None
            fell_back = False
            if role == "outsource_cs":
                matched = next(
                    (n for n in all_nodes if n["scope"] in ("cs", "shared") and help_key in n["help_keys"]),
                    None,
                )
            if not matched:
                matched = next((n for n in all_nodes if help_key in n["help_keys"]), None)
            if not matched:
                fell_back = True
                matched = next(
                    (
                        n
                        for n in all_nodes
                        if n["node_id"] == ("CS-REALSHOT-01" if role == "outsource_cs" else "SALES-SHARED-00")
                    ),
                    all_nodes[0] if all_nodes else None,
                )
            if not matched:
                return _json_resp(404, {"ok": False, "error": "台账暂无节点"})
            if not _can_access_node(role, matched):
                return _json_resp(
                    403,
                    {
                        "ok": False,
                        "error": f"权限隔离拦截：外部客服无权访问内部帮助节点 {help_key}",
                    },
                )
            matched = _enrich_node_hierarchy(matched, all_nodes, help_key)
            if fell_back:
                matched["is_exact_node_match"] = False
                matched["fallback_notice"] = (
                    f"帮助键「{help_key}」尚无对应独立短片（当前仅提供总览节点 {matched['node_id']} 参考）。"
                )
            return _json_resp(
                200,
                {
                    "ok": True,
                    "actor": actor_id,
                    "role": role,
                    "node": matched,
                },
            )

        if path == "/api/tutorials/coverage-manifest":
            req_scope = (params.get("scope") or ["all"])[0].strip()
            if role == "outsource_cs" and req_scope == "sales":
                return _json_resp(403, {"ok": False, "error": "权限隔离拦截：外部客服无权读取销售覆盖清单。"})
            with DB_LOCK:
                rows = CONN.execute(
                    f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC"
                ).fetchall()
            visible = [
                _row_to_node(r)
                for r in rows
                if _can_access_node(role, _row_to_node(r))
            ]
            if req_scope == "sales" and role != "outsource_cs":
                visible = [n for n in visible if n["scope"] in ("sales", "shared")]
            elif req_scope == "cs":
                visible = [n for n in visible if n["scope"] in ("cs", "shared")]
            cov_entries = []
            for n in visible:
                ent = {
                    "node_id": n["node_id"],
                    "wiki_url": n["wiki_url"],
                    "video_url": n["video_wiki_url"],
                    "timecode": n["timecode"],
                    "scope": n["scope"],
                    "coverage_status": n["coverage_status"],
                    "skill_name": n["skill_name"],
                    "skill_status": n["skill_status"],
                    "fallback_status": n["fallback_status"],
                }
                if n.get("source_wiki_url"):
                    ent["render_project"] = {
                        "source_url": n["source_wiki_url"],
                        "revision": n.get("revision") or "sales-v6-20261124-r1",
                        "human_review_status": n.get("human_review_status") or "pending",
                    }
                if isinstance(n.get("external_reference"), dict) and n["external_reference"].get("source_url"):
                    ent["external_reference"] = n["external_reference"]
                cov_entries.append(ent)
            return _json_resp(
                200,
                {
                    "ok": True,
                    "version": RELEASE_VERSION,
                    "scope": req_scope,
                    "index_url": wiki_url("tutorial_index"),
                    "required_nodes": [n["node_id"] for n in visible],
                    "entries": cov_entries,
                    "summary": _build_summary(visible),
                },
            )

        return _json_resp(404, {"ok": False, "error": "Unknown GET /api/tutorials endpoint"})

    if method in ("POST", "PATCH"):
        try:
            body = json.loads((body_bytes or b"{}").decode("utf-8"))
        except Exception:
            return _json_resp(400, {"ok": False, "error": "Invalid JSON"})
        actor_id = _extract_actor(headers, params, body)
        role, role_label = resolve_actor_role(actor_id)

        if role != "supervisor":
            return _json_resp(
                403,
                {
                    "ok": False,
                    "error": f"权限不足（当前：{role_label}）。只有业务/销售主管可维护与核验教程台账。",
                },
            )

        if path == "/api/tutorials/reset":
            with DB_LOCK:
                CONN.execute("DELETE FROM tutorial_history")
                _seed_db(CONN, force=True)
            return _json_resp(200, {"ok": True, "reset": True, "version": RELEASE_VERSION})

        if path.startswith("/api/tutorials/node/") and path.endswith("/update"):
            node_id = path[len("/api/tutorials/node/"):-len("/update")].strip("/")
            editable = {
                "coverage_status",
                "human_review_status",
                "fallback_status",
                "skill_status",
                "video_wiki_url",
                "video_title",
                "timecode",
                "video_source_status",
                "manual_trigger",
                "manual_fallback_doc",
                "manual_fallback_video",
                "gap_reason",
                "owner",
                "applicable_version",
                "last_verified_by",
                "last_verified_at",
                "hands_on_status",
                "hands_on_title",
                "hands_on_video_url",
                "hands_on_wiki_url",
                "hands_on_pdf_url",
                "hands_on_owner",
            }
            if "timecode" in body and not re.fullmatch(r"(?:[0-9]{1,2}:)?[0-5][0-9]:[0-5][0-9]", str(body["timecode"])):
                return _json_resp(400, {"ok": False, "error": "时间码格式须为 MM:SS 或 HH:MM:SS"})

            now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            today = datetime.datetime.now().strftime("%Y-%m-%d")
            with DB_LOCK:
                rows = CONN.execute(f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC").fetchall()
                all_nodes = [_row_to_node(r) for r in rows]
                prev = next((x for x in all_nodes if x["node_id"] == node_id), None)
                if not prev:
                    return _json_resp(404, {"ok": False, "error": f"未找到节点 {node_id}"})
                updates = {}
                for k in editable:
                    if k in body and body[k] is not None:
                        updates[k] = str(body[k]).strip()
                if updates.get("hands_on_video_url") and "hands_on_status" not in updates:
                    updates["hands_on_status"] = "ready"
                if updates.get("hands_on_status") == "ready" and "fallback_status" not in updates:
                    updates["fallback_status"] = "已配兜底"
                if not updates:
                    return _json_resp(400, {"ok": False, "error": "未提供任何可更新字段"})
                updates.setdefault("last_verified_by", f"{actor_id}（主管复核）")
                updates.setdefault("last_verified_at", today)
                updates["updated_at"] = now

                set_sql = ", ".join(f"{k} = ?" for k in updates)
                CONN.execute(
                    f"UPDATE tutorial_nodes SET {set_sql} WHERE node_id = ?",
                    [*updates.values(), node_id],
                )
                note = str(body.get("note") or "").strip()
                summary = note or (
                    f"主管更新 {node_id}：覆盖={updates.get('coverage_status', prev['coverage_status'])}"
                    f"，实操槽位={updates.get('hands_on_status', prev.get('hands_on_status', 'optional'))}"
                )
                CONN.execute(
                    """
                    INSERT INTO tutorial_history (node_id, created_at, actor, action, summary, before_status, after_status)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        node_id,
                        now,
                        actor_id,
                        "supervisor_verify_update",
                        summary,
                        prev["coverage_status"],
                        updates.get("coverage_status", prev["coverage_status"]),
                    ),
                )
                CONN.commit()
                new_rows = CONN.execute(f"SELECT {_SELECT_COLS} FROM tutorial_nodes ORDER BY sort_order ASC").fetchall()
                new_all = [_row_to_node(r) for r in new_rows]
                new_node = _enrich_node_hierarchy(next(x for x in new_all if x["node_id"] == node_id), new_all)
                hist = CONN.execute(
                    "SELECT seq, node_id, created_at, actor, action, summary, before_status, after_status "
                    "FROM tutorial_history WHERE node_id = ? ORDER BY seq DESC LIMIT 20",
                    (node_id,),
                ).fetchall()
            return _json_resp(
                200,
                {
                    "ok": True,
                    "node": new_node,
                    "history": [
                        {
                            "seq": h[0],
                            "nodeId": h[1],
                            "createdAt": h[2],
                            "actor": h[3],
                            "action": h[4],
                            "summary": h[5],
                            "beforeStatus": h[6],
                            "afterStatus": h[7],
                        }
                        for h in hist
                    ],
                },
            )

        return _json_resp(404, {"ok": False, "error": "Unknown POST /api/tutorials endpoint"})

    return _json_resp(405, {"ok": False, "error": "Method not allowed"})
